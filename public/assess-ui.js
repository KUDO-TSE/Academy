import { h, api, toast, fmtDate, modal, svg, PHOTOS } from './ui.js';
import { cheer, kudogSays, kudogFilm } from './kudog.js';

const CERT = [[1, 'Guessing'], [2, 'Fairly sure'], [3, 'Certain']];
const pctOf = (a, b) => Math.round((a / b) * 100);
const TICK = '<svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CROSS = '<svg viewBox="0 0 16 16"><path d="M4.5 4.5l7 7m0-7l-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const HALF = '<svg viewBox="0 0 16 16"><path d="M4 8h8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
const kdLine = (text, cls = '') => h('p', { class: `kd-note ${cls}` }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, text));

/** A score in a ring, with a notch at the target: the same reading as the sandbox and the weekly challenge. */
export function scoreRing(pct, { target = null, pass = false, label = `${pct}%`, size = 'md' } = {}) {
  const R = 26, C = 2 * Math.PI * R, p = Math.max(0, Math.min(100, pct));
  const notch = target == null ? '' : (() => { const a = (target / 100) * 2 * Math.PI - Math.PI / 2; const x1 = 32 + (R - 4.5) * Math.cos(a), y1 = 32 + (R - 4.5) * Math.sin(a), x2 = 32 + (R + 4.5) * Math.cos(a), y2 = 32 + (R + 4.5) * Math.sin(a);
    return `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="#2B2118" stroke-width="2.4" stroke-linecap="round"/>`; })();
  return h('div', { class: `ring-w ${size}`, role: 'img', 'aria-label': target == null ? label : `${label}, target ${target}%` },
    svg(`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${R}" fill="none" stroke="#F1E6D8" stroke-width="7"/><circle class="ring-arc" cx="32" cy="32" r="${R}" fill="none" stroke="${pass ? '#6E9E3A' : '#E8913F'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * p) / 100} ${C}" transform="rotate(-90 32 32)"/>${notch}</svg>`),
    h('b', { class: pass ? 'is-pass' : '' }, label));
}

