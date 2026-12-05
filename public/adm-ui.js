// Shared pieces of the admin side, so every page reads the same way: a title with one line on what the page is for
// and its main action, icon tiles for the figures, plain status words with an icon, and KUDOG on empty states.
import { h, helpQ, modal } from './ui.js';

// One small icon set, drawn with a stroke, used for tiles, statuses and task kinds.
export const AIC = {
  calendar: 'M7 3v3M17 3v3M4 9h16M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
  check: 'M5 12.5l4.2 4.2L19 7',
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  pen: 'M4 20h16M6 16l9.5-9.5a2 2 0 0 1 3 3L9 19H6v-3z',
  bell: 'M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4',
  chat: 'M4 5h16v11H8l-4 4V5z',
  flag: 'M6 21V4M6 4h11l-2 4 2 4H6',
  people: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 2.5-5 5-5s5 2 5 5M11 20c0-3 2.5-5 5-5s5 2 5 5',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-7 8-7s8 3 8 7',
  book: 'M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zM17 20h2V6',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  alert: 'M12 8v5M12 16.5v.5M10.3 4.2L2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z',
  clock: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  report: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M9 17v-3M12 17v-6M15 17v-2',
  news: 'M5 4h12v16H6a1 1 0 0 1-1-1V4zM17 8h2v11a1 1 0 0 1-1 1M8 8h6M8 12h6M8 16h4',
  key: 'M14 10a4 4 0 1 0-4 4M10 14l-6 6M7 17l2 2',
  play: 'M7 4l13 8-13 8z',
  sparkle: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
};
export function aicon(name, size = 18) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${AIC[name] || AIC.doc}"/></svg>`;
  return t.content.firstChild;
}

/** The head of every admin page: title, one plain sentence on what the page is for, then the page's main actions. */
export function pageHead(title, purpose, ...actions) {
  return h('div', { class: 'page-head' }, h('div', null, h('h1', null, title), purpose ? h('p', null, purpose) : null),
    actions.filter(Boolean).length ? h('div', { class: 'ph-acts' }, ...actions.filter(Boolean)) : null);
}

/** A figure tile: colored icon, big number, what it counts, an optional note. With `go`, clicking it goes there
 *  (a #route or a function). Tones: coral, amber, blue, green, violet, brown. */
export function tile(icon, n, label, note = null, { tone = 'brown', go = null } = {}) {
  const inner = [h('span', { class: 'at-ic' }, aicon(icon, 24)), h('span', { class: 'at-n' }, String(n ?? '–')), h('span', { class: 'at-l' }, label), note ? h('small', null, note) : null];
  const zero = n === 0 || n === '0';
  const cls = `at at-${tone}${zero ? ' is-zero' : ''}${go ? ' is-link' : ''}`;
  if (typeof go === 'string') return h('a', { class: cls, href: go }, ...inner);
  if (typeof go === 'function') return h('button', { type: 'button', class: cls, on: { click: go } }, ...inner);
  return h('div', { class: cls }, ...inner);
}
export const tiles = (...t) => h('div', { class: 'at-row' }, ...t);

/** A status in words with a small icon, colored by tone: ok (green), wait (amber), off (grey), bad (red), info (blue). */
export function status(word, tone = 'off', icon = null) {
  const ic = icon || { ok: 'check', wait: 'clock', bad: 'alert', info: 'sparkle', off: 'clock' }[tone];
  return h('span', { class: `st st-${tone}` }, aicon(ic, 15), word);
}

/** An empty state: KUDOG's face, what this space is for, and what to do. */
export function emptyKd(title, text, action = null) {
  return h('div', { class: 'card empty-kd adm-empty' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('b', null, title), text ? h('p', null, text) : null, action);
}

/** A small segmented choice (1 to n): every option visible, the current one highlighted. Returns { el, value() }. */
export function segmented(label, options, value = null, hint = null) {
  let v = value;
  const btns = options.map(([val, txt]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(val === v), on: { click: () => { v = val; btns.forEach((b, i) => b.setAttribute('aria-checked', String(options[i][0] === v))); } } }, txt));
  const el = h('div', { class: 'seg-f' }, h('span', { class: 'seg-l' }, label), h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label }, ...btns), hint ? h('small', null, hint) : null);
  return { el, value: () => v };
}

// The figures admins see, with one name and one meaning each (December 2026 audit). Every page uses these names, and
// the "?" next to a figure shows its line from here; "What the figures mean" on Team lists them all.
export const FIG = {
  readiness: ['Readiness', 'How ready someone is for client calls: the average of their knowledge in the 12 courses of the Program, from 0 to 100%. It starts from the knowledge test and moves with every course test. Month 0 and the self-serve tracks have none.'],
  teamReadiness: ['Team readiness', 'The average readiness of that team\'s people in the 12-week Program.'],
  test: ['Knowledge test', 'The test everyone took before the Program (12 scenarios). It sets where readiness starts and doesn\'t change after the plan starts.'],
  target: ['Target', 'The readiness a team should reach by the end of the 12 weeks, set on Targets: 80% unless changed, 10 points lower for courses handed over to Technical Support.'],
  atTarget: ['At target', 'People whose readiness has reached their team\'s target.'],
  planDone: ['Plan steps done', 'Steps ticked off in approved plans, out of all the steps in those plans.'],
  pace: ['Keeping pace', 'On track: every step due by this week is done. Slightly behind: one or two steps late. Behind: three or more.'],
  challenge: ['Challenge score', 'Right answers in one week\'s Weekly Challenge. It\'s a game: it doesn\'t move readiness.'],
};
export const figHelp = (k) => helpQ(FIG[k][1]);
/** "What the figures mean": every figure's name and meaning, in a small window. */
export function figuresButton() {
  return h('button', { type: 'button', class: 'btn', on: { click: () => modal('What the figures mean', h('dl', { class: 'fig-dl' },
    Object.values(FIG).flatMap(([n, t]) => [h('dt', null, n), h('dd', null, t)]))) } }, 'What the figures mean');
}
