import { h, api, toast, fmtDate, dateOnly, modal, metaRow, initials, inScope } from './ui.js';
import { programmeView, moduleView, KIND_LABEL, DEPTH_LABEL } from './views-programme.js';
import { trajectoryChart } from './charts.js';
import { pageHead, tile, tiles, status, emptyKd, segmented, aicon } from './adm-ui.js';
import { scoreRing } from './assess-ui.js';
import { weeksCard } from './home.js';

const RATING = [['', 'Not set'], ['gap', 'Gap'], ['developing', 'Developing'], ['solid', 'Solid']];
const INPUT_KIND = { one_to_one: '1:1 session', recording: 'Call or video review', observation: 'Observation', other: 'Other' };
let META = null;
async function meta() { if (!META) META = await api('GET', '/api/admin/meta'); return META; }
const sc = (k) => META.scenarios.find((s) => s.key === k)?.short || k;

// ------------------------------------------------------------------ overview
export async function programmeOverview() {
  await meta();
  const d = await api('GET', '/api/admin/programme');
  // Test trainees never count: their plans are reached from View as a trainee, not listed here.
  d.rows = d.rows.filter((r) => inScope(r.demo));
  const goal = h('textarea', { rows: 2, maxlength: 400 }, d.settings.goal);
  const target = h('input', { type: 'number', min: 50, max: 100, value: d.settings.target, style: 'width:90px' });
  const drafts = d.rows.filter((r) => r.status !== 'approved').length;
  const jackItems = d.rows.flatMap((r) => r.jackNext.map((t) => ({ who: r.name, id: r.id, t })));
  const awaiting = d.rows.reduce((a, r) => a + r.awaiting, 0);
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Plans'), h('p', null, 'Each trainee\'s 12-week plan is built from their results and your notes. A trainee only sees a plan, or a change to it, once you approve it.')),
      h('div', { class: 'row' }, h('button', { class: 'btn', disabled: !drafts, on: { click: () => rebuildWaiting(drafts) } }, 'Rebuild waiting plans'),
      h('button', { class: 'btn primary', disabled: !drafts, on: { click: async () => { if (!confirmBox(`Approve ${drafts} plan${drafts > 1 ? 's' : ''}?`)) return; const r = await api('POST', '/api/admin/programme/approve-all'); toast(`${r.approved} plans approved`); location.reload(); } } }, drafts ? `Approve all ${drafts} waiting` : 'All plans approved'))),
    tiles(tile('check', drafts, 'plans waiting for your approval', 'new plans or changes', { tone: 'amber' }),
      tile('pen', awaiting, 'practice to sign off', 'marked done by trainees', { tone: 'green' }),
      tile('calendar', jackItems.length, 'sessions to book', 'kick-offs, coaching, check-ins, capstone calls', { tone: 'coral', go: () => document.getElementById('pl-book')?.scrollIntoView({ behavior: 'smooth' }) })),
    h('h2', { class: 'pl-h' }, 'Trainees\' plans'),
    h('div', { class: 'pl-grid' }, ...d.rows.slice().sort((x, y) => (x.status === 'approved') - (y.status === 'approved') || x.name.localeCompare(y.name)).map((r) => planCard(r, d.settings.target))),
    h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'Program goal'), h('p', { class: 'sub' }, 'Shown at the top of every trainee\'s page. The target is the readiness score on Set up scenarios; Set up with Support scenarios use 10 points less.'),
      h('div', { class: 'row', style: 'align-items:flex-end;gap:12px;flex-wrap:wrap' }, h('label', { class: 'f', style: 'flex:1;min-width:280px;margin:0' }, h('span', { class: 'l' }, 'Goal'), goal), h('label', { class: 'f', style: 'margin:0' }, h('span', { class: 'l' }, 'Target %'), target),
        h('button', { class: 'btn', on: { click: async () => { try { await api('PUT', '/api/admin/programme/settings', { goal: goal.value, target: Number(target.value) }); toast('Saved. Plans recalculated.'); } catch (e) { toast(e.message, true); } } } }, 'Save'))),
    groupSessionsCard(),
    jackItems.length ? h('div', { class: 'card', id: 'pl-book', style: 'margin-top:16px' }, h('h2', null, 'Sessions to book'), h('p', { class: 'sub' }, 'The next open KUDO Trainer sessions in approved plans. Log each one as an input on the person\'s page: that ticks it off.'),
      jackItems.map((x) => h('div', { class: 'row spread', style: 'padding:7px 0;border-top:1px solid var(--border-soft)' }, h('span', null, h('b', null, x.who), `, ${x.t}`), h('a', { href: `#person-${x.id}`, on: { click: () => sessionStorage.setItem('personTab', 'inputs') } }, 'Log it')))) : null);
}
/** Remove every plan waiting for approval (and the old imported plan steps) and build them again from today's courses. */
function rebuildWaiting(n) {
  modal('Rebuild the waiting plans?', h('div', null,
    h('p', null, `The ${n} plan${n === 1 ? '' : 's'} waiting for approval are removed and built again from today's courses and results. The old plan steps imported with the first version of the Academy are removed too.`),
    h('p', null, 'Approved plans, results, notes and sessions stay as they are. The new plans wait for your approval.')),
  { actions: (close) => [h('button', { class: 'btn', on: { click: close } }, 'Cancel'), h('button', { class: 'btn primary', on: { click: async (e) => {
    e.target.disabled = true;
    try { const r = await api('POST', '/api/admin/programme/rebuild-waiting'); close(); toast(`${r.removed} waiting plans removed and ${r.rebuilt} rebuilt${r.legacy ? `, ${r.legacy} old plan steps removed` : ''}`); location.reload(); }
    catch (err) { toast(err.message, true); e.target.disabled = false; }
  } } }, 'Rebuild them')] });
}
/** One trainee's plan at a glance: status, the 12 weeks as a strip (done weeks filled, this week outlined), how far
 *  readiness moved and where it heads, and the next step. Waiting plans lead with the button to review them. */
