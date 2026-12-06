// Trainee Home: My Program (the programme, week by week, course by course), My Readiness (from the starting
// steps), Your readiness (from the starting point, test by test) and Your level (scenario by scenario).
import { h, icon, svg, fmtDate } from './ui.js';
import { small } from './charts.js';
import { kudogNote } from './assess-ui.js';
import { kudogFilm, kudogQuips } from './kudog.js';

const tick = (s = 14) => svg(`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`);
export const weeksLabel = (p) => (p.weeks[0] === p.weeks[1] ? `Week ${p.weeks[0]}` : `Weeks ${p.weeks[0]} to ${p.weeks[1]}`);
export const mins = (m) => (m < 60 ? `${m}\u00a0min` : `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${m % 60}` : ''}`);
const KIND = { scenario: 'Decide', explain: 'Explain it', survey: 'Survey', lesson: 'Lesson', practice: 'Practice', check: 'Prove it', review: 'Refresher', baseline: 'Baseline', missed: 'Revisit', teach: 'Teach-back', pair: 'Pairing', one_to_one: 'With your KUDO Trainer', milestone: 'Milestone', about: 'About you' };
const KIND_CHIP = { lesson: 'blue', practice: 'amber', check: 'green', review: 'green', scenario: 'grey', explain: 'grey', baseline: 'green' };
const mine = (i) => (i.owner || 'you') === 'you';
const STEP = { lesson: 'Learn', practice: 'Practice', scenario: 'Decide', explain: 'Explain it', check: 'Prove it' };
export const COURSE_KINDS = new Set(['lesson', 'practice', 'scenario', 'explain', 'check']);
/** A week's steps as courses: the steps of one module make one all-in-one course; anything else stands alone. */
// A refresher keeps a finished course fresh: a light row ("Refresher: RTMP", what it is, 10 min) with a quiet link.
const isQuick = (g) => g.items.length === 1 && g.items[0].kind === 'review';
function quickRow(g, done, href, onStep) {
  const it = g.items[0], name = (it.title || '').replace(/^(Spaced review|Final review|Refresher|Final refresher):\s*/, '');
  const fin = /^Final/.test(it.title || '');
  const what = h('span', { class: 'qr-t' }, h('b', null, `${fin ? 'Final refresher' : 'Refresher'}: ${name}`), h('span', null, done ? (it.recorded != null ? `Done, ${it.recorded}%` : 'Done') : `${it.minutes || 10} min to keep a course you finished fresh: its key points, a client, three questions`));
  return h('li', { class: `lg-row is-quick ${done ? 'is-done' : ''}` }, h('span', { class: 'qr-ic', 'aria-hidden': 'true' }, done ? '✓' : '↻'), what,
    !done && href ? h('a', { class: 'qr-go', href, on: { click: () => onStep(it) } }, 'Start the refresher', h('span', { class: 'sr' }, ` of ${name}`)) : h('span'));
}

function courseGroups(its) {
  const out = [], byMod = new Map();
  for (const it of its) {
    if (it.module && COURSE_KINDS.has(it.kind)) {
      let g = byMod.get(it.module);
      if (!g) { g = { title: it.title.replace(/^(Learn|Practi[cs]e|Decide|Explain it|Prove it|Check|Quick check):\s*/, ''), items: [] }; byMod.set(it.module, g); out.push(g); }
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
  if (it.key === 'mock') return { label: 'Capstone call', ic: 'team' };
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
        if (isQuick(g)) return quickRow(g, done, href, onStep);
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
export function readinessCard({ progression = [], start, now, target = null, startedOn = null, weeks = 12, compact = false, cls = '', linked = 0 }) {
  const pts = progression.length ? progression : [{ v: start, what: 'Starting point', changes: [] }];
  const diff = now - start;
  const recent = pts.slice(1).reverse().slice(0, compact ? 1 : 3);
  return h('section', { class: `card readiness-card ${compact ? 'compact' : ''} ${cls}` },
    h('div', { class: 'rd-head' }, h('div', null, h('h2', null, 'My readiness'), compact ? null : h('p', { class: 'sub' }, `My readiness is the average of your ${linked ? `${linked} ` : ''}course readiness. Starting point: where you began, from your Self Assessment & Knowledge test. Now: where you are today, with the points gained since. What moved it lately: your latest test results and how each one changed a module. On the right, each module in details: the circle is where you started, the bar is where you are now and the flag is your target. It moves each time a test result changes a module.`))),
    h('div', { class: 'rd-figs' },
      h('div', { class: 'rd-fig' }, h('span', null, 'Starting point'), h('b', null, `${start}%`), h('small', null, compact ? 'Self Assessment & test' : ['Self Assessment &', h('br'), 'Knowledge test'])),
      h('div', { class: 'rd-fig now' }, h('span', null, 'Now'), h('b', null, `${now}%`), h('small', { class: diff > 0 ? 'up' : diff < 0 ? 'down' : '' }, diff ? `${diff > 0 ? '+' : ''}${diff} points` : 'No change yet'))),
    // Under the figures: what moved the readiness lately (the target sits in My Readiness in details, as flags).
    recent.length ? h('h3', { class: 'rd-lh' }, 'What moved it lately') : null,
    recent.length ? h('ul', { class: 'rd-list' }, recent.map((p) => {
      const prev = pts[pts.indexOf(p) - 1]?.v ?? start, dv = p.v - prev;
      return h('li', null,
        h('div', null, h('b', null, p.moduleTitle || p.what), h('span', null, `${p.moduleTitle ? `${p.what}, ` : ''}${p.at ? fmtDate(p.at) : ''}${p.changes?.length ? `. ${p.changes.map((c) => `${c.short} ${c.from}% to ${c.to}%`).join(', ')}` : ''}`)),
        h('span', { class: `rd-d ${dv > 0 ? 'up' : dv < 0 ? 'down' : ''}` }, dv ? `${dv > 0 ? '+' : ''}${dv}` : '±0'));
    })) : h('p', { class: compact ? 'rd-empty' : 'empty-note' }, 'It starts moving upon your first course\'s completion.'));
}

// ------------------------------------------------------------------ Your level, scenario by scenario
const LVL_NAME = { external: 'Google Meet and Webex' };
export function levelsCard(levels) {
  const rows = [...levels].sort((a, b) => Number(b.focus) - Number(a.focus) || (a.now - a.target) - (b.now - b.target));
  return h('section', { class: 'card levels-card' },
    h('div', { class: 'lvl-head' },
      // The detail opens with a handwritten heading; on Home an arrow drawn from the Now figure lands on it.
      h('div', { class: 'lv-hand-wrap' },
        svg('<svg class="lv-arrow" viewBox="0 0 60 96" preserveAspectRatio="none" aria-hidden="true"><path d="M11 71c1.6-3.4 4.1-7.6 5.3-12.9 1.5-6.4.2-11.8 1.9-18.1 1.3-5 3.4-10.3 7.7-14.3 4.6-4.2 10.7-6.3 16.6-7.3 3.7-.6 7.2-.6 10.4-.1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="M46.2 11.6c2.4 1 4.6 2.6 7.2 4.4M53.4 16.1c-2.9.9-5.1 2.6-7.7 4.9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>'),
        h('h2', { class: 'lv-hand', 'aria-label': `My readiness in detail: the average of my ${levels.length} courses` }, `the average of my ${levels.length} courses, in detail`),
        h('p', { class: 'sub' }, 'Your readiness now, course by course: it\'s the average of these courses. On each bar, the circle is where you started, the bar is where you are now and the flag is your target. Focus courses come first.'))),
    // No colour legend: the bar's colour follows how close the module is to its target (lime reached, blue close, tan on the way, rose far).
    h('div', { class: 'lvl-grid' }, rows.map((l) => {
      const b = l.band?.key || 'none', dv = l.baseline != null ? l.now - l.baseline : 0;
      return h('div', { class: `lvl-row ${l.focus ? 'focus' : ''}` },
        // One line: the module, its level now and how much it has moved; the bar below shows start, now and target.
        h('div', { class: 'lvl-top' },
          h('b', { class: 'lvl-name' }, LVL_NAME[l.scenario] || l.short),
          h('span', { class: 'lvl-nums' }, h('b', null, `${l.now}%`), dv ? h('span', { class: dv > 0 ? 'up' : 'down' }, `${dv > 0 ? '+' : ''}${dv}`) : null)),
        h('div', { class: `lvl-track b-${b}`, role: 'img', 'aria-label': `${l.label}: ${l.now}% now, started at ${l.baseline}%, target ${l.target}%${l.band?.label ? `, ${l.band.label.toLowerCase()}` : ''}` },
          h('i', { class: 'lvl-fill', style: `width:${l.now}%` }),
          l.baseline != null ? h('i', { class: 'lvl-start', style: `left:${l.baseline}%` }) : null,
          h('i', { class: 'lvl-tgt', style: `left:${l.target}%` })));
    })));
}

// ------------------------------------------------------------------ Months (Home: My Program; My courses)
// Three months of four weeks, each with a light colour of its own (sky, sand, mint) so a trainee sees where they are.
const monthOfWeek = (phases, w) => phases.find((p) => w >= p.weeks[0] && w <= p.weeks[1]) || phases.at(-1);
const SHORT_MOD = { foundations: 'Foundations', glossary: 'Glossary', network: 'IT and networks', marketplace: 'Marketplace', ringcentral: 'RingCentral' };
const nameFor = (it, levels, modules) => (SHORT_MOD[it.module] || levels.find((l) => l.scenario === it.scenario)?.short || modules.find((m) => m.key === it.module)?.title || '').split(':')[0].replace(/\.+$/, '').trim();
const joinAnd = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/** In a few words, what a month teaches: its courses (full ones first), then the sessions with the KUDO Trainer. */
// What each module teaches, as a short action, for the month cards (the five topics now sit inside these modules).
const MOD_ABOUT = {
  clientsession: 'run a client session that ends with a real next step', security: 'answer the security, privacy and compliance questions of IT teams',
  essentials: 'say what KUDO does and who is who in a meeting', field: 'recognize what clients run into most',
  platform: 'run a meeting on the KUDO platform', ai: 'get the best from AI Translation', hi: 'book interpreters through Marketplace',
  teams: 'add KUDO to Microsoft Teams', zoom: 'bring the KUDO bot into Zoom', external: 'take the KUDO bot to Google Meet and Webex',
  onsite: 'serve a room through the Mobile Link', meetnow: 'translate on the go with Meet Now', widget: 'embed the Widget on event platforms',
  hybrid: 'connect a venue\'s sound system', rtmp: 'stream each language live', hls: 'broadcast to a client\'s web page',
};
/** A month told as the next chapter of the Program: what you will learn to do, in the order of its weeks. */
export function monthRecap(its, { levels = [], modules = [], n = 1, last = 3 } = {}) {
  const lessons = its.filter((i) => mine(i) && i.kind === 'lesson').sort((a, b) => a.week - b.week);
  const about = [...new Set(lessons.map((i) => MOD_ABOUT[i.module] || nameFor(i, levels, modules)).filter(Boolean))];
  if (!about.length) return its.some((i) => i.kind === 'milestone') ? 'To finish, your final refreshers and the Final knowledge test.' : 'A lighter month: catch up or get ahead.';
  const [first, ...rest] = about;
  const then = rest.length ? `, then how to ${joinAnd(rest)}` : '';
  if (n <= 1 || last === 1) return `You start with the essentials: you will learn how to ${first}${then}.`;
  if (n >= last) return `To finish, you will learn how to ${first}${then}, before your capstone call and the Final knowledge test.`;
  return `Building on that, you will learn how to ${first}${then}.`;
}

/** Home: three month cards. Each opens My courses on that month. */
export function monthsCard({ items, week, phases, levels = [], modules = [], title = "My Program", pace = null, onOpen = null, completion = false, ring = true }) {
  const cur = monthOfWeek(phases, week);
  const all = items.filter(mine), allDone = all.filter((i) => i.done).length, allPct = all.length ? Math.round((allDone / all.length) * 100) : 0;
  // Home: the Program's completion sits in the same card as the three months it sums up.
  // The completion ring; on Home the status bar above already shows the steps done and the pace (ring: false).
  const done = completion && ring ? h('div', { class: 'mo-done' },
    h('span', { class: 'mo-done-k' }, "My Program's completion"),
    h('div', { class: 'ring big', style: `--p:${allPct}`, role: 'img', 'aria-label': `${allPct}% of your steps done` }, h('b', null, `${allPct}%`)),
    h('div', { class: 'mo-done-n' }, h('b', null, `${allDone} of ${all.length}`), h('span', null, 'steps done')),
    pace ? h('span', { class: `chip ${pace[0]}` }, pace[1]) : null) : null;
  return h('section', { class: `card roadmap-card months ${completion && ring ? 'with-done' : ''}` },
    h('div', { class: 'wk-head' },
      h('div', null, h('h2', null, title), h('p', { class: 'sub' }, completion ? 'Your tailored program, designed by your KUDO Trainer based on your initial assessment. Click a month to open it in My Courses, week by week.' : `Week ${week} of 12, ${cur.name}. ${allDone} of ${all.length} steps done.`)),
      pace && !completion ? h('span', { class: `chip ${pace[0]}` }, pace[1]) : null),
    h('div', { class: completion && ring ? 'mo-wrap' : '' }, done, h('div', { class: 'mo-grid' }, phases.map((p) => {
      const its = items.filter((i) => i.week >= p.weeks[0] && i.week <= p.weeks[1]), mi = its.filter(mine), d = mi.filter((i) => i.done).length;
      const pct = mi.length ? Math.round((d / mi.length) * 100) : 0;
      const state = p.n === cur.n ? 'now' : week > p.weeks[1] ? 'past' : 'next';
      const status = state === 'now' ? `You're here: week ${week}` : state === 'past' ? (d === mi.length ? 'Done' : `${mi.length - d} step${mi.length - d > 1 ? 's' : ''} to catch up`) : `Starts week ${p.weeks[0]}`;
      const open = () => { try { sessionStorage.setItem('academy.month', String(p.n)); } catch { /* storage off */ } if (onOpen) onOpen(p.n); else location.hash = '#training'; };
      return h('button', { type: 'button', class: `mo-card m${p.n} is-${state}`, on: { click: open }, 'aria-label': `${p.name}, weeks ${p.weeks[0]} to ${p.weeks[1]}. ${status}. Open in My Courses` },
        // Like the status bar above: a small label, then the figure in bold.
        h('div', { class: 'mo-top' }, h('span', { class: 'mo-name' }, p.name), h('b', { class: 'mo-weeks' }, `Weeks ${p.weeks[0]} to ${p.weeks[1]}`)),
        h('p', { class: 'mo-recap' }, monthRecap(its, { levels, modules, n: p.n, last: phases.length })),
        h('div', { class: 'mo-foot' },
          h('div', { class: 'mo-bar', role: 'img', 'aria-label': `${d} of ${mi.length} steps done` }, h('i', { style: `--w:${pct}%` })),
          h('div', { class: 'mo-meta' }, h('span', { class: `mo-status ${state}` }, status), h('span', null, `${d} of ${mi.length} steps`)),
          h('span', { class: 'mo-open' }, 'Open the month')));
    }))));
}

