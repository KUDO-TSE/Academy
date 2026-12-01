import { h, api, toast, pct, fmtDate, dateOnly, KIND, DELIVERY, reading, metaRow, svg, icon } from './ui.js';
import { pairedBars, lineChart, COLORS } from './charts.js';
import { SCENARIOS as SANDBOXES } from './sandbox.js';
import { kudogNote } from './assess-ui.js';

// `data` has the shape returned by GET /api/me. The admin "View as trainee" preview builds the same shape.
const roundsOf = (data, kind) => data.rounds.filter((r) => r.kind === kind && data.scores.some((s) => s.round_id === r.id));
export const scoresFor = (data, roundId) => Object.fromEntries(data.scores.filter((s) => s.round_id === roundId).map((s) => [s.scenario, s]));
export function latest(data, kind) {
  const rs = roundsOf(data, kind);
  const r = rs[rs.length - 1];
  return r ? { round: r, map: scoresFor(data, r.id) } : null;
}
const label = (data, key) => data.scenarios.find((s) => s.key === key)?.label || key;
const shortOf = (data, key) => data.scenarios.find((s) => s.key === key)?.short || key;
const kpi = (l, v, note, keep) => h('div', { class: 'card kpi' }, h('div', { class: 'label' }, l), h('div', { class: 'value' }, v), h('div', { class: keep ? 'note keep' : 'note' }, note));
const empty = (title, text) => h('div', { class: 'card empty' }, h('b', null, title), text);

export function homeView(data, ctx = {}) {
  const self = latest(data, 'self'), live = latest(data, 'live');
  const so = self?.map.overall, lo = live?.map.overall;
  const done = data.plan.filter((p) => p.status === 'done').length;
  const open = data.plan.filter((p) => p.status !== 'done').sort((a, b) => String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')));
  const rows = data.scenarios.map((s) => ({ key: s.key, short: s.short, self: self?.map[s.key]?.pct ?? null, live: live?.map[s.key]?.pct ?? null }));
  const withLive = rows.filter((r) => r.live != null).sort((a, b) => a.live - b.live);
  const first = (data.user.name || '').split(' ')[0];

  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, `Welcome, ${first}`), h('p', null, 'Your Academy results, progress and training plan. Only you and the Academy team can see this.'))),
    h('div', { class: 'grid g4' },
      kpi('Knowledge test', lo ? (lo.total ? `${lo.correct}/${lo.total}` : pct(lo.pct)) : 'None', lo ? `${pct(lo.pct)}, ${live.round.label}` : 'Not taken yet'),
      kpi('Self assessment', so ? pct(so.pct) : 'None', so ? self.round.label : 'Not completed yet'),
      kpi('Training plan', data.plan.length ? `${done}/${data.plan.length}` : 'None', data.plan.length ? 'items completed' : 'Your plan is on its way'),
      kpi('Next due', open[0]?.due_date ? fmtDate(open[0].due_date) : 'None', open[0] ? open[0].title : 'Nothing scheduled', true),
    ),
    h('div', { class: 'grid g-8-4', style: 'margin-top:16px' },
      h('div', { class: 'card' }, h('h2', null, 'Self rating vs knowledge test'), h('p', { class: 'sub' }, 'How you rated yourself next to what you scored, by module'),
        legend(), self || live ? pairedBars(rows.filter((r) => r.self != null || r.live != null).map((r) => ({ ...r, label: r.short }))) : h('div', { class: 'empty' }, 'Your results will appear here once they are loaded.')),
      h('div', { class: 'stack' },
        h('div', { class: 'card' }, h('h2', null, 'Where to focus'), h('p', { class: 'sub' }, 'Your three lowest test areas'),
          withLive.length ? withLive.slice(0, 3).map((r) => h('div', { style: 'margin-bottom:12px' }, h('div', { class: 'row spread' }, h('b', null, r.short), h('span', { class: 'chip coral' }, pct(r.live))), h('div', { class: 'bar dark', style: 'margin-top:6px' }, h('i', { style: `width:${r.live}%` })))) : h('div', { class: 'muted' }, 'Shown once your test results are in.')),
        h('div', { class: 'card' }, h('h2', null, 'Your strengths'), h('p', { class: 'sub' }, 'Your three highest test areas'),
          withLive.length ? withLive.slice(-3).reverse().map((r) => h('div', { class: 'row spread', style: 'margin-bottom:8px' }, h('b', null, r.short), h('span', { class: 'chip green' }, pct(r.live)))) : h('div', { class: 'muted' }, 'Shown once your test results are in.')))),
    data.notes.length ? h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'Notes from the Academy team'), h('p', { class: 'sub' }, 'Shared with you by your coach'),
      data.notes.map((n) => h('div', { class: 'note-box' }, h('div', null, n.body), h('div', { class: 'when' }, fmtDate(n.created_at))))) : null,
    open.length ? h('div', { class: 'card', style: 'margin-top:16px' }, h('div', { class: 'row spread' }, h('h2', null, 'Coming up'), h('a', { href: '#plan' }, 'See full plan')),
      open.slice(0, 3).map((p) => h('div', { class: 'row spread', style: 'padding:10px 0;border-top:1px solid var(--border-soft)' }, h('div', null, h('b', null, p.title), h('div', { class: 'muted small' }, metaRow([KIND[p.kind], p.scenario ? shortOf(data, p.scenario) : null]))), h('span', { class: 'chip' }, p.due_date ? fmtDate(p.due_date) : `Month ${p.month}`)))) : null,
  );
}

