// Executive summary as a PDF (pdfkit): status and figures first, then courses, evidence, and what a KUDO Trainer can do,
// with dates and success metrics. Charts are drawn as vectors so they stay sharp when printed. Internal and confidential.
import PDFDocument from 'pdfkit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATUS, fmtDay } from './report-data.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const F = (n) => path.join(here, 'fonts', n);
const LOGO = path.join(here, '..', 'public', 'kudo-logo-navy.png');
const C = { ink: '#2E2A27', soft: '#6B6460', line: '#E7E1DA', paper: '#FBF7F2', navy: '#1B5C84', orange: '#E8913F', green: '#4A7314', amber: '#C99A12', amberBg: '#FBEFC7', coral: '#DB6539', grey: '#8A8F96' };
const TONE = { green: C.green, amber: C.amber, coral: C.coral, grey: C.grey };
const W = 595.28, H = 841.89, M = 48, CW = W - 2 * M;

export function renderReport(data, out) {
  const doc = new PDFDocument({ size: 'A4', margins: { top: M, bottom: M + 20, left: M, right: M }, bufferPages: true, info: { Title: `KUDO Academy: ${data.title}`, Author: 'KUDO Academy', Subject: 'Executive summary (internal and confidential)' } });
  doc.registerFont('R', F('Nunito-Regular.ttf')); doc.registerFont('B', F('Nunito-Bold.ttf')); doc.registerFont('X', F('Nunito-ExtraBold.ttf'));
  doc.pipe(out);
  const P = new Pen(doc);
  cover(P, data);
  if (data.kind === 'person') personPages(P, data.people[0], { full: true });
  else { groupPages(P, data); for (const p of data.people) { doc.addPage(); personPages(P, p, { full: false }); } }
  // Footer on every page.
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0; // the footer sits below the text area: never let it open a new page
    const y = H - M + 4;
    doc.save().moveTo(M, y - 8).lineTo(W - M, y - 8).lineWidth(0.5).strokeColor(C.line).stroke().restore();
    doc.font('R').fontSize(7.5).fillColor(C.soft).text(`KUDO Academy · ${data.title} · Internal and confidential`, M, y, { width: CW / 1.4, lineBreak: false });
    doc.text(`Page ${i + 1} of ${range.count}`, M, y, { width: CW, align: 'right', lineBreak: false });
  }
  doc.end();
}

/** Small drawing kit: text blocks that flow, headings, page breaks. */
class Pen {
  constructor(doc) { this.d = doc; }
  get y() { return this.d.y; }
  room(h) { if (this.d.y + h > H - M - 28) { this.d.addPage(); return true; } return false; }
  h1(t) { this.room(40); this.d.font('X').fontSize(20).fillColor(C.ink).text(t, M, this.d.y, { width: CW }); this.d.moveDown(0.2); }
  h2(t, sub, need = 0) {
    this.room(46 + need); this.d.moveDown(0.6);
    this.d.font('X').fontSize(13.5).fillColor(C.ink).text(t, M, this.d.y, { width: CW });
    const y = this.d.y + 2; this.d.save().moveTo(M, y).lineTo(M + 36, y).lineWidth(2.2).strokeColor(C.orange).stroke().restore();
    this.d.y = y + 6;
    if (sub) { this.d.font('R').fontSize(9).fillColor(C.soft).text(sub, M, this.d.y, { width: CW }); this.d.moveDown(0.3); }
  }
  p(t, o = {}) { this.d.font(o.bold ? 'B' : 'R').fontSize(o.size || 10).fillColor(o.color || C.ink).text(t, o.x ?? M, o.y ?? this.d.y, { width: o.w || CW, lineGap: 2, ...o.opts }); }
}

function pill(doc, x, y, status) {
  const s = STATUS[status], col = TONE[s.tone];
  doc.font('X').fontSize(11); const w = doc.widthOfString(s.label) + 22;
  doc.save().roundedRect(x, y, w, 22, 11).fill(col).restore();
  doc.fillColor('#FFFFFF').text(s.label, x, y + 4.5, { width: w, align: 'center', lineBreak: false });
  return w;
}

