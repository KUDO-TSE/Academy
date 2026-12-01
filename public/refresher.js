// A refresher: weeks after a course, a short session that keeps it fresh without redoing it. KUDOG leads four short
// steps, each asking the trainee to do something: recall the key points before seeing them, answer a client, spot the
// slips among true statements, then three questions. The three questions are the refresher's recorded result (the
// same review attempt as before), so the Program ticks it off. Everything comes from the course itself: its recap,
// its client situations, its common slips and its question pool.
import { h, api, svg } from './ui.js';
import { checkForm, resultView, kudogNote } from './assess-ui.js';

const STEPS = ['Key points', 'A client asks', 'Spot the slip', 'Three questions'];
const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const tick = () => svg('<svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>');

export async function refresherView(key) {
  const [mk, itemKey] = key.split('~');
  const m = await api('GET', `/api/me/modules/${mk}`);
  const slides = m.story?.slides || [];
  const points = slides.find((s) => s.kind === 'recap')?.points || (m.objectives || []);
  const clients = slides.filter((s) => s.kind === 'decide').slice(0, 2);
  const slips = slides.find((s) => s.kind === 'traps')?.points || [];
  const questions = (m.check || []).slice(0, 3);
  const steps = [points.length ? 0 : null, clients.length ? 1 : null, slips.length ? 2 : null, questions.length ? 3 : null].filter((x) => x != null);
  const score = { had: 0, missed: [], client: 0, slips: 0, slipsOf: 0 };

  const rail = h('ol', { class: 'rf-rail', 'aria-label': 'Steps of the refresher' });
  const stage = h('div', { class: 'rf-stage' });
  const paintRail = (at) => rail.replaceChildren(...steps.map((s, i) => h('li', { class: i < at ? 'done' : i === at ? 'now' : '' }, h('span', { class: 'rf-dot' }, i < at ? tick() : String(i + 1)), h('span', null, STEPS[s]))));
  const next = (i) => (i < steps.length ? [stepKeyPoints, stepClient, stepSlips, stepQuestions][steps[i]](i) : finish());
  const nextBtn = (i, label = 'Next') => h('button', { type: 'button', class: 'btn primary', on: { click: () => next(i + 1) } }, label);
  const show = (i, ...kids) => { paintRail(i); stage.replaceChildren(...kids); stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };

  // 1. Recall first, then see each point and say honestly whether you had it.
  function stepKeyPoints(i) {
    const list = h('ol', { class: 'rf-points' });
    let k = 0;
    const reveal = h('button', { type: 'button', class: 'btn primary', on: { click: () => { reveal.remove(); one(); } } }, 'Show me the first one');
    const one = () => {
      const p = points[k];
      const row = h('li', { class: 'rf-point' }, h('span', { class: 'rf-n' }, String(k + 1)), h('p', null, p));
      const rate = (had) => { row.classList.add(had ? 'had' : 'missed'); acts.remove(); if (had) score.had++; else score.missed.push(p); k++; if (k < points.length) one(); else list.after(h('div', { class: 'rf-go' }, kudogNote(score.had === points.length ? 'All of them, from memory. Paw-some!' : `${score.had} of ${points.length} from memory. The others will stick better now.`), nextBtn(i))); };
      const acts = h('div', { class: 'rf-rate' }, h('button', { type: 'button', class: 'btn', on: { click: () => rate(true) } }, 'I had it'), h('button', { type: 'button', class: 'btn', on: { click: () => rate(false) } }, 'I had forgotten'));
      row.append(acts); list.append(row);
    };
    show(i, h('h2', null, 'Key points'),
      kudogNote(`This course has ${points.length} key points. Before you look, try to say them in your head. Then let's see how many you had!`),
      list, reveal);
  }

  // 2. A client situation from the course: choose, and KUDOG says why.
  function stepClient(i, n = 0) {
    const c = clients[n];
    const fb = h('div', { class: 'rf-fb', hidden: true });
    const opts = h('div', { class: 'rf-opts' }, shuffle(c.options).map((o) => h('button', { type: 'button', class: 'rf-opt', on: { click: (e) => {
      opts.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      e.currentTarget.classList.add(o.ok ? 'is-right' : 'is-wrong');
      if (!o.ok) opts.querySelector('[data-ok]')?.classList.add('is-right');
      if (o.ok) score.client++;
      fb.hidden = false;
      fb.replaceChildren(kudogNote(o.ok ? `Exactly. ${o.then}` : `Not quite: ${o.then}`), n + 1 < clients.length ? h('button', { type: 'button', class: 'btn primary', on: { click: () => stepClient(i, n + 1) } }, 'Another client') : nextBtn(i));
    } }, 'data-ok': o.ok ? '' : null }, o.t)));
    show(i, h('h2', null, 'A client asks'),
      h('figure', { class: 'rf-quote' }, h('figcaption', null, c.tag || 'The client'), h('blockquote', null, `“${c.quote}”`)),
      h('p', { class: 'rf-ask' }, c.question || 'What do you tell them?'), opts, fb);
  }

  // 3. Spot the slip: the course's common slips mixed with its key points. Tap each: right, or a slip?
  function stepSlips(i) {
    const cards = shuffle([...slips.slice(0, 3).map((t) => ({ t, slip: true })), ...shuffle(points).slice(0, 2).map((t) => ({ t, slip: false }))]);
    score.slipsOf = cards.length;
    let left = cards.length;
    const list = h('ul', { class: 'rf-slips' }, cards.map((c) => {
      const res = h('span', { class: 'rf-res' });
      const li = h('li', { class: 'rf-slip' }, h('p', null, c.t), h('div', { class: 'rf-rate' }, ...['Right', 'A slip'].map((lab, j) => h('button', { type: 'button', class: 'btn', on: { click: () => {
        const ok = (j === 1) === c.slip; if (ok) score.slips++;
        li.classList.add(ok ? 'had' : 'missed'); li.querySelector('.rf-rate').remove();
        res.textContent = c.slip ? (ok ? 'Yes, a slip people make.' : 'This one is a slip people make.') : (ok ? 'Right, a key point.' : 'This one is right: a key point of the course.');
        if (--left === 0) list.after(h('div', { class: 'rf-go' }, kudogNote(score.slips === cards.length ? 'You spotted every one!' : `${score.slips} of ${cards.length} spotted. Good to know where people slip.`), nextBtn(i)));
      } } }, lab))), res);
      return li;
    }));
    show(i, h('h2', null, 'Spot the slip'), kudogNote('Some of these are right, some are slips people make with clients. Which is which?'), list);
  }

  // 4. Three questions from the course: the refresher's result.
  function stepQuestions(i) {
    show(i, h('h2', null, 'Three questions'), kudogNote('Last step: three questions from the course. Your answers complete the refresher.'),
      checkForm(questions, { url: `/api/me/modules/${mk}/attempt`, itemKey: itemKey || `review.${mk}`, certainty: false, submitLabel: 'Finish the refresher', onResult: (r, its) => finish(r, its) }));
  }

  function finish(r = null, its = null) {
    paintRail(steps.length);
    const qOk = r ? r.correct / r.total >= 2 / 3 : true, kpOk = !points.length || score.had / points.length >= 0.75;
    const parts = [r ? `${Math.round(r.correct)} of ${r.total} on the questions` : null, points.length ? `${score.had} of ${points.length} key points from memory` : null].filter(Boolean).join(', ');
    const verdict = qOk && kpOk ? 'This course is nice and fresh. Woof!' : qOk ? 'Good answers. A couple of key points slipped your mind: here they are.' : 'Some of it has faded, and that is normal. Have a look at the answers below, and open the course for a quick reread.';
    stage.replaceChildren(...[h('h2', null, 'Refresher done'),
      kudogNote(`${parts}. ${verdict}`),
      score.missed.length ? h('div', { class: 'rf-keepw' }, h('b', null, 'Keep these in mind'), h('ul', { class: 'rf-keep' }, score.missed.map((p) => h('li', null, p)))) : null,
      r && its ? h('div', { class: 'rf-answers' }, resultView(r, its, { pass: 0, footer: h('span') })) : null,
      h('div', { class: 'rf-end' }, h('a', { class: 'btn primary', href: '#training' }, 'Back to My Courses'), h('a', { class: qOk ? 'btn' : 'btn primary', href: `#module-${mk}` }, 'Open the course'))].filter(Boolean));
  }

  const intro = h('div', { class: 'rf-intro' },
    kudogNote(`You did ${m.title} a few weeks ago. Ten minutes to keep it fresh: no reading, just you remembering, answering a client and three questions. Ready?`),
    h('button', { type: 'button', class: 'btn primary', on: { click: () => next(0) } }, 'Start the refresher'));
  stage.append(intro);
  paintRail(-1);
  return h('div', { class: 'page refresher' },
    h('a', { href: '#training', class: 'muted back-link' }, 'Back to My Courses'),
    h('div', { class: 'page-head', style: 'margin-top:8px' }, h('div', null, h('h1', null, `Refresher: ${m.title}`))),
    h('section', { class: 'card rf-card' }, rail, stage));
}
