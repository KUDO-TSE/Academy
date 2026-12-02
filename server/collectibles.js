// Collectibles: cards trainees earn at meaningful milestones of their programme.
// Design rules (gamification and motivation review, revised with Nils on 26 Nov 2026):
//  - only "First step" is given at first connection; every other card needs work done in the Academy;
//  - a scenario card needs the scenario at target on the combined assessment (October baseline + Academy tests)
//    AND at least one lesson, test or sandbox exercise on that topic in the Academy;
//  - they reward mastery and real progress, not clicks; there is no leaderboard and no comparison with colleagues
//    (a trainee may choose to share a card on the Team wall: a celebration, never a ranking);
//  - every locked card says exactly how to earn it; cards never change a score or a level.
// Cards are worked out from existing data each time the trainee opens the app, then stored with the date earned.
import { Router } from 'express';
import { firstName } from './names.js';
import { q } from './db.js';
import { SCENARIOS } from './scenarios.js';
import { MODULES, MODULE_BY_KEY } from './curriculum.js';
import { loadContext, liveState, PHASES, targetFor } from './engine.js';
import { SANDBOX } from './sandboxes.js';
import { podiumsOf, podiumHistory } from './challenge.js';

const SANDBOX_N = Object.keys(SANDBOX).length;
// Modules that are not one of the 12 scenarios get a Topic card.
const TOPICS = MODULES.filter((m) => !SCENARIOS.some((s) => s.key === m.key));
const SHORT = { foundations: 'Foundations', glossary: 'Glossary', network: 'IT & network', marketplace: 'Marketplace', ringcentral: 'RingCentral' };