/** The score ring used on My results: course tiles, the average and the starting point. */
const legend = () => h('div', { class: 'legend' }, h('span', null, h('i', { style: `background:${COLORS.self}` }), 'Self rating'), h('span', null, h('i', { style: `background:${COLORS.live}` }), 'Knowledge test'));

export function resultsView(data, live = null) {
  const showLive = !!live; // the trainee's own page (the admin preview has no live part)
  const self = latest(data, 'self'); live = latest(data, 'live');
  const rows = data.scenarios.map((s) => ({ key: s.key, label: s.label, short: s.short, self: self?.map[s.key]?.pct ?? null, live: live?.map[s.key]?.pct ?? null, c: live?.map[s.key] }));
  const lo = live?.map.overall;
  // My Starting Point: one row per module, like My Results per course. The figure is the knowledge test; the track
  // puts your self-rating (circle) against your test score (dot); KUDOG says what the gap means, in his hand.
  const NOTE = { 'Under-rated': 'You knew more than you thought!', Accurate: 'Spot on: you know where you stand.', 'Over-confident': 'A little review will close this gap.' };
  const spRow = (r) => {
    const rd = reading(r.self, r.live), cls = r.live == null ? 'todo' : r.live >= 80 ? 'pass' : 'below';
    return h('li', { class: `lg-row sp-row ${cls}` },
      h('div', { class: 'lg-score' }, r.live == null ? h('b', null, '–') : h('b', null, `${Math.round(r.live)}`, h('small', null, '%')), null),
      h('div', { class: 'lg-t' }, h('b', null, r.label), rd ? h('span', { class: `sp-note n-${rd.cls}` }, NOTE[rd.label]) : null),
      mtrack(r.self, r.live, { tips: { from: r.self != null ? `How you rated yourself: ${Math.round(r.self)}%` : null, to: r.live != null ? `Your knowledge test: ${Math.round(r.live)}%${r.c?.total ? `` : ''}` : null }, fromLabel: r.self != null ? `You: ${Math.round(r.self)}%` : null, toLabel: r.live != null ? `${Math.round(r.live)}%` : null, tone: r.live == null ? null : r.live >= 80 ? '#4E7A1C' : '#B3403A' }));
  };
  const spCard = (inCard) => (!self && !live ? (inCard ? null : empty('No results yet', 'Your Self Assessment and knowledge test results will appear here.')) : (() => {
    const ordered = [...rows].sort((a, b) => (b.live ?? -1) - (a.live ?? -1));
    // On My Results the starting point is folded: the page is about the tests you take now; open it to look back.
    if (inCard) return h('details', { class: 'card sp-section sp-v2 sp-fold' },
      h('summary', null, h('span', { class: 'sp-fold-t' }, h('h2', null, 'My Starting Point'), h('span', null, 'Your Self Assessment and initial knowledge test, kept as your baseline')), h('span', { class: 'sp-fold-go', 'aria-hidden': 'true' }, 'Open')),
      kudogNote('Each line is one module: the circle is how you rated yourself, the dot is your test. Point at them and I\'ll tell you more.'),
      h('ol', { class: 'lg-rows' }, ordered.map(spRow)));
    return h('section', { class: `card ${inCard ? 'sp-section' : 'sp-card'} sp-v2` },
      h('h2', null, 'My Starting Point: Self Assessment and Test Results'),
      h('p', { class: 'sub keep' }, live ? `Your ${live.round.label}${lo?.total ? `, ${lo.correct} of ${lo.total} correct` : ''}, next to how you rated yourself. These stay as your baseline record.` : 'Self Assessment and knowledge test, your baseline record.'),
      kudogNote('Each line is one module: the circle is how you rated yourself, the dot is your test. Point at them and I\'ll tell you more.'),
      h('ol', { class: 'lg-rows' }, ordered.map(spRow)));
  })());
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'My Results'), h('p', null, showLive ? 'The tests you take in the Academy, course by course. Your starting point is at the bottom.' : live ? `${live.round.label}${lo?.total ? `, ${lo.correct} of ${lo.total} correct` : ''}` : 'Your test results will show here once they are in.'))),
    showLive ? academyResults(spCard(true)) : null,
    showLive ? null : spCard(false));
}

