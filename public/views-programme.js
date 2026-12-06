import { h, api, toast, fmtDate, svg, tipI, metaRow, mark, firstName } from './ui.js';
import { monthPlan, isStarted, courseLabel, COURSE_KINDS, weekRecapCard, homeHub } from './home.js';
import { SCENARIOS as SANDBOXES } from './sandbox.js';
import { storyPlayer, bookPlayer } from './story.js';
import { recapBanner, showRecap } from './recap.js';
import { checkForm, resultView, walkthroughCard, explainCard, feedbackCard, kudogNote, scoreRing } from './assess-ui.js';
import { wallTeaser } from './wall.js';
import { cheer, kudogConfirm } from './kudog.js';


// ------------------------------------------------------------------ shared bits
export const KIND_LABEL = { scenario: 'Decide', explain: 'Explain it', survey: 'Survey', lesson: 'Lesson', practice: 'Practice', check: 'Course test', review: 'Refresher', baseline: 'Baseline check', one_to_one: 'With your KUDO Trainer', milestone: 'Milestone', missed: 'Review', teach: 'Teach-back' };
export const DEPTH_LABEL = { know: 'Know', setup: 'Set up', handover: 'Set up with Support' };
const check = () => svg('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>');
// The first name only: "Lena Moreau (test)" is Lena; the built-in test trainees ("Test Trainee (Halfway)") go by
// the word in brackets.
const first = (n) => firstName(n);

/** What KUDO can do: the client requests KUDO answers, in four groups, each with the course that teaches it, its week
 *  in this Program and a tick once its course test is done. The opening of the KUDO Meeting Platform course. */
function useCaseGroups(uc, planItems, only = null) {
  const row = (c) => {
    const inPlan = planItems.find((i) => i.module === c.key && COURSE_KINDS.has(i.kind) && i.week);
    const done = planItems.some((i) => i.module === c.key && i.kind === 'check' && i.done);
    // The course and its week on one line, the client request under it.
    const wk = done ? h('span', { class: 'uc-wk is-done' }, check(), 'Test done') : inPlan ? h('span', { class: 'uc-wk' }, `Week ${inPlan.week}`) : null;
    return h('li', { class: 'uc-row' }, h('div', { class: 'uc-top' }, h('b', null, c.title), wk), h('span', { class: 'uc-req' }, c.when));
  };
  const groups = uc.map((g, i) => ({ g, i })).filter(({ i }) => !only || only.includes(i));
  return h('ol', { class: `uc-groups${only?.length === 1 ? ' is-one' : ''}`, start: groups[0].i + 1 }, groups.map(({ g, i }) => h('li', { class: 'uc-g' },
    h('div', { class: 'uc-gh' }, h('span', { class: 'uc-n', 'aria-hidden': 'true' }, String(i + 1)), h('b', null, g.group)), h('p', { class: 'uc-gi' }, g.intro),
    h('ul', { class: 'uc-list' }, g.courses.map(row)))));
}
const UC_TITLE = 'What KUDO can do for a client';
const UC_SAY = 'Every request you hear from a client fits one of these four groups, and each has its own course!';

function itemHref(it) {
  if (it.kind === 'baseline') return '#module-baseline';
  if (it.kind === 'missed') return '#missed';
  if (it.kind === 'survey') return '#survey';
  if (it.kind === 'about') return '#about';
  if (it.module) return it.kind === 'review' ? `#refresh-${it.module}~${it.key}` : `#module-${it.module}`;
  return null;
}
/** Remember which step of a module to open on: the module page scrolls to it once drawn. */
export const focusStep = (kind) => { try { if (['lesson', 'practice', 'scenario', 'explain', 'check'].includes(kind)) sessionStorage.setItem('academy.focusStep', kind); } catch { /* not kept */ } };




// A course has up to two videos: the concept (what it is and why it matters, short) and the full journey (a
// walkthrough from set-up to the end of the meeting). Each plays in the page when the link is an embed link
// (SharePoint or Stream embed, Vimeo, YouTube no-cookie), otherwise it opens in a new tab. Admins paste the links.
const VIDEO_KINDS = [
  { field: 'conceptVideo', kind: 'concept', name: 'The concept', sub: 'What it is and why it matters' },
  { field: 'video', kind: 'journey', name: 'The full journey', sub: 'From set-up to the end of the meeting' },
];
function oneVideo(m, url, vk) {
  const embeddable = (u) => { try { const x = new URL(u); return (/\.sharepoint\.com$/.test(x.hostname) && /\/_layouts\/15\/embed\.aspx/i.test(x.pathname)) || (x.hostname === 'www.youtube-nocookie.com' && x.pathname.startsWith('/embed/')) || (x.hostname === 'player.vimeo.com' && x.pathname.startsWith('/video/')); } catch { return false; } };
  const inPage = embeddable(url);
  const poster = h('a', { class: 'vid-poster', href: url, target: '_blank', rel: 'noopener' },
    h('span', { class: 'vid-play', 'aria-hidden': 'true' }, svg('<svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>')),
    h('span', null, h('b', null, vk.name), h('small', null, `${vk.sub}${inPage ? '' : ' (opens in a new tab)'}`)));
  const wrap = h('div', { class: 'vid-wrap' }, poster);
  if (inPage) poster.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
    wrap.classList.add('playing');
    wrap.replaceChildren(h('div', { class: 'video' }, h('iframe', { src: url, title: `${vk.name}: ${m.title}`, allow: 'autoplay; fullscreen; picture-in-picture' })),
      h('a', { class: 'vid-out', href: url, target: '_blank', rel: 'noopener' }, 'Video not showing? Open it in a new tab')); });
  return wrap;
}
function videoBlock(m, admin) {
  const have = VIDEO_KINDS.filter((vk) => m[vk.field]);
  const view = have.length ? h('div', { class: `vid-pair${have.length === 1 ? ' one' : ''}` }, ...have.map((vk) => oneVideo(m, m[vk.field], vk))) : null;
  if (!admin) return view;
  const rows = VIDEO_KINDS.map((vk) => { const input = h('input', { type: 'url', value: m[vk.field] || '', placeholder: `${vk.name}: paste the link (Vimeo, or a SharePoint embed link)`, style: 'flex:1;min-width:240px' });
    return h('div', { class: 'row', style: 'gap:6px' }, input,
      h('button', { class: 'btn sm', on: { click: async () => { try { await api('PUT', `/api/admin/curriculum/${m.key}/video`, { url: input.value, kind: vk.kind }); toast(input.value ? `${vk.name}: link saved` : `${vk.name}: link removed`); } catch (e) { toast(e.message, true); } } } }, `Save ${vk.name.toLowerCase()}`)); });
  return h('div', { class: 'stack', style: 'margin-bottom:10px' }, view, ...rows,
    h('div', { class: 'muted small' }, 'In SharePoint: open the video, Share, Embed, and copy the link inside src="…". Trainees need access to the file.'));
}

// Warm-up before a recorded check: the formats on neutral content, marked in the browser, never stored.
function warmUp() {
  const items = [
    { t: 'mcq', q: 'How long is the Academy program?', o: ['6 weeks', '12 weeks', '6 months', 'One year'], a: 1, why: 'Twelve weeks, in three months of four weeks.' },
    { t: 'multi', q: 'Which of these are in every course?', pick: 2, o: ['Learn', 'Practice', 'A holiday week', 'An exam board'], a: [0, 1], why: 'Every course is all-in-one: learn, practice, decide, explain and prove.' },
    { t: 'order', q: 'Put the steps of a course in order', steps: ['Learn', 'Practice', 'Explain it', 'Prove it'], why: 'Learn it, practice it, explain it, then prove it with the course test.' },
  ];
  const TICK = '<svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CROSS = '<svg viewBox="0 0 16 16"><path d="M4.5 4.5l7 7m0-7l-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const box = h('div', { class: 'qz' });
  const draw = () => {
    const state = items.map((x) => ({ v: x.t === 'multi' ? [] : x.t === 'order' ? shuffle(x.steps) : null }));
    const opt = (type, name, text, onChange) => h('label', { class: `qz-opt ${type}` }, h('input', { type, name, on: { change: onChange } }), h('span', { class: 'qz-mark', 'aria-hidden': 'true' }, svg(TICK)), h('span', { class: 'qz-t' }, text));
    const list = items.map((x, i) => {
      const st = state[i]; let body;
      if (x.t === 'mcq') body = h('div', { class: 'qz-opts' }, x.o.map((o, oi) => opt('radio', `wu${i}`, o, () => { st.v = oi; })));
      else if (x.t === 'multi') body = h('div', { class: 'qz-opts' }, x.o.map((o, oi) => opt('checkbox', `wu${i}`, o, (e) => { st.v = e.target.checked ? [...st.v, oi] : st.v.filter((z) => z !== oi); })));
      else { const ol = h('ol', { class: 'qz-order' }); const re = () => ol.replaceChildren(...st.v.map((stp, si) => h('li', null, h('span', { class: 'qz-on' }, si + 1), h('span', { class: 'qz-t' }, stp), h('span', { class: 'ord-btns' },
        h('button', { type: 'button', class: 'qz-mv', 'aria-label': `Move "${stp}" up`, disabled: si === 0, on: { click: () => { [st.v[si - 1], st.v[si]] = [st.v[si], st.v[si - 1]]; re(); } } }, '↑'),
        h('button', { type: 'button', class: 'qz-mv', 'aria-label': `Move "${stp}" down`, disabled: si === st.v.length - 1, on: { click: () => { [st.v[si + 1], st.v[si]] = [st.v[si], st.v[si + 1]]; re(); } } }, '↓'))))); re(); body = ol; }
      return h('fieldset', { class: 'qz-q' }, h('legend', null, h('span', { class: 'qz-n', 'aria-hidden': 'true' }, i + 1), h('span', { class: 'qz-qt' }, x.q)), h('p', { class: 'qz-rule' }, { mcq: 'One answer.', multi: `Pick ${x.pick}.`, order: 'Put them in order, first at the top.' }[x.t]), body);
    });
    const check = h('button', { class: 'btn primary', type: 'button', on: { click: () => {
      const ok = items.map((x, i) => x.t === 'mcq' ? state[i].v === x.a : x.t === 'multi' ? state[i].v.length === x.a.length && x.a.every((k) => state[i].v.includes(k)) : state[i].v.join('|') === x.steps.join('|'));
      box.replaceChildren(kudogNote(`${ok.filter(Boolean).length} of ${items.length}. That is how the course test works: nothing here was stored.`),
        h('ol', { class: 'qr-items' }, items.map((x, i) => h('li', { class: `qr-a ${ok[i] ? 'ok' : 'no'}` }, h('span', { class: 'qr-ic', 'aria-hidden': 'true' }, svg(ok[i] ? TICK : CROSS)), h('div', null, h('p', { class: 'qr-q' }, x.q), h('p', { class: 'qr-why' }, x.why))))),
        h('div', { class: 'qr-foot' }, h('button', { class: 'btn', type: 'button', on: { click: draw } }, 'Try the warm-up again')));
    } } }, 'Check the warm-up');
    box.replaceChildren(...list, h('div', { class: 'qz-end' }, check));
  };
  const d = h('details', { class: 'warmup' }, h('summary', null, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, 'First time? Try three warm-up questions. Nothing is scored.')), box);
  draw();
  return d;
}

