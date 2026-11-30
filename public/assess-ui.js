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
// ---- This week's standing, as a dog show: the top three get a gold, silver or bronze rosette, standing on podium
// blocks made of the same wood as KUDOG's kennel, under bunting. Names and scores are carved into the blocks.
const ROSETTE = { 1: ['#FFE68C', '#F2BC3A', '#A8740C'], 2: ['#F5F7FA', '#C5CDD6', '#7D8894'], 3: ['#F7C796', '#D08A4B', '#8A4E22'] };
export function rosette(cx, cy, r, rank, uid = 'r') {
  const [l, m, d] = ROSETTE[rank], id = `${uid}${rank}`;
  const n = 20, pts = Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.84 : r; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; });
  const pleat = `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
  const tail = (sx) => `<path d="M${cx + sx * r * 0.18} ${cy + r * 0.3}L${cx + sx * r * 0.62} ${cy + r * 1.55}L${cx + sx * r * 0.42} ${cy + r * 1.38}L${cx + sx * r * 0.26} ${cy + r * 1.6}L${cx - sx * r * 0.12} ${cy + r * 0.5}Z" fill="${m}" stroke="${d}" stroke-width="1.2" stroke-linejoin="round"/>`;
  return `<defs><radialGradient id="${id}" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="${l}"/><stop offset=".6" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></radialGradient></defs>
    ${tail(-1)}${tail(1)}
    <path d="${pleat}" fill="${m}" stroke="${d}" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.7}" fill="${d}" opacity=".9"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.6}" fill="url(#${id})"/>
    <path d="M${cx - r * 0.36} ${cy - r * 0.3}A${r * 0.48} ${r * 0.48} 0 0 1 ${cx + r * 0.2} ${cy - r * 0.44}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="${Math.max(1.2, r * 0.07)}" stroke-linecap="round"/>
    <text x="${cx}" y="${cy + r * 0.24 + 1}" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-weight="900" font-size="${r * 0.68}" fill="#fff" fill-opacity=".55">${rank}</text>
    <text x="${cx}" y="${cy + r * 0.24}" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-weight="900" font-size="${r * 0.68}" fill="${d}">${rank}</text>`;
}
// Text carved into wood or metal: a light edge under a dark cut.
const carve = (x, y, t, { size = 14, fill = '#5A3616', light = '#F7DDB4', font = 'Nunito, Arial, sans-serif', weight = 900, anchor = 'middle' } = {}) =>
  `<text x="${x}" y="${y + 1}" text-anchor="${anchor}" font-family="${font}" font-weight="${weight}" font-size="${size}" fill="${light}">${xmlEsc(t)}</text><text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${font}" font-weight="${weight}" font-size="${size}" fill="${fill}">${xmlEsc(t)}</text>`;

