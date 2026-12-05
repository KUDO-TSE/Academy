// The weekly challenge competition (November 2026).
// Every trainee gets the same 12 questions in a week: one per module of the program, drawn with a seed made of the
// week, so the set is fair and stable all week (each trainee sees them in their own order, options shuffled).
// One run per trainee per week, timed on the server from the moment the questions are shown. The standing ranks by
// correct answers, then by time, then by who finished first. Real trainees never see test accounts; a test account
// sees a test view where test accounts play together (and earn test cards), so the competition can be tried out.
// The podium of a closed week (Sunday 8:00, Paris time) earns the Challenge cards (collectibles.js).
import { q } from './db.js';
import { TRAINEE_MODULES } from './curriculum.js';
import { POOLS } from './assess.js';

export const CH_N = 12;
// Two leagues: the client-facing Program (one question per course), and Everyone (the other tracks and newcomers in
// Month 0): 8 questions from KUDO essentials and the concept check. Each league has its own standing and Hall of Fame.
export const EVERYONE_N = 8;
export async function leagueOf(uid) {
  const u = (await q('SELECT track, stage FROM users WHERE id=$1', [uid])).rows[0];
  return !u || ((u.track || 'client') === 'client' && u.stage !== 'onboarding') ? 'client' : 'everyone';
}
const MAX_SECONDS = 3600;

