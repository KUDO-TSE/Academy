// KPIs: how the Program is doing (for executives) and how the Academy team supports people (for KUDO Trainers).
// Every figure comes from the Academy's own records, against a target admins can change (app_settings 'kpi_targets'),
// compared with the period before. Team level only: KUDO Trainer is a role, never a ranking of people.
// A figure the data can't honestly support yet says so (available: false) instead of showing a number.
// A snapshot is written every week (kpi_snapshots) so trends don't change when a target or a team target changes later.
import { Router } from 'express';
import { q, audit } from './db.js';
import { loadContext, liveState, computeLevels, targetsFor, PROGRAM_OPENS } from './engine.js';
import { SCENARIOS } from './scenarios.js';
import { trackOf, isSelfServe, TRACKS } from './tracks.js';
import { inScope } from './scope.js';
import { isClosed } from './auth.js';

const DAY = 864e5, H = 3600e3;
const t = (d) => (d ? new Date(d).getTime() : null);
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (n, d) => (d ? Math.round((n / d) * 100) : null);
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);

/** The targets, in plain words. better: which way is good. Admins change them on the Targets page. */
export const KPI_DEFS = {
  // How the Program is doing
  ready: { group: 'exec', label: 'Ready for client calls', unit: '%', better: 'up', target: 80, says: 'People whose 12 weeks have started and whose readiness is at or above their target.' },
  daysToReady: { group: 'exec', label: 'Days to ready', unit: 'days', better: 'down', target: 70, says: 'Typical number of days from the start of the 12 weeks to reaching the target (the middle value).' },
  gain: { group: 'exec', label: 'Readiness gained', unit: 'pts', better: 'up', target: 15, says: 'Average points gained since the start, for people whose 12 weeks have started.' },
  pace: { group: 'exec', label: 'Keeping pace', unit: '%', better: 'up', target: 80, says: 'People whose plan steps are on schedule.' },
  engaged: { group: 'exec', label: 'Active each week', unit: '%', better: 'up', target: 70, says: 'People who opened the Academy in the last 7 days of the period.' },
  certified: { group: 'exec', label: 'Certified', unit: 'count', better: 'up', target: null, says: 'People who earned the KUDO Academy certificate so far.' },
  capstone: { group: 'exec', label: 'Capstone passed first time', unit: '%', better: 'up', target: 80, says: 'Mock client calls passed at the first try.' },
  confidence: { group: 'exec', label: 'Confident after a course', unit: '%', better: 'up', target: 75, says: 'Course ratings of 4 or 5 out of 5 for "I feel confident".' },
  nps: { group: 'exec', label: 'Would recommend the Academy', unit: 'score', better: 'up', target: 30, says: 'Net promoter score from the end-of-Program survey (week 12), from -100 to 100.' },
  // How we support people
  answered: { group: 'trainer', label: 'Questions answered within a day', unit: '%', better: 'up', target: 90, says: 'Messages to the KUDO Trainer answered within 24 hours.' },
  reviews: { group: 'trainer', label: 'Reviews done within 2 days', unit: '%', better: 'up', target: 90, says: 'Explain it recordings waiting for a KUDO Trainer, reviewed within 48 hours.' },
  oneToOnes: { group: 'trainer', label: '1:1s held on time', unit: '%', better: 'up', target: 90, says: 'Kick-offs, coaching and check-ins due in the period, held within a week of their date.' },
  recaps: { group: 'trainer', label: 'Recaps sent within 2 days', unit: '%', better: 'up', target: 90, says: 'Recorded 1:1s and group sessions whose recap went out within 48 hours.' },
  recapsRead: { group: 'trainer', label: 'Recaps read', unit: '%', better: 'up', target: 80, says: 'Recaps sent in the period that the trainee opened.' },
  lessons: { group: 'trainer', label: 'Questions turned into lessons', unit: '%', better: 'up', target: 70, says: 'Questions asked in sessions that the courses didn\'t fully cover, now answered by a FAQ entry or a check question, or looked at and closed.' },
  freshness: { group: 'trainer', label: 'Days to update the courses after a release', unit: 'days', better: 'down', target: 7, says: 'Typical days from importing a KUDO release note or product recording to applying it to the courses.' },
  useful: { group: 'trainer', label: 'KUDO Trainer sessions rated useful', unit: '%', better: 'up', target: 80, says: 'End-of-Program survey: 4 or 5 out of 5 for the sessions with the KUDO Trainer.' },
};

