// Guided tour: a short, role-based walk through the Academy Tracker.
// Shown automatically on the first sign-in (with Skip), then available any time from "Guided tour" in the menu.
// Each step can open a page (route), then highlights one element on it. When the element is not there (for example a
// trainee with no plan yet), the step shows as a centred card instead, so the tour never gets stuck.
import { h } from './ui.js';
import { kudogPuppet } from './kudog.js';

// ------------------------------------------------------------------ scripts
const TRAINEE = [
  { title: 'Woof! I am KUDOG', text: 'Your virtual coach, all the way through the KUDO Academy. This is your personal 12-week program to master the KUDO client scenarios: what to set up yourself, what to hand over, and how to explain it to a client. It is self-paced within each week. Six quick stops and you are ready.', center: true, mood: 'excited' },
  { route: 'programme', sel: '.hh-cards', title: 'Home: where you start', text: 'The bar at the top takes you straight back to your course. These four cards open My Courses, My Results, My Progress and My Weekly Challenge: point at one and I will tell you what is inside.' },
  { route: 'training', sel: '.month-plan', title: 'My Courses: your whole Program', text: 'Three months, week by week. Every course works the same way, one step at a time: Learn, Practice, Decide, Explain it, then Prove it with the course test, where your first attempt counts.' },
  { route: 'progress', sel: '.ps-card', title: 'See yourself grow', text: 'My Progress shows how far each course has moved since your initial assessment, and My Results has every test you take. Point at any dot for details.' },
  { route: 'wall', sel: '.tw-page .page-head', title: 'The Team wall', text: 'Earn a card, open it in My Collection and tap Brag about it: I announce it here for every trainee. Send a Paw five when a colleague shares theirs. A dot in the menu tells you when something is new.' },
  { route: 'programme', sel: '.co-fab', title: 'Ask me anything', text: 'Click me any time: what is next, your sessions, your scores. Cards, the Weekly Challenge, the Team wall and KUDO News are in the menu when you want them. This tour is there too, under Guided tour.' },
];

const ADMIN = [
  { title: 'Woof! I am KUDOG', text: 'The virtual coach of the KUDO Academy, and your guide to the admin side. Plans are built automatically from each trainee\'s results and your inputs; you approve them. Practice and recordings are reviewed by the system, so your time goes to coaching. Let me show you around: it takes about two minutes.', center: true, mood: 'excited' },
  { route: 'board', sel: '.nav a[data-r="board"]', title: 'Today: what needs you', text: 'Messages from trainees (reply from the card), plans to approve, sessions due, spot-checks and trainees to nudge, with a message ready to copy. It also suggests how to spread the week over the hours you set. Doing the action clears the task. Test trainees stay out of it.' },
  { route: 'launch', sel: '.nav a[data-r="launch"]', title: 'Launch: what is left before 17 December', text: 'Every task left before the Academy opens, grouped by kind of work. Take one, do it, then mark it done with a note (a link, a fact, a decision) so everyone knows. Copy the updates for Claude and the list keeps itself current.' },
  { route: 'team', sel: '.nav a[data-r="team"]', title: 'Team: the whole team, then each person', text: 'The team at a glance on top: average test score, who took the test, plan steps done, and what to train next. Open a person for their results, plan, notes and 1:1s.' },
  { route: 'programme', sel: '.nav a[data-r="programme"]', title: 'Plans: nothing reaches a trainee before you approve it', text: 'Each 12-week plan is built from results and your inputs. Approve new plans and changes here, set the Program goal, and add group sessions.' },
  { route: 'targets', sel: '.nav a[data-r="targets"]', title: 'Targets: what each team should reach', text: 'One card per team. The bar is where the team is now; drag the flag to raise or lower the target, or open By course for one bar per course. Not sure? Describe what the team should be able to do and I suggest targets. Saving applies right away to everyone on that team.' },
  { route: 'reviews', sel: '.nav a[data-r="reviews"]', title: 'Reviews: spot-checks only', text: 'Recordings and practice are reviewed automatically. You only see what was flagged, what a trainee asked you to look at, and a random sample. Your score replaces the automatic one.' },
  { route: 'curriculum', sel: '.nav a[data-r="curriculum"]', title: 'Courses, and what trainees say', text: 'Every course as trainees read it, and a second tab with their ratings, the questions they miss most and their comments.' },
  { route: 'releases', sel: '.nav a[data-r="releases"]', title: 'KUDO News and session recordings', text: 'Import each KUDO release note: trainees read it on KUDO News and I draft the lesson updates for you. Session recordings take your 1:1s and group sessions and turn the questions asked into new content.' },
  { route: 'users', sel: '.nav a[data-r="users"]', title: 'Users & access', text: 'Who can sign in: add people, reset passwords, and import the roster or results from a CSV file.' },
  { route: 'try', sel: '.nav a[data-r="try"]', title: 'Try as a trainee', text: 'Step into a test trainee and take the Program exactly as trainees do. Test trainees never count anywhere.' },
  { route: 'practice', sel: '.nav a[data-r="practice"]', title: 'Try as an Admin: practise on a fictional team', text: 'Switch your session to a practice team of fictional trainees: approve plans, review recordings, set team targets, read the Team page. Courses and settings stay read-only, and the real team never sees it. Reset the practice team any time.' },
  { route: 'board', sel: '.nav .tour-link', title: 'That is the tour', text: 'Open it again from here at any time. Trainees get their own tour the first time they sign in.' },
];