function planCard(r, target) {
  const open = () => { sessionStorage.setItem('personTab', 'programme'); location.hash = `person-${r.id}`; };
  const wk = r.week || 0;
  const strip = h('div', { class: 'pl-weeks', role: 'img', 'aria-label': r.week ? `Week ${wk} of 12` : 'Not started' },
    ...Array.from({ length: 12 }, (_, i) => h('span', { class: i + 1 < wk ? 'past' : i + 1 === wk ? 'now' : '' })));
  // Self-serve tracks and Month 0 have no readiness.
  const rd = r.readiness?.now != null ? r.readiness : null;
  const pos = (v) => `${Math.max(0, Math.min(100, ((v - 50) / 50) * 100))}%`;
  const scale = rd ? h('div', { class: 'pl-rd', title: `Readiness: started ${rd.start}%, now ${rd.now}%, heading for ${rd.end}%` },
    h('span', { class: 'pl-rd-track' }, h('span', { class: 'pl-rd-fill', style: `left:${pos(Math.min(rd.start, rd.now))};width:calc(${pos(Math.max(rd.start, rd.now))} - ${pos(Math.min(rd.start, rd.now))})` }),
      h('span', { class: 'pl-rd-end', style: `left:${pos(rd.end)}` }), h('em', { style: `left:${pos(target)}` }), h('span', { class: 'pl-rd-now', style: `left:${pos(rd.now)}` })),
    h('small', null, `Readiness ${rd.now}%, heading for ${rd.end}%`)) : null;
  const status = { approved: ['Approved', 'p-ok'], changes: ['Changes to approve', 'p-mid'], draft: ['New plan to approve', 'p-mid'] }[r.status];
  return h('div', { class: `pl-card ${r.status !== 'approved' ? 'is-waiting' : ''}` },
    h('div', { class: 'pl-top' }, h('span', { class: 'avatar' }, initials(r.name)), h('div', null, h('b', null, r.name), h('small', { class: status[1] }, status[0]))),
    r.status === 'approved' ? h('div', { class: 'pl-body' }, h('div', { class: 'pl-row' }, h('span', null, r.week ? `Week ${wk} of 12` : 'Starts soon'), h('b', null, r.progress ? `${r.progress.pct}% done` : '')), strip, scale,
      r.next ? h('p', { class: 'pl-next' }, h('span', null, 'Next: '), r.next) : null,
      r.awaiting ? h('p', { class: 'pl-sign p-mid' }, `${r.awaiting} practice to sign off`) : null)
      : h('div', { class: 'pl-body' }, h('p', { class: 'muted small' }, r.focus.length ? `Focus: ${r.focus.map(sc).join(', ')}` : 'Built from their results.')),
    h('button', { type: 'button', class: `btn sm ${r.status !== 'approved' ? 'primary' : ''}`, on: { click: open } }, r.status !== 'approved' ? 'Review and approve' : 'Open the plan'));
}
function confirmBox(text) { return window.confirm(text); }

// Group sessions: date, time, topic and link. Trainees see the next one on My courses, and the virtual coach answers from it.
function groupSessionsCard() {
  const list = h('div');
  const f = { title: h('input', { placeholder: 'Title, e.g. Group kick-off', maxlength: 120 }), when: h('input', { type: 'datetime-local' }), minutes: h('input', { type: 'number', min: 5, max: 480, value: 60, style: 'width:90px' }), topic: h('input', { placeholder: 'Topic (optional)', maxlength: 500 }), link: h('input', { placeholder: 'https:// join link (optional)', maxlength: 500 }) };
  const load = async () => {
    const { sessions } = await api('GET', '/api/admin/group-sessions');
    const now = Date.now(); const up = sessions.filter((x) => new Date(x.starts_at) >= now - 3600e3).reverse();
    list.replaceChildren(up.length ? h('div', null, up.map((x) => h('div', { class: 'row spread', style: 'padding:8px 0;border-top:1px solid var(--border-soft)' },
      h('span', null, h('b', null, x.title), `, ${new Date(x.starts_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}, ${x.minutes} min`, x.topic ? h('div', { class: 'muted small' }, x.topic) : null),
      h('button', { class: 'btn sm', on: { click: async () => { if (!confirmBox(`Remove "${x.title}"?`)) return; await api('DELETE', `/api/admin/group-sessions/${x.id}`); load(); } } }, 'Remove')))) : h('div', { class: 'muted small', style: 'padding:6px 0' }, 'None scheduled.'));
  };
  load().catch(() => {});
  return h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'Group sessions'), h('p', { class: 'sub keep' }, 'Trainees see the next one on My Courses, and the virtual coach answers from this list.'), list,
    h('div', { class: 'form-row gs-form' },
      h('label', { class: 'f', style: 'margin:0' }, h('span', { class: 'l' }, 'Title'), f.title), h('label', { class: 'f', style: 'margin:0' }, h('span', { class: 'l' }, 'Date and time'), f.when),
      h('label', { class: 'f', style: 'margin:0' }, h('span', { class: 'l' }, 'Minutes'), f.minutes), h('label', { class: 'f', style: 'margin:0' }, h('span', { class: 'l' }, 'Topic'), f.topic),
      h('label', { class: 'f', style: 'margin:0' }, h('span', { class: 'l' }, 'Link'), f.link),
      h('button', { class: 'btn primary', on: { click: async () => { try { await api('POST', '/api/admin/group-sessions', { title: f.title.value, starts_at: f.when.value ? new Date(f.when.value).toISOString() : '', minutes: Number(f.minutes.value), topic: f.topic.value, link: f.link.value }); toast('Group session added'); f.title.value = ''; f.topic.value = ''; f.link.value = ''; load(); } catch (e) { toast(e.message, true); } } } }, 'Add')));
}