const NUM_WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
// Depth and time, said in words on the course page (no code to decode).
const DEPTH_WORDS = { setup: 'Yours to set up, live part included.', handover: 'You plan and set it up. Technical Support runs the live part.' };
// No depth line for 'know' courses: they're the core track courses (essentials, concepts, field, security, client
// sessions), where "explain it to clients" doesn't fit or contradicts the lead (Technical Content review, 6 Dec).
const timeWords = (n) => { if (!n) return ''; if (n < 35) return 'half an hour'; if (n < 55) return `${Math.round(n / 5) * 5} minutes`; if (n <= 65) return 'an hour'; if (n <= 80) return 'an hour and 15 minutes'; if (n <= 110) return 'an hour and a half'; const half = Math.round(n / 30), hrs = Math.floor(half / 2); return `${NUM_WORD[hrs] || hrs}${half % 2 ? ' and a half' : ''} hours`; };
/** Why this course is in the Program, said by KUDOG: the reasons in his words, two at most, never a score. Reads the
 *  saved wording ("In your Program because …"), so plans approved earlier read the same. */
function kudogWhy(why = '') {
  const r = String(why);
  if (!/^In your (Program|plan) because/.test(r)) return r;
  const out = [];
  if (r.includes('clients bring you most')) out.push('it\'s the scenario your clients bring you most');
  if (r.includes('find hard')) out.push('you told me it feels hard');
  const mq = r.match(/missed (\d+) questions? on it/); if (mq) { const n = +mq[1]; out.push(`${NUM_WORD[n] || n} question${n > 1 ? 's' : ''} on it slipped by at your initial assessment`); }
  if (r.includes('rated yourself')) out.push('it was trickier than you expected');
  if (r.includes('Tier 1')) out.push('it\'s a top priority for your team');
  if (!out.length && /scored \d+%|estimate is/.test(r)) return 'I picked this one to close a gap from your initial assessment. Let\'s fix that!';
  if (!out.length) return 'I picked this one to make sure it sticks!';
  return `I picked this one because ${out.slice(0, 2).join(', and ')}${mq && out.length === 1 ? '. Let\'s fix that!' : '!'}`;
}
// Why a module is a focus, in a few plain words: the reason that speaks to the trainee most, never a score.
function whyShort(reason = '') {
  const r = String(reason);
  if (r.includes('clients bring you most')) return 'The scenario your clients bring you most';
  if (r.includes('find hard')) return 'You said you find it hard';
  if (r.includes('Tier 1')) return 'A top priority for your team';
  if (r.includes('rated yourself')) return 'Trickier than you expected at your assessment';
  return 'One of your biggest gaps at your initial assessment';
}


// ------------------------------------------------------------------ Where you are: the bar under the Home and My Courses headers
/** Answers four questions on Home and My Courses (not on a course page): where am I (week and month), how much have I done (steps and %),
 *  what is next (course, step and time) and how do I get back to it (one button). */
export function statusBar(data, { route = '' } = {}) {
  const st = data?.state; if (!st || data.status === 'pending' || data.status === 'none') return null;
  const mine = st.items.filter((i) => (i.owner || 'you') === 'you'), done = mine.filter((i) => i.done).length;
  const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
  const month = (data.phases || []).find((p) => st.week >= p.weeks[0] && st.week <= p.weeks[1]);
  const due = mine.filter((i) => !i.done && i.week <= st.week).sort((a, b) => a.week - b.week);
  const next = due[0] || mine.filter((i) => !i.done).sort((a, b) => a.week - b.week)[0] || null;
  const pace = { on: ['green', 'On pace'], close: ['amber', 'Slightly behind'], behind: ['coral', 'Behind pace'] }[st.progress?.pace];
  const started = !!next?.module && COURSE_KINDS.has(next.kind) && isStarted(st.items.filter((i) => i.module === next.module && COURSE_KINDS.has(i.kind)));
  const href = next ? itemHref(next) : null;
  const name = next ? (next.title.includes(': ') ? next.title.slice(next.title.indexOf(': ') + 2) : next.title) : '';
  const me = document.body.dataset.me === '1' ? 'me-' : '';
  const go = () => { if (next) focusStep(next.kind); };
  // KUDOG coaches from the status bar: one handwritten line, from the trainee's own pace.
  // A different line each day (the same all day, so it does not jump between pages), and his face to match:
  // happy on pace, kind and encouraging when behind, proud when everything is done.
  const LINES = { on: ['Right on pace. Keep it up!', 'Look at you go! Right on pace.', 'On pace and on fire. Woof!', 'Steady paws, right on pace.'],
    close: ['One step today and you\'re back on pace.', 'Almost on pace. Fetch one step today?', 'A little push and we are right on track.'],
    behind: ["Let's catch up together, one step at a time.", 'No stress. One step today, I\'ll cheer you on.', 'Every step counts. Shall we do one now?'],
    done: ['All done for now. Good job!', 'Everything done. Time for a treat!'] };
  const pick = (a) => a[Math.floor(Date.now() / 864e5) % a.length];
  const coachLine = pick(!next ? LINES.done : LINES[st.progress?.pace] || ['Here is your next step.']);
  // On Home, KUDOG is already in the welcome: the bar goes without his face, and his line joins the welcome.
  const onHome = /^(me-)?programme$/.test(route || '');
  const bar = h('section', { class: `status-bar${onHome ? ' sb-home' : ''}`, 'aria-label': 'Where you are in your training', 'data-coach': coachLine },
    onHome ? null : h('div', { class: 'sb-coach', 'aria-hidden': 'true' }, h('img', { src: !next ? '/kudog-face-proud.webp' : st.progress?.pace === 'on' ? '/kudog-face.webp' : '/kudog-face-encourage.webp', alt: '' }), h('span', null, coachLine)),
    h('div', { class: 'sb-cell' }, h('span', { class: 'sb-k' }, 'Where you are'), h('b', null, `Week ${st.week} of ${st.weeks}`), h('span', { class: 'sb-s' }, month ? month.name : '')),
    h('div', { class: 'sb-cell sb-done' }, h('span', { class: 'sb-k' }, 'Completed'), h('b', null, `${done} of ${mine.length} steps`),
      h('div', { class: 'sb-bar', role: 'img', 'aria-label': `${pct}% of your steps done` }, h('i', { style: `width:${pct}%` })),
      h('span', { class: 'sb-s' }, `${pct}%`, pace ? h('span', { class: `chip ${pace[0]}` }, pace[1]) : null)),
    next ? h('div', { class: 'sb-cell sb-next' }, h('span', { class: 'sb-k' }, started ? 'Pick up where you left off' : 'Next'), h('b', null, name),
      h('span', { class: 'sb-s' }, [STEP_NAME[next.kind] || null, next.minutes ? `about ${next.minutes} min` : null].filter(Boolean).join(', ')))
      : h('div', { class: 'sb-cell sb-next' }, h('span', { class: 'sb-k' }, 'Next'), h('b', null, 'Everything on your side is done for now')),
    next && href ? h('a', { class: `btn ${started ? 'continue' : 'primary'} sb-go`, href: `#${me}${href.replace(/^#/, '')}`, on: { click: go } }, h('span', { class: 'sb-go-long' }, courseLabel(started)), h('span', { class: 'sb-go-short', 'aria-hidden': 'true' }, started ? 'Continue' : 'Start')) : null);
  return bar;
}

// ------------------------------------------------------------------ Program being finalized
// Before the KUDO Trainer approves the plan: KUDOG keeps the Program warm, four steps show how far along it is (results
// in, Program built, the Trainer's review, the 12 weeks), and two things to do meanwhile. Nothing to decode: words only.
function finalizingCard(data) {
  const built = !!data.drafted, results = data.hasResults !== false;
  const steps = [
    ['Your starting point', results ? 'Your initial assessment is in.' : 'Your initial assessment results are on their way.', results ? 'done' : 'now'],
    ['Your Program', built ? '12 courses, put in order for you from your results.' : 'Built from your results as soon as they\'re in.', built ? 'done' : results ? 'now' : 'later'],
    ['Your KUDO Trainer\'s review', 'They check every week of it and approve it.', built ? 'now' : 'later'],
    ['Your 12 weeks start', 'Your Program appears right here, with your first course.', 'later'],
  ];
  const say = built ? 'Your Program is built! Your KUDO Trainer is giving it a last look. I\'m keeping it warm for you!' : 'I\'m sniffing out your starting point! Your Program comes right after.';
  return h('section', { class: 'pf-card', 'aria-labelledby': 'pf-h' },
    h('img', { class: 'pf-dog', src: '/kudog-sit.webp', alt: '' }),
    h('div', { class: 'pf-body' },
      h('h2', { id: 'pf-h' }, 'Your Program is being finalized'),
      h('p', { class: 'pf-say' }, say),
      h('ol', { class: 'pf-steps' }, steps.map(([t, d, st]) => h('li', { class: `pf-${st}` }, h('span', { class: 'pf-dot', 'aria-hidden': 'true' }, st === 'done' ? '✓' : ''),
        h('div', null, h('b', null, t), st === 'now' ? h('span', { class: 'pf-tag' }, ' (now)') : null, h('small', null, d))))),
      h('div', { class: 'pf-acts' }, h('a', { class: 'btn primary', href: '#results' }, 'See my results'),
        h('button', { type: 'button', class: 'btn', on: { click: () => document.querySelector('.co-fab')?.click() } }, 'Ask KUDOG a question'))));
}

// ------------------------------------------------------------------ Home and My courses (one view, two parts)
export function programmeView(data, { readOnly = false, banner = null, part = 'home', recapsOf = null } = {}) {
  if (data.status === 'pending' || data.status === 'none') {
    return h('div', { class: 'page' }, banner,
      h('div', { class: 'page-head' }, h('div', null, h('h1', null, `Welcome, ${first(data.user?.name)}`), h('p', null, 'Your personal Academy program'))),
      finalizingCard(data));
  }
  const { plan, state: st } = data;

  // ---- Home: the page header, the status bar (where you are, what is done, what is next), then the Program and levels.
  const home = [
    // Home: KUDOG's welcome as the page header (the router adds the status bar, with the next step, right under it),
    // then four doors into the Academy. KUDOG says what is behind each one.
    ...homeHub({ name: first(data.user?.name), firstVisit: data.user?.firstVisit, readOnly, st, api }),
    data.message ? h('div', { class: 'hero-msg card' }, h('b', null, 'From your KUDO Trainer: '), data.message) : null,
    readOnly ? null : weekRecapCard(api),
    readOnly ? null : wallTeaser(),
    readOnly && !recapsOf ? null : sessionRecaps(recapsOf),
    data.shared?.length ? h('div', { class: 'card' }, h('h2', null, 'Notes from your KUDO Trainer sessions'), data.shared.map((n) => h('div', { class: 'note-box' }, h('b', null, n.title), h('div', null, n.text), h('div', { class: 'when' }, fmtDate(n.on))))) : null,
  ];

  // ---- My courses: the work on the left (this week, then the plan month by month, week by week), support on the right.
  const CHEV = () => svg('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  const training = [
    readOnly ? null : h('div', { class: 'group-line' }, groupNext()),
    h('div', { class: 'training-top solo' },
        // Your three focus areas: what they are and why, and where they sit in the Program. No scores here: the
        // results live on Home and My Progress; this page is about the Program.
        st.kind && st.kind !== 'program' ? null : h('section', { class: 'card focus-card fc-plan' }, h('h2', null, 'My focus areas'),
          kudogNote(plan.focusPinned ? 'Your KUDO Trainer and I picked these. They come first in your Program, with extra practice and refreshers:' : 'I picked these from your initial assessment, your clients and your team\'s priorities. They come first in your Program, with extra practice and refreshers:'),
          plan.focus.length ? h('ol', { class: 'fc-list' }, plan.focus.map((s2, k) => {
            const l = st.levels.find((x) => x.scenario === s2) || { short: s2 };
            const mod = st.items.find((i) => i.scenario === s2 && COURSE_KINDS.has(i.kind) && i.week);
            const go = mod && !readOnly ? () => { try { sessionStorage.setItem('academy.course', mod.module); } catch { /* storage off */ } focusStep('lesson'); location.hash = itemHref(mod); } : null;
            // The whole tile opens the course; the week is written in KUDOG's hand, like the statuses of the months.
            return h('li', { class: go ? 'is-link' : '', on: go ? { click: (e) => { if (!e.target.closest('button')) go(); } } : null }, h('span', { class: 'fc-n', 'aria-hidden': 'true' }, String(k + 1)),
              h('div', { class: 'fc-t' }, h('b', null, l.short || l.label), h('span', null, whyShort(plan.focusReasons?.[s2]))),
              mod ? (go ? h('button', { type: 'button', class: 'fc-wk', on: { click: go }, 'aria-label': `${l.short || l.label}: week ${mod.week}, open the course` }, `Week ${mod.week}`, CHEV()) : h('span', { class: 'fc-wk' }, `Week ${mod.week}`)) : null);
          })) : h('div', { class: 'muted' }, 'You\'re already at target on every course: your Program keeps it sharp and proves it.'),
          ),
      ),
    monthPlan({ items: st.items, week: st.week, phases: data.phases, levels: st.levels, modules: data.modules, hrefFor: readOnly ? () => null : itemHref, onStep: (it) => focusStep(it.kind) }),
  ];
  const trainingHead = h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'My Courses')));

  if (part === 'training') return h('div', { class: 'page prog training stack' }, banner, trainingHead, ...training);
  if (part === 'all') return h('div', { class: 'page prog stack' }, banner, ...home, h('h2', { class: 'sec-h' }, 'Courses'), ...training);
  return h('div', { class: 'page prog home stack' }, banner, ...home);
}