// ------------------------------------------------------------------ mixed-format check
/** items: public items from the server. opts: { url, itemKey, onResult, title } */
export function checkForm(items, { url, itemKey, onResult, submitLabel = 'Check my answers', certainty = true } = {}) {
  const state = items.map((x) => ({ id: x.id, k: x.k, v: x.t === 'multi' ? [] : x.t === 'order' ? [...x.steps] : x.t === 'match' ? x.lefts.map(() => '') : null, c: null }));
  const box = h('form', { class: 'quiz qz', novalidate: true });
  // A course test draws a new set of questions each time the page opens: say so, and warn before leaving with answers
  // in progress.
  const isTest = /\/modules\/[^/]+\/attempt$/.test(url || '');
  let dirty = false, sent = false;
  const guard = (e) => { if (dirty && !sent && box.isConnected) { e.preventDefault(); e.returnValue = ''; } else if (!box.isConnected) window.removeEventListener('beforeunload', guard); };
  if (isTest) { box.addEventListener('change', () => { dirty = true; }); box.addEventListener('click', (e) => { if (e.target.closest('.ord-btns')) dirty = true; }); window.addEventListener('beforeunload', guard); }
  const missing = (x, st) => {
    if (x.t === 'mcq' && st.v == null) return 'Pick an answer here.';
    if (x.t === 'mcq' && certainty && st.c == null) return 'Now say how sure you are.';
    if (x.t === 'multi' && !st.v.length) return 'Pick at least one.';
    if (x.t === 'match' && st.v.some((v) => !v)) return 'Match every line.';
    return null;
  };
  const sets = [];
  const fill = h('i');
  const count = h('span');
  const prog = h('div', { class: 'qz-prog', 'aria-live': 'polite' }, h('span', { class: 'qz-track', 'aria-hidden': 'true' }, fill), count);
  const update = () => {
    const n = items.filter((x, i) => !missing(x, state[i])).length;
    fill.style.width = `${(n / items.length) * 100}%`;
    count.textContent = n === items.length ? 'All answered' : `${n} of ${items.length} answered`;
    prog.classList.toggle('is-full', n === items.length);
    sets.forEach((f, i) => { const m = missing(items[i], state[i]); f.classList.toggle('is-answered', !m); if (!m) { f.classList.remove('qz-need'); f.querySelector('.qz-need-msg')?.remove(); } });
  };
  const renderItem = (x, i) => {
    const st = state[i];
    const rule = { mcq: null, multi: x.pick ? `Pick ${x.pick}: a wrong pick cancels a right one.` : 'Pick all that fit: a wrong pick cancels a right one.', match: 'Match each one.', order: 'Put them in order, first at the top.' }[x.t];
    const opt = (type, name, text, onChange) => h('label', { class: `qz-opt ${type}` }, h('input', { type, name, on: { change: (e) => { onChange(e); update(); } } }), h('span', { class: 'qz-mark', 'aria-hidden': 'true' }, svg(TICK)), h('span', { class: 'qz-t' }, text));
    let body;
    if (x.t === 'mcq') body = h('div', { class: 'qz-opts' }, x.o.map((o, oi) => opt('radio', `q${i}`, o, () => { st.v = oi; })));
    else if (x.t === 'multi') body = h('div', { class: 'qz-opts' }, x.o.map((o, oi) => opt('checkbox', `q${i}`, o, (e) => { st.v = e.target.checked ? [...st.v, oi] : st.v.filter((z) => z !== oi); })));
    else if (x.t === 'match') body = h('div', { class: 'qz-match' }, x.lefts.map((l, li) => h('label', { class: 'qz-mrow' }, h('span', null, l), h('select', { 'aria-label': l, on: { change: (e) => { st.v[li] = e.target.value; update(); } } }, h('option', { value: '' }, 'Choose…'), x.rights.map((r) => h('option', { value: r }, r))))));
    else if (x.t === 'order') {
      const list = h('ol', { class: 'qz-order' });
      const draw = () => list.replaceChildren(...st.v.map((step, si) => h('li', null, h('span', { class: 'qz-on' }, si + 1), h('span', { class: 'qz-t' }, step), h('span', { class: 'ord-btns' },
        h('button', { type: 'button', class: 'qz-mv', 'aria-label': `Move "${step}" up`, disabled: si === 0, on: { click: () => { [st.v[si - 1], st.v[si]] = [st.v[si], st.v[si - 1]]; draw(); } } }, '↑'),
        h('button', { type: 'button', class: 'qz-mv', 'aria-label': `Move "${step}" down`, disabled: si === st.v.length - 1, on: { click: () => { [st.v[si + 1], st.v[si]] = [st.v[si], st.v[si + 1]]; draw(); } } }, '↓')))));
      draw(); body = list;
    }
    const sure = x.t === 'mcq' && certainty ? h('div', { class: 'qz-sure', role: 'radiogroup', 'aria-label': 'How sure are you?' }, h('span', { class: 'qz-sure-l' }, 'How sure are you?'),
      h('span', { class: 'qz-seg' }, CERT.map(([c, l]) => h('label', null, h('input', { type: 'radio', name: `c${i}`, on: { change: () => { st.c = c; update(); } } }), h('span', null, h('i', { class: `qz-bars b${c}`, 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), l))))) : null;
    const f = h('fieldset', { class: 'qz-q' }, h('legend', null, h('span', { class: 'qz-n', 'aria-hidden': 'true' }, i + 1), h('span', { class: 'qz-qt' }, x.q)), rule ? h('p', { class: 'qz-rule' }, rule) : null, body, sure);
    sets.push(f); return f;
  };
  box.append(isTest ? kdLine('Answer in one go: leaving or reloading the page gives you a new set of questions.', 'qz-intro') : '', prog, ...items.map(renderItem),
    h('div', { class: 'qz-end' },
      certainty && items.some((x) => x.t === 'mcq') ? kdLine('Be honest about how sure you are: a certain wrong answer costs more than a guess, and lucky guesses only count half.') : '',
      h('button', { class: 'btn primary qz-send', type: 'submit' }, submitLabel)));
  update();
  box.addEventListener('submit', async (e) => {
    e.preventDefault();
    // The first question still open gets a word, in place: no error banner.
    for (const [i, x] of items.entries()) {
      const m = missing(x, state[i]); if (!m) continue;
      const f = sets[i]; f.classList.remove('qz-need'); void f.offsetWidth; f.classList.add('qz-need');
      f.querySelector('.qz-need-msg')?.remove(); f.append(h('p', { class: 'qz-need-msg', role: 'alert' }, m));
      f.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    sent = true;
    const btn = box.querySelector('.qz-send'); btn.disabled = true;
    try {
      const res = await api('POST', url, { answers: state.map((s) => ({ id: s.id, k: s.k, v: s.v, c: s.c ?? 2 })), item_key: itemKey || null });
      if (res && typeof res.passed === 'boolean') cheer(res.passed ? 'pass' : 'below');
      onResult(res, items);
    } catch (err) { sent = false; btn.disabled = false; toast(err.message, true); }
  });
  return box;
}

export function resultView(r, items, { pass = 0.8, baseline = false, onRetry, footer } = {}) {
  const acc = pctOf(r.correct, r.total); const passed = baseline || r.passed; const tgt = Math.round(pass * 100);
  const certMsg = r.cbm == null ? null : r.cbm >= 2 ? 'You knew what you knew: your certainty matched your answers.' : r.cbm >= 0.5 ? 'Look again at the answers you were unsure of.' : 'Your certainty didn\'t match your answers: look at the ones you were sure of.';
  const say = baseline ? (r.counts === false ? 'A practice round. Your baseline stays as it was.' : 'Thank you! Your Program now aims at the right gaps.')
    : passed ? (acc >= 95 ? 'Flawless! Right on the money.' : `Above the ${tgt}% mark. Paw-some!`)
      : `${tgt - acc} point${tgt - acc === 1 ? '' : 's'} short of ${tgt}%. Read the answers, then try a new set.`;
  const title = baseline ? (r.counts === false ? 'Practice round' : 'Baseline recorded') : passed ? 'Passed' : 'Not yet';
  const sub = r.counts === false && r.record ? `Practice round: your first-attempt score stays ${pctOf(r.record.correct, r.record.total)}%.` : r.counts && !baseline ? 'Your first-attempt score, the one that counts. Retakes are practice and don\'t change it.' : null;
  const ansText = (res) => {
    if (res.t === 'mcq') return h('p', { class: 'qr-ans' }, h('span', null, 'Answer: '), h('b', null, res.correct.o[res.correct.a]));
    if (res.t === 'multi') return h('p', { class: 'qr-ans' }, h('span', null, 'All that fit: '), h('b', null, res.correct.a.map((i) => res.correct.o[i]).join(', ')));
    if (res.t === 'match') return h('ul', { class: 'qr-list' }, res.correct.pairs.map((p) => h('li', null, `${p[0]}: `, h('b', null, p[1]))));
    if (res.t === 'order') return h('ol', { class: 'qr-list' }, res.correct.steps.map((s) => h('li', null, s)));
    return null;
  };
  const state = (res) => (res.score >= 0.999 ? 'ok' : res.score > 0 ? 'part' : 'no');
  return h('div', { class: 'qr' },
    h('div', { class: `qr-hero ${passed ? 'pass' : 'fail'}` },
      baseline ? scoreRing(acc, { pass: true, size: 'lg' }) : scoreRing(acc, { target: tgt, pass: passed, size: 'lg' }),
      h('div', { class: 'qr-hero-t' }, h('h3', null, title), kdLine(say), sub ? h('p', { class: 'qr-sub' }, sub) : null, certMsg && !baseline ? h('p', { class: 'qr-sub' }, certMsg) : null,
        r.confidentWrong ? h('p', { class: 'qr-cw' }, `${r.confidentWrong} answer${r.confidentWrong > 1 ? 's' : ''} you were certain of ${r.confidentWrong > 1 ? 'were' : 'was'} wrong: marked below.`) : null)),
    h('h4', { class: 'qr-h' }, `Your answers, ${r.results.filter((x) => x.score >= 0.999).length} of ${r.results.length} right`),
    h('ol', { class: 'qr-items' }, r.results.map((res, i) => h('li', { class: `qr-a ${state(res)}` },
      h('span', { class: 'qr-ic', 'aria-label': { ok: 'Right', part: 'Partly right', no: 'Wrong' }[state(res)] }, svg({ ok: TICK, part: HALF, no: CROSS }[state(res)])),
      h('div', null, h('p', { class: 'qr-q' }, `${i + 1}. ${res.q}`), ansText(res),
        res.score > 0 && res.score < 0.999 ? h('p', { class: 'qr-meta' }, `Partly right: ${Math.round(res.score * 100)}% of the points.`) : null,
        res.confidentWrong ? h('p', { class: 'qr-meta cw' }, 'You were certain of this one.') : res.conf ? h('p', { class: 'qr-meta' }, `You said: ${CERT.find((c) => c[0] === res.conf)[1].toLowerCase()}.`) : null,
        res.why ? h('p', { class: 'qr-why' }, res.why) : null)))),
    footer || onRetry ? h('div', { class: 'qr-foot' }, onRetry ? h('button', { class: 'btn', on: { click: onRetry } }, 'Practice with a new set of questions') : null, footer || h('a', { class: 'btn', href: '#training' }, 'Back to my Program')) : null);
}

// ------------------------------------------------------------------ decision walkthrough
/** "Maya, internal events lead at a client (fictional): "quote"" becomes a person and a speech bubble. */
function sceneOf(intro) {
  const m = /^([^,:]+), ([^:]+?)(?: \(fictional\))?: "([\s\S]+)"$/.exec(String(intro || '').trim());
  if (!m) return h('p', { class: 'wt-scene-q' }, intro);
  return h('div', { class: 'wt-scene' }, h('div', { class: 'st-person' }, h('span', { class: 'st-av', 'aria-hidden': 'true' }, m[1][0]), h('span', null, h('b', null, m[1]), h('small', null, m[2].replace(/ \(fictional\)$/, '')))),
    h('blockquote', { class: 'wt-bubble' }, `“${m[3]}”`));
}
export function walkthroughCard(moduleKey, w, { done, onEnd } = {}) {
  const box = h('div', { class: 'wt' });
  const path = [], keys = [];
  const n = w.steps;
  const dots = (doneList, at) => h('ol', { class: 'wt-dots', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('li', { class: i < doneList.length ? `q${doneList[i].quality}` : i === at ? 'on' : '' })));
  const start = async () => {
    path.length = 0; keys.length = 0;
    // A fresh shuffle for every play: the first step comes from the server again.
    let first = w.first;
    try { const fresh = await api('GET', `/api/me/modules/${moduleKey}/walk`); if (fresh?.first) first = fresh.first; } catch { /* keep the one we have */ }
    ask({ next: first, done: [] });
  };
  const VERDICT = { 2: 'The best call.', 1: 'It works, but there is a better one.', 0: 'Not this one.' };
  const ask = (r) => {
    const at = r.done.length;
    box.replaceChildren(h('div', { class: 'wt-top' }, dots(r.done, at), h('span', { class: 'wt-count' }, `Decision ${at + 1} of ${n}`)),
      at === 0 ? sceneOf(w.intro) : null,
      h('p', { class: 'wt-q' }, r.next.text),
      h('div', { class: 'wt-choices' }, r.next.choices.map((c, ci) => h('button', { class: 'wt-choice', type: 'button', on: { click: async (e) => {
        box.querySelectorAll('.wt-choice').forEach((b) => { b.disabled = true; }); e.currentTarget.classList.add('is-picked');
        path.push(ci); keys.push(r.next.k);
        try { const res = await api('POST', `/api/me/modules/${moduleKey}/walk`, { path, keys }); feedback(res, ci); if (res.end) onEnd?.(); }
        catch (err) { path.pop(); keys.pop(); toast(err.message, true); box.querySelectorAll('.wt-choice').forEach((b) => { b.disabled = false; }); }
      } } }, h('span', { class: 'wt-l', 'aria-hidden': 'true' }, 'ABCD'[ci]), h('span', null, c)))));
  };
  const feedback = (res, picked) => {
    const d = res.done[res.done.length - 1];
    const choices = box.querySelectorAll('.wt-choice');
    choices.forEach((b, i) => { b.classList.toggle('is-picked', i === picked); b.classList.add(`after-q${d.quality}`); });
    const fb = h('div', { class: `wt-fb q${d.quality}`, role: 'status' },
      h('span', { class: 'qr-ic', 'aria-hidden': 'true' }, svg({ 2: TICK, 1: HALF, 0: CROSS }[d.quality])),
      h('div', null, h('b', null, VERDICT[d.quality]), h('p', null, d.fb), d.best ? h('p', { class: 'wt-best' }, h('span', null, 'The best call: '), d.best) : null),
      h('button', { class: 'btn primary', type: 'button', on: { click: () => (res.end ? end(res) : ask(res)) } }, res.end ? 'See how you did' : 'Next decision'));
    box.querySelector('.wt-dots')?.replaceWith(dots(res.done, -1));
    box.append(fb); fb.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    fb.querySelector('button').focus({ preventScroll: true });
  };
  const end = (r) => {
    const p = Math.round((r.score / r.max) * 100), ok = p >= 75;
    const best = r.done.filter((d) => d.quality === 2).length;
    box.replaceChildren(h('div', { class: `qr-hero ${ok ? 'pass' : 'fail'}` }, scoreRing(p, { pass: ok, label: `${r.score}/${r.max}`, size: 'lg' }),
      h('div', { class: 'qr-hero-t' }, h('h3', null, best === n ? 'Every call was the best one' : `${best} of ${n} best calls`),
        r.counts === false && r.record ? h('p', { class: 'qr-sub' }, `Practice round: your recorded result stays ${r.record.correct}/${r.record.total}.`) : r.counts ? h('p', { class: 'qr-sub' }, 'This is your recorded result. Play again any time to practice.') : null,
        kdLine(best === n ? 'You handled that client like a pro!' : 'Look at the calls below where a better one existed. Then play it again.'))),
      h('ol', { class: 'qr-items' }, r.done.map((d, i) => h('li', { class: `qr-a ${['no', 'part', 'ok'][d.quality]}` }, h('span', { class: 'qr-ic', 'aria-hidden': 'true' }, svg({ 2: TICK, 1: HALF, 0: CROSS }[d.quality])),
        h('div', null, h('p', { class: 'qr-q' }, `${i + 1}. ${d.step}`), h('p', { class: 'qr-ans' }, h('span', null, 'You: '), h('b', null, d.chose)), d.best ? h('p', { class: 'qr-ans' }, h('span', null, 'Best call: '), d.best) : null, h('p', { class: 'qr-why' }, d.fb))))),
      h('div', { class: 'qr-foot' }, h('button', { class: 'btn', on: { click: start } }, 'Play it again')));
  };
  box.append(sceneOf(w.intro), h('div', { class: 'wt-start' }, dots([], -1), h('span', null, `${n} decisions with this client, from the first call to after the meeting. You get feedback after each one.`)),
    h('button', { class: 'btn primary', on: { click: start } }, done ? 'Play again' : 'Start'));
  return box;
}

// ------------------------------------------------------------------ explain it (record or write)
function pickMime() {
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']) if (window.MediaRecorder?.isTypeSupported?.(m)) return m;
  return '';
}
const toBase64 = (blob) => new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = ko; fr.readAsDataURL(blob); });

