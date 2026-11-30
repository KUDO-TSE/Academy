import { h, api, toast, fmtDate, mark, modal, svg } from './ui.js';
import { cheer, kudogSays } from './kudog.js';

const CERT = [[1, 'Guessing'], [2, 'Fairly sure'], [3, 'Certain']];
const pctOf = (a, b) => Math.round((a / b) * 100);

// ------------------------------------------------------------------ mixed-format check
/** items: public items from the server. opts: { url, itemKey, onResult, title } */
export function checkForm(items, { url, itemKey, onResult, submitLabel = 'Check my answers', certainty = true } = {}) {
  const state = items.map((x) => ({ id: x.id, k: x.k, v: x.t === 'multi' ? [] : x.t === 'order' ? [...x.steps] : x.t === 'match' ? x.lefts.map(() => '') : null, c: null }));
  const box = h('form', { class: 'quiz', novalidate: true });
  // A course test draws a new set of questions each time the page opens: say so, and warn before leaving with answers
  // in progress.
  const isTest = /\/modules\/[^/]+\/attempt$/.test(url || '');
  let dirty = false, sent = false;
  const guard = (e) => { if (dirty && !sent && box.isConnected) { e.preventDefault(); e.returnValue = ''; } else if (!box.isConnected) window.removeEventListener('beforeunload', guard); };
  if (isTest) { box.addEventListener('change', () => { dirty = true; }); box.addEventListener('click', (e) => { if (e.target.closest('.ord-btns')) dirty = true; }); window.addEventListener('beforeunload', guard); }
  const renderItem = (x, i) => {
    const st = state[i];
    const head = h('legend', null, `${i + 1}. ${x.q}`);
    const tag = { mcq: null, multi: x.pick ? `Pick ${x.pick}, a wrong pick cancels a right one` : 'Pick all that fit, wrong picks cancel right ones', match: 'Match each one', order: 'Put in order' }[x.t];
    let body;
    if (x.t === 'mcq') body = x.o.map((opt, oi) => h('label', { class: 'opt' }, h('input', { type: 'radio', name: `q${i}`, on: { change: () => { st.v = oi; } } }), h('span', null, opt)));
    else if (x.t === 'multi') body = x.o.map((opt, oi) => h('label', { class: 'opt' }, h('input', { type: 'checkbox', on: { change: (e) => { st.v = e.target.checked ? [...st.v, oi] : st.v.filter((z) => z !== oi); } } }), h('span', null, opt)));
    else if (x.t === 'match') body = h('div', { class: 'match' }, x.lefts.map((l, li) => h('label', { class: 'match-row' }, h('span', null, l), h('select', { 'aria-label': l, on: { change: (e) => { st.v[li] = e.target.value; } } }, h('option', { value: '' }, 'Choose…'), x.rights.map((r) => h('option', { value: r }, r))))));
    else if (x.t === 'order') {
      const list = h('ol', { class: 'order' });
      const draw = () => list.replaceChildren(...st.v.map((step, si) => h('li', null, h('span', null, step), h('span', { class: 'ord-btns' },
        h('button', { type: 'button', class: 'btn sm', 'aria-label': `Move "${step}" up`, disabled: si === 0, on: { click: () => { [st.v[si - 1], st.v[si]] = [st.v[si], st.v[si - 1]]; draw(); } } }, '↑'),
        h('button', { type: 'button', class: 'btn sm', 'aria-label': `Move "${step}" down`, disabled: si === st.v.length - 1, on: { click: () => { [st.v[si + 1], st.v[si]] = [st.v[si], st.v[si + 1]]; draw(); } } }, '↓')))));
      draw(); body = list;
    }
    const cert = x.t === 'mcq' && certainty ? h('div', { class: 'cert' }, h('span', { class: 'muted small' }, 'How sure are you?'), CERT.map(([c, l]) => h('label', { class: 'cert-pill' }, h('input', { type: 'radio', name: `c${i}`, on: { change: () => { st.c = c; } } }), h('span', null, l)))) : null;
    return h('fieldset', { class: 'qq' }, head, tag ? h('div', { class: 'muted small', style: 'margin:-2px 0 6px' }, tag) : null, body, cert);
  };
  box.append(isTest ? h('p', { class: 'quiz-note' }, 'Answer in one go: leaving or reloading the page gives you a new set of questions.') : '', ...items.map(renderItem),
    certainty && items.some((x) => x.t === 'mcq') ? h('p', { class: 'muted small' }, 'Being honest about how sure you are pays: a certain wrong answer costs more than a guess, and lucky guesses only count half towards your level.') : null,
    h('button', { class: 'btn primary', type: 'submit' }, submitLabel));
  box.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (const [i, x] of items.entries()) {
      const st = state[i];
      if (x.t === 'mcq' && st.v == null) return toast(`Answer question ${i + 1}.`, true);
      if (x.t === 'mcq' && certainty && st.c == null) return toast(`Say how sure you are on question ${i + 1}.`, true);
      if (x.t === 'match' && st.v.some((v) => !v)) return toast(`Match every line in question ${i + 1}.`, true);
    }
    sent = true;
    try {
      const res = await api('POST', url, { answers: state.map((s) => ({ id: s.id, k: s.k, v: s.v, c: s.c ?? 2 })), item_key: itemKey || null });
      if (res && typeof res.passed === 'boolean') cheer(res.passed ? 'pass' : 'below');
      onResult(res, items);
    }
    catch (err) { toast(err.message, true); }
  });
  return box;
}

