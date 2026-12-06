// The Weekly Challenge for admins (December 2026): who played, the standing and how the questions went, week by week
// and league by league. Real trainees only; in Practice mode it reads the test trainees instead (scope.js rewrites
// "NOT is_demo"). Full names here, where trainees see "Lena M.". Read-only: nothing on this page changes a run.
import { Router } from 'express';
import { q } from './db.js';
import { itemById } from './assess.js';
import { isClosed } from './auth.js';
import { MODULE_BY_KEY } from './curriculum.js';
import { weekOf, weekSet, isOpen, closesAt, opensAt, addDays, lastClosedWeek } from './challenge.js';

export const challengeAdminRouter = Router();
const LEAGUES = ['client', 'everyone'];
const isWeek = (w) => /^\d{4}-\d{2}-\d{2}$/.test(String(w || ''));
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
const pctOf = (n, d) => (d ? Math.round((100 * n) / d) : null);
// Same rule as leagueOf() in challenge.js, applied to a row.
const leagueOfRow = (u) => ((u.track || 'client') === 'client' && u.stage !== 'onboarding' ? 'client' : 'everyone');

/** Every week someone played, plus this week, newest first. */
async function weeksList() {
  const r = await q("SELECT DISTINCT to_char(r.week,'YYYY-MM-DD') w FROM challenge_runs r JOIN users u ON u.id=r.user_id WHERE NOT u.is_demo ORDER BY w DESC");
  return [...new Set([weekOf(), ...r.rows.map((x) => x.w)])].sort().reverse();
}

/** The week's runs in one league, ranked like the trainees' standing, with the answers saved with each run. */
async function runsOf(week, league) {
  const r = await q(`SELECT r.user_id, u.name, u.team, u.region, p.name AS played_by, r.started_at, r.finished_at, r.correct, r.total, r.seconds
    FROM challenge_runs r JOIN users u ON u.id=r.user_id LEFT JOIN users p ON p.id=r.played_by
    WHERE r.week=$1 AND r.league=$2 AND NOT u.is_demo
    ORDER BY (r.finished_at IS NULL), r.correct DESC, r.seconds ASC, r.finished_at ASC`, [week, league]);
  const done = r.rows.filter((x) => x.finished_at);
  const ids = done.map((x) => x.user_id);
  // One finished run per person per week: the challenge answers saved during the week are that run's. The window runs
  // to the next Monday: nobody can start between the Sunday close and then, and a run that ends late still counts.
  const a = ids.length ? await q(`SELECT user_id, answers FROM quiz_attempts WHERE kind='challenge' AND user_id = ANY($1)
      AND created_at >= $2 AND created_at < $3`, [ids, opensAt(week), opensAt(addDays(week, 7))]) : { rows: [] };
  const answers = new Map(a.rows.map((x) => [x.user_id, Array.isArray(x.answers) ? x.answers : JSON.parse(x.answers || '[]')]));
  return { done, started: r.rows.filter((x) => !x.finished_at), answers };
}

/** How each question of the week went: share right, the wrong answer picked most, and sure-but-wrong answers. */
function questionsOf(week, league, answers) {
  return weekSet(week, league).map((it) => {
    let n = 0, right = 0, sureWrong = 0; const wrong = new Map();
    for (const list of answers.values()) {
      const x = list.find((y) => y.id === it.id); if (!x) continue;
      n++; if (x.score >= 1) right++;
      else { if (x.conf === 3) sureWrong++; if (Number.isInteger(x.pick)) wrong.set(x.pick, (wrong.get(x.pick) || 0) + 1); }
    }
    const top = [...wrong].sort((p, q2) => q2[1] - p[1])[0];
    const item = itemById(it.id) || it;
    return { id: it.id, course: MODULE_BY_KEY[it.module]?.title || it.module, q: item.q, answer: item.o?.[item.a] ?? null,
      answered: n, right, pct: pctOf(right, n), sureWrong,
      commonWrong: top ? { text: item.o?.[top[0]] ?? null, n: top[1] } : null };
  }).sort((x, y) => (x.pct ?? 101) - (y.pct ?? 101));
}

