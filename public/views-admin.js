import * as P from './views-admin-programme.js';
import { activityPanel } from './views-activity.js';
import { tabGlance } from './views-glance.js';
import { h, api, toast, modal, pct, fmtDate, dateOnly, KIND, DELIVERY, reading, initials, importsHead, tipI, metaRow, inScope, avatar, PHOTOS, loadPhotos } from './ui.js';
import { pairedBars, COLORS } from './charts.js';
import { scoreRing } from './assess-ui.js';
import { pageHead, tile, tiles, status, emptyKd, aicon, figHelp, figuresButton } from './adm-ui.js';
import { homeView, resultsView, progressView, planView, latest, scoresFor } from './views-trainee.js';

let META = null;
const THEME = ['hi', 'ai'];
export async function meta() { if (!META) META = await api('GET', '/api/admin/meta'); return META; }
const scLabel = (k) => META.scenarios.find((s) => s.key === k)?.label || k;
const scShort = (k) => META.scenarios.find((s) => s.key === k)?.short || k;
const kpi = (l, v, n) => h('div', { class: 'card kpi' }, h('div', { class: 'label' }, l), h('div', { class: 'value' }, v), h('div', { class: 'note' }, n));
const legend = () => h('div', { class: 'legend' }, h('span', null, h('i', { style: `background:${COLORS.self}` }), 'Self rating'), h('span', null, h('i', { style: `background:${COLORS.live}` }), 'Knowledge test'));
const field = (l, el, hint) => h('label', { class: 'f' }, h('span', { class: 'l' }, l), el, hint ? h('div', { class: 'hint' }, hint) : null);
const select = (opts, val, attrs = {}) => h('select', attrs, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val ?? '') }, l)));
const scOpts = (blank) => [...(blank ? [['', blank]] : []), ...META.scenarios.map((s) => [s.key, s.label])];

// ---------------------------------------------------------------- Overview
export async function overviewView() {
  await meta();
  const d = await api('GET', '/api/admin/overview');
  const rows = d.byScenario.map((r) => ({ label: scShort(r.scenario), self: r.self, live: r.live }));
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Overview'), h('p', null, 'The whole team at a glance. Full detail on each person is under Team.'))),
    h('div', { class: 'grid g4' },
      kpi('Trainees', d.counts.trainees, `${d.counts.selfDone} Self Assessments, ${d.counts.liveDone} tests`),
      kpi('Average self rating', pct(d.avgSelf), d.avgSelf != null ? 'Latest Self Assessment' : 'No Self Assessment yet'),
      kpi('Average test score', pct(d.avgLive), d.avgSelf != null && d.avgLive != null ? `${d.avgLive - d.avgSelf >= 0 ? '+' : ''}${Math.round(d.avgLive - d.avgSelf)} pts vs self rating` : d.avgLive != null ? 'Latest test' : 'No test yet'),
      kpi('Plan completion', d.planTotals.total ? pct((d.planTotals.done / d.planTotals.total) * 100) : 'None', d.planTotals.total ? `${d.planTotals.done} of ${d.planTotals.total} items` : 'No plans loaded yet')),
    h('div', { class: 'grid g-8-4', style: 'margin-top:16px;align-items:start' },
      h('div', { class: 'card' }, h('h2', null, 'Team by scenario'), h('p', { class: 'sub' }, 'Average self rating next to average test score'), legend(), (() => { const has = rows.filter((r) => r.self != null || r.live != null); return has.length ? h('div', null, pairedBars(has), has.length < rows.length ? h('div', { class: 'muted small' }, `${rows.length - has.length} scenarios without results yet`) : null) : h('div', { class: 'empty' }, 'No results yet: import a Self Assessment or a test under Imports.'); })()),
      h('div', { class: 'stack' },
        h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h2', null, 'Top training priorities'), h('a', { href: '#priorities' }, 'See all')),
          d.topPriorities.map((p) => h('div', { class: 'row spread', style: 'padding:9px 0;border-top:1px solid var(--border-soft)' }, h('b', null, scShort(p.scenario)), h('span', { class: 'row' }, p.safetyNet ? h('span', { class: 'chip amber' }, 'Safety net') : null, h('span', { class: `chip ${p.tier === 1 ? 'coral' : p.tier === 2 ? 'amber' : 'grey'}` }, `${p.priority}, Tier ${p.tier}`))))),
        h('div', { class: 'card' }, h('h2', null, 'Regions'),
          h('table', { class: 'tbl', style: 'margin-top:8px' }, h('thead', null, h('tr', null, ['Region', 'Self', 'Test'].map((x, i) => h('th', { class: i ? 'num' : '' }, x)))),
            h('tbody', null, d.byRegion.map((r) => h('tr', null, h('td', null, h('b', null, r.region), h('span', { class: 'muted small sep-l' }, `${r.liveDone}/${r.people} tested`)), h('td', { class: 'num' }, pct(r.self)), h('td', { class: 'num' }, pct(r.live))))))),
        d.pendingLive.length ? h('div', { class: 'card' }, h('h2', null, 'Test not taken yet'), h('p', { class: 'sub' }, 'CMs & Sales without a live test result'), d.pendingLive.map((p) => h('div', { class: 'row spread', style: 'padding:6px 0' }, h('a', { href: `#person-${p.id}` }, p.name), h('span', { class: 'chip grey' }, p.region || 'None')))) : null)));
}

// ---------------------------------------------------------------- Team
// Built to be read at a glance: where everyone stands against the target, who is keeping pace, which courses are
// weakest, then one card per person. Test accounts are never in these figures.
const PACE = { on: ['On track', 'p-ok'], close: ['Slightly behind', 'p-mid'], behind: ['Behind', 'p-low'] };
const PACE_IC = { on: 'M5 12.5l4.2 4.2L19 7', close: 'M12 7v5l3 2', behind: 'M12 7v6M12 16.5v.5' };
const paceIcon = (k) => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${k === 'on' ? '' : '<circle cx="12" cy="12" r="9"/>'}<path d="${PACE_IC[k]}"/></svg>`; return t.content.firstChild; };

/** Everyone on one line: a faint dot where they started, a solid avatar where they are now. Each team's target is a
 *  dashed line with the team's name (one line when every team has the same target). People close together move to the
 *  next lane so no one hides another. Before a plan is approved, the knowledge test result stands in. */
function readinessTrack(people) {
  const pts = people.filter((p) => p.ready?.now != null).sort((a, b) => a.ready.now - b.ready.now);
  const byT = new Map(); for (const p of people) { if (p.target == null) continue; if (!byT.has(p.target)) byT.set(p.target, new Set()); byT.get(p.target).add(p.teamTarget ? p.team : 'Program target'); }
  const targets = [...byT.entries()].sort((a, b) => a[0] - b[0]);
  const lowT = targets.length ? targets[0][0] : 80;
  const lo = Math.max(0, Math.floor((Math.min(...pts.map((p) => Math.min(p.ready.start ?? p.ready.now, p.ready.now)), lowT) - 8) / 10) * 10);
  const x = (v) => ((v - lo) / (100 - lo)) * 100;
  const lanes = [];
  const marks = pts.map((p) => {
    const from = Math.min(p.ready.start ?? p.ready.now, p.ready.now), to = Math.max(p.ready.start ?? p.ready.now, p.ready.now);
    let lane = lanes.findIndex((end) => x(from) - end > 7); if (lane < 0) { lane = lanes.length; lanes.push(0); }
    lanes[lane] = x(to);
    const up = p.ready.now >= (p.ready.start ?? p.ready.now);
    const tip = p.ready.test ? `${p.name} (${p.team || 'no team'}): ${pct(p.ready.now)} on the knowledge test, target ${p.target}%` : `${p.name} (${p.team || 'no team'}): ${pct(p.ready.start)} at the start, ${pct(p.ready.now)} now, target ${p.target}%`;
    return h('a', { class: `rt-p ${p.ready.now >= p.target ? 'is-ready' : ''}`, href: `#person-${p.id}`, style: `--l:${lane};--a:${x(from)}%;--b:${x(to)}%`, title: tip, 'aria-label': tip },
      h('span', { class: 'rt-line' }), h('span', { class: 'rt-start', style: `left:${up ? 0 : 100}%` }), h('span', { class: 'rt-av', style: `left:${up ? 100 : 0}%` }, initials(p.name)));
  });
  const ticks = []; for (let v = lo; v <= 100; v += 10) ticks.push(h('span', { class: 'rt-tick', style: `left:${x(v)}%` }, `${v}%`));
  const single = targets.length <= 1;
  const tlines = targets.map(([t, teams], i) => h('span', { class: 'rt-target', style: `left:${x(t)}%;--tl:${i}` }, h('b', { class: x(t) > 70 ? 'to-left' : '' }, single ? `Target ${t}%` : `${[...teams].sort((a, b) => (a === 'Program target') - (b === 'Program target') || a.localeCompare(b)).join(', ')} ${t}%`)));
  return h('div', { class: `rt${single ? '' : ' multi'}`, style: `--lanes:${Math.max(1, lanes.length)};--tn:${Math.max(1, targets.length)}` },
    h('div', { class: 'rt-field' }, ...tlines, ...marks),
    h('div', { class: 'rt-axis' }, ...ticks));
}
/** The weakest courses for the team: knowledge test average per course, lowest first, with the course's target notch. */
function weakCourses(byScenario) {
  const rows = byScenario.filter((s) => s.live != null).sort((a, b) => (a.live - a.target) - (b.live - b.target)).slice(0, 5);
  if (!rows.length) return h('p', { class: 'muted small' }, 'Shows once knowledge test results are in, course by course.');
  return h('ul', { class: 'wc-list' }, rows.map((s) => h('li', { title: `${scLabel(s.scenario)}: ${pct(s.live)} on the knowledge test, target ${s.target}%` },
    h('span', { class: 'wc-name' }, scLabel(s.scenario)), h('b', null, pct(s.live)),
    h('span', { class: 'wk-bar' }, h('i', { class: s.live >= s.target ? 'p-ok' : s.live >= s.target - 15 ? 'p-mid' : 'p-low', style: `width:${Math.round(s.live)}%` }), h('em', { style: `left:${s.target}%` })))));
}
// Export: one CSV per area, so each opens as a plain table in Excel or Google Sheets.
const EXPORTS = [['people', 'People and progress', 'One row per person: readiness, target, plan week, steps done, pace, capstone'],
  ['tests', 'Course tests', 'Every course test, Weekly Challenge and spaced review, with the score'],
  ['challenge', 'Weekly Challenge', 'Every finished run, week by week, with the rank'],
  ['inputs', '1:1s, observations and capstones', 'What was logged, by whom, and capstone scores (the notes stay in the Academy)'],
  ['feedback', 'Course feedback', 'Ratings and comments trainees left on each course'],
  ['results', 'Knowledge test', 'The test taken before the Program, per scenario']];
