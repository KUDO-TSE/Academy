// Sessions: upload 1:1 and group session recordings or transcripts; the Academy finds the questions asked and
// the KUDO Trainer turns them into lesson FAQ entries or new check questions.
import { h, api, toast, modal, fmtDate, svg, importsHead, metaRow } from './ui.js';
import { tile, aicon } from './adm-ui.js';

const KIND = { one_to_one: '1:1', group: 'Group session', product: 'Product recording' };
const COV = { covered: ['green', 'Covered'], partly: ['amber', 'Partly covered'], gap: ['coral', 'Not covered'] };
const STATUS = { open: ['grey', 'To review'], faq: ['blue', 'Added as FAQ'], item: ['blue', 'Added as a question'], dismissed: ['grey', 'Dismissed'] };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Upload with progress (recordings can be large).
function upload(id, file, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('PUT', `/api/admin/sessions/${id}/file`);
    x.setRequestHeader('Content-Type', 'application/octet-stream'); x.setRequestHeader('X-Requested-With', 'academy');
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch { /* empty */ } x.status < 300 ? resolve(j) : reject(new Error(j.error || `Upload failed (${x.status})`)); };
    x.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'));
    x.send(file);
  });
}

/** Stacked bars: per module, questions covered / partly / not covered. */
function coverageChart(rows) {
  const sm = window.matchMedia?.('(max-width: 700px)').matches; const W = sm ? 360 : 760, rowH = 30, lab = sm ? 120 : 230, bw = W - lab - 40, H = rows.length * rowH + 28, max = Math.max(...rows.map((r) => r.questions), 1);
  let g = '';
  rows.forEach((r, i) => {
    const y = i * rowH + 4; let x = lab;
    g += `<text x="${lab - 10}" y="${y + 16}" font-size="12.5" font-weight="600" fill="var(--ink-900)" text-anchor="end">${esc(r.title.length > (sm ? 16 : 32) ? `${r.title.slice(0, sm ? 15 : 31)}…` : r.title)}</text>`;
    for (const [k, col] of [['gap', 'var(--coral)'], ['partly', 'var(--amber)'], ['covered', 'var(--c-2f7a45)']]) {
      const w = (r[k] / max) * bw; if (!w) continue;
      g += `<rect x="${x}" y="${y + 3}" width="${w}" height="18" fill="${col}" rx="3"><title>${esc(r.title)}: ${r[k]} ${k === 'gap' ? 'not covered' : k === 'partly' ? 'partly covered' : 'covered'}</title></rect>`; x += w;
    }
    g += `<text x="${x + 6}" y="${y + 16}" font-size="11.5" font-weight="700" fill="var(--ink-900)">${r.questions}</text>`;
  });
  return svg(`<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Questions from sessions by module">${g}</svg>`);
}

// The three kinds of recording, in the words an admin uses.
const KINDS = [
  ['product', 'Product recording', 'A new release or a new feature. The Academy learns it and proposes updates to the courses.', 'sparkle'],
  ['one_to_one', '1:1 with a trainee', 'Their questions, a recap to send them, and what it says about their level.', 'chat'],
  ['group', 'Group session', 'The questions people asked, and one recap sent to everyone who took part.', 'people'],
];
/** What to do next with a recording, in words, with a link when there is something to do. */
function nextStep(s) {
  if (s.status === 'processing' || s.status === 'uploaded') return h('span', { class: 'muted small' }, s.status === 'uploaded' ? 'Waiting for the file' : `Analyzing, ${s.progress || 0}%`);
  if (s.status === 'failed') return h('a', { href: `#session-${s.id}`, class: 'rec-next warn' }, 'Failed: see why');
  if (s.kind === 'product') return s.releaseStatus === 'applied' ? h('span', { class: 'rec-next done' }, 'Courses updated') : s.release_id ? h('a', { href: `#release-${s.release_id}`, class: 'rec-next todo' }, 'Review the course changes') : h('span', { class: 'muted small' }, 'Nothing to review');
  if (!(s.user_ids || []).length) return h('a', { href: `#session-${s.id}`, class: 'rec-next' }, 'Say who took part');
  if (s.recap_skipped_at && !s.recap_sent_at) return h('span', { class: 'muted small' }, 'No recap needed');
  return s.recap_sent_at ? h('span', { class: 'rec-next done' }, `Recap sent ${fmtDate(s.recap_sent_at)}`) : h('a', { href: `#session-${s.id}`, class: 'rec-next todo' }, s.recap ? 'Send the recap' : 'Write the recap');
}

