// Release notes (admin): import a KUDO release note, review what it changes in the Academy, apply or undo.
import { h, api, toast, fmtDate, importsHead } from './ui.js';

const KIND = { feature: ['New feature', 'blue'], fix: ['Fix or improvement', 'grey'], known: ['Known issue', 'amber'], removed: ['Removed', 'coral'] };
const PLURAL = { feature: ['new feature', 'new features'], fix: ['fix', 'fixes'], known: ['known issue', 'known issues'], removed: ['removal', 'removals'] };
const field = (label, el, hint) => h('label', { class: 'f' }, h('span', { class: 'l' }, label), el, hint ? h('span', { class: 'hint' }, hint) : null);
const b64 = (buf) => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); };

export async function releasesView() {
  const { releases } = await api('GET', '/api/admin/releases');
  const title = h('input', { type: 'text', maxlength: 200, placeholder: 'For example: Release 24 November 2026' });
  const date = h('input', { type: 'date', value: new Date().toISOString().slice(0, 10) });
  const text = h('textarea', { style: 'min-height:220px', placeholder: 'Paste the release note: one bullet per change, under headings such as New features and Fixes and improvements' });
  let docx = null;
  const file = h('input', { type: 'file', accept: '.txt,.md,.docx', on: { change: async (e) => {
    const f = e.target.files[0]; if (!f) return; docx = null;
    if (/\.docx$/i.test(f.name)) { docx = b64(await f.arrayBuffer()); text.value = ''; text.placeholder = `${f.name} will be read when you analyze it`; } else text.value = await f.text();
    if (!title.value) title.value = f.name.replace(/\.[^.]+$/, '');
  } } });
  const go = h('button', { class: 'btn primary', type: 'button', on: { click: async () => {
    if (!docx && text.value.trim().length < 20) return toast('Paste the release note first', true);
    go.disabled = true; go.textContent = 'Analysing…';
    try { const r = await api('POST', '/api/admin/releases', { title: title.value, released_on: date.value, text: text.value, docx }); location.hash = `release-${r.id}`; }
    catch (e) { toast(e.message, true); go.disabled = false; go.textContent = 'Analyse release'; }
  } } }, 'Analyse release');

  const steps = [['Reads it', 'Each bullet becomes an item: new feature, fix or known issue.'], ['Finds where it lands', 'Maps each item to the modules it concerns, from what it says and the product names it uses.'],
    ['Flags what is out of date', 'Lesson lines and check questions the change may have made wrong, with a rewrite when the note says what replaced what.'], ['Drafts the updates', 'A What\'s new entry, a lesson FAQ entry, rewritten lines and questions to retire. You tick, edit and apply. Undo any time.']];
  const list = releases.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' },
    h('thead', null, h('tr', null, ['Release', 'Items', 'Modules', 'Flagged', 'Status', ''].map((x) => h('th', null, x)))),
    h('tbody', null, releases.map((r) => h('tr', null,
      h('td', null, h('b', null, r.title), h('div', { class: 'muted small' }, fmtDate(r.released_on))),
      h('td', null, String(r.count)), h('td', { class: 'small' }, `${r.modules.length}`),
      h('td', null, r.flagged ? String(r.flagged) : 'None'),
      h('td', null, r.status === 'applied' ? h('span', { class: 'chip green' }, `Applied, ${r.notes + r.edits} changes`) : h('span', { class: 'chip amber' }, 'To review'), r.in_news && r.status !== 'applied' ? h('span', { class: 'chip blue', style: 'margin-left:6px' }, 'In KUDO News') : ''),
      h('td', null, h('a', { class: 'btn sm', href: `#release-${r.id}` }, r.status === 'applied' ? 'Open' : 'Review'))))))) : h('div', { class: 'card empty' }, h('b', null, 'No release notes yet'), 'Import the next one when it comes out: the Academy keeps up with the product.');

  return h('div', { class: 'page' },
    ...importsHead('releases', 'Import each KUDO release note: trainees read it on KUDO News, and the Academy drafts what it changes in the lessons and questions for you to apply.'),
    h('div', { class: 'grid g-8-4' },
      h('div', { class: 'card' }, h('h2', null, 'Import a release note'),
        h('div', { class: 'grid g2' }, field('Title', title), field('Release date', date)),
        field('Release note', text), field('Or a file', file, '.txt, .md or Word (.docx)'), h('div', { class: 'row' }, go)),
      h('div', { class: 'card' }, h('h2', null, 'What happens next'), h('ol', { class: 'rl-steps' }, steps.map(([t, d]) => h('li', null, h('b', null, t), h('span', null, d)))))),
    bundleCard(),
    h('h2', { style: 'margin:28px 0 12px' }, 'Imported releases'), list);
}