/** Home: My Readiness and the scenario levels it averages, in one card. */
export function readinessLevelsCard({ progression, start, now, levels, startedOn, weeks }) {
  const tg = levels?.length ? Math.round(levels.reduce((a, l) => a + (l.target || 0), 0) / levels.length) : null;
  const card = h('section', { class: 'card rl-card' }, h('div', { class: 'rl-grid' },
    readinessCard({ progression, start, now, target: tg, startedOn, weeks, linked: levels?.length || 0 }),
    levelsCard(levels)));
  // The hand-drawn arrow runs from just past the Now figure to the detail's heading, wherever the figure sits:
  // measured on every resize, the arrow is stretched sideways to span that distance (its stroke keeps its width).
  const fit = () => {
    // The small arrow sits halfway between the two scores, at the height of their figures.
    const f0 = card.querySelector('.rd-fig:first-child'), b0 = f0?.querySelector('b'), b1 = card.querySelector('.rd-fig.now b');
    if (f0 && b0 && b1 && b0.getClientRects().length) {
      const r0 = b0.getBoundingClientRect(), r1 = b1.getBoundingClientRect(), rf = f0.getBoundingClientRect();
      f0.style.setProperty('--rd-ax', `${(r0.right + r1.left) / 2 - rf.left - 17}px`);
      f0.style.setProperty('--rd-ay', `${(r0.top + r0.bottom) / 2 - rf.top - 8}px`);
    }
    const fig = b1, det = card.querySelector('.levels-card'), arr = card.querySelector('.lv-arrow');
    if (!fig || !det || !arr || !arr.getClientRects().length) return;
    const dx = det.getBoundingClientRect().left - fig.getBoundingClientRect().right;
    const W = Math.max(40, ((dx + 12) * 60) / 42);
    arr.style.width = `${W}px`; arr.style.left = `${18 - (53 / 60) * W}px`;
  };
  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(card);
  return card;
}

