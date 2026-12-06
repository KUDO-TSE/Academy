import { h, api, toast, modal, icon, quiet, firstName, avatar, loadPhotos, PHOTOS } from './ui.js';
import { resultsView, progressView } from './views-trainee.js';
import * as A from './views-admin.js';
import * as P from './views-admin-programme.js';
import { programmeView, statusBar, moduleRoute, missedView } from './views-programme.js';
import { surveyView, challengeView } from './assess-ui.js';
import { boardView } from './views-board.js';
import { sessionsView, sessionView } from './views-sessions.js';
import { reportsView } from './views-reports.js';
import { releasesView, releaseView } from './views-releases.js';
import { collectionView, revealNew } from './collectibles.js';
import { refresherView } from './refresher.js';
import { startIdleWatch, restoreDrafts, clearDrafts } from './idle.js';
import { revealRecap } from './recap.js';
import { coachWidget } from './coach.js';
import { startTour, tourFor } from './tour.js';
import { setOnboardUser, onboardRoute, replayOnboarding } from './onboard.js';
import { sandboxView, SCENARIOS as SANDBOXES } from './sandbox.js';
import { newsView } from './views-news.js';
import { activityView } from './views-activity.js';
import { wallView, wallDot } from './wall.js';
import { aboutView } from './about.js';
import { launchView } from './views-launch.js';
import { targetsView } from './views-targets.js';
import { challengeAdminView } from './views-challenge-admin.js';

const root = document.getElementById('app');
let me = null;

// Trainee menu: Home on its own, then three groups with a quiet label each (Learn, Play, Keep up; Guided tour closes Keep up).
const NAV_TRAINEE = [['programme', 'Home', 'home'], ['SEP', 'Learn'], ['training', 'My Courses', 'plan'], ['results', 'My Results', 'chart'], ['progress', 'My Progress', 'trend'], ['SEP', 'Play'], ['challenge', 'My Weekly Challenge', 'cup'], ['collection', 'My Collection', 'star'], ['wall', 'Team wall', 'team'], ['SEP', 'Keep up'], ['activity', 'My Activities', 'log'], ['news', 'KUDO News', 'news']];
const NAV_ME = [['me-programme', 'Home', 'home'], ['me-training', 'My Courses', 'plan'], ['me-results', 'My Results', 'chart'], ['me-progress', 'My Progress', 'trend'], ['me-challenge', 'My Weekly Challenge', 'cup'], ['me-collection', 'My Collection', 'star'], ['me-wall', 'Team wall', 'team'], ['me-activity', 'My Activities', 'log']];
// Admin menu: Today first (Jack's to-dos), then People, Content and Admin. Overview, Priorities, Feedback, Imports and
// Logic notes were folded into Team, Courses and Users & access; their old addresses still open the page they live in.
const NAV_ADMIN = [['board', 'Today', 'board'], ['launch', 'Launch', 'flag'], ['SEP', 'People'], ['team', 'Team', 'team'], ['programme', 'Plans', 'plan'], ['targets', 'Targets', 'target'], ['weekly-challenge', 'Weekly Challenge', 'cup'], ['reviews', 'Reviews', 'inbox'], ['reports', 'Reports', 'report'], ['SEP', 'Content'], ['curriculum', 'Courses', 'book'], ['releases', 'KUDO News', 'news'], ['sessions', 'Session recordings', 'upload'], ['SEP', 'Admin'], ['users', 'Users & access', 'key'], ['try', 'View as a trainee', 'user'], ['practice', 'Practice mode', 'team'], ['audit', 'Activity log', 'log']];
// Old addresses and pages without a menu entry light up the menu item they belong to.
const NAV_PARENT = { overview: 'team', priorities: 'team', logic: 'team', feedback: 'curriculum', news: 'releases', imports: 'users' };

async function boot() {
  try { me = (await api('GET', '/api/auth/me')).user; } catch { me = null; }
  if (me && !me.mustChange) await loadPhotos();
  globalThis.__academyPractice = !!me?.practice;
  render();
}