function exportMenu() {
  return h('button', { type: 'button', class: 'btn', on: { click: () => modal('Export', h('div', { class: 'exp-list' },
    h('p', { class: 'muted' }, 'CSV files for Excel or Google Sheets. Test accounts are left out. Each download is written to the Activity log.'),
    EXPORTS.map(([k, l, d]) => h('a', { class: 'exp-row', href: `/api/admin/export/${k}.csv`, download: '' }, h('b', null, l), h('small', null, d))))) } }, 'Export');
}

function personCard(p, target) {
  const r = p.ready, pace = p.pace && PACE[p.pace];
  const pl = p.planPct ?? (p.planTotal ? Math.round((p.planDone / p.planTotal) * 100) : null);
  return h('a', { class: 'pc', href: `#person-${p.id}` },
    h('div', { class: 'pc-head' }, avatar(p.id, p.name), h('div', null, h('b', null, p.name), h('small', null, metaRow([p.team, p.region])))),
    h('div', { class: 'pc-mid' },
      h('div', { class: 'pc-ring' }, r?.now != null ? scoreRing(Math.round(r.now), { target, pass: r.now >= target, size: 'sm' }) : h('span', { class: 'pc-none' }, 'No plan'), h('small', null, r?.test ? 'Knowledge test' : 'Readiness')),
      h('div', { class: 'pc-facts' },
        h('div', null, h('span', null, 'Knowledge test'), p.live != null ? h('b', null, pct(p.live), ' ', gapNote(p.self, p.live)) : h('b', { class: 'muted' }, 'Not taken')),
        h('div', null, h('span', null, p.week ? `Plan: week ${p.week} of 12, ${pl}% done` : 'Plan'), pl != null ? h('span', { class: 'pc-bar' }, h('i', { style: `width:${Math.max(pl, 2)}%` })) : h('b', { class: 'muted' }, 'Not started')))),
    p.stage === 'onboarding' ? h('div', { class: 'pc-pace none' }, 'Month 0: onboarding, then their 12 weeks')
      : (p.track || 'client') !== 'client' ? h('div', { class: 'pc-pace none' }, `${trackLabel(p)} track, self-serve`)
      : pace ? h('div', { class: `pc-pace ${pace[1]}` }, paceIcon(p.pace), pace[0]) : h('div', { class: 'pc-pace none' }, 'Plan waiting for approval'));
}
export async function teamView() {
  await meta();
  let [list, d, prog] = await Promise.all([api('GET', '/api/admin/trainees'), api('GET', '/api/admin/overview'), api('GET', '/api/admin/programme')]);
  const byId = new Map(prog.rows.map((r) => [r.id, r]));
  const target = prog.settings?.target || 80;
  for (const p of list) { const r = byId.get(p.id); p.target = r?.target ?? target; p.teamTarget = !!r?.teamTarget; p.ready = r?.readiness?.now != null ? r.readiness : p.live != null ? { start: p.live, now: p.live, test: true } : null; p.pace = r?.progress?.pace || null; p.week = r?.week || null; p.planPct = r?.progress ? r.progress.pct : null; }
  // The Program figures count the client-facing people on their 12 weeks only: Month 0 and the other tracks have their own paths.
  const all = list;
  const inProgram = (p) => (p.track || 'client') === 'client' && p.stage !== 'onboarding';
  const whoOf = (p) => (p.stage === 'onboarding' ? 'month0' : (p.track || 'client'));
  list = all.filter(inProgram);
  let q = '', region = '', team = '', noTest = false, who = 'client';
  const grid = h('div', { class: 'pc-grid' });
  const draw = () => {
    const rows = all.filter((p) => (!who || whoOf(p) === who) && (!q || (p.name + p.email).toLowerCase().includes(q)) && (!region || p.region === region) && (!team || p.team === team) && (!noTest || p.live == null))
      .sort((a, b) => ({ behind: 0, close: 1, on: 2 }[a.pace] ?? 3) - ({ behind: 0, close: 1, on: 2 }[b.pace] ?? 3) || a.name.localeCompare(b.name));
    grid.replaceChildren(...(rows.length ? rows.map((p) => personCard(p, target)) : [h('p', { class: 'muted' }, 'No one matches.')]));
  };
  draw();
  const withPace = list.filter((p) => p.pace);
  const n = (k) => withPace.filter((p) => p.pace === k).length;
  const tested = list.filter((p) => p.live != null).length;
  const readyN = list.filter((p) => p.ready?.now != null && p.ready.now >= p.target).length;
  const tset = [...new Set(list.map((p) => p.target))];
  const noPlan = list.some((p) => p.ready?.test);
  return h('div', { class: 'page tm-page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Team'), h('p', null, `${list.length} in the 12-week Program${all.length > list.length ? `, ${all.length - list.length} on Month 0 or another track` : ''}. Click anyone for their results, plan, notes and 1:1s.`)),
      h('div', { class: 'ph-acts' }, figuresButton(), exportMenu())),
    h('section', { class: 'card tm-hero' },
      h('div', { class: 'tm-hero-h' }, h('h2', null, 'Where everyone stands ', figHelp('atTarget')), h('p', null, `${readyN} of ${list.length} at ${tset.length > 1 ? 'their team\'s target' : `the ${tset[0] ?? target}% target`}, ${noPlan ? 'from the knowledge test until their plan starts' : 'from where they started to today'}. Point at anyone for their figures.`)),
      readinessTrack(list)),
    h('div', { class: 'tm-tiles' },
      h('div', { class: 'card tm-tile' }, h('h2', null, 'Keeping pace ', figHelp('pace')),
        withPace.length ? h('div', { class: 'pace-bar', role: 'img', 'aria-label': `${n('on')} on track, ${n('close')} slightly behind, ${n('behind')} behind` }, ...['on', 'close', 'behind'].filter((k) => n(k)).map((k) => h('span', { class: PACE[k][1], style: `flex:${n(k)}` }, String(n(k))))) : h('p', { class: 'muted' }, 'No approved plans yet.'),
        h('ul', { class: 'pace-key' }, ['on', 'close', 'behind'].map((k) => h('li', { class: PACE[k][1] }, paceIcon(k), `${n(k)} ${PACE[k][0].toLowerCase()}`)))),
      h('div', { class: 'card tm-tile tm-rings' },
        h('div', null, scoreRing(list.length ? Math.round((tested / list.length) * 100) : 0, { label: `${tested}/${list.length}` }), h('span', null, 'took the knowledge test ', figHelp('test'))),
        (() => { const pr = prog.rows.filter((r) => inScope(r.demo) && r.progress && byId.has(r.id) && list.some((p) => p.id === r.id)); const tot = pr.reduce((a, r) => a + r.progress.total, 0), done = pr.reduce((a, r) => a + r.progress.done, 0); return h('div', null, scoreRing(tot ? Math.round((done / tot) * 100) : 0), h('span', null, 'plan steps done ', figHelp('planDone'))); })(),
        h('div', null, scoreRing(d.avgLive != null ? Math.round(d.avgLive) : 0, { target, label: pct(d.avgLive) }), h('span', null, 'average knowledge test ', figHelp('test')))),
      h('div', { class: 'card tm-tile' }, h('h2', null, 'Weakest courses'), weakCourses(d.byScenario), h('a', { href: '#priorities', class: 'small' }, 'Full training priorities'))),
    h('div', { class: 'row tm-filters' },
      h('h2', null, 'People'),
      h('input', { type: 'search', placeholder: 'Search a name or email', 'aria-label': 'Search', on: { input: (e) => { q = e.target.value.toLowerCase(); draw(); } } }),
      select([['', 'All regions'], ...META.regions.map((r) => [r, r])], '', { 'aria-label': 'Region', on: { change: (e) => { region = e.target.value; draw(); } } }),
      select([['', 'All teams'], ...META.teams.map((r) => [r, r])], '', { 'aria-label': 'Team', on: { change: (e) => { team = e.target.value; draw(); } } }),
      select([['client', 'In the 12-week Program'], ['month0', 'Month 0 (newcomers)'], ...META.tracks.filter((t) => t.key !== 'client').map((t) => [t.key, `${t.label} track`]), ['', 'Everyone']].map(([k, l]) => [k, `${l} (${all.filter((p) => !k || whoOf(p) === k).length})`]), 'client', { 'aria-label': 'Track', on: { change: (e) => { who = e.target.value; draw(); } } }),
      h('label', { class: 'tm-check' }, h('input', { type: 'checkbox', on: { change: (e) => { noTest = e.target.checked; draw(); } } }), 'Test not taken yet')),
    grid,
    h('p', { class: 'muted small tm-foot' }, 'Behind first, then slightly behind, then on track. ', h('a', { href: '#logic' }, 'How the Academy reads the numbers')));
}
/** How the test compares with the self rating, in words: no chip. */
function gapNote(s, l) {
  const r = reading(s, l); if (!r) return null;
  const g = Math.round(r.gap);
  if (Math.abs(g) < 5) return null;
  return h('span', { class: `tm-gap ${r.cls}`, title: 'Knowledge test compared with the self rating' }, g > 0 ? `${g} above self rating` : `${-g} under self rating`);
}

// ---------------------------------------------------------------- Person
function asTrainee(d) {
  return { user: d.user, scenarios: META.scenarios, rounds: d.rounds, scores: d.scores, questions: d.questions, plan: d.plan, targets: d.targets, notes: d.notes.filter((n) => n.shared) };
}
export async function personView(id) {
  await meta();
  const d = await api('GET', `/api/admin/trainees/${id}`);
  const u = d.user;
  let tab = sessionStorage.getItem('personTab') || 'glance'; sessionStorage.removeItem('personTab');
  const body = h('div');
  const reload = () => { location.hash = `person-${id}`; window.dispatchEvent(new HashChangeEvent('hashchange')); };
  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  // Each tab says in one line what it is for, so nobody has to guess.
  const TAB = [['glance', 'At a glance', 'star', 'Where they stand, what you can do now, and what their sessions said.'],
    ['programme', 'Plan', 'calendar', 'Their 12 weeks: what is done, what is next, and the plan to approve.'],
    ['inputs', '1:1s and inputs', 'chat', 'Log a 1:1, a session or an observation: the plan adapts to it.'],
    ['results', 'Results', 'check', 'Every test they took, course by course.'],
    ['activity', 'Activity', 'clock', 'What they did in the Academy, day by day.'],
    ['coaching', 'Notes', 'pen', 'Your notes about them. Shared notes are visible to the trainee; private ones aren\'t.'],
    ['profile', 'Account', 'key', 'Name, team, region, sign-in and password.']];
  const tabDesc = h('p', { class: 'tab-desc' });
  const draw = () => {
    tabs.replaceChildren(...TAB.map(([k, l, ic]) => h('button', { role: 'tab', class: tab === k ? 'on' : '', 'aria-selected': String(tab === k), on: { click: () => { tab = k; draw(); } } }, aicon(ic, 16), l)));
    tabDesc.textContent = TAB.find((t) => t[0] === tab)?.[3] || '';
    const reloadTab = () => { sessionStorage.setItem('personTab', tab); reload(); };
    body.replaceChildren(tab === 'glance' ? tabGlance(id, (k) => { tab = k; draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); }) : tab === 'programme' ? P.tabProgramme(id, reloadTab) : tab === 'inputs' ? P.tabInputs(id, reloadTab) : tab === 'activity' ? activityPanel(() => api('GET', `/api/admin/trainees/${id}/activity`), { admin: true }) : ({ results: tabResults, plan: tabPlan, targets: tabTargets, coaching: tabCoaching, profile: tabProfile })[tab](d, reload));
  };
  draw();
  return h('div', { class: 'page' },
    h('a', { href: '#team', class: 'back-link' }, 'Back to Team'),
    h('div', { class: 'page-head', style: 'margin-top:8px' }, h('div', { class: 'row' }, avatar(id, u.name, { style: 'width:52px;height:52px;font-size:16px' }),
      h('div', null, h('h1', null, u.name), h('p', null, metaRow([u.email, u.region, u.team, u.last_login_at ? `last sign-in ${fmtDate(u.last_login_at)}` : 'hasn\'t signed in yet'])))),
      h('div', { class: 'row' }, !u.active ? h('span', { class: 'chip red' }, 'Deactivated') : null, h('a', { class: 'btn', href: `#pview-${id}` }, 'View as trainee'))),
    tabs, tabDesc, body);
}