function kpis(P, tiles) {
  const d = P.d; P.room(78); const y = d.y + 4, gap = 10, w = (CW - gap * (tiles.length - 1)) / tiles.length;
  tiles.forEach((tl, i) => {
    const x = M + i * (w + gap);
    d.save().roundedRect(x, y, w, 66, 8).fill(C.paper).restore();
    d.save().rect(x, y, 3, 66).fill(tl.color || C.orange).restore();
    d.font('X').fontSize(20).fillColor(C.ink).text(tl.value, x + 12, y + 9, { width: w - 18, lineBreak: false });
    d.font('B').fontSize(8.5).fillColor(C.ink).text(tl.label, x + 12, y + 36, { width: w - 18, lineBreak: false });
    if (tl.note) d.font('R').fontSize(7.5).fillColor(C.soft).text(tl.note, x + 12, y + 48, { width: w - 18, lineBreak: false, ellipsis: true });
  });
  d.y = y + 76;
}

/** Readiness week by week as a line, with the target dotted. */
function lineChart(P, points, target, label) {
  if (!points || points.length < 2) return;
  const d = P.d; P.room(170); const x0 = M + 28, y0 = d.y + 16, w = CW - 40, h = 120;
  d.font('B').fontSize(9).fillColor(C.ink).text(label, M, d.y);
  const vals = points.map((p) => p.v).concat([target]);
  const lo = Math.max(0, Math.floor((Math.min(...vals) - 10) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max(...vals) + 5) / 10) * 10);
  const X = (i) => x0 + (i / (points.length - 1)) * w, Y = (v) => y0 + h - ((v - lo) / (hi - lo || 1)) * h;
  d.font('R').fontSize(7).fillColor(C.soft);
  for (let v = lo; v <= hi; v += 10) { d.save().moveTo(x0, Y(v)).lineTo(x0 + w, Y(v)).lineWidth(0.4).strokeColor(C.line).stroke().restore(); d.text(`${v}%`, M, Y(v) - 3.5, { width: 24, align: 'right', lineBreak: false }); }
  d.save().moveTo(x0, Y(target)).lineTo(x0 + w, Y(target)).dash(3, { space: 3 }).lineWidth(1).strokeColor(C.ink).stroke().undash().restore();
  d.font('B').fontSize(7.5).fillColor(C.ink).text(`target ${target}%`, x0 + w - 70, Y(target) - 11, { width: 70, align: 'right', lineBreak: false });
  d.save(); points.forEach((p, i) => (i ? d.lineTo(X(i), Y(p.v)) : d.moveTo(X(i), Y(p.v)))); d.lineWidth(2.2).strokeColor(C.green).stroke(); d.restore();
  points.forEach((p, i) => { d.save().circle(X(i), Y(p.v), 2.4).fill(C.green).restore(); });
  const ticks = points.length <= 8 ? points.map((_, i) => i) : [0, Math.floor((points.length - 1) / 2), points.length - 1];
  d.font('R').fontSize(7).fillColor(C.soft);
  for (const i of ticks) d.text(fmtDay(points[i].at).replace(/, \d{4}$/, ''), X(i) - 30, y0 + h + 5, { width: 60, align: 'center', lineBreak: false });
  d.y = y0 + h + 20;
}