export function resultView(r, items, { pass = 0.8, baseline = false, onRetry, footer } = {}) {
  const acc = pctOf(r.correct, r.total); const passed = baseline || r.passed;
  const certMsg = r.cbm == null ? null : r.cbm >= 2 ? 'You knew what you knew: your certainty matched your answers well.' : r.cbm >= 0.5 ? 'Reasonable judgement of what you know. Look at the answers you were unsure of.' : 'Your certainty did not match your answers. Review the ones you were sure of but got wrong.';
  const ansText = (x, res) => {
    if (res.t === 'mcq') return h('div', null, 'Correct: ', h('b', null, res.correct.o[res.correct.a]), res.conf ? h('span', { class: 'muted small sep-l' }, `you said: ${CERT.find((c) => c[0] === res.conf)[1].toLowerCase()}`) : null);
    if (res.t === 'multi') return h('div', null, 'All that fit: ', h('b', null, res.correct.a.map((i) => res.correct.o[i]).join(', ')));
    if (res.t === 'match') return h('ul', { class: 'ans-list' }, res.correct.pairs.map((p) => h('li', null, `${p[0]} → `, h('b', null, p[1]))));
    if (res.t === 'order') return h('ol', { class: 'ans-list' }, res.correct.steps.map((s) => h('li', null, s)));
    return null;
  };
  return h('div', null,
    h('div', { class: `result ${passed ? 'pass' : 'fail'}` }, h('div', { class: 'big' }, `${acc}%`),
      h('div', null, h('b', null, baseline ? (r.counts === false ? 'Practice round' : 'Baseline recorded. Your plan uses it from now on.') : passed ? 'Passed' : `Below ${Math.round(pass * 100)}%: worth practising.`),
        r.counts === false && r.record ? h('div', { class: 'practice-note' }, `Practice round: your recorded score stays ${Math.round((r.record.correct / r.record.total) * 100)}% from your first attempt.`) : r.counts ? h('div', { class: 'practice-note rec' }, 'This is your recorded score. Retake it any time to practise; it will not change.') : null,
        certMsg ? h('div', { class: 'muted' }, certMsg) : null,
        r.confidentWrong ? h('div', { class: 'small', style: 'color:var(--danger);margin-top:4px' }, `${r.confidentWrong} answer${r.confidentWrong > 1 ? 's' : ''} you were certain of ${r.confidentWrong > 1 ? 'were' : 'was'} wrong: worth a second look.`) : null)),
    r.results.map((res, i) => h('div', { class: `qres ${res.score >= 0.999 ? 'qres-ok' : res.score > 0 ? 'qres-part' : 'qres-no'} ${res.confidentWrong ? 'cw' : ''}` },
      h('b', null, `${i + 1}. ${res.q}`), res.score > 0 && res.score < 0.999 ? h('span', { class: 'chip amber', style: 'margin-left:6px' }, `${Math.round(res.score * 100)}%`) : null,
      ansText(items[i], res), res.why ? h('div', { class: 'muted small' }, res.why) : null)),
    footer || onRetry ? h('div', { class: 'row result-foot', style: 'margin-top:12px' }, onRetry ? h('button', { class: 'btn', on: { click: onRetry } }, 'Practise with a new set of questions') : null, footer || h('a', { class: 'btn', href: '#training' }, 'Back to my plan')) : null);
}

