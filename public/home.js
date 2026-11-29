// Trainee Home: My Quarter's Program (the programme, week by week, course by course), My Readiness (from the starting
// steps), Your readiness (from the starting point, test by test) and Your level (scenario by scenario).
import { h, icon, svg, fmtDate } from './ui.js';
import { small } from './charts.js';

const tick = (s = 14) => svg(`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`);
export const weeksLabel = (p) => (p.weeks[0] === p.weeks[1] ? `Week ${p.weeks[0]}` : `Weeks ${p.weeks[0]} to ${p.weeks[1]}`);
export const mins = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`);
const KIND = { scenario: 'Decide', explain: 'Explain it', survey: 'Survey', lesson: 'Lesson', practice: 'Practice', check: 'Prove it', review: 'Review', baseline: 'Baseline', missed: 'Revisit', teach: 'Teach-back', pair: 'Pairing', one_to_one: 'With your KUDO Trainer', milestone: 'Milestone' };
const KIND_CHIP = { lesson: 'blue', practice: 'amber', check: 'green', review: 'green', scenario: 'grey', explain: 'grey', baseline: 'green' };
const mine = (i) => (i.owner || 'you') === 'you';
const STEP = { lesson: 'Learn', practice: 'Practise', scenario: 'Decide', explain: 'Explain it', check: 'Prove it' };
export const COURSE_KINDS = new Set(['lesson', 'practice', 'scenario', 'explain', 'check']);
/** A week's steps as courses: the steps of one module make one all-in-one course; anything else stands alone. */
function courseGroups(its) {
  const out = [], byMod = new Map();
  for (const it of its) {
    if (it.module && COURSE_KINDS.has(it.kind)) {
      let g = byMod.get(it.module);
      if (!g) { g = { title: it.title.replace(/^(Learn|Practise|Decide|Explain it|Check|Quick check):\s*/, ''), items: [] }; byMod.set(it.module, g); out.push(g); }
      g.items.push(it);
    } else out.push({ title: it.title, items: [it] });
  }
  // A course with a single quick check keeps its own wording ("Quick check: ...").
  for (const g of out) if (g.items.length === 1) g.title = g.items[0].title;
  return out;
}

/** A session with the KUDO Trainer: its short name and icon. */
function event(it, shortOf) {
  if (it.kind === 'milestone') return { label: 'Retest', ic: 'star' };
  if (it.key === 'kickoff') return { label: 'Kick-off', ic: 'flag' };
  if (it.key === 'midpoint') return { label: 'Mid-point review', ic: 'trend' };
  if (it.key === 'mock') return { label: 'Mock client call', ic: 'team' };
  return { label: `Coaching${shortOf(it.scenario) ? `: ${shortOf(it.scenario)}` : ''}`, ic: 'user' };
}

// ------------------------------------------------------------------ Your 12 weeks
// A phase rail on top, then the weeks as a readable list (left) and the selected week's steps (right).
// This week is open by default. On a phone the week opens under its row.
export function weeksCard({ items, week, weeks = 12, phases, levels = [], modules = [], hrefFor = () => null, onStep = () => {}, title = 'Your 12 weeks', pace = null }) {
  const shortOf = (s) => levels.find((l) => l.scenario === s)?.short || null;
  const modTitle = (k) => modules.find((m) => m.key === k)?.title || null;
  const yours = (w) => items.filter((i) => i.week === w && mine(i));
  const jacks = (w) => items.filter((i) => i.week === w && i.owner === 'jack');
  const phaseOf = (w) => phases.find((p) => w >= p.weeks[0] && w <= p.weeks[1]);
  const theme = (w) => {
    const main = yours(w).filter((i) => i.kind !== 'review'), pool = main.length ? main : yours(w);
    const names = [...new Set(pool.map((i) => shortOf(i.scenario) || (i.kind === 'missed' ? 'Questions to review' : i.kind === 'survey' ? 'Your feedback' : i.kind === 'baseline' ? 'Baseline' : modTitle(i.module))).filter(Boolean).map((n) => n.split(':')[0].trim()))];
    if (!names.length) return jacks(w).length ? event(jacks(w)[0], shortOf).label : 'Catch-up week';
    return names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', ');
  };
  const themeFull = (w) => [...new Set(yours(w).filter((i) => i.kind !== 'review').map((i) => shortOf(i.scenario) || modTitle(i.module)).filter(Boolean))].join(', ');
  const stateOf = (w) => {
    const its = yours(w), left = its.filter((i) => !i.done).length;
    if (w === week) return 'now';
    if (w < week) return left ? 'late' : 'done';
    return its.length && !left ? 'done' : 'next';
  };
  const all = items.filter(mine), allDone = all.filter((i) => i.done).length;
  const ph = phaseOf(week) || phases[0];

  let selected = week;
  const rows = new Map();
  const detail = h('div', { class: 'wk-detail', 'aria-live': 'polite' });
  const select = (w, focus = false) => {
    selected = Math.max(1, Math.min(weeks, w));
    for (const [k, b] of rows) { b.classList.toggle('is-sel', k === selected); b.setAttribute('aria-pressed', String(k === selected)); }
    renderDetail();
    if (small()) rows.get(selected).after(detail);
    if (focus) rows.get(selected).focus();
  };

  const renderDetail = () => {
    const w = selected, p = phaseOf(w), st = stateOf(w), its = yours(w), jk = jacks(w);
    const d = its.filter((i) => i.done).length, left = its.filter((i) => !i.done);
    const status = { done: ['green', 'Done'], now: ['amber', 'This week'], late: ['coral', `${left.length} step${left.length > 1 ? 's' : ''} to catch up`], next: ['grey', w === week + 1 ? 'Next week' : `In ${w - week} weeks`] }[st];
    detail.replaceChildren(
      h('div', { class: 'wk-dh' },
        h('div', null, h('div', { class: 'wk-dk' }, `Week ${w}, ${p?.name || ''}`), h('h3', null, theme(w))),
        h('span', { class: `chip ${status[0]}` }, status[1])),
      h('p', { class: 'wk-dm' }, its.length ? `${d} of ${its.length} step${its.length > 1 ? 's' : ''} done${left.length ? `, about ${mins(left.reduce((t, i) => t + (i.minutes || 0), 0))} left` : ''}` : 'No steps of yours this week: time to catch up or get ahead.'),
      jk.length ? h('ul', { class: 'wk-trainer' }, jk.map((it) => { const e = event(it, shortOf); return h('li', { class: it.done ? 'done' : '' },
        h('span', { class: 'wk-ti' }, icon(e.ic)), h('div', null, h('b', null, e.label), h('span', null, it.done ? 'Done' : `With your KUDO Trainer${it.minutes ? `, ${mins(it.minutes)}` : ''}. They book it with you.`))); })) : null,
      its.length ? h('ul', { class: 'wk-steps' }, courseGroups(its).map((g) => {
        // One all-in-one course: its steps in order, one button that opens the next step to take.
        const left = g.items.filter((i) => !i.done), done = !left.length, nextIt = left[0] || g.items[0], href = hrefFor(nextIt);
        const mins2 = g.items.reduce((t, i) => t + (i.minutes || 0), 0);
        return h('li', { class: `wk-course ${done ? 'done' : ''}` },
          h('span', { class: `wk-tk ${done ? 'on' : ''}`, 'aria-label': done ? 'Done' : 'Not done yet' }, done ? tick(12) : null),
          h('div', { class: 'wk-st' },
            h('div', { class: 'wk-stt' }, href ? h('a', { href, on: { click: () => onStep(nextIt) } }, g.title) : g.title),
            h('div', { class: 'wk-stm' },
              g.items.length > 1 ? g.items.map((i) => h('span', { class: `wk-step ${i.done ? 'on' : ''}`, title: i.done ? 'Done' : 'To do' }, i.done ? tick(10) : null, STEP[i.kind] || KIND[i.kind] || 'Step')) : h('span', { class: `chip ${KIND_CHIP[g.items[0].kind] || 'grey'}` }, KIND[g.items[0].kind] || 'Step'),
              h('span', null, mins(mins2)),
              g.items.filter((i) => i.recorded != null).map((i) => h('span', { class: `chip ${i.below ? 'amber' : 'green'}` }, `${STEP[i.kind] || 'Score'} ${i.recorded}%`)))),
          href && !done ? courseBtn(g, { href, onClick: () => onStep(nextIt), strong: st === 'now' || st === 'late' }) : null);
      })) : null,
      h('div', { class: 'wk-nav' },
        h('button', { class: 'btn sm ghost', type: 'button', disabled: w <= 1, on: { click: () => select(w - 1, true) } }, 'Previous week'),
        w !== week ? h('button', { class: 'btn sm ghost', type: 'button', on: { click: () => select(week, true) } }, 'Back to this week') : null,
        h('button', { class: 'btn sm ghost', type: 'button', disabled: w >= weeks, on: { click: () => select(w + 1, true) } }, 'Next week')));
  };

  const board = h('div', { class: 'wk-board' }, phases.map((p) => {
    const its = items.filter((i) => i.phase === p.n && mine(i)), pd = its.filter((i) => i.done).length;
    const pcls = week > p.weeks[1] ? 'past' : week >= p.weeks[0] ? 'now' : 'next';
    return h('div', { class: `wk-group ${pcls}` },
      h('div', { class: 'wk-gh' },
        h('div', { class: 'wk-gh-top' }, h('b', null, p.name), h('span', null, `${pd} of ${its.length}`)),
        h('div', { class: 'wk-ph-bar' }, h('i', { style: `width:${its.length ? Math.round((pd / its.length) * 100) : 0}%` })),
        h('small', null, weeksLabel(p))),
      Array.from({ length: p.weeks[1] - p.weeks[0] + 1 }, (_, k) => {
        const w = p.weeks[0] + k, st = stateOf(w), wi = yours(w), d = wi.filter((i) => i.done).length, left = wi.length - d;
        const evs = jacks(w).map((it) => event(it, shortOf));
        const sub = st === 'now' ? `This week${wi.length ? `, ${d} of ${wi.length} done` : ''}` : st === 'late' ? `${left} to catch up` : st === 'done' ? (wi.length ? 'Done' : 'Nothing planned') : wi.length ? `${wi.length} step${wi.length > 1 ? 's' : ''}${d ? `, ${d} done` : ''}` : 'Buffer week';
        const b = h('button', { type: 'button', class: `wk-row is-${st}`, 'aria-pressed': 'false', on: { click: () => select(w) },
          'aria-label': `Week ${w}: ${themeFull(w) || theme(w)}. ${sub}${evs.length ? `. With your KUDO Trainer: ${evs.map((e) => e.label).join(', ')}` : ''}` },
          h('span', { class: 'wk-n' }, st === 'done' && wi.length ? tick(13) : String(w)),
          h('span', { class: 'wk-main' },
            h('span', { class: 'wk-t', title: themeFull(w) || null }, theme(w)),
            h('span', { class: 'wk-sub' }, sub),
            evs.length ? h('span', { class: 'wk-ev' }, evs.map((e) => h('span', { class: 'wk-tag' }, icon(e.ic), h('span', null, e.label)))) : null));
        rows.set(w, b);
        return b;
      }));
  }));

  const card = h('section', { class: 'card roadmap-card wk' },
    h('div', { class: 'wk-head' },
      h('div', null, h('h2', null, title), h('p', { class: 'sub' }, `Week ${week} of ${weeks}: ${ph?.name || ''}. ${allDone} of ${all.length} steps done.`)),
      pace ? h('span', { class: `chip ${pace[0]}` }, pace[1]) : null),
    board, detail);
  select(week);
  return card;
}

// ------------------------------------------------------------------ Your readiness
/** Readiness across the quarter: a time chart from the starting point (Self Assessment and knowledge test) to today,
 *  the curve passing through each result on its date (only the start and today are marked), the target, and the path from today to the target by the end of the quarter. */
export function readinessCard({ progression = [], start, now, target = null, startedOn = null, weeks = 12, compact = false, cls = '' }) {
  const pts = progression.length ? progression : [{ v: start, what: 'Starting point', changes: [] }];
  const diff = now - start;
  const DAY = 864e5, t0 = new Date(startedOn || pts[0].at || Date.now()).setHours(0, 0, 0, 0), t1 = t0 + weeks * 7 * DAY;
  const today = Math.min(t1, Math.max(t0, Date.now()));
  const W = 300, H = compact ? 180 : 210, P = { l: 8, r: 34, t: 30, b: 24 };
  const goal = target != null && target > 0 ? target : null;
  const vals = [...pts.map((p) => p.v), start, now, goal ?? now];
  const lo = Math.max(0, Math.floor((Math.min(...vals) - 10) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max(...vals) + 6) / 10) * 10);
  const X = (t) => P.l + ((t - t0) / Math.max(DAY, t1 - t0)) * (W - P.l - P.r);
  const Y = (v) => P.t + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - P.t - P.b);
  const xR = W - P.r, yB = H - P.b, xNow = X(today), yNow = Y(now);
  // The points on the curve: the start, each result on its date (never before the start, never after today), today.
  const at = (p, k) => (k === 0 ? t0 : Math.min(today, Math.max(t0, new Date(p.at || t0).getTime())));
  const xy = pts.map((p, k) => [X(at(p, k)), Y(p.v)]);
  xy.push([xNow, yNow]);
  for (let k = 1; k < xy.length; k++) xy[k][0] = Math.max(xy[k][0], xy[k - 1][0] + 1.2); // same day: side by side
  // Results close together (a few pixels apart) merge into the latest one, so the curve stays smooth.
  const smooth = xy.reduce((acc, q, k) => { if (k && k < xy.length - 1 && q[0] - acc.at(-1)[0] < 9 && acc.length > 1) acc[acc.length - 1] = q; else acc.push(q); return acc; }, []);
  if (smooth.length > 2 && smooth.at(-1)[0] - smooth.at(-2)[0] < 9) smooth.splice(-2, 1);
  const curve = monotone(smooth);
  const gid = `rdg${Math.random().toString(36).slice(2, 8)}`;
  // Months along the bottom; percentages on the right.
  const months = []; for (let d = new Date(t0), m = new Date(d.getFullYear(), d.getMonth() + 1, 1); m.getTime() < t1; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) months.push(m.getTime());
  const grid = []; for (let v = lo; v <= hi; v += 10) grid.push(v);
  const mon = (t) => new Date(t).toLocaleDateString('en-GB', { month: 'short' });
  const reached = goal != null && now >= goal;
  const bubbleX = Math.min(xR - 24, Math.max(P.l + 24, xNow)), bubbleY = yNow - 22 < P.t - 10 ? yNow + 22 : yNow - 22;
  const chart = svg(`<svg class="rd-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Readiness over the quarter: ${start}% at the start, ${now}% today${goal != null ? `, target ${goal}%` : ''}, ${pts.length - 1} result${pts.length === 2 ? '' : 's'} so far">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#48A1D8" stop-opacity=".35"/><stop offset="1" stop-color="#48A1D8" stop-opacity=".02"/></linearGradient></defs>
    ${grid.map((v) => `<line x1="${P.l}" x2="${xR}" y1="${Y(v)}" y2="${Y(v)}" class="rd-grid"/><text x="${xR + 7}" y="${Y(v) + 4}" class="rd-ax">${v}%</text>`).join('')}
    <rect x="${xNow}" y="${P.t - 8}" width="${Math.max(0, xR - xNow)}" height="${yB - P.t + 8}" class="rd-future"/>
    ${months.map((m) => `<line x1="${X(m)}" x2="${X(m)}" y1="${yB}" y2="${yB + 4}" class="rd-tick"/><text x="${X(m) + 3}" y="${H - 8}" class="rd-ax">${mon(m)}</text>`).join('')}
    ${!months.length || X(months[0]) - P.l > 28 ? `<text x="${P.l}" y="${H - 8}" class="rd-ax">${mon(t0)}</text>` : ''}
    <line x1="${P.l}" x2="${xR}" y1="${yB}" y2="${yB}" class="rd-base"/>
    ${goal != null ? `<line x1="${P.l}" x2="${xR}" y1="${Y(goal)}" y2="${Y(goal)}" class="rd-target"/><text x="${P.l + 2}" y="${Y(goal) - 5}" class="rd-tlabel">Target ${goal}%</text>` : ''}
    <path d="${curve} L${xNow},${yB} L${xy[0][0]},${yB} Z" fill="url(#${gid})"/>
    ${goal != null && !reached && xNow < xR - 4 ? `<path d="M${xNow},${yNow} C${xNow + (xR - xNow) * 0.5},${yNow} ${xNow + (xR - xNow) * 0.5},${Y(goal)} ${xR},${Y(goal)}" class="rd-path"/><circle cx="${xR}" cy="${Y(goal)}" r="4" class="rd-goal"><title>Target: ${goal}% by the end of the quarter</title></circle>` : ''}
    <line x1="${xNow}" x2="${xNow}" y1="${P.t - 8}" y2="${yB}" class="rd-today"/>
    <path d="${curve}" class="rd-line"/>
    <circle cx="${xy[0][0]}" cy="${xy[0][1]}" r="4" class="rd-pt first"><title>Starting point: ${pts[0].v}%</title></circle>
    <circle cx="${xNow}" cy="${yNow}" r="11" class="rd-halo"/><circle cx="${xNow}" cy="${yNow}" r="5.5" class="rd-pt last"><title>Today: ${now}%</title></circle>
    <g class="rd-bubble" transform="translate(${bubbleX},${bubbleY})"><rect x="-22" y="-12" width="44" height="22" rx="11"/><text x="0" y="4" text-anchor="middle">${now}%</text></g>
    <text x="${Math.min(xR - 2, xNow + 4)}" y="${P.t - 12}" class="rd-ax rd-todayl" text-anchor="${xNow > xR - 40 ? 'end' : 'start'}">Today</text>
  </svg>`);
  const legend = h('div', { class: 'rd-legend', 'aria-hidden': 'true' },
    h('span', null, h('i', { class: 'l-line' }), 'My readiness'),
    goal != null ? h('span', null, h('i', { class: 'l-target' }), 'Target') : null,
    goal != null && !reached ? h('span', null, h('i', { class: 'l-path' }), 'Path to target') : null);
  const recent = pts.slice(1).reverse().slice(0, compact ? 1 : 3);
  return h('section', { class: `card readiness-card ${compact ? 'compact' : ''} ${cls}` },
    h('div', { class: 'rd-head' }, h('div', null, h('h2', null, 'My Readiness'), compact ? null : h('p', { class: 'sub' }, 'The average of your module levels over the quarter. It moves each time a test result changes one.'))),
    h('div', { class: 'rd-figs' },
      h('div', { class: 'rd-fig' }, h('span', null, 'Starting point'), h('b', null, `${start}%`), h('small', null, compact ? 'Self Assessment and test' : 'Self Assessment and knowledge test')),
      h('div', { class: 'rd-fig now' }, h('span', null, 'Now'), h('b', null, `${now}%`), h('small', { class: diff > 0 ? 'up' : diff < 0 ? 'down' : '' }, diff ? `${diff > 0 ? '+' : ''}${diff} points` : 'No change yet'))),
    chart, legend,
    recent.length ? h('ul', { class: 'rd-list' }, recent.map((p) => {
      const prev = pts[pts.indexOf(p) - 1]?.v ?? start, dv = p.v - prev;
      return h('li', null,
        h('div', null, h('b', null, p.moduleTitle || p.what), h('span', null, `${p.moduleTitle ? `${p.what}, ` : ''}${p.at ? fmtDate(p.at) : ''}${p.changes?.length ? `. ${p.changes.map((c) => `${c.short} ${c.from}% to ${c.to}%`).join(', ')}` : ''}`)),
        h('span', { class: `rd-d ${dv > 0 ? 'up' : dv < 0 ? 'down' : ''}` }, dv ? `${dv > 0 ? '+' : ''}${dv}` : '±0'));
    })) : h('p', { class: compact ? 'rd-empty' : 'empty-note' }, 'It starts moving upon your first course\'s completion.'));
}
/** A smooth SVG path through the points that never overshoots them (monotone cubic, Fritsch-Carlson). */
function monotone(p) {
  const n = p.length; if (n < 2) return `M${p[0][0]},${p[0][1]}`;
  const dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < n - 1; i++) { const h3 = dx[i] / 3; d += ` C${p[i][0] + h3},${p[i][1] + t[i] * h3} ${p[i + 1][0] - h3},${p[i + 1][1] - t[i + 1] * h3} ${p[i + 1][0]},${p[i + 1][1]}`; }
  return d;
}

// ------------------------------------------------------------------ Your level, scenario by scenario
const DEPTH = { setup: 'Set up', handover: 'Hand over' };
const LVL_NAME = { external: 'External Meeting Platform' };
export function levelsCard(levels) {
  const rows = [...levels].sort((a, b) => Number(b.focus) - Number(a.focus) || (a.now - a.target) - (b.now - b.target));
  return h('section', { class: 'card levels-card' },
    h('div', { class: 'lvl-head' },
      h('div', null, h('h2', null, "My Knowledge's breakdown"), h('p', { class: 'sub' }, 'Each module: where you started, where you are now and your target. Focus modules come first.')),
      h('div', { class: 'lvl-key', 'aria-hidden': 'true' }, h('span', null, h('i', { class: 'k-start' }), 'Start'), h('span', null, h('i', { class: 'k-tgt' }), 'Target'))),
    h('div', { class: 'lvl-key lvl-cols', 'aria-hidden': 'true' }, [['ready', 'Target reached'], ['nearly', 'Nearly there'], ['developing', 'Developing'], ['gap', 'Far from target']].map(([k, t]) => h('span', null, h('i', { class: `k-b b-${k}` }), t))),
    h('div', { class: 'lvl-grid' }, rows.map((l) => {
      const b = l.band?.key || 'none', dv = l.baseline != null ? l.now - l.baseline : 0;
      return h('div', { class: `lvl-row ${l.focus ? 'focus' : ''}` },
        h('div', { class: 'lvl-top' },
          h('div', { class: 'lvl-name' }, h('b', null, LVL_NAME[l.scenario] || l.short), h('span', null, DEPTH[l.depth] || ''))),
        h('div', { class: `lvl-track b-${b}`, role: 'img', 'aria-label': `${l.label}: ${l.now}% now, started at ${l.baseline}%, target ${l.target}%${l.band?.label ? `, ${l.band.label.toLowerCase()}` : ''}` },
          h('i', { class: 'lvl-fill', style: `width:${l.now}%` }),
          l.baseline != null ? h('i', { class: 'lvl-start', style: `left:${l.baseline}%` }) : null,
          h('i', { class: 'lvl-tgt', style: `left:${l.target}%` })),
        h('div', { class: 'lvl-nums' }, h('b', null, `${l.now}%`), h('span', null, `started at ${l.baseline}%, target ${l.target}%`), dv ? h('span', { class: dv > 0 ? 'up' : 'down' }, `${dv > 0 ? '+' : ''}${dv}`) : null));
    })));
}

// ------------------------------------------------------------------ Months (Home: My Quarter's Program; My courses)
// Three months of four weeks, each with a light colour of its own (sky, sand, mint) so a trainee sees where they are.
const monthOfWeek = (phases, w) => phases.find((p) => w >= p.weeks[0] && w <= p.weeks[1]) || phases.at(-1);
const SHORT_MOD = { foundations: 'Foundations', glossary: 'Glossary', network: 'IT and networks', marketplace: 'Marketplace', ringcentral: 'RingCentral' };
const nameFor = (it, levels, modules) => (SHORT_MOD[it.module] || levels.find((l) => l.scenario === it.scenario)?.short || modules.find((m) => m.key === it.module)?.title || '').split(':')[0].replace(/\.+$/, '').trim();
const joinAnd = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/** In a few words, what a month teaches: its courses (full ones first), then the sessions with the KUDO Trainer. */
export function monthRecap(its, { levels = [], modules = [] } = {}) {
  const mineIts = its.filter(mine);
  const full = [...new Set(mineIts.filter((i) => i.kind === 'lesson').map((i) => nameFor(i, levels, modules)).filter(Boolean))];
  const parts = [];
  if (mineIts.some((i) => i.kind === 'baseline')) parts.push('A short baseline check to start.');
  if (full.length) parts.push(`You learn ${joinAnd(full.length > 3 ? [...full.slice(0, 3), `${full.length - 3} more`] : full)}.`);
  const extra = [mineIts.some((i) => i.kind === 'review') && 'spaced reviews', mineIts.some((i) => /^Quick check/.test(i.title)) && 'quick checks'].filter(Boolean);
  if (extra.length) parts.push(`${full.length ? 'Plus' : 'Mostly'} ${joinAnd(extra)}.`);
  const tr = [...new Set(its.filter((i) => i.owner === 'jack').map((i) => (i.key === 'kickoff' ? 'your kick-off' : i.key === 'midpoint' ? 'a mid-point check-in' : i.key === 'mock' ? 'a mock client call' : i.kind === 'milestone' ? 'the retest' : 'coaching')))];
  if (tr.length) parts.push(`With your KUDO Trainer: ${joinAnd(tr)}.`);
  return parts.join(' ') || 'A lighter month: catch up or get ahead.';
}

/** Home: three month cards. Each opens My courses on that month. */
export function monthsCard({ items, week, phases, levels = [], modules = [], title = "My Quarter's Program", pace = null, onOpen = null, completion = false, ring = true }) {
  const cur = monthOfWeek(phases, week);
  const all = items.filter(mine), allDone = all.filter((i) => i.done).length, allPct = all.length ? Math.round((allDone / all.length) * 100) : 0;
  // Home: the program's completion sits in the same card as the three months it sums up.
  // The completion ring; on Home the status bar above already shows the steps done and the pace (ring: false).
  const done = completion && ring ? h('div', { class: 'mo-done' },
    h('span', { class: 'mo-done-k' }, "My Program's completion"),
    h('div', { class: 'ring big', style: `--p:${allPct}`, role: 'img', 'aria-label': `${allPct}% of your steps done` }, h('b', null, `${allPct}%`)),
    h('div', { class: 'mo-done-n' }, h('b', null, `${allDone} of ${all.length}`), h('span', null, 'steps done')),
    pace ? h('span', { class: `chip ${pace[0]}` }, pace[1]) : null) : null;
  return h('section', { class: `card roadmap-card months ${completion && ring ? 'with-done' : ''}` },
    h('div', { class: 'wk-head' },
      h('div', null, h('h2', null, title), h('p', { class: 'sub' }, completion ? 'Click a month to open it in My Courses, week by week.' : `Week ${week} of 12, ${cur.name}. ${allDone} of ${all.length} steps done.`)),
      pace && !completion ? h('span', { class: `chip ${pace[0]}` }, pace[1]) : null),
    h('div', { class: completion && ring ? 'mo-wrap' : '' }, done, h('div', { class: 'mo-grid' }, phases.map((p) => {
      const its = items.filter((i) => i.week >= p.weeks[0] && i.week <= p.weeks[1]), mi = its.filter(mine), d = mi.filter((i) => i.done).length;
      const pct = mi.length ? Math.round((d / mi.length) * 100) : 0;
      const state = p.n === cur.n ? 'now' : week > p.weeks[1] ? 'past' : 'next';
      const status = state === 'now' ? `You are here: week ${week}` : state === 'past' ? (d === mi.length ? 'Done' : `${mi.length - d} step${mi.length - d > 1 ? 's' : ''} to catch up`) : `Starts week ${p.weeks[0]}`;
      const open = () => { try { sessionStorage.setItem('academy.month', String(p.n)); } catch { /* storage off */ } if (onOpen) onOpen(p.n); else location.hash = '#training'; };
      return h('button', { type: 'button', class: `mo-card m${p.n} is-${state}`, on: { click: open }, 'aria-label': `${p.name}, weeks ${p.weeks[0]} to ${p.weeks[1]}. ${status}. Open in My Courses` },
        h('div', { class: 'mo-top' }, h('span', { class: 'mo-name' }, p.name), h('span', { class: 'mo-weeks' }, `Weeks ${p.weeks[0]} to ${p.weeks[1]}`)),
        h('p', { class: 'mo-recap' }, monthRecap(its, { levels, modules })),
        h('div', { class: 'mo-foot' },
          h('div', { class: 'mo-bar', role: 'img', 'aria-label': `${d} of ${mi.length} steps done` }, h('i', { style: `--w:${pct}%` })),
          h('div', { class: 'mo-meta' }, h('span', { class: `mo-status ${state}` }, status), h('span', null, `${d} of ${mi.length}`)),
          h('span', { class: 'mo-open' }, 'Open the month')));
    }))));
}

/** Home: My Readiness and the scenario levels it averages, in one card. */
export function readinessLevelsCard({ progression, start, now, levels, startedOn, weeks }) {
  const tg = levels?.length ? Math.round(levels.reduce((a, l) => a + (l.target || 0), 0) / levels.length) : null;
  return h('section', { class: 'card rl-card' }, h('div', { class: 'rl-grid' },
    readinessCard({ progression, start, now, target: tg, startedOn, weeks }),
    levelsCard(levels)));
}

/** A course is started once one of its steps is done: its button then reads Continue the course, in the amber "in progress" colour. */
export const isStarted = (its) => its.some((i) => i.done) && its.some((i) => !i.done);
export const courseLabel = (started) => (started ? 'Continue the course' : 'Take the course');
function courseBtn(g, { href, onClick, strong, size = 'sm' }) {
  const started = isStarted(g.items);
  return h('a', { class: `btn ${size} ${started ? 'continue' : strong ? 'primary' : ''}`, href, on: { click: onClick } }, courseLabel(started));
}

/** One week's courses, made for reading at a glance. Each course is one row: where it stands (icon), its name, its steps
 * in order as a small track (done, next, to do, with scores), what is next and roughly how long it takes, and one button. */
const SICON = {
  done: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="11" fill="#2E9E6B"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  started: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#fff" stroke="#E2AE2C" stroke-width="2"/><path d="M12 2a10 10 0 0 1 0 20z" fill="#F8C63F"/></svg>',
  todo: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#fff" stroke="#A9B6C1" stroke-width="2" stroke-dasharray="3 3"/></svg>',
};
const STATE_TXT = { done: 'Done', started: 'In progress', todo: 'Not started' };
export function courseList(its, { hrefFor = () => null, onStep = () => {}, strong = false } = {}) {
  // One main action per week: the course in progress (amber Continue), otherwise the first one to do. The others keep
  // an outline button.
  const groups = courseGroups(its), open = groups.filter((g) => g.items.some((i) => !i.done));
  const lead = open.find((g) => isStarted(g.items)) || open[0];
  return h('ul', { class: 'cl-list' }, groups.map((g) => {
    const left = g.items.filter((i) => !i.done), done = !left.length, nextIt = left[0] || g.items[0], href = hrefFor(nextIt);
    const state = done ? 'done' : isStarted(g.items) ? 'started' : 'todo';
    const isCourse = !!g.items[0].module && COURSE_KINDS.has(g.items[0].kind);
    const minsLeft = left.reduce((t, i) => t + (i.minutes || 0), 0);
    const meta = done ? null : !isCourse ? `About ${mins(minsLeft)}` : `${state === 'started' ? 'Next' : 'Starts with'}: ${STEP[nextIt.kind] || 'Learn'}. About ${mins(minsLeft)}${state === 'started' ? ' left' : ''}`;
    return h('li', { class: `cl-course is-${state}`, 'data-mod': isCourse ? g.items[0].module : null },
      h('span', { class: 'cl-ic', role: 'img', 'aria-label': STATE_TXT[state] }, svg(SICON[state])),
      h('div', { class: 'cl-main' },
        h('div', { class: 'cl-title' }, href ? h('a', { href, on: { click: () => onStep(nextIt) } }, g.title) : g.title, isCourse ? null : h('span', { class: `chip ${KIND_CHIP[g.items[0].kind] || 'grey'}` }, KIND[g.items[0].kind] || 'Step')),
        g.items.length > 1 ? h('ol', { class: 'cl-track', 'aria-label': 'Steps of this course' }, g.items.map((i) => {
          const st = i.done ? 'on' : i === nextIt ? 'next' : '';
          return h('li', { class: `cl-s ${st} ${i.recorded != null ? (i.below ? 'below' : 'pass') : ''}` },
            h('span', { class: 'cl-bar', 'aria-hidden': 'true' }),
            h('span', { class: 'cl-l' }, STEP[i.kind] || KIND[i.kind] || 'Step', i.recorded != null ? h('b', { class: 'cl-sc' }, ` ${i.recorded}%`) : null, h('span', { class: 'sr' }, i.done ? ', done' : i === nextIt ? ', next' : ', to do')));
        })) : null,
        meta ? h('div', { class: 'cl-meta' }, meta) : null),
      h('div', { class: 'cl-act' }, done ? h('span', { class: 'chip green' }, 'Done') : href ? courseBtn(g, { href, onClick: () => onStep(nextIt), strong: strong && g === lead }) : null));
  }));
}

/** My courses: the three months as tabs, and the selected month week by week. */
export function monthPlan({ items, week, phases, levels = [], modules = [], hrefFor = () => null, onStep = () => {} }) {
  const cur = monthOfWeek(phases, week);
  let sel = cur.n, focus = null;
  try {
    const s = Number(sessionStorage.getItem('academy.month')); if (phases.some((p) => p.n === s)) sel = s; sessionStorage.removeItem('academy.month');
    // "Go to course" from My results: open the course's month and point at it.
    focus = sessionStorage.getItem('academy.course'); sessionStorage.removeItem('academy.course');
    const fi = focus && items.filter((i) => i.module === focus && COURSE_KINDS.has(i.kind) && i.week).sort((x, y) => x.week - y.week)[0];
    if (fi) sel = (phases.find((p) => fi.week >= p.weeks[0] && fi.week <= p.weeks[1]) || cur).n; else focus = null;
  } catch { /* storage off */ }
  const body = h('div', { class: 'mp-body', 'aria-live': 'polite' });
  const tabs = h('div', { class: 'mp-tabs', role: 'tablist', 'aria-label': 'The three months' });
  const shortOf = (s) => levels.find((l) => l.scenario === s)?.short || null;
  const draw = () => {
    tabs.replaceChildren(...phases.map((p) => {
      const mi = items.filter((i) => mine(i) && i.week >= p.weeks[0] && i.week <= p.weeks[1]), d = mi.filter((i) => i.done).length;
      return h('button', { type: 'button', role: 'tab', 'aria-selected': String(p.n === sel), class: `mp-tab m${p.n} ${p.n === sel ? 'is-sel' : ''} ${p.n === cur.n ? 'is-now' : ''}`, on: { click: () => { sel = p.n; draw(); } } },
        h('b', null, p.name), h('span', null, `Weeks ${p.weeks[0]} to ${p.weeks[1]}${p.n === cur.n ? ', you are here' : ''}`),
        h('i', { class: 'mo-bar' }, h('i', { style: `--w:${mi.length ? Math.round((d / mi.length) * 100) : 0}%` })));
    }));
    const p = phases.find((x) => x.n === sel), its = items.filter((i) => i.week >= p.weeks[0] && i.week <= p.weeks[1]);
    body.className = `mp-body m${p.n}`;
    body.replaceChildren(
      h('p', { class: 'mp-recap' }, monthRecap(its, { levels, modules })),
      ...Array.from({ length: p.weeks[1] - p.weeks[0] + 1 }, (_, k) => {
        const w = p.weeks[0] + k, wi = its.filter((i) => i.week === w), mi = wi.filter(mine), jk = wi.filter((i) => i.owner === 'jack'), d = mi.filter((i) => i.done).length;
        const state = w === week ? 'now' : w < week ? (d === mi.length ? 'done' : 'late') : 'next';
        const chip = { now: ['amber', 'This week'], done: ['green', 'Done'], late: ['coral', `${mi.length - d} to catch up`], next: ['grey', w === week + 1 ? 'Next week' : `In ${w - week} weeks`] }[state];
        return h('section', { class: `mp-week is-${state}`, 'aria-current': state === 'now' ? 'step' : null },
          h('span', { class: 'mp-node', 'aria-hidden': 'true' }, state === 'now' ? 'Now' : state === 'done' ? svg('<svg viewBox="0 0 24 24" width="14" height="14"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>') : String(w)),
          h('div', { class: 'mp-wh' }, h('div', null, h('h3', null, `Week ${w}`, state === 'now' ? h('span', { class: 'mp-here' }, 'You are here') : null), h('span', { class: 'mp-wsub' }, mi.length ? `${d} of ${mi.length} steps done${d < mi.length ? `, about ${mins(mi.filter((i) => !i.done).reduce((t, i) => t + (i.minutes || 0), 0))} left` : ''}` : 'No steps of yours: catch up or get ahead')), state === 'now' ? null : h('span', { class: `chip ${chip[0]}` }, chip[1])),
          jk.length ? h('ul', { class: 'wk-trainer' }, jk.map((it) => { const e = event(it, shortOf); return h('li', { class: it.done ? 'done' : '' }, h('span', { class: 'wk-ti' }, icon(e.ic)), h('div', null, h('b', null, e.label), h('span', null, it.done ? 'Done' : `With your KUDO Trainer${it.minutes ? `, ${mins(it.minutes)}` : ''}. They book it with you.`))); })) : null,
          mi.length ? courseList(mi, { hrefFor, onStep, strong: state === 'now' || state === 'late' }) : null);
      }));
  };
  draw();
  if (focus) setTimeout(() => { const row = body.querySelector(`[data-mod="${CSS.escape(focus)}"]`); if (!row) return; row.scrollIntoView({ behavior: 'smooth', block: 'center' }); row.classList.add('ct-flash'); setTimeout(() => row.classList.remove('ct-flash'), 3400); }, 350);
  return h('section', { class: 'card month-plan plan-weeks' }, h('div', { class: 'sec-head' }, h('h2', null, "My Quarter's Program, month by month"), h('p', { class: 'muted small' }, 'Pick a month to see it week by week. Each course is all-in-one: learn, practise, decide, explain and check.')), tabs, body);
}