// The next group session, when the KUDO Trainer has scheduled one.
function groupNext() {
  const box = h('div');
  api('GET', '/api/me/group-sessions').then(({ sessions }) => { const g = sessions[0]; if (!g) return;
    box.replaceChildren(h('div', { class: 'jack-next group' }, h('b', null, 'Group session: '), `${new Date(g.starts_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}, ${g.title}${g.topic ? `, ${g.topic}` : ''} `, g.link ? h('a', { href: g.link, target: '_blank', rel: 'noopener' }, 'Join link') : null)); }).catch(() => {});
  return box;
}



// Step 1 body: the story on slides when the module has one, with a switch to the one-page text (sections, worked
// example, common mistakes); otherwise the one-page text. "Asked in sessions" stays visible under the story.
function lessonBody(m, onePage, toPractice) {
  if (!m.story) return h('div', null, ...onePage());
  const box = h('div');
  let mode = (() => { try { return localStorage.getItem('academy.lessonView') || 'story'; } catch { return 'story'; } })();
  const draw = () => {
    const sw = h('div', { class: 'st-switch' }, h('button', { type: 'button', class: mode === 'story' ? 'on' : '', on: { click: () => set('story') } }, 'Slides'), h('button', { type: 'button', class: mode === 'page' ? 'on' : '', on: { click: () => set('page') } }, 'One page'));
    box.replaceChildren(sw, ...(mode === 'story' ? [storyPlayer(m.key, m.story, { toPractice }), m.faq?.length ? h('div', { class: 'faq' }, h('h3', null, 'Asked in sessions'), m.faq.map((f) => h('details', null, h('summary', null, f.question), h('p', null, f.answer)))) : null] : onePage()).filter(Boolean).flat().filter(Boolean));
  };
  const set = (v) => { mode = v; try { localStorage.setItem('academy.lessonView', v); } catch { /* not kept */ } draw(); box.dispatchEvent(new CustomEvent('story:turn', { bubbles: true })); };
  draw();
  return box;
}

// Step 1 in focus mode: the whole lesson as pages of one book, nothing stacked around it and nothing to scroll.
// Two ways to read it, kept per browser: The story (the slides) or Key points (one page per section of the lesson).
// Both carry, as pages of their own: what changed in KUDO (when it did), the course video, then, at the end, the
// worked example and where people slip (Key points) and the questions asked in sessions.
function learnBook(m, toPractice, planItems = []) {
  const box = h('div', { class: 'bk-box' });
  let mode = (() => { try { return localStorage.getItem('academy.lessonView') || 'story'; } catch { return 'story'; } })();
  if (!m.story) mode = 'page';
  const pg = (label, cls, render) => ({ kind: 'page', label, cls, render });
  const kd = (t) => h('p', { class: 'st-kd' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, t));
  const RK = { feature: 'New', fix: 'Fixed', known: 'Known issue', removed: 'Removed' };
  // The KUDO Meeting Platform opens every Program: its first pages show what KUDO can do, two groups a page on a
  // computer and one on a phone, so the text keeps the book's reading size.
  const ucSets = !m.useCases?.length ? [] : matchMedia('(max-width:760px)').matches ? m.useCases.map((_, i) => [i]) : [[0, 1], [2, 3]].map((x) => x.filter((i) => i < m.useCases.length)).filter((x) => x.length);
  const ucPages = ucSets.map((set, n) => ({ ...pg('What KUDO can do', 'bk-uses', () => [h('span', { class: 'st-k' }, `Before you start, ${n + 1} of ${ucSets.length}`), h('h3', { class: 'st-title' }, UC_TITLE), n ? null : kd(UC_SAY), useCaseGroups(m.useCases, planItems, set)]), group: 'uses' }));
  const before = [
    ...ucPages,
    m.updates?.length ? pg('What changed', 'bk-news', () => [h('span', { class: 'st-k' }, 'Before you start'), h('h3', { class: 'st-title' }, 'What changed in KUDO'),
      h('ul', { class: 'bk-news-list' }, m.updates.map((u) => h('li', { class: `k-${u.kind}` }, h('span', { class: 'bk-news-k' }, RK[u.kind] || 'Changed'),
        h('div', null, h('b', null, u.title), h('p', null, u.body), h('small', null, fmtDate(u.released_on)))))),
      Object.keys(m.updatedLines || {}).length ? kd('The lines marked Updated in this course already include these changes!') : null]) : null,
    videoBlock(m, false) ? pg('Video', 'bk-video', () => [h('span', { class: 'st-k' }, 'Watch first'), h('h3', { class: 'st-title' }, 'The video for this course'),
      kd('A few minutes to see it for real. Then turn the page!'), videoBlock(m, false)]) : null,
  ].filter(Boolean);
  const faq = m.faq?.length ? { kind: 'asks', label: 'Questions asked', k: 'Asked in sessions', title: 'What trainees asked', intro: 'Answer each one in your head first, then see the answer.', ansLabel: 'The answer', items: m.faq.map((f) => ({ q: f.question, a: f.answer })) } : null;
  const keyPages = () => {
    // A long section goes over two pages or more, so each page fits: cut by the amount of text (and six lines at
    // most) on a computer, by three lines on a phone.
    const phone = matchMedia('(max-width:760px)').matches;
    const cut = (points) => { const parts = [[]]; let len = 0;
      points.forEach((pt, pi) => { const cur = parts[parts.length - 1];
        if (cur.length && (phone ? cur.length >= 3 : cur.length >= 6 || len + pt.length > 900)) { parts.push([]); len = 0; }
        parts[parts.length - 1].push(pi); len += pt.length; });
      return parts; };
    const secs = m.sections.map((sec, si) => ({ sec, si }));
    const out = secs.flatMap(({ sec, si }, n) => {
      const parts = cut(sec.points);
      return parts.map((idx, part) => pg(null, 'bk-sec', () => [
        h('span', { class: 'st-k' }, `${sec.recap && m.didEssentials ? 'A recap from KUDO essentials' : `Key point ${n + 1} of ${secs.length}`}${parts.length > 1 ? `, part ${part + 1} of ${parts.length}` : ''}`),
        h('h3', { class: 'st-title' }, sec.title),
        h('ol', { class: `bk-points${!phone && idx.length > 2 ? ' two' : ''}`, start: idx[0] + 1, style: `counter-reset:bp ${idx[0]}` }, idx.map((pi) => { const pt = sec.points[pi], u = m.updatedLines?.[`${si}.${pi}`];
          return h('li', { class: u ? 'upd' : null }, h('span', null, pt), u ? h('span', { class: 'upd-tag', title: `${u.added ? 'Added' : 'Changed'} with ${u.release || 'a release'}` }, u.added ? 'New' : 'Updated') : null); }))]));
    });
    if (m.caseStudy?.example) out.push(pg('Worked example', 'bk-case', () => [h('span', { class: 'st-k' }, 'Worked example'), h('h3', { class: 'st-title' }, 'How it plays out'),
      h('p', { class: 'bk-case-p' }, m.caseStudy.example), h('p', { class: 'bk-note' }, 'An illustrative case built from the course.')]));
    if (m.caseStudy?.mistakes?.length) out.push(pg('Where people slip', 'bk-slip', () => [h('span', { class: 'st-k' }, 'Watch out'), h('h3', { class: 'st-title' }, 'Where people slip'),
      h('ul', { class: 'bk-slips' }, m.caseStudy.mistakes.map((x) => h('li', null, h('span', { class: 'mk-x', 'aria-hidden': 'true' }, '✕'), h('span', null, x))))]));
    return out;
  };
  // On a phone, a long list (questions, a checklist, the words to know) goes over two pages or more, so each fits.
  const LISTS = { asks: ['items', 4], probe: ['items', 4], checklist: ['items', 5], words: ['terms', 5], traps: ['points', 5] };
  const phoneCut = (slides) => (!matchMedia('(max-width:760px)').matches ? slides : slides.flatMap((x) => {
    // Who does what: one person per page on a phone.
    if (x.kind === 'split' && x.cols?.length > 1) return x.cols.map((c, j) => ({ ...x, cols: [c], say: j ? null : x.say }));
    const [field, per] = LISTS[x.kind] || [];
    if (!field || !(x[field]?.length > per)) return [x];
    const n = Math.ceil(x[field].length / per);
    return Array.from({ length: n }, (_, j) => ({ ...x, [field]: x[field].slice(j * per, (j + 1) * per), title: `${x.title || ''}${x.title ? ` (${j + 1} of ${n})` : ''}` || undefined }));
  }));
  const draw = () => {
    const pages = phoneCut([...before, ...(mode === 'story' ? m.story.slides : keyPages()), faq].filter(Boolean));
    const tools = m.story ? h('div', { class: 'st-switch bk-switch', role: 'group', 'aria-label': 'How to read this lesson' },
      h('button', { type: 'button', class: mode === 'story' ? 'on' : '', 'aria-pressed': String(mode === 'story'), on: { click: () => set('story') } }, 'The story'),
      h('button', { type: 'button', class: mode === 'page' ? 'on' : '', 'aria-pressed': String(mode === 'page'), on: { click: () => set('page') } }, 'Key points')) : null;
    box.replaceChildren(bookPlayer(`${m.key}.${mode}`, { slides: pages, chapters: m.story?.chapters }, { toPractice, tools }));
  };
  const set = (v) => { if (v === mode) return; mode = v; try { localStorage.setItem('academy.lessonView', v); } catch { /* not kept */ } draw(); box.dispatchEvent(new CustomEvent('story:turn', { bubbles: true })); };
  draw();
  return box;
}