// Several releases at once: a Word file with the release e-mails dropped into it (Outlook .msg files).
function bundleCard() {
  const out = h('div', { class: 'muted small', 'aria-live': 'polite' });
  const file = h('input', { type: 'file', accept: '.docx', 'aria-label': 'Word file with release e-mails' });
  const go = h('button', { class: 'btn primary', type: 'button', on: { click: async () => {
    const f = file.files[0]; if (!f) return toast('Choose the Word file first', true);
    if (f.size > 9 * 1024 * 1024) return toast('That file is over 9 MB: split it into two Word files', true);
    go.disabled = true; go.textContent = 'Reading the e-mails…'; out.textContent = '';
    try {
      const r = await api('POST', '/api/admin/releases/bundle', { docx: b64(await f.arrayBuffer()) });
      out.textContent = `${r.made.length} release${r.made.length === 1 ? '' : 's'} added for review${r.skipped.length ? `; already in the Academy: ${r.skipped.join(', ')}` : ''}.`;
      toast(`${r.made.length} release${r.made.length === 1 ? '' : 's'} added`); setTimeout(() => location.reload(), 1200);
    } catch (e) { toast(e.message, true); }
    go.disabled = false; go.textContent = 'Read the e-mails';
  } } }, 'Read the e-mails');
  return h('div', { class: 'card', style: 'margin-top:16px' },
    h('h2', null, 'Several releases at once'),
    h('p', { class: 'sub keep' }, 'A Word file with the release e-mails dragged into it (Outlook .msg files). Each e-mail becomes a release: greetings, signatures and links are left out, and a follow-up e-mail is added to the release it completes. Versions already here are skipped. Check each release, then show it in KUDO News or apply it.'),
    h('div', { class: 'row', style: 'gap:12px;flex-wrap:wrap;margin-top:12px' }, file, go), out);
}

