// Weekly Challenge (admins): the standing of a week with full names, who hasn't played yet, how each question went and
// how the weeks compare. One league at a time: the client-facing Program, or Everyone (other tracks and Month 0).
// Read-only. Test accounts never count; in Practice mode the page reads the test trainees instead.
import { h, api } from './ui.js';
import { pageHead, tile, tiles, status, emptyKd, figHelp } from './adm-ui.js';

const LEAGUES = [['client', 'Client-facing Program'], ['everyone', 'Everyone']];
const fmtWeek = (w) => new Date(`${w}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const fmtTime = (s) => (s == null ? '–' : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`);
const fmtWhen = (d) => new Date(d).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Paris' });
const score = (c, t) => `${Number.isInteger(c) ? c : c.toFixed(1)}/${t}`;
const person = (id, name) => h('a', { href: `#person-${id}` }, name);
const table = (heads, rows, cls = '') => h('div', { class: 'tbl-wrap' }, h('table', { class: `tbl ${cls}` },
  h('thead', null, h('tr', null, heads.map(([t, num]) => h('th', { class: num ? 'num' : '' }, t)))), h('tbody', null, rows)));

function weekState(d) {
  if (d.open) return status(`Open until Sunday 8:00 Paris time`, 'wait');
  if (d.final) return status('Final', 'ok');
  return status('Not open yet', 'off');
}

function standingsCard(d) {
  if (!d.standings.length) {
    return emptyKd(d.open ? 'Nobody has finished this week yet' : 'Nobody played this week',
      d.open ? 'Results show here as trainees finish. The list below shows who hasn\'t played.' : null);
  }
  const medal = ['ch-1', 'ch-2', 'ch-3'];
  return h('div', { class: 'card' }, h('h2', null, d.final ? 'Final standing ' : 'Standing so far ', figHelp('challenge')),
    h('p', { class: 'muted' }, 'Ranked by correct answers, then time, then who finished first. Trainees see first names and an initial.'),
    table([['#', 1], ['Trainee'], ['Team'], ['Score', 1], ['Time', 1], ['Finished'], ['Weeks played', 1]], d.standings.map((r) => h('tr', { class: r.rank <= 3 ? `ch-top ${medal[r.rank - 1]}` : '' },
      h('td', { class: 'num' }, h('b', null, String(r.rank))),
      h('td', null, person(r.userId, r.name), r.playedBy ? h('small', { class: 'muted' }, ` played by ${r.playedBy}`) : null),
      h('td', null, r.team || '–'),
      h('td', { class: 'num' }, score(r.correct, r.total)),
      h('td', { class: 'num' }, fmtTime(r.seconds)),
      h('td', null, fmtWhen(r.finishedAt)),
      h('td', { class: 'num' }, String(r.weeksPlayed)))), 'ch-tbl'));
}

function notPlayedCard(d) {
  const rows = [
    ...d.unfinished.map((u) => h('tr', null, h('td', null, person(u.userId, u.name)), h('td', null, u.team || '–'),
      h('td', null, status(`Started ${fmtWhen(u.startedAt)}, not finished`, 'wait')))),
    ...d.notPlayed.map((u) => h('tr', null, h('td', null, person(u.userId, u.name)), h('td', null, u.team || '–'),
      h('td', null, u.lastPlayed ? `Last played the week of ${fmtWeek(u.lastPlayed)} (${u.weeksPlayed} ${u.weeksPlayed === 1 ? 'week' : 'weeks'} in all)` : 'Never played'))),
  ];
  if (!rows.length) return h('div', { class: 'card' }, h('h2', null, 'Everyone played'), h('p', { class: 'muted' }, 'Every trainee in this league finished this week\'s challenge.'));
  return h('div', { class: 'card' }, h('h2', null, `${d.open ? 'Not played yet' : 'Didn\'t play'} (${rows.length})`),
    h('p', { class: 'muted' }, d.open ? 'A gentle nudge before Sunday 8:00 works better than a reminder after it closes.' : 'The challenge is optional. A trainee who skips several weeks in a row may be behind on the Program.'),
    table([['Trainee'], ['Team'], ['Status']], rows));
}