export function progressView(data, live = null) {
  const showLive = !!live;
  const sRounds = roundsOf(data, 'self'), lRounds = roundsOf(data, 'live');
  const all = [...sRounds, ...lRounds].sort((a, b) => a.sort - b.sort || a.id - b.id);
  const sel = h('select', { style: 'width:auto', 'aria-label': 'Scenario' }, h('option', { value: 'overall' }, 'Overall'), data.scenarios.map((s) => h('option', { value: s.key }, s.label)));
  const chartBox = h('div'), tgtBox = h('div');
  // Quarterly checkpoints need two cycles to compare: during the first one there is nothing to put against the
  // initial assessment, so the section stays hidden on the live page.
  const cycles = new Set(all.map((r) => r.label.replace(/ (Self Assessment|Knowledge Test)$/i, ''))).size;
  const showCheckpoints = !showLive || cycles > 1;
  const draw = () => {
    const k = sel.value;
    const labels = [...new Set(all.map((r) => r.label.replace(/ (Self Assessment|Knowledge Test)$/i, '')))];
    const val = (kind, rr) => { const r = (kind === 'self' ? sRounds : lRounds).find((x) => x.label.replace(/ (Self Assessment|Knowledge Test)$/i, '') === rr); return r ? scoresFor(data, r.id)[k]?.pct ?? null : null; };
    const t = data.targets.find((x) => x.scenario === k);
    chartBox.replaceChildren(
      h('div', { class: 'legend' }, h('span', null, h('i', { style: `background:${COLORS.self}` }), 'Self rating'), h('span', null, h('i', { style: `background:${COLORS.live}` }), 'Knowledge test'), t ? h('span', null, h('i', { style: `background:${COLORS.target}` }), 'Target') : null),
      lineChart(labels, [{ name: 'Self', color: COLORS.self, points: labels.map((x) => ({ x, y: val('self', x) })) }, { name: 'Test', color: COLORS.live, points: labels.map((x) => ({ x, y: val('live', x) })) }], { targetY: t ? Math.round(t.target_pct) : null }));
  };
  sel.addEventListener('change', draw);
  const lat = latest(data, 'live') || latest(data, 'self');
  tgtBox.append(data.targets.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Scenario', 'Latest', 'Target', 'By', 'Status'].map((x, i) => h('th', { class: i === 1 || i === 2 ? 'num' : '' }, x)))),
    h('tbody', null, data.targets.map((t) => { const cur = lat?.map[t.scenario]?.pct ?? null; const met = cur != null && cur >= t.target_pct; return h('tr', null, h('td', null, h('b', null, label(data, t.scenario))), h('td', { class: 'num' }, pct(cur)), h('td', { class: 'num' }, pct(t.target_pct)), h('td', null, fmtDate(t.due_date)), h('td', null, cur == null ? h('span', { class: 'muted' }, 'None') : h('span', { class: `chip ${met ? 'green' : 'amber'}` }, met ? 'On target' : `${Math.round(t.target_pct - cur)} pts to go`))); })))) : h('div', { class: 'muted' }, 'Your personal targets will be set with your KUDO Trainer.'));
  draw();
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'My Progress'), h('p', null, showLive ? 'How your tests move your level in each module since your initial assessment.' : 'How your results move at each checkpoint: Self Assessment and a fresh knowledge test every quarter.'))),
    showLive ? progressLive() : null,
    showLive && showCheckpoints ? h('div', { class: 'section-h' }, h('h2', null, 'Quarterly checkpoints'), h('p', null, 'Your Self Assessment and knowledge test, every three months. Each new test becomes your new starting point.')) : null,
    !showCheckpoints ? null : all.length ? h('div', { class: 'stack' }, h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h2', null, 'Checkpoint by checkpoint'), sel), chartBox,
      all.length < 3 ? h('p', { class: 'muted small', style: 'margin:10px 0 0' }, 'More points will appear after the next quarterly checkpoint.') : null),
      data.targets.length || !showLive ? h('div', { class: 'card' }, h('h2', null, 'My targets'), h('p', { class: 'sub' }, 'Set with your KUDO Trainer. Latest uses your most recent test, or Self Assessment if no test yet.'), tgtBox) : null) : empty('Nothing to chart yet', 'Your progress appears after your first results are loaded.'));
}

export function planView(data, { readOnly = false, onChange } = {}) {
  const total = data.plan.length, done = data.plan.filter((p) => p.status === 'done').length;
  const p100 = total ? Math.round((done / total) * 100) : 0;
  const col = (m) => {
    const items = data.plan.filter((p) => p.month === m);
    return h('div', { class: 'month-col' }, h('h3', null, `Month ${m}`, h('span', { class: 'chip grey' }, `${items.filter((i) => i.status === 'done').length}/${items.length}`)),
      items.length ? items.map((p) => planItem(data, p, { readOnly, onChange })) : h('div', { class: 'muted small' }, 'Nothing planned yet.'));
  };
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'My Courses'), h('p', null, 'Your next three months, built around your results and the scenarios your clients bring you.')),
      total ? h('div', { class: 'row' }, h('div', { class: 'ring', style: `--p:${p100}`, role: 'img', 'aria-label': `${p100}% complete` }, h('b', null, `${p100}%`)), h('div', { class: 'muted' }, `${done} of ${total} done`)) : null),
    total ? h('div', { class: 'grid g3' }, [1, 2, 3].map(col)) : empty('Your plan is on its way', 'Your Academy team is preparing a plan customised to your results. It will appear here.'));
}

function planItem(data, p, { readOnly, onChange }) {
  const sel = h('select', { 'aria-label': `Status of ${p.title}`, disabled: readOnly, on: { change: async (e) => {
    try { await api('PATCH', `/api/me/plan/${p.id}`, { status: e.target.value }); p.status = e.target.value; toast('Saved'); onChange?.(); }
    catch (err) { toast(err.message, true); e.target.value = p.status; } } } },
  [['todo', 'To do'], ['in_progress', 'In progress'], ['done', 'Done']].map(([v, l]) => h('option', { value: v, selected: p.status === v }, l)));
  return h('div', { class: `plan-item ${p.status === 'done' ? 'done' : ''}` },
    h('div', { class: 't' }, p.title),
    h('div', { class: 'meta' }, h('span', { class: 'chip blue' }, KIND[p.kind] || p.kind), p.scenario ? h('span', { class: 'chip' }, shortOf(data, p.scenario)) : null, h('span', { class: 'chip grey' }, DELIVERY[p.delivery]), p.due_date ? h('span', { class: 'chip amber' }, `Due ${fmtDate(p.due_date)}`) : null),
    p.description ? h('div', { class: 'd' }, p.description) : null,
    h('div', { class: 'row spread' }, sel, p.link ? h('a', { href: p.link, target: '_blank', rel: 'noopener noreferrer' }, 'Open resource') : null));
}
void dateOnly;

const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
const loadLive = () => api('GET', '/api/me/progress-live');
const loading = (what) => h('div', { class: 'card muted' }, `Loading ${what}…`);
const failed = (e) => h('div', { class: 'card empty' }, h('b', null, 'This part could not load'), e.message);