export async function sessionsView() {
  const [list, ins, people] = await Promise.all([api('GET', '/api/admin/sessions'), api('GET', '/api/admin/sessions-insights'), api('GET', '/api/admin/trainees')]);
  // ---- Upload: first what it is, then only the fields that kind needs.
  let kind = sessionStorage.getItem('recKind') || 'product';
  const title = h('input', { type: 'text', maxlength: 200 });
  const date = h('input', { type: 'date', value: new Date().toISOString().slice(0, 10) });
  const video = h('input', { type: 'url', maxlength: 500, placeholder: 'https://… (optional)' });
  const one = h('select', { 'aria-label': 'Trainee' }, h('option', { value: '' }, 'Choose the trainee'), people.map((p) => h('option', { value: p.id }, p.name)));
  const picked = new Set();
  const search = h('input', { type: 'search', placeholder: 'Search a name', 'aria-label': 'Search a name' });
  const boxes = h('div', { class: 'rec-people' });
  const drawPeople = () => boxes.replaceChildren(...people.filter((p) => !search.value || p.name.toLowerCase().includes(search.value.toLowerCase())).map((p) =>
    h('label', { class: 'rec-person' }, h('input', { type: 'checkbox', checked: picked.has(p.id), on: { change: (e) => { if (e.target.checked) picked.add(p.id); else picked.delete(p.id); count.textContent = `${picked.size} selected`; } } }), p.name)));
  const count = h('span', { class: 'muted small' }, '0 selected');
  search.addEventListener('input', drawPeople); drawPeople();
  const file = h('input', { type: 'file', accept: '.vtt,.docx,.txt,.srt,.mp4,.m4a,.mp3,.wav,.webm,.ogg,.mov,.aac' });
  const bar = h('div', { class: 'ph-bar', hidden: true }, h('i', { style: 'width:0%' }));
  const go = h('button', { class: 'btn primary', type: 'button' });
  const fields = h('div');
  const choices = h('div', { class: 'rec-kinds', role: 'radiogroup', 'aria-label': 'What is the recording?' });
  const drawForm = () => {
    sessionStorage.setItem('recKind', kind);
    choices.replaceChildren(...KINDS.map(([k, l, d, ic]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(kind === k), class: `rec-kind ${kind === k ? 'on' : ''}`, on: { click: () => { kind = k; drawForm(); } } },
      aicon(ic, 20), h('b', null, l), h('span', null, d))));
    title.placeholder = kind === 'product' ? 'For example: Release 4.12, new glossary actions' : kind === 'one_to_one' ? 'For example: 1:1 with Ana, Teams and Zoom' : 'For example: Group session, Hybrid meetings';
    fields.replaceChildren(
      h('label', { class: 'f' }, h('span', { class: 'l' }, 'Title'), title),
      h('label', { class: 'f' }, h('span', { class: 'l' }, kind === 'product' ? 'Release or recording date' : 'Date of the session'), date),
      kind === 'one_to_one' ? h('label', { class: 'f' }, h('span', { class: 'l' }, 'Trainee'), one) : null,
      kind === 'group' ? h('div', { class: 'f' }, h('span', { class: 'l' }, 'Who took part ', count), search, boxes) : null,
      kind === 'product' ? h('label', { class: 'f' }, h('span', { class: 'l' }, 'Where the video lives'), video, h('span', { class: 'hint' }, 'A SharePoint or Vimeo link. The Academy doesn\'t keep video files, so this link is what trainees open if you add the video to a course.')) : null,
      h('label', { class: 'f' }, h('span', { class: 'l' }, 'Transcript or recording'), file,
        h('span', { class: 'hint' }, kind === 'product' ? 'The Teams or Stream transcript is fastest. A video or audio file also works: it\'s transcribed here, then deleted.' : 'Best: the Teams transcript (.vtt or .docx), instant and it knows who spoke. A recording also works: it\'s transcribed here, then deleted.')));
    go.textContent = kind === 'product' ? 'Upload and propose course updates' : 'Upload and analyze';
  };
  drawForm();
  go.addEventListener('click', async () => {
    const f = file.files[0]; if (!f) return toast('Choose a file first.', true);
    const ids = kind === 'one_to_one' ? (one.value ? [Number(one.value)] : []) : kind === 'group' ? [...picked] : [];
    if (kind === 'one_to_one' && !ids.length) return toast('Choose the trainee.', true);
    go.disabled = true; bar.hidden = false;
    try {
      const { id } = await api('POST', '/api/admin/sessions', { kind, title: title.value || f.name, happened_on: date.value, user_ids: ids, filename: f.name, video_url: kind === 'product' ? video.value.trim() : '' });
      await upload(id, f, (p) => { bar.firstChild.style.width = `${Math.round(p * 100)}%`; });
      toast('Uploaded. The analysis runs in the background.');
      location.hash = `session-${id}`;
    } catch (e) { toast(e.message, true); go.disabled = false; }
  });

  const todoProduct = list.sessions.filter((s) => s.kind === 'product' && s.releaseStatus === 'review');
  const todoRecap = list.sessions.filter((s) => s.kind !== 'product' && s.status === 'ready' && (s.user_ids || []).length && !s.recap_sent_at && !s.recap_skipped_at && !s.testOnly);
  const todoFailed = list.sessions.filter((s) => s.status === 'failed');
  const todo = [...todoFailed, ...todoProduct, ...todoRecap];
  const label = (k) => KINDS.find((x) => x[0] === k)?.[1] || k;
  return h('div', { class: 'page rec-page' },
    ...importsHead('sessions', 'Upload a product recording, a 1:1 or a group session. The Academy learns new features and proposes course updates, finds the questions people asked, and drafts a recap for the people in the session. Nothing reaches trainees until you approve it.'),
    h('div', { class: 'at-row' },
      tile('sparkle', ins.productToReview, 'course reviews waiting', 'From product recordings', { tone: 'brown' }),
      tile('chat', ins.recapsToSend, 'recaps to send', 'After 1:1s and group sessions', { tone: 'blue' }),
      tile('alert', ins.open, 'questions to look at', 'Not or partly covered yet', { tone: 'coral' }),
      tile('check', ins.published, 'added to the Academy', 'FAQ entries and check questions', { tone: 'green' })),
    todo.length ? h('section', { class: 'card rec-todo' }, h('h2', null, 'Waiting for you'),
      h('ul', null, todo.slice(0, 6).map((s) => h('li', null, h('span', { class: 'rec-k' }, label(s.kind)), h('b', null, s.title), h('span', { class: 'muted small' }, fmtDate(s.happened_on)), nextStep(s))))) : null,
    h('div', { class: 'grid g-8-4', style: 'margin-top:16px' },
      h('section', { class: 'card rec-up' }, h('h2', null, 'Add a recording'), h('p', { class: 'sub' }, 'What is it?'), choices, fields, bar, go),
      h('section', { class: 'card' }, h('h2', null, 'How each kind is used'),
        h('ol', { class: 'rec-how' },
          h('li', null, h('b', null, 'Product recording. '), 'The Academy lists what the video shows, finds the lesson lines and questions it changes, and drafts new lines, FAQ entries, check questions and the video link for each course. You tick what to keep and apply. You can undo it.'),
          h('li', null, h('b', null, '1:1. '), 'You get their questions with the answer given, a recap to edit and send them, and what the session says about their level. Their profile shows it at a glance.'),
          h('li', null, h('b', null, 'Group session. '), 'Same questions and recap, sent to everyone who took part. Questions that come back across sessions are the best candidates for new content.')))),
    h('div', { class: 'grid g-8-4', style: 'margin-top:16px' },
      h('div', { class: 'card' }, h('h2', null, 'What people ask, by course'), h('p', { class: 'sub' }, 'Green: the Academy already covers it. Yellow: partly. Coral: not covered yet, the best candidates for new content.'),
        ins.byModule.length ? coverageChart(ins.byModule) : h('div', { class: 'muted' }, 'Appears after the first 1:1 or group session is analyzed.')),
      publishedCard()),
    ins.recurring.length ? h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'Questions that keep coming back'),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Question', 'Course', 'Times', 'Sessions', ''].map((x) => h('th', null, x)))),
        h('tbody', null, ins.recurring.map((r) => h('tr', null, h('td', null, r.q), h('td', null, r.module), h('td', { class: 'num' }, r.count), h('td', { class: 'num' }, r.sessions),
          h('td', null, r.gap ? 'Not covered yet. ' : '', h('a', { href: `#session-${r.example.session}` }, 'Open')))))))) : null,
    allRecordings(list.sessions, label));
}