function questionsCard(d) {
  const any = d.questions.some((x) => x.answered);
  return h('div', { class: 'card' }, h('h2', null, 'How each question went'),
    h('p', { class: 'muted' }, any ? 'Hardest first. A low score on one question often points at a course section to review with the team. "Sure but wrong" counts answers given with high confidence.' : 'The week\'s questions. Scores show once someone finishes.'),
    table([['Question'], ['Course'], ['Right', 1], ['Sure but wrong', 1]], d.questions.map((x) => h('tr', null,
      h('td', null, h('div', null, x.q), h('small', { class: 'muted' }, `Answer: ${x.answer ?? '–'}`),
        x.commonWrong ? h('small', { class: 'ch-wrong' }, `Most picked wrong answer: ${x.commonWrong.text} (${x.commonWrong.n})`) : null),
      h('td', null, x.course),
      h('td', { class: 'num' }, x.answered ? h('span', { class: `ch-pct ${x.pct < 50 ? 'low' : x.pct < 75 ? 'mid' : 'ok'}` }, `${x.pct}%`) : '–', x.answered ? h('small', { class: 'muted' }, ` ${x.right} of ${x.answered}`) : null),
      h('td', { class: 'num' }, x.answered ? String(x.sureWrong) : '–'))), 'ch-q'));
}

function trendCard(d, go) {
  if (!d.trend.length) return null;
  const max = Math.max(...d.trend.map((t) => t.players), 1);
  return h('div', { class: 'card' }, h('h2', null, 'Week by week'),
    h('p', { class: 'muted' }, 'The last 12 weeks played in this league. Click a week to open it.'),
    table([['Week of'], ['Players'], ['Average', 1], ['Median time', 1], ['Winner']], d.trend.map((t) => h('tr', { class: t.week === d.week ? 'ch-here' : '' },
      h('td', null, h('a', { href: '#', on: { click: (e) => { e.preventDefault(); go({ week: t.week }); } } }, fmtWeek(t.week)), t.final ? null : h('small', { class: 'muted' }, ' (open)')),
      h('td', null, h('span', { class: 'ch-bar' }, h('i', { style: `width:${Math.round((100 * t.players) / max)}%` })), ` ${t.players}`),
      h('td', { class: 'num' }, t.avg == null ? '–' : `${t.avg}%`),
      h('td', { class: 'num' }, fmtTime(t.medianSeconds)),
      h('td', null, t.winner))), 'ch-trend'));
}

export async function challengeAdminView() {
  const root = h('div', null);
  let state = { week: null, league: 'client' };
  const go = async (patch = {}) => {
    state = { ...state, ...patch };
    const qs = new URLSearchParams({ league: state.league, ...(state.week ? { week: state.week } : {}) });
    const d = await api('GET', `/api/admin/challenge?${qs}`);
    state.week = d.week;
    const weekSel = h('select', { 'aria-label': 'Week', on: { change: (e) => go({ week: e.target.value }) } },
      d.weeks.map((w) => h('option', { value: w, selected: w === d.week }, `Week of ${fmtWeek(w)}${w === d.weeks[0] && d.current ? ' (this week)' : ''}`)));
    const leagueSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'League' }, LEAGUES.map(([k, l]) =>
      h('button', { type: 'button', 'aria-pressed': String(k === d.league), on: { click: () => go({ league: k }) } }, l)));
    const s = d.summary;
    root.replaceChildren(
      pageHead('Weekly Challenge', 'Who played, the standing and how the questions went, week by week. Test accounts never count.'),
      h('div', { class: 'ch-ctrl' }, leagueSeg, weekSel, weekState(d)),
      tiles(
        tile('people', `${s.played}/${s.eligible}`, 'played', s.unfinished ? `${s.unfinished} started, not finished` : `${s.eligible ? Math.round((100 * s.played) / s.eligible) : 0}% of the league`, { tone: 'blue' }),
        tile('star', s.avg == null ? '–' : `${s.avg}%`, 'average score', s.perfect ? `${s.perfect} perfect ${s.perfect === 1 ? 'score' : 'scores'}` : null, { tone: 'green' }),
        tile('clock', fmtTime(s.medianSeconds), 'median time', null, { tone: 'amber' }),
        tile('flag', d.standings[0]?.name.split(/\s+/)[0] || '–', d.final ? 'winner' : 'in the lead', d.standings[0] ? `${score(d.standings[0].correct, d.standings[0].total)} in ${fmtTime(d.standings[0].seconds)}` : null, { tone: 'violet' })),
      standingsCard(d), notPlayedCard(d), questionsCard(d), trendCard(d, go));
  };
  await go();
  return root;
}