/** A course is started once one of its steps is done: its button then reads Continue the course, in the amber "in progress" colour. */
export const isStarted = (its) => its.some((i) => i.done) && its.some((i) => !i.done);
export const courseLabel = (started) => (started ? 'Continue the course' : 'Take the course');
// A finished course: one quiet way back in to practice it again (the course page then shows a recap card per step).
// Other finished items just say Done.
function againBtn(isCourse, href) {
  if (!isCourse || !href) return h('span', { class: 'cl-done' }, 'Done');
  return h('a', { class: 'btn sm again', href, on: { click: () => { try { sessionStorage.removeItem('academy.focusStep'); } catch { /* not kept */ } } } }, 'Practice it again');
}
function courseBtn(g, { href, onClick, strong, size = 'sm' }) {
  const started = isStarted(g.items);
  return h('a', { class: `btn ${size} ${started ? 'continue' : strong ? 'primary' : ''}`, href, on: { click: onClick } }, courseLabel(started));
}

/** One week's courses, made for reading at a glance. Each course is one row: where it stands (icon), its name, its steps
 * in order as a small track (done, next, to do, with scores), what is next and roughly how long it takes, and one button. */
const SICON = {
  done: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="11" fill="var(--band-ready,#2E9E6B)"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  started: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#fff" stroke="var(--started-ring,var(--band-developing,#E2AE2C))" stroke-width="2"/><path d="M12 2a10 10 0 0 1 0 20z" fill="var(--started-fill,var(--band-developing-2,#F8C63F))"/></svg>',
  todo: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#fff" stroke="var(--band-todo,#A9B6C1)" stroke-width="2" stroke-dasharray="3 3"/></svg>',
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
      h('div', { class: 'cl-act' }, done ? againBtn(isCourse, href) : href ? courseBtn(g, { href, onClick: () => onStep(nextIt), strong: strong && g === lead }) : null));
  }));
}