// ------------------------------------------------------------------ module / lesson page
// The five steps of a module, in the order the plan gives them. "Prove it" (the scored check) comes last.
const STEP_ORDER = ['lesson', 'practice', 'scenario', 'explain', 'check'];
const STEP_NAME = { lesson: 'Learn', practice: 'Practice', scenario: 'Decide', explain: 'Explain it', check: 'Prove it' };
// Said to screen readers only: the tracker shows the state with colour and the tick.
const STATE_CHIP = { done: ['green', 'Done'], next: ['blue', 'Up next'], todo: ['grey', 'To do'], later: ['grey', 'Opens later'] };
// Once the course is complete: what going back over each step does, on its recap card.
const STEP_AGAIN = {
  lesson: 'Read the story or the key points again, at your own pace.',
  // practice: built per course in practiceAgain() (sandbox, sandbox and quick recall, or a practice task).
  scenario: 'Replay the client situation and try the path an expert would take.',
  explain: 'Record your explanation again, the way you would to a client.',
  check: 'Take the test again as practice, with new questions.',
};
// What each step asks, in one line, on the course page before the step opens in focus mode.
const STEP_DESC = {
  lesson: 'Read the course one page at a time, and try the questions on each page as you go.',
  practice: 'Try it yourself, then say or write what you did.',
  scenario: 'A real situation, one decision at a time. Pick what an expert would do.',
  explain: 'Explain it in your own words, the way you would to a client.',
  check: 'The scored check. Your first attempt is the one that counts, so take your time.',
};
const ARROW = (d) => svg(`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d > 0 ? 'M6 3.5 10.5 8 6 12.5' : 'M10 3.5 5.5 8 10 12.5'}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`);