// tier: bronze (getting going), silver (real progress), gold (mastery)
export const CATALOG = [
  // Journey: milestones of the 12 weeks
  { key: 'first-step', set: 'Journey', tier: 'bronze', title: 'First step', earn: 'Finish your first step in the Academy: About you, a check or the first step of a course.', glyph: 'step' },
  { key: 'first-lesson', set: 'Journey', tier: 'bronze', title: 'Off the blocks', earn: 'Work through the Learn step of your first course.', glyph: 'flag' },
  ...PHASES.map((p, i) => ({ key: `phase-${p.n}`, set: 'Journey', tier: i === PHASES.length - 1 ? 'gold' : 'silver', title: `${p.name} cleared`, earn: `Finish every course and step of ${p.name} (weeks ${p.weeks[0]} to ${p.weeks[1]}) in your Program.`, glyph: ['spark', 'build', 'trophy'][i] })),
  { key: 'client-ready', set: 'Journey', tier: 'gold', title: 'Client-ready', earn: 'Pass your capstone: the mock client call with your KUDO Trainer.', glyph: 'handshake' },
  { key: 'graduate', set: 'Journey', tier: 'gold', title: 'Graduate', earn: 'Take the Final knowledge test at the end of your Program.', glyph: 'cap' },
  { key: 'certificate', set: 'Journey', tier: 'gold', title: 'Certificate', earn: 'Pass your capstone, the mock client call scored by your KUDO Trainer, and take the Final knowledge test. Your KUDO Academy certificate: it closes your Program.', glyph: 'seal' },
  { key: 'halfway', set: 'Journey', tier: 'silver', title: 'Halfway there', earn: 'Have your mid-point check-in with your KUDO Trainer.', glyph: 'compass' },
  { key: 'on-target', set: 'Journey', tier: 'gold', title: 'On target', earn: 'Reach your target on all three of your focus areas.', glyph: 'target' },
  { key: 'champion', set: 'Journey', tier: 'gold', title: 'KUDO Champion', earn: 'Reach your target on every one of the 12 courses.', glyph: 'crown' },
  // Scenarios: the 12 client scenarios
  ...SCENARIOS.map((s) => ({ key: `sc-${s.key}`, set: 'Scenarios', tier: 'gold', title: s.short, earn: `Reach your target on ${s.label}.`, glyph: `sc-${s.key}`, scenario: s.key })),
  // Topics: the cross-cutting modules
  // Each topic now lives inside a module (curriculum.js, MERGED_INTO): its card is earned on that module's course test.
  ...TOPICS.map((m) => { const into = MODULE_BY_KEY[m.merged || m.key]; return { key: `tp-${m.key}`, set: 'Topics', tier: 'silver', title: SHORT[m.key] || m.title, earn: m.merged ? `Reach your target on the ${into.title} course test, first attempt. ${SHORT[m.key] || m.title} is part of that course.` : `Reach your target on the ${m.title} course test, first attempt.`, glyph: `tp-${m.key}`, module: into.key }; }),
  // Hands-on: the sandbox
  { key: 'sbx-first', set: 'Hands-on', tier: 'bronze', title: 'Hands on', earn: 'Finish your first sandbox exercise.', glyph: 'cursor' },
  { key: 'sbx-pass', set: 'Hands-on', tier: 'silver', title: 'Clean run', earn: 'Pass a sandbox exercise (80% or more) on your first run.', glyph: 'check' },
  { key: 'sbx-pace', set: 'Hands-on', tier: 'silver', title: 'Expert pace', earn: 'Pass a sandbox exercise in the expert\'s time or faster.', glyph: 'stopwatch' },
  { key: 'sbx-flawless', set: 'Hands-on', tier: 'gold', title: 'Flawless', earn: 'Score 100% on a sandbox exercise on your first run: no hint, no mistake.', glyph: 'diamond' },
  { key: 'sbx-five', set: 'Hands-on', tier: 'silver', title: 'Well practiced', earn: 'Pass 5 different sandbox exercises.', glyph: 'cursor' },
  { key: 'sbx-flawless3', set: 'Hands-on', tier: 'gold', title: 'Triple flawless', earn: 'Score 100% on 3 different sandbox exercises on your first run: no hint, no mistake.', glyph: 'diamond' },
  { key: 'sbx-all', set: 'Hands-on', tier: 'gold', title: 'Sandbox master', earn: `Pass every sandbox exercise in the Academy: the ${SANDBOX_N} live today and each new one as it is added. This card stays yours only while you have passed them all.`, glyph: 'grid', live: true },
  // Craft: work done well
  { key: 'sharp', set: 'Craft', tier: 'silver', title: 'Sharp', earn: 'Pass 5 course tests on your first attempt.', glyph: 'pencil' },
  { key: 'razor', set: 'Craft', tier: 'gold', title: 'Razor sharp', earn: 'Pass 10 course tests on your first attempt.', glyph: 'pencil' },
  { key: 'perfect-test', set: 'Craft', tier: 'gold', title: 'Perfect score', earn: 'Score 100% on a course test on your first attempt.', glyph: 'star' },
  { key: 'climber', set: 'Craft', tier: 'silver', title: 'Climber', earn: 'Raise one course 15 points or more above your initial assessment through Academy tests.', glyph: 'trend' },
  { key: 'best-calls', set: 'Craft', tier: 'silver', title: 'Best calls', earn: 'Make the best call at every step of a Decide exercise.', glyph: 'compass' },
  { key: 'clear-voice', set: 'Craft', tier: 'silver', title: 'Clear voice', earn: 'Get a Solid result on a recorded or written explanation.', glyph: 'mic' },
  { key: 'self-aware', set: 'Craft', tier: 'silver', title: 'Self-aware', earn: 'Score 80% or more on a course test with your certainty well judged.', glyph: 'target' },
  { key: 'comeback', set: 'Craft', tier: 'silver', title: 'Comeback', earn: 'Answer every question right in a spaced review of questions you once missed.', glyph: 'loop' },
  { key: 'teacher', set: 'Craft', tier: 'silver', title: 'Teacher', earn: 'Complete a teach-back with a colleague.', glyph: 'people' },
  { key: 'curious', set: 'Craft', tier: 'gold', title: 'Curious mind', earn: 'Ask a question in a session that your KUDO Trainer adds to the Academy.', glyph: 'bulb' },
  // Weekly challenge: the podium of a finished week (challenge.js). Test accounts never rank.
  { key: 'wk-1', set: 'Challenge', tier: 'gold', title: 'Weekly champion', earn: 'Finish first in a weekly challenge: most correct answers, then the fastest time.', glyph: 'trophy' },
  { key: 'wk-2', set: 'Challenge', tier: 'silver', title: 'Runner-up', earn: 'Finish second in a weekly challenge.', glyph: 'medal' },
  { key: 'wk-3', set: 'Challenge', tier: 'bronze', title: 'Third place', earn: 'Finish third in a weekly challenge.', glyph: 'medal' },
  { key: 'wk-perfect', set: 'Challenge', tier: 'silver', title: 'Twelve out of twelve', earn: 'Answer all twelve questions right in a weekly challenge.', glyph: 'star' },
  { key: 'wk-pod3', set: 'Challenge', tier: 'silver', title: 'Podium regular', earn: 'Finish on the podium (first, second or third) in 3 weekly challenges.', glyph: 'medal' },
  { key: 'wk-podrow', set: 'Challenge', tier: 'gold', title: 'Podium streak', earn: 'Finish on the podium 3 weeks in a row.', glyph: 'flame' },
  { key: 'wk-winrow', set: 'Challenge', tier: 'gold', title: 'Back to back', earn: 'Win 2 weekly challenges in a row.', glyph: 'flame' },
  { key: 'wk-win3', set: 'Challenge', tier: 'gold', title: 'Triple crown', earn: 'Win 3 weekly challenges during your Program.', glyph: 'crown' },
  // Habit
  { key: 'regular-3', set: 'Habit', tier: 'bronze', title: 'Regular', earn: 'Be active 3 weeks (weekly challenge). Weeks do not need to be in a row.', glyph: 'cal3' },
  { key: 'regular-6', set: 'Habit', tier: 'silver', title: 'Steady', earn: 'Be active 6 weeks. Weeks do not need to be in a row.', glyph: 'cal6' },
  { key: 'streak-4', set: 'Habit', tier: 'silver', title: 'On a roll', earn: 'Play the weekly challenge 4 weeks in a row.', glyph: 'flame' },
  { key: 'streak-8', set: 'Habit', tier: 'gold', title: 'Unstoppable', earn: 'Play the weekly challenge 8 weeks in a row.', glyph: 'flame' },
  { key: 'regular-10', set: 'Habit', tier: 'gold', title: 'Committed', earn: 'Be active 10 weeks. Weeks do not need to be in a row.', glyph: 'cal10' },
];
const BY_KEY = new Map(CATALOG.map((c) => [c.key, c]));
const RULES_VERSION = '_rules-v2';
// Cards that follow the rule live (the only exception to "never taken back"): Sandbox master must cover every exercise.
const LIVE_KEYS = CATALOG.filter((c) => c.live).map((c) => c.key); // stored once per trainee when the revised rules are applied