function tabResults(d) {
  const self = latest(asTrainee(d), 'self'), live = latest(asTrainee(d), 'live');
  const rows = META.scenarios.map((s) => ({ label: s.short, self: self?.map[s.key]?.pct ?? null, live: live?.map[s.key]?.pct ?? null }));
  const o = live?.map.overall;
  const missed = live ? d.questions.filter((q) => q.round_id === live.round.id && !q.correct) : [];
  return h('div', { class: 'stack' },
    h('div', { class: 'grid g3' }, kpi('Self rating', pct(self?.map.overall?.pct), self?.round.label || 'Not completed'), kpi('Knowledge test', o ? (o.total ? `${o.correct}/${o.total}` : pct(o.pct)) : 'None', live ? `${pct(o.pct)}, ${live.round.label}` : 'Not taken'), kpi('Gap', o && self?.map.overall ? `${o.pct - self.map.overall.pct >= 0 ? '+' : ''}${Math.round(o.pct - self.map.overall.pct)} pts` : 'None', 'Test minus self rating')),
    h('div', { class: 'card' }, h('h2', null, 'By scenario'), legend(), self || live ? (() => { const has = rows.filter((r) => r.self != null || r.live != null); return h('div', null, pairedBars(has), has.length < rows.length ? h('div', { class: 'muted small' }, `${rows.length - has.length} scenarios without results yet`) : null); })() : h('div', { class: 'empty' }, 'No results loaded for this person yet.')),
    d.oneToOne ? h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h2', null, '1:1 priority'), h('span', { class: `chip ${d.oneToOne.flagged ? 'coral' : 'grey'}` }, d.oneToOne.flagged ? 'Flagged for a 1:1' : 'Below the 55 flag')),
      h('p', { class: 'sub' }, 'Highest scenarios for this person (40% demand, 30% weakness, 15% struggle, 10% over-confidence, 5% risk).'),
      d.oneToOne.scenarios.map((s) => h('div', { class: 'row spread', style: 'padding:6px 0' }, h('b', null, scLabel(s.scenario)), h('span', { class: 'chip blue' }, s.score)))) : null,
    h('div', { class: 'card' }, h('h2', null, 'Questions missed'), h('p', { class: 'sub' }, live ? live.round.label : ''),
      missed.length ? missed.map((q) => h('div', { class: 'q-item' }, h('span', { class: 'chip blue' }, scShort(q.scenario)), h('div', { style: 'margin-top:6px;font-weight:600' }, q.question), q.answer ? h('div', { class: 'a' }, q.answer) : null)) : h('div', { class: 'muted' }, 'No question-level data for this person.')));
}

function tabPlan(d, reload) {
  const wrap = h('div', { class: 'stack' });
  const edit = (p) => {
    const t = h('input', { type: 'text', value: p.title, maxlength: 200 }), m = select([[1, 'Month 1'], [2, 'Month 2'], [3, 'Month 3']], p.month), due = h('input', { type: 'date', value: dateOnly(p.due_date) });
    const st = select([['todo', 'To do'], ['in_progress', 'In progress'], ['done', 'Done']], p.status), ds = h('textarea', null, p.description || ''), lk = h('input', { type: 'text', value: p.link || '', placeholder: 'https://' });
    modal('Edit plan item', h('div', null, field('Title', t), field('Month', m), field('Due date', due), field('Status', st), field('Description', ds), field('Link', lk)), { actions: (close) => [
      h('button', { class: 'btn danger', on: { click: async () => { if (!confirm('Delete this plan item?')) return; try { await api('DELETE', `/api/admin/plan/${p.id}`); close(); toast('Deleted'); reload(); } catch (e) { toast(e.message, true); } } } }, 'Delete'),
      h('button', { class: 'btn', on: { click: close } }, 'Cancel'),
      h('button', { class: 'btn primary', on: { click: async () => { try { await api('PATCH', `/api/admin/plan/${p.id}`, { title: t.value, month: Number(m.value), due_date: due.value, status: st.value, description: ds.value, link: lk.value }); close(); toast('Saved'); reload(); } catch (e) { toast(e.message, true); } } } }, 'Save')] });
  };
  wrap.append(h('div', { class: 'row spread' }, h('p', { class: 'muted', style: 'margin:0' }, `${d.plan.length} items`), h('button', { class: 'btn primary', on: { click: () => addPlanModal([d.user], reload) } }, 'Add item')));
  if (!d.plan.length) wrap.append(h('div', { class: 'card empty' }, h('b', null, 'No plan yet'), 'Add items one by one, or import a plan from the Training plans page.'));
  const statusChip = (st) => h('span', { class: `chip ${st === 'done' ? 'green' : st === 'in_progress' ? 'amber' : 'grey'}` }, st === 'in_progress' ? 'In progress' : st === 'done' ? 'Done' : 'To do');
  const planRow = (p) => h('tr', { class: 'click', on: { click: () => edit(p) } },
    h('td', null, h('b', null, p.title), h('div', { class: 'muted small' }, metaRow([KIND[p.kind], p.scenario ? scShort(p.scenario) : null, DELIVERY[p.delivery]]))),
    h('td', null, p.due_date ? fmtDate(p.due_date) : ''), h('td', null, statusChip(p.status)));
  [1, 2, 3].forEach((m) => {
    const items = d.plan.filter((p) => p.month === m);
    if (!items.length) return;
    wrap.append(h('div', { class: 'card' }, h('h2', null, `Month ${m}`), h('div', { class: 'tbl-wrap', style: 'margin-top:10px' }, h('table', { class: 'tbl' }, h('tbody', null, items.map(planRow)))))); 
  });
  return wrap;
}

export function addPlanModal(people, done) {
  const month = select([[1, 'Month 1'], [2, 'Month 2'], [3, 'Month 3']], 1), kind = select(Object.entries(KIND), 'resource'), sc = select(scOpts('No specific scenario'), ''), dl = select(Object.entries(DELIVERY), 'both');
  const title = h('input', { type: 'text', maxlength: 200 }), due = h('input', { type: 'date' }), desc = h('textarea'), link = h('input', { type: 'text', placeholder: 'https://' });
  modal(people.length === 1 ? `Add plan item for ${people[0].name}` : `Add plan item for ${people.length} people`, h('div', null, field('Title', title), h('div', { class: 'grid g2' }, field('Month', month), field('Type', kind)), h('div', { class: 'grid g2' }, field('Scenario', sc), field('Covers', dl)), field('Due date', due), field('Description', desc), field('Link to resource', link, 'Optional. Must start with https://')), { actions: (close) => [
    h('button', { class: 'btn', on: { click: close } }, 'Cancel'),
    h('button', { class: 'btn primary', on: { click: async () => { try { const r = await api('POST', '/api/admin/plan', { user_ids: people.map((p) => p.id), title: title.value, month: Number(month.value), kind: kind.value, scenario: sc.value || null, delivery: dl.value, due_date: due.value || null, description: desc.value, link: link.value || null }); close(); toast(`Added for ${r.added} ${r.added === 1 ? 'person' : 'people'}`); done?.(); } catch (e) { toast(e.message, true); } } } }, 'Add')] });
}

function tabTargets(d, reload) {
  const rows = META.scenarios.map((s) => { const t = d.targets.find((x) => x.scenario === s.key); return { s, on: h('input', { type: 'checkbox', checked: !!t, style: 'width:auto', 'aria-label': `Target for ${s.label}` }), v: h('input', { type: 'number', min: 0, max: 100, value: t ? Math.round(t.target_pct) : 85, style: 'width:90px' }), due: h('input', { type: 'date', value: dateOnly(t?.due_date), style: 'width:auto' }) }; });
  return h('div', { class: 'card' }, h('h2', null, 'Targets'), h('p', { class: 'sub' }, 'Tick the scenarios this person has a target for. Targets show on their Progress page.'),
    h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['', 'Scenario', 'Target %', 'By'].map((x) => h('th', null, x)))), h('tbody', null, rows.map((r) => h('tr', null, h('td', null, r.on), h('td', null, h('b', null, r.s.label)), h('td', null, r.v), h('td', null, r.due)))))),
    h('div', { style: 'margin-top:14px' }, h('button', { class: 'btn primary', on: { click: async () => { try { await api('PUT', `/api/admin/trainees/${d.user.id}/targets`, { targets: rows.filter((r) => r.on.checked).map((r) => ({ scenario: r.s.key, target_pct: Number(r.v.value), due_date: r.due.value || null })) }); toast('Targets saved'); reload(); } catch (e) { toast(e.message, true); } } } }, 'Save targets')));
}

function tabCoaching(d, reload) {
  const body = h('textarea', { placeholder: 'Session review, coaching focus, next step…', maxlength: 4000 }), shared = h('input', { type: 'checkbox', style: 'width:auto' });
  const u = d.user;
  return h('div', { class: 'stack' },
    h('div', { class: 'card' }, h('h2', null, 'Dreaded question'), h('p', { class: 'sub' }, 'From the Self Assessment (visible to admins only)'),
      h('div', null, u.struggle_text || h('span', { class: 'muted' }, 'Not recorded')),
      h('div', { class: 'row', style: 'margin-top:10px' }, u.demand_scenario ? h('span', { class: 'chip blue' }, `Clients bring most: ${scShort(u.demand_scenario)}`) : null, (u.struggle_scenarios || []).map((s) => h('span', { class: 'chip coral' }, `Struggle: ${scShort(s)}`)), u.profile?.learning_pref ? h('span', { class: 'chip grey' }, `Prefers: ${u.profile.learning_pref}`) : null)),
    h('div', { class: 'card' }, h('h2', null, 'Add a note'), h('p', { class: 'sub' }, 'Private notes are visible to admins only. Shared notes also appear on the trainee’s Home.'), body,
      h('div', { class: 'row spread', style: 'margin-top:10px' }, h('label', { class: 'row', style: 'font-weight:600' }, shared, 'Share with trainee'), h('button', { class: 'btn primary', on: { click: async () => { try { await api('POST', `/api/admin/trainees/${u.id}/notes`, { body: body.value, shared: shared.checked }); toast('Note added'); reload(); } catch (e) { toast(e.message, true); } } } }, 'Add note'))),
    h('div', { class: 'card' }, h('h2', null, 'Notes'), d.notes.length ? d.notes.map((n) => h('div', { class: 'note-box', style: n.shared ? '' : 'border-color:var(--ink-400);background:var(--bg-app)' }, h('div', null, n.body), h('div', { class: 'when row spread' }, h('span', null, `${n.shared ? 'Shared' : 'Private'}, ${n.author || 'Unknown'}, ${fmtDate(n.created_at)}`), h('button', { class: 'btn sm danger', on: { click: async () => { if (!confirm('Delete this note?')) return; try { await api('DELETE', `/api/admin/notes/${n.id}`); reload(); } catch (e) { toast(e.message, true); } } } }, 'Delete')))) : h('div', { class: 'muted' }, 'No notes yet.')));
}

