// The monthly report for KUDO's all-hands: 1 to 3 PowerPoint slides with the script in the speaker notes, plus the
// script as a text file, in one zip. Figures come from the Academy (report-data.js); the script is written by Claude
// from those figures when the key is set, otherwise by the Academy. Shout-outs only ever name people for good news.
import { Router } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import { q, audit } from './db.js';
import { buildReport } from './report-data.js';
import { computeKpis } from './kpis.js';
import { TRACKS } from './tracks.js';
import { inScope } from './scope.js';
import { claudeJSON, claudeOn, STYLE } from './claude-draft.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const LOGO = path.join(here, '..', 'public', 'kudo-logo-navy.png');
const KUDOG = path.join(here, 'assets', 'kudog-waving.png');
const COL = { navy: '1B5C84', orange: 'E8913F', cream: 'FBF7F2', ink: '2E2A27', soft: '6B6460', green: '4A7314', coral: 'DB6539', amber: 'C99A12', line: 'E7E1DA', white: 'FFFFFF' };
const FONT = 'Calibri';
const monthName = (y, m) => new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const first = (name) => String(name).split(' ')[0];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Everything the month says, from the Academy's records. month: 'YYYY-MM'. */
export async function monthlyFigures({ month, track = 'all', shoutouts = true }) {
  const [y, m] = month.split('-').map(Number);
  const start = Date.UTC(y, m - 1, 1), endOfMonth = Date.UTC(y, m, 1) - 1;
  const end = Math.min(endOfMonth, Date.now());
  if (start > Date.now()) throw Object.assign(new Error('That month hasn\'t started yet.'), { status: 400 });
  const day = (ms) => new Date(ms).toISOString().slice(0, 10);
  const rep = await buildReport({ kind: 'all', track, from: day(start), to: day(end), summary: false });
  const people = rep.people, g = rep.group;
  const ids = people.map((p) => p.id);
  const between = [new Date(start).toISOString(), new Date(end).toISOString()];
  // What the Academy learned this month (course content is the same for everyone, so not filtered by program).
  const content = (await q(`SELECT
      (SELECT count(*) FROM releases WHERE applied_at BETWEEN $1 AND $2)::int AS releases,
      (SELECT count(*) FROM releases WHERE applied_at BETWEEN $1 AND $2 AND session_id IS NOT NULL)::int AS from_recordings,
      (SELECT count(*) FROM content_edits WHERE active AND kind='add' AND created_at BETWEEN $1 AND $2)::int AS added,
      (SELECT count(*) FROM content_edits WHERE active AND kind='line' AND created_at BETWEEN $1 AND $2)::int AS rewritten,
      (SELECT count(*) FROM content_edits WHERE active AND kind='learn' AND created_at BETWEEN $1 AND $2)::int AS videos,
      (SELECT count(*) FROM field_notes WHERE status='published' AND kind='faq' AND published_at BETWEEN $1 AND $2)::int AS faq,
      (SELECT count(*) FROM field_notes WHERE status='published' AND kind='item' AND published_at BETWEEN $1 AND $2)::int AS questions,
      (SELECT count(*) FROM sessions s WHERE kind<>'product' AND created_at BETWEEN $1 AND $2 AND EXISTS (SELECT 1 FROM users u WHERE u.id = ANY(s.user_ids) AND NOT u.is_demo))::int AS sessions,
      (SELECT count(*) FROM sessions s WHERE recap_sent_at BETWEEN $1 AND $2 AND EXISTS (SELECT 1 FROM users u WHERE u.id = ANY(s.user_ids) AND NOT u.is_demo))::int AS recaps`, between)).rows[0];
  const releaseTitles = (await q('SELECT title FROM releases WHERE applied_at BETWEEN $1 AND $2 ORDER BY applied_at DESC LIMIT 3', between)).rows.map((r) => r.title);
  // Weekly Challenge champions of the month: best score, then fastest. Test accounts out (inScope).
  const champs = shoutouts ? (await q(`SELECT u.id,u.name,u.is_demo,max(r.correct/NULLIF(r.total,0)) AS best,count(*)::int AS played
      FROM challenge_runs r JOIN users u ON u.id=COALESCE(r.played_by, r.user_id)
      WHERE r.finished_at BETWEEN $1 AND $2 AND u.id = ANY($3) GROUP BY u.id ORDER BY best DESC NULLS LAST, played DESC LIMIT 6`, [...between, ids])).rows.filter((r) => inScope(r.is_demo) && r.best != null).slice(0, 3) : [];
  const withR = people.filter((p) => p.readiness);
  const movers = shoutouts ? withR.map((p) => ({ name: p.name, change: p.readiness.now - p.readiness.from })).filter((x) => x.change >= 5).sort((a, b) => b.change - a.change).slice(0, 3) : [];
  const readyNow = people.filter((p) => p.status === 'ready').length;
  const courses = [...g.courses].sort((a, b) => b.now - a.now);
  const strongest = courses[0] || null;
  const focus = [...g.courses].filter((c) => c.now < c.target).sort((a, b) => (a.now - a.target) - (b.now - b.target))[0] || null;
  const weeks = people.filter((p) => p.week).map((p) => p.week);
  const kpis = (await computeKpis({ from: start, to: end, track })).kpis;
  return {
    month, label: monthName(y, m), start, end, partial: end < endOfMonth, program: track === 'all' ? 'All programs' : TRACKS[track]?.label || track,
    // Active this month: at least one test, practice run or Explain it recording inside the month.
    n: people.length, active: people.filter((p) => p.activity.tests + p.activity.practice + p.activity.explain > 0).length,
    started: people.filter((p) => p.plan === 'approved' && !p.notStarted).length, approvedAhead: people.filter((p) => p.notStarted).length, readyNow,
    tests: g.activity.tests, practice: g.activity.practice, avgScore: g.activity.avgScore,
    readiness: g.readiness, strongest, focus, courses, movers, champs: champs.map((c) => ({ name: c.name, best: Math.round(c.best * 100), played: c.played })),
    kpis, content, releaseTitles, weekNow: weeks.length ? Math.max(...weeks) : null, counts: g.counts,
  };
}