// ------------------------------------------------------------------ person: programme tab
export function tabProgramme(personId, reload) {
  const box = h('div', { class: 'stack' }, h('div', { class: 'muted' }, 'Loading…'));
  (async () => {
    await meta();
    const d = await api('GET', `/api/admin/trainees/${personId}/programme`);
    const cur = d.draft || d.approved;
    const ov = d.overrides || {};
    const focusSel = [0, 1, 2].map((i) => h('select', { 'aria-label': `Focus ${i + 1}` }, h('option', { value: '' }, i ? 'None' : 'Automatic'), META.scenarios.map((s) => h('option', { value: s.key, selected: (ov.focus || [])[i] === s.key }, s.label))));
    const msg = h('textarea', { rows: 2, maxlength: 1000, placeholder: 'A personal line shown at the top of their program (optional)' }, ov.message || '');
    const skip = new Set(ov.skip || []);
    const saveOv = async () => {
      try { await api('PUT', `/api/admin/trainees/${personId}/programme/overrides`, { focus: focusSel.map((s) => s.value).filter(Boolean), skip: [...skip], message: msg.value.trim() || null }); toast('Saved. The plan is rebuilt as a draft if it changed.'); reload(); }
      catch (e) { toast(e.message, true); }
    };
    const diff = d.draft?.diff;
    const items = (cur?.state.items || []).concat((cur?.plan.skipped || []).map((s) => ({ ...s, skipped: true })));
    box.replaceChildren(...[
      d.draft ? h('div', { class: 'card warn-card' }, h('div', { class: 'row spread' }, h('div', null, h('h2', null, d.approved ? `Changes waiting: version ${d.draft.version}` : `New plan: version ${d.draft.version}`), h('p', { class: 'sub', style: 'margin:2px 0 0' }, `Built ${fmtDate(d.draft.created_at)} from the latest inputs. The trainee ${d.approved ? 'keeps seeing the approved version' : 'sees nothing yet'} until you approve.`)),
        h('div', { class: 'row' }, h('a', { class: 'btn', href: `#pview-${personId}-draft` }, 'Preview as trainee'), h('button', { class: 'btn primary', on: { click: async () => { await api('POST', `/api/admin/trainees/${personId}/programme/approve`); toast('Approved'); reload(); } } }, 'Approve'))),
        diff && !diff.first ? h('div', { class: 'diff' },
          diff.focusBefore.join() !== diff.focusAfter.join() ? h('div', null, h('b', null, 'Focus: '), `${diff.focusBefore.map(sc).join(', ') || 'none'} → ${diff.focusAfter.map(sc).join(', ') || 'none'}`) : null,
          diff.added.length ? h('div', null, h('b', null, 'Added: '), diff.added.join(', ')) : null, diff.removed.length ? h('div', null, h('b', null, 'Removed: '), diff.removed.join(', ')) : null, diff.moved.length ? h('div', null, h('b', null, 'Moved: '), diff.moved.join(', ')) : null) : null,
        h('ul', { class: 'muted small', style: 'margin:10px 0 0' }, d.draft.plan.rationale.map((r) => h('li', null, r)))) : null,
      d.approved ? (() => { const st = d.approved.state; const pace = { on: ['On pace', 'green'], close: ['Slightly behind', 'amber'], behind: ['Behind pace', 'coral'] }[st.progress.pace];
        return tiles(tile('calendar', `${st.week}/12`, 'weeks into the plan', pace[0], { tone: pace[1] }), tile('check', `${st.progress.pct}%`, 'of the plan done', `${st.progress.done} of ${st.progress.total} steps`, { tone: 'blue' }),
          tile('star', `${st.readiness.now}%`, 'readiness today', `started at ${st.readiness.start}%, heading for ${st.readiness.end}%`, { tone: 'amber' }), tile('doc', `v${d.approved.version}`, 'approved plan', `started ${fmtDate(d.approved.started_on)}`, { tone: 'brown' })); })() : null,
      d.approved ? (() => { const st = d.approved.state; return h('div', { class: 'stack' },
        weeksCard({ title: '12 weeks at a glance', items: st.items, week: st.week, weeks: st.weeks, phases: d.phases || META.phases || [], levels: st.levels, modules: d.modules || META.modules || [] }),
        h('div', { class: 'card jr wide' }, h('h2', null, 'Readiness'), trajectoryChart({ trajectory: st.trajectory || [], start: st.readiness.start, now: st.readiness.now, end: st.readiness.end, target: Math.round(st.levels.reduce((t, l) => t + l.target, 0) / st.levels.length), week: st.week, weeks: st.weeks }))); })() : null,
      h('div', { class: 'row' }, d.approved ? h('a', { class: 'btn', href: `#pview-${personId}` }, 'View as trainee') : null),
      h('div', { class: 'card' }, h('h2', null, 'Levels now'), h('p', { class: 'sub' }, 'Estimate per scenario and what last moved it'),
        h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Scenario', 'Start', 'Now', 'Self', 'Test', 'Source'].map((x, i) => h('th', { class: i && i < 5 ? 'num' : '' }, x)))),
          h('tbody', null, d.levels.map((l) => h('tr', null, h('td', null, h('b', null, l.short), cur?.plan.focus.includes(l.scenario) ? h('span', { class: 'chip coral', style: 'margin-left:6px' }, 'Focus') : null), h('td', { class: 'num' }, l.baseline), h('td', { class: 'num' }, h('b', null, l.est)), h('td', { class: 'num' }, l.self != null ? Math.round(l.self) : 'None'), h('td', { class: 'num' }, l.live ?? 'None'), h('td', { class: 'small muted' }, l.note))))))),
      h('div', { class: 'card' }, h('h2', null, 'Adjust the plan'), h('p', { class: 'sub' }, 'Pin the focus scenarios, skip items, add a personal message. Saving rebuilds the plan as a draft for you to approve.'),
        h('div', { class: 'grid g3' }, focusSel.map((s, i) => h('label', { class: 'f' }, h('span', { class: 'l' }, `Focus ${i + 1}`), s))),
        h('label', { class: 'f' }, h('span', { class: 'l' }, 'Message to the trainee'), msg),
        h('button', { class: 'btn primary', on: { click: saveOv } }, 'Save adjustments')),
      cur ? h('div', { class: 'card' }, h('h2', null, `Items in the ${d.draft ? 'draft' : 'approved'} version`), h('p', { class: 'sub' }, 'Untick to skip an item, then Save adjustments. Sign off focus practice once the trainee shows you.'),
        h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Keep', 'Week', 'Item', 'Type', 'Status', ''].map((x) => h('th', null, x)))),
          h('tbody', null, items.map((it) => h('tr', null,
            h('td', null, h('input', { type: 'checkbox', checked: !it.skipped, 'aria-label': `Keep ${it.title}`, disabled: it.mandatory, on: { change: (e) => { if (e.target.checked) skip.delete(it.key); else skip.add(it.key); } } })),
            h('td', null, it.week ?? 'None'), h('td', null, h('b', null, it.title), it.note ? h('div', { class: 'muted small' }, `Trainee note: ${it.note}`) : null),
            h('td', null, it.kind ? h('span', { class: 'chip grey' }, KIND_LABEL[it.kind]) : 'Skipped'),
            h('td', null, it.done ? h('span', { class: 'chip green' }, it.signoff ? (it.signed_off ? 'Signed off' : 'Done') : 'Done') : it.skipped ? 'None' : h('span', { class: 'muted small' }, 'Open')),
            h('td', null, it.signoff && it.done && !it.signed_off ? h('button', { class: 'btn sm primary', on: { click: async () => { await api('POST', `/api/admin/trainees/${personId}/items/${it.key}/signoff`); toast('Signed off'); reload(); } } }, 'Sign off') : null,
              it.kind === 'milestone' && !it.done ? h('button', { class: 'btn sm', on: { click: async () => { await api('POST', `/api/admin/trainees/${personId}/items/${it.key}/done`, {}); toast('Marked done'); reload(); } } }, 'Mark done') : null))))))) : null,
      d.attempts.length ? h('div', { class: 'card' }, h('h2', null, 'Checks taken'), d.attempts.slice(0, 20).map((a) => h('div', { class: 'row spread', style: 'padding:6px 0;border-top:1px solid var(--border-soft)' }, h('span', null, a.module_key === 'baseline' ? 'Baseline check' : d.modules.find((m) => m.key === a.module_key)?.title || a.module_key, a.item_key?.startsWith('review') ? ' (review)' : '', a.kind === 'scenario' ? ' (walkthrough)' : '', a.counts === false ? h('span', { class: 'chip grey', style: 'margin-left:6px' }, 'Practice') : h('span', { class: 'chip blue', style: 'margin-left:6px' }, 'Recorded')), h('span', null, h('b', null, `${a.correct}/${a.total}`), h('span', { class: 'muted small sep-l' }, `${fmtDate(a.created_at)}`))))) : null,
    ].filter(Boolean));
  })().catch((e) => box.replaceChildren(h('div', { class: 'card empty' }, h('b', null, 'Couldn\'t load the program'), e.message)));
  return box;
}

