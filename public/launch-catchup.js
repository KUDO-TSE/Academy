// "Catching up, Jack?": the handover section at the top of the Launch page (2 Dec 2026). Nine questions, one short
// answer each, every answer with the page it is about. Read in ten minutes, not a manual. Two answers are live:
// the KUDO Trainer's open items, and the decisions still open on this page. Facts here follow the code; update them with any change (README checklist).
import { h } from './ui.js';

const LS = 'launchCatchup';
const go = (route, label) => h('a', { class: 'btn sm cu-go', href: `#${route}` }, label);
const ul = (items) => h('ul', { class: 'cu-list' }, items.map((x) => h('li', null, ...(Array.isArray(x) ? x : [x]))));
const b = (t) => h('b', null, t);
const table = (head, rows) => h('div', { class: 'tbl-wrap' }, h('table', { class: 'cu-tbl' },
  h('thead', null, h('tr', null, head.map((x) => h('th', null, x)))), h('tbody', null, rows.map((r) => h('tr', null, r.map((c, i) => (i ? h('td', null, c) : h('th', { scope: 'row' }, c))))))));

const QUESTIONS = [
  { k: 'what', q: 'What did we build, and for whom?', a: () => [
    h('p', { class: 'cu-lead' }, 'A self-serve training platform for everyone at KUDO, built on the 12 client scenarios of the October assessment, with KUDOG as each trainee\'s coach. Its aim: the client-facing team speaks about KUDO with confidence, and sets it up right.'),
    ul([[b('For whom: '), 'the client-facing team from 17 December (the 12-week Program), newcomers to KUDO (Month 0, then the Program), and, from Q1 2027, every other department with a track fitted to its role. Until their department opens, their accounts are prepared and locked.'],
      [b('Admins: '), 'you, Erick and Nils. You and Nils decide at the same level: either of you can close a decision. The tool always says "your KUDO Trainer", never a name, so the role can pass on.']]),
    ul([[b('12 courses, one per scenario. '), 'Each has up to five steps: Learn (a client story), Practice (a sandbox), Decide (choices in a client situation, in half the courses), Explain it (a recorded explanation), Prove it (the course test).'],
      [b('Sandboxes replace "try it in a test account". '), 'They replicate KUDO and the client\'s tools (Teams, Zoom, Google Meet, Webex, YouTube, an event platform) and score what the trainee does.'],
      [b('Three journeys: '), 'the 12-week Program for client-facing people, Month 0 for newcomers to KUDO, and a short self-serve track for every other team.'],
      [b('Dates: '), 'revealed at the all-hands on 17 December at academy.kudo.ai. The launch team\'s 12 weeks start on 17 December, but each trainee only sees their Program once it\'s approved; after launch, a newcomer\'s 12 weeks start the day their plan is approved.'],
      [b('New since the build you saw (25 Nov): '), 'sandboxes and client stories in every course (only pilots existed then), KUDOG and his chat, Month 0 and the team tracks, the Team wall, team targets, the capstone and certificate, Practice mode, and this Launch page.']]),
    h('div', { class: 'cu-acts' }, go('try', 'Take a course as a trainee'), go('practice', 'Practice mode')),
  ] },
  { k: 'journeys', q: 'What journey does each group follow?', a: () => [
    h('p', { class: 'cu-lead' }, 'Every journey has a clear start, middle and end. Only the client-facing Program involves you week to week.'),
    table(['', 'Start', 'Continue', 'End'], [
      ['Client-facing: the 12-week Program', 'Week 1: kick-off 1:1 with you, the baseline. Month 1: the Platform course and their three focus courses.', 'One course a week. Running a client session (week 2), mid-point 1:1 (week 6), Security (week 7), coaching 1:1s where a course is weak.', 'Week 11: the capstone mock call you score. Week 12: survey and Final knowledge test. Passing the capstone and taking the test earn the Certificate card.'],
      ['Newcomers to KUDO: Month 0', 'About you, a concept check, a welcome 1:1 with you.', 'KUDO essentials and the Platform course, plus the lessons behind what they missed.', 'A baseline check in week 4 opens their 12-week Program.'],
      ['Other departments: self-serve tracks, from Q1 2027', 'Marketing, Product, Language Services (Chloe), Engineering (Nitin), Infosec (Franck), Legal (Annabelle). Locked until their department opens, then KUDO essentials first.', 'One course a week: Learn, then Prove it. Each track is fine-tuned from its department head\'s answers (Launch page, Extended access).', 'Approved automatically; no readiness figures and no 1:1s.'],
    ]),
    h('div', { class: 'cu-acts' }, go('programme', 'Open Plans'), go('team', 'Open Team')),
  ] },
  { k: 'identity', q: 'What is the Academy\'s identity?', a: () => [
    h('p', { class: 'cu-lead' }, 'Warm and human: trainees feel coached, never examined. KUDOG carries that.'),
    ul([[b('KUDOG is the voice. '), 'Every message to a trainee comes from him: his introduction on the first visit, his tips as they go, course recaps, card reveals, and his chat. Handwriting on screen always means KUDOG is speaking.'],
      [b('Learn tells a client story, '), 'not a feature tour: the first call and what to listen for, the stakeholders, the setup, the day, afterwards. It gives the team the words to use with clients.'],
      [b('Rewards, never pressure: '), 'cards in My Collection (shown when the trainee is at rest, never in the middle of a course), the Team wall for bragging, the Weekly Challenge for fun.'],
      [b('No guided tour for trainees: '), 'KUDOG introduces himself on Home, then points out one thing at a time, and the trainee can turn tips off.'],
      [b('The tool says "your KUDO Trainer", '), 'never your name, so the role can pass to someone else.']]),
  ] },
  { k: 'shift', q: 'What moved from manual to self-serve?', a: () => [
    h('p', { class: 'cu-lead' }, 'The system now does the checking. You keep the judgment calls.'),
    table(['', 'As first planned', 'Now'], [
      ['Practice', 'Do it in a test account; someone checks', 'Sandboxes score it: outcome, path and time (plus the client call where there is one)'],
      ['Explain it', 'You listen to every recording', 'Transcribed and reviewed automatically; you see spot-checks only'],
      ['Plans', 'Written by hand', 'Built from results and your inputs; nothing reaches a trainee before you approve it'],
      ['Questions from trainees', 'Messages to you', 'KUDOG answers; what he can\'t answer lands on your Today page'],
      ['Keeping lessons current', 'Rewrite them yourself', 'Import a release note: KUDO News for trainees, lesson updates drafted for you'],
      ['Scores', 'Any attempt', 'The first attempt counts; retakes are practice. Readiness moves only with first attempts'],
    ]),
  ] },
  { k: 'you', q: 'Where am I still essential?', a: () => [
    h('p', { class: 'cu-lead' }, 'Where a person makes the difference: approving, coaching, scoring the capstone and keeping the content true.'),
    ul([[b('Approve every 12-week plan '), 'and every plan change (Plans).'],
      [b('1:1s: '), 'the welcome (newcomers), the kick-off, coaching where a course is weak, the mid-point check-in in week 6. When four or more fall due together, one group session replaces them.'],
      [b('The capstone in week 11: '), 'you play the client and score the call on the four review criteria (Team, the trainee, 1:1s and inputs). A gap reopens it. Then the Final knowledge test in week 12.'],
      [b('Spot-checks: '), 'flagged recordings, the ones a trainee asks you to look at, and a 20% random sample. Your review replaces the automatic score.'],
      [b('Messages '), 'trainees send you through KUDOG, on Today.'],
      [b('Session recordings: '), 'a product recording proposes course updates (lesson lines, FAQ, check questions, the video) that you apply; a 1:1 or group session gives the questions asked and a recap to edit and send to the people in it.'],
      [b('Reports: '), 'an executive summary as a PDF for one trainee, a team or everyone, over any period, with the evidence and dated suggestions; and the monthly all-hands slides with their script.'],
      [b('Each trainee at a glance: '), 'open someone on Team: where they stand, what you can do now, and what their sessions said.'],
      [b('The facts: '), 'you know the product best. Any fact that changes goes on this page or to Claude, and the courses follow.']]),
    h('p', { class: 'cu-note' }, 'Your time per client-facing trainee, over 12 weeks: about 2 hours. Kick-off 30 min (week 1), coaching 30 min on up to two weak focus courses, mid-point 20 min (week 6), capstone 30 min (week 11), plus a few minutes per spot-check. The peaks are week 1 and week 11.'),
    h('div', { class: 'cu-acts' }, go('board', 'Open Today'), go('reviews', 'Open Reviews')),
  ] },
  { k: 'run', q: 'How do I run it day to day?', a: () => [
    h('p', { class: 'cu-lead' }, 'Start every day on Today. Everything else is one click from the menu.'),
    table(['Page', 'What it is for'], [
      ['Today', 'Messages, plans to approve, sessions due, spot-checks, trainees to nudge (with a message ready to copy), and the Monday summary for the admins\' channel'],
      ['Team', 'The team at a glance, then each person: notes, targets, inputs, the capstone score'],
      ['Plans and Targets', 'Approve plans; set what each team should reach, per course'],
      ['Weekly Challenge', 'Each week\'s standing with full names, who hasn\'t played, and the questions the team got wrong most'],
      ['Reviews', 'Spot-checks only'],
      ['Courses', 'Every course as trainees see it, plus their ratings, comments and most-missed questions'],
      ['KUDO News and Session recordings', 'Release notes and product recordings in, course updates out; sessions in, questions found and recaps sent'],
      ['Users & access', 'Add people, reset passwords, import a roster or results, set a missing team'],
      ['Activity log and Export', 'Who changed what, filtered by person or kind; CSV files of everything tracked (Team, Export)'],
      ['View as a trainee / Practice mode', 'Take a course as a test trainee; practice the admin side on a fictional team. Neither ever counts'],
    ]),
    h('p', { class: 'cu-note' }, 'The week\'s rhythm: Today groups your tasks by urgency and suggests a week; trainees behind pace or quiet for 10 days appear there with a message ready to copy (never in their first week). The Weekly Challenge opens Monday and closes Sunday at 8:00, Paris time. When a fact changes, write it on this page and use "Copy the updates for Claude".'),
    h('p', { class: 'cu-note' }, 'Rules that protect the data: test trainees and the practice team never count in team figures; the generic password only works for a trainee\'s first sign-in (admins and every reset get a one-time password; test trainees open only through View as a trainee); content never names clients, personal emails, real links or keys, and the brand is always KUDO.'),
  ] },
  { k: 'after', q: 'How does the Program end, and what comes after?', a: () => [
    h('p', { class: 'cu-lead' }, 'The end is built: a capstone, a final test and a certificate. What comes after is a proposal, to decide with you before the first Program ends.'),
    table(['', 'What happens'], [
      ['Week 11: the capstone', 'You play the client in a mock call on the trainee\'s lead focus course and score it on the four review criteria. Passed when none is a gap; otherwise the item reopens for another call.'],
      ['Week 12: the end', 'A short survey and the Final knowledge test, the same format as the initial assessment, so progress is measured like for like.'],
      ['The certificate', 'Capstone passed and Final knowledge test taken: the Certificate card lands in My Collection.'],
      ['Already running after week 12', 'KUDO News and the lesson updates from each release, the Weekly Challenge, KUDOG, and every course stays open to revisit.'],
    ]),
    h('p', { class: 'cu-sub' }, b('Proposed next season (not built, to decide):')),
    ul([[b('Re-focus on what is still weak: '), 'the Final knowledge test feeds a new, shorter plan aimed at the courses below target.'],
      [b('Keep current: '), '"What changed" refreshers from each KUDO release, as short lessons with a quick check.'],
      [b('Go further: '), 'an Expert level for those at target everywhere, and graduates mentoring the next newcomers in Month 0.'],
      [b('Once a year: '), 'a new baseline for the whole team, and a new set of cards.']]),
  ] },
  { k: 'left', q: 'What is left for me before 17 December?', a: (data) => {
    const mine = data.items.filter((i) => i.status !== 'done' && i.grp !== 'after' && i.grp !== 'q1' && ['trainer', 'any'].includes(i.who));
    const nice = (s) => new Date(`${s}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return [
      h('p', { class: 'cu-lead' }, mine.length ? `${mine.length} open item${mine.length > 1 ? 's' : ''} on this page you can take, kept live. Take one with "I'll take it" below.` : 'Nothing open for you on this page right now.'),
      mine.length ? h('ul', { class: 'cu-list cu-left' }, mine.map((i) => h('li', null, b(i.title), i.due ? h('span', { class: 'cu-due' }, ` due ${nice(i.due)}`) : null, i.who === 'trainer' ? h('span', { class: 'cu-due' }, ', for the KUDO Trainer') : null))) : null,
      h('p', { class: 'cu-note' }, 'The rest of the list is decisions and recordings (for you or Nils: you decide at the same level) or to Claude (building). Use the "Free to take" view to see only what you can start now.'),
    ];
  } },
  { k: 'ask', q: 'What do we still need to settle?', a: (data) => {
    const open = data.items.filter((i) => i.status !== 'done' && QUESTION_ITEMS.includes(i.key));
    return [
      h('p', { class: 'cu-lead' }, 'Questions Claude raised while preparing this handover. Each is a Launch item; write the answer in its note.'),
      h('ol', { class: 'cu-list cu-ask' }, CALL_QUESTIONS.map(([key, q, why]) => {
        const it = data.items.find((i) => i.key === key);
        return h('li', null, b(q), ' ', why, it && it.status === 'done' ? h('span', { class: 'cu-due' }, ' Settled.') : null);
      })),
      open.length ? null : h('p', { class: 'cu-note' }, 'All settled.'),
    ];
  } },
];

// The questions for the handover call (2 Dec 2026). Each one is also a Launch item, so the answer is kept.
const CALL_QUESTIONS = [
  ['dec-clock', 'When does the 12-week clock start?', 'Today a plan starts the day it\'s approved, and plans are due for approval by 16 December: week 1 would fall in the holidays and the capstone in late February. The plan was 1 January.'],
  ['dec-capstone-load', 'How do we fit the capstones into week 11?', 'About 30 minutes per client-facing trainee, all in the same week, on top of the Final knowledge test. Spread them over weeks 10 to 12, or keep week 11?'],
  ['dec-backup-trainer', 'Who covers the KUDO Trainer role when Jack is away?', 'Every admin is a KUDO Trainer, and any admin from the Technical Support team can cover. Still open: who covers by default when Jack is off, and how they know things are waiting.'],
  ['dec-recording-retention', 'How long do we keep trainees\' Explain it recordings?', 'They\'re kept until the person is deleted from the Academy. Infosec may want a limit, and trainees may ask.'],
  ['dec-behind-pace', 'What happens when a trainee falls far behind?', 'Today suggests a friendly check-in after 10 quiet days. Is there a point where their manager hears about it, or a second plan?'],
  ['dec-certificate', 'Is the Certificate card enough?', 'It lives in My Collection. Some may want something to show outside the Academy: a PDF, or a line in their HR file.'],
  ['dec-handover-zip', 'Do you still want the handover ZIP?', 'This section now covers the briefing. A ZIP would only add the sandbox scenario notes, once the recordings are in.'],
];
const QUESTION_ITEMS = CALL_QUESTIONS.map(([k]) => k);

/** The section. Open by default; once folded, it stays folded on this browser. */
export function catchUp(data) {
  let open = localStorage.getItem(LS) !== 'folded';
  let cur = sessionStorage.getItem(`${LS}.q`) || QUESTIONS[0].k;
  const tabs = h('div', { class: 'cu-tabs', role: 'tablist', 'aria-label': 'Questions', 'aria-orientation': 'vertical' });
  const panel = h('div', { class: 'cu-panel', role: 'tabpanel', tabindex: '0' });
  const paint = () => {
    tabs.replaceChildren(...QUESTIONS.map((x, i) => h('button', { type: 'button', role: 'tab', class: 'cu-tab', 'aria-selected': String(x.k === cur), tabindex: x.k === cur ? '0' : '-1', id: `cu-${x.k}`,
      on: { click: () => { cur = x.k; sessionStorage.setItem(`${LS}.q`, cur); paint(); }, keydown: (e) => {
        const n = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!n) return; e.preventDefault();
        cur = QUESTIONS[(i + n + QUESTIONS.length) % QUESTIONS.length].k; paint(); tabs.querySelector('[aria-selected="true"]')?.focus(); } } },
    h('span', { class: 'cu-n', 'aria-hidden': 'true' }, String(i + 1)), h('span', null, x.q))));
    const qx = QUESTIONS.find((x) => x.k === cur);
    panel.setAttribute('aria-labelledby', `cu-${cur}`);
    panel.replaceChildren(h('h3', { class: 'cu-q' }, qx.q), ...qx.a(data).filter(Boolean));
  };
  const body = h('div', { class: 'cu-body', hidden: !open }, tabs, panel);
  const toggle = h('button', { type: 'button', class: 'btn ghost sm', 'aria-expanded': String(open), on: { click: () => {
    open = !open; body.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); toggle.textContent = open ? 'Fold it' : 'Open it';
    localStorage.setItem(LS, open ? 'open' : 'folded'); } } }, open ? 'Fold it' : 'Open it');
  paint();
  return h('section', { class: 'card cu-card', 'aria-label': 'Catching up' },
    h('div', { class: 'row spread cu-head' },
      h('div', null, h('h2', null, 'Catching up? (Jack, or anyone covering)'), h('p', { class: 'sub keep' }, 'Everything that changed since the build of 25 November, in nine questions. About ten minutes; each answer points to the page it\'s about, and the last one lists what we still need to settle.')),
      toggle),
    body);
}