// ------------------------------------------------------------------ the script
function scriptBuiltIn(f, slides) {
  const r = f.readiness, d = r ? r.now - r.from : 0;
  const s1 = [
    `Here's where the KUDO Academy stands for ${f.label}${f.partial ? ', so far' : ''}.`,
    `${plural(f.n, 'person', 'people')} ${f.program === 'All programs' ? 'are in the Academy' : `are in the ${f.program} program`}, and ${f.active} of them were active this month.`,
    `Together they took ${plural(f.tests, 'test')} and ran ${plural(f.practice, 'practice exercise')} in the simulator${f.avgScore != null ? `, with an average score of ${f.avgScore}%` : ''}.`,
    r ? `Average readiness is ${r.now}%, with a target of ${r.target}%, ${d >= 0 ? `up ${d}` : `down ${-d}`} point${Math.abs(d) === 1 ? '' : 's'} over the month.` : '',
    f.readyNow ? `${plural(f.readyNow, 'person is', 'people are')} already at target.` : '',
  ];
  if (slides === 1) {
    if (f.focus) s1.push(`Next month we focus on ${f.focus.short}, where the group is at ${f.focus.now}% and the target is ${f.focus.target}%.`);
    if (f.movers.length) s1.push(`A big thank you to ${f.movers.map((x) => first(x.name)).join(', ')} for the biggest progress this month.`);
  }
  const s2 = [
    'Here is each course. A green bar means the group is at its target, orange means not yet.',
    f.strongest ? `${f.strongest.short} is our strongest course, at ${f.strongest.now}%.` : '',
    f.focus ? `${f.focus.short} needs the most work: ${f.focus.now}%, with a target of ${f.focus.target}%. That's where we put our energy next.` : 'Every course is at target.',
    f.movers.length ? `Shout-out to ${f.movers.map((x) => `${first(x.name)}, up ${x.change} points`).join(', ')}.` : '',
    f.champs.length ? `And our Weekly Challenge champion${f.champs.length > 1 ? 's' : ''} this month: ${f.champs.map((c) => first(c.name)).join(', ')}. Well done!` : '',
  ];
  const c = f.content;
  const s3 = [
    'Here\'s how the Academy team supported you this month.',
    f.kpis.answered.available && f.kpis.answered.value != null ? `${f.kpis.answered.value}% of your questions to the KUDO Trainer got an answer within a day.` : '',
    f.kpis.recaps.available && f.kpis.recaps.value != null ? `${f.kpis.recaps.value}% of session recaps went out within 2 days.` : '',
    'And the Academy keeps learning too.',
    c.releases ? `This month we brought ${plural(c.releases, 'KUDO update')} into the courses${c.from_recordings ? `, ${c.from_recordings} of them straight from a product recording` : ''}.` : 'No product update needed a course change this month.',
    c.added + c.rewritten ? `That's ${plural(c.added, 'new lesson line')} and ${plural(c.rewritten, 'line')} brought up to date.` : '',
    c.faq + c.questions ? `Questions people asked in sessions became ${plural(c.faq, 'FAQ entry', 'FAQ entries')} and ${plural(c.questions, 'new check question')}.` : '',
    c.recaps ? `In total, ${plural(c.recaps, 'session recap')} went out with the key takeaways.` : '',
    `Next month: ${f.weekNow ? `the launch team moves into week ${Math.min(12, f.weekNow + 4)} of 12, ` : ''}${f.focus ? `we focus on ${f.focus.short}` : 'we keep the pace'}. If you have a question about KUDO you'd like the Academy to answer, send it to your KUDO Trainer.`,
  ];
  return [s1, s2, s3].slice(0, slides).map((a) => a.filter(Boolean).join(' '));
}