/** My results: the scores themselves, test by test. No level changes here: those are on My progress. */
function academyResults(startingPoint = null) {
  const box = h('div', { class: 'stack lp-live' }, loading('your Academy results'));
  Promise.all([loadLive(), api('GET', '/api/me/programme').catch(() => null), api('GET', '/api/me/sandbox').catch(() => ({ scenarios: [] }))]).then(([d, prog, sbxRes]) => {
    // My results per course: one visual tile per course, grouped by month like My courses.
    const passPct = Math.round(d.pass * 100);
    const plan = prog?.state?.items || [], phases = prog?.phases || [];
    const STEPS = [['lesson', 'Learn'], ['practice', 'Practise'], ['scenario', 'Decide'], ['explain', 'Explain it'], ['check', 'Prove it']];
    const COURSE = new Set(STEPS.map((x) => x[0]));
    const meOf = () => (document.body.dataset.me === '1' ? 'me-' : '');
    const goCourse = (key, inPlan) => { if (!inPlan) { location.hash = `#${meOf()}module-${key}`; return; } try { sessionStorage.setItem('academy.course', key); } catch { /* storage off */ } location.hash = `#${meOf()}training`; };
    const tile = (m) => {
      const its = plan.filter((i) => i.module === m.key && COURSE.has(i.kind) && (i.owner || 'you') === 'you');
      const inPlan = its.length > 0, first = its.filter((i) => i.week).sort((a, b) => a.week - b.week)[0];
      const mo = first ? (phases.find((p) => first.week >= p.weeks[0] && first.week <= p.weeks[1])?.n || first.phase) : null;
      const c = m.check, sc = c ? c.pct : null, state = c ? (c.passed ? 'pass' : 'below') : 'todo';
      const runs = (sbxRes.scenarios || []).filter((x) => SANDBOXES[x.key]?.module === m.key && x.record);
      const sbxScore = runs.length ? Math.round(runs.reduce((t, x) => t + x.record.score, 0) / runs.length) : null;
      const score = { lesson: null, practice: sbxScore, scenario: m.walk?.pct ?? null, explain: m.explain?.pct ?? null, check: sc };
      const did = { lesson: false, practice: sbxScore != null, scenario: !!m.walk, explain: !!m.explain, check: !!c };
      const steps = STEPS.filter(([k]) => (inPlan ? its.some((i) => i.kind === k) : k === 'lesson' || k === 'check' || did[k]));
      const done = (k) => its.find((i) => i.kind === k)?.done || did[k];
      const nDone = steps.filter(([k]) => done(k)).length, started = nDone > 0 && nDone < steps.length;
      // One ledger row per course: the course test score as a figure, then the five steps as channel keys.
      const testTxt = c ? (c.passed ? `Passed on ${fmtDate(c.at)}` : `Below ${passPct}% on ${fmtDate(c.at)}`) : `${nDone} of ${steps.length} steps done`;
      return h('li', { class: `lg-row ${state}` },
        h('div', { class: 'lg-score', role: 'img', 'aria-label': sc == null ? 'Course test not taken' : `Course test ${sc}%` }, sc == null ? h('b', null, '–') : h('b', null, `${sc}`, h('small', null, '%')), h('span', null, 'Course test')),
        h('div', { class: 'lg-t' }, h('b', null, m.title), h('span', { class: 'lg-meta' }, mo ? `Month ${mo}, week ${first.week}` : 'Optional', m.short ? `, ${m.short}` : ''), h('span', { class: `lg-state ${state}` }, testTxt)),
        h('ol', { class: 'keys', 'aria-label': 'Steps of this course' }, STEPS.map(([k, l]) => { if (!steps.some((x) => x[0] === k)) return h('li', { class: 'key none', 'aria-hidden': 'true' }); const v = score[k], ok = done(k);
          const tone = v != null ? (k === 'check' ? state : (v >= passPct ? 'pass' : 'below')) : ok ? 'pass' : 'off';
          return h('li', { class: `key ${tone} ${v == null && ok ? 'k-done' : ''}` }, h('span', { class: 'key-l' }, l), h('span', { class: 'key-cap' }, v != null ? `${v}` : ok ? 'Done' : '–')); })),
        h('button', { type: 'button', class: `btn sm ${started ? 'continue' : ''}`, on: { click: () => goCourse(m.key, inPlan) } }, started ? 'Continue the course' : 'Go to course'));
    };
    const weekOf = (m) => plan.filter((i) => i.module === m.key && COURSE.has(i.kind) && i.week).reduce((w, i) => Math.min(w, i.week), 99);
    // Only completed courses: every step of the course in the plan is done (outside the plan: its course test is taken).
    const completed = (m) => { const its = plan.filter((i) => i.module === m.key && COURSE.has(i.kind) && (i.owner || 'you') === 'you'); return its.length ? its.every((i) => i.done) && !!m.check : !!m.check; };
    const doneMods = d.modules.filter(completed);
    const scored = doneMods.filter((m) => m.check), passedN = scored.filter((m) => m.check.passed).length;
    const avg = scored.length ? Math.round(scored.reduce((t, m) => t + m.check.pct, 0) / scored.length) : null;
    const ordered = doneMods.sort((a, b) => weekOf(a) - weekOf(b));
    // Under the average, in plain words: the tests to retake (with a way back to them), or that all are passed.
    const retake = scored.filter((m) => !m.check.passed);
    const strip = scored.length ? h('div', { class: 'sheet-todo' },
      retake.length ? [h('p', { class: 'st-h' }, retake.length === 1 ? 'One test to retake' : `${retake.length} tests to retake`),
        h('ul', null, retake.map((m) => h('li', null, h('span', null, h('b', null, m.title), ` ${m.check.pct}%, pass mark ${passPct}%`),
          h('button', { type: 'button', class: 'btn sm continue', on: { click: () => goCourse(m.key, plan.some((i) => i.module === m.key)) } }, 'Retake the test'))))]
        : h('p', { class: 'st-h ok' }, 'Every course test you have taken is passed.')) : null;
    const summary = h('div', { class: 'sheet' },
      h('div', { class: `sheet-fig ${avg == null ? 'todo' : avg >= passPct ? 'pass' : 'below'}` }, h('span', { class: 'sheet-k' }, avg == null ? 'Average score' : `Average of ${doneMods.length} course test${doneMods.length > 1 ? 's' : ''}`), h('b', null, avg == null ? '–' : `${avg}`, avg == null ? null : h('small', null, '%')),
        avg == null ? null : h('span', { class: 'sheet-note', 'aria-hidden': 'true' }, passedN === scored.length ? 'All passed!' : avg >= passPct ? `${passedN} of ${scored.length} passed, nice!` : 'Keep going, you have got this')),
      h('div', { class: 'sheet-t' },
        avg == null ? h('p', { class: 'sheet-lead' }, 'Your average appears once you complete your first course.') : null,
        strip));
    // My results per course, laid out like My Courses: the three months as tabs, KUDOG's word on the month, then
    // the month week by week with every course of it (done or not yet), each with its test score and its steps.
    const week = prog?.state?.week || 1;
    const allMods = d.modules.filter((m) => weekOf(m) !== 99).sort((a, b) => weekOf(a) - weekOf(b));
    const extra = ordered.filter((m) => weekOf(m) === 99);
    const cur = phases.find((p) => week >= p.weeks[0] && week <= p.weeks[1]) || phases[0];
    let sel = cur?.n;
    const tabs = h('div', { class: 'mp-tabs', role: 'tablist', 'aria-label': 'The three months' });
    const body = h('div', { class: 'mp-body', 'aria-live': 'polite' });
    const inMonth = (p) => allMods.filter((m) => { const w = weekOf(m); return w >= p.weeks[0] && w <= p.weeks[1]; });
    const recap = (p, ms) => {
      const taken = ms.filter((m) => m.check), ok = taken.filter((m) => m.check.passed), low = taken.filter((m) => !m.check.passed);
      const av = taken.length ? Math.round(taken.reduce((t, m) => t + m.check.pct, 0) / taken.length) : null;
      if (week < p.weeks[0] && !taken.length) return `Month ${p.n} opens in week ${p.weeks[0]}: ${ms.length} course${ms.length > 1 ? 's' : ''} waiting for you. Your scores will land here.`;
      if (!taken.length) return 'No course test taken yet this month. Finish your first course and your score lands right here.';
      const head = `${taken.length} of ${ms.length} course tests taken this month, ${ok.length} passed, ${av}% on average.`;
      if (low.length) return `${head} ${low.length === 1 ? `${low[0].short || low[0].title} needs` : `${low.length} courses need`} a retake to reach ${passPct}%. You can do it!`;
      return taken.length === ms.length ? `${head} A clean month, well done!` : `${head} Keep that pace!`;
    };
    const draw = () => {
      tabs.replaceChildren(...phases.map((p) => {
        const ms = inMonth(p), dn = ms.filter(completed).length;
        return h('button', { type: 'button', role: 'tab', 'aria-selected': String(p.n === sel), class: `mp-tab m${p.n} ${p.n === sel ? 'is-sel' : ''} ${p.n === cur?.n ? 'is-now' : ''}`, on: { click: () => { sel = p.n; draw(); } } },
          h('span', { class: 'mp-tl' }, p.name), h('b', null, `Weeks ${p.weeks[0]} to ${p.weeks[1]}`),
          h('i', { class: 'mo-bar' }, h('i', { style: `--w:${ms.length ? Math.round((dn / ms.length) * 100) : 0}%` })));
      }));
      const p = phases.find((x) => x.n === sel); if (!p) return;
      const ms = inMonth(p);
      body.className = `mp-body m${p.n}`;
      body.replaceChildren(
        h('p', { class: 'kd-note mp-recap' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, recap(p, ms))),
        ...Array.from({ length: p.weeks[1] - p.weeks[0] + 1 }, (_, k) => {
          const w = p.weeks[0] + k, wm = ms.filter((m) => weekOf(m) === w); if (!wm.length) return null;
          const dn = wm.filter(completed).length, state = w === week ? 'now' : w < week ? (dn === wm.length ? 'done' : 'late') : 'next';
          const label = { now: 'You are here', done: 'Done', late: `${wm.length - dn} to finish`, next: w === week + 1 ? 'Next week' : `In ${w - week} weeks` }[state];
          return h('section', { class: `mp-week is-${state}` },
            h('span', { class: 'mp-node', 'aria-hidden': 'true' }, state === 'now' ? 'Now' : state === 'done' ? svg('<svg viewBox="0 0 24 24" width="14" height="14"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>') : String(w)),
            h('div', { class: 'mp-wh' }, h('div', null, h('h3', null, `Week ${w}`), h('span', { class: 'mp-wsub' }, `${dn} of ${wm.length} course${wm.length > 1 ? 's' : ''} complete`)), h('span', { class: `mp-status is-${state}` }, label)),
            h('ol', { class: 'lg-rows' }, wm.map(tile)));
        }).filter(Boolean));
    };
    draw();
    const table = h('section', { class: 'ledger' },
      summary,
      h('section', { class: 'card month-plan plan-weeks lg-card lg-months' },
        h('div', { class: 'sec-head' }, h('h2', null, 'Results course by course'), h('p', { class: 'sub' }, 'Pick a month to see its courses week by week. The figure is your course test, where your first attempt counts. The circles are the steps of the course: a tick when done, a score where there is one.')),
        phases.length ? [tabs, body] : null,
        extra.length ? h('div', { class: 'lg-group m0' }, h('div', { class: 'lg-gh' }, h('h3', null, 'Not in your plan'), h('span', null, 'Optional courses you completed')), h('ol', { class: 'lg-rows' }, extra.map(tile))) : null),
      startingPoint);
    box.replaceChildren(table);
  }).catch((e) => box.replaceChildren(failed(e)));
  return box;
}