export function moduleView(m, { mode = 'trainee', planItems = [], onDone } = {}) {
  const admin = mode === 'admin';
  // Focus mode: a trainee's step opens as a big reader over the dimmed course page (see openFocus below).
  const focusOn = !admin && m.key !== 'baseline';
  let items = planItems;
  const mineOf = () => items.filter((i) => i.module === m.key);
  // The course has a recap only when it's in the trainee's Program with steps of their own (the server's rule).
  const hasRecap = () => items.some((i) => i.module === m.key && i.owner === 'you' && COURSE_KINDS.has(i.kind));
  // A course whose recap was seen before (complete once, then reopened and finished again) ends quietly, like one
  // that was already complete when the page opened: the course-complete moment happens once per course.
  let seenBefore = false;
  let verdict = null; // the course recap's verdict once complete: 'support' makes training the one primary action
  const endedBefore = () => wasComplete || seenBefore;
  const mine = mineOf();
  // The reason this course is in the plan. Step-by-step instructions (practise, decide, explain, prove it) already sit in their step cards.
  const HOWTO = new Set(['practice', 'scenario', 'explain']);
  const why = mine.find((i) => i.why && i.kind === 'lesson')?.why || mine.find((i) => i.why && !HOWTO.has(i.kind) && !/^Your first attempt/.test(i.why))?.why;
  // When the course sits in the Program: the month colour of Home and My courses.
  const firstWk = mine.filter((i) => i.week).sort((x, y) => x.week - y.week)[0];
  const reviewKey = m.reviewKey || null;
  const itemOf = (kind) => mineOf().find((i) => i.kind === kind);
  const baseline = m.key === 'baseline';

  // Which steps this module has, numbered in order.
  const ex = m.explain || m.explainFull;
  const has = { lesson: !baseline && !m.noLesson, practice: !baseline && !!(m.practiceTask || m.practiceFull), scenario: !baseline && !!(m.walkthrough || m.walkthroughFull), explain: !baseline && !!ex, check: true };
  const kinds = STEP_ORDER.filter((k) => has[k]);
  const num = (k) => kinds.indexOf(k) + 1;
  const steps = {}; // kind -> { card, chip }
  // Every step of a course is mandatory. A step the plan does not list yet (a plan approved before the step existed)
  // is done once the trainee has a result for it.
  const didExtra = { scenario: () => !!m.walkAttempts?.length, explain: () => !!m.submissions?.length, practice: () => !!m.practiceSubmissions?.length, check: () => !!(m.attempts || []).length, lesson: () => false };
  const LATER = new Set(['practice', 'scenario', 'explain', 'check']);
  const later = !admin && !baseline && !!m.opening?.locked;
  const isLater = (k) => later && LATER.has(k);
  const doneOf = (k) => !!(itemOf(k)?.done || (!itemOf(k) && didExtra[k]()));
  const allDone = () => kinds.every(doneOf);
  // Was the course already complete when the page opened? Then a step taken again ends on the course page, never on
  // the course-complete moment a second time.
  let wasComplete = null;
  // What Practice holds on this course, said plainly on its recap card.
  const practiceAgain = () => (SANDBOX_FOR[m.key] ? (sbxReplaces(m.key) ? 'Run the sandbox again.' : 'Run the sandbox and the quick recall again.') : 'Do the practice task again.');
  const stateOf = (k) => (doneOf(k) ? 'done' : isLater(k) ? 'later' : nextOpen() === k ? 'next' : 'todo');
  // Up next follows the plan's own order (some plans say: try the practice first), then any step the plan does not list.
  const nextOpen = () => mineOf().find((i) => kinds.includes(i.kind) && !i.done && !isLater(i.kind))?.kind || kinds.find((k) => !itemOf(k) && !doneOf(k) && !isLater(k));
  const stepHead = (k, title, sub) => {
    // No status bubble on the card: the tracker above already says which step is done and which is next.
    steps[k] = {};
    return h('div', { class: 'step-head' }, h('div', null, h('h2', null, `Step ${num(k)}: ${title}`), sub ? h('div', { class: 'step-sub' }, sub) : null));
  };
  const stepCard = (k, cls, ...body) => { const card = h('div', { class: `card step-card ${cls || ''}`, id: `step-${k}` }, ...body); (steps[k] = steps[k] || {}).card = card; return card; };
  // One step at a time (trainees): the tracker shows which step is open; the other cards wait, hidden.
  let shownStep = null;
  const showStep = (k) => {
    if (admin || baseline || !steps[k]?.card) return;
    shownStep = k;
    for (const kk of Object.keys(steps)) if (steps[kk].card) steps[kk].card.hidden = kk !== k;
    tracker.querySelectorAll('.mtrack-step').forEach((b) => { const on = b.dataset.k === k; b.classList.toggle('is-open', on); b.setAttribute('aria-pressed', String(on)); });
    paintFocus(); paintCover();
  };
  // Select a step on the course page, without opening it: the cover card shows it, with its Start button.
  const selectStep = (k) => { if (!steps[k]?.card) return; showStep(k); cover?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); };
  // Decided once, when the step opens: a first attempt never shows the practice line, even after it's saved.
  let practiceOf = null;
  const goTo = (k, { flash = true } = {}) => { const c = steps[k]?.card; if (!c) return; practiceOf = doneOf(k) ? k : null; showStep(k);
    // Trainees take every step in focus mode, from its top.
    if (focusOn) { openFocus(); fm.body.scrollTop = 0; return; }
    const top = !admin && !baseline ? tracker : c; top.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    if (flash) { c.classList.remove('step-flash'); void c.offsetWidth; c.classList.add('step-flash'); } };

  // The step tracker, sticky at the top of the page.
  const tracker = h('nav', { class: 'mtrack', 'aria-label': 'Steps in this course' });
  const nextBars = []; // "next step" hand-offs inside cards, redrawn with the state
  const nextBar = (after) => { const box = h('div', { class: 'step-next', hidden: true }); nextBars.push({ box, after }); return box; };
  const paint = () => {
    if (admin || baseline) return;
    const done = kinds.filter(doneOf).length, nx = nextOpen();
    tracker.replaceChildren(
      h('div', { class: 'mtrack-sum' }, done === kinds.length ? h('b', null, 'Course complete') : h('span', null, h('b', null, `${done} of ${kinds.length}`), ' steps done')),
      h('ol', { class: 'mtrack-steps' }, kinds.map((k) => { const st = stateOf(k);
        return h('li', null, h('button', { type: 'button', class: `mtrack-step ${st}${k === shownStep ? ' is-open' : ''}`, 'data-k': k, 'aria-pressed': String(k === shownStep), 'aria-current': st === 'next' ? 'step' : null, on: { click: () => selectStep(k) } },
          h('span', { class: 'mtrack-dot', 'aria-hidden': 'true' }, st === 'done' ? check() : String(num(k))),
          h('span', { class: 'mtrack-l' }, STEP_NAME[k], h('span', { class: 'sr' }, `, ${STATE_CHIP[st][1]}`)))); })));
    for (const k of kinds) {
      const st = stateOf(k), s2 = steps[k]; if (!s2) continue;
      s2.card?.classList.toggle('is-done', st === 'done'); s2.card?.classList.toggle('is-next', st === 'next');
    }
    for (const nb of nextBars) {
      const after = nb.after, mineDone = doneOf(after);
      // All done: the recap hand-off shows once, after the last step done, not under every card.
      const lastDone = [...kinds].reverse().find(doneOf);
      if (!mineDone || (!nx && after !== lastDone)) { nb.box.hidden = true; continue; }
      nb.box.hidden = false;
      nb.box.replaceChildren(nx
        ? h('div', { class: 'row spread' }, h('span', null, mark(true), ' ', h('b', null, `${STEP_NAME[after]}: done.`), ` Next is step ${num(nx)}, ${STEP_NAME[nx]}.`), h('button', { type: 'button', class: 'btn primary sm', on: { click: closeFocus } }, 'Back to the course page'))
        : hasRecap() && !endedBefore() ? finishLine()
          : h('div', { class: 'row spread' }, h('span', null, mark(true), ' ', h('b', null, 'Every step is done.')), h('button', { type: 'button', class: 'btn primary sm', on: { click: closeFocus } }, 'Back to the course page')));
    }
  };
  // The module is finished: KUDOG's recap opens by itself; closing it moves the trainee on.
  let finishing = false;
  let poke = null; // set while KUDOG waits for the last result: a click on "See my recap" asks again at once
  // The step that ends a course with feedback (Decide, Explain it, Prove it): the trainee reads it first, then KUDOG
  // opens the course recap by himself once they reach the end of the feedback in the reader (or after a few seconds
  // of reading when it all fits on screen). "See my course recap" opens it at any time.
  let armed = false, armCheck = null, armTimer = 0;
  const disarm = () => { if (armCheck) fm?.body.removeEventListener('scroll', armCheck); armCheck = null; clearTimeout(armTimer); };
  const armRecap = () => {
    if (armed || !fm) return;
    armed = true;
    const sc = fm.body;
    const atEnd = () => sc.scrollHeight - sc.scrollTop - sc.clientHeight < 60;
    armCheck = () => {
      if (fm.ov.hidden || endedBefore()) { disarm(); return; }
      if (!atEnd()) return;
      const wait = sc.scrollHeight > sc.clientHeight + 60 ? 1200 : 6000;
      disarm();
      armTimer = setTimeout(() => { if (!fm.ov.hidden && !endedBefore()) finishModule(false); }, wait);
    };
    armTimer = setTimeout(() => { if (!armCheck) return; sc.addEventListener('scroll', armCheck, { passive: true }); armCheck(); }, 1500);
  };
  const finishLine = () => {
    armRecap();
    return h('div', { class: 'row spread', role: 'status' }, h('span', null, mark(true), ' ', h('b', null, 'Every step is done!'), ' Read to the end and your recap opens, or tap See my course recap.'));
  };
  const finishModule = async (asked) => {
    if (finishing) { if (asked) poke?.(); return; }
    if (!asked && endedBefore()) return; // the course-complete moment happens once
    if (!hasRecap()) { closeFocus(); return; } // a course outside the Program (the 15 situations from About): no recap exists
    finishing = true;
    closeFocus();
    const here = location.hash;
    wasComplete = true; // from now on in this visit, a step taken again is practice and ends on the course page
    // This course's own recap (not "any pending one"): 'open' when it opened, 'seen' when it was seen before, null while
    // the server doesn't call the course complete yet (an answer still being read by the AI review, a few seconds).
    const tryOwn = async () => {
      if (document.querySelector('.kd-modal, .reveal, .nr-ov, .tour-layer, .fm:not([hidden])')) return 'busy'; // never over another window or a step: wait
      const r = (await api('GET', `/api/me/modules/${m.key}/recap`).catch(() => null))?.recap;
      if (!r?.complete) return null;
      verdict = r.verdict;
      if (r.shown && !asked) return 'seen';
      if (r.shown) { showRecap(r, { markSeen: false }); return 'open'; } // asked again: show it, and stay on the page
      showRecap(r); // closing it keeps the trainee on the course page; its buttons say where they go next
      return 'open';
    };
    let got = await tryOwn();
    // Another window open (a new card, the tour): wait for it quietly; KUDOG only speaks when an answer is really being read.
    for (let i = 0; i < 24 && got === 'busy' && page.isConnected && location.hash === here; i += 1) { await new Promise((r) => setTimeout(r, 1250)); got = await tryOwn(); }
    // Not complete yet: KUDOG says so and keeps asking for a little while, then the window opens by itself. The same
    // for a click on "See my recap": a click during the wait asks again at once (poke).
    const waited = got === null;
    if (waited) {
      recapBox.replaceChildren(kudogNote('You did every step! I\'m reading your last answer, and your recap opens in a moment.'));
      recapBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      for (let i = 0; i < 12 && (got === null || got === 'busy') && page.isConnected && location.hash === here; i += 1) {
        await new Promise((r) => { poke = r; setTimeout(r, 2500); });
        poke = null;
        if (page.isConnected && location.hash === here) got = await tryOwn();
      }
    }
    const shown = got === 'open';
    finishing = false;
    // The note never stays once the window has opened: the course-complete line takes its place. If the answer is
    // still being read after the wait, KUDOG says so rather than going quiet.
    if (!page.isConnected) return;
    if (waited && got === null) recapBox.replaceChildren(kudogNote('Still reading your last answer. Come back to this page in a minute and your recap will be here!'), recapBanner(m.key));
    else { recapBox.replaceChildren(recapBanner(m.key)); if (!shown && asked) recapBox.scrollIntoView({ behavior: 'smooth', block: 'start' }); } // the finished course page: complete, and Up next
  };
  // Refresh the step states in place (no page reload, no jump to the top).
  const refresh = async ({ advanceFrom } = {}) => {
    try { items = (await api('GET', '/api/me/programme')).state?.items || items; } catch { /* keep */ }
    try { const fresh = await api('GET', `/api/me/modules/${m.key}`); Object.assign(m, { attempts: fresh.attempts, walkAttempts: fresh.walkAttempts, submissions: fresh.submissions, practiceSubmissions: fresh.practiceSubmissions }); } catch { /* keep */ }
    paint(); paintFocus(); paintCover();
    if (!advanceFrom) return;
    if (allDone()) {
      const reads = ['check', 'scenario', 'explain'].includes(advanceFrom);
      // A step with feedback (Decide, Explain it, Prove it) stays open on it: its closing line offers the recap and
      // opens it once read. Learn and Practice have nothing to read, so the course-complete moment comes at once.
      if (endedBefore() && !recapBox.firstChild?.firstChild) recapBox.replaceChildren(recapBanner(m.key)); // finished again: quietly complete, with Up next (once)
      if (!endedBefore() && !reads) finishModule(false);
      else if (wasComplete && !reads) setTimeout(closeFocus, 600);
      return;
    }
    const nx = nextOpen();
    // Steps whose feedback shows on the spot (Decide, Explain it, Prove it) stay in place so the trainee can read it;
    // the others move on to the next step.
    const stay = ['check', 'scenario', 'explain'].includes(advanceFrom);
    if (advanceFrom !== 'check') cheer('step');
    // Learn and Practice end on the course page, which offers the next step; the others stay open on their feedback,
    // and their last button goes back to the course page.
    if (nx && advanceFrom !== 'check' && !stay) setTimeout(closeFocus, 600);
  };
  const stepDone = (k) => (o) => { refresh({ advanceFrom: k }); if (!o?.silent) onDone?.({ silent: true }); };

  const markBtn = (it, label) => {
    if (!it || admin) return null;
    if (it.done) return h('span', { class: 'mark-done' }, h('span', { class: 'mark-tick', 'aria-hidden': 'true' }, svg('<svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')), h('b', null, `${STEP_NAME[it.kind === 'lesson' ? 'lesson' : it.kind] || 'This step'}: done`), it.signed_off ? null : h('button', { class: 'k-link small btn-link', type: 'button', on: { click: async () => { try { await api('DELETE', `/api/me/items/${it.key}/done`); toast('Marked as not done'); await refresh(); lessonMark.replaceChildren(markBtn(itemOf('lesson'), label)); } catch (e) { toast(e.message, true); } } } }, 'Undo'));
    const note = h('textarea', { rows: 2, placeholder: it.kind === 'practice' ? 'One line on what you did or learned (your KUDO Trainer sees this)' : 'Optional note' });
    return h('div', { class: 'stack', style: 'margin-top:10px' }, note, h('button', { class: 'btn primary', on: { click: async () => { try { await api('POST', `/api/me/items/${it.key}/done`, { note: note.value }); await refresh({ advanceFrom: 'lesson' }); lessonMark.replaceChildren(markBtn(itemOf('lesson'), label)); } catch (e) { toast(e.message, true); } } } }, label));
  };

  // Check: a fresh random draw of mixed formats each time.
  const quizBox = h('div');
  const fbBox = h('div');
  const recapBox = h('div');
  const drawQuiz = async (fresh) => {
    let items0 = m.check;
    if (fresh && !admin) { try { items0 = (await api('GET', `/api/me/modules/${m.key}`)).check; } catch { /* keep */ } }
    quizBox.replaceChildren(checkForm(items0, { url: `/api/me/modules/${m.key}/attempt`, itemKey: reviewKey, certainty: true, onResult: async (r, its) => {
      const foot = h('div', { class: 'row', style: 'margin-top:12px' });
      quizBox.replaceChildren(resultView(r, its, { pass: m.pass || 0.8, baseline, onRetry: () => { drawQuiz(true); goTo('check', { flash: false }); }, footer: foot }));
      // Land on the result, not wherever the long form left the page.
      steps.check?.card ? goTo('check', { flash: false }) : quizBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (!baseline && !m.feedbackGiven && !admin) fbBox.replaceChildren(feedbackCard(m.key));
      if (baseline || admin) { foot.append(h('a', { class: 'btn primary', href: '#training' }, 'Back to My Courses')); return; }
      await refresh({ advanceFrom: 'check' });
      const nx = nextOpen();
      if (allDone() && wasComplete) {
        // A retake on a finished course: practice, back to the course page.
        foot.append(h('button', { type: 'button', class: 'btn primary', on: { click: closeFocus } }, 'Back to the course page'));
      } else if (allDone() && hasRecap()) {
        foot.append(h('button', { type: 'button', class: 'btn primary', on: { click: () => finishModule(true) } }, 'See my course recap'));
        armRecap(); // KUDOG opens the recap by himself once the trainee has read to the end of the answers
      } else {
        // Back to the course page, which offers the next step (see paintCover).
        if (nx || allDone()) foot.append(h('button', { type: 'button', class: 'btn primary', on: { click: closeFocus } }, 'Back to the course page'));
      }
      if (!nx && !allDone()) foot.append(h('a', { class: 'btn', href: '#training' }, 'Back to My Courses'));
    } }));
  };
  if (admin) {
    const LVL = { recall: 'Recall', apply: 'Apply', decide: 'Decide' };
    const tagged = m.pool.filter((x) => x.obj != null);
    const cover = (m.objectives || []).map((o, oi) => ({ o, n: tagged.filter((x) => x.obj === oi).length }));
    quizBox.append(h('p', { class: 'muted small' }, `Pool of ${m.pool.length} items (${m.pool.filter((x) => x.reserve).length} kept back for the next cycle); each attempt draws ${Math.min(6, m.pool.filter((x) => !x.reserve).length)}, with at least one of each format.`),
      tagged.length ? h('div', { class: 'note-box' }, h('b', null, 'Objective coverage (tagged questions)'), h('ul', { class: 'ans-list' }, cover.map((c, ci) => h('li', null, `O${ci + 1}: ${c.o} `, h('span', { class: `chip ${c.n ? 'green' : 'coral'}` }, c.n ? `${c.n}` : 'no question'))))) : null,
      ...m.pool.map((x, i) => h('div', { class: 'qq' }, h('b', null, `${i + 1}. ${x.q}`), h('span', { class: 'chip grey', style: 'margin-left:6px' }, { mcq: 'Single answer + certainty', multi: 'Pick all that fit', match: 'Match', order: 'Order' }[x.t]),
        x.obj != null ? h('span', { class: 'chip grey', style: 'margin-left:4px' }, `O${x.obj + 1}, ${LVL[x.lvl] || ''}`) : null,
        x.reserve ? h('span', { class: 'chip amber', style: 'margin-left:4px' }, 'Next cycle') : null,
        x.field ? h('span', { class: 'chip blue', style: 'margin-left:4px' }, 'From a session') : null,
        x.obj != null ? h('span', { class: 'chip coral', style: 'margin-left:4px', title: 'Drafted from the lesson content; your KUDO Trainer checks before the January cycle.' }, 'New: to check') : null,
        x.t === 'mcq' || x.t === 'multi' ? h('ul', null, x.o.map((o, oi) => h('li', { class: (x.t === 'mcq' ? x.a === oi : x.a.includes(oi)) ? 'right' : '' }, o))) : null,
        x.t === 'match' ? h('ul', null, x.pairs.map((p) => h('li', null, `${p[0]} → `, h('b', null, p[1])))) : null,
        x.t === 'order' ? h('ol', null, x.steps.map((st) => h('li', null, st))) : null,
        h('div', { class: 'why' }, x.why))));
  } else drawQuiz(false);
  const walkData = m.walkthrough || m.walkthroughFull;
  const walkCard = has.scenario ? stepCard('scenario', null, stepHead('scenario', 'Decide', walkData.title),
    admin ? h('div', null, h('p', null, m.walkthroughFull.intro), m.walkthroughFull.steps.map((st, si) => h('div', { class: 'qq' }, h('b', null, `${si + 1}. ${st.text}`), h('ul', null, st.choices.map((c) => h('li', null, h('span', { class: `chip ${['coral', 'amber', 'green'][c.q]}` }, ['Wrong', 'OK', 'Best'][c.q]), ' ', c.t, h('div', { class: 'muted small' }, c.fb)))))))
      : walkthroughCard(m.key, m.walkthrough, { done: !!(itemOf('scenario')?.done || m.walkAttempts?.length), onEnd: stepDone('scenario') }), nextBar('scenario')) : null;
  const explainBox = has.explain ? stepCard('explain', null, stepHead('explain', 'Explain it'),
    admin ? h('div', null, h('div', { class: 'explain-prompt' }, ex.prompt), h('b', null, 'Key points'), h('ul', null, ex.points.map((p) => h('li', null, p)))) : explainCard(m.key, ex, m.submissions || [], m.rubric || [], { onDone: stepDone('explain') }), nextBar('explain')) : null;

  const rec = (m.attempts || []).filter((a) => a.counts !== false && !(a.item_key || '').startsWith('review.')).slice(-1)[0];
  const last = rec;
  const lessonItem = itemOf('lesson'), practiceItem = itemOf('practice');
  const lessonMark = h('div', null, lessonItem ? markBtn(lessonItem, 'I have worked through the lesson') : null);
  const practiceDone = stepDone('practice');
  const lessonCard = has.lesson && focusOn ? stepCard('lesson', 'lesson-card is-book', stepHead('lesson', 'Learn'), learnBook(m, Object.assign(() => (lessonOpen() ? markLesson() : closeFocus()), { label: 'Done' }), planItems))
    : has.lesson ? stepCard('lesson', 'lesson-card', stepHead('lesson', 'Learn'),
          m.useCases?.length ? h('section', { class: 'uc-open' }, h('h3', null, UC_TITLE), h('p', { class: 'sub' }, UC_SAY), useCaseGroups(m.useCases, planItems)) : null,
          videoBlock(m, admin),
          updatesBlock(m.updates, Object.keys(m.updatedLines || {}).length),
          lessonBody(m, () => [
          m.sections.map((s, si) => { const rc = s.recap && m.didEssentials, first = m.sections.findIndex((x) => !(x.recap && m.didEssentials)); return h('details', { class: `les${rc ? ' les-recap' : ''}`, open: si === first || s.points.some((_, pi) => m.updatedLines?.[`${si}.${pi}`]) }, h('summary', null, h('h3', null, rc ? `Recap from KUDO essentials: ${s.title}` : s.title)), h('ul', null, s.points.map((p, pi) => { const u = m.updatedLines?.[`${si}.${pi}`]; return h('li', { class: u ? 'upd' : null }, p, u ? h('span', { class: 'upd-tag', title: `${u.added ? 'Added' : 'Changed'} with ${u.release || 'a release'}` }, u.added ? 'New' : 'Updated') : null); }))); }),
          m.faq?.length ? h('div', { class: 'faq' }, h('h3', null, 'Asked in sessions'), m.faq.map((f) => h('details', null, h('summary', null, f.question), h('p', null, f.answer)))) : null,
          m.caseStudy ? h('div', { class: 'case' }, h('h3', null, 'Worked example'), h('p', null, m.caseStudy.example), h('p', { class: 'case-note' }, 'An illustrative case built from the course.')) : null,
          m.caseStudy?.mistakes?.length ? h('div', { class: 'mistakes' }, h('h3', null, 'Where people slip'), h('ul', null, m.caseStudy.mistakes.map((x) => h('li', null, h('span', { class: 'mk-x', 'aria-hidden': 'true' }, '✕'), h('span', null, x))))) : null
          ], () => goTo('practice')),
          lessonMark, nextBar('lesson')) : null;
  const practiceCard = has.practice ? stepCard('practice', 'practice-card', stepHead('practice', 'Practice'),
          practiceItem?.done ? h('div', { class: 'ok', style: 'margin-bottom:8px' }, practiceItem.signed_off ? 'Practice passed and signed off' : 'Practice done') : null,
          admin ? h('div', null, h('div', { class: 'explain-prompt' }, m.practiceFull.prompt), h('div', { class: 'muted small' }, `Format: ${{ recall: `quick recall, ${m.practiceFull.secs} seconds, stage: ${m.practiceFull.stage}`, write: 'written', speak: 'spoken', steps: 'step-by-step account' }[m.practiceFull.type]}. Reviewed automatically.`), h('b', null, 'Key points'), h('ul', null, m.practiceFull.points.map((p) => h('li', null, p))))
            : SANDBOX_FOR[m.key] && !sbxReplaces(m.key) ? h('div', null, sandboxBlock(m.key), h('h3', { class: 'sbx-then' }, 'Then the quick recall'), explainCard(m.key, m.practiceTask, m.practiceSubmissions || [], m.rubric || [], { onDone: practiceDone, kind: 'practice', type: m.practiceTask.type }))
            // The sandbox stands in for the practice task here: no written alternative (explaining it is the Explain it step).
            : SANDBOX_FOR[m.key] ? sandboxBlock(m.key)
            : explainCard(m.key, m.practiceTask, m.practiceSubmissions || [], m.rubric || [], { onDone: practiceDone, kind: 'practice', type: m.practiceTask.type }),
          nextBar('practice')) : null;
  const checkCard = stepCard('check', 'check-card', baseline ? h('div', { class: 'step-head' }, h('h2', null, 'Baseline check: one question per course')) : stepHead('check', 'Prove it', null),
      last && !baseline ? h('div', { class: 'ck-rec' }, scoreRing(Math.round((last.correct / last.total) * 100), { target: Math.round((m.pass || 0.8) * 100), pass: (last.correct / last.total) >= (m.pass || 0.8) }), h('div', null, h('b', null, 'Your first-attempt score'), h('p', null, `${fmtDate(last.created_at)}. Retakes are practice, with a new mix of questions each time: they don't change it.`))) : null,
      last && !baseline ? null : kudogNote(baseline || m.noLesson ? 'No pass mark here: answer honestly and say how sure you are. It shows what you already know.' : `Your first attempt is the one that counts, so take your time. Aim for ${Math.round((m.pass || 0.8) * 100)}%.`), !last && !admin ? warmUp() : null, quizBox, nextBar('check'));

  // Not this course's week yet: Learn is open, the scored steps wait for the week the Program gives the course. Each
  // waiting card keeps its title and KUDOG says when it opens (no padlock); the server refuses early attempts too.
  if (later) for (const k of kinds) if (LATER.has(k) && steps[k]?.card) {
    const c = steps[k].card, head = c.querySelector('.step-head');
    c.classList.add('is-later');
    c.replaceChildren(...[head, h('div', { class: 'step-later' }, kudogNote(`This one opens in week ${m.opening.opensWeek}, when this course starts in your Program. Learn is open right now: reading ahead is a great idea!`),
      has.lesson ? h('button', { type: 'button', class: 'btn', on: { click: () => goTo('lesson') } }, 'Go to Learn') : null)].filter(Boolean));
  }
  // ---------------------------------------------------------------- focus mode (trainees)
  // Every step opens as a big reader over the dimmed course page, turned like a book: Back, Next, back to the start,
  // the steps as chapters on top, arrow keys and a swipe on phones. In Learn, Next turns the slides first, then the
  // step. Escape, Close or a click on the shaded page goes back to the course page, where a cover card says where
  // you are. The step cards live in the reader, so nothing typed is lost when it closes.
  let fm = null, opener = null;
  const storyOf = () => (shownStep === 'lesson' ? steps.lesson?.card?.querySelector('.book')?.story || null : null);
  const atStart = () => { const st = storyOf(); return kinds.indexOf(shownStep) === 0 && (!st || st.i === 0); };
  const lessonOpen = () => { const it = itemOf('lesson'); return !!it && !it.done; };
  const markLesson = async () => {
    const it = itemOf('lesson');
    try { await api('POST', `/api/me/items/${it.key}/done`, { note: '' }); await refresh({ advanceFrom: 'lesson' }); lessonMark.replaceChildren(markBtn(itemOf('lesson'), 'I have worked through the lesson')); } catch (e) { toast(e.message, true); }
  };
  const openAt = (k, at) => { goTo(k, { flash: false }); const st = storyOf(); if (st) st.go(at === 'end' ? st.N - 1 : 0); };
  const toStart = () => openAt(kinds[0], 'start');
  const turn = (d) => {
    const k = shownStep, idx = kinds.indexOf(k), st = storyOf();
    if (st && ((d > 0 && st.i < st.N - 1) || (d < 0 && st.i > 0))) { st.go(st.i + d); return; }
    if (d < 0) { if (idx > 0) openAt(kinds[idx - 1], 'end'); return; }
    // The last page of Learn: Next also ticks Learn off (the same as "I have worked through the lesson").
    if (k === 'lesson' && lessonOpen()) { markLesson(); return; }
    // The end of a step: back to the course page, which offers the next one (or the recap when the course just got done).
    if (allDone() && !endedBefore() && hasRecap()) finishModule(true);
    else closeFocus();
  };
  const paintFocus = () => {
    if (!fm || fm.ov.hidden) return;
    const k = shownStep, idx = kinds.indexOf(k), st = storyOf();
    fm.chapters.replaceChildren(...kinds.map((kk) => { const s2 = stateOf(kk);
      return h('li', null, h('button', { type: 'button', class: `fm-step ${s2}${kk === k ? ' on' : ''}`, 'aria-current': kk === k ? 'step' : null, on: { click: () => goTo(kk, { flash: false }) } },
        h('span', { class: 'fm-dot', 'aria-hidden': 'true' }, s2 === 'done' ? check() : String(num(kk))), h('span', { class: 'fm-n' }, STEP_NAME[kk]), h('span', { class: 'sr' }, `, ${STATE_CHIP[s2][1]}`))); }));
    fm.body.classList.toggle('is-book', k === 'lesson');
    const again = practiceOf === k;
    practiceNote.hidden = !again;
    practiceNote.textContent = again ? (k === 'lesson' ? 'Going back over it: read at your own pace.' : 'Practice run: your first result stays.') : '';
    fm.where.textContent = st ? `${STEP_NAME[k]}, page ${st.i + 1} of ${st.N}` : `Step ${idx + 1} of ${kinds.length}: ${STEP_NAME[k]}`;
    fm.back.disabled = atStart();
    fm.start.hidden = atStart();
    const label = st && st.i < st.N - 1 ? 'Next'
      : k === 'lesson' && lessonOpen() ? 'Done'
        : allDone() && !endedBefore() && hasRecap() ? 'See my course recap' : 'Back to the course page';
    fm.nextLabel.textContent = label;
    fm.next.classList.toggle('is-end', !(st && st.i < st.N - 1));
  };
  const onKey = (e) => {
    if (!fm || fm.ov.hidden || e.defaultPrevented) return;
    // A dialog, KUDOG's card reveal or the coach panel above the reader keeps its own keys.
    if (document.querySelector('.overlay, .kc-ov, .nr-ov, .bd-ov')) return;
    if (e.key === 'Escape') { e.preventDefault(); closeFocus(); return; }
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.target.closest?.('input, textarea, select, [contenteditable="true"], [role="tab"], .co-panel')) return;
    e.preventDefault(); turn(e.key === 'ArrowRight' ? 1 : -1);
  };
  const openFocus = () => {
    if (!fm) return;
    if (fm.ov.hidden) {
      opener = document.activeElement;
      fm.ov.hidden = false;
      document.documentElement.classList.add('fm-open');
      fm.body.focus({ preventScroll: true });
    }
    paintFocus();
  };
  function closeFocus() {
    if (!fm || fm.ov.hidden) return;
    fm.ov.hidden = true;
    document.documentElement.classList.remove('fm-open');
    paintCover();
    if (opener?.isConnected && opener.offsetParent !== null) opener.focus({ preventScroll: true }); else cover?.querySelector('.btn')?.focus({ preventScroll: true });
    disarm(); // nothing armed survives the reader: a later practice run is never closed by it
    // Leaving the reader right after the course got done (before KUDOG opened the recap): the course-complete moment
    // comes now, on the course page. Never twice: finishModule marks the course as complete for this visit.
    if (armed && !finishing && !endedBefore() && allDone() && hasRecap()) finishModule(false);
  }
  // A step taken again (already done): one line in the reader says it's practice, so the two journeys never look alike.
  const practiceNote = h('p', { class: 'fm-practice', hidden: true });
  const mountFocus = () => {
    const ARR = ARROW;
    const chapters = h('ol', { class: 'fm-steps', 'aria-label': 'Steps in this course' });
    const where = h('span', { class: 'fm-where', 'aria-live': 'polite' });
    const back = h('button', { type: 'button', class: 'btn fm-back', on: { click: () => turn(-1) } }, ARR(-1), h('span', null, 'Back'));
    const nextLabel = h('span', null, 'Next');
    const next = h('button', { type: 'button', class: 'btn primary fm-next', on: { click: () => turn(1) } }, nextLabel, ARR(1));
    const start = h('button', { type: 'button', class: 'fm-start', on: { click: toStart } }, 'Back to the start');
    const body = h('div', { class: 'fm-body page lesson', tabindex: -1 }, ...[lessonCard, practiceCard, walkCard, explainBox, checkCard].filter(Boolean));
    checkCard.append(fbBox);
    const panel = h('div', { class: 'fm-panel', role: 'dialog', 'aria-label': `${m.title}, focus mode` },
      h('header', { class: 'fm-head' },
        h('div', { class: 'fm-title' }, h('small', null, m.title), chapters, practiceNote),
        h('div', { class: 'fm-head-r' },
          // KUDOG's chat, from the reader: the same panel as his floating button (hidden while a step is open).
          document.querySelector('.co-fab') || document.body.dataset.admin !== '1' ? h('button', { type: 'button', class: 'fm-ask', on: { click: () => document.querySelector('.co-fab')?.click() } }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, 'Ask KUDOG')) : null,
        h('button', { type: 'button', class: 'fm-close', on: { click: closeFocus } }, svg('<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'), h('span', null, 'Close')))),
      body,
      h('footer', { class: 'fm-foot' }, back, h('div', { class: 'fm-mid' }, where, start), next));
    const ov = h('div', { class: 'fm', hidden: true, on: { mousedown: (e) => { if (e.target === ov) closeFocus(); } } }, panel);
    // A page turned in Learn (or the switch between slides and one page) updates the footer and keeps the slide in view.
    body.addEventListener('story:turn', (e) => {
      paintFocus();
      const r = e.target.getBoundingClientRect(), b = body.getBoundingClientRect();
      if (r.top < b.top) body.scrollTop += r.top - b.top - 12;
    });
    // Phones: swipe left for the next page, right for the one before.
    let tx = null, ty = 0;
    body.addEventListener('touchstart', (e) => { const t = e.touches[0]; tx = e.target.closest('input, textarea, select, .st-mock, .sbx') ? null : t.clientX; ty = t.clientY; }, { passive: true });
    body.addEventListener('touchend', (e) => { if (tx == null) return; const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1); }, { passive: true });
    fm = { ov, body, chapters, where, back, next, nextLabel, start };
    document.body.append(ov);
    document.addEventListener('keydown', onKey);
    // The reader belongs to this course page: it goes when the page goes (another page, a re-render).
    let seen = false, ticks = 0;
    const gone = () => { clearInterval(life); removeEventListener('hashchange', onHash); document.removeEventListener('keydown', onKey); ov.remove(); if (!document.querySelector('.fm:not([hidden])')) document.documentElement.classList.remove('fm-open'); };
    const check2 = () => { if (page.isConnected) seen = true; else if (seen || ++ticks > 40) gone(); };
    const life = setInterval(check2, 500);
    const onHash = () => setTimeout(check2, 0);
    addEventListener('hashchange', onHash);
  };
  // The course page, while no step is open: where you are, and one button to open it in focus mode.
  const cover = focusOn ? h('div', { class: 'card fm-cover' }) : null;
  // Said to screen readers when a step ends (the cover is redrawn, so the announcement lives outside it).
  const coverSay = focusOn ? h('p', { class: 'sr', role: 'status' }) : null;
  function paintCover() {
    if (!cover) return;
    const k = shownStep || kinds[0], st = stateOf(k), done = kinds.filter(doneOf).length, complete = done === kinds.length;
    const n = num(k), nx = nextOpen();
    // A step done, another open: the cover says so and offers the next one; its Start button then opens it.
    if (coverSay) coverSay.textContent = st === 'done' && !complete && nx ? `${STEP_NAME[k]}: done. Next is step ${num(nx)}, ${STEP_NAME[nx]}.` : '';
    if (st === 'done' && !complete && nx) {
      cover.replaceChildren(
        h('span', { class: 'fm-cover-k' }, `Step ${n} of ${kinds.length}`),
        h('h2', { class: 'fm-cover-done' }, h('span', { class: 'fm-cover-tick', 'aria-hidden': 'true' }, check()), `${STEP_NAME[k]}: done`),
        h('p', { class: 'fm-cover-p' }, `Next is step ${num(nx)}, ${STEP_NAME[nx]}. ${STEP_DESC[nx]}`),
        h('div', { class: 'fm-cover-act' }, h('button', { type: 'button', class: 'btn primary fm-cover-go', on: { click: () => { selectStep(nx); cover.querySelector('.fm-cover-go')?.focus({ preventScroll: true }); } } }, `Go to step ${num(nx)}, ${STEP_NAME[nx]}`, ARROW(1)),
          h('button', { type: 'button', class: 'btn', on: { click: () => goTo(k, { flash: false }) } }, `Go over ${STEP_NAME[k]} again`)));
      return;
    }
    // The course complete (6 Dec 2026): each step in the tracker shows its own recap card here, with its result and
    // one button to practice it again (in focus mode). The tracker moves between the steps.
    if (complete) {
      const it = itemOf(k), score = it?.recorded ?? it?.best ?? null;
      const result = k === 'lesson' ? 'You worked through the lesson.' : score != null ? (it?.below ? `Your score: ${score}%, under the mark. This one is worth another go!` : `Your score: ${score}%. Your first attempt is the one that counts.`) : 'Done.';
      cover.replaceChildren(
        h('span', { class: 'fm-cover-k' }, `Step ${n} of ${kinds.length}`),
        h('h2', { class: 'fm-cover-done' }, h('span', { class: 'fm-cover-tick', 'aria-hidden': 'true' }, check()), `${STEP_NAME[k]}: done`),
        h('p', { class: 'fm-cover-res' }, result),
        h('p', { class: 'fm-cover-p' }, k === 'practice' ? practiceAgain() : STEP_AGAIN[k]),
        h('div', { class: 'fm-cover-act' }, h('button', { type: 'button', class: `btn${(verdict ? verdict === 'support' : kinds.some((x) => itemOf(x)?.below)) ? ' primary' : ''} fm-cover-go`, on: { click: () => goTo(k, { flash: false }) } }, k === 'lesson' ? 'Read it again' : 'Practice it again', ARROW(1))),
        h('p', { class: 'fm-cover-tip' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, 'Pick any step above to see how it went. Going back over it is how it sticks!')));
      return;
    }
    const go = st === 'done' ? `Go over step ${n} again` : `Start step ${n}, ${STEP_NAME[k]}`;
    cover.replaceChildren(...[
      h('span', { class: 'fm-cover-k' }, `Step ${n} of ${kinds.length}`),
      h('h2', null, STEP_NAME[k]),
      h('p', { class: 'fm-cover-p' }, st === 'later' ? `This step opens in week ${m.opening?.opensWeek}, when this course starts in your Program. Learn is open now.` : STEP_DESC[k]),
      h('div', { class: 'fm-cover-act' }, h('button', { type: 'button', class: 'btn primary fm-cover-go', on: { click: () => goTo(k, { flash: false }) } }, go, ARROW(1)),
        k !== kinds[0] ? h('button', { type: 'button', class: 'btn', on: { click: toStart } }, 'Start from step 1') : null),
      h('p', { class: 'fm-cover-tip' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, 'Each step opens big, one page at a time, with the rest of the screen set aside. Your place is kept when you close it!')),
    ].filter(Boolean));
  }

  const planLine = [DEPTH_WORDS[m.depth], m.minutes ? `Plan about ${timeWords(m.minutes)}.` : null, m.delivery && m.delivery !== 'both' ? `This one covers ${m.delivery === 'ai' ? 'AI Translation' : 'Human Interpretation'} only.` : null].filter(Boolean).join(' ');
  const page = h('div', { class: 'page lesson' },
    h('a', { href: admin ? '#curriculum' : '#training', class: 'muted back-link' }, admin ? 'Back to Curriculum' : 'Back to My Courses'),
    h('div', { class: 'page-head', style: 'margin-top:8px' }, h('div', null,
      // The header in the Academy's voice (6 Dec 2026): where it sits, the title, what you'll be able to do, depth and
      // time in words, then KUDOG saying why it's in your Program.
      firstWk && !admin ? h('span', { class: 'ph-eyebrow' }, `Week ${firstWk.week} · Month ${firstWk.phase ?? Math.ceil(firstWk.week / 4)}`) : null,
      h('h1', null, m.title), h('p', { class: 'ph-lead' }, m.lead || m.summary),
      planLine ? h('p', { class: 'ph-plan' }, planLine) : null,
      reviewKey ? kudogNote('Refresher time! Try to remember it first, then check. Passing here finishes your review.') : why && !admin ? kudogNote(kudogWhy(why)) : null)),
    admin || baseline ? null : tracker,
    admin || baseline ? null : h('div', null, recapBox, recapBanner(m.key)),
    // The course page (6 Dec 2026): the step to take beside what you'll be able to do, then the resources and the
    // hand-over side by side. The admin preview keeps its stacked layout.
    ...(baseline ? [] : (() => {
      const objectives = m.noLesson ? null : h('div', { class: 'card cp-obj' }, h('h2', null, 'What you\'ll be able to do'), h('ol', { class: 'obj' }, m.objectives.map((o) => h('li', null, o))));
      const resources = m.noLesson ? null : h('div', { class: 'card' }, h('h2', null, 'Resources to go deeper'),
        m.learn.map((r) => h('a', { class: 'res', href: r.url, target: '_blank', rel: 'noopener noreferrer' }, h('span', { class: 'chip res-k' }, { video: 'Video', guide: 'Guide', article: 'Help Center' }[r.type]), h('span', null, r.title, r.note ? h('span', { class: 'muted small' }, `, ${r.note}`) : null))));
      const handover = m.noLesson || !m.escalate?.length ? null : h('div', { class: 'card' }, h('h2', null, 'When to hand over to Technical Support'), h('ul', { class: 'esc' }, m.escalate.map((e) => h('li', null, e))));
      if (admin) return [h('div', { class: 'grid g-8-4' }, h('div', { class: 'stack' }, lessonCard, practiceCard), h('div', { class: 'stack' }, objectives, resources, handover))];
      return [
        h('div', { class: `cp-top${objectives ? '' : ' is-solo'}` }, h('div', { class: 'cp-step' }, cover, coverSay), objectives),
        resources || handover ? h('div', { class: `cp-more${resources && handover ? '' : ' is-solo'}` }, resources, handover) : null,
      ];
    })()),
    admin || baseline ? [walkCard, explainBox, checkCard] : null, focusOn ? null : fbBox,
  );
  if (focusOn) mountFocus();
  wasComplete = !admin && !baseline && allDone();
  if (!admin && !baseline && hasRecap()) api('GET', `/api/me/modules/${m.key}/recap`).then(({ recap }) => { seenBefore = !!recap?.shown; if (recap?.complete) verdict = recap.verdict; if (seenBefore || verdict) { paint(); paintFocus(); paintCover(); } }).catch(() => {});
  paint();
  if (!admin && !baseline) {
    showStep(nextOpen() || kinds[0]);
  }
  // Opened on a given step (from the plan, or back from a sandbox): that step is selected on the course page.
  // A course whose week has not come: KUDOG says so on arrival, once per visit of the course, and asks whether to
  // start Learn now (Start Learn now: Learn opens; Back to My Courses: back to My Courses).
  if (later) {
    let seen = false; try { seen = sessionStorage.getItem(`academy.later.${m.key}`) === '1'; sessionStorage.setItem(`academy.later.${m.key}`, '1'); } catch { /* storage off */ }
    if (!seen) setTimeout(async () => {
      if (!page.isConnected) return;
      const ok = await kudogConfirm({ title: 'Only Learn is open for now', mood: 'happy',
        text: `At the moment, only Step 1, Learn, is open in this course. The other steps open in week ${m.opening.opensWeek}, when this course starts in your Program.`,
        say: 'Would you like to start the Learn part now? Reading ahead is a great idea!', yes: 'Back to My Courses', no: 'Start Learn now' });
      if (ok) location.hash = '#training'; else goTo('lesson');
    }, 400);
  }
  if (!admin && !baseline) {
    let want = null; try { want = sessionStorage.getItem('academy.focusStep'); sessionStorage.removeItem('academy.focusStep'); } catch { /* none */ }
    if (!['lesson', 'practice', 'scenario', 'explain', 'check', 'sandbox'].includes(want)) want = null;
    // A recap opened on this page (after finishing, or from its banner) asks to stay here and pick a step.
    const onStay = (e) => { if (!page.isConnected) { removeEventListener('academy:stay-on-course', onStay); return; } const k = e.detail === 'sandbox' ? 'practice' : e.detail; if (k && steps[k]) selectStep(k); };
    addEventListener('academy:stay-on-course', onStay);
    if (want === 'practice' || want === 'sandbox') { refresh({ advanceFrom: undefined }); }
    // Opening a course lands on its course page, the step selected: Start opens it in focus mode.
    if (want && steps[want === 'sandbox' ? 'practice' : want]) showStep(want === 'sandbox' ? 'practice' : want);
  }
  return page;
}