// Month 0 and the other tracks have no My Progress page and no 12-week Program yet: their tour skips that stop.
const PLAIN = [{ ...TRAINEE[0], text: 'Your virtual coach in the KUDO Academy. Your plan is short and self-paced: one course at a time, a lesson then a quick test. A few quick stops and you are ready.' },
  ...TRAINEE.slice(1).filter((s) => s.route !== 'progress').map((s) => (s.route === 'training' ? { ...s, title: 'My Courses: your plan', text: 'Week by week, one course at a time: Learn, then Prove it with the course test, where your first attempt counts.' } : s.sel === '.hh-cards' ? { ...s, text: 'The bar at the top takes you straight back to your course. The cards open My Courses, My Results and My Weekly Challenge: point at one and I will tell you what is inside.' } : s))];
export const tourFor = (me) => (me.role === 'admin' && !me.actingAs ? ADMIN : ((me.track || 'client') !== 'client' || me.stage === 'onboarding') ? PLAIN : TRAINEE);

// ------------------------------------------------------------------ engine
let active = null;

const waitFor = (sel, ms = 4000) => new Promise((resolve) => {
  const t0 = Date.now();
  const tick = () => {
    const el = sel && document.querySelector(sel);
    if (el && el.getBoundingClientRect().height > 0) return resolve(el);
    if (Date.now() - t0 > ms) return resolve(null);
    setTimeout(tick, 120);
  };
  tick();
});

