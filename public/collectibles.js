// Collectibles: the trainee's card collection, the card art (original, drawn in code) and the reveal when a new
// card is earned. Cards reward real milestones; locked cards show exactly how to earn them.
import { h, api, svg } from './ui.js';
import { kudogPuppet, kudogSays } from './kudog.js';

// Each set's colours; a theme can re-point them (--set-<name>-1 / -2), the admin side keeps these.
const SET = { Journey: ['var(--set-journey-1,var(--primary-600))', 'var(--set-journey-2,var(--primary))'], Scenarios: ['var(--set-modules-1,var(--primary))', 'var(--set-modules-2,var(--teal))'], Topics: ['var(--set-topics-1,var(--c-24566b))', 'var(--set-topics-2,var(--c-3e8fa8))'], 'Hands-on': ['var(--set-hands-1,var(--c-1f6b4e))', 'var(--set-hands-2,var(--c-38a06f))'], Craft: ['var(--set-craft-1,var(--c-b8492a))', 'var(--set-craft-2,var(--coral))'], Habit: ['var(--set-habit-1,var(--c-b8860b))', 'var(--set-habit-2,var(--amber))'], Challenge: ['var(--set-habit-1,#A9790F)', 'var(--set-habit-2,#E3B23C)'] };
// Weekly challenge podium cards take the colour of their medal.
const PODIUM = { 'wk-1': ['#A9790F', '#E3B23C'], 'wk-2': ['#6E7885', '#B9C1CB'], 'wk-3': ['#8C5A2B', '#C98B4E'] };
// Display names: the Scenarios set holds one card per module, as on My progress.
const SET_NAME = { Scenarios: 'Modules', Challenge: 'Weekly Challenge' };
const TIER = { bronze: ['var(--c-c07a45)', 'Bronze'], silver: ['var(--c-b9c4cb)', 'Silver'], gold: ['var(--c-f2c94c)', 'Gold'] };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Simple line glyphs on a 24 by 24 grid (white strokes). Generic symbols only: no product or company logos.
const G = {
  flag: '<path d="M6 21V4M6 4h11l-2.5 4L17 12H6"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
  build: '<rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/><rect x="8.5" y="5" width="7" height="7" rx="1"/>',
  broaden: '<circle cx="12" cy="12" r="2.5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.5 5.5l3 3M15.5 15.5l3 3M5.5 18.5l3-3M15.5 8.5l3-3"/>',
  medal: '<path d="M8 3l3.2 6M16 3l-3.2 6"/><circle cx="12" cy="15" r="5.5"/><path d="M12 12.5v5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M10 17h4"/>',
  handshake: '<path d="M3 11l4-4 4 3 3-2 7 4M7 7l-3 6 5 5 2-1 2 2 3-1 3-4M11 14l2 2M13 12l2 2"/>',
  cap: '<path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5zM6.5 11.5V16c1.5 1.5 3.5 2 5.5 2s4-.5 5.5-2v-4.5M21 9.5v5"/>',
  step: '<path d="M8 14c-2 0-3-2-3-5s1-5 3-5 3 2 3 5-1 5-3 5zM6.5 17h3M16 20c-2 0-3-2-3-5s1-5 3-5 3 2 3 5-1 5-3 5z"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6"/>',
  loop: '<path d="M4 12a8 8 0 0113.7-5.6M20 12a8 8 0 01-13.7 5.6M17.7 3v3.4h-3.4M6.3 21v-3.4h3.4"/>',
  people: '<circle cx="8.5" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M14 14.5c3 0 6 1.5 6 4.5"/>',
  bulb: '<path d="M9 17h6M10 20h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
  cal3: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/><text x="12" y="18" font-size="7" font-weight="800" fill="var(--white)" stroke="none" text-anchor="middle">3</text>',
  cal6: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/><text x="12" y="18" font-size="7" font-weight="800" fill="var(--white)" stroke="none" text-anchor="middle">6</text>',
  cal10: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/><text x="12" y="18" font-size="6.5" font-weight="800" fill="var(--white)" stroke="none" text-anchor="middle">10</text>',
  cursor: '<path d="M5 3l12 6-5 1.6L10 16z"/><path d="M12 11l5 5"/><rect x="13" y="15" width="7" height="6" rx="1"/>',
  check: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l2.8 2.8L16.5 9"/>',
  stopwatch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 3h4M12 3v3M18 7l1.5-1.5"/>',
  diamond: '<path d="M6 4h12l3 5-9 11L3 9zM3 9h18M9 4l-2 5 5 11 5-11-2-5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M14 16.5l2 2 4-4"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  trend: '<path d="M3 17l6-6 4 4 7-8M15 7h5v5"/>',
  'tp-foundations': '<path d="M3 20h18M5 20V10M10 20V10M14 20V10M19 20V10M2.5 10L12 4l9.5 6z"/>',
  'tp-glossary': '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11M9 8h6"/>',
  'tp-network': '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
  'tp-marketplace': '<path d="M4 9l1.5-5h13L20 9M4 9h16v11H4zM4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 2 3s3-1.3 3-3c0 1.7 1.3 3 2.5 3S20 10.7 20 9M10 20v-5h4v5"/>',
  'tp-ringcentral': '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 3.5V8M12 16v4.5"/>',
  'sc-teams': '<path d="M4 5h11v8H9l-3 3v-3H4zM15 9h5v7h-1.5v2.5L16 16h-4v-3"/>',
  'sc-onsite': '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
  'sc-zoom': '<rect x="3" y="7" width="12" height="10" rx="2"/><path d="M15 11l6-3.5v9L15 13"/>',
  'sc-hybrid': '<path d="M6 4v16M12 4v16M18 4v16"/><rect x="4" y="13" width="4" height="3" rx="1"/><rect x="10" y="7" width="4" height="3" rx="1"/><rect x="16" y="11" width="4" height="3" rx="1"/>',
  'sc-platform': '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 9h5M7 12h8"/>',
  'sc-widget': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18"/><rect x="13" y="11" width="5" height="6" rx="1"/><path d="M6 12h4M6 15h4"/>',
  'sc-external': '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5M12 3.5C9.5 6 8.5 9 8.5 12s1 6 3.5 8.5"/>',
  'sc-meetnow': '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 18.5h3M10 7.5h4M10 10.5h4"/>',
  'sc-rtmp': '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  'sc-hls': '<circle cx="12" cy="13" r="1.8"/><path d="M8.5 9.5a5 5 0 000 7M15.5 9.5a5 5 0 010 7M5.5 6.5a9 9 0 000 13M18.5 6.5a9 9 0 010 13"/>',
  'sc-hi': '<path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3" y="14" width="4.5" height="6" rx="1.5"/><rect x="16.5" y="14" width="4.5" height="6" rx="1.5"/>',
  'sc-ai': '<path d="M10 3l1.6 4.4L16 9l-4.4 1.6L10 15l-1.6-4.4L4 9l4.4-1.6zM17.5 13l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z"/>',
};

