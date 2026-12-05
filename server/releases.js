// Release notes: an admin imports a KUDO release note and the Academy works out where it lands.
//  1. it splits the note into items (new feature, fix, known issue) with a title and a description;
//  2. it maps each item to the modules it concerns (meaning, plus product names it mentions);
//  3. it finds lesson lines, objectives and check questions that the change may have made wrong, and flags the strong
//     cases (the note says "now X instead of Y" and the line still says Y);
//  4. it drafts the changes: a "What's new" entry, a lesson FAQ entry, rewritten lesson lines and questions to retire.
// The admin reviews, edits and applies. Applied changes reach trainees at once and can be undone per release.
import { Router } from 'express';
import { q, tx, audit } from './db.js';
import { MODULES, MODULE_BY_KEY } from './curriculum.js';
import { POOLS, itemById, registerItem, unregisterItem } from './assess.js';
import { embedder, brand } from './autoreview.js';
import { words, jac, cos, nameBoost, docxText, resetCorpus } from './sessions.js';
import { releasesFromDocx } from './release-bundle.js';
import fs from 'node:fs';

const bad = (res, error) => res.status(400).json({ error });
const MAX_TEXT = 200 * 1024;

// ------------------------------------------------------------------ parsing
const SECTION = [[/new features?|what'?s new|features/i, 'feature'], [/fix|improvement|bug/i, 'fix'], [/known issue|limitation/i, 'known'], [/deprecat|removed|retire/i, 'removed']];
const sectionOf = (line) => { if (line.length > 60 || /[.:]$/.test(line) && !/:$/.test(line)) return null; for (const [re, k] of SECTION) if (re.test(line)) return k; return null; };

/** Split a release note into items: "* Title: description" bullets under section headings. */
export function parseRelease(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/\u00a0/g, ' ').trimEnd());
  const items = []; let kind = 'feature', cur = null;
  const push = () => { if (cur && cur.text.trim().length >= 20) items.push(cur); cur = null; };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { continue; }
    const bullet = line.match(/^(?:[*•\-–·]|\d+[.)])\s+(.*)$/);
    const sec = !bullet && sectionOf(line.replace(/:$/, ''));
    if (sec) { push(); kind = sec; continue; }
    if (bullet) { push(); cur = { kind, text: bullet[1] }; continue; }
    if (cur) cur.text += ` ${line}`; else cur = { kind, text: line };
  }
  push();
  return items.map((it, i) => {
    const t = brand(it.text.replace(/\s+/g, ' ').trim());
    const m = t.match(/^([^:]{3,120}):\s+(.+)$/);
    return { id: i + 1, kind: it.kind, title: m ? m[1].trim() : t.split(/(?<=[.!?])\s/)[0].slice(0, 120), body: m ? m[2].trim() : t };
  });
}

// ------------------------------------------------------------------ what the Academy says today
// Features with a name of their own: a lesson line that names one is worth a look when the release changes it.
const FEATURE_TERMS = ['force close', 'qr code', 'mobile link', 'grace period', 'host link', 'content tab', 'preparation time', 'usage dashboard', 'users tab', 'three-dot', 'segmenter', 'bulk delete', 'audio manager', 'stream key', 'book interpreters', 'meeting logo', 'logo', 'android', 'large meeting'];

// Product names that release notes use and the module they point to (on top of the session names).
const RELEASE_NAMES = { ai: ['segmenter', 'ai meeting', 'ai meetings', 'ai translation', 'captions', 'speech translation'], teams: ['teams', 'native integration'], glossary: ['glossary'], platform: ['kcp', 'client portal', 'usage dashboard', 'logo', 'users tab', 'coe account', 'role', 'android', 'large meetings', 'force close'], meetnow: ['kudo live', 'meet now'], onsite: ['mobile link'] };
// A product named in the item's title weighs more than one mentioned in passing.
const releaseBoost = (title, body) => {
  const b = {};
  for (const [text, w] of [[body, 0.12], [title, 0.25]]) {
    const t = ` ${String(text).toLowerCase()} `;
    // In the title, generic feature words (QR code, logo...) do not name a module: product names do.
    const named = w > 0.2 ? FEATURE_TERMS.reduce((t, f) => t.split(f).join(' '), String(text).toLowerCase()) : text;
    for (const k of Object.keys(nameBoost(named))) b[k] = Math.max(b[k] || 0, w);
    for (const [k, ns] of Object.entries(RELEASE_NAMES)) if (ns.some((n) => t.includes(n))) b[k] = Math.max(b[k] || 0, w);
  }
  return b;
};

/** Every line the Academy teaches or asks, with a reference that survives edits. */
export function contentLines() {
  const out = [];
  for (const m of MODULES) {
    m.sections.forEach((s, si) => s.points.forEach((p, pi) => out.push({ ref: `L:${m.key}:${si}:${pi}`, module: m.key, kind: 'line', where: `Lesson · ${s.title}`, t: p })));
    m.objectives.forEach((o, oi) => out.push({ ref: `O:${m.key}:${oi}`, module: m.key, kind: 'line', where: 'Learning objective', t: o }));
    for (const x of POOLS[m.key] || []) {
      if (x.retired) continue;
      const opts = x.o ? ` ${x.o.join(' · ')}` : x.pairs ? ` ${x.pairs.map((p) => p.join(' → ')).join(' · ')}` : x.steps ? ` ${x.steps.join(' · ')}` : '';
      out.push({ ref: `Q:${x.id}`, module: m.key, kind: 'question', where: x.field ? 'Check question (written by an admin)' : 'Check question', t: `${x.q}${opts}${x.why ? ` ${x.why}` : ''}`, q: x.q });
    }
  }
  return out;
}

