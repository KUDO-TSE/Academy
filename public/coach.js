// KUDOG, the virtual coach: a chat panel on every trainee page. Answers come from the trainee's own data (server/coach.js).
// The conversation lives in this page only: it is not stored anywhere.
//
// Design (Nov 2026): a modern assistant panel. A welcome screen with KUDOG on film in his room and suggestion cards; once the chat
// starts, KUDOG moves to the header as a live avatar. Messages stream in, each answer has its links as buttons and
// follow-up suggestions; a composer that grows with the text; a second tab to write to the KUDO Trainer.
// KUDOG is on film (kudogFilm in kudog.js: clips of the reference film), created when the panel first opens.
import { h, api, icon, firstName } from './ui.js';
import { kudogFilm, kudogFace, kudogQuips } from './kudog.js';

const SUGGEST = [
  ['plan', 'What\'s next in my Program?'], ['user', 'When is my next 1:1 with my KUDO Trainer?'], ['team', 'When is the next group session, and what is the topic?'],
  ['chart', 'How is my score evaluated?'], ['trend', 'How have I progressed this month?'], ['target', 'Where are my biggest gaps?'],
];
// Suggestions follow the page you are on: the first ones are about what you are looking at.
const ASK = { next: ['plan', 'What\'s next in my Program?'], one: ['user', 'When is my next 1:1 with my KUDO Trainer?'], group: ['team', 'When is the next group session, and what is the topic?'],
  score: ['chart', 'How is my score evaluated?'], month: ['trend', 'How have I progressed this month?'], gaps: ['target', 'Where are my biggest gaps?'],
  focus: ['target', 'Why were my focus areas picked?'], sandbox: ['plan', 'How does the sandbox work?'], cards: ['star', 'How do I earn more cards?'] };
const BY_PAGE = { programme: ['next', 'one', 'month'], training: ['next', 'focus', 'one'], module: ['score', 'sandbox', 'next'], results: ['gaps', 'score', 'month'],
  progress: ['month', 'gaps', 'score'], challenge: ['score', 'gaps', 'cards'], collection: ['cards', 'next', 'month'], activity: ['month', 'next', 'one'] };