// ------------------------------------------------------------------ decision walkthrough
export function walkthroughCard(moduleKey, w, { done, onEnd } = {}) {
  const box = h('div');
  const path = [], keys = [];
  const start = async () => {
    path.length = 0; keys.length = 0;
    // A fresh shuffle for every play: the first step comes from the server again.
    let first = w.first;
    try { const fresh = await api('GET', `/api/me/modules/${moduleKey}/walk`); if (fresh?.first) first = fresh.first; } catch { /* keep the one we have */ }
    draw({ next: first, done: [] });
  };
  const draw = (r) => {
    box.replaceChildren(...[
      h('div', { class: 'walk-intro' }, w.intro),
      ...r.done.map((d) => h('div', { class: `walk-step q${d.quality}` }, h('div', { class: 'muted small' }, d.step), h('div', null, h('b', null, 'You: '), d.chose), h('div', { class: 'walk-fb' }, d.fb), d.best ? h('div', { class: 'small' }, h('b', null, 'Best move: '), d.best) : null)),
      r.next ? h('div', { class: 'walk-now' }, h('b', null, r.next.text), r.next.choices.map((c, ci) => h('button', { class: 'walk-choice', type: 'button', on: { click: async () => {
        path.push(ci); keys.push(r.next.k);
        try { const res = await api('POST', `/api/me/modules/${moduleKey}/walk`, { path, keys }); draw(res); if (res.end) onEnd?.(); } catch (e) { path.pop(); keys.pop(); toast(e.message, true); }
      } } }, c))) : null,
      r.end ? h('div', { class: `result ${r.score / r.max >= 0.75 ? 'pass' : 'fail'}` }, h('div', { class: 'big' }, `${r.score}/${r.max}`), h('div', null, h('b', null, r.score === r.max ? 'Every call was the best one.' : 'Done. Read the feedback on the calls that were not the best.'), r.counts === false && r.record ? h('div', { class: 'practice-note' }, `Practice round: your recorded result stays ${r.record.correct}/${r.record.total}.`) : r.counts ? h('div', { class: 'practice-note rec' }, 'This is your recorded result. Play again any time to practise.') : null, h('div', null, h('button', { class: 'btn sm', style: 'margin-top:8px', on: { click: start } }, 'Play it again')))) : null].filter(Boolean));
  };
  box.append(h('p', { class: 'muted' }, `${w.steps} decisions. Each choice gets feedback straight away.`), h('button', { class: 'btn primary', on: { click: start } }, done ? 'Play again' : 'Start the walkthrough'));
  return box;
}

// ------------------------------------------------------------------ explain it (record or write)
function pickMime() {
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']) if (window.MediaRecorder?.isTypeSupported?.(m)) return m;
  return '';
}
const toBase64 = (blob) => new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = ko; fr.readAsDataURL(blob); });

function resultBox(s, rubric) {
  const chipCls = { 1: 'coral', 2: 'amber', 3: 'green' };
  const auto = s.auto || {};
  const who = s.status === 'reviewed' ? 'Your KUDO Trainer\'s review' : 'Automatic review';
  return h('div', { class: 'review' },
    h('div', { class: 'row spread' }, h('b', null, who), auto.rating && s.status !== 'reviewed' ? h('span', { class: `chip ${{ solid: 'green', developing: 'amber', gap: 'coral' }[auto.rating]}` }, { solid: 'Solid', developing: 'Developing', gap: 'Gap' }[auto.rating]) : null),
    s.rubric ? h('div', { class: 'rub' }, rubric.map((c) => { const fbOnly = s.status !== 'reviewed' && (auto.feedbackOnly || []).includes(c.key);
      return h('span', { class: `chip ${fbOnly ? 'grey' : chipCls[s.rubric[c.key]]}`, title: fbOnly ? 'Feedback only: pace and filler words do not count towards your level.' : null }, `${c.label}: ${s.rubric[c.key]}/3${fbOnly ? ', tip only' : ''}`); })) : null,
    s.review_comment ? h('div', { style: 'margin-top:8px' }, s.review_comment) : null,
    s.counts === false ? h('div', { class: 'practice-note' }, 'Practice attempt: your recorded result is the one from your first submission.') : s.counts ? h('div', { class: 'practice-note rec' }, (s.kind === 'practice' ? 'First submission: this is your recorded result. Try again any time to practise.' : `First submission: this is your recorded result and it ${s.status === 'reviewed' ? 'moved your level with your KUDO Trainer\'s score' : 'moved your level. If your KUDO Trainer reviews it, their score replaces this one'}. Try again any time to practise.`)) : null,
    auto.points && s.status !== 'reviewed' ? h('ul', { class: 'pts' }, auto.points.map((p) => h('li', { class: p.covered ? 'yes' : 'no' }, mark(p.covered), ' ', p.point))) : null,
    auto.missed?.length && s.status !== 'reviewed' ? h('details', null, h('summary', null, 'Where the missed points are in the lesson'), auto.missed.map((x) => h('div', { class: 'small', style: 'margin-top:4px' }, h('b', null, `${x.point}: `), x.lesson))) : null,
    s.transcript ? h('details', null, h('summary', null, 'What the system heard'), h('div', { class: 'pre' }, s.transcript), h('div', { class: 'muted small' }, 'If the transcript is wrong (bad microphone, background noise), ask your KUDO Trainer to listen.')) : null,
    s.status === 'auto' ? h('div', { class: 'muted small', style: 'margin-top:6px' }, s.human_requested ? 'You asked your KUDO Trainer to look at it.' : s.needs_human ? 'Your KUDO Trainer will also look at this one.' : '') : null,
    s.auto?.error ? h('div', { class: 'muted small' }, s.auto.error) : null);
}

