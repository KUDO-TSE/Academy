// Exports for admins (December 2026 audit): everything the Academy tracks, as CSV files that open in Excel or Google
// Sheets. One file per area, so each stays a plain table. Real people only (test trainees in Practice mode).
// Every download is written to the Activity log.
import { Router } from 'express';
import { q, audit } from './db.js';
import { MODULE_BY_KEY } from './curriculum.js';
import { refreshAll, liveState, targetsFor } from './engine.js';
import { inScope } from './scope.js';

export const exportsRouter = Router();

// Spreadsheet-safe cell: formulas can't run (a leading = + - @ gets a quote), commas and quotes are escaped.
const esc = (v) => { let t = v == null ? '' : v instanceof Date ? v.toISOString().slice(0, 19).replace('T', ' ') : typeof v === 'object' ? JSON.stringify(v) : String(v); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export const toCsv = (head, rows) => `﻿${[head.join(','), ...rows.map((r) => head.map((k) => esc(r[k])).join(','))].join('\r\n')}`;
const course = (k) => MODULE_BY_KEY[k]?.title || (k === 'challenge' ? 'Weekly Challenge' : k === 'spaced' ? 'Spaced review' : k);
const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

const AREAS = {
  // One row per person: where they stand today.
  people: {
    label: 'People and progress',
    head: ['name', 'email', 'team', 'region', 'track', 'stage', 'active', 'readiness_start', 'readiness_now', 'target', 'plan_status', 'plan_week', 'steps_done', 'steps_total', 'pace', 'capstone_passed'],
    async rows() {
      const ctx = await refreshAll();
      const plans = (await q("SELECT user_id,status,data,started_on,version FROM plans WHERE status IN ('draft','approved')")).rows;
      const cap = new Map((await q('SELECT DISTINCT ON (user_id) user_id, passed FROM (SELECT user_id, (capstone->>\'passed\')::boolean AS passed, happened_on, id FROM inputs WHERE capstone IS NOT NULL) x ORDER BY user_id, happened_on DESC, id DESC')).rows.map((r) => [r.user_id, r.passed]));
      const emails = new Map((await q('SELECT id,email,active,track,stage FROM users')).rows.map((r) => [r.id, r]));
      return ctx.users.filter((u) => inScope(u.is_demo)).map((u) => {
        const approved = plans.find((p) => p.user_id === u.id && p.status === 'approved'), draft = plans.find((p) => p.user_id === u.id && p.status === 'draft');
        const st = approved ? liveState(u, approved, ctx) : null, e = emails.get(u.id) || {};
        const t = Object.values(targetsFor(u, ctx.settings));
        return { name: u.name, email: e.email, team: u.team, region: u.region, track: e.track || 'client', stage: e.stage, active: e.active ? 'yes' : 'no',
          readiness_start: st?.readiness?.start, readiness_now: st?.readiness?.now, target: t.length ? Math.round(t.reduce((a, b) => a + b, 0) / t.length) : null,
          plan_status: approved ? (draft ? 'changes waiting' : 'approved') : draft ? 'waiting for approval' : 'none',
          plan_week: st?.week, steps_done: st?.progress?.done, steps_total: st?.progress?.total, pace: st?.progress?.pace,
          capstone_passed: cap.has(u.id) ? (cap.get(u.id) ? 'yes' : 'no') : '' };
      });
    },
  },
  // Every course test, challenge and spaced review taken.
  tests: {
    label: 'Course tests',
    head: ['date', 'name', 'email', 'team', 'kind', 'course', 'correct', 'total', 'percent'],
    async rows() {
      return (await q(`SELECT a.created_at, u.name, u.email, u.team, a.kind, a.module_key, a.correct, a.total FROM quiz_attempts a JOIN users u ON u.id=a.user_id
        WHERE NOT u.is_demo ORDER BY a.created_at`)).rows.map((r) => ({ date: r.created_at, name: r.name, email: r.email, team: r.team,
        kind: { check: 'Course test', challenge: 'Weekly Challenge', spaced: 'Spaced review' }[r.kind] || r.kind, course: course(r.module_key),
        correct: r.correct, total: r.total, percent: r.total ? Math.round((100 * r.correct) / r.total) : '' }));
    },
  },
  challenge: {
    label: 'Weekly Challenge',
    head: ['week', 'league', 'rank', 'name', 'email', 'team', 'correct', 'total', 'seconds', 'finished'],
    async rows() {
      const r = await q(`SELECT to_char(r.week,'YYYY-MM-DD') week, r.league, u.name, u.email, u.team, r.correct, r.total, r.seconds, r.finished_at,
          row_number() OVER (PARTITION BY r.week, r.league ORDER BY r.correct DESC, r.seconds ASC, r.finished_at ASC) rnk
        FROM challenge_runs r JOIN users u ON u.id=r.user_id WHERE r.finished_at IS NOT NULL AND NOT u.is_demo ORDER BY r.week DESC, r.league, rnk`);
      return r.rows.map((x) => ({ week: x.week, league: x.league === 'client' ? 'Client-facing Program' : 'Everyone', rank: x.rnk, name: x.name, email: x.email, team: x.team,
        correct: Number(x.correct), total: x.total, seconds: x.seconds, finished: x.finished_at }));
    },
  },
  // 1:1s, observations and capstone calls logged by admins. The notes themselves stay in the Academy.
  inputs: {
    label: '1:1s, observations and capstones',
    head: ['date', 'name', 'email', 'kind', 'title', 'logged_by', 'capstone_scores', 'capstone_passed'],
    async rows() {
      return (await q(`SELECT i.happened_on, u.name, u.email, i.kind, i.title, a.name AS author, i.capstone FROM inputs i JOIN users u ON u.id=i.user_id
        LEFT JOIN users a ON a.id=i.author_id WHERE NOT u.is_demo ORDER BY i.happened_on, i.id`)).rows.map((r) => ({ date: day(r.happened_on), name: r.name, email: r.email,
        kind: { one_to_one: '1:1', recording: 'Recording review', observation: 'Observation', other: 'Other' }[r.kind] || r.kind, title: r.title, logged_by: r.author,
        capstone_scores: r.capstone?.scores || '', capstone_passed: r.capstone ? (r.capstone.passed ? 'yes' : 'no') : '' }));
    },
  },
  feedback: {
    label: 'Course feedback',
    head: ['date', 'course', 'clear', 'relevant', 'confidence', 'comment', 'name', 'team'],
    async rows() {
      return (await q(`SELECT f.created_at, f.module_key, f.clear, f.relevant, f.confidence, f.comment, u.name, u.team FROM module_feedback f JOIN users u ON u.id=f.user_id
        WHERE NOT u.is_demo ORDER BY f.created_at`)).rows.map((r) => ({ date: r.created_at, course: course(r.module_key), clear: r.clear, relevant: r.relevant,
        confidence: r.confidence, comment: r.comment, name: r.name, team: r.team }));
    },
  },
};
export const EXPORT_AREAS = Object.entries(AREAS).map(([key, a]) => ({ key, label: a.label }));

exportsRouter.get('/export/:area.csv', async (req, res, next) => {
  try {
    const a = AREAS[req.params.area];
    if (!a) return next();
    const rows = await a.rows();
    await audit(req, 'export', `${req.params.area}.csv`, `${rows.length} rows`);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="academy-${req.params.area}-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(toCsv(a.head, rows));
  } catch (e) { next(e); }
});
