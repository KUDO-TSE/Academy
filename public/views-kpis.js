// KPIs on screen: how the Program is doing (for executives) and how we support people (for the KUDO Trainers).
// Each figure: the value, its target, the change from the previous period, a small weekly trend, and a line saying what
// it counts. Green when the target is met, amber when close, coral when not. No legend: it's all in words.
import { h, api, fmtDate } from './ui.js';

const DAY = 864e5;
const fmt = (k, v) => (v == null ? null : k.unit === '%' ? `${v}%` : k.unit === 'days' ? `${v} day${v === 1 ? '' : 's'}` : k.unit === 'pts' ? `${v > 0 ? '+' : ''}${v} pts` : String(v));
const ago = (d) => { const n = Math.floor((Date.now() - new Date(d).getTime()) / DAY); return n <= 0 ? 'today' : n === 1 ? '1 day' : `${n} days`; };

/** met, close or missed against the target, in the direction that's good for this figure. */
function standing(k) {
  if (k.value == null || k.target == null) return '';
  const good = k.better === 'down' ? k.value <= k.target : k.value >= k.target;
  if (good) return 'met';
  const gap = Math.abs(k.value - k.target), close = k.unit === '%' || k.unit === 'score' ? 10 : k.unit === 'days' ? Math.max(2, k.target * 0.25) : 5;
  return gap <= close ? 'close' : 'missed';
}