/** Courses: a bar per course for now, a thin mark at the start of the period, a dark tick at the target. */
function courseBars(P, rows, { fromLabel = 'start of the period' } = {}) {
  const d = P.d; const rowH = 19; P.room(36 + rows.length * rowH);
  const lx = M, bx = M + 120, bw = CW - 120 - 92;
  d.font('R').fontSize(8).fillColor(C.soft).text(`Bar: level today. Thin grey mark: ${fromLabel}. Dark tick: target.`, M, d.y, { width: CW }); d.moveDown(0.4);
  for (const r of rows) {
    P.room(rowH); const y = d.y;
    const ok = r.now >= r.target, col = ok ? C.green : r.now >= r.target - 15 ? C.amber : C.coral;
    d.font('B').fontSize(8.5).fillColor(C.ink).text(r.short, lx, y + 3, { width: 116, height: 11, ellipsis: true });
    d.save().roundedRect(bx, y + 3, bw, 10, 5).fill('#F1ECE6').restore();
    d.save().roundedRect(bx, y + 3, Math.max(4, (bw * Math.min(100, r.now)) / 100), 10, 5).fill(col).restore();
    if (r.from != null && r.from !== r.now) d.save().rect(bx + (bw * r.from) / 100 - 0.75, y + 1, 1.5, 14).fill(C.grey).restore();
    d.save().rect(bx + (bw * r.target) / 100 - 1, y - 1, 2, 18).fill(C.ink).restore();
    const ch = r.from != null ? r.now - r.from : 0;
    d.font('B').fontSize(8.5).fillColor(C.ink).text(`${r.now}%`, bx + bw + 8, y + 3, { width: 34, lineBreak: false });
    d.font('R').fontSize(8).fillColor(ch > 0 ? C.green : ch < 0 ? C.coral : C.soft).text(ch ? `${ch > 0 ? '+' : ''}${ch}` : '0', bx + bw + 42, y + 3.5, { width: 22, lineBreak: false });
    d.font('R').fontSize(7.5).fillColor(C.soft).text(`/${r.target}`, bx + bw + 64, y + 3.5, { width: 28, lineBreak: false });
    d.y = y + rowH;
  }
  d.moveDown(0.3);
}

/** Suggestions as a table: action, why, by when, how we'll know it worked. */
function actionTable(P, rows) {
  const d = P.d; const cols = [{ k: 'what', t: 'Action', w: 150 }, { k: 'why', t: 'Why', w: 150 }, { k: 'when', t: 'By', w: 62 }, { k: 'metric', t: 'Success metric', w: CW - 362 }];
  const head = () => { const y = d.y; d.save().rect(M, y, CW, 18).fill(C.navy).restore(); let x = M; for (const c of cols) { d.font('B').fontSize(8).fillColor('#FFFFFF').text(c.t, x + 6, y + 5, { width: c.w - 10, lineBreak: false }); x += c.w; } d.y = y + 18; };
  P.room(60); head();
  rows.forEach((r, i) => {
    const hs = cols.map((c) => { d.font(c.k === 'what' ? 'B' : 'R').fontSize(8.5); return d.heightOfString(String(r[c.k] || ''), { width: c.w - 12, lineGap: 1.5 }); });
    const rh = Math.max(...hs) + 12;
    if (P.room(rh)) head();
    const y = d.y; if (i % 2 === 0) d.save().rect(M, y, CW, rh).fill(C.paper).restore();
    let x = M;
    for (const c of cols) { d.font(c.k === 'what' ? 'B' : 'R').fontSize(8.5).fillColor(c.k === 'when' ? C.navy : C.ink).text(String(r[c.k] || ''), x + 6, y + 6, { width: c.w - 12, lineGap: 1.5 }); x += c.w; }
    d.y = y + rh;
  });
  d.moveDown(0.5);
}

function evidenceList(P, items, empty) {
  const d = P.d;
  if (!items.length) { P.p(empty, { color: C.soft, size: 9 }); return; }
  for (const e of items) {
    const col = e.tone === 'up' ? C.green : e.tone === 'down' ? C.coral : C.navy;
    d.font('R').fontSize(9); const hh = d.heightOfString(e.text, { width: CW - 92, lineGap: 1.5 }) + 8;
    P.room(hh); const y = d.y;
    d.save().circle(M + 4, y + 6, 3).fill(col).restore();
    d.font('B').fontSize(8.5).fillColor(C.soft).text(fmtDay(e.at), M + 14, y + 1.5, { width: 72, lineBreak: false });
    d.font('R').fontSize(9).fillColor(C.ink).text(e.text, M + 88, y + 1, { width: CW - 92, lineGap: 1.5 });
    d.y = Math.max(d.y, y + hh) + 2;
  }
}