const RATING = { solid: ['Solid', 'You covered what matters. Nicely done!'], developing: ['Developing', 'A good start. Add the points you missed below.'], gap: ['Gap', 'Some key points are missing. Look at them below, then try again.'] };
function resultBox(s, rubric) {
  const auto = s.auto || {};
  const reviewed = s.status === 'reviewed';
  const rt = !reviewed && RATING[auto.rating];
  const meter = (v) => h('span', { class: 'ex-meter', 'aria-label': `${v} out of 3` }, [1, 2, 3].map((i) => h('i', { class: i <= v ? 'on' : '' })));
  return h('div', { class: 'ex-res' },
    h('div', { class: `ex-res-top ${auto.rating || ''}` }, h('span', { class: 'ex-res-who' }, reviewed ? 'Your KUDO Trainer\'s review' : 'Automatic review'), rt ? h('b', { class: 'ex-rating' }, h('i', { 'aria-hidden': 'true' }), rt[0]) : null),
    rt ? kdLine(rt[1]) : null,
    s.review_comment ? h('p', { class: 'ex-comment' }, s.review_comment) : null,
    auto.points && !reviewed ? h('ul', { class: 'ex-pts' }, auto.points.map((p) => h('li', { class: p.covered ? 'ok' : 'no' }, h('span', { class: 'qr-ic', 'aria-label': p.covered ? 'Covered' : 'Missed' }, svg(p.covered ? TICK : CROSS)), h('span', null, p.point)))) : null,
    s.rubric ? h('div', { class: 'ex-rub' }, rubric.filter((c) => s.rubric[c.key] != null && !(s.kind === 'practice' && c.key === 'clear')).map((c) => { const fbOnly = !reviewed && (auto.feedbackOnly || []).includes(c.key);
      return h('div', { class: `ex-rub-row ${fbOnly ? 'tip' : ''}` }, h('span', null, c.label, fbOnly ? h('small', null, 'a tip, it doesn\'t count') : null), meter(s.rubric[c.key])); })) : null,
    s.counts === false ? h('p', { class: 'qr-sub' }, 'Practice attempt: your recorded result is your first submission.') : s.counts ? h('p', { class: 'qr-sub' }, s.kind === 'practice' ? 'Your first submission: this is your recorded result. Try again any time to practice.' : `Your first submission: this is your recorded result${reviewed ? ', with your KUDO Trainer\'s score' : '. If your KUDO Trainer reviews it, their score replaces this one'}. Try again any time to practice.`) : null,
    auto.missed?.length && !reviewed ? h('details', { class: 'ex-more' }, h('summary', null, 'Where the missed points are in the course'), auto.missed.map((x) => h('p', null, h('b', null, `${x.point}: `), x.lesson))) : null,
    s.transcript ? h('details', { class: 'ex-more' }, h('summary', null, 'What was heard'), h('div', { class: 'pre' }, s.transcript), h('p', { class: 'qr-why' }, 'Transcript wrong because of the microphone or noise? Ask your KUDO Trainer to listen.')) : null,
    s.status === 'auto' && (s.human_requested || s.needs_human) ? h('p', { class: 'qr-why' }, s.human_requested ? 'You asked your KUDO Trainer to look at it.' : 'Your KUDO Trainer will also look at this one.') : null,
    s.auto?.error ? h('p', { class: 'qr-why' }, s.auto.error) : null);
}