/** The module track used across My Results and My Progress: an open circle where you started (or rated yourself),
 *  a dot where you are (or scored), an orange flag at the target, the values under the circle and the dot. */
export function mtrack(from, to, { target = null, fromLabel = null, toLabel = null, tone = null, big = false, tips = {}, band = null } = {}) {
  const X = (v) => (10 + Math.max(0, Math.min(100, v)) * 2.8).toFixed(1);
  // The dot's colour says where you stand (no label needed): green at target, amber close to it, warm orange further.
  const BANDC = { ready: '#4E7A1C', nearly: '#C98A1A', developing: '#D9792E', gap: '#C9603C' };
  const up = to >= from, col = tone || BANDC[band] || (to >= (target ?? 80) ? '#4E7A1C' : to >= from ? '#C46A1C' : '#B3403A');
  const tip = (t) => (t ? ` data-tip="${String(t).replace(/"/g, '&quot;')}"` : '');
  const seg = from != null && to != null && from !== to ? `<line x1="${X(from)}" y1="10" x2="${X(to)}" y2="10" stroke="${up ? '#9CC86A' : '#E7A49E'}" stroke-width="6" stroke-linecap="round"/>` : '';
  const flag = target != null ? `<g class="mt-pt"${tip(tips.target)} transform="translate(${X(target)} 0)"><rect x="-6" y="0" width="16" height="20" fill="transparent"/><line x1="0" y1="2" x2="0" y2="18" stroke="#5A3E26" stroke-width="1.6"/><path d="M0 2h7l-2 2.6 2 2.6H0z" fill="#E8913F"/></g>` : '';
  // Labels: centred under their point; when the two points are close, the left one reads leftwards and the right one
  // rightwards, so they never overlap. Near the ends they turn inwards.
  const near = from != null && to != null && Math.abs(to - from) < 34;
  const lab = (v, t, c, w, side) => {
    if (t == null) return '';
    let anchor = 'middle', x = Number(X(v));
    if (side === 'l') { anchor = 'end'; x -= 8; } else if (side === 'r') { anchor = 'start'; x += 8; }
    if (anchor === 'middle' && x < 40) anchor = 'start'; if (anchor === 'middle' && x > 260) anchor = 'end';
    if (anchor === 'end' && x < 40 && !side) { anchor = 'start'; x = Number(X(v)) - 6; }
    if (anchor === 'start' && x > 262 && !side) { anchor = 'end'; x = Number(X(v)) + 6; }
    return `<text x="${x.toFixed(1)}" y="34" text-anchor="${anchor}" font-family="Nunito, Arial, sans-serif" font-size="12" font-weight="${w}" fill="${c}">${t}</text>`;
  };
  const fs = near ? (from <= to ? 'l' : 'r') : null, ts = near ? (from <= to ? 'r' : 'l') : null;
  return svg(`<svg class="mtk ${big ? 'big' : ''}" viewBox="-20 0 340 40" role="img" aria-label="${fromLabel ?? ''} ${toLabel ?? ''}">
    <line x1="10" y1="10" x2="290" y2="10" stroke="#EFE6DA" stroke-width="6" stroke-linecap="round"/>${seg}${flag}
    ${from != null ? `<g class="mt-pt"${tip(tips.from)}><circle cx="${X(from)}" cy="10" r="11" fill="transparent"/><circle cx="${X(from)}" cy="10" r="6" fill="#fff" stroke="#6B5A4C" stroke-width="2"/></g>` : ''}
    ${to != null ? `<g class="mt-pt"${tip(tips.to)}><circle cx="${X(to)}" cy="10" r="11" fill="transparent"/><circle cx="${X(to)}" cy="10" r="6.5" fill="${col}"/></g>` : ''}
    ${lab(from, fromLabel, '#6E655D', 700, fs)}${lab(to, toLabel, col, 900, ts)}</svg>`);
}