/** A week's courses in My Courses, laid out like My Results per course so the two pages read the same way: the
 *  figure on the left (the course test score once taken, otherwise the steps done), the course and what is next, the
 *  steps as keys (a tick when done, the score when there is one, the next step outlined), and one button. */
const KEY_STEPS = [['lesson', 'Learn'], ['practice', 'Practice'], ['scenario', 'Decide'], ['explain', 'Explain it'], ['check', 'Prove it']];
export function planRows(its, { hrefFor = () => null, onStep = () => {}, strong = false } = {}) {
  const groups = courseGroups(its), open = groups.filter((g) => g.items.some((i) => !i.done));
  const lead = open.find((g) => isStarted(g.items)) || open[0];
  return h('ul', { class: 'lg-rows pl-rows' }, groups.map((g) => {
    const left = g.items.filter((i) => !i.done), done = !left.length, nextIt = left[0] || g.items[0], href = hrefFor(nextIt);
    if (isQuick(g)) return quickRow(g, done, href, onStep);
    const isCourse = !!g.items[0].module && COURSE_KINDS.has(g.items[0].kind);
    const started = isStarted(g.items), minsLeft = left.reduce((t, i) => t + (i.minutes || 0), 0);
    const test = g.items.find((i) => i.kind === 'check' || i.kind === 'review');
    const sc = test?.recorded ?? null, tone = sc == null ? 'todo' : test.below ? 'below' : 'pass';
    const nDone = g.items.filter((i) => i.done).length;
    const fig = sc != null ? h('div', { class: 'lg-score' }, h('b', null, `${sc}`, h('small', null, '%')), h('span', null, isCourse ? 'Course test' : 'Score'))
      : h('div', { class: 'lg-score' }, h('b', null, `${nDone}`, h('small', null, `/${g.items.length}`)), h('span', null, g.items.length > 1 ? 'Steps done' : (KIND[g.items[0].kind] || 'Step')));
    const meta = done ? (isCourse ? 'Course complete' : 'Done') : isCourse ? `${started ? 'Next' : 'Starts with'}: ${STEP[nextIt.kind] || 'Learn'}. About ${mins(minsLeft)}${started ? ' left' : ''}` : `About ${mins(minsLeft)}`;
    const keys = isCourse ? h('ol', { class: 'keys', 'aria-label': 'Steps of this course' }, KEY_STEPS.map(([k, l]) => {
      const it = g.items.find((i) => i.kind === k);
      if (!it) return h('li', { class: 'key none', 'aria-hidden': 'true' });
      const v = it.recorded, cls = v != null ? (it.below ? 'below' : 'pass') : it.done ? 'pass k-done' : it === nextIt ? 'next' : 'off';
      return h('li', { class: `key ${cls}` }, h('span', { class: 'key-l' }, l), h('span', { class: 'key-cap' }, v != null ? `${v}` : it.done ? 'Done' : '–'));
    })) : h('span', { class: 'pl-nokeys' });
    return h('li', { class: `lg-row ${tone} is-${done ? 'done' : started ? 'started' : 'todo'}`, 'data-mod': isCourse ? g.items[0].module : null },
      fig,
      h('div', { class: 'lg-t' }, href ? h('a', { href, on: { click: () => onStep(nextIt) } }, h('b', null, g.title)) : h('b', null, g.title),
        h('span', { class: `lg-meta ${started && !done ? 'is-next' : ''}` }, meta)),
      keys,
      done ? againBtn(isCourse, href) : href ? courseBtn(g, { href, onClick: () => onStep(nextIt), strong: strong && g === lead }) : h('span'));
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
        // Like the month cards on Home: a small label, the weeks in bold, the bar.
        h('span', { class: 'mp-tl' }, p.name), h('b', null, `Weeks ${p.weeks[0]} to ${p.weeks[1]}`),
        h('i', { class: 'mo-bar' }, h('i', { style: `--w:${mi.length ? Math.round((d / mi.length) * 100) : 0}%` })));
    }));
    const p = phases.find((x) => x.n === sel), its = items.filter((i) => i.week >= p.weeks[0] && i.week <= p.weeks[1]);
    body.className = `mp-body m${p.n}`;
    body.replaceChildren(
      // KUDOG tells the month, in his handwriting.
      h('p', { class: 'kd-note mp-recap' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, monthRecap(its, { levels, modules, n: p.n, last: phases.length }))),
      ...Array.from({ length: p.weeks[1] - p.weeks[0] + 1 }, (_, k) => {
        const w = p.weeks[0] + k, wi = its.filter((i) => i.week === w), mi = wi.filter(mine), jk = wi.filter((i) => i.owner === 'jack'), d = mi.filter((i) => i.done).length;
        const state = w === week ? 'now' : w < week ? (d === mi.length ? 'done' : 'late') : 'next';
        const chip = { now: ['amber', 'This week'], done: ['green', 'Done'], late: ['coral', `${mi.length - d} to catch up`], next: ['grey', w === week + 1 ? 'Next week' : `In ${w - week} weeks`] }[state];
        return h('section', { class: `mp-week is-${state}`, 'aria-current': state === 'now' ? 'step' : null },
          h('span', { class: 'mp-node', 'aria-hidden': 'true' }, state === 'now' ? 'Now' : state === 'done' ? svg('<svg viewBox="0 0 24 24" width="14" height="14"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>') : String(w)),
          h('div', { class: 'mp-wh' }, h('div', null, h('h3', null, `Week ${w}`), h('span', { class: 'mp-wsub' }, mi.length ? `${d} of ${mi.length} steps done${d < mi.length ? `, about ${mins(mi.filter((i) => !i.done).reduce((t, i) => t + (i.minutes || 0), 0))} left` : ''}` : 'No steps of yours: catch up or get ahead')), h('span', { class: `mp-status is-${state}` }, state === 'now' ? 'You\'re here' : chip[1])),
          // Sessions with the KUDO Trainer: the same rows as the courses, the figure replaced by their icon.
          jk.length ? h('ul', { class: 'lg-rows pl-rows wk-trainer-rows' }, jk.map((it) => { const e = event(it, shortOf); return h('li', { class: `lg-row trainer is-${it.done ? 'done' : 'todo'}` },
            h('div', { class: 'lg-score lg-ic' }, h('span', { class: 'wk-ti' }, icon(e.ic)), h('span', null, 'Session')),
            h('div', { class: 'lg-t' }, h('b', null, e.label), h('span', { class: 'lg-meta' }, it.done ? 'Done with your KUDO Trainer' : `With your KUDO Trainer${it.minutes ? `, ${mins(it.minutes)}` : ''}. They book it with you.`)),
            h('span', { class: 'pl-nokeys' }),
            it.done ? h('span', { class: 'cl-done' }, 'Done') : h('span', { class: 'cl-booked' }, 'Booked for you')); })) : null,
          mi.length ? planRows(mi, { hrefFor, onStep, strong: state === 'now' || state === 'late' }) : null);
      }));
  };
  draw();
  if (focus) setTimeout(() => { const row = body.querySelector(`[data-mod="${CSS.escape(focus)}"]`); if (!row) return; row.scrollIntoView({ behavior: 'smooth', block: 'center' }); row.classList.add('ct-flash'); setTimeout(() => row.classList.remove('ct-flash'), 3400); }, 350);
  // Month 0 and the other tracks have one block of weeks: no month tabs, a title that says what it is.
  if (phases.length === 1) return h('section', { class: 'card month-plan plan-weeks one-phase' }, h('div', { class: 'sec-head' }, h('h2', null, phases[0].n === 0 ? 'My Month 0' : 'My plan'), h('p', { class: 'sub' }, phases[0].aim || 'Week by week, one course at a time.')), body);
  return h('section', { class: 'card month-plan plan-weeks' }, h('div', { class: 'sec-head' }, h('h2', null, 'My Program'), h('p', { class: 'sub' }, 'Pick a month to see it week by week. Each course is all-in-one: learn, practice, decide, explain and prove.')), tabs, body);
}

