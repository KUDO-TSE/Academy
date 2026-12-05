// KUDOG's soft onboarding for trainees (2 Dec 2026). It replaces the trainee guided tour.
// The trainee leads: KUDOG introduces himself once on Home, then shows one tip at a time, only when the trainee gets
// somewhere for the first time (their first course, each page, their first card). Tips never block the page: no shade,
// no forced order, a pulsing ring on what he points at and a small bubble with "Got it". "I'll explore on my own"
// turns them all off; "Show me around again" in the menu starts over. Seen tips are saved on the server (users.hints).
import { h, api } from './ui.js';
import { kudogPuppet } from './kudog.js';

let me = null;
export const setOnboardUser = (u) => { me = u; };
const isTraineeView = () => !!me && (me.role !== 'admin' || !!me.actingAs);
const hints = () => me?.hints || {};
const seen = (k) => !!hints()[k];
const tipsOn = () => isTraineeView() && !hints().off && seen('intro');
const save = async (body) => { try { const r = await api('POST', '/api/auth/hints', body); if (me) me.hints = r.hints || {}; } catch { /* shown again next time */ } };
const mark = (k) => { if (me) me.hints = { ...hints(), [k]: new Date().toISOString() }; return save({ key: k }); };
const touch = () => typeof matchMedia === 'function' && !matchMedia('(any-hover: hover)').matches;
const plain = () => (me?.track && me.track !== 'client') || me?.stage === 'onboarding';
const busy = () => !!document.querySelector('.tour-layer, .overlay, .nr-ov, .ob-intro, .ob-tip, .cm-tip, .fm:not([hidden])');
const route = () => (location.hash || '#programme').slice(1).replace(/^me-/, '');

// ------------------------------------------------------------------ the introduction (first visit to Home)
/** KUDOG introduces himself: three short beats, with him reacting. Pet him and he answers. Ends with a choice. */
export function showIntro({ replay = false } = {}) {
  if (document.querySelector('.ob-intro')) return;
  const beats = [
    { mood: 'excited', t: `Woof! Hi${me?.name ? ` ${me.name.split(' ')[0]}` : ''}, I am KUDOG.`,
      p: `Your coach in the KUDO Academy. ${plain() ? 'Your plan is short and self-paced.' : 'For the next 12 weeks, I help you master the KUDO client scenarios.'} I sit on every page, and you can ask me anything.` },
    { mood: 'talking', t: 'One step at a time',
      p: plain() ? 'One course at a time: Learn, then Prove it with a short test. Home always shows your next step, with a button to take you there.'
        : 'One course at a time, and every course has the same steps: Learn, Practice, Decide, Explain it, Prove it. Home always shows your next step, with a button to take you there.' },
    { mood: 'tilt', t: 'You lead, I follow',
      p: 'I won\'t walk you around. When you get somewhere new, I point out the one thing worth knowing, once. Skip any tip, or explore on your own and I stay quiet.' },
  ];
  let i = 0;
  const dog = kudogPuppet({ size: 120, label: 'Pet KUDOG', onPet: () => { dog.mood('excited'); petLine.textContent = ['Hehe, that tickles!', 'Again! Again!', 'Best trainee ever.'][pets++ % 3]; } });
  let pets = 0;
  const petLine = h('p', { class: 'ob-pet', 'aria-live': 'polite' });
  const body = h('div', { class: 'ob-body' });
  const box = h('div', { class: 'ob-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ob-title' }, h('div', { class: 'ob-dog' }, dog.el, petLine), body);
  const ov = h('div', { class: 'ob-intro' }, box);
  const finish = async (how) => {
    ov.classList.add('is-out'); setTimeout(() => { ov.remove(); dog.stop(); }, 240);
    document.removeEventListener('keydown', onKey, true);
    if (me) me.hints = { ...hints(), intro: new Date().toISOString(), ...(how === 'off' ? { off: true } : {}) };
    await save({ key: 'intro' }); if (how === 'off') await save({ off: true });
    if (how !== 'off') setTimeout(() => onboardRoute(), 400);
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish('on'); } };
  const show = () => {
    const b = beats[i], last = i === beats.length - 1;
    body.replaceChildren(
      h('h2', { id: 'ob-title', class: 'ob-t' }, b.t), h('p', { class: 'ob-p' }, b.p),
      h('div', { class: 'ob-dots', 'aria-hidden': 'true' }, beats.map((_, k) => h('i', { class: k === i ? 'on' : k < i ? 'past' : '' }))),
      h('div', { class: 'ob-acts' },
        last ? h('button', { type: 'button', class: 'btn primary', on: { click: () => finish('on') } }, replay ? 'Show me again' : 'Let\'s go')
          : h('button', { type: 'button', class: 'btn primary', on: { click: () => { i++; show(); } } }, 'Next'),
        last ? h('button', { type: 'button', class: 'btn ob-own', on: { click: () => finish('off') } }, 'I\'ll explore on my own')
          : i > 0 ? h('button', { type: 'button', class: 'btn', on: { click: () => { i--; show(); } } }, 'Back') : null),
      i === 0 ? h('p', { class: 'ob-hint' }, 'Psst: you can pet me.') : '');
    setTimeout(() => dog.mood(b.mood), 120);
    body.querySelector('.btn.primary')?.focus({ preventScroll: true });
  };
  document.addEventListener('keydown', onKey, true);
  document.body.append(ov); requestAnimationFrame(() => ov.classList.add('is-in')); dog.start(); show();
}