// "now X instead of Y": Y is what the Academy may still say.
const insteadOf = (body) => {
  const end = '(?:[,.;]|\\s+unless|\\s+except|$)';
  const m = String(body).match(new RegExp(`\\bnow\\s+(.{3,120}?)\\s+instead of\\s+(.{2,80}?)${end}`, 'i')) || String(body).match(new RegExp(`(\\b\\w+\\s+.{2,80}?)\\s+instead of\\s+(.{2,80}?)${end}`, 'i'));
  return m ? { now: m[1].trim(), was: m[2].trim() } : null;
};
const NUM = /\b\d+(?:[.,]\d+)?\s*(?:minutes?|min|hours?|h|seconds?|s|days?|%|mb|gb|languages?|participants?)\b/gi;

/** Rewrite a line where the note says what replaced what. Null when no safe rewrite is found. */
export function suggestRewrite(line, change) {
  if (!change) return null;
  const low = line.toLowerCase(), was = change.was.toLowerCase();
  const at = low.indexOf(was); if (at < 0) return null;
  let now = change.now.split(/\s+/);
  const before = low.slice(0, at).trim().split(/\s+/).pop();
  if (now.length > 1 && before && now[0].toLowerCase().replace(/s$/, '') === before.replace(/s$/, '')) now = now.slice(1); // "joins ..." after "bot joins"
  const last = was.split(/\s+/).pop();
  const cut = now.findIndex((w) => w.toLowerCase() === last);
  if (cut >= 0) now = now.slice(0, cut + 1); // keep the new value only: "a couple of minutes before"
  return `${line.slice(0, at)}${now.join(' ')}${line.slice(at + was.length)}`;
}

/** Map each item to modules and find the content it may have made wrong. */
export async function analyseRelease(items, { vec = null } = {}) {
  const lines = contentLines();
  if (vec) for (const l of lines) l.v ||= await vec(l.t);
  for (const l of lines) l.w = words(l.t);
  const res = [];
  for (const it of items) {
    const text = `${it.title}. ${it.body}`, tw = words(text), titleW = words(it.title);
    const iv = vec ? await vec(text) : null;
    const boost = releaseBoost(it.title, it.body);
    // Lexical score: share of the line's words the item also uses, weighted towards the item's title.
    const scored = lines.map((l) => {
      const lex = jac(tw, l.w) * Math.min(1, l.w.length / 6), tit = jac(titleW, l.w) * Math.min(1, l.w.length / 5);
      const sem = iv ? cos(iv, l.v) : 0;
      return { l, s: Math.max(sem, lex * 0.9, tit), sem, lex };
    });
    const per = {}; for (const x of scored) (per[x.l.module] ||= []).push(x.s);
    const byMod = Object.entries(per).map(([k, v]) => { const top = v.sort((a, b) => b - a).slice(0, 3); return [k, top.reduce((t, y) => t + y, 0) / top.length + (boost[k] || 0)]; }).sort((a, b) => b[1] - a[1]);
    const best = byMod[0]?.[1] || 0; if (process.env.DEBUG_REL) console.log(it.id, byMod.slice(0, 4).map(([k, v]) => `${k}:${v.toFixed(2)}`).join(" "));
    // Modules the title names come first; others join only when the content is clearly close.
    const named = byMod.filter(([k]) => (boost[k] || 0) >= 0.25).map(([k]) => k);
    const close = byMod.filter(([k, s]) => !named.includes(k) && s >= (named.length ? (iv ? 0.7 : 0.6) : Math.max(iv ? 0.42 : 0.3, best * 0.86))).map(([k]) => k);
    const modules = [...named, ...close].slice(0, 3);
    // Content flags
    const change = insteadOf(it.body);
    const nums = (text.match(NUM) || []).map((n) => n.toLowerCase());
    const terms = FEATURE_TERMS.filter((t) => ` ${it.title.toLowerCase()} `.includes(t));
    const flags = [];
    for (const x of scored) {
      const { l } = x, low = l.t.toLowerCase();
      const stale = change && low.includes(change.was.toLowerCase());
      const inScope = modules.includes(l.module);
      const sharedNum = nums.some((n) => low.includes(n));
      const strong = (stale && x.s >= 0.35) || (sharedNum && x.s >= 0.7);
      const named = terms.find((t) => low.includes(t));
      const possible = inScope && (x.s >= (iv ? 0.62 : 0.55) || !!named);
      if (!strong && !possible) continue;
      const reason = stale ? `Still says "${change.was}". The note says it is now "${change.now}"` : sharedNum ? 'Uses the same figure as the change' : named ? `Mentions ${named}, which this release changes` : 'Close to what changed: worth a read';
      flags.push({ ref: l.ref, module: l.module, kind: l.kind, where: l.where, text: l.kind === 'question' ? l.q : l.t, detail: l.kind === 'question' ? l.t.slice(l.q.length).trim().slice(0, 300) : null,
        strength: strong ? 'strong' : 'possible', reason, score: Math.round(x.s * 100) / 100, suggestion: l.kind === 'line' ? suggestRewrite(l.t, stale ? change : null) : null });
    }
    flags.sort((a, b) => (a.strength === b.strength ? b.score - a.score : a.strength === 'strong' ? -1 : 1));
    res.push({ ...it, modules, flags: flags.slice(0, 6), change });
  }
  return res;
}