export async function moduleRoute(key, { planItems = [], rerender }) {
  const [mk, reviewKey] = key.split('~');
  const m = await api('GET', `/api/me/modules/${mk}`);
  // A topic now taught inside another module opens that module, unless an older plan still has it as its own course.
  if (m.merged && !planItems.some((i) => i.module === mk)) { location.replace(location.hash.replace(`module-${mk}`, `module-${m.merged}`)); return document.createElement('div'); }
  if (reviewKey) m.reviewKey = reviewKey;
  return moduleView(m, { planItems, onDone: (o) => { if (!o?.silent) rerender(); } });
}

export async function missedView({ readOnly = false, rerender, planItems = [] }) {
  const list = await api('GET', '/api/me/missed');
  const it = planItems.find((i) => i.key === 'missed');
  const TICK = '<svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Retrieval first: each question is a card; answer it out loud, then turn it over. A small count keeps track.
  let seen = 0;
  const count = h('span', { class: 'ql-count' });
  const paint = () => { count.textContent = `${seen} of ${list.length} turned over`; };
  const cards = list.map((x, n) => {
    const ans = h('div', { class: 'ql-a', hidden: true }, h('span', { class: 'ql-tick', 'aria-hidden': 'true' }, svg(TICK)), h('p', null, x.answer || 'No answer on record.'));
    const card = h('li', { class: 'ql-card' }, h('div', { class: 'ql-k' }, h('span', { class: 'ql-n' }, String(n + 1)), h('b', null, `Question ${x.qnum}`)), h('p', { class: 'ql-q' }, x.question));
    const btn = h('button', { type: 'button', class: 'btn ql-turn', on: { click: () => { ans.hidden = false; btn.remove(); card.classList.add('is-open'); seen++; paint(); } } }, 'Show the answer');
    card.append(btn, ans); return card;
  });
  paint();
  const doneBtn = it && !readOnly ? (it.done ? kudogNote('Done. Come back any time: they stay here.') : h('button', { class: 'btn primary', on: { click: async () => { await api('POST', '/api/me/items/missed/done', {}); toast('Ticked off'); rerender(); } } }, 'I have gone through them all')) : null;
  return h('div', { class: 'page lesson mq' }, h('a', { href: '#training', class: 'muted back-link' }, 'Back to My Courses'),
    h('div', { class: 'page-head', style: 'margin-top:8px' }, h('div', null, h('h1', null, 'The questions you missed in your initial assessment'))),
    list.length ? h('section', { class: 'card q-review' }, h('div', { class: 'ql-head' }, kudogNote('Say your answer out loud first, then turn the card over. That is what makes it stick!'), count), h('ol', { class: 'ql-list' }, cards), doneBtn ? h('div', { style: 'margin-top:16px' }, doneBtn) : null)
      : h('div', { class: 'empty-kd' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('h2', null, 'Nothing to review here'), h('p', null, 'You didn\'t miss any question in your initial assessment, or it isn\'t on record yet.'), h('a', { class: 'btn primary', href: '#training' }, 'Back to My Courses')));
}

// ------------------------------------------------------------------ product changes
const RKIND = { feature: 'New', fix: 'Fixed', known: 'Known issue', removed: 'Removed' };
/** The lesson's recent product updates, above the lesson text. */
/** Recaps your KUDO Trainer sent after a 1:1 or a group session: the newest opens by itself until you've read it. */
function sessionRecaps(previewOf = null) {
  const box = h('div', { hidden: true });
  api('GET', previewOf ? `/api/admin/trainees/${previewOf}/session-recaps` : '/api/me/session-recaps').then(({ recaps }) => {
    if (!recaps.length) return;
    const list = (title, arr) => (arr.length ? h('div', { class: 'rcp-part' }, h('h4', null, title), h('ul', null, arr.map((t) => h('li', null, t)))) : null);
    box.replaceChildren(h('section', { class: 'card rcp-card' }, h('h2', null, 'From your sessions'),
      h('p', { class: 'sub keep' }, 'What your KUDO Trainer wants you to keep from each session.'),
      ...recaps.slice(0, 5).map((r, i) => {
        const d = h('details', { class: `rcp${r.isNew ? ' is-new' : ''}`, open: r.isNew || i === 0 },
          h('summary', null, h('b', null, r.title), h('span', { class: 'muted small' }, `${fmtDate(r.happened_on)}${r.isNew ? ', new' : ''}`)),
          r.recap.summary ? h('p', null, r.recap.summary) : null,
          list('Key takeaways', r.recap.takeaways),
          r.recap.answers.length ? h('div', { class: 'rcp-part' }, h('h4', null, 'Your questions'), ...r.recap.answers.map((a) => h('div', { class: 'rcp-qa' }, h('b', null, a.q), h('p', null, a.a)))) : null,
          list('Next steps', r.recap.next));
        // Read means opened and on screen: not just loaded somewhere below the fold.
        if (r.isNew && !previewOf) {
          let done = false;
          const mark = () => { if (done || !d.open) return; done = true; api('POST', `/api/me/session-recaps/${r.id}/seen`).catch(() => {}); };
          d.addEventListener('toggle', () => { if (d.open && seenIo == null) mark(); });
          const seenIo = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { mark(); if (done) seenIo.disconnect(); } }, { threshold: 0.5 }) : null;
          if (seenIo) { seenIo.observe(d); d.addEventListener('toggle', () => { if (d.open) { seenIo.unobserve(d); seenIo.observe(d); } }); } else mark();
        }
        return d;
      })));
    box.hidden = false;
  }).catch(() => {});
  return box;
}