// ------------------------------------------------------------------ one tip, pointing at one thing
/** A bubble beside (or above, on the phone's bottom bar) the target, with a pulsing ring on it. Non-blocking. */
export function showTip(key, target, text, { action = null, seq = null } = {}) {
  if (!target || document.querySelector('.ob-tip')) return false;
  const vis = target.getBoundingClientRect();
  if (!vis.height) return false;
  if (vis.top < 60 || vis.bottom > window.innerHeight - 20) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  target.classList.add('ob-spot');
  const more = seq && seq.i < seq.n - 1;
  const ok = h('button', { type: 'button', class: `btn sm${more ? ' primary' : ''}` }, more ? 'Next' : 'Got it');
  const tip = h('div', { class: 'ob-tip', role: 'dialog', 'aria-label': 'A tip from KUDOG' },
    h('img', { class: 'ob-tip-dog', src: '/kudog-face.webp', alt: '' }),
    h('div', null, seq && seq.n > 1 ? h('span', { class: 'ob-tip-n' }, `${seq.i + 1} of ${seq.n}`) : null, h('p', { class: 'ob-tip-say' }, text),
      h('div', { class: 'ob-tip-acts' }, action ? h('a', { class: 'btn primary sm', href: action.href, on: { click: () => setTimeout(end, 0) } }, action.label) : null, ok,
        more ? h('button', { type: 'button', class: 'btn sm', on: { click: () => end() } }, 'Later') : null,
        h('button', { type: 'button', class: 'ob-tip-off', on: { click: () => { end(); save({ off: true }).then(() => { if (me) me.hints = { ...hints(), off: true }; }); } } }, 'No more tips'))));
  let done = false;
  function end() { if (done) return; done = true; target.classList.remove('ob-spot'); tip.classList.remove('is-in'); setTimeout(() => tip.remove(), 180);
    window.removeEventListener('hashchange', end); document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); }
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); end(); } };
  function place() {
    if (done) return;
    const r = target.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, tw = tip.offsetWidth, th = tip.offsetHeight;
    const below = !target.closest('.tabbar') && (r.right + 14 + tw > vw || r.width > vw * 0.4);
    let left, top, side;
    if (target.closest('.tabbar') || (below && r.bottom + 14 + th > vh)) { side = 'up'; left = r.left + r.width / 2 - tw / 2; top = r.top - th - 14; }
    else if (below) { side = 'down'; left = Math.min(r.left + 24, r.right - tw); top = r.bottom + 14; }
    else { side = 'right'; left = r.right + 14; top = r.top + r.height / 2 - 40; }
    left = Math.max(8, Math.min(vw - tw - 8, left)); top = Math.max(8, Math.min(vh - th - 8, top));
    tip.className = `ob-tip ${side}${tip.classList.contains('is-in') ? ' is-in' : ''}`;
    Object.assign(tip.style, { left: `${left}px`, top: `${top}px` });
    tip.style.setProperty('--ax', side === 'right' ? '0px' : `${Math.max(18, Math.min(tw - 18, r.left + r.width / 2 - left))}px`);
  }
  ok.addEventListener('click', () => { end(); if (more) setTimeout(() => seq.next(), 220); }); target.addEventListener('click', end, { once: true });
  window.addEventListener('hashchange', end); document.addEventListener('keydown', onKey, true); window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
  document.body.append(tip); place(); setTimeout(place, 400);
  requestAnimationFrame(() => tip.classList.add('is-in'));
  if (!seq || seq.i === 0) mark(key);
  (ok).focus({ preventScroll: true });
  return true;
}