/** Every recording, with filters by kind and by what's left to do, and a name search. */
function allRecordings(rows, label) {
  let kind = '', todo = false, q = '';
  const body = h('div');
  const pending = (s) => s.status === 'failed' || (s.kind === 'product' ? s.releaseStatus === 'review' : s.status === 'ready' && (s.user_ids || []).length && !s.recap_sent_at && !s.recap_skipped_at);
  const draw = () => {
    const shown = rows.filter((s) => (!kind || s.kind === kind) && (!todo || pending(s)) && (!q || `${s.title} ${s.people.join(' ')}`.toLowerCase().includes(q)));
    body.replaceChildren(shown.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Recording', 'Date', 'Who', 'Next step'].map((x) => h('th', null, x)))),
      h('tbody', null, shown.map((s) => h('tr', null, h('td', null, h('a', { href: `#session-${s.id}` }, s.title), h('div', { class: 'muted small' }, label(s.kind), s.testOnly ? ', test accounts only' : '')), h('td', null, fmtDate(s.happened_on)),
        h('td', null, s.kind === 'product' ? 'Everyone' : s.people.length ? h('span', null, ...s.people.flatMap((n, i) => [i ? ', ' : '', h('a', { href: `#person-${s.peopleIds[i]}` }, n)])) : 'Nobody yet'), h('td', null, nextStep(s)))))))
      : h('div', { class: 'muted' }, rows.length ? 'Nothing matches.' : 'No recording yet. Add the first one above.'));
  };
  const chip = (k, l) => h('button', { type: 'button', class: `rec-chip ${kind === k ? 'on' : ''}`, 'aria-pressed': String(kind === k), on: { click: (e) => { kind = k; e.currentTarget.parentElement.querySelectorAll('.rec-chip').forEach((b) => { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); draw(); } } }, l);
  draw();
  return h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'All recordings'),
    h('div', { class: 'rec-filters' }, h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, chip('', 'All'), chip('product', 'Product'), chip('one_to_one', '1:1'), chip('group', 'Group')),
      h('label', { class: 'tm-check' }, h('input', { type: 'checkbox', on: { change: (e) => { todo = e.target.checked; draw(); } } }), 'Only what\'s left to do'),
      h('input', { type: 'search', placeholder: 'Search a title or a name', 'aria-label': 'Search a title or a name', on: { input: (e) => { q = e.target.value.toLowerCase(); draw(); } } })),
    body);
}