// ------------------------------------------------------------------ person: inputs tab
export function tabInputs(personId, reload) {
  const box = h('div', { class: 'stack' }, h('div', { class: 'muted' }, 'Loading…'));
  (async () => {
    await meta();
    const d = await api('GET', `/api/admin/trainees/${personId}/programme`);
    const openJack = (d.approved || d.draft)?.state.items.filter((i) => i.owner === 'jack' && i.kind === 'one_to_one' && !i.done) || [];
    const kind = h('select', null, Object.entries(INPUT_KIND).map(([k, l]) => h('option', { value: k }, l)));
    const date = h('input', { type: 'date', value: new Date().toISOString().slice(0, 10) });
    const title = h('input', { type: 'text', maxlength: 200, placeholder: 'e.g. Coaching on Teams' });
    const link = h('input', { type: 'text', placeholder: 'https://… (recording on SharePoint, optional)' });
    const item = h('select', null, h('option', { value: '' }, 'Not linked to a plan item'), openJack.map((i) => h('option', { value: i.key }, `Ticks off: ${i.title}`)));
    // The capstone (the mock client call) is scored on the four review criteria. Passed when none is a gap.
    const CAP = [['', 'Choose'], ['1', 'Gap'], ['2', 'Developing'], ['3', 'Solid']];
    const capSel = Object.fromEntries((d.rubric || []).map((r) => [r.key, h('select', { 'aria-label': r.label }, CAP.map(([v, l]) => h('option', { value: v }, l)))]));
    const capScen = h('select', { 'aria-label': 'Capstone scenario' }, h('option', { value: '' }, 'Scenario played'), META.scenarios.map((x) => h('option', { value: x.key }, x.label)));
    const capVerdict = h('p', { class: 'muted small' });
    const capVerdictText = () => { const v = Object.values(capSel).map((x) => x.value); capVerdict.textContent = v.some((x) => !x) ? 'Score all four to see the result.' : v.includes('1') ? 'Not passed: a criterion is a gap. The trainee books another capstone call.' : 'Passed: no criterion is a gap.'; };
    Object.values(capSel).forEach((x) => x.addEventListener('change', capVerdictText)); capVerdictText();
    const capBox = h('div', { class: 'cap-box', hidden: true }, h('h3', { style: 'margin:14px 0 6px' }, 'Capstone score'),
      h('p', { class: 'sub' }, 'You played the client. Score the call on the four review criteria. Passed when none is a gap; it counts toward the KUDO Academy certificate.'),
      h('div', { class: 'sig-grid' }, h('label', null, h('span', null, 'Scenario'), capScen), ...(d.rubric || []).map((r) => h('label', { title: r.hint }, h('span', null, r.label), capSel[r.key]))), capVerdict);
    item.addEventListener('change', () => { const it = openJack.find((i) => i.key === item.value); if (it && !title.value) title.value = it.title; capBox.hidden = item.value !== 'mock'; });
    const body = h('textarea', { rows: 8, placeholder: 'Paste the 1:1 transcript or your notes. You can also load a .txt or .vtt file below.' });
    const file = h('input', { type: 'file', accept: '.txt,.vtt,.md,.srt,text/plain', on: { change: async (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 2_000_000) return toast('That file is too large (2 MB max).', true); body.value = await f.text(); toast(`Loaded ${f.name}`); } } });
    const sel = Object.fromEntries(META.scenarios.map((s) => [s.key, h('select', { 'aria-label': s.label }, RATING.map(([v, l]) => h('option', { value: v }, l)))]));
    const hints = h('div', { class: 'muted small' });
    const suggest = async () => {
      if (!body.value.trim()) return toast('Paste the transcript or notes first.', true);
      const r = await api('POST', '/api/admin/inputs/suggest', { text: body.value });
      if (!r.signals.length) { hints.replaceChildren('No scenario was mentioned often enough to suggest a rating. Set them yourself.'); return; }
      for (const s of r.signals) sel[s.scenario].value = s.rating;
      hints.replaceChildren(h('b', null, 'Suggested from the text. Check each one before saving: '), ...r.signals.map((s) => h('div', null, `${sc(s.scenario)}: ${s.rating} (${s.mentions} mentions): “${s.example}”`)));
    };
    const shared = h('textarea', { rows: 3, maxlength: 2000, placeholder: 'What the trainee sees on their Home page (optional). Keep the transcript private.' });
    const save = async () => {
      try {
        const signals = Object.entries(sel).filter(([, s]) => s.value).map(([scenario, s]) => ({ scenario, rating: s.value }));
        const capstone = item.value === 'mock' ? { ...Object.fromEntries(Object.entries(capSel).map(([k, x]) => [k, Number(x.value)])), scenario: capScen.value || null } : null;
        if (capstone && Object.keys(capSel).some((k) => !capstone[k])) return toast('Score all four capstone criteria first.', true);
        const r = await api('POST', `/api/admin/trainees/${personId}/inputs`, { kind: kind.value, happened_on: date.value, title: title.value, link: link.value.trim() || null, body: body.value, signals, item_key: item.value || null, shared_summary: shared.value.trim() || null, capstone });
        toast(r.planChanged ? 'Saved. The plan changed: approve it on the Program tab.' : 'Saved. Levels updated.'); reload();
      } catch (e) { toast(e.message, true); }
    };
    box.replaceChildren(...[
      h('div', { class: 'card' }, h('h2', null, 'Add an input'), h('p', { class: 'sub' }, 'A 1:1, a reviewed call or video, or something you observed. Ratings shape this person\'s plan (it\'s rebuilt as a draft if it needs to change). Their levels move only with their test results.'),
        h('div', { class: 'grid g3' }, h('label', { class: 'f' }, h('span', { class: 'l' }, 'Type'), kind), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Date'), date), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Plan item'), item)),
        h('div', { class: 'grid g2' }, h('label', { class: 'f' }, h('span', { class: 'l' }, 'Title'), title), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Recording link'), link)),
        capBox,
        h('label', { class: 'f' }, h('span', { class: 'l' }, 'Transcript or notes (private)'), body), h('div', { class: 'row' }, file, h('button', { class: 'btn', on: { click: suggest } }, 'Suggest ratings from the text')), hints,
        h('h3', { style: 'margin:14px 0 6px' }, 'What this showed, by scenario'), h('div', { class: 'sig-grid' }, META.scenarios.map((s) => h('label', null, h('span', null, s.short), sel[s.key]))),
        h('p', { class: 'muted small' }, 'Gap caps the level at 45%. Developing sets it between 50 and 69%. Solid raises it to at least 80%.'),
        h('label', { class: 'f' }, h('span', { class: 'l' }, 'Summary for the trainee'), shared), h('button', { class: 'btn primary', on: { click: save } }, 'Save input')),
      h('div', { class: 'card' }, h('h2', null, 'Inputs so far'), d.inputs.length ? d.inputs.map((i) => h('div', { class: 'note-box' },
        h('div', { class: 'row spread' }, h('b', null, `${i.title}`), h('span', { class: 'row' }, h('span', { class: 'chip grey' }, INPUT_KIND[i.kind]), h('button', { class: 'btn sm danger', on: { click: async () => { if (!confirmBox('Delete this input? Levels and the plan are recalculated.')) return; await api('DELETE', `/api/admin/inputs/${i.id}`); toast('Deleted'); reload(); } } }, 'Delete'))),
        h('div', { class: 'muted small' }, metaRow([fmtDate(i.happened_on), i.author, i.item_key ? `ticks off ${i.item_key}` : null])),
        i.signals.length ? h('div', { class: 'row', style: 'margin-top:6px;flex-wrap:wrap' }, i.signals.map((s) => h('span', { class: `chip ${{ gap: 'coral', developing: 'amber', solid: 'green' }[s.rating]}` }, `${sc(s.scenario)}: ${s.rating}`))) : null,
        i.capstone ? h('div', { style: 'margin-top:6px' }, h('span', { class: `chip ${i.capstone.passed ? 'green' : 'coral'}` }, i.capstone.passed ? 'Capstone passed' : 'Capstone not passed'), ' ', (d.rubric || []).map((r) => `${r.label}: ${['', 'gap', 'developing', 'solid'][i.capstone.scores?.[r.key]] || ''}`).join(' · ')) : null,
        i.shared_summary ? h('div', { style: 'margin-top:6px' }, h('b', null, 'Shared: '), i.shared_summary) : null,
        i.link ? h('div', null, h('a', { href: i.link, target: '_blank', rel: 'noopener noreferrer' }, 'Recording')) : null,
        i.body ? h('details', { style: 'margin-top:6px' }, h('summary', null, 'Transcript or notes'), h('div', { class: 'pre' }, i.body)) : null)) : h('div', { class: 'muted' }, 'No inputs yet.'))].filter(Boolean));
  })().catch((e) => box.replaceChildren(h('div', { class: 'card empty' }, h('b', null, 'Couldn\'t load'), e.message)));
  return box;
}