/** Track and Month 0: what this person takes in the Academy. Saving rebuilds their plan straight away. */
function trackCard(u, reload) {
  const track = select(META.tracks.map((t) => [t.key, t.label]), u.track || 'client');
  const newcomer = h('input', { type: 'checkbox', checked: u.stage === 'onboarding', style: 'width:auto' });
  const about = h('p', { class: 'muted small' }, META.tracks.find((t) => t.key === (u.track || 'client'))?.about || '');
  const nwRow = h('label', { class: 'tm-check', hidden: (u.track || 'client') !== 'client' }, newcomer, 'Month 0: new to KUDO, onboarding before the 12-week Program');
  track.addEventListener('change', () => { about.textContent = META.tracks.find((t) => t.key === track.value)?.about || ''; nwRow.hidden = track.value !== 'client'; });
  return h('div', { class: 'card' }, h('h2', null, 'Track'), h('p', { class: 'sub' }, 'What they take in the Academy. Other tracks are self-serve: no approvals or sessions for you.'), field('Track', track), about, nwRow,
    h('button', { class: 'btn', on: { click: async () => { if (!confirm('Change the track? Their plan is rebuilt for it.')) return; try { await api('PATCH', `/api/admin/trainees/${u.id}`, { track: track.value, stage: track.value === 'client' && newcomer.checked ? 'onboarding' : null }); toast('Saved: their plan follows the new track.'); reload(); } catch (e) { toast(e.message, true); } } } }, 'Save the track'));
}
/** Their photo: from BambooHR, or uploaded here. Uploading replaces the BambooHR one until you remove it. */
function photoCard(u, reload) {
  const has = !!PHOTOS.map[u.id];
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true });
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return;
    try {
      const r = await fetch(`/api/admin/users/${u.id}/photo`, { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Requested-With': 'academy' }, body: f });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The photo could not be saved.');
      await loadPhotos(); toast('Photo saved'); reload();
    } catch (e) { toast(e.message, true); }
  });
  return h('div', { class: 'card' }, h('h2', null, 'Photo'),
    h('div', { class: 'row', style: 'gap:14px;margin-top:8px' }, avatar(u.id, u.name, { style: 'width:64px;height:64px;font-size:20px' }),
      h('div', null, h('p', { class: 'rec-status', style: 'margin:0 0 8px' }, has ? 'Shown next to their name across the Academy.' : 'No photo yet: their initials are shown. Photos come from BambooHR (Users & access) or from here.'),
        u.photo_hidden ? h('p', { class: 'muted small', style: 'margin:0 0 8px' }, 'They chose to hide their photo: only they see it.') : null,
        h('div', { class: 'row', style: 'gap:8px' }, h('button', { class: 'btn sm', type: 'button', on: { click: () => file.click() } }, has ? 'Upload another' : 'Upload a photo'),
          has ? h('button', { class: 'btn sm', type: 'button', on: { click: async () => { try { await api('DELETE', `/api/admin/users/${u.id}/photo`); await loadPhotos(); toast('Photo removed'); reload(); } catch (e) { toast(e.message, true); } } } }, 'Remove') : null, file))));
}

// A one-time password is shown once, here, to the admin who asked for it: it is never stored in clear or shown again.
export function showOneTime(name, pw, after) {
  const code = h('code', { class: 'otp-code' }, pw);
  const copy = h('button', { class: 'btn sm', type: 'button', on: { click: async () => { try { await navigator.clipboard.writeText(pw); copy.textContent = 'Copied'; } catch { toast('Select the password and copy it', true); } } } }, 'Copy');
  modal('One-time password', h('div', { class: 'otp' },
    h('p', null, `Give this password to ${name} yourself (a call or a direct message, not a shared channel).`),
    h('div', { class: 'otp-row' }, code, copy),
    h('p', { class: 'muted small' }, 'It works once: they choose their own password at sign-in. It stops working after 7 days. It won\'t be shown again; if it gets lost, reset again.')),
  { actions: (close) => [h('button', { class: 'btn primary', on: { click: close } }, 'Done')], onClose: after });
}
async function resetPassword(u, after) {
  if (!confirm(`Give ${u.name} a new one-time password? Their current password stops working and they're signed out.`)) return;
  try { const r = await api('POST', `/api/admin/users/${u.id}/reset-password`); showOneTime(u.name, r.password, after); } catch (e) { toast(e.message, true); }
}

function tabProfile(d, reload) {
  const u = d.user;
  const name = h('input', { type: 'text', value: u.name }), region = select([['', 'Not set'], ...META.regions.map((r) => [r, r])], u.region), team = select([['', 'Not set'], ...META.teams.map((r) => [r, r])], u.team);
  const weight = h('input', { type: 'number', min: 0, max: 1, step: 0.5, value: u.weight }), dem = select(scOpts('None'), u.demand_scenario);
  const sts = META.scenarios.map((s) => ({ s, el: h('input', { type: 'checkbox', checked: (u.struggle_scenarios || []).includes(s.key), style: 'width:auto' }) }));
  const save = async () => { try { await api('PATCH', `/api/admin/trainees/${u.id}`, { name: name.value, region: region.value, team: team.value, weight: Number(weight.value), demand_scenario: dem.value, struggle_scenarios: sts.filter((x) => x.el.checked).map((x) => x.s.key) }); toast('Saved'); reload(); } catch (e) { toast(e.message, true); } };
  return h('div', { class: 'grid g2 top' },
    h('div', { class: 'card' }, h('h2', null, 'Profile'), h('div', { style: 'margin-top:12px' }, field('Name', name), h('div', { class: 'grid g2' }, field('Region', region), field('Team', team)), field('Priority weight', weight, '1 = CM & Sales. 0.5 = other departments. 0 = excluded from priority scoring.'), field('Scenario clients bring most', dem)), h('button', { class: 'btn primary', on: { click: save } }, 'Save profile')),
    h('div', { class: 'stack' },
      trackCard(u, reload),
      photoCard(u, reload),
      h('div', { class: 'card' }, h('h2', null, 'Struggle tags'), h('p', { class: 'sub' }, 'Scenarios their “dreaded question” relates to. Feeds the 15% struggle part of the priority score.'), h('div', { class: 'pick-list' }, sts.map((x) => h('label', null, x.el, x.s.label))), h('div', { style: 'margin-top:12px' }, h('button', { class: 'btn primary', on: { click: save } }, 'Save tags'))),
      h('div', { class: 'card' }, h('h2', null, 'Access'), h('p', { class: 'sub' }, metaRow([u.email, u.role === 'admin' ? 'Admin' : 'Trainee', u.active ? 'Active' : 'Deactivated', u.must_change_password ? 'hasn\'t set their own password yet' : null])),
        h('div', { class: 'row' },
          h('button', { class: 'btn', on: { click: () => resetPassword(u, reload) } }, 'Reset password'),
          h('button', { class: `btn ${u.active ? 'danger' : ''}`, on: { click: async () => { if (u.active && !confirm(`Deactivate ${u.name}? They will no longer be able to sign in.`)) return; try { await api('PATCH', `/api/admin/trainees/${u.id}`, { active: !u.active }); toast(u.active ? 'Deactivated' : 'Reactivated'); reload(); } catch (e) { toast(e.message, true); } } } }, u.active ? 'Deactivate' : 'Reactivate'),
          h('button', { class: 'btn danger', on: { click: () => deletePerson(u, () => { location.hash = 'users'; }) } }, 'Delete for good')))));
}

// ---------------------------------------------------------------- Preview as trainee
export function previewView(sub) {
  const data = JSON.parse(sessionStorage.getItem('previewAs') || 'null');
  if (!data) return h('div', { class: 'page' }, h('div', { class: 'card empty' }, h('b', null, 'Nothing to preview'), 'Open a person and choose View as trainee.'));
  const view = { home: homeView, results: resultsView, progress: progressView, plan: (d) => planView(d, { readOnly: true }) }[sub || 'home'];
  const bar = h('div', { class: 'preview-bar' }, h('span', null, `Preview: this is what ${data.user.name} sees. Read only.`), h('div', { class: 'row' }, ['home', 'results', 'progress', 'plan'].map((k) => h('button', { class: `btn sm ${k === (sub || 'home') ? 'primary' : ''}`, on: { click: () => { location.hash = `preview-${k}`; } } }, { home: 'Home', results: 'Results', progress: 'Progress', plan: 'Plan' }[k])), h('button', { class: 'btn sm', on: { click: () => { location.hash = `person-${data.user.id}`; } } }, 'Exit preview')));
  return h('div', null, bar, view(data));
}

