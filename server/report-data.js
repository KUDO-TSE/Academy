// Executive summaries: the figures behind them. One trainee, a team or everyone, one program or all, over a date range.
// Everything here is computed from the Academy's own records (tests, practice, plans, sessions). The PDF is drawn by
// report-pdf.js. Test accounts never count, except in practice mode, where only they do (inScope).
import { q } from './db.js';
import { loadContext, liveState, computeLevels, targetsFor } from './engine.js';
import { SCENARIOS } from './scenarios.js';
import { MODULE_BY_KEY, MODULE_FOR_SCENARIO } from './curriculum.js';
import { TRACKS, trackOf, isSelfServe } from './tracks.js';
import { inScope } from './scope.js';
import { claudeJSON, claudeOn, STYLE } from './claude-draft.js';

const DAY = 864e5;
const round = (n) => Math.round(n);
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const t = (d) => new Date(d).getTime();
const inRange = (d, r) => d && t(d) >= r.from && t(d) <= r.to;
export const fmtDay = (d) => new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const addDays = (ms, n) => ms + n * DAY;

export const STATUS = {
  ready: { label: 'Ready', tone: 'green', rank: 0, says: 'at or above target' },
  on_track: { label: 'On track', tone: 'green', rank: 1, says: 'progressing at the planned pace' },
  at_risk: { label: 'At risk', tone: 'amber', rank: 2, says: 'slipping: needs attention soon' },
  behind: { label: 'Behind', tone: 'coral', rank: 3, says: 'behind plan: needs help now' },
  not_started: { label: 'Not started', tone: 'grey', rank: 4, says: 'their 12 weeks haven\'t started' },
};

// Who needs attention first, in lists.
const NEED = { behind: 0, at_risk: 1, not_started: 2, on_track: 3, ready: 4 };

/** A level at a moment: the last change before it, otherwise where they started. */
function levelAt(L, ms) {
  const past = (L.history || []).filter((h) => h.v != null && t(h.at) <= ms);
  return past.length ? past[past.length - 1].v : L.baseline;
}