/** Home: this week only. The week's steps (and anything left from earlier weeks), the KUDO Trainer\'s session if one is
 *  planned, and a way to the whole Program. */
export function thisWeekCard({ items, week, weeks = 12, hrefFor = () => null, onStep = () => {} }) {
  const late = items.filter((i) => mine(i) && !i.done && i.week && i.week < week);
  const now = items.filter((i) => mine(i) && i.week === week);
  const trainer = items.filter((i) => !mine(i) && i.week === week);
  const left = now.filter((i) => !i.done), minsLeft = left.reduce((t, i) => t + (i.minutes || 0), 0);
  // KUDOG's line carries no number (the time left sits next to the week, in plain type).
  const note = !now.length && !late.length ? 'A lighter week: nothing planned. Catch your breath or get ahead in My Courses.'
    : !left.length && !late.length ? 'Everything for this week is done. Good dog! I mean, good job.'
      : late.length ? "Let's start with what is left from earlier, then this week's courses."
        : 'At your own pace, one course at a time. I\'m right here.';
  const total = minsLeft + late.reduce((t, i) => t + (i.minutes || 0), 0);
  return h('section', { class: 'card tw-card' },
    h('div', { class: 'tw-head' }, h('div', { class: 'tw-tt' }, h('h2', null, 'This week\'s courses'), h('span', { class: 'tw-wk' }, `Week ${week} of ${weeks}${total ? `, about ${mins(total)} of work` : ''}`)),
      h('a', { class: 'tw-all', href: '#training' }, 'Your whole Program')),
    kudogNote(note),
    // The same rows as My Courses (month-plan styles them), so a course looks the same on both pages.
    late.length ? h('div', { class: 'tw-sec month-plan' }, h('h3', null, 'Left from earlier weeks'), planRows(late, { hrefFor, onStep, strong: true })) : null,
    now.length ? h('div', { class: 'tw-sec month-plan' }, late.length ? h('h3', null, 'Planned this week') : null, planRows(now, { hrefFor, onStep, strong: !late.length })) : null,
    trainer.length ? h('ul', { class: 'tw-trainer' }, trainer.map((it) => h('li', null, h('b', null, it.title), h('span', null, it.done ? 'Done' : (/KUDO Trainer/.test(it.title) ? 'They book the time with you.' : 'With your KUDO Trainer, who books the time with you.'))))) : null);
}

