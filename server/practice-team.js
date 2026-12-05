// The practice team for "Practice mode": fictional test trainees (is_demo) spread over the real teams, with varied
// knowledge test results and plans at different stages, so a new admin can practise every admin page: approve plans,
// review recordings, sign off practice, set team targets, read the Team page. Never counted with the real team.
// The halfway test trainees (Lena, Tomas, Priya) are part of it, with their courses, tests and recordings.
import { q } from './db.js';
import { unusableHash } from './auth.js';
import { upsertRound } from './importers.js';
import { refreshPlan, approvePlan } from './engine.js';
import { SCENARIO_KEYS } from './scenarios.js';
import { resetDemo } from './demo.js';
import { HALFWAY_TRIO, ensureHalfwayTrio } from './demo-halfway.js';

// [email, name, team, region, track, stage, level (share of the knowledge test answered right), strongest, weakest, plan]
// plan: 'waiting' (draft to approve), 'week' N (approved, started N weeks ago), or null for tracks and Month 0.
export const PRACTICE = [
  ['practice.amara@kudo.ai', 'Amara Diallo (practice)', 'Sales', 'AMER', 'client', null, 0.62, ['platform', 'zoom'], ['hls', 'rtmp', 'hybrid'], 'waiting'],
  ['practice.kenji@kudo.ai', 'Kenji Watanabe (practice)', 'Client Managers', 'APAC', 'client', null, 0.78, ['teams', 'ai'], ['widget', 'hybrid'], 'waiting'],
  ['practice.sofia@kudo.ai', 'Sofia Lindqvist (practice)', 'Language Services', 'EMEA', 'client', null, 0.71, ['hi', 'onsite'], ['ai', 'external'], 'waiting'],
  ['practice.mateo@kudo.ai', 'Mateo Rojas (practice)', 'Technical Solutions / Support', 'AMER', 'client', null, 0.88, ['rtmp', 'hls', 'widget'], ['meetnow'], 'week 3'],
  ['practice.hannah@kudo.ai', 'Hannah Becker (practice)', 'Partnerships', 'EMEA', 'client', null, 0.55, ['platform'], ['teams', 'zoom', 'external', 'rtmp'], 'week 2'],
  ['practice.ravi@kudo.ai', 'Ravi Menon (practice)', 'Meeting Services', 'APAC', 'client', null, 0.83, ['onsite', 'hybrid', 'hi'], ['hls'], 'week 8'],
  ['practice.nora@kudo.ai', 'Nora Haddad (practice)', 'Sales', 'EMEA', 'client', null, 0.48, ['ai'], ['hybrid', 'widget', 'rtmp', 'hls'], 'week 5'],
  ['practice.luca@kudo.ai', 'Luca Ferri (practice)', 'Client Managers', 'EMEA', 'client', 'onboarding', null, [], [], null],
  ['practice.grace@kudo.ai', 'Grace Owusu (practice)', 'Cross-team', 'AMER', 'marketing', null, null, [], [], null],
];
const TRIO_TEAMS = { 'demo.halfway.lena@kudo.ai': ['Client Managers', 'EMEA'], 'demo.halfway.tomas@kudo.ai': ['Sales', 'AMER'], 'demo.halfway.priya@kudo.ai': ['Meeting Services', 'APAC'] };
export const isPracticeEmail = (e) => PRACTICE.some((p) => p[0] === String(e || '').toLowerCase());

async function createOne([email, name, team, region, track, stage, level, strong, weak, plan]) {
  // A password nobody knows: the practice team is opened through Practice mode, never signed in to.
  const id = (await q(`INSERT INTO users (email,name,role,region,team,weight,password_hash,must_change_password,is_demo,track,stage,tour_seen_at)
                       VALUES ($1,$2,'trainee',$3,$4,0,$5,FALSE,TRUE,$6,$7,now()) RETURNING id`, [email, name, region, team, await unusableHash(), track, stage])).rows[0].id;
  if (level != null) {
    // Self Assessment a little above the test, as real teams do; the test from the level, stronger and weaker courses.
    const selfR = await upsertRound({ key: 'oct-2026-self', label: 'Oct 2026 Self Assessment', kind: 'self', taken_on: '2026-10-21', sort: 1 });
    const liveR = await upsertRound({ key: 'oct-2026-live', label: 'Oct 2026 Knowledge Test', kind: 'live', taken_on: '2026-11-09', sort: 1 });
    let C = 0, T = 0, S = 0;
    for (const [i, s] of SCENARIO_KEYS.entries()) {
      const rate = Math.max(0, Math.min(1, level + (strong.includes(s) ? 0.22 : 0) - (weak.includes(s) ? 0.3 : 0) + ((i * 7) % 5 - 2) * 0.03));
      const total = 3, correct = Math.round(total * rate);
      const self = Math.min(100, Math.round((rate + 0.12) * 100 / 20) * 20);
      C += correct; T += total; S += self;
      await q('INSERT INTO scores (user_id,round_id,scenario,pct) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING', [id, selfR, s, self]);
      await q('INSERT INTO scores (user_id,round_id,scenario,pct,correct,total) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING', [id, liveR, s, (correct / total) * 100, correct, total]);
    }
    await q("INSERT INTO scores (user_id,round_id,scenario,pct) VALUES ($1,$2,'overall',$3) ON CONFLICT DO NOTHING", [id, selfR, S / SCENARIO_KEYS.length]);
    await q("INSERT INTO scores (user_id,round_id,scenario,pct,correct,total) VALUES ($1,$2,'overall',$3,$4,$5) ON CONFLICT DO NOTHING", [id, liveR, (C / T) * 100, C, T]);
  }
  await refreshPlan(id);
  if (plan && plan.startsWith('week')) {
    await approvePlan(id, null);
    const weeks = Number(plan.split(' ')[1]) - 1;
    await q("UPDATE plans SET started_on = CURRENT_DATE - $2::int WHERE user_id=$1 AND status='approved'", [id, weeks * 7 + 2]);
  }
  return id;
}

/** Creates whatever is missing of the practice team (and the halfway three it includes). Safe to call often. */
export async function ensurePracticeTeam() {
  await ensureHalfwayTrio();
  for (const [email, [team, region]] of Object.entries(TRIO_TEAMS)) await q('UPDATE users SET team=$2, region=$3 WHERE lower(email)=$1 AND is_demo', [email, team, region]);
  for (const p of PRACTICE) {
    const ex = await q('SELECT is_demo FROM users WHERE lower(email)=$1', [p[0]]);
    if (ex.rowCount) continue; // never turn a real account into a practice one
    await createOne(p);
  }
}

/** Puts the practice team back to its starting point, and clears the practice team targets. */
export async function resetPracticeTeam() {
  await q("DELETE FROM users WHERE is_demo AND lower(email) = ANY($1)", [PRACTICE.map((p) => p[0])]);
  for (const [email] of HALFWAY_TRIO) { const r = await q('SELECT id FROM users WHERE lower(email)=$1 AND is_demo', [email]); if (r.rowCount) await resetDemo(r.rows[0].id); }
  await q("DELETE FROM app_settings WHERE key='group_targets_practice'");
  await ensurePracticeTeam();
}