// ------------------------------------------------------------------ preview and curriculum
export async function previewProgramme(id, draft) {
  const data = await api('GET', `/api/admin/trainees/${id}/preview${draft ? '?draft=1' : ''}`);
  const bar = h('div', { class: 'preview-bar' }, h('span', null, `Preview: ${draft ? 'the draft plan for' : 'what'} ${data.user?.name} ${draft ? '' : 'sees'}. Read only.`), h('div', { class: 'row' }, h('a', { class: 'btn sm', href: `#person-${id}`, on: { click: () => sessionStorage.setItem('personTab', 'programme') } }, 'Exit preview')));
  return programmeView(data, { readOnly: true, banner: bar, part: 'all', recapsOf: id });
}

let CUR = null;
/** Courses and What trainees say share one place in the menu: two tabs. */
function contentHead(active, desc) {
  return [pageHead('Courses', desc),
    h('nav', { class: 'tabs', 'aria-label': 'Courses' }, [['curriculum', 'The courses'], ['feedback', 'What trainees say']].map(([k, l]) => h('a', { href: `#${k}`, class: k === active ? 'on' : null, 'aria-current': k === active ? 'page' : null }, l)))];
}
export async function curriculumView(key) {
  if (!CUR) CUR = await api('GET', '/api/admin/curriculum');
  if (key) {
    const m = CUR.modules.find((x) => x.key === key);
    if (!m) return h('div', { class: 'page' }, h('div', { class: 'card empty' }, 'Module not found.'));
    return moduleView({ ...m, pass: 0.8 }, { mode: 'admin' });
  }
  return h('div', { class: 'page' },
    ...contentHead('curriculum', `The ${CUR.modules.length} courses trainees take. Open one to read it exactly as they do.`),
    h('div', { class: 'cr-grid' }, CUR.modules.map((m) => h('a', { class: 'cr', href: `#curriculum-${m.key}` },
      h('span', { class: 'cr-ic' }, aicon('book', 22)), h('b', null, m.title), h('p', null, m.summary),
      h('div', { class: 'cr-facts' }, h('span', { title: 'Reading and practice time' }, aicon('clock', 14), `${m.minutes} min`), h('span', { title: 'Questions in Prove it' }, aicon('check', 14), `${m.quiz?.length ?? 0} questions`),
        h('span', { title: CUR.depth[m.depth]?.can || '' }, aicon('person', 14), DEPTH_LABEL[m.depth]))))),
    h('details', { class: 'card adm-more' }, h('summary', null, 'Where the sources disagree, and what the courses teach'), CUR.decisions.map((x) => h('div', { class: 'q-item' }, h('b', null, x.topic), h('div', null, x.decision)))),
    h('p', { class: 'muted small' }, 'Video and Guide links in the courses open the ', h('a', { href: CUR.folder, target: '_blank', rel: 'noopener noreferrer' }, 'Academy SharePoint folder'), '.'));
}
void dateOnly; void modal;