/** The podium: second, first, third, each on its block, with this week's names. An empty block invites. */
export function podiumViz(rows = []) {
  const B = { 1: { x: 152, w: 136, top: 158 }, 2: { x: 16, w: 132, top: 196 }, 3: { x: 292, w: 132, top: 220 } };
  const R = { 1: 40, 2: 34, 3: 32 }, base = 282;
  const block = (rank) => {
    const b = B[rank], x = rows.find((y) => y.rank === rank), cx = b.x + b.w / 2, hgt = base - b.top;
    const planks = Array.from({ length: Math.floor(hgt / 19) }, (_, i) => `<path d="M${b.x + 2} ${b.top + 14 + i * 19}H${b.x + b.w - 2}" stroke="#C49564" stroke-width="1.4"/>`).join('');
    const name = x ? (x.you ? 'You' : fitName(x.name, 13)) : null;
    const ny = b.top + Math.min(38, hgt * 0.52);
    return `<g class="pz-b r${rank}">
      <path d="M${b.x - 4} ${b.top}L${b.x + 6} ${b.top - 9}H${b.x + b.w + 6}L${b.x + b.w - 4 + 8} ${b.top}Z" fill="#F4D7A8" stroke="#B5844F" stroke-width="1.4"/>
      <rect x="${b.x - 4}" y="${b.top}" width="${b.w + 8}" height="${hgt}" fill="url(#pz-wood)" stroke="#B5844F" stroke-width="1.6"/>
      <g clip-path="url(#pz-c${rank})">${planks}</g>
      <clipPath id="pz-c${rank}"><rect x="${b.x - 4}" y="${b.top}" width="${b.w + 8}" height="${hgt}"/></clipPath>
      ${x ? `${carve(cx, ny, name, { size: rank === 1 ? 21 : 19, fill: x.you ? '#8A4A12' : '#4E2F12' })}${hgt > 50 ? carve(cx, ny + 22, `${Math.round(x.correct)}/${x.total} in ${clock(x.seconds)}`, { size: 14, weight: 800, fill: '#7A5230' }) : ''}`
        : carve(cx, ny + 2, 'Your name here?', { size: 21, weight: 700, font: 'Caveat, cursive', fill: '#8A5A2E' })}
      ${x ? rosette(cx, b.top - 9 - R[rank] * 1.25, R[rank], rank, 'pz') : `<g opacity=".7"><circle cx="${cx}" cy="${b.top - 9 - R[rank] * 1.25}" r="${R[rank]}" fill="rgba(255,255,255,.5)" stroke="#C9A77E" stroke-width="2" stroke-dasharray="5 4"/>${carve(cx, b.top - 9 - R[rank] * 1.25 + 8, '?', { size: 24, font: 'Caveat, cursive', fill: '#A77745' })}</g>`}
    </g>`;
  };
  const flags = Array.from({ length: 14 }, (_, i) => { const t = (i + 0.5) / 14, x = 8 + 424 * t, y = (1 - t) * (1 - t) * 12 + 2 * (1 - t) * t * 44 + t * t * 12; const c = ['#E8913F', '#7DB547', '#F6E3C8', '#F2BC3A'][i % 4]; return `<path d="M${x - 11} ${y}L${x + 11} ${y + 0.5}L${x} ${y + 22}Z" fill="${c}" stroke="rgba(110,70,30,.25)" stroke-width="1"/>`; }).join('');
  const lead = rows.find((y) => y.rank === 1);
  const label = `This week's top three: ${[1, 2, 3].map((r) => { const x = rows.find((y) => y.rank === r); return `${ord(r)}, ${x ? `${x.name}, ${Math.round(x.correct)} of ${x.total}` : 'free'}`; }).join('; ')}`;
  return h('div', { class: 'pz', role: 'img', 'aria-label': label }, svg(`<svg class="pz-scene" viewBox="0 0 440 310" aria-hidden="true">
    <defs><linearGradient id="pz-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EFCB98"/><stop offset="1" stop-color="#DDAF78"/></linearGradient></defs>
    <path d="M8 12Q220 76 432 12" fill="none" stroke="#8A5A2E" stroke-width="1.6"/>${flags}
    <ellipse cx="220" cy="296" rx="216" ry="14" fill="#4E8F2A"/><ellipse cx="220" cy="290" rx="216" ry="14" fill="#7DC447"/>
    ${block(2)}${block(3)}${block(1)}
    ${lead ? `<g class="hf-spark">${star(168, 76, 9)}${star(276, 88, 7, 0.85)}${star(262, 58, 5, 0.7)}</g>` : ''}
    <g fill="#3F8F2E">${[[30, 296], [110, 302], [410, 296], [340, 302], [220, 304]].map(([x, y]) => `<path d="M${x} ${y}q-2 -8 -6 -11q5 3 6 8q1 -7 4 -11q-1 6 0 11q3 -5 7 -8q-4 5 -5 11z"/>`).join('')}</g>
  </svg>`));
}

