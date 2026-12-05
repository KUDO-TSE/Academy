// The programme engine. It turns the inputs we hold about a trainee (Self Assessment, knowledge test, missed questions,
// profile, in-app checks, practice sign-offs and the Academy team's inputs such as 1:1 notes or call reviews) into:
//   1. a level estimate per scenario (where you are now),
//   2. a 12-week personal plan in three months (what the next three months look like),
//   3. a projection (where you will be at the end).
// Plans are versioned. A new structure is saved as a draft and only reaches the trainee once the Academy owner approves it.
// Progress (ticks, check scores, levels) is live and never needs approval.
// Design notes (from evidence-based training practice): diagnose first, then a roadmap ordered by personal priority;
// advance on mastery (80% on a check); retrieval practice and feedback after every lesson; spaced review weeks later;
// practice that produces proof; coaching where the gap is largest; a final transfer task (mock client call) and a retest.
import { q } from './db.js';
import { SCENARIOS, SCENARIO_KEYS, CRITICAL_STEPS } from './scenarios.js';
import { MODULES, MODULE_BY_KEY, MODULE_FOR_SCENARIO, DEPTH, TRAINEE_MODULES } from './curriculum.js';
import { TRACKS, trackOf, isSelfServe, CONCEPT_AREAS } from './tracks.js';
import { POOLS } from './assess.js';
import { computePriorities, latestByUser } from './scoring.js';
import { WALKTHROUGHS, EXPLAIN } from './curriculum-extra.js';
import { SANDBOX } from './sandboxes.js';
import { inScope } from './scope.js';
export const PROGRAM_OPENS = '2026-12-17'; // the reveal: no 12-week plan starts before it

export const PASS = 0.8;
export const WEEKS = 12;
export const DEFAULT_SETTINGS = {
  goal: 'Be the person clients trust with KUDO: set up and run every scenario your role covers, and know exactly when to hand over to Technical Support.',
  target: 80,
};
export const PHASES = [
  { n: 1, name: 'Month 1', short: 'Month 1', weeks: [1, 4], aim: 'The KUDO Meeting Platform and your focus courses.' },
  { n: 2, name: 'Month 2', short: 'Month 2', weeks: [5, 8], aim: 'Four more courses, by priority, with spaced reviews of your focus courses.' },
  { n: 3, name: 'Month 3', short: 'Month 3', weeks: [9, 12], aim: 'The last four courses, the capstone mock client call, final refreshers and the Final knowledge test.' },
];
const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const round = (n) => Math.round(n);
export const band = (v, target = 80) => (v == null ? { key: 'none', label: 'No data' } : v >= target ? { key: 'ready', label: 'Ready' } : v >= target - 10 ? { key: 'nearly', label: 'Nearly there' } : v >= 50 ? { key: 'developing', label: 'Developing' } : { key: 'gap', label: 'Gap' });
const PREF_TIP = {
  'Short Videos': 'Start with the explainer video, then read the lesson.',
  'Written Guides & Articles': 'Start with the lesson, then the Help Center articles.',
  'Practicing real scenarios / Roleplay with a colleague': 'Do the practice task first with a colleague, then read the lesson to fill the gaps.',
  'Live Sessions': 'Ask your KUDO Trainer for a live walkthrough of this scenario at the next team session.',
  '1:1 Coaching': 'Bring your questions to your coaching session with your KUDO Trainer.',
};
const SIGNAL_EFFECT = { gap: (v) => Math.min(v, 45), developing: (v) => clamp(v, 50, 69), solid: (v) => Math.max(v, 80) };
// Target per depth level: you need less on a scenario you hand over than on one you run yourself.
export const targetFor = (depth, target) => (depth === 'handover' ? target - 10 : depth === 'know' ? target - 20 : target);
const depthOf = (s) => MODULE_BY_KEY[MODULE_FOR_SCENARIO[s]]?.depth || 'setup';
const label = (k) => SCENARIOS.find((s) => s.key === k)?.label || k;
const short = (k) => SCENARIOS.find((s) => s.key === k)?.short || k;

export async function getSettings() {
  const [r, g, gp] = await Promise.all([q("SELECT value FROM app_settings WHERE key='programme'"), q("SELECT value FROM app_settings WHERE key='group_targets'"), q("SELECT value FROM app_settings WHERE key='group_targets_practice'")]);
  return { ...DEFAULT_SETTINGS, ...(r.rows[0]?.value || {}), groupTargets: g.rows[0]?.value || {}, groupTargetsPractice: gp.rows[0]?.value || {} };
}

/** The target an admin set for a group (the person's team) on the Targets page, or null when the team has none. */
export const groupTargetOf = (u, settings) => {
  // Test trainees follow the practice copy (set in practice mode), real people the real one.
  const g = (u?.is_demo ? settings?.groupTargetsPractice : settings?.groupTargets)?.[u?.team];
  return g && (g.general != null || Object.keys(g.courses || {}).length) ? g : null;
};
/** Target per course for this person: the team's targets when an admin set them, otherwise the Program target by depth.
 *  A course set by hand on the Targets page wins; the others follow the team's general target, less for courses
 *  you hand over. */
export function targetsFor(u, settings) {
  const g = groupTargetOf(u, settings);
  const base = g?.general ?? settings.target;
  return Object.fromEntries(SCENARIO_KEYS.map((s) => [s, clamp(Math.round(g?.courses?.[s] ?? targetFor(depthOf(s), base)), 30, 100)]));
}