// ------------------------------------------------------------------ explain-it reviews
// Why a recording or practice is on this page, in one line the trainer can act on.
function whyHere(x) {
  if (x.human_requested) return ['The trainee asked for your view', 'bad', 'chat'];
  if (x.status === 'submitted') return ['The automatic review couldn\'t run: score it yourself', 'bad', 'alert'];
  if (x.auto?.flags?.length) return [`Flagged: ${x.auto.flags.join('; ')}`, 'wait', 'flag'];
  if (x.auto?.rating === 'gap') return ['Scored as a gap: confirm before it counts', 'wait', 'alert'];
  return ['Random spot-check of an automatic review', 'info', 'sparkle'];
}
const KP = { ok: ['Covered', 'check'], unsure: ['Not sure', 'clock'], miss: ['Not heard', 'alert'] };
const RATING_WORD = { solid: 'Solid', developing: 'Developing', gap: 'Gap' };
/** The recap before a review is saved: what changes for the trainee. Resolves true on Confirm. */
function confirmReview(x, pv) {
  return new Promise((resolve) => {
    let done = false; const finish = (v, close) => { if (done) return; done = true; close?.(); resolve(v); };
    const delta = (a, b) => (a == null || b == null ? '' : b === a ? ' (no change)' : ` (${b > a ? '+' : ''}${b - a})`);
    const row = (label, value, note) => h('div', { class: 'rr-row' }, h('span', null, label), h('b', null, value), note ? h('small', null, note) : null);
    const rows = [
      row('Score', pv.score.before != null ? `${pv.score.before}% → ${pv.score.after}%` : `${pv.score.after}%`, pv.score.by ? `replaces ${pv.score.by}` : null),
      row('Rating', RATING_WORD[pv.rating], pv.rating === 'gap' ? 'below what the course needs' : null),
    ];
    if (!pv.counts) rows.push(row('Counts?', 'No', 'a retry: the trainee gets your feedback, nothing else changes'));
    else {
      if (pv.course) rows.push(row(pv.course.label, `${pv.course.before}% → ${pv.course.after}%${delta(pv.course.before, pv.course.after)}`, `course target ${pv.course.target}%`));
      if (pv.readiness) rows.push(row('Readiness', `${pv.readiness.before}% → ${pv.readiness.after}%${delta(pv.readiness.before, pv.readiness.after)}`, 'the average of the 12 courses'));
      if (x.kind === 'practice') rows.push(row('Practice task', pv.signOff ? 'Signed off' : 'Stays open', pv.signOff ? 'ticked on their plan' : 'a Gap doesn\'t sign it off'));
      rows.push(row('Their plan', pv.planChange ? 'Changes' : 'Unchanged', pv.planChange ? 'a new version waits for your approval in Plans' : null));
    }
    modal(`Confirm your review of ${x.name}`, h('div', { class: 'rr' }, h('p', { class: 'muted' }, `${x.module}, ${x.kind === 'practice' ? 'practice task' : 'Explain it'}. Here is what saving changes for the trainee:`), ...rows,
      h('p', { class: 'muted small' }, 'The trainee sees your score and comment in the course.')),
    { onClose: () => finish(false), actions: (close) => [h('button', { class: 'btn', on: { click: () => finish(false, close) } }, 'Back'), h('button', { class: 'btn primary', on: { click: () => finish(true, close) } }, 'Confirm and save')] });
  });
}
export async function reviewsView() {
  const d = await api('GET', '/api/admin/reviews');
  const pending = d.items.filter((x) => x.status !== 'reviewed' && x.needs_human), done = d.items.filter((x) => !(x.status !== 'reviewed' && x.needs_human));
  const card = (x, isDone) => {
    const start = x.rubric || x.auto?.rubric || {};
    const segs = d.rubric.map((c) => ({ c, s: segmented(c.label, [[1, 'Not yet'], [2, 'Partly'], [3, 'Fully']], start[c.key] ?? null, c.hint) }));
    const comment = h('textarea', { rows: 2, placeholder: 'A few words for the trainee (they see it with your score)' }, x.review_comment || '');
    const [why, tone, ic] = whyHere(x);
    const avg = x.auto?.avg;
    return h('article', { class: `card rv ${isDone ? 'is-done' : ''}` },
      h('header', { class: 'rv-h' }, h('span', { class: 'avatar' }, initials(x.name)),
        h('div', null, h('b', null, x.name), h('small', null, `${x.module}, ${x.kind === 'practice' ? 'practice task' : 'Explain it'}, sent ${fmtDate(x.created_at)}${x.counts === false ? ' (a retry: it does not count)' : ''}`)),
        isDone ? status(x.status === 'reviewed' ? 'Reviewed by you' : 'Automatic score kept', 'ok') : status(why, tone, ic)),
      h('div', { class: 'rv-body' },
        h('div', { class: 'rv-left' },
          h('p', { class: 'rv-q' }, h('span', null, 'The question'), x.prompt),
          x.has_audio ? h('audio', { controls: true, preload: 'none', src: `/api/admin/submissions/${x.id}/audio` }) : null,
          x.transcript ? h('details', { class: 'rv-tr' }, h('summary', null, 'Read the transcript'), h('div', { class: 'pre' }, x.transcript)) : x.text_answer ? h('div', { class: 'pre rv-text' }, x.text_answer) : null,
          x.points?.length ? h('div', { class: 'rv-kp' }, h('b', null, 'What a good answer covers'),
            h('ul', null, x.points.map((p, i) => { const a = x.auto?.points?.[i]; const k = a ? (a.covered ? 'ok' : a.unsure ? 'unsure' : 'miss') : null;
              return h('li', { class: k ? `kp-${k}` : '' }, k ? h('span', { class: 'rv-kpi', title: KP[k][0] }, aicon(KP[k][1], 14)) : h('span', { class: 'rv-kpi none' }), h('span', null, p), k ? h('em', null, KP[k][0]) : null); }))) : null),
        h('div', { class: 'rv-right' },
          x.auto?.rubric ? h('div', { class: 'rv-auto' }, scoreRing(avg != null ? Math.round((avg / 3) * 100) : 0, { label: avg != null ? `${avg}/3` : '–', size: 'sm' }),
            h('div', null, h('b', null, `Automatic review: ${x.auto.rating}`), h('p', null, x.auto.note), x.auto.metrics ? h('small', null, `${x.auto.metrics.wpm ?? '?'} words a minute, ${x.auto.metrics.fillers ?? 0} filler words`) : null)) : null,
          h('div', { class: 'rv-score' }, h('b', null, isDone ? 'The score' : 'Your score'), ...segs.map((g) => g.s.el)),
          comment,
          h('button', { class: 'btn primary', on: { click: async () => {
            const rubric = Object.fromEntries(segs.map((g) => [g.c.key, Number(g.s.value())]));
            if (Object.values(rubric).some((v) => !v)) { toast('Pick a level on each line first.', true); return; }
            let pv; try { pv = await api('POST', `/api/admin/submissions/${x.id}/review/preview`, { rubric }); } catch (e) { toast(e.message, true); return; }
            if (!(await confirmReview(x, pv))) return;
            try { const r = await api('POST', `/api/admin/submissions/${x.id}/review`, { rubric, comment: comment.value.trim() || null }); toast(`Saved: it counts as ${r.rating}${r.planChanged ? '. Their plan changed: approve it in Plans.' : '.'}`); window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (e) { toast(e.message, true); }
          } } }, isDone ? 'Update the score' : x.status === 'auto' ? 'Save my score' : 'Save my score'))));
  };
  const asked = pending.filter((x) => x.human_requested).length;
  return h('div', { class: 'page' },
    pageHead('Reviews', 'Recordings and practice are scored automatically. Here you check the few that need a person: your score replaces the automatic one.'),
    tiles(tile('mic', pending.length, 'waiting for you', 'flagged, gaps, requests and random checks', { tone: 'blue' }),
      tile('chat', asked, 'asked for by a trainee', null, { tone: 'coral' }),
      tile('check', done.length, 'reviewed recently', null, { tone: 'green' })),
    pending.length ? pending.map((x) => card(x, false)) : emptyKd('Nothing to check', 'When a recording is flagged, scored as a gap, or a trainee asks for your view, it appears here.'),
    done.length ? h('details', { class: 'adm-more rv-done' }, h('summary', null, `Recent reviews (${Math.min(done.length, 20)})`), done.slice(0, 20).map((x) => card(x, true))) : null);
}

// ------------------------------------------------------------------ feedback and item analysis
export async function feedbackView() {
  const d = await api('GET', '/api/admin/feedback');
  const f1 = (v) => (v == null ? 'None' : v.toFixed(1));
  const low = (v) => v != null && v < 3.5;
  return h('div', { class: 'page' },
    ...contentHead('feedback', 'How trainees rate each course, the questions they miss most, and their comments. Comments are shown without names.'),
    tiles(tile('star', d.survey.nps ?? '–', 'would recommend it (NPS)', `${d.survey.n} end-of-program answer${d.survey.n === 1 ? '' : 's'}`, { tone: 'amber' }),
      tile('chat', d.modules.reduce((a, m) => a + m.n, 0), 'course ratings', 'given at the end of each course', { tone: 'blue' }),
      tile('alert', d.hardest.length, 'questions to watch', 'answered at least twice', { tone: 'coral' })),
    h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'How each course is rated'), h('p', { class: 'sub' }, 'Average from 1 to 5. A red bar is under 3.5: worth a look.'),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Course', 'Answers', 'Clear', 'Relevant', 'Confident after'].map((x, i) => h('th', { class: i === 1 ? 'num' : '' }, x)))),
        h('tbody', null, d.modules.map((m) => h('tr', null, h('td', null, m.title), h('td', { class: 'num' }, m.n), ...['clear', 'relevant', 'confidence'].map((k) => h('td', null, m[k] == null ? h('span', { class: 'muted small' }, 'No ratings') : h('span', { class: 'fb-bar' }, h('span', null, h('i', { class: low(m[k]) ? 'low' : '', style: `width:${(m[k] / 5) * 100}%` })), h('b', null, f1(m[k]))))))))))),
    h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'Questions missed most'), h('p', { class: 'sub' }, 'A low bar points to unclear content or a misconception. People who were sure and still wrong are the strongest sign.'),
      d.hardest.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Question', 'Course', 'Answered', 'Right', 'Sure but wrong'].map((x, i) => h('th', { class: [2, 4].includes(i) ? 'num' : '' }, x)))),
        h('tbody', null, d.hardest.map((x) => h('tr', null, h('td', null, x.q), h('td', null, x.module), h('td', { class: 'num' }, x.n), h('td', null, h('span', { class: 'fb-bar' }, h('span', null, h('i', { class: x.rate < 50 ? 'low' : '', style: `width:${x.rate}%` })), h('b', null, `${x.rate}%`))), h('td', { class: 'num' }, x.confWrong || '')))))) : h('div', { class: 'muted' }, 'Appears once questions have been answered at least twice.')),
    qualityCard(d.stats || []),
    agreementCard(d.agreement),
    h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'Comments on modules'), d.comments.length ? d.comments.map((c) => h('div', { class: 'note-box' }, h('b', null, c.module), h('div', null, c.comment), h('div', { class: 'when' }, fmtDate(c.created_at)))) : h('div', { class: 'muted' }, 'No comments yet.')),
    h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'End-of-programme survey'), d.survey.n ? h('div', null,
      Object.entries(d.survey.averages).map(([q, v]) => h('div', { class: 'row spread', style: 'padding:6px 0;border-top:1px solid var(--border-soft)' }, h('span', null, q), h('b', null, f1(v)))),
      h('h3', { style: 'margin-top:12px' }, 'Used it with a client yet?'), d.survey.applied.map((a) => h('div', { class: 'row spread' }, h('span', null, a.o), h('b', null, a.n))),
      d.survey.texts.map((t) => h('div', { style: 'margin-top:12px' }, h('h3', null, t.q), t.answers.length ? t.answers.map((a) => h('div', { class: 'note-box' }, a)) : h('div', { class: 'muted' }, 'No answers.')))) : h('div', { class: 'muted' }, 'Opens in week 12 of each plan.')))
}

