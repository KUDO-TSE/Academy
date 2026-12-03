// Launch checklist (admins): everything left before the Academy opens, grouped by kind of work. Any admin takes an
// item, does it, and marks it done with a note, so nobody has to ask who does what. Claude keeps the list current.
import { h, api, toast, modal } from './ui.js';
import { pageHead, tile, tiles, status, aicon } from './adm-ui.js';
import { catchUp } from './launch-catchup.js';

const DAY = 864e5;
const dayOf = (s) => new Date(`${s}T12:00:00`);
const niceDay = (s) => dayOf(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const WHO = { any: 'Any admin', nils: 'Nils or Jack', trainer: 'The KUDO Trainer', claude: 'Claude builds it' };

/** Due in words, from today: "Due Tue, Dec 9, in 7 days", "2 days late". */
function dueLine(it, today) {
  if (!it.due) return null;
  const d = Math.round((dayOf(it.due) - today) / DAY);
  if (it.status === 'done') return h('span', null, `Due ${niceDay(it.due)}`);
  if (d < 0) return h('span', { class: 'lc-late' }, `Due ${niceDay(it.due)}, ${-d} day${d === -1 ? '' : 's'} late`);
  return h('span', { class: d <= 2 ? 'lc-soon' : '' }, `Due ${niceDay(it.due)}, ${d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`}`);
}

export async function launchView(me) {
  const data = await api('GET', '/api/admin/launch');
  const byKey = new Map(data.items.map((i) => [i.key, i]));
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const launch = dayOf(data.date), left = Math.round((launch - today) / DAY);
  const waitingOn = (it) => (it.waits || []).map((k) => byKey.get(k)).filter((w) => w && w.status !== 'done');
  // Before launch: everything but the "after launch" group counts towards the launch.
  const pre = data.items.filter((i) => i.grp !== 'after' && i.grp !== 'q1');
  const doneN = pre.filter((i) => i.status === 'done').length;
  const free = pre.filter((i) => i.status === 'todo' && i.who !== 'claude' && !waitingOn(i).length);
  const doing = pre.filter((i) => i.status === 'doing');
  const late = pre.filter((i) => i.status !== 'done' && i.due && dayOf(i.due) < today);
  let view = sessionStorage.getItem('launchView') || 'left';
  const body = h('div', { class: 'lc-groups' });
  const reload = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  const act = async (it, action, note) => {
    try { await api('POST', `/api/admin/launch/${encodeURIComponent(it.key)}`, { action, note }); toast({ take: 'Taken: it\'s yours.', release: 'Released: free for anyone.', done: 'Marked done. Thank you.', reopen: 'Reopened.', note: 'Note saved.', remove: 'Removed.' }[action]); reload(); } catch (e) { toast(e.message, true); }
  };
  // The note is how the work is handed over: a link, a fact, a decision.
  const noteBox = (it, { finishing = false } = {}) => {
    const ta = h('textarea', { rows: 6, placeholder: it.done_when ? `Done when: ${it.done_when}` : 'A link, the fact, or the decision' }, it.note || '');
    modal(finishing ? `Done: ${it.title}` : `Note: ${it.title}`, h('div', null,
      h('p', { class: 'sub' }, finishing ? 'Leave what the others (and Claude) need: the link to the file, the fact, or the decision.' : 'Visible to every admin.'), ta), {
      actions: (close) => [h('button', { class: 'btn ghost', on: { click: close } }, 'Cancel'),
        h('button', { class: 'btn', on: { click: async () => { if (finishing && it.done_when && !ta.value.trim() && !confirm('Mark it done without a note?')) return; close(); await act(it, finishing ? 'done' : 'note', ta.value); } } }, finishing ? 'Mark done' : 'Save the note')],
    });
    setTimeout(() => ta.focus(), 50);
  };
  const row = (it) => {
    const waits = waitingOn(it), mine = it.taken_by === me?.id;
    const state = it.status === 'done' ? ['done', 'Done', 'ok', 'check'] : waits.length ? ['wait', 'Waiting', 'off', 'lock'] : it.status === 'doing' ? ['doing', `In progress${it.taken_name ? `: ${mine ? 'you' : it.taken_name}` : ''}`, 'wait', 'clock'] : it.who === 'claude' ? ['claude', 'Claude builds it', 'info', 'sparkle'] : ['todo', 'Free to take', 'off', 'flag'];
    const btns = it.who === 'claude' ? [] : it.status === 'done' ? [h('button', { class: 'btn ghost sm', on: { click: () => act(it, 'reopen') } }, 'Reopen')]
      : [it.status === 'doing' && mine ? h('button', { class: 'btn ghost sm', on: { click: () => act(it, 'release') } }, 'Release')
        : it.status === 'todo' && !waits.length ? h('button', { class: 'btn ghost sm', on: { click: () => act(it, 'take') } }, 'I\'ll take it') : null,
      h('button', { class: `btn sm ${mine ? '' : 'ghost'}`, on: { click: () => noteBox(it, { finishing: true }) } }, 'Mark done')];
    const det = h('details', { class: 'lc-det' }, h('summary', null, 'What to do'),
      it.what ? h('p', null, it.what) : null,
      it.how ? h('p', null, h('b', null, 'How: '), it.how) : null,
      it.done_when ? h('p', null, h('b', null, 'Done when: '), it.done_when) : null,
      it.questions ? h('div', { class: 'lc-qs' }, h('b', null, `The questions for ${it.to}`), h('ol', null, it.questions.map((x) => h('li', null, x))),
        h('button', { type: 'button', class: 'btn sm', on: { click: async () => { try { await navigator.clipboard.writeText(it.message); toast('Copied: paste it in an email or a Teams chat.'); } catch { modal(`Questions for ${it.to}`, h('textarea', { rows: 14, readonly: true }, it.message)); } } } }, 'Copy the questions')) : null,
      waits.length ? h('p', null, h('b', null, 'Waits for: '), waits.map((w) => w.title).join('; ')) : null);
    return h('li', { class: `lc-item is-${state[0]}` },
      h('span', { class: 'lc-mark', 'aria-hidden': 'true' }, aicon(state[3], 18)),
      h('div', { class: 'lc-main' },
        h('b', { class: 'lc-t' }, it.title),
        h('div', { class: 'lc-meta' }, status(state[1], state[2], state[3]), dueLine(it, today), h('span', null, WHO[it.who] || 'Any admin'),
          it.status === 'done' && it.done_name ? h('span', null, `Done by ${it.done_name}`) : null, it.source === 'admin' ? h('span', null, 'Added by an admin') : null),
        it.note ? h('p', { class: 'lc-note' }, h('b', null, 'Note: '), it.note) : null,
        det),
      h('div', { class: 'lc-acts' }, ...btns, it.who === 'claude' ? null : h('button', { class: 'link-btn', on: { click: () => noteBox(it) } }, it.note ? 'Edit the note' : 'Add a note'),
        it.source === 'admin' ? h('button', { class: 'link-btn', on: { click: () => { if (confirm('Remove this item?')) act(it, 'remove'); } } }, 'Remove') : null));
  };
  const VIEWS = [['left', 'Everything left'], ['free', `Free to take (${free.length})`], ['mine', 'Mine'], ['done', `Done (${doneN})`]];
  const pick = (it) => ({ left: it.status !== 'done', free: free.includes(it), mine: it.taken_by === me?.id && it.status !== 'done', done: it.status === 'done' }[view]);
  const seg = h('div', { class: 'seg lc-seg', role: 'group', 'aria-label': 'Show' });
  const draw = () => {
    seg.replaceChildren(...VIEWS.map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(k === view), on: { click: () => { view = k; sessionStorage.setItem('launchView', k); draw(); } } }, l)));
    const secs = data.groups.map((g) => {
      const all = data.items.filter((i) => i.grp === g.key), its = all.filter(pick);
      if (!its.length) return null;
      const d = all.filter((i) => i.status === 'done').length;
      return h('section', { class: `card lc-group g-${g.key}` },
        h('div', { class: 'lc-gh' }, h('div', null, h('h2', null, g.label), h('p', { class: 'sub' }, g.about)), h('span', { class: 'lc-gn' }, `${d} of ${all.length} done`)),
        h('ul', { class: 'lc-list' }, its.map(row)));
    }).filter(Boolean);
    body.replaceChildren(...(secs.length ? secs : [h('div', { class: 'card adm-empty empty-kd' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('b', null, view === 'mine' ? 'Nothing taken by you' : 'Nothing here'), h('p', null, view === 'mine' ? 'Pick an item under Free to take.' : 'Everything in this view is done.'))]));
  };
  draw();
  // Everything done or noted, as plain text to paste to Claude: that is how the list and the Academy catch up.
  const copyForClaude = async () => {
    const lines = data.groups.flatMap((g) => {
      const its = data.items.filter((i) => i.grp === g.key && (i.status === 'done' || i.note));
      return its.length ? [`${g.label}:`, ...its.map((i) => `- [${i.status === 'done' ? 'done' : 'open'}] ${i.title}${i.note ? `: ${i.note.replace(/\s+/g, ' ')}` : ''}`), ''] : [];
    });
    const txt = lines.length ? `Launch checklist updates (${new Date().toLocaleDateString('en-US')}):\n\n${lines.join('\n')}` : 'No updates yet.';
    try { await navigator.clipboard.writeText(txt); toast('Copied: paste it to Claude.'); } catch { modal('Updates for Claude', h('textarea', { rows: 14, readonly: true }, txt)); }
  };
  const addItem = () => {
    const title = h('input', { type: 'text', maxlength: 200 }), what = h('textarea', { rows: 4 }), due = h('input', { type: 'date', max: data.date });
    const grp = h('select', null, data.groups.filter((g) => g.key !== 'claude').map((g) => h('option', { value: g.key }, g.label)));
    const f = (l, el) => h('label', { class: 'field' }, h('span', null, l), el);
    modal('Add an item', h('div', null, f('What needs doing', title), f('Details: what, how, and when it is done', what), h('div', { class: 'grid g2' }, f('Kind of work', grp), f('Due', due))), {
      actions: (close) => [h('button', { class: 'btn ghost', on: { click: close } }, 'Cancel'),
        h('button', { class: 'btn', on: { click: async () => { try { await api('POST', '/api/admin/launch', { title: title.value, what: what.value, grp: grp.value, due: due.value }); close(); toast('Added to the checklist.'); reload(); } catch (e) { toast(e.message, true); } } } }, 'Add it')],
    });
  };
  const pct = pre.length ? Math.round((doneN / pre.length) * 100) : 0;
  return h('div', { class: 'page lc-page' },
    pageHead('Launch', `Everything left before the Academy opens on ${dayOf(data.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}. Take an item, do it, then mark it done with a note so everyone knows.`,
      h('button', { class: 'btn ghost', on: { click: copyForClaude } }, 'Copy the updates for Claude'), h('button', { class: 'btn', on: { click: addItem } }, 'Add an item')),
    catchUp(data),
    h('section', { class: 'card lc-hero' },
      h('div', { class: 'lc-count' }, h('b', null, String(Math.max(left, 0))), h('span', null, left > 0 ? (left === 1 ? 'day to launch' : 'days to launch') : left === 0 ? 'Launch day!' : 'days since launch')),
      h('div', { class: 'lc-prog' }, h('div', { class: 'lc-pl' }, h('b', null, `${doneN} of ${pre.length} done`), h('span', null, `${pct}%`)),
        h('div', { class: 'lc-bar', role: 'img', 'aria-label': `${doneN} of ${pre.length} items done` }, h('i', { style: `width:${Math.max(pct, 2)}%` })))),
    tiles(tile('flag', free.length, 'free to take', 'nothing blocks them', { go: () => { view = 'free'; draw(); } }),
      tile('clock', doing.length, 'in progress', null, { tone: 'amber' }),
      tile('alert', late.length, 'past their due date', null, { tone: 'coral' })),
    h('div', { class: 'row lc-filters' }, seg),
    body);
}