/** Executive summary: the trainee's progress in plain English, written from their own figures. */
function progressSummary(d, figs = null) {
  const sc = d.scenarios, name = (x) => (x.short.endsWith('.') ? x.label : x.short);
  const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  const { start, now, target } = d.overall, dv = now - start, tested = sc.filter((x) => x.tests);
  const reached = sc.filter((x) => x.now >= x.target);
  const gains = tested.filter((x) => x.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 2);
  const pace = d.plan?.pace;
  const tone = !tested.length ? 'start' : dv > 0 && pace !== 'behind' ? 'good' : dv < 0 || pace === 'behind' ? 'warn' : 'flat';
  const verdict = !tested.length ? 'You are at the start: no test has moved your level yet.'
    : dv >= 8 ? (pace === 'behind' ? 'Strong results, but you are behind on your plan.' : 'You are making strong progress.')
    : dv > 0 ? (pace === 'behind' ? 'Steady progress, but you are behind on your plan.' : 'You are making steady progress.')
    : dv === 0 ? 'Your level is holding steady.' : 'Your level has dipped a little since your initial assessment.';
  // Key figures in the colours used across the Academy: readiness blue, gains and targets reached green, drops coral,
  // pace green (on pace) or amber (behind). Written as {colour|text} and turned into coloured spans below.
  const lines = [];
  lines.push(`Your readiness is {b|${now}%}${dv ? `, ${dv > 0 ? `{g|up ${dv} point${dv === 1 ? '' : 's'}}` : `{r|down ${-dv} point${dv === -1 ? '' : 's'}}`} from ${start}% at your initial assessment` : ', the same as at your initial assessment'}${target ? (now >= target ? `, and {g|above your ${target}% target}.` : `. Your target is {n|${target}%}.`) : '.'}`);
  if (tested.length) lines.push(`Tests have moved your level in ${tested.length} of ${sc.length} modules so far${gains.length ? `, with your biggest gains in ${list(gains.map((x) => `{g|${name(x)} +${x.delta}}`))}` : ''}.`);
  else lines.push('Your level starts moving with the Prove it step of your first course.');
  if (reached.length) lines.push(`You have reached your target in {g|${reached.length === sc.length ? 'every module' : `${reached.length} module${reached.length > 1 ? 's' : ''}`}}${reached.length <= 3 && reached.length < sc.length ? `: ${list(reached.map(name))}` : ''}.`);
  if (d.plan) lines.push(`On your plan, you are in week ${d.plan.week} of ${d.plan.weeks} with ${d.plan.done} of ${d.plan.total} steps done, ${pace === 'on' ? '{g|on pace}' : pace === 'close' ? '{a|slightly behind pace}' : '{a|behind pace}: catch up on this week\'s courses first'}.`);
  const rich = (t) => t.split(/(\{[bgran]\|[^}]*\})/).map((x) => { const m = x.match(/^\{([bgran])\|([^}]*)\}$/); return m ? h('b', { class: `ps-${m[1]}` }, m[2]) : x; });
  // One card: KUDOG's summary, then My Readiness and the biggest gain beside it.
  return h('div', { class: `card ps-card ps-${tone} ${figs ? 'with-figs' : ''}` },
    h('div', { class: 'ps-body' },
      h('h2', null, 'Executive summary'),
      h('p', { class: 'ps-verdict' }, verdict),
      h('p', { class: 'ps-text' }, rich(lines.join(' ')))),
    figs);
}

