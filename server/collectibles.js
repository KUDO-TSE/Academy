// Collectibles: cards trainees earn at meaningful milestones of their programme.
// Design rules (gamification and motivation review, revised with Nils on 26 Nov 2026):
//  - only "First step" is given at first connection; every other card needs work done in the Academy;
//  - a scenario card needs the scenario at target on the combined assessment (October baseline + Academy tests)
//    AND at least one lesson, test or sandbox exercise on that topic in the Academy;
//  - they reward mastery and real progress, not clicks; there is no leaderboard and no comparison with colleagues;
//  - every locked card says exactly how to earn it; cards never change a score or a level.
// Cards are worked out from existing data each time the trainee opens the app, then stored with the date earned.
import { Router } from 'express';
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
  { key: 'first-step', set: 'Journey', tier: 'bronze', title: 'First step', earn: 'Log in to the KUDO Academy for the first time.', glyph: 'step' },
  { key: 'first-lesson', set: 'Journey', tier: 'bronze', title: 'Off the blocks', earn: 'Work through the Learn step of your first course.', glyph: 'flag' },
  ...PHASES.map((p, i) => ({ key: `phase-${p.n}`, set: 'Journey', tier: i === PHASES.length - 1 ? 'gold' : 'silver', title: `${p.name} cleared`, earn: `Finish every course and step of ${p.name} (weeks ${p.weeks[0]} to ${p.weeks[1]}) in your Learning program.`, glyph: ['spark', 'build', 'trophy'][i] })),
  { key: 'client-ready', set: 'Journey', tier: 'gold', title: 'Client-ready', earn: 'Complete your mock client call with your KUDO Trainer.', glyph: 'handshake' },
  { key: 'graduate', set: 'Journey', tier: 'gold', title: 'Graduate', earn: 'Take the retest at the end of your Learning program.', glyph: 'cap' },
  { key: 'halfway', set: 'Journey', tier: 'silver', title: 'Halfway there', earn: 'Have your mid-point check-in with your KUDO Trainer.', glyph: 'compass' },
  { key: 'on-target', set: 'Journey', tier: 'gold', title: 'On target', earn: 'Reach your target on all three of your focus areas.', glyph: 'target' },
  { key: 'champion', set: 'Journey', tier: 'gold', title: 'KUDO Champion', earn: 'Reach your target on every one of the 12 modules.', glyph: 'crown' },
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
  { key: 'sbx-five', set: 'Hands-on', tier: 'silver', title: 'Well practised', earn: 'Pass 5 different sandbox exercises.', glyph: 'cursor' },
  { key: 'sbx-flawless3', set: 'Hands-on', tier: 'gold', title: 'Triple flawless', earn: 'Score 100% on 3 different sandbox exercises on your first run: no hint, no mistake.', glyph: 'diamond' },
  { key: 'sbx-all', set: 'Hands-on', tier: 'gold', title: 'Sandbox master', earn: `Pass every sandbox exercise in the Academy: the ${SANDBOX_N} live today and each new one as it is added. This card stays yours only while you have passed them all.`, glyph: 'grid', live: true },
  // Craft: work done well
  { key: 'sharp', set: 'Craft', tier: 'silver', title: 'Sharp', earn: 'Pass 5 course tests on your first attempt.', glyph: 'pencil' },
  { key: 'razor', set: 'Craft', tier: 'gold', title: 'Razor sharp', earn: 'Pass 10 course tests on your first attempt.', glyph: 'pencil' },
  { key: 'perfect-test', set: 'Craft', tier: 'gold', title: 'Perfect score', earn: 'Score 100% on a course test on your first attempt.', glyph: 'star' },
  { key: 'climber', set: 'Craft', tier: 'silver', title: 'Climber', earn: 'Raise one module 15 points or more above your initial assessment level through Academy tests.', glyph: 'trend' },
  { key: 'best-calls', set: 'Craft', tier: 'silver', title: 'Best calls', earn: 'Make the best call at every step of a decision walkthrough.', glyph: 'compass' },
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
  { key: 'wk-win3', set: 'Challenge', tier: 'gold', title: 'Triple crown', earn: 'Win 3 weekly challenges during your Learning program.', glyph: 'crown' },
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
  const got = new Set(['first-step']); // being here is the first connection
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

  if (progress.some((p) => String(p.item_key).endsWith('.lesson'))) got.add('first-lesson');
  if (plan) {
    const st = liveState(u, plan, ctx);
    for (const p of PHASES) { const mine = st.items.filter((i) => i.phase === p.n && (i.owner || 'you') === 'you'); if (mine.length && mine.every((i) => i.done)) got.add(`phase-${p.n}`); }
    if (st.items.some((i) => i.key === 'mock' && i.done)) got.add('client-ready');
    if (st.items.some((i) => i.key === 'retest' && i.done)) got.add('graduate');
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
//   effort (1 easy, 2 takes real effort, 3 hard to accomplish), time (1 a day, 2 a few weeks, 3 most of the program),
//   the cards (or milestones) it needs first, and luck or competition (a podium, someone else's decision).
// Score = effort + time + number of cards needed first + luck. 2-3 Common, 4 Uncommon, 5-6 Rare, 7-8 Epic, 9+ Legendary.
const DIFF = {
  'first-step': { e: 1, t: 1 }, 'first-lesson': { e: 1, t: 1 },
  'phase-1': { e: 2, t: 2 }, 'phase-2': { e: 2, t: 2, need: ['phase-1'] }, 'phase-3': { e: 3, t: 3, need: ['phase-1', 'phase-2'] },
  'client-ready': { e: 3, t: 3, need: ['phase-2'] }, graduate: { e: 2, t: 3, need: ['phase-1', 'phase-2'] },
  'sbx-first': { e: 1, t: 1 }, 'sbx-pass': { e: 2, t: 1 }, 'sbx-pace': { e: 3, t: 1, need: ['sbx-pass'] },
  'sbx-flawless': { e: 3, t: 1, need: ['sbx-pass'], x: 1, xWhy: 'not a single hint or mistake allowed' },
  'sbx-all': { e: 3, t: 3, need: ['sbx-pass', 'sbx-pace'], x: 1, xWhy: 'kept only while every new exercise is passed' },
  sharp: { e: 2, t: 2 }, climber: { e: 3, t: 2 }, 'best-calls': { e: 3, t: 1 }, 'clear-voice': { e: 2, t: 1 }, 'self-aware': { e: 2, t: 1 },
  comeback: { e: 2, t: 2 }, teacher: { e: 2, t: 1, x: 1, xWhy: 'it needs a colleague' }, curious: { e: 2, t: 1, x: 2, xWhy: 'your KUDO Trainer decides to add your question' },
  'wk-1': { e: 3, t: 1, x: 3, xWhy: 'only one trainee wins each week' }, 'wk-2': { e: 3, t: 1, x: 2, xWhy: 'only one trainee finishes second each week' }, 'wk-3': { e: 3, t: 1, x: 1, xWhy: 'only three trainees make the podium each week' },
  halfway: { e: 1, t: 2, need: ['phase-1'] }, 'on-target': { e: 3, t: 2 }, champion: { e: 3, t: 3, need: ['on-target'], x: 2, xWhy: 'Every one of the 12 modules must be at target' },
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
const TIME = { 1: 'in a single sitting', 2: 'over a few weeks', 3: 'over most of your Learning program' };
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
    res.json({ cards, earned: cards.filter((c) => c.earned).length, total: cards.length, brag: bragOn(req) });
  } catch (e) { next(e); }
});
collectiblesRouter.post('/collectibles/seen', async (req, res, next) => {
  try { await q('UPDATE collectibles SET seen_at=now() WHERE user_id=$1 AND seen_at IS NULL', [req.user.id]); res.json({ ok: true }); } catch (e) { next(e); }
});