/** One person over the range: where they stand, what moved, the evidence, the status. */
export function personFigures(u, ctx, plans, range, sessionsByUser) {
  const mine = plans.filter((p) => p.user_id === u.id);
  const approved = mine.find((p) => p.status === 'approved'), draft = mine.find((p) => p.status === 'draft');
  const st = approved ? liveState(u, approved, ctx) : draft ? liveState(u, { ...draft, started_on: null }, ctx) : null;
  const selfServe = isSelfServe(u);
  const levels = computeLevels(u, ctx);
  const tg = targetsFor(u, ctx.settings);
  const courses = selfServe ? [] : SCENARIOS.map((s) => {
    const L = levels.per[s.key]; if (!L) return null;
    const from = levelAt(L, range.from), now = levelAt(L, range.to);
    return { scenario: s.key, label: s.label, short: s.short, module: MODULE_FOR_SCENARIO[s.key], start: L.baseline, from, now, target: tg[s.key] ?? 80, change: now - from, gap: (tg[s.key] ?? 80) - now };
  }).filter(Boolean);
  const readiness = courses.length ? { start: round(avg(courses.map((c) => c.start))), from: round(avg(courses.map((c) => c.from))), now: round(avg(courses.map((c) => c.now))), target: round(avg(courses.map((c) => c.target))) } : null;
  // Week by week across the range: readiness at the end of each week.
  const weekly = [];
  if (courses.length) {
    const L = (s) => levels.per[s];
    for (let ms = range.from; ; ms = Math.min(addDays(ms, 7), range.to)) {
      weekly.push({ at: ms, v: round(avg(courses.map((c) => levelAt(L(c.scenario), ms)))) });
      if (ms >= range.to) break;
    }
  }
  // Activity in the range.
  const attempts = (ctx.attempts.get(u.id) || []).filter((a) => inRange(a.created_at, range) && a.module_key !== 'baseline');
  const scored = attempts.filter((a) => a.total > 0 && a.counts !== false);
  const sbx = (ctx.sbx?.get(u.id) || []).filter((r) => inRange(r.created_at, range));
  const subs = (ctx.subs?.get(u.id) || []).filter((s) => inRange(s.created_at, range));
  const sessions = (sessionsByUser.get(u.id) || []).filter((s) => inRange(s.happened_on, range));
  const lastActive = [...(ctx.attempts.get(u.id) || []).map((a) => a.created_at), ...(ctx.sbx?.get(u.id) || []).map((r) => r.created_at), ...(ctx.subs?.get(u.id) || []).map((s) => s.created_at)]
    .map(t).filter(Boolean).sort((a, b) => b - a)[0] || null;
  const activity = {
    tests: scored.length, avgScore: scored.length ? round(avg(scored.map((a) => (a.correct / a.total) * 100))) : null,
    passed: scored.filter((a) => a.correct / a.total >= 0.8).length, practice: sbx.length, explain: subs.length, sessions: sessions.length,
    lastActive, lastLogin: u.last_login_at || null,
  };
  // Evidence: dated events that moved a level, the biggest first; questions they asked that the courses don't cover yet.
  const moves = courses.flatMap((c) => (levels.per[c.scenario].history || []).filter((h) => h.v != null && h.from != null && inRange(h.at, range))
    .map((h) => ({ at: h.at, what: h.what, module: MODULE_BY_KEY[h.module]?.title || null, score: h.score ?? null, course: c.short, from: h.from, to: h.v, delta: h.v - h.from })));
  const ups = moves.filter((m) => m.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 3);
  const downs = moves.filter((m) => m.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 2);
  const first = String(u.name).split(' ')[0].toLowerCase();
  const asked = sessions.flatMap((s) => (s.findings || []).filter((f) => f.status !== 'dismissed' && f.role !== 'host' && f.coverage !== 'covered' && (sessions.length && (s.user_ids.length === 1 || String(f.who || '').toLowerCase().includes(first))))
    .map((f) => ({ at: s.happened_on, q: f.q, where: s.kind === 'one_to_one' ? '1:1' : 'group session', module: MODULE_BY_KEY[f.module]?.title || null }))).slice(0, 3);
  const evidence = [
    ...ups.map((m) => ({ tone: 'up', at: m.at, text: `${m.what}${m.module ? ` in ${m.module}` : ''}${m.score != null ? `: ${m.score}%` : ''}. ${m.course} went from ${m.from}% to ${m.to}%.` })),
    ...downs.map((m) => ({ tone: 'down', at: m.at, text: `${m.what}${m.module ? ` in ${m.module}` : ''}${m.score != null ? `: ${m.score}%` : ''}. ${m.course} went down from ${m.from}% to ${m.to}%.` })),
    ...asked.map((a) => ({ tone: 'ask', at: a.at, text: `Asked in a ${a.where}: "${a.q.length > 140 ? `${a.q.slice(0, 139)}…` : a.q}"${a.module ? ` (${a.module}, not fully covered by the course yet)` : ''}.` })),
  ].sort((a, b) => t(b.at) - t(a.at));
  // Status, in words a manager understands.
  const pace = st?.progress?.pace || null;
  const idle = lastActive ? (range.to - lastActive) / DAY : Infinity;
  let status;
  if (!approved || st?.notStarted) status = 'not_started';
  else if (selfServe) status = pace === 'behind' ? 'behind' : pace === 'close' || idle > 14 ? 'at_risk' : 'on_track';
  else if (readiness && readiness.now >= readiness.target && pace !== 'behind') status = 'ready';
  else if (readiness && readiness.now >= readiness.target) status = 'at_risk'; // at target, but behind on the plan
  else if (pace === 'behind' || (st.week >= 8 && readiness && readiness.now < readiness.target - 20)) status = 'behind';
  else if (pace === 'close' || idle > 10 || (readiness && readiness.now < readiness.from)) status = 'at_risk';
  else status = 'on_track';
  const awaiting = st ? st.items.filter((i) => i.signoff && i.done && !i.signed_off).length : 0;
  const overdue = st ? st.items.filter((i) => i.week < st.week && !i.done).length : 0;
  const why = status === 'not_started' ? (st?.notStarted ? `Plan approved: their 12 weeks start on ${fmtDay(st.started_on)}.` : draft ? 'Their plan waits for approval.' : 'No plan yet.')
    : status === 'ready' ? `At or above target (${readiness.now}% for ${readiness.target}%).`
      : status === 'at_risk' && readiness && readiness.now >= readiness.target ? `At target on levels, but ${overdue} plan step${overdue === 1 ? '' : 's'} behind.`
        : status === 'behind' ? (pace === 'behind' ? `${overdue} plan steps overdue, week ${st.week} of ${st.weeks}.` : `${readiness.target - readiness.now} points under target in week ${st.week}.`)
          : status === 'at_risk' ? (pace === 'close' ? 'Slightly behind the planned pace.' : idle > 10 ? `No test or exercise for ${Math.floor(idle)} days.` : 'Readiness went down in this period.')
            : 'Progressing at the planned pace.';
  return {
    id: u.id, name: u.name, team: u.team || null, track: trackOf(u), trackLabel: TRACKS[trackOf(u)].label, selfServe,
    plan: approved ? 'approved' : draft ? 'draft' : 'none', notStarted: !!st?.notStarted, week: approved && !st.notStarted ? st.week : null, weeks: st?.weeks || 12, started_on: approved?.started_on || null,
    progress: st?.progress || null, overdue, awaiting, why, readiness, weekly, courses, activity, evidence, status,
    sessionIds: sessions.map((s) => s.id),
    unsentRecaps: sessions.filter((s) => s.kind !== 'product' && !s.recap_sent_at && !s.recap_skipped_at).length,
    jackNext: (st?.jackNext || []).map((i) => i.title),
  };
}