export function explainCard(moduleKey, ex, submissions, rubric, { onDone, kind = 'explain', type = 'speak' } = {}) {
  if (type === 'recall') return recallCard(moduleKey, ex, submissions, rubric, { onDone });
  const box = h('div', { class: 'ex' });
  const resultArea = h('div', { class: 'ex-out' });
  const showResult = (s) => {
    const ask = s.status === 'auto' && !s.human_requested ? h('button', { class: 'btn sm', on: { click: async () => { await api('POST', `/api/me/explain/${s.id}/ask-jack`); toast('Your KUDO Trainer will listen to it'); s.human_requested = true; s.needs_human = true; showResult(s); } } }, s.kind === 'practice' || !s.transcript ? 'Ask your KUDO Trainer to look at it' : 'Ask your KUDO Trainer to listen') : null;
    resultArea.replaceChildren(...[resultBox(s, rubric), ask].filter(Boolean));
  };
  const poll = async (id, tries = 0) => {
    try {
      const s = await api('GET', `/api/me/explain/result/${id}`);
      if (s.status === 'processing' && tries < 60) { resultArea.replaceChildren(h('div', { class: 'ex-wait' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, 'KUDOG is listening to your explanation'), h('i', { class: 'ex-dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('small', null, 'Up to a minute.'))); setTimeout(() => poll(id, tries + 1), 3000); return; }
      showResult(s); if (s.status !== 'processing') onDone?.({ silent: true });
    } catch (e) { resultArea.replaceChildren(h('p', { class: 'qr-why' }, e.message)); }
  };
  const last = submissions[0];
  // Sent and waiting for a person: say so, and keep what was sent visible.
  const waiting = (when, sent) => [kdLine(`Sent ${when}. Your KUDO Trainer reviews it: the feedback will appear here.`), sent ? h('blockquote', { class: 'ex-sent' }, sent) : null].filter(Boolean);
  if (last) { if (last.status === 'processing') poll(last.id); else if (last.status === 'submitted') resultArea.append(...waiting(fmtDate(last.created_at), last.text_answer || (last.has_audio ? 'Your recording' : ''))); else showResult(last); }

  let rec = null, chunks = [], blob = null, startedAt = 0, timer = null, secs = 0;
  const MAX = 180, RR = 44, CC = 2 * Math.PI * RR;
  const arc = svg(`<svg viewBox="0 0 100 100" class="ex-arc" aria-hidden="true"><circle cx="50" cy="50" r="${RR}" fill="none" stroke="#F1E6D8" stroke-width="5"/><circle class="ex-arc-on" cx="50" cy="50" r="${RR}" fill="none" stroke="#E8913F" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 ${CC}" transform="rotate(-90 50 50)"/></svg>`);
  const time = h('span', { class: 'ex-time' }, '0:00');
  const status = h('span', { class: 'ex-status' }, 'Tap to start, up to 3 minutes');
  const player = h('audio', { controls: true, hidden: true });
  const MIC = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const STOP = '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor"/></svg>';
  const recBtn = h('button', { class: 'ex-mic', type: 'button', 'aria-label': 'Start recording' }, arc, h('span', { class: 'ex-mic-ic' }, svg(MIC)));
  const text = h('textarea', { rows: type === 'speak' ? 6 : 9, 'aria-label': type === 'write' ? 'Your written answer' : 'Your answer', placeholder: type === 'write' ? 'Write it here, as you would send it.' : type === 'steps' ? 'Describe what you did, step by step, in order.' : 'Write it as you would say it to the client.' });
  const send = h('button', { class: 'btn primary ex-send', type: 'button' }, 'Send for review');
  const fmt = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  const stop = () => { if (rec && rec.state !== 'inactive') rec.stop(); clearInterval(timer); };
  recBtn.addEventListener('click', async () => {
    if (rec && rec.state === 'recording') return stop();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { status.textContent = 'Recording doesn\'t work in this browser: write it instead.'; return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime(); chunks = [];
      rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); secs = (Date.now() - startedAt) / 1000; blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); player.src = URL.createObjectURL(blob); player.hidden = false;
        recBtn.classList.remove('is-rec'); recBtn.classList.add('is-done'); recBtn.querySelector('.ex-mic-ic').replaceChildren(svg(MIC)); recBtn.setAttribute('aria-label', 'Record again'); status.textContent = `Recorded ${fmt(secs)}. Listen back, then send it, or tap to record again.`; };
      rec.start(); startedAt = Date.now(); recBtn.classList.add('is-rec'); recBtn.classList.remove('is-done'); recBtn.querySelector('.ex-mic-ic').replaceChildren(svg(STOP)); recBtn.setAttribute('aria-label', 'Stop recording'); status.textContent = 'Recording. Tap to stop.';
      const on = arc.querySelector('.ex-arc-on');
      timer = setInterval(() => { const x = (Date.now() - startedAt) / 1000; time.textContent = fmt(x); on.setAttribute('stroke-dasharray', `${(Math.min(x, MAX) / MAX) * CC} ${CC}`); if (x >= MAX) stop(); }, 250);
    } catch { status.textContent = 'The microphone is blocked: allow it in the browser, or write it instead.'; }
  });
  send.addEventListener('click', async () => {
    if (rec && rec.state === 'recording') { status.textContent = 'Stop the recording first, then send it.'; return; }
    if (!blob && !text.value.trim()) { status.textContent = mode === 'say' ? 'Record it first, then send it.' : ''; if (mode !== 'say') text.focus(); return; }
    try {
      const body = { text: text.value.trim() || null, kind };
      if (blob) { body.audio = await toBase64(blob); body.mime = blob.type; body.seconds = secs; }
      send.disabled = true;
      const r = await api('POST', `/api/me/explain/${moduleKey}`, body);
      const sentText = body.text || (body.audio ? 'Your recording' : '');
      blob = null; player.hidden = true; text.value = ''; time.textContent = '0:00'; recBtn.classList.remove('is-done'); status.textContent = 'Tap to start, up to 3 minutes'; arc.querySelector('.ex-arc-on').setAttribute('stroke-dasharray', `0 ${CC}`);
      if (r.status === 'processing') poll(r.id); else { resultArea.replaceChildren(...waiting('just now', sentText)); onDone?.({ silent: true }); }
      resultArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) { toast(e.message, true); } finally { send.disabled = false; }
  });
  // Say it or write it: one at a time, the client's prompt above both.
  let mode = type === 'speak' ? 'say' : 'write';
  const sayPane = h('div', { class: 'ex-say' }, recBtn, h('div', { class: 'ex-say-t' }, time, status), player);
  const writePane = h('div', { class: 'ex-write' }, text);
  const tabs = h('div', { class: 'st-switch ex-switch', role: 'tablist' }, [['say', 'Say it'], ['write', 'Write it']].map(([k, l]) => h('button', { type: 'button', role: 'tab', 'data-k': k, on: { click: () => setMode(k) } }, l)));
  const setMode = (k) => { mode = k; sayPane.hidden = k !== 'say'; writePane.hidden = k !== 'write'; tabs.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.dataset.k === k); b.setAttribute('aria-selected', String(b.dataset.k === k)); }); };
  setMode(mode);
  const intro = { speak: kind === 'explain' ? 'Your turn. Explain the idea so the client understands it and feels confident: what it is, why it fits, what it means for them. No click paths.' : 'Your turn. Say it the way you would on the call.', write: 'Your turn. Write it the way you would really send it.', steps: 'Do it in a test account first, then describe exactly what you did.' }[type];
  box.append(kdLine(intro), h('blockquote', { class: 'explain-prompt' }, ex.prompt), tabs, sayPane, writePane, h('div', { class: 'ex-foot' }, send,
    h('p', { class: 'qr-why' }, `${kind === 'explain' ? 'Reviewed on the key ideas, whether the client would be clear and confident, and when you said to hand over' : 'Reviewed on the key points and when you said to hand over'}: usually automatically within a minute. ${submissions.length ? 'Your first submission is your recorded result; new ones are practice.' : 'Your first submission is the result we keep, so take your time.'}`)), resultArea);
  return box;
}

// ------------------------------------------------------------------ rating scales (course feedback and the survey)
function scale(name, { from = 1, to = 5, low = 'Not at all', high = 'Completely', onPick } = {}) {
  return h('div', { class: `rs ${to - from > 5 ? 'wide' : ''}`, role: 'radiogroup' },
    h('div', { class: 'rs-row' }, Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => h('label', null, h('input', { type: 'radio', name, on: { change: () => onPick(n) } }), h('span', null, n)))),
    h('div', { class: 'rs-ends', 'aria-hidden': 'true' }, h('span', null, low), h('span', null, high)));
}

// ------------------------------------------------------------------ feedback after a module
export function feedbackCard(moduleKey, { onDone } = {}) {
  const v = { clear: null, relevant: null, confidence: null };
  const row = (k, label) => h('div', { class: 'rs-q' }, h('p', null, label), scale(`fb-${k}`, { onPick: (n) => { v[k] = n; } }));
  const comment = h('textarea', { rows: 2, placeholder: 'One thing that would make this course better (optional)' });
  const box = h('div', { class: 'card fb-card' }, h('h2', null, 'How was this course?'), kdLine('Twenty seconds, and it makes the Academy better. Your KUDO Trainer sees the answers without names.'),
    row('clear', 'It was clear'), row('relevant', 'It fits what my clients ask'), row('confidence', 'I could do this with a client now'), comment,
    h('button', { class: 'btn primary', style: 'margin-top:12px', on: { click: async () => {
      try { await api('POST', `/api/me/modules/${moduleKey}/feedback`, { ...v, comment: comment.value.trim() || null }); box.replaceChildren(kdLine('Thank you! Noted, and passed on.')); onDone?.(); } catch (e) { toast(e.message, true); }
    } } }, 'Send'));
  return box;
}


// ------------------------------------------------------------------ the podium: the week's top three, always on show
/** This week's live standing, top three: three columns of light between two metal discs (gold, silver, bronze),
 *  the name floating in the light while the week is open. Warm stage, KUDO orange light, places engraved in the metal. */