/** Load everything the engine needs, for one user or for all trainees. */
export async function loadContext(userId = null) {
  const [users, scoreRows, rounds, qres, attempts, inputs, progress, crit, settings, subs, surveys, sbx] = await Promise.all([
    q(`SELECT id,name,email,region,team,weight,demand_scenario,struggle_scenarios,profile,plan_overrides,is_demo,role,is_trainee,last_login_at,track,stage,background,access_locked,opens_on
         FROM users WHERE (role='trainee' OR is_trainee) AND active ORDER BY name`),
    q(`SELECT s.user_id,s.scenario,s.pct,s.correct,s.total,r.kind,r.sort,r.id AS round_id,r.taken_on FROM scores s JOIN rounds r ON r.id=s.round_id`),
    q('SELECT id,key,label,kind,taken_on,sort FROM rounds ORDER BY sort,id'),
    q(`SELECT qr.user_id, qr.round_id, qr.qnum, qr.correct, qu.scenario, qu.question, qu.answer
         FROM question_results qr JOIN questions qu ON qu.round_id=qr.round_id AND qu.qnum=qr.qnum`),
    q(`SELECT id,user_id,module_key,item_key,correct::float AS correct,total,knowledge::float AS knowledge,kind,counts,answers,created_at FROM quiz_attempts ${userId ? 'WHERE user_id=$1' : ''} ORDER BY created_at`, userId ? [userId] : undefined),
    q(`SELECT id,user_id,kind,happened_on,title,link,signals,item_key,shared_summary,capstone,created_at,recap IS NOT NULL AS has_recap FROM inputs ${userId ? 'WHERE user_id=$1' : ''} ORDER BY happened_on, id`, userId ? [userId] : undefined),
    q(`SELECT user_id,item_key,status,note,signed_off_at,completed_at FROM plan_progress ${userId ? 'WHERE user_id=$1' : ''}`, userId ? [userId] : undefined),
    q('SELECT key, critical_steps FROM scenario_settings'),
    getSettings(),
    q(`SELECT id,user_id,module_key,kind,counts,status,rubric,auto,created_at FROM submissions ${userId ? 'WHERE user_id=$1' : ''} ORDER BY created_at`, userId ? [userId] : undefined),
    q(`SELECT user_id,created_at FROM survey_responses ${userId ? 'WHERE user_id=$1' : ''}`, userId ? [userId] : undefined),
    // Sandbox runs of record (the first run of each exercise): they count in the level like the other scored steps.
    q(`SELECT user_id,scenario,score,created_at FROM sandbox_runs WHERE record ${userId ? 'AND user_id=$1' : ''} ORDER BY created_at`, userId ? [userId] : undefined),
  ]);
  const critical = { ...CRITICAL_STEPS }; for (const r of crit.rows) critical[r.key] = r.critical_steps;
  // Team figures: the client-facing team in the Program only (not test accounts, other tracks or newcomers in Month 0).
  const real = users.rows.filter((u) => inScope(u.is_demo) && (u.track || 'client') === 'client' && u.stage !== 'onboarding');
  const self = latestByUser(scoreRows.rows, 'self'), live = latestByUser(scoreRows.rows, 'live');
  const teamPriority = Object.fromEntries(computePriorities({ users: real, selfByUser: self, liveByUser: live, critical }).map((p) => [p.scenario, p]));
  // How far self ratings sit above test scores across the team, used to correct self-only estimates.
  let sSum = 0, lSum = 0;
  for (const u of real) for (const s of SCENARIO_KEYS) { const a = self.get(u.id)?.[s], b = live.get(u.id)?.[s]; if (a && b && b.total) { sSum += a.pct; lSum += b.pct; } }
  const calibration = sSum ? clamp(lSum / sSum, 0.5, 1.1) : 0.85;
  const teamLive = {};
  for (const s of SCENARIO_KEYS) { const v = real.map((u) => live.get(u.id)?.[s]).filter((x) => x && x.total); teamLive[s] = v.length ? v.reduce((a, x) => a + x.correct, 0) / v.reduce((a, x) => a + x.total, 0) * 100 : 50; }
  const latestRound = (uid, kind) => { const rs = scoreRows.rows.filter((r) => r.user_id === uid && r.kind === kind).sort((a, b) => b.sort - a.sort); return rs[0] ? rounds.rows.find((r) => r.id === rs[0].round_id) : null; };
  const by = (rows) => { const m = new Map(); for (const r of rows) { if (!m.has(r.user_id)) m.set(r.user_id, []); m.get(r.user_id).push(r); } return m; };
  return {
    users: users.rows, self, live, rounds: rounds.rows, teamPriority, calibration, teamLive, settings, latestRound,
    qres: by(qres.rows), attempts: by(attempts.rows), inputs: by(inputs.rows), progress: by(progress.rows), subs: by(subs.rows), sbx: by(sbx.rows), surveys: new Set(surveys.rows.map((r) => r.user_id)),
  };
}

// A rubric as a 0-100 score: each scored criterion 1 to 3. Clear and confident counts for Explain it; a quick recall has
// no clarity score (null), so it is left out there.
export const explainScore = (r) => { const k = ['accurate', 'complete', 'clear', 'handover'].filter((x) => [1, 2, 3].includes(r?.[x])); return k.length ? ((k.reduce((t, x) => t + r[x], 0) / k.length - 1) / 2) * 100 : null; };