/** What a KUDO Trainer can do, each with a date and a way to know it worked. */
export function personSuggestions(p, today = Date.now()) {
  const out = [], first = p.name.split(' ')[0];
  const by = (n) => fmtDay(addDays(today, n));
  if (p.plan !== 'approved') out.push({ what: `Approve ${first}'s plan`, why: p.plan === 'draft' ? 'The plan is drafted and waits for a KUDO Trainer: their 12 weeks can\'t start without it.' : 'There is no plan yet: it comes from their self rating or knowledge test.', when: by(2), metric: 'Plan approved and week 1 open' });
  if (p.overdue >= 2 || p.progress?.pace === 'behind') out.push({ what: `Agree a catch-up plan with ${first} in a short 1:1`, why: `${p.overdue} plan step${p.overdue === 1 ? ' is' : 's are'} overdue (week ${p.week} of ${p.weeks}).`, when: by(5), metric: `Pace back to "on pace" by ${by(14)}: no overdue step left` });
  const idle = p.activity.lastActive ? Math.floor((today - p.activity.lastActive) / DAY) : null;
  if (p.plan === 'approved' && !p.notStarted && (idle == null || idle > 7)) out.push({ what: `Check in with ${first}`, why: idle == null ? 'No test or exercise taken yet.' : `No test or exercise for ${idle} days.`, when: by(3), metric: `At least one test or exercise by ${by(7)}` });
  for (const c of p.courses.filter((x) => x.gap > 0).sort((a, b) => b.gap - a.gap).slice(0, 2)) {
    const course = MODULE_BY_KEY[c.module]?.title || c.label;
    out.push({ what: `Coach ${first} on ${course}`, why: `${c.short} is at ${c.now}%, ${c.gap} points under the ${c.target}% target${c.change < 0 ? `, and went down ${-c.change} points in this period` : c.change > 0 ? `, up ${c.change} points in this period` : ''}.`, when: by(7), metric: `${c.short} at ${c.target}% or more at the next ${course} test, by ${by(21)}` });
  }
  if (p.awaiting) out.push({ what: `Sign off ${p.awaiting} practice task${p.awaiting > 1 ? 's' : ''}`, why: 'They did the work and wait for a KUDO Trainer.', when: by(2), metric: 'Nothing left waiting for sign-off' });
  if (p.unsentRecaps) out.push({ what: `Send the recap of ${p.unsentRecaps} session${p.unsentRecaps > 1 ? 's' : ''}`, why: 'They took part, and the key takeaways help them retain it.', when: by(2), metric: 'Recap sent and opened by them' });
  if (!out.length && p.status === 'ready') out.push({ what: `Give ${first} a stretch goal`, why: 'At or above target: keep them sharp.', when: by(14), metric: 'Their strongest course at 90% or more, or a client case presented at the group session' });
  if (!out.length) out.push({ what: `Keep ${first}'s pace`, why: 'Progressing as planned.', when: by(14), metric: 'Pace stays "on pace" and readiness keeps going up' });
  return out.slice(0, 5);
}