function render() {
  root.replaceChildren();
  // Sign-in and first password are always in the Academy's identity, even right after an admin signed out
  // (the admin pages take the warm theme off; it must come back for the next person).
  if (!me || me.mustChange) document.body.classList.add('warm');
  if (!me) return root.append(loginScreen());
  if (me.mustChange) return root.append(changePasswordScreen(true));
  root.append(shell()); startIdleWatch(me?.id);
  setOnboardUser(me);
  // Admins get the guided tour once; trainees meet KUDOG's introduction on Home, then his tips as they go (onboard.js).
  route().then(() => { if (me.role === 'admin' && !me.actingAs && !me.tourSeen) runTour(); });
}

// ------------------------------------------------------------ Guided tour
function runTour() {
  const start = location.hash.replace(/^#/, '');
  startTour(tourFor(me), {
    go: async (r) => { if (location.hash.replace(/^#/, '') !== r) { history.replaceState(null, '', `#${r}`); await route(); } },
    onEnd: async () => {
      if (!me.tourSeen) { me.tourSeen = true; try { await api('POST', '/api/auth/tour-seen'); } catch { /* shown again next time */ } }
      if (location.hash.replace(/^#/, '') !== start) { history.replaceState(null, '', start ? `#${start}` : location.pathname); route(); }
      // Anything KUDOG held back during the tour (a module recap, a new card) shows now.
      else if (me.role !== 'admin' || me.isTrainee) revealRecap(() => revealNew()).then((shown) => { if (!shown) revealNew(); });
    },
  });
}

// ------------------------------------------------------------ Login
// The left half of the sign-in screens, in the Academy's identity: the name, the promise, and the Program in four
// moments drawn by KUDOG himself (the same scenes as the Home doors). No made-up figures.
const LOGIN_MOMENTS = [['training', 'Learn', 'A course a week, chosen for you'], ['results', 'Prove', 'Show what you know, test by test'],
  ['progress', 'Grow', 'Watch your readiness climb'], ['challenge', 'Compete', 'A weekly challenge with everyone']];
function brandHero(title, text, { preview = true } = {}) {
  const moments = preview ? h('ol', { class: 'lg-moments', 'aria-label': 'Your Program' }, LOGIN_MOMENTS.map(([img, k, line], i) =>
    h('li', { class: 'lg-mo', style: `--i:${i}` }, h('img', { src: `/home/${img}.webp`, alt: '', loading: 'eager' }), h('b', null, k), h('span', null, line)))) : null;
  return h('div', { class: 'login-hero' },
    h('div', { class: 'login-name', role: 'img', 'aria-label': 'KUDO Academy' }, h('img', { src: '/kudo-logo-navy.png', alt: '' }), h('span', null, 'Academy')),
    h('div', { class: 'login-mid' }, h('div', { class: 'copy' }, h('h1', null, title), h('p', null, text)), moments));
}
function loginScreen() {
  const email = h('input', { type: 'email', autocomplete: 'username', required: true, placeholder: 'you@kudo.ai' });
  const pw = h('input', { type: 'password', autocomplete: 'current-password', required: true });
  const show = h('button', { type: 'button', class: 'pw-show', 'aria-pressed': 'false', on: { click: () => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; show.textContent = on ? 'Hide' : 'Show'; show.setAttribute('aria-pressed', String(on)); pw.focus(); } } }, 'Show');
  const err = h('div');
  const btn = h('button', { class: 'btn primary block', type: 'submit' }, 'Sign in');
  const form = h('form', { novalidate: true, on: { submit: async (e) => {
    e.preventDefault(); err.replaceChildren(); btn.disabled = true;
    try { me = (await api('POST', '/api/auth/login', { email: email.value, password: pw.value })).user; location.hash = ''; render(); }
    // A locked account: a calm note, not an error (their password is right; the Academy just isn't open for them yet).
    catch (ex) { err.replaceChildren(ex.code === 'CLOSED' ? h('div', { class: 'note-soon', role: 'status' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, ex.message)) : h('div', { class: 'err', role: 'alert' }, ex.message)); btn.disabled = false; pw.value = ''; if (ex.code !== 'CLOSED') pw.focus(); }
  } } },
  h('label', { class: 'f' }, h('span', { class: 'l' }, 'Email'), email), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Password'), h('span', { class: 'pw-wrap' }, pw, show)), err, btn);
  return h('div', { class: 'login' }, brandHero('Become the person clients trust with KUDO', 'Your own 12-week Program, built by your KUDO Trainer around your clients. Learn each course, practice it on real client situations, explain it and prove it.'),
    h('div', { class: 'login-panel' }, h('div', { class: 'login-card' },
      h('div', { class: 'lg-dog', 'aria-hidden': 'true' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, 'Woof! Good to see you.')),
      h('h2', null, 'Sign in'), h('p', { class: 'lead' }, 'Use your KUDO email to open your Program.'), form,
      h('p', { class: 'login-help' }, h('b', null, 'First time here? '), 'Use the password you were given. You will choose your own right after.')),
      h('div', { class: 'login-foot' }, 'KUDO Academy, internal training for KUDO teams')));
}

function passwordFields() {
  return { cur: h('input', { type: 'password', autocomplete: 'current-password' }), n1: h('input', { type: 'password', autocomplete: 'new-password' }), n2: h('input', { type: 'password', autocomplete: 'new-password' }) };
}
async function submitPassword(f, err, done) {
  err.replaceChildren();
  if (f.n1.value !== f.n2.value) return err.append(h('div', { class: 'err', role: 'alert' }, 'The two new passwords don\'t match.'));
  try { await api('POST', '/api/auth/change-password', { current: f.cur.value, next: f.n1.value }); done(); }
  catch (e) { err.append(h('div', { class: 'err', role: 'alert' }, e.message)); }
}
function changePasswordScreen(forced) {
  const f = passwordFields(); const err = h('div');
  const form = h('form', { novalidate: true, on: { submit: (e) => { e.preventDefault(); submitPassword(f, err, async () => { me = (await api('GET', '/api/auth/me')).user; toast('Password updated'); render(); }); } } },
    h('label', { class: 'f' }, h('span', { class: 'l' }, 'Current (generic) password'), f.cur), h('label', { class: 'f' }, h('span', { class: 'l' }, 'New password'), f.n1), h('div', { class: 'hint' }, 'At least 10 characters, with a letter and a number.'),
    h('label', { class: 'f' }, h('span', { class: 'l' }, 'Repeat new password'), f.n2), err, h('button', { class: 'btn primary block', type: 'submit' }, 'Save and continue'));
  return h('div', { class: 'login' }, brandHero(`Welcome, ${firstName(me.name)}!`, 'One quick step before you start: choose your own password.', { preview: false }),
    h('div', { class: 'login-panel' }, h('div', { class: 'login-card' }, h('h2', null, 'Choose your password'), h('p', { class: 'lead' }, 'You signed in with a starting password. Set your own so only you can open your account.'), form,
      h('p', { class: 'muted small', style: 'margin-top:14px' }, h('a', { href: '#', on: { click: (e) => { e.preventDefault(); logout(); } } }, 'Sign out')))));
}
function changePasswordModal() {
  const f = passwordFields(); const err = h('div');
  const body = h('div', null, h('label', { class: 'f' }, h('span', { class: 'l' }, 'Current password'), f.cur), h('label', { class: 'f' }, h('span', { class: 'l' }, 'New password'), f.n1), h('div', { class: 'hint' }, 'At least 10 characters, with a letter and a number.'), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Repeat new password'), f.n2), err);
  modal('Change password', body, { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn primary', on: { click: () => submitPassword(f, err, () => { close(); toast('Password updated'); }) } }, 'Save')] });
}
async function logout() { try { await api('POST', '/api/auth/logout'); } catch { /* already out */ } clearDrafts(); me = null; sessionStorage.clear(); location.hash = ''; render(); }

// ------------------------------------------------------------ Shell
/** Show or hide my photo to everyone else (it comes from KUDO's org chart). */
function photoPrivacyModal() {
  api('GET', '/api/me/photo').then(({ hidden }) => {
    const box = h('input', { type: 'checkbox', checked: !hidden });
    modal('My photo', h('div', null, h('div', { class: 'row', style: 'gap:14px;margin-bottom:12px' }, avatar(me.id, me.name, { style: 'width:64px;height:64px' }),
      h('p', { style: 'margin:0' }, 'Your photo comes from KUDO\'s org chart. It shows next to your name in the Academy, for example in the Weekly Challenge standings.')),
      h('label', { class: 'tm-check' }, box, 'Show my photo to the others')),
    { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn primary', on: { click: async () => {
      try { await api('PUT', '/api/me/photo-hidden', { hidden: !box.checked }); toast(box.checked ? 'Your photo is shown' : 'Your photo is hidden: only you see it'); close(); } catch (e) { toast(e.message, true); }
    } } }, 'Save')] });
  }).catch((e) => toast(e.message, true));
}

function shell() {
  // Launch sits at the top until the reveal (17 Dec 2026); after it, it moves to the end of the Admin group.
  const launched = Date.now() >= Date.UTC(2026, 11, 18);
  const navAdmin = launched ? [...NAV_ADMIN.filter((x) => x[0] !== 'launch'), NAV_ADMIN.find((x) => x[0] === 'launch')] : NAV_ADMIN;
  const sepAt = navAdmin.findIndex((x) => x[0] === 'SEP' && x[1] === 'Admin');
  // My Progress (readiness) starts with the 12-week Program: not shown in Month 0 or on the self-serve tracks.
  const plainTrack = (me.track && me.track !== 'client') || me.stage === 'onboarding';
  const navTrainee = NAV_TRAINEE.filter(([k]) => !(plainTrack && k === 'progress'));
  document.body.dataset.track = me.track || 'client';
  const nav = me.role === 'admin' ? [...navAdmin.slice(0, sepAt), ...(me.isTrainee ? [['SEP', 'My Academy'], ...NAV_ME] : []), ...navAdmin.slice(sepAt)] : navTrainee;
  const list = h('ul', { class: 'nav' }, nav.map(([k, l, ic]) => k === 'SEP' ? h('li', { class: 'sep' }, l) : h('li', null, h('a', { href: `#${k}`, 'data-r': k }, icon(ic), l))),
    me.role !== 'admin' || me.actingAs
      ? h('li', { class: 'nav-tour' }, h('a', { href: '#', class: 'tour-link', on: { click: (e) => { e.preventDefault(); document.body.classList.remove('nav-open'); replayOnboarding(); } } }, icon('info'), 'Show me around again'))
      : null);
  // Admins replay the guided tour from the account menu: it's used once, so it doesn't take a place in the menu.
  const menu = h('div', { class: 'menu', hidden: true }, me.role === 'admin' && !me.actingAs ? h('button', { type: 'button', class: 'tour-link', on: { click: () => { menu.hidden = true; document.body.classList.remove('nav-open'); runTour(); } } }, 'Guided tour') : null,
    PHOTOS.map[me.id] ? h('button', { type: 'button', on: { click: () => { menu.hidden = true; photoPrivacyModal(); } } }, 'My photo') : null,
    h('button', { type: 'button', on: { click: () => { menu.hidden = true; changePasswordModal(); } } }, 'Change password'), h('button', { type: 'button', class: 'out', on: { click: logout } }, 'Log out'));
  const acct = h('div', { class: 'acct' }, menu, h('button', { type: 'button', class: 'acct-btn', 'aria-expanded': 'false', on: { click: (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; e.currentTarget.setAttribute('aria-expanded', String(!menu.hidden)); } } }, avatar(me.id, me.name), h('span', { class: 'acct-meta' }, h('div', { class: 'acct-name' }, me.name), h('div', { class: 'acct-role' }, me.role === 'admin' ? 'Admin' : 'Trainee'))));
  const closeMenu = () => { menu.hidden = true; acct.querySelector('.acct-btn')?.setAttribute('aria-expanded', 'false'); };
  document.addEventListener('click', closeMenu);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); acct.querySelector('.acct-btn')?.focus(); } });
  const practiceBar = me.practice && !me.actingAs ? h('div', { class: 'test-bar practice-bar' }, h('span', null, h('b', null, 'Practice mode. '), 'A fictional team: nothing here touches the real trainees. Courses, content and settings are read-only.'),
    h('button', { class: 'btn sm', on: { click: () => { location.hash = 'practice'; } } }, 'Reset or leave'),
    h('button', { class: 'btn sm', on: { click: async () => { await api('POST', '/api/auth/practice', { on: false }); location.hash = 'board'; location.reload(); } } }, 'Leave practice mode')) : null;
  const testBar = me.actingAs ? h('div', { class: 'test-bar' }, h('span', null, h('b', null, 'Test mode. '), `You are ${me.name}. Nothing you do here counts in the team results.`),
    h('button', { class: 'btn sm', on: { click: async () => { await api('POST', '/api/auth/act-as/stop'); location.hash = 'try'; location.reload(); } } }, `Back to admin (${me.actingAs.adminName})`)) : null;
  // Phones: the menu folds into a drawer behind a button; trainees also get a tab bar at the bottom.
  const toggle = h('button', { class: 'nav-toggle', type: 'button', 'aria-label': 'Menu', 'aria-expanded': 'false', on: { click: (e) => { e.stopPropagation(); const open = !document.body.classList.contains('nav-open'); document.body.classList.toggle('nav-open', open); toggle.setAttribute('aria-expanded', String(open)); } } },
    h('span'), h('span'), h('span'));
  const traineeTabs = me.role !== 'admin' ? h('nav', { class: 'tabbar', 'aria-label': 'Main' }, navTrainee.filter(([k]) => k !== 'SEP' && k !== 'news' && k !== 'activity' && k !== 'challenge' && k !== 'wall' && k !== 'about').map(([k, l, ic]) => h('a', { href: `#${k}`, 'data-r': k }, icon(ic), h('span', null, l.replace(/^My (.)/, (_m, c) => c.toUpperCase()))))) : null;
  document.body.dataset.admin = me.role === 'admin' ? '1' : '';
  // Trainees get the warm design (warm.css); the admin side keeps ds.css.
  document.body.classList.toggle('warm', true);
  document.body.classList.toggle('adm', me.role === 'admin');
  return h('div', { class: `shell ${me.actingAs || me.practice ? 'testing' : ''} ${traineeTabs ? 'has-tabbar' : ''}` }, h('a', { class: 'skip-link', href: '#main', on: { click: (e) => { e.preventDefault(); const t = document.querySelector('#main h1') || document.getElementById('main'); if (t.tagName === 'H1') t.setAttribute('tabindex', '-1'); t.focus(); } } }, 'Skip to main content'), testBar, practiceBar, h('aside', { class: 'sidebar' }, h('div', { class: 'brand' }, h('img', { src: '/kudo-logo-navy.png', alt: 'KUDO' }), h('span', { class: 'tag' }, 'Academy')), list, acct, toggle), h('main', { class: 'main', id: 'main', tabindex: 0, 'aria-label': 'Page content' }), traineeTabs, (me.role !== 'admin' || me.isTrainee) && !me.mustChange ? coachWidget({ name: me.name }) : null);
}