/** The changes the Academy proposes for each item; the admin can edit and untick any of them. */
export function proposeActions(item, { fromRecording = false } = {}) {
  const main = item.modules[0] || null;
  const strong = item.flags.some((f) => f.strength === 'strong');
  const dq = item.draftQuestion;
  return {
    // From a recording, fixes and known issues stay out of What's new until an admin ticks them.
    whatsnew: { on: !fromRecording || ['feature', 'removed'].includes(item.kind) },
    faq: { on: !!main && item.kind === 'feature' && !fromRecording, module: main, question: faqQuestion(item), answer: item.body },
    // Something the lessons don't say yet: a new line at the end of the closest section (from a recording, ticked when nothing contradicts it).
    add: { on: fromRecording && !!main && item.kind === 'feature' && !strong, module: main, section: main ? bestSection(main, `${item.title}. ${item.body}`) : 0, text: item.lessonLine || item.body },
    question: { on: false, module: main, q: dq?.q || '', o: dq?.o?.length === 4 ? dq.o : ['', '', '', ''], a: Number.isInteger(dq?.a) ? dq.a : 0, why: dq?.why || item.body },
    edits: item.flags.filter((f) => f.kind === 'line').map((f) => ({ ref: f.ref, on: false, text: f.suggestion || f.text })),
    retire: item.flags.filter((f) => f.kind === 'question').map((f) => ({ ref: f.ref, on: false })),
  };
}
/** The lesson section a new line fits best: the one whose lines share the most words with it. */
export function bestSection(moduleKey, text) {
  const m = MODULE_BY_KEY[moduleKey]; if (!m) return 0;
  const tw = words(text); let best = 0, bs = -1;
  m.sections.forEach((s, i) => { const sc = Math.max(0, ...s.points.map((p) => jac(tw, words(p)))) + jac(tw, words(s.title)) * 0.5; if (sc > bs) { bs = sc; best = i; } });
  return best;
}
const faqQuestion = (it) => `${it.title.replace(/\.$/, '')}: what changed?`;

// ------------------------------------------------------------------ applying changes to the live content
const ORIGINAL = new Map();
const lineSlot = (ref) => {
  const [t, key, a, b] = ref.split(':'); const m = MODULE_BY_KEY[key]; if (!m) return null;
  if (t === 'L') { const s = m.sections[Number(a)]; if (!s || !(Number(b) in s.points)) return null; return { get: () => s.points[Number(b)], set: (v) => { s.points[Number(b)] = v; } }; }
  if (t === 'O') { if (!(Number(a) in m.objectives)) return null; return { get: () => m.objectives[Number(a)], set: (v) => { m.objectives[Number(a)] = v; } }; }
  return null;
};
export const EDITED = new Map(); // ref -> { release, title, at }
function setLine(ref, text) { const s = lineSlot(ref); if (!s) return false; if (!ORIGINAL.has(ref)) ORIGINAL.set(ref, s.get()); s.set(text); return true; }
function restoreLine(ref) { const s = lineSlot(ref); if (s && ORIGINAL.has(ref)) s.set(ORIGINAL.get(ref)); EDITED.delete(ref); }
function setRetired(ref, on) { const it = itemById(ref.slice(2)); if (it) it.retired = on; }
// Lines added at the end of a section, and Learn links (a recording), in the order they were added: removed in reverse.
const ADDED = [];
function addLine(moduleKey, section, text) { const s = MODULE_BY_KEY[moduleKey]?.sections[section]; if (!s) return null; s.points.push(text); ADDED.push({ arr: s.points, val: text }); return `L:${moduleKey}:${section}:${s.points.length - 1}`; }
function addLearn(moduleKey, link) { const m = MODULE_BY_KEY[moduleKey]; if (!m) return false; const l = { ...link, added: true }; m.learn.unshift(l); ADDED.push({ arr: m.learn, val: l }); return true; }
function removeAdded() { while (ADDED.length) { const { arr, val } = ADDED.pop(); const i = arr.lastIndexOf(val); if (i >= 0) arr.splice(i, 1); } }
const learnOf = (text) => { try { const j = JSON.parse(text); return j && j.url && !j.course ? { type: 'video', title: String(j.title || 'Recording'), url: String(j.url), note: j.note ? String(j.note) : 'Recorded by your KUDO Trainer' } : null; } catch { return null; } };

/** Load the applied edits into the live content (at start-up and after each change). */
export async function loadContentEdits() {
  for (const ref of [...EDITED.keys()]) restoreLine(ref);
  removeAdded();
  for (const x of Object.values(POOLS).flat()) if (x.retired) x.retired = false;
  const r = await q("SELECT e.ref,e.kind,e.text,e.release_id,e.created_at,r.title FROM content_edits e LEFT JOIN releases r ON r.id=e.release_id WHERE e.active ORDER BY e.id");
  // Added lines first, so that a later rewrite of an added line finds it.
  for (const e of r.rows) {
    if (e.kind === 'add') { const [, key, sec] = e.ref.split(':'); const ref = addLine(key, Number(sec), e.text); if (ref) EDITED.set(ref, { release: e.title, at: e.created_at, added: true }); }
    if (e.kind === 'learn') { const [, key] = e.ref.split(':'); const l = learnOf(e.text); if (l) addLearn(key, l); }
  }
  for (const e of r.rows) {
    if (e.kind === 'line' && setLine(e.ref, e.text)) EDITED.set(e.ref, { release: e.title, at: e.created_at });
    if (e.kind === 'retire') setRetired(e.ref, true);
  }
  resetCorpus();
  return r.rowCount;
}
/** Which lesson lines of a module changed with a release, for the "Updated" marker in the lesson. */
export function editedIn(moduleKey) {
  const out = {};
  for (const [ref, v] of EDITED) { const [t, key, a, b] = ref.split(':'); if (key === moduleKey && t === 'L') out[`${a}.${b}`] = v; }
  return out;
}
export async function updatesFor(moduleKey, days = 120) {
  return (await q("SELECT f.question AS title, f.answer AS body, f.item, r.title AS release, r.released_on FROM field_notes f JOIN releases r ON r.id=f.release_id WHERE f.kind='update' AND f.status='published' AND f.item->'modules' ? $1 AND r.released_on >= CURRENT_DATE - $2::int ORDER BY r.released_on DESC, f.id", [moduleKey, days])).rows
    .map((u) => ({ title: u.title, body: u.body, kind: u.item?.kind, release: u.release, released_on: u.released_on }));
}