/** Where the trainee is now: a 0-100 estimate per scenario, with where it came from. */
export function computeLevels(u, ctx, { forPlanning = false } = {}) {
  const self = ctx.self.get(u.id) || {}, live = ctx.live.get(u.id) || {};
  const liveRound = ctx.latestRound(u.id, 'live'), selfRound = ctx.latestRound(u.id, 'self');
  const since = liveRound?.taken_on || selfRound?.taken_on || null;
  const lo = live.overall, so = self.overall;
  const per = {};
  for (const s of SCENARIO_KEYS) {
    const sp = self[s]?.pct ?? null, lv = live[s];
    const prior = clamp(sp != null ? sp * ctx.calibration : ctx.teamLive[s]);
    let est, source, note;
    if (lv && lv.total) { est = (lv.correct * 100 + 1.5 * prior) / (lv.total + 1.5); source = 'test'; note = `${lv.correct}/${lv.total} on the knowledge test`; }
    else if (lo && lo.pct != null && sp != null && so?.pct) { est = clamp(sp * (lo.pct / so.pct)); source = 'estimated'; note = 'Estimated from your overall test score and your Self Assessment'; }
    else if (lo && lo.pct != null) { est = lo.pct; source = 'estimated'; note = 'Estimated from your overall test score'; }
    else if (sp != null) { est = sp * ctx.calibration; source = 'self'; note = 'Estimated from your Self Assessment, adjusted to how the team scored on the test'; }
    else { est = ctx.teamLive[s]; source = 'none'; note = 'No result yet: team average used'; }
    per[s] = { scenario: s, baseline: round(est), est, source, note, self: sp, live: lv?.total ? round(lv.pct) : null, history: [] };
  }
  // Events after the latest assessment, in order.
  const after = (d) => !since || new Date(d) >= new Date(since);
  const events = [];
  // Only results of record count: the first attempt in the cycle. Retakes are practice.
  for (const a of ctx.attempts.get(u.id) || []) if (after(a.created_at) && a.counts !== false) events.push({ at: a.created_at, type: 'attempt', a });
  for (const i of ctx.inputs.get(u.id) || []) if (after(i.happened_on)) events.push({ at: i.happened_on, type: 'input', i });
  // Explain-it recordings of record count like a test: the automatic score, replaced by the KUDO Trainer's when they review it.
  for (const sb of ctx.subs.get(u.id) || []) if ((sb.kind || 'explain') === 'explain' && sb.counts !== false && ['auto', 'reviewed'].includes(sb.status) && sb.rubric && after(sb.created_at)) events.push({ at: sb.created_at, type: 'explain', sb });
  // Practise counts too: the quick recall or spoken practice task of record, and each sandbox exercise's first run.
  for (const sb of ctx.subs.get(u.id) || []) if (sb.kind === 'practice' && sb.counts !== false && ['auto', 'reviewed'].includes(sb.status) && sb.rubric && after(sb.created_at)) events.push({ at: sb.created_at, type: 'practice', module: sb.module_key, score: explainScore(sb.rubric), what: 'Practice', reviewed: sb.status === 'reviewed' });
  for (const r of ctx.sbx?.get(u.id) || []) if (SANDBOX[r.scenario] && r.score != null && after(r.created_at)) events.push({ at: r.created_at, type: 'practice', module: SANDBOX[r.scenario], score: r.score, what: 'Sandbox' });
  events.sort((x, y) => new Date(x.at) - new Date(y.at));
  for (const e of events) {
    if (e.type === 'attempt') {
      const a = e.a;
      if (a.module_key === 'baseline') {
        for (const s of SCENARIO_KEYS) {
          const mine = (a.answers || []).filter((x) => x.scenario === s);
          if (!mine.length) continue;
          const sc = (mine.reduce((t, x) => t + (x.knowledge ?? (x.ok ? 1 : 0)), 0) / mine.length) * 100;
          const from = per[s].est;
          per[s].est = 0.65 * per[s].est + 0.35 * sc; per[s].history.push({ at: a.created_at, what: 'Baseline check', v: round(per[s].est), from: round(from), score: round(sc), module: 'baseline', kind: 'baseline' });
          if (per[s].source !== 'test') { per[s].source = 'check'; per[s].note = 'Updated by your baseline check'; }
        }
        continue;
      }
      const s = MODULE_BY_KEY[a.module_key]?.scenario; if (!s || forPlanning || a.kind === 'challenge' || a.kind === 'spaced') continue;
      // The level uses the certainty-adjusted score: a lucky low-certainty answer counts half.
      const sc = ((a.knowledge ?? a.correct) / a.total) * 100;
      const w = a.kind === 'scenario' ? 0.4 : 0.6;
      const from = per[s].est;
      per[s].est = (1 - w) * per[s].est + w * sc; per[s].source = 'check';
      per[s].note = a.kind === 'scenario' ? `Updated by your ${short(s)} Decide exercise` : `Updated by your ${MODULE_BY_KEY[a.module_key].title} course test`;
      per[s].history.push({ at: a.created_at, what: a.kind === 'scenario' ? 'Decide' : 'Course test', v: round(per[s].est), from: round(from), score: round(sc), module: a.module_key, kind: a.kind });
    } else if (e.type === 'explain' && !forPlanning) {
      const sb = e.sb, s = MODULE_BY_KEY[sb.module_key]?.scenario; if (!s) continue;
      const sc = explainScore(sb.rubric); if (sc == null) continue;
      const from = per[s].est, reviewed = sb.status === 'reviewed';
      per[s].est = 0.5 * per[s].est + 0.5 * sc; per[s].source = 'check';
      per[s].note = `Updated by your ${MODULE_BY_KEY[sb.module_key].title} Explain it${reviewed ? ', reviewed by your KUDO Trainer' : ''}`;
      per[s].history.push({ at: sb.created_at, what: 'Explain it', v: round(per[s].est), from: round(from), score: round(sc), module: sb.module_key, kind: 'explain', reviewed });
    } else if (e.type === 'practice' && !forPlanning) {
      const s = MODULE_BY_KEY[e.module]?.scenario; if (!s || e.score == null) continue;
      const from = per[s].est;
      per[s].est = 0.6 * per[s].est + 0.4 * e.score; per[s].source = 'check';
      per[s].note = `Updated by your ${MODULE_BY_KEY[e.module].title} ${e.what === 'Sandbox' ? 'sandbox exercise' : 'practice task'}`;
      per[s].history.push({ at: e.at, what: e.what, v: round(per[s].est), from: round(from), score: round(e.score), module: e.module, kind: 'practice', reviewed: !!e.reviewed });
    } else if (e.type === 'input' && forPlanning) {
      // The KUDO Trainer's 1:1 signals shape the plan; the level shown to the trainee moves only with test results.
      for (const sig of e.i.signals || []) {
        if (!per[sig.scenario] || !SIGNAL_EFFECT[sig.rating]) continue;
        per[sig.scenario].est = SIGNAL_EFFECT[sig.rating](per[sig.scenario].est); per[sig.scenario].source = 'coach';
        per[sig.scenario].note = `Updated after "${e.i.title}"`; per[sig.scenario].history.push({ at: e.i.happened_on, what: e.i.title, v: round(per[sig.scenario].est) });
      }
    }
  }
  for (const s of SCENARIO_KEYS) per[s].est = round(clamp(per[s].est));
  return { per, liveRound, selfRound, hasPerScenarioTest: SCENARIO_KEYS.some((s) => per[s].source === 'test') };
}

/** Personal priority per scenario: size of the gap, weighted by what the team needs and what this person's clients bring. */
export function personalPriority(u, levels, ctx) {
  const tgs = targetsFor(u, ctx.settings);
  return SCENARIO_KEYS.map((s) => {
    const L = levels.per[s];
    const tg = tgs[s];
    const gap = Math.max(0, tg - L.est) / tg;
    const teamP = ctx.teamPriority[s]?.priority ?? 30;
    const m = MODULE_BY_KEY[MODULE_FOR_SCENARIO[s]];
    const over = L.self != null && L.live != null && L.self - L.live >= 15;
    const under = L.self != null && L.live != null && L.live - L.self >= 15;
    let w = gap * (0.6 + 0.4 * teamP / 100);
    const why = [];
    if (u.demand_scenario === s) { w *= 1.4; why.push('the scenario your clients bring you most'); }
    if ((u.struggle_scenarios || []).includes(s)) { w *= 1.2; why.push('a topic you said you find hard'); }
    if (over) { w *= 1.15; why.push(`you rated yourself ${round(L.self)}% and scored ${L.live}%`); }
    if (m?.depth === 'handover') w *= 0.7;
    if ((ctx.teamPriority[s]?.tier ?? 3) === 1) why.push('a Tier 1 priority for the team');
    return { scenario: s, module: m?.key, weight: w, gap, gapPts: tg - L.est, over, under, why };
  }).sort((a, b) => b.weight - a.weight);
}

/** Build the plan structure (what gets approved). */
export const STABLE_POINTS = 15; // a level change smaller than this is within the noise of a 6-question check
/** A self-serve track (Marketing, Finance, Infosec, Engineering, everyone else): its courses one a week, Learn and
 *  Prove it only, at Know depth. No KUDO Trainer items, approved automatically. */