export async function kpiTargets() {
  const saved = (await q("SELECT value FROM app_settings WHERE key='kpi_targets'")).rows[0]?.value || {};
  return Object.fromEntries(Object.entries(KPI_DEFS).map(([k, d]) => [k, saved[k] === undefined ? d.target : saved[k]]));
}

/** Readiness at a moment: the average of the course levels at that moment. */
function readinessAt(levels, courses, ms) {
  const at = (L) => { const past = (L.history || []).filter((h) => h.v != null && t(h.at) <= ms); return past.length ? past[past.length - 1].v : L.baseline; };
  return avg(courses.map((c) => at(levels.per[c])).filter((v) => v != null));
}

/** The people in the Program (12 weeks) as of a moment, with what the KPIs need. */
function programPeople(ctx, plans, track, asOf) {
  // The 12-week Program only: not self-serve tracks, not Month 0 (no readiness there), not closed accounts.
  return ctx.users.filter((u) => inScope(u.is_demo) && !isClosed(u) && !isSelfServe(u) && u.stage !== 'onboarding' && (track === 'all' || trackOf(u) === track)).map((u) => {
    const ap = plans.find((p) => p.user_id === u.id && p.status === 'approved');
    const started = !!(ap?.started_on && t(ap.started_on) <= asOf && !ap.data?.stage && !ap.data?.selfServe);
    const levels = computeLevels(u, ctx), tg = targetsFor(u, ctx.settings);
    const courses = SCENARIOS.map((s) => s.key).filter((k) => levels.per[k]);
    const target = avg(courses.map((k) => tg[k] ?? 80));
    const start = avg(courses.map((k) => levels.per[k].baseline).filter((v) => v != null));
    const now = readinessAt(levels, courses, asOf);
    // The first day the average reached the target, after the start.
    let readyOn = null;
    if (started && target != null) {
      const days = [...new Set(courses.flatMap((k) => (levels.per[k].history || []).map((h) => t(h.at))).filter((d) => d && d >= t(ap.started_on) && d <= asOf))].sort((a, b) => a - b);
      for (const d of [t(ap.started_on), ...days]) if (readinessAt(levels, courses, d) >= target) { readyOn = d; break; }
    }
    return { u, ap, started, target, start, now, readyOn };
  });
}