export function explainCard(moduleKey, ex, submissions, rubric, { onDone, kind = 'explain', type = 'speak' } = {}) {
  const box = h('div');
  const resultArea = h('div');
  const showResult = (s) => {
    const ask = s.status === 'auto' && !s.human_requested ? h('button', { class: 'btn sm', style: 'margin-top:8px', on: { click: async () => { await api('POST', `/api/me/explain/${s.id}/ask-jack`); toast('Your KUDO Trainer will listen to it'); s.human_requested = true; s.needs_human = true; showResult(s); } } }, s.kind === 'practice' || !s.transcript ? 'Ask your KUDO Trainer to look at it' : 'Ask your KUDO Trainer to listen') : null;
    resultArea.replaceChildren(...[resultBox(s, rubric), ask].filter(Boolean));
  };
  const poll = async (id, tries = 0) => {
    try {
      const s = await api('GET', `/api/me/explain/result/${id}`);
      if (s.status === 'processing' && tries < 60) { resultArea.replaceChildren(h('div', { class: 'processing' }, h('span', { class: 'spin' }), 'Transcribing and reviewing your explanation. This takes up to a minute.')); setTimeout(() => poll(id, tries + 1), 3000); return; }
      showResult(s); if (s.status !== 'processing') onDone?.({ silent: true });
    } catch (e) { resultArea.replaceChildren(h('div', { class: 'muted' }, e.message)); }
  };
  const last = submissions[0];
  // Sent and waiting for a person: say so, and keep what was sent visible.
  const waiting = (when, sent) => [h('div', { class: 'ok' }, `Sent ${when}. Your KUDO Trainer reviews it; their feedback will appear here.`),
    sent ? h('blockquote', { class: 'ex-sent' }, sent) : null].filter(Boolean);
  if (last) { if (last.status === 'processing') poll(last.id); else if (last.status === 'submitted') resultArea.append(...waiting(fmtDate(last.created_at), last.text_answer || (last.has_audio ? 'Your recording' : ''))); else showResult(last); }

  let rec = null, chunks = [], blob = null, startedAt = 0, timer = null, secs = 0;
  const time = h('span', { class: 'rec-time' }, '0:00');
  const player = h('audio', { controls: true, hidden: true });
  const recBtn = h('button', { class: 'btn primary', type: 'button' }, last ? (last.has_audio ? 'Record a new one' : 'Record it instead') : 'Start recording');
  const writeFirst = type !== 'speak';
  const text = h('textarea', { rows: writeFirst ? 9 : 4, 'aria-label': type === 'write' ? 'Your written answer' : 'Your answer', placeholder: type === 'write' ? 'Write it here, as you would send it.' : type === 'steps' ? 'Describe what you did, step by step, in order.' : 'Or write it, as you would say it to the client.' });
  const send = h('button', { class: 'btn', type: 'button' }, 'Send for review');
  const fmt = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  const stop = () => { if (rec && rec.state !== 'inactive') rec.stop(); clearInterval(timer); };
  recBtn.addEventListener('click', async () => {
    if (rec && rec.state === 'recording') return stop();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Recording is not supported in this browser. Write it instead.', true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime(); chunks = [];
      rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); secs = (Date.now() - startedAt) / 1000; blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); player.src = URL.createObjectURL(blob); player.hidden = false; recBtn.textContent = 'Record again'; recBtn.classList.remove('danger'); };
      rec.start(); startedAt = Date.now(); recBtn.textContent = 'Stop'; recBtn.classList.add('danger');
      timer = setInterval(() => { const x = (Date.now() - startedAt) / 1000; time.textContent = fmt(x); if (x >= 180) stop(); }, 250);
    } catch { toast('The microphone is blocked. Allow it in the browser, or write your answer.', true); }
  });
  send.addEventListener('click', async () => {
    if (rec && rec.state === 'recording') return toast('Stop the recording first.', true);
    try {
      const body = { text: text.value.trim() || null, kind };
      if (blob) { body.audio = await toBase64(blob); body.mime = blob.type; body.seconds = secs; }
      send.disabled = true;
      const r = await api('POST', `/api/me/explain/${moduleKey}`, body);
      const sentText = body.text || (body.audio ? 'Your recording' : '');
      blob = null; player.hidden = true; text.value = ''; time.textContent = '0:00';
      if (r.status === 'processing') poll(r.id); else { resultArea.replaceChildren(...waiting('just now', sentText)); onDone?.({ silent: true }); }
    } catch (e) { toast(e.message, true); } finally { send.disabled = false; }
  });
  const hint = { speak: 'Talk as you would on a call, up to 3 minutes.', write: 'Write it as you would really send it.', steps: 'Do it in a test account first, then describe exactly what you did.' }[type];
  const recRow = h('div', { class: 'row' }, recBtn, time);
  if (writeFirst) { recBtn.textContent = 'Or record it instead'; recBtn.className = 'btn'; send.className = 'btn primary'; }
  box.append(h('div', { class: 'explain-prompt' }, ex.prompt),
    h('p', { class: 'muted small' }, `${hint} It is reviewed on the key points covered, clarity, and whether you said when to hand over: usually automatically within a minute, otherwise by your KUDO Trainer. ${submissions.length ? 'Your first submission is your recorded result; new ones are practice.' : 'Your first submission is the result we keep, so take your time. After that, try again as often as you like to practise.'}`),
    ...(writeFirst ? [text, recRow, player] : [recRow, player, text]), h('div', { style: 'margin-top:8px' }, send), h('div', { style: 'margin-top:12px' }, resultArea));
  return box;
}