// ---- This week's live standing: the rendered podium (public/hall/podium.webp, made in Canva on 5 Dec 2026 in the style of the
// Hall of Fame kennel: honey-wood crates with red trim and brass studs, gold bone tags 1-2-3, grass and daisies), each of this
// week's top three floating just above their stand, bobbing gently. Stand tops measured on the render, in percent.
const STANDS = { 1: { x: 50.4, top: 37.6 }, 2: { x: 19.6, top: 50.1 }, 3: { x: 79.1, top: 57.8 } };
export function podiumViz(rows = []) {
  // Each of the top three floats above their crate as a large round photo (initials when there is none) in the
  // stand's metal, with their name under it.
  const ini = (n) => n.replace(/\(.*\)/, '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const who = (rank) => {
    const c = STANDS[rank], x = rows.find((y) => y.rank === rank);
    if (!x) return h('div', { class: `pz-who r${rank} free`, style: `left:${c.x}%;top:${c.top}%` }, h('em', null, 'Free spot'));
    // Each winner's photo is the visual: large, with a thin white edge, a fine line in the place's metal (gold, silver,
    // bronze) and a light glow of the same colour. The name sits under it. Scores and times are in the table below.
    return h('div', { class: `pz-who pz-face r${rank} ${x.you ? 'is-you' : ''}`, style: `left:${c.x}%;top:${c.top}%;animation-delay:${rank * 0.6}s`, title: `${x.name}: ${Math.round(x.correct)}/${x.total}, ${clock(x.seconds)}` },
      h('span', { class: 'pz-glow', 'aria-hidden': 'true' },
        h('span', { class: `pz-av ${PHOTOS.map[x.uid] ? 'has-photo' : ''}` }, ini(x.name), PHOTOS.map[x.uid] ? h('img', { src: `/api/photos/${x.uid}?v=${PHOTOS.map[x.uid]}`, alt: '', loading: 'lazy' }) : null)),
      h('b', { class: 'pz-n' }, x.name),
      x.you ? h('span', { class: 'pz-you' }, 'You!') : null);
  };
  const label = `This week's top three, live: ${[1, 2, 3].map((r) => { const x = rows.find((y) => y.rank === r); return `${ord(r)}, ${x ? `${x.name}, ${Math.round(x.correct)} of ${x.total}` : 'free'}`; }).join('; ')}`;
  return h('div', { class: 'pz pz-stage', role: 'img', 'aria-label': label },
    h('img', { class: 'pz-img', src: '/hall/podium.webp?v=4', alt: '' }), who(2), who(1), who(3));
}
// A small medal for the list: the gold bone medal of the Hall of Fame, in gold, silver or bronze, its place engraved.
const rankMedal = (r) => h('span', { class: `wc-pl ro p${r}`, 'aria-label': ord(r) }, h('img', { src: '/hall/medal-tag.webp', alt: '' }), h('b', null, String(r)));

