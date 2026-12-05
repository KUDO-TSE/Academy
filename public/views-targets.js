// Targets (admins): what each team should reach by the end of the 12-week Program. One card per team: the knowledge
// bar shows where the team is now and the flag on it is the target, dragged to raise or lower expectations. "By course"
// opens one bar per course. A course nobody touched follows the general target (10 points lower for the courses the
// team hands over to Technical Support); one set by hand keeps its own value. Saving applies right away to everyone on
// that team: their course targets, their readiness and KUDOG's answers. When unsure, describe the team in plain English
// and KUDOG suggests targets to review before saving.
import { h, api, toast } from './ui.js';
import { pageHead, status, aicon, figHelp, figuresButton } from './adm-ui.js';

const bandOf = (v, t) => (v == null ? 'none' : v >= t ? 'ready' : v >= t - 10 ? 'nearly' : v >= 50 ? 'developing' : 'gap');
const OFF = { handover: 10, know: 20 };

/** A knowledge bar with its target as a slider: the fill is the team now, the flag is the target. */
function targetBar({ now, value, label, big = false, onInput }) {
  const fill = h('i', { class: 'gt-fill', style: `width:${now ?? 0}%` });
  const flag = h('i', { class: 'gt-flag', style: `left:${value}%` });
  const track = h('div', { class: `gt-track b-${bandOf(now, value)}` }, fill, flag);
  const out = h('b', { class: 'gt-val' }, `${value}%`);
  const input = h('input', {
    // 0 to 100 so the thumb sits exactly over the bar's scale; below 40% snaps back to 40%.
    type: 'range', min: 0, max: 100, step: 1, value, class: 'gt-range', 'aria-label': `${label}: target`,
    'aria-valuetext': `Target ${value}%${now != null ? `, team now ${now}%` : ''}`,
    on: { input: (e) => { let v = Number(e.target.value); if (v < 40) { v = 40; e.target.value = 40; } onInput(v); } },
  });
  const set = (v, { silent = false } = {}) => {
    flag.style.left = `${v}%`; out.textContent = `${v}%`; track.className = `gt-track b-${bandOf(now, v)}`;
    if (!silent && Number(input.value) !== v) input.value = v;
    input.setAttribute('aria-valuetext', `Target ${v}%${now != null ? `, team now ${now}%` : ''}`);
  };
  const el = h('div', { class: `gt-bar${big ? ' big' : ''}` }, h('div', { class: 'gt-wrap' }, track, input), out);
  return { el, set };
}