// ------------------------------------------------------------------ feedback after a module
export function feedbackCard(moduleKey, { onDone } = {}) {
  const v = { clear: null, relevant: null, confidence: null };
  const scale = (k, label) => h('div', { class: 'fb-row' }, h('span', null, label), h('div', { class: 'fb-scale' }, [1, 2, 3, 4, 5].map((n) => h('label', null, h('input', { type: 'radio', name: `fb-${k}`, on: { change: () => { v[k] = n; } } }), h('span', null, n)))));
  const comment = h('textarea', { rows: 2, placeholder: 'One thing that would make this module better (optional)' });
  const box = h('div', { class: 'card fb-card' }, h('h2', null, 'How was this module?'), h('p', { class: 'sub' }, '20 seconds. It helps improve the Academy. Your KUDO Trainer sees module results without names.'),
    scale('clear', 'It was clear'), scale('relevant', 'It fits what my clients ask'), scale('confidence', 'I could do this with a client now'),
    h('div', { class: 'muted small', style: 'margin:2px 0 8px' }, '1 means not at all, 5 means completely'), comment,
    h('button', { class: 'btn primary', style: 'margin-top:8px', on: { click: async () => {
      try { await api('POST', `/api/me/modules/${moduleKey}/feedback`, { ...v, comment: comment.value.trim() || null }); box.replaceChildren(h('div', { class: 'ok' }, 'Thank you. Noted.')); onDone?.(); } catch (e) { toast(e.message, true); }
    } } }, 'Send'));
  return box;
}


// ------------------------------------------------------------------ the podium: the week's top three, always on show
const TROPHY = (fill) => `<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M10 5h12v7a6 6 0 01-12 0V5z" fill="${fill}"/><path d="M10 8H6.5a3.5 3.5 0 004 5M22 8h3.5a3.5 3.5 0 01-4 5" fill="none" stroke="${fill}" stroke-width="2.2" stroke-linecap="round"/><path d="M14.5 18h3v4h-3z" fill="${fill}"/><rect x="10.5" y="22" width="11" height="4" rx="1.5" fill="${fill}"/><path d="M13 7.5v4" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const MEDAL = { 1: '#D9A322', 2: '#A9B2BD', 3: '#C07F45' };
/** Gold, silver and bronze on their steps (second, first, third), with this week's names. An empty step invites. */
export function podiumViz(rows = []) {
  const spot = (r) => {
    const x = rows.find((y) => y.rank === r);
    return h('div', { class: `pz-spot r${r} ${x ? '' : 'free'} ${x?.you ? 'is-you' : ''}` },
      svg(TROPHY(x ? MEDAL[r] : '#E6DDD2')),
      h('b', { class: 'pz-name' }, x ? (x.you ? 'You' : x.name) : 'Free spot'),
      h('span', { class: 'pz-sc' }, x ? `${Math.round(x.correct)}/${x.total}` : '\u00a0'),
      h('span', { class: 'pz-step' }, String(r)));
  };
  return h('div', { class: 'pz', role: 'img', 'aria-label': `This week's top three: ${[1, 2, 3].map((r) => { const x = rows.find((y) => y.rank === r); return `${r}: ${x ? x.name : 'free'}`; }).join(', ')}` }, spot(2), spot(1), spot(3));
}

// ------------------------------------------------------------------ weekly challenge (My courses)
/** A line from KUDOG, in his handwriting, with his face. */
export function kudogNote(text) {
  return h('p', { class: 'kd-note' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, text));
}
export function challengeCard() {
  const box = h('div', { class: 'card challenge' }, h('div', { class: 'muted' }, 'Loading…'));
  (async () => {
    const c = await api('GET', '/api/me/challenge');
    // An entry to My Weekly Challenge: KUDOG's line, your place this week, and the way in.
    const me = document.body.dataset.me === '1' ? 'me-' : '';
    const head = [h('h2', null, 'Weekly challenge'), h('p', { class: 'sub' }, 'Twelve questions a week, the same for every trainee. Most correct answers wins, the fastest time breaks a tie. It never changes your score.')];
    const pl = c.standing?.place;
    // Your live place in this week's ranking (a test account sees where it would stand, without taking a place).
    const st = c.standing || {}, n = (st.rows || []).length;
    const live = pl ? `${ord(pl.rank)} of ${pl.of}` : st.test ? `${ord(st.test.wouldBe)} of ${n + 1}` : `1st of ${Math.max(1, n)}`;
    const figure = h('div', { class: 'wc-fig' }, h('span', null, c.doneThisWeek ? (st.final ? 'Your final place' : 'Your place right now') : 'Taken this week'), h('b', null, c.doneThisWeek ? live : String(n)));
    box.replaceChildren(...head, podiumViz(st.rows || []),
      h('div', { class: 'wc-row' }, figure, h('a', { class: `btn ${c.doneThisWeek || !c.open ? '' : 'continue'}`, href: `#${me}challenge` }, c.doneThisWeek || !c.open ? 'See the standing' : 'Take the challenge')));
  })().catch(() => box.replaceChildren(h('div', { class: 'muted' }, 'The weekly challenge could not load.')));
  return box;
}

