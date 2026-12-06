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

function slideView(s, { onNext, toPractice, chapters = [] }) {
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
      out.replaceChildren(...[h('div', { class: `st-cons ${o.ok ? 'ok' : 'no'}` }, h('b', null, o.ok ? 'That is what the expert does. ' : 'What happens: '), o.then),
        o.ok ? null : h('div', { class: 'st-cons ok' }, h('b', null, 'The expert: '), `${best.t}. ${best.then}`),
        h('button', { class: 'btn primary sm', type: 'button', style: 'margin-top:10px', on: { click: onNext } }, 'Continue')].filter(Boolean));
    } } }, o.t)));
    return h('div', { class: 'st-slide decide' }, h('div', { class: 'st-tag' }, s.tag), h('blockquote', { class: 'st-quote sm' }, `“${s.quote}”`), h('h3', { class: 'st-title' }, s.question), opts, out);
  }
  // A page of the focus-mode book built by the course page (what changed, the video, a key point, the worked example...).
  if (s.kind === 'page') return h('div', { class: `st-slide bk-own ${s.cls || ''}` }, ...s.render().filter(Boolean));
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
  if (s.kind === 'asks') return h('div', { class: 'st-slide st-asks' }, h('span', { class: 'st-k' }, s.k || 'Questions clients ask'), h('h3', { class: 'st-title' }, s.title || 'What would you answer?'),
    kd(s.intro || 'Answer each one in your head first, then see what the expert says.'),
    h('ol', { class: 'st-qa' }, s.items.map((x) => {
      const ans = h('div', { class: 'st-a', hidden: true }, h('b', null, s.ansLabel || 'You say'), h('p', null, x.a));
      const btn = h('button', { type: 'button', class: 'st-more', on: { click: () => { ans.hidden = false; btn.remove(); } } }, s.reveal || 'See the answer');
      return h('li', null, h('p', { class: 'st-q' }, `“${x.q}”`), btn, ans);
    })));
  if (s.kind === 'handover') return h('div', { class: 'st-slide st-hand' }, h('span', { class: 'st-k' }, 'Know when to bring someone in'), h('h3', { class: 'st-title' }, s.title),
    h('ul', { class: 'st-traps st-when' }, s.when.map((x) => h('li', null, x))),
    h('blockquote', { class: 'st-line sm' }, h('span', { class: 'st-you' }, 'You say'), `“${s.line}”`));
  if (s.kind === 'words') return h('div', { class: 'st-slide st-words' }, h('span', { class: 'st-k' }, 'New to this? The words you will hear'), h('h3', { class: 'st-title' }, s.title || 'In plain words'),
    h('dl', { class: 'st-dl' }, s.terms.flatMap(([t, d]) => [h('dt', null, t), h('dd', null, d)])), s.say ? kd(s.say) : null);
  // A scenario opens: where we are in the client's journey, who is on the call, and what they need from it.
  if (s.kind === 'chapter') {
    const n = s.ch + 1;
    return h('div', { class: 'st-slide st-chapter' },
      h('span', { class: 'st-k' }, `Scenario ${n} of ${chapters.length}`), h('h3', { class: 'st-title' }, chapters[s.ch]?.t || s.title),
      h('p', { class: 'st-when' }, s.when),
      h('ol', { class: 'st-road', 'aria-label': 'The client journey' }, chapters.map((c, k) => h('li', { class: k < s.ch ? 'done' : k === s.ch ? 'on' : '', 'aria-current': k === s.ch ? 'step' : null },
        h('span', { class: 'st-road-n' }, k < s.ch ? icon('check') : k + 1), h('span', null, c.t)))),
      h('div', { class: 'st-cast' }, s.cast.map(([who, role]) => h('div', { class: 'st-person' }, h('span', { class: 'st-av', 'aria-hidden': 'true' }, who[0]), h('span', null, h('b', null, who), h('small', null, role))))),
      h('div', { class: 'st-goal' }, h('b', null, s.goalLabel || 'What they need from this call'), h('p', null, s.goal)),
      s.say ? kd(s.say) : null);
  }
  // The client speaks; the trainee taps what tells them the solution fits (green) or needs checking (amber).
  if (s.kind === 'tells') {
    const tells = s.quote.filter((x) => typeof x !== 'string');
    const found = new Set();
    const list = h('ul', { class: 'st-tell-list', 'aria-live': 'polite' });
    const count = h('span', { class: 'st-tell-count' });
    const done = h('div');
    const btns = [];
    const reveal = (t, b) => {
      if (found.has(t)) return; found.add(t); b.classList.add('found', t.fit); b.setAttribute('aria-pressed', 'true');
      list.append(h('li', { class: t.fit }, h('span', { class: 'st-tell-mark', 'aria-hidden': 'true' }, t.fit === 'yes' ? icon('check') : '?'), h('span', null, h('b', null, `“${t.t}”`), h('span', null, t.why))));
      count.textContent = `${found.size} of ${tells.length} tells spotted`;
      if (found.size === tells.length) { showAll.remove(); done.replaceChildren(s.say ? kd(s.say) : ''); }
    };
    const quote = h('blockquote', { class: 'st-quote st-tells' }, '“', s.quote.map((x) => {
      if (typeof x === 'string') return x;
      // A span, not a button, so a long phrase wraps with the sentence like the words around it.
      const b = h('span', { class: 'st-tell', role: 'button', tabindex: 0, 'aria-pressed': 'false', on: { click: () => reveal(x, b), keydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(x, b); } } } }, x.t); btns.push([x, b]); return b;
    }), '”');
    const showAll = h('button', { type: 'button', class: 'st-more', on: { click: () => btns.forEach(([x, b]) => reveal(x, b)) } }, 'Show all the tells');
    count.textContent = `0 of ${tells.length} tells spotted`;
    return h('div', { class: 'st-slide st-tellslide' }, h('span', { class: 'st-k' }, 'Listen for the tells'), h('div', { class: 'st-tag' }, s.tag),
      quote, h('div', { class: 'st-who' }, s.who), kd(s.ask || 'Tap the words that tell you which solution fits.'),
      h('div', { class: 'st-tell-bar' }, count, showAll), list, done);
  }
  // Not enough tells: the questions to ask, and where each answer leads.
  if (s.kind === 'probe') return h('div', { class: 'st-slide st-probe' }, h('span', { class: 'st-k' }, 'Not sure yet? Ask'), h('h3', { class: 'st-title' }, s.title),
    s.say ? kd(s.say) : null,
    h('ol', { class: 'st-qa' }, s.items.map((x) => {
      const routes = h('ul', { class: 'st-routes', hidden: true }, x.routes.map((r) => h('li', { class: r.fit ? 'fit' : 'other' },
        h('span', { class: 'st-route-if' }, r.if), h('span', { class: 'st-route-then' }, h('span', { class: 'st-route-ic', 'aria-hidden': 'true' }, r.fit ? icon('check') : '→'), r.then))));
      const btn = h('button', { type: 'button', class: 'st-more', on: { click: () => { routes.hidden = false; btn.remove(); } } }, 'Where the answer leads');
      return h('li', null, h('p', { class: 'st-q' }, `“${x.q}”`), x.why ? h('p', { class: 'st-qwhy' }, x.why) : null, btn, routes);
    })));
  // What the client weighs: one tab per concern, her question, what you say, and what makes it true.
  if (s.kind === 'lenses') {
    const seen = new Set([0]);
    const panel = h('div', { class: 'st-lens-panel', role: 'tabpanel' });
    const note = h('span', { class: 'st-tell-count' });
    const tabs = s.items.map((x, k) => h('button', { type: 'button', role: 'tab', class: 'st-lens-tab', 'aria-selected': 'false', on: { click: () => pick(k) } }, h('span', { class: 'st-lens-n' }, k + 1), x.lens));
    const pick = (k) => {
      seen.add(k); tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === k)); t.classList.toggle('seen', seen.has(j)); });
      const x = s.items[k];
      panel.replaceChildren(...[h('p', { class: 'st-q' }, `“${x.she}”`),
        h('blockquote', { class: 'st-line sm' }, h('span', { class: 'st-you' }, 'You say'), `“${x.you}”`),
        h('div', { class: 'st-behind' }, h('b', null, 'What makes it true'), h('ul', null, x.proof.map((p) => h('li', null, p)))),
        k < s.items.length - 1 ? h('button', { type: 'button', class: 'st-more', on: { click: () => pick(k + 1) } }, `Next: ${s.items[k + 1].lens}`) : null].filter(Boolean));
      note.textContent = seen.size === s.items.length ? 'All four covered' : `${seen.size} of ${s.items.length} covered`;
    };
    const root = h('div', { class: 'st-slide st-lenses' }, h('span', { class: 'st-k' }, 'What the client weighs'), h('h3', { class: 'st-title' }, s.title),
      h('div', { class: 'st-lens-tabs', role: 'tablist' }, tabs), note, panel);
    pick(0); return root;
  }
  // A guided walk through a set-up: the steps on one side, the screen of the step on the other.
  if (s.kind === 'walk') {
    let k = 0; const seen = new Set();
    const steps = s.steps.map((x, j) => h('li', null, h('button', { type: 'button', class: 'st-walk-step', on: { click: () => go(j) } }, h('span', { class: 'st-walk-n' }, j + 1), h('span', { class: 'st-walk-t' }, x.t))));
    const detail = h('div', { class: 'st-walk-detail', 'aria-live': 'polite' });
    const go = (j) => {
      k = j; seen.add(j);
      steps.forEach((li, i) => { const b = li.firstChild; b.classList.toggle('on', i === k); b.classList.toggle('seen', seen.has(i)); b.setAttribute('aria-current', i === k ? 'step' : 'false'); });
      const x = s.steps[k];
      detail.replaceChildren(...[h('p', { class: 'st-walk-where' }, x.where || ''), h('h4', null, x.t), h('ul', { class: 'st-walk-do' }, x.d.map((d) => h('li', null, d))),
        x.mock ? mockView(x.mock) : null,
        h('div', { class: 'st-walk-nav' }, h('button', { type: 'button', class: 'btn sm', disabled: k === 0, on: { click: () => go(k - 1) } }, 'Previous'),
          h('span', null, `Step ${k + 1} of ${s.steps.length}`),
          k < s.steps.length - 1 ? h('button', { type: 'button', class: 'btn primary sm', on: { click: () => go(k + 1) } }, 'Next step') : h('button', { type: 'button', class: 'btn primary sm', on: { click: onNext } }, 'Done, continue'))].filter(Boolean));
    };
    const root = h('div', { class: 'st-slide st-walk' }, h('span', { class: 'st-k' }, s.k || 'Walk it through'), h('h3', { class: 'st-title' }, s.title),
      s.say ? h('blockquote', { class: 'st-line sm' }, h('span', { class: 'st-you' }, 'You say'), `“${s.say}”`) : null,
      h('div', { class: 'st-walk-grid' }, h('ol', { class: 'st-walk-list' }, steps), detail));
    go(0); return root;
  }
  // A checklist the client keeps: ticking is for the trainee to rehearse it, nothing is stored.
  if (s.kind === 'checklist') {
    const n = h('span', { class: 'st-tell-count' });
    const upd = () => { const c = root.querySelectorAll('.st-check input:checked').length; n.textContent = c === s.items.length ? 'Ready for every meeting' : `${c} of ${s.items.length} checked`; };
    const root = h('div', { class: 'st-slide st-checks' }, h('span', { class: 'st-k' }, s.k || 'A checklist to leave behind'), h('h3', { class: 'st-title' }, s.title),
      s.say ? kd(s.say) : null,
      h('ul', { class: 'st-check-list' }, s.items.map(([t, d]) => h('li', null, h('label', { class: 'st-check' }, h('input', { type: 'checkbox', on: { change: upd } }), h('span', { class: 'st-box', 'aria-hidden': 'true' }, icon('check')), h('span', null, h('b', null, t), d ? h('small', null, d) : null))))), n);
    upd(); return root;
  }
  // Two people, side by side: what each one does, in order.
  if (s.kind === 'split') return h('div', { class: 'st-slide st-split' }, h('span', { class: 'st-k' }, s.k || 'Who does what'), h('h3', { class: 'st-title' }, s.title),
    s.say ? h('blockquote', { class: 'st-line sm' }, h('span', { class: 'st-you' }, 'You say'), `“${s.say}”`) : null,
    h('div', { class: 'st-split-cols' }, s.cols.map((c) => h('div', { class: 'st-split-col' }, h('b', null, c.who), h('ol', null, c.steps.map((x) => h('li', null, Array.isArray(x) ? [h('span', { class: 'st-split-when' }, x[0]), x[1]] : x)))))));
  // The end of a scenario: what you leave the call with.
  if (s.kind === 'wrap') return h('div', { class: 'st-slide st-wrap' }, h('span', { class: 'st-k' }, 'Before you hang up'), h('h3', { class: 'st-title' }, s.title),
    h('ul', { class: 'st-wrap-list' }, s.points.map((p) => h('li', null, h('span', { class: 'st-road-n' }, icon('check')), p))), s.say ? kd(s.say) : null);
  if (s.kind === 'traps') return h('div', { class: 'st-slide' }, h('h3', { class: 'st-title' }, s.title), h('ul', { class: 'st-traps' }, s.points.map((p) => h('li', null, p))));
  if (s.kind === 'recap') return h('div', { class: 'st-slide st-keys' }, h('span', { class: 'st-k' }, 'Your keys for the call'), h('h3', { class: 'st-title' }, s.title), h('ol', { class: 'st-recap' }, s.points.map((p) => h('li', null, p))),
    h('div', { class: 'st-next' }, h('span', null, s.next), toPractice ? h('button', { class: 'btn primary', type: 'button', on: { click: toPractice } }, toPractice.label || 'Go to Step 2') : null));
  return h('div', { class: 'st-slide' });
}

