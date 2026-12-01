// Step 1 · Learn as a story on slides. One idea per slide, Back / Next, arrow keys, a progress bar, and the slide
// you were on is remembered per module (light convenience; the one-page view is always one click away).
// Decisions are practice: the choice shows its consequence and is not scored or sent anywhere.
import { h, icon } from './ui.js';

const KEY = (k) => `academy.story.${k}`;
const recall = (k) => { try { return Number(localStorage.getItem(KEY(k))) || 0; } catch { return 0; } };
const remember = (k, i) => { try { localStorage.setItem(KEY(k), String(i)); } catch { /* not kept */ } };

function mockView(mk) {
  return h('div', { class: 'st-mock', role: 'img', 'aria-label': `KUDO screen: ${mk.crumb}` },
    h('div', { class: 'st-mock-bar' }, h('i'), h('i'), h('i'), h('span', null, mk.crumb)),
    h('div', { class: 'st-mock-body' }, mk.items.map((it) => {
      const cls = `st-m ${it.t}${it.hi ? ' hi' : ''}`;
      if (it.t === 'button') return h('div', { class: cls }, h('span', { class: 'st-btn' }, it.label));
      if (it.t === 'field') return h('div', { class: cls }, h('small', null, it.label), h('div', { class: 'st-in' }, it.value));
      if (it.t === 'check') return h('div', { class: cls }, h('span', { class: 'st-box' }, icon('check')), it.label);
      if (it.t === 'path') return h('div', { class: cls }, it.label);
      if (it.t === 'note') return h('div', { class: cls }, it.label);
      // A tick in the mock screens is the app's check icon, not a text character.
      return h('div', { class: cls }, h('b', null, it.label), it.value ? h('span', it.value === '✓' ? { class: 'st-yes', role: 'img', 'aria-label': 'Yes' } : null, it.value === '✓' ? icon('check') : it.value) : null);
    })));
}

