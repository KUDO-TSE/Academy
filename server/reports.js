// Executive summaries for admins: GET /api/admin/reports/options (what to pick from) and GET /api/admin/reports/pdf
// (the PDF itself, downloaded). Read-only: a report changes nothing. Each one is logged in the audit trail.
import { Router } from 'express';
import { audit } from './db.js';
import { buildReport, reportOptions } from './report-data.js';
import { renderReport } from './report-pdf.js';
import { TRACKS } from './tracks.js';

export const reportsRouter = Router();
const day = /^\d{4}-\d{2}-\d{2}$/;

reportsRouter.get('/reports/options', async (_req, res, next) => { try { res.json(await reportOptions()); } catch (e) { next(e); } });

reportsRouter.get('/reports/pdf', async (req, res, next) => {
  try {
    const b = req.query;
    const kind = ['person', 'team', 'all'].includes(b.kind) ? b.kind : null;
    if (!kind) return res.status(400).json({ error: 'Choose one trainee, a team or all trainees.' });
    if (kind === 'person' && !Number.isInteger(Number(b.userId))) return res.status(400).json({ error: 'Choose the trainee.' });
    for (const k of ['from', 'to']) if (b[k] && !day.test(b[k])) return res.status(400).json({ error: 'Dates look like 2026-12-17.' });
    const track = b.track && b.track !== 'all' && TRACKS[b.track] ? b.track : 'all';
    let data;
    try { data = await buildReport({ kind, userId: Number(b.userId), team: String(b.team ?? ''), track, from: b.from || null, to: b.to || null }); }
    catch (e) { if (e.status === 400) return res.status(400).json({ error: e.message }); throw e; }
    await audit(req, 'report.pdf', kind === 'person' ? String(b.userId) : kind === 'team' ? String(b.team ?? '') : 'all', `${data.people.length} people · ${track} · ${new Date(data.range.from).toISOString().slice(0, 10)} to ${new Date(data.range.to).toISOString().slice(0, 10)}`);
    const name = `KUDO Academy - ${data.title.replace(/[^\p{L}\p{N} .-]/gu, '')} - ${new Date().toISOString().slice(0, 10)}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="report.pdf"; filename*=UTF-8''${encodeURIComponent(name)}`);
    res.setHeader('Cache-Control', 'no-store');
    renderReport(data, res);
  } catch (e) { next(e); }
});