const VERDICT_CHIP = { keep: 'green', 'too few answers yet': 'grey' };
function qualityCard(stats) {
  const flagged = stats.filter((x) => !['keep', 'too few answers yet'].includes(x.verdict));
  const row = (x) => h('tr', null,
    h('td', null, x.q, x.options ? h('details', null, h('summary', { class: 'small' }, 'Options picked'), h('ul', { class: 'ans-list' }, x.options.map((o) => h('li', null, o.key ? h('b', null, o.o) : o.o, `, ${o.n}${!o.key && o.n === 0 && x.n >= 20 ? ', never picked' : ''}`)))) : null),
    h('td', null, x.module), h('td', { class: 'num' }, x.n), h('td', { class: 'num' }, `${x.p}%`), h('td', { class: 'num' }, x.d == null ? 'None' : x.d.toFixed(2)),
    h('td', null, h('span', { class: `chip ${VERDICT_CHIP[x.verdict] || 'coral'}` }, x.verdict)));
  return h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'Question quality'),
    h('p', { class: 'sub' }, 'From first attempts only. Success is the share answered right. Separation is how much better strong trainees do on this question than weak ones (0.2 or more is good; below 0 means the key may be wrong). The numbers mean little under 20 answers.'),
    stats.length ? h('div', null,
      h('p', null, flagged.length ? `${flagged.length} question${flagged.length > 1 ? 's' : ''} to look at.` : 'No question needs attention yet.'),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Question', 'Module', 'Answers', 'Success', 'Separation', 'Verdict'].map((x, i) => h('th', { class: i > 1 && i < 5 ? 'num' : '' }, x)))),
        h('tbody', null, [...flagged, ...stats.filter((x) => !flagged.includes(x))].map(row))))) : h('div', { class: 'muted' }, 'Appears once trainees have taken checks.'));
}
function agreementCard(a) {
  if (!a) return null;
  return h('div', { class: 'card', style: 'margin-top:16px' }, h('h2', null, 'Automatic review compared with the KUDO Trainer'),
    h('p', { class: 'sub' }, `Every recording or practice that the KUDO Trainer also reviewed (${a.n} so far). ${a.enough ? 'Enough to judge: tune the automatic review where agreement is low.' : 'About 30 are needed before tuning anything.'} Clarity is a tip only and doesn't count towards levels until it agrees well.`),
    a.n ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Rubric line', 'Compared', 'Same score', 'Within 1 point'].map((x, i) => h('th', { class: i ? 'num' : '' }, x)))),
      h('tbody', null, a.lines.map((l) => h('tr', null, h('td', null, l.label), h('td', { class: 'num' }, l.n), h('td', { class: 'num' }, l.exactPct == null ? 'None' : `${l.exactPct}%`), h('td', { class: 'num' }, l.within1Pct == null ? 'None' : `${l.within1Pct}%`))),
        h('tr', null, h('td', null, h('b', null, 'Overall rating (Gap / Developing / Solid)')), h('td', { class: 'num' }, a.rating.n), h('td', { class: 'num' }, a.rating.samePct == null ? 'None' : `${a.rating.samePct}%`), h('td', null, ''))))) : h('div', { class: 'muted' }, 'Appears once the KUDO Trainer has spot-checked a submission.'));
}

