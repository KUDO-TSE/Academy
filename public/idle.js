// Automatic sign-out after 30 minutes without activity, for security. The server is the judge (server/auth.js signs
// the session out); the page tracks the person's own activity (moving, typing, scrolling, touching), tells the server
// now and then that they are still there, and signs out at 30 minutes. Either way KUDOG shows a message with a
// Please reconnect button. Nothing is lost: answers and progress are saved as the trainee goes.
import { h, api, toast } from './ui.js';
import { kudogFilm } from './kudog.js';

const IDLE_MS = 30 * 60 * 1000;
const WARN_MS = 28 * 60 * 1000; // KUDOG warns two minutes before
const PING_MS = 4 * 60 * 1000;
const DRAFTS = 'academy.idleDrafts';
let lastAct = Date.now(), lastPing = Date.now(), shown = false, started = false, warnEl = null, owner = null;

// Kept text belongs to the person who wrote it: someone else signing in on the same computer never gets it back.
/** Forget the kept text (on a deliberate sign-out). */
export function clearDrafts() { try { localStorage.removeItem(DRAFTS); } catch { /* storage off */ } }
export function startIdleWatch(userId) {
  owner = userId ?? null;
  if (started) return; started = true;
  const act = () => { lastAct = Date.now(); if (warnEl) { warnEl.remove(); warnEl = null; } };
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(ev, act, { passive: true, capture: true });
  let moved = 0; addEventListener('pointermove', () => { const n = Date.now(); if (n - moved > 5000) { moved = n; act(); } }, { passive: true });
  addEventListener('academy:idle', () => signedOut());
  setInterval(check, 15 * 1000);
  // A laptop that slept: check as soon as the page is visible again.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
}

function check() {
  if (shown) return;
  const now = Date.now();
  if (now - lastAct >= IDLE_MS) { api('POST', '/api/auth/logout').catch(() => {}).finally(signedOut); return; }
  if (now - lastAct >= WARN_MS && !warnEl) warn();
  if (lastAct > lastPing && now - lastPing >= PING_MS) { lastPing = now; api('POST', '/api/auth/alive').catch(() => {}); }
}

// Two minutes before: a quiet note from KUDOG with one button. Any activity on the page also keeps the session.
function warn() {
  const stay = h('button', { type: 'button', class: 'btn primary sm', on: { click: () => { lastAct = Date.now(); lastPing = lastAct; api('POST', '/api/auth/alive').catch(() => {}); warnEl?.remove(); warnEl = null; } } }, 'I\'m still here');
  warnEl = h('div', { class: 'io-warn', role: 'status' }, h('img', { src: '/kudog-face.webp', alt: '' }),
    h('p', null, h('b', null, 'Still there?'), ' I\'ll sign you out in 2 minutes to keep your account safe. Anything you\'re writing is kept.'), stay);
  document.body.append(warnEl);
}

// Text being written when the session ends is kept on this device and put back after you reconnect.
function keepDrafts() {
  try {
    const list = [...document.querySelectorAll('main textarea')].map((t, i) => ({ i, v: t.value })).filter((d) => d.v.trim());
    if (list.length && owner != null) localStorage.setItem(DRAFTS, JSON.stringify({ u: owner, hash: location.hash, at: Date.now(), list }));
  } catch { /* storage off */ }
}

/** After a page is drawn: put back the text kept at the last sign-out, once, if it was on this page. */
export function restoreDrafts(userId) {
  let d; try { d = JSON.parse(localStorage.getItem(DRAFTS) || 'null'); } catch { return; }
  if (d && (d.u == null || d.u !== userId)) { clearDrafts(); return; }
  if (!d || d.hash !== location.hash) return;
  if (Date.now() - d.at > 7 * 864e5) { try { localStorage.removeItem(DRAFTS); } catch { /* ignore */ } return; }
  setTimeout(() => {
    const tas = [...document.querySelectorAll('main textarea')];
    let put = 0;
    for (const x of d.list) { const t = tas[x.i]; if (t && !t.value.trim()) { t.value = x.v; t.dispatchEvent(new Event('input', { bubbles: true })); put++; } }
    if (put) { try { localStorage.removeItem(DRAFTS); } catch { /* ignore */ } toast('KUDOG kept what you were writing. It\'s back in place.'); }
  }, 700);
}

function signedOut() {
  if (shown) return; shown = true;
  warnEl?.remove(); warnEl = null; keepDrafts();
  const dog = kudogFilm({ label: 'KUDOG', first: 'rest' });
  const btn = h('button', { type: 'button', class: 'btn primary io-btn', on: { click: () => { location.href = '/'; } } }, 'Please reconnect');
  const box = h('div', { class: 'io-wrap', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'io-t', 'aria-describedby': 'io-d' },
    h('div', { class: 'io-card' },
      h('div', { class: 'io-dog' }, dog.el),
      h('p', { class: 'io-hand' }, 'Zzz… still there?'),
      h('h2', { id: 'io-t' }, 'You were signed out'),
      h('p', { id: 'io-d' }, 'For your security, I sign you out after 30 minutes without activity. Your progress is saved, and anything you were writing is kept on this device, so you pick up right where you left off.'),
      btn));
  document.body.append(box); document.body.classList.add('io-open');
  dog.el.tabIndex = -1; dog.start(); dog.mood('sleepy');
  // Keep the focus on the button: the page behind is no longer usable.
  box.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); btn.focus(); } });
  setTimeout(() => btn.focus(), 50);
}