function updatesBlock(list, edited = 0) {
  if (!list?.length) return null;
  const IC = { feature: '✦', fix: '✓', known: '!', removed: '–' };
  // Folded to one line, so the lesson itself comes first; the trainee opens it to read the changes.
  return h('details', { class: 'upd-box' }, h('summary', null, kudogNote(`KUDO changed since this course was written. Open to see what's new${edited ? ': the lines marked Updated already reflect it' : ''}.`)),
    h('ul', { class: 'upd-list' }, list.map((u) => h('li', { class: `upd-item k-${u.kind}` }, h('span', { class: 'upd-ic', 'aria-hidden': 'true' }, IC[u.kind] || '•'),
      h('div', null, h('p', { class: 'upd-h' }, h('b', null, u.title), h('span', null, `${RKIND[u.kind] || 'Changed'}, ${fmtDate(u.released_on)}`)), h('p', null, u.body))))));
}

// ------------------------------------------------------------------ sandbox practice
// Every sandbox exercise of a module, in scenario order. One that "replaces" stands in for the quick recall.
const SANDBOX_FOR = {};
Object.entries(SANDBOXES).sort((a, b) => a[1].num - b[1].num).forEach(([k, v]) => { (SANDBOX_FOR[v.module] = SANDBOX_FOR[v.module] || []).push(k); });
const sbxReplaces = (mk) => (SANDBOX_FOR[mk] || []).some((k) => SANDBOXES[k].replaces);
function sandboxBlock(moduleKey) { return h('div', { class: 'stack' }, ...SANDBOX_FOR[moduleKey].map((k) => sandboxOne(k, sbxReplaces(moduleKey)))); }
function sandboxOne(key, replaced) {
  const sc = SANDBOXES[key];
  const last = h('div', { class: 'muted small' });
  // Before the first run: the orange call to action. Once taken: done, the score of record, and a quiet "Practice again".
  const go = h('a', { class: 'btn primary', href: `#sandbox-${key}` }, 'Open the sandbox');
  const entry = h('div', { class: 'sbx-entry' });
  api('GET', `/api/me/sandbox/${key}`).then(({ runs }) => {
    if (!runs.length) { last.textContent = 'Not tried yet'; return; }
    const rec = runs.find((r) => r.record) || runs[runs.length - 1], extra = runs.length - 1, pass = rec.score >= 80;
    entry.classList.add('is-taken');
    // Done: the first-attempt score in a ring against the 80% target (the notch), and KUDOG's word on it.
    const R = 26, C = 2 * Math.PI * R, tgt = 80, ang = (tgt / 100) * 2 * Math.PI - Math.PI / 2;
    const ring = svg(`<svg viewBox="0 0 64 64" class="sbx-ring" aria-hidden="true"><circle cx="32" cy="32" r="${R}" fill="none" stroke="#F1E6D8" stroke-width="7"/><circle cx="32" cy="32" r="${R}" fill="none" stroke="${pass ? '#6E9E3A' : '#E8913F'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * rec.score) / 100} ${C}" transform="rotate(-90 32 32)"/><line x1="${32 + (R - 4.5) * Math.cos(ang)}" y1="${32 + (R - 4.5) * Math.sin(ang)}" x2="${32 + (R + 4.5) * Math.cos(ang)}" y2="${32 + (R + 4.5) * Math.sin(ang)}" stroke="#2A1A0A" stroke-width="2.2" stroke-linecap="round"/></svg>`);
    const gap = tgt - rec.score;
    const say = pass ? (rec.score >= 95 ? 'Flawless! Right on the money.' : `Above the ${tgt}% target. Paw-some!`) : `${gap} point${gap === 1 ? '' : 's'} short of the ${tgt}% target. Practice makes the next one easier!`;
    last.className = 'sbx-done';
    last.replaceChildren(
      h('div', { class: 'sbx-ring-w', role: 'img', 'aria-label': `First-attempt score ${rec.score}%, target ${tgt}%` }, ring, h('b', { class: pass ? 'is-pass' : '' }, `${rec.score}%`)),
      h('div', { class: 'sbx-done-t' },
        h('span', { class: 'sbx-done-h' }, h('span', { class: 'sbx-tick', 'aria-hidden': 'true' }, svg('<svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')), h('b', null, 'Done'),
          h('span', null, `first-attempt score, target ${tgt}%`), extra ? h('span', { class: 'sbx-extra' }, `${extra} practice run${extra > 1 ? 's' : ''} since, best ${Math.max(...runs.map((r) => r.score))}%`) : null),
        h('p', { class: 'sbx-kd' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, say))));
    go.className = 'btn btn-again';
    go.textContent = 'Practice again';
    go.title = 'A practice run: your first-attempt score stays the same.';
  }).catch(() => {});
  entry.append(
    h('div', null, h('h3', null, `Sandbox: ${sc.title}`), h('p', { class: 'sbx-req', title: sc.brief ? sc.brief.opening : sc.request }, sc.brief ? `The client: “${sc.brief.opening}”` : sc.request),
      h('div', { class: 'sbx-meta' }, metaRow([`Scenario ${sc.num}`, sc.brief ? 'starts with a client call' : null, 'scored, your first attempt counts']),
        tipI((sc.brief ? 'You first talk to the client: ask what decides the set-up, then choose the solution and build it. ' : '') + 'Everything you click is recorded: you get a score (outcome, path, time' + (sc.brief ? ', plus the client call and your choice' : '') + '), your path next to the expert\'s, and what you missed. Your first attempt is the score that counts' + (sc.replaces ? '; passing it (80%) signs this practice off.' : replaced ? '.' : '. The written task below is still part of this step.'))), last),
    go);
  return entry;
}