function buildTrackPlan(u, ctx) {
  const t = TRACKS[trackOf(u)];
  const items = [];
  t.courses.forEach((mk, i) => {
    const m = MODULE_BY_KEY[mk]; if (!m) return;
    const week = i + 1;
    items.push({ key: `${mk}.lesson`, kind: 'lesson', module: mk, scenario: m.scenario || null, phase: 1, week, title: `Learn: ${m.title}`, why: `Part of the ${t.label} track.`, owner: 'you', mandatory: true, minutes: Math.min(m.minutes || 30, 45) });
    items.push({ key: `${mk}.check`, kind: 'check', module: mk, scenario: m.scenario || null, phase: 1, week, title: `Prove it: ${m.title}`, why: 'A short check: your first attempt is the one that counts.', owner: 'you', mandatory: true, minutes: 10 });
  });
  const weeks = Math.max(1, t.courses.length);
  const phases = [{ n: 1, name: t.label, short: t.short, weeks: [1, weeks], aim: t.about }];
  const data = { built_at: new Date().toISOString(), track: trackOf(u), selfServe: true, target: ctx.settings.target, goal: `The ${t.label} track: ${t.about}`, phases, focus: [], items, skipped: [], targets: {}, projected: {}, baseline: {}, rationale: [`${t.label} track: self-serve, one course a week, approved automatically.`] };
  return { data, signature: JSON.stringify(['track', trackOf(u), items.map((i) => `${i.key}@${i.week}`)]), levels: null };
}

/** Month 0 for a client-facing newcomer: a welcome 1:1, what they bring, the concept check, KUDO essentials, the Learn
 *  step of the courses behind the concepts they missed, then the baseline check that opens their 12 weeks. */
function buildOnboardingPlan(u, ctx) {
  const items = [];
  const add = (it) => items.push({ owner: 'you', mandatory: true, minutes: 20, phase: 0, ...it });
  add({ key: 'welcome', kind: 'one_to_one', week: 1, title: 'Welcome 1:1 with your KUDO Trainer', why: 'Meet your KUDO Trainer, see how the Academy works and what your first month looks like.', owner: 'jack', minutes: 30 });
  add({ key: 'about', kind: 'about', week: 1, title: 'Tell us what you bring', why: 'Five quick questions about your background, so your first month skips what you already know.', minutes: 3 });
  add({ key: 'concepts.check', kind: 'check', module: 'concepts', week: 1, title: 'Getting to know you: 15 short situations', why: 'No KUDO product questions: it shows what you already know. There is no pass mark.', minutes: 15 });
  add({ key: 'essentials.lesson', kind: 'lesson', module: 'essentials', week: 1, title: 'Learn: KUDO essentials', why: 'What KUDO does, the two ways it delivers languages and where it runs.', minutes: 40 });
  add({ key: 'essentials.check', kind: 'check', module: 'essentials', week: 2, title: 'Prove it: KUDO essentials', why: 'A short check on the essentials.', minutes: 10 });
  // The concept areas missed in the check (fewer than two right out of three) open the Learn step of their course.
  const att = (ctx.attempts.get(u.id) || []).find((a) => a.module_key === 'concepts' && a.kind === 'check' && a.counts !== false);
  const byId = new Map((POOLS.concepts || []).map((x) => [x.id, x]));
  const res = att ? (typeof att.answers === 'string' ? JSON.parse(att.answers) : att.answers || []) : [];
  const weak = att ? CONCEPT_AREAS.filter((a) => a.module && res.filter((r) => byId.get(r.id)?.area === a.key).reduce((t, r) => t + (r.score >= 1 ? 1 : 0), 0) < 2) : [];
  const learn = [...new Set(['platform', ...weak.map((a) => a.module)])];
  learn.forEach((mk, i) => { const m = MODULE_BY_KEY[mk]; add({ key: `${mk}.lesson`, kind: 'lesson', module: mk, scenario: m.scenario || null, week: Math.min(3, 2 + Math.floor(i / 2)), title: `Learn: ${m.title}`, why: mk === 'platform' ? 'The platform every KUDO solution builds on.' : `Your answers on ${CONCEPT_AREAS.find((a) => a.module === mk)?.label.toLowerCase()} show this is worth reading first.`, minutes: m.minutes }); });
  add({ key: 'baseline', kind: 'baseline', week: 4, title: 'Baseline check: one question per course', why: 'The same check as the whole team. It opens your 12-week Program, aimed at your real gaps.', minutes: 15 });
  const phases = [{ n: 0, name: 'Month 0', short: 'Month 0', weeks: [1, 4], aim: 'Onboarding: essentials, the concepts KUDO builds on, then your baseline.' }];
  const data = { built_at: new Date().toISOString(), track: 'client', stage: 'onboarding', target: ctx.settings.target, goal: 'Your first month: the essentials, then the baseline check that opens your 12-week Program.', phases, focus: [], items, skipped: [], targets: {}, projected: {}, baseline: {}, weak: weak.map((a) => a.key), rationale: ['Newcomer: Month 0 before the 12-week Program.'] };
  return { data, signature: JSON.stringify(['onboarding', items.map((i) => `${i.key}@${i.week}`)]), levels: null };
}