// ------------------------------------------------------------------ weekly challenge (My courses)
/** A line from KUDOG, in his handwriting, with his face. */
export function kudogNote(text) {
  return h('p', { class: 'kd-note' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, text));
}
// ------------------------------------------------------------------ My Weekly Challenge (its own page)
const ord = (n) => `${n}${(n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')}`;
const clock = (s) => (s == null ? '–' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
// A test account's name says so (only test accounts ever see other test accounts).
const who = (r) => (r.you ? `${r.name} (you)` : r.name);
const fig = (label, value, cls = '') => h('div', { class: `wc-fig ${cls}` }, h('span', null, label), h('b', null, value));

/** The live standing of the week: place, name, score, time; your row stands out. Refreshes itself while on screen. */
function standingCard(initial) {
  const card = h('section', { class: 'card wc-standing' });
  const draw = (st) => {
    const rows = st.rows || [];
    const medal = (r) => (r <= 3 ? rankMedal(r) : h('span', { class: 'wc-pl' }, String(r)));
    card.replaceChildren(...[
      h('h2', null, st.final ? 'This week\'s final results' : 'This week\'s standing'),
      h('p', { class: 'sub' }, 'Live until Sunday at 8:00 (Paris time), when the results are final and the top three get a card in My Collection. It updates every 30 seconds. Most correct answers first; the fastest time breaks a tie. Test accounts never appear.'),
      podiumViz(rows),
      // Everyone who took part, in ranking order.
      rows.length ? h('ol', { class: 'wc-table', 'aria-label': 'Standing this week' }, rows.map((r) => h('li', { class: r.you ? 'is-you' : '' },
        medal(r.rank), h('span', { class: 'wc-name' }, who(r)), h('span', { class: 'wc-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${r.total ? Math.round((r.correct / r.total) * 100) : 0}%` })), h('span', { class: 'wc-score' }, `${Math.round(r.correct)}/${r.total}`), h('span', { class: 'wc-time' }, clock(r.seconds)))))
        : kudogNote('Nobody has played yet this week. First paw on the board?'),

    ].filter(Boolean));
  };
  // Redrawn only when something changed, so the podium doesn't jump or reload its photos every 30 seconds.
  let lastKey = JSON.stringify(initial);
  draw(initial);
  const timer = setInterval(async () => {
    if (!card.isConnected) { clearInterval(timer); return; }
    try { const st = await api('GET', '/api/me/challenge/standing', undefined, { background: true }); const k = JSON.stringify(st); if (k !== lastKey) { lastKey = k; draw(st); } } catch { /* keep the last one */ }
  }, 30000);
  return card;
}

// Dates of the challenge, on Paris time (it opens on Monday and closes on Sunday at 8:00).
const pday = (iso) => new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));

/** The questions missed in the initial assessment, counted for the Quick Learns link. */
function missedCount(data) {
  if (!data) return 0;
  const live = data.rounds.filter((r) => r.kind === 'live' && data.scores.some((x) => x.round_id === r.id)).at(-1);
  return live ? data.questions.filter((x) => x.round_id === live.id && !x.correct).length : 0;
}

/** Hall of Fame: KUDOG's kennel. Every weekly champion gets a gold bone medal hung on its front, newest first; a
 *  blank bone waits for this week's name, and KUDOG peeks out of the door. */
// KUDOG's kennel, an original illustration in SVG (3/4 view): a garden island with grass, bushes and daisies, a plank
// kennel with a red standing-seam roof, a window, a hanging "Champions" sign under a bone, KUDOG in the arched door, his
// red bowl and a potted plant. The champions' gold bone medals hang on the wooden wall under it (warm.css).
// ---- Hall of Fame: KUDOG's kennel (rendered, public/hall/kennel.webp) with 12 brass hooks, one per week of a program:
// 3 on the front under "Champions" (the newest champion in the middle), 9 on the side wall. Each champion's gold bone
// medal (public/hall/medal-tag.webp) hangs on its hook with their initials engraved; hover or focus shows the medal
// up close with the full name. The newest one is also shown large, its name engraved, under the kennel.
// Hook points measured on the render (539 x 535), in percent.
// [x, y of the hook, medal width, extra hang length] in percent. Neighbours hang at different lengths so the medals
// can be big enough for a first name and initial without covering each other.
export const HALL_HOOKS_AT = [[35.2, 39.6, 14, 7], [25.6, 39.8, 12.5, 0], [45.0, 39.5, 12.5, 0],
  ...[48.8, 59.0, 69.0].flatMap((y) => [[70.0, y, 10.5, 0], [77.9, y, 10.5, 3.2], [85.0, y, 10.5, 0]])];
export const HALL_HOOKS = HALL_HOOKS_AT.length;
function hallStage(winners, { free = 0, mine = 0 } = {}) {
  const medal = (w, k) => {
    const [x, y, wd, drop] = HALL_HOOKS_AT[k];
    const [first, ...rest] = w.name.split(' ');
    return h('button', { type: 'button', class: `hm ${k === 0 ? 'newest' : ''} ${k > 2 ? 'side' : ''} ${w.you ? 'is-you' : ''}`, style: `left:${x}%;top:${y}%;width:${wd}%;--drop:${drop};animation-delay:${(k * 0.37).toFixed(2)}s;z-index:${drop ? 3 : 2}`, 'aria-label': `${w.label}, winner of ${w.when}` },
      drop ? h('i', { class: 'hm-cord', 'aria-hidden': 'true' }) : null,
      h('span', { class: 'hm-tag' }, h('img', { src: '/hall/medal-tag.webp', alt: '' }), h('span', { class: 'hm-name' }, h('b', { class: 'eng' }, first), rest.length ? h('b', { class: 'eng' }, rest.join(' ')) : null)),
      h('span', { class: 'hm-pop', role: 'tooltip' }, h('img', { src: '/hall/medal-tag.webp', alt: '' }), h('b', { class: 'eng' }, w.name)));
  };
  // KUDOG sits by his kennel, breathing. Click him and he says a short line in a speech bubble (he doesn't move).
  const lines = [
    'Your knowledge makes me so proud!',
    'KUDO to my humans!',
    free > 0 ? `${free === 1 ? 'Still one free spot' : `Still ${free} free spots`} on my kennel. One could be yours!` : 'Every spot is taken… for now!',
    'Every right answer is a treat for me. Woof!',
    'Champions get their name on my kennel. For good!',
    'Play this week, podium on Sunday!',
    'I keep the names of the best humans right here.',
    mine ? `Your name is on my kennel${mine > 1 ? ` ${mine} times` : ''}. Best human ever!` : 'One day your name hangs here. I can feel it!',
  ];
  // Kept in the page (hidden by a class) so screen readers announce each new line; the text lands on the next frame.
  const bubble = h('p', { class: 'hof-say is-off', role: 'status' });
  const hide = () => { bubble.classList.add('is-off'); bubble.textContent = ''; document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') hide(); };
  let last = -1, hideT = 0;
  const speak = () => {
    let i; do { i = Math.floor(Math.random() * lines.length); } while (lines.length > 1 && i === last);
    last = i; bubble.classList.remove('pop', 'is-off'); bubble.textContent = '';
    requestAnimationFrame(() => { bubble.textContent = lines[i]; void bubble.offsetWidth; bubble.classList.add('pop'); });
    document.addEventListener('keydown', onKey);
    clearTimeout(hideT); hideT = setTimeout(hide, 8000);
  };
  bubble.addEventListener('click', hide);
  const dog = kudogFilm({ label: 'KUDOG, keeper of the Hall of Fame. Select him to hear what he says.', cls: 'hof-dog', first: 'sit', onTap: speak });
  setTimeout(() => dog.start(), 0);
  // Every name fits on its bone tag: each line starts at the tag's size and shrinks until it fits, whatever the
  // name's length and the kennel's size (refitted when the kennel is resized).
  const stage = h('div', { class: 'hof-stage' }, h('img', { class: 'hof-img', src: '/hall/kennel.webp', alt: '' }), ...winners.slice(0, HALL_HOOKS).map(medal));
  const fit = () => stage.querySelectorAll('.hm-name').forEach((box) => {
    const rows = [...box.querySelectorAll('b')];
    rows.forEach((b) => { b.style.fontSize = ''; });
    const w = box.clientWidth; if (!w) return;
    let size = parseFloat(getComputedStyle(rows[0]).fontSize);
    while (size > 4 && rows.some((b) => b.scrollWidth > w + 0.5)) { size -= 0.25; rows.forEach((b) => { b.style.fontSize = `${size}px`; }); }
  });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => fit()).observe(stage);
  document.fonts?.ready.then(fit);
  return h('div', { class: 'hof-scene' }, stage, dog.el, bubble);
}
function champMedal(w) {
  return h('div', { class: 'hof-champ' },
    h('div', { class: 'hof-big' }, h('img', { src: '/hall/medal.webp', alt: '' }), h('b', { class: 'eng' }, w.name)),
    h('div', { class: 'hof-champ-t' }, h('span', null, 'Newest medal on the Hall of Fame'), h('b', null, w.label), h('span', null, `Winner of ${w.when}`)));
}

// A challenge week, named by the month it starts in, each month divided into 4 weeks counted from the 1st:
// days 1 to 7 are week 1, 8 to 14 week 2, 15 to 21 week 3, 22 to the end week 4 (the Monday the week starts on).
function monthWeek(week) {
  const d = new Date(`${week}T00:00:00Z`), n = Math.min(4, Math.ceil(d.getUTCDate() / 7));
  const month = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long' }).format(d);
  return `${month}'s ${['first', 'second', 'third', 'fourth'][n - 1]} week`;
}
function hallCard(hall = [], st = {}) {
  const winners = hall.map((w) => ({ week: w.week, ...(w.podium.find((r) => r.rank === 1) || {}) })).filter((w) => w.name)
    .map((w) => ({ ...w, label: w.name, when: monthWeek(w.week) }));
  const shown = winners.slice(0, HALL_HOOKS), earlier = winners.slice(shown.length);
  const mine = winners.filter((w) => w.you).length, free = Math.max(0, HALL_HOOKS - winners.length);
  const say = mine ? `Your name is on my kennel${mine > 1 ? ` ${mine} times` : ''}, for good. I'm so proud of you! Woof!`
    : !winners.length ? 'No champion yet. The very first name on my kennel could be yours.'
      : free > 0 ? `${free === 1 ? 'One free spot' : `${free} free spots`} on my kennel, waiting for a name. Will it be yours this Sunday?`
        : 'Every spot is taken… for now. Win this week and you take the place of honor!';
  return h('section', { class: 'card wc-hall' },
    h('h2', null, 'Hall of Fame'),
    h('p', { class: 'sub' }, 'Every weekly champion gets a gold bone medal hung on KUDOG\'s kennel, for good. Results are final on Sunday at 8:00 (Paris time).'),
    h('div', { class: 'hf-wrap' }, hallStage(shown, { free, mine })),
    shown[0] ? champMedal(shown[0]) : null,
    kudogNote(say),
    earlier.length ? h('details', { class: 'hf-earlier' }, h('summary', null, `Earlier champions (${earlier.length})`),
      h('ul', null, earlier.map((w) => h('li', { class: w.you ? 'is-you' : '' }, h('b', null, who(w)), h('span', null, w.when))))) : null);
}

/** A live countdown to a moment: days, hours, minutes and seconds in four boxes, with a label above. When it reaches
 *  zero the page reloads, so the challenge opens or closes by itself. */
function countdown(label, iso) {
  const end = new Date(iso).getTime();
  const box = (k) => h('span', { class: 'cd-u' }, h('b', { 'data-k': k }, '00'), h('small', null, k));
  const el = h('div', { class: 'cd', role: 'timer' }, h('span', { class: 'cd-l' }, label), h('div', { class: 'cd-row' }, box('days'), box('hours'), box('min'), box('sec')));
  const set = () => {
    let s = Math.max(0, Math.floor((end - Date.now()) / 1000));
    const v = { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), min: Math.floor((s % 3600) / 60), sec: s % 60 };
    for (const [k, n] of Object.entries(v)) { const b = el.querySelector(`[data-k="${k}"]`); if (b) b.textContent = String(n).padStart(2, '0'); }
    el.setAttribute('aria-label', `${label} ${v.days} days, ${v.hours} hours and ${v.min} minutes`);
    return s;
  };
  set();
  const iv = setInterval(() => { if (!el.isConnected) { clearInterval(iv); return; } if (set() === 0) { clearInterval(iv); setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 1500); } }, 1000);
  return el;
}

/** The weekly challenge page: this week's run (Quick Learns, start, timed questions, result), the live standing and
 *  the Hall of Fame. */
export async function challengeView() {
  const [c, data] = await Promise.all([api('GET', '/api/me/challenge'), api('GET', '/api/me').catch(() => null)]);
  let standing = standingCard(c.standing);
  const run = h('section', { class: 'card wc-run' });
  const place = (st) => (st?.place ? `${ord(st.place.rank)} of ${st.place.of}` : '–');
  const figs = (x) => h('div', { class: 'wc-figs' }, ...x);
  const replaceStanding = (st) => { const s2 = standingCard(st); standing.replaceWith(s2); standing = s2; };
  const next = pday(c.standing.nextOpensAt), closes = `${pday(c.standing.closesAt)}, at 8:00`;

  // Quick Learns: the questions missed in the initial assessment, a short reminder before the challenge.
  const missed = missedCount(data);
  const quickLearns = missed ? h('button', { type: 'button', class: 'kd-note kd-link', on: { click: () => modal('Quick Learns', h('div', { class: 'ql-body' }, questionsToReview(data)), { cls: 'wide ql-modal' }) } },
    h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, `Quick Learns: ${missed} question${missed > 1 ? 's' : ''} from your initial assessment to refresh before you start`)) : null;

  const congrats = (info) => {
    const r = info.run, st = info.standing || {}, rank = st.place?.rank ?? 1, of = st.place?.of ?? Math.max(1, (st.rows || []).length);
    kudogSays({ title: 'Congratulations!', mood: rank <= 3 ? 'excited' : 'happy',
      say: [rank === 1 ? 'Top of the board! Woof!' : rank <= 3 ? 'You\'re on the podium!' : 'Well played, good human!',
        `Your place can still change until ${closes} (Paris time), when the results are final. Come back on ${next} for the next challenge.`],
      body: h('div', { class: 'wc-figs wc-congrats' }, fig('Your score', `${Math.round(r.correct)} of ${r.total}`), fig('Your time', clock(r.seconds)), fig('Your place right now', `${ord(rank)} of ${of}`, 'hl')),
      actions: (close) => [h('button', { class: 'btn continue', on: { click: close } }, 'See the standing')] });
  };

  const showDone = (info, result = null) => {
    const r = info.run || { correct: result?.correct, total: result?.total, seconds: null };
    const top = info.standing?.place?.rank;
    const st0 = info.standing || c.standing;
    run.className = 'card wc-run wc-done';
    run.replaceChildren(h('h2', null, 'This week\'s challenge'),
      st0.final ? countdown('Next week\'s challenge starts in', st0.nextOpensAt) : countdown('Results are final in', st0.closesAt),
      kudogNote(info.standing?.final ? `Results are final! Next challenge on ${next}.` : top === 1 ? `Top of the board! Hold on to it until ${closes}.` : top && top <= 3 ? 'On the podium! Keep an eye on the board.' : `Done for this week, good human! Next one on ${next}.`),
      figs([fig('Your score', `${Math.round(r.correct)} of ${r.total}`), fig('Your time', clock(r.seconds)), fig(info.standing?.final ? 'Your final place' : 'Your place', place(info.standing), 'hl')]),
      ...(result ? [h('details', { class: 'wc-answers' }, h('summary', null, 'See your answers'), resultView({ ...result, passed: true, counts: false }, result.items, { baseline: true }))] : []));
  };
  const showRun = async () => {
    run.className = 'card wc-run';
    run.replaceChildren(h('div', { class: 'muted' }, 'Loading the questions…'));
    let s;
    try { s = await api('POST', '/api/me/challenge/start'); } catch (e) { run.replaceChildren(h('div', { class: 'err' }, e.message)); return; }
    // The clock runs on the server from the first time the questions were shown; this one only shows it.
    const t0 = Date.now() - Math.max(0, (new Date(s.now).getTime() - new Date(s.startedAt).getTime()));
    const tick = h('b', null, '0:00');
    const iv = setInterval(() => { if (!tick.isConnected) { clearInterval(iv); return; } tick.textContent = clock(Math.floor((Date.now() - t0) / 1000)); }, 500);
    run.replaceChildren(h('div', { class: 'wc-runhead' }, h('h2', null, 'This week\'s challenge'), h('div', { class: 'wc-clock', role: 'timer', 'aria-label': 'Time so far' }, h('span', null, 'Time'), tick)),
      checkForm(s.items, { url: '/api/me/challenge', certainty: false, submitLabel: 'Send my answers', onResult: (r, items) => {
        clearInterval(iv); showDone(r, { ...r, items }); replaceStanding(r.standing); const h2 = hallCard(r.hall, r.standing); hall.replaceWith(h2); hall = h2; congrats(r);
        cheer(r.standing?.place?.rank <= 3 ? 'pass' : 'step');
      } }));
  };

  if (c.doneThisWeek) showDone(c);
  else if (!c.open) {
    run.className = 'card wc-run wc-done';
    run.replaceChildren(h('h2', null, 'This week\'s challenge'), countdown('Next week\'s challenge starts in', c.standing.nextOpensAt),
      kudogNote(`This week's challenge is closed: the results are final. The next one opens on ${next}.`),
      quickLearns ? h('p', { class: 'wc-hint' }, 'Meanwhile, a few Quick Learns:') : null, quickLearns);
  } else {
    // One clear order: the title and the time left, what it is, three facts, then the button. KUDOG says one line.
    const players = c.standing?.rows?.length || 0;
    const fact = (v, t) => h('div', { class: 'wc2-fact' }, h('b', null, v), h('span', null, t));
    const ql = missed && !c.started ? h('button', { type: 'button', class: 'btn wc2-ql', on: { click: () => modal('Quick Learns', h('div', { class: 'ql-body' }, questionsToReview(data)), { cls: 'wide ql-modal' }) } },
      `Warm up first: ${missed} Quick Learn${missed > 1 ? 's' : ''}`) : null;
    run.replaceChildren(
      h('div', { class: 'wc2-head' }, h('h2', null, 'This week\'s challenge'), countdown('Closes in', c.standing.closesAt)),
      kudogNote(c.started ? 'You started this one: your clock is still running!' : 'Same questions for everyone. Ready, steady, woof!'),
      h('div', { class: 'wc2-facts' },
        fact(String(c.n), c.league === 'everyone' ? 'questions on KUDO essentials' : 'questions, one per course'),
        fact(c.weeksSoFar ? `${c.weeksActive} of ${c.weeksSoFar}` : String(c.weeksActive), 'weeks you took part'),
        fact(String(players), players === 1 ? 'trainee took part this week' : 'trainees took part this week')),
      h('div', { class: 'wc2-go' }, h('button', { type: 'button', class: 'btn continue', on: { click: showRun } }, c.started ? 'Back to my questions' : 'Start the challenge'), ql),
      h('p', { class: 'wc2-fine' }, svg('<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8.5" r="5.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 5.6v3.2l2 1.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'),
        h('span', null, `The clock starts when the questions show. One run a week. Results are final on ${closes} (Paris time), and the top three get a card in My Collection.`)));
    run.className = 'card wc-run wc2';
  }
  let hall = hallCard(c.hall, c.standing);
  return h('div', { class: 'page wc-page stack' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'My Weekly Challenge'))),
    // Actions first: this week's challenge across the top, then the standing (left) and the Hall of Fame (right).
    run, alignPodium(h('div', { class: 'wc-grid wc-grid2' }, standing, hall)));
}