// ---------------------------------------------------------------- Priorities
const PARTS = [['demand', 'Demand 40%', 0.4], ['weakness', 'Weakness 30%', 0.3], ['struggle', 'Struggle 15%', 0.15], ['reach', 'Reach 10%', 0.1], ['risk', 'Risk 5%', 0.05]];
/** One bar per scenario: each segment is a component's weighted points, so the segments add up to the priority (0-100). */
const priBar = (p) => h('span', { class: 'pri-bar', title: PARTS.map(([k, l, w]) => `${l.split(' ')[0]} ${Math.round(p[k] * w)} pts`).join(', ') }, PARTS.map(([k, , w], i) => h('i', { class: `s${i}`, style: `width:${Math.max(0, p[k] * w)}%` })));
export async function prioritiesView() {
  await meta();
  let basis = 'auto', showParts = false, editRisk = false;
  const box = h('div', { class: 'stack' });
  const draw = async () => {
    const d = await api('GET', `/api/admin/priorities?basis=${basis === 'self' ? 'self' : 'auto'}`);
    const flagged = d.oneToOne.filter((x) => x.flagged);
    const crit = h('div', { class: 'weights' }, META.scenarios.flatMap((s) => [h('span', null, s.short), h('input', { type: 'range', min: 0, max: 12, value: d.critical[s.key] ?? 0, 'aria-label': `Critical steps ${s.label}`, on: { input: (e) => { e.target.nextSibling.textContent = e.target.value; } } }), h('b', null, d.critical[s.key] ?? 0)]));
    box.replaceChildren(
      h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('div', null, h('h2', null, 'Team training priority ', tipI('Priority = 40% client demand + 30% weakness + 15% stated struggle + 10% reach + 5% risk. 50+ is Tier 1 (team session + resource), 35 to 49 Tier 2, below 35 Tier 3.')), h('p', { class: 'sub keep', style: 'margin:0' }, d.basis === 'self' ? 'Self Assessment only' : 'Self Assessment + knowledge test')),
        select([['auto', 'Self + test'], ['self', 'Self only']], basis, { style: 'width:auto', 'aria-label': 'Basis', on: { change: (e) => { basis = e.target.value; draw(); } } })),
        h('div', { class: 'tbl-wrap', style: 'margin-top:14px' }, h('table', { class: `tbl pri-tbl${showParts ? ' parts' : ''}` }, h('thead', null, h('tr', null, ['#', 'Scenario', 'Priority', 'Tier', ...PARTS.map(([, l]) => l)].map((x, i) => h('th', { class: `${i === 2 || i > 3 ? 'num' : ''}${i > 3 ? ' part' : ''}` }, x)))),
          h('tbody', null, d.scenarios.filter((p) => !THEME.includes(p.scenario)).map((p, i) => h('tr', null, h('td', { class: 'muted' }, i + 1), h('td', null, h('b', null, scLabel(p.scenario)), p.safetyNet ? h('span', { class: 'chip amber', style: 'margin-left:8px' }, 'Safety net') : null),
            h('td', { class: 'num' }, h('span', { class: 'pri-cell' }, priBar(p), h('b', null, p.priority))), h('td', null, h('span', { class: `chip ${p.tier === 1 ? 'coral' : p.tier === 2 ? 'amber' : 'grey'}` }, `Tier ${p.tier}`)), ...PARTS.map(([k]) => h('td', { class: 'num part' }, p[k]))))))),
        h('div', { class: 'row', style: 'margin-top:10px;gap:14px' }, h('button', { class: 'btn sm', on: { click: () => { showParts = !showParts; draw(); } } }, showParts ? 'Hide breakdown' : 'Show breakdown'), h('span', { class: 'muted small row', style: 'gap:6px' }, 'Safety net', tipI('Half the team at level 2 or lower gets a resource regardless of demand.')))),
      h('div', { class: 'card' }, h('h2', null, 'Delivery theme: Human Interpretation vs AI Translation'), h('p', { class: 'sub' }, 'Ranked separately, as the Guide workflows differ. Every training and 1:1 covers both.'),
        d.scenarios.filter((p) => THEME.includes(p.scenario)).map((p) => h('div', { class: 'row spread', style: 'padding:9px 0;border-top:1px solid var(--border-soft)' }, h('b', null, scLabel(p.scenario)), h('span', { class: 'row' }, h('span', { class: 'muted small' }, `Weakness ${p.weakness}, Struggle ${p.struggle}, Reach ${p.reach}`), h('span', { class: `chip ${p.tier === 1 ? 'coral' : p.tier === 2 ? 'amber' : 'grey'}` }, `${p.priority}, Tier ${p.tier}`))))),
      h('div', { class: 'card' }, h('h2', null, '1:1 coaching flags'), h('p', { class: 'sub' }, 'CMs & Sales scoring 55 or more on any scenario'),
        flagged.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Person', 'Region', 'Top scenarios', 'Score'].map((x, i) => h('th', { class: i === 3 ? 'num' : '' }, x)))), h('tbody', null, flagged.map((x) => h('tr', { class: 'click', on: { click: () => { location.hash = `person-${x.user_id}`; } } }, h('td', null, h('b', null, x.name)), h('td', null, x.region || 'None'), h('td', null, x.scenarios.map((s) => scShort(s.scenario)).join(', ')), h('td', { class: 'num' }, h('span', { class: 'chip coral' }, x.top.score))))))) : h('div', { class: 'muted' }, 'No one is above the flag right now.'),
        d.oneToOne.length ? h('p', { class: 'muted small', style: 'margin:12px 0 0' }, `Next highest: ${d.oneToOne.filter((x) => !x.flagged).slice(0, 3).map((x) => `${x.name} (${x.top.score})`).join(', ') || 'None'}`) : null),
      h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('div', null, h('h2', null, 'Risk inputs ', tipI('Critical steps in the CM Onboarding Guide for each scenario (platform steps counted in each scenario that uses them). Update when the Guide changes.')), h('p', { class: 'sub keep', style: 'margin:0' }, `${Object.values(d.critical).filter((v) => v > 0).length} of ${META.scenarios.length} scenarios with critical steps, 5% of the priority`)),
          editRisk ? null : h('button', { class: 'btn sm', on: { click: () => { editRisk = true; draw(); } } }, 'Edit')),
        editRisk ? h('div', { style: 'margin-top:12px' }, crit, h('div', { class: 'row', style: 'margin-top:14px;gap:8px' }, h('button', { class: 'btn primary', on: { click: async () => { const vals = {}; const inputs = [...crit.querySelectorAll('input')]; META.scenarios.forEach((s, i) => { vals[s.key] = Number(inputs[i].value); }); try { await api('PUT', '/api/admin/settings/critical-steps', { critical: vals }); toast('Saved'); editRisk = false; draw(); } catch (e) { toast(e.message, true); } } } }, 'Save risk inputs'), h('button', { class: 'btn', on: { click: () => { editRisk = false; draw(); } } }, 'Cancel'))) : null));
  };
  await draw();
  return h('div', { class: 'page' }, h('a', { href: '#team', class: 'back-link' }, 'Back to Team'), h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Training priorities'), h('p', null, 'What to train next, and who needs a 1:1, from the Priority Weighting System v1.'))), box);
}

// ---------------------------------------------------------------- Training plans (bulk)
export async function plansView() {
  await meta();
  const list = await api('GET', '/api/admin/trainees');
  let region = '', team = '';
  const checks = new Map();
  const box = h('div', { class: 'pick-list' });
  const draw = () => { box.replaceChildren(...list.filter((p) => (!region || p.region === region) && (!team || p.team === team)).map((p) => { if (!checks.has(p.id)) checks.set(p.id, h('input', { type: 'checkbox' })); return h('label', null, checks.get(p.id), `${p.name}`, h('span', { class: 'muted small' }, ` ${p.region || ''}, ${p.team || ''}`)); })); };
  draw();
  const visible = () => list.filter((p) => (!region || p.region === region) && (!team || p.team === team));
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Training plans'), h('p', null, 'Give the same session or resource to several people at once. For a full personalized plan per person, use Imports › Training plans.'))),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card' }, h('h2', null, 'Choose people'), h('div', { class: 'row', style: 'margin:12px 0' },
        select([['', 'All regions'], ...META.regions.map((r) => [r, r])], '', { style: 'width:auto', 'aria-label': 'Region', on: { change: (e) => { region = e.target.value; draw(); } } }),
        select([['', 'All teams'], ...META.teams.map((r) => [r, r])], '', { style: 'width:auto', 'aria-label': 'Team', on: { change: (e) => { team = e.target.value; draw(); } } }),
        h('button', { class: 'btn sm', on: { click: () => { const all = visible().every((p) => checks.get(p.id)?.checked); visible().forEach((p) => { if (checks.has(p.id)) checks.get(p.id).checked = !all; }); } } }, 'Select / clear shown')), box),
      h('div', { class: 'card' }, h('h2', null, 'Plan item'), h('p', { class: 'sub' }, 'Added to each chosen person’s plan.'),
        h('button', { class: 'btn primary', on: { click: () => { const people = list.filter((p) => checks.get(p.id)?.checked); if (!people.length) return toast('Choose at least one person', true); addPlanModal(people); } } }, 'Add to chosen people…'))));
}

// ---------------------------------------------------------------- Imports
const IMPORTS = {
  roster: { label: 'Roster (create / update accounts)', tpl: 'roster.csv', note: 'New people get the generic password and must change it at first sign-in. Existing people keep their password. Optional columns: track (client, marketing, finance, infosec, engineering, general; client if empty) and newcomer (yes: Month 0, client-facing only).' },
  profile: { label: 'Profile (demand, struggle tags)', tpl: 'profile.csv', note: 'Scenario keys: ' },
  self: { label: 'Self Assessment results', tpl: 'self_assessment.csv', round: true, note: 'Ratings 1 to 5. Use scenario "overall" for the overall average.' },
  live: { label: 'Knowledge test scores', tpl: 'live_scores.csv', round: true, note: 'Correct and total per scenario. Use scenario "overall" for the whole test.' },
  questions: { label: 'Test question bank', tpl: 'questions.csv', round: true, note: 'Question text and correct answer, so trainees can review what they missed.' },
  question_results: { label: 'Per-question results', tpl: 'question_results.csv', round: true, note: 'One row per person per question: correct = 1 or 0' },
};
export async function importView() {
  await meta();
  const type = select(Object.entries(IMPORTS).map(([k, v]) => [k, v.label]), 'roster', { 'aria-label': 'Import type' });
  const key = h('input', { type: 'text', placeholder: 'e.g. oct-2026-live' }), lab = h('input', { type: 'text', placeholder: 'e.g. Oct 2026 Knowledge Test' }), when = h('input', { type: 'date' }), sort = h('input', { type: 'number', value: 1 });
  const txt = h('textarea', { style: 'min-height:200px;font-family:var(--font-mono);font-size:12.5px', placeholder: 'Paste CSV here, or choose a file', spellcheck: 'false' });
  const file = h('input', { type: 'file', accept: '.csv,text/csv', 'aria-label': 'CSV file', on: { change: async (e) => { const f = e.target.files[0]; if (f) txt.value = await f.text(); } } });
  const roundBox = h('div'), noteBox = h('p', { class: 'muted small' }), tplLink = h('a', { href: '#' }), out = h('div');
  const upd = () => { const i = IMPORTS[type.value]; noteBox.textContent = i.note + (type.value === 'profile' ? META.scenarios.map((s) => s.key).join(', ') : ''); tplLink.href = `/templates/${i.tpl}`; tplLink.textContent = `Download template (${i.tpl})`; tplLink.setAttribute('download', i.tpl); roundBox.replaceChildren(i.round ? h('div', { class: 'card flat', style: 'margin-bottom:14px;background:var(--bg-app)' }, h('div', { class: 'grid g2' }, field('Round key', key, 'Lowercase, numbers, hyphens'), field('Round label', lab, 'End with “Self Assessment” or “Knowledge Test”')), h('div', { class: 'grid g2' }, field('Date taken', when), field('Order', sort, 'Older rounds first: 1, 2, 3…'))) : ''); };
  type.addEventListener('change', upd); upd();
  const run = h('button', { class: 'btn primary', on: { click: async () => { out.replaceChildren(); run.disabled = true; try { const r = await api('POST', '/api/admin/import', { kind: type.value, csv: txt.value, round_key: key.value, round_label: lab.value, taken_on: when.value || null, sort: Number(sort.value) }); out.append(h('div', { class: r.errors?.length ? 'err' : 'ok' }, `${r.rows} rows read. ` + Object.entries(r).filter(([k]) => ['created', 'updated', 'saved'].includes(k)).map(([k, v]) => `${v} ${k}`).join(', ') + (r.errors?.length ? `. ${r.errors.length} problem${r.errors.length > 1 ? 's' : ''}:` : '.')), ...[r.check?.length ? h('div', { class: 'err' }, h('b', null, 'To check: '), h('ul', null, r.check.map((x) => h('li', null, x)))) : null, r.matched?.length ? h('div', { class: 'muted small' }, h('b', null, 'Already in the Academy, kept as they are: '), h('ul', null, r.matched.map((x) => h('li', null, x)))) : null, r.errors?.length ? h('ul', null, r.errors.slice(0, 30).map((e) => h('li', null, e))) : null].filter(Boolean)); if (type.value === 'roster' && !r.errors?.length) { toast('Roster imported: opening Users & access.'); setTimeout(() => { location.hash = 'users'; }, 1200); } } catch (e) { out.append(h('div', { class: 'err' }, e.message)); } run.disabled = false; } } }, 'Import');
  return h('div', { class: 'page' }, ...importsHead('imports', 'Load the roster, assessment results and question banks from a CSV file. The import matches people by email.'),
    h('div', { class: 'card', style: 'max-width:860px' }, field('What are you importing?', type), noteBox, h('p', { class: 'small' }, tplLink), roundBox, field('CSV file', file), field('Or paste CSV', txt), h('div', { class: 'row' }, run), h('div', { style: 'margin-top:14px' }, out)));
}