export function buildPlan(u, ctx, { keepFocus = null } = {}) {
  if (isSelfServe(u)) return buildTrackPlan(u, ctx);
  if (u.stage === 'onboarding') return buildOnboardingPlan(u, ctx);
  // Structure is planned from assessments, the baseline check and the KUDO Trainer's inputs only. The trainee's own module checks
  // move their live levels and progress but do not reshuffle the plan, so approved plans stay stable.
  const levels = computeLevels(u, ctx, { forPlanning: true });
  const target = groupTargetOf(u, ctx.settings)?.general ?? ctx.settings.target;
  const ov = u.plan_overrides || {};
  const pri = personalPriority(u, levels, ctx);
  const priBy = Object.fromEntries(pri.map((p) => [p.scenario, p]));
  const pref = u.profile?.learning_pref || null;
  const tip = PREF_TIP[pref] || null;
  const missed = (ctx.qres.get(u.id) || []).filter((r) => !r.correct && r.round_id === levels.liveRound?.id);
  const missedBy = (s) => missed.filter((r) => r.scenario === s);

  const focusPinned = Array.isArray(ov.focus) && ov.focus.length > 0;
  const traineeChoice = !focusPinned && Array.isArray(ov.traineeFocus) && ov.traineeFocus.length ? ov.traineeFocus.filter((s) => SCENARIO_KEYS.includes(s)).slice(0, 3) : null;
  let focus = focusPinned ? ov.focus.filter((s) => SCENARIO_KEYS.includes(s)).slice(0, 3) : traineeChoice || keepFocus || pri.filter((p) => p.gapPts >= 5).slice(0, 3).map((p) => p.scenario);
  const items = [];
  const add = (it) => { items.push({ owner: 'you', mandatory: false, minutes: 20, ...it }); };
  const reasonFor = (s) => {
    const L = levels.per[s], p = priBy[s]; const bits = [];
    if (L.live != null) bits.push(`you scored ${L.live}% on your initial assessment test`); else bits.push(`your current estimate is ${L.est}%`);
    const mq = missedBy(s); if (mq.length) bits.push(`you missed ${mq.length} question${mq.length > 1 ? 's' : ''} on it`);
    bits.push(...(p?.why || []));
    return bits.join(', ');
  };
  const moduleItems = (mkey, { phase, week, full, focusItem = false, s = null }) => {
    const m = MODULE_BY_KEY[mkey];
    const why = s ? `In your Program because ${reasonFor(s)}.` : null;
    if (!full) { add({ key: `${mkey}.check`, kind: 'check', module: mkey, scenario: s, phase, week, title: `Prove it: ${m.title}`, why: s ? `Your estimate is ${levels.per[s].est}%, so a check is enough to confirm it.` : 'A short check to confirm what you know.', minutes: 10 }); return; }
    const practiceFirst = s && (priBy[s]?.over || pref === 'Practicing real scenarios / Roleplay with a colleague');
    const lesson = { key: `${mkey}.lesson`, kind: 'lesson', module: mkey, scenario: s, phase, week, title: `Learn: ${m.title}`, why, tip, minutes: m.minutes, mandatory: true };
    const practice = { key: `${mkey}.practice`, kind: 'practice', module: mkey, scenario: s, phase, week, title: `Practice: ${m.title}`, why: practiceFirst && priBy[s]?.over ? 'Try it first: doing the task shows where the gaps are before you read.' : 'The sandbox where the course has one, then a quick recall (or a short spoken task): reviewed within a minute and signed off when it passes.', minutes: 30, mandatory: true, signoff: focusItem };
    // Every module is a full course: the lesson and the practice task (practice first for the over-confident), then
    // the walkthrough when the module has one, the explain-it when the module has one, and the course test. Every step is mandatory.
    if (practiceFirst) add(practice), add(lesson); else add(lesson), add(practice);
    if (WALKTHROUGHS[mkey]) add({ key: `${mkey}.scenario`, kind: 'scenario', module: mkey, scenario: s, phase, week, title: `Decide: ${WALKTHROUGHS[mkey].title}`, why: 'A realistic client situation. Your choices get feedback straight away.', minutes: 10, mandatory: true });
    if (EXPLAIN[mkey]) add({ key: `${mkey}.explain`, kind: 'explain', module: mkey, scenario: s, phase, week, title: `Explain it: ${m.title}`, why: 'Record yourself (or write it) explaining this to a client. It\'s reviewed automatically and your KUDO Trainer spot-checks it.', minutes: 15, mandatory: true });
    add({ key: `${mkey}.check`, kind: 'check', module: mkey, scenario: s, phase, week, title: `Prove it: ${m.title}`, why: `Your first-attempt score is the one that counts (aim for ${Math.round(PASS * 100)}%). Retake it afterwards as often as you like to practice.`, minutes: 10, mandatory: true });
  };

  // ---- The modules, spread evenly over the three months (November 2026: 12 modules, four a month, one a week). Every module is a full course: learn, practise,
  // decide when it has a walkthrough, explain it, and prove it. Every step is mandatory.
  // Order: month 1 opens with the KUDO Meeting Platform and your focus modules; months 2 and 3 carry the others,
  // by personal priority. The kick-off, the baseline and the missed questions sit in week 1 beside the first module.
  add({ key: 'kickoff', kind: 'one_to_one', phase: 1, week: 1, title: 'Kick-off with your KUDO Trainer', why: 'Agree your goal and walk through this plan together.', owner: 'jack', minutes: 30, mandatory: true });
  const estimatedFocus = focus.some((s) => ['self', 'estimated', 'none'].includes(levels.per[s].source));
  if (!levels.hasPerScenarioTest || estimatedFocus) add({ key: 'baseline', kind: 'baseline', phase: 1, week: 1, title: 'Baseline check: one question per course', why: 'You have no test result per course yet, so this short check replaces the estimate and sharpens your Program.', minutes: 15, mandatory: true });
  if (missed.length) add({ key: 'missed', kind: 'missed', phase: 1, week: 1, title: `Revisit the ${missed.length} question${missed.length > 1 ? 's' : ''} you missed in your initial assessment`, why: 'Answer each one out loud before revealing the answer: retrieval makes it stick.', minutes: 20, mandatory: true });
  const tgs = targetsFor(u, ctx.settings);
  const tgt = (s) => tgs[s];
  // Every module a trainee takes (curriculum.js, TRAINEE_MODULES), a new one included: the Platform, the focus, the
  // others by personal priority, then any module without a scenario.
  const order = [...new Set(['platform', ...focus.map((s) => MODULE_FOR_SCENARIO[s]), ...pri.map((p) => p.module), ...TRAINEE_MODULES.map((m) => m.key)])].filter((k) => TRAINEE_MODULES.some((m) => m.key === k));
  // KUDO bot for Google Meet and Webex builds on KUDO for Zoom (the bot model is taught there): Zoom always comes first.
  const iz = order.indexOf('zoom'), ie = order.indexOf('external');
  if (iz > ie && ie >= 0) { order.splice(iz, 1); order.splice(ie, 0, 'zoom'); }
  const coachMax = pref === '1:1 Coaching' ? 2 : 1;
  const coachOn = new Set(focus.filter((s) => levels.per[s].est < 50 || pref === '1:1 Coaching').sort((a, b) => levels.per[a].est - levels.per[b].est).slice(0, coachMax));
  const sectionOf = (w) => PHASES.find((p) => w >= p.weeks[0] && w <= p.weeks[1])?.n || PHASES.length;
  // Spread evenly, whatever the number of modules: the months get the same count (an extra one goes to the earliest
  // months), and inside a month the modules are spaced over its weeks. With 12 modules: four a month, one a week.
  const weekFor = (() => {
    const n = order.length, k = PHASES.length, base = Math.floor(n / k), extra = n % k, at = [];
    let i = 0;
    PHASES.forEach((p, pi) => {
      const count = base + (pi < extra ? 1 : 0), span = p.weeks[1] - p.weeks[0] + 1;
      for (let j = 0; j < count; j++) at[i++] = p.weeks[0] + Math.floor((j * span) / Math.max(1, count));
    });
    return (idx) => at[idx];
  })();
  order.forEach((mk, i) => {
    const s = MODULE_BY_KEY[mk].scenario, week = weekFor(i), phase = sectionOf(week), isFocus = !!s && focus.includes(s);
    moduleItems(mk, { phase, week, full: true, focusItem: isFocus, s });
    if (coachOn.has(s)) add({ key: `coach.${mk}`, kind: 'one_to_one', module: mk, scenario: s, phase, week, title: `Coaching with your KUDO Trainer: ${short(s)}`, why: levels.per[s].est < 50 ? 'Your biggest gap, so you get a 1:1 on it.' : 'You said 1:1 coaching works best for you.', owner: 'jack', minutes: 30 });
  });
  // Under-confident on a module already at target: teach it to a colleague, the week of that module.
  pri.filter((p) => p.under && levels.per[p.scenario].est >= tgt(p.scenario)).slice(0, 1).forEach((p) => {
    const week = weekFor(order.indexOf(p.module));
    add({ key: `teach.${p.module}`, kind: 'teach', module: p.module, scenario: p.scenario, phase: sectionOf(week), week, title: `Teach ${short(p.scenario)} to a colleague`, why: `You scored ${levels.per[p.scenario].live}%, well above your own rating. You know more than you think: explaining it locks it in.`, minutes: 30 });
  });
  const CONTENT_WEEKS = 11;
  const phaseOfWeek = sectionOf;
  const weekOf = (key) => items.find((i) => i.key === key)?.week;

  // Fixed points: the mid-point review halfway, a spaced review three weeks after each focus course, then in week 11 a
  // final review of each focus scenario before the mock client call, and in week 12 the survey and the retest.
  add({ key: 'midpoint', kind: 'one_to_one', phase: phaseOfWeek(6), week: 6, title: 'Mid-point check-in with your KUDO Trainer', why: 'Review progress and adjust the second half of your Program.', owner: 'jack', minutes: 20, mandatory: true });
  focus.forEach((s) => {
    const mk = MODULE_FOR_SCENARIO[s], wk = Math.min(CONTENT_WEEKS, (weekOf(`${mk}.check`) || weekOf(`${mk}.lesson`) || 5) + 3);
    add({ key: `review.${mk}`, kind: 'review', module: mk, scenario: s, phase: phaseOfWeek(wk), week: wk, title: `Refresher: ${short(s)}`, why: 'Weeks after the course, ten minutes to keep it fresh: recall its key points, answer a client, spot the slips and three questions. This is what makes it last.', minutes: 10, mandatory: true });
    add({ key: `review.final.${mk}`, kind: 'review', module: mk, scenario: s, phase: 3, week: 12, title: `Final refresher: ${short(s)}`, why: 'One last refresher before the capstone call and the Final knowledge test.', minutes: 10, mandatory: true });
  });
  // Two short courses outside the scenarios, Learn then Prove it: how to run a client session (week 2) and the security,
  // privacy and compliance answers IT and procurement teams ask for (week 7). They do not move readiness.
  [['clientsession', 2, 'How the client-facing team runs onboarding, test and pilot calls.'], ['security', 7, 'What IT, security and procurement teams ask before KUDO joins their meetings.']].forEach(([mk, wk, why]) => {
    const m = MODULE_BY_KEY[mk]; if (!m) return;
    add({ key: `${mk}.lesson`, kind: 'lesson', module: mk, scenario: null, phase: phaseOfWeek(wk), week: wk, title: `Learn: ${m.title}`, why, minutes: m.minutes || 30, mandatory: true });
    add({ key: `${mk}.check`, kind: 'check', module: mk, scenario: null, phase: phaseOfWeek(wk), week: wk, title: `Prove it: ${m.title}`, why: 'A short check: your first attempt is the one that counts.', minutes: 10, mandatory: true });
  });
  const lead = focus[0];
  add({ key: 'mock', kind: 'one_to_one', phase: 3, week: 11, title: `Capstone: a mock client call with your KUDO Trainer${lead ? `, ${short(lead)}` : ''}`, why: 'Your KUDO Trainer plays the client. You set up the scenario, answer the hard questions and say when you would hand over. Scored on the four review criteria: passed when none is a gap.', owner: 'jack', minutes: 30, mandatory: true });
  add({ key: 'survey', kind: 'survey', phase: 3, week: 12, title: 'Tell us how the Program worked for you', why: 'Ten questions. Your answers shape the next round of the Academy.', minutes: 5 });
  add({ key: 'retest', kind: 'milestone', phase: 3, week: 12, title: 'Final knowledge test', why: 'Same format as your initial assessment, so your progress is measured like for like.', owner: 'jack', minutes: 45, mandatory: true });
  const phases = PHASES;

  const skip = new Set(Array.isArray(ov.skip) ? ov.skip : []);
  const kept = items.filter((i) => !skip.has(i.key)).sort((a, b) => a.week - b.week || (a.owner === 'jack' ? -1 : 0) - (b.owner === 'jack' ? -1 : 0));
  const targets = Object.fromEntries(SCENARIO_KEYS.map((s) => [s, tgt(s)]));
  const projected = Object.fromEntries(SCENARIO_KEYS.map((s) => [s, Math.max(levels.per[s].est, tgt(s))]));
  const data = {
    built_at: new Date().toISOString(),
    target, goal: ctx.settings.goal, phases,
    focus, focusPinned, focusChosen: !!traineeChoice, focusReasons: Object.fromEntries(focus.map((s) => [s, reasonFor(s)])),
    learning_pref: pref, tip,
    baseline: Object.fromEntries(SCENARIO_KEYS.map((s) => [s, { v: levels.per[s].est, source: levels.per[s].source }])),
    baseline_round: levels.liveRound?.id ?? null,
    projected, targets,
    items: kept, skipped: items.filter((i) => skip.has(i.key)).map((i) => ({ key: i.key, title: i.title })),
    rationale: [
      levels.hasPerScenarioTest ? 'Levels start from the initial knowledge test, blended with the Self Assessment.' : 'No per-scenario test result: levels are estimated, and a baseline check is added in week 1.',
      focusPinned ? 'Focus scenarios were chosen by your KUDO Trainer.' : `Focus: the ${focus.length} scenarios with the highest personal priority (gap to ${target}%, team priority, client demand, stated struggle, over-confidence).`,
      pref ? `Learning preference "${pref}" shapes the order and format.` : 'No learning preference recorded.',
    ],
  };
  const signature = JSON.stringify([focus, kept.map((i) => `${i.key}@${i.week}`), phases.map((p) => p.weeks)]);
  return { data, signature, levels };
}