// ------------------------------------------------------------ Router
const TRAINEE_ROUTES = { programme: null, training: null, collection: null, wall: () => wallView(), about: () => aboutView(), results: resultsView, progress: progressView, news: () => newsView(), activity: () => activityView() };
const ADMIN_ROUTES = { practice: () => P.practiceView(me), launch: () => launchView(me), targets: () => targetsView(), 'weekly-challenge': () => challengeAdminView(), try: () => P.tryView(me), board: boardView, overview: A.teamView, team: A.teamView, priorities: A.prioritiesView, programme: P.programmeOverview, reviews: P.reviewsView, sessions: sessionsView, reports: reportsView, releases: releasesView, feedback: P.feedbackView, curriculum: () => P.curriculumView(), imports: A.importView, users: A.usersView, audit: A.auditView, logic: A.logicView, news: releasesView, activity: () => activityView() };
const isTraineeDyn = (r) => r.startsWith('module-') || r.startsWith('sandbox-') || r.startsWith('refresh-') || r === 'missed' || r === 'survey' || r === 'challenge';
const isAdminDyn = (r) => r.startsWith('session-') || r.startsWith('release-') || r.startsWith('person-') || r.startsWith('preview') || r.startsWith('pview-') || r.startsWith('curriculum-');

// An admin who is also on the team uses their own Academy under "me-" addresses. While they are there, in-page links
// to trainee pages (#training, #results, #module-…) stay in their Academy instead of opening the admin pages.
let lastMeMode = false;
let lastRouted = null;
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a || !lastMeMode || e.defaultPrevented) return;
  const k = a.getAttribute('href').slice(1);
  if (k && !k.startsWith('me-') && (k in TRAINEE_ROUTES || isTraineeDyn(k))) { e.preventDefault(); location.hash = `me-${k}`; }
});

