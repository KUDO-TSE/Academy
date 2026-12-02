// Collectibles: the trainee's card collection, the card art (original, drawn in code) and the reveal when a new
// card is earned. Cards reward real milestones; locked cards show exactly how to earn them.
import { h, api, svg, firstName, modal } from './ui.js';
import { kudogPuppet } from './kudog.js';
import { kudogNote } from './assess-ui.js';

// Each set's colours; a theme can re-point them (--set-<name>-1 / -2), the admin side keeps these.
const SET = { Journey: ['var(--set-journey-1,var(--primary-600))', 'var(--set-journey-2,var(--primary))'], Scenarios: ['var(--set-modules-1,var(--primary))', 'var(--set-modules-2,var(--teal))'], Topics: ['var(--set-topics-1,var(--c-24566b))', 'var(--set-topics-2,var(--c-3e8fa8))'], 'Hands-on': ['var(--set-hands-1,var(--c-1f6b4e))', 'var(--set-hands-2,var(--c-38a06f))'], Craft: ['var(--set-craft-1,var(--c-b8492a))', 'var(--set-craft-2,var(--coral))'], Habit: ['var(--set-habit-1,var(--c-b8860b))', 'var(--set-habit-2,var(--amber))'], Challenge: ['var(--set-habit-1,#A9790F)', 'var(--set-habit-2,#E3B23C)'] };
// Weekly challenge podium cards take the colour of their medal.
const PODIUM = { 'wk-1': ['#A9790F', '#E3B23C'], 'wk-2': ['#6E7885', '#B9C1CB'], 'wk-3': ['#8C5A2B', '#C98B4E'] };
// Display names: the Scenarios set holds one card per module, as on My progress.
const SET_NAME = { Scenarios: 'Courses', Challenge: 'Weekly Challenge' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Simple line glyphs on a 24 by 24 grid (white strokes). Generic symbols only: no product or company logos.
const G = {
  crown: '<path d="M4 17l-1-9 5 4 4-7 4 7 5-4-1 9z"/><path d="M5 20h14"/>',
  flame: '<path d="M12 21c-4 0-6.5-2.7-6.5-6.2 0-3.5 2.6-5.4 3.6-8.3 1.6 1.6 2 3.2 2 4.6 1-.7 1.8-2 2-3.6 2.6 2.1 4.4 4.6 4.4 7.3 0 3.5-2.5 6.2-5.5 6.2z"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  flag: '<path d="M6 21V4M6 4h11l-2.5 4L17 12H6"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
  build: '<rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/><rect x="8.5" y="5" width="7" height="7" rx="1"/>',
  broaden: '<circle cx="12" cy="12" r="2.5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.5 5.5l3 3M15.5 15.5l3 3M5.5 18.5l3-3M15.5 8.5l3-3"/>',
  medal: '<path d="M8 3l3.2 6M16 3l-3.2 6"/><circle cx="12" cy="15" r="5.5"/><path d="M12 12.5v5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M10 17h4"/>',
  handshake: '<path d="M3 11l4-4 4 3 3-2 7 4M7 7l-3 6 5 5 2-1 2 2 3-1 3-4M11 14l2 2M13 12l2 2"/>',
  seal: '<circle cx="12" cy="9.5" r="6"/><path d="M12 6.5l.9 1.9 2.1.3-1.5 1.5.4 2.1L12 11.3l-1.9 1 .4-2.1L9 8.7l2.1-.3z"/><path d="M8.5 14.5L7 21l5-2.5 5 2.5-1.5-6.5"/>',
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

/** One card as SVG. Earned cards are in colour; locked cards are grey, with a lock. The ring and the label at the
 *  bottom say how rare the card is (Common to Legendary). A set's hardest card, when it is Epic or Legendary, is Shiny:
 *  a holographic foil and a light sweep move across it (locked, it shows a rainbow ring, to tease). No label needed. */
export const RAR_COL = { Common: '#CFC7BC', Uncommon: '#8DBE5E', Rare: '#5B93D3', Epic: '#A26BD6', Legendary: '#F2C94C' };
export function cardArt(c, { earned = c.earned, size = 168 } = {}) {
  // Locked month cards: one face for all three months (a theme can re-point it with --mt-1 / --mt-2).
  const MT = { 'phase-1': ['var(--mt-1,#F1F8FD)', 'var(--mt-2,#DCEEFA)'], 'phase-2': ['var(--mt-1,#FFF9EC)', 'var(--mt-2,#FBEBC4)'], 'phase-3': ['var(--mt-1,#EFF8F3)', 'var(--mt-2,#D3EEDF)'] };
  const [c1, c2] = earned ? (PODIUM[c.key] || SET[c.set]) : MT[c.key] || ['var(--n-50)', 'var(--n-150)'];
  const fg = earned ? 'var(--white)' : 'var(--n-400)', fgt = earned ? 'var(--white)' : 'var(--n-500)';
  const lab = c.rarity?.label || 'Common';
  const id = `g${c.key.replace(/[^a-z0-9]/gi, '')}${earned ? 'e' : 'l'}${Math.random().toString(36).slice(2, 6)}`;
  const shiny = !!c.shiny;
  const ring = earned ? RAR_COL[lab] : shiny ? `url(#${id}h)` : 'var(--border)';
  const title = c.title.length > 20 ? `${c.title.slice(0, 19)}…` : c.title;
  const star = (x, y, k, o) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -5l1.4 3.6 3.6 1.4-3.6 1.4L0 5l-1.4-3.6L-5 0l3.6-1.4z" fill="var(--white)" opacity="${o}"/>`;
  const sparkle = earned && (lab === 'Epic' || lab === 'Legendary') ? `${star(130, 33, 1, 0.9)}${star(30, 60, 0.7, 0.7)}` : '';
  const pillW = Math.round(16 + lab.length * 6.6), pill = earned ? lab : 'Locked', pw = earned ? pillW : 56;
  const holo = `<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
      <stop offset="0" stop-color="#FF7AB6"/><stop offset=".2" stop-color="#FFD36E"/><stop offset=".4" stop-color="#8AF5B0"/><stop offset=".6" stop-color="#6EC8FF"/><stop offset=".8" stop-color="#B58CFF"/><stop offset="1" stop-color="#FF7AB6"/>
      ${earned ? '<animateTransform attributeName="gradientTransform" type="translate" values="-0.6 -0.6;0.6 0.6;-0.6 -0.6" dur="6s" repeatCount="indefinite"/>' : ''}</linearGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      ${earned ? '<animateTransform attributeName="gradientTransform" type="translate" values="-1.2 0;1.2 0;1.2 0" keyTimes="0;.6;1" dur="3.6s" repeatCount="indefinite"/>' : ''}</linearGradient>`;
  return svg(`<svg viewBox="0 0 160 214" width="${size}" height="${Math.round(size * 214 / 160)}" role="img" aria-label="${esc(c.title)}, ${earned ? lab : 'locked'}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>${shiny ? holo : ''}
      <clipPath id="${id}c"><rect x="3" y="3" width="154" height="208" rx="16"/></clipPath></defs>
    <rect x="3" y="3" width="154" height="208" rx="16" fill="url(#${id})" stroke="${ring}" stroke-width="5"/>
    ${shiny && earned ? `<g clip-path="url(#${id}c)"><rect x="3" y="3" width="154" height="208" fill="url(#${id}h)" opacity=".42" style="mix-blend-mode:overlay"/><rect x="-40" y="3" width="240" height="208" fill="url(#${id}g)" opacity=".5" transform="rotate(-20 80 107)" style="mix-blend-mode:soft-light"/></g>` : ''}
    <rect x="12" y="12" width="136" height="190" rx="11" fill="none" stroke="${fg}" stroke-opacity=".22"/>
    <text x="20" y="32" font-size="11" font-weight="700" fill="${fgt}" fill-opacity=".9">${esc(SET_NAME[c.set] || c.set)}</text>

    
    <circle cx="80" cy="92" r="40" fill="var(--white)" fill-opacity="${earned ? 0.16 : 0.7}" stroke="${earned ? RAR_COL[lab] : 'var(--border)'}" stroke-width="3"/>
    <g transform="translate(56 68) scale(2)" fill="none" stroke="${fg}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="${earned ? 1 : 0.55}">${G[c.glyph] || G.spark}</g>
    ${earned ? '' : '<g transform="translate(104 116)"><circle r="13" fill="var(--n-500)"/><rect x="-6" y="-2" width="12" height="9" rx="2" fill="var(--white)"/><path d="M-3.5 -2v-3a3.5 3.5 0 017 0v3" fill="none" stroke="var(--white)" stroke-width="2"/></g>'}
    <text x="80" y="160" font-size="15" font-weight="800" fill="${fgt}" text-anchor="middle">${esc(title)}</text>
    <rect x="${80 - pw / 2}" y="174" width="${pw}" height="18" rx="9" fill="${earned ? RAR_COL[lab] : 'var(--white)'}"/><text x="80" y="186.5" font-size="11" font-weight="800" fill="var(--ink-900)" text-anchor="middle">${pill}</text>
    ${sparkle}
  </svg>`);
}


/** The "My Collection" page. */
export async function collectionView() {
  const d = await api('GET', '/api/me/collectibles');
  const sets = ['Journey', 'Scenarios', 'Topics', 'Hands-on', 'Craft', 'Challenge', 'Habit'];
  const intro = { Journey: 'The milestones of your Program, from your first connection to KUDO Champion.', Scenarios: 'One card per course. Your readiness combines your initial assessment results and your Academy tests; at least one course step, test or sandbox exercise on the scenario must be done in the Academy.', Topics: 'One card per cross-cutting course: reach your target on its course test, first attempt.', 'Hands-on': 'Sandbox exercises on the replica of the KUDO screens: finish them, pass them, then do them fast, flawless and all of them.', Craft: 'Work done well: tests passed first time, perfect scores, best calls, clear explanations, honest judgement, progress.', Challenge: 'My Weekly Challenge: make the podium (most correct answers, then the fastest time), keep coming back to it, win it again and again.', Habit: 'Steady practice over your Program: come back every week, and keep the streak going.' };
  const pct = Math.round((d.earned / d.total) * 100);
  const bySet = sets.map((st) => { const cs = d.cards.filter((c) => c.set === st); return { st, cs, got: cs.filter((c) => c.earned).length }; });
  // My Collection is a card binder: an index tab per set; opening a tab turns the binder to that set's pages. The
  // binder never changes size: every page holds six sleeves (two rows of three), empty sleeves included, and a set
  // fills the left page first. Take a card out of its sleeve (click) to see it big, with its story.
  const PER = 6;
  // Taking a card out: it slides up out of its sleeve, then comes to you, turning slightly, and grows; its story
  // appears beside it. Closing puts it back in its sleeve the same way.
  const detail = (c, from) => {
    const src = from?.querySelector('.bd-sleeve svg');
    const still = !src || matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
    // The card's story, in the Academy's voice: what it is, how it was earned (or how to earn it), when, how rare.
    const lab = c.rarity?.label || null;
    const cheer = c.shiny && c.earned ? 'The hardest card of its set. I am so proud of you!' : c.shiny ? 'The hardest card of this set. Worth every effort!' : !c.earned ? 'One more for the binder. You can do it!'
      : ['Legendary', 'Epic'].includes(lab) ? 'One of the rarest cards around. Paw-some!' : lab === 'Rare' ? 'Not many have this one. Good job!' : 'A fine card for your binder.';
    const info = h('div', { class: 'bd-detail-t' },
      h('h2', null, c.title),
      h('div', { class: 'bd-sec' }, h('span', { class: 'bd-k' }, c.earned ? 'How you earned it' : 'How to earn it'), h('p', null, c.earn)),
      !c.earned && c.progress ? h('div', { class: 'bd-sec' }, h('span', { class: 'bd-k' }, 'Where you are'), h('p', null, c.progress)) : null,
      c.earned ? h('div', { class: 'bd-sec' }, h('span', { class: 'bd-k' }, 'Earned on'), h('p', null, new Date(c.earned_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), c.live ? '. You keep it while every new exercise is passed.' : '')) : null,
      kudogNote(cheer),
      c.earned && d.brag?.on && !c.bragged ? h('button', { type: 'button', class: 'btn primary brag-link', on: { click: (e) => bragModal(c, d.brag, e.currentTarget) } }, 'Brag about it') : c.earned && c.bragged ? h('p', { class: 'bd-q' }, 'It is on the Team wall.') : null);
    const slot = h('div', { class: 'bd-slot' });
    const closeBtn = h('button', { type: 'button', class: 'bd-x', 'aria-label': 'Put the card back in its sleeve' }, '×');
    const ov = h('div', { class: 'bd-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': c.title },
      h('div', { class: 'bd-stage' }, slot, info, closeBtn));
    document.body.append(ov);
    const art = cardArt(c, { size: 240 });
    let fly = null, closing = false;
    // Two moves. 1) The card slides straight up out of its sleeve: a small tug, then out; the plastic film stays in
    // front of the part still inside. 2) Free of the sleeve, it comes to you, turning slightly and growing.
    const OUT = -0.86; // how far it rises: most of its height clears the sleeve's mouth
    const slideKeys = [{ transform: 'translateY(0)' }, { transform: 'translateY(-4%)', offset: 0.18 }, { transform: 'translateY(-3%)', offset: 0.3 }, { transform: `translateY(${OUT * 100}%)` }];
    const flyKeys = (r, t) => {
      const dx = t.left + t.width / 2 - (r.left + r.width / 2), dy = t.top + t.height / 2 - (r.top + r.height / 2), sc = t.width / r.width;
      return [{ transform: 'translate(0,0) rotate(0) scale(1)' },
        { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 40}px) rotate(-6deg) scale(${1 + (sc - 1) * 0.5})`, offset: 0.5 },
        { transform: `translate(${dx}px,${dy}px) rotate(0) scale(${sc})` }];
    };
    const pocketEl = from;
    if (still) { slot.append(art); ov.classList.add('is-in'); }
    else {
      pocketEl.classList.add('is-out');
      src.getAnimations().forEach((x) => x.cancel());
      src.animate(slideKeys, { duration: 420, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'forwards' }).onfinish = () => {
        if (closing) return;
        const r = src.getBoundingClientRect(), t = slot.getBoundingClientRect();
        fly = h('div', { class: 'bd-fly', style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px` }, src.cloneNode(true));
        document.body.append(fly);
        src.style.visibility = 'hidden';
        ov.classList.add('is-in');
        fly.animate(flyKeys(r, t), { duration: 560, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' }).onfinish = () => {
          slot.append(art); fly.remove(); fly = null; ov.classList.add('is-landed');
        };
      };
    }
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    function close() {
      if (closing) return; closing = true;
      document.removeEventListener('keydown', onKey, true);
      const done = () => { ov.remove(); fly?.remove(); if (src) { src.style.visibility = ''; src.getAnimations().forEach((x) => x.cancel()); } pocketEl?.classList.remove('is-out'); from?.focus({ preventScroll: true }); };
      if (still || !src?.isConnected) { done(); return; }
      // Back the same way: it flies to just above its sleeve, then slides down into it.
      const r = src.getBoundingClientRect(), t = slot.getBoundingClientRect();
      fly?.remove();
      fly = h('div', { class: 'bd-fly', style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px` }, src.cloneNode(true));
      fly.firstChild.style.visibility = ''; fly.firstChild.getAnimations?.().forEach((x) => x.cancel());
      document.body.append(fly); art.style.visibility = 'hidden';
      ov.classList.remove('is-in', 'is-landed');
      fly.animate(flyKeys(r, t).reverse(), { duration: 500, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).onfinish = () => {
        fly.remove(); fly = null; src.style.visibility = '';
        src.animate([{ transform: `translateY(${OUT * 100}%)` }, { transform: 'translateY(2%)', offset: 0.85 }, { transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = done;
      };
    }
    closeBtn.addEventListener('click', close);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', onKey, true);
    addEventListener('hashchange', () => { if (!closing) { closing = true; ov.remove(); fly?.remove(); } }, { once: true });
    setTimeout(() => closeBtn.focus({ preventScroll: true }), 50);
  };
  const pocket = (c) => c ? h('button', { type: 'button', class: `coll-card bd-pocket ${c.earned ? 'earned' : 'locked'}${c.shiny ? ' is-shiny' : ''}${c.isNew ? ' is-new' : ''}${/^phase-\d$/.test(c.key) ? ` m${c.key.slice(6)}` : ''}`, 'data-set': c.set, 'aria-label': `${c.title}${c.earned ? '' : ', locked'}. Open the card`, on: { click: (e) => detail(c, e.currentTarget) } },
    h('span', { class: 'bd-sleeve' }, cardArt(c, { size: 120 }), h('span', { class: 'bd-film', 'aria-hidden': 'true' })),
    h('span', { class: 'bd-lab' }, c.earned ? `Earned ${new Date(c.earned_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'To earn'))
    : h('span', { class: 'bd-pocket is-empty', 'aria-hidden': 'true' }, h('span', { class: 'bd-sleeve' }), h('span', { class: 'bd-lab' }, ' '));
  const sleeves = (list) => h('div', { class: 'bd-pockets' }, Array.from({ length: PER }, (_, k) => pocket(list[k])));
  // No index on top: you leaf through the binder. "Next page" (in KUDOG's hand) at the bottom right turns the right
  // page over the rings, a real leaf with the next set's left page on its back; "Previous page" at the bottom left
  // turns back. One set per spread.
  const grid = h('div', { class: 'bd-book' });
  const say = h('p', { class: 'sr', 'aria-live': 'polite' });
  let idx = Math.max(0, bySet.findIndex((x) => x.cs.some((c) => c.isNew))), busy = false;
  const turn = (dir) => h('button', { type: 'button', class: `bd-turn ${dir}`, on: { click: () => flip(dir === 'next' ? 1 : -1) } },
    dir === 'next' ? ['Next page', h('span', { 'aria-hidden': 'true' }, ' →')] : [h('span', { 'aria-hidden': 'true' }, '← '), 'Previous page']);
  const leftPage = (i) => {
    const { st, cs, got } = bySet[i];
    return h('div', { class: 'bd-page bd-left' },
      h('div', { class: 'bd-head' }, h('h2', null, SET_NAME[st] || st), h('span', { class: 'bd-count' }, got === cs.length ? 'Complete!' : `${got} of ${cs.length}`)),
      sleeves(cs.slice(0, PER)),
      i > 0 ? turn('prev') : null,
      h('span', { class: 'bd-folio' }, String(i * 2 + 1)));
  };
  const rightPage = (i) => {
    const { st, cs } = bySet[i];
    return h('div', { class: 'bd-page bd-right' },
      h('p', { class: 'bd-intro' }, intro[st]),
      sleeves(cs.slice(PER, PER * 2)),
      i < bySet.length - 1 ? turn('next') : h('button', { type: 'button', class: 'bd-turn next is-close', on: { click: () => closeBinder() } }, 'Close my binder', h('span', { 'aria-hidden': 'true' }, ' ✓')),
      h('span', { class: 'bd-folio' }, String(i * 2 + 2)));
  };
  const rings = () => h('div', { class: 'bd-rings', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const render = () => { grid.replaceChildren(leftPage(idx), rings(), rightPage(idx)); say.textContent = `${SET_NAME[bySet[idx].st] || bySet[idx].st}, page ${idx * 2 + 1}`; };
  function flip(step) {
    const to = idx + step;
    if (busy || to < 0 || to >= bySet.length) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width: 860px)').matches || !Element.prototype.animate;
    if (still) { idx = to; render(); grid.querySelector(step > 0 ? '.bd-left' : '.bd-right')?.scrollIntoView({ block: 'nearest' }); return; }
    busy = true;
    const fwd = step > 0;
    const oldPage = grid.querySelector(fwd ? '.bd-right' : '.bd-left');
    // Under the leaf: the page that is uncovered as it turns. On the leaf: the page you turn (front) and, on its
    // back, the page that lands on the other side.
    const under = fwd ? rightPage(to) : leftPage(to);
    const front = oldPage.cloneNode(true), back = fwd ? leftPage(to) : rightPage(to);
    const r = oldPage.getBoundingClientRect(), g = grid.getBoundingClientRect();
    oldPage.replaceWith(under);
    const shadeF = h('span', { class: 'bd-shade' }), shadeB = h('span', { class: 'bd-shade' });
    const leaf = h('div', { class: `bd-leaf ${fwd ? 'fwd' : 'back'}`, style: `left:${r.left - g.left}px;top:${r.top - g.top}px;width:${r.width}px;height:${r.height}px;transform-origin:${fwd ? '-32px' : `${r.width + 32}px`} 50%` },
      h('div', { class: 'bd-face front' }, front, shadeF), h('div', { class: 'bd-face back' }, back, shadeB));
    const cast = h('span', { class: `bd-cast ${fwd ? 'on-right' : 'on-left'}` });
    under.append(cast);
    grid.append(leaf);
    const T = 1000, ease = 'cubic-bezier(.45,.05,.3,1)';
    leaf.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${fwd ? -90 : 90}deg) translateZ(18px)`, offset: 0.5 }, { transform: `rotateY(${fwd ? -180 : 180}deg)` }], { duration: T, easing: ease });
    shadeF.animate([{ opacity: 0 }, { opacity: 0.45 }], { duration: T / 2, easing: 'ease-in', fill: 'forwards' });
    shadeB.animate([{ opacity: 0.45 }, { opacity: 0.45, offset: 0.5 }, { opacity: 0 }], { duration: T, easing: 'ease-out', fill: 'forwards' });
    cast.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: T, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => { idx = to; render(); busy = false; grid.querySelector(fwd ? '.bd-right .bd-turn' : '.bd-left .bd-turn')?.focus({ preventScroll: true }); }, T + 20);
  }
  render();
  // The binder starts closed: its leather front cover, with the gold title. Click (or Enter) and the cover swings open
  // over the rings, the binder sliding to the middle as it opens.
  const binder = h('section', { class: 'binder is-closed', 'aria-label': 'My card binder' }, say,
    h('div', { class: 'bd-cover' }, ['tl', 'tr', 'bl', 'br'].map((k) => h('span', { class: `bd-corner ${k}`, 'aria-hidden': 'true' })), grid));
  // The trainee's first name, engraved on the gold bone of the cover.
  const nameTag = h('b', { class: 'eng bd-ff-name' });
  api('GET', '/api/auth/me').then((m) => { nameTag.textContent = firstName(m?.user?.name); }).catch(() => {});
  const front = h('button', { type: 'button', class: 'bd-front', 'aria-label': `Open my binder: ${d.earned} of ${d.total} cards collected` },
    h('span', { class: 'bd-ff' },
      h('span', { class: 'bd-ff-spine', 'aria-hidden': 'true' }),
      h('span', { class: 'bd-ff-c tr', 'aria-hidden': 'true' }), h('span', { class: 'bd-ff-c br', 'aria-hidden': 'true' }),
      h('span', { class: 'bd-ff-in' },
        h('span', { class: 'bd-ff-medalw' }, h('img', { class: 'bd-ff-medal', src: '/hall/medal.webp', alt: '' }), nameTag),
        h('b', { class: 'bd-ff-t' }, 'My Collection'),
        h('span', { class: 'bd-ff-n' }, `${d.earned} of ${d.total} cards`),
        h('span', { class: 'bd-ff-go' }, 'Open my binder', h('span', { 'aria-hidden': 'true' }, ' →')))),
    h('span', { class: 'bd-fb', 'aria-hidden': 'true' }));
  binder.append(front);
  const openBinder = () => {
    if (!binder.classList.contains('is-closed') || binder.classList.contains('is-opening')) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
    const done = () => { binder.classList.remove('is-closed', 'is-opening'); front.hidden = true; grid.querySelector('.bd-turn')?.focus({ preventScroll: true }); };
    if (still) { done(); return; }
    binder.classList.add('is-opening'); front.hidden = false;
    const narrow = matchMedia('(max-width: 860px)').matches, T = 1150, ease = 'cubic-bezier(.45,.05,.25,1)';
    front.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${narrow ? -100 : -180}deg)` }], { duration: T, easing: ease, fill: 'forwards' });
    // The left page stays hidden until the cover lies flat over it, then the cover's inside fades to show it.
    if (!narrow) {
      binder.animate([{ transform: 'translateX(-25%)' }, { transform: 'translateX(0)' }], { duration: T, easing: ease, fill: 'forwards' });
      binder.querySelector('.bd-cover').animate([{ clipPath: 'inset(0 0 0 50%)' }, { clipPath: 'inset(0 0 0 50%)', offset: 0.97 }, { clipPath: 'inset(0 0 0 0%)', offset: 0.975 }, { clipPath: 'inset(0 0 0 0%)' }], { duration: T, easing: ease, fill: 'forwards' });
    }
    // The fade at the end is on the cover's faces, not on the cover itself (opacity on it would flatten the 3D turn).
    front.querySelectorAll('.bd-ff, .bd-fb').forEach((f) => f.animate([{ opacity: 1 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], { duration: T + 200, fill: 'forwards' }));
    setTimeout(() => {
      binder.getAnimations().forEach((a) => a.cancel()); binder.querySelector('.bd-cover').getAnimations().forEach((a) => a.cancel()); done(); }, T + 220);
  };
  // Closing: the cover swings back over the pages and the binder slides back to the middle, then it opens on the
  // first page next time.
  function closeBinder() {
    if (binder.classList.contains('is-closed') || binder.classList.contains('is-opening')) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
    const done = () => {
      binder.getAnimations().forEach((a) => a.cancel()); binder.querySelector('.bd-cover').getAnimations().forEach((a) => a.cancel());
      front.getAnimations().forEach((a) => a.cancel()); front.querySelectorAll('.bd-ff, .bd-fb').forEach((f) => f.getAnimations().forEach((a) => a.cancel()));
      binder.classList.remove('is-opening'); binder.classList.add('is-closed'); idx = 0; render(); front.focus({ preventScroll: true });
    };
    front.hidden = false;
    if (still) { done(); return; }
    binder.classList.add('is-opening');
    const narrow = matchMedia('(max-width: 860px)').matches, T = 1150, ease = 'cubic-bezier(.45,.05,.25,1)';
    front.querySelectorAll('.bd-ff, .bd-fb').forEach((f) => f.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1 }], { duration: T, fill: 'forwards' }));
    front.animate([{ transform: `rotateY(${narrow ? -100 : -180}deg)` }, { transform: 'rotateY(0deg)' }], { duration: T, easing: ease, fill: 'forwards' });
    if (!narrow) {
      binder.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-25%)' }], { duration: T, easing: ease, fill: 'forwards' });
      binder.querySelector('.bd-cover').animate([{ clipPath: 'inset(0 0 0 0%)' }, { clipPath: 'inset(0 0 0 0%)', offset: 0.03 }, { clipPath: 'inset(0 0 0 50%)', offset: 0.035 }, { clipPath: 'inset(0 0 0 50%)' }], { duration: T, easing: ease, fill: 'forwards' });
    }
    setTimeout(done, T + 30);
  }
  front.addEventListener('click', openBinder);
  // A click anywhere outside the open binder closes it (not on a card taken out of it, a pop-up, KUDOG's chat or
  // the menu, which have their own job). The listener goes with the page.
  const outside = (e) => {
    if (!binder.isConnected) { document.removeEventListener('pointerdown', outside, true); return; }
    if (binder.classList.contains('is-closed') || binder.contains(e.target)) return;
    if (e.target.closest?.('.overlay, [role="dialog"], [role="alertdialog"], .bd-fly, .tour-layer, .kg')) return;
    closeBinder();
  };
  document.addEventListener('pointerdown', outside, true);
  const page = h('div', { class: 'page coll-page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'My Collection')),
      h('div', { class: 'bd-total', role: 'group', 'aria-label': `${d.earned} of ${d.total} cards collected` },
        h('div', { class: 'csn-fig' }, h('b', null, String(d.earned)), h('span', null, `of ${d.total} cards collected`)),
        h('span', { class: 'bar' }, h('i', { style: `width:${pct}%` })))),
    binder);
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
      h('div', null, h('h2', null, 'My Collection'), h('p', { class: 'sub', style: 'margin:2px 0 8px' }, `${d.earned} of ${d.total} cards collected.${next ? ` Next up: ${next.title} (${next.earn.replace(/\.$/, '').toLowerCase()}).` : ''}`),
        h('a', { class: 'btn sm', href: '#collection' }, 'See all cards')),
      h('div', { class: 'coll-mini' }, latest.map((c) => cardArt(c, { size: 84 })))));
  })().catch(() => {});
  return box;
}