async function scriptClaude(f, slides, base) {
  const facts = { ...f, courses: f.courses.map((c) => ({ course: c.short, now: c.now, target: c.target })) };
  const j = await claudeJSON(`You write what a speaker says during KUDO's monthly all-hands, about the KUDO Academy (internal training). ${STYLE} Warm, upbeat, honest. Spoken English: short sentences, "we". Name people only for good news, first names only. Use only the figures given.`,
    `Write the script for ${slides} slide${slides > 1 ? 's' : ''}, about 60 to 90 seconds each. Slide 1: where the Academy stands this month.${slides >= 2 ? ' Slide 2: course by course, the strongest and the focus, shout-outs.' : ''}${slides >= 3 ? ' Slide 3: how the Academy team supported people (answers, recaps, reviews), what it learned (content updates) and what\'s next.' : ''}${slides === 1 ? ' Slide 1 also gives the focus for next month and the shout-outs.' : ''}
Return JSON only: {"slides":["script for slide 1", ...]}. Here is a factual draft to improve, keep every number exactly: ${JSON.stringify(base)}

Figures: ${JSON.stringify(facts).slice(0, 30000)}`, { maxTokens: 1800, timeout: 60000 });
  return Array.isArray(j?.slides) && j.slides.length === slides && j.slides.every((x) => typeof x === 'string' && x.length > 60) ? j.slides.map((x) => x.replace(/\u2014/g, ',')) : null;
}

// ------------------------------------------------------------------ the slides
function frame(pres, s, title, f, n, total) {
  s.background = { color: COL.white };
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.08, fill: { color: COL.orange }, line: { color: COL.orange } });
  s.addImage({ path: LOGO, x: 0.45, y: 0.3, w: 1.0, h: 1.0 * (190 / 640), altText: 'KUDO' });
  s.addText('KUDO ACADEMY', { x: 6.5, y: 0.3, w: 3.05, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: COL.orange, align: 'right', charSpacing: 2, margin: 0, isTextBox: true });
  s.addText(title, { x: 0.45, y: 0.72, w: 9.1, h: 0.62, fontFace: FONT, fontSize: 26, bold: true, color: COL.ink, margin: 0, isTextBox: true });
  s.addText(`${f.label}${f.partial ? ' (so far)' : ''}  ·  ${f.program}  ·  ${n} / ${total}`, { x: 0.45, y: 5.2, w: 9.1, h: 0.25, fontFace: FONT, fontSize: 9, color: COL.soft, margin: 0, isTextBox: true });
}