/** Which cards the trainee has earned now, from the data we hold. */
export async function earnedNow(uid) {
  const ctx = await loadContext(uid);
  const u = ctx.users.find((x) => x.id === uid); if (!u) return [];
  const got = new Set();
  const plan = (await q("SELECT version,status,data,started_on FROM plans WHERE user_id=$1 AND status='approved' ORDER BY version DESC LIMIT 1", [uid])).rows[0];
  const attempts = (ctx.attempts.get(uid) || []).filter((a) => a.module_key !== 'baseline');
  const progress = ctx.progress.get(uid) || [];
  const subs = ctx.subs?.get(uid) || [];
  const runs = (await q('SELECT scenario,score,record,seconds,result FROM sandbox_runs WHERE user_id=$1', [uid])).rows;

  // Work done in the Academy on a module: a lesson or step marked done, a test, a recording, a sandbox exercise.
  const touched = (mk) => progress.some((p) => String(p.item_key).startsWith(`${mk}.`)) || attempts.some((a) => a.module_key === mk)
    || subs.some((s) => s.module_key === mk) || runs.some((r) => SANDBOX[r.scenario] === mk);
  const firstCheck = (mk) => attempts.find((a) => a.module_key === mk && (a.kind || 'check') === 'check' && a.counts !== false && !(a.item_key || '').startsWith('review.'));
  const pct = (a) => (a && Number(a.total) > 0 ? (Number(a.correct) / Number(a.total)) * 100 : null);
  const target = plan?.data?.target ?? 80;

  // No card at the first connection (rule, 2 Dec 2026): the first one comes with the first real step.
  if (progress.length || (ctx.attempts.get(uid) || []).length || subs.length || runs.length || u.background) got.add('first-step');
  if (progress.some((p) => String(p.item_key).endsWith('.lesson'))) got.add('first-lesson');
  if (plan) {
    const st = liveState(u, plan, ctx);
    for (const p of PHASES) { const mine = st.items.filter((i) => i.phase === p.n && (i.owner || 'you') === 'you'); if (mine.length && mine.every((i) => i.done)) got.add(`phase-${p.n}`); }
    if (st.items.some((i) => i.key === 'mock' && i.done)) got.add('client-ready');
    if (st.items.some((i) => i.key === 'retest' && i.done)) got.add('graduate');
    if (got.has('client-ready') && got.has('graduate')) got.add('certificate');
    for (const l of st.levels) {
      if (l.now >= l.target && touched(l.scenario)) got.add(`sc-${l.scenario}`);
      if (l.baseline != null && l.now - l.baseline >= 15 && attempts.some((a) => a.module_key === l.scenario)) got.add('climber');
    }
    if (st.items.some((i) => i.kind === 'teach' && i.done)) got.add('teacher');
    if (st.items.some((i) => i.key === 'midpoint' && i.done)) got.add('halfway');
    const focus = plan.data?.focus || [];
    const atTarget = (sk) => { const l = st.levels.find((x) => x.scenario === sk); return l && l.now >= l.target && touched(l.scenario); };
    if (focus.length && focus.every(atTarget)) got.add('on-target');
    if (st.levels.length && st.levels.every((l) => atTarget(l.scenario))) got.add('champion');
  }
  // A topic card: its module's first course test at target (or, before the merge, the topic's own test).
  for (const m of TOPICS) {
    const own = pct(firstCheck(m.key)), into = m.merged ? pct(firstCheck(m.merged)) : null;
    if ((own != null && own >= targetFor(m.depth, target)) || (into != null && into >= targetFor(MODULE_BY_KEY[m.merged].depth, target))) got.add(`tp-${m.key}`);
  }

  // Weekly challenge podiums
  const pod = await podiumsOf(uid);
  for (const k of [1, 2, 3]) if (pod[k]) got.add(`wk-${k}`);
  // Podium history, week by week: counts, and runs of weeks in a row (weeks are Mondays, 7 days apart).
  const hist = await podiumHistory(uid);
  const inRow = (list) => { let best = 0, run = 0, prev = null; for (const w of list) { run = prev && (w - prev) === 7 * 864e5 ? run + 1 : 1; prev = w; best = Math.max(best, run); } return best; };
  const wins = hist.filter((x) => x.rank === 1).map((x) => x.t), pods = hist.filter((x) => x.rank <= 3).map((x) => x.t);
  if (wins.length >= 3) got.add('wk-win3');
  if (inRow(wins) >= 2) got.add('wk-winrow');
  if (pods.length >= 3) got.add('wk-pod3');
  if (inRow(pods) >= 3) got.add('wk-podrow');
  const played = (await q('SELECT week, correct, total FROM challenge_runs WHERE user_id=$1 AND finished_at IS NOT NULL ORDER BY week', [uid])).rows;
  if (played.some((r) => Number(r.total) > 0 && Number(r.correct) >= Number(r.total))) got.add('wk-perfect');
  const streak = inRow(played.map((r) => new Date(r.week).getTime()));
  if (streak >= 4) got.add('streak-4');
  if (streak >= 8) got.add('streak-8');

  // Hands-on
  const records = runs.filter((r) => r.record);
  if (runs.length) got.add('sbx-first');
  if (records.some((r) => r.score >= 80)) got.add('sbx-pass');
  if (runs.some((r) => r.score >= 80 && r.result?.expert > 0 && Number(r.seconds) <= r.result.expert)) got.add('sbx-pace');
  if (records.some((r) => r.score >= 100 && !Number(r.result?.hints) && !(r.result?.traps || []).length)) got.add('sbx-flawless');
  if (Object.keys(SANDBOX).every((k) => runs.some((r) => r.scenario === k && r.score >= 80))) got.add('sbx-all');
  if (new Set(runs.filter((r) => r.score >= 80).map((r) => r.scenario)).size >= 5) got.add('sbx-five');
  if (new Set(records.filter((r) => r.score >= 100 && !Number(r.result?.hints) && !(r.result?.traps || []).length).map((r) => r.scenario)).size >= 3) got.add('sbx-flawless3');

  // Craft
  const passedFirst = MODULES.filter((m) => { const s = pct(firstCheck(m.key)); return s != null && s >= 80; }).length;
  if (passedFirst >= 5) got.add('sharp');
  if (passedFirst >= 10) got.add('razor');
  if (MODULES.some((m) => pct(firstCheck(m.key)) >= 100)) got.add('perfect-test');
  if (attempts.some((a) => a.kind === 'scenario' && Number(a.correct) >= Number(a.total) && Number(a.total) > 0)) got.add('best-calls');
  if (subs.some((s) => (s.status === 'reviewed' ? avgRubric(s.rubric) >= 2.5 : s.auto?.rating === 'solid'))) got.add('clear-voice');
  if ((await q("SELECT 1 FROM quiz_attempts WHERE user_id=$1 AND kind='check' AND cbm >= 2 AND correct >= 0.8 * total LIMIT 1", [uid])).rowCount) got.add('self-aware');
  if ((await q("SELECT 1 FROM quiz_attempts WHERE user_id=$1 AND kind='spaced' AND correct >= total AND total > 0 LIMIT 1", [uid])).rowCount) got.add('comeback');
  if (progress.some((p) => String(p.item_key).startsWith('teach.'))) got.add('teacher');
  // Curious mind: a question this trainee asked in a session became a FAQ entry or a check question.
  const curious = await q(`SELECT 1 FROM field_notes n JOIN sessions s ON s.id = n.session_id
                            CROSS JOIN LATERAL jsonb_array_elements(s.findings) f
                           WHERE n.status='published' AND (f->>'id')::int = n.finding_id AND $1 = ANY(s.user_ids)
                             AND lower(f->>'asker') = lower($2) LIMIT 1`, [uid, u.name]);
  if (curious.rowCount) got.add('curious');
  const weeks = (await q("SELECT count(DISTINCT date_trunc('week', created_at))::int n FROM quiz_attempts WHERE user_id=$1 AND kind='challenge'", [uid])).rows[0].n;
  for (const n of [3, 6, 10]) if (weeks >= n) got.add(`regular-${n}`);
  return [...got].filter((k) => BY_KEY.has(k));
}
const avgRubric = (r) => { const v = ['accurate', 'complete', 'handover'].map((k) => Number(r?.[k])).filter((x) => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };

/** Store newly earned cards and return the full collection. Cards are never taken back, except once, when the
 *  revised rules (v2) replaced the first set: cards given under the old rules that the new rules do not grant are
 *  removed then, so everyone starts the programme with "First step" only. */
export async function syncCollection(uid) {
  const now = await earnedNow(uid);
  const migrated = (await q('SELECT 1 FROM collectibles WHERE user_id=$1 AND key=$2', [uid, RULES_VERSION])).rowCount;
  if (!migrated) {
    await q('DELETE FROM collectibles WHERE user_id=$1 AND NOT (key = ANY($2))', [uid, now]);
    await q('INSERT INTO collectibles (user_id,key,seen_at) VALUES ($1,$2,now()) ON CONFLICT DO NOTHING', [uid, RULES_VERSION]);
  }
  for (const k of now) await q('INSERT INTO collectibles (user_id,key) VALUES ($1,$2) ON CONFLICT DO NOTHING', [uid, k]);
  const lapsed = LIVE_KEYS.filter((k) => !now.includes(k));
  if (lapsed.length) await q('DELETE FROM collectibles WHERE user_id=$1 AND key = ANY($2)', [uid, lapsed]);
  const passedSbx = (await q('SELECT count(DISTINCT scenario)::int n FROM sandbox_runs WHERE user_id=$1 AND score >= 80 AND scenario = ANY($2)', [uid, Object.keys(SANDBOX)])).rows[0].n;
  const rows = (await q('SELECT key,earned_at,seen_at,bragged_at FROM collectibles WHERE user_id=$1', [uid])).rows;
  const mine = new Map(rows.map((r) => [r.key, r]));
  return CATALOG.map((c) => ({ ...c, progress: c.key === 'sbx-all' ? `${passedSbx} of ${SANDBOX_N} passed` : null, earned: mine.has(c.key), earned_at: mine.get(c.key)?.earned_at || null, bragged: !!mine.get(c.key)?.bragged_at, isNew: mine.has(c.key) && !mine.get(c.key).seen_at }));
}

// ---- Rarity: how hard a card is to obtain, never how many trainees hold it. Each card is scored on four aspects:
//   effort (1 easy, 2 takes real effort, 3 hard to accomplish), time (1 a day, 2 a few weeks, 3 most of the Program),
//   the cards (or milestones) it needs first, and luck or competition (a podium, someone else's decision).
// Score = effort + time + number of cards needed first + luck. 2-3 Common, 4 Uncommon, 5-6 Rare, 7-8 Epic, 9+ Legendary.
const DIFF = {
  'first-step': { e: 1, t: 1 }, 'first-lesson': { e: 1, t: 1 },
  'phase-1': { e: 2, t: 2 }, 'phase-2': { e: 2, t: 2, need: ['phase-1'] }, 'phase-3': { e: 3, t: 3, need: ['phase-1', 'phase-2'] },
  'client-ready': { e: 3, t: 3, need: ['phase-2'] }, graduate: { e: 2, t: 3, need: ['phase-1', 'phase-2'] }, certificate: { e: 3, t: 3, need: ['client-ready', 'graduate'] },
  'sbx-first': { e: 1, t: 1 }, 'sbx-pass': { e: 2, t: 1 }, 'sbx-pace': { e: 3, t: 1, need: ['sbx-pass'] },
  'sbx-flawless': { e: 3, t: 1, need: ['sbx-pass'], x: 1, xWhy: 'not a single hint or mistake allowed' },
  'sbx-all': { e: 3, t: 3, need: ['sbx-pass', 'sbx-pace'], x: 1, xWhy: 'kept only while every new exercise is passed' },
  sharp: { e: 2, t: 2 }, climber: { e: 3, t: 2 }, 'best-calls': { e: 3, t: 1 }, 'clear-voice': { e: 2, t: 1 }, 'self-aware': { e: 2, t: 1 },
  comeback: { e: 2, t: 2 }, teacher: { e: 2, t: 1, x: 1, xWhy: 'it needs a colleague' }, curious: { e: 2, t: 1, x: 2, xWhy: 'your KUDO Trainer decides to add your question' },
  'wk-1': { e: 3, t: 1, x: 3, xWhy: 'only one trainee wins each week' }, 'wk-2': { e: 3, t: 1, x: 2, xWhy: 'only one trainee finishes second each week' }, 'wk-3': { e: 3, t: 1, x: 1, xWhy: 'only three trainees make the podium each week' },
  halfway: { e: 1, t: 2, need: ['phase-1'] }, 'on-target': { e: 3, t: 2 }, champion: { e: 3, t: 3, need: ['on-target'], x: 2, xWhy: 'Every one of the 12 courses must be at target' },
  'sbx-five': { e: 2, t: 2, need: ['sbx-pass'] }, 'sbx-flawless3': { e: 3, t: 2, need: ['sbx-flawless'], x: 1, xWhy: 'not a single hint or mistake, three times' },
  razor: { e: 3, t: 2, need: ['sharp'] }, 'perfect-test': { e: 3, t: 1, x: 1, xWhy: 'no room for a single mistake' },
  'wk-perfect': { e: 3, t: 1 }, 'wk-pod3': { e: 3, t: 2, x: 1, xWhy: 'only three trainees make the podium each week' },
  'wk-podrow': { e: 3, t: 2, need: ['wk-pod3'], x: 1, xWhy: 'three weeks in a row on a podium of three' },
  'wk-winrow': { e: 3, t: 2, need: ['wk-1'], x: 3, xWhy: 'only one trainee wins each week, and you must win two in a row' },
  'wk-win3': { e: 3, t: 3, need: ['wk-1'], x: 3, xWhy: 'only one trainee wins each week' },
  'streak-4': { e: 1, t: 2 }, 'streak-8': { e: 2, t: 3, need: ['streak-4'] },
  'regular-3': { e: 1, t: 2 }, 'regular-6': { e: 1, t: 2, need: ['regular-3'] }, 'regular-10': { e: 2, t: 3, need: ['regular-3', 'regular-6'] },
};
const EFFORT = { 1: 'Easy to do', 2: 'Takes real effort', 3: 'Hard to accomplish' };
const TIME = { 1: 'in a single sitting', 2: 'over a few weeks', 3: 'over most of your Program' };
const RARITY = (n) => (n >= 9 ? 'Legendary' : n >= 7 ? 'Epic' : n >= 5 ? 'Rare' : n >= 4 ? 'Uncommon' : 'Common');
export function difficultyOf(card) {
  // Module cards: reaching the target is hard and takes weeks. Topic cards: the target on a first attempt.
  const d = DIFF[card.key] || (card.set === 'Scenarios' ? { e: 3, t: 2 } : card.set === 'Topics' ? { e: 3, t: 1 } : { e: 2, t: 1 });
  const need = (d.need || []).map((k) => BY_KEY.get(k)?.title).filter(Boolean);
  const score = d.e + d.t + need.length + (d.x || 0);
  const cap = (t) => `${t[0].toUpperCase()}${t.slice(1)}`;
  const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0]);
  const why = [`${EFFORT[d.e]} ${TIME[d.t]}.`, need.length ? `You need ${list(need)} first.` : null, d.xWhy ? `${cap(d.xWhy)}.` : null].filter(Boolean).join(' ');
  // For ties inside a set (the shiny card): effort, then time, then the cards needed first, then the module's own
  // target and course length (a deeper module with a longer course is harder to master).
  const mod = card.scenario ? MODULE_BY_KEY[Object.values(MODULES).find((m) => m.scenario === card.scenario)?.key] : card.set === 'Topics' ? MODULE_BY_KEY[card.key.slice(3)] : null;
  const fine = [score, d.e, d.t, need.length, mod ? targetFor(mod.depth || 'setup', 80) : 0, mod?.minutes || 0];
  return { label: RARITY(score), score, why, fine, aspects: { effort: d.e, time: d.t, needs: need, luck: d.x || 0 } };
}
// The hardest card of a set is its Shiny card (at most one per set), like a shiny card in a trading-card game.
const SHINY = (() => {
  const best = new Map();
  for (const c of CATALOG) {
    const f = difficultyOf(c).fine, cur = best.get(c.set);
    const k = cur ? f.findIndex((v, i) => v !== cur.f[i]) : -1; // first aspect where they differ
    const better = !cur || (k >= 0 && f[k] > cur.f[k]);
    if (better) best.set(c.set, { key: c.key, f });
  }
  // A Shiny card is always Epic or Legendary: a set whose hardest card is easier than that has no Shiny card.
  return new Set([...best.values()].filter((x) => x.f[0] >= 7).map((x) => x.key));
})();
export const isShiny = (key) => SHINY.has(key);
const withRarity = (cards) => cards.map((c) => { const { fine, ...r } = difficultyOf(c); void fine; return { ...c, rarity: r, shiny: SHINY.has(c.key) || undefined }; });