// ------------------------------------------------------------------ which tip, where
// In the order a trainee meets them. Each waits for what comes before it (needs), and for its page and its target.
// Selectors separated by commas are tried in order: the first one on screen wins.
const visible = (sel) => { for (const one of sel.split(',')) { const el = [...document.querySelectorAll(one.trim())].find((x) => x.getClientRects().length && x.offsetParent !== null); if (el) return el; } return null; };
const TIPS = [
  { key: 'home-next', on: 'programme', sel: '.status-bar .sb-go, .status-bar',
    text: () => (plain() ? 'Your next step is right here. Open it whenever you\'re ready: this button always takes you to what comes next.' : 'Your next step is right here. Open it whenever you\'re ready: this button always takes you to what comes next, week after week.') },
  { key: 'course-steps', on: /^module-/, sel: '.mtrack-steps', text: () => 'The steps of this course, in order. Take them at your pace: each one gets a tick when it is done, and I keep your place if you stop.' },
  // The three pages at the heart of the training: KUDOG walks through each part, the first time, one bubble at a time.
  { key: 'page-training', on: 'training', steps: [
    { sel: '.training-top', text: () => 'Your focus areas: the courses I picked for you from your initial assessment and what you told us. They come first in your Program, with extra practice.' },
    { sel: '.month-plan .mp-tabs, .month-plan', text: () => (plain() ? 'Your plan, one course at a time. Each course shows its steps, and its button takes you in.' : 'Your 12 weeks, month by month, one course a week. Each week shows its course and its steps; done early, you can go ahead to next week\'s course.') },
    { sel: '.month-plan .lg-row, .month-plan .mp-week.is-now, .month-plan', text: () => 'Inside a course, the steps go in order: Learn, Practice, Decide, Explain it, then Prove it with the course test. A tick means done; the button always opens where you left off.' },
    { sel: '.cmap', text: () => 'How the 12 courses fit together, with the client request behind each one. When you have a choice, read left to right: each group builds on the one before.' },
  ] },
  { key: 'page-results', on: 'results', steps: [
    { sel: '.ledger .sheet', text: () => 'Your average across the course tests you have taken. The pass mark is 80%, and your first attempt is the score that counts: retakes are practice. A test to retake shows up right here, with its button.' },
    { sel: '.lg-months .mp-tabs, .lg-months', text: () => 'Your results month by month. Pick a month to see each week\'s course, its course test score and a circle per step.' },
    { sel: '.lg-months .mp-week.is-done .lg-rows, .lg-months .mp-week.is-now .lg-rows, .lg-months', text: () => 'A number in a circle is your score on that step: Practice, Explain it, Prove it. On a finished course, Review my results opens my recap of it, step by step.' },
    { sel: '.sp-fold', text: () => 'My starting point: your Self Assessment and initial knowledge test, kept as your baseline. Everything you do here is measured from it.' },
  ] },
  { key: 'page-progress', on: 'progress', steps: [
    { sel: '.ps4-p', text: () => 'Your readiness: where you stand across the 12 courses, from your starting point to now. This is the figure your Program is built to raise.' },
    { sel: '.mm-card .mm-row, .mm-card li, .mm-card', text: () => `One line per course. The empty dot is where you started, the full one is where you are now, and the flag is your target. ${touch() ? 'Tap' : 'Point at'} any dot and I tell you more.` },
    { sel: '.mm-card h2, .mm-card', text: () => 'What moves it: your first attempts only. The first sandbox run, the first Decide, the first Explain it and the first course test. Lessons and retakes don\'t, so give the first try your best.' },
    { sel: '.ps4-dots, .ps4-p', text: () => 'Your targets depend on what your role needs on each course: 80% where you set it up yourself, 70% where you set it up with Support, 60% where you need to know it. A green dot is a course at target.' },
  ] },
  { key: 'page-challenge', on: 'challenge', sel: '.page-head h1', text: () => 'A weekly competition open to all trainees: test your knowledge against the others. The top three of the week earn a card.' },
  { key: 'page-wall', on: 'wall', sel: '.page-head h1', text: () => 'When you brag about a card, I write it on this board for every trainee. Send a Paw five when a colleague shares theirs.' },
  { key: 'page-collection', on: 'collection', sel: '.page-head h1', text: () => 'Your binder: the cards you have earned, and the ones still to win. Open a card you own to brag about it on the Team wall.' },
  { key: 'ask', on: 'programme', needs: ['home-next', 'collection'], sel: '.co-fab', text: () => 'Stuck, or wondering what is next? Ask me. I know your plan, your scores and every course.' },
];