// ------------------------------------------------------------------ routes (admin)
export const releasesRouter = Router();
const pub = (r) => ({ id: r.id, session_id: r.session_id || null, extras: r.extras || {}, title: r.title, in_news: !!r.in_news || (r.status === 'applied' && !r.session_id), version: r.version || versionOf(r.title), summary: r.summary || null, summary_by: r.summary_by || null, released_on: r.released_on, status: r.status, created_at: r.created_at, applied_at: r.applied_at, items: r.items });
const modList = () => MODULES.map((m) => ({ key: m.key, title: m.title, sections: m.sections.map((s) => s.title), tails: m.sections.map((s) => s.points.slice(-2)) }));

releasesRouter.get('/releases', async (_req, res, next) => {
  try {
    const r = await q('SELECT r.*, (SELECT count(*) FROM content_edits e WHERE e.release_id=r.id AND e.active)::int AS edits, (SELECT count(*) FROM field_notes f WHERE f.release_id=r.id AND f.status=\'published\')::int AS notes FROM releases r ORDER BY released_on DESC, id DESC');
    res.json({ releases: r.rows.map((x) => ({ ...pub(x), items: undefined, count: (x.items || []).length, flagged: (x.items || []).reduce((t, i) => t + i.flags.length, 0), modules: [...new Set((x.items || []).flatMap((i) => i.modules))], edits: x.edits, notes: x.notes })) });
  } catch (e) { next(e); }
});

releasesRouter.post('/releases', async (req, res, next) => {
  try {
    const b = req.body || {};
    let text = String(b.text || '');
    if (b.docx) { try { text = docxText(Buffer.from(String(b.docx), 'base64')); } catch { return bad(res, 'That Word file couldn\'t be read.'); } }
    if (text.length > MAX_TEXT) return bad(res, 'The release note is too long (200 KB max).');
    const title = String(b.title || '').trim().slice(0, 200) || 'Release';
    if (b.released_on && !/^\d{4}-\d{2}-\d{2}$/.test(b.released_on)) return bad(res, 'Date must be YYYY-MM-DD.');
    const made = await createRelease({ title, released_on: b.released_on || null, text, userId: req.user.id });
    if (!made) return bad(res, 'No items found. Paste the release note with one bullet per change.');
    await audit(req, 'release.import', String(made.id), `${title} · ${made.items} items`);
    res.json(made);
  } catch (e) { next(e); }
});

releasesRouter.get('/releases/:id', async (req, res, next) => {
  try {
    const r = (await q('SELECT * FROM releases WHERE id=$1', [Number(req.params.id)])).rows[0];
    if (!r) return res.status(404).json({ error: 'Not found.' });
    const recording = r.session_id ? (await q('SELECT 1 FROM sessions WHERE id=$1', [r.session_id])).rowCount > 0 : false;
    res.json({ ...pub(r), recording_exists: recording, modules: modList() });
  } catch (e) { next(e); }
});

// Save the admin's edits to the proposed changes (modules, texts, ticks) before applying.
releasesRouter.put('/releases/:id/items/:item', async (req, res, next) => {
  try {
    const r = (await q('SELECT items,status FROM releases WHERE id=$1', [Number(req.params.id)])).rows[0];
    if (!r) return res.status(404).json({ error: 'Not found.' });
    if (r.status !== 'review') return res.status(409).json({ error: 'Already applied: undo it first to change it.' });
    const it = r.items.find((x) => x.id === Number(req.params.item)); if (!it) return res.status(404).json({ error: 'Not found.' });
    const b = req.body || {};
    if (Array.isArray(b.modules)) it.modules = [...new Set(b.modules.filter((k) => MODULE_BY_KEY[k]))].slice(0, 3);
    if (b.status && ['open', 'skipped'].includes(b.status)) it.status = b.status;
    if (b.actions) it.actions = cleanActions(b.actions, it);
    await q('UPDATE releases SET items=$2 WHERE id=$1', [Number(req.params.id), JSON.stringify(r.items)]);
    res.json({ ok: true, item: it });
  } catch (e) { next(e); }
});
// The recording link offered as a Learn resource: on or off, title, link, courses.
releasesRouter.put('/releases/:id/extras', async (req, res, next) => {
  try {
    const r = (await q('SELECT extras,status FROM releases WHERE id=$1', [Number(req.params.id)])).rows[0];
    if (!r) return res.status(404).json({ error: 'Not found.' });
    const l = req.body?.learn || {}, url = String(l.url || '').trim();
    if (url && !/^https:\/\/\S+$/.test(url)) return bad(res, 'The link must start with https://');
    const extras = { ...(r.extras || {}), learn: { on: !!l.on && !!url, url, mode: l.mode === 'course' ? 'course' : 'add', title: String(l.title || '').slice(0, 160), note: String(l.note || '').slice(0, 200) || null, modules: (Array.isArray(l.modules) ? l.modules : []).filter((k) => MODULE_BY_KEY[k]).slice(0, 4) } };
    if (r.status && r.status !== 'review') return res.status(409).json({ error: 'Already applied: undo it first to change the video.' });
    await q('UPDATE releases SET extras=$2 WHERE id=$1', [Number(req.params.id), JSON.stringify(extras)]);
    await audit(req, 'release.extras', String(req.params.id), `${extras.learn.on ? 'video on' : 'video off'} · ${extras.learn.mode}`);
    res.json({ ok: true, extras });
  } catch (e) { next(e); }
});
function cleanActions(a, it) {
  const refs = new Set(it.flags.map((f) => f.ref));
  return {
    whatsnew: { on: !!a.whatsnew?.on },
    faq: { on: !!a.faq?.on && !!MODULE_BY_KEY[a.faq?.module], module: MODULE_BY_KEY[a.faq?.module] ? a.faq.module : null, question: String(a.faq?.question || '').slice(0, 400), answer: String(a.faq?.answer || '').slice(0, 1500) },
    add: (() => { const m = MODULE_BY_KEY[a.add?.module]; const sec = Number(a.add?.section) || 0; return { on: !!a.add?.on && !!m, module: m ? m.key : null, section: m && m.sections[sec] ? sec : 0, text: String(a.add?.text || '').slice(0, 1000) }; })(),
    question: { on: !!a.question?.on && !!MODULE_BY_KEY[a.question?.module], module: MODULE_BY_KEY[a.question?.module] ? a.question.module : null, q: String(a.question?.q || '').slice(0, 400),
      o: [0, 1, 2, 3].map((i) => String(a.question?.o?.[i] || '').slice(0, 200)), a: [0, 1, 2, 3].includes(Number(a.question?.a)) ? Number(a.question.a) : 0, why: String(a.question?.why || '').slice(0, 1500) },
    edits: (a.edits || []).filter((e) => refs.has(e.ref)).map((e) => ({ ref: e.ref, on: !!e.on, text: String(e.text || '').slice(0, 1000) })),
    retire: (a.retire || []).filter((e) => refs.has(e.ref)).map((e) => ({ ref: e.ref, on: !!e.on })),
  };
}