// ---------------------------------------------------------------- Users & access
/** Accounts outside kudo.ai, brought to the Academy IDs (<id>@kudo.ai): the same ID as an account already in the
 *  Academy, remove the imported copy (the original stays as it is); the same name under another ID, the admin decides;
 *  otherwise the account becomes <id>@kudo.ai. Accounts that signed in or have results are never removed. */
function idCard(items) {
  // One line per person: the account kept (the one with results), the ID it takes (a choice when the person has had
  // several) and the copies removed. Ticked by default; untick anyone who is not the same person.
  const reload = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  const pick = new Map();
  const line = (it) => {
    pick.set(it.keep, { on: true, to: it.to });
    const tick = h('input', { type: 'checkbox', checked: true, style: 'width:auto', 'aria-label': `Apply for ${it.name}`, on: { change: (e) => { pick.get(it.keep).on = e.target.checked; } } });
    const id = it.choices.length > 1
      ? select(it.choices.map((c) => [c, c]), it.to, { class: 'idc-to', 'aria-label': `Academy ID for ${it.name}`, on: { change: (e) => { pick.get(it.keep).to = e.target.value; } } })
      : h('b', { class: 'idc-to' }, it.to);
    const keepTxt = `${it.email}${it.scores ? ', with the initial assessment' : ''}`;
    const rm = it.remove.map((o) => (o.used ? `${o.email} (signed in or has results: kept)` : o.email));
    return h('li', { class: 'idc-row' }, tick,
      h('div', null, h('b', null, it.name),
        h('small', null, `Keeps ${keepTxt}`), h('div', { class: 'idc-id' }, h('span', null, 'Academy ID'), id),
        rm.length ? h('small', null, `Removes the copy ${rm.join(', ')}`) : null));
  };
  const groups = [['same-id', 'Same ID, imported twice'], ['same-name', 'Same person, another ID'], ['rename', 'Moving to @kudo.ai']];
  const apply = h('button', { class: 'btn primary', on: { click: async () => {
    const chosen = [...pick.entries()].filter(([, v]) => v.on).map(([keep, v]) => ({ keep, to: v.to }));
    if (!chosen.length) return toast('Nothing selected.');
    if (!confirm(`Give ${chosen.length} ${chosen.length === 1 ? 'person' : 'people'} their Academy ID and remove their imported copies?`)) return;
    try { const r = await api('POST', '/api/admin/academy-ids/apply', { items: chosen }); toast(`${r.renamed} ID${r.renamed === 1 ? '' : 's'} set, ${r.removed} cop${r.removed === 1 ? 'y' : 'ies'} removed${r.skipped.length ? `. Skipped: ${r.skipped.join('; ')}` : ''}.`, r.skipped.length > 0); reload(); } catch (e) { toast(e.message, true); }
  } } }, 'Apply');
  return h('section', { class: 'card dup-card' },
    h('h2', null, 'Bring the import to the Academy IDs'),
    h('p', { class: 'sub' }, 'Academy IDs are <id>@kudo.ai, with the ID from the KUDO email each person was given. The account with results is kept exactly as it is; only its ID changes.'),
    ...groups.map(([k, title]) => { const list = items.filter((x) => x.kind === k); return list.length ? h('div', { class: 'idc-sec' }, h('h3', null, `${title} (${list.length})`), h('ul', { class: 'idc-list' }, list.map(line))) : null; }),
    h('div', { class: 'row', style: 'margin-top:12px' }, apply));
}
/** People who learn but have no team from the list (empty, or "Admin"): they drop out of team figures and targets. */
function teamFixCard(real) {
  const todo = real.filter((u) => u.active && (u.role === 'trainee' || u.is_trainee) && !META.teams.includes(u.team));
  if (!todo.length) return null;
  return h('div', { class: 'card tf-card' }, h('h2', null, `Team to set (${todo.length})`),
    h('p', { class: 'muted' }, 'These people have no team from the list, so they\'re left out of team readiness and team targets. Pick their team.'),
    todo.map((u) => {
      const sel = h('select', { 'aria-label': `Team for ${u.name}` }, h('option', { value: '' }, u.team ? `${u.team} (not in the list)` : 'No team'), META.teams.map((t) => h('option', { value: t }, t)));
      const save = h('button', { type: 'button', class: 'btn sm primary', on: { click: async () => {
        if (!sel.value) return toast('Pick a team first.', true);
        try { await api('PATCH', `/api/admin/trainees/${u.id}`, { team: sel.value }); toast(`${u.name} is now in ${sel.value}.`); row.remove(); } catch (e) { toast(e.message, true); }
      } } }, 'Save');
      const row = h('div', { class: 'tf-row' }, h('b', null, u.name), h('small', null, u.email), sel, save);
      return row;
    }));
}

// ---------------------------------------------------------------- Access lock
// A locked account is being prepared: the plan, team and targets can be set, but the person can't sign in until an
// admin unlocks it or its opening date comes (it then opens by itself). Admins are never locked.
const todayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const lockedNow = (u) => !!u.access_locked && u.role !== 'admin' && !(u.opens_on && u.opens_on <= todayKey());
const niceDay = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const reloadView = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
function lockOne(u) {
  if (lockedNow(u)) {
    return modal(`Unlock ${u.name}?`, h('p', null, `${u.name} can sign in straight away with the credentials they have.`), { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'),
      h('button', { class: 'btn primary', on: { click: async () => { try { await api('PATCH', `/api/admin/trainees/${u.id}`, { locked: false }); close(); toast(`${u.name} can sign in now.`); reloadView(); } catch (e) { toast(e.message, true); } } } }, 'Unlock')] });
  }
  const opens = h('input', { type: 'date', min: todayKey() });
  return modal(`Lock ${u.name}?`, h('div', null, h('p', null, 'They can\'t sign in, even with the right password, and see when their Academy opens. You can still set their team, targets and plan. If they\'re signed in, they\'re signed out.'),
    field('Opens on (optional): it unlocks by itself that day', opens)), { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'),
    h('button', { class: 'btn primary', on: { click: async () => { try { await api('PATCH', `/api/admin/trainees/${u.id}`, { locked: true, opens_on: opens.value || null }); close(); toast(`${u.name} is locked.`); reloadView(); } catch (e) { toast(e.message, true); } } } }, 'Lock')] });
}
/** Lock or unlock a whole track or team, with an optional opening date: how a department is prepared before it opens. */
function lockGroup(people) {
  const by = select([['track', 'A track'], ['team', 'A team']], 'track');
  const track = select(META.tracks.map((t) => [t.key, t.label]), META.tracks.find((t) => t.key !== 'client')?.key || 'client');
  const team = select(META.teams.map((t) => [t, t]), META.teams[0]);
  const action = select([['lock', 'Lock'], ['unlock', 'Unlock']], 'lock');
  const opens = h('input', { type: 'date', min: todayKey() });
  const count = h('p', { class: 'muted small' });
  const fTrack = field('Track', track), fTeam = field('Team', team), fOpens = field('Opens on (optional): it unlocks by itself that day', opens);
  const who = () => people.filter((u) => u.active && !u.is_demo && (by.value === 'track' ? (u.track || 'client') === track.value : u.team === team.value));
  const show = (el, on) => { el.style.display = on ? '' : 'none'; };
  const sync = () => { show(fTrack, by.value === 'track'); show(fTeam, by.value === 'team'); show(fOpens, action.value === 'lock'); const n = who(); count.textContent = `${n.length} ${n.length === 1 ? 'person' : 'people'}: ${n.slice(0, 6).map((u) => u.name).join(', ')}${n.length > 6 ? ', …' : ''}`; };
  [by, track, team, action].forEach((el) => el.addEventListener('change', sync)); sync();
  modal('Lock or unlock a group', h('div', null, h('p', null, 'Prepare a department before it opens: lock it, set its plans and targets, then unlock it on the day, or set the opening date and it opens by itself. Admins are never locked.'),
    h('div', { class: 'grid g2' }, field('What', action), field('Who', by)), fTrack, fTeam, fOpens, count), { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'),
    h('button', { class: 'btn primary', on: { click: async () => {
      try {
        const r = await api('POST', '/api/admin/users/access', { locked: action.value === 'lock', opens_on: action.value === 'lock' && opens.value ? opens.value : null, ...(by.value === 'track' ? { track: track.value } : { team: team.value }) });
        close(); toast(`${r.changed} ${r.changed === 1 ? 'person' : 'people'} ${action.value === 'lock' ? 'locked' : 'unlocked'}.`); reloadView();
      } catch (e) { toast(e.message, true); }
    } } }, 'Apply')] });
}