/** All the KPIs for a period, with the period before for comparison. */
export async function computeKpis({ from, to, track = 'all' }) {
  const prevTo = from - 1, prevFrom = from - (to - from);
  const ctx = await loadContext();
  const plans = (await q("SELECT user_id,version,status,data,started_on,approved_at FROM plans WHERE status IN ('draft','approved')")).rows;
  const targets = await kpiTargets();
  // Open accounts only: the departments locked until Q1 2027 don't count yet.
  const ids = ctx.users.filter((u) => inScope(u.is_demo) && !isClosed(u) && (track === 'all' || trackOf(u) === track)).map((u) => u.id);
  const span = (a, b) => [new Date(a).toISOString(), new Date(b).toISOString()];
  const out = {};
  const put = (key, now, prev, extra = {}) => { out[key] = { key, ...KPI_DEFS[key], target: targets[key], value: now?.value ?? null, n: now?.n ?? null, of: now?.of ?? null, prev: prev?.value ?? null, available: now?.available !== false, note: now?.note || null, ...extra }; };

  // ---- How the Program is doing
  const exec = (asOf) => {
    const ppl = programPeople(ctx, plans, track, asOf), st = ppl.filter((p) => p.started);
    const ready = st.filter((p) => p.now != null && p.target != null && p.now >= p.target);
    const reached = st.filter((p) => p.readyOn).map((p) => (p.readyOn - t(p.ap.started_on)) / DAY);
    return {
      started: st.length, people: ppl.length,
      ready: st.length ? { value: pct(ready.length, st.length), n: ready.length, of: st.length, note: 'The period before is measured against today\'s targets.' } : { available: false, note: 'Appears once the 12 weeks have started.' },
      daysToReady: reached.length ? { value: Math.round(median(reached)), n: reached.length, of: st.length, note: `${reached.length} of ${st.length} reached their target so far.` } : { available: false, note: st.length ? 'Nobody has reached their target yet.' : 'Appears once the 12 weeks have started.' },
      gain: st.filter((p) => p.start != null && p.now != null).length ? { value: Math.round(avg(st.filter((p) => p.start != null && p.now != null).map((p) => p.now - p.start))), n: st.filter((p) => p.start != null && p.now != null).length } : { available: false, note: 'Appears once the 12 weeks have started.' },
    };
  };
  const eNow = exec(to), ePrev = exec(prevTo);
  put('ready', eNow.ready, ePrev.ready); put('daysToReady', eNow.daysToReady, ePrev.daysToReady); put('gain', eNow.gain, ePrev.gain);
  // Pace only exists for today (it isn't stored day by day): the comparison comes from last week's snapshot.
  const live = ctx.users.filter((u) => ids.includes(u.id) && u.stage !== 'onboarding').map((u) => { const ap = plans.find((p) => p.user_id === u.id && p.status === 'approved'); return ap ? liveState(u, ap, ctx) : null; }).filter((s) => s && s.kind === 'program' && !s.notStarted);
  const onPace = live.filter((s) => s.progress.pace === 'on').length;
  const snapPace = (await q("SELECT value FROM kpi_snapshots WHERE key='pace' AND track=$1 AND week < date_trunc('week', now())::date ORDER BY week DESC LIMIT 1", [track])).rows[0];
  put('pace', live.length ? { value: pct(onPace, live.length), n: onPace, of: live.length } : { available: false, note: 'Appears once the 12 weeks have started.' }, snapPace ? { value: snapPace.value } : null);
  // Active each week: someone in the period's last 7 days.
  const engaged = async (end) => { const r = (await q('SELECT count(DISTINCT user_id)::int AS n FROM user_visits WHERE user_id = ANY($1) AND last_seen_at BETWEEN $2 AND $3', [ids, ...span(end - 7 * DAY, end)])).rows[0].n; return ids.length ? { value: pct(r, ids.length), n: r, of: ids.length } : null; };
  put('engaged', await engaged(to), await engaged(prevTo));
  const cert = async (end) => { const r = (await q("SELECT count(*)::int AS n FROM collectibles WHERE key='certificate' AND user_id = ANY($1) AND earned_at <= $2", [ids, new Date(end).toISOString()])).rows[0].n; return { value: r, n: r }; };
  put('certified', await cert(to), await cert(prevTo));
  const capstone = async (end) => {
    const r = (await q(`SELECT DISTINCT ON (user_id) user_id, (capstone->>'passed')::boolean AS passed FROM inputs WHERE capstone IS NOT NULL AND user_id = ANY($1) AND created_at <= $2 ORDER BY user_id, created_at`, [ids, new Date(end).toISOString()])).rows;
    return r.length ? { value: pct(r.filter((x) => x.passed).length, r.length), n: r.filter((x) => x.passed).length, of: r.length } : { available: false, note: 'No capstone yet (month 3).' };
  };
  put('capstone', await capstone(to), await capstone(prevTo));
  const conf = async (a, b) => { const r = (await q('SELECT confidence FROM module_feedback WHERE user_id = ANY($1) AND created_at BETWEEN $2 AND $3', [ids, ...span(a, b)])).rows; return r.length ? { value: pct(r.filter((x) => x.confidence >= 4).length, r.length), n: r.filter((x) => x.confidence >= 4).length, of: r.length } : { available: false, note: 'No course rating in this period.' }; };
  put('confidence', await conf(from, to), await conf(prevFrom, prevTo));
  const survey = async (end) => (await q('SELECT answers FROM survey_responses WHERE user_id = ANY($1) AND created_at <= $2', [ids, new Date(end).toISOString()])).rows.map((x) => x.answers || {});
  const sNow = await survey(to), sPrev = await survey(prevTo);
  const nps = (rows) => { const v = rows.map((a) => Number(a.nps)).filter((x) => Number.isFinite(x)); return v.length ? { value: Math.round(((v.filter((x) => x >= 9).length - v.filter((x) => x <= 6).length) / v.length) * 100), n: v.length, note: `${v.length} answer${v.length === 1 ? '' : 's'}.` } : { available: false, note: 'The survey opens in week 12.' }; };
  put('nps', nps(sNow), nps(sPrev));

  // ---- How we support people
  const answered = async (a, b) => {
    const r = (await q('SELECT created_at, replied_at FROM trainer_messages WHERE user_id = ANY($1) AND created_at BETWEEN $2 AND $3', [ids, ...span(a, b)])).rows;
    const due = r.filter((m) => m.replied_at || Date.now() - t(m.created_at) > 24 * H); // a message still under a day old isn't late yet
    const ok = due.filter((m) => m.replied_at && t(m.replied_at) - t(m.created_at) <= 24 * H).length;
    const times = r.filter((m) => m.replied_at).map((m) => (t(m.replied_at) - t(m.created_at)) / H);
    return due.length ? { value: pct(ok, due.length), n: ok, of: due.length, note: times.length ? `Typical answer in ${r1(median(times))} hours.` : null } : { available: false, note: 'No message in this period.' };
  };
  const openMsg = (await q("SELECT min(created_at) AS oldest, count(*)::int AS n FROM trainer_messages WHERE status='open' AND user_id = ANY($1)", [ids])).rows[0];
  put('answered', await answered(from, to), await answered(prevFrom, prevTo), { waiting: openMsg.n, oldest: openMsg.oldest });
  const reviews = async (a, b) => {
    // Done means a person reviewed it (the automatic review also stamps reviewed_at, so that alone proves nothing).
    const r = (await q("SELECT created_at, reviewed_at, (status='reviewed' AND reviewer_id IS NOT NULL) AS by_person FROM submissions WHERE user_id = ANY($1) AND (needs_human OR human_requested OR reviewer_id IS NOT NULL) AND created_at BETWEEN $2 AND $3", [ids, ...span(a, b)])).rows;
    const due = r.filter((s) => s.by_person || Date.now() - t(s.created_at) > 48 * H);
    const ok = due.filter((s) => s.by_person && s.reviewed_at && t(s.reviewed_at) - t(s.created_at) <= 48 * H).length;
    return due.length ? { value: pct(ok, due.length), n: ok, of: due.length } : { available: false, note: 'No review needed in this period.' };
  };
  const waitRev = (await q("SELECT min(created_at) AS oldest, count(*)::int AS n FROM submissions WHERE user_id = ANY($1) AND (needs_human OR human_requested) AND status <> 'reviewed'", [ids])).rows[0];
  put('reviews', await reviews(from, to), await reviews(prevFrom, prevTo), { waiting: waitRev.n, oldest: waitRev.oldest });
  // 1:1s: plan steps the KUDO Trainer owns, due in the period (start + (week - 1) x 7), held within 7 days of that date.
  const oneToOnes = (a, b) => {
    let due = 0, ok = 0;
    for (const u of ctx.users.filter((x) => ids.includes(x.id))) {
      const ap = plans.find((p) => p.user_id === u.id && p.status === 'approved'); if (!ap?.started_on) continue;
      const inputs = ctx.inputs.get(u.id) || [];
      for (const it of (ap.data?.items || []).filter((i) => i.kind === 'one_to_one' && i.owner === 'jack')) {
        const d = t(ap.started_on) + (it.week - 1) * 7 * DAY;
        if (d < a || d > b || d + 7 * DAY > Date.now() && !inputs.some((i) => i.item_key === it.key)) continue; // not due yet
        due++;
        const inp = inputs.find((i) => i.item_key === it.key);
        if (inp && t(inp.happened_on) <= d + 7 * DAY) ok++;
      }
    }
    return due ? { value: pct(ok, due), n: ok, of: due } : { available: false, note: 'No 1:1 was due in this period.' };
  };
  put('oneToOnes', oneToOnes(from, to), oneToOnes(prevFrom, prevTo));
  const recaps = async (a, b) => {
    const r = (await q("SELECT s.processed_at, s.recap_sent_at FROM sessions s WHERE s.kind<>'product' AND s.status='ready' AND s.recap_skipped_at IS NULL AND s.user_ids && $1 AND s.processed_at BETWEEN $2 AND $3", [ids, ...span(a, b)])).rows;
    const due = r.filter((s) => s.recap_sent_at || Date.now() - t(s.processed_at) > 48 * H);
    const ok = due.filter((s) => s.recap_sent_at && t(s.recap_sent_at) - t(s.processed_at) <= 48 * H).length;
    return due.length ? { value: pct(ok, due.length), n: ok, of: due.length } : { available: false, note: 'No recorded session in this period.' };
  };
  put('recaps', await recaps(from, to), await recaps(prevFrom, prevTo));
  const read = async (a, b) => {
    const r = (await q('SELECT i.seen_at FROM inputs i JOIN sessions s ON s.id=i.session_id WHERE i.recap IS NOT NULL AND i.user_id = ANY($1) AND s.recap_sent_at BETWEEN $2 AND $3', [ids, ...span(a, b)])).rows;
    return r.length ? { value: pct(r.filter((x) => x.seen_at).length, r.length), n: r.filter((x) => x.seen_at).length, of: r.length } : { available: false, note: 'No recap sent in this period.' };
  };
  put('recapsRead', await read(from, to), await read(prevFrom, prevTo));
  const lessons = async (a, b) => {
    const r = (await q("SELECT f FROM sessions s, jsonb_array_elements(s.findings) f WHERE s.kind<>'product' AND s.status='ready' AND s.user_ids && $1 AND s.processed_at BETWEEN $2 AND $3", [ids, ...span(a, b)])).rows.map((x) => x.f)
      .filter((f) => f.role !== 'host' && f.coverage !== 'covered');
    const done = r.filter((f) => f.noteId || f.status === 'dismissed').length;
    return r.length ? { value: pct(done, r.length), n: done, of: r.length } : { available: false, note: 'No uncovered question in this period.' };
  };
  put('lessons', await lessons(from, to), await lessons(prevFrom, prevTo));
  const fresh = async (a, b) => {
    // Old release notes imported late (released more than 2 weeks before the import) don't measure how fast we react.
    const r = (await q("SELECT created_at, applied_at FROM releases WHERE created_at BETWEEN $1 AND $2 AND released_on >= created_at::date - 14", span(a, b))).rows;
    const done = r.filter((x) => x.applied_at).map((x) => (t(x.applied_at) - t(x.created_at)) / DAY);
    return done.length ? { value: r1(median(done)), n: done.length, of: r.length } : { available: false, note: r.length ? 'Waiting to be applied.' : 'No release note or product recording in this period.' };
  };
  const waitRel = (await q("SELECT min(created_at) AS oldest, count(*)::int AS n FROM releases WHERE status='review'")).rows[0];
  put('freshness', await fresh(from, to), await fresh(prevFrom, prevTo), { waiting: waitRel.n, oldest: waitRel.oldest });
  const useful = (rows) => { const v = rows.map((x) => Number(x.jack)).filter((x) => x >= 1 && x <= 5); return v.length ? { value: pct(v.filter((x) => x >= 4).length, v.length), n: v.filter((x) => x >= 4).length, of: v.length } : { available: false, note: 'The survey opens in week 12.' }; };
  put('useful', useful(sNow), useful(sPrev));

  // Before the 12 weeks start: what shows the launch is on track.
  let prelaunch = null;
  if (!eNow.started) {
    const ppl = ctx.users.filter((u) => ids.includes(u.id) && !isSelfServe(u));
    const signed = (await q('SELECT count(*)::int AS n FROM users WHERE id = ANY($1) AND last_login_at IS NOT NULL', [ppl.map((u) => u.id)])).rows[0].n;
    const tested = ppl.filter((u) => ctx.latestRound?.(u.id, 'live')).length;
    const approvedAhead = plans.filter((p) => p.status === 'approved' && ppl.some((u) => u.id === p.user_id)).length;
    const waiting = plans.filter((p) => p.status === 'draft' && ppl.some((u) => u.id === p.user_id)).length;
    prelaunch = { opens: PROGRAM_OPENS, days: Math.max(0, Math.ceil((t(`${PROGRAM_OPENS}T00:00:00Z`) - Date.now()) / DAY)), people: ppl.length, signed, tested, approved: approvedAhead, waiting };
  }
  // Trends: the last 8 weekly snapshots of each figure.
  const snaps = (await q("SELECT week, key, value FROM kpi_snapshots WHERE track=$1 AND week >= (now() - interval '8 weeks')::date ORDER BY week", [track])).rows;
  for (const k of Object.keys(out)) out[k].trend = snaps.filter((s) => s.key === k).map((s) => ({ week: s.week, v: s.value }));
  return { from, to, prevFrom, prevTo, track, program: track === 'all' ? 'All programs' : TRACKS[track]?.label || track, kpis: out, prelaunch };
}