// Apply every ticked change of the items still open.
releasesRouter.post('/releases/:id/apply', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cur = (await q('SELECT status,session_id,summary_by,items FROM releases WHERE id=$1', [id])).rows[0];
    if (!cur) return res.status(404).json({ error: 'Not found.' });
    if (cur.status !== 'review') return res.status(409).json({ error: 'This review was already applied, maybe by another KUDO Trainer. Reload the page.' });
    // From a recording, KUDO News goes out only with a summary an admin has read and saved.
    const newsOn = (cur.items || []).some((i) => i.status === 'open' && i.actions?.whatsnew?.on);
    if (cur.session_id && newsOn && cur.summary_by !== 'admin') return bad(res, 'Check the KUDO News summary and save it first, or untick "Publish in What\'s new" on every item.');
    // Only one apply at a time: the first one takes the release, a second one (another tab, another admin) is refused.
    const r = (await q("UPDATE releases SET status='applying' WHERE id=$1 AND status='review' RETURNING *", [id])).rows[0];
    if (!r) return res.status(409).json({ error: 'This review is being applied by another KUDO Trainer. Reload the page in a moment.' });
    const done = { whatsnew: 0, faq: 0, edits: 0, retired: 0, added: 0, questions: 0, videos: 0 };
    // One transaction: if anything fails, nothing of this apply stays and the review goes back to waiting.
    const toRegister = []; let swapped = false;
    try {
    await tx(async (t) => {
    for (const it of r.items) {
      if (it.status !== 'open') continue;
      const a = it.actions;
      if (a.whatsnew?.on) { await t("INSERT INTO field_notes (module_key,kind,question,answer,item,release_id,finding_id,status,created_by,published_at) VALUES ($1,'update',$2,$3,$4,$5,$6,'published',$7,now())", [it.modules[0] || 'general', brand(it.title), brand(it.body), JSON.stringify({ modules: it.modules, kind: it.kind }), id, it.id, req.user.id]); done.whatsnew++; }
      if (a.faq?.on && a.faq.module && a.faq.question.length >= 8 && a.faq.answer.length >= 8) { await t("INSERT INTO field_notes (module_key,kind,question,answer,release_id,finding_id,status,created_by,published_at) VALUES ($1,'faq',$2,$3,$4,$5,'published',$6,now())", [a.faq.module, brand(a.faq.question), brand(a.faq.answer), id, it.id, req.user.id]); done.faq++; }
      for (const e of a.edits || []) {
        if (!e.on || !e.text.trim()) continue;
        const slot = lineSlot(e.ref); if (!slot || slot.get() === e.text.trim()) continue;
        await t('UPDATE content_edits SET active=false WHERE ref=$1 AND active', [e.ref]);
        await t("INSERT INTO content_edits (ref,kind,text,original,release_id,created_by) VALUES ($1,'line',$2,$3,$4,$5)", [e.ref, brand(e.text.trim()), ORIGINAL.get(e.ref) ?? slot.get(), id, req.user.id]); done.edits++;
      }
      for (const x of a.retire || []) { if (!x.on || !itemById(x.ref.slice(2))) continue; await t("INSERT INTO content_edits (ref,kind,release_id,created_by) VALUES ($1,'retire',$2,$3)", [x.ref, id, req.user.id]); done.retired++; }
      if (a.add?.on && a.add.module && a.add.text.trim().length >= 8 && MODULE_BY_KEY[a.add.module]?.sections[a.add.section]) {
        await t("INSERT INTO content_edits (ref,kind,text,release_id,created_by) VALUES ($1,'add',$2,$3,$4)", [`A:${a.add.module}:${a.add.section}`, brand(a.add.text.trim()), id, req.user.id]); done.added++;
      }
      const qn = a.question;
      if (qn?.on && qn.module && qn.q.trim().length >= 8 && qn.o.every((o) => o.trim())) {
        const ins = await t("INSERT INTO field_notes (module_key,kind,question,answer,item,release_id,finding_id,status,created_by,published_at) VALUES ($1,'item',$2,$3,$4,$5,$6,'published',$7,now()) RETURNING id",
          [qn.module, brand(qn.q.trim()), brand(qn.why || ''), JSON.stringify({ o: qn.o.map((o) => brand(o.trim())), a: qn.a, why: brand(qn.why || '') }), id, it.id, req.user.id]);
        toRegister.push({ id: `${qn.module}.f${ins.rows[0].id}`, module: qn.module, q: brand(qn.q.trim()), o: qn.o.map((o) => brand(o.trim())), a: qn.a, why: brand(qn.why || ''), lvl: 'apply' }); done.questions++;
      }
      it.status = 'applied';
    }
    // A recording: its link joins the Learn resources of the courses it concerns.
    const lk = r.extras?.learn;
    if (lk?.on && /^https:\/\//.test(lk.url || '')) {
      // As a Learn resource, or as the course video itself (the previous link is kept to undo it).
      const vids = lk.mode === 'course' ? ((await t("SELECT value FROM app_settings WHERE key='videos'")).rows[0]?.value || {}) : null;
      for (const k of (lk.modules || []).filter((x) => MODULE_BY_KEY[x])) {
        await t("INSERT INTO content_edits (ref,kind,text,original,release_id,created_by) VALUES ($1,'learn',$2,$3,$4,$5)", [`V:${k}`, JSON.stringify({ title: brand(lk.title || r.title), url: lk.url, note: lk.note || null, course: lk.mode === 'course' }), vids ? (vids[k] ?? '') : null, id, req.user.id]); done.videos++;
        if (vids) vids[k] = lk.url;
      }
      if (vids) { await t("INSERT INTO app_settings (key,value) VALUES ('videos',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [vids]); swapped = true; }
    }
    const inNews = !r.session_id || r.items.some((i) => i.status === 'applied' && i.actions?.whatsnew?.on);
    await t("UPDATE releases SET items=$2, status='applied', applied_at=now(), in_news=$3 WHERE id=$1", [id, JSON.stringify(r.items), inNews]);
    });
    } catch (e) { await q("UPDATE releases SET status='review' WHERE id=$1 AND status='applying'", [id]).catch(() => {}); throw e; }
    for (const x of toRegister) registerItem(x);
    if (swapped) (await import('./programme.js')).syncVideoGaps().catch(() => {});
    await loadContentEdits();
    if (!r.summary) draftSummary(id).catch(() => {});
    await audit(req, 'release.apply', String(id), `${done.whatsnew} news · ${done.faq} FAQ · ${done.edits} lines · ${done.added} added · ${done.questions} questions · ${done.videos} videos · ${done.retired} retired`);
    res.json({ ok: true, done });
  } catch (e) { next(e); }
});