function statCard(pres, s, x, y, w, value, label, note, color) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 1.3, fill: { color: COL.cream }, line: { color: COL.cream }, rectRadius: 0.08 });
  s.addShape(pres.shapes.RECTANGLE, { x, y: y + 0.12, w: 0.06, h: 1.06, fill: { color }, line: { color } });
  s.addText(value, { x: x + 0.2, y: y + 0.1, w: w - 0.3, h: 0.6, fontFace: FONT, fontSize: 30, bold: true, color: COL.ink, margin: 0, isTextBox: true });
  s.addText(label, { x: x + 0.2, y: y + 0.7, w: w - 0.3, h: 0.28, fontFace: FONT, fontSize: 12, bold: true, color: COL.ink, margin: 0, isTextBox: true });
  if (note) s.addText(note, { x: x + 0.2, y: y + 0.97, w: w - 0.3, h: 0.25, fontFace: FONT, fontSize: 10, color: COL.soft, margin: 0, isTextBox: true });
}

function slideOverview(pres, f, scr, total) {
  const s = pres.addSlide(); const r = f.readiness, d = r ? r.now - r.from : null;
  frame(pres, s, `The KUDO Academy in ${f.label.split(' ')[0]}`, f, 1, total);
  const head = r ? `${plural(f.n, 'person', 'people')} learning, readiness ${d >= 0 ? `up ${d}` : `down ${-d}`} point${Math.abs(d) === 1 ? '' : 's'} this month` : `${plural(f.n, 'person', 'people')} learning, ${plural(f.tests, 'test')} taken this month`;
  s.addText(head, { x: 0.45, y: 1.38, w: 6.6, h: 0.4, fontFace: FONT, fontSize: 15, color: COL.navy, margin: 0, isTextBox: true });
  const cards = [
    [`${f.active}/${f.n}`, 'Active this month', 'took a test or an exercise', COL.navy],
    [String(f.tests + f.practice), 'Tests and exercises', f.avgScore != null ? `average score ${f.avgScore}%` : 'this month', COL.orange],
    r ? [`${r.now}%`, 'Average readiness', `target ${r.target}%, ${d >= 0 ? '+' : ''}${d} this month`, r.now >= r.target ? COL.green : COL.amber] : [String(f.started), 'Plans started', 'their 12 weeks are running', COL.green],
    // A zero isn't a headline for an all-hands: then the card shows a figure that moved.
    f.kpis.ready.available && f.kpis.ready.value != null ? [`${f.kpis.ready.value}%`, 'Ready for client calls', `${f.kpis.ready.n} of ${f.kpis.ready.of}${f.kpis.ready.target != null ? `, target ${f.kpis.ready.target}%` : ''}`, f.kpis.ready.value >= (f.kpis.ready.target ?? 0) ? COL.green : COL.amber]
      : f.readyNow ? [String(f.readyNow), 'At target', f.readyNow === 1 ? 'person ready' : 'people ready', COL.green]
      : r && d > 0 ? [`+${d}`, 'Readiness points', 'gained this month', COL.green] : [String(f.started), 'Plans started', 'their 12 weeks are running', COL.green],
  ];
  cards.forEach((c, i) => statCard(pres, s, 0.45 + (i % 2) * 3.25, 2.0 + Math.floor(i / 2) * 1.48, 3.1, ...c));
  s.addImage({ path: KUDOG, x: 7.25, y: 1.55, w: 2.35, h: 2.35 * (700 / 520), altText: 'KUDOG, the KUDO Academy mascot, waving' });
  if (total === 1) {
    const line = [f.focus ? `Next month's focus: ${f.focus.short} (${f.focus.now}% for ${f.focus.target}%)` : null, f.movers.length ? `Shout-out: ${f.movers.map((x) => first(x.name)).join(', ')}` : null].filter(Boolean).join('   ·   ');
    if (line) s.addText(line, { x: 0.45, y: 4.98, w: 9.1, h: 0.22, fontFace: FONT, fontSize: 11, bold: true, color: COL.navy, margin: 0, isTextBox: true });
  }
  s.addNotes(scr);
}