/** A team or everyone: who's where, the courses that hold the group back, and actions for the group. */
export function groupFigures(people, today = Date.now()) {
  const counts = Object.fromEntries(Object.keys(STATUS).map((k) => [k, people.filter((p) => p.status === k).length]));
  const withR = people.filter((p) => p.readiness);
  const readiness = withR.length ? { from: round(avg(withR.map((p) => p.readiness.from))), now: round(avg(withR.map((p) => p.readiness.now))), target: round(avg(withR.map((p) => p.readiness.target))), start: round(avg(withR.map((p) => p.readiness.start))) } : null;
  const courses = SCENARIOS.map((s) => {
    const rows = withR.map((p) => p.courses.find((c) => c.scenario === s.key)).filter(Boolean);
    if (!rows.length) return null;
    return { scenario: s.key, short: s.short, label: s.label, module: MODULE_FOR_SCENARIO[s.key], from: round(avg(rows.map((r) => r.from))), now: round(avg(rows.map((r) => r.now))), target: round(avg(rows.map((r) => r.target))), below: rows.filter((r) => r.gap > 0).length, n: rows.length };
  }).filter(Boolean);
  const movers = withR.map((p) => ({ name: p.name, change: p.readiness.now - p.readiness.from })).sort((a, b) => b.change - a.change);
  const activity = { tests: people.reduce((n, p) => n + p.activity.tests, 0), practice: people.reduce((n, p) => n + p.activity.practice, 0), sessions: new Set(people.flatMap((p) => p.sessionIds)).size };
  const scores = people.map((p) => p.activity.avgScore).filter((x) => x != null);
  activity.avgScore = scores.length ? round(avg(scores)) : null;
  activity.active = people.filter((p) => p.activity.lastActive && today - p.activity.lastActive <= 7 * DAY).length;
  const by = (n) => fmtDay(addDays(today, n));
  const actions = [];
  const drafts = people.filter((p) => p.plan !== 'approved');
  if (drafts.length) actions.push({ what: `Approve ${drafts.length} plan${drafts.length > 1 ? 's' : ''}`, why: `${drafts.slice(0, 4).map((p) => p.name).join(', ')}${drafts.length > 4 ? ` and ${drafts.length - 4} more` : ''} can't start without it.`, when: by(2), metric: 'Every plan approved' });
  const behind = people.filter((p) => p.status === 'behind' || p.status === 'at_risk');
  if (behind.length) actions.push({ what: `A short 1:1 with each person at risk or behind (${behind.length})`, why: behind.slice(0, 5).map((p) => p.name).join(', ') + (behind.length > 5 ? ` and ${behind.length - 5} more` : ''), when: by(7), metric: `Each of them back to "on track" by ${by(21)}` });
  for (const c of courses.filter((x) => x.now < x.target && x.below >= Math.max(2, Math.ceil(x.n / 3))).sort((a, b) => (a.now - a.target) - (b.now - b.target)).slice(0, 2)) {
    const course = MODULE_BY_KEY[c.module]?.title || c.label;
    actions.push({ what: `A group session on ${course}`, why: `${c.below} of ${c.n} people are under target there. The group average is ${c.now}% against ${c.target}%.`, when: by(10), metric: `Group average on ${c.short} at ${c.target}% by ${by(28)}, measured by the next ${course} test` });
  }
  const recaps = people.reduce((n, p) => n + p.unsentRecaps, 0);
  if (recaps) actions.push({ what: `Send ${recaps} session recap${recaps > 1 ? 's' : ''}`, why: 'People took part and haven\'t received the key takeaways.', when: by(2), metric: 'Every recap sent' });
  if (!actions.length) actions.push({ what: 'Keep the rhythm', why: 'Everyone is on track or ready.', when: by(14), metric: 'No one at risk at the next report' });
  return { counts, readiness, courses, movers, activity, actions: actions.slice(0, 6) };
}