/** Save a new draft if the structure changed since the latest approved (or draft) version. */
export async function refreshPlan(userId, ctx = null) {
  ctx = ctx || await loadContext(userId);
  const u = ctx.users.find((x) => x.id === userId); if (!u) return null;
  const r = await q("SELECT id,version,status,signature,data FROM plans WHERE user_id=$1 AND status IN ('draft','approved') ORDER BY version DESC", [userId]);
  const draft = r.rows.find((p) => p.status === 'draft'), approved = r.rows.find((p) => p.status === 'approved');
  let { data, signature } = buildPlan(u, ctx);
  const special = !!(data.selfServe || data.stage);
  // Stability: within the same assessment cycle, the focus only changes when a level has really moved. A swap driven by
  // differences under STABLE_POINTS (one question on a 6-question check) keeps the approved focus.
  const ad = approved?.data;
  if (!special && ad && !data.focusPinned && !ad.focusPinned && !data.focusChosen && ad.baseline_round === data.baseline_round && JSON.stringify(ad.focus) !== JSON.stringify(data.focus)) {
    const swapped = [...new Set([...ad.focus, ...data.focus])].filter((s) => !(ad.focus.includes(s) && data.focus.includes(s)));
    const moved = swapped.some((s) => Math.abs((data.baseline[s]?.v ?? 0) - (ad.baseline?.[s]?.v ?? 0)) >= STABLE_POINTS);
    if (!moved) ({ data, signature } = buildPlan(u, ctx, { keepFocus: ad.focus }));
  }
  const maxV = (await q('SELECT COALESCE(max(version),0)::int v FROM plans WHERE user_id=$1', [userId])).rows[0].v;
  if (approved && approved.signature === signature) { if (draft) await q('DELETE FROM plans WHERE id=$1', [draft.id]); return 'unchanged'; }
  if (draft) { if (draft.signature !== signature) await q('UPDATE plans SET data=$2, signature=$3, created_at=now() WHERE id=$1', [draft.id, data, signature]); if (data.selfServe || data.stage) { await approvePlan(userId, null); return 'approved'; } return 'draft'; }
  await q("INSERT INTO plans (user_id,version,status,data,signature) VALUES ($1,$2,'draft',$3,$4)", [userId, maxV + 1, data, signature]);
  // Self-serve tracks and Month 0 never wait for the KUDO Trainer: approved as soon as built. The 12-week Program does.
  if (data.selfServe || data.stage) { await approvePlan(userId, null); return 'approved'; }
  return 'draft';
}
export async function refreshAll() {
  const ctx = await loadContext();
  for (const u of ctx.users) await refreshPlan(u.id, ctx);
  return ctx;
}