// The challenge lives on Paris time: it opens on Monday at 00:00 and closes on Sunday at 8:00 (CET, or CEST in
// summer). Final results, and the podium cards, come at the close; from then until Monday it shows the final standing.
const TZ = 'Europe/Paris';
const FMT = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' });
function paris(d) {
  const p = Object.fromEntries(FMT.formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, dow: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) };
}
/** The instant of a Paris wall-clock time. */
function parisToUtc(y, m, d, h = 0, mi = 0) {
  const want = Date.UTC(y, m - 1, d, h, mi); let t = want;
  for (let k = 0; k < 3; k++) { const p = paris(new Date(t)); t += want - Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi); }
  return new Date(t);
}
export const addDays = (w, n) => { const x = new Date(`${w}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const wall = (w, days, h) => { const [y, m, d] = addDays(w, days).split('-').map(Number); return parisToUtc(y, m, d, h); };

/** Monday (Paris time) of the week of `d`, as YYYY-MM-DD. */
export function weekOf(d = new Date()) {
  const p = paris(d); const x = new Date(Date.UTC(p.y, p.m - 1, p.d)); x.setUTCDate(x.getUTCDate() - p.dow);
  return x.toISOString().slice(0, 10);
}
const prevWeek = (w) => addDays(w, -7);
export const closesAt = (w) => wall(w, 6, 8); // Sunday, 8:00 Paris
export const opensAt = (w) => wall(w, 0, 0); // Monday, 0:00 Paris
/** Open from Monday 0:00 to Sunday 8:00. CHALLENGE_ALWAYS_OPEN=1 keeps it open (tests). */
export const isOpen = (now = new Date()) => process.env.CHALLENGE_ALWAYS_OPEN === '1' || now < closesAt(weekOf(now));
/** The latest week whose results are final. */
export const lastClosedWeek = (now = new Date()) => { const w = weekOf(now); return now >= closesAt(w) && process.env.CHALLENGE_ALWAYS_OPEN !== '1' ? w : prevWeek(w); };

// A small seeded random generator, so the week's draw is the same for everyone and on every request.
function seeded(text) {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = (a, rnd) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

/** The week's 12 questions: one per module (questions of the first cycle only, never retired or admin-written ones). */
export function weekSet(week, league = 'client') {
  if (league === 'everyone') {
    const rnd = seeded(`kudo-challenge-everyone-${week}`);
    const pool = ['essentials', 'concepts'].flatMap((k) => (POOLS[k] || []).filter((x) => !x.retired && !x.reserve && !x.field && x.t === 'mcq'));
    return shuffle(pool, rnd).slice(0, EVERYONE_N);
  }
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
export const setFor = (week, uid, league = 'client') => shuffle(weekSet(week, league), seeded(`${week}-${uid}`));

// First name and last initial ("Lena M."); the built-in test trainees ("Test Trainee (Halfway)") go by the word in brackets.
export const shortName = (name = '') => { const tag = String(name).match(/^\s*test trainee\s*\(([^)]+)\)/i)?.[1]; if (tag) return tag; const [f, ...r] = String(name).trim().split(/\s+/); const l = r.filter((x) => !/^\(.*\)$/.test(x))[0]; return l ? `${f} ${l[0].toUpperCase()}.` : f; };

export async function runOf(uid, week = weekOf()) {
  return (await q('SELECT started_at,finished_at,correct,total,seconds FROM challenge_runs WHERE user_id=$1 AND week=$2', [uid, week])).rows[0] || null;
}
export async function startRun(uid, week = weekOf(), playedBy = null) {
  await q('INSERT INTO challenge_runs (user_id,week,played_by,league) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id,week) DO NOTHING', [uid, week, playedBy, await leagueOf(uid)]);
  return runOf(uid, week);
}
export async function finishRun(uid, g, week = weekOf()) {
  const r = await q(`UPDATE challenge_runs SET finished_at=now(), correct=$3, total=$4,
      seconds=LEAST($5, GREATEST(1, EXTRACT(EPOCH FROM now()-started_at)::int))
    WHERE user_id=$1 AND week=$2 AND finished_at IS NULL RETURNING correct,total,seconds`, [uid, week, g.correct, g.total, MAX_SECONDS]);
  return r.rows[0] || null;
}

/** The ranked rows of a week: real trainees only, or, for a test account's own view, test accounts too. */
export async function ranked(week, { withTests = false, league = 'client' } = {}) {
  // The name is the person who played: on a test account an admin stepped into, the admin's own name.
  // The name shown is the player's when an admin played for a test account, so the photo is the player's too.
  const r = await q(`SELECT r.user_id, COALESCE(r.played_by, r.user_id) AS face, COALESCE(p.name, u.name) AS name, u.is_demo, r.correct, r.total, r.seconds, r.finished_at
    FROM challenge_runs r JOIN users u ON u.id=r.user_id LEFT JOIN users p ON p.id=r.played_by
    WHERE r.week=$1 AND r.finished_at IS NOT NULL AND ($2 OR NOT u.is_demo) AND r.league=$3
    ORDER BY r.correct DESC, r.seconds ASC, r.finished_at ASC`, [week, withTests, league]);
  return r.rows.map((x, i) => ({ rank: i + 1, userId: x.user_id, face: x.face, name: shortName(x.name), test: x.is_demo || undefined, correct: Number(x.correct), total: x.total, seconds: x.seconds }));
}
const isTestUser = async (uid) => !!(await q('SELECT is_demo FROM users WHERE id=$1', [uid])).rows[0]?.is_demo;

/** The live standing of this week for one trainee, the last final podium, and the dates that frame the week.
 *  Real trainees never see test accounts. A test account sees a test view: real trainees and test accounts together,
 *  so the competition can be tried with several test players. */
export async function standing(uid) {
  const week = weekOf(), open = isOpen(), last = lastClosedWeek(), withTests = await isTestUser(uid), league = await leagueOf(uid);
  const [rows, lastRows] = await Promise.all([ranked(week, { withTests, league }), last === week ? null : ranked(last, { withTests, league })]);
  // The account id goes out only for the top three, so the podium can show their photo (a hidden photo stays hidden:
  // the photo list a trainee gets leaves it out). The rest of the table stays names only.
  const strip = ({ userId, face, ...x }) => ({ ...x, you: userId === uid, ...(x.rank <= 3 ? { uid: face } : {}) });
  const out = { week, open, final: !open, league, testView: withTests || undefined, closesAt: closesAt(week).toISOString(), nextOpensAt: opensAt(addDays(week, 7)).toISOString(),
    rows: rows.map(strip), podium: (lastRows || rows).slice(0, 3).map(strip), podiumWeek: last };
  const me = rows.find((x) => x.userId === uid);
  out.place = me ? { rank: me.rank, of: rows.length } : null;
  return out;
}

/** Hall of Fame: the podium of every week whose results are final, newest first. */
export async function hallOfFame(uid) {
  const withTests = await isTestUser(uid);
  const r = await q(`SELECT to_char(week,'YYYY-MM-DD') AS week, user_id, face, name, is_demo, correct, total, seconds, rnk FROM (
      SELECT r.week, r.user_id, COALESCE(r.played_by, r.user_id) AS face, COALESCE(p.name, u.name) AS name, u.is_demo, r.correct, r.total, r.seconds,
             row_number() OVER (PARTITION BY r.week ORDER BY r.correct DESC, r.seconds ASC, r.finished_at ASC) rnk
      FROM challenge_runs r JOIN users u ON u.id=r.user_id LEFT JOIN users p ON p.id=r.played_by
      WHERE r.finished_at IS NOT NULL AND ($2 OR NOT u.is_demo) AND r.week <= $1 AND r.league=$3) x
    WHERE rnk <= 3 ORDER BY week DESC, rnk`, [lastClosedWeek(), withTests, await leagueOf(uid)]);
  const weeks = new Map();
  for (const x of r.rows) {
    const w = x.week;
    if (!weeks.has(w)) weeks.set(w, []);
    weeks.get(w).push({ rank: Number(x.rnk), uid: x.face, name: shortName(x.name), test: x.is_demo || undefined, correct: Number(x.correct), total: x.total, seconds: x.seconds, you: x.user_id === uid });
  }
  return [...weeks].map(([week, podium]) => ({ week, podium }));
}

/** Podium places this trainee earned in finished weeks: { 1: n, 2: n, 3: n }. */
/** This trainee's place week by week (closed weeks only): [{ t (the Monday, ms), rank }], oldest first. */
export async function podiumHistory(uid) {
  const withTests = await isTestUser(uid);
  const r = await q(`SELECT week, rnk FROM (
      SELECT r.user_id, r.week, row_number() OVER (PARTITION BY r.week ORDER BY r.correct DESC, r.seconds ASC, r.finished_at ASC) rnk
      FROM challenge_runs r JOIN users u ON u.id=r.user_id
      WHERE r.finished_at IS NOT NULL AND ($3 OR NOT u.is_demo) AND r.week <= $2 AND r.league=$4) x
    WHERE user_id=$1 ORDER BY week`, [uid, lastClosedWeek(), withTests, await leagueOf(uid)]);
  return r.rows.map((x) => ({ t: new Date(x.week).getTime(), rank: Number(x.rnk) }));
}
export async function podiumsOf(uid) {
  const withTests = await isTestUser(uid);
  const r = await q(`SELECT rnk, count(*)::int n FROM (
      SELECT r.user_id, row_number() OVER (PARTITION BY r.week ORDER BY r.correct DESC, r.seconds ASC, r.finished_at ASC) rnk
      FROM challenge_runs r JOIN users u ON u.id=r.user_id
      WHERE r.finished_at IS NOT NULL AND ($3 OR NOT u.is_demo) AND r.week <= $2 AND r.league=$4) x
    WHERE user_id=$1 AND rnk <= 3 GROUP BY rnk`, [uid, lastClosedWeek(), withTests, await leagueOf(uid)]);
  return Object.fromEntries(r.rows.map((x) => [Number(x.rnk), x.n]));
}