/** "Last week, the Academy team…": the wins, for Today and the Monday summary. */
export async function lastWeekWins() {
  const ctx = await loadContext();
  const ids = ctx.users.filter((u) => inScope(u.is_demo) && !isClosed(u)).map((u) => u.id);
  const since = new Date(Date.now() - 7 * DAY).toISOString();
  const r = (await q(`SELECT
      (SELECT count(*) FROM submissions WHERE user_id = ANY($1) AND reviewer_id IS NOT NULL AND reviewed_at >= $2)::int AS reviews,
      (SELECT count(*) FROM trainer_messages WHERE user_id = ANY($1) AND replied_at >= $2)::int AS answered,
      (SELECT count(*) FROM sessions WHERE user_ids && $1 AND recap_sent_at >= $2)::int AS recaps,
      (SELECT count(*) FROM field_notes WHERE status='published' AND published_at >= $2)::int AS lessons,
      (SELECT count(*) FROM inputs WHERE user_id = ANY($1) AND kind='one_to_one' AND created_at >= $2)::int AS one_to_ones,
      (SELECT count(*) FROM releases WHERE applied_at >= $2)::int AS releases`, [ids, since])).rows[0];
  return r;
}

/** Once a day: this week's figures, kept so trends stay true even if a target changes later. */
export async function snapshotKpis() {
  const week = (await q("SELECT date_trunc('week', now())::date AS w")).rows[0].w;
  for (const track of ['all', ...Object.keys(TRACKS)]) {
    const k = await computeKpis({ from: Date.now() - 30 * DAY, to: Date.now(), track });
    for (const x of Object.values(k.kpis)) if (x.available && x.value != null) await q('INSERT INTO kpi_snapshots (week,track,key,value,n,target) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (week,track,key) DO UPDATE SET value=EXCLUDED.value, n=EXCLUDED.n, target=EXCLUDED.target, taken_at=now()', [week, track, x.key, x.value, x.n, x.target]);
  }
}
export function startKpiClock() {
  if (process.env.NODE_ENV === 'test') return;
  const tick = () => snapshotKpis().catch((e) => console.error(`KPI snapshot failed: ${e.message}`));
  setTimeout(tick, 2 * 60 * 1000).unref();
  setInterval(tick, 24 * 3600e3).unref();
}