/** Home: My Readiness as one figure, pointing to My Progress for the detail. */
export function readinessGlance({ start, now, levels = [] }) {
  const tg = levels.length ? Math.round(levels.reduce((t, l) => t + (l.target || 0), 0) / levels.length) : null;
  const gain = start != null && now != null ? Math.round(now - start) : null;
  return h('a', { class: 'card rg-card', href: '#progress' },
    h('div', { class: 'rg-fig' }, h('span', { class: 'rg-k' }, 'My readiness'), h('b', null, now != null ? `${Math.round(now)}%` : '–')),
    h('div', { class: 'rg-t' }, gain != null ? h('span', { class: 'rg-gain' }, `${gain >= 0 ? '+' : ''}${gain} points since your initial assessment`) : null,
      tg != null ? h('span', null, `Your target: ${tg}%`) : null),
    h('span', { class: 'rg-go' }, 'See My Progress'));
}

/** Home: KUDOG's recap of last week (Monday to Sunday), shown until it is put away; a new one comes each week.
 *  Figures in plain type; KUDOG's line in his hand carries no number. Loads by itself and stays empty when last week
 *  had nothing to tell. */
export function weekRecapCard(api) {
  const box = h('div', { class: 'wr-slot' });
  const monday = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const thisMon = monday(Date.now()), lastMon = new Date(thisMon.getTime() - 7 * 864e5);
  const key = `academy.weekRecap.${lastMon.toISOString().slice(0, 10)}`;
  try { if (localStorage.getItem(key)) return box; } catch { /* storage off: show it */ }
  api('GET', '/api/me/activity', undefined, { background: true }).then((d) => {
    const inLast = (e) => { const t = new Date(e.at); return t >= lastMon && t < thisMon; };
    const ev = (d.events || []).filter(inLast);
    const steps = ev.filter((e) => e.type === 'step').length;
    const tests = ev.filter((e) => e.type === 'test' && e.score != null);
    const cards = ev.filter((e) => e.type === 'card').length;
    const runs = ev.filter((e) => e.type === 'sandbox').length;
    const minutes = (d.visits || []).filter((v) => { const t = new Date(v.start); return t >= lastMon && t < thisMon; }).reduce((t, v) => t + (v.minutes || 0), 0);
    if (!steps && !tests.length && !cards && !runs) return; // nothing to recap: no card, no guilt
    const avg = tests.length ? Math.round(tests.reduce((t, e) => t + Number(e.score), 0) / tests.length) : null;
    const line = cards ? 'A new card in your collection, too. Proud of you!' : tests.length ? 'Tests done and dusted. Here is your week, in short.' : 'Steady work last week. Here is what you did.';
    const fig = (n, l) => h('div', { class: 'wr-fig' }, h('b', null, n), h('span', null, l));
    const close = h('button', { type: 'button', class: 'wr-x', 'aria-label': 'Put last week\'s recap away', on: { click: () => { try { localStorage.setItem(key, '1'); } catch { /* ignore */ } card.remove(); } } }, '×');
    const card = h('section', { class: 'card wr-card', 'aria-label': 'Last week, with KUDOG' },
      h('div', { class: 'wr-head' }, h('div', { class: 'wr-tt' }, h('h2', null, 'Last week\'s recap'),
        h('span', { class: 'wr-when' }, `${lastMon.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })} to ${new Date(thisMon.getTime() - 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`)), close),
      kudogNote(line),
      h('div', { class: 'wr-figs' },
        steps ? fig(String(steps), steps === 1 ? 'course step done' : 'course steps done') : null,
        tests.length ? fig(`${avg}%`, tests.length === 1 ? 'on your test' : `average on ${tests.length} tests`) : null,
        runs ? fig(String(runs), runs === 1 ? 'sandbox exercise' : 'sandbox exercises') : null,
        cards ? fig(String(cards), cards === 1 ? 'card earned' : 'cards earned') : null,
        minutes ? fig(mins(minutes), 'in the Academy') : null));
    box.replaceChildren(card);
  }).catch(() => { /* the recap is a bonus: stay quiet */ });
  return box;
}

