// "Tell us what you bring": a newcomer's five background questions (server/tracks.js BACKGROUND). Not scored: it
// shapes their first month. Same question cards as the checks, so it feels familiar.
import { h, api, svg } from './ui.js';
import { kudogNote } from './assess-ui.js';

const TICK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';

export async function aboutView() {
  const d = await api('GET', '/api/me/background');
  const picked = { ...(d.answers || {}) };
  const err = h('p', { class: 'qz-need-msg', role: 'alert' });
  const send = h('button', { type: 'button', class: 'btn continue', on: { click: async () => {
    if (d.questions.some((x) => !picked[x.key])) { err.textContent = 'One answer on each question, and you are done.'; return; }
    send.disabled = true;
    try {
      await api('POST', '/api/me/background', { answers: picked });
      box.replaceChildren(kudogNote('Thank you! Your first month is set around what you already know. Next: the 15 short situations.'),
        h('a', { class: 'btn continue', href: `#${document.body.dataset.me === '1' ? 'me-' : ''}module-concepts` }, 'Start the 15 situations'));
      window.dispatchEvent(new CustomEvent('kudog', { detail: 'happy' }));
    } catch (e) { err.textContent = e.message; send.disabled = false; }
  } } }, d.answers ? 'Save my answers' : 'Done');
  const box = h('div', { class: 'qz' },
    kudogNote(d.answers ? 'Here is what you told me. Change anything that is no longer right.' : 'Five quick questions about you. No right or wrong: it helps me plan your first month.'),
    ...d.questions.map((x, i) => h('fieldset', { class: 'qz-q' }, h('legend', null, h('span', { class: 'qz-n', 'aria-hidden': 'true' }, i + 1), h('span', { class: 'qz-qt' }, x.q)),
      h('div', { class: 'qz-opts' }, x.o.map((o) => h('label', { class: 'qz-opt radio' },
        h('input', { type: 'radio', name: `bg-${x.key}`, checked: picked[x.key] === o, on: { change: () => { picked[x.key] = o; err.textContent = ''; } } }),
        h('span', { class: 'qz-mark', 'aria-hidden': 'true' }, svg(TICK)), h('span', { class: 'qz-t' }, o)))))),
    err, h('div', { class: 'qz-foot' }, send));
  return h('div', { class: 'page' }, h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Tell us what you bring'))), h('section', { class: 'card' }, box));
}