export function suggestFor(hash = location.hash) {
  const r = hash.replace(/^#(me-)?/, ''), page = r.startsWith('module-') ? 'module' : r || 'programme';
  const lead = (BY_PAGE[page] || []).map((k) => ASK[k]);
  return [...lead, ...SUGGEST.filter(([, q]) => !lead.some(([, x]) => x === q))].slice(0, 6);
}
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const timeOf = (d = new Date()) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const SVG = {
  send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  expand: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
  shrink: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg>',
};
const ic = (k) => { const t = document.createElement('template'); t.innerHTML = SVG[k]; const s = t.content.firstElementChild; s.setAttribute('aria-hidden', 'true'); return s; };

// A small, safe renderer: lines, "- " bullets, **bold**, and links to pages in the app ("#...") or https links.
function rich(text) {
  const inline = (s) => {
    const out = []; const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(((?:#|https:\/\/)[^)\s]+)\)/g; let last = 0, m;
    while ((m = re.exec(s))) { if (m.index > last) out.push(s.slice(last, m.index)); out.push(m[1] ? h('b', null, m[1]) : h('a', { href: m[3], ...(m[3].startsWith('https') ? { target: '_blank', rel: 'noopener' } : {}) }, m[2])); last = re.lastIndex; }
    if (last < s.length) out.push(s.slice(last)); return out;
  };
  const blocks = []; let list = null;
  for (const line of String(text).split('\n')) {
    if (/^\s*[-•]\s+/.test(line)) { if (!list) { list = h('ul'); blocks.push(list); } list.append(h('li', null, ...inline(line.replace(/^\s*[-•]\s+/, '')))); continue; }
    list = null; if (line.trim()) blocks.push(h('p', null, ...inline(line)));
  }
  return blocks;
}
const plain = (text) => String(text).replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

export function coachWidget({ name = '' } = {}) {
  // Same first name as the page greeting: a test account's name in brackets ("Test Trainee (Halfway)" is Halfway).
  const first = firstName(name);
  const history = [];
  let open = false, busy = false, started = false;

  // ---- KUDOG himself: the animated puppy.
  let pets = [];
  // A pet is one scene: he winks. Five quick pets in a row: he celebrates with a delighted "oh!" (once).
  // A pet: he winks, then says his next thing on the welcome screen (the first is the Woof trick in five languages).
  const onPet = () => { const now = Date.now(); pets = [...pets.filter((x) => now - x < 4000), now]; if (pets.length >= 5) { pets = []; dog.mood('excited'); } else if (!started && !quips.busy()) quips.next({ now: true }); };
  let dog = { el: h('div', { class: 'kg-dog-wait' }, kudogFace()), mood() {}, state: () => 'idle', start() {}, stop() {} };
  let dogReady = null;
  const loadDog = () => dogReady || (dogReady = (async () => {
    const d = kudogFilm({ label: 'KUDOG, your virtual coach. Click to pet him.', onPet, cls: 'kg-film', greet: true });
    dog.el.replaceWith(d.el); dog = d; if (open) { dog.start(); if (busy) dog.mood('thinking'); }
  })());
  let napTimer = 0;
  const awake = () => { clearTimeout(napTimer); if (dog.state() === 'sleepy') dog.mood('idle'); napTimer = setTimeout(() => { if (open && !busy) dog.mood('sleepy'); }, 75000); };

  // ---- Coach tab
  // The welcome: who KUDOG is, what he is for, then a dog joke, a new one each time the panel opens.
  const welcomeText = () => 'Ask me anything about the KUDO Academy, I\'m here to support you.';

  const JOKES = ['What are we dogging about today?', 'Let\'s Dog n Roll!', 'Paws for a second: what can I fetch for you?', 'I\'m all ears. Literally.', 'Sit. Stay. Ask away.', 'Ready when you are. My tail already is.', 'No question is too ruff for me.', 'Let\'s get this pawty started!', 'Treats are optional. Questions are welcome.', 'Fetching answers is my favorite game.'];
  let lastJoke = -1;
  const joke = h('span', { class: 'kg-joke' });
  // The joke is simply the next line of the same paragraph.
  const welcomeSub = h('p', null, h('span', { class: 'kg-w1' }, welcomeText()), h('br'), joke);
  const rollJoke = () => { let i; do i = Math.floor(Math.random() * JOKES.length); while (i === lastJoke); lastJoke = i; joke.textContent = JOKES[i]; };
  rollJoke();
  // The scene (halo, KUDOG, his bubbles) is drawn at 640 by 470 and scaled to the room left on screen, so the welcome
  // fits a laptop screen without scrolling. Narrow panels keep their own layout (warm.css).
  const stageIn = h('div', { class: 'kg-stage-in' }, dog.el);
  const stage = h('div', { class: 'kg-stage' }, stageIn);
  const fitStage = () => {
    if (!matchMedia('(min-width:901px)').matches) { stage.style.removeProperty('--kz'); return; }
    stage.style.setProperty('--kz', Math.max(0.4, Math.min(1, stage.clientHeight / 470, stage.clientWidth / 640)).toFixed(3));
  };
  if (typeof ResizeObserver === 'function') new ResizeObserver(fitStage).observe(stage);
  // Now and then, while the welcome screen shows, KUDOG cracks a joke in a bubble (petting him asks for the next one).
  const quips = kudogQuips(stageIn, { bark: () => dog.mood('bark'), act: (m) => dog.mood(m), free: () => dog.whenFree?.() || Promise.resolve(), soon: (m) => dog.soon?.(m) || Promise.resolve() });
  let quipTimer = 0;
  const quipLoop = (ms) => { clearTimeout(quipTimer); quipTimer = setTimeout(() => { if (open && !started && !busy) quips.next(); quipLoop(40000); }, ms); };
  const suggBox = h('div', { class: 'kg-sugg' });
  const paintSugg = () => suggBox.replaceChildren(...suggestFor().map(([k, q]) => h('button', { type: 'button', on: { click: () => send(q) } }, h('span', { class: 'kg-sugg-i' }, icon(k)), h('span', null, q))));
  paintSugg();
  const welcome = h('div', { class: 'kg-welcome' }, stage,
    h('h2', null, first ? `Hi ${first}, I'm KUDOG, your virtual coach.` : 'Hi, I\'m KUDOG, your virtual coach.'), welcomeSub,
    suggBox);
  const log = h('div', { class: 'kg-log', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversation with KUDOG' });
  const scroller = h('div', { class: 'kg-scroll' }, welcome, log);
  const downBtn = h('button', { type: 'button', class: 'kg-down', hidden: true, 'aria-label': 'Scroll to the latest message', on: { click: () => toBottom(true) } }, ic('down'));
  const nearBottom = () => scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
  const toBottom = (smooth) => { pinned = true; scroller.scrollTo({ top: scroller.scrollHeight, behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' }); };
  // Follow the conversation unless the trainee scrolls up to read; the arrow brings them back.
  let pinned = true;
  scroller.addEventListener('scroll', () => { downBtn.hidden = nearBottom(); });
  ['wheel', 'touchmove', 'keydown'].forEach((ev) => scroller.addEventListener(ev, () => setTimeout(() => { pinned = nearBottom(); }, 60), { passive: true }));

  const input = h('textarea', { rows: 1, placeholder: 'Ask KUDOG anything about your Program', maxlength: 500, 'aria-label': 'Your question',
    on: { keydown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } }, input: () => { grow(input); awake(); sendBtn.disabled = !input.value.trim() || busy; count.textContent = input.value.length > 400 ? `${input.value.length} / 500` : ''; if (!busy) dog.listen?.(!!input.value.trim()); }, focus: () => awake(), blur: () => { if (!input.value.trim()) dog.listen?.(false); } } });
  const grow = (ta) => { ta.style.height = 'auto'; ta.style.height = `${Math.min(140, ta.scrollHeight)}px`; ta.style.overflowY = ta.scrollHeight > 140 ? 'auto' : 'hidden'; };
  const sendBtn = h('button', { type: 'submit', class: 'kg-send', disabled: true, 'aria-label': 'Send' }, ic('send'));
  const count = h('span', { class: 'kg-count' });
  const follow = h('div', { class: 'kg-follow', hidden: true });
  const composer = h('form', { class: 'kg-composer', on: { submit: (e) => { e.preventDefault(); send(input.value); } } },
    follow, h('div', { class: 'kg-box' }, input, sendBtn), h('div', { class: 'kg-hint' }, h('span'), count));

  const asked = new Set();
  const avatar = () => h('span', { class: 'kg-av', 'aria-hidden': 'true' }, kudogFace());
  function row(role, content, { links = [], text = '' } = {}) {
    const bubble = h('div', { class: 'kg-bubble' }, ...content);
    const tools = role === 'coach' ? h('div', { class: 'kg-tools' }, h('time', null, timeOf()), text ? h('button', { type: 'button', class: 'kg-copy', 'aria-label': 'Copy the answer', on: { click: async (e) => { try { await navigator.clipboard.writeText(plain(text)); e.currentTarget.classList.add('done'); e.currentTarget.lastChild.textContent = 'Copied'; } catch { /* clipboard off */ } } } }, ic('copy'), h('span', null, 'Copy')) : null) : h('div', { class: 'kg-tools' }, h('time', null, timeOf()));
    const linkRow = links.length ? h('div', { class: 'kg-links' }, links.map((l) => h('a', { href: l.href, class: 'kg-link', ...(l.href.startsWith('https') ? { target: '_blank', rel: 'noopener' } : {}), on: { click: (e) => { if (l.href === '#ask-trainer') { e.preventDefault(); toTrainer(l.prefill || ''); return; } if (l.href.startsWith('#')) { // open the named step of the course (the course page scrolls to it), and get out of the way
        if (['lesson', 'practice', 'scenario', 'explain', 'check'].includes(l.step)) { try { sessionStorage.setItem('academy.focusStep', l.step); } catch { /* not kept */ } }
        toggle(false); } } } }, l.label))) : null;
    const r = h('div', { class: `kg-row ${role}` }, role === 'coach' ? avatar() : null, h('div', { class: 'kg-col' }, bubble, linkRow, tools));
    log.append(r); return { r, bubble, linkRow };
  }
  function startChat() {
    if (started) return; started = true; panel.classList.add('has-chat'); quips.clear();
    headAv.append(dog.el); // KUDOG moves from the welcome screen to the header
  }
  // Answers appear word by word (instantly when the device asks for reduced motion), then take their final format.
  function stream(bubble, text) {
    return new Promise((done) => {
      const words = plain(text).split(/(\s+)/); if (reduceMotion() || words.length < 6) { bubble.replaceChildren(...rich(text)); done(); return; }
      const p = h('p', { class: 'kg-typing' }); bubble.replaceChildren(p); let i = 0;
      const tick = () => { i = Math.min(words.length, i + 3); p.textContent = words.slice(0, i).join(''); if (pinned) scroller.scrollTop = scroller.scrollHeight; if (i < words.length) setTimeout(tick, 22); else { bubble.replaceChildren(...rich(text)); done(); } };
      tick();
    });
  }
  function showFollow() {
    const left = suggestFor().filter(([, q]) => !asked.has(q)).slice(0, 3);
    follow.replaceChildren(...left.map(([, q]) => h('button', { type: 'button', on: { click: () => send(q) } }, q)));
    follow.hidden = !left.length;
  }
  async function send(q) {
    q = String(q || '').trim(); if (!q || busy) return;
    startChat(); busy = true; asked.add(q); input.value = ''; grow(input); sendBtn.disabled = true; count.textContent = ''; follow.hidden = true; awake(); dog.listen?.(false); dog.mood('thinking');
    row('me', [h('p', null, q)]); toBottom(false);
    const wait = row('coach', [h('span', { class: 'kg-dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', { class: 'kg-wait' }, 'KUDOG is looking it up')]);
    wait.r.classList.add('is-wait'); toBottom(false);
    try {
      const r = await api('POST', '/api/me/coach', { message: q, history });
      wait.r.remove();
      const links = [...(r.links || []), ...(r.intent === 'help' || r.intent === 'trainer' ? [{ label: 'Ask your KUDO Trainer', href: '#ask-trainer', prefill: r.intent === 'help' ? q : '' }] : [])];
      const m = row('coach', [], { links, text: r.text }); if (m.linkRow) m.linkRow.hidden = true;
      dog.mood(r.mood || 'happy');
      await stream(m.bubble, r.text); if (m.linkRow) m.linkRow.hidden = false;
      history.push({ role: 'me', text: q }, { role: 'coach', text: r.text });
    } catch (e) { wait.r.remove(); dog.mood(e.status === 429 ? 'sleepy' : 'concerned'); row('coach', rich(e.message || 'Something went wrong. Try again in a moment.')); }
    busy = false; sendBtn.disabled = !input.value.trim(); showFollow(); if (pinned) scroller.scrollTop = scroller.scrollHeight; input.focus();
  }

  // ---- KUDO Trainer tab: a thread of the trainee's messages and the trainer's replies, and a composer.
  let unread = 0, kindSel = 'question';
  const KLABEL = { question: 'Question', remark: 'Remark', observation: 'Observation' };
  const thread = h('div', { class: 'kg-thread' });
  const KPH = { question: 'Ask your KUDO Trainer anything KUDOG couldn\'t answer…', remark: 'Share a remark about a course, a lesson or the Academy…', observation: 'Tell your KUDO Trainer what you noticed with a client…' };
  const KICON = { question: 'msg', remark: 'star', observation: 'user' };
  const setKind = (k) => { kindSel = k; kinds.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.k === k))); msg.placeholder = KPH[k]; };
  const kinds = h('div', { class: 'kg-kinds', role: 'radiogroup', 'aria-label': 'Type of message' }, Object.entries(KLABEL).map(([k, l]) => h('button', { type: 'button', role: 'radio', 'data-k': k, 'aria-checked': String(k === kindSel), on: { click: () => { setKind(k); msg.focus(); } } }, icon(KICON[k]), l)));
  const msg = h('textarea', { rows: 2, maxlength: 2000, placeholder: 'Ask your KUDO Trainer anything KUDOG couldn\'t answer…', 'aria-label': 'Your message to your KUDO Trainer', on: { input: () => { grow(msg); msgBtn.disabled = !msg.value.trim(); } } });
  const msgBtn = h('button', { type: 'submit', class: 'kg-send', disabled: true, 'aria-label': 'Send to your KUDO Trainer' }, ic('send'));
  const note = h('div', { class: 'kg-note', role: 'status' });
  const loadMsgs = async () => {
    const r = await api('GET', '/api/me/trainer-messages'); unread = r.unread; badge();
    thread.replaceChildren(...(r.messages.length ? [...r.messages].reverse().flatMap((m) => [
      h('div', { class: 'kg-row me' }, h('div', { class: 'kg-col' }, h('div', { class: 'kg-bubble' }, h('span', { class: 'kg-kind' }, KLABEL[m.kind]), h('p', null, m.text)),
        h('div', { class: 'kg-tools' }, h('time', null, new Date(m.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })), h('span', { class: `kg-st ${m.status}` }, m.status === 'open' ? 'Waiting for a reply' : m.status === 'answered' ? 'Answered' : 'Seen')))),
      m.reply ? h('div', { class: 'kg-row trainer' }, h('span', { class: 'kg-av t kg-t-kt sm', 'aria-hidden': 'true' }, 'KT'), h('div', { class: 'kg-col' }, h('div', { class: 'kg-bubble' }, h('span', { class: 'kg-kind' }, 'Your KUDO Trainer'), h('p', null, m.reply)))) : null,
    ].filter(Boolean)) : [h('div', { class: 'kg-starts' }, [
      ['question', 'Ask a question', 'Something KUDOG couldn\'t answer', 'I\'m not sure how to '],
      ['remark', 'Share a remark', 'About a course, a lesson or the Academy', 'In the course '],
      ['observation', 'Report an observation', 'Something you noticed with a client', 'With a client, I noticed that '],
    ].map(([k, t, d, start]) => h('button', { type: 'button', class: 'kg-start', on: { click: () => { setKind(k); msg.value = start; grow(msg); msgBtn.disabled = false; msg.focus(); msg.setSelectionRange(start.length, start.length); } } },
      h('span', { class: 'kg-sugg-i' }, icon(KICON[k])), h('span', null, h('b', null, t), h('small', null, d)))))]));
    tScroll.scrollTop = tScroll.scrollHeight;
  };
  const sendMsg = async () => {
    if (!msg.value.trim()) return;
    try { await api('POST', '/api/me/trainer-messages', { kind: kindSel, text: msg.value, page: location.hash.slice(1) }); msg.value = ''; grow(msg); msgBtn.disabled = true; flash('Sent! Your KUDO Trainer will reply right here.'); loadMsgs(); } catch (e) { flash(e.message || 'Couldn\'t send'); }
  };
  const flash = (t) => { note.textContent = t; note.classList.add('on'); setTimeout(() => note.classList.remove('on'), 4000); };
  const tScroll = h('div', { class: 'kg-scroll' }, h('div', { class: 'kg-t-hero' },
    h('div', { class: 'kg-t-faces', 'aria-hidden': 'true' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', { class: 'kg-t-kt' }, 'KT')),
    h('h3', null, 'Your KUDO Trainer'),
    h('p', { class: 'kg-t-hand' }, 'Some things are best asked to a human. Your KUDO Trainer reads every message and replies right here.')), thread);
  const trainerView = h('div', { class: 'kg-view kg-trainer', hidden: true }, tScroll,
    h('form', { class: 'kg-composer kg-t-comp', on: { submit: (e) => { e.preventDefault(); sendMsg(); } } }, note, h('div', { class: 'kg-box kg-tbox' }, kinds, h('div', { class: 'kg-tline' }, msg, msgBtn))));
  const coachView = h('div', { class: 'kg-view kg-coach' }, scroller, downBtn, composer);

  // ---- Panel
  const tabC = h('button', { type: 'button', role: 'tab', 'aria-selected': 'true', on: { click: () => view('coach') } }, 'Ask KUDOG');
  const tabBadge = h('span', { class: 'kg-badge', hidden: true });
  const tabT = h('button', { type: 'button', role: 'tab', 'aria-selected': 'false', on: { click: () => view('trainer') } }, 'KUDO Trainer', tabBadge);
  function view(v) {
    tabC.setAttribute('aria-selected', String(v === 'coach')); tabT.setAttribute('aria-selected', String(v === 'trainer'));
    coachView.hidden = v !== 'coach'; trainerView.hidden = v !== 'trainer'; panel.dataset.view = v;
    if (v === 'trainer') { loadMsgs().then(() => { if (unread) api('POST', '/api/me/trainer-messages/seen').then(() => { unread = 0; badge(); }).catch(() => {}); }).catch(() => {}); setTimeout(() => msg.focus(), 50); }
    else setTimeout(() => input.focus(), 50);
  }
  function toTrainer(prefill) { view('trainer'); if (prefill) { msg.value = prefill; grow(msg); msgBtn.disabled = false; setKind('question'); } }
  const headAv = h('div', { class: 'kg-head-av' });
  const panel = h('section', { class: 'kg-panel is-wide', hidden: true, role: 'dialog', 'aria-label': 'KUDOG, your virtual coach', 'data-view': 'coach', on: { pointermove: () => awake() } },
    h('header', { class: 'kg-head' }, headAv,
      h('div', { class: 'kg-id' }, h('b', null, 'KUDOG'), h('span', { class: 'kg-status' }, h('i', { 'aria-hidden': 'true' }), 'Online, knows your Program')),
      h('div', { class: 'kg-actions' },
        h('button', { type: 'button', class: 'kg-ibtn', 'aria-label': 'Close', title: 'Close', on: { click: () => toggle(false) } }, ic('close')))),
    h('div', { class: 'kg-tabs', role: 'tablist' }, tabC, tabT),
    coachView, trainerView);
  const badge = () => { fab.classList.toggle('has-new', unread > 0); tabBadge.hidden = !unread; tabBadge.textContent = String(unread); };
  api('GET', '/api/me/trainer-messages').then((r) => { unread = r.unread; badge(); }).catch(() => {});
  const fab = h('button', { class: 'kg-fab co-fab', type: 'button', 'aria-label': 'Ask KUDOG, your virtual coach', on: { click: () => { toggle(); if (unread) view('trainer'); } } }, h('span', { class: 'co-dot' }), kudogFace(), h('span', null, 'Ask KUDOG'));
  fab.addEventListener('animationend', () => fab.classList.remove('kd-hop'));
  // Other pages cheer KUDOG on (a new card, a brag): he reacts in the panel, or hops on the button when it is closed.
  // A cheer carries a mood and, often, a line: a handwritten bubble by the button for a few seconds.
  const cheerBubble = h('div', { class: 'kg-cheer', role: 'status', 'aria-live': 'polite', hidden: true });
  let cheerTimer = 0;
  window.addEventListener('kudog', (e) => {
    const d = typeof e.detail === 'string' ? { mood: e.detail } : e.detail || {};
    if (open) { dog.mood(d.mood || 'happy'); return; }
    fab.classList.remove('kd-hop'); void fab.offsetWidth; fab.classList.add('kd-hop');
    if (d.say) { cheerBubble.textContent = d.say; cheerBubble.hidden = false; cheerBubble.classList.remove('in'); void cheerBubble.offsetWidth; cheerBubble.classList.add('in');
      clearTimeout(cheerTimer); cheerTimer = setTimeout(() => { cheerBubble.hidden = true; }, 4200); }
  });
  function toggle(v = !open) {
    open = v; panel.hidden = !open; fab.hidden = open; if (open) cheerBubble.hidden = true;
    if (open) { paintSugg(); if (!started) rollJoke(); loadDog(); dog.start(); awake(); quipLoop(7000); setTimeout(() => (panel.dataset.view === 'trainer' ? msg : input).focus(), 60); }
    else { dog.stop(); clearTimeout(napTimer); clearTimeout(quipTimer); quips.clear(); }
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) toggle(false); });
  const root = h('div', { class: 'kg co' }, panel, cheerBubble, fab);
  // A click or tap anywhere outside the panel minimises it. Checked on pointerdown, with the event's path, so a
  // button inside the panel that redraws itself still counts as inside.
  document.addEventListener('pointerdown', (e) => { if (open && !e.composedPath().includes(root)) toggle(false); });
  return root;
}