// Undo everything a release changed: news and FAQ withdrawn, lines restored, questions back in the pool.
releasesRouter.post('/releases/:id/revert', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const r = (await q('SELECT items,status FROM releases WHERE id=$1', [id])).rows[0];
    if (!r) return res.status(404).json({ error: 'Not found.' });
    if (r.status === 'applying') return res.status(409).json({ error: 'This review is being applied right now. Reload the page in a moment.' });
    for (const n of (await q("SELECT id,module_key FROM field_notes WHERE release_id=$1 AND kind='item' AND status='published'", [id])).rows) unregisterItem(`${n.module_key}.f${n.id}`);
    await q("UPDATE field_notes SET status='withdrawn' WHERE release_id=$1", [id]);
    // Course videos this release replaced go back to their previous link.
    // The earliest row per course holds the link from before this release.
    const swapped = (await q("SELECT DISTINCT ON (ref) ref,original FROM content_edits WHERE release_id=$1 AND kind='learn' AND active AND original IS NOT NULL ORDER BY ref, id", [id])).rows;
    if (swapped.length) {
      const vids = (await q("SELECT value FROM app_settings WHERE key='videos'")).rows[0]?.value || {};
      for (const e of swapped) { const k = e.ref.split(':')[1]; if (e.original) vids[k] = e.original; else delete vids[k]; }
      await q("INSERT INTO app_settings (key,value) VALUES ('videos',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [vids]);
      (await import('./programme.js')).syncVideoGaps().catch(() => {});
    }
    await q('UPDATE content_edits SET active=false WHERE release_id=$1', [id]);
    for (const it of r.items) if (it.status === 'applied') it.status = 'open';
    // Out of KUDO News too, as the confirmation promises. An admin's own summary is kept for next time.
    await q("UPDATE releases SET items=$2, status='review', applied_at=NULL, in_news=false WHERE id=$1", [id, JSON.stringify(r.items)]);
    await loadContentEdits();
    await audit(req, 'release.revert', String(id), '');
    res.json({ ok: true });
  } catch (e) { next(e); }
});