/** Start the tour. go(route) changes the page; onEnd(completed) is called once, on Done or on Skip. */
export function startTour(steps, { go, onEnd } = {}) {
  if (active) active.close(false);
  let i = 0, closed = false;
  const shade = h('div', { class: 'tour-shade' });
  const spot = h('div', { class: 'tour-spot', hidden: true });
  const pop = h('div', { class: 'tour-pop', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tour-title' });
  const layer = h('div', { class: 'tour-layer' }, shade, spot, pop);
  document.body.append(layer);
  // KUDOG walks the trainee through: he sits in the card and reacts to each step.
  const dog = kudogPuppet({ size: 110, label: 'Pet KUDOG' }); dog.start();

  const close = (completed) => {
    if (closed) return; closed = true; active = null;
    window.removeEventListener('resize', place); window.removeEventListener('keydown', onKey, true); document.getElementById('main')?.removeEventListener('scroll', place);
    dog.stop(); layer.remove(); document.body.classList.remove('nav-open'); window.removeEventListener('scroll', place, true); onEnd?.(completed);
  };
  let target = null;
  function place() {
    if (closed) return;
    const s = steps[i];
    if (!target || s.center) {
      spot.hidden = true; shade.hidden = false; pop.classList.add('center'); pop.style.cssText = ''; return;
    }
    shade.hidden = true; spot.hidden = false; pop.classList.remove('center');
    const r = target.getBoundingClientRect(), pad = 8;
    Object.assign(spot.style, { transform: `translate(${r.left - pad}px, ${r.top - pad}px)`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const pw = Math.min(580, window.innerWidth - 24), ph = pop.offsetHeight || 220, vw = window.innerWidth, vh = window.innerHeight;
    if (vw <= 600) { // phones: the card sits at the bottom (or top, if the highlight is low on the screen)
      const low = r.top + r.height / 2 > vh / 2;
      pop.style.cssText = `left:12px;right:12px;width:auto;${low ? 'top:12px' : 'bottom:12px'}`; return;
    }
    let top, left;
    if (r.right + pad + 16 + pw < vw && r.width < vw * 0.5) { left = r.right + pad + 16; top = r.top; } // beside (nav items, small cards)
    else if (r.bottom + pad + 14 + ph < vh) { top = r.bottom + pad + 14; left = r.left; } // below
    else if (r.top - pad - 14 - ph > 0) { top = r.top - pad - 14 - ph; left = r.left; } // above
    else { top = vh - ph - 16; left = vw - pw - 16; } // large element: bottom right corner
    pop.style.cssText = `top:${Math.max(12, Math.min(top, vh - ph - 12))}px;left:${Math.max(12, Math.min(left, vw - pw - 12))}px;width:${pw}px`;
  }
  async function show(n) {
    i = Math.max(0, Math.min(n, steps.length - 1));
    const s = steps[i];
    pop.replaceChildren(h('div', { class: 'tour-loading' }, '…'));
    if (s.route && go) await go(s.route);
    // Phones: menu items live in the drawer (or the trainee tab bar); open what holds the step's target.
    let sel = s.sel;
    const small = window.innerWidth <= 860;
    if (small && sel && sel.startsWith('.nav ')) {
      const tab = sel.replace(/^\.nav /, '.tabbar ');
      if (document.querySelector(tab)?.getBoundingClientRect().height) { sel = tab; document.body.classList.remove('nav-open'); }
      else document.body.classList.add('nav-open');
    } else if (small) document.body.classList.remove('nav-open');
    target = s.center ? null : await waitFor(sel, 2500);
    if (closed) return;
    if (target) { const tall = target.getBoundingClientRect().height > window.innerHeight * (window.innerWidth <= 600 ? 0.45 : 0.6); target.scrollIntoView({ block: tall ? 'start' : 'center' }); if (tall) document.getElementById('main')?.scrollBy(0, -16); await new Promise((r) => setTimeout(r, 80)); }
    const last = i === steps.length - 1;
    pop.replaceChildren(
      h('div', { class: 'tour-head' }, h('span', { class: 'tour-count' }, `${i + 1} of ${steps.length}`), h('button', { class: 'tour-skip', type: 'button', on: { click: () => close(false) } }, last ? 'Close' : 'Skip tour')),
      h('div', { class: 'kd-says tour-kd' }, dog.el, h('div', { class: 'kd-bubble' }, h('h3', { id: 'tour-title' }, s.title), h('p', null, s.text))),
      h('div', { class: 'tour-dots', 'aria-hidden': 'true' }, steps.map((_, k) => h('i', { class: k === i ? 'on' : k < i ? 'past' : '' }))),
      h('div', { class: 'tour-actions' },
        i > 0 ? h('button', { class: 'btn sm', type: 'button', on: { click: () => show(i - 1) } }, 'Back') : h('span'),
        h('button', { class: 'btn sm primary tour-next', type: 'button', on: { click: () => (last ? close(true) : show(i + 1)) } }, last ? 'Done' : i === 0 ? 'Show me around' : 'Next')));
    place();
    dog.mood(s.mood || (last ? 'excited' : i % 2 ? 'listening' : 'tilt'));
    pop.querySelector('.tour-next')?.focus();
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(false); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (i < steps.length - 1) show(i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (i > 0) show(i - 1); }
  }
  window.addEventListener('resize', place); window.addEventListener('keydown', onKey, true); document.getElementById('main')?.addEventListener('scroll', place);
  window.addEventListener('scroll', place, true);
  active = { close };
  show(0);
  return active;
}