// ------------------------------------------------------------------ one session
function faqForm(f, s, done) {
  const mod = h('select', null, s.modules.map((m) => h('option', { value: m.key, selected: m.key === f.module }, m.title)));
  const qn = h('textarea', { rows: 2 }, f.q); const an = h('textarea', { rows: 5 }, f.answer || '');
  modal('Add to the lesson as a FAQ', h('div', null, h('p', { class: 'muted small' }, 'Trainees see it in the lesson under "Asked in sessions", without any name. Rewrite the answer as you want it to read.'),
    h('label', { class: 'f' }, h('span', { class: 'l' }, 'Module'), mod), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Question'), qn), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Answer'), an)),
  { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn primary', on: { click: async () => {
    try { await api('POST', '/api/admin/field-notes', { kind: 'faq', module: mod.value, question: qn.value, answer: an.value, session_id: s.id, finding_id: f.id }); close(); toast('Added to the lesson'); done(); } catch (e) { toast(e.message, true); }
  } } }, 'Publish')] });
}
function itemForm(f, s, done) {
  const mod = h('select', null, s.modules.map((m) => h('option', { value: m.key, selected: m.key === f.module }, m.title)));
  const obj = h('select', null, h('option', { value: '' }, 'Objective (optional)'));
  const fillObj = () => obj.replaceChildren(h('option', { value: '' }, 'Objective (optional)'), ...(s.modules.find((m) => m.key === mod.value)?.objectives || []).map((o, i) => h('option', { value: i }, `O${i + 1}: ${o}`)));
  mod.addEventListener('change', fillObj); fillObj();
  const qn = h('textarea', { rows: 2 }, f.q);
  const first = (f.answer || '').split(/(?<=[.!?])\s+/)[0] || '';
  const opts = [0, 1, 2, 3].map((i) => h('input', { type: 'text', maxlength: 200, value: i === 0 ? first.slice(0, 200) : '', placeholder: i === 0 ? 'The right answer' : `A wrong answer someone could believe (${i})` }));
  const radios = opts.map((_, i) => h('input', { type: 'radio', name: 'correct', checked: i === 0, 'aria-label': `Option ${i + 1} is correct` }));
  const why = h('textarea', { rows: 3 }, f.answer || '');
  modal('Make it a check question', h('div', null,
    h('p', { class: 'muted small' }, 'It joins the module\'s checks straight away. Write wrong answers that a trainee could really believe, about as long as the right one, so the answer isn\'t given away.'),
    h('label', { class: 'f' }, h('span', { class: 'l' }, 'Module'), mod), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Objective it tests'), obj),
    h('label', { class: 'f' }, h('span', { class: 'l' }, 'Question'), qn),
    h('div', { class: 'f' }, h('span', { class: 'l' }, 'Options (tick the right one)'), ...opts.map((o, i) => h('div', { class: 'row', style: 'gap:8px;margin-bottom:6px' }, radios[i], o))),
    h('label', { class: 'f' }, h('span', { class: 'l' }, 'Why (shown after answering)'), why)),
  { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn primary', on: { click: async () => {
    try {
      await api('POST', '/api/admin/field-notes', { kind: 'item', module: mod.value, question: qn.value, options: opts.map((o) => o.value), correct: radios.findIndex((r) => r.checked), answer: why.value, obj: obj.value === '' ? null : Number(obj.value), session_id: s.id, finding_id: f.id });
      close(); toast('Added to the checks'); done();
    } catch (e) { toast(e.message, true); }
  } } }, 'Add to the checks')] });
}