/** The headline, in plain sentences, from the figures only. Claude rewrites it when the key is set, never adding facts. */
function summaryBuiltIn(kind, d) {
  if (kind === 'person') {
    const p = d.people[0], s = STATUS[p.status], first = p.name.split(' ')[0];
    const bits = [`${first} is ${s.label.toLowerCase()}. ${p.why}`];
    if (p.readiness) bits.push(`Readiness is ${p.readiness.now}% against a ${p.readiness.target}% target, ${p.readiness.now - p.readiness.from >= 0 ? 'up' : 'down'} ${Math.abs(p.readiness.now - p.readiness.from)} points in this period (started at ${p.readiness.start}%).`);
    if (p.progress) bits.push(`${p.progress.done} of ${p.progress.total} plan steps are done${p.week ? `, week ${p.week} of ${p.weeks}` : ''}.`);
    bits.push(`In the period: ${p.activity.tests} test${p.activity.tests === 1 ? '' : 's'}${p.activity.avgScore != null ? ` (average ${p.activity.avgScore}%)` : ''}, ${p.activity.practice} practice run${p.activity.practice === 1 ? '' : 's'}, ${p.activity.sessions} session${p.activity.sessions === 1 ? '' : 's'}.`);
    const g = p.courses.filter((c) => c.gap > 0).sort((a, b) => b.gap - a.gap)[0];
    if (g) bits.push(`The biggest gap is ${g.short} (${g.now}% for ${g.target}%).`);
    return bits.join(' ');
  }
  const g = d.group, n = d.people.length;
  const bits = [`${n} ${n === 1 ? 'person' : 'people'}: ${Object.entries(g.counts).filter(([, v]) => v).map(([k, v]) => `${v} ${STATUS[k].label.toLowerCase()}`).join(', ')}.`];
  if (g.readiness) bits.push(`Average readiness is ${g.readiness.now}% against ${g.readiness.target}%, ${g.readiness.now - g.readiness.from >= 0 ? 'up' : 'down'} ${Math.abs(g.readiness.now - g.readiness.from)} points in this period.`);
  const weak = [...g.courses].sort((a, b) => (a.now - a.target) - (b.now - b.target))[0];
  if (weak && weak.now < weak.target) bits.push(`${weak.short} holds the group back most: ${weak.now}% for ${weak.target}%, ${weak.below} of ${weak.n} under target.`);
  bits.push(`${g.activity.tests} tests and ${g.activity.practice} practice runs in the period; ${g.activity.active} of ${n} active in the last 7 days.`);
  return bits.join(' ');
}