export async function releaseView(id) {
  const r = await api('GET', `/api/admin/releases/${id}`);
  const modTitle = (k) => r.modules.find((m) => m.key === k)?.title || k;
  const applied = r.status === 'applied';
  const count = h('span');
  const applyBtn = h('button', { class: 'btn primary', type: 'button' });
  const tally = () => {
    let n = 0;
    for (const it of r.items) { if (it.status !== 'open') continue; const a = it.actions; n += (a.whatsnew.on ? 1 : 0) + (a.faq.on ? 1 : 0) + (a.add?.on ? 1 : 0) + (a.question?.on ? 1 : 0) + a.edits.filter((e) => e.on).length + a.retire.filter((e) => e.on).length; }
    if (r.extras?.learn?.on) n += (r.extras.learn.modules || []).length;
    applyBtn.textContent = n ? `Apply ${n} change${n > 1 ? 's' : ''}` : 'Nothing ticked'; applyBtn.disabled = !n;
    count.textContent = `${r.items.filter((i) => i.status === 'open').length} items to apply`;
  };
  applyBtn.addEventListener('click', async () => {
    applyBtn.disabled = true;
    try { const { done } = await api('POST', `/api/admin/releases/${id}/apply`); toast(`Applied: ${[[done.whatsnew, 'news'], [done.added, 'new lesson lines'], [done.edits, 'lines rewritten'], [done.faq, 'FAQ'], [done.questions, 'new questions'], [done.videos, 'videos'], [done.retired, 'questions retired']].filter(([n]) => n).map(([n, l]) => `${n} ${l}`).join(', ') || 'nothing'}`); location.reload(); }
    catch (e) { toast(e.message, true); applyBtn.disabled = false; }
  });

  const save = (it) => { clearTimeout(it._t); it._t = setTimeout(() => api('PUT', `/api/admin/releases/${id}/items/${it.id}`, { actions: it.actions, modules: it.modules, status: it.status }).catch((e) => toast(e.message, true)), 400); tally(); };

  // A new line at the end of a lesson section: what the lessons don't say yet.
  const addTick = (it, a, ro, tick) => {
    const mod = h('select', { disabled: ro, 'aria-label': 'Course' }, r.modules.map((m) => h('option', { value: m.key, selected: m.key === a.add.module }, m.title)));
    const sec = h('select', { disabled: ro, 'aria-label': 'Section' });
    const fillSec = () => { const m = r.modules.find((x) => x.key === mod.value); sec.replaceChildren(...(m?.sections || []).map((t, i) => h('option', { value: i, selected: i === Number(a.add.section) }, t))); };
    mod.addEventListener('change', () => { a.add.module = mod.value; a.add.section = 0; fillSec(); save(it); }); fillSec();
    if (!a.add.module) a.add.module = mod.value;
    sec.addEventListener('change', () => { a.add.section = Number(sec.value); save(it); });
    // Where it lands: the last lines of the section, then the new one, as trainees will read it.
    const ctx = h('div', { class: 'rl-ctx', 'aria-live': 'polite' });
    const drawCtx = () => { const m = r.modules.find((x) => x.key === a.add.module); const tail = m?.tails?.[Number(a.add.section)] || [];
      ctx.replaceChildren(h('span', { class: 'muted small' }, 'In the lesson it reads:'), h('ul', null, ...tail.map((t) => h('li', { class: 'muted' }, t)), h('li', { class: 'rl-new' }, a.add.text || '(your new line)', h('span', { class: 'upd-tag' }, 'New')))); };
    const ta = h('textarea', { disabled: ro, rows: 2, on: { input: (e) => { a.add.text = e.target.value; drawCtx(); save(it); } } }); ta.value = a.add.text || '';
    mod.addEventListener('change', drawCtx); sec.addEventListener('change', drawCtx); drawCtx();
    return tick(a.add, h('span', null, h('b', null, 'Add it to the lesson. '), h('span', { class: 'muted' }, 'A new line at the end of a section, marked as new for trainees')), [field('Course', mod), field('Section', sec), field('Line', ta), ctx]);
  };
  // A new check question about the change.
  const questionTick = (it, a, ro, tick) => {
    const qn = a.question;
    const mod = h('select', { disabled: ro, 'aria-label': 'Course', on: { change: (e) => { qn.module = e.target.value; save(it); } } }, r.modules.map((m) => h('option', { value: m.key, selected: m.key === qn.module }, m.title)));
    if (!qn.module) qn.module = mod.value;
    const qq = h('textarea', { disabled: ro, rows: 2, placeholder: 'The question', on: { input: (e) => { qn.q = e.target.value; save(it); } } }); qq.value = qn.q || '';
    const opts = [0, 1, 2, 3].map((i) => h('div', { class: 'row', style: 'gap:8px;margin-bottom:6px' },
      h('input', { type: 'radio', name: `ok-${it.id}`, checked: qn.a === i, disabled: ro, 'aria-label': `Option ${i + 1} is right`, on: { change: () => { qn.a = i; save(it); } } }),
      h('input', { type: 'text', disabled: ro, value: qn.o[i] || '', placeholder: i === qn.a ? 'The right answer' : 'A wrong answer someone could believe', on: { input: (e) => { qn.o[i] = e.target.value; save(it); } } })));
    const why = h('textarea', { disabled: ro, rows: 2, on: { input: (e) => { qn.why = e.target.value; save(it); } } }); why.value = qn.why || '';
    return tick(qn, h('span', null, h('b', null, 'Add a check question. '), h('span', { class: 'muted' }, qn.q ? 'Drafted for you: check the wrong answers are believable' : 'Write it: it joins the course checks')), [field('Course', mod), field('Question', qq), h('div', { class: 'f' }, h('span', { class: 'l' }, 'Options (pick the right one)'), ...opts), field('Why (shown after answering)', why)]);
  };
  // Stories and Practice exercises are in the code: copy a ready request for Claude.
  const checkRow = (it, c) => h('div', { class: 'rl-flag' },
    h('div', { class: 'rl-fh' }, h('span', { class: 'chip grey' }, c.kind === 'story' ? 'Story' : 'Practice'), h('span', { class: 'muted small' }, `${modTitle(c.module)}, ${c.where}`)),
    h('blockquote', { class: 'rl-orig' }, c.text),
    h('button', { class: 'btn sm', type: 'button', on: { click: () => { navigator.clipboard?.writeText(`In the ${modTitle(c.module)} course, check ${c.kind === 'story' ? 'the story' : 'the Practice exercise'} against this change and update it if needed.\nChange: ${it.title}. ${it.body}\nWhere: ${c.where}: "${c.text}"`); toast('Copied. Paste it to Claude, or on the Launch page.'); } } }, 'Copy a request for Claude'));
  const itemCard = (it) => {
    const a = it.actions, ro = applied || it.status !== 'open';
    const [kl, kc] = KIND[it.kind] || KIND.feature;
    const tick = (obj, label, extra = null) => {
      const box = h('input', { type: 'checkbox', checked: obj.on, disabled: ro, on: { change: () => { obj.on = box.checked; extraBox.hidden = !box.checked; save(it); } } });
      const extraBox = h('div', { class: 'rl-extra', hidden: !obj.on }, extra);
      return h('div', { class: 'rl-act' }, h('label', { class: 'rl-tick' }, box, h('span', null, label)), extra ? extraBox : null);
    };
    // Modules: chips, removable, plus a picker
    const mods = h('div', { class: 'rl-mods' });
    const drawMods = () => mods.replaceChildren(h('span', { class: 'muted small' }, 'Concerns'),
      ...(it.modules.length ? it.modules.map((k) => h('span', { class: 'chip blue' }, modTitle(k), ro ? null : h('button', { class: 'chip-x', type: 'button', 'aria-label': `Remove ${modTitle(k)}`, on: { click: () => { it.modules = it.modules.filter((x) => x !== k); drawMods(); save(it); } } }, '×'))) : [h('span', { class: 'chip grey' }, 'General: no module')]),
      ro || it.modules.length >= 3 ? '' : h('select', { class: 'rl-add', 'aria-label': 'Add a module', on: { change: (e) => { if (e.target.value) { it.modules.push(e.target.value); drawMods(); save(it); } } } }, h('option', { value: '' }, '+ Module'), r.modules.filter((m) => !it.modules.includes(m.key)).map((m) => h('option', { value: m.key }, m.title))));
    drawMods();

    if (!a.faq.module) a.faq.module = it.modules[0] || r.modules[0].key;
    const faqQ = h('input', { type: 'text', value: a.faq.question, disabled: ro, on: { input: (e) => { a.faq.question = e.target.value; save(it); } } });
    const faqA = h('textarea', { disabled: ro, on: { input: (e) => { a.faq.answer = e.target.value; save(it); } } }); faqA.value = a.faq.answer;
    const faqMod = h('select', { disabled: ro, on: { change: (e) => { a.faq.module = e.target.value; save(it); } } }, r.modules.map((m) => h('option', { value: m.key, selected: m.key === a.faq.module }, m.title)));

    const flags = it.flags.map((f) => {
      const strong = f.strength === 'strong';
      const head = h('div', { class: 'rl-fh' }, h('span', { class: `chip ${strong ? 'coral' : 'amber'}` }, strong ? 'Likely out of date' : 'Worth a check'), h('span', { class: 'muted small' }, `${modTitle(f.module)}, ${f.where}`));
      const orig = h('blockquote', { class: 'rl-orig' }, f.text, f.detail ? h('div', { class: 'muted small', style: 'margin-top:4px' }, f.detail) : null);
      let act = null;
      if (f.kind === 'line') {
        const e = a.edits.find((x) => x.ref === f.ref);
        const ta = h('textarea', { disabled: ro, on: { input: (ev) => { e.text = ev.target.value; save(it); } } }); ta.value = e.text;
        act = tick(e, f.suggestion ? 'Replace the line with this rewrite' : 'Rewrite this line', [ta, f.suggestion ? h('span', { class: 'hint' }, 'Drafted from the note. Check it before you apply.') : h('span', { class: 'hint' }, 'Edit the text: trainees see the new line, marked as updated.')]);
      } else {
        const e = a.retire.find((x) => x.ref === f.ref);
        act = tick(e, 'Retire this question', h('span', { class: 'hint' }, 'It leaves the check pool. You can write a new one from a session, or ask for one.'));
      }
      return h('div', { class: `rl-flag ${strong ? 'strong' : ''}` }, head, h('p', { class: 'small', style: 'margin:6px 0' }, f.reason), orig, act);
    });

    const status = it.status === 'applied' ? h('span', { class: 'chip green' }, 'Applied') : it.status === 'skipped' ? h('span', { class: 'chip grey' }, 'Skipped') : null;
    const skip = applied || it.status === 'applied' ? null : h('button', { class: 'btn sm', type: 'button', on: { click: () => { it.status = it.status === 'skipped' ? 'open' : 'skipped'; save(it); card.replaceWith(itemCard(it)); } } }, it.status === 'skipped' ? 'Include again' : 'Skip this item');
    const card = h('section', { class: `card rl-item ${it.status}` },
      h('div', { class: 'rl-ih' }, h('div', null, h('span', { class: `chip ${kc}` }, kl), h('h3', null, it.title)), h('div', { class: 'row' }, status, skip)),
      h('p', { class: 'rl-body' }, it.body), mods,
      it.status === 'skipped' ? null : h('div', { class: 'rl-acts' },
        h('div', { class: 'rl-sub' }, 'Proposed changes'),
        tick(a.whatsnew, h('span', null, h('b', null, 'Publish in What\'s new. '), h('span', { class: 'muted' }, it.modules.length ? `Trainees see it on their program and at the top of the ${it.modules.map(modTitle).join(', ')} lesson${it.modules.length > 1 ? 's' : ''}` : 'Trainees see it on their program'))),
        a.add ? addTick(it, a, ro, tick) : null,
        tick(a.faq, h('span', null, h('b', null, 'Add a lesson FAQ entry')), [field('Lesson', faqMod), field('Question', faqQ), field('Answer', faqA)]),
        a.question ? questionTick(it, a, ro, tick) : null,
        flags.length ? h('div', { class: 'rl-sub', style: 'margin-top:14px' }, `What the Academy says today (${flags.length})`) : h('p', { class: 'muted small', style: 'margin:10px 0 0' }, 'Nothing in the lessons or questions contradicts this change.'),
        ...flags,
        (it.checks || []).length ? h('div', { class: 'rl-sub', style: 'margin-top:14px' }, 'Stories and Practice to check') : null,
        ...(it.checks || []).map((c) => checkRow(it, c))));
    return card;
  };

  const kinds = r.items.reduce((t, i) => { t[i.kind] = (t[i.kind] || 0) + 1; return t; }, {});
  const flagged = r.items.flatMap((i) => i.flags), strong = flagged.filter((f) => f.strength === 'strong').length;
  const touched = [...new Set(r.items.flatMap((i) => i.modules))];
  const stat = (k, v, s) => h('div', { class: 'jm-fact' }, h('span', { class: 'jm-fk' }, k), h('b', null, v), s ? h('span', { class: 'jm-fs' }, s) : null);
  tally();
  return h('div', { class: 'page rl-page' },
    r.session_id ? (r.recording_exists ? h('a', { href: `#session-${r.session_id}`, class: 'muted small' }, 'Back to the recording') : h('a', { href: '#sessions', class: 'muted small' }, 'Back to Session recordings (the recording was deleted)')) : h('a', { href: '#releases', class: 'muted small' }, 'Back to release notes'),
    h('div', { class: 'page-head', style: 'margin-top:8px' }, h('div', null, h('h1', null, r.title), h('p', null, `${r.session_id ? 'From a product recording, ' : 'Released '}${fmtDate(r.released_on)}${applied ? `, applied ${fmtDate(r.applied_at)}` : ', not applied yet'}`)),
      h('div', { class: 'row' }, applied ? h('button', { class: 'btn', on: { click: async () => { if (!confirm('Undo every change this release made? News and FAQ entries are withdrawn, lines go back to what they said and questions return to the pool.')) return; await api('POST', `/api/admin/releases/${id}/revert`); toast('Changes undone'); location.reload(); } } }, 'Undo all changes')
        : h('button', { class: 'btn', on: { click: async () => { if (!confirm('Delete this import?')) return; try { await api('DELETE', `/api/admin/releases/${id}`); location.hash = 'releases'; } catch (e) { toast(e.message, true); } } } }, 'Delete import'))),
    h('div', { class: 'jm-head' },
      stat('Items', String(r.items.length), Object.entries(kinds).map(([k, n]) => `${n} ${(PLURAL[k] || PLURAL.feature)[n > 1 ? 1 : 0]}`).join(', ')),
      stat('Modules concerned', String(touched.length), touched.slice(0, 3).map(modTitle).join(', ') + (touched.length > 3 ? '…' : '')),
      stat('Likely out of date', String(strong), strong ? 'Lines or questions that contradict the note' : 'Nothing contradicts the note'),
      stat('Worth a check', String(flagged.length - strong), 'Close to what changed')),
    newsEditor(r, applied),
    r.session_id ? videoCard(r, applied, modTitle, tally) : null,
    ...r.items.map(itemCard),
    applied ? null : h('div', { class: 'rl-bar' }, h('span', { class: 'muted' }, count, '. Nothing reaches trainees until you apply.'), applyBtn));
}