// ------------------------------------------------------------------ My Weekly Challenge (its own page)
const ord = (n) => `${n}${(n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')}`;
const clock = (s) => (s == null ? '–' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
const fig = (label, value, cls = '') => h('div', { class: `wc-fig ${cls}` }, h('span', null, label), h('b', null, value));

/** The live standing of the week: place, name, score, time; your row stands out. Refreshes itself while on screen. */
function standingCard(initial) {
  const card = h('section', { class: 'card wc-standing' });
  const draw = (st) => {
    const rows = st.rows || [];
    const medal = (r) => h('span', { class: `wc-pl ${r <= 3 ? `p${r}` : ''}` }, String(r));
    card.replaceChildren(...[
      h('h2', null, st.final ? 'This week\'s final results' : 'This week\'s standing'),
      h('p', { class: 'sub' }, 'Live until Sunday at 8:00 (Paris time), when the results are final and the top three get a card in My Collection. It updates every 30 seconds. Most correct answers first; the fastest time breaks a tie. Test accounts never appear.'),
      podiumViz(rows),
      rows.length ? h('ol', { class: 'wc-table', 'aria-label': 'Standing this week' }, rows.map((r) => h('li', { class: r.you ? 'is-you' : '' },
        medal(r.rank), h('span', { class: 'wc-name' }, r.you ? `${r.name} (you)` : r.name), h('span', { class: 'wc-score' }, `${Math.round(r.correct)}/${r.total}`), h('span', { class: 'wc-time' }, clock(r.seconds)))))
        : kudogNote('Nobody has played yet this week. First paw on the board?'),
      st.test ? h('p', { class: 'wc-test' }, `Test account: ${Math.round(st.test.correct)}/${st.test.total} in ${clock(st.test.seconds)}, would be ${ord(st.test.wouldBe)}, not ranked.`) : null,
      st.podium?.length && !st.final ? h('div', { class: 'wc-podium' }, h('h3', null, 'Last week\'s podium'),
        h('ol', null, st.podium.map((r) => h('li', { class: r.you ? 'is-you' : '' }, medal(r.rank), h('span', null, r.you ? `${r.name} (you)` : r.name))))) : null].filter(Boolean));
  };
  draw(initial);
  const timer = setInterval(async () => {
    if (!card.isConnected) { clearInterval(timer); return; }
    try { draw(await api('GET', '/api/me/challenge/standing')); } catch { /* keep the last one */ }
  }, 30000);
  return card;
}

// Dates of the challenge, on Paris time (it opens on Monday and closes on Sunday at 8:00).
const pday = (iso) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));
const pweek = (w) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(new Date(`${w}T00:00:00Z`));

/** The questions missed in the initial assessment, counted for the Quick Learns link. */
function missedCount(data) {
  if (!data) return 0;
  const live = data.rounds.filter((r) => r.kind === 'live' && data.scores.some((x) => x.round_id === r.id)).at(-1);
  return live ? data.questions.filter((x) => x.round_id === live.id && !x.correct).length : 0;
}

/** Hall of Fame: the podium of every closed week of the program. */
function hallCard(hall = [], st = {}) {
  const medal = (r) => h('span', { class: `wc-pl p${r}` }, String(r));
  return h('section', { class: 'card wc-hall' },
    h('h2', null, 'Hall of Fame'),
    h('p', { class: 'sub' }, 'The podium of every week of the program. Results are final on Sunday at 8:00 (Paris time), when the top three get their card in My Collection.'),
    hall.length ? h('ol', { class: 'wc-hall-list' }, hall.map((w) => h('li', null,
      h('span', { class: 'wc-hall-wk' }, `Week of ${pweek(w.week)}`),
      h('div', { class: 'wc-hall-pod' }, w.podium.map((r) => h('span', { class: `wc-hall-p r${r.rank} ${r.you ? 'is-you' : ''}` }, medal(r.rank), h('b', null, r.you ? `${r.name} (you)` : r.name), h('small', null, `${Math.round(r.correct)}/${r.total}, ${clock(r.seconds)}`)))))))
      : kudogNote(`The first champions will be crowned on ${pday(st.closesAt || new Date().toISOString())} at 8:00. Could it be you?`));
}