/** The KPIs as a table: this period, the target, the period before, and whether the target is met. */
function kpiTable(P, k) {
  const d = P.d;
  const rows = [['How the Program is doing', ['ready', 'daysToReady', 'gain', 'pace', 'engaged', 'certified', 'capstone', 'confidence', 'nps']], ['How we support people', ['answered', 'reviews', 'oneToOnes', 'recaps', 'recapsRead', 'lessons', 'freshness', 'useful']]];
  const fmt = (x, v) => (v == null ? '-' : x.unit === '%' ? `${v}%` : x.unit === 'days' ? `${v} d` : x.unit === 'pts' ? `${v > 0 ? '+' : ''}${v}` : String(v));
  const verdict = (x) => { if (x.value == null || x.target == null) return ['', C.soft]; const ok = x.better === 'down' ? x.value <= x.target : x.value >= x.target; return ok ? ['Met', C.green] : ['Not met', C.coral]; };
  P.h2('KPIs', 'Each figure for this period, against its target and the period before. "-" means there is no data for it yet.', 60);
  const cols = [{ t: 'KPI', w: CW - 250 }, { t: 'This period', w: 70 }, { t: 'Target', w: 60 }, { t: 'Before', w: 60 }, { t: '', w: 60 }];
  for (const [title, keys] of rows) {
    P.room(40); d.font('B').fontSize(9).fillColor(C.navy).text(title, M, d.y + 4, { width: CW }); d.y += 4;
    keys.forEach((key, i) => {
      const x = k[key]; if (!x) return;
      P.room(16); const y = d.y; if (i % 2 === 0) d.save().rect(M, y, CW, 15).fill(C.paper).restore();
      const [v, col] = verdict(x); let cx = M;
      const cells = [x.label, x.available ? fmt(x, x.value) : '-', x.target == null ? '-' : fmt(x, x.target), fmt(x, x.prev), v];
      cells.forEach((c, j) => { d.font(j === 0 ? 'R' : 'B').fontSize(8.5).fillColor(j === 4 ? col : C.ink).text(c, cx + 6, y + 3.5, { width: cols[j].w - 8, height: 11, ellipsis: true }); cx += cols[j].w; });
      d.y = y + 15;
    });
  }
  d.moveDown(0.4);
}