/** My progress: how the tests move each level, against the initial assessment. */
function progressLive() {
  const box = h('div', { class: 'stack lp-live' }, loading('your progress'));
  loadLive().then((d) => {
    const sc = d.scenarios, tested = sc.filter((s) => s.tests);
    const up = [...tested].sort((a, b) => b.delta - a.delta)[0];
    const dOverall = d.overall.now - d.overall.start;
    // As on Home: Starting point, a hand-drawn arrow, Now with the points gained in KUDOG's hand. Then the biggest gain,
    // on the same track as Modules over modules (initial assessment circle, a line to today's dot).
    const gain = up && up.delta > 0 ? up : null;
    const gx = (v) => (8 + v * 1.84).toFixed(1);
    const gTrack = gain ? svg(`<svg class="bg-track" viewBox="0 0 200 40" role="img" aria-label="${gain.short}: ${gain.start}% at your initial assessment, ${gain.now}% now"><line x1="8" y1="9" x2="192" y2="9" stroke="#EFE6DA" stroke-width="6" stroke-linecap="round"/><line x1="${gx(gain.start)}" y1="9" x2="${gx(gain.now)}" y2="9" stroke="#7DB547" stroke-width="6" stroke-linecap="round"/><circle cx="${gx(gain.start)}" cy="9" r="6" fill="#fff" stroke="#6B5A4C" stroke-width="2"/><circle cx="${gx(gain.now)}" cy="9" r="6.5" fill="#4E7A1C"/><text x="${gx(gain.start)}" y="32" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="12" font-weight="700" fill="#8A7A6C">${gain.start}%</text><text x="${gx(gain.now)}" y="32" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="13" font-weight="900" fill="#4E7A1C">${gain.now}%</text></svg>`) : null;
    const head = h('div', { class: 'ps-figs ps-figs2' },
      h('div', { class: 'ps-ready' }, h('span', { class: 'ps-k' }, 'My Readiness'),
        h('div', { class: 'rd-figs' },
          h('div', { class: 'rd-fig' }, h('span', null, 'Starting point'), h('b', null, `${d.overall.start}%`)),
          h('div', { class: 'rd-fig now' }, h('span', null, 'Now'), h('b', null, `${d.overall.now}%`), h('small', { class: dOverall > 0 ? 'up' : dOverall < 0 ? 'down' : '' }, dOverall ? `${signed(dOverall)} points` : 'No change yet')))),
      h('div', { class: 'ps-gain' }, h('span', { class: 'ps-k' }, 'Biggest gain'),
        gain ? [h('div', { class: 'bg-row' }, h('b', { class: 'bg-name' }, gain.short), h('span', { class: 'bg-up' }, `+${gain.delta}`)), gTrack]
          : h('span', { class: 'bg-none' }, 'Your first good test result shows here.')));
    // My modules: one row per module (initial assessment circle, today's dot, target flag), the gain in KUDOG's hand.
    // Clicking a row opens its story right under it: each test that moved it, as a step down a timeline.
    const STEPN = { Walkthrough: 'Decide' };
    const STEPI = { 'Course test': 'check', 'Explain it': 'msg', Decide: 'flag', Walkthrough: 'flag', Practise: 'board', Sandbox: 'board' };
    const BANDN = { ready: 'Target reached, well done!', nearly: 'Nearly there!', developing: 'On its way.', gap: 'Plenty of room to grow, one step at a time.' };
    const byGain = [...sc].sort((a, b) => (b.tests ? 1 : 0) - (a.tests ? 1 : 0) || b.delta - a.delta);
    let openK = (byGain.find((x) => x.history.length) || {}).key || null;
    const list = h('ol', { class: 'mm-rows' });
    const story = (s) => {
      const gap = s.target - s.now;
      return h('div', { class: 'mm-story' },
        h('p', { class: 'kd-note' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null,
          (gap > 0 ? `${gap} point${gap > 1 ? 's' : ''} to your target. ` : 'Target reached! ') + (s.tests ? `${s.tests} test${s.tests > 1 ? 's have' : ' has'} moved it, ${s.delta >= 0 ? 'up' : 'down'} ${Math.abs(s.delta)} in all.` : 'No test has moved it yet: the Prove it step of its course will.'))),
        s.history.length ? h('ol', { class: 'mm-steps' }, [...s.history].reverse().map((x) => {
          const from = x.from ?? s.start, dv = x.v - from, nm = STEPN[x.what] || x.what;
          return h('li', null,
            h('span', { class: 'mm-si', 'aria-hidden': 'true' }, icon(STEPI[nm] || 'check')),
            h('div', { class: 'mm-sh' }, h('b', null, nm), h('span', null, `${new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}${x.score != null ? `, scored ${x.score}%` : ''}`)),
            mtrack(from, x.v, { target: s.target, fromLabel: `${from}%`, toLabel: `${x.v}%`, tips: { from: `Before this test: ${from}%`, to: `After this test: ${x.v}%`, target: `Your target: ${s.target}%` } }),
            h('span', { class: `mm-d ${dv > 0 ? 'up' : dv < 0 ? 'down' : ''}` }, dv ? signed(dv) : '±0'));
        })) : null);
    };
    const draw = () => list.replaceChildren(...byGain.map((s) => {
      const open = s.key === openK, dv = s.delta;
      const row = h('button', { type: 'button', class: 'mm-row', 'aria-expanded': String(open), on: { click: () => { openK = open ? null : s.key; draw(); } } },
        h('div', { class: 'mm-name' }, h('b', null, s.label || s.short)),
        mtrack(s.start, s.now, { target: s.target, band: s.band, fromLabel: `${s.start}%`, toLabel: s.tests ? `${s.now}%` : null, tips: { from: `Where you started: ${s.start}%`, to: `${s.tests ? 'Where you are now' : 'Still where you started'}: ${s.now}%. ${BANDN[s.band] || ''}`, target: `Your target: ${s.target}%` } }),
        s.tests ? h('span', { class: `mm-d ${dv > 0 ? 'up' : dv < 0 ? 'down' : ''}` }, dv ? signed(dv) : '±0') : h('span', { class: 'mm-none' }, 'No test yet'),
        h('span', { class: 'mm-chev', 'aria-hidden': 'true' }, svg('<svg viewBox="0 0 24 24" width="18" height="18"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')));
      return h('li', { class: `mm-li ${open ? 'is-open' : ''} ${s.tests ? '' : 'untested'}` }, row, open ? story(s) : null);
    }));
    draw();
    const chart = h('section', { class: 'card mm-card' },
      h('h2', null, 'My modules since my initial assessment'),
      h('p', { class: 'sub' }, 'Each module from your initial assessment (circle) to now (dot), against your target (flag). Open a module to see each test that moved it.'),
      kudogNote('From where you started to where you are now. Point at any dot and I\'ll tell you more, or open a module to see its story.'),
      list,
      d.feed.length ? null : h('div', { class: 'empty-note row spread' }, h('span', null, h('b', null, 'Nothing has moved yet.'), ' Your level moves after the Prove it step of your first course.'), h('a', { class: 'btn primary sm', href: '#training' }, 'Go to My Courses')));
    box.replaceChildren(progressSummary(d, head), chart);
  }).catch((e) => box.replaceChildren(failed(e)));
  return box;
}