releasesRouter.delete('/releases/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const live = (await q('SELECT count(*)::int AS n FROM content_edits WHERE release_id=$1 AND active', [id])).rows[0].n + (await q("SELECT count(*)::int AS n FROM field_notes WHERE release_id=$1 AND status='published'", [id])).rows[0].n;
    if (live) return bad(res, 'Undo the applied changes first.');
    const r = await q('DELETE FROM releases WHERE id=$1 RETURNING title', [id]);
    if (!r.rowCount) return res.status(404).json({ error: 'Not found.' });
    await audit(req, 'release.delete', String(id), r.rows[0].title);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ------------------------------------------------------------------ routes (everyone signed in)
export const whatsNewRouter = Router();
// The latest product changes, the ones that touch the trainee's focus scenarios first.
whatsNewRouter.get('/whats-new', async (_req, res, next) => {
  try {
    const r = await q("SELECT f.id,f.question AS title,f.answer AS body,f.item,r.id AS release_id,r.title AS release,r.released_on FROM field_notes f JOIN releases r ON r.id=f.release_id WHERE f.kind='update' AND f.status='published' AND r.released_on >= CURRENT_DATE - 120 ORDER BY r.released_on DESC, f.id LIMIT 60");
    res.json({ updates: r.rows.map((u) => ({ id: u.id, title: u.title, body: u.body, kind: u.item?.kind || 'feature', modules: (u.item?.modules || []).map((k) => ({ key: k, title: MODULE_BY_KEY[k]?.title, scenario: MODULE_BY_KEY[k]?.scenario || null })), release: u.release, release_id: u.release_id, released_on: u.released_on })) });
  } catch (e) { next(e); }
});

// ------------------------------------------------------------------ KUDO News
// Every applied release, newest first, with its version, date, an executive summary and its changes by type.
// The summary is drafted once (by Claude when ANTHROPIC_API_KEY is set, otherwise from the note itself) and an admin
// can rewrite it under Imports, Release notes. An admin's text is never overwritten by a new draft.
export const versionOf = (title) => { const m = String(title || '').match(/\bv?(\d+(?:\.\d+){1,3})\b/i); return m ? m[1] : null; };
const KIND_WORD = { feature: ['new feature', 'new features'], fix: ['improvement', 'improvements'], known: ['known issue', 'known issues'], removed: ['retired feature', 'retired features'] };
const firstSentence = (t) => { const m = String(t || '').match(/^(.{20,260}?[.!?])(\s|$)/); return (m ? m[1] : String(t || '').slice(0, 220)).trim(); };
const joinAnd = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
// A DATE column comes back as local midnight: keep the calendar day, whatever the server's time zone.
const ymd = (d) => (d instanceof Date ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : String(d || '').slice(0, 10));
const fmtDay = (d) => new Date(`${ymd(d)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const lc = (t) => t; // titles keep their own capitals: product names (Webex, Meet Now) must not be lower-cased
const plain = (t) => brand(t).replace(/[.:]$/, '').trim();

/** A summary written from the note alone: what the release brings, the headline changes, what it means for clients. */
export function builtInSummary(r) {
  const items = (r.items || []).filter((i) => i.status !== 'skipped');
  const by = (k) => items.filter((i) => i.kind === k);
  const counts = Object.keys(KIND_WORD).map((k) => [k, by(k).length]).filter(([, n]) => n).map(([k, n]) => `${n} ${KIND_WORD[k][n > 1 ? 1 : 0]}`);
  const name = r.version || versionOf(r.title) ? `KUDO ${r.version || versionOf(r.title)}` : brand(r.title);
  const paras = [`${name}, released on ${fmtDay(r.released_on)}, brings ${joinAnd(counts) || 'a set of changes'}.`];
  const feats = by('feature'), fixes = [...by('fix'), ...by('removed')];
  const head = feats[0] || items[0];
  if (head) {
    let p = `The headline change: ${lc(plain(head.title))}. ${brand(firstSentence(head.body))}`;
    const more = feats.filter((i) => i !== head);
    if (more.length) p += ` Also new: ${joinAnd(more.slice(0, 3).map((i) => lc(plain(i.title))))}${more.length > 3 ? ` and ${more.length - 3} more` : ''}.`;
    if (fixes.length) p += ` ${fixes.length > 1 ? 'Improvements cover' : 'One improvement covers'} ${joinAnd(fixes.slice(0, 3).map((i) => lc(plain(i.title))))}.`;
    paras.push(p);
  }
  const mods = [...new Set(items.flatMap((i) => i.modules || []).map((k) => MODULE_BY_KEY[k]?.title?.split(':')[0].trim()).filter(Boolean))];
  if (mods.length) paras.push(`For client conversations, this concerns ${joinAnd(mods.slice(0, 4))}${mods.length > 4 ? ` and ${mods.length - 4} more` : ''}. The Academy lessons for these modules include the change.`);
  const known = by('known');
  if (known.length) paras.push(`Worth telling clients: ${known.length > 1 ? 'there are known issues with' : 'there is a known issue with'} ${joinAnd(known.slice(0, 2).map((i) => lc(plain(i.title))))}. ${brand(firstSentence(known[0].body))}`);
  return paras.join('\n\n');
}

/** A summary written by Claude for client-facing teams, when the key is set. Null otherwise or on failure. */
async function aiSummary(r) {
  const key = process.env.ANTHROPIC_API_KEY; if (!key) return null;
  const items = (r.items || []).filter((i) => i.status !== 'skipped').map((i) => `- [${i.kind}] ${i.title}: ${i.body}`).join('\n');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: process.env.COACH_MODEL || 'claude-sonnet-5-5', max_tokens: 700,
      system: 'You write the executive summary of a KUDO product release for KUDO\'s client-facing teams (Customer Success, Sales, Technical Support). Always write the brand as KUDO, in capitals. Plain English, no marketing tone, no headings, no bullet points, no emoji. Two or three short paragraphs, 120 to 200 words in total: what the release brings and the headline changes; why they matter for clients and meetings; anything to watch out for or tell clients (known issues, retired features, settings to change). Only use facts from the note.',
      messages: [{ role: 'user', content: `Release: ${r.title}${r.version ? ` (version ${r.version})` : ''}, released ${fmtDay(r.released_on)}.\n\nChanges:\n${items}` }] }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) return null;
  const j = await res.json();
  const t = (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
  return t ? brand(t) : null;
}

/** Draft and store a summary (Claude if available, otherwise built in). Never replaces an admin's text unless forced. */
export async function draftSummary(id, { force = false } = {}) {
  const r = (await q('SELECT * FROM releases WHERE id=$1', [id])).rows[0];
  if (!r || (r.summary_by === 'admin' && !force)) return r?.summary || null;
  let text = null, by = 'ai';
  try { text = await aiSummary(r); } catch { text = null; }
  if (!text) { text = builtInSummary(r); by = 'auto'; }
  await q('UPDATE releases SET summary=$2, summary_by=$3, version=COALESCE(version,$4) WHERE id=$1', [id, text, by, versionOf(r.title)]);
  return text;
}

// Admin: set the version and the summary shown in KUDO News, or draft the summary again.
releasesRouter.put('/releases/:id/news', async (req, res, next) => {
  try {
    const id = Number(req.params.id), b = req.body || {};
    const version = String(b.version ?? '').trim().slice(0, 40) || null, summary = String(b.summary ?? '').trim().slice(0, 4000);
    if (summary.length < 20) return bad(res, 'Write a summary of at least a sentence.');
    const r = await q("UPDATE releases SET version=$2, summary=$3, summary_by='admin' WHERE id=$1 RETURNING id", [id, version, brand(summary)]);
    if (!r.rowCount) return res.status(404).json({ error: 'Not found.' });
    await audit(req, 'release.news', String(id), version || '');
    res.json({ ok: true });
  } catch (e) { next(e); }
});
releasesRouter.post('/releases/:id/news/draft', async (req, res, next) => {
  try { const text = await draftSummary(Number(req.params.id), { force: true }); if (text == null) return res.status(404).json({ error: 'Not found.' }); res.json({ summary: text, ai: !!process.env.ANTHROPIC_API_KEY }); } catch (e) { next(e); }
});

// Everyone signed in: the news, newest release first.
const drafting = new Set();
whatsNewRouter.get('/news', async (_req, res, next) => {
  try {
    const rows = (await q("SELECT * FROM releases WHERE (status='applied' AND session_id IS NULL) OR in_news ORDER BY released_on DESC, id DESC LIMIT 80")).rows;
    res.json({ releases: rows.map((r) => {
      if (!r.summary && !drafting.has(r.id)) { drafting.add(r.id); draftSummary(r.id).catch(() => {}).finally(() => drafting.delete(r.id)); }
      const items = (r.items || []).filter((i) => i.status !== 'skipped' && i.actions?.whatsnew?.on !== false);
      return { id: r.id, version: r.version || versionOf(r.title), title: brand(r.title), released_on: ymd(r.released_on), summary: r.summary || builtInSummary(r),
        items: items.map((i) => ({ kind: i.kind, title: brand(i.title), body: brand(i.body), modules: (i.modules || []).filter((k) => MODULE_BY_KEY[k]).map((k) => ({ key: k, title: MODULE_BY_KEY[k].title })) })) };
    }) });
  } catch (e) { next(e); }
});

// ------------------------------------------------------------------ creating releases (one note, a Word bundle, the history)
/** Parse a release note, map it to the modules and propose the changes. Saved for review; null when nothing parses. */
export async function createRelease({ title, version = null, released_on = null, text, userId = null, inNews = false }) {
  return createReleaseFrom({ title, version, released_on, raw: text, parsed: parseRelease(text), userId, inNews });
}
/** Same, from items already split (a product recording). extras: { learn } for a recording link. */
export async function createReleaseFrom({ title, version = null, released_on = null, raw, parsed, userId = null, inNews = false, sessionId = null, extras = {} }) {
  if (!parsed.length) return null;
  const vec = process.env.AUTO_REVIEW === 'off' ? null : await embedder().catch(() => null);
  const { codeChecks } = await import('./recordings.js');
  const items = (await analyseRelease(parsed, { vec })).map((it) => ({ ...it, actions: proposeActions(it, { fromRecording: !!sessionId }), checks: codeChecks(it), status: 'open' }));
  if (sessionId && extras.learn) extras.learn.modules = [...new Set(items.flatMap((i) => i.modules))].slice(0, 4);
  const r = await q("INSERT INTO releases (title,version,released_on,raw,items,status,created_by,in_news,session_id,extras) VALUES ($1,$2,COALESCE($3::date,CURRENT_DATE),$4,$5,'review',$6,$7,$8,$9) RETURNING id", [title, version || (sessionId ? null : versionOf(title)), released_on, raw, JSON.stringify(items), userId, inNews, sessionId, JSON.stringify(extras)]);
  if (sessionId) draftSummary(r.rows[0].id).catch(() => {});
  return { id: r.rows[0].id, items: items.length };
}

// A Word file with the release e-mails embedded: one release per version, follow-ups merged. Versions already in the
// Academy are skipped. Each release is saved for review, like a pasted note.
releasesRouter.post('/releases/bundle', async (req, res, next) => {
  try {
    let list;
    try { list = releasesFromDocx(Buffer.from(String(req.body?.docx || ''), 'base64')); } catch { return bad(res, 'That Word file couldn\'t be read.'); }
    if (!list.length) return bad(res, 'No release e-mail found in that Word file. Drag the e-mails (.msg) into the document, then upload it again.');
    const have = new Set((await q('SELECT version,title FROM releases')).rows.map((r) => r.version || versionOf(r.title)).filter(Boolean));
    const made = [], skipped = [];
    for (const x of list) {
      if (x.version && have.has(x.version)) { skipped.push(x.title); continue; }
      const m = await createRelease({ ...x, userId: req.user.id });
      if (m) { made.push({ ...m, title: x.title }); if (x.version) have.add(x.version); } else skipped.push(x.title);
    }
    await audit(req, 'release.bundle', String(made.length), `${made.map((m) => m.title).join(', ')}${skipped.length ? ` · skipped ${skipped.join(', ')}` : ''}`);
    res.json({ made, skipped });
  } catch (e) { next(e); }
});

// Show or hide a release in KUDO News without applying its lesson changes.
releasesRouter.put('/releases/:id/news/visible', async (req, res, next) => {
  try {
    const on = !!req.body?.on, id = Number(req.params.id);
    const r = await q('UPDATE releases SET in_news=$2 WHERE id=$1 RETURNING id', [id, on]);
    if (!r.rowCount) return res.status(404).json({ error: 'Not found.' });
    await audit(req, on ? 'release.news.show' : 'release.news.hide', String(id), '');
    res.json({ ok: true });
  } catch (e) { next(e); }
});

/** Once: the KUDO release history (Feb to Nov 2026) is added and shown in KUDO News; its lesson changes wait for review. */
export async function loadReleaseHistory() {
  if ((await q("SELECT 1 FROM app_settings WHERE key='release_history_2026'")).rowCount) return;
  const { releases } = JSON.parse(fs.readFileSync(new URL('./release-history.json', import.meta.url), 'utf8'));
  const have = new Set((await q('SELECT version,title FROM releases')).rows.map((r) => r.version || versionOf(r.title)).filter(Boolean));
  let n = 0;
  for (const x of releases) { if (have.has(x.version)) continue; if (await createRelease({ ...x, inNews: true })) n++; }
  await q("INSERT INTO app_settings (key,value) VALUES ('release_history_2026',$1) ON CONFLICT (key) DO NOTHING", [{ at: new Date().toISOString(), added: n }]);
  console.log(`KUDO News: ${n} releases from the 2026 history added`);
}
