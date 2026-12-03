// Targets per group (the person's team). An admin sets, on the Targets page, the knowledge level a team should reach:
// one general target, and optionally one per course. It applies right away to everyone on that team in the 12-week
// Program: their course targets, readiness ("courses at target") and KUDOG's answers all read it, with no new plan.
// When unsure, the admin describes in plain English what the team should be able to do and KUDOG suggests targets
// (Claude when ANTHROPIC_API_KEY is set, otherwise built-in rules).
import { Router } from 'express';
import { q, audit } from './db.js';
import { SCENARIOS, SCENARIO_KEYS, TEAMS } from './scenarios.js';
import { MODULE_BY_KEY, MODULE_FOR_SCENARIO } from './curriculum.js';
import { loadContext, computeLevels, targetFor, targetsFor, getSettings } from './engine.js';
import { practice, inScope } from './scope.js';

export const targetsRouter = Router();
// Practice mode keeps its own copy: team targets set there only apply to the test trainees.
const keyOf = () => (practice() ? 'group_targets_practice' : 'group_targets');
const LO = 40, HI = 100;
const clampT = (n) => Math.max(LO, Math.min(HI, Math.round(Number(n))));
const depthOf = (s) => MODULE_BY_KEY[MODULE_FOR_SCENARIO[s]]?.depth || 'setup';
const okNum = (v) => v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v));