export async function sessionView(id) {
  const s = await api('GET', `/api/admin/sessions/${id}`);
  if (s.kind === 'product') return productView(s);
  const box = h('div', { class: 'page' });
  const reload = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  const act = async (fid, body) => { try { await api('POST', `/api/admin/sessions/${s.id}/findings/${fid}`, body); reload(); } catch (e) { toast(e.message, true); } };
  if (s.status === 'processing' || s.status === 'uploaded') setTimeout(() => { if (location.hash === `#session-${id}`) reload(); }, 5000);

  const modTitle = Object.fromEntries(s.modules.map((m) => [m.key, m.title]));
  const findings = [...s.findings].sort((a, b) => ({ gap: 0, partly: 1, covered: 2 }[a.coverage] - { gap: 0, partly: 1, covered: 2 }[b.coverage]) || (b.seenBefore - a.seenBefore));
  const byMod = [...new Set(findings.map((f) => f.module))];
  const card = (f) => h('div', { class: `finding ${f.status !== 'open' ? 'settled' : ''}` },
    h('div', { class: 'row spread', style: 'gap:8px;flex-wrap:wrap' },
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, h('span', { class: `chip ${COV[f.coverage][0]}` }, COV[f.coverage][1]), h('span', { class: `chip ${STATUS[f.status][0]}` }, STATUS[f.status][1]),
        f.seenBefore ? h('span', { class: 'chip amber' }, 'Asked before') : null, h('span', { class: 'muted small' }, f.role === 'host' ? 'You asked' : f.asker ? `Asked by ${f.asker}` : 'Asked in the session')),
      h('select', { class: 'sm', 'aria-label': 'Module', on: { change: (e) => act(f.id, { action: 'module', module: e.target.value }) } }, s.modules.map((m) => h('option', { value: m.key, selected: m.key === f.module }, m.title)))),
    h('div', { class: 'f-q' }, f.q),
    f.answer ? h('div', { class: 'f-a' }, h('b', null, 'Answer given: '), f.answer) : null,
    h('div', { class: 'muted small' }, h('b', null, `Closest in the Academy (${f.match.where}): `), f.match.text),
    f.status === 'open' ? h('div', { class: 'row', style: 'gap:6px;margin-top:8px;flex-wrap:wrap' },
      h('button', { class: 'btn sm primary', on: { click: () => faqForm(f, s, reload) } }, 'Add to lesson (FAQ)'),
      h('button', { class: 'btn sm', on: { click: () => itemForm(f, s, reload) } }, 'Make a check question'),
      h('button', { class: 'btn sm', on: { click: () => act(f.id, { action: 'dismiss' }) } }, 'Dismiss'))
      : f.status === 'dismissed' ? h('button', { class: 'btn sm', style: 'margin-top:8px', on: { click: () => act(f.id, { action: 'reopen' }) } }, 'Reopen') : null);

  const signalsBox = s.signals.length && s.people.length === 1 ? h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, `What this 1:1 says about ${s.people[0].name}`),
    h('p', { class: 'sub' }, 'Suggested from the transcript. Adding them as an input updates their levels; if their plan needs to change, it becomes a draft for you to approve.'),
    s.signals.map((x) => h('div', { class: 'row', style: 'gap:8px;padding:4px 0' }, h('span', { class: `chip ${{ gap: 'coral', developing: 'amber', solid: 'green' }[x.rating]}` }, x.rating), h('b', null, x.label || x.scenario), h('span', { class: 'muted small' }, `“${x.example}”`))),
    h('button', { class: 'btn primary', style: 'margin-top:8px', on: { click: async () => {
      try { const r = await api('POST', `/api/admin/trainees/${s.people[0].id}/inputs`, { kind: 'one_to_one', title: s.title, happened_on: String(s.happened_on).slice(0, 10), body: `From the session "${s.title}" (Sessions page).`, signals: s.signals.map(({ scenario, rating }) => ({ scenario, rating, note: 'From a session transcript' })) }); toast(r.planChanged ? 'Added. Their plan changed: approve it on their page.' : 'Added to their inputs'); } catch (e) { toast(e.message, true); }
    } } }, `Add to ${s.people[0].name.split(' ')[0]}'s inputs`)) : null;

  box.append(...[
    h('div', { class: 'page-head' }, h('div', null, h('a', { href: '#sessions', class: 'muted small' }, 'Back to Session recordings'), h('h1', null, s.title),
      h('p', null, metaRow([KIND[s.kind], fmtDate(s.happened_on), s.people.length ? h('span', null, ...s.people.flatMap((p, i) => [i ? ', ' : '', h('a', { href: `#person-${p.id}` }, p.name)])) : 'Nobody picked yet', s.duration_s ? `${Math.round(s.duration_s / 60)} min` : null]))),
    h('div', { class: 'row', style: 'gap:8px' }, s.kind === 'product' ? null : h('button', { class: 'btn', on: { click: () => peopleFlow(s, () => window.dispatchEvent(new HashChangeEvent('hashchange'))) } }, 'Who took part'), h('button', { class: 'btn', on: { click: () => deleteFlow(s) } }, 'Delete session'))),
    s.status === 'processing' || s.status === 'uploaded' ? h('div', { class: 'card' }, h('div', { class: 'processing' }, h('span', { class: 'spin' }), `Analysing… ${s.progress || 0}%. This page refreshes by itself.`), h('div', { class: 'ph-bar' }, h('i', { style: `width:${s.progress || 0}%` }))) : null,
    s.status === 'failed' ? h('div', { class: 'card warn-card' }, h('b', null, 'The analysis failed. '), s.error) : null,
    s.status === 'ready' ? h('div', { class: 'grid g4' },
      ...['gap', 'partly', 'covered'].map((k) => h('div', { class: 'card kpi' }, h('div', { class: 'label' }, COV[k][1]), h('div', { class: 'value' }, findings.filter((f) => f.coverage === k).length), h('div', { class: 'note' }, k === 'gap' ? 'Candidates for new content' : k === 'partly' ? 'Worth a clearer lesson' : 'Already in the Academy'))),
      h('div', { class: 'card kpi' }, h('div', { class: 'label' }, 'Added'), h('div', { class: 'value' }, findings.filter((f) => f.status === 'faq' || f.status === 'item').length), h('div', { class: 'note' }, 'FAQ entries and questions'))) : null,
    recapCard(s, reload),
    signalsBox,
    s.status === 'ready' ? (findings.length ? byMod.map((k) => h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, modTitle[k] || k), findings.filter((f) => f.module === k).map(card)))
      : h('div', { class: 'card empty', style: 'margin-top:16px' }, h('b', null, 'No product question found'), 'The transcript didn\'t contain questions about KUDO scenarios.')) : null,
    s.transcript ? h('details', { class: 'card', style: 'margin-top:16px' }, h('summary', null, 'Transcript'), h('div', { class: 'pre', style: 'max-height:420px;overflow:auto' }, s.transcript)) : null].flat().filter(Boolean));
  return box;
}
// ------------------------------------------------------------------ a product recording
function productView(s) {
  const reload = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  if (s.status === 'processing' || s.status === 'uploaded') setTimeout(() => { if (location.hash === `#session-${s.id}`) reload(); }, 5000);
  const r = s.release;
  const link = h('input', { type: 'url', value: s.video_url || '', placeholder: 'https://…', 'aria-label': 'Video link' });
  const saveLink = h('button', { class: 'btn sm', type: 'button', on: { click: async () => { try { await api('PUT', `/api/admin/sessions/${s.id}/video`, { url: link.value.trim() }); toast('Link saved'); } catch (e) { toast(e.message, true); } } } }, 'Save the link');
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('a', { href: '#sessions', class: 'muted small' }, 'Back to Session recordings'), h('h1', null, s.title),
      h('p', null, metaRow(['Product recording', fmtDate(s.happened_on), s.duration_s ? `${Math.round(s.duration_s / 60)} min` : null]))),
    h('div', { class: 'row', style: 'gap:8px' }, s.kind === 'product' ? null : h('button', { class: 'btn', on: { click: () => peopleFlow(s, () => window.dispatchEvent(new HashChangeEvent('hashchange'))) } }, 'Who took part'), h('button', { class: 'btn', on: { click: () => deleteFlow(s) } }, 'Delete recording'))),
    s.status === 'processing' || s.status === 'uploaded' ? h('div', { class: 'card' }, h('div', { class: 'processing' }, h('span', { class: 'spin' }), `Reading the recording… ${s.progress || 0}%. This page refreshes by itself.`), h('div', { class: 'ph-bar' }, h('i', { style: `width:${s.progress || 0}%` }))) : null,
    s.status === 'failed' ? h('div', { class: 'card warn-card' }, h('b', null, 'The analysis failed. '), s.error) : null,
    r ? h('section', { class: 'card rec-hero' },
      h('div', null, h('h2', null, r.status === 'applied' ? 'The courses are updated' : `${r.items} thing${r.items > 1 ? 's' : ''} the Academy learned from this recording`),
        h('p', null, r.status === 'applied' ? `Applied ${fmtDate(r.applied_at)}. You can open the review to see or undo what changed.`
          : `It concerns ${r.modules.join(', ') || 'no course yet'}. ${r.strong ? `${r.strong} lesson line${r.strong > 1 ? 's or questions look' : ' or question looks'} out of date. ` : ''}For each item the Academy drafted what to change in the course: Learn (lesson lines, FAQ, the video), Practice and stories to check, and the checks (new questions, questions to retire). Nothing changes until you apply.`),
        r.fallback ? h('p', { class: 'muted small' }, 'Claude couldn\'t read this recording, so the Academy\'s own rules drafted the changes. They are simpler: check each one.') : r.by === 'academy' ? h('p', { class: 'muted small' }, 'Drafted by the Academy\'s own rules. With Claude switched on (a key added in Railway), the drafts are richer: lesson lines and check questions are written for you.') : null),
      h('a', { class: 'btn primary', href: `#release-${r.id}` }, r.status === 'applied' ? 'Open the review' : 'Review and apply the changes')) : null,
    s.status === 'ready' || s.status === 'failed' ? h('section', { class: 'card' }, h('h2', null, 'The video'),
      h('p', { class: 'sub' }, 'Paste where the video lives. In the review you can add it to the Learn resources of each course it concerns, or make it the course video.'), h('div', { class: 'row', style: 'gap:8px' }, link, saveLink)) : null,
    s.transcript ? h('details', { class: 'card', style: 'margin-top:16px' }, h('summary', null, 'Transcript'), h('div', { class: 'pre', style: 'max-height:420px;overflow:auto' }, s.transcript)) : null);
}