/** Week by week for one league: how many played, the average score, the median time and the winner. */
async function trendOf(league) {
  const r = await q(`SELECT to_char(r.week,'YYYY-MM-DD') w, u.name, r.correct, r.total, r.seconds, r.finished_at
    FROM challenge_runs r JOIN users u ON u.id=r.user_id
    WHERE r.league=$1 AND r.finished_at IS NOT NULL AND NOT u.is_demo
    ORDER BY r.week DESC, r.correct DESC, r.seconds ASC, r.finished_at ASC`, [league]);
  const by = new Map();
  for (const x of r.rows) { if (!by.has(x.w)) by.set(x.w, []); by.get(x.w).push(x); }
  return [...by].slice(0, 12).map(([week, rows]) => ({
    week, players: rows.length, final: week <= lastClosedWeek(),
    avg: pctOf(rows.reduce((s, x) => s + Number(x.correct), 0), rows.reduce((s, x) => s + x.total, 0)),
    medianSeconds: median(rows.map((x) => x.seconds)), winner: rows[0].name,
  }));
}

challengeAdminRouter.get('/challenge', async (req, res, next) => {
  try {
    const week = isWeek(req.query.week) ? String(req.query.week) : weekOf();
    const league = LEAGUES.includes(req.query.league) ? req.query.league : 'client';
    const users = (await q(`SELECT id, name, team, region, track, stage, role, access_locked, opens_on FROM users
      WHERE (role='trainee' OR is_trainee) AND active AND NOT is_demo ORDER BY name`)).rows;
    // Locked accounts aren't open yet: they can't play, so they're not counted.
    const eligible = users.filter((u) => leagueOfRow(u) === league && !isClosed(u));
    const [{ done, started, answers }, weeks, trend, history] = await Promise.all([
      runsOf(week, league), weeksList(), trendOf(league),
      q(`SELECT r.user_id, count(*)::int played, max(to_char(r.week,'YYYY-MM-DD')) last FROM challenge_runs r JOIN users u ON u.id=r.user_id
         WHERE r.finished_at IS NOT NULL AND NOT u.is_demo GROUP BY r.user_id`),
    ]);
    const hist = new Map(history.rows.map((x) => [x.user_id, x]));
    const current = week === weekOf();
    const open = current && isOpen();
    const seen = new Set([...done, ...started].map((x) => x.user_id));
    const total = done.reduce((s, x) => s + x.total, 0);
    res.json({
      week, league, weeks, current, open, final: !open && week <= lastClosedWeek(),
      opensAt: opensAt(week).toISOString(), closesAt: closesAt(week).toISOString(), weekEnds: addDays(week, 6),
      summary: {
        eligible: eligible.length, played: done.length, unfinished: started.length,
        avg: pctOf(done.reduce((s, x) => s + Number(x.correct), 0), total),
        medianSeconds: median(done.map((x) => x.seconds)),
        perfect: done.filter((x) => Number(x.correct) === x.total).length,
      },
      standings: done.map((x, i) => ({ rank: i + 1, userId: x.user_id, name: x.name, team: x.team, region: x.region,
        correct: Number(x.correct), total: x.total, seconds: x.seconds, finishedAt: x.finished_at,
        playedBy: x.played_by && x.played_by !== x.name ? x.played_by : null, weeksPlayed: hist.get(x.user_id)?.played || 1 })),
      unfinished: started.map((x) => ({ userId: x.user_id, name: x.name, team: x.team, startedAt: x.started_at })),
      notPlayed: eligible.filter((u) => !seen.has(u.id)).map((u) => ({ userId: u.id, name: u.name, team: u.team, region: u.region,
        lastPlayed: hist.get(u.id)?.last || null, weeksPlayed: hist.get(u.id)?.played || 0 })),
      questions: questionsOf(week, league, answers),
      trend,
    });
  } catch (e) { next(e); }
});