// Side by side, the podium lines up with the kennel: the top of the first face with the roof, the bottom of the crates
// with the kennel's base. The faces have a minimum and a maximum size, so no fixed ratio holds at every width: the
// podium's width is found by measuring (a few secant steps), again whenever the layout or the standing changes.
// Stacked cards (phones, narrow screens) keep the size set in CSS.
const KENNEL_ART = [20 / 535, 498 / 535], CRATES_ART = [237 / 649, 642 / 649]; // visible art inside each image
function alignPodium(grid) {
  let raf = 0;
  const fit = () => {
    const st = grid.querySelector('.pz-stage'), kn = grid.querySelector('.hof-stage');
    if (!st || !kn) return;
    st.style.width = st.style.maxWidth = st.style.marginTop = '';
    if (getComputedStyle(grid).gridTemplateColumns.split(' ').length < 2) return;
    const max = st.parentElement.clientWidth + 24;
    const measure = (w) => {
      st.style.maxWidth = 'none'; st.style.width = `${w}px`;
      const r = st.getBoundingClientRect(), faces = [...st.querySelectorAll('.pz-who')].map((e) => e.getBoundingClientRect().top);
      const top = faces.length ? Math.min(...faces) : r.top + r.height * CRATES_ART[0];
      return { top, span: r.top + r.height * CRATES_ART[1] - top };
    };
    // Moving the podium changes the card heights, which can move the kennel: measure again until both stay put.
    let w1 = st.getBoundingClientRect().width;
    for (let pass = 0; pass < 6; pass++) {
      const k = kn.getBoundingClientRect(), kTop = k.top + k.height * KENNEL_ART[0], target = k.height * (KENNEL_ART[1] - KENNEL_ART[0]);
      let w0 = w1 * 0.92, m0 = measure(w0), m1 = measure(w1);
      for (let i = 0; i < 5 && Math.abs(m1.span - target) > 0.5 && m1.span !== m0.span; i++) {
        const w2 = Math.min(max, Math.max(120, w1 + ((target - m1.span) * (w1 - w0)) / (m1.span - m0.span)));
        [w0, m0, w1] = [w1, m1, w2]; m1 = measure(w1);
      }
      const shift = kTop - m1.top;
      if (Math.abs(shift) < 0.5 && Math.abs(m1.span - target) <= 0.5) break;
      st.style.marginTop = `${parseFloat(getComputedStyle(st).marginTop) + shift}px`;
    }
  };
  const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!grid.isConnected) { ro.disconnect(); mo.disconnect(); return; } fit(); }); };
  // Only the standing changes the podium: watch its card (and the card that replaces it). The kennel keeps its size.
  const watch = () => { mo.disconnect(); mo.observe(grid, { childList: true }); const sc = grid.querySelector('.wc-standing'); if (sc) mo.observe(sc, { childList: true }); };
  const ro = new ResizeObserver(again), mo = new MutationObserver(() => { watch(); again(); });
  ro.observe(grid); watch();
  return grid;
}