// KUDO News: the version and the executive summary trainees read. Drafted automatically; an admin's text is kept.
function newsEditor(r, applied) {
  const version = h('input', { type: 'text', value: r.version || '', placeholder: 'e.g. 5.12', 'aria-label': 'Version', style: 'max-width:160px' });
  const summary = h('textarea', { rows: 8, placeholder: applied ? 'Drafting…' : 'The summary is drafted when you apply the release. You can also write it now.', 'aria-label': 'Executive summary' });
  summary.value = r.summary || '';
  const by = h('span', { class: 'muted small' }, { admin: 'Written by you', ai: 'Drafted by Claude: check it, then save', auto: 'Drafted from the note: check it, then save' }[r.summary_by] || 'Not drafted yet');
  const save = async () => { try { await api('PUT', `/api/admin/releases/${r.id}/news`, { version: version.value, summary: summary.value }); by.textContent = 'Written by you'; toast('Saved. KUDO News shows this summary.'); } catch (e) { toast(e.message, true); } };
  const draft = async (e) => { const b = e.currentTarget; b.disabled = true; try { const x = await api('POST', `/api/admin/releases/${r.id}/news/draft`); summary.value = x.summary; by.textContent = x.ai ? 'Drafted by Claude: check it, then save' : 'Drafted from the note: check it, then save'; } catch (err) { toast(err.message, true); } b.disabled = false; };
  return h('section', { class: 'card' },
    h('div', { class: 'row spread' }, h('div', null, h('h2', null, 'KUDO News'), h('p', { class: 'sub', style: 'margin:2px 0 0' }, applied || r.in_news ? 'What trainees read about this release, under KUDO News.' : 'Shown under KUDO News once you apply this release, or show it now with the button below.')), by),
    r.session_id && !applied ? h('p', { class: 'hint keep', style: 'margin-top:8px' }, r.summary_by === 'admin' ? 'Saved by an admin: it goes out when you apply.' : 'From a recording: read this summary and save it before you apply, or untick "Publish in What\'s new" on every item.') : null,
    h('div', { class: 'form-row', style: 'display:grid;gap:12px;margin-top:12px' },
      h('label', { class: 'f' }, h('span', { class: 'l' }, 'Version'), version),
      h('label', { class: 'f' }, h('span', { class: 'l' }, 'Executive summary (two or three short paragraphs, a blank line between them)'), summary)),
    h('div', { class: 'row', style: 'gap:8px;margin-top:12px;flex-wrap:wrap' }, h('button', { class: 'btn primary', type: 'button', on: { click: save } }, 'Save summary'), h('button', { class: 'btn', type: 'button', on: { click: draft } }, 'Draft it again'),
      applied ? h('span', { class: 'muted small' }, 'Shown in KUDO News (applied).') : showBtn(r)));
}
function showBtn(r) {
  let on = !!r.in_news;
  const b = h('button', { class: 'btn', type: 'button', on: { click: async () => { try { await api('PUT', `/api/admin/releases/${r.id}/news/visible`, { on: !on }); on = !on; b.textContent = on ? 'Hide from KUDO News' : 'Show in KUDO News'; toast(on ? 'Shown in KUDO News. Its lesson changes still wait for you.' : 'Hidden from KUDO News'); } catch (e) { toast(e.message, true); } } } }, on ? 'Hide from KUDO News' : 'Show in KUDO News');
  return b;
}

