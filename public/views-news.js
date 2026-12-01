// KUDO News: every KUDO release the Academy has taken in, newest first. Each one opens with an executive summary
// written for client conversations, then lists every change by type, with the Academy modules it touches.
import { h, api } from './ui.js';

const KINDS = [['feature', 'New features', 'green'], ['fix', 'Improvements and fixes', 'blue'], ['known', 'Known issues', 'amber'], ['removed', 'Retired', 'grey']];
const COUNT = { feature: ['new feature', 'new features'], fix: ['improvement', 'improvements'], known: ['known issue', 'known issues'], removed: ['retired', 'retired'] };
const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const short = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const anchor = (r) => `rel-${r.id}`;

const IC = { feature: '✦', fix: '✓', known: '!', removed: '–' };
const countLine = (r) => {
  const parts = KINDS.map(([kk]) => [kk, r.items.filter((i) => i.kind === kk).length]).filter(([, n]) => n).map(([kk, n]) => `${n} ${COUNT[kk][n > 1 ? 1 : 0]}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0] || 'No change listed';
};
const kdLine = (text) => h('p', { class: 'kd-note' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, text));
const empty = (title, text) => h('div', { class: 'empty-kd' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('h2', null, title), h('p', null, text));

export function newsView() {
  const body = h('div', { class: 'news-body' }, kdLine('Fetching the latest from KUDO…'));
  const page = h('div', { class: 'page news-page' }, h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'KUDO News'))), body);
  api('GET', '/api/me/news').then(({ releases }) => {
    if (!releases.length) { body.replaceChildren(empty('No release yet', 'When a KUDO release is added to the Academy, what it changes for your clients appears here.')); return; }
    const changes = (r, open) => h('details', { class: 'nr-all', open },
      h('summary', null, `Every change, ${r.items.length}`),
      KINDS.map(([kk, label]) => {
        const list = r.items.filter((i) => i.kind === kk);
        if (!list.length) return null;
        return h('div', { class: `nr-kind k-${kk}` }, h('h3', null, label),
          h('ul', { class: 'upd-list' }, list.map((i) => h('li', { class: `upd-item k-${kk}` }, h('span', { class: 'upd-ic', 'aria-hidden': 'true' }, IC[kk]),
            h('div', null, h('p', { class: 'upd-h' }, h('b', null, i.title)), i.body && i.body.replace(/[.\s]+$/, '') !== i.title.replace(/[.\s]+$/, '') ? h('p', null, i.body) : null,
              i.modules.length ? h('p', { class: 'nr-mods' }, 'In the Academy: ', i.modules.map((m, mi) => [mi ? ', ' : '', h('a', { href: `#module-${m.key}` }, m.title)])) : null)))));
      }));
    const sum = (r) => h('section', { class: 'nr-sum', 'aria-label': 'What it means for your clients' }, String(r.summary || '').split(/\n{2,}/).filter(Boolean).map((p, i) => h('p', { class: i === 0 ? 'lead' : null }, p)));
    const [latest, ...older] = releases;
    const hero = h('article', { class: 'card news-rel latest', id: anchor(latest), 'aria-labelledby': `${anchor(latest)}-h` },
      h('header', { class: 'nr-head' }, h('p', { class: 'nr-date' }, `Latest release, ${day(latest.released_on)}`), h('h2', { id: `${anchor(latest)}-h` }, latest.version ? `KUDO ${latest.version}` : latest.title),
        kdLine(`${countLine(latest)}. Here is what it means for your clients.`)),
      sum(latest), changes(latest, true));
    const rows = older.map((r) => h('details', { class: 'news-row', id: anchor(r) },
      h('summary', null, h('b', null, r.version ? `KUDO ${r.version}` : r.title), h('span', { class: 'nr-d' }, short(r.released_on)), h('span', { class: 'nr-c' }, countLine(r))),
      h('div', { class: 'nr-row-body' }, sum(r), changes(r, false))));
    body.replaceChildren(h('div', { class: 'news-main news-solo' }, hero, rows.length ? h('h2', { class: 'sec-h' }, 'Earlier releases') : null, rows.length ? h('div', { class: 'card news-rows' }, rows) : null));
  }).catch((e) => body.replaceChildren(empty('The news did not load', e.message)));
  return page;
}