function slideCourses(pres, f, scr, total) {
  const s = pres.addSlide();
  frame(pres, s, 'Course by course', f, 2, total);
  const rows = [...f.courses].sort((a, b) => a.now - b.now).slice(-12);
  if (rows.length) {
    // One bar per course, green at target, orange under it; the target is in the course name.
    s.addChart(pres.charts.BAR, [{ name: 'Group average', labels: rows.map((c) => `${c.short} (target ${c.target})`), values: rows.map((c) => c.now) }], {
      x: 0.35, y: 1.35, w: 5.7, h: 3.8, barDir: 'bar', chartColors: rows.map((c) => (c.now >= c.target ? COL.green : COL.orange)), barGapWidthPct: 45,
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 8, dataLabelColor: COL.ink, dataLabelFontFace: FONT, dataLabelFormatCode: '0"%"',
      catAxisLabelFontSize: 9, catAxisLabelFontFace: FONT, catAxisLabelColor: COL.ink, valAxisHidden: true, valAxisMaxVal: 100, valAxisMinVal: 0,
      valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false,
    });
  } else s.addText('Course figures appear once people take their first tests.', { x: 0.45, y: 2.5, w: 5.5, h: 0.5, fontFace: FONT, fontSize: 14, color: COL.soft, isTextBox: true });
  const box = (y, h, title, lines, color) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.3, y, w: 3.25, h, fill: { color: COL.cream }, line: { color: COL.cream }, rectRadius: 0.08 });
    s.addText(title, { x: 6.45, y: y + 0.1, w: 3, h: 0.3, fontFace: FONT, fontSize: 12, bold: true, color, margin: 0, isTextBox: true });
    s.addText(lines.map((t, i) => ({ text: t, options: { breakLine: i < lines.length - 1 } })), { x: 6.45, y: y + 0.42, w: 3, h: h - 0.5, fontFace: FONT, fontSize: lines.length > 2 ? 11 : 14, color: COL.ink, margin: 0, valign: 'top', paraSpaceAfter: 3, isTextBox: true });
  };
  box(1.35, 1.12, 'Strongest', [f.strongest ? `${f.strongest.short}: ${f.strongest.now}%` : 'Not enough results yet'], COL.green);
  box(2.6, 1.12, 'Next focus', [f.focus ? `${f.focus.short}: ${f.focus.now}% for ${f.focus.target}%` : 'Every course at target'], COL.coral);
  const shout = [...f.movers.map((x) => `${first(x.name)}, +${x.change} points`), ...f.champs.map((c) => `${first(c.name)}, Weekly Challenge ${c.best}%`)].slice(0, 4);
  box(3.85, 1.3, 'Shout-outs', shout.length ? shout : ['Next month, maybe you!'], COL.navy);
  s.addNotes(scr);
}

function slideNews(pres, f, scr, total) {
  const s = pres.addSlide(); const c = f.content;
  frame(pres, s, 'How we supported you, and what\'s next', f, 3, total);
  const col = (x, title, lines, color) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.45, w: 4.45, h: 3.55, fill: { color: COL.cream }, line: { color: COL.cream }, rectRadius: 0.08 });
    s.addShape(pres.shapes.RECTANGLE, { x, y: 1.45, w: 4.45, h: 0.07, fill: { color }, line: { color } });
    s.addText(title, { x: x + 0.25, y: 1.65, w: 4, h: 0.35, fontFace: FONT, fontSize: 15, bold: true, color: COL.ink, margin: 0, isTextBox: true });
    s.addText(lines.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < lines.length - 1 } })), { x: x + 0.25, y: 2.1, w: 4, h: 2.75, fontFace: FONT, fontSize: 13, color: COL.ink, margin: 0, valign: 'top', paraSpaceAfter: 8, isTextBox: true });
  };
  const k = f.kpis;
  const support = [
    k.answered.available && k.answered.value != null ? `${k.answered.value}% of questions answered within a day` : null,
    k.recaps.available && k.recaps.value != null ? `${k.recaps.value}% of recaps sent within 2 days${k.recapsRead.available && k.recapsRead.value != null ? `, ${k.recapsRead.value}% read` : ''}` : null,
    k.reviews.available && k.reviews.value != null ? `${k.reviews.value}% of reviews done within 2 days` : null,
  ].filter(Boolean);
  const learned = [...support,
    c.releases ? `${plural(c.releases, 'KUDO update')} brought into the courses${c.from_recordings ? ` (${c.from_recordings} from product recordings)` : ''}` : null,
    c.added || c.rewritten ? `${plural(c.added, 'new lesson line')}, ${plural(c.rewritten, 'line')} updated` : null,
    c.videos ? `${plural(c.videos, 'new video')} in Learn` : null,
    c.faq || c.questions ? `${plural(c.faq, 'FAQ entry', 'FAQ entries')} and ${plural(c.questions, 'check question')} from your questions` : null,
    c.sessions ? `${plural(c.sessions, 'session')} recorded, ${plural(c.recaps, 'recap')} sent` : null,
  ].filter(Boolean);
  const next = [
    f.weekNow ? `Launch team: into week ${Math.min(12, f.weekNow + 4)} of 12` : null,
    f.focus ? `Focus: ${f.focus.short}, from ${f.focus.now}% to ${f.focus.target}%` : 'Keep every course at target',
    'Got a KUDO question? Ask your KUDO Trainer: it can become a lesson',
  ].filter(Boolean);
  col(0.45, 'How we supported you', learned.slice(0, 6).length ? learned.slice(0, 6) : ['The courses were up to date: no change needed'], COL.green);
  col(5.1, 'Next month', next, COL.orange);
  s.addNotes(scr);
}