export async function usersView() {
  await meta();
  const [list, { user: me }, ids] = await Promise.all([api('GET', '/api/admin/users'), api('GET', '/api/auth/me'), api('GET', '/api/admin/academy-ids').catch(() => [])]);
  const myId = me?.id;
  const add = () => {
    const email = h('input', { type: 'email', placeholder: 'name@kudo.ai' }), name = h('input', { type: 'text' }), role = select([['trainee', 'Trainee'], ['admin', 'Admin']], 'trainee'), region = select([['', 'Not set'], ...META.regions.map((r) => [r, r])], ''), team = select([['', 'Not set'], ...META.teams.map((r) => [r, r])], '');
    const track = select(META.tracks.map((t) => [t.key, t.label]), 'client');
    const newcomer = h('input', { type: 'checkbox', style: 'width:auto' });
    const nwRow = h('label', { class: 'tm-check' }, newcomer, 'New to KUDO: starts with Month 0 (onboarding) before the 12-week Program');
    const about = h('p', { class: 'muted small' }, META.tracks[0].about);
    track.addEventListener('change', () => { const t = META.tracks.find((x) => x.key === track.value); about.textContent = t.about; nwRow.hidden = track.value !== 'client'; });
    const lockIt = h('input', { type: 'checkbox', style: 'width:auto' }), opens = h('input', { type: 'date', min: todayKey(), 'aria-label': 'Opens on' });
    const opensRow = h('div', { class: 'lk-opens', style: 'display:none' }, field('Opens on (optional)', opens));
    lockIt.addEventListener('change', () => { opensRow.style.display = lockIt.checked ? '' : 'none'; });
    modal('Add a person', h('div', null, field('Email', email), field('Name', name), field('Access', role), h('div', { class: 'grid g2' }, field('Region', region), field('Team', team)), field('Track', track), about, nwRow,
      h('label', { class: 'tm-check' }, lockIt, 'Locked: prepare their Academy first. They can\'t sign in until you unlock it or the opening date comes.'), opensRow,
      h('p', { class: 'muted small' }, 'A trainee signs in with the generic password and chooses their own. An admin gets a one-time password, shown to you once.')), { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn primary', on: { click: async () => { try { const r = await api('POST', '/api/admin/users', { email: email.value, name: name.value, role: role.value, region: region.value, team: team.value, track: track.value, newcomer: track.value === 'client' && newcomer.checked, locked: role.value === 'trainee' && lockIt.checked, opens_on: lockIt.checked && opens.value ? opens.value : null }); close(); toast('Account created'); const go = () => { location.hash = 'users'; window.dispatchEvent(new HashChangeEvent('hashchange')); }; if (r.password) showOneTime(name.value, r.password, go); else go(); } catch (e) { toast(e.message, true); } } } }, 'Create')] });
  };
  // Test trainees live under View as a trainee: not listed here, so this list is the real team and its admins.
  const tests = list.filter((u) => u.is_demo).length;
  const real = list.filter((u) => inScope(u.is_demo));
  const ago = (d) => { if (!d) return 'Never signed in'; const n = Math.floor((Date.now() - new Date(d).getTime()) / 86400000); return n < 1 ? 'Signed in today' : n === 1 ? 'Signed in yesterday' : n < 30 ? `Signed in ${n} days ago` : `Last sign-in ${fmtDate(d)}`; };
  const row = (u) => h('div', { class: 'ul-row' },
    avatar(u.id, u.name, { cls: u.role === 'admin' ? 'is-admin' : '' }),
    h('div', { class: 'ul-who' }, h('b', null, u.name), h('small', null, u.role === 'admin' ? u.email : `${u.email}, ${trackLabel(u)}`)),
    h('div', { class: 'ul-st' }, !u.active ? status('Deactivated', 'bad', 'lock') : lockedNow(u) ? status(u.opens_on ? `Locked, opens ${niceDay(u.opens_on)}` : 'Locked', 'wait', 'lock') : u.must_change_password ? status('Hasn\'t chosen a password yet', 'wait', 'key') : status(ago(u.last_login_at), 'ok', 'check')),
    h('div', { class: 'ul-acts' }, u.role === 'trainee' ? h('a', { class: 'btn sm', href: `#person-${u.id}` }, 'Open') : null,
      u.role === 'trainee' && u.active ? h('button', { class: 'btn sm', on: { click: () => lockOne(u) } }, lockedNow(u) ? 'Unlock' : 'Lock') : null,
      h('button', { class: 'btn sm', on: { click: () => resetPassword(u) } }, 'Reset password'),
      u.id === myId ? null : h('button', { class: 'btn sm danger', 'aria-label': `Delete ${u.name}`, on: { click: () => deletePerson(u, () => location.reload()) } }, 'Delete')));
  const admins = real.filter((u) => u.role === 'admin'), people = real.filter((u) => u.role !== 'admin');
  return h('div', { class: 'page' },
    pageHead('Users & access', 'Who can sign in. Admins see the whole team; trainees only see their own work. Lock an account to prepare it before the person can sign in.', h('button', { class: 'btn', on: { click: () => lockGroup(people) } }, 'Lock or unlock a group'), h('a', { class: 'btn', href: '#imports' }, 'Import from CSV'), h('button', { class: 'btn primary', on: { click: add } }, 'Add a person')),
    tiles(tile('people', people.length, 'trainees', null, { tone: 'blue' }), tile('key', admins.length, 'admins', null, { tone: 'coral' }),
      tile('clock', real.filter((u) => u.active && u.must_change_password && !lockedNow(u)).length, 'haven\'t signed in yet', 'still on the generic password', { tone: 'amber' }),
      tile('lock', people.filter((u) => u.active && lockedNow(u)).length, 'locked', 'being prepared, can\'t sign in yet', { tone: 'violet' })),
    teamFixCard(real),
    ids.length ? idCard(ids) : null,
    h('h2', { class: 'pl-h' }, 'Admins'), h('div', { class: 'card ul-list' }, admins.map(row)),
    h('h2', { class: 'pl-h' }, 'Trainees'), h('div', { class: 'card ul-list' }, people.length ? people.map(row) : h('p', { class: 'muted' }, 'No trainees yet: add a person or import the roster.')),
    tests ? h('p', { class: 'muted small', style: 'margin-top:10px' }, `${tests} test trainee${tests > 1 ? 's are' : ' is'} under `, h('a', { href: '#try' }, 'View as a trainee'), '.') : null,
    h('div', { class: 'grid g2', style: 'margin-top:20px' }, photosCard(), backupsCard()));
}

/** Photos from KUDO's BambooHR org chart, matched on the work email. */
function photosCard() {
  const box = h('section', { class: 'card' }, h('h2', null, 'Photos'), h('p', { class: 'muted' }, 'Loading…'));
  const draw = (st) => {
    const sync = h('button', { class: 'btn primary', type: 'button', disabled: !st.connected }, 'Bring the photos from BambooHR');
    sync.addEventListener('click', async () => {
      sync.disabled = true; sync.textContent = 'Bringing the photos…';
      try { const r = await api('POST', '/api/admin/photos/sync'); await loadPhotos(); toast(`${r.updated} photo${r.updated === 1 ? '' : 's'} updated. ${r.matched} people found in BambooHR, ${r.noPhoto} without a photo there${r.keptUploads ? `, ${r.keptUploads} uploaded by hand kept` : ''}.`); draw(await api('GET', '/api/admin/photos/status')); }
      catch (e) { toast(e.message, true); sync.disabled = false; sync.textContent = 'Bring the photos from BambooHR'; }
    });
    box.replaceChildren(h('h2', null, 'Photos'),
      h('p', { class: 'rec-status' }, `${st.from_bamboo + st.uploaded} of ${st.people} people have a photo: ${st.from_bamboo} from BambooHR, ${st.uploaded} uploaded here.${st.last_sync ? ` Last brought from BambooHR ${fmtDate(st.last_sync)}.` : ''}`),
      st.connected
        ? h('p', { class: 'muted small' }, 'Matched on the work email. New photos come in by themselves every Monday night. A photo you upload on someone\'s profile is kept. Trainees can hide theirs.')
        : h('p', { class: 'hint keep' }, 'To connect BambooHR, a person adds two variables in Railway: BAMBOO_SUBDOMAIN (the part before .bamboohr.com) and BAMBOO_API_KEY (an API key of a BambooHR user who can see the directory). Until then, upload photos on each person\'s profile.'),
      sync);
  };
  api('GET', '/api/admin/photos/status').then(draw).catch((e) => box.replaceChildren(h('h2', null, 'Photos'), h('p', { class: 'muted' }, e.message)));
  return box;
}

/** Backups: a snapshot every night inside the Academy, to download and keep outside Railway. */
function backupsCard() {
  const box = h('section', { class: 'card' }, h('h2', null, 'Backups'), h('p', { class: 'muted' }, 'Loading…'));
  const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
  const draw = (d) => {
    const take = h('button', { class: 'btn', type: 'button', on: { click: async (e) => { e.currentTarget.disabled = true; try { await api('POST', '/api/admin/backups'); toast('Backup taken'); draw(await api('GET', '/api/admin/backups')); } catch (err) { toast(err.message, true); e.currentTarget.disabled = false; } } } }, 'Take one now');
    const stale = !d.lastDownload || Date.now() - new Date(d.lastDownload).getTime() > 7 * 864e5;
    box.replaceChildren(h('h2', null, 'Backups'),
      h('p', { class: 'rec-status' }, 'Every night the Academy saves a full copy of its data. It keeps 14 nights, one copy a week for 8 weeks, and the last 10 taken by hand.'),
      h('p', { class: stale ? 'hint keep' : 'muted small' }, stale ? `Keep a copy outside Railway: download the latest and save it in KUDO's SharePoint, once a week. ${d.lastDownload ? `Last saved ${fmtDate(d.lastDownload)}.` : 'None saved yet.'}` : `Last copy saved outside Railway ${fmtDate(d.lastDownload)}.`),
      d.backups.length ? h('ul', { class: 'rec-read' }, d.backups.slice(0, 6).map((b) => h('li', null,
        h('span', null, `${fmtDate(b.created_at)} ${new Date(b.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`, h('span', { class: 'muted small' }, ` ${b.kind === 'manual' ? 'taken by hand' : 'nightly'}, ${b.rows} rows, ${kb(b.bytes)}`)),
        h('a', { href: `/api/admin/backups/${b.id}/download`, download: '' }, b.downloaded_at ? 'Download again' : 'Download')))) : h('p', { class: 'muted' }, 'The first one is taken a minute after the app starts.'),
      h('div', { class: 'row', style: 'gap:8px;margin-top:8px' }, take),
      h('p', { class: 'muted small' }, 'A backup holds everyone\'s results: keep it only in KUDO\'s storage. To restore one, a person runs scripts/restore-backup.mjs (see the README).'));
  };
  api('GET', '/api/admin/backups').then(draw).catch((e) => box.replaceChildren(h('h2', null, 'Backups'), h('p', { class: 'muted' }, e.message)));
  return box;
}

// ---------------------------------------------------------------- Activity
// Each logged action as a plain sentence, with an icon and a tone. Unknown actions fall back to their raw name.
/** A trainee's track in words, with Month 0 for a newcomer. */
export const trackLabel = (u) => { const t = META?.tracks?.find((x) => x.key === (u.track || 'client')); return `${t ? t.label : 'Client-facing'}${u.stage === 'onboarding' ? ', Month 0' : ''}`; };
const AUD = { login: ['signed in', 'key', 'ok'], 'login.fail': ['failed to sign in', 'alert', 'bad'], 'login.closed': ['tried to sign in to a locked account', 'lock', 'wait'], 'user.lock': ['locked accounts', 'lock', 'wait'], 'user.unlock': ['unlocked accounts', 'lock', 'ok'], logout: ['signed out', 'key', 'off'],
  'password.change': ['changed their password', 'key', 'ok'], 'user.create': ['added a person', 'person', 'info'], 'user.delete': ['deleted a person', 'person', 'bad'], 'user.update': ['edited a person', 'person', 'info'], 'user.reset_password': ['reset a password', 'key', 'wait'],
  'act_as.start': ['stepped into a test trainee', 'play', 'info'], 'demo.create': ['created a test trainee', 'person', 'info'], 'demo.reset': ['reset a test trainee', 'person', 'wait'],
  'programme.approve': ['approved a plan', 'check', 'ok'], 'programme.approve_all': ['approved all waiting plans', 'check', 'ok'], 'programme.settings': ['changed the Program goal', 'pen', 'info'], 'programme.overrides': ['adjusted a plan', 'pen', 'info'],
  'plan.add': ['added a plan step', 'calendar', 'info'], 'plan.update': ['changed a plan step', 'calendar', 'info'], 'plan.delete': ['removed a plan step', 'calendar', 'wait'], 'plan.focus.choice': ['chose their focus courses', 'star', 'info'],
  'item.done': ['ticked a step', 'check', 'ok'], 'item.signoff': ['signed off a practice', 'check', 'ok'], 'input.add': ['logged a 1:1 or input', 'chat', 'info'], 'input.delete': ['deleted an input', 'chat', 'wait'],
  'note.add': ['wrote a note', 'pen', 'info'], 'note.delete': ['deleted a note', 'pen', 'wait'], 'targets.set': ['set targets', 'star', 'info'], 'targets.group': ['set the team targets', 'star', 'info'],
  'explain.review': ['reviewed a recording', 'mic', 'ok'], 'explain.ask_jack': ['asked the KUDO Trainer to review a recording', 'mic', 'info'], 'review.practice_attempt': ['sent a practice', 'pen', 'info'],
  'check.practice': ['practiced a check', 'check', 'info'], 'check.recorded': ['took a scored check', 'check', 'ok'], walkthrough: ['did a Decide walkthrough', 'play', 'info'], 'challenge.done': ['played the weekly challenge', 'star', 'ok'], 'survey.submit': ['answered the end-of-program survey', 'chat', 'ok'],
  'message.reply': ['replied to a trainee message', 'chat', 'ok'], 'message.noted': ['marked a trainee message as noted', 'chat', 'ok'],
  'release.import': ['imported a release note', 'news', 'info'], 'release.apply': ['applied release updates to the courses', 'news', 'ok'], 'release.revert': ['undid release updates', 'news', 'wait'], 'release.delete': ['deleted a release', 'news', 'wait'], 'release.news': ['published KUDO News', 'news', 'ok'], 'release.bundle': ['imported several releases', 'news', 'info'],
  'session.upload': ['uploaded a session recording', 'upload', 'info'], 'session.create': ['added a session', 'upload', 'info'], 'session.delete': ['deleted a session', 'upload', 'wait'], 'field_note.withdraw': ['withdrew an addition to a course', 'book', 'wait'],
  import: ['imported a CSV file', 'upload', 'info'], 'digest.send': ['sent the Monday summary', 'news', 'info'], export: ['exported', 'doc', 'info'], 'board.settings': ['changed their weekly hours', 'calendar', 'info'], 'board.group_done': ['logged a group session', 'people', 'ok'], 'board.ics': ['downloaded the week to a calendar', 'calendar', 'info'],
  'curriculum.video': ['changed a course video', 'play', 'info'], 'settings.critical': ['changed the risk settings', 'alert', 'wait'] };
const AUD_KINDS = [['changes', 'All changes'], ['plans', 'Plans and notes'], ['reviews', 'Reviews'], ['content', 'Content'], ['people', 'People and exports'], ['signins', 'Sign-ins']];
export async function auditView() {
  const root = h('div', { class: 'page' });
  let f = { kind: 'changes', who: '' };
  const day = (d) => new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const line = (r) => {
    const a = AUD[r.action];
    const who = r.actor_email || r.target || 'Someone';
    const what = a ? a[0] : r.action.replace(/[._]/g, ' ');
    return h('li', { class: 'al-row' }, h('time', null, new Date(r.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })),
      h('span', { class: `al-ic st-${a ? a[2] : 'info'}` }, aicon(a ? a[1] : 'pen', 14)),
      h('span', null, h('b', null, who), ` ${what}`, r.target && r.target !== who && !/^\d+$/.test(String(r.target)) ? h('span', null, `: ${r.target}`) : null, r.detail && !a ? h('small', null, ` (${r.detail})`) : null));
  };
  const qs = (extra = {}) => new URLSearchParams(Object.fromEntries(Object.entries({ ...f, ...extra }).filter(([, v]) => v))).toString();
  const list = h('div');
  let last = null;
  const addRows = (rows) => {
    for (const r of rows) {
      const k = day(r.at);
      if (!last || last.k !== k) { last = { k, ul: h('ul') }; list.append(h('section', { class: 'card al-day' }, h('h2', null, k), last.ul)); }
      last.ul.append(line(r));
    }
  };
  const load = async () => {
    const d = await api('GET', `/api/admin/audit?${qs()}`);
    last = null; list.replaceChildren();
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Show' }, AUD_KINDS.map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(k === f.kind), on: { click: () => { f.kind = k; load(); } } }, l)));
    const who = h('select', { 'aria-label': 'Person', on: { change: (e) => { f.who = e.target.value; load(); } } }, h('option', { value: '' }, 'Everyone'), d.people.map((e) => h('option', { value: e, selected: e === f.who }, e)));
    const more = h('button', { type: 'button', class: 'btn', hidden: !d.more, on: { click: async () => {
      const n = await api('GET', `/api/admin/audit?${qs({ before: more.dataset.before || d.rows.at(-1).id })}`);
      addRows(n.rows); more.dataset.before = n.rows.at(-1)?.id || ''; more.hidden = !n.more;
    } } }, 'Show older');
    if (d.rows.length) addRows(d.rows);
    else list.append(emptyKd('Nothing here', f.who || f.kind !== 'changes' ? 'Nothing matches these filters.' : 'Changes appear here.'));
    root.replaceChildren(
      pageHead('Activity log', 'Who changed what, newest first. Sign-ins are apart, under Sign-ins.', h('a', { class: 'btn', href: `/api/admin/audit.csv?${qs()}`, download: '' }, 'Export (CSV)')),
      h('div', { class: 'al-ctrl' }, seg, who), list, h('div', { class: 'al-more' }, more));
  };
  await load();
  return root;
}

// ---------------------------------------------------------------- Logic notes
export function logicView() {
  const sec = (t, ...c) => [h('h3', null, t), ...c];
  return h('div', { class: 'page logic-page' }, h('a', { href: '#team', class: 'back-link' }, 'Back to Team'), h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'How the Academy reads the numbers'), h('p', null, 'The rules the Academy Tracker follows. If a rule changes, update this page too.'))),
    h('div', { class: 'card logic' },
      sec('Who sees what', h('ul', null, h('li', null, h('b', null, 'Admin'), ': every person, every result, plans, targets, notes, imports, access and the activity log.'), h('li', null, h('b', null, 'Trainee'), ': only their own results, progress, targets, training plan and notes shared with them. They can\'t see colleagues, team averages or rankings. The server enforces this; the screens don\'t decide it.'))),
      sec('Sign-in', h('ul', null, h('li', null, 'Email and password, stored in the Academy’s own database as a bcrypt hash.'), h('li', null, 'New accounts start with the generic password and must choose their own at first sign-in (at least 10 characters, a letter and a number).'), h('li', null, 'Five wrong passwords lock the account for 15 minutes. An admin can reset a password to the generic one at any time.'))),
      sec('Self rating as a percentage', h('p', null, 'Each 1 to 5 rating is divided by 5, so 4 out of 5 is 80%. This lets the Self Assessment sit next to the knowledge test score.')),
      sec('Reading of self rating vs test', h('ul', null, h('li', null, 'Under-rated: test is 8 or more points above the self rating.'), h('li', null, 'Over-confident: test is 5 or more points below it.'), h('li', null, 'Accurate: anything in between.'))),
      sec('Training priority (per scenario)', h('p', null, h('code', { class: 'k' }, '40% demand + 30% weakness + 15% stated struggle + 10% reach + 5% risk'), ' (each 0 to 100).'), h('ul', null, h('li', null, 'Demand: the one scenario each person says clients bring them most, weighted by team weight, top scenario = 100.'), h('li', null, 'Weakness: (5 − self rating) ÷ 4 now; 60% share of test answers wrong plus 40% self once the test is loaded.'), h('li', null, 'Struggle: share of people whose dreaded question was tagged to the scenario.'), h('li', null, 'Reach: share of people rating themselves 2 or lower.'), h('li', null, 'Risk: critical steps in the CM Onboarding Guide for the scenario.'), h('li', null, 'Tier 1 is 50+, Tier 2 is 35 to 49, Tier 3 below 35. Half the team at level 2 or lower triggers the safety net.'), h('li', null, 'Team weights: CM & Sales 1.0, other departments 0.5, cross-team 0.'))),
      sec('1:1 priority (CMs & Sales)', h('p', null, h('code', { class: 'k' }, '40% own demand + 30% own weakness + 15% own struggle + 10% over-confidence + 5% risk'), '. 55 or more flags a 1:1. Every 1:1 covers both Human Interpretation and AI Translation.')),
      sec('Rounds and progress', h('p', null, 'Each Self Assessment or knowledge test is a round. Label rounds “Oct 2026 Self Assessment” and “Oct 2026 Knowledge Test” so the progress chart pairs them into one checkpoint. Checkpoints: Jan, Apr, Jul and Oct 2027.')),
      sec('Conventions', h('p', null, 'Never edit a file in place; save a new version. Superseded versions go to the archive.'))));
}
void scoresFor;

/** Delete a person for good, after typing their email. Deactivating stays the gentler option. */
export function deletePerson(u, done) {
  const input = h('input', { type: 'email', placeholder: u.email, autocomplete: 'off', 'aria-label': 'Type the email to confirm' });
  const err = h('div');
  const body = h('div', null,
    h('p', null, `This removes ${u.name} and everything that belongs to them: their account, plan, results, recordings, notes and cards. Team figures are recalculated without them. It can't be undone.`),
    u.active ? h('p', { class: 'muted small' }, 'If they might come back, or you want to keep their results in the history, deactivate them instead: they can no longer sign in and nothing is lost.') : null,
    h('label', { class: 'f' }, h('span', { class: 'l' }, `Type ${u.email} to confirm`), input), err);
  modal(`Delete ${u.name}?`, body, { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'),
    h('button', { class: 'btn danger', on: { click: async () => {
      err.replaceChildren();
      try { await api('DELETE', `/api/admin/users/${u.id}`, { confirm: input.value }); close(); toast(`${u.name} deleted`); done?.(); }
      catch (e) { err.append(h('div', { class: 'err', role: 'alert' }, e.message)); }
    } } }, 'Delete for good')] });
}
