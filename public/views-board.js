import { h, api, toast, fmtDate, modal } from './ui.js';

const TYPE = { approval: ['amber', 'Approve'], session: ['coral', 'Session'], milestone: ['coral', 'Milestone'], review: ['blue', 'Review'], signoff: ['green', 'Sign-off'], nudge: ['grey', 'Nudge'], pairing: ['green', 'Teach-back'], learning: ['blue', 'Sessions'], content: ['blue', 'Content'], message: ['amber', 'Message'] };
const GROUPS = [['overdue', 'Overdue', 'Sessions that should have happened already'], ['now', 'Do first', 'Waiting on you and blocking a trainee'], ['this_week', 'This week', ''], ['next_week', 'Next week', 'Book these now'], ['later_ok', 'When you can', '']];
// One icon and one color per kind of task, so the page reads by shape before words.
const TIC = {
  session: 'M7 3v3M17 3v3M4 9h16M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
  milestone: 'M6 21V4M6 4h11l-2 4 2 4H6',
  approval: 'M5 12.5l4.2 4.2L19 7',
  review: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  signoff: 'M4 20h16M6 16l9.5-9.5a2 2 0 0 1 3 3L9 19H6v-3z',
  nudge: 'M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4',
  message: 'M4 5h16v11H8l-4 4V5z',
  pairing: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 2.5-5 5-5s5 2 5 5M11 20c0-3 2.5-5 5-5s5 2 5 5',
  learning: 'M4 6h16M4 12h16M4 18h10', content: 'M5 4h10l4 4v12H5zM14 4v5h5',
};
const ticon = (k) => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${TIC[k] || TIC.content}"/></svg>`; return t.content.firstChild; };
const hrs = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim() : `${m} min`);

/** The Monday summary: what goes to the admins' channel every Monday at 8:00, and a way to send it now. */
async function mondaySummary() {
  const d = await api('GET', '/api/admin/digest');
  const body = h('div', { class: 'dg' }, h('b', null, d.title), h('ul', null, d.lines.map((l) => h('li', null, l))),
    h('p', { class: 'muted small' }, d.webhook ? 'This is sent to your admins\' channel every Monday at 8:00, Paris time.' : 'Not sent anywhere yet: it goes out every Monday at 8:00, Paris time, once a Teams or Slack channel is connected (a pending item on the Launch page).'));
  const actions = [h('button', { type: 'button', class: 'btn', on: { click: async () => { await navigator.clipboard?.writeText(d.text); toast('Copied.'); } } }, 'Copy')];
  if (d.webhook) actions.push(h('button', { type: 'button', class: 'btn primary', on: { click: async () => { try { await api('POST', '/api/admin/digest/send'); toast('Sent to the channel.'); } catch (e) { toast(e.message, true); } } } }, 'Send now'));
  modal('Monday summary', body, { actions: () => actions });
}

/** What the Academy team did last week: the wins, before the work still to do. */
function winsLine(w) {
  if (!w) return null;
  const parts = [[w.reviews, 'review'], [w.answered, 'question answered', 'questions answered'], [w.recaps, 'recap sent', 'recaps sent'], [w.one_to_ones, '1:1 logged', '1:1s logged'], [w.lessons, 'new FAQ entry or check question', 'new FAQ entries and check questions'], [w.releases, 'KUDO update brought into the courses', 'KUDO updates brought into the courses']]
    .filter(([n]) => n).map(([n, one, many]) => `${n} ${n === 1 ? one : many || `${one}s`}`);
  if (!parts.length) return null;
  return h('p', { class: 'kp-wins' }, `Last week, the Academy team: ${parts.join(', ')}. `, h('a', { href: '#reports' }, 'See the KPIs'));
}