/** Delete a recording: the admin decides what happens to a sent recap and to a course review still waiting. */
function deleteFlow(s) {
  const sent = (s.recipients || []).filter((p) => p.received).length;
  const rev = s.release && s.release.status === 'review';
  const recaps = h('select', { 'aria-label': 'The recap' }, h('option', { value: 'withdraw' }, 'Take it back from their Home'), h('option', { value: 'keep' }, 'Leave it on their Home'));
  const review = h('select', { 'aria-label': 'The course review' }, h('option', { value: 'delete' }, 'Delete it too'), h('option', { value: 'keep' }, 'Keep it, to review later'));
  modal(`Delete "${s.title}"?`, h('div', null,
    h('p', null, 'The transcript and the questions found are deleted. FAQ entries and check questions already added to the Academy stay.'),
    sent ? h('label', { class: 'f' }, h('span', { class: 'l' }, `The recap ${sent} ${sent > 1 ? 'people have' : 'person has'} received`), recaps) : null,
    rev ? h('label', { class: 'f' }, h('span', { class: 'l' }, 'The course review it proposed (not applied yet)'), review) : null,
    s.release && s.release.status === 'applied' ? h('p', { class: 'muted small' }, 'The course changes it applied stay. You can still undo them from KUDO News.') : null),
  { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn danger', on: { click: async () => {
    const qs = new URLSearchParams(); if (sent) qs.set('recaps', recaps.value); if (rev) qs.set('review', review.value);
    try { await api('DELETE', `/api/admin/sessions/${s.id}?${qs}`); close(); toast('Deleted'); location.hash = 'sessions'; } catch (e) { toast(e.message, true); }
  } } }, 'Delete')] });
}

/** Change who took part. Someone taken off loses the recap they received. */
function peopleFlow(s, reload) {
  api('GET', '/api/admin/trainees').then((all) => {
    const picked = new Set(s.people.map((p) => p.id));
    const one = s.kind === 'one_to_one';
    const list = h('div', { class: 'rec-people', style: 'max-height:320px' }, all.map((p) => h('label', { class: 'rec-person' },
      h('input', { type: one ? 'radio' : 'checkbox', name: 'who', checked: picked.has(p.id), on: { change: (e) => { if (one) picked.clear(); if (e.target.checked) picked.add(p.id); else picked.delete(p.id); } } }), p.name)));
    modal('Who took part', h('div', null, h('p', { class: 'muted small' }, 'Someone you take off loses the recap they received, if one was sent.'), list),
      { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn primary', on: { click: async () => {
        try { const r = await api('PUT', `/api/admin/sessions/${s.id}/people`, { user_ids: [...picked] }); close(); toast(r.removed ? `Saved. The recap was taken back from ${r.removed} ${r.removed > 1 ? 'people' : 'person'}.` : 'Saved'); reload(); } catch (e) { toast(e.message, true); }
      } } }, 'Save')] });
  }).catch((e) => toast(e.message, true));
}

