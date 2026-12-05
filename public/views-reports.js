// Reports: an executive summary as a PDF, for one trainee, a team or everyone, one program or all, over a period.
// The PDF holds the figures, dated examples behind them, and suggestions with dates and success metrics.
import { h, api, toast } from './ui.js';
import { kpiBlock } from './views-kpis.js';

const iso = (d) => d.toISOString().slice(0, 10);
const PRESETS = [
  ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['start', 'Since the Program started'], ['custom', 'Choose the dates'],
];

/** Download the PDF; on a refusal, show the reason instead. */
async function download(params, btn, url = '/api/admin/reports/pdf', what = 'PDF') {
  const label = btn.textContent; btn.disabled = true; btn.textContent = `Preparing the ${what}…`;
  try {
    const r = await fetch(`${url}?${new URLSearchParams(params)}`, { credentials: 'same-origin', headers: { 'X-Requested-With': 'academy' } });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'The report could not be prepared.'); }
    const blob = await r.blob();
    const name = decodeURIComponent((r.headers.get('content-disposition') || '').match(/filename\*=UTF-8''([^;]+)/)?.[1] || 'KUDO Academy report.pdf');
    const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    toast(`${what === 'PDF' ? 'Report' : 'Slides and script'} downloaded`);
  } catch (e) { toast(e.message, true); } finally { btn.disabled = false; btn.textContent = label; }
}

/** Open Reports with a trainee already picked (from their profile). */
export function reportFor(userId) { sessionStorage.setItem('reportPreset', JSON.stringify({ kind: 'person', userId })); location.hash = 'reports'; }

