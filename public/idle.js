// Automatic sign-out after 30 minutes without activity, for security. The server is the judge (server/auth.js signs
// the session out); the page tracks the person's own activity (moving, typing, scrolling, touching), tells the server
// now and then that they are still there, and signs out at 30 minutes. Either way KUDOG shows a message with a
// Please reconnect button. Nothing is lost: answers and progress are saved as the trainee goes.
import { h, api } from './ui.js';
import { kudogFilm } from './kudog.js';

const IDLE_MS = 30 * 60 * 1000;
const PING_MS = 4 * 60 * 1000;
let lastAct = Date.now(), lastPing = Date.now(), shown = false, started = false;

export function startIdleWatch() {
  if (started) return; started = true;
  const act = () => { lastAct = Date.now(); };
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(ev, act, { passive: true, capture: true });
  let moved = 0; addEventListener('pointermove', () => { const n = Date.now(); if (n - moved > 5000) { moved = n; act(); } }, { passive: true });
  addEventListener('academy:idle', () => signedOut());
  setInterval(check, 30 * 1000);
  // A laptop that slept: check as soon as the page is visible again.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
}

function check() {
  if (shown) return;
  const now = Date.now();
  if (now - lastAct >= IDLE_MS) { api('POST', '/api/auth/logout').catch(() => {}).finally(signedOut); return; }
  if (lastAct > lastPing && now - lastPing >= PING_MS) { lastPing = now; api('POST', '/api/auth/alive').catch(() => {}); }
}

function signedOut() {
  if (shown) return; shown = true;
  const dog = kudogFilm({ label: 'KUDOG', first: 'rest' });
  const btn = h('button', { type: 'button', class: 'btn primary io-btn', on: { click: () => { location.href = '/'; } } }, 'Please reconnect');
  const box = h('div', { class: 'io-wrap', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'io-t', 'aria-describedby': 'io-d' },
    h('div', { class: 'io-card' },
      h('div', { class: 'io-dog' }, dog.el),
      h('p', { class: 'io-hand' }, 'Zzz… still there?'),
      h('h2', { id: 'io-t' }, 'You were signed out'),
      h('p', { id: 'io-d' }, 'For your security, I sign you out after 30 minutes without activity. Your progress is saved, so you pick up right where you left off.'),
      btn));
  document.body.append(box); document.body.classList.add('io-open');
  dog.el.tabIndex = -1; dog.start(); dog.mood('sleepy');
  // Keep the focus on the button: the page behind is no longer usable.
  box.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); btn.focus(); } });
  setTimeout(() => btn.focus(), 50);
}