/** Build the whole report. scope: { kind: 'person'|'team'|'all', userId, team, track ('all' or a track key), from, to }. */
export async function buildReport(scope) {
  const to = scope.to ? t(`${scope.to}T23:59:59Z`) : Date.now();
  const ctx = await loadContext();
  const plans = (await q("SELECT user_id,version,status,data,started_on FROM plans WHERE status IN ('draft','approved')")).rows;
  const firstStart = plans.filter((p) => p.status === 'approved' && p.started_on).map((p) => t(p.started_on)).sort((a, b) => a - b)[0];
  const from = scope.from ? t(`${scope.from}T00:00:00Z`) : (firstStart || to - 30 * DAY);
  if (!(from < to)) throw Object.assign(new Error('The start date must be before the end date.'), { status: 400 });
  const range = { from, to };
  let users = ctx.users.filter((u) => (scope.kind === 'person' ? u.id === Number(scope.userId) : inScope(u.is_demo)));
  if (scope.kind === 'team') users = users.filter((u) => (u.team || '') === (scope.team || ''));
  if (scope.track && scope.track !== 'all') users = users.filter((u) => trackOf(u) === scope.track);
  if (!users.length) throw Object.assign(new Error(scope.kind === 'person' ? 'That trainee isn\'t in the Academy (or isn\'t active).' : 'Nobody matches these filters.'), { status: 400 });
  const ids = users.map((u) => u.id);
  const sess = (await q('SELECT id,kind,title,happened_on,user_ids,findings,recap_sent_at,recap_skipped_at FROM sessions WHERE status=$1 AND user_ids && $2', ['ready', ids])).rows;
  const sessionsByUser = new Map(ids.map((id) => [id, sess.filter((s) => s.user_ids.includes(id))]));
  const people = users.map((u) => personFigures(u, ctx, plans, range, sessionsByUser)).sort((a, b) => NEED[a.status] - NEED[b.status] || a.name.localeCompare(b.name));
  for (const p of people) p.suggestions = personSuggestions(p);
  const group = scope.kind === 'person' ? null : groupFigures(people);
  const kind = scope.kind === 'person' ? 'person' : 'group';
  const title = scope.kind === 'person' ? people[0].name : scope.kind === 'team' ? `Team: ${scope.team || 'No team'}` : 'All trainees';
  const data = { kind, title, range, track: scope.track && scope.track !== 'all' ? TRACKS[scope.track]?.label : 'All programs', people, group, generated: Date.now() };
  // The KPIs (with their targets and the period before) for a report on everyone: what executives ask for first.
  if (scope.kind === 'all') { const { computeKpis } = await import('./kpis.js'); data.kpis = (await computeKpis({ from, to, track: scope.track || 'all' })).kpis; }
  // The summary: Claude writes it from these figures when the key is set; otherwise (or on failure) the Academy does.
  data.summary = summaryBuiltIn(kind, data); data.summaryBy = 'academy';
  if (claudeOn() && scope.summary !== false) {
    const facts = kind === 'person' ? { person: { ...people[0], weekly: undefined, suggestions: undefined } } : { group: { ...group, actions: undefined }, people: people.map((p) => ({ name: p.name, status: p.status, readiness: p.readiness, pace: p.progress?.pace, tests: p.activity.tests })) };
    const j = await claudeJSON(`You write the executive summary of a training report for the managers of KUDO's training Academy. ${STYLE} Use only the figures given. No advice beyond what the figures show.`,
      `Period: ${fmtDay(from)} to ${fmtDay(to)}. Program: ${data.track}. Write 4 to 6 short sentences: where things stand, what moved in the period, the main risk, what matters next. Return JSON only: {"summary":"..."}.\n\nFigures:\n${JSON.stringify(facts).slice(0, 60000)}`, { maxTokens: 800, timeout: 45000 });
    if (j?.summary && String(j.summary).length > 40) { data.summary = String(j.summary).replace(/\u2014/g, ',').slice(0, 1400); data.summaryBy = 'claude'; }
  }
  return data;
}

/** What the report form offers: teams, programs and people in scope. */
export async function reportOptions() {
  const ctx = await loadContext();
  const users = ctx.users.filter((u) => inScope(u.is_demo));
  return {
    people: users.map((u) => ({ id: u.id, name: u.name, team: u.team || null, track: trackOf(u) })),
    teams: [...new Set(users.map((u) => u.team || ''))].sort(),
    tracks: Object.entries(TRACKS).filter(([k]) => users.some((u) => trackOf(u) === k)).map(([k, v]) => ({ key: k, label: v.label })),
  };
}