/** Home: KUDOG welcomes you, sitting next to his words, above four doors into the Academy. Pointing at (or tabbing to)
 *  a door makes him say, in his hand, what is behind it. The status bar under this header carries the next step. */
const DOORS = [
  ['training', 'plan', 'My Courses', 'Want to see your course for this week, or your entire training program?'],
  ['results', 'chart', 'My Results', 'Every test you have taken, course by course, and how it went.'],
  ['progress', 'trend', 'My Progress', 'How far you have come since your initial assessment, course by course.'],
  ['challenge', 'cup', 'My Weekly Challenge', 'A weekly competition open to all trainees: test your knowledge against the others. Win a week and your name goes up on my kennel!'],
];
export function homeHub({ name, firstVisit = false, readOnly = false, st = null, api = null }) {
  const hello = `${firstVisit ? 'Welcome' : 'Welcome back'}${name ? `, ${name}` : ''}!`;
  // His welcome invites you to the cards: hover (or tab) on devices with a pointer, tap on touch screens.
  const canHover = typeof matchMedia === 'function' && matchMedia('(any-hover: hover), (min-width: 900px)').matches;
  const idle = canHover ? `${firstVisit ? 'I am KUDOG, your coach. ' : ''}Hover over a card below and I'll tell you what you will find inside.`
    : `${firstVisit ? 'I am KUDOG, your coach. ' : ''}Tap a card below to open it. Each one is a part of your Academy.`;
  // Pet him and he winks; five pets in a row and he celebrates with a delighted "oh!" (as in the chat panel).
  let pets = [];
  // A pet: he winks, then says his next thing (the first is the Woof trick in five languages). Five quick pets: he's delighted.
  const onPet = () => { const now = Date.now(); pets = [...pets.filter((x) => now - x < 4000), now]; if (pets.length >= 5) { pets = []; dog.mood('excited'); } else if (!quips.busy()) quips.next({ now: true }); };
  const dog = kudogFilm({ label: 'KUDOG, your virtual coach. Click to pet him.', cls: 'hh-dog', greet: true, onPet });
  const dogWrap = h('div', { class: 'hh-dogwrap' }, dog.el);
  const line = h('p', { class: 'hh-say', 'aria-live': 'polite' }, idle);
  let tok = 0, back = 0, shown = idle;
  const say = (t, mood) => {
    clearTimeout(back);
    if (t === shown) return;
    shown = t; const k = ++tok;
    line.classList.add('is-out');
    setTimeout(() => { if (k !== tok) return; line.textContent = t; line.classList.remove('is-out'); }, 140);
    if (mood) dog.mood(mood);
  };
  const rest = () => { clearTimeout(back); back = setTimeout(() => say(idle), 400); };
  // Left alone on the page, KUDOG plays: his jokes, dog facts and the Woof trick, in his welcome bubble, the same as
  // in the chat panel. Pointing at a card stops him; he never talks over himself.
  let hovering = false;
  const quips = kudogQuips(dogWrap, { bark: () => dog.mood('bark'), act: (m) => dog.mood(m), free: () => dog.whenFree?.() || Promise.resolve(), soon: (m) => dog.soon?.(m) || Promise.resolve(),
    onSay: (t) => { if (t == null) { if (!hovering) say(idle); } else if (!hovering) say(t); } });
  let still = 0, lastMove = Date.now();
  const nudge = () => { lastMove = Date.now(); };
  const tick = () => {
    if (!dogWrap.isConnected) { if (still) { clearInterval(still); quips.clear(); dog.stop?.(); ['pointermove', 'keydown', 'scroll', 'touchstart'].forEach((e) => removeEventListener(e, nudge, true)); } return; }
    // Not while the chat panel is open: one KUDOG talks at a time.
    const chat = document.querySelector('.kg-panel'); if (chat && !chat.hidden) { lastMove = Date.now(); if (quips.busy()) quips.clear(); return; }
    if (document.querySelector('.ob-intro, .ob-tip, .nr-ov')) { lastMove = Date.now(); return; } // not while KUDOG introduces himself or gives a tip
    if (!hovering && !quips.busy() && Date.now() - lastMove > 9000 && !document.hidden) { quips.next(); lastMove = Date.now() + 16000; }
  };
  ['pointermove', 'keydown', 'scroll', 'touchstart'].forEach((e) => addEventListener(e, nudge, { passive: true, capture: true }));
  setTimeout(() => { still = setInterval(tick, 1000); }, 6000);
  const snaps = homeSnaps({ st, api });
  const doors = h('nav', { class: 'hh-cards', 'aria-label': 'Where to go' }, DOORS.filter(([route]) => route !== 'progress' || !['track', 'onboarding'].includes(st?.kind)).map(([route, , title, text]) =>
    h('a', { class: `card hh-card hh-${route}`, href: readOnly ? null : `#${route}`,
      on: { pointerenter: () => { hovering = true; quips.clear(); say(text, 'talking'); }, focus: () => { hovering = true; quips.clear(); say(text, 'talking'); },
        pointerleave: () => { hovering = false; rest(); }, blur: () => { hovering = false; rest(); } } },
    h('div', { class: 'hh-txt' }, h('b', { class: 'hh-t' }, title), h('span', { class: 'sr' }, `. ${text}`), snaps[route], h('span', { class: 'hh-go' }, `See ${title}`)),
    // KUDOG's scene for this door (public/home/<page>.webp); the card simply goes without it until the render exists.
    h('img', { class: 'hh-scene', src: `/home/${route}.webp`, alt: '', loading: 'lazy', on: { error: (e) => e.target.remove() } }))));
  setTimeout(() => dog.start(), 0);
  // The page header (the router puts the status bar right after it).
  const head = h('div', { class: 'page-head hh-head' }, dogWrap,
    h('div', { class: 'hh-bubble' }, h('h1', null, hello), line));
  return [head, doors];
}