/** The questions missed in the knowledge test, with the correct answer. */
export function questionsToReview(data) {
  const live = data.rounds.filter((r) => r.kind === 'live' && data.scores.some((s) => s.round_id === r.id));
  let round = live.length ? live[live.length - 1].id : null;
  const short = (k) => data.scenarios.find((s) => s.key === k)?.short || k;
  const box = h('div');
  const draw = () => {
    box.replaceChildren();
    const all = data.questions.filter((q) => q.round_id === round), qs = all.filter((q) => !q.correct);
    if (!all.length) { box.append(h('div', { class: 'muted' }, 'Question-by-question results aren\'t available for your test.')); return; }
    if (!qs.length) { box.append(h('div', { class: 'ok' }, 'You answered every question correctly. Well done.')); return; }
    // Retrieval first: each question is a card; answer it in your head, then turn it over. A small count keeps track.
    let seen = 0;
    const count = h('span', { class: 'ql-count' });
    const paint = () => { count.textContent = `${seen} of ${qs.length} turned over`; };
    const order = [...qs].sort((a, b) => short(a.scenario).localeCompare(short(b.scenario)));
    box.append(h('div', { class: 'ql-head' }, kudogNote('Answer each one in your head first, then turn the card over. That is what makes it stick!'), count),
      h('ol', { class: 'ql-list' }, order.map((q, n) => {
        const ans = h('div', { class: 'ql-a', hidden: true }, h('span', { class: 'ql-tick', 'aria-hidden': 'true' }, svg('<svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')), h('div', null, h('b', null, 'Answer'), h('p', null, q.answer || 'Not available for this question.')));
        const btn = h('button', { type: 'button', class: 'btn ql-turn', on: { click: () => { ans.hidden = false; btn.remove(); card.classList.add('is-open'); seen++; paint(); } } }, 'Show the answer');
        const card = h('li', { class: 'ql-card' },
          h('div', { class: 'ql-k' }, h('span', { class: 'ql-n' }, String(n + 1)), h('b', null, short(q.scenario)), q.level ? h('span', null, `${q.level} question`) : null),
          h('p', { class: 'ql-q' }, q.question), q.answer ? btn : null, ans);
        if (!q.answer) ans.hidden = false;
        return card;
      })));
    paint();
  };
  draw();
  return h('section', { class: 'card q-review' }, h('div', { class: 'row spread' }, h('div', null, h('h2', null, 'Questions to review'), h('p', { class: 'sub keep', style: 'margin:2px 0 0' }, 'The questions you missed in your initial assessment. Going through them regularly will boost your knowledge.')),
    live.length > 1 ? h('select', { style: 'width:auto', 'aria-label': 'Test', on: { change: (e) => { round = Number(e.target.value); draw(); } } }, live.map((r) => h('option', { value: r.id, selected: r.id === round }, r.label))) : null), box);
}

// ------------------------------------------------------------------ end-of-programme survey
export async function surveyView() {
  const s = await api('GET', '/api/me/survey');
  const answers = {};
  const total = s.questions.length;
  const fill = h('i'), count = h('span');
  const prog = h('div', { class: 'qz-prog' }, h('span', { class: 'qz-track', 'aria-hidden': 'true' }, fill), count);
  const upd = () => { const n = s.questions.filter((x) => answers[x.key] != null && answers[x.key] !== '').length; fill.style.width = `${(n / total) * 100}%`; count.textContent = n === total ? 'All answered' : `${n} of ${total} answered`; prog.classList.toggle('is-full', n === total); };
  const pick = (k) => (v) => { answers[k] = v; upd(); };
  const q = (x) => {
    if (x.type === 'scale5') return scale(x.key, { onPick: pick(x.key) });
    if (x.type === 'nps') return scale(x.key, { from: 0, to: 10, low: 'Not likely', high: 'Very likely', onPick: pick(x.key) });
    if (x.type === 'choice') return h('div', { class: 'qz-opts' }, x.o.map((o) => h('label', { class: 'qz-opt radio' }, h('input', { type: 'radio', name: x.key, on: { change: () => pick(x.key)(o) } }), h('span', { class: 'qz-mark', 'aria-hidden': 'true' }, svg(TICK)), h('span', { class: 'qz-t' }, o))));
    return h('textarea', { rows: 3, 'aria-label': x.q, placeholder: 'In a sentence or two', on: { input: (e) => pick(x.key)(e.target.value.trim()) } });
  };
  upd();
  return h('div', { class: 'page lesson sv' }, h('a', { href: '#programme', class: 'muted back-link' }, 'Back to Home'),
    h('div', { class: 'page-head', style: 'margin-top:8px' }, h('div', null, h('h1', null, 'How did the Program work for you?'),
      kdLine(s.done ? 'You already answered, thank you! You can still update your answers.' : `${total} questions, about five minutes. Your answers shape the next Program.`))),
    h('div', { class: 'sv-wrap' }, prog, s.questions.map((x, i) => h('fieldset', { class: 'qz-q' }, h('legend', null, h('span', { class: 'qz-n', 'aria-hidden': 'true' }, i + 1), h('span', { class: 'qz-qt' }, x.q)), q(x))),
      h('div', { class: 'qz-end' }, h('button', { class: 'btn primary qz-send', on: { click: async () => { try { await api('POST', '/api/me/survey', { answers }); toast('Thank you'); location.hash = `${document.body.dataset.me ? 'me-' : ''}programme`; } catch (e) { toast(e.message, true); } } } }, 'Send my answers'))));
}

// ------------------------------------------------------------------ quick recall (practice)
/** A stage of the client's journey, a hidden question, a timer. Revealing the question starts the countdown (kept by the
 *  server, so a reload resumes it). Keywords are enough: what matters is scored, not the writing. At zero it sends itself. */
function recallCard(moduleKey, task, submissions, rubric, { onDone } = {}) {
  const box = h('div', { class: 'ex rc' });
  const resultArea = h('div', { class: 'ex-out' });
  const poll = async (id, tries = 0) => {
    try {
      const s = await api('GET', `/api/me/explain/result/${id}`);
      if (s.status === 'processing' && tries < 60) { resultArea.replaceChildren(h('div', { class: 'ex-wait' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, 'KUDOG is reading your answer'))); setTimeout(() => poll(id, tries + 1), 2000); return; }
      resultArea.replaceChildren(resultBox(s, rubric)); if (s.status !== 'processing') onDone?.({ silent: true });
    } catch (e) { resultArea.replaceChildren(h('p', { class: 'qr-why' }, e.message)); }
  };
  const last = submissions[0];
  if (last) { if (last.status === 'processing') poll(last.id); else if (last.status === 'submitted') resultArea.append(kdLine('Sent. Your KUDO Trainer reviews it: the feedback will appear here.')); else resultArea.append(resultBox(last, rubric)); }
  const body = h('div', { class: 'rc-body' });
  let tick = null, sent = false;
  const fmt = (x) => `${Math.floor(x / 60)}:${String(Math.max(0, Math.floor(x % 60))).padStart(2, '0')}`;
  const run = (st) => {
    const ends = Date.now() + st.left * 1000;
    const text = h('textarea', { rows: 7, 'aria-label': 'What matters, in keywords', placeholder: 'Keywords are enough, one per line or separated by commas.' });
    const clock = h('b', { class: 'rc-clock', 'aria-live': 'off' }, fmt(st.left));
    const bar = h('i', { style: 'width:100%' });
    const send = h('button', { class: 'btn primary', type: 'button' }, 'Send now');
    const go = async (auto = false) => {
      if (sent) return; sent = true; clearInterval(tick); send.disabled = true; text.readOnly = true;
      try {
        const r = await api('POST', `/api/me/explain/${moduleKey}`, { text: text.value.trim() || null, kind: 'practice' });
        body.replaceChildren(kdLine(auto ? 'Time! I sent what you wrote.' : 'Sent. Let me read it.'));
        if (r.status === 'processing') poll(r.id); else { resultArea.replaceChildren(kdLine('Sent. Your KUDO Trainer reviews it: the feedback will appear here.')); onDone?.({ silent: true }); }
      } catch (e) { toast(e.message, true); body.replaceChildren(kdLine(e.message)); onDone?.({ silent: true }); }
    };
    send.addEventListener('click', () => go(false));
    tick = setInterval(() => {
      if (!box.isConnected) { clearInterval(tick); return; }
      const left = (ends - Date.now()) / 1000;
      clock.textContent = fmt(Math.ceil(left)); bar.style.width = `${Math.max(0, (left / st.secs) * 100)}%`;
      box.classList.toggle('rc-low', left <= 15);
      if (left <= 0) go(true);
    }, 250);
    body.replaceChildren(
      h('div', { class: 'rc-top' }, h('span', { class: 'rc-stage' }, st.stage), h('span', { class: 'rc-time' }, clock, h('span', { class: 'rc-bar' }, bar))),
      h('blockquote', { class: 'explain-prompt' }, st.prompt), text, h('div', { class: 'ex-foot' }, send));
    setTimeout(() => text.focus(), 50);
  };
  const reveal = async () => {
    try { const st = await api('POST', `/api/me/modules/${moduleKey}/recall/start`); run(st); } catch (e) { toast(e.message, true); }
  };
  if (task.prompt && task.left != null) run(task);
  else body.append(
    kdLine(`A quick recall: ${task.secs} seconds to write what matters for the client at this stage. Keywords are enough, no need to polish.`),
    h('div', { class: 'rc-hidden' },
      h('span', { class: 'rc-stage' }, `Stage: ${task.stage}`),
      h('p', null, `The question stays hidden until you reveal it. Revealing it starts the ${task.secs}-second timer, and at zero your answer is sent.`),
      h('button', { class: 'btn primary', type: 'button', on: { click: reveal } }, 'Reveal the question and start')),
    h('p', { class: 'qr-why' }, submissions.length ? 'Your first answer is your recorded result; new ones are practice.' : 'Your first answer is the one that counts.'));
  box.append(body, resultArea);
  return box;
}