// A product recording: the video itself, as a Learn resource or as the course video.
function videoCard(r, applied, modTitle, tally) {
  const l = r.extras.learn || (r.extras.learn = { on: false, url: '', title: `Recording: ${r.title}`, mode: 'add', modules: [] });
  const touched = [...new Set(r.items.flatMap((i) => i.modules))];
  if (!l.modules?.length) l.modules = touched.slice(0, 4);
  const save = () => { clearTimeout(l._t); l._t = setTimeout(() => api('PUT', `/api/admin/releases/${r.id}/extras`, { learn: l }).then((x) => { l.on = x.extras.learn.on; box.checked = l.on; tally(); }).catch((e) => toast(e.message, true)), 400); tally(); };
  const box = h('input', { type: 'checkbox', checked: !!l.on, disabled: applied, on: { change: () => { l.on = box.checked; save(); } } });
  const url = h('input', { type: 'url', value: l.url || '', disabled: applied, placeholder: 'https://…', on: { input: (e) => { l.url = e.target.value.trim(); save(); } } });
  const ttl = h('input', { type: 'text', value: l.title || '', disabled: applied, on: { input: (e) => { l.title = e.target.value; save(); } } });
  const mode = h('select', { disabled: applied, on: { change: (e) => { l.mode = e.target.value; hint.textContent = HINT[l.mode]; save(); } } },
    h('option', { value: 'add', selected: l.mode !== 'course' }, 'Add it to the Learn resources'), h('option', { value: 'course', selected: l.mode === 'course' }, 'Make it the course video (replaces the current one)'));
  const HINT = { add: 'It shows first in Learn, next to the explainer videos.', course: 'Use a player link (Vimeo) so it plays in the lesson. The previous video comes back if you undo.' };
  const hint = h('span', { class: 'hint' }, HINT[l.mode === 'course' ? 'course' : 'add']);
  const mods = h('div', { class: 'row', style: 'gap:10px;flex-wrap:wrap' }, (touched.length ? touched : r.modules.map((m) => m.key)).map((k) => h('label', { class: 'rl-tick' },
    h('input', { type: 'checkbox', disabled: applied, checked: l.modules.includes(k), on: { change: (e) => { l.modules = e.target.checked ? [...new Set([...l.modules, k])] : l.modules.filter((x) => x !== k); save(); } } }), h('span', null, modTitle(k)))));
  return h('section', { class: 'card rl-item' }, h('div', { class: 'rl-ih' }, h('div', null, h('h3', null, 'The video'))),
    h('div', { class: 'rl-act' }, h('label', { class: 'rl-tick' }, box, h('span', null, h('b', null, 'Use this recording in the courses. '), h('span', { class: 'muted' }, 'Trainees open it from the lesson'))),
      h('div', { class: 'rl-extra' }, h('label', { class: 'f' }, h('span', { class: 'l' }, 'Link'), url), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Title'), ttl), h('label', { class: 'f' }, h('span', { class: 'l' }, 'How'), mode, hint), h('div', { class: 'f' }, h('span', { class: 'l' }, 'Courses'), mods))));
}