/** What the trainee will see, from the text in the editor right now. */
function recapPreview(body, title, date) {
  const list = (t, arr) => (arr.length ? h('div', { class: 'rcp-part' }, h('h4', null, t), h('ul', null, arr.map((x) => h('li', null, x)))) : null);
  return h('div', { class: 'rcp-card rcp-preview' }, h('p', { class: 'muted small' }, 'This is what they see on Home, under "From your sessions".'),
    h('div', { class: 'rcp is-new' }, h('p', null, h('b', null, title), h('span', { class: 'muted small' }, ` ${fmtDate(date)}, new`)),
      body.summary ? h('p', null, body.summary) : null, list('Key takeaways', body.takeaways),
      body.answers.length ? h('div', { class: 'rcp-part' }, h('h4', null, 'Your questions'), ...body.answers.map((a) => h('div', { class: 'rcp-qa' }, h('b', null, a.q), h('p', null, a.a)))) : null,
      list('Next steps', body.next)));
}

// ------------------------------------------------------------------ the recap of a 1:1 or group session
function recapCard(s, reload) {
  if (s.status !== 'ready') return null;
  const box = h('section', { class: 'card rec-recap' });
  const who = s.people.map((p) => p.name.split(' ')[0]);
  let since = s.recap_updated_at || null;
  const conflict = (e) => { toast(e.message, true); };
  const status = () => {
    const parts = [];
    if (s.recap_sent_at) parts.push(`Sent ${fmtDate(s.recap_sent_at)}${s.recap_sent_by ? ` by ${s.recap_sent_by}` : ''}.`);
    if (s.recap_updated_at && s.recap_updated_by) parts.push(`Last changed ${fmtDate(s.recap_updated_at)} by ${s.recap_updated_by}.`);
    return parts.join(' ');
  };
  // Who received it and who has opened it.
  const readList = () => ((s.recipients || []).some((p) => p.received) ? h('ul', { class: 'rec-read' }, s.recipients.map((p) => h('li', null,
    h('a', { href: `#person-${p.id}` }, p.name), h('span', { class: p.seen_at ? 'ok' : p.received ? 'wait' : 'muted' }, p.seen_at ? `Read ${fmtDate(p.seen_at)}` : p.received ? 'Not opened yet' : 'Not sent to them')))) : null);
  const draftBtn = (label, cls = 'btn') => h('button', { class: cls, type: 'button', on: { click: async (e) => {
    if (s.recap?.edited && !window.confirm('Draft again? Your edits to this recap are replaced by a new draft.')) return;
    const b = e.currentTarget; b.disabled = true; b.textContent = 'Drafting…';
    try { const r = await api('POST', `/api/admin/sessions/${s.id}/recap/draft`, { since }); s.recap = r.recap; since = r.recap_updated_at; s.recap_skipped_at = null; draw(r.recap); }
    catch (err) { conflict(err); b.disabled = false; b.textContent = label; }
  } } }, label);
  const skipBtn = () => h('button', { class: 'btn', type: 'button', on: { click: async () => { try { await api('POST', `/api/admin/sessions/${s.id}/recap/skip`, { skip: !s.recap_skipped_at }); toast(s.recap_skipped_at ? 'It asks for a recap again' : 'Marked as not needed: it leaves Today'); reload(); } catch (e) { toast(e.message, true); } } } }, s.recap_skipped_at ? 'A recap is needed after all' : 'No recap needed');
  const draw = (recap) => {
    if (!recap) {
      box.replaceChildren(h('div', { class: 'rec-recap-h' }, h('div', null, h('h2', null, 'Recap for ', who.length ? who.join(', ') : 'the people in the session'),
        h('p', { class: 'rec-status' }, s.recap_skipped_at ? `Marked as not needed ${fmtDate(s.recap_skipped_at)}.` : 'Key takeaways, the answers to their questions and the next steps, drafted from the session. You edit it, check the preview, then send it: they find it on Home.')),
      h('div', { class: 'row', style: 'gap:8px' }, skipBtn(), draftBtn('Draft the recap', 'btn primary'))));
      return;
    }
    const sum = h('textarea', { rows: 2, 'aria-label': 'Summary' }); sum.value = recap.summary || '';
    const listEd = (arr, ph) => { const ta = h('textarea', { rows: Math.max(3, arr.length + 1), placeholder: ph }); ta.value = arr.join('\n'); return ta; };
    const tk = listEd(recap.takeaways || [], 'One takeaway per line');
    const nx = listEd(recap.next || [], 'One next step per line');
    const qa = h('div', { class: 'rec-qa' });
    const answers = (recap.answers || []).map((a) => ({ ...a }));
    const drawQa = () => qa.replaceChildren(...answers.map((a, i) => h('div', { class: 'rec-qa-row' },
      h('input', { type: 'text', value: a.q, 'aria-label': `Question ${i + 1}`, on: { input: (e) => { a.q = e.target.value; } } }),
      h('textarea', { rows: 2, 'aria-label': `Answer ${i + 1}`, on: { input: (e) => { a.a = e.target.value; } } }, a.a),
      h('button', { class: 'btn sm', type: 'button', on: { click: () => { answers.splice(i, 1); drawQa(); } } }, 'Remove'))),
    h('button', { class: 'btn sm', type: 'button', on: { click: () => { answers.push({ q: '', a: '' }); drawQa(); } } }, 'Add a question'));
    drawQa();
    const lines = (ta) => ta.value.split('\n').map((x) => x.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
    const body = () => ({ summary: sum.value.trim(), takeaways: lines(tk), next: lines(nx), answers: answers.filter((a) => a.q.trim() && a.a.trim()) });
    const save = async (quiet = false) => { const r = await api('PUT', `/api/admin/sessions/${s.id}/recap`, { ...body(), since }); s.recap = r.recap; since = r.recap_updated_at; if (!quiet) toast('Recap saved'); return r; };
    // Recipients: everyone ticked by default.
    // After people were added, only those who haven't received it are ticked; otherwise everyone.
    const fresh = (s.recipients || []).filter((p) => !p.received).map((p) => p.id);
    const to = new Set(fresh.length && fresh.length < s.people.length ? fresh : s.people.map((p) => p.id));
    const send = () => {
      if (!s.people.length) return;
      const ticks = h('div', { class: 'rec-people' }, s.people.map((p) => h('label', { class: 'rec-person' }, h('input', { type: 'checkbox', checked: to.has(p.id), on: { change: (e) => { if (e.target.checked) to.add(p.id); else to.delete(p.id); } } }), p.name)));
      modal(s.recap_sent_at ? 'Send the updated recap' : 'Send the recap', h('div', null, recapPreview(body(), s.title, s.happened_on),
        h('div', { class: 'f', style: 'margin-top:14px' }, h('span', { class: 'l' }, 'Send it to'), ticks),
        s.kind === 'group' ? h('p', { class: 'muted small' }, 'Everyone you tick sees every line. Check there are no names and nothing personal.') : null),
      { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Back to editing'), h('button', { class: 'btn primary', on: { click: async () => {
        try { await save(true); const { sent } = await api('POST', `/api/admin/sessions/${s.id}/recap/send`, { to: [...to], since }); close(); toast(`Sent to ${sent} ${sent > 1 ? 'people' : 'person'}. They find it on Home.`); reload(); } catch (e) { conflict(e); }
      } } }, 'Send')] });
    };
    const withdraw = s.recap_sent_at ? h('button', { class: 'btn', type: 'button', on: { click: () => modal('Take the recap back?', h('p', null, 'It disappears from their Home. Your draft stays here, so you can fix it and send it again.'),
      { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn danger', on: { click: async () => { try { const r = await api('POST', `/api/admin/sessions/${s.id}/recap/withdraw`); close(); toast(`Taken back from ${r.withdrawn} ${r.withdrawn === 1 ? 'person' : 'people'}`); reload(); } catch (e) { toast(e.message, true); } } } }, 'Take it back')] }) } }, 'Take it back') : null;
    const origin = recap.fallback ? 'Claude couldn\'t draft this one, so the Academy\'s own rules did. Try "Draft again" in a moment.' : `Drafted ${recap.by === 'claude' ? 'with Claude' : 'by the Academy\'s own rules'}${recap.edited ? ', then edited' : ''}. Check every line before you send it.`;
    box.replaceChildren(...[
      h('div', { class: 'rec-recap-h' }, h('div', null, h('h2', null, 'Recap for ', who.join(', ') || 'the people in the session'),
        h('p', { class: 'rec-status' }, origin), status() ? h('p', { class: 'rec-status' }, status()) : null)),
      readList(),
      s.kind === 'group' ? h('p', { class: 'hint keep' }, 'Everyone in the session sees this. Remove names and anything personal.') : null,
      h('label', { class: 'f' }, h('span', { class: 'l' }, 'In a sentence'), sum),
      h('label', { class: 'f' }, h('span', { class: 'l' }, 'Key takeaways'), tk),
      h('div', { class: 'f' }, h('span', { class: 'l' }, 'Their questions, answered'), qa),
      h('label', { class: 'f' }, h('span', { class: 'l' }, 'Next steps'), nx),
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
        h('button', { class: 'btn', type: 'button', on: { click: () => save().catch(conflict) } }, 'Save'),
        draftBtn('Draft again'),
        withdraw,
        h('button', { class: 'btn primary', type: 'button', disabled: !s.people.length, on: { click: send } }, s.recap_sent_at ? 'Preview and send the update' : 'Preview and send'),
        s.people.length ? null : h('span', { class: 'muted small' }, 'Nobody was picked for this session. Use "Who took part" above.'))].filter(Boolean));
  };
  draw(s.recap);
  return box;
}


// What sessions added to the Academy (FAQ entries and check questions), with a way to withdraw each one.
function publishedCard() {
  const box = h('div', { class: 'card', style: 'margin-top:16px' });
  const load = async () => {
    const { notes } = await api('GET', '/api/admin/field-notes');
    if (!notes.length) { box.hidden = true; return; }
    box.hidden = false;
    box.replaceChildren(h('h2', null, 'Added to the Academy'), h('p', { class: 'sub keep' }, `${notes.length} FAQ entr${notes.length === 1 ? 'y' : 'ies'} and check questions from sessions`),
      ...notes.map((n) => h('div', { class: 'row spread', style: 'padding:8px 0;border-top:1px solid var(--border-soft);gap:12px' },
        h('div', null, h('span', { class: 'chip grey', style: 'margin-right:6px' }, n.kind === 'faq' ? 'FAQ' : 'Check question'), h('b', null, n.question), h('div', { class: 'muted small' }, `${n.module_key}, ${fmtDate(n.published_at)}`)),
        h('button', { class: 'btn sm', on: { click: async () => { if (!window.confirm('Withdraw it from the Academy? Trainees stop seeing it; the session finding goes back to open.')) return; try { await api('DELETE', `/api/admin/field-notes/${n.id}`); toast('Withdrawn'); load(); } catch (e) { toast(e.message, true); } } } }, 'Withdraw'))));
  };
  load().catch(() => { box.hidden = true; });
  return box;
}
