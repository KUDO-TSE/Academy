// KUDOG's module recap: when every step of a module is done, he congratulates the trainee with each task's score and
// the module score. Below the pass mark, or below where they started, he is supportive and gives a training plan.
import { h, api } from './ui.js';
import { kudogSays } from './kudog.js';
import { scoreRing } from './assess-ui.js';

const SB_TITLE = { 'platform-1': 'Sandbox: run a meeting', 'platform-2': 'Sandbox: second meeting', 'hi-1': 'Sandbox: book the interpreters', 'hi-2': 'Sandbox: the client\'s own interpreter', 'operator-1': 'Sandbox: the Operator\'s seat', 'hybrid-1': 'Sandbox: hybrid meeting for the AV engineer', 'rtmp-1': 'Sandbox: stream to YouTube', 'hls-1': 'Sandbox: web page broadcast', 'widget-1': 'Sandbox: embed the widget', 'ringcentral-1': 'Sandbox: RingCentral Events', 'zoom-1': 'Sandbox: KUDO in Zoom', 'teams-1': 'Sandbox: KUDO in Teams', 'meet-1': 'Sandbox: KUDO in Google Meet', 'webex-1': 'Sandbox: KUDO in Webex' };
const href = (k) => `${document.body.dataset.me === '1' ? 'me-' : ''}${k}`;

