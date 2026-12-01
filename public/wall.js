// The Team wall: KUDOG announces the cards trainees choose to share ("Brag about it" on a card). Shown at the top of
// My Collection (wallSection) and, in short, on Home (wallTeaser). Others send a Paw five: one per person, tap again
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

/** The wall on My Collection: KUDOG's word on new Paw fives, the three newest posts, then the rest on demand. */
export function wallSection() {
  const box = h('section', { class: 'tw', 'aria-labelledby': 'tw-h' }, h('div', { class: 'tw-head' }, h('h2', { id: 'tw-h' }, 'Team wall')), h('p', { class: 'tw-wait' }, 'Loading the wall'));
  (async () => {
    try {
      const [w, news] = await Promise.all([api('GET', '/api/me/wall?limit=40'), api('GET', '/api/me/wall/news')]);
      const SHOW = 3;
      let open = false;
      const list = h('ul', { class: 'tw-list' });
      const more = h('button', { type: 'button', class: 'tw-more', on: { click: () => { open = !open; draw(); } } });
      const draw = () => {
        const shown = open ? w.posts : w.posts.slice(0, SHOW);
        list.replaceChildren(...shown.map((p) => post(p, { canRemove: w.canRemove, onRemoved: () => { w.posts = w.posts.filter((x) => x !== p); draw(); } })));
        more.textContent = open ? 'Show fewer' : `See all ${w.posts.length} posts`;
        more.hidden = w.posts.length <= SHOW;
      };
      const intro = news.paws.length ? kudogNote(pawLine(news.paws))
        : w.posts.length ? kudogNote('When you earn a card, tap Brag about it and I will announce it here.')
          : kudogNote('Nothing on the wall yet. Earn a card, tap Brag about it, and I will announce it here. First one gets my loudest bark.');
      intro.classList.add('tw-intro');
      box.replaceChildren(box.firstChild, intro, w.posts.length ? list : '', more);
      draw();
      if (news.unseen || news.paws.length) api('POST', '/api/me/wall/seen').catch(() => {});
    } catch { box.remove(); }
  })();
  return box;
}

/** Home: KUDOG's newest announcement, with a dot when something is new since the last visit to the wall. */
export function wallTeaser() {
  const box = h('div');
  api('GET', '/api/me/wall/news').then((n) => {
    if (!n.latest && !n.paws.length) return;
    const fresh = n.unseen + (n.paws.length ? 1 : 0);
    const text = n.paws.length ? pawLine(n.paws) : n.latest.text;
    box.replaceChildren(h('a', { class: 'tw-tease card', href: '#collection', 'aria-label': `Team wall${fresh ? `, ${n.unseen ? `${n.unseen} new post${n.unseen > 1 ? 's' : ''}` : 'new Paw fives'}` : ''}. ${text}` },
      h('span', { class: 'tw-face', 'aria-hidden': 'true' }, h('img', { src: '/kudog-face.webp', alt: '' }), fresh ? h('i', { class: 'tw-dot' }) : null),
      h('span', { class: 'tw-tt' }, h('b', null, 'Team wall'), h('span', { class: 'tw-tl' }, text)),
      h('span', { class: 'tw-go' }, 'See the wall')));
  }).catch(() => {});
  return box;
}