// ------------------------------------------------------------------ weekly challenge (My courses)
/** A line from KUDOG, in his handwriting, with his face. */
export function kudogNote(text) {
  return h('p', { class: 'kd-note' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, text));
}
// ------------------------------------------------------------------ My Weekly Challenge (its own page)
const ord = (n) => `${n}${(n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')}`;
const clock = (s) => (s == null ? '–' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
// A test account's name says so (only test accounts ever see other test accounts).
const who = (r) => (r.you ? `${r.name} (you)` : r.test ? `${r.name} (test)` : r.name);
const fig = (label, value, cls = '') => h('div', { class: `wc-fig ${cls}` }, h('span', null, label), h('b', null, value));

/** The live standing of the week: place, name, score, time; your row stands out. Refreshes itself while on screen. */
function standingCard(initial) {
  const card = h('section', { class: 'card wc-standing' });
  const draw = (st) => {
    const rows = st.rows || [];
    const medal = (r) => (r <= 3 ? h('span', { class: `wc-pl ro p${r}`, 'aria-label': ord(r) }, svg(`<svg viewBox="0 0 40 46" width="30" height="34" aria-hidden="true">${rosette(20, 17, 15, r, `t${r}`)}</svg>`)) : h('span', { class: 'wc-pl' }, String(r)));
    card.replaceChildren(...[
      h('h2', null, st.final ? 'This week\'s final results' : 'This week\'s standing'),
      h('p', { class: 'sub' }, 'Live until Sunday at 8:00 (Paris time), when the results are final and the top three get a card in My Collection. It updates every 30 seconds. Most correct answers first; the fastest time breaks a tie. Test accounts never appear.'),
      podiumViz(rows),
      rows.length ? h('ol', { class: 'wc-table', 'aria-label': 'Standing this week' }, rows.map((r) => h('li', { class: r.you ? 'is-you' : '' },
        medal(r.rank), h('span', { class: 'wc-name' }, who(r)), h('span', { class: 'wc-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${r.total ? Math.round((r.correct / r.total) * 100) : 0}%` })), h('span', { class: 'wc-score' }, `${Math.round(r.correct)}/${r.total}`), h('span', { class: 'wc-time' }, clock(r.seconds)))))
        : kudogNote('Nobody has played yet this week. First paw on the board?'),
      st.testView ? h('p', { class: 'wc-test' }, 'Test view: you see test accounts here. Real trainees never do, and test accounts never take a place in their ranking.') : null
    ].filter(Boolean));
  };
  draw(initial);
  const timer = setInterval(async () => {
    if (!card.isConnected) { clearInterval(timer); return; }
    try { draw(await api('GET', '/api/me/challenge/standing', undefined, { background: true })); } catch { /* keep the last one */ }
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

/** Hall of Fame: KUDOG's kennel. Every weekly champion gets a gold bone medal hung on its front, newest first; a
 *  blank bone waits for this week's name, and KUDOG peeks out of the door. */
// KUDOG's kennel, an original illustration in SVG (3/4 view): a garden island with grass, bushes and daisies, a plank
// kennel with a red standing-seam roof, a window, a hanging "Champions" sign under a bone, KUDOG in the arched door, his
// red bowl and a potted plant. The champions' gold bone medals hang on the wooden wall under it (warm.css).
// ---- Hall of Fame: KUDOG's kennel, where every weekly champion gets a gold bone medal nailed to the wood, for good.
// Built from the closed weeks (server/challenge.js hallOfFame), so each Sunday at 8:00 the new champion takes the place
// of honour under the gable and last week's moves onto the side wall. Free nails wait for the next names; when the
// wall is full, older champions go to the list under the kennel.
const xmlEsc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fitName = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
// A name engraved into a gold medal: a dark cut with a bright edge under it, sized to fit the bar of the bone.
// The recess the name is cut into: a slightly darker panel, shadowed along its top edge, lit along its bottom one.
const recess = (w, hgt) => `<rect x="${-w / 2}" y="${-hgt / 2}" width="${w}" height="${hgt}" rx="${hgt * 0.32}" fill="#E3AA2C"/>`
  + `<path d="M${-w / 2 + hgt * 0.3} ${-hgt / 2 + 1}H${w / 2 - hgt * 0.3}" stroke="#A8730C" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`
  + `<path d="M${-w / 2 + hgt * 0.3} ${hgt / 2 - 0.8}H${w / 2 - hgt * 0.3}" stroke="#FFF0A8" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>`;
const engrave = (x, y, name, width, max) => {
  const t = fitName(name, 14), size = Math.min(max, (width / Math.max(4, t.length)) * 1.85);
  return `<text x="${x}" y="${y + 0.9}" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-weight="900" font-size="${size.toFixed(1)}" letter-spacing=".3" fill="#FFF3B8">${xmlEsc(t)}</text>`
    + `<text x="${x}" y="${y}" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-weight="900" font-size="${size.toFixed(1)}" letter-spacing=".3" fill="#7A4A06" stroke="#5C3604" stroke-width=".35" paint-order="stroke">${xmlEsc(t)}</text>`;
};
const WALL = { A: [300, 232], B: [574, 192], C: [574, 404], D: [300, 446] };
const wallAt = (u, v) => { const l = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; const top = l(WALL.A, WALL.B, u), bot = l(WALL.D, WALL.C, u); return l(top, bot, v); };
const WALL_TILT = (Math.atan2(WALL.B[1] - WALL.A[1], WALL.B[0] - WALL.A[0]) * 180) / Math.PI;
export const HALL_SLOTS = [[0.18, 0.3], [0.5, 0.3], [0.82, 0.3], [0.18, 0.7], [0.5, 0.7], [0.82, 0.7]];

// A bone: drawn twice, outline first then fill, so the outline only shows on the outside.
function bone(w, hgt, fill, stroke, sw = 3) {
  const r = hgt * 0.34, kx = w / 2 - r, ky = hgt * 0.27;
  const parts = (f, st) => `<g fill="${f}" ${st}><circle cx="${-kx}" cy="${-ky}" r="${r}"/><circle cx="${-kx}" cy="${ky}" r="${r}"/><circle cx="${kx}" cy="${-ky}" r="${r}"/><circle cx="${kx}" cy="${ky}" r="${r}"/><rect x="${-kx}" y="${-hgt * 0.3}" width="${kx * 2}" height="${hgt * 0.6}"/></g>`;
  return parts(stroke, `stroke="${stroke}" stroke-width="${sw * 2}" stroke-linejoin="round"`) + parts(fill, '');
}
const star = (x, y, r, o = 1) => `<path d="M${x} ${y - r}Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z" fill="#FFD95A" opacity="${o}"/>`;

function hallScene(winners, st) {
  const daisy = (x, y, r = 5) => `<g transform="translate(${x} ${y})">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse rx="${r * 0.55}" ry="${r}" transform="rotate(${a}) translate(0 ${-r * 0.9})" fill="#fff"/>`).join('')}<circle r="${r * 0.55}" fill="#F2C230"/></g>`;
  const tuft = (x, y, s = 1) => `<path d="M${x} ${y}q${-3 * s} ${-9 * s} ${-7 * s} ${-12 * s}q${5 * s} ${3 * s} ${7 * s} ${9 * s}q${1 * s} ${-8 * s} ${5 * s} ${-13 * s}q${-1 * s} ${7 * s} 0 ${13 * s}q${3 * s} ${-6 * s} ${8 * s} ${-9 * s}q${-4 * s} ${5 * s} ${-5 * s} ${12 * s}z" fill="#3F8F2E"/>`;
  const [champ, ...rest] = winners;
  // Side wall: planks following the perspective, then the medals (or free nails) on them.
  const sidePlanks = Array.from({ length: 7 }, (_, i) => { const v = (i + 1) / 8; const [x1, y1] = wallAt(0, v), [x2, y2] = wallAt(1, v); return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#A9784A" stroke-width="2"/><path d="M${x1} ${y1 + 2}L${x2} ${y2 + 2}" stroke="#E0B47E" stroke-width="1" opacity=".6"/>`; }).join('');
  const grain = Array.from({ length: 9 }, (_, i) => { const u = 0.08 + i * 0.105, v = 0.1 + ((i * 37) % 80) / 100; const [x, y] = wallAt(u, v); return `<path d="M${x} ${y}q14 -3 26 -2" stroke="#B98654" stroke-width="1" fill="none" opacity=".55"/>`; }).join('');
  const slot = ([u, v], w) => {
    const [x, y] = wallAt(u, v);
    const g = (inner) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) skewY(${WALL_TILT.toFixed(2)})">${inner}</g>`;
    if (!w) return g(`<circle cx="0" cy="-24" r="3" fill="#6E4A2A"/><circle cx="-0.8" cy="-24.8" r="1" fill="#C79A6A"/>
      <g opacity=".75">${bone(76, 30, 'rgba(255,236,200,.35)', '#A77745', 0.9)}</g>
      <text x="0" y="7" text-anchor="middle" font-family="Caveat, cursive" font-size="22" font-weight="700" fill="#8A5A2E">?</text>`);
    return g(`<path d="M-14 -12L0 -27L14 -12" stroke="#C8352F" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-14 -12L0 -27L14 -12" stroke="#E85A50" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="-26" r="3" fill="#5E3E22"/>
      <ellipse cx="3" cy="5" rx="42" ry="17" fill="rgba(70,40,10,.22)"/>
      ${bone(80, 31, 'url(#hf-gold)', '#9A6A10', 1.3)}
      ${recess(56, 16)}
      ${engrave(0, 4.3, w.name, 50, 11.5)}
      ${carve(0, 30, w.when, { size: 9.5, weight: 800, fill: '#5E3A18', light: '#E9C08A' })}`);
  };
  const wall = HALL_SLOTS.map((p, i) => slot(p, rest[i])).join('');
  // Place of honour, under the gable: the newest champion, on a red ribbon, with sparkles.
  const honour = champ ? `<g class="hf-honour">
      <path d="M198 166L160 226M198 166L236 226" stroke="#C8352F" stroke-width="7" stroke-linecap="round"/><path d="M198 166L160 226M198 166L236 226" stroke="#E85A50" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="198" cy="166" r="5" fill="#5E3E22"/>
      <ellipse cx="202" cy="260" rx="82" ry="26" fill="rgba(70,40,10,.2)"/>
      <g transform="translate(198 250)">${bone(152, 56, 'url(#hf-gold)', '#9A6A10', 1.6)}${recess(100, 28)}
        ${engrave(0, 6.8, champ.name, 90, 18)}</g>
      <g transform="translate(198 304) rotate(-1.5)"><rect x="-84" y="-13" width="168" height="25" rx="4" fill="#8F5A2C" stroke="#6E4120" stroke-width="1.6"/>
        <text x="0" y="5" text-anchor="middle" font-family="Caveat, cursive" font-size="16.5" font-weight="700" fill="#FFEFD2">Champion, week of ${xmlEsc(champ.when)}</text></g>
      <g class="hf-spark">${star(112, 252, 11)}${star(286, 238, 9)}${star(276, 280, 7, 0.85)}${star(120, 284, 6, 0.8)}${star(246, 196, 5, 0.7)}</g>
    </g>` : `<g transform="translate(198 250)">${bone(152, 56, 'rgba(255,240,215,.3)', '#B98A58', 1.2)}<text x="0" y="7" text-anchor="middle" font-family="Caveat, cursive" font-size="22" font-weight="700" fill="#8A5A2E">Your name here?</text></g>
      <g transform="translate(198 304)"><rect x="-74" y="-13" width="148" height="25" rx="4" fill="#8F5A2C"/><text x="0" y="5" text-anchor="middle" font-family="Caveat, cursive" font-size="17" font-weight="700" fill="#FFEFD2">First champion: ${xmlEsc(st.final ? 'next Sunday' : 'this Sunday')}</text></g>`;
  const seams = Array.from({ length: 7 }, (_, i) => { const t = (i + 1) / 8; const x1 = 198 + (470 - 198) * t, y1 = 118 + (82 - 118) * t, x2 = 312 + (590 - 312) * t, y2 = 226 + (186 - 226) * t; return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#B8272A" stroke-width="3"/><path d="M${x1 + 2} ${y1}L${x2 + 2} ${y2}" stroke="#F47A70" stroke-width="1.2"/>`; }).join('');
  const frontPlanks = Array.from({ length: 10 }, (_, i) => { const y = 130 + i * 32; return `<path d="M90 ${y}L306 ${y + 16}" stroke="#C49564" stroke-width="2"/>`; }).join('');
  return `<svg class="hf-scene" viewBox="14 40 626 450" role="img" aria-label="KUDOG's kennel with the gold bone medals of the weekly champions">
  <defs>
    <radialGradient id="hf-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE9B8"/><stop offset=".6" stop-color="#FFF3DC" stop-opacity=".7"/><stop offset="1" stop-color="#FFF8EE" stop-opacity="0"/></radialGradient>
    <linearGradient id="hf-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE68C"/><stop offset=".45" stop-color="#F5C33B"/><stop offset="1" stop-color="#D79A16"/></linearGradient>
    <linearGradient id="hf-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0CC98"/><stop offset="1" stop-color="#DFB27A"/></linearGradient>
    <linearGradient id="hf-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D9A86F"/><stop offset="1" stop-color="#C99660"/></linearGradient>
    <linearGradient id="hf-roof" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2554C"/><stop offset="1" stop-color="#CF302E"/></linearGradient>
    <radialGradient id="hf-door" cx=".5" cy=".85" r=".9"><stop offset="0" stop-color="#5A3218"/><stop offset="1" stop-color="#2A1608"/></radialGradient>
    <clipPath id="hf-frontclip"><path d="M96 436V222L198 122L300 232V446z"/></clipPath>
  </defs>
  <circle cx="330" cy="240" r="250" fill="url(#hf-glow)"/>
  <g opacity=".35" stroke="#FFD27A" stroke-width="10" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${330 + Math.cos(a) * 150} ${230 + Math.sin(a) * 150}L${330 + Math.cos(a) * 215} ${230 + Math.sin(a) * 215}"/>`; }).join('')}</g>
  <ellipse cx="330" cy="452" rx="312" ry="34" fill="#4E8F2A"/><ellipse cx="330" cy="444" rx="312" ry="34" fill="#7DC447"/><ellipse cx="300" cy="440" rx="220" ry="18" fill="#8DD254" opacity=".6"/>
  <g fill="#3F8F2E"><circle cx="606" cy="392" r="34"/><circle cx="626" cy="412" r="24"/><circle cx="578" cy="414" r="22"/><circle cx="60" cy="404" r="26"/><circle cx="38" cy="420" r="20"/></g>
  <g fill="#5CAE3C"><circle cx="612" cy="384" r="18"/><circle cx="66" cy="398" r="14"/></g>
  <!-- side wall with the medals -->
  <path d="M300 232L574 192V404L300 446z" fill="url(#hf-side)"/>${sidePlanks}${grain}
  <path d="M300 232L574 192V404L300 446z" fill="none" stroke="#9C6B3C" stroke-width="2"/>
  <path d="M574 192V404" stroke="#B7834F" stroke-width="7"/>
  ${wall}
  <!-- front with the door -->
  <path d="M96 436V222L198 122L300 232V446z" fill="url(#hf-front)"/>
  <g clip-path="url(#hf-frontclip)">${frontPlanks}</g>
  <path d="M96 436V222L198 122L300 232V446z" fill="none" stroke="#B5844F" stroke-width="2"/>
  <path d="M300 232V446" stroke="#C89259" stroke-width="7"/><path d="M96 222V436" stroke="#E2B984" stroke-width="6"/>
  <path d="M160 442V376a38 38 0 0 1 76 0V444z" fill="#B98049"/>
  <path d="M166 442V376a32 32 0 0 1 64 0V444z" fill="url(#hf-door)"/>
  <!-- roof -->
  <path d="M198 118L470 82L592 188L314 228z" fill="url(#hf-roof)"/>${seams}
  <path d="M198 118L470 82L592 188L314 228z" fill="none" stroke="#A82224" stroke-width="2"/>
  <path d="M78 228L198 106L318 232L306 240L198 126L90 236z" fill="#E43C3A"/>
  <path d="M78 228L198 106L318 232" fill="none" stroke="#FF8A80" stroke-width="2.4" stroke-opacity=".8"/>
  <path d="M192 106L470 70L476 80L198 118z" fill="#F46660"/>
  ${honour}
  <!-- KUDOG, proud, by his kennel -->
  <image href="/kudog-sit.webp" x="-4" y="300" width="160" height="160"/>
  <!-- bowl, plant, daisies, grass -->
  <g transform="translate(274 466)"><ellipse cx="0" cy="5" rx="32" ry="7" fill="rgba(0,0,0,.18)"/><path d="M-27 -10h54l-6 14a5 5 0 0 1-5 4h-32a5 5 0 0 1-5-4z" fill="#E03634"/><ellipse cx="0" cy="-10" rx="27" ry="6" fill="#F25450"/><ellipse cx="0" cy="-10" rx="21" ry="4" fill="#7A4A26"/><g fill="#A8692F"><circle cx="-9" cy="-11" r="2.4"/><circle cx="-2" cy="-12" r="2.4"/><circle cx="6" cy="-11" r="2.4"/><circle cx="12" cy="-10" r="2.1"/></g></g>
  <g transform="translate(560 438)"><path d="M-15 -18h30l-4 20h-22z" fill="#C8643A"/><rect x="-16" y="-21" width="32" height="6" rx="2" fill="#D9774A"/><g fill="#4FA23A"><ellipse cx="-7" cy="-34" rx="5" ry="14" transform="rotate(-25 -7 -34)"/><ellipse cx="7" cy="-35" rx="5" ry="15" transform="rotate(22 7 -35)"/><ellipse cx="0" cy="-39" rx="4.5" ry="15"/></g></g>
  ${tuft(330, 462)}${tuft(470, 440, 1.1)}${tuft(520, 470)}${tuft(180, 470, 0.9)}${tuft(610, 450, 0.9)}
  ${daisy(372, 470)}${daisy(420, 456, 4.4)}${daisy(500, 474)}${daisy(600, 462, 4.2)}${daisy(236, 476, 4)}${daisy(170, 458, 4.4)}${daisy(458, 474, 3.8)}
</svg>`;
}

function hallCard(hall = [], st = {}) {
  const winners = hall.map((w) => ({ week: w.week, ...(w.podium.find((r) => r.rank === 1) || {}) })).filter((w) => w.name)
    .map((w) => ({ ...w, label: w.test ? `${w.name} (test)` : w.name, when: pweek(w.week) }));
  const shown = winners.slice(0, 1 + HALL_SLOTS.length), earlier = winners.slice(shown.length);
  const mine = winners.filter((w) => w.you).length, free = Math.max(0, HALL_SLOTS.length - (winners.length - 1));
  const say = mine ? `Your name is on my kennel${mine > 1 ? ` ${mine} times` : ''}, for good. I am so proud of you! Woof!`
    : !winners.length ? 'No champion yet. The very first name on my kennel could be yours.'
      : free > 0 ? `${free === 1 ? 'One free nail' : `${free} free nails`} on my kennel, waiting for a name. Will it be yours this Sunday?`
        : 'Every nail is taken… for now. Win this week and you take the place of honour!';
  return h('section', { class: 'card wc-hall' },
    h('h2', null, 'Hall of Fame'),
    h('p', { class: 'sub' }, 'Every weekly champion gets a gold bone medal nailed to KUDOG\'s kennel, for good. Results are final on Sunday at 8:00 (Paris time).'),
    h('div', { class: 'hf-wrap' }, svg(hallScene(shown, st))),
    kudogNote(say),
    earlier.length ? h('details', { class: 'hf-earlier' }, h('summary', null, `Earlier champions (${earlier.length})`),
      h('ul', null, earlier.map((w) => h('li', { class: w.you ? 'is-you' : '' }, h('b', null, who(w)), h('span', null, `Week of ${w.when}`))))) : null);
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
  const next = pday(c.standing.nextOpensAt), closes = `${pday(c.standing.closesAt)} at 8:00`;

  // Quick Learns: the questions missed in the initial assessment, a short reminder before the challenge.
  const missed = missedCount(data);
  const quickLearns = missed ? h('button', { type: 'button', class: 'kd-note kd-link', on: { click: () => modal('Quick Learns', h('div', { class: 'ql-body' }, questionsToReview(data)), { cls: 'wide ql-modal' }) } },
    h('img', { src: '/kudog-face.webp', alt: '' }), h('span', null, `Quick Learns: ${missed} question${missed > 1 ? 's' : ''} from your initial assessment to refresh before you start`)) : null;

  const congrats = (info) => {
    const r = info.run, st = info.standing || {}, rank = st.place?.rank ?? 1, of = st.place?.of ?? Math.max(1, (st.rows || []).length);
    kudogSays({ title: 'Congratulations!', mood: rank <= 3 ? 'excited' : 'happy',
      say: [rank === 1 ? 'Top of the board! Woof!' : rank <= 3 ? 'You are on the podium!' : 'Well played, good human!',
        `Your place can still change until ${closes}, when the results are final. Come back on ${next} for the next challenge.`],
      body: h('div', { class: 'wc-figs wc-congrats' }, fig('Your score', `${Math.round(r.correct)} of ${r.total}`), fig('Your time', clock(r.seconds)), fig('Your place right now', `${ord(rank)} of ${of}`, 'hl')),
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
        clearInterval(iv); showDone(r, { ...r, items }); replaceStanding(r.standing); const h2 = hallCard(r.hall, r.standing); hall.replaceWith(h2); hall = h2; congrats(r);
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
    h('div', { class: 'wc-grid' }, h('div', { class: 'wc-col' }, run, hall), standing));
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