export async function reportsView() {
  const o = await api('GET', '/api/admin/reports/options');
  const preset = (() => { try { return JSON.parse(sessionStorage.getItem('reportPreset') || 'null'); } catch { return null; } })();
  sessionStorage.removeItem('reportPreset');
  let kind = preset?.kind || 'all';
  const person = h('select', { 'aria-label': 'Trainee' }, o.people.map((p) => h('option', { value: p.id, selected: preset?.userId === p.id }, `${p.name}${p.team ? `, ${p.team}` : ''}`)));
  const team = h('select', { 'aria-label': 'Team' }, o.teams.map((t) => h('option', { value: t }, t || 'No team')));
  const track = h('select', { 'aria-label': 'Program' }, h('option', { value: 'all' }, 'All programs'), o.tracks.map((t) => h('option', { value: t.key }, t.label)));
  const period = h('select', { 'aria-label': 'Period' }, PRESETS.map(([v, l]) => h('option', { value: v, selected: v === '30' }, l)));
  const today = new Date();
  const from = h('input', { type: 'date', value: iso(new Date(today.getTime() - 30 * 864e5)), 'aria-label': 'From' });
  const to = h('input', { type: 'date', value: iso(today), max: iso(today), 'aria-label': 'To' });
  const dates = h('div', { class: 'row', style: 'gap:8px;margin-top:8px;display:none' }, from, h('span', { class: 'muted' }, 'to'), to);
  period.addEventListener('change', () => { dates.style.display = period.value === 'custom' ? 'flex' : 'none'; });
  const who = h('div', { class: 'rec-kinds', role: 'radiogroup', 'aria-label': 'Who is the report about?' });
  const pick = h('div');
  const draw = () => {
    who.replaceChildren(...[['person', 'One trainee', 'Their status, courses, evidence and what to do next.'], ['team', 'A team', 'Who\'s where, the courses that hold them back, then a page per person.'], ['all', 'All trainees', 'The whole Academy, then a page per person.']]
      .map(([k, l, d]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(kind === k), class: `rec-kind ${kind === k ? 'on' : ''}`, on: { click: () => { kind = k; draw(); } } }, h('b', null, l), h('span', null, d))));
    pick.replaceChildren(...[kind === 'person' ? h('label', { class: 'f' }, h('span', { class: 'l' }, 'Trainee'), person) : kind === 'team' ? h('label', { class: 'f' }, h('span', { class: 'l' }, 'Team'), team) : null].filter(Boolean));
  };
  draw();
  const go = h('button', { class: 'btn primary', type: 'button' }, 'Download the PDF');
  go.addEventListener('click', () => {
    const params = { kind, track: track.value };
    if (kind === 'person') params.userId = person.value;
    if (kind === 'team') params.team = team.value;
    if (period.value === 'custom') { if (!from.value || !to.value || from.value >= to.value) return toast('Choose a start date before the end date.', true); params.from = from.value; params.to = to.value; }
    else if (period.value !== 'start') { params.from = iso(new Date(today.getTime() - Number(period.value) * 864e5)); params.to = iso(today); }
    download(params, go);
  });
  // The monthly report for the all-hands: 1 to 3 slides and the script.
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1)); return [d.toISOString().slice(0, 7), d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) + (i === 0 ? ' (so far)' : '')]; });
  const month = h('select', { 'aria-label': 'Month' }, months.map(([v, l], i) => h('option', { value: v, selected: i === (today.getUTCDate() <= 7 ? 1 : 0) }, l)));
  const mTrack = h('select', { 'aria-label': 'Program' }, h('option', { value: 'all' }, 'All programs'), o.tracks.map((t) => h('option', { value: t.key }, t.label)));
  let slides = 3;
  const slideBox = h('div', { class: 'row', style: 'gap:6px', role: 'radiogroup', 'aria-label': 'Number of slides' });
  const SL = { 1: 'Where the Academy stands, the focus and shout-outs, on one slide.', 2: 'Adds course by course, the strongest, the focus and shout-outs.', 3: 'Adds what the Academy learned this month and what\'s next.' };
  const slideHint = h('span', { class: 'hint' });
  const drawSlides = () => { slideBox.replaceChildren(...[1, 2, 3].map((n) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(slides === n), class: `rec-chip ${slides === n ? 'on' : ''}`, on: { click: () => { slides = n; drawSlides(); } } }, `${n} slide${n > 1 ? 's' : ''}`))); slideHint.textContent = SL[slides]; };
  drawSlides();
  const shout = h('input', { type: 'checkbox', checked: true });
  const goM = h('button', { class: 'btn primary', type: 'button' }, 'Download the slides and script');
  goM.addEventListener('click', () => download({ month: month.value, track: mTrack.value, slides, shoutouts: shout.checked ? 'on' : 'off' }, goM, '/api/admin/reports/monthly', 'slides'));
  const monthly = h('section', { class: 'card rec-up', style: 'margin-top:16px' }, h('h2', null, 'Monthly report for the all-hands'),
    h('p', { class: 'rec-status' }, 'A PowerPoint file with the script in the speaker notes, and the script on its own, in one zip.'),
    h('div', { class: 'grid g2', style: 'gap:12px' }, h('label', { class: 'f' }, h('span', { class: 'l' }, 'Month'), month), h('label', { class: 'f' }, h('span', { class: 'l' }, 'Program'), mTrack)),
    h('div', { class: 'f' }, h('span', { class: 'l' }, 'Slides'), slideBox, slideHint),
    h('label', { class: 'tm-check', style: 'margin:4px 0 14px' }, shout, 'Shout-outs: first names of the people who progressed most and the Weekly Challenge champions (good news only, never anyone behind)'),
    goM);
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Reports'), h('p', null, 'The KPIs for executives and for the Academy team, then the executive summary PDF and the monthly all-hands slides.'))),
    kpiBlock(o.tracks),
    h('h2', { class: 'kp-h', style: 'margin-top:28px' }, 'Download a report'),
    h('div', { class: 'grid g-8-4' },
      h('section', { class: 'card rec-up' }, h('h2', null, 'Prepare a report'),
        h('p', { class: 'rec-status' }, 'Who is it about?'), who, pick,
        h('label', { class: 'f' }, h('span', { class: 'l' }, 'Program'), track),
        h('div', { class: 'f' }, h('span', { class: 'l' }, 'Period'), period, dates),
        go),
      h('section', { class: 'card' }, h('h2', null, 'What\'s in it'),
        h('ol', { class: 'rec-how' },
          h('li', null, h('b', null, 'Status in one word: '), 'ready, on track, at risk, behind or not started, with the reason.'),
          h('li', null, h('b', null, 'Figures: '), 'readiness against target and how it moved in the period, plan steps, tests and practice, week by week and course by course.'),
          h('li', null, h('b', null, 'Evidence: '), 'dated tests, practice runs and session questions that explain the figures.'),
          h('li', null, h('b', null, 'What to do next: '), 'suggestions for the KUDO Trainer, each with a date and a success metric.')),
        h('p', { class: 'muted small' }, 'Test accounts never count, unless you are in Practice mode. The PDF holds people\'s results: it is internal and confidential, so share it only inside KUDO.'))),
    monthly);
}