/** Rest time (rule, 2 Dec 2026): a card is never revealed in the middle of something. Not inside a course, a sandbox,
 *  a final refresher or the survey, not while the Weekly Challenge is open, not over a dialog or the guided tour.
 *  Earned cards wait (they stay new) and appear on the next calm page: Home, My Courses, My Results, and so on. */
const BUSY = /^(module-|sandbox-|refresh-|survey|challenge|session-|preview|pview-)/;
export const isRestTime = () => {
  const r = (location.hash || '#programme').slice(1).replace(/^me-/, '');
  return !BUSY.test(r) && !document.querySelector('.tour-layer, .overlay, .nr-ov, .cm-tip');
};

/** At rest time: if a new card was earned, reveal it. */
let revealing = false;
export async function revealNew() {
  if (revealing || !isRestTime()) return; revealing = true;
  try {
    const d = await api('GET', '/api/me/collectibles');
    const fresh = d.cards.filter((c) => c.isNew);
    if (!fresh.length || !isRestTime()) return;
    // The very first card: KUDOG says so, and once it is closed he points to My Collection.
    const first = d.earned === fresh.length;
    await api('POST', '/api/me/collectibles/seen');
    let i = 0;
    // KUDOG presents each new card: light rays turn behind it, the card flips over, KUDOG says a word in his hand.
    const stage = h('div', { class: 'nr-stage' });
    const dog = kudogPuppet({ size: 96 });
    const line = h('p', { class: 'nr-say' });
    const ov = h('div', { class: 'nr-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'New card collected' }, h('div', { class: 'nr-box' }, stage));
    let toBinder = false;
    const close = () => { ov.classList.add('is-out'); setTimeout(() => { ov.remove(); dog.stop(); if (first && !toBinder && location.hash.replace(/^#(me-)?/, '') !== 'collection') pointToCollection(); }, 260); window.removeEventListener('hashchange', close); document.removeEventListener('keydown', onKey, true); };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    window.addEventListener('hashchange', close); document.addEventListener('keydown', onKey, true);
    const show = () => {
      const c = fresh[i];
      const r = c.rarity;
      line.textContent = c.shiny ? `Woof woof! ${c.title} is the hardest card of its set. And it is yours!`
        : r && ['Epic', 'Legendary'].includes(r.label) ? `Woof! An ${r.label === 'Epic' ? 'Epic' : 'Legendary'} card! One of the hardest to get.`
          : r && r.label === 'Rare' ? 'Woof! A Rare one. Not easy to get. Good job!'
            : i ? 'Another one for your binder!' : first ? 'Woof! Your very first card! It goes in your binder.' : 'Woof! A new card for your binder!';
      setTimeout(() => dog.mood('excited'), 200);
      const flip = h('div', { class: 'flip nr-flip' }, h('div', { class: 'flip-in' }, h('div', { class: 'flip-back' }, cardArt({ ...c, title: '?', glyph: 'spark', shiny: false }, { earned: false, size: 220 })), h('div', { class: 'flip-front' }, cardArt(c, { earned: true, size: 220 }))));
      const next = i < fresh.length - 1;
      stage.replaceChildren(
        h('div', { class: 'nr-top' }, h('div', { class: 'nr-dog' }, dog.el), line),
        h('div', { class: `nr-card nrg-${(r?.label || 'Common').toLowerCase()}${c.shiny ? ' is-shiny' : ''}` }, h('span', { class: 'nr-rays', 'aria-hidden': 'true' }), flip, confetti()),
        h('h2', { class: 'nr-t' }, c.title),
        h('p', { class: 'nr-earn' }, c.earn),
        fresh.length > 1 ? h('div', { class: 'nr-dots', 'aria-label': `New card ${i + 1} of ${fresh.length}` }, fresh.map((_, k) => h('i', { class: k === i ? 'on' : k < i ? 'seen' : '' }))) : '',
        h('div', { class: 'nr-acts' },
          next ? h('button', { type: 'button', class: 'btn primary', on: { click: () => { i++; show(); } } }, 'Next card') : h('button', { type: 'button', class: 'btn primary', on: { click: close } }, 'Keep going'),
          h('a', { class: 'nr-link', href: '#collection', on: { click: () => { toBinder = true; close(); } } }, 'See it in my binder')),
        d.brag?.on && !c.bragged ? bragPanel(c, d.brag) : '');
      requestAnimationFrame(() => setTimeout(() => flip.classList.add('on'), 160));
      setTimeout(() => stage.querySelector('.nr-acts .btn')?.focus({ preventScroll: true }), 60);
    };
    document.body.append(ov); requestAnimationFrame(() => ov.classList.add('is-in')); dog.start(); show(); window.dispatchEvent(new CustomEvent('kudog', { detail: 'excited' }));
  } catch { /* never block the page */ } finally { revealing = false; }
}
/** First card only: KUDOG points at My Collection in the menu (the sidebar, or the bottom bar on a phone), with a
 *  pulsing ring on the link. Closes on Got it, on Escape, on any page change, or by opening My Collection. */
function pointToCollection() {
  const link = [...document.querySelectorAll('.tabbar a[href="#collection"], .nav a[href="#collection"]')].find((a) => a.offsetParent && a.getClientRects().length);
  if (!link) return;
  link.classList.add('cm-spot');
  const go = h('a', { class: 'btn primary sm', href: '#collection' }, 'Show me');
  const ok = h('button', { type: 'button', class: 'btn sm' }, 'Got it');
  const tip = h('div', { class: 'cm-tip', role: 'dialog', 'aria-label': 'Where your cards live' },
    h('img', { class: 'cm-tip-dog', src: '/kudog-face.webp', alt: '' }),
    h('div', null, h('p', { class: 'cm-tip-say' }, 'Psst! Every card you earn lands in My Collection: your binder, the cards still to win, and Brag about it for the Team wall.'),
      h('div', { class: 'row', style: 'gap:8px;margin-top:8px' }, go, ok)));
  const end = () => { link.classList.remove('cm-spot'); tip.remove(); window.removeEventListener('hashchange', end); document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', place); };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); end(); } };
  const place = () => {
    const r = link.getBoundingClientRect(), bottom = !!link.closest('.tabbar');
    tip.classList.toggle('up', bottom);
    if (bottom) { tip.style.left = `${Math.max(8, Math.min(window.innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2))}px`; tip.style.top = `${r.top - tip.offsetHeight - 14}px`; tip.style.setProperty('--ax', `${r.left + r.width / 2 - tip.offsetLeft}px`); }
    else { tip.style.left = `${r.right + 14}px`; tip.style.top = `${Math.max(8, r.top + r.height / 2 - 40)}px`; }
  };
  ok.addEventListener('click', end); go.addEventListener('click', () => setTimeout(end, 0)); link.addEventListener('click', end, { once: true });
  window.addEventListener('hashchange', end); document.addEventListener('keydown', onKey, true); window.addEventListener('resize', place);
  document.body.append(tip); place(); requestAnimationFrame(() => { tip.classList.add('is-in'); ok.focus({ preventScroll: true }); });
  window.dispatchEvent(new CustomEvent('kudog', { detail: 'excited' }));
}
function confetti() {
  const cols = ['var(--coral)', 'var(--amber)', 'var(--teal)', 'var(--c-2f7a45)', 'var(--primary)'];
  return h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 26 }, (_, k) => h('i', { style: `left:${(k * 37) % 100}%;background:${cols[k % cols.length]};animation-delay:${(k % 7) * 0.06}s;transform:rotate(${k * 29}deg)` })));
}

/** Brag about it: share one earned card on the Team wall, inside the Academy. KUDOG writes the announcement (a line
 *  at random, fitted to the card); the trainee sees it first, can ask for another line and add one of their own. */
export function bragPanel(c, brag, { onDone, head = true } = {}) {
  let line = null;
  const box = h('div', { class: 'brag' });
  const note = h('input', { type: 'text', maxlength: 140, 'aria-label': 'Your own line (optional)', placeholder: 'Add your own line (optional)' });
  const say = h('span', { class: 'brag-say' });
  const err = h('div', { class: 'err-line', role: 'alert' });
  const load = async () => {
    err.textContent = '';
    try { const r = await api('GET', `/api/me/collectibles/${encodeURIComponent(c.key)}/brag${line ? `?after=${line}` : ''}`); line = r.line; say.textContent = r.text; say.classList.remove('is-new'); void say.offsetWidth; say.classList.add('is-new'); }
    catch (e) { err.textContent = e.message; }
  };
  const post = h('button', { type: 'button', class: 'btn primary', on: { click: async () => {
    post.disabled = true; err.textContent = '';
    try {
      await api('POST', `/api/me/collectibles/${encodeURIComponent(c.key)}/brag`, { line, note: note.value });
      c.bragged = true;
      box.replaceChildren(kudogNote('On the wall! Everyone will see it on their Home. Now we wait for the Paw fives.'));
      box.firstChild.classList.add('brag-done'); box.firstChild.setAttribute('role', 'status');
      onDone?.(); window.dispatchEvent(new CustomEvent('kudog', { detail: 'excited' }));
    } catch (e) { err.textContent = e.message; post.disabled = false; }
  } } }, 'Put it on the Team wall');
  const open = () => {
    box.replaceChildren(
      h('div', { class: 'brag-head' }, head ? kudogNote(BRAG_SAY) : h('span'), h('button', { type: 'button', class: 'brag-shuffle', on: { click: load } }, '↻ Another line')),
      h('div', { class: 'brag-msg' }, h('img', { class: 'brag-face', src: '/kudog-face.webp', alt: '' }), h('div', null, h('b', null, 'KUDOG'), say)), note, err,
      h('div', { class: 'row', style: 'gap:8px;justify-content:center' }, post, h('button', { type: 'button', class: 'btn', on: { click: closed } }, 'Not this time')));
    load(); setTimeout(() => post.focus(), 50);
  };
  const closed = () => box.replaceChildren(h('button', { type: 'button', class: 'btn brag-btn', on: { click: open } }, 'Brag about it'), h('p', { class: 'brag-sub' }, 'KUDOG announces it on the Team wall. You see his words first.'));
  closed();
  return box;
}
const BRAG_SAY = 'Let me brag about it on the Team wall for you!';
// The brag pop-up: the card, then KUDOG offering to brag (he writes the post), then his post as it will appear.
function bragModal(c, brag, from) {
  const dog = kudogPuppet({ size: 74 });
  let close;
  const panel = bragPanel(c, brag, { head: false, onDone: () => { from.replaceWith(h('p', { class: 'bd-q' }, 'It is on the Team wall.')); setTimeout(() => close?.(), 1800); } });
  // The card is what the trainee looks at: big, on its own. KUDOG, his offer and his post share one section beside it.
  const body = h('div', { class: 'brag-m' },
    h('div', { class: `brag-card brag-hero${c.shiny ? ' is-shiny' : ''}` }, cardArt(c, { size: 260 })),
    h('section', { class: 'brag-box' },
      h('div', { class: 'kd-says brag-kd' }, dog.el, h('p', { class: 'brag-kd-say' }, BRAG_SAY)),
      panel));
  close = modal(`Brag about ${c.title}`, body, { cls: 'kd-modal brag-modal', onClose: () => dog.stop() });
  dog.start(); setTimeout(() => dog.mood('excited'), 250);
  panel.querySelector('.brag-btn')?.click();
}

/** How rare a card is: from how hard it is to obtain (effort, time, the cards it needs first, luck or competition),
 *  worked out on the server. Never from how many trainees hold it. */
export function rarityLine(c) {
  const r = c.rarity; if (!r) return null;
  return h('div', { class: 'rarity', 'data-key': c.key }, h('span', { class: `rar-tag rar-${r.label.toLowerCase()}` }, r.label), h('span', null, r.why));
}
