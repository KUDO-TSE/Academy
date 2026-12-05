// Recordings: what the Academy does with the three kinds an admin uploads on the Session recordings page.
//  - A product recording (new release, new feature demo): the Academy lists what the video shows and proposes changes for
//    every part of the courses it concerns (What's new, new lesson lines, rewrites, FAQ, check questions, the video as a
//    Learn resource or the course video, and the stories and Practice exercises to check). The admin reviews and applies it
//    like a release note, and can undo it.
//  - A 1:1 or group session: on top of the questions found (sessions.js), a recap with key takeaways, the answers to the
//    questions asked and the next steps. The admin edits it and sends it in the app to the people who took part.
//  - The trainee profile at a glance: where someone stands, in one screen, for every KUDO Trainer.
// Drafts come from Claude when ANTHROPIC_API_KEY is set (added by a person in Railway), otherwise from the Academy's own
// rules. Nothing reaches a trainee until an admin approves it.
import { Router } from 'express';
import { q, audit } from './db.js';
import { MODULES, MODULE_BY_KEY } from './curriculum.js';
import { brand } from './autoreview.js';
import { words, jac } from './sessions.js';
import { createReleaseFrom } from './releases.js';
import { claudeJSON, claudeOn, STYLE } from './claude-draft.js';
import { STORIES } from './stories.js';
import { SANDBOX } from './sandboxes.js';
import { loadContext, liveState, refreshPlan } from './engine.js';
import { SCENARIOS } from './scenarios.js';

const bad = (res, error) => res.status(400).json({ error });
const sentences = (t) => String(t).replace(/\s+/g, ' ').split(/(?<=[.?!])\s+/).map((x) => x.trim()).filter((x) => x.length > 2);
const firstSentences = (t, n = 2) => sentences(t).slice(0, n).join(' ');
// A DATE column comes back as local midnight: keep the calendar day, whatever the server's time zone.
const localDay = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const clip = (t, n) => (String(t || '').length > n ? `${String(t).slice(0, n - 1).trim()}…` : String(t || ''));

// ------------------------------------------------------------------ product recordings
// Words that announce something a client-facing person must know about the product.
const CUE = /\b(new|now|no longer|instead of|you can|can now|we added|added|introduc|available|release|update|changed|removed|replac|option|setting|button|menu|tab|toggle|enable|disable|click|select|feature|limit|supports?)\b/i;
const KIND_OF = (t) => (/\b(fix|fixed|resolved|bug)\b/i.test(t) ? 'fix' : /\b(no longer|removed|deprecat|retire)\b/i.test(t) ? 'removed' : /\b(limitation|known issue|doesn't work|not supported|isn't supported)\b/i.test(t) ? 'known' : 'feature');