// ---- Brag to the team: a trainee posts one earned card to the team's Slack channel, once per card.
// SLACK_WEBHOOK_URL (a Slack incoming webhook, added by the owner in Railway) turns it on; SLACK_CHANNEL_NAME only
// labels the button. Test accounts and admins stepping into a test trainee never post.
export const BRAG_LINES = [
  (n, c) => `Breaking news from the KUDO Academy: *${n}* just earned *${c}*. Autographs available on request.`,
  (n, c) => `Not to brag, but *${n}* is bragging: *${c}* is now in their collection.`,
  (n, c) => `Quick interruption to your day: *${n}* unlocked *${c}* in the KUDO Academy. You may now return to your meetings.`,
  (n, c) => `*${n}* just pulled *${c}* from the KUDO Academy deck. Please form an orderly queue to say well done.`,
  (n, c) => `Sound the airhorn :mega: *${n}* unlocked *${c}*. The rest of you have been warned.`,
  (n, c) => `*${n}* added *${c}* to their collection. Too early to call them a KUDO Champion? Probably. Are they acting like one anyway? Yes.`,
];
const slackEsc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const webhook = () => { const u = String(process.env.SLACK_WEBHOOK_URL || '').trim(); return /^https:\/\/hooks\.slack\.com\/services\/[\w/-]+$/.test(u) ? u : null; };
function bragOn(req) {
  const ok = !!webhook() && !req.user.is_demo && !req.realAdmin;
  return ok ? { on: true, channel: process.env.SLACK_CHANNEL_NAME || null, lines: BRAG_LINES.length } : { on: false };
}
function academyUrl() {
  const u = process.env.ACADEMY_URL || 'https://academy.kudo.ai';
  return /^https:\/\//.test(u) ? u.replace(/\/$/, '') : null;
}
export function bragMessage(user, card, { line = 0, note = '', earned = 0, total = CATALOG.length, rarity = null } = {}) {
  const first = slackEsc(String(user.name || '').trim().split(/\s+/)[0] || 'Someone');
  const lab = (rarity || difficultyOf(card)).label;
  const medal = { Legendary: ':crown:', Epic: ':gem:', Rare: ':sparkles:', Uncommon: ':star:', Common: ':star:' }[lab] || ':star:';
  const tier = lab;
  const title = slackEsc(`${card.title}${tier ? ` (${tier})` : ''}`);
  const head = `${medal} ${BRAG_LINES[((Number(line) % BRAG_LINES.length) + BRAG_LINES.length) % BRAG_LINES.length](first, title)}`;
  const say = String(note || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  const rare = rarity && ['Rare', 'Epic', 'Legendary'].includes(rarity.label) ? `  |  Why it is ${rarity.label}: ${rarity.why}` : '';
  const ctx = `Earned for: ${slackEsc(card.earn)}  |  ${earned} of ${total} cards collected${rare}`;
  const url = academyUrl();
  const blocks = [{ type: 'section', text: { type: 'mrkdwn', text: head } }];
  if (say) blocks.push({ type: 'section', text: { type: 'mrkdwn', text: `> ${slackEsc(say)}` } });
  blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: url ? `${ctx}  |  <${url}|Open the KUDO Academy>` : ctx }] });
  const plain = [head, say ? `"${slackEsc(say)}"` : null, ctx].filter(Boolean).join('\n');
  return { text: plain.replace(/:[a-z0-9_]+: ?/g, '').replace(/\*/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), payload: { text: plain, blocks, unfurl_links: false } };
}
export const slack = { post: async (url, payload) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`Slack answered ${r.status}`);
} };
async function bragCard(req) {
  const cards = await syncCollection(req.user.id);
  const card = cards.find((c) => c.key === req.params.key);
  if (!card || !card.earned) return { err: [404, 'You have not earned that card yet.'] };
  if (card.bragged) return { err: [409, 'You already bragged about this card. Once is classy.'] };
  return { card, earned: cards.filter((c) => c.earned).length, total: cards.length, rarity: difficultyOf(card) };
}
collectiblesRouter.get('/collectibles/:key/brag', async (req, res, next) => {
  try {
    if (!bragOn(req).on) return res.status(409).json({ error: 'Sharing to Slack is not switched on.' });
    const b = await bragCard(req); if (b.err) return res.status(b.err[0]).json({ error: b.err[1] });
    res.json({ preview: bragMessage(req.user, b.card, { line: req.query.line, note: req.query.note, earned: b.earned, total: b.total, rarity: b.rarity }).text });
  } catch (e) { next(e); }
});
collectiblesRouter.post('/collectibles/:key/brag', async (req, res, next) => {
  try {
    if (!bragOn(req).on) return res.status(409).json({ error: 'Sharing to Slack is not switched on.' });
    const b = await bragCard(req); if (b.err) return res.status(b.err[0]).json({ error: b.err[1] });
    // Claim the brag first so a double click cannot post twice; give it back if Slack refuses.
    const claim = await q('UPDATE collectibles SET bragged_at=now() WHERE user_id=$1 AND key=$2 AND bragged_at IS NULL', [req.user.id, b.card.key]);
    if (!claim.rowCount) return res.status(409).json({ error: 'You already bragged about this card. Once is classy.' });
    const m = bragMessage(req.user, b.card, { line: req.body?.line, note: req.body?.note, earned: b.earned, total: b.total, rarity: b.rarity });
    try { await slack.post(webhook(), m.payload); } catch {
      await q('UPDATE collectibles SET bragged_at=NULL WHERE user_id=$1 AND key=$2', [req.user.id, b.card.key]);
      return res.status(502).json({ error: 'Slack did not take the message. Try again in a minute.' });
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});