export async function approvePlan(userId, adminId) {
  const r = await q("SELECT id, data->>'stage' AS stage, data->>'track' AS track FROM plans WHERE user_id=$1 AND status='draft' ORDER BY version DESC LIMIT 1", [userId]);
  if (!r.rowCount) return false;
  // The start date carries over between versions of the same kind of plan; Month 0, the Program and a track each start fresh.
  const prev = await q("SELECT started_on FROM plans WHERE user_id=$1 AND started_on IS NOT NULL AND (data->>'stage') IS NOT DISTINCT FROM $2 AND COALESCE(data->>'track','client') = COALESCE($3,'client') ORDER BY version LIMIT 1", [userId, r.rows[0].stage, r.rows[0].track]);
  await q("UPDATE plans SET status='superseded' WHERE user_id=$1 AND status='approved'", [userId]);
  // When the 12-week clock starts (decided 4 Dec 2026): plans approved before the reveal start on 17 December 2026; after
  // it, a plan starts the day it's approved, which is the day the trainee receives it.
  await q("UPDATE plans SET status='approved', approved_at=now(), approved_by=$2, started_on=COALESCE($3, GREATEST(CURRENT_DATE, $4::date)) WHERE id=$1", [r.rows[0].id, adminId, prev.rows[0]?.started_on || null, PROGRAM_OPENS]);
  return true;
}

/** What changed between two plan versions, for the approval screen. */
export function diffPlans(a, b) {
  if (!a) return { first: true };
  const ka = new Map(a.items.map((i) => [i.key, i])), kb = new Map(b.items.map((i) => [i.key, i]));
  return {
    added: b.items.filter((i) => !ka.has(i.key)).map((i) => i.title),
    removed: a.items.filter((i) => !kb.has(i.key)).map((i) => i.title),
    moved: b.items.filter((i) => ka.has(i.key) && ka.get(i.key).week !== i.week).map((i) => `${i.title}: week ${ka.get(i.key).week} → ${i.week}`),
    focusBefore: a.focus, focusAfter: b.focus,
  };
}