function slideView(s, { onNext, toPractice }) {
  if (s.kind === 'scene') return h('div', { class: 'st-slide scene' },
    h('div', { class: 'st-tag' }, s.tag), h('blockquote', { class: 'st-quote' }, `“${s.quote}”`), h('div', { class: 'st-who' }, s.who), h('p', { class: 'st-say' }, s.say));
  if (s.kind === 'stakes') return h('div', { class: 'st-slide' }, h('h3', { class: 'st-title' }, s.title),
    h('div', { class: 'st-tiles' }, s.points.map(([a, b], i) => h('div', { class: 'st-tile' }, h('span', { class: 'st-n' }, i + 1), h('b', null, a), h('span', null, b)))), h('p', { class: 'st-say' }, s.say));
  if (s.kind === 'show') return h('div', { class: 'st-slide show' },
    h('div', { class: 'st-text' }, h('h3', { class: 'st-title' }, h('span', { class: 'st-num', 'aria-label': `Step ${s.step}` }, s.step), s.title), h('p', { class: 'st-say' }, s.say)), mockView(s.mock));
  if (s.kind === 'decide') {
    const out = h('div', { class: 'st-then', 'aria-live': 'polite' });
    // A fixed order per decision, mixed so the right answer has no predictable place (same every visit).
    const hash = (t) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const options = [...s.options].sort((a, b) => hash(s.question + a.t) - hash(s.question + b.t));
    const opts = h('div', { class: 'st-opts' }, options.map((o) => h('button', { class: 'st-opt', type: 'button', on: { click: (e) => {
      opts.querySelectorAll('.st-opt').forEach((b, i) => { b.classList.toggle('ok', !!options[i].ok); b.disabled = true; });
      e.currentTarget.classList.add(o.ok ? 'picked-ok' : 'picked-no');
      const best = s.options.find((x) => x.ok);
      out.replaceChildren(h('div', { class: `st-cons ${o.ok ? 'ok' : 'no'}` }, h('b', null, o.ok ? 'That is what the expert does. ' : 'What happens: '), o.then),
        o.ok ? null : h('div', { class: 'st-cons ok' }, h('b', null, 'The expert: '), `${best.t}. ${best.then}`),
        h('button', { class: 'btn primary sm', type: 'button', style: 'margin-top:10px', on: { click: onNext } }, 'Continue'));
    } } }, o.t)));
    return h('div', { class: 'st-slide decide' }, h('div', { class: 'st-tag' }, s.tag), h('blockquote', { class: 'st-quote sm' }, `“${s.quote}”`), h('h3', { class: 'st-title' }, s.question), opts, out);
  }
  // The client story: the problem we solve, why KUDO fits, the line to open with, each idea explained in the
  // client's words (with what is behind it), the questions clients ask, and when to bring someone in.
  const kd = (t) => h('p', { class: 'st-kd' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, t));
  if (s.kind === 'problem') return h('div', { class: 'st-slide st-problem' }, h('span', { class: 'st-k' }, s.key || 'The problem we solve'), h('h3', { class: 'st-title' }, s.title),
    h('ul', { class: 'st-pains' }, s.points.map(([a, b]) => h('li', null, h('b', null, a), h('span', null, b)))), s.say ? kd(s.say) : null);
  if (s.kind === 'fit') return h('div', { class: 'st-slide st-fit' }, h('span', { class: 'st-k' }, 'Why KUDO fits'), h('h3', { class: 'st-title' }, s.title),
    h('div', { class: 'st-fit-cols' },
      h('div', { class: 'st-fit-yes' }, h('b', null, 'It fits because'), h('ul', null, s.fits.map((x) => h('li', null, x)))),
      s.not?.length ? h('div', { class: 'st-fit-no' }, h('b', null, 'Not the answer when'), h('ul', null, s.not.map((x) => h('li', null, x)))) : null),
    s.say ? kd(s.say) : null);
  if (s.kind === 'pitch') return h('div', { class: 'st-slide st-pitch' }, h('span', { class: 'st-k' }, 'Your opening line'), h('h3', { class: 'st-title' }, s.title),
    h('blockquote', { class: 'st-line' }, h('span', { class: 'st-you' }, 'You'), `“${s.line}”`), kd(s.why));
  if (s.kind === 'explain') {
    const more = h('div', { class: 'st-behind', hidden: true }, h('b', null, 'Behind it'), h('ul', null, s.behind.map((x) => h('li', null, x))));
    const tog = h('button', { type: 'button', class: 'st-more', 'aria-expanded': 'false', on: { click: () => { more.hidden = !more.hidden; tog.setAttribute('aria-expanded', String(!more.hidden)); tog.textContent = more.hidden ? 'What is behind it' : 'Hide the details'; } } }, 'What is behind it');
    // What you say spans the slide; below it, the details behind it beside the screen it happens on.
    return h('div', { class: 'st-slide st-explain' },
      h('span', { class: 'st-k' }, `How you explain it${s.step ? `, ${s.step}` : ''}`), h('h3', { class: 'st-title' }, s.title),
      h('blockquote', { class: 'st-line sm' }, h('span', { class: 'st-you' }, 'You say'), `“${s.say}”`),
      h('div', { class: `st-ex-row ${s.mock ? 'with-mock' : ''}` }, h('div', null, s.behind?.length ? [tog, more] : null), s.mock ? mockView(s.mock) : null));
  }
  if (s.kind === 'asks') return h('div', { class: 'st-slide st-asks' }, h('span', { class: 'st-k' }, 'Questions clients ask'), h('h3', { class: 'st-title' }, s.title || 'What would you answer?'),
    kd('Answer each one in your head first, then see what the expert says.'),
    h('ol', { class: 'st-qa' }, s.items.map((x) => {
      const ans = h('div', { class: 'st-a', hidden: true }, h('b', null, 'You say'), h('p', null, x.a));
      const btn = h('button', { type: 'button', class: 'st-more', on: { click: () => { ans.hidden = false; btn.remove(); } } }, 'See the answer');
      return h('li', null, h('p', { class: 'st-q' }, `“${x.q}”`), btn, ans);
    })));
  if (s.kind === 'handover') return h('div', { class: 'st-slide st-hand' }, h('span', { class: 'st-k' }, 'Know when to bring someone in'), h('h3', { class: 'st-title' }, s.title),
    h('ul', { class: 'st-traps st-when' }, s.when.map((x) => h('li', null, x))),
    h('blockquote', { class: 'st-line sm' }, h('span', { class: 'st-you' }, 'You say'), `“${s.line}”`));
  if (s.kind === 'words') return h('div', { class: 'st-slide st-words' }, h('span', { class: 'st-k' }, 'New to this? The words you will hear'), h('h3', { class: 'st-title' }, s.title || 'In plain words'),
    h('dl', { class: 'st-dl' }, s.terms.flatMap(([t, d]) => [h('dt', null, t), h('dd', null, d)])), s.say ? kd(s.say) : null);
  if (s.kind === 'traps') return h('div', { class: 'st-slide' }, h('h3', { class: 'st-title' }, s.title), h('ul', { class: 'st-traps' }, s.points.map((p) => h('li', null, p))));
  if (s.kind === 'recap') return h('div', { class: 'st-slide st-keys' }, h('span', { class: 'st-k' }, 'Your keys for the call'), h('h3', { class: 'st-title' }, s.title), h('ol', { class: 'st-recap' }, s.points.map((p) => h('li', null, p))),
    h('div', { class: 'st-next' }, h('span', null, s.next), toPractice ? h('button', { class: 'btn primary', type: 'button', on: { click: toPractice } }, 'Go to Step 2') : null));
  return h('div', { class: 'st-slide' });
}

/** The story player. story = { title, slides }. toPractice scrolls to Step 2. */
export function storyPlayer(moduleKey, story, { toPractice } = {}) {
  const N = story.slides.length;
  let i = Math.min(recall(moduleKey), N - 1);
  const stage = h('div', { class: 'st-stage' });
  const bar = h('div', { class: 'st-progress', role: 'progressbar', 'aria-label': 'Slides', 'aria-valuemin': 1, 'aria-valuemax': N });
  const count = h('span', { class: 'st-count' });
  const back = h('button', { class: 'btn', type: 'button', on: { click: () => go(i - 1) } }, 'Back');
  const next = h('button', { class: 'btn primary', type: 'button', on: { click: () => go(i + 1) } }, 'Next');
  const root = h('div', { class: 'story', tabindex: 0, 'aria-roledescription': 'slides', on: { keydown: (e) => {
    if (e.target.closest('button, textarea, input')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
  } } }, bar, stage, h('div', { class: 'st-nav' }, back, count, next));
  function go(n) {
    i = Math.max(0, Math.min(N - 1, n)); remember(moduleKey, i);
    stage.replaceChildren(slideView(story.slides[i], { onNext: () => go(i + 1), toPractice }));
    bar.replaceChildren(...story.slides.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'on' : '' })));
    bar.setAttribute('aria-valuenow', i + 1);
    count.textContent = `${i + 1} / ${N}`;
    back.disabled = i === 0; next.hidden = i === N - 1;
  }
  go(i);
  return root;
}
