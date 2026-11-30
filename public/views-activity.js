import { h, api, svg, icon } from './ui.js';
import { kudogNote } from './assess-ui.js';

// My Activities (trainee) and the Activity tab of a person (admin): the same log, read from the same endpoint.
const TYPES = [['all', 'All'], ['course', 'Courses'], ['test', 'Tests'], ['sandbox', 'Sandbox'], ['card', 'Cards'], ['visit', 'Connections']];
const GROUP = { step: 'course', recording: 'course', challenge: 'test', test: 'test', sandbox: 'sandbox', card: 'card', visit: 'visit' };
const LABEL = { step: 'Course step', recording: 'Recording', challenge: 'Challenge', test: 'Test', sandbox: 'Sandbox', card: 'Card', visit: 'Connection' };
const dayKey = (d) => new Date(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const time = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
const ago = (d) => { const m = Math.round((Date.now() - new Date(d)) / 60e3); return m < 2 ? 'Now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const fact = (k, v, sub, cls = '') => h('div', { class: `jm-fact ${cls}` }, h('span', { class: 'jm-fk' }, k), h('b', null, v), sub ? h('span', { class: 'jm-fs' }, sub) : null);

function weekBars(weeks) {
  const sm = matchMedia('(max-width: 640px)').matches;
  // The drawing is about as wide as it shows on screen, so its labels stay near 12px.
  const W = sm ? 340 : 960, H = sm ? 170 : 200, P = { l: 36, r: 8, t: 14, b: 26 }, max = Math.max(30, ...weeks.map((w) => w.minutes));
  const top = max > 120 ? Math.ceil(max / 120) * 120 : Math.ceil(max / 30) * 30, bw = (W - P.l - P.r) / weeks.length;
  const y = (v) => P.t + (1 - v / top) * (H - P.t - P.b);
  const grid = [0, top / 2, top].map((v) => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" class="ac-grid"/><text x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end" class="ac-ax">${v >= 60 ? `${Math.round(v / 60)}h` : `${v}m`}</text>`).join('');
  const bars = weeks.map((w, i) => { const x = P.l + i * bw + bw * 0.18, bh = (H - P.t - P.b) - (y(w.minutes) - P.t), lab = new Date(w.start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    return `<rect x="${x}" y="${y(w.minutes)}" width="${bw * 0.64}" height="${Math.max(0, bh)}" rx="4" class="ac-bar ${i === weeks.length - 1 ? 'now' : ''}"><title>Week of ${lab}: ${dur(w.minutes)}, ${w.visits} connection${w.visits === 1 ? '' : 's'}</title></rect>${(sm ? (weeks.length - 1 - i) % 3 === 0 : i % 2 === 1) || i === weeks.length - 1 ? (i === weeks.length - 1 ? `<text x="${x + bw * 0.64}" y="${H - 8}" text-anchor="end" class="ac-ax">This week</text>` : `<text x="${x + bw * 0.32}" y="${H - 8}" text-anchor="middle" class="ac-ax">${lab}</text>`) : ''}`; }).join('');
  return svg(`<svg class="ac-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Time in the Academy over the last twelve weeks">${grid}${bars}</svg>`);
}

/** The log itself, for the trainee page or the admin tab. */
export function activityPanel(load, { admin = false } = {}) {
  const box = h('div', { class: 'stack' }, h('div', { class: 'card muted' }, 'Loading the activity…'));
  load().then((d) => {
    const t = d.totals;
    const head = h('div', { class: 'jm-head ac-facts' },
      fact('Last connection', t.last ? ago(t.last) : 'Never', t.last ? `${new Date(t.last).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${time(t.last)}` : 'No connection recorded yet', 'g-visit'),
      fact('Time logged in', dur(t.minutes), `This week: ${dur(t.thisWeek)}`, 'g-time'),
      fact('Days active', String(t.days), `${t.visits} connection${t.visits === 1 ? '' : 's'}`, 'g-visit'),
      fact('Activities', String(t.activities), t.first ? `Since ${new Date(t.first).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Courses, tests, recordings, cards', 'g-all'));
    // What the activities were, by kind, in the page's colours (connections are counted under Days active).
    const kinds = ['course', 'test', 'sandbox', 'card'].map((k) => [k, d.events.filter((e) => GROUP[e.type] === k).length]).filter(([, n]) => n);
    const total = kinds.reduce((a, [, n]) => a + n, 0);
    if (total) head.lastChild.append(h('div', { class: 'ac-mix', role: 'img', 'aria-label': kinds.map(([k, n]) => `${n} ${TYPES.find((x) => x[0] === k)[1].toLowerCase()}`).join(', ') },
      kinds.map(([k, n]) => h('i', { class: `g-${k}`, style: `flex:${n}`, title: `${TYPES.find((x) => x[0] === k)[1]}: ${n}` }))));
    const chart = h('section', { class: 'card' }, h('h2', null, 'Time in the Academy, week by week'), h('p', { class: 'sub keep' }, 'Time connected over the last twelve weeks. A connection ends after 30 minutes without activity.'), weekBars(d.weeks));
    let filter = 'all', shown = 60;
    const list = h('div');
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Show' }, TYPES.map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(k === filter), on: { click: (e) => { filter = k; shown = 60; seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); draw(); } } }, k === 'all' ? null : h('i', { class: `ac-sw g-${k}`, 'aria-hidden': 'true' }), l)));
    const draw = () => {
      const evs = d.events.filter((e) => filter === 'all' || GROUP[e.type] === filter);
      if (!evs.length) { list.replaceChildren(h('div', { class: 'empty-note' }, h('b', null, 'Nothing here yet.'), admin ? ' This person has no activity of this kind.' : ' Your activity shows here as soon as you start a course.')); return; }
      const days = new Map();
      for (const e of evs.slice(0, shown)) { const k = dayKey(e.at); if (!days.has(k)) days.set(k, []); days.get(k).push(e); }
      list.replaceChildren(...[...days].map(([day, es]) => h('section', { class: 'ac-day' }, h('h3', null, day),
        h('ul', { class: 'ac-list' }, es.map((e) => h('li', { class: `ac-row t-${e.type} g-${GROUP[e.type]}` },
          h('span', { class: 'ac-time' }, time(e.at)),
          h('span', { class: 'ac-dot', 'aria-hidden': 'true' }),
          h('div', { class: 'ac-what' }, h('span', { class: `ac-type g-${GROUP[e.type]}` }, LABEL[e.type]), e.module && !admin ? h('a', { href: `#${document.body.dataset.me === '1' ? 'me-' : ''}module-${e.module}` }, e.title) : h('b', null, e.title), h('span', { class: 'ac-detail' }, e.detail)),
          e.score != null ? h('span', { class: `chip ${e.score >= 80 ? 'green' : e.score >= 60 ? 'amber' : 'coral'}` }, `${e.score}%`) : null))))),
      evs.length > shown ? h('button', { type: 'button', class: 'btn', style: 'margin-top:12px', on: { click: () => { shown += 100; draw(); } } }, `Show more (${evs.length - shown} left)`) : null);
    };
    draw();
    const log = h('section', { class: 'card' }, h('div', { class: 'row spread ac-head' }, h('div', null, h('h2', null, 'Activity log'), h('p', { class: 'sub keep', style: 'margin:2px 0 0' }, 'Newest first, day by day, with the time and the score where there is one.')), seg), list);
    box.replaceChildren(head, chart, log);
  }).catch((e) => box.replaceChildren(h('div', { class: 'card empty' }, h('b', null, 'The activity could not load'), e.message)));
  return box;
}

// ---- My Activities, trainee side (Nov 2026 design): one warm summary with KUDOG and the weeks as small bars you can
// point at, then a day-by-day timeline. Each activity has its icon, its title and its result in KUDOG's hand;
// connections are not listed one by one, they are summed up in one quiet line per day.
const ICONS = { step: 'book', recording: 'msg', test: 'check', challenge: 'cup', sandbox: 'board', card: 'star' };
const NAMES = { step: 'Course', recording: 'Recording', test: 'Test', challenge: 'Weekly challenge', sandbox: 'Sandbox', card: 'New card' };
const PILLS = [['all', 'Everything'], ['course', 'Courses'], ['test', 'Tests'], ['sandbox', 'Sandbox'], ['card', 'Cards']];
const dayName = (d) => {
  const x = new Date(d), t = new Date(), y = new Date(); y.setDate(t.getDate() - 1);
  const same = (a, b) => a.toDateString() === b.toDateString();
  return same(x, t) ? 'Today' : same(x, y) ? 'Yesterday' : x.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
};
function weekRow(weeks) {
  const ws = weeks.slice(weeks.findIndex((w) => w.minutes > 0) >= 0 ? weeks.findIndex((w) => w.minutes > 0) : 0);
  const max = Math.max(30, ...ws.map((w) => w.minutes));
  return h('div', { class: 'acw', role: 'group', 'aria-label': 'Time in the Academy, week by week' },
    ws.map((w, i) => { const lab = new Date(w.start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), now = i === ws.length - 1;
      return h('div', { class: `acw-w ${now ? 'now' : ''}`, tabindex: '0', 'aria-label': `${now ? 'This week' : `Week of ${lab}`}: ${dur(w.minutes)}`, 'data-tip': `${now ? 'This week' : `Week of ${lab}`}: ${dur(w.minutes)}` },
        h('i', { style: `height:${Math.max(4, Math.round((w.minutes / max) * 100))}%` }), h('span', null, now ? 'Now' : i === 0 || i % 2 === 0 ? lab : '')); }));
}
function activityTrainee(d) {
  const t = d.totals, since = t.first ? new Date(t.first).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : null;
  const cheer = t.thisWeek >= 120 ? 'What a week, keep that rhythm!' : t.thisWeek > 0 ? 'Every little session counts. Paw-some!' : 'A few minutes this week will keep things fresh. I am here when you are!';
  const summary = h('section', { class: 'card acs' },
    h('div', { class: 'acs-t' },
      h('h2', null, 'Time in the Academy'),
      // KUDOG's line carries no number: the figures below do.
      kudogNote(cheer),
      h('div', { class: 'acs-figs' },
        h('div', null, h('span', null, 'This week'), h('b', null, dur(t.thisWeek))),
        h('div', null, h('span', null, since ? `Since ${since}` : 'In all'), h('b', null, dur(t.minutes))),
        h('div', null, h('span', null, 'Days active'), h('b', null, String(t.days))))),
    weekRow(d.weeks));
  let filter = 'all', daysShown = 7;
  const pills = h('div', { class: 'kg-kinds ac-pills', role: 'radiogroup', 'aria-label': 'Show' }, PILLS.map(([k, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === filter), on: { click: () => { filter = k; daysShown = 7; pills.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-checked', String(PILLS[i][0] === k))); draw(); } } }, l)));
  const list = h('div', { class: 'act-days' });
  const me = document.body.dataset.me === '1' ? 'me-' : '';
  const draw = () => {
    const days = new Map();
    for (const e of d.events) { const k = new Date(e.at).toDateString(); if (!days.has(k)) days.set(k, { at: e.at, evs: [], visits: [] }); (e.type === 'visit' ? days.get(k).visits : days.get(k).evs).push(e); }
    const keep = [...days.values()].map((x) => ({ ...x, evs: x.evs.filter((e) => filter === 'all' || GROUP[e.type] === filter) })).filter((x) => x.evs.length || (filter === 'all' && x.visits.length));
    if (!keep.length) { list.replaceChildren(kudogNote('Nothing here yet. Your activity shows up as soon as you start a course.')); return; }
    list.replaceChildren(...keep.slice(0, daysShown).map((x) => {
      const mins = x.visits.reduce((a, v) => a + (v.minutes || 0), 0);
      return h('section', { class: 'act-day' },
        h('h3', null, dayName(x.at)),
        x.evs.length ? h('ol', { class: 'act-list' }, x.evs.map((e) => h('li', { class: `act g-${GROUP[e.type]}` },
          h('span', { class: 'act-ic', 'aria-hidden': 'true' }, icon(ICONS[e.type] || 'check')),
          h('div', { class: 'act-t' },
            e.module ? h('a', { href: `#${me}module-${e.module}` }, e.title) : h('b', null, e.title),
            h('span', null, (() => { const det = (e.detail || '').replace(/^Card earned, /, ''); const nm = e.type === 'challenge' ? '' : NAMES[e.type] || ''; return [nm, det].filter(Boolean).join(' · '); })())),
          e.score != null ? h('span', { class: `act-sc ${e.score >= 80 ? 'up' : 'mid'}` }, `${e.score}%`) : h('span'),
          h('time', null, time(e.at))))) : null,
        x.visits.length && filter === 'all' ? h('p', { class: 'act-visits' }, `Connected ${x.visits.length === 1 ? 'once' : `${x.visits.length} times`}${mins ? `, ${dur(mins)}` : ''}`) : null);
    }), keep.length > daysShown ? h('button', { type: 'button', class: 'btn act-more', on: { click: () => { daysShown += 14; draw(); } } }, 'Show earlier days') : null);
  };
  draw();
  const log = h('section', { class: 'card act-log' }, h('div', { class: 'row spread act-head' }, h('h2', null, 'Day by day'), pills), list);
  return [summary, log];
}

/** The trainee page. */
/** The trainee page. */
export function activityView() {
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'My Activities'), h('p', null, 'Your time in the Academy, day by day.'))),
    activityTraineeBox());
}

function activityTraineeBox() {
  const box = h('div', { class: 'stack' }, h('div', { class: 'card muted' }, 'Loading your activity…'));
  api('GET', '/api/me/activity').then((d) => box.replaceChildren(...activityTrainee(d))).catch((e) => box.replaceChildren(h('div', { class: 'card empty' }, h('b', null, 'Your activity could not load'), e.message)));
  return box;
}
