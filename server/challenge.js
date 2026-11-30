// The weekly challenge competition (November 2026).
// Every trainee gets the same 12 questions in a week: one per module of the program, drawn with a seed made of the
// week, so the set is fair and stable all week (each trainee sees them in their own order, options shuffled).
// One run per trainee per week, timed on the server from the moment the questions are shown. The standing ranks by
// correct answers, then by time, then by who finished first. Test accounts can play but never appear or rank.
// The podium of a finished week earns the Challenge cards (collectibles.js).
import { q } from './db.js';
import { TRAINEE_MODULES } from './curriculum.js';
import { POOLS } from './assess.js';

export const CH_N = 12;
const MAX_SECONDS = 3600;

/** Monday (UTC) of the week of `d`, as YYYY-MM-DD. */
export function weekOf(d = new Date()) {
  const x = new Date(d); x.setUTCHours(0, 0, 0, 0); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}
const prevWeek = (w) => { const x = new Date(`${w}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 7); return x.toISOString().slice(0, 10); };

// A small seeded random generator, so the week's draw is the same for everyone and on every request.
function seeded(text) {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = (a, rnd) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

/** The week's 12 questions: one per module (questions of the first cycle only, never retired or admin-written ones). */
export function weekSet(week) {
  const rnd = seeded(`kudo-challenge-${week}`);
  const keys = shuffle(TRAINEE_MODULES.map((m) => m.key), rnd);
  const out = [];
  for (const k of keys) {
    const pool = (POOLS[k] || []).filter((x) => !x.retired && !x.reserve && !x.field && x.t === 'mcq');
    if (pool.length) out.push(pool[Math.floor(rnd() * pool.length)]);
    if (out.length === CH_N) break;
  }
  return out;
}
/** The same set, in this trainee's own order. */
export const setFor = (week, uid) => shuffle(weekSet(week), seeded(`${week}-${uid}`));

export const shortName = (name = '') => { const [f, ...r] = String(name).trim().split(/\s+/); const l = r.filter((x) => !/^\(.*\)$/.test(x)).at(-1); return l ? `${f} ${l[0].toUpperCase()}.` : f; };

export async function runOf(uid, week = weekOf()) {
  return (await q('SELECT started_at,finished_at,correct,total,seconds FROM challenge_runs WHERE user_id=$1 AND week=$2', [uid, week])).rows[0] || null;
}
export async function startRun(uid, week = weekOf()) {
  await q('INSERT INTO challenge_runs (user_id,week) VALUES ($1,$2) ON CONFLICT (user_id,week) DO NOTHING', [uid, week]);
  return runOf(uid, week);
}
export async function finishRun(uid, g, week = weekOf()) {
  const r = await q(`UPDATE challenge_runs SET finished_at=now(), correct=$3, total=$4,
      seconds=LEAST($5, GREATEST(1, EXTRACT(EPOCH FROM now()-started_at)::int))
    WHERE user_id=$1 AND week=$2 AND finished_at IS NULL RETURNING correct,total,seconds`, [uid, week, g.correct, g.total, MAX_SECONDS]);
  return r.rows[0] || null;
}

/** The ranked rows of a week (real trainees only). */
export async function ranked(week) {
  const r = await q(`SELECT r.user_id, u.name, r.correct, r.total, r.seconds, r.finished_at
    FROM challenge_runs r JOIN users u ON u.id=r.user_id
    WHERE r.week=$1 AND r.finished_at IS NOT NULL AND NOT u.is_demo AND u.active
    ORDER BY r.correct DESC, r.seconds ASC, r.finished_at ASC`, [week]);
  return r.rows.map((x, i) => ({ rank: i + 1, userId: x.user_id, name: shortName(x.name), correct: Number(x.correct), total: x.total, seconds: x.seconds }));
}

/** The live standing of this week for one trainee, and last week's podium. */
export async function standing(uid) {
  const week = weekOf(), last = prevWeek(week);
  const [rows, lastRows, mine, demo] = await Promise.all([ranked(week), ranked(last), runOf(uid, week), q('SELECT is_demo FROM users WHERE id=$1', [uid])]);
  const isDemo = !!demo.rows[0]?.is_demo;
  const strip = ({ userId, ...x }) => ({ ...x, you: userId === uid });
  const out = { week, rows: rows.map(strip), podium: lastRows.slice(0, 3).map(strip), lastWeek: last };
  // A test account sees where it would stand, without taking a place.
  if (isDemo && mine?.finished_at) out.test = { correct: Number(mine.correct), total: mine.total, seconds: mine.seconds };
  const me = rows.find((x) => x.userId === uid);
  out.place = me ? { rank: me.rank, of: rows.length } : null;
  return out;
}

/** Podium places this trainee earned in finished weeks: { 1: n, 2: n, 3: n }. */
export async function podiumsOf(uid) {
  const r = await q(`SELECT rnk, count(*)::int n FROM (
      SELECT r.user_id, row_number() OVER (PARTITION BY r.week ORDER BY r.correct DESC, r.seconds ASC, r.finished_at ASC) rnk
      FROM challenge_runs r JOIN users u ON u.id=r.user_id
      WHERE r.finished_at IS NOT NULL AND NOT u.is_demo AND r.week < $2) x
    WHERE user_id=$1 AND rnk <= 3 GROUP BY rnk`, [uid, weekOf()]);
  return Object.fromEntries(r.rows.map((x) => [Number(x.rnk), x.n]));
}