// ------------------------------------------------------------------ test trainees (Users & access)
export function testTraineesCard() {
  const box = h('div', { class: 'tt-wrap' }, h('div', { class: 'muted' }, 'Loading…'));
  const draw = async () => {
    const list = await api('GET', '/api/admin/demo');
    const first = h('input', { type: 'text', placeholder: 'Your first name, e.g. Erick', maxlength: 30, 'aria-label': 'First name of the tester' });
    box.replaceChildren(
      h('h2', { class: 'pl-h' }, 'All test trainees'),
      list.length ? h('div', { class: 'tt-grid' }, list.map((u) => h('div', { class: 'card tt-card' },
        h('div', { class: 'pl-top' }, h('span', { class: 'avatar' }, initials(u.name)), h('div', null, h('b', null, u.name), h('small', { class: 'muted' }, u.email))),
        u.must_change_password ? status('Not used yet', 'off') : status(`In use${u.last_login_at ? `, last on ${fmtDate(u.last_login_at)}` : ''}`, 'ok'),
        h('div', { class: 'tt-acts' }, h('button', { class: 'btn sm primary', on: { click: () => actAs(u.id) } }, aicon('play', 14), 'Take the courses'),
          h('a', { class: 'btn sm', href: `#person-${u.id}` }, 'See it as admin'),
          h('button', { class: 'btn sm', title: 'Progress, recordings and password go back to the start', on: { click: async () => {
            if (!confirmBox(`Reset ${u.name}? Its progress, recordings and password go back to the start.`)) return;
            try { await api('POST', `/api/admin/demo/${u.id}/reset`); toast('Reset. Sign in again with the generic password.'); draw(); } catch (e) { toast(e.message, true); }
          } } }, 'Start over'))))) : emptyKd('No test trainees yet', 'Create one below to try the trainee side.'),
      h('div', { class: 'card tt-new' }, h('div', null, h('b', null, 'Create a test trainee'), h('p', { class: 'muted small' }, 'One per tester: the first sign-in changes its password. It never counts in team results.')),
        h('div', { class: 'row', style: 'gap:8px' }, first, h('button', { class: 'btn primary', on: { click: async () => {
          try { const r = await api('POST', '/api/admin/demo', { name: first.value }); toast(`Created: sign in as ${r.email}`); draw(); } catch (e) { toast(e.message, true); }
        } } }, 'Create'))));
  };
  draw().catch((e) => box.replaceChildren(h('div', { class: 'muted' }, e.message)));
  return box;
}

export async function actAs(id) {
  try { await api('POST', '/api/auth/act-as', { id }); location.hash = 'programme'; location.reload(); } catch (e) { toast(e.message, true); }
}

// "View as a trainee": step straight into the admin's own test trainee (demo.<first name>@kudo.ai), or pick one.
/** Practice mode: switch to practice mode on a fictional team (the test trainees), reset it, or leave. */
export async function practiceView(me) {
  const go = async (on) => { try { await api('POST', '/api/auth/practice', { on }); location.hash = on ? 'team' : 'practice'; location.reload(); } catch (e) { toast(e.message, true); } };
  const reset = async (btn) => { btn.disabled = true; btn.textContent = 'Resetting…'; try { await api('POST', '/api/admin/practice/reset'); toast('The practice team is back to its starting point'); location.reload(); } catch (e) { toast(e.message, true); btn.disabled = false; btn.textContent = 'Reset the practice team'; } };
  const what = [
    ['people', 'A fictional team', 'About a dozen test trainees across Sales, Client Managers, Meeting Services, Language Services, Partnerships and Support, with knowledge test results, plans waiting, plans under way, one newcomer in Month 0 and one on another track.'],
    ['check', 'Practice every admin task', 'Approve plans, review recordings, sign off practice, log 1:1s, set team targets, read the Team page and Today.'],
    ['lock', 'Nothing real changes', 'Courses, content, people, imports and Program settings are read-only. Team targets set here only apply to the practice team.'],
  ];
  return h('div', { class: 'page' }, pageHead('Practice mode', 'Learn the admin side on a fictional team before working with the real one, or check every page and course before handing over.'),
    h('section', { class: 'card pr-card' },
      h('ul', { class: 'pr-list' }, what.map(([ic, t, d]) => h('li', null, h('span', { class: 'pr-ic' }, aicon(ic, 20)), h('div', null, h('b', null, t), h('p', null, d))))),
      h('div', { class: 'row', style: 'gap:10px;margin-top:8px' },
        me.practice ? [h('button', { class: 'btn primary', on: { click: () => go(false) } }, 'Leave practice mode'), h('button', { class: 'btn', on: { click: (e) => reset(e.currentTarget) } }, 'Reset the practice team')]
          : h('button', { class: 'btn primary', on: { click: () => go(true) } }, 'Start practice mode'))));
}
export async function tryView(me) {
  const list = await api('GET', '/api/admin/demo');
  const first = String(me.email || '').split('@')[0].split(/[._-]/)[0].toLowerCase();
  const mine = list.find((u) => u.email.toLowerCase() === `demo.${first}@kudo.ai`);
  const page = h('div', { class: 'page' }, pageHead('View as a trainee', 'See the Academy exactly as a trainee does, with a test account that never counts. A banner at the top brings you back here in one click.'),
    mine ? h('div', { class: 'card tt-mine' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('div', null, h('b', null, 'Your own test trainee'), h('p', { class: 'muted small' }, `${mine.name}, ${mine.email}`)), h('button', { class: 'btn primary', on: { click: () => actAs(mine.id) } }, aicon('play', 16), 'Start as my test trainee')) : null,
    testTraineesCard());
  return page;
}