export async function boardView() {
  const b = await api('GET', '/api/admin/board');
  // Test trainees' tasks are not real work: hidden unless asked for (Show them, at the bottom).
  const testTasks = b.tasks.filter((t) => t.demo);
  const showTests = sessionStorage.getItem('boardTests') === '1';
  // Practice mode shows the practice team's tasks only.
  if (globalThis.__academyPractice) b.tasks = b.tasks.filter((t) => t.demo); else if (!showTests) b.tasks = b.tasks.filter((t) => !t.demo);
  const act = async (key, action) => { try { await api('POST', '/api/admin/board/tasks', { key, action }); toast(action === 'snooze' ? 'Snoozed for a week' : 'Marked as handled'); window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (e) { toast(e.message, true); } };
  const openBtn = (t) => h('a', { class: 'btn sm primary', href: t.link, on: { click: () => { if (t.tab) sessionStorage.setItem('personTab', t.tab); } } }, { session: 'Log it', milestone: 'Open', approval: 'Review', review: 'Listen', signoff: 'Sign off', nudge: 'Open', pairing: 'Open', learning: 'Review', content: 'Open' }[t.type]);
  const groupHeld = (t) => {
    const names = t.detail.split(': ')[1].split('. Mark')[0].split(', ');
    const boxes = t.userIds.map((id, i) => h('label', { class: 'opt' }, h('input', { type: 'checkbox', checked: true, value: id }), h('span', null, names[i])));
    const body = h('div', null, h('p', { class: 'muted' }, 'Untick anyone who didn\'t attend. Their own session stays in their plan.'), ...boxes);
    modal(t.title, body, { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn primary', on: { click: async () => {
      const ids = boxes.map((b) => b.querySelector('input')).filter((x) => x.checked).map((x) => Number(x.value));
      try { const r = await api('POST', '/api/admin/board/group-done', { itemKey: t.itemKey, userIds: ids }); close(); toast(`Logged for ${r.logged} trainees`); window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (e) { toast(e.message, true); }
    } } }, 'Mark held')] });
  };
  // A trainee's message from the coach panel: reply (they see it in their panel) or mark it noted.
  const replyTo = (t) => {
    const ta = h('textarea', { rows: 5, placeholder: 'Your reply: the trainee sees it in their coach panel', maxlength: 4000 });
    const send = async (noted, close) => { try { await api('POST', `/api/admin/trainer-messages/${t.messageId}/reply`, noted ? { noted: true, reply: ta.value } : { reply: ta.value }); close(); toast(noted ? 'Marked as noted' : 'Reply sent'); window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (e) { toast(e.message, true); } };
    modal(`${t.title}`, h('div', null, h('div', { class: 'note-box' }, h('div', { class: 'muted small' }, `${t.person}, ${new Date(t.sent).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`), h('p', { style: 'white-space:pre-wrap;margin:6px 0 0' }, t.detail)), h('label', { class: 'f', style: 'margin-top:12px' }, h('span', { class: 'l' }, 'Reply'), ta)),
      { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn', title: 'No answer needed: the trainee sees it was noted (with your note, if you wrote one)', on: { click: () => send(true, close) } }, 'Noted'), h('button', { class: 'btn primary', on: { click: () => send(false, close) } }, 'Send reply')] });
  };
  const card = (t) => h('div', { class: `task ${t.urgency} tt-${t.type}` },
    h('span', { class: 'task-ic', title: TYPE[t.type][1] }, ticon(t.type)),
    h('div', { class: 'task-main' },
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, h('span', { class: 'task-kind' }, TYPE[t.type][1]), t.person ? h('b', null, t.person) : null, t.demo ? h('span', { class: 'muted small' }, '(test trainee)') : null, h('span', { class: 'muted small' }, `${t.minutes} min`), t.type === 'session' || t.type === 'milestone' ? h('span', { class: 'muted small' }, `due ${fmtDate(t.due)}`) : null),
      h('div', { class: 'task-t' }, t.title), t.detail ? h('div', { class: 'muted small' }, t.detail) : null),
    h('div', { class: 'task-act' }, t.type === 'message' ? h('button', { class: 'btn sm primary', on: { click: () => replyTo(t) } }, 'Reply') : t.group ? h('button', { class: 'btn sm primary', on: { click: () => groupHeld(t) } }, 'Mark held') : openBtn(t),
      t.message ? h('button', { class: 'btn sm', on: { click: async () => { try { await navigator.clipboard.writeText(t.message); toast('Message copied: paste it in Teams'); } catch { toast('Couldn\'t copy', true); } } } }, 'Copy message') : null,
      t.canHandle ? h('button', { class: 'btn sm', on: { click: () => act(t.key, 'handled') } }, 'Done') : null,
      h('button', { class: 'btn sm', title: 'Hide for a week', on: { click: () => act(t.key, 'snooze') } }, 'Snooze')));

  const hours = h('input', { type: 'number', min: 1, max: 40, value: b.settings.hours, style: 'width:80px', id: 'wk-hours' });
  const dayBoxes = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => h('label', { class: 'daybox' }, h('input', { type: 'checkbox', checked: b.settings.days.includes(i + 1) }), h('span', null, d)));
  const saveSettings = async () => { try { await api('PUT', '/api/admin/board/settings', { hours: Number(hours.value), days: dayBoxes.map((x, i) => (x.querySelector('input').checked ? i + 1 : null)).filter(Boolean) }); toast('Saved'); window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (e) { toast(e.message, true); } };
  const over = b.week.needMinutes > b.week.capacityMinutes;
  // A tile: icon, figure, words. Clicking it scrolls to the group that holds those tasks.
  const tile = (k, n, label, note, target) => h('button', { type: 'button', class: `td-tile tt-${k}${n ? '' : ' is-zero'}`, on: { click: () => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) } },
    h('span', { class: 'task-ic' }, ticon(k)), h('span', { class: 'td-n' }, String(n)), h('span', { class: 'td-l' }, label), note ? h('small', null, note) : null);
  const perDay = b.week.days.length ? b.week.capacityMinutes / Math.max(1, b.settings.days.length) : 60;
  const c = b.counts;

  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Today'), h('p', null, `What the Academy needs from you, week of ${fmtDate(b.weekOf)}. Doing the action clears the task.`)),
      h('div', { class: 'ph-acts' }, h('button', { type: 'button', class: 'btn', on: { click: mondaySummary } }, 'Monday summary'),
        h('a', { class: 'btn', href: '/api/admin/board/week.ics' }, 'Add this week\'s sessions to my calendar'))),
    winsLine(b.wins),
    h('div', { class: 'td-tiles' },
      tile('session', c.session, 'sessions to hold', 'this week, next week and overdue', 'g-overdue'),
      tile('approval', c.approval + (c.message || 0), 'approvals and messages', `${c.approval} plan${c.approval === 1 ? '' : 's'}, ${c.message || 0} message${c.message === 1 ? '' : 's'}`, 'g-now'),
      tile('review', c.review + c.signoff, 'reviews and sign-offs', [b.reviewSplit ? `${b.reviewSplit.recording} recording${b.reviewSplit.recording === 1 ? '' : 's'}` : null, b.reviewSplit?.practice ? `${b.reviewSplit.practice} practice` : null].filter(Boolean).join(', '), 'g-now'),
      tile('nudge', c.nudge, 'trainees to nudge', 'behind pace or inactive', 'g-this_week')),

    h('div', { class: 'card', style: 'margin-top:16px' },
      h('div', { class: 'row spread', style: 'flex-wrap:wrap;gap:12px' }, h('div', null, h('h2', null, 'Your suggested week'), h('p', { class: 'sub', style: 'margin:2px 0 0' }, `Needs ${hrs(b.week.needMinutes)}, you have ${hrs(b.week.capacityMinutes)}. Sessions are spread out, small tasks are batched.`)),
        h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, h('label', { class: 'muted small', for: 'wk-hours' }, 'Hours a week the Academy team has (shared by every KUDO Trainer)'), hours, ...dayBoxes, h('button', { class: 'btn sm', on: { click: saveSettings } }, 'Save'))),
      over ? h('div', { class: 'warn-line' }, `This week needs more time than you have. ${b.week.overflow.length} task${b.week.overflow.length > 1 ? 's' : ''} don't fit: snooze them, or raise your hours.`) : null,
      h('div', { class: 'weekgrid' }, b.week.days.map((d) => h('div', { class: `wday ${d.date === b.today ? 'today' : ''}` },
        h('div', { class: 'wday-h' }, h('b', null, d.label), h('span', null, fmtDate(d.date)), h('span', { class: 'muted small' }, hrs(d.minutes))),
        h('span', { class: 'wday-load', title: `${hrs(d.minutes)} planned` }, h('i', { style: `width:${Math.min(100, Math.round((d.minutes / perDay) * 100))}%` })),
        d.tasks.length ? d.tasks.map((t) => h('div', { class: `wtask tt-${t.type}` }, h('span', { class: 'task-ic sm' }, ticon(t.type)), h('b', null, t.person || 'Content'), h('div', null, t.title), h('span', { class: 'muted small' }, `${TYPE[t.type]?.[1] || 'Task'}, ${t.minutes} min`))) : h('div', { class: 'muted small' }, 'Free')))),
      b.week.overflow.length ? h('div', { class: 'wk-over' }, h('b', null, `Doesn't fit this week (${b.week.overflow.length})`), h('ul', null, b.week.overflow.map((t) => h('li', { class: `wtask ${t.type}` }, h('span', null, t.title), t.person ? h('span', { class: 'muted small' }, t.person) : null)))) : null),

    ...GROUPS.map(([k, label, sub]) => {
      const list = b.tasks.filter((t) => t.urgency === k);
      if (!list.length) return null;
      return h('div', { class: 'card', id: `g-${k}`, style: 'margin-top:16px' }, h('div', { class: 'row spread' }, h('h2', null, `${label} (${list.length})`), sub ? h('span', { class: 'muted small' }, sub) : null), list.map(card));
    }),
    b.tasks.length ? null : h('div', { class: 'card empty-kd', style: 'margin-top:16px' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('b', null, 'Nothing waiting on you'), h('p', null, 'Enjoy it. New messages, plans and reviews land here.')),
    testTasks.length ? h('p', { class: 'muted small brd-tests' }, showTests ? `Showing ${testTasks.length} task${testTasks.length > 1 ? 's' : ''} for test trainees. ` : `${testTasks.length} task${testTasks.length > 1 ? 's' : ''} for test trainees ${testTasks.length > 1 ? 'are' : 'is'} hidden. `,
      h('button', { type: 'button', class: 'linkbtn', on: { click: () => { sessionStorage.setItem('boardTests', showTests ? '0' : '1'); window.dispatchEvent(new HashChangeEvent('hashchange')); } } }, showTests ? 'Hide them' : 'Show them')) : null);
}