function cover(P, data) {
  const d = P.d;
  d.save().rect(0, 0, W, 116).fill(C.paper).restore();
  try { d.image(LOGO, M, 34, { height: 22 }); } catch { /* the logo is optional */ }
  d.font('B').fontSize(9).fillColor(C.orange).text('KUDO ACADEMY · EXECUTIVE SUMMARY', M + 90, 41, { width: CW - 90, align: 'right', characterSpacing: 0.6 });
  d.font('X').fontSize(24).fillColor(C.ink).text(data.title, M, 72, { width: CW });
  d.y = 126;
  const p0 = data.people[0];
  const scope = [data.kind === 'person' ? `${p0.trackLabel}${p0.team ? `, ${p0.team}` : ''}` : `${data.people.length} ${data.people.length === 1 ? 'person' : 'people'}`, data.track, `${fmtDay(data.range.from)} to ${fmtDay(data.range.to)}`, `Prepared ${fmtDay(data.generated)}`].join('  ·  ');
  d.font('R').fontSize(9).fillColor(C.soft).text(scope, M, d.y, { width: CW }); d.moveDown(0.8);
  if (data.kind === 'person') {
    const p = p0; const y = d.y; const pw = pill(d, M, y, p.status);
    d.font('R').fontSize(10).fillColor(C.soft).text(p.why, M + pw + 10, y + 4.5, { width: CW - pw - 10 }); d.y = Math.max(d.y, y + 22) + 10;
    const r = p.readiness, ch = r ? r.now - r.from : null;
    kpis(P, [
      r ? { value: `${r.now}%`, label: 'Readiness today', note: `target ${r.target}%`, color: r.now >= r.target ? C.green : C.amber } : { value: p.progress ? `${p.progress.pct}%` : '-', label: 'Program done', note: p.trackLabel },
      r ? { value: `${ch >= 0 ? '+' : ''}${ch}`, label: 'Points this period', note: `from ${r.from}%, started at ${r.start}%`, color: ch > 0 ? C.green : ch < 0 ? C.coral : C.grey } : { value: String(p.activity.passed), label: 'Tests passed', note: 'in this period' },
      { value: p.progress ? `${p.progress.done}/${p.progress.total}` : '-', label: 'Plan steps done', note: p.week ? `week ${p.week} of ${p.weeks}, ${({ on: 'on pace', close: 'slightly behind', behind: 'behind pace' })[p.progress.pace]}` : 'plan not started', color: C.navy },
      { value: String(p.activity.tests), label: 'Tests this period', note: p.activity.avgScore != null ? `average ${p.activity.avgScore}%` : 'none taken', color: C.navy },
    ]);
  } else {
    const g = data.group;
    const order = ['ready', 'on_track', 'at_risk', 'behind', 'not_started'];
    // Status bar: one segment per status, sized by the number of people.
    P.room(60); const y = d.y, n = data.people.length; let x = M;
    for (const k of order) { const c = g.counts[k]; if (!c) continue; const w = (CW * c) / n; d.save().rect(x, y, w, 16).fill(TONE[STATUS[k].tone]).restore(); if (w > 26) d.font('B').fontSize(8.5).fillColor('#FFFFFF').text(String(c), x, y + 3.5, { width: w, align: 'center', lineBreak: false }); x += w; }
    d.y = y + 22; x = M;
    for (const k of order) { if (!g.counts[k]) continue; d.save().circle(x + 4, d.y + 5, 3.5).fill(TONE[STATUS[k].tone]).restore(); const lab = `${STATUS[k].label}: ${g.counts[k]}`; d.font('R').fontSize(8.5).fillColor(C.ink).text(lab, x + 11, d.y, { lineBreak: false }); x += d.widthOfString(lab) + 26; }
    d.y += 18;
    const r = g.readiness, ch = r ? r.now - r.from : null;
    kpis(P, [
      { value: r ? `${r.now}%` : '-', label: 'Average readiness', note: r ? `target ${r.target}%` : 'no readiness yet', color: r && r.now >= r.target ? C.green : C.amber },
      { value: r ? `${ch >= 0 ? '+' : ''}${ch}` : '-', label: 'Points this period', note: r ? `from ${r.from}%` : '', color: ch > 0 ? C.green : ch < 0 ? C.coral : C.grey },
      { value: `${g.activity.active}/${n}`, label: 'Active last 7 days', note: 'took a test or an exercise', color: C.navy },
      { value: String(g.activity.tests), label: 'Tests this period', note: g.activity.avgScore != null ? `average ${g.activity.avgScore}%` : 'none taken', color: C.navy },
    ]);
  }
  if (data.kpis) kpiTable(P, data.kpis);
  P.h2('Summary', data.summaryBy === 'claude' ? 'Written with Claude from the figures in this report.' : 'Written by the Academy from the figures in this report.');
  P.p(data.summary, { size: 10.5 });
}

function personPages(P, p, { full }) {
  const d = P.d;
  if (!full) {
    const y = d.y; d.font('X').fontSize(16).fillColor(C.ink).text(p.name, M, y, { width: CW - 120 });
    pill(d, W - M - 100, y, p.status); d.y = Math.max(d.y, y + 24);
    P.p(p.why, { size: 9.5, bold: true });
    const r = p.readiness;
    P.p([p.trackLabel, p.team, p.week ? `week ${p.week} of ${p.weeks}` : 'plan not started', p.progress ? `${p.progress.done} of ${p.progress.total} steps` : null, r ? `readiness ${r.now}% for ${r.target}% (${r.now - r.from >= 0 ? '+' : ''}${r.now - r.from} this period)` : null].filter(Boolean).join('  ·  '), { size: 9, color: C.soft });
  }
  if (p.weekly?.length > 1 && full) { P.h2('Readiness over the period', null, 150); lineChart(P, p.weekly, p.readiness.target, 'Readiness at the end of each week'); }
  if (p.courses.length) { P.h2(full ? 'Course by course' : 'Courses', full ? 'Where each course stands today, how it moved in the period, and the target.' : null, 30 + p.courses.length * 19); courseBars(P, [...p.courses].sort((a, b) => (a.now - a.target) - (b.now - b.target))); }
  P.h2('What supports this', 'Dated examples from tests, practice and sessions in the period.', 40);
  evidenceList(P, p.evidence.slice(0, full ? 8 : 4), 'Nothing in this period yet: no test, practice or session that moved a level.');
  const a = p.activity;
  P.p(`In the period: ${a.tests} test${a.tests === 1 ? '' : 's'} (${a.passed} at 80% or more), ${a.practice} simulator run${a.practice === 1 ? '' : 's'}, ${a.explain} Explain it recording${a.explain === 1 ? '' : 's'}, ${a.sessions} recorded session${a.sessions === 1 ? '' : 's'}. ${a.lastActive ? `Last active ${fmtDay(a.lastActive)}.` : 'No activity recorded yet.'}`, { size: 9, color: C.soft });
  P.h2(full ? 'What to do next' : 'Next', full ? 'Suggestions for the KUDO Trainer, each with a date and a way to know it worked.' : null, 70);
  actionTable(P, p.suggestions);
}