/** A short title from a spoken sentence: "Second, there is a new export button on the Usage dashboard that…" → "New export button on the Usage dashboard". */
export function titleOf(sentence) {
  let t = String(sentence).replace(/^(so|and|now|okay|ok|well|then|also|next|first|second|third|finally|lastly)[, ]+/i, '').replace(/^(so|and|now)[, ]+/i, '');
  t = t.replace(/^there (is|are) (now )?(a |an )?/i, '').replace(/^we('ve| have)? (added|introduced|built) (a |an )?/i, '').replace(/^(you|users|hosts|admins) can now /i, '');
  t = t.split(/\s+(?:that|which|so that|so you|and it|, and)\s+|[,;:]/)[0].replace(/[.!]$/, '').trim();
  if (t.length > 72) t = `${t.slice(0, 72).replace(/\s+\S*$/, '')}…`;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** The Academy's own reading of a product recording: groups of sentences that describe a change, at most 15. */
export function productItemsBuiltIn(transcript) {
  // Greetings, the intro ("this is the walkthrough of…") and the goodbye are not product changes.
  const CHAT = /^(hi|hello|hey|welcome|good (morning|afternoon)|thanks|thank you|that's it|that is it|this is (the|a|our)|today (we|i)|let's (start|begin)|bye|see you)\b/i;
  const items = []; let cur = null;
  const flush = () => { if (cur) items.push(cur); cur = null; };
  for (const raw of sentences(transcript)) {
    const x = raw.replace(/^(so|okay|ok|and|well)[, ]+/i, '');
    // Short lines ("Second, AI meetings."), questions, greetings and the goodbye close the item in progress.
    if (raw.length < 25 || raw.length > 400 || /\?$/.test(raw) || CHAT.test(x)) { flush(); continue; }
    const turn = /^(first|second|third|next|also|another|finally|lastly|then there's|moving on)\b/i.test(x);
    if (CUE.test(raw)) {
      if (cur && !turn && cur.parts.length < 3) { cur.parts.push(raw); continue; }
      flush(); cur = { parts: [raw] };
    } else if (cur && !turn && cur.parts.length < 3) cur.parts.push(raw);
    else flush();
  }
  flush();
  return items.filter((it) => it.parts.join(' ').length >= 60).slice(0, 15).map((it, i) => {
    const body = brand(it.parts.join(' '));
    return { id: i + 1, kind: KIND_OF(body), title: titleOf(it.parts[0]), body, lessonLine: firstSentences(body, 1) };
  });
}

/** Claude's reading of a product recording, with a lesson line and a check question per item. Null without a key. */
async function productItemsClaude(transcript, title) {
  const courses = MODULES.filter((m) => !m.merged).map((m) => m.title).join('; ');
  const j = await claudeJSON(`You help the KUDO Academy keep its training courses up to date. ${STYLE}`,
    `This is the transcript of a KUDO product recording titled "${title}": a new release or a feature demo. List each thing a KUDO client-facing person must now know: a new feature, a change, a fix, a limitation. The courses are: ${courses}.
Return JSON only: {"items":[{"kind":"feature|fix|known|removed","title":"short title, under 10 words","body":"2 or 3 sentences: what it does, where it is in KUDO, who it helps","lessonLine":"one sentence to add to a lesson","question":{"q":"a multiple-choice question that checks it","o":["right answer","wrong but believable","wrong but believable","wrong but believable"],"a":0,"why":"one sentence"}}]}
At most 15 items. Skip small talk and anything unclear.

Transcript:
${transcript.slice(0, 120000)}`, { maxTokens: 6000, timeout: 120000 });
  const arr = Array.isArray(j?.items) ? j.items : null;
  if (!arr?.length) return null;
  return arr.slice(0, 15).map((it, i) => ({
    id: i + 1, kind: ['feature', 'fix', 'known', 'removed'].includes(it.kind) ? it.kind : 'feature', title: brand(clip(it.title, 120)), body: brand(clip(it.body, 900)),
    lessonLine: brand(clip(it.lessonLine || it.body, 400)),
    draftQuestion: it.question?.q && Array.isArray(it.question.o) && it.question.o.length === 4 ? { q: brand(clip(it.question.q, 400)), o: it.question.o.map((o) => brand(clip(o, 200))), a: [0, 1, 2, 3].includes(it.question.a) ? it.question.a : 0, why: brand(clip(it.question.why, 600)) } : null,
  })).filter((it) => it.body.length >= 20);
}

/** Process a product recording once its transcript is ready: it becomes a review, linked to the session. */
export async function processProduct(s, transcript) {
  const fromClaude = await productItemsClaude(transcript, s.title);
  const items = fromClaude || productItemsBuiltIn(transcript);
  if (!items.length) throw new Error('No product change found in this recording. Check it is a release or feature recording, or paste the release note under KUDO News.');
  const made = await createReleaseFrom({
    title: s.title, released_on: s.happened_on ? localDay(s.happened_on) : null, raw: transcript.slice(0, 200000), parsed: items, userId: s.created_by, sessionId: s.id,
    extras: { by: fromClaude ? 'claude' : 'academy', fallback: !fromClaude && claudeOn(), learn: { on: !!s.video_url, url: s.video_url || '', title: `Recording: ${s.title}`, mode: 'add', modules: [] } },
  });
  await q('UPDATE sessions SET release_id=$2 WHERE id=$1', [s.id, made.id]);
  return made;
}

/** Stories and Practice exercises live in the code: list the ones an item may touch so an admin can ask for an update. */
export function codeChecks(item) {
  const out = []; const tw = words(`${item.title} ${item.body}`);
  for (const k of item.modules || []) {
    const strings = []; const walk = (v) => { if (typeof v === 'string') { if (v.length > 30) strings.push(v); } else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    walk(STORIES[k]);
    const best = strings.map((t) => ({ t, s: jac(tw, words(t)) })).filter((x) => x.s >= 0.15).sort((a, b) => b.s - a.s).slice(0, 1);
    for (const b of best) out.push({ kind: 'story', module: k, where: `Story: ${STORIES[k]?.title || k}`, text: clip(b.t, 260) });
    if (k === item.modules[0]) for (const [id, mod] of Object.entries(SANDBOX)) if (mod === k) out.push({ kind: 'practice', module: k, where: 'Practice: simulator exercise', text: `Exercise ${id} in the ${MODULE_BY_KEY[k]?.title || k} course` });
  }
  return out.slice(0, 6);
}

// ------------------------------------------------------------------ session recaps
/** In a group recap everyone reads every line: names of the people in the session are taken out. */
function anonymize(text, people) {
  let t = String(text || '');
  for (const p of people) for (const n of [p.name, String(p.name).split(' ')[0]].filter((x) => x && x.length > 2)) t = t.replace(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), 'someone');
  return t;
}
/** The Academy's own recap from what the analysis found. */
function recapBuiltIn(s, people = []) {
  // Their questions only: the host's own questions ("what would you like to go over?") aren't part of the recap.
  const f = (s.findings || []).filter((x) => x.status !== 'dismissed' && x.role !== 'host');
  const clean = (t) => (s.kind === 'group' ? anonymize(t, people) : t);
  const mods = [...new Set(f.map((x) => x.module))].map((k) => MODULE_BY_KEY[k]?.title).filter(Boolean);
  const answers = f.filter((x) => x.answer && x.answer.length > 20).slice(0, 6).map((x) => ({ q: clean(x.q), a: clean(firstSentences(x.answer, 2)) }));
  const takeaways = [];
  const gist = (t) => { const ss = sentences(String(t).replace(/^(no|yes|so|right|okay|ok|well)[.,!]?\s+/i, '')); let out = ''; for (const x of ss) { out = out ? `${out} ${x}` : x; if (out.length >= 50) break; } return out; };
  for (const x of f.filter((y) => y.answer && y.answer.length > 20).slice(0, 4)) takeaways.push(clean(gist(x.answer)));
  // Level signals stay out: they're suggestions until an admin adds them to the trainee's inputs.
  const next = [];
  for (const k of [...new Set(f.filter((x) => x.coverage !== 'covered').map((x) => x.module))].slice(0, 3)) if (MODULE_BY_KEY[k]) next.push(`Go back over the ${MODULE_BY_KEY[k].title} lesson in the Academy.`);
  return {
    summary: mods.length ? `We talked about ${mods.slice(0, 4).join(', ')}${mods.length > 4 ? ' and more' : ''}.` : 'Thanks for the session.',
    takeaways: takeaways.filter(Boolean).slice(0, 6), answers, next: next.slice(0, 4), by: 'academy',
  };
}

async function recapClaude(s, people) {
  const group = s.kind === 'group';
  const f = (s.findings || []).filter((x) => x.status !== 'dismissed' && x.role !== 'host').map((x) => `Q: ${x.q}\nA: ${x.answer || '(no answer found)'}`).join('\n\n');
  const j = await claudeJSON(`You are a KUDO Trainer writing a short recap for ${group ? 'the trainees' : 'the trainee'} after a ${group ? 'group' : '1:1'} training session. Speak to them as "you". Warm and clear. ${STYLE}`,
    `Session: "${s.title}". Write the recap. Return JSON only: {"summary":"one or two sentences","takeaways":["3 to 6 key takeaways, one sentence each"],"answers":[{"q":"a question asked","a":"the answer given, in two sentences at most"}],"next":["2 to 4 next steps for them"]}.
Use only what was said. Answers: only questions that got a clear answer, at most 6. ${group ? 'Everyone in the session reads this recap: use no names at all, and rephrase each question neutrally so nobody can tell who asked it. Leave out anything personal.' : 'No names of people outside the session.'}

Questions found:
${f.slice(0, 20000)}

Transcript:
${String(s.transcript || '').slice(0, 80000)}`, { maxTokens: 2500, timeout: 90000 });
  if (!j || !Array.isArray(j.takeaways)) return null;
  const tidy = (t, m) => { const x = brand(clip(String(t || ''), m)); return group ? anonymize(x, people) : x; };
  const arr = (a, n, m) => (Array.isArray(a) ? a : []).map((x) => tidy(x, m)).filter(Boolean).slice(0, n);
  return { summary: tidy(j.summary, 500), takeaways: arr(j.takeaways, 6, 300), answers: (Array.isArray(j.answers) ? j.answers : []).filter((x) => x?.q && x?.a).slice(0, 6).map((x) => ({ q: tidy(x.q, 300), a: tidy(x.a, 500) })), next: arr(j.next, 4, 240), by: 'claude' };
}

/** The recap as one plain text, for the trainee's program and the 1:1 history. */
export function recapText(r) {
  return [r.summary, r.takeaways?.length ? `Key takeaways:\n${r.takeaways.map((t) => `- ${t}`).join('\n')}` : '', r.answers?.length ? `Your questions:\n${r.answers.map((a) => `- ${a.q} ${a.a}`).join('\n')}` : '', r.next?.length ? `Next steps:\n${r.next.map((t) => `- ${t}`).join('\n')}` : ''].filter(Boolean).join('\n\n');
}
const cleanRecap = (b) => {
  const list = (a, n, m) => (Array.isArray(a) ? a : []).map((x) => brand(String(x || '').trim().slice(0, m))).filter(Boolean).slice(0, n);
  return { summary: brand(String(b.summary || '').trim().slice(0, 800)), takeaways: list(b.takeaways, 8, 400), answers: (Array.isArray(b.answers) ? b.answers : []).map((x) => ({ q: brand(String(x?.q || '').trim().slice(0, 300)), a: brand(String(x?.a || '').trim().slice(0, 700)) })).filter((x) => x.q && x.a).slice(0, 8), next: list(b.next, 6, 300) };
};
/** Two KUDO Trainers on the same recap: a stale copy never overwrites a colleague's edits. */
const stale = (s, since) => !!(s.recap_updated_at && since && new Date(s.recap_updated_at).getTime() > new Date(since).getTime() + 999);
const STALE = 'Another KUDO Trainer changed this recap since you opened it. Reload the page to see their version.';

// ------------------------------------------------------------------ routes (admin)
export const recordingsRouter = Router();
const sessionOf = async (id) => (await q('SELECT * FROM sessions WHERE id=$1', [Number(id)])).rows[0];

recordingsRouter.post('/sessions/:id/recap/draft', async (req, res, next) => {
  try {
    const s = await sessionOf(req.params.id);
    if (!s) return res.status(404).json({ error: 'Not found.' });
    if (s.kind === 'product') return bad(res, 'A product recording has no recap: review its proposed course changes instead.');
    if (s.status !== 'ready') return bad(res, 'The analysis isn\'t finished yet.');
    if (stale(s, req.body?.since)) return res.status(409).json({ error: STALE });
    const people = (await q('SELECT id,name FROM users WHERE id = ANY($1)', [s.user_ids || []])).rows;
    const fromClaude = await recapClaude(s, people);
    const recap = fromClaude || recapBuiltIn(s, people);
    // The key is set but Claude didn't answer: say so, so the admin knows why the draft is simpler.
    if (!fromClaude && claudeOn()) recap.fallback = true;
    const at = (await q('UPDATE sessions SET recap=$2, recap_updated_at=now(), recap_updated_by=$3, recap_skipped_at=NULL WHERE id=$1 RETURNING recap_updated_at', [s.id, JSON.stringify(recap), req.user.id])).rows[0].recap_updated_at;
    await audit(req, 'session.recap.draft', String(s.id), recap.by);
    res.json({ recap, recap_updated_at: at });
  } catch (e) { next(e); }
});

recordingsRouter.put('/sessions/:id/recap', async (req, res, next) => {
  try {
    const s = await sessionOf(req.params.id);
    if (!s) return res.status(404).json({ error: 'Not found.' });
    if (stale(s, req.body?.since)) return res.status(409).json({ error: STALE });
    const recap = { ...cleanRecap(req.body || {}), by: s.recap?.by || 'admin', edited: true };
    const at = (await q('UPDATE sessions SET recap=$2, recap_updated_at=now(), recap_updated_by=$3 WHERE id=$1 RETURNING recap_updated_at', [s.id, JSON.stringify(recap), req.user.id])).rows[0].recap_updated_at;
    await audit(req, 'session.recap.edit', String(s.id), '');
    res.json({ recap, recap_updated_at: at });
  } catch (e) { next(e); }
});

// Send to the people the admin ticks (all by default). Each finds it on Home ("From your sessions"). Sending again updates it.
recordingsRouter.post('/sessions/:id/recap/send', async (req, res, next) => {
  try {
    const s = await sessionOf(req.params.id);
    if (!s) return res.status(404).json({ error: 'Not found.' });
    if (!s.recap || !(s.recap.takeaways?.length || s.recap.summary)) return bad(res, 'Write the recap first.');
    if (!(s.user_ids || []).length) return bad(res, 'Say who took part first: nobody would receive it.');
    if (stale(s, req.body?.since)) return res.status(409).json({ error: STALE });
    const asked = Array.isArray(req.body?.to) ? req.body.to.map(Number) : s.user_ids;
    const to = s.user_ids.filter((u) => asked.includes(u));
    if (!to.length) return bad(res, 'Tick at least one person to send it to.');
    const recap = { ...cleanRecap(s.recap), by: s.recap.by }, text = recapText(recap);
    let n = 0;
    for (const uid of to) {
      const ex = (await q('SELECT id FROM inputs WHERE user_id=$1 AND session_id=$2', [uid, s.id])).rows[0];
      if (ex) await q('UPDATE inputs SET shared_summary=$2, recap=$3, seen_at=NULL, author_id=$4 WHERE id=$1', [ex.id, text, JSON.stringify(recap), req.user.id]);
      else await q(`INSERT INTO inputs (user_id,author_id,kind,happened_on,title,body,shared_summary,recap,session_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [uid, req.user.id, s.kind === 'one_to_one' ? 'one_to_one' : 'other', localDay(s.happened_on), clip(s.title, 200), 'Recap sent from Session recordings.', text, JSON.stringify(recap), s.id]);
      n++;
    }
    await q('UPDATE sessions SET recap_sent_at=now(), recap_sent_by=$2, recap_skipped_at=NULL WHERE id=$1', [s.id, req.user.id]);
    await audit(req, 'session.recap.send', String(s.id), `${n} of ${s.user_ids.length} people`);
    res.json({ ok: true, sent: n });
  } catch (e) { next(e); }
});

/** Take a sent recap back from everyone's Home. The draft stays, to fix and send again. */
export async function withdrawRecaps(sessionId) {
  const r = await q('UPDATE inputs SET recap=NULL, shared_summary=NULL WHERE session_id=$1 AND recap IS NOT NULL', [sessionId]);
  await q('UPDATE sessions SET recap_sent_at=NULL, recap_sent_by=NULL WHERE id=$1', [sessionId]);
  return r.rowCount;
}
recordingsRouter.post('/sessions/:id/recap/withdraw', async (req, res, next) => {
  try {
    const s = await sessionOf(req.params.id);
    if (!s) return res.status(404).json({ error: 'Not found.' });
    const n = await withdrawRecaps(s.id);
    await audit(req, 'session.recap.withdraw', String(s.id), `${n} people`);
    res.json({ ok: true, withdrawn: n });
  } catch (e) { next(e); }
});

// "No recap needed": the session leaves Today and the waiting list. Undone by drafting or with skip=false.
recordingsRouter.post('/sessions/:id/recap/skip', async (req, res, next) => {
  try {
    const on = req.body?.skip !== false;
    const r = await q(`UPDATE sessions SET recap_skipped_at=${on ? 'now()' : 'NULL'} WHERE id=$1 AND kind<>'product' RETURNING id`, [Number(req.params.id)]);
    if (!r.rowCount) return res.status(404).json({ error: 'Not found.' });
    await audit(req, on ? 'session.recap.skip' : 'session.recap.unskip', String(req.params.id), '');
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Who took part, fixed after the upload. Someone taken off keeps nothing: their sent recap is withdrawn.
recordingsRouter.put('/sessions/:id/people', async (req, res, next) => {
  try {
    const s = await sessionOf(req.params.id);
    if (!s) return res.status(404).json({ error: 'Not found.' });
    if (s.kind === 'product') return bad(res, 'A product recording is for everyone: there is nobody to pick.');
    const ids = Array.isArray(req.body?.user_ids) ? [...new Set(req.body.user_ids.map(Number).filter(Number.isInteger))].slice(0, 100) : [];
    if (s.kind === 'one_to_one' && ids.length !== 1) return bad(res, 'A 1:1 is with one trainee: choose who.');
    const known = (await q('SELECT id FROM users WHERE id = ANY($1)', [ids])).rows.map((x) => x.id);
    if (known.length !== ids.length) return bad(res, 'Someone in that list no longer exists.');
    const gone = (s.user_ids || []).filter((u) => !ids.includes(u));
    if (gone.length) await q('UPDATE inputs SET recap=NULL, shared_summary=NULL WHERE session_id=$1 AND user_id = ANY($2)', [s.id, gone]);
    // Someone added after a send hasn't received it: the session asks for a send again (only they're new to it).
    const added = ids.filter((u) => !(s.user_ids || []).includes(u));
    await q(`UPDATE sessions SET user_ids=$2${added.length && s.recap_sent_at ? ', recap_sent_at=NULL' : ''} WHERE id=$1`, [s.id, ids]);
    await audit(req, 'session.people', String(s.id), `${ids.length} people${gone.length ? `, ${gone.length} removed` : ''}`);
    res.json({ ok: true, removed: gone.length, added: added.length });
  } catch (e) { next(e); }
});

// The video link of a product recording (pasted: the file itself isn't kept). Whether the video goes into the
// courses is decided on the review, so saving the link never ticks it on by itself.
recordingsRouter.put('/sessions/:id/video', async (req, res, next) => {
  try {
    const url = String(req.body?.url || '').trim();
    if (url && !/^https:\/\/\S+$/.test(url)) return bad(res, 'The link must start with https://');
    const cur = await sessionOf(req.params.id);
    if (!cur) return res.status(404).json({ error: 'Not found.' });
    const r = cur.release_id ? (await q('SELECT extras,status FROM releases WHERE id=$1', [cur.release_id])).rows[0] : null;
    if (r && r.status !== 'review') return res.status(409).json({ error: 'The course changes are already applied: undo them on the review first, then change the link.' });
    await q('UPDATE sessions SET video_url=$2 WHERE id=$1', [cur.id, url || null]);
    if (r) { const ex = r.extras || {}; ex.learn = { ...(ex.learn || { title: `Recording: ${cur.title}`, mode: 'add', modules: [], on: false }), url, on: !!url && !!ex.learn?.on }; await q('UPDATE releases SET extras=$2 WHERE id=$1', [cur.release_id, JSON.stringify(ex)]); }
    await audit(req, 'session.video', String(cur.id), url ? 'link set' : 'link removed');
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ------------------------------------------------------------------ the trainee profile at a glance
recordingsRouter.get('/trainees/:id/glance', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return bad(res, 'Invalid id.');
    const ctx = await loadContext(id);
    const u = ctx.users.find((x) => x.id === id); if (!u) return res.status(404).json({ error: 'Not found.' });
    const acct = (await q('SELECT last_login_at,track,stage FROM users WHERE id=$1', [id])).rows[0] || {};
    const planQ = () => q("SELECT id,version,status,data,started_on,approved_at FROM plans WHERE user_id=$1 AND status IN ('draft','approved') ORDER BY version DESC", [id]);
    let plans = (await planQ()).rows;
    // A profile view only builds a plan when there is none yet; the Plan tab and the Team page keep plans current.
    if (!plans.length) { await refreshPlan(id).catch(() => {}); plans = (await planQ()).rows; }
    const approved = plans.find((p) => p.status === 'approved'), draft = plans.find((p) => p.status === 'draft');
    const st = approved ? liveState(u, approved, ctx) : draft ? liveState(u, { ...draft, started_on: null }, ctx) : null;
    const levels = (st?.levels || []).map((l) => ({ scenario: l.scenario, label: l.label, short: l.short, now: l.now, baseline: l.baseline, target: l.target, focus: l.focus }));
    const withData = levels.filter((l) => l.now != null);
    const strong = withData.filter((l) => l.now >= l.target).sort((a, b) => b.now - a.now);
    const gaps = withData.filter((l) => l.now < l.target).sort((a, b) => (a.now - a.target) - (b.now - b.target));
    const awaiting = st ? st.items.filter((i) => i.signoff && i.done && !i.signed_off).map((i) => i.title) : [];
    const sessions = (await q(`SELECT s.id,s.kind,s.title,s.happened_on,s.status,s.recap IS NOT NULL AS has_recap,s.recap_sent_at,s.recap_skipped_at,
        (SELECT count(*) FROM jsonb_array_elements(s.findings) f)::int AS questions,
        (SELECT count(*) FROM jsonb_array_elements(s.findings) f WHERE f->>'coverage'='gap')::int AS gaps, s.signals,
        i.recap IS NOT NULL AS received, i.seen_at, count(*) OVER () AS total
      FROM sessions s LEFT JOIN inputs i ON i.session_id=s.id AND i.user_id=$1
      WHERE $1 = ANY(s.user_ids) ORDER BY s.happened_on DESC, s.id DESC LIMIT 8`, [id])).rows;
    const inputs = (await q(`SELECT id,kind,happened_on,title,signals,session_id,recap IS NOT NULL AS recap,seen_at FROM inputs WHERE user_id=$1 ORDER BY happened_on DESC, id DESC LIMIT 12`, [id])).rows;
    // Their messages to the KUDO Trainer, answered or not: whoever covers sees the whole conversation.
    const messages = (await q('SELECT m.id,m.kind,m.text,m.status,m.reply,m.replied_at,m.created_at,u.name AS replied_by FROM trainer_messages m LEFT JOIN users u ON u.id=m.replied_by WHERE m.user_id=$1 ORDER BY m.created_at DESC LIMIT 6', [id])).rows;
    const lastAct = (await q('SELECT greatest((SELECT max(created_at) FROM quiz_attempts WHERE user_id=$1), (SELECT max(created_at) FROM submissions WHERE user_id=$1)) AS at', [id]).catch(() => ({ rows: [{}] }))).rows[0]?.at || null;
    const lastLive = ctx.latestRound ? ctx.latestRound(id, 'live') : null;
    // What a KUDO Trainer can do now, most useful first.
    const todo = [];
    if (draft) todo.push({ what: approved ? 'Approve the changes to their plan' : 'Approve their plan so their 12 weeks can start', tab: 'programme', tone: 'coral' });
    if (awaiting.length) todo.push({ what: `Sign off ${awaiting.length} practice task${awaiting.length > 1 ? 's' : ''}: ${clip(awaiting.join(', '), 120)}`, tab: 'programme', tone: 'amber' });
    for (const s of sessions.filter((x) => x.kind !== 'product' && x.status === 'ready' && !x.recap_sent_at && !x.recap_skipped_at).slice(0, 2)) todo.push({ what: `Send the recap of "${clip(s.title, 60)}"`, href: `#session-${s.id}`, tone: 'blue' });
    for (const i of (st?.jackNext || [])) todo.push({ what: `Their plan needs you for: ${i.title.replace(/ with your KUDO Trainer/i, '')}`, tab: 'programme', tone: 'blue' });
    if (st?.progress?.pace === 'behind') todo.push({ what: 'They are behind pace: plan a short 1:1 to unblock them', tab: 'inputs', tone: 'coral' });
    if (!acct.last_login_at) todo.push({ what: 'They haven\'t signed in yet: send them their sign-in details', tab: 'profile', tone: 'grey' });
    res.json({
      user: { id: u.id, name: u.name, team: u.team, region: u.region, last_login_at: acct.last_login_at || null, track: acct.track || 'client', stage: acct.stage || null },
      plan: approved ? 'approved' : draft ? 'draft' : 'none', changesWaiting: !!(approved && draft),
      week: st?.notStarted ? null : st?.week || null, notStarted: !!st?.notStarted, weeks: st?.weeks || 12, started_on: approved?.started_on || null, kind: st?.kind || null,
      progress: st?.progress || null, readiness: st?.readiness || null, target: levels.length ? Math.round(levels.reduce((t, l) => t + l.target, 0) / levels.length) : null,
      trajectory: st?.trajectory || [], levels, strong: strong.slice(0, 4), gaps: gaps.slice(0, 4),
      theirNext: (st?.next || []).map((i) => ({ title: i.title, week: i.week })), todo: todo.slice(0, 6), awaiting,
      sessionsTotal: Number(sessions[0]?.total || 0), sessions: sessions.map((s) => ({ ...s, total: undefined, signals: (s.signals || []).map((x) => ({ scenario: x.scenario, rating: x.rating, label: SCENARIOS.find((c) => c.key === x.scenario)?.short || x.scenario })) })),
      inputs, messages, lastActivity: lastAct, lastTest: lastLive ? { label: lastLive.label, taken_on: lastLive.taken_on } : null,
    });
  } catch (e) { next(e); }
});

// ------------------------------------------------------------------ routes (trainee)
async function recapsOf(userId) {
  const r = await q("SELECT id,title,happened_on,recap,seen_at FROM inputs WHERE user_id=$1 AND recap IS NOT NULL ORDER BY happened_on DESC, id DESC LIMIT 20", [userId]);
  return r.rows.map((x) => ({ id: x.id, title: x.title, happened_on: x.happened_on, recap: { summary: x.recap.summary, takeaways: x.recap.takeaways || [], answers: x.recap.answers || [], next: x.recap.next || [] }, isNew: !x.seen_at }));
}
// Admin: what a trainee sees (View as trainee).
recordingsRouter.get('/trainees/:id/session-recaps', async (req, res, next) => { try { res.json({ recaps: await recapsOf(Number(req.params.id)) }); } catch (e) { next(e); } });
export const meRecapsRouter = Router();
meRecapsRouter.get('/session-recaps', async (req, res, next) => { try { res.json({ recaps: await recapsOf(req.user.id) }); } catch (e) { next(e); } });
meRecapsRouter.post('/session-recaps/:id/seen', async (req, res, next) => {
  try { await q('UPDATE inputs SET seen_at=now() WHERE id=$1 AND user_id=$2 AND seen_at IS NULL', [Number(req.params.id), req.user.id]); res.json({ ok: true }); } catch (e) { next(e); }
});

export { claudeOn };