function teamCard(t, data, reload) {
  // Working copy: general, courses set by hand, description. Nothing is saved until Save.
  const st = { general: t.general, courses: Object.fromEntries(t.courses.filter((c) => c.byHand).map((c) => [c.scenario, c.target])), description: t.description, dirty: false };
  const derived = (c) => Math.max(40, Math.min(100, st.general - (OFF[c.depth] || 0)));
  const valueOf = (c) => st.courses[c.scenario] ?? derived(c);
  const saveBtn = h('button', { class: 'btn primary', disabled: true }, 'Save for this team');
  const dirty = () => { st.dirty = true; saveBtn.disabled = false; };

  const rows = t.courses.map((c) => {
    const follow = h('button', { class: 'gt-follow', hidden: st.courses[c.scenario] == null, title: 'Follow the general target again',
      on: { click: () => { delete st.courses[c.scenario]; bar.set(derived(c)); follow.hidden = true; dirty(); } } }, 'Follow the general target');
    const bar = targetBar({ now: c.now, value: valueOf(c), label: c.label, onInput: (v) => { st.courses[c.scenario] = v; bar.set(v, { silent: true }); follow.hidden = false; dirty(); } });
    return { c, bar, follow, el: h('div', { class: 'gt-row' },
      h('div', { class: 'gt-name' }, h('b', null, c.short), h('small', null, c.depth === 'handover' ? 'Set up with Support' : c.depth === 'know' ? 'Know' : 'Set up'), follow),
      bar.el) };
  });
  const syncCourses = () => rows.forEach((r) => { if (st.courses[r.c.scenario] == null) r.bar.set(derived(r.c)); else { r.bar.set(st.courses[r.c.scenario]); r.follow.hidden = false; } });

  const general = targetBar({ now: t.now, value: st.general, label: `${t.team}, general knowledge`, big: true,
    onInput: (v) => { st.general = v; general.set(v, { silent: true }); syncCourses(); dirty(); } });

  const open = h('button', { class: 'gt-open', 'aria-expanded': 'false' }, aicon('book', 16), 'By course');
  const list = h('div', { class: 'gt-list', hidden: true }, rows.map((r) => r.el));
  open.addEventListener('click', () => { list.hidden = !list.hidden; open.setAttribute('aria-expanded', String(!list.hidden)); open.classList.toggle('on', !list.hidden); });

  // Describe the team, KUDOG suggests.
  const ta = h('textarea', { rows: 4, placeholder: `What should ${t.team} be able to do with KUDO by the end of the Program? For example: explain every solution to a client, set up Teams and Zoom meetings on their own, and know when to hand over streaming to Technical Support.`, 'aria-label': `Describe what ${t.team} should be able to do` });
  ta.value = st.description || '';
  ta.addEventListener('input', () => { st.description = ta.value; dirty(); });
  const note = h('div', { class: 'gt-note', hidden: true });
  const ask = h('button', { class: 'btn', on: { click: async () => {
    ask.disabled = true; ask.textContent = 'KUDOG is thinking…';
    try {
      const now = Object.fromEntries(t.courses.map((c) => [c.scenario, c.now]));
      const s = await api('POST', '/api/admin/group-targets/suggest', { team: t.team, description: ta.value, now });
      const named = Object.entries(s.courses || {}).map(([k, v]) => `${t.courses.find((c) => c.scenario === k)?.short || k} ${v}%`);
      const use = h('button', { class: 'btn primary sm', on: { click: () => {
        st.general = s.general; st.courses = { ...s.courses }; general.set(s.general); syncCourses();
        if (named.length) { list.hidden = false; open.setAttribute('aria-expanded', 'true'); open.classList.add('on'); }
        dirty(); note.hidden = true; toast('Applied: review, then save');
      } } }, 'Use these targets');
      note.replaceChildren(
        h('p', { class: 'gt-hand' }, `${s.general}% for ${t.team}${named.length ? `, and ${named.join(', ')}` : ''}.`),
        h('p', { class: 'gt-why' }, s.why || ''), use);
      note.hidden = false;
    } catch (e) { toast(e.message, true); }
    ask.disabled = false; ask.replaceChildren(aicon('sparkle', 16), 'Suggest a target');
  } } }, aicon('sparkle', 16), 'Suggest a target');

  saveBtn.addEventListener('click', async () => {
    saveBtn.disabled = true;
    try { await api('PUT', `/api/admin/group-targets/${encodeURIComponent(t.team)}`, { general: st.general, courses: st.courses, description: st.description }); toast(`Saved: ${t.team} sees the new targets now`); reload(); }
    catch (e) { toast(e.message, true); saveBtn.disabled = false; }
  });
  const reset = t.set ? h('button', { class: 'btn ghost', on: { click: async () => {
    if (!confirm(`Put ${t.team} back on the Program target (${data.programTarget}%)?`)) return;
    try { await api('PUT', `/api/admin/group-targets/${encodeURIComponent(t.team)}`, { reset: true }); toast(`${t.team} is back on the Program target`); reload(); } catch (e) { toast(e.message, true); }
  } } }, 'Back to the Program target') : null;

  const who = t.set ? status(`Set${t.updated_by ? ` by ${t.updated_by.split('@')[0]}` : ''}${t.updated_at ? `, ${new Date(t.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ''}`, 'ok')
    : status('Program target', 'off');
  return h('section', { class: `card gt-card${t.members ? '' : ' is-empty'}` },
    h('div', { class: 'gt-head' },
      h('div', null, h('h2', null, t.team), h('p', { class: 'gt-sub' }, t.members ? `${t.members} ${t.members === 1 ? 'person' : 'people'} in the 12-week Program${t.now != null ? `, team readiness ${t.now}% now` : ''}` : 'No one from this team in the 12-week Program yet', t.now != null ? figHelp('teamReadiness') : null)),
      who),
    general.el,
    open, list,
    h('div', { class: 'gt-desc' }, h('label', null, 'Not sure? Describe what this team should be able to do'), ta, h('div', { class: 'gt-acts' }, ask)),
    note,
    h('div', { class: 'gt-save' }, saveBtn, reset));
}

export async function targetsView() {
  const root = h('div', null);
  const load = async () => {
    const data = await api('GET', '/api/admin/group-targets');
    const teams = [...data.teams].sort((a, b) => (b.members > 0) - (a.members > 0) || b.members - a.members || a.team.localeCompare(b.team));
    root.replaceChildren(
      pageHead('Targets', `What each team should reach by the end of the 12-week Program. The bar is the team now; drag the flag to set the target. Saving applies right away to everyone on that team. Without a team target, the Program target applies (${data.programTarget}%, ${OFF.handover} points lower for courses handed over to Technical Support).`, figuresButton()),
      data.unlisted?.length ? h('div', { class: 'card gt-unlisted' }, status(`${data.unlisted.length} ${data.unlisted.length === 1 ? 'person isn\'t' : 'people aren\'t'} counted in any team`, 'wait', 'alert'),
        h('p', null, `${data.unlisted.map((u) => `${u.name} (${u.team || 'no team'})`).join(', ')}. They follow the Program target until they have a team from the list. `, h('a', { href: '#users' }, 'Fix in Users & access'))) : null,
      h('div', { class: 'gt-grid' }, teams.map((t) => teamCard(t, data, load))),
      kpiTargetsCard());
  };
  await load();
  return root;
}

/** The targets behind the KPIs on Reports: what "good" means for the Program and for the Academy team. */
function kpiTargetsCard() {
  const box = h('section', { class: 'card', id: 'kpi-targets', style: 'margin-top:20px' }, h('h2', null, 'KPI targets'), h('p', { class: 'muted' }, 'Loading…'));
  api('GET', '/api/admin/kpi-targets').then(({ targets }) => {
    const inputs = {};
    const unit = (u) => ({ '%': '%', days: 'days', pts: 'points', score: '', count: '' })[u] || '';
    const row = (k) => { const i = h('input', { type: 'number', value: k.value ?? '', placeholder: 'No target', style: 'width:90px', 'aria-label': `Target: ${k.label}` }); inputs[k.key] = i;
      return h('div', { class: 'kt-row' }, h('div', null, h('b', null, k.label), h('div', { class: 'muted small' }, k.says)), h('div', { class: 'row', style: 'gap:6px' }, h('span', { class: 'muted small' }, k.better === 'down' ? 'at most' : 'at least'), i, h('span', { class: 'muted small' }, unit(k.unit)))); };
    const save = h('button', { class: 'btn primary', type: 'button', on: { click: async () => {
      try { await api('PUT', '/api/admin/kpi-targets', { targets: Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value === '' ? null : Number(i.value)])) }); toast('KPI targets saved'); } catch (e) { toast(e.message, true); }
    } } }, 'Save the KPI targets');
    box.replaceChildren(h('h2', null, 'KPI targets'), h('p', { class: 'rec-status' }, 'What "good" means for the figures on Reports. Each KPI shows green when it meets its target. Past weeks keep the target they had.'),
      h('h3', { class: 'kt-h' }, 'How the Program is doing'), ...targets.filter((k) => k.group === 'exec').map(row),
      h('h3', { class: 'kt-h' }, 'How we support people'), ...targets.filter((k) => k.group === 'trainer').map(row), save);
  }).catch((e) => box.replaceChildren(h('h2', null, 'KPI targets'), h('p', { class: 'muted' }, e.message)));
  return box;
}