// ------------------------------------------------------------------ routes (admin)
export const kpiRouter = Router();
const day = /^\d{4}-\d{2}-\d{2}$/;
kpiRouter.get('/kpis', async (req, res, next) => {
  try {
    const to = req.query.to && day.test(req.query.to) ? t(`${req.query.to}T23:59:59Z`) : Date.now();
    const from = req.query.from && day.test(req.query.from) ? t(`${req.query.from}T00:00:00Z`) : to - 30 * DAY;
    if (!(from < to)) return res.status(400).json({ error: 'The start date must be before the end date.' });
    const track = req.query.track && TRACKS[req.query.track] ? req.query.track : 'all';
    res.json({ ...(await computeKpis({ from, to, track })), wins: await lastWeekWins() });
  } catch (e) { next(e); }
});
kpiRouter.get('/kpi-targets', async (_req, res, next) => { try { const tg = await kpiTargets(); res.json({ targets: Object.entries(KPI_DEFS).map(([k, d]) => ({ key: k, label: d.label, unit: d.unit, better: d.better, group: d.group, says: d.says, value: tg[k], default: d.target })) }); } catch (e) { next(e); } });
kpiRouter.put('/kpi-targets', async (req, res, next) => {
  try {
    const b = req.body?.targets || {}; const clean = {};
    for (const [k, d] of Object.entries(KPI_DEFS)) {
      if (b[k] === undefined || b[k] === null || b[k] === '') continue;
      const v = Number(b[k]); const max = d.unit === '%' ? 100 : d.unit === 'score' ? 100 : 365;
      if (!Number.isFinite(v) || v < (d.unit === 'score' ? -100 : 0) || v > max) return res.status(400).json({ error: `${d.label}: the target must be between ${d.unit === 'score' ? -100 : 0} and ${max}.` });
      clean[k] = v;
    }
    await q("INSERT INTO app_settings (key,value) VALUES ('kpi_targets',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [clean]);
    await audit(req, 'kpi.targets', null, Object.keys(clean).join(', '));
    res.json({ ok: true, targets: await kpiTargets() });
  } catch (e) { next(e); }
});