export const collectiblesRouter = Router();
collectiblesRouter.get('/collectibles', async (req, res, next) => {
  try {
    const cards = withRarity(await syncCollection(req.user.id));
    res.json({ cards, earned: cards.filter((c) => c.earned).length, total: cards.length, brag: { on: true } });
  } catch (e) { next(e); }
});
collectiblesRouter.post('/collectibles/seen', async (req, res, next) => {
  try { await q('UPDATE collectibles SET seen_at=now() WHERE user_id=$1 AND seen_at IS NULL', [req.user.id]); res.json({ ok: true }); } catch (e) { next(e); }
});

// ---- Brag about it: the Team wall. A trainee shares one earned card with the other trainees, once per card, inside
// the Academy (nothing leaves it). KUDOG writes the announcement: a line picked at random from his set below, fitted
// to the card's set and rarity, never the same line twice in a row. Others send a Paw five (one per person). Posts
// by test accounts are seen only by test accounts, so they never reach the real wall. Admins can remove a post.
// {n} the trainee's first name, {c} the card, {r} its rarity with the article ("an Epic").
// Ids are stable: a post keeps its id and is drawn again from it, so never renumber or reuse one.
export const BRAG_LINES = [
  // Any card
  { id: 1, t: '{n} just earned {c}. I wagged so hard I knocked over my water bowl.' },
  { id: 2, t: 'Attention, humans: {n} has {c}. I have been told to stay calm. I am not calm.' },
  { id: 3, t: '{n} got {c}. I wanted to bring a stick to celebrate, but I was told no more sticks in the office.' },
  { id: 4, t: 'Paws up for {n}! {c} is in the binder, and I am doing my happy spin.' },
  { id: 5, t: '{n} earned {c}. Everyone act normal. Nobody is acting normal. Especially me.' },
  { id: 6, t: 'Good human alert: {n} just unlocked {c}. Treats are on {n}. I decided that myself.' },
  { id: 7, t: '{n} collected {c}. I rolled over twice. That is the highest honor a dog can give.' },
  { id: 8, t: 'Breaking news from my dog bed: {n} has {c}. More at eleven, after my nap.' },
  { id: 9, t: '{n} unlocked {c}. I howled. The neighbors complained. Worth it.' },
  { id: 10, t: 'Who is a good trainee? {n} is a good trainee! {c} proves it.' },
  { id: 11, t: '{n} earned {c}. I am putting it on the fridge, next to my favorite squeaky toy.' },
  { id: 12, t: 'Somebody give {n} a belly rub. Not literally. Well done on {c}!' },
  { id: 13, t: '{n} added {c} to the binder. I chased my tail in their honor. I almost caught it.' },
  { id: 14, t: 'Fetch this: {n} just earned {c}. Fine, I fetched it for you. Here it is.' },
  { id: 15, t: '{n} has {c}. I would shake your hand, {n}, but I only have paws. Consider it shaken.' },
  // Common and Uncommon cards
  { id: 16, r: ['Common', 'Uncommon'], t: 'Small step for {n}, big wag for KUDOG. {c} is in!' },
  { id: 17, r: ['Common', 'Uncommon'], t: '{c} for {n}. Every great binder starts with one card. Woof.' },
  { id: 18, r: ['Common', 'Uncommon'], t: '{n} earned {c}. Not the rarest card in the deck, and I am still wagging at full speed.' },
  // Rare cards
  { id: 19, r: ['Rare'], t: '{n} found a Rare one: {c}. I got so excited I buried my bone, and now I cannot find it.' },
  { id: 20, r: ['Rare'], t: 'Rare card spotted! {n} has {c}. I sniffed it to make sure it is real. It is real.' },
  { id: 21, r: ['Rare'], t: '{n} pulled {c}, a Rare. My ears went straight up. They never do that.' },
  // Epic and Legendary cards
  { id: 22, r: ['Epic', 'Legendary'], t: 'STOP EVERYTHING. {n} just pulled {c}, {r} card. I have run three laps around the office.' },
  { id: 23, r: ['Epic', 'Legendary'], t: '{n} earned {c}, {r} card. I am howling at the moon, and it is the middle of the afternoon.' },
  { id: 24, r: ['Epic', 'Legendary'], t: 'In all my dog years, I have rarely seen this: {n} earned {c}, {r} card.' },
  { id: 25, r: ['Epic', 'Legendary'], t: '{n} did the hard thing and got {c}, {r} card. I am too proud to bark. I will bark anyway.' },
  // The Shiny card of a set
  { id: 26, shiny: true, t: '{n} holds the Shiny card of the set: {c}. I need sunglasses. Dogs do not usually need sunglasses.' },
  { id: 27, shiny: true, t: 'Shiny alert! {n} has {c}, the hardest card of its set. My tail is now officially a propeller.' },
  // By set
  { id: 28, set: 'Journey', t: '{n} reached {c}. Another milestone, and I walked every step with them. Mostly sniffing.' },
  { id: 29, set: 'Journey', t: '{c} for {n}! The journey goes on, and I packed snacks.' },
  { id: 30, set: 'Journey', t: '{n} hit {c}. I marked it on the map. With a paw print.' },
  { id: 31, set: 'Scenarios', t: '{n} reached their target on {c}. Clients, you are in good hands. And good paws.' },
  { id: 32, set: 'Scenarios', t: '{n} now knows {c} inside out. I asked a tricky question. They did not even blink.' },
  { id: 33, set: 'Scenarios', t: '{c} mastered by {n}. Next client call on this one? Send {n}. And me, for moral support.' },
  { id: 34, set: 'Topics', t: '{n} earned {c}. A whole topic in the bag. I checked the bag. It smells like success.' },
  { id: 35, set: 'Topics', t: '{c} for {n}. Smart human. Smarter than me, and I can find a treat in any pocket.' },
  { id: 36, set: 'Hands-on', t: '{n} earned {c} in the sandbox. I love sandboxes too, mostly for digging. {n} uses them better.' },
  { id: 37, set: 'Hands-on', t: '{c} for {n}: real clicks, real skills. I tried the sandbox once. I pressed everything.' },
  { id: 38, set: 'Hands-on', t: '{n} got {c}. The sandbox has been tamed. Good human.' },
  { id: 39, set: 'Craft', t: '{n} earned {c}. That is craft, not luck. I can tell. I have a very good nose.' },
  { id: 40, set: 'Craft', t: '{c} for {n}. Clean work. It gets my official sniff of approval.' },
  { id: 41, set: 'Craft', t: '{n} showed real craft with {c}. I am taking notes. With my paw. It is messy.' },
  { id: 42, set: 'Challenge', t: '{n} earned {c} in the weekly challenge. I timed it myself. I cannot read a clock, but it felt fast.' },
  { id: 43, set: 'Challenge', t: '{c}! {n} brought their A game this week. I brought my B game: barking.' },
  { id: 44, set: 'Challenge', t: '{n} took {c}. Rematch next week? I will hold everyone\'s coats.' },
  { id: 45, set: 'Habit', t: '{n} earned {c}. Showing up week after week: that is how dogs get walks and humans get good.' },
  { id: 46, set: 'Habit', t: '{c} for {n}. Consistency! I also do the same thing every day. Mine is napping.' },
  { id: 47, set: 'Habit', t: '{n} kept the habit and got {c}. Same time next week? I will be waiting by the door.' },
];
const LINE_BY_ID = new Map(BRAG_LINES.map((l) => [l.id, l]));
/** KUDOG's lines that fit a card: the ones for any card, its rarity, its set, and the Shiny ones for a Shiny card. */
export function linesFor(card) {
  const lab = difficultyOf(card).label, shiny = SHINY.has(card.key);
  return BRAG_LINES.filter((l) => (l.shiny ? shiny : l.r ? l.r.includes(lab) : l.set ? l.set === card.set : true));
}
const article = (w) => (/^[AEIOU]/.test(w) ? `an ${w}` : `a ${w}`);
export function bragLine(id, name, card) {
  const l = LINE_BY_ID.get(Number(id)) || BRAG_LINES[0];
  return l.t.replaceAll('{n}', name || 'Someone').replaceAll('{c}', card.title).replaceAll('{r}', article(difficultyOf(card).label));
}
/** First name and last initial, as on the wall: "Lena M.". */
export function wallName(name) {
  const f = firstName(name) || 'A trainee';
  const words = String(name || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim().split(/\s+/);
  return words.length > 1 && !/^test trainee\b/i.test(String(name)) ? `${f} ${words.at(-1)[0].toUpperCase()}.` : f;
}
const cleanNote = (t) => String(t || '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
// Test accounts see every post (so admins can try it); everyone else sees real trainees' posts only.
const WALL_SEEN = (req) => (req.user.is_demo ? 'TRUE' : 'NOT au.is_demo');
async function myBragCard(req) {
  const cards = await syncCollection(req.user.id);
  const card = cards.find((c) => c.key === req.params.key);
  if (!card || !card.earned) return { err: [404, 'You have not earned that card yet.'] };
  if (card.bragged) return { err: [409, 'You already bragged about this card. Once is classy.'] };
  return { card };
}
/** Pick a line at random among those that fit, never the one just shown, nor the newest line on the wall. */
async function pickLine(req, card, after) {
  const last = (await q(`SELECT b.line_id FROM brag_posts b JOIN users au ON au.id=b.user_id WHERE b.removed_at IS NULL AND ${WALL_SEEN(req)} ORDER BY b.created_at DESC LIMIT 1`)).rows[0]?.line_id;
  const pool = linesFor(card);
  const fresh = pool.filter((l) => l.id !== Number(after) && l.id !== last);
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(Math.random() * from.length)];
}
collectiblesRouter.get('/collectibles/:key/brag', async (req, res, next) => {
  try {
    const b = await myBragCard(req); if (b.err) return res.status(b.err[0]).json({ error: b.err[1] });
    const l = await pickLine(req, b.card, req.query.after);
    res.json({ line: l.id, text: bragLine(l.id, firstName(req.user.name), b.card) });
  } catch (e) { next(e); }
});
collectiblesRouter.post('/collectibles/:key/brag', async (req, res, next) => {
  try {
    const b = await myBragCard(req); if (b.err) return res.status(b.err[0]).json({ error: b.err[1] });
    const id = Number(req.body?.line);
    const line = linesFor(b.card).some((l) => l.id === id) ? id : (await pickLine(req, b.card)).id;
    // Claim the card first so a double click cannot post twice.
    const claim = await q('UPDATE collectibles SET bragged_at=now() WHERE user_id=$1 AND key=$2 AND bragged_at IS NULL', [req.user.id, b.card.key]);
    if (!claim.rowCount) return res.status(409).json({ error: 'You already bragged about this card. Once is classy.' });
    const r = await q('INSERT INTO brag_posts (user_id,card_key,line_id,note,posted_by) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (user_id,card_key) DO NOTHING RETURNING id',
      [req.user.id, b.card.key, line, cleanNote(req.body?.note) || null, req.realAdmin?.id || null]);
    // Reading your own post marks the wall as seen up to it.
    await q('UPDATE users SET wall_seen_at=now() WHERE id=$1', [req.user.id]);
    res.json({ ok: true, id: r.rows[0]?.id || null, text: bragLine(line, firstName(req.user.name), b.card) });
  } catch (e) { next(e); }
});

const isAdmin = (req) => req.user.role === 'admin' || !!req.realAdmin;
/** The Team wall, newest first. */
collectiblesRouter.get('/wall', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 60);
    const rows = (await q(`SELECT b.id,b.user_id,b.card_key,b.line_id,b.note,b.created_at,au.name,
        (SELECT count(*)::int FROM brag_paws p WHERE p.post_id=b.id) AS paws,
        EXISTS (SELECT 1 FROM brag_paws p WHERE p.post_id=b.id AND p.user_id=$1) AS pawed
      FROM brag_posts b JOIN users au ON au.id=b.user_id
      WHERE b.removed_at IS NULL AND ${WALL_SEEN(req)} ORDER BY b.created_at DESC LIMIT $2`, [req.user.id, limit])).rows;
    const posts = rows.map((p) => {
      const card = BY_KEY.get(p.card_key); if (!card) return null;
      const { fine, ...rarity } = difficultyOf(card); void fine;
      return { id: p.id, who: wallName(p.name), mine: p.user_id === req.user.id, card: { ...card, rarity, shiny: SHINY.has(card.key) || undefined, earned: true },
        text: bragLine(p.line_id, firstName(p.name), card), note: p.note, at: p.created_at, paws: p.paws, pawed: p.pawed };
    }).filter(Boolean);
    res.json({ posts, canRemove: isAdmin(req) });
  } catch (e) { next(e); }
});
/** What is new for this trainee: posts since the last visit, and Paw fives on their own posts since they last looked. */
collectiblesRouter.get('/wall/news', async (req, res, next) => {
  try {
    const u = (await q('SELECT wall_seen_at,paws_seen_at FROM users WHERE id=$1', [req.user.id])).rows[0] || {};
    const unseen = (await q(`SELECT count(*)::int AS n FROM brag_posts b JOIN users au ON au.id=b.user_id
      WHERE b.removed_at IS NULL AND ${WALL_SEEN(req)} AND b.user_id<>$1 AND b.created_at > COALESCE($2, '-infinity'::timestamptz)`, [req.user.id, u.wall_seen_at || null])).rows[0].n;
    const newest = (await q(`SELECT b.card_key,b.line_id,au.name FROM brag_posts b JOIN users au ON au.id=b.user_id
      WHERE b.removed_at IS NULL AND ${WALL_SEEN(req)} ORDER BY b.created_at DESC LIMIT 1`)).rows[0];
    const paws = (await q(`SELECT b.card_key, count(*)::int AS n FROM brag_paws p JOIN brag_posts b ON b.id=p.post_id
      WHERE b.user_id=$1 AND b.removed_at IS NULL AND p.created_at > COALESCE($2, '-infinity'::timestamptz) GROUP BY b.card_key ORDER BY max(p.created_at) DESC`,
    [req.user.id, u.paws_seen_at || null])).rows.map((r) => ({ title: BY_KEY.get(r.card_key)?.title, n: r.n })).filter((r) => r.title);
    const card = newest && BY_KEY.get(newest.card_key);
    res.json({ unseen, latest: card ? { who: wallName(newest.name), text: bragLine(newest.line_id, firstName(newest.name), card) } : null, paws });
  } catch (e) { next(e); }
});
collectiblesRouter.post('/wall/seen', async (req, res, next) => {
  try { await q('UPDATE users SET wall_seen_at=now(), paws_seen_at=now() WHERE id=$1', [req.user.id]); res.json({ ok: true }); } catch (e) { next(e); }
});
/** Paw five: one per person and post, not on your own post. Tapping again takes it back. */
collectiblesRouter.post('/wall/:id/paw', async (req, res, next) => {
  try {
    const p = (await q(`SELECT b.id,b.user_id FROM brag_posts b JOIN users au ON au.id=b.user_id WHERE b.id=$1 AND b.removed_at IS NULL AND ${WALL_SEEN(req)}`, [Number(req.params.id) || 0])).rows[0];
    if (!p) return res.status(404).json({ error: 'This post is no longer on the wall.' });
    if (p.user_id === req.user.id) return res.status(409).json({ error: 'A paw five for yourself? KUDOG saw that.' });
    const del = await q('DELETE FROM brag_paws WHERE post_id=$1 AND user_id=$2', [p.id, req.user.id]);
    if (!del.rowCount) await q('INSERT INTO brag_paws (post_id,user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [p.id, req.user.id]);
    const n = (await q('SELECT count(*)::int AS n FROM brag_paws WHERE post_id=$1', [p.id])).rows[0].n;
    res.json({ paws: n, pawed: !del.rowCount });
  } catch (e) { next(e); }
});
/** Admins take a post off the wall. The card stays bragged: once per card still holds. */
collectiblesRouter.delete('/wall/:id', async (req, res, next) => {
  try {
    if (!isAdmin(req)) return res.status(403).json({ error: 'Only an admin can remove a post.' });
    const r = await q('UPDATE brag_posts SET removed_at=now(), removed_by=$2 WHERE id=$1 AND removed_at IS NULL', [Number(req.params.id) || 0, (req.realAdmin || req.user).id]);
    res.json({ ok: !!r.rowCount });
  } catch (e) { next(e); }
});