/** The weekly challenge page: this week's run (Quick Learns, start, timed questions, result), the live standing and
 *  the Hall of Fame. */
export async function challengeView() {
  const [c, data] = await Promise.all([api('GET', '/api/me/challenge'), api('GET', '/api/me').catch(() => null)]);
  let standing = standingCard(c.standing);
  const run = h('section', { class: 'card wc-run' });
  const place = (st) => (st?.place ? `${ord(st.place.rank)} of ${st.place.of}` : st?.test ? 'Not ranked' : '–');
  const figs = (x) => h('div', { class: 'wc-figs' }, ...x);
  const replaceStanding = (st) => { const s2 = standingCard(st); standing.replaceWith(s2); standing = s2; };
  const next = pday(c.standing.nextOpensAt), closes = `${pday(c.standing.closesAt)} at 8:00`;

  // Quick Learns: the questions missed in the initial assessment, a short reminder before the challenge.
  const missed = missedCount(data);
  const quickLearns = missed ? h('button', { type: 'button', class: 'kd-note kd-link', on: { click: () => modal('Quick Learns', h('div', { class: 'ql-body' }, questionsToReview(data)), { cls: 'wide ql-modal' }) } },
    h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, `Quick Learns: ${missed} question${missed > 1 ? 's' : ''} from your initial assessment to refresh before you start`)) : null;

  const congrats = (info) => {
    const r = info.run, st = info.standing || {}, rank = st.place?.rank ?? st.test?.wouldBe ?? 1, of = st.place?.of ?? Math.max(1, (st.rows || []).length);
    kudogSays({ title: 'Congratulations!', mood: rank <= 3 ? 'excited' : 'happy',
      say: [rank === 1 ? 'Top of the board! Woof!' : rank <= 3 ? 'You are on the podium!' : 'Well played, good human!',
        `Your place can still change until ${closes}, when the results are final. Come back on ${next} for the next challenge.`],
      body: h('div', { class: 'wc-figs wc-congrats' }, fig('Your score', `${Math.round(r.correct)} of ${r.total}`), fig('Your time', clock(r.seconds)), fig('Your place right now', st.test ? `${ord(rank)} (test)` : `${ord(rank)} of ${of}`, 'hl')),
      actions: (close) => [h('button', { class: 'btn continue', on: { click: close } }, 'See the standing')] });
  };

  const showDone = (info, result = null) => {
    const r = info.run || { correct: result?.correct, total: result?.total, seconds: null };
    const top = info.standing?.place?.rank;
    run.replaceChildren(h('h2', null, 'This week\'s challenge'),
      kudogNote(info.standing?.final ? `Results are final! Next challenge on ${next}.` : top === 1 ? `Top of the board! Hold on to it until ${closes}.` : top && top <= 3 ? 'On the podium! Keep an eye on the board.' : `Done for this week, good human! Next one on ${next}.`),
      figs([fig('Your score', `${Math.round(r.correct)} of ${r.total}`), fig('Your time', clock(r.seconds)), fig(info.standing?.final ? 'Your final place' : 'Your place', place(info.standing), 'hl')]),
      ...(result ? [h('details', { class: 'wc-answers' }, h('summary', null, 'See your answers'), resultView({ ...result, passed: true, counts: false }, result.items, { baseline: true }))] : []));
  };
  const showRun = async () => {
    run.replaceChildren(h('div', { class: 'muted' }, 'Loading the questions…'));
    let s;
    try { s = await api('POST', '/api/me/challenge/start'); } catch (e) { run.replaceChildren(h('div', { class: 'err' }, e.message)); return; }
    // The clock runs on the server from the first time the questions were shown; this one only shows it.
    const t0 = Date.now() - Math.max(0, (new Date(s.now).getTime() - new Date(s.startedAt).getTime()));
    const tick = h('b', null, '0:00');
    const iv = setInterval(() => { if (!tick.isConnected) { clearInterval(iv); return; } tick.textContent = clock(Math.floor((Date.now() - t0) / 1000)); }, 500);
    run.replaceChildren(h('div', { class: 'wc-runhead' }, h('h2', null, 'This week\'s challenge'), h('div', { class: 'wc-clock', role: 'timer', 'aria-label': 'Time so far' }, h('span', null, 'Time'), tick)),
      checkForm(s.items, { url: '/api/me/challenge', certainty: false, submitLabel: 'Send my answers', onResult: (r, items) => {
        clearInterval(iv); showDone(r, { ...r, items }); replaceStanding(r.standing); hall.replaceWith(hall = hallCard(r.hall, r.standing)); congrats(r);
        cheer(r.standing?.place?.rank <= 3 ? 'pass' : 'step');
      } }));
  };

  if (c.doneThisWeek) showDone(c);
  else if (!c.open) {
    run.replaceChildren(h('h2', null, 'This week\'s challenge'),
      kudogNote(`This week's challenge is closed: the results are final. The next one opens on ${next}.`),
      quickLearns ? h('p', { class: 'wc-hint' }, 'Meanwhile, a few Quick Learns:') : null, quickLearns);
  } else {
    run.replaceChildren(h('h2', null, 'This week\'s challenge'),
      kudogNote(c.started ? 'You started this one: your clock is still running!' : 'Twelve questions, one per module, the same for everyone. Ready, steady, woof!'),
      figs([fig('Questions', String(c.n)), fig('Weeks active', c.weeksSoFar ? `${c.weeksActive} of ${c.weeksSoFar}` : String(c.weeksActive)), fig('Taken this week', String(c.standing?.rows?.length || 0))]),
      ...(quickLearns && !c.started ? [quickLearns] : []),
      h('div', { class: 'wc-go' }, h('button', { type: 'button', class: 'btn continue', on: { click: showRun } }, c.started ? 'Back to my questions' : 'Start the challenge'),
        h('span', { class: 'wc-hint' }, `The clock starts when the questions show. One run per week; results are final on ${closes}.`)));
  }
  let hall = hallCard(c.hall, c.standing);
  return h('div', { class: 'page wc-page stack' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'My Weekly Challenge'), h('p', null, 'Every week, twelve questions from across your program, the same for every trainee. Most correct answers wins, the fastest time breaks a tie. It never changes your score.'))),
    h('div', { class: 'wc-grid' }, run, standing), hall);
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
    if (!all.length) { box.append(h('div', { class: 'muted' }, 'Question-by-question results are not available for your test.')); return; }
    if (!qs.length) { box.append(h('div', { class: 'ok' }, 'You answered every question correctly. Well done.')); return; }
    box.append(h('p', { class: 'muted small', style: 'margin:0 0 4px' }, `${qs.length} question${qs.length > 1 ? 's' : ''} to go through.`));
    qs.forEach((q) => box.append(h('div', { class: 'q-item' }, h('div', { class: 'row' }, h('span', { class: 'chip blue' }, short(q.scenario)), q.level ? h('span', { class: 'chip grey' }, q.level) : null), h('div', { style: 'margin-top:6px;font-weight:600' }, q.question), q.answer ? h('div', { class: 'a' }, 'Correct answer: ', q.answer) : null)));
  };
  draw();
  return h('section', { class: 'card q-review' }, h('div', { class: 'row spread' }, h('div', null, h('h2', null, 'Questions to review'), h('p', { class: 'sub keep', style: 'margin:2px 0 0' }, 'These are the questions you missed during your initial assessment, with their correct answer. Going through these regularly will boost your knowledge.')),
    live.length > 1 ? h('select', { style: 'width:auto', 'aria-label': 'Test', on: { change: (e) => { round = Number(e.target.value); draw(); } } }, live.map((r) => h('option', { value: r.id, selected: r.id === round }, r.label))) : null), box);
}