/** The live view of a plan: item status, levels now, readiness, week. */
// The recorded score of a walkthrough, an explain-it or a practice task (first attempt; automatic review unless the KUDO
// Trainer has reviewed it), as 0-100. Null while there is nothing scored yet.
export function stepScore(it, attempts, subs) {
  if (it.kind === 'scenario') { const a = attempts.find((x) => x.module_key === it.module && x.kind === 'scenario' && x.counts !== false); return a ? round((a.correct / a.total) * 100) : null; }
  if (it.kind === 'explain' || it.kind === 'practice') {
    const sb = subs.filter((x) => x.module_key === it.module && (x.kind || 'explain') === it.kind && x.counts !== false && ['auto', 'reviewed'].includes(x.status))[0];
    const v = sb ? explainScore(sb.rubric) : null; return v == null ? null : round(v);
  }
  return null;
}
export function liveState(u, planRow, ctx) {
  const levels = computeLevels(u, ctx);
  const data = planRow.data, target = data.target;
  // A team target set on the Targets page applies right away, without a new plan; otherwise the approved plan's.
  const groupTgs = groupTargetOf(u, ctx.settings) ? targetsFor(u, ctx.settings) : null;
  const attempts = ctx.attempts.get(u.id) || [], prog = new Map((ctx.progress.get(u.id) || []).map((p) => [p.item_key, p]));
  const inputs = ctx.inputs.get(u.id) || [];
  const start = planRow.started_on ? new Date(planRow.started_on) : null;
  // A check or review is complete once its recorded (first) attempt is made; the recorded score is what counts.
  const recorded = (mk, itemKey) => attempts.find((a) => a.module_key === mk && (a.kind || 'check') === 'check' && a.counts !== false && (itemKey ? a.item_key === itemKey : !(a.item_key || '').startsWith('review.')));
  const passed = (mk, itemKey) => !!recorded(mk, itemKey);
  const subs = ctx.subs?.get(u.id) || [];
  const latestLive = ctx.latestRound(u.id, 'live');
  const items = data.items.map((it) => {
    let done = false, how = null;
    if (it.kind === 'check') done = passed(it.module);
    else if (it.kind === 'review') done = passed(it.module, it.key);
    else if (it.kind === 'baseline') done = attempts.some((a) => a.module_key === 'baseline');
    else if (it.kind === 'scenario') done = attempts.some((a) => a.module_key === it.module && a.kind === 'scenario');
    else if (it.kind === 'explain') { const sb = subs.filter((x) => x.module_key === it.module && (x.kind || 'explain') === 'explain' && x.counts !== false)[0]; done = !!sb; const rt = sb?.status === 'reviewed' ? 'reviewed by your KUDO Trainer' : sb?.auto?.rating; how = sb ? (sb.status === 'processing' ? 'Being scored, about a minute' : rt ? `Recorded result: ${rt}` : null) : null; }
    else if (it.kind === 'survey') done = !!ctx.surveys?.has(u.id);
    else if (it.kind === 'about') done = !!u.background;
    else if (it.kind === 'one_to_one') { const inp = [...inputs].reverse().find((i) => i.item_key === it.key); done = !!inp || prog.has(it.key); if (inp?.capstone && !inp.capstone.passed) done = prog.has(it.key); how = inp ? `Logged by your KUDO Trainer on ${new Date(inp.happened_on).toISOString().slice(0, 10)}${inp.capstone ? (inp.capstone.passed ? ': capstone passed' : ': not passed yet, book another mock call') : ''}` : null; if (inp?.capstone) it = { ...it, capstone: inp.capstone }; }
    else if (it.kind === 'milestone') done = !!(latestLive && data.baseline_round && latestLive.id !== data.baseline_round) || prog.has(it.key);
    else done = prog.has(it.key);
    // Practise is complete only once every sandbox exercise of the course has its first run too: all exercises are mandatory.
    if (it.kind === 'practice' && done) { const sx = Object.keys(SANDBOX).filter((k) => SANDBOX[k] === it.module); if (sx.length) { const ran = new Set((ctx.sbx?.get(u.id) || []).map((r) => r.scenario)); done = sx.every((k) => ran.has(k)); } }
    const p = prog.get(it.key);
    const rec = it.kind === 'check' ? recorded(it.module) : it.kind === 'review' ? recorded(it.module, it.key) : null;
    // Every scored step shows its score as soon as the system has it: no need to wait for the KUDO Trainer.
    const score = rec ? round((rec.correct / rec.total) * 100) : stepScore(it, attempts, subs);
    // Plans approved before the naming review keep their old words: show today's names.
    const title = String(it.title || '').replace(/^Practise: /, 'Practice: ').replace(/^Quick check: /, 'Prove it: ').replace(/^Spaced review: /, 'Refresher: ').replace(/^Final review: /, 'Final refresher: ').replace(/^Retest: the January knowledge test$/, 'Final knowledge test').replace(/YouTube, Facebook and IBM/, 'YouTube and Facebook').replace(/YouTube, Facebook or IBM/, 'YouTube or Facebook').replace(/^Mock client call with your KUDO Trainer(: )?/, (m0, c) => `Capstone: a mock client call with your KUDO Trainer${c ? ', ' : ''}`);
    const why = it.why ? String(it.why).replace('Your first attempt is the score we keep', 'Your first-attempt score is the one that counts').replace(/^In your plan because/, 'In your Program because').replace(/\bpractise\b/g, 'practice') : it.why;
    return { ...it, title, why, done, how, note: p?.note || null, signed_off: !!p?.signed_off_at, best: score, recorded: score, below: score != null && score < PASS * 100 };
  });
  const week = start ? clamp(Math.floor((Date.now() - start.getTime()) / (7 * 864e5)) + 1, 1, WEEKS) : 1;
  // Approved ahead of the start (e.g. before 17 Dec): their 12 weeks haven't begun, whatever the week counter says.
  const notStarted = !!(start && start.getTime() > Date.now());
  const mine = items.filter((i) => i.owner === 'you');
  const doneN = items.filter((i) => i.done).length;
  // Pace compares the steps planned before this week with those done; the current week is still open.
  const expected = items.filter((i) => i.week < week).length;
  const doneBy = items.filter((i) => i.week < week && i.done).length;
  const levelRows = SCENARIOS.map((s) => {
    const L = levels.per[s.key]; const tg = groupTgs?.[s.key] ?? data.targets?.[s.key] ?? targetFor(depthOf(s.key), target);
    return { scenario: s.key, label: s.label, short: s.short, now: L.est, baseline: data.baseline?.[s.key]?.v ?? L.baseline, source: L.source, note: L.note, target: tg, projected: Math.max(L.est, data.projected?.[s.key] ?? tg), band: band(L.est, tg), focus: data.focus.includes(s.key), depth: MODULE_BY_KEY[MODULE_FOR_SCENARIO[s.key]]?.depth, history: L.history };
  });
  const avg = (a) => round(a.reduce((x, y) => x + y, 0) / a.length);
  // Readiness week by week since the plan started: each scenario's level at the end of each week (from its history),
  // averaged. Week 0 is the start of the plan; the current week shows today's level.
  const trajectory = [];
  if (start) for (let w = 0; w <= week; w++) {
    const at = w === week ? Date.now() : start.getTime() + w * 7 * 864e5;
    const vals = levelRows.map((l) => {
      if (w === week) return l.now;
      const past = (l.history || []).filter((h) => { const t = new Date(h.at).getTime(); return t >= start.getTime() && t <= at; });
      return past.length ? past[past.length - 1].v : l.baseline;
    });
    trajectory.push({ week: w, v: avg(vals) });
  }
  // Readiness, test by test: the starting point (Self Assessment and knowledge test), then one point each time a
  // result moves a scenario's level, labelled with the module that moved it. This is the real-time view on Home.
  const progression = [{ at: planRow.started_on || null, v: avg(levelRows.map((l) => l.baseline)), what: 'Starting point', changes: [] }];
  {
    const cur = Object.fromEntries(levelRows.map((l) => [l.scenario, l.baseline]));
    const evs = levelRows.flatMap((l) => (l.history || []).filter((x) => x.v != null && (!start || new Date(x.at).getTime() >= start.getTime())).map((x) => ({ ...x, scenario: l.scenario, short: l.short })))
      .sort((a, b) => new Date(a.at) - new Date(b.at));
    let last = null;
    for (const e of evs) {
      const from = cur[e.scenario]; cur[e.scenario] = e.v;
      const same = last && last.module === (e.module || null) && last.what === e.what && Math.abs(new Date(last.at) - new Date(e.at)) < 60000;
      if (!same) { last = { at: e.at, what: e.what, module: e.module || null, moduleTitle: MODULE_BY_KEY[e.module]?.title || null, score: e.score ?? null, changes: [] }; progression.push(last); }
      last.changes.push({ short: e.short, from: round(from), to: round(e.v) });
      last.v = avg(Object.values(cur));
    }
    if (progression.length > 41) progression.splice(1, progression.length - 41);
  }
  // Month 0 and the self-serve tracks have no readiness: it starts with the 12-week Program.
  const plain = !!(data.selfServe || data.stage);
  return {
    kind: data.selfServe ? 'track' : data.stage || 'program', trackLabel: data.selfServe ? data.phases?.[0]?.name : null,
    items, week, notStarted, weeks: plain ? (data.phases?.[0]?.weeks?.[1] || WEEKS) : WEEKS, started_on: planRow.started_on, trajectory: plain ? [] : trajectory, progression: plain ? [] : progression,
    progress: { done: doneN, total: items.length, pct: items.length ? round((doneN / items.length) * 100) : 0, pace: expected ? (doneBy >= expected ? 'on' : doneBy >= expected - 2 ? 'close' : 'behind') : 'on' },
    next: mine.filter((i) => !i.done).slice(0, 3),
    jackNext: items.filter((i) => i.owner === 'jack' && !i.done).slice(0, 2),
    levels: plain ? [] : levelRows,
    readiness: plain ? { start: null, now: null, end: null, ready: 0, of: 0 } : { start: avg(levelRows.map((l) => l.baseline)), now: avg(levelRows.map((l) => l.now)), end: avg(levelRows.map((l) => l.projected)), ready: levelRows.filter((l) => l.now >= l.target).length, of: levelRows.length },
    outcomes: Object.entries(DEPTH).map(([k, d]) => ({ depth: k, label: d.label, can: d.can, scenarios: levelRows.filter((l) => l.depth === k).map((l) => l.short) })).filter((o) => o.scenarios.length),
  };
}

export { MODULES, label as scenarioLabel };