async function readAll() { return (await q('SELECT value FROM app_settings WHERE key=$1', [keyOf()])).rows[0]?.value || {}; }
async function writeAll(v) { await q("INSERT INTO app_settings (key,value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [keyOf(), v]); }

/** One card per team: who is in it, where they are now (average per course) and the targets that apply. */
targetsRouter.get('/group-targets', async (_req, res, next) => {
  try {
    const ctx = await loadContext();
    const all = (practice() ? ctx.settings.groupTargetsPractice : ctx.settings.groupTargets) || {};
    const inProgram = (u) => inScope(u.is_demo) && (u.track || 'client') === 'client' && u.stage !== 'onboarding';
    // Only the teams of the list: someone with no team, or one outside the list ("Admin"), is named apart so it gets fixed.
    const teams = TEAMS;
    const unlisted = ctx.users.filter((u) => inProgram(u) && !TEAMS.includes(u.team)).map((u) => ({ id: u.id, name: u.name, team: u.team || null }));
    const out = teams.map((team) => {
      const members = ctx.users.filter((u) => inProgram(u) && u.team === team);
      const g = all[team] || {};
      const tgs = targetsFor({ team, is_demo: practice() }, ctx.settings);
      const lv = members.map((u) => computeLevels(u, ctx).per);
      const avg = (s) => (lv.length ? Math.round(lv.reduce((t, p) => t + p[s].est, 0) / lv.length) : null);
      const courses = SCENARIOS.map((s) => ({ scenario: s.key, label: s.label, short: s.short, depth: depthOf(s.key), target: tgs[s.key], byHand: okNum(g.courses?.[s.key]), now: avg(s.key) }));
      const nows = courses.map((c) => c.now).filter((v) => v != null);
      return {
        team, members: members.length, set: okNum(g.general) || Object.keys(g.courses || {}).length > 0,
        general: okNum(g.general) ? Number(g.general) : ctx.settings.target, description: g.description || '',
        updated_at: g.updated_at || null, updated_by: g.updated_by || null,
        now: nows.length ? Math.round(nows.reduce((a, b) => a + b, 0) / nows.length) : null,
        courses,
      };
    });
    res.json({ programTarget: ctx.settings.target, offsets: { handover: 10, know: 20 }, ai: !!process.env.ANTHROPIC_API_KEY, teams: out, unlisted });
  } catch (e) { next(e); }
});

/** Save one team's targets. general: number or null (back to the Program target); courses: {scenario: number}. */
targetsRouter.put('/group-targets/:team', async (req, res, next) => {
  try {
    const team = String(req.params.team || '').trim().slice(0, 80);
    if (!team) return res.status(400).json({ error: 'Which team?' });
    const b = req.body || {};
    const all = await readAll();
    if (b.reset) { delete all[team]; await writeAll(all); await audit(req, 'targets.group', team, 'back to the Program target'); return res.json({ ok: true }); }
    const courses = {};
    for (const [k, v] of Object.entries(b.courses || {})) if (SCENARIO_KEYS.includes(k) && okNum(v)) courses[k] = clampT(v);
    all[team] = {
      general: okNum(b.general) ? clampT(b.general) : null, courses,
      description: String(b.description || '').trim().slice(0, 2000),
      updated_at: new Date().toISOString(), updated_by: req.user?.email || null,
    };
    await writeAll(all);
    await audit(req, 'targets.group', team, `general ${all[team].general ?? 'Program'}%, ${Object.keys(courses).length} set by course`);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ---------------------------------------------------------------- suggestions
const WORDS = {
  // What the description asks of the team, strongest first. Each maps to a general target.
  levels: [
    [/\b(expert|independent(ly)?|on their own|without help|troubleshoot|run (the )?event|run (it|them) (alone|themselves)|configure|set (it |them )?up|hands[- ]on)\b/i, 85, 'set up and run sessions on their own'],
    [/\b(explain|position|pitch|sell|demo|qualify|answer (client )?questions|scope|propose|recommend)\b/i, 75, 'explain and position KUDO to clients and know when to hand over'],
    [/\b(aware|awareness|basic|basics|overview|familiar|know (what|that)|understand (the )?(concept|basics)|high[- ]level)\b/i, 65, 'know what each solution is and who it is for'],
  ],
  less: /\b(no need|don'?t need|do not need|not (needed|required|expected)|less|lower|light(er)?|only (aware|know))\b/i,
  more: /\b(must|critical|key|deep(ly)?|master|strong(ly)?|fully|expert|priority|focus)\b/i,
};
const ALIASES = {
  teams: ['teams', 'microsoft teams', 'ms teams'], onsite: ['onsite', 'on-site', 'in person', 'in-person', 'venue'], zoom: ['zoom'],
  hybrid: ['hybrid'], platform: ['kudo platform', 'meeting platform', 'platform', 'kudo meeting'], widget: ['widget', 'on24', 'bizzabo', '3rd party', 'third-party', 'third party'],
  external: ['external', 'google meet', 'webex'], meetnow: ['meet now'], rtmp: ['rtmp', 'youtube', 'facebook', 'streaming'],
  hls: ['hls', 'web page', 'webpage', 'broadcast'], hi: ['human interpretation', 'interpreters', 'interpretation', 'interpreter'], ai: ['ai translation', 'ai speech', 'ai', 'captions', 'machine translation'],
};

/** Built-in rules: the strongest ability the description names sets the general target; courses it names are raised
 *  (or lowered when the sentence says they are not needed). */
export function ruleSuggest(description, programTarget = 80) {
  const text = String(description || '');
  let general = programTarget, why = 'Nothing in the description points away from the Program target, so it stays.';
  for (const [re, v, what] of WORDS.levels) if (re.test(text)) { general = v; why = `The description asks the team to ${what}: ${v}% fits that.`; break; }
  if (WORDS.more.test(text) && general < 90) { general += 5; why += ' It stresses depth, so 5 points higher.'; }
  const courses = {}, named = [];
  const sentences = text.split(/(?<=[.!?;\n])/);
  for (const [k, names] of Object.entries(ALIASES)) {
    const re = new RegExp(`\\b(${names.map((n) => n.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')).join('|')})\\b`, 'i');
    const sent = sentences.find((x) => re.test(x));
    if (!sent) continue;
    const lower = WORDS.less.test(sent);
    courses[k] = clampT(lower ? targetFor(depthOf(k), general) - 15 : Math.max(targetFor(depthOf(k), general) + 5, general));
    named.push(`${SCENARIOS.find((s) => s.key === k).short} ${lower ? 'lower' : 'higher'}`);
  }
  if (named.length) why += ` Courses named: ${named.join(', ')}.`;
  return { general: clampT(general), courses, why, by: 'rules' };
}

async function claudeSuggest(team, description, programTarget, nowBy) {
  const key = process.env.ANTHROPIC_API_KEY; if (!key) return null;
  const list = SCENARIOS.map((s) => `- ${s.key}: ${s.label} (depth: ${depthOf(s.key)}${nowBy[s.key] != null ? `, team average now ${nowBy[s.key]}%` : ''})`).join('\n');
  const system = `You help the admin of the KUDO Academy set knowledge targets for a group of KUDO employees. KUDO is a multilingual meeting platform (human interpretation and AI speech translation).
Targets are percentages (${LO} to ${HI}) of the knowledge a trainee should reach in each course by the end of the 12-week Program. The Program default is ${programTarget}%. By default a course the team hands over to Technical Support is 10 points lower than the general target and a "know" course 20 lower.
Guide: 60-65% = knows what it is and who it is for; 70-75% = can explain and position it and knows when to hand over; 80-85% = can set it up and run it with the client; 90%+ = expert, can troubleshoot and teach others.
Read the admin's description. Answer with JSON only, no prose around it: {"general": number, "courses": {"<course key>": number}, "why": "two short sentences in plain American English, addressed to the admin"}.
Only list a course in "courses" when the description clearly makes it different from what the general target gives. Always write the brand as KUDO.`;
  const user = `Team: ${team}\nCourses:\n${list}\n\nWhat the admin wrote about this team:\n"""${String(description).slice(0, 2000)}"""`;
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: process.env.COACH_MODEL || 'claude-sonnet-5-5', max_tokens: 500, system, messages: [{ role: 'user', content: user }] }),
    signal: AbortSignal.timeout(25000),
  });
  if (!r.ok) throw new Error(`Claude ${r.status}`);
  const j = await r.json();
  const raw = (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  const m = raw.match(/\{[\s\S]*\}/); if (!m) return null;
  const o = JSON.parse(m[0]);
  if (!okNum(o.general)) return null;
  const courses = {};
  for (const [k, v] of Object.entries(o.courses || {})) if (SCENARIO_KEYS.includes(k) && okNum(v)) courses[k] = clampT(v);
  return { general: clampT(o.general), courses, why: String(o.why || '').slice(0, 600), by: 'claude' };
}

/** Suggest targets from a plain-English description. Nothing is saved: the admin reviews, adjusts and saves. */
targetsRouter.post('/group-targets/suggest', async (req, res, next) => {
  try {
    const team = String(req.body?.team || '').trim().slice(0, 80);
    const description = String(req.body?.description || '').trim();
    if (description.length < 10) return res.status(400).json({ error: 'Describe in a sentence or two what this team should be able to do.' });
    const settings = await getSettings();
    const nowBy = req.body?.now && typeof req.body.now === 'object' ? req.body.now : {};
    let out = null;
    try { out = await claudeSuggest(team, description, settings.target, nowBy); } catch (e) { console.error('targets suggest:', e.message); }
    res.json(out || ruleSuggest(description, settings.target));
  } catch (e) { next(e); }
});