/** After each page (and once the intro is done): show the first tip this page has, if any. One tip at a time. */
export async function onboardRoute() {
  if (!isTraineeView()) return;
  const r = route();
  if (!seen('intro') && !hints().off) { if (r === 'programme' && !busy()) showIntro(); return; }
  if (!tipsOn()) return;
  for (let tries = 0; tries < 8; tries++) {
    await new Promise((res) => setTimeout(res, tries ? 500 : 900));
    if (route() !== r) return;
    if (busy()) continue;
    const t = TIPS.find((x) => !seen(x.key) && (x.on instanceof RegExp ? x.on.test(r) : x.on === r) && (x.needs || []).every(seen));
    if (!t) return;
    if (t.steps) { if (walk(t)) return; continue; }
    const el = visible(t.sel);
    if (el && showTip(t.key, el, t.text())) return;
  }
}

/** A walk through one page: only the parts that are on the screen, one bubble after the other (Next, or Later). */
function walk(t) {
  const parts = t.steps.map((p) => ({ ...p, el: visible(p.sel) })).filter((p) => p.el)
    .filter((p, i, a) => a.findIndex((q) => q.el === p.el) === i); // never the same thing twice
  if (!parts.length) return false;
  const r = route();
  const show = (i) => { if (route() !== r || busy()) return; const p = parts[i]; if (!p.el.isConnected) p.el = visible(p.sel); if (!p.el) return;
    showTip(t.key, p.el, p.text(), { seq: { i, n: parts.length, next: () => show(i + 1) } }); };
  show(0);
  return true;
}

/** After the first card: KUDOG points at My Collection in the menu (sidebar, or the bottom bar on a phone). */
export function pointToCollection() {
  if (!tipsOn() || seen('collection')) return;
  const link = visible('.tabbar a[href="#collection"], .nav a[href="#collection"]');
  if (!link) return;
  showTip('collection', link, 'Psst! Every card you earn lands in My Collection: your binder, the cards still to win, and Brag about it for the Team wall.', { action: { href: '#collection', label: 'Show me' } });
}

/** "Show me around again", in the menu: all tips start over, beginning with the introduction. */
export async function replayOnboarding() {
  await save({ reset: true }); if (me) me.hints = {};
  if (route() !== 'programme') { location.hash = '#programme'; setTimeout(() => showIntro({ replay: true }), 600); } else showIntro({ replay: true });
}