function groupPages(P, data) {
  const g = data.group;
  P.h2('Courses across the group', 'Average level today per course, against the average target. People under target per course in brackets.', 30 + g.courses.length * 19);
  if (g.courses.length) courseBars(P, [...g.courses].sort((a, b) => (a.now - a.target) - (b.now - b.target)).map((c) => ({ ...c, short: `${c.short} (${c.below}/${c.n})` })));
  else P.p('No readiness figures yet for this group.', { color: C.soft, size: 9 });
  P.h2('Everyone at a glance', null, 60);
  const d = P.d; const cols = [{ t: 'Name', w: 136 }, { t: 'Status', w: 64 }, { t: 'Readiness', w: 72 }, { t: 'This period', w: 58 }, { t: 'Plan', w: 66 }, { t: 'Biggest gap', w: CW - 396 }];
  const head = () => { const y = d.y; d.save().rect(M, y, CW, 18).fill(C.navy).restore(); let x = M; for (const c of cols) { d.font('B').fontSize(8).fillColor('#FFFFFF').text(c.t, x + 6, y + 5, { width: c.w - 8, lineBreak: false }); x += c.w; } d.y = y + 18; };
  P.room(40); head();
  data.people.forEach((p, i) => {
    if (P.room(17)) head();
    const y = d.y; if (i % 2 === 0) d.save().rect(M, y, CW, 17).fill(C.paper).restore();
    const r = p.readiness, ch = r ? r.now - r.from : null, gap = p.courses.filter((c) => c.gap > 0).sort((a, b) => b.gap - a.gap)[0];
    const cells = [p.name, STATUS[p.status].label, r ? `${r.now}% / ${r.target}%` : '-', ch == null ? '-' : `${ch >= 0 ? '+' : ''}${ch}`, p.progress ? `${p.progress.done}/${p.progress.total}${p.week ? ` · wk ${p.week}` : ''}` : 'not started', gap ? `${gap.short} (${gap.now}%)` : '-'];
    let x = M;
    cells.forEach((v, k) => { d.font(k === 0 ? 'B' : 'R').fontSize(8.5).fillColor(k === 1 ? TONE[STATUS[p.status].tone] : k === 3 && ch ? (ch > 0 ? C.green : C.coral) : C.ink).text(v, x + 6, y + 4.5, { width: cols[k].w - 8, height: 11, ellipsis: true }); x += cols[k].w; });
    d.y = y + 17;
  });
  if (g.movers.length > 1) {
    P.h2('Who moved most in the period');
    const up = g.movers.filter((m) => m.change > 0).slice(0, 3), down = g.movers.filter((m) => m.change < 0).slice(-3).reverse();
    P.p(`${up.length ? `Up: ${up.map((m) => `${m.name} (+${m.change})`).join(', ')}.` : 'Nobody moved up.'} ${down.length ? `Down: ${down.map((m) => `${m.name} (${m.change})`).join(', ')}.` : ''}`, { size: 9.5 });
  }
  P.h2('What to do next for the group', 'Suggestions for the KUDO Trainers, each with a date and a way to know it worked. Each person\'s own page follows.');
  actionTable(P, g.actions);
}