export async function buildMonthly({ month, track, slides, shoutouts }) {
  const f = await monthlyFigures({ month, track, shoutouts });
  const base = scriptBuiltIn(f, slides);
  const fromClaude = claudeOn() ? await scriptClaude(f, slides, base) : null;
  const script = fromClaude || base;
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_16x9'; pres.title = `KUDO Academy, ${f.label}`; pres.author = 'KUDO Academy'; pres.company = 'KUDO';
  slideOverview(pres, f, script[0], slides);
  if (slides >= 2) slideCourses(pres, f, script[1], slides);
  if (slides >= 3) slideNews(pres, f, script[2], slides);
  // Repacked without folder entries: some cloud drives refuse to open a deck that has them.
  const raw = await JSZip.loadAsync(await pres.write({ outputType: 'nodebuffer' }));
  const clean = new JSZip();
  for (const [name, entry] of Object.entries(raw.files)) if (!entry.dir) clean.file(name, await entry.async('nodebuffer'), { createFolders: false });
  const pptx = await clean.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  const text = [`KUDO Academy: ${f.label}${f.partial ? ' (so far)' : ''}`, `Monthly report for the all-hands. ${f.program}. Script ${fromClaude ? 'written with Claude from the Academy\'s figures' : 'written by the Academy from its figures'}: read it once and make it yours.`, '',
    ...script.flatMap((t, i) => [`SLIDE ${i + 1}`, t, '']), 'Internal: for KUDO\'s all-hands only.'].join('\n');
  return { f, pptx, text, by: fromClaude ? 'claude' : 'academy' };
}

// ------------------------------------------------------------------ route
export const monthlyRouter = Router();
monthlyRouter.get('/reports/monthly', async (req, res, next) => {
  try {
    const month = String(req.query.month || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return res.status(400).json({ error: 'Choose a month.' });
    const slides = [1, 2, 3].includes(Number(req.query.slides)) ? Number(req.query.slides) : 3;
    const track = req.query.track && TRACKS[req.query.track] ? req.query.track : 'all';
    let out;
    try { out = await buildMonthly({ month, track, slides, shoutouts: req.query.shoutouts !== 'off' }); }
    catch (e) { if (e.status === 400) return res.status(400).json({ error: e.message }); throw e; }
    const zip = new JSZip(); const name = `KUDO Academy - ${out.f.label}`;
    zip.file(`${name} - all-hands.pptx`, out.pptx);
    zip.file(`${name} - script.txt`, out.text);
    const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    await audit(req, 'report.monthly', month, `${slides} slides · ${track} · ${out.by}`);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="monthly.zip"; filename*=UTF-8''${encodeURIComponent(`${name} - all-hands.zip`)}`);
    res.setHeader('Cache-Control', 'no-store');
    res.end(buf);
  } catch (e) { next(e); }
});