// The steps under their Academy names (the server keeps its own labels for the admin side).
const STEP_NAME = { lesson: 'Learn', practice: 'Practice', scenario: 'Decide', explain: 'Explain it', check: 'Prove it' };
const TICK = () => { const t = document.createElement('template'); t.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'; return t.content.firstChild; };

/** The course recap (redesign, 6 Dec 2026, classes cr-*): the course score with what it means, then every step as a
 *  tile, a tick when passed or done, the score when there is one. */
// The sandbox is part of Practice (step 2): it shows inside the Practice tile, so the window lists the same steps as
// the course page. Where the sandbox stands in for the practice task, it makes the Practice tile on its own.
function steps(r) {
  const sbx = r.tasks.filter((t) => t.kind === 'sandbox');
  const out = r.tasks.filter((t) => t.kind !== 'sandbox').map((t) => ({ t, sbx: [] }));
  if (!sbx.length) return out;
  const prac = out.find((x) => x.t.kind === 'practice');
  if (prac) prac.sbx = sbx;
  else out.splice(out.findIndex((x) => x.t.kind === 'lesson') + 1, 0, { t: null, sbx });
  return out;
}

// A Practice tile made only of sandbox exercises: its lowest score, else done or not.
function sandboxVal(sbx) {
  const sc = sbx.filter((x) => x.score != null).map((x) => x.score);
  if (sc.length) return `${Math.min(...sc)}%`;
  return sbx.every((x) => x.done) ? 'Done' : 'Not done';
}

function scoreTable(r) {
  const label = (t) => (t.kind === 'sandbox' ? SB_TITLE[t.sandbox] || 'Sandbox exercise' : STEP_NAME[t.kind] || t.label);
  const above = r.overall != null && r.overall >= r.pass;
  const vs = r.initial != null && r.overall != null ? (r.overall > r.initial ? `Up from ${r.initial}% when you started.` : r.overall === r.initial ? `The same as when you started.` : `You started at ${r.initial}%.`) : '';
  return h('div', { class: 'cr' },
    r.overall != null ? h('div', { class: `cr-hero${above ? ' is-ok' : ''}` }, scoreRing(r.overall, { target: r.pass, pass: above, size: 'lg' }),
      h('div', { class: 'cr-hero-t' }, h('span', { class: 'cr-k' }, 'Course score'),
        h('p', { class: 'cr-say' }, `${above ? 'Above' : 'Under'} the ${r.pass}% mark.`, vs ? ` ${vs}` : ''))) : null,
    h('ul', { class: 'cr-steps', 'aria-label': 'Your steps' }, steps(r).map(({ t, sbx }) => {
      const okOf = (x) => (x.score != null ? x.score >= r.pass : !!x.done);
      const ok = (!t || okOf(t)) && sbx.every(okOf);
      const name = t ? label(t) : 'Practice';
      return h('li', { class: ok ? 'is-ok' : 'is-low' },
        h('span', { class: 'cr-dot', 'aria-hidden': 'true' }, ok ? TICK() : '!'),
        h('span', { class: 'cr-name' }, name, t?.note ? h('small', null, t.note) : null,
          ...sbx.map((x) => h('small', null, `${label(x)} (${x.score != null ? `${x.score}%` : x.done ? 'done' : 'not done'})`))),
        h('b', { class: 'cr-val' }, t ? (t.score != null ? `${t.score}%` : t.done ? 'Done' : 'Not done') : sandboxVal(sbx)));
    })));
}

/** How to train on this module: specific to the tasks that were under the mark. */
function trainingPlan(r) {
  const w = new Set(r.weak); const tips = [];
  if (w.has('check')) tips.push(`Retake the course test as practice. It draws new questions${r.poolSize ? ` from a pool of ${r.poolSize}` : ''}; your first-attempt score stays, and you will see what has stuck.`);
  if (w.has('scenario')) tips.push('Replay the Decide step and look for the path an expert would take.');
  if (w.has('explain')) tips.push(`Record your explanation again${r.missed.length ? `, and this time add: ${r.missed.join('; ')}` : ''}.`);
  if (w.has('practice')) tips.push('Do the practice task again, step by step, with the lesson open beside it.');
  if (w.has('sandbox')) tips.push('Run the sandbox exercise again. Take your time on the client call, and use a hint only when you are stuck.');
  tips.push('Go back over the lesson in One page mode, at your own pace: the expert steps and the traps are where most points are lost.');
  tips.push(r.review ? `Your refresher in week ${r.review.week} is your next chance on this course. You will be ready.` : 'Your next scored chance is the Final knowledge test at the end of the Program. Practice now pays off then.');
  tips.push('Stuck on something? Ask me any time, or write to your KUDO Trainer from my panel.');
  return h('div', { class: 'recap-plan' }, h('h3', null, 'How to get better next time'), h('ol', null, tips.map((t) => h('li', null, t))));
}

// Where the trainee goes from the course-complete window, said on the buttons: the next course of their Program
// (named), or My Courses. Closing the window (X, Escape) keeps them where they are.
const myCourses = (close, primary = false) => h('a', { class: `btn${primary ? ' primary' : ''}`, href: `#${href('training')}`, on: { click: close } }, 'Back to My Courses');
function onwards(r, close) {
  if (!r.next?.module) return [myCourses(close, true)];
  return [myCourses(close), h('a', { class: 'btn primary', href: `#${href(`module-${r.next.module}`)}`, on: { click: close } }, 'Go to the next course')];
}

export function showRecap(r, { onClose, markSeen = true } = {}) {
  let say, mood, actions;
  if (r.verdict === 'great') {
    mood = 'excited';
    say = [`Woof woof! You finished ${r.title}. That's a proper KUDO expert move. Proud of you!`];
    actions = (close) => onwards(r, close);
  } else if (r.verdict === 'support') {
    mood = 'concerned';
    // His bubble stays short (it's in his hand); the score and what it means sit in the panel below.
    say = [`You finished ${r.title}, and that deserves a tail wag!`, 'Now we know exactly where to train, and I\'ll be right here with you.'];
    // Train on it now opens the course on the step with the lowest result (the sandbox is part of Practice).
    const weakest = (() => { const low = r.tasks.filter((t) => t.score != null && t.score < r.pass).sort((a, b) => a.score - b.score)[0]; return low ? (low.kind === 'sandbox' ? 'practice' : low.kind) : null; })();
    actions = (close) => [myCourses(close), h('a', { class: 'btn primary', href: `#${href(`module-${r.key}`)}`, on: { click: toCourse(r.key, weakest, close) } }, 'Train on it now')];
  } else {
    mood = 'happy';
    say = [`You finished every step of ${r.title}. Nicely done!`];
    actions = (close) => onwards(r, close);
  }
  const body = h('div', null, scoreTable(r), r.verdict === 'support' ? trainingPlan(r) : r.next ? h('p', { class: 'cr-next' }, h('span', null, 'Up next'), h('b', null, r.next.title)) : null);
  if (markSeen) api('POST', `/api/me/recaps/${encodeURIComponent(r.key)}/seen`).catch(() => {});
  return kudogSays({ title: 'Course complete', say, mood, body, actions, wide: true, onClose });
}

/** After each trainee page: show the next completed module whose recap has not been seen. Resolves true if one opened. */
let checking = false;
// A link from the recap to the course. From another page it navigates (the course page reads the step from
// sessionStorage). On the course page itself the hash doesn't change, so the page is told directly to stay and
// select the step (else closing the recap would move the trainee on to My Courses).
function toCourse(key, step, close) {
  return (e) => {
    if (location.hash.slice(1).split('~')[0] === href(`module-${key}`)) {
      e.preventDefault();
      dispatchEvent(new CustomEvent('academy:stay-on-course', { detail: step }));
    } else {
      try { if (step) sessionStorage.setItem('academy.focusStep', step); } catch { /* not kept */ }
    }
    close();
  };
}

export async function revealRecap(onClose) {
  // Never over the guided tour: it shows when the tour ends.
  if (checking || document.querySelector('.kd-modal, .reveal, .nr-ov, .tour-layer')) return false;
  checking = true;
  try {
    const { recap } = await api('GET', '/api/me/recaps/pending');
    if (!recap) return false;
    showRecap(recap, { onClose });
    return true;
  } catch { return false; } finally { checking = false; }
}

/** The "course complete" line on a module page, with a button to open the recap again. */
export function recapBanner(key) {
  const box = h('div');
  api('GET', `/api/me/modules/${encodeURIComponent(key)}/recap`).then(({ recap: r }) => {
    if (!r?.complete) return;
    box.replaceChildren(h('div', { class: `recap-banner ${r.verdict}` },
      h('span', { class: 'kd-face', 'aria-hidden': 'true', style: 'background-image:url(/kudog-face.webp)' }),
      h('div', null, h('b', null, 'Course complete.'), r.overall != null ? h('span', null, ` Your course score is ${r.overall}%${r.verdict === 'support' ? '. Your recap has a plan to train on it.' : '.'}`) : null),
      h('button', { type: 'button', class: 'btn sm', on: { click: () => showRecap(r, { markSeen: false }) } }, 'See my recap')),
      // What comes next in the Program, so a finished course never leaves the trainee wondering.
      r.next ? h('div', { class: 'recap-next' }, h('span', null, 'Up next'), h('b', null, r.next.title),
        // One primary action per page: under the mark, training comes first (the step card's Practice it again).
        h('a', { class: `btn sm${r.verdict === 'support' ? '' : ' primary'}`, href: `#${href(`module-${r.next.module}`)}` }, 'Go to the next course')) : null);
  }).catch(() => {});
  return box;
}
