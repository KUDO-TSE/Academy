// The Team wall: KUDOG announces the cards trainees choose to share ("Brag about it" on a card). Its own page (wallView,
// #wall, in the menu after My Collection, with a dot when something is new) and, in short, on Home (wallTeaser). Others send a Paw five: one per person, tap again
// to take it back, never on your own post. Admins can remove a post. Everything stays inside the Academy.
import { h, api } from './ui.js';
import { cardArt } from './collectibles.js';
import { kudogNote } from './assess-ui.js';
import { kudogConfirm } from './kudog.js';

const PAW = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="currentColor"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><ellipse cx="5.6" cy="10.6" rx="2.1" ry="2.6"/><ellipse cx="9.4" cy="6.4" rx="2.1" ry="2.7"/><ellipse cx="14.6" cy="6.4" rx="2.1" ry="2.7"/><ellipse cx="18.4" cy="10.6" rx="2.1" ry="2.6"/></g></svg>';
const pawIcon = () => { const t = document.createElement('template'); t.innerHTML = PAW; return t.content.firstChild; };

/** "just now", "5 minutes ago", "yesterday", "3 days ago", then the date. */
export function ago(at) {
  const s = Math.max(0, (Date.now() - new Date(at).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) { const m = Math.floor(s / 60); return `${m} minute${m > 1 ? 's' : ''} ago`; }
  if (s < 86400) { const n = Math.floor(s / 3600); return `${n} hour${n > 1 ? 's' : ''} ago`; }
  const d = Math.floor(s / 86400);
  if (d === 1) return 'yesterday';
  if (d < 7) return `${d} days ago`;
  return new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}
const pawLine = (paws) => {
  const total = paws.reduce((a, p) => a + p.n, 0);
  const who = total === 1 ? 'Someone sent you a Paw five' : `${total} Paw fives came in`;
  const cards = paws.map((p) => (paws.length > 1 ? `${p.title} (${p.n})` : p.title));
  return `${who} for ${cards.length > 1 ? `${cards.slice(0, -1).join(', ')} and ${cards.at(-1)}` : cards[0]}. Woof!`;
};

// The Team wall page (redesign, 6 Dec 2026): it never grows past one screen. A board of fixed size holds the six
// newest posts as pinned notes, KUDOG beside it with his marker; the post you pick shows in full beside the board
// (KUDOG's line, the trainee's own words, the Paw five); every other post is one line in "Earlier on the wall",
// by week, eight at a time.
const BOARD_SLOTS = 6;
const weekOf = (at) => { const d = (Date.now() - new Date(at).getTime()) / 864e5; return d < 7 ? 'This week' : d < 14 ? 'Last week' : 'Earlier'; };

/** The Paw five button, shared by the post in full and the rows. */
function pawButton(p, { compact = false, onChange } = {}) {
  const count = h('span', { class: 'tw-n' }, p.paws ? String(p.paws) : '');
  const label = () => (p.mine ? `${p.paws} Paw five${p.paws === 1 ? '' : 's'} for your card` : p.pawed ? `You sent ${p.who} a Paw five. ${p.paws} in all. Tap to take it back.` : `Send ${p.who} a Paw five`);
  const btn = h('button', { type: 'button', class: `tw-paw${p.pawed ? ' on' : ''}${compact ? ' sm' : ''}`, disabled: p.mine, 'aria-pressed': p.mine ? null : String(!!p.pawed), 'aria-label': label(), on: { click: async (e) => {
    e.stopPropagation(); btn.disabled = true;
    try {
      const r = await api('POST', `/api/me/wall/${p.id}/paw`);
      p.paws = r.paws; p.pawed = r.pawed;
      if (r.pawed) window.dispatchEvent(new CustomEvent('kudog', { detail: 'excited' }));
      onChange?.();
    } catch { /* the wall stays as it was */ } finally { btn.disabled = false; }
  } } }, pawIcon(), compact ? null : h('span', { class: 'tw-pl' }, p.mine ? 'Paw fives' : 'Paw five'), count);
  return btn;
}

/** The Team wall page. */
export function wallView() {
  const head = h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Team wall')));
  const notes = h('div', { class: 'tw2-notes' });
  const hop = () => { img.classList.remove('hop'); void img.offsetWidth; img.classList.add('hop'); };
  const img = h('img', { class: 'tw-kd-img', src: '/kudog-marker.webp', alt: '', width: 368, height: 536, draggable: 'false' });
  const board = h('div', { class: 'tw2-board' },
    h('div', { class: 'tw2-frame' }, h('div', { class: 'tw-title', 'aria-hidden': 'true' }, 'Paws up, team!'), notes),
    h('button', { type: 'button', class: 'tw2-kd', 'aria-label': 'Pet KUDOG', on: { click: hop } }, img));
  const detail = h('section', { class: 'card tw2-detail', 'aria-live': 'polite' }, h('p', { class: 'tw-wait' }, 'KUDOG is pinning the posts'));
  const earlier = h('section', { class: 'card tw2-earlier', hidden: true });
  let w = { posts: [], canRemove: false }, sel = null, shown = 8;

  const remove = (p) => async () => {
    const ok = await kudogConfirm({ title: 'Remove this post?', text: `${p.who}'s post about ${p.card.title} leaves the Team wall for everyone. The card stays in their binder, and they can't post it again.`, yes: 'Remove it', no: 'Keep it' });
    if (!ok) return;
    try { await api('DELETE', `/api/me/wall/${p.id}`); w.posts = w.posts.filter((x) => x !== p); if (sel === p) sel = w.posts[0] || null; draw(); } catch { /* left as is */ }
  };
  const pick = (p) => { sel = p; draw(); detail.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); };
  const drawDetail = () => {
    const p = sel;
    if (!p) { detail.replaceChildren(h('h2', null, 'Nothing on the board yet'), kudogNote('Earn a card, tap Brag about it, and I\'ll write it up here. First one gets my loudest bark!')); return; }
    detail.replaceChildren(
      h('div', { class: 'tw2-dh' }, h('div', { class: 'tw2-dcard', 'aria-hidden': 'true' }, cardArt(p.card, { size: 112 })),
        h('div', null, h('span', { class: 'tw2-k' }, ago(p.at)), h('h2', null, p.mine ? 'You' : p.who), h('p', { class: 'tw2-what' }, `shared ${p.card.title}`))),
      kudogNote(p.text),
      p.note ? h('p', { class: 'tw-note' }, h('span', { class: 'tw-q', 'aria-hidden': 'true' }, '“'), p.note) : null,
      h('div', { class: 'tw-acts' }, pawButton(p, { onChange: draw }), w.canRemove ? h('button', { type: 'button', class: 'tw-rm', on: { click: remove(p) } }, 'Remove') : null));
  };
  const drawBoard = () => {
    const top = w.posts.slice(0, BOARD_SLOTS);
    notes.replaceChildren(...(top.length ? top.map((p, i) => h('button', { type: 'button', class: `tw2-note s${i}${p === sel ? ' on' : ''}${p.mine ? ' mine' : ''}`, 'aria-pressed': String(p === sel), 'aria-label': `${p.mine ? 'You' : p.who} shared ${p.card.title}, ${ago(p.at)}`, on: { click: () => pick(p) } },
      h('i', { class: 'tw2-pin', 'aria-hidden': 'true' }), h('span', { class: 'tw2-art', 'aria-hidden': 'true' }, cardArt(p.card, { size: 60 })),
      h('b', null, p.mine ? 'You' : p.who), h('span', { class: 'tw2-t' }, p.card.title), p.paws ? h('span', { class: 'tw2-paws', 'aria-hidden': 'true' }, pawIcon(), String(p.paws)) : null))
      : [h('p', { class: 'tw2-empty' }, 'The board is waiting for its first card!')]));
  };
  const drawEarlier = () => {
    const rest = w.posts.slice(BOARD_SLOTS);
    earlier.hidden = !rest.length; if (!rest.length) return;
    const list = rest.slice(0, shown); const groups = [];
    for (const p of list) { const g = weekOf(p.at); if (!groups.length || groups.at(-1).g !== g) groups.push({ g, items: [] }); groups.at(-1).items.push(p); }
    earlier.replaceChildren(...[h('h2', null, 'Earlier on the wall'),
      ...groups.map(({ g, items }) => h('div', { class: 'tw2-grp' }, h('h3', null, g), h('ul', { class: 'tw2-rows' }, items.map((p) => h('li', { class: p === sel ? 'on' : '' },
        h('button', { type: 'button', class: 'tw2-row', 'aria-pressed': String(p === sel), on: { click: () => pick(p) } },
          h('span', { class: 'tw2-art', 'aria-hidden': 'true' }, cardArt(p.card, { size: 40 })),
          h('span', { class: 'tw2-rt' }, h('b', null, p.mine ? 'You' : p.who), ` shared ${p.card.title}`), h('time', { datetime: p.at }, ago(p.at))),
        pawButton(p, { compact: true, onChange: draw })))))),
      rest.length > shown ? h('button', { type: 'button', class: 'btn tw2-more', on: { click: () => { shown += 8; drawEarlier(); } } }, `Show ${Math.min(8, rest.length - shown)} more`) : null].filter(Boolean));
  };
  function draw() { drawBoard(); drawDetail(); drawEarlier(); }

  (async () => {
    try {
      const [wall, news] = await Promise.all([api('GET', '/api/me/wall?limit=60'), api('GET', '/api/me/wall/news')]);
      w = wall; sel = w.posts[0] || null;
      const intro = news.paws.length ? kudogNote(pawLine(news.paws)) : kudogNote('Earn a card, open it in My Collection and tap Brag about it. I\'ll pin it on the board!');
      intro.classList.add('tw-intro'); head.firstChild.append(intro);
      draw();
      if (news.paws.length) hop();
      if (news.unseen || news.paws.length) api('POST', '/api/me/wall/seen').then(() => wallDot()).catch(() => {});
    } catch { detail.replaceChildren(h('p', { class: 'tw-empty' }, 'The board didn\'t load. Try again in a moment.')); }
  })();
  return h('div', { class: 'page tw-page tw2' }, head, h('div', { class: 'tw2-top' }, h('section', { class: 'card tw2-boardcard', 'aria-label': 'The board, the six newest posts' }, board), detail), earlier);
}