function spark(k) {
  const pts = (k.trend || []).map((x) => x.v);
  if (pts.length < 2) return null;
  const W = 120, H = 28, lo = Math.min(...pts, k.target ?? pts[0]), hi = Math.max(...pts, k.target ?? pts[0]);
  const y = (v) => H - 3 - ((v - lo) / (hi - lo || 1)) * (H - 6);
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${((i / (pts.length - 1)) * (W - 4) + 2).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const el = h('span', { class: 'kp-spark', role: 'img', 'aria-label': `Last ${pts.length} weeks: ${pts.map((v) => fmt(k, Math.round(v))).join(', ')}` });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${k.target != null ? `<line x1="2" x2="${W - 2}" y1="${y(k.target)}" y2="${y(k.target)}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 3"/>` : ''}<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return h('div', { class: 'kp-trend' }, el, h('span', { class: 'muted small' }, `last ${pts.length} weeks`));
}

function card(k) {
  const st = standing(k);
  const change = k.value != null && k.prev != null ? k.value - k.prev : null;
  const good = change == null || change === 0 ? '' : (change > 0) === (k.better !== 'down') ? 'up' : 'down';
  return h('article', { class: `kp ${st}` },
    h('div', { class: 'kp-l' }, k.label),
    k.available && k.value != null
      ? h('div', { class: 'kp-v' }, fmt(k, k.value), k.of ? h('span', { class: 'kp-of' }, ` ${k.n} of ${k.of}`) : null)
      : h('div', { class: 'kp-v kp-na' }, 'Not yet'),
    h('div', { class: 'kp-meta' },
      k.target != null ? h('span', { class: `kp-t ${st}` }, st === 'met' ? `Target ${fmt(k, k.target)}: met` : `Target ${fmt(k, k.target)}`) : null,
      change != null ? h('span', { class: `kp-c ${good}` }, change === 0 ? 'Same as the period before' : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(Math.round(change * 10) / 10)}${k.unit === '%' ? ' points' : k.unit === 'days' ? ' days' : ''} from the period before`) : k.available && k.value != null ? h('span', { class: 'kp-c' }, 'Nothing to compare yet') : null),
    k.waiting ? h('div', { class: 'kp-w' }, `${k.waiting} waiting now${k.oldest ? `, the oldest for ${ago(k.oldest)}` : ''}`) : null,
    spark(k),
    h('p', { class: 'kp-s' }, k.available ? k.says : k.note || k.says),
    k.available && k.note ? h('p', { class: 'kp-s' }, k.note) : null);
}

const EXEC = ['ready', 'daysToReady', 'gain', 'pace', 'engaged', 'certified', 'capstone', 'confidence', 'nps'];
const TRAINER = ['answered', 'reviews', 'oneToOnes', 'recaps', 'recapsRead', 'lessons', 'freshness', 'useful'];

/** The whole KPI block, with its period and program choice. */
export function kpiBlock(tracks) {
  const box = h('div');
  const period = h('select', { 'aria-label': 'Period', style: 'width:auto' }, [['30', 'Last 30 days'], ['90', 'Last 90 days'], ['month', 'This month so far'], ['last', 'Last month']].map(([v, l]) => h('option', { value: v }, l)));
  const track = h('select', { 'aria-label': 'Program', style: 'width:auto' }, h('option', { value: 'all' }, 'All programs'), tracks.map((t) => h('option', { value: t.key }, t.label)));
  const range = () => {
    const now = new Date(), iso = (d) => d.toISOString().slice(0, 10);
    if (period.value === 'month') return { from: iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))), to: iso(now) };
    if (period.value === 'last') return { from: iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))), to: iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0))) };
    return { from: iso(new Date(now.getTime() - Number(period.value) * DAY)), to: iso(now) };
  };
  const body = h('div', null, h('p', { class: 'muted' }, 'Loading the figures…'));
  const load = async () => {
    body.replaceChildren(h('p', { class: 'muted' }, 'Loading the figures…'));
    try {
      const d = await api('GET', `/api/admin/kpis?${new URLSearchParams({ ...range(), track: track.value })}`);
      const w = d.wins, parts = [[w.reviews, 'review'], [w.answered, 'question answered', 'questions answered'], [w.recaps, 'recap sent', 'recaps sent'], [w.one_to_ones, '1:1 logged', '1:1s logged'], [w.lessons, 'new FAQ entry or check question', 'new FAQ entries and check questions'], [w.releases, 'KUDO update brought into the courses', 'KUDO updates brought into the courses']]
        .filter(([n]) => n).map(([n, one, many]) => `${n} ${n === 1 ? one : many || `${one}s`}`);
      const pre = d.prelaunch;
      body.replaceChildren(...[
        h('p', { class: 'kp-wins' }, parts.length ? `Last week, the Academy team: ${parts.join(', ')}.` : 'Last week, the Academy team had nothing logged yet.'),
        pre ? h('section', { class: 'card kp-pre' }, h('h2', null, pre.days ? `The 12 weeks start on ${fmtDate(pre.opens)}, in ${pre.days} day${pre.days === 1 ? '' : 's'}` : 'The 12 weeks start today'),
          h('p', { class: 'rec-status' }, 'Until then, these show the launch is on track. The Program figures below fill in once people start.'),
          h('div', { class: 'kp-grid' }, [[pre.people, 'People in the Program'], [`${pre.signed} of ${pre.people}`, 'Signed in at least once'], [`${pre.tested} of ${pre.people}`, 'Took the knowledge test'], [`${pre.approved} of ${pre.people}`, 'Plans approved'], [pre.waiting, 'Plans waiting for approval']]
            .map(([v, l]) => h('article', { class: 'kp' }, h('div', { class: 'kp-l' }, l), h('div', { class: 'kp-v' }, String(v)))))) : null,
        h('h2', { class: 'kp-h' }, 'How the Program is doing'), h('p', { class: 'rec-status' }, 'For executives: outcomes of the Program, each against its target and the period before.'),
        h('div', { class: 'kp-grid' }, EXEC.map((k) => card(d.kpis[k]))),
        h('h2', { class: 'kp-h' }, 'How we support people'), h('p', { class: 'rec-status' }, 'The Academy team\'s support: how fast and how well people get help. Team figures, never a ranking of KUDO Trainers.'),
        h('div', { class: 'kp-grid' }, TRAINER.map((k) => card(d.kpis[k]))),
        h('p', { class: 'muted small' }, `${fmtDate(d.from)} to ${fmtDate(d.to)}, compared with ${fmtDate(d.prevFrom)} to ${fmtDate(d.prevTo)}. ${d.program}. Test accounts never count, unless you're in Practice mode. `, h('a', { href: '#targets' }, 'Change the targets'))].filter(Boolean));
    } catch (e) { body.replaceChildren(h('p', { class: 'muted' }, e.message)); }
  };
  period.addEventListener('change', load); track.addEventListener('change', load);
  box.append(h('div', { class: 'row kp-bar', style: 'gap:8px;flex-wrap:wrap' }, period, track), body);
  load();
  return box;
}