// ---- A small, warm tooltip for the points of the module tracks (hover or tap): names what each point is, so the
// charts need no legend.
let tipEl = null;
const showTip = (t, x, y) => { if (!tipEl) { tipEl = h('div', { class: 'mt-tip', role: 'tooltip' }); document.body.append(tipEl); } tipEl.textContent = t; tipEl.hidden = false; const r = tipEl.getBoundingClientRect(); tipEl.style.left = `${Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2))}px`; tipEl.style.top = `${Math.max(8, y - r.height - 12)}px`; };
const hideTip = () => { if (tipEl) tipEl.hidden = true; };
if (typeof document !== 'undefined') {
  document.addEventListener('pointerover', (e) => { const g = e.target.closest?.('.mtk [data-tip], .acw [data-tip]'); if (!g) return; const r = g.getBoundingClientRect(); showTip(g.dataset.tip, r.left + r.width / 2, r.top); });
  document.addEventListener('pointerout', (e) => { if (e.target.closest?.('.mtk [data-tip], .acw [data-tip]')) hideTip(); });
  // Keyboard: a focused point (or week bar) shows its tip too.
  document.addEventListener('focusin', (e) => { const g = e.target.closest?.('[data-tip]'); if (!g || !g.closest('.mtk, .acw')) return; const r = g.getBoundingClientRect(); showTip(g.dataset.tip, r.left + r.width / 2, r.top); });
  document.addEventListener('focusout', hideTip);
  addEventListener('scroll', hideTip, { passive: true, capture: true });
}