// ------------------------------------------------------------------ end-of-programme survey
export async function surveyView() {
  const s = await api('GET', '/api/me/survey');
  const answers = {};
  const q = (x) => {
    if (x.type === 'scale5') return h('div', { class: 'fb-scale' }, [1, 2, 3, 4, 5].map((n) => h('label', null, h('input', { type: 'radio', name: x.key, on: { change: () => { answers[x.key] = n; } } }), h('span', null, n))));
    if (x.type === 'nps') return h('div', { class: 'fb-scale nps' }, [...Array(11).keys()].map((n) => h('label', null, h('input', { type: 'radio', name: x.key, on: { change: () => { answers[x.key] = n; } } }), h('span', null, n))));
    if (x.type === 'choice') return h('div', null, x.o.map((o) => h('label', { class: 'opt' }, h('input', { type: 'radio', name: x.key, on: { change: () => { answers[x.key] = o; } } }), h('span', null, o))));
    return h('textarea', { rows: 2, 'aria-label': x.q, on: { input: (e) => { answers[x.key] = e.target.value; } } });
  };
  return h('div', { class: 'page lesson' }, h('a', { href: '#programme', class: 'muted' }, 'Back to Home'),
    h('div', { class: 'page-head', style: 'margin-top:8px' }, h('div', null, h('h1', null, 'How did the program work for you?'), h('p', null, s.done ? 'You have already answered. You can update your answers.' : 'Ten questions, about five minutes. Ratings are 1 (not at all) to 5 (completely).'))),
    h('div', { class: 'card' }, s.questions.map((x, i) => h('div', { class: 'qq' }, h('b', null, `${i + 1}. ${x.q}`), h('div', { style: 'margin-top:6px' }, q(x)))),
      h('button', { class: 'btn primary', on: { click: async () => { try { await api('POST', '/api/me/survey', { answers }); toast('Thank you'); location.hash = `${document.body.dataset.me ? 'me-' : ''}programme`; } catch (e) { toast(e.message, true); } } } }, 'Send my answers')));
}