async function route() {
  if (!me || me.mustChange) return;
  const main = document.getElementById('main'); if (!main) return;
  let r = location.hash.replace(/^#/, '') || (me.role === 'admin' ? 'board' : 'programme');
  // Route parts end up in API paths (a course key, an id): only plain characters, never a / ? or % that could point elsewhere.
  if (!/^[A-Za-z0-9._~-]*$/.test(r)) r = me.role === 'admin' ? 'board' : 'programme';
  const isAdmin = me.role === 'admin';
  let meMode = isAdmin && me.isTrainee && r.startsWith('me-');
  if (meMode) r = r.slice(3);
  if (isAdmin && !meMode && isTraineeDyn(r)) { if (me.isTrainee || r.startsWith('sandbox-')) meMode = true; else r = r.startsWith('module-') ? `curriculum-${r.slice(7).split('~')[0]}` : 'overview'; }
  const okTrainee = (x) => x in TRAINEE_ROUTES || isTraineeDyn(x);
  if (isAdmin && !meMode && r in TRAINEE_ROUTES && !(r in ADMIN_ROUTES)) r = 'board';
  if (!isAdmin && !okTrainee(r)) r = 'programme';
  if (meMode && !okTrainee(r)) r = 'programme';
  if (isAdmin && !meMode && !(r in ADMIN_ROUTES) && !isAdminDyn(r)) r = 'board';
  lastMeMode = meMode; document.body.dataset.me = meMode ? '1' : '';
  const navKey = meMode ? `me-${r}` : r;
  document.body.classList.remove('nav-open'); document.querySelector('.nav-toggle')?.setAttribute('aria-expanded', 'false');
  document.querySelectorAll('.nav a, .tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.r === navKey || (!meMode && NAV_PARENT[r] && a.dataset.r === NAV_PARENT[r]) || (r.startsWith('person-') && a.dataset.r === 'team') || (r.startsWith('curriculum-') && a.dataset.r === 'curriculum') || (r.startsWith('session-') && a.dataset.r === 'sessions') || (r.startsWith('release-') && a.dataset.r === 'releases') || (isTraineeDyn(r) && r !== 'challenge' && a.dataset.r === (meMode ? 'me-training' : 'training'))));
  document.querySelectorAll('.nav a, .tabbar a').forEach((a) => { if (a.classList.contains('active')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  main.replaceChildren(h('div', { class: 'page muted' }, 'Loading…'));
  try {
    let view, progData = null;
    if (isAdmin && !meMode) {
      if (r.startsWith('session-')) view = await sessionView(Number(r.slice(8)));
      else if (r.startsWith('release-')) view = await releaseView(Number(r.slice(8)));
      else if (r.startsWith('person-')) view = await A.personView(Number(r.slice(7)));
      else if (r.startsWith('pview-')) { const [, id, d] = r.split('-'); view = await P.previewProgramme(Number(id), d === 'draft'); }
      else if (r.startsWith('preview')) view = A.previewView(r.split('-')[1]);
      else if (r.startsWith('curriculum-')) view = await P.curriculumView(r.slice(11));
      else view = await ADMIN_ROUTES[r]();
    } else if (r === 'collection') {
      view = await collectionView();
    } else if (r === 'programme' || r === 'training' || isTraineeDyn(r)) {
      const prog = await api('GET', '/api/me/programme'); progData = prog;
      const items = prog.state?.items || [];
      const rerender = () => route();
      if (r === 'programme' || r === 'training') view = programmeView(prog, { part: r === 'training' ? 'training' : 'home' });
      else if (r === 'missed') view = await missedView({ rerender, planItems: items });
      else if (r === 'survey') view = await surveyView();
      else if (r === 'challenge') view = await challengeView();
      else if (r.startsWith('sandbox-')) { const key = r.slice(8); view = sandboxView(key, { onExit: (again) => { if (again) route(); else { try { sessionStorage.setItem('academy.focusStep', 'sandbox'); } catch { /* not kept */ } location.hash = `${meMode ? 'me-' : ''}module-${SANDBOXES[key]?.module || 'platform'}`; } } }); }
      else if (r.startsWith('refresh-')) view = await refresherView(r.slice(8));
      else view = await moduleRoute(r.slice(7), { planItems: items, rerender });
    } else {
      const data = await api('GET', '/api/me');
      view = await TRAINEE_ROUTES[r](data, { onChange: () => {} });
    }
    // The status bar right under the page header (where you are, what is done, what is next).
    // Only where it helps you act: Home and My Courses. Not on a course page, where "Continue the course" could point
    // to another course; there the step tracker and the cover card say what's next (6 Dec 2026).
    const rb = r.replace(/^me-/, '');
    if ((!isAdmin || meMode) && (rb === 'programme' || rb === 'training')) {
      const head = view.querySelector?.('.page-head');
      if (head) { const p = progData || await api('GET', '/api/me/programme').catch(() => null); const bar = p && statusBar(p, { route: r }); if (bar) { head.after(bar); } }
    }
    main.replaceChildren(view); restoreDrafts(me?.id);
    // A new page (not a refresh of the same one): move keyboard and screen-reader focus to its title.
    if (lastRouted != null && lastRouted !== location.hash) { const h1 = main.querySelector('h1'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } }
    lastRouted = location.hash;
    if (!main.dataset.quiet) { main.dataset.quiet = '1'; quiet(main); }
    main.scrollTop = 0;
    // KUDOG first congratulates a completed module (with its scores), then reveals any new card.
    if (!isAdmin || meMode) wallDot();
    if ((!isAdmin || meMode) && r !== 'collection' && !r.startsWith('sandbox-')) revealRecap(() => revealNew()).then((shown) => { if (!shown) revealNew(); });
    if (!isAdmin) onboardRoute(); // KUDOG's first-time tip for this page, if any (after the reveal)
  } catch (e) {
    if (e.status === 401) { me = null; return render(); }
    if (e.code === 'MUST_CHANGE') { me.mustChange = true; return render(); }
    main.replaceChildren(h('div', { class: 'page' }, h('div', { class: 'empty-kd' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('h2', null, 'This page didn\'t load'), h('p', null, e.message || 'Something went wrong on our side.'), h('div', { class: 'row', style: 'justify-content:center;gap:10px' }, h('button', { class: 'btn primary', type: 'button', on: { click: () => route() } }, 'Try again'), h('a', { class: 'btn', href: '#programme' }, 'Go to Home')))));
  }
}
window.addEventListener('hashchange', route);
// Charts are drawn for the screen size: redraw when crossing the phone breakpoint (rotation, window resize).
window.matchMedia?.('(max-width: 700px)').addEventListener?.('change', () => { if (me && !document.querySelector('.tour-layer')) route(); });
boot();