/** One plain line per Home card, from the trainee's own data: where they are, in a sentence. The figure is in plain
 *  type (handwriting is KUDOG speaking, never a number). */
const SNAP_STEP = { lesson: 'Learn', practice: 'Practice', scenario: 'Decide', explain: 'Explain it', check: 'Prove it' };
function homeSnaps({ st, api }) {
  const line = (t) => h('p', { class: 'hh-line' }, t);
  const items = st?.items || [];
  const next = items.find((i) => mine(i) && !i.done && COURSE_KINDS.has(i.kind) && i.week <= (st?.week || 1)) || items.find((i) => mine(i) && !i.done && COURSE_KINDS.has(i.kind));
  const course = next ? (next.title || '').replace(/^(Learn|Practi[cs]e|Decide|Explain it|Prove it|Course test):\s*/i, '').replace(/:.*$/, '') : '';
  const courses = line(next ? `${SNAP_STEP[next.kind]} is next in ${course}.` : 'Every course on your side is done for now.');
  const results = line('Your latest test will show up here.');
  if (api) api('GET', '/api/me/activity', undefined, { background: true }).then((d) => {
    const t = (d.events || []).filter((e) => e.type === 'test' && e.score != null).sort((a, b) => new Date(b.at) - new Date(a.at))[0];
    if (t) results.replaceChildren(h('b', null, `${Math.round(t.score)}%`), ` on your latest test, ${t.title}.`);
  }).catch(() => {});
  const r = st?.readiness || {};
  const progress = st?.kind === 'onboarding' ? line('Your readiness starts with your 12-week Program, right after your baseline check.')
    : st?.kind === 'track' ? h('p', { class: 'hh-line' }, h('b', null, `${st.progress?.done || 0} of ${st.progress?.total || 0}`), ' steps of your track done.')
    : r.now == null ? line('Your readiness appears after your initial assessment.')
    : h('p', { class: 'hh-line' }, h('b', null, `${Math.round(r.now)}%`), ' ready', r.start != null ? `, ${r.now - r.start >= 0 ? '+' : ''}${Math.round(r.now - r.start)} points since you started.` : '.');
  const challenge = line('This week\'s challenge is open.');
  if (api) api('GET', '/api/me/challenge/standing', undefined, { background: true }).then((x) => {
    const me = (x.rows || []).find((y) => y.you);
    const ord = (n) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
    const closes = x.closesAt ? new Date(x.closesAt).toLocaleDateString('en-GB', { weekday: 'long' }) : null;
    if (me) challenge.replaceChildren(h('b', null, ord(me.rank)), ` place ${x.final ? 'this week' : 'so far this week'}.`);
    else challenge.replaceChildren(x.open ? `Not played yet. Open until ${closes || 'Sunday'} morning.` : 'Closed for this week. The next one opens on Monday.');
  }).catch(() => {});
  return { training: courses, results, progress, challenge };
}