/** One card as SVG. Earned cards are in colour; locked cards are grey, with a lock. */
export function cardArt(c, { earned = c.earned, size = 168 } = {}) {
  // Locked month cards: one face for all three months (a theme can re-point it with --mt-1 / --mt-2).
  const MT = { 'phase-1': ['var(--mt-1,#F1F8FD)', 'var(--mt-2,#DCEEFA)'], 'phase-2': ['var(--mt-1,#FFF9EC)', 'var(--mt-2,#FBEBC4)'], 'phase-3': ['var(--mt-1,#EFF8F3)', 'var(--mt-2,#D3EEDF)'] };
  const [c1, c2] = earned ? (PODIUM[c.key] || SET[c.set]) : MT[c.key] || ['var(--n-50)', 'var(--n-150)'];
  const fg = earned ? 'var(--white)' : 'var(--n-400)', fgt = earned ? 'var(--white)' : 'var(--n-500)';
  const [ring] = earned ? TIER[c.tier] : ['var(--border)'];
  const id = `g${c.key.replace(/[^a-z0-9]/gi, '')}${earned ? 'e' : 'l'}`;
  const title = c.title.length > 20 ? `${c.title.slice(0, 19)}…` : c.title;
  const sparkle = earned && c.tier === 'gold' ? '<path d="M128 26l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="var(--white)" opacity=".9"/><path d="M30 56l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z" fill="var(--white)" opacity=".7"/>' : '';
  return svg(`<svg viewBox="0 0 160 214" width="${size}" height="${Math.round(size * 214 / 160)}" role="img" aria-label="${esc(c.title)}${earned ? '' : ' (locked)'}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
    <rect x="3" y="3" width="154" height="208" rx="16" fill="url(#${id})" stroke="${ring}" stroke-width="5"/>
    <rect x="12" y="12" width="136" height="190" rx="11" fill="none" stroke="${fg}" stroke-opacity=".22"/>
    <text x="20" y="32" font-size="11" font-weight="700" fill="${fgt}" fill-opacity=".9">${esc(c.set)}</text>
    <circle cx="80" cy="92" r="40" fill="var(--white)" fill-opacity="${earned ? 0.16 : 0.7}" stroke="${ring}" stroke-width="3"/>
    <g transform="translate(56 68) scale(2)" fill="none" stroke="${fg}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="${earned ? 1 : 0.55}">${G[c.glyph] || G.spark}</g>
    ${earned ? '' : '<g transform="translate(104 116)"><circle r="13" fill="var(--n-500)"/><rect x="-6" y="-2" width="12" height="9" rx="2" fill="var(--white)"/><path d="M-3.5 -2v-3a3.5 3.5 0 017 0v3" fill="none" stroke="var(--white)" stroke-width="2"/></g>'}
    <text x="80" y="160" font-size="15" font-weight="800" fill="${fgt}" text-anchor="middle">${esc(title)}</text>
    <rect x="52" y="174" width="56" height="18" rx="9" fill="${earned ? ring : 'var(--white)'}"/><text x="80" y="186.5" font-size="11" font-weight="700" fill="${earned && c.tier !== 'silver' ? 'var(--ink-900)' : 'var(--ink-900)'}" text-anchor="middle">${earned ? TIER[c.tier][1] : 'Locked'}</text>
    ${sparkle}
  </svg>`);
}