/** The story player. story = { title, slides }. toPractice opens Step 2. */
export function storyPlayer(moduleKey, story, { toPractice } = {}) {
  const N = story.slides.length;
  const chapters = story.chapters || [];
  let i = Math.min(recall(moduleKey), N - 1);
  const stage = h('div', { class: 'st-stage' });
  const bar = h('div', { class: `st-progress${story.chapters ? ' chaptered' : ''}`, role: 'progressbar', 'aria-label': 'Slides', 'aria-valuemin': 1, 'aria-valuemax': N });
  if (chapters.length) { bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Scenarios'); }
  const count = h('span', { class: 'st-count' });
  const back = h('button', { class: 'btn', type: 'button', on: { click: () => go(i - 1) } }, 'Back');
  const next = h('button', { class: 'btn primary', type: 'button', on: { click: () => go(i + 1) } }, 'Next');
  const root = h('div', { class: 'story', tabindex: 0, 'aria-roledescription': 'slides', on: { keydown: (e) => {
    // In focus mode the reader turns the pages (arrow keys included), from slide to slide and step to step.
    if (root.closest('.fm') || e.target.closest('button, textarea, input')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
  } } }, bar, stage, h('div', { class: 'st-nav' }, back, count, next));
  function go(n) {
    const to = Math.max(0, Math.min(N - 1, n)), dir = to > i ? 'fwd' : to < i ? 'back' : '';
    i = to; remember(moduleKey, i);
    // The page turns the way you read: forward slides in from the right, back from the left.
    stage.className = `st-stage${dir ? ` turn-${dir}` : ''}`;
    stage.replaceChildren(slideView(story.slides[i], { onNext: () => go(i + 1), toPractice, chapters }));
    const dash = (k) => h('i', { class: k < i ? 'done' : k === i ? 'on' : '' });
    // A story told in scenarios shows them on the bar: one group per scenario, named, the current one in bold.
    if (chapters.length) {
      const cur = story.slides[i].ch ?? 0;
      bar.replaceChildren(...chapters.map((c, ci) => h('button', { type: 'button', class: `st-pchap${ci === cur ? ' on' : ''}`, title: `Go to scenario ${ci + 1}`, on: { click: () => go(story.slides.findIndex((x) => x.ch === ci)) } },
        h('span', { class: 'st-pdash' }, story.slides.map((x, k) => (x.ch === ci ? dash(k) : null)).filter(Boolean)), h('span', { class: 'st-plabel' }, `${ci + 1}. ${c.t}`))));
    } else bar.replaceChildren(...story.slides.map((_, k) => dash(k)));
    bar.setAttribute('aria-valuenow', i + 1);
    count.textContent = `${i + 1} / ${N}`;
    back.disabled = i === 0; next.hidden = i === N - 1;
    root.dispatchEvent(new CustomEvent('story:turn', { bubbles: true }));
  }
  // The focus reader drives the slides through this (which page, how many, go to a page).
  root.story = { get i() { return i; }, N, go };
  go(i);
  return root;
}

// ---------------------------------------------------------------------------------------------------------------
// Focus mode's Learn: the course as a book. Every page is drawn on a sheet that fits the reader, with nothing to
// scroll: the page is zoomed to the largest size that fits (between MIN and MAX), and fitted again when the window
// changes or something on the page opens (an answer revealed, a tab picked). Below MIN (a long page on a small phone)
// the sheet scrolls rather than hide anything. The reader's footer turns the pages through root.story.
const MIN = 0.7, MAX = 1.18;
export function bookPlayer(bookKey, story, { toPractice, tools } = {}) {
  const N = story.slides.length;
  const chapters = story.chapters || [];
  const key = `academy.book.${bookKey}`;
  let i = (() => { try { return Math.min(Number(localStorage.getItem(key)) || 0, N - 1); } catch { return 0; } })();
  const page = h('div', { class: 'bk-page' });
  const stage = h('div', { class: 'bk-stage' }, page);
  const bar = h('div', { class: 'st-progress chaptered bk-bar', role: 'group', 'aria-label': 'Pages of this lesson' });
  const root = h('div', { class: 'book', 'aria-roledescription': 'book' }, h('div', { class: 'bk-top' }, bar, tools || null), stage);
  // The bar groups the pages: one group per scenario of the story, one per page (or set of pages) the course page added.
  const groups = [];
  story.slides.forEach((x, k) => {
    // Pages added by the course page share a group when they share a key (the pages of What KUDO can do).
    const gk = x.ch != null ? `c${x.ch}` : x.group ? `g${x.group}` : x.label ? `x${k}` : 'plain';
    const last = groups[groups.length - 1];
    if (last && last.gk === gk) last.idx.push(k);
    else groups.push({ gk, idx: [k], label: x.ch != null ? `${x.ch + 1}. ${chapters[x.ch]?.t || ''}` : x.label || '' });
  });
  let raf = 0;
  const fit = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const cs = getComputedStyle(stage);
      const avail = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (avail <= 0) return;
      stage.classList.remove('bk-over');
      const tall = (z) => { page.style.zoom = String(z); return page.getBoundingClientRect().height > avail + 1; };
      let lo, hi;
      if (!tall(1)) { lo = 1; hi = MAX; if (!tall(MAX)) { lo = MAX; hi = MAX; } }
      else { lo = MIN; hi = 1; if (tall(MIN)) { page.style.zoom = String(MIN); stage.classList.add('bk-over'); return; } }
      for (let n = 0; n < 7 && hi - lo > 0.01; n++) { const mid = (lo + hi) / 2; if (tall(mid)) hi = mid; else lo = mid; }
      page.style.zoom = String(lo);
    });
  };
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage);
  new MutationObserver(fit).observe(page, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'open', 'aria-selected'] });
  page.addEventListener('load', fit, true);
  function go(n) {
    const to = Math.max(0, Math.min(N - 1, n)), dir = to > i ? 'fwd' : to < i ? 'back' : '';
    i = to; try { localStorage.setItem(key, String(i)); } catch { /* not kept */ }
    stage.className = `bk-stage${dir ? ` turn-${dir}` : ''}`;
    page.replaceChildren(slideView(story.slides[i], { onNext: () => go(i + 1), toPractice, chapters }));
    stage.scrollTop = 0;
    const dash = (k) => h('i', { class: k < i ? 'done' : k === i ? 'on' : '' });
    bar.replaceChildren(...groups.map((g) => (g.label
      ? h('button', { type: 'button', class: `st-pchap${g.idx.includes(i) ? ' on' : ''}`, title: g.label, on: { click: () => go(g.idx[0]) } },
        h('span', { class: 'st-pdash' }, g.idx.map(dash)), h('span', { class: 'st-plabel' }, g.label))
      : h('span', { class: 'st-pchap bk-plain' }, h('span', { class: 'st-pdash' }, g.idx.map(dash))))));
    fit();
    root.dispatchEvent(new CustomEvent('story:turn', { bubbles: true }));
  }
  root.story = { get i() { return i; }, N, go };
  go(i);
  return root;
}