/** The dot beside Team wall in the menu: something new since the last visit (posts, or Paw fives on yours). */
export function wallDot() {
  api('GET', '/api/me/wall/news').then((n) => {
    const fresh = n.unseen > 0 || n.paws.length > 0;
    document.querySelectorAll('.nav a[data-r="wall"], .nav a[data-r="me-wall"]').forEach((a) => {
      let dot = a.querySelector('.tw-navdot');
      if (fresh && !dot) { dot = h('i', { class: 'tw-navdot', 'aria-label': 'New' }); a.append(dot); }
      if (!fresh) dot?.remove();
    });
  }).catch(() => {});
}

/** Home: KUDOG's newest announcement, with a dot when something is new since the last visit to the wall. */
export function wallTeaser() {
  const box = h('div');
  api('GET', '/api/me/wall/news').then((n) => {
    if (!n.latest && !n.paws.length) return;
    const fresh = n.unseen + (n.paws.length ? 1 : 0);
    const text = n.paws.length ? pawLine(n.paws) : n.latest.text;
    box.replaceChildren(h('a', { class: 'tw-tease card', href: '#wall', 'aria-label': `Team wall${fresh ? `, ${n.unseen ? `${n.unseen} new post${n.unseen > 1 ? 's' : ''}` : 'new Paw fives'}` : ''}. ${text}` },
      h('span', { class: 'tw-face', 'aria-hidden': 'true' }, h('img', { src: '/kudog-face.webp', alt: '' }), fresh ? h('i', { class: 'tw-dot' }) : null),
      h('span', { class: 'tw-tt' }, h('b', null, 'Team wall'), h('span', { class: 'tw-tl' }, text)),
      h('span', { class: 'tw-go' }, 'See the wall')));
  }).catch(() => {});
  return box;
}
