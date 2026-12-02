// The Team wall: KUDOG announces the cards trainees choose to share ("Brag about it" on a card). Its own page (wallView,
// #wall, in the menu after My Collection, with a dot when something is new) and, in short, on Home (wallTeaser). Others send a Paw five: one per person, tap again
// to take it back, never on your own post. Admins can remove a post. Everything stays inside the Academy.
import { h, api } from './ui.js';
import { cardArt } from './collectibles.js';
import { kudogNote } from './assess-ui.js';
import { kudogConfirm, kudogPuppet } from './kudog.js';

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

function post(p, { canRemove, onRemoved }) {
  const count = h('span', { class: 'tw-n' }, p.paws ? String(p.paws) : '');
  const label = () => (p.mine ? `${p.paws} Paw five${p.paws === 1 ? '' : 's'} for your card` : p.pawed ? `You sent a Paw five. ${p.paws} in all. Tap to take it back.` : `Send ${p.who} a Paw five`);
  const paw = h('button', { type: 'button', class: `tw-paw${p.pawed ? ' on' : ''}`, disabled: p.mine, 'aria-pressed': p.mine ? null : String(!!p.pawed), 'aria-label': label(), on: { click: async () => {
    paw.disabled = true;
    try {
      const r = await api('POST', `/api/me/wall/${p.id}/paw`);
      p.paws = r.paws; p.pawed = r.pawed;
      paw.classList.toggle('on', r.pawed); paw.setAttribute('aria-pressed', String(r.pawed)); paw.setAttribute('aria-label', label());
      count.textContent = r.paws ? String(r.paws) : '';
      if (r.pawed) { paw.classList.remove('pop'); void paw.offsetWidth; paw.classList.add('pop'); window.dispatchEvent(new CustomEvent('kudog', { detail: 'excited' })); }
    } catch { /* the wall stays as it was */ } finally { paw.disabled = false; }
  } } }, pawIcon(), h('span', { class: 'tw-pl' }, p.mine ? 'Paw fives' : 'Paw five'), count);
  const remove = canRemove ? h('button', { type: 'button', class: 'tw-rm', on: { click: async () => {
    const ok = await kudogConfirm({ title: 'Remove this post?', text: `${p.who}'s post about ${p.card.title} leaves the Team wall for everyone. The card stays in their binder, and they cannot post it again.`, yes: 'Remove it', no: 'Keep it' });
    if (!ok) return;
    try { await api('DELETE', `/api/me/wall/${p.id}`); el.remove(); onRemoved?.(); } catch { /* left as is */ }
  } } }, 'Remove') : null;
  const el = h('li', { class: `tw-post${p.mine ? ' mine' : ''}` },
    h('div', { class: 'tw-card', 'aria-hidden': 'true' }, cardArt(p.card, { size: 76 })),
    h('div', { class: 'tw-body' },
      h('p', { class: 'tw-who' }, h('b', null, p.mine ? 'You' : p.who), h('span', null, ` shared ${p.card.title}`), h('time', { datetime: p.at }, ago(p.at))),
      h('p', { class: 'tw-say' }, h('img', { src: '/kudog-face.webp', alt: 'KUDOG says' }), h('span', null, p.text)),
      p.note ? h('p', { class: 'tw-note' }, h('span', { class: 'tw-q', 'aria-hidden': 'true' }, '“'), p.note) : null,
      h('div', { class: 'tw-acts' }, paw, remove)));
  return el;
}

// A plain black marker resting on the board's ledge (KUDOG's marker: he writes every post).
const MARKER = '<svg viewBox="0 0 220 40" width="150" height="27" aria-hidden="true"><defs><linearGradient id="twmk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a4f"/><stop offset=".45" stop-color="#1f1f23"/><stop offset="1" stop-color="#0c0c0e"/></linearGradient></defs><path d="M6 20 L24 13 L24 27 Z" fill="#141416"/><rect x="22" y="11" width="22" height="18" rx="3" fill="#d9dbe0"/><rect x="42" y="8" width="150" height="24" rx="7" fill="url(#twmk)"/><rect x="48" y="11" width="138" height="4" rx="2" fill="#fff" opacity=".18"/><rect x="186" y="6" width="28" height="28" rx="8" fill="#17171a"/><rect x="188" y="9" width="24" height="5" rx="2.5" fill="#fff" opacity=".14"/></svg>';
const markerEl = () => { const t = document.createElement('template'); t.innerHTML = MARKER; return t.content.firstChild; };

/** The Team wall page: a wooden board where KUDOG writes every post, KUDOG standing in front of it. */
export function wallView() {
  const head = h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Team wall')));
  const notes = h('div', { class: 'tw-plank' }, h('p', { class: 'tw-wait' }, 'KUDOG is pinning the posts'));
  const dog = kudogPuppet({ size: 132, label: 'Pet KUDOG' });
  const board = h('div', { class: 'tw-board' },
    h('div', { class: 'tw-frame' }, h('div', { class: 'tw-title', 'aria-hidden': 'true' }, 'Paws up, team!'), notes,
      h('div', { class: 'tw-ledge' }, h('span', { class: 'tw-marker' }, markerEl()))),
    h('span', { class: 'tw-leg l', 'aria-hidden': 'true' }), h('span', { class: 'tw-leg r', 'aria-hidden': 'true' }));
  const scene = h('section', { class: 'tw-scene', 'aria-label': 'Posts' }, h('div', { class: 'tw-kd' }, dog.el), board);
  dog.start();
  (async () => {
    try {
      const [w, news] = await Promise.all([api('GET', '/api/me/wall?limit=60'), api('GET', '/api/me/wall/news')]);
      const list = h('ul', { class: 'tw-list tw-notes' });
      const empty = () => h('p', { class: 'tw-empty' }, 'Nothing on the board yet. Earn a card, tap Brag about it, and I will write it up here. First one gets my loudest bark.');
      const draw = () => list.replaceChildren(...w.posts.map((p) => post(p, { canRemove: w.canRemove, onRemoved: () => { w.posts = w.posts.filter((x) => x !== p); if (!w.posts.length) notes.replaceChildren(empty()); } })));
      const intro = news.paws.length ? kudogNote(pawLine(news.paws)) : kudogNote('Earn a card, open it in My Collection and tap Brag about it. I will write it on the board.');
      intro.classList.add('tw-intro'); head.firstChild.append(intro);
      if (w.posts.length) { draw(); notes.replaceChildren(list); } else notes.replaceChildren(empty());
      if (news.paws.length) dog.mood('excited');
      if (news.unseen || news.paws.length) api('POST', '/api/me/wall/seen').then(() => wallDot()).catch(() => {});
    } catch { notes.replaceChildren(h('p', { class: 'tw-empty' }, 'The board did not load. Try again in a moment.')); }
  })();
  return h('div', { class: 'page tw-page' }, head, scene);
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