const fmt = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** The "My Collection" page. */
export async function collectionView() {
  const d = await api('GET', '/api/me/collectibles');
  const sets = ['Journey', 'Scenarios', 'Topics', 'Hands-on', 'Craft', 'Challenge', 'Habit'];
  const intro = { Journey: 'Milestones of your Learning program, one per month. "First step" is yours from your first connection; every other card is earned by working in the Academy.', Scenarios: 'One card per module. Your level combines your initial assessment results and your Academy tests; at least one course step, test or sandbox exercise on the scenario must be done in the Academy.', Topics: 'One card per cross-cutting course: reach your target on its course test, first attempt.', 'Hands-on': 'Sandbox exercises on the replica of the KUDO screens: finish them, pass them, then do them fast and flawless.', Craft: 'Work done well: tests, decisions, explanations, honest judgement, progress.', Challenge: 'The podium of My Weekly Challenge: finish first, second or third in a week (most correct answers, then the fastest time).', Habit: 'Steady practice over your Learning program.' };
  const pct = Math.round((d.earned / d.total) * 100);
  const bySet = sets.map((st) => { const cs = d.cards.filter((c) => c.set === st); return { st, cs, got: cs.filter((c) => c.earned).length }; });
  let filter = 'all';
  const grid = h('div', { class: 'coll-sets' });
  // "All" stays calm: the cards you have, the next one to earn, and the other locked cards folded behind one tile.
  const openSets = new Set();
  const draw = () => grid.replaceChildren(...bySet.map(({ st, cs, got }) => {
    let shown = cs.filter((c) => filter === 'all' || (filter === 'earned' ? c.earned : !c.earned));
    if (!shown.length) return null;
    let folded = 0;
    if (filter === 'all' && !openSets.has(st)) {
      const locked = shown.filter((c) => !c.earned), nextUp = locked.find((c) => c.progress) || locked[0];
      folded = locked.length - (nextUp ? 1 : 0);
      if (folded > 0) shown = shown.filter((c) => c.earned || c === nextUp); else folded = 0;
    }
    const more = folded ? h('button', { type: 'button', class: 'coll-more', on: { click: () => { openSets.add(st); draw(); } } },
      h('b', null, `+${folded}`), h('span', null, folded === 1 ? 'more card to earn' : 'more cards to earn')) : null;
    return h('section', { class: 'coll-set', id: `set-${st.replace(/\W/g, '')}` }, h('div', { class: 'coll-set-h' }, h('h2', null, SET_NAME[st] || st), h('span', { class: 'chip grey' }, `${got} of ${cs.length}`)), h('p', { class: 'sub keep' }, intro[st]),
      h('div', { class: 'coll-grid' }, shown.map((c) => h('div', { class: `coll-card ${c.earned ? 'earned' : 'locked'}${/^phase-\d$/.test(c.key) ? ` m${c.key.slice(6)}` : ''}`, tabindex: 0, 'data-set': c.set },
        cardArt(c), h('div', { class: 'coll-meta' }, c.earned ? [h('span', { class: 'muted small' }, `Earned ${fmt(c.earned_at)}`, c.live ? ', kept while every new exercise is passed' : ''), rarityLine(c), d.brag?.on && !c.bragged ? h('button', { type: 'button', class: 'link-btn brag-link', on: { click: (e) => bragModal(c, d.brag, e.currentTarget) } }, 'Brag to the team') : c.bragged ? h('span', { class: 'muted small' }, ' Bragged.') : null] : [h('span', { class: 'small' }, h('b', null, 'How to earn: '), c.earn, c.progress ? h('div', { class: 'muted small' }, c.progress) : null), rarityLine(c)]))), more));
  }).filter(Boolean));
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Show' }, [['all', 'All'], ['earned', 'Earned'], ['todo', 'To earn']].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(k === filter), on: { click: (e) => { filter = k; seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); draw(); } } }, l)));
  draw();
  // Rarity is live, like the weekly challenge standing: refresh it every minute while the page is open.
  const live = setInterval(async () => {
    if (!grid.isConnected) { clearInterval(live); return; }
    try {
      const fresh = await api('GET', '/api/me/collectibles', undefined, { background: true });
      for (const c of fresh.cards) { const old = d.cards.find((x) => x.key === c.key); if (old) old.rarity = c.rarity; const el = grid.querySelector(`.rarity[data-key="${CSS.escape(c.key)}"]`); const nu = rarityLine(c); if (el && nu) el.replaceWith(nu); }
    } catch { /* keep the last one */ }
  }, 60000);
  const page = h('div', { class: 'page coll-page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'My Collection'), h('p', null, 'Cards you earn at milestones of your program. Yours to keep: only you see them, unless you share one.')), seg),
    // The total is the first tile of the grid, with the seven sets after it: eight tiles, two even rows.
    h('section', { class: 'card coll-head' },
      h('div', { class: 'coll-sets-nav' },
        h('div', { class: 'csn csn-total', role: 'group', 'aria-label': `${d.earned} of ${d.total} cards collected` },
          h('span', { class: 'csn-k' }, 'My collection'),
          h('div', { class: 'csn-fig' }, h('b', null, String(d.earned)), h('span', null, `of ${d.total} collected`)),
          h('span', { class: 'bar' }, h('i', { style: `width:${pct}%` }))),
        bySet.map(({ st, cs, got }) => h('button', { type: 'button', class: `csn ${got === cs.length ? 'is-full' : ''}`, on: { click: () => document.getElementById(`set-${st.replace(/\W/g, '')}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) } },
          h('span', null, SET_NAME[st] || st), h('b', null, `${got}/${cs.length}`), h('span', { class: 'bar' }, h('i', { style: `width:${cs.length ? Math.round((got / cs.length) * 100) : 0}%` })))))),
    grid);
  if (d.cards.some((c) => c.isNew)) api('POST', '/api/me/collectibles/seen').catch(() => {});
  return page;
}

/** A small strip for the bottom of Home: progress and the latest cards. */
export function collectionStrip() {
  const box = h('div');
  (async () => {
    const d = await api('GET', '/api/me/collectibles');
    const latest = d.cards.filter((c) => c.earned).sort((a, b) => new Date(b.earned_at) - new Date(a.earned_at)).slice(0, 4);
    const next = d.cards.filter((c) => !c.earned && c.set !== 'Habit').slice(0, 1)[0];
    box.replaceChildren(h('div', { class: 'card coll-strip' },
      h('div', null, h('h2', null, 'Your collection'), h('p', { class: 'sub', style: 'margin:2px 0 8px' }, `${d.earned} of ${d.total} cards collected.${next ? ` Next up: ${next.title} (${next.earn.replace(/\.$/, '').toLowerCase()}).` : ''}`),
        h('a', { class: 'btn sm', href: '#collection' }, 'See all cards')),
      h('div', { class: 'coll-mini' }, latest.map((c) => cardArt(c, { size: 84 })))));
  })().catch(() => {});
  return box;
}

/** After each page: if a new card was earned, reveal it. */
let revealing = false;
export async function revealNew() {
  if (revealing || document.querySelector('.tour-layer, .kd-modal')) return; revealing = true;
  try {
    const d = await api('GET', '/api/me/collectibles');
    const fresh = d.cards.filter((c) => c.isNew);
    if (!fresh.length) return;
    await api('POST', '/api/me/collectibles/seen');
    let i = 0;
    const stage = h('div', { class: 'reveal-stage' });
    // KUDOG presents each new card.
    const dog = kudogPuppet({ size: 76 }); const line = h('p');
    const host = h('div', { class: 'kd-says reveal-kd' }, dog.el, h('div', { class: 'kd-bubble' }, h('b', { class: 'kd-name' }, 'KUDOG'), line));
    const ov = h('div', { class: 'overlay reveal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'New card collected' }, h('div', { class: 'modal reveal-box' }, stage));
    const close = () => { ov.remove(); dog.stop(); window.removeEventListener('hashchange', close); };
    window.addEventListener('hashchange', close);
    const show = () => {
      const c = fresh[i];
      const r = c.rarity;
      line.textContent = r && r.n === 1 ? `Woof! You are the first trainee to earn ${c.title}. Legendary!`
        : r && r.n && r.pct <= 35 ? `Woof! ${c.title} is yours, and only ${r.pct}% of trainees have it. Good job!`
          : i ? `Another one! ${c.title} joins your collection.` : `Woof! A new card for your collection: ${c.title}.`;
      setTimeout(() => dog.mood('excited'), 200);
      const flip = h('div', { class: 'flip' }, h('div', { class: 'flip-in' }, h('div', { class: 'flip-back' }, cardArt({ ...c, title: '?', glyph: 'spark' }, { earned: false, size: 200 })), h('div', { class: 'flip-front' }, cardArt(c, { earned: true, size: 200 }))));
      stage.replaceChildren(host,
        h('div', { class: 'reveal-k' }, fresh.length > 1 ? `New card ${i + 1} of ${fresh.length}` : 'New card collected'),
        flip, confetti(),
        h('h2', null, c.title), h('p', { class: 'muted' }, h('b', null, 'Earned for: '), c.earn), rarityLine(c),
        h('div', { class: 'row', style: 'justify-content:center;gap:8px;margin-top:8px' },
          i < fresh.length - 1 ? h('button', { class: 'btn primary', on: { click: () => { i++; show(); } } }, 'Next card') : h('button', { class: 'btn primary', on: { click: close } }, 'Keep going'),
          h('a', { class: 'btn', href: '#collection', on: { click: close } }, 'My Collection')),
        d.brag?.on && !c.bragged ? bragPanel(c, d.brag) : '');
      requestAnimationFrame(() => setTimeout(() => flip.classList.add('on'), 120));
    };
    document.body.append(ov); dog.start(); show(); window.dispatchEvent(new CustomEvent('kudog', { detail: 'excited' }));
  } catch { /* never block the page */ } finally { revealing = false; }
}
function confetti() {
  const cols = ['var(--coral)', 'var(--amber)', 'var(--teal)', 'var(--c-2f7a45)', 'var(--primary)'];
  return h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 26 }, (_, k) => h('i', { style: `left:${(k * 37) % 100}%;background:${cols[k % cols.length]};animation-delay:${(k % 7) * 0.06}s;transform:rotate(${k * 29}deg)` })));
}

/** Brag to the team: a playful Slack post about one card. The trainee sees the exact message before it goes out. */
export function bragPanel(c, brag, { onDone } = {}) {
  const where = brag.channel ? `#${brag.channel.replace(/^#/, '')}` : 'the team channel';
  let line = Math.floor(Math.random() * (brag.lines || 1));
  const box = h('div', { class: 'brag' });
  const note = h('input', { type: 'text', maxlength: 140, 'aria-label': 'Your own line (optional)', placeholder: 'Add your own line (optional)' });
  const preview = h('div', { class: 'brag-preview', 'aria-live': 'polite' });
  const err = h('div', { class: 'err-line', role: 'alert' });
  const load = async () => {
    try { const r = await api('GET', `/api/me/collectibles/${encodeURIComponent(c.key)}/brag?line=${line}&note=${encodeURIComponent(note.value)}`); preview.textContent = r.preview; }
    catch (e) { err.textContent = e.message; }
  };
  let t; note.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 300); });
  const post = h('button', { type: 'button', class: 'btn primary', on: { click: async () => {
    post.disabled = true; err.textContent = '';
    try {
      await api('POST', `/api/me/collectibles/${encodeURIComponent(c.key)}/brag`, { line, note: note.value });
      c.bragged = true;
      box.replaceChildren(h('p', { class: 'brag-done', role: 'status' }, `Posted in ${where}. The team has been informed of your greatness.`));
      onDone?.(); window.dispatchEvent(new CustomEvent('kudog', { detail: 'excited' }));
    } catch (e) { err.textContent = e.message; post.disabled = false; }
  } } }, `Post it in ${where}`);
  const open = () => {
    box.replaceChildren(
      h('div', { class: 'brag-head' }, h('b', null, 'Your brag'), h('button', { type: 'button', class: 'link-btn', on: { click: () => { line = (line + 1) % (brag.lines || 1); load(); } } }, 'Try another line')),
      preview, note, err,
      h('div', { class: 'row', style: 'gap:8px;justify-content:center' }, post, h('button', { type: 'button', class: 'btn', on: { click: closed } }, 'Not this time')));
    load(); setTimeout(() => post.focus(), 50);
  };
  const closed = () => box.replaceChildren(h('button', { type: 'button', class: 'btn brag-btn', on: { click: open } }, 'Brag to the team'), h('div', { class: 'muted small' }, `Posts this card in ${where}. You see the message first.`));
  closed();
  return box;
}
function bragModal(c, brag, from) {
  let close;
  const panel = bragPanel(c, brag, { onDone: () => { from.replaceWith(h('span', { class: 'muted small' }, ' Bragged.')); setTimeout(() => close?.(), 1800); } });
  close = kudogSays({ title: `Brag about ${c.title}`, say: [`Show-off time! Let's tell the team about ${c.title}.`, 'You see the exact message before it goes out.'], mood: 'excited', body: h('div', null, h('div', { class: 'brag-card' }, cardArt(c, { size: 120 })), panel) });
  panel.querySelector('.brag-btn')?.click();
}

/** How rare a card is across the team: anonymous counts of trainees who hold it, live. Rarity moves as the program
 *  goes on: a card few trainees hold today gets more common as others earn it, and the line says so. */
const nth = (n) => { const t = ['th', 'st', 'nd', 'rd'], v = n % 100; return `${n}${t[(v - 20) % 10] || t[v] || t[0]}`; };
const RANK = ['Unclaimed', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export function rarityLine(c) {
  const r = c.rarity; if (!r) return null;
  // An earned card is never "Unclaimed" (test accounts can hold cards nobody real has yet).
  const lab = c.earned && r.n === 0 ? 'Legendary' : r.label;
  const tag = h('span', { class: `rar-tag rar-${lab.toLowerCase()}` }, lab);
  const of = `${r.n} of ${r.total} trainee${r.total > 1 ? 's' : ''}`;
  let text;
  if (c.earned) {
    const first = r.rank === 1 ? 'You were the first to earn it' : r.rank ? `You were the ${nth(r.rank)} to earn it` : null;
    const fell = r.then && RANK.indexOf(r.then) > RANK.indexOf(lab);
    if (r.n <= 1) text = 'Only you have it, for now. It gets less rare as others catch up.';
    else if (fell) text = `${of} have it now. ${first || 'You earned it'} when it was ${r.then}.`;
    else if (lab === 'Legendary' || lab === 'Epic' || lab === 'Rare') text = `Only ${of} have it so far. ${first ? `${first}. ` : ''}Good job!`;
    else text = `${of} have it. ${first ? `${first}. ` : ''}Welcome to the club.`;
  } else if (r.n === 0) text = 'Nobody has it yet. Be the first!';
  else if (lab === 'Legendary' || lab === 'Epic') text = `Only ${of} have it so far. Get it while it is still ${lab}.`;
  else text = `${of} have it so far.`;
  return h('div', { class: 'rarity', 'data-key': c.key }, tag, h('span', null, text));
}
