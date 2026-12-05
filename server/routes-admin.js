import { Router } from 'express';
import { toCsv } from './exports.js';
import { TRACKS } from './tracks.js';
import { LAUNCH_DATE, GROUPS, ITEMS } from './launch.js';
import { questionsText } from './launch-q1.js';
import { parse } from 'csv-parse/sync';
import { q, audit, pool } from './db.js';
import { hash, initialPassword, setOneTimePassword } from './auth.js';
import { SCENARIOS, SCENARIO_KEYS, REGIONS, TEAMS, DEFAULT_WEIGHT, CRITICAL_STEPS } from './scenarios.js';
import { computePriorities, computeOneToOne, latestByUser } from './scoring.js';
import * as imp from './importers.js';
import { refreshAll, refreshPlan, getSettings, targetsFor } from './engine.js';

const validDay = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v)) ? String(v) : null);
export const adminRouter = Router();
const bad = (res, msg) => res.status(400).json({ error: msg });
const KINDS = ['session', 'resource', 'one_to_one', 'practice', 'checkpoint'];

async function criticalSteps() {
  const r = await q('SELECT key, critical_steps FROM scenario_settings');
  const out = { ...CRITICAL_STEPS };
  for (const row of r.rows) out[row.key] = row.critical_steps;
  return out;
}
async function allScoreRows() {
  const r = await q(`SELECT s.user_id,s.scenario,s.pct,s.correct,s.total,r.kind,r.sort,r.id AS round_id
                       FROM scores s JOIN rounds r ON r.id=s.round_id`);
  return r.rows;
}
const trainees = async () => (await q(`SELECT id,name,email,region,team,weight,demand_scenario,struggle_scenarios,active,track,stage
                                         FROM users WHERE (role='trainee' OR is_trainee) AND active AND NOT is_demo ORDER BY name`)).rows;

adminRouter.get('/meta', async (_req, res) => {
  res.json({ tracks: Object.entries(TRACKS).map(([key, t]) => ({ key, label: t.label, short: t.short, about: t.about, pending: t.pending || null })), scenarios: SCENARIOS.map(({ key, label, short }) => ({ key, label, short })), regions: REGIONS, teams: TEAMS, defaultWeights: DEFAULT_WEIGHT, kinds: KINDS });
});

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const [all0, rows, rounds, plan, crit] = await Promise.all([
      trainees(), allScoreRows(), q('SELECT id,key,label,kind,taken_on,sort FROM rounds ORDER BY sort,id'),
      q(`SELECT user_id, count(*)::int total, count(*) FILTER (WHERE status='done')::int done FROM plan_items GROUP BY user_id`), criticalSteps(),
    ]);
    // Team figures: the client-facing team in the Program (other tracks and newcomers in Month 0 are left out).
    const users = all0.filter((u) => (u.track || 'client') === 'client' && u.stage !== 'onboarding');
    const self = latestByUser(rows, 'self'), live = latestByUser(rows, 'live');
    const per = (u) => ({
      id: u.id, name: u.name, region: u.region, team: u.team, weight: Number(u.weight),
      self: self.get(u.id)?.overall?.pct ?? null, live: live.get(u.id)?.overall?.pct ?? null,
    });
    const people = users.map(per);
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    const settings = await getSettings();
    const tgs = users.map((u) => targetsFor(u, settings));
    const byScenario = SCENARIOS.map((s) => ({
      scenario: s.key,
      // The course target across the team: the average of each person's target (team targets differ).
      target: tgs.length ? Math.round(tgs.reduce((a, t) => a + t[s.key], 0) / tgs.length) : targetsFor({}, settings)[s.key],
      self: avg(users.map((u) => self.get(u.id)?.[s.key]?.pct).filter((v) => v != null)),
      live: avg(users.map((u) => live.get(u.id)?.[s.key]?.pct).filter((v) => v != null)),
    }));
    const byRegion = REGIONS.map((r) => ({
      region: r, people: people.filter((p) => p.region === r).length,
      self: avg(people.filter((p) => p.region === r && p.self != null).map((p) => p.self)),
      live: avg(people.filter((p) => p.region === r && p.live != null).map((p) => p.live)),
      liveDone: people.filter((p) => p.region === r && p.live != null).length,
    }));
    const planTotals = plan.rows.reduce((a, r) => ({ total: a.total + r.total, done: a.done + r.done }), { total: 0, done: 0 });
    const priorities = computePriorities({ users, selfByUser: self, liveByUser: live, critical: crit });
    res.json({
      counts: { trainees: users.length, selfDone: people.filter((p) => p.self != null).length, liveDone: people.filter((p) => p.live != null).length, withPlan: plan.rows.length },
      avgSelf: avg(people.filter((p) => p.self != null).map((p) => p.self)), avgLive: avg(people.filter((p) => p.live != null).map((p) => p.live)),
      byScenario, byRegion, planTotals, rounds: rounds.rows, topPriorities: priorities.filter((p) => !['hi', 'ai'].includes(p.scenario)).slice(0, 4),
      pendingLive: people.filter((p) => p.live == null && p.weight >= 1).map((p) => ({ id: p.id, name: p.name, region: p.region })),
    });
  } catch (e) { next(e); }
});

adminRouter.get('/trainees', async (_req, res, next) => {
  try {
    const [users, rows, plan] = await Promise.all([trainees(), allScoreRows(), q(`SELECT user_id, count(*)::int total, count(*) FILTER (WHERE status='done')::int done FROM plan_items GROUP BY user_id`)]);
    const self = latestByUser(rows, 'self'), live = latestByUser(rows, 'live');
    const planBy = new Map(plan.rows.map((r) => [r.user_id, r]));
    res.json(users.map((u) => ({
      id: u.id, name: u.name, email: u.email, region: u.region, team: u.team, weight: Number(u.weight), track: u.track || 'client', stage: u.stage || null,
      self: self.get(u.id)?.overall?.pct ?? null, live: live.get(u.id)?.overall?.pct ?? null,
      liveCorrect: live.get(u.id)?.overall?.correct ?? null, liveTotal: live.get(u.id)?.overall?.total ?? null,
      planTotal: planBy.get(u.id)?.total ?? 0, planDone: planBy.get(u.id)?.done ?? 0,
    })));
  } catch (e) { next(e); }
});

adminRouter.get('/trainees/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return bad(res, 'Invalid id.');
    const u = await q('SELECT id,name,email,role,region,team,weight,demand_scenario,struggle_scenarios,struggle_text,profile,active,last_login_at,must_change_password,track,stage,background,photo_hidden FROM users WHERE id=$1', [id]);
    if (!u.rowCount) return res.status(404).json({ error: 'Not found.' });
    const [rounds, scores, qs, plan, targets, notes, all, crit] = await Promise.all([
      q('SELECT id,key,label,kind,taken_on,sort FROM rounds ORDER BY sort,id'),
      q('SELECT round_id,scenario,pct,correct,total FROM scores WHERE user_id=$1', [id]),
      q(`SELECT qr.round_id, qr.qnum, qr.correct, qu.scenario, qu.level, qu.question, qu.answer
           FROM question_results qr JOIN questions qu ON qu.round_id=qr.round_id AND qu.qnum=qr.qnum WHERE qr.user_id=$1 ORDER BY qr.round_id, qr.qnum`, [id]),
      q('SELECT id,month,title,description,scenario,kind,delivery,due_date,link,status,completed_at FROM plan_items WHERE user_id=$1 ORDER BY month, due_date NULLS LAST, id', [id]),
      q('SELECT scenario,target_pct,due_date FROM targets WHERE user_id=$1', [id]),
      q(`SELECT n.id,n.body,n.shared,n.created_at,a.name AS author FROM notes n LEFT JOIN users a ON a.id=n.author_id WHERE n.user_id=$1 ORDER BY n.created_at DESC`, [id]),
      allScoreRows(), criticalSteps(),
    ]);
    const users = await trainees();
    const selfBy = latestByUser(all, 'self'), liveBy = latestByUser(all, 'live');
    const oto = computeOneToOne({ users, selfByUser: selfBy, liveByUser: liveBy, critical: crit }).find((x) => x.user_id === id) || null;
    res.json({
      user: { ...u.rows[0], weight: Number(u.rows[0].weight) },
      rounds: rounds.rows, scores: scores.rows.map((r) => ({ ...r, pct: Number(r.pct) })), questions: qs.rows, plan: plan.rows,
      targets: targets.rows.map((r) => ({ ...r, target_pct: Number(r.target_pct) })), notes: notes.rows, oneToOne: oto,
    });
  } catch (e) { next(e); }
});

adminRouter.patch('/trainees/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const cur = await q('SELECT id,role,is_demo,must_change_password FROM users WHERE id=$1', [id]);
    if (!cur.rowCount) return res.status(404).json({ error: 'Not found.' });
    const f = {};
    if (b.name != null) { if (!String(b.name).trim()) return bad(res, 'Name is required.'); f.name = String(b.name).trim(); }
    if (b.region !== undefined) { if (b.region && !REGIONS.includes(b.region)) return bad(res, 'Unknown region.'); f.region = b.region || null; }
    if (b.team !== undefined) f.team = b.team ? String(b.team).slice(0, 80) : null;
    if (b.weight !== undefined) { const w = Number(b.weight); if (!(w >= 0 && w <= 1)) return bad(res, 'Weight must be between 0 and 1.'); f.weight = w; }
    if (b.demand_scenario !== undefined) { if (b.demand_scenario && !SCENARIO_KEYS.includes(b.demand_scenario)) return bad(res, 'Unknown scenario.'); f.demand_scenario = b.demand_scenario || null; }
    if (b.struggle_scenarios !== undefined) { if (!Array.isArray(b.struggle_scenarios) || b.struggle_scenarios.some((x) => !SCENARIO_KEYS.includes(x))) return bad(res, 'Unknown scenario.'); f.struggle_scenarios = b.struggle_scenarios; }
    if (b.track !== undefined) { if (!TRACKS[b.track]) return bad(res, 'Unknown track.'); f.track = b.track; }
    if (b.stage !== undefined) { if (![null, 'onboarding'].includes(b.stage)) return bad(res, 'Unknown stage.'); f.stage = b.stage; }
    if (b.locked !== undefined) {
      if (cur.rows[0].role === 'admin') return bad(res, 'Admins can\'t be locked: deactivate the account instead.');
      f.access_locked = !!b.locked;
      const d = validDay(b.opens_on);
      if (b.locked && b.opens_on && !d) return bad(res, 'Pick a valid opening date.');
      f.opens_on = b.locked ? d : null;
    }
    if (b.active !== undefined) { if (id === req.user.id && !b.active) return bad(res, 'You cannot deactivate your own account.'); f.active = !!b.active; f.deactivated_at = b.active ? null : new Date().toISOString(); }
    if (b.role !== undefined) { if (!['admin', 'trainee'].includes(b.role)) return bad(res, 'Unknown role.'); if (cur.rows[0].is_demo) return bad(res, 'A test account stays a trainee.'); if (id === req.user.id && b.role !== 'admin') return bad(res, 'You cannot remove your own admin role.'); f.role = b.role; f.role_locked = true; if (b.role === 'trainee') f.is_trainee = false; }
    const keys = Object.keys(f);
    if (!keys.length) return bad(res, 'Nothing to update.');
    await q(`UPDATE users SET ${keys.map((k, i) => `${k}=$${i + 2}`).join(', ')} WHERE id=$1`, [id, ...keys.map((k) => f[k])]);
    await audit(req, 'user.update', String(id), keys.join(','));
    // A new admin who never chose a password would still be on the generic one, which every trainee knows:
    // give them a one-time password instead, shown once to the admin who made the change.
    let password;
    if (f.role === 'admin' && cur.rows[0].role !== 'admin' && cur.rows[0].must_change_password) password = await setOneTimePassword(id);
    // A new track or a newcomer start rebuilds the plan straight away (self-serve and Month 0 plans approve themselves).
    if (f.track !== undefined || f.stage !== undefined) await refreshPlan(id).catch(() => {});
    res.json(password ? { ok: true, password } : { ok: true });
  } catch (e) { next(e); }
});

adminRouter.post('/users', async (req, res, next) => {
  try {
    const b = req.body || {};
    const email = String(b.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(res, 'Enter a valid email.');
    if (!String(b.name || '').trim()) return bad(res, 'Name is required.');
    const role = b.role === 'admin' ? 'admin' : 'trainee';
    if (b.region && !REGIONS.includes(b.region)) return bad(res, 'Unknown region.');
    const team = b.team ? String(b.team).slice(0, 80) : null;
    // Trainees start on the generic first password; an admin gets a one-time password (set just below).
    const h = await hash(initialPassword());
    const track = TRACKS[b.track] ? b.track : 'client';
    const stage = role === 'trainee' && track === 'client' && b.newcomer ? 'onboarding' : null;
    const opensOn = validDay(b.opens_on);
    if (b.opens_on && !opensOn) return bad(res, 'Pick a valid opening date.');
    const locked = role === 'trainee' && !!b.locked;
    const r = await q(`INSERT INTO users (email,name,role,region,team,weight,password_hash,must_change_password,track,stage,access_locked,opens_on)
                       VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE,$8,$9,$10,$11) ON CONFLICT (lower(email)) DO NOTHING RETURNING id`,
      [email, String(b.name).trim(), role, b.region || null, team, role === 'admin' || track !== 'client' ? 0 : (DEFAULT_WEIGHT[team] ?? 1), h, track, stage, locked, locked ? opensOn : null]);
    if (!r.rowCount) return bad(res, 'An account with that email already exists.');
    await audit(req, 'user.create', email, `${role}${locked ? `, locked${opensOn ? ` until ${opensOn}` : ''}` : ''}`);
    if (role === 'trainee' && (track !== 'client' || stage)) await refreshPlan(r.rows[0].id).catch(() => {});
    if (role === 'admin') return res.json({ id: r.rows[0].id, password: await setOneTimePassword(r.rows[0].id) });
    res.json({ id: r.rows[0].id });
  } catch (e) { next(e); }
});

// Lock or unlock a group at once (a track, a team, or a list of people): to prepare a department before it opens.
// Admins and test accounts are never touched.
adminRouter.post('/users/access', async (req, res, next) => {
  try {
    const b = req.body || {};
    const lock = !!b.locked, opensOn = validDay(b.opens_on);
    if (lock && b.opens_on && !opensOn) return bad(res, 'Pick a valid opening date.');
    const w = ["role='trainee'", 'NOT is_demo'], p = [lock, lock ? opensOn : null];
    if (b.track) { if (!TRACKS[b.track]) return bad(res, 'Unknown track.'); p.push(b.track); w.push(`COALESCE(track,'client')=$${p.length}`); }
    if (b.team) { p.push(String(b.team)); w.push(`team=$${p.length}`); }
    if (Array.isArray(b.ids)) { p.push(b.ids.map(Number).filter(Number.isInteger)); w.push(`id = ANY($${p.length})`); }
    if (w.length === 2) return bad(res, 'Pick a track, a team or people.');
    const r = await q(`UPDATE users SET access_locked=$1, opens_on=$2 WHERE ${w.join(' AND ')} RETURNING id`, p);
    await audit(req, lock ? 'user.lock' : 'user.unlock', b.track || b.team || 'people', `${r.rowCount} people${lock && opensOn ? `, opens ${opensOn}` : ''}`);
    res.json({ ok: true, changed: r.rowCount });
  } catch (e) { next(e); }
});
adminRouter.post('/users/:id/reset-password', async (req, res, next) => {
  try {
    // Every reset gives a one-time password (never the generic one): shown once here, valid 7 days, and it ends
    // the person's open sessions. A test account has no password to reset: it opens through View as a trainee.
    const id = Number(req.params.id);
    const u = (await q('SELECT email,is_demo FROM users WHERE id=$1', [id])).rows[0];
    if (!u) return res.status(404).json({ error: 'Not found.' });
    if (u.is_demo) return bad(res, 'Test accounts open through View as a trainee: they have no password to reset.');
    const password = await setOneTimePassword(id);
    await audit(req, 'user.reset_password', u.email, 'one-time password');
    res.json({ ok: true, password, days: 7 });
  } catch (e) { next(e); }
});

// Delete a person for good (someone who left): their account, plan, results, recordings and cards go with them.
// Guards: not yourself, not the last admin, not an email the server re-creates at start-up (ADMIN_EMAILS).
adminRouter.delete('/users/:id', async (req, res, next) => {
  const client = await pool.connect();
  try {
    const id = Number(req.params.id);
    if (id === req.user.id) return bad(res, 'You cannot delete your own account.');
    const u = (await client.query('SELECT id,email,name,role,active FROM users WHERE id=$1', [id])).rows[0];
    if (!u) return res.status(404).json({ error: 'Not found.' });
    if (String(req.body?.confirm || '').trim().toLowerCase() !== u.email.toLowerCase()) return bad(res, 'Type the person\'s email to confirm.');
    const env = (k) => String(process.env[k] || '').split(',').map((e) => e.trim().toLowerCase());
    for (const k of ['ADMIN_EMAILS', 'DEMO_TRAINEE_EMAILS', 'DEMO_TRAINEE_EMAIL']) if (env(k).includes(u.email.toLowerCase())) return bad(res, `${u.name} is listed in ${k} on the server and would come back at the next restart. Remove the email there first.`);
    if (u.role === 'admin' && u.active) {
      const n = (await client.query("SELECT count(*)::int AS n FROM users WHERE role='admin' AND active AND id<>$1", [id])).rows[0].n;
      if (!n) return bad(res, 'This is the last active admin.');
    }
    await client.query('BEGIN');
    await client.query('UPDATE sessions SET user_ids=array_remove(user_ids,$1) WHERE $1 = ANY(user_ids)', [id]);
    await client.query('DELETE FROM users WHERE id=$1', [id]);
    await client.query('COMMIT');
    await audit(req, 'user.delete', u.email, `${u.name} (${u.role})`);
    res.json({ ok: true });
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); next(e); } finally { client.release(); }
});

adminRouter.get('/users', async (_req, res, next) => {
  try {
    const r = await q("SELECT id,email,name,role,is_trainee,is_demo,region,team,active,must_change_password,last_login_at,track,stage,access_locked,to_char(opens_on,'YYYY-MM-DD') AS opens_on FROM users ORDER BY role, name");
    res.json(r.rows);
  } catch (e) { next(e); }
});

// ---- Plan
adminRouter.post('/plan', async (req, res, next) => {
  try {
    const b = req.body || {};
    const ids = Array.isArray(b.user_ids) ? b.user_ids.map(Number).filter(Number.isInteger) : [];
    if (!ids.length) return bad(res, 'Choose at least one person.');
    if (!String(b.title || '').trim()) return bad(res, 'Title is required.');
    if (![1, 2, 3].includes(Number(b.month))) return bad(res, 'Month must be 1, 2 or 3.');
    if (b.scenario && !SCENARIO_KEYS.includes(b.scenario)) return bad(res, 'Unknown scenario.');
    if (b.kind && !KINDS.includes(b.kind)) return bad(res, 'Unknown kind.');
    if (b.delivery && !['both', 'hi', 'ai'].includes(b.delivery)) return bad(res, 'Unknown delivery.');
    if (b.due_date && !/^\d{4}-\d{2}-\d{2}$/.test(b.due_date)) return bad(res, 'Date must be YYYY-MM-DD.');
    if (b.link && !/^https:\/\//i.test(b.link)) return bad(res, 'Link must start with https://');
    let n = 0;
    for (const uid of ids) {
      const r = await q(`INSERT INTO plan_items (user_id,month,title,description,scenario,kind,delivery,due_date,link,created_by)
                         SELECT id,$2,$3,$4,$5,$6,$7,$8,$9,$10 FROM users WHERE id=$1 AND (role='trainee' OR is_trainee)`,
        [uid, Number(b.month), String(b.title).trim(), b.description || null, b.scenario || null, b.kind || 'resource', b.delivery || 'both', b.due_date || null, b.link || null, req.user.id]);
      n += r.rowCount;
    }
    await audit(req, 'plan.add', `${n} people`, String(b.title).trim());
    res.json({ added: n });
  } catch (e) { next(e); }
});

adminRouter.patch('/plan/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id); const b = req.body || {};
    const f = {};
    if (b.title !== undefined) { if (!String(b.title).trim()) return bad(res, 'Title is required.'); f.title = String(b.title).trim(); }
    if (b.description !== undefined) f.description = b.description || null;
    if (b.month !== undefined) { if (![1, 2, 3].includes(Number(b.month))) return bad(res, 'Month must be 1, 2 or 3.'); f.month = Number(b.month); }
    if (b.status !== undefined) { if (!['todo', 'in_progress', 'done'].includes(b.status)) return bad(res, 'Unknown status.'); f.status = b.status; f.completed_at = b.status === 'done' ? new Date() : null; }
    if (b.due_date !== undefined) { if (b.due_date && !/^\d{4}-\d{2}-\d{2}$/.test(b.due_date)) return bad(res, 'Date must be YYYY-MM-DD.'); f.due_date = b.due_date || null; }
    if (b.link !== undefined) { if (b.link && !/^https:\/\//i.test(b.link)) return bad(res, 'Link must start with https://'); f.link = b.link || null; }
    const keys = Object.keys(f);
    if (!keys.length) return bad(res, 'Nothing to update.');
    const r = await q(`UPDATE plan_items SET ${keys.map((k, i) => `${k}=$${i + 2}`).join(', ')} WHERE id=$1`, [id, ...keys.map((k) => f[k])]);
    if (!r.rowCount) return res.status(404).json({ error: 'Not found.' });
    await audit(req, 'plan.update', String(id), keys.join(','));
    res.json({ ok: true });
  } catch (e) { next(e); }
});
adminRouter.delete('/plan/:id', async (req, res, next) => {
  try {
    const r = await q('DELETE FROM plan_items WHERE id=$1', [Number(req.params.id)]);
    if (!r.rowCount) return res.status(404).json({ error: 'Not found.' });
    await audit(req, 'plan.delete', req.params.id);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ---- Targets and notes
adminRouter.put('/trainees/:id/targets', async (req, res, next) => {
  const client = await pool.connect();
  try {
    const id = Number(req.params.id);
    const list = Array.isArray(req.body?.targets) ? req.body.targets : null;
    if (!list) return bad(res, 'Invalid request.');
    for (const t of list) {
      if (!SCENARIO_KEYS.includes(t.scenario) || !(Number(t.target_pct) >= 0 && Number(t.target_pct) <= 100)) return bad(res, 'Invalid target.');
      if (t.due_date && !/^\d{4}-\d{2}-\d{2}$/.test(t.due_date)) return bad(res, 'Date must be YYYY-MM-DD.');
    }
    await client.query('BEGIN');
    await client.query('DELETE FROM targets WHERE user_id=$1', [id]);
    for (const t of list) await client.query('INSERT INTO targets (user_id,scenario,target_pct,due_date) VALUES ($1,$2,$3,$4)', [id, t.scenario, Number(t.target_pct), t.due_date || null]);
    await client.query('COMMIT');
    await audit(req, 'targets.set', String(id), `${list.length} targets`);
    res.json({ ok: true });
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); next(e); } finally { client.release(); }
});

adminRouter.post('/trainees/:id/notes', async (req, res, next) => {
  try {
    const body = String(req.body?.body || '').trim();
    if (!body) return bad(res, 'Write a note first.');
    if (body.length > 4000) return bad(res, 'That note is too long.');
    const r = await q('INSERT INTO notes (user_id,author_id,body,shared) VALUES ($1,$2,$3,$4) RETURNING id', [Number(req.params.id), req.user.id, body, !!req.body?.shared]);
    await audit(req, 'note.add', req.params.id, req.body?.shared ? 'shared' : 'private');
    res.json({ id: r.rows[0].id });
  } catch (e) { next(e); }
});
adminRouter.delete('/notes/:id', async (req, res, next) => {
  try { await q('DELETE FROM notes WHERE id=$1', [Number(req.params.id)]); await audit(req, 'note.delete', req.params.id); res.json({ ok: true }); } catch (e) { next(e); }
});

// ---- Priorities
adminRouter.get('/priorities', async (req, res, next) => {
  try {
    const [users, rows, crit] = await Promise.all([trainees(), allScoreRows(), criticalSteps()]);
    const selfByUser = latestByUser(rows, 'self'), liveByUser = latestByUser(rows, 'live');
    const useLive = req.query.basis !== 'self';
    res.json({
      basis: useLive ? 'self+live' : 'self',
      scenarios: computePriorities({ users, selfByUser, liveByUser, critical: crit, useLive }),
      oneToOne: computeOneToOne({ users, selfByUser, liveByUser, critical: crit }),
      critical: crit,
    });
  } catch (e) { next(e); }
});
adminRouter.put('/settings/critical-steps', async (req, res, next) => {
  try {
    const m = req.body?.critical;
    if (!m || typeof m !== 'object') return bad(res, 'Invalid request.');
    for (const [k, v] of Object.entries(m)) {
      if (!SCENARIO_KEYS.includes(k) || !Number.isInteger(v) || v < 0 || v > 99) return bad(res, 'Invalid value.');
      await q('INSERT INTO scenario_settings (key,critical_steps) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET critical_steps=EXCLUDED.critical_steps', [k, v]);
    }
    await audit(req, 'settings.critical', null, JSON.stringify(m));
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ---- Imports (CSV text from the admin screen)
adminRouter.post('/import', async (req, res, next) => {
  try {
    const { kind, csv } = req.body || {};
    if (typeof csv !== 'string' || !csv.trim()) return bad(res, 'Paste or choose a CSV first.');
    if (csv.length > 2_000_000) return bad(res, 'That file is too large.');
    let rows;
    try { rows = parse(csv, { columns: true, skip_empty_lines: true, trim: true, bom: true }); } catch (e) { return bad(res, `Could not read the CSV: ${e.message}`); }
    const round = { key: String(req.body.round_key || '').trim(), label: String(req.body.round_label || '').trim(), taken_on: req.body.taken_on || null, sort: Number(req.body.sort) || 0 };
    const needsRound = ['self', 'live', 'questions', 'question_results'].includes(kind);
    if (needsRound && (!round.key || !round.label)) return bad(res, 'Give the round a key and a label.');
    if (needsRound && !/^[a-z0-9-]{2,40}$/.test(round.key)) return bad(res, 'Round key: lowercase letters, numbers and hyphens only.');
    let report;
    if (kind === 'roster') report = await imp.importRoster(rows);
    else if (kind === 'profile') report = await imp.importProfile(rows);
    else if (kind === 'self') report = await imp.importSelf(round, rows);
    else if (kind === 'live') report = await imp.importLiveScores(round, rows);
    else if (kind === 'questions') report = await imp.importQuestions(round, rows);
    else if (kind === 'question_results') report = await imp.importQuestionResults(round, rows);
    else return bad(res, 'Unknown import type.');
    await refreshAll().catch((e) => console.error('plan refresh after import failed', e));
    await audit(req, 'import', kind, JSON.stringify({ rows: rows.length, ...report, errors: report.errors.length }));
    res.json({ rows: rows.length, ...report });
  } catch (e) { next(e); }
});

// Activity log, filtered (December 2026 audit): sign-ins apart from changes, one person, one kind of action, older
// pages with "before", and the same filters as a CSV.
const AUDIT_KINDS = {
  signins: ['login', 'login.fail', 'login.closed', 'logout', 'password.change'],
  people: ['user.%', 'act_as.%', 'demo.%', 'import', 'export', 'hints', 'digest.%'],
  plans: ['programme.%', 'plan.%', 'item.%', 'targets.%', 'input.%', 'note.%', 'board.%'],
  reviews: ['explain.%', 'review.%', 'message.%'],
  content: ['release.%', 'session.%', 'field_note.%', 'curriculum.%', 'lesson.%', 'launch.%'],
};
function auditWhere(qs) {
  const w = [], p = [];
  const kind = String(qs.kind || 'changes');
  const like = (list) => `(${list.map((x) => { p.push(x); return `action LIKE $${p.length}`; }).join(' OR ')})`;
  if (kind === 'changes') w.push(`NOT ${like(AUDIT_KINDS.signins)}`);
  else if (AUDIT_KINDS[kind]) w.push(like(AUDIT_KINDS[kind]));
  if (qs.who) { p.push(String(qs.who).toLowerCase()); w.push(`lower(actor_email)=$${p.length}`); }
  if (Number(qs.before) > 0) { p.push(Number(qs.before)); w.push(`id < $${p.length}`); }
  return { where: w.length ? `WHERE ${w.join(' AND ')}` : '', p };
}
adminRouter.get('/audit', async (req, res, next) => {
  try {
    const { where, p } = auditWhere(req.query);
    const rows = (await q(`SELECT id,at,actor_email,action,target,detail FROM audit_log ${where} ORDER BY id DESC LIMIT 201`, p)).rows;
    const people = (await q("SELECT DISTINCT lower(actor_email) e FROM audit_log WHERE actor_email IS NOT NULL AND at > now() - interval '180 days' ORDER BY e")).rows.map((r) => r.e);
    res.json({ rows: rows.slice(0, 200), more: rows.length > 200, people });
  } catch (e) { next(e); }
});
adminRouter.get('/audit.csv', async (req, res, next) => {
  try {
    const { where, p } = auditWhere(req.query);
    const rows = (await q(`SELECT at,actor_email,action,target,detail FROM audit_log ${where} ORDER BY id DESC LIMIT 20000`, p)).rows;
    await audit(req, 'export', 'activity.csv', `${rows.length} rows`);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="academy-activity-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(toCsv(['at', 'actor_email', 'action', 'target', 'detail'], rows));
  } catch (e) { next(e); }
});

adminRouter.get('/export/results.csv', async (req, res, next) => {
  try {
    const r = await q(`SELECT u.name,u.email,u.region,u.team,rd.label AS round,rd.kind,s.scenario,round(s.pct,1) AS pct,s.correct,s.total
                         FROM scores s JOIN users u ON u.id=s.user_id JOIN rounds rd ON rd.id=s.round_id WHERE NOT u.is_demo ORDER BY u.name, rd.sort, s.scenario`);
    const esc = (v) => { let t = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const head = ['name', 'email', 'region', 'team', 'round', 'kind', 'scenario', 'pct', 'correct', 'total'];
    const csv = [head.join(','), ...r.rows.map((x) => head.map((h) => esc(x[h])).join(','))].join('\n');
    await audit(req, 'export', 'results.csv', `${r.rowCount} rows`);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="academy-results.csv"');
    res.send(csv);
  } catch (e) { next(e); }
});

// ---------------------------------------------------------------- launch checklist
adminRouter.get('/launch', async (_req, res, next) => {
  try {
    const r = await q(`SELECT l.key, l.grp, l.who, to_char(l.due,'YYYY-MM-DD') AS due, l.title, l.what, l.how, l.done_when, l.waits, l.source, l.status,
                              l.taken_by, t.name AS taken_name, l.note, l.done_at, d.name AS done_name, l.updated_at, u.name AS updated_name
                         FROM launch_items l LEFT JOIN users t ON t.id=l.taken_by LEFT JOIN users d ON d.id=l.done_by LEFT JOIN users u ON u.id=l.updated_by
                        WHERE NOT l.retired ORDER BY l.sort, l.due NULLS LAST, l.title`);
    // Items with questions for a department head carry them, and the message ready to send.
    const src = new Map(ITEMS.filter((i) => i.questions).map((i) => [i.key, i]));
    const items = r.rows.map((x) => { const it = src.get(x.key); return it ? { ...x, to: it.to, questions: it.questions, message: questionsText(it) } : x; });
    res.json({ date: LAUNCH_DATE, groups: GROUPS.map(([key, label, about]) => ({ key, label, about })), items });
  } catch (e) { next(e); }
});
adminRouter.post('/launch', async (req, res, next) => {
  try {
    const title = String(req.body?.title || '').trim().slice(0, 200), what = String(req.body?.what || '').trim().slice(0, 2000);
    const grp = GROUPS.some(([k]) => k === req.body?.grp) ? req.body.grp : 'setup';
    const due = /^\d{4}-\d{2}-\d{2}$/.test(req.body?.due || '') ? req.body.due : null;
    if (!title) return bad(res, 'Give the item a title.');
    const key = `a-${Date.now().toString(36)}`;
    await q(`INSERT INTO launch_items (key, grp, who, due, title, what, source, sort, updated_by) VALUES ($1,$2,'any',$3,$4,$5,'admin',1000,$6)`, [key, grp, due, title, what, req.user.id]);
    await audit(req, 'launch.add', key, title);
    res.json({ ok: true, key });
  } catch (e) { next(e); }
});
adminRouter.post('/launch/:key', async (req, res, next) => {
  try {
    const { key } = req.params, act = req.body?.action, uid = req.user.id;
    const it = (await q('SELECT * FROM launch_items WHERE key=$1 AND NOT retired', [key])).rows[0];
    if (!it) return res.status(404).json({ error: 'Not found.' });
    if (it.who === 'claude' && act !== 'note') return bad(res, 'Claude builds this one.');
    const note = req.body?.note == null ? null : String(req.body.note).trim().slice(0, 4000);
    const sets = {
      take: ["status='doing', taken_by=$2", [uid]],
      release: ["status='todo', taken_by=NULL", []],
      done: ["status='done', done_at=now(), done_by=$2, taken_by=COALESCE(taken_by,$2), note=COALESCE($3, note)", [uid, note || null]],
      reopen: ["status=CASE WHEN taken_by IS NULL THEN 'todo' ELSE 'doing' END, done_at=NULL, done_by=NULL", []],
      note: ['note=$2', [note || null]],
      remove: [null, []],
    }[act];
    if (!sets) return bad(res, 'Unknown action.');
    if (act === 'remove') {
      if (it.source !== 'admin') return bad(res, 'Only items added by an admin can be removed.');
      await q('DELETE FROM launch_items WHERE key=$1', [key]);
    } else {
      const n = sets[1].length;
      await q(`UPDATE launch_items SET ${sets[0]}, updated_at=now(), updated_by=$${n + 2} WHERE key=$1`, [key, ...sets[1], uid]);
    }
    await audit(req, `launch.${act}`, key, note ? note.slice(0, 200) : null);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ---------------------------------------------------------------- possible duplicates
// The same person twice: the same name (accents and case ignored), or the same name before the @ on kudo.ai and
// kudoway.com. Test accounts are left out. Merging keeps the older account (its email, password and history) and takes
// the newer one's track, team and region (the newer one usually comes from the latest roster), then deletes the newer
// one. Only an account that never signed in and has no results can be removed this way.
const ACTIVITY = ['quiz_attempts', 'submissions', 'sandbox_runs', 'inputs'];
async function activityOf(id) {
  let n = 0;
  for (const t of ACTIVITY) n += (await q(`SELECT count(*)::int AS n FROM ${t} WHERE user_id=$1`, [id]).catch(() => ({ rows: [{ n: 0 }] }))).rows[0].n;
  return n;
}
adminRouter.get('/duplicates', async (_req, res, next) => {
  try {
    const users = (await q('SELECT id,email,name,role,track,team,region,created_at,last_login_at FROM users WHERE NOT is_demo ORDER BY created_at, id')).rows;
    const groups = new Map();
    const keyOf = (u) => { const [l, d] = u.email.toLowerCase().split('@'); return [`n:${imp.normName(u.name)}`, imp.KUDO_DOMAINS.includes(d) ? `e:${l}` : null].filter(Boolean); };
    // Union of the two keys so a pair matched by either lands in one group.
    const parent = new Map(users.map((u) => [u.id, u.id]));
    const find = (x) => { while (parent.get(x) !== x) x = parent.get(x); return x; };
    const seen = new Map();
    for (const u of users) for (const k of keyOf(u)) { if (k === 'n:') continue; if (seen.has(k)) parent.set(find(u.id), find(seen.get(k))); else seen.set(k, u.id); }
    for (const u of users) { const r = find(u.id); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(u); }
    const out = [];
    for (const g of groups.values()) if (g.length > 1) out.push(await Promise.all(g.map(async (u) => ({ ...u, activity: await activityOf(u.id) }))));
    res.json(out);
  } catch (e) { next(e); }
});
adminRouter.post('/duplicates/merge', async (req, res, next) => {
  try {
    const keep = Number(req.body?.keep), drop = Number(req.body?.remove);
    if (!keep || !drop || keep === drop) return bad(res, 'Choose the account to keep and the one to remove.');
    if (drop === req.user.id) return bad(res, 'You cannot remove your own account.');
    const [k, d] = await Promise.all([keep, drop].map(async (id) => (await q('SELECT id,email,name,role,track,stage,team,region,weight,last_login_at,is_demo FROM users WHERE id=$1', [id])).rows[0]));
    if (!k || !d) return res.status(404).json({ error: 'Not found.' });
    if (d.is_demo || k.is_demo) return bad(res, 'Test accounts are managed under View as a trainee.');
    if (d.last_login_at || await activityOf(drop)) return bad(res, `${d.email} has signed in or has results: it cannot be removed here.`);
    if (d.role === 'admin') return bad(res, 'An admin account cannot be removed here.');
    await q('UPDATE sessions SET user_ids=array_remove(user_ids,$1) WHERE $1 = ANY(user_ids)', [drop]).catch(() => {});
    await q('DELETE FROM users WHERE id=$1', [drop]);
    await refreshPlan(keep).catch(() => {});
    await audit(req, 'user.merge', d.email, `into ${k.email}`);
    res.json({ ok: true, kept: k.email, removed: d.email });
  } catch (e) { next(e); }
});

// ---------------------------------------------------------------- Academy IDs (<id>@kudo.ai)
// Accounts outside kudo.ai (a roster imported with other addresses) are brought to the Academy IDs: the same ID
// before the @ as an account already in the Academy: the imported copy is removed and the original stays as it is;
// the same full name under another ID: an admin decides; otherwise the account becomes <id>@kudo.ai.
// Nothing is removed if it has signed in or has results.
/** One entry per person who still needs their Academy ID. Accounts are the same person when they share the ID before
 *  the @, or the same name (known first-name aliases resolved). The account with the results is the one kept, exactly
 *  as it is (initial assessment, team, track); it takes the ID from the KUDO email the person was given, on @kudo.ai.
 *  The other copies are removed, never one that signed in or has results. */
async function idPlan() {
  const users = (await q('SELECT id,email,name,role,track,team,created_at,last_login_at FROM users WHERE NOT is_demo AND role <> $1 ORDER BY created_at, id', ['admin'])).rows;
  const scored = new Set((await q('SELECT DISTINCT user_id FROM scores')).rows.map((r) => r.user_id));
  // Group: union of same ID and same person key.
  const parent = new Map(users.map((u) => [u.id, u.id]));
  const find = (x) => { while (parent.get(x) !== x) x = parent.get(x); return x; };
  const join = (a, b) => parent.set(find(a), find(b));
  const by = (keyFn) => { const m = new Map(); for (const u of users) { const k = keyFn(u); if (!k) continue; if (m.has(k)) join(u.id, m.get(k)); else m.set(k, u.id); } };
  by((u) => imp.localOf(u.email));
  by((u) => { const k = imp.personKey(u.name); return k.includes(' ') ? k : null; });
  const groups = new Map();
  for (const u of users) { const r = find(u.id); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(u); }
  const out = [];
  for (const g of groups.values()) {
    const people = [];
    for (const u of g) {
      const activity = await activityOf(u.id), scores = scored.has(u.id);
      people.push({ id: u.id, email: u.email, name: u.name, track: u.track, team: u.team, scores, used: !!u.last_login_at || activity > 0 || scores, weight: (scores ? 4 : 0) + (activity > 0 ? 2 : 0) + (u.last_login_at ? 1 : 0), created_at: u.created_at });
    }
    const keep = [...people].sort((a, b) => b.weight - a.weight || new Date(a.created_at) - new Date(b.created_at) || a.id - b.id)[0];
    // The ID to keep: from the most recent KUDO email given for this person (the import), else the kept account's.
    const given = [...people].filter((p) => imp.KUDO_DOMAINS.includes(p.email.toLowerCase().split('@')[1])).sort((a, b) => new Date(b.created_at) - new Date(a.created_at) || b.id - a.id)[0] || keep;
    const choices = [...new Set(people.map((p) => `${imp.localOf(p.email)}@${imp.ACADEMY_DOMAIN}`))];
    const to = `${imp.localOf(given.email)}@${imp.ACADEMY_DOMAIN}`;
    const others = people.filter((p) => p.id !== keep.id);
    if (!others.length && keep.email.toLowerCase() === to) continue; // already right
    const sameId = others.length && others.every((p) => imp.localOf(p.email) === imp.localOf(keep.email));
    out.push({
      keep: keep.id, name: keep.name, email: keep.email, team: keep.team, track: keep.track, scores: keep.scores, to, choices,
      remove: others.map((p) => ({ id: p.id, email: p.email, name: p.name, used: p.used })),
      kind: !others.length ? 'rename' : sameId ? 'same-id' : 'same-name',
    });
  }
  return out;
}
adminRouter.get('/academy-ids', async (_req, res, next) => { try { res.json(await idPlan()); } catch (e) { next(e); } });
/** items: [{ keep: id, to: 'id@kudo.ai' }]: removes the other copies (never one in use), then gives the kept account its ID. */
adminRouter.post('/academy-ids/apply', async (req, res, next) => {
  try {
    const want = Array.isArray(req.body?.items) ? req.body.items : [];
    const plan = new Map((await idPlan()).map((x) => [x.keep, x]));
    const done = { removed: 0, renamed: 0, skipped: [] };
    for (const w of want) {
      const p = plan.get(Number(w.keep)); if (!p) continue;
      const to = String(w.to || p.to).toLowerCase().trim();
      if (!p.choices.includes(to)) { done.skipped.push(`${p.name}: ${to} is not one of this person's IDs`); continue; }
      for (const o of p.remove) {
        if (o.used) { done.skipped.push(`${o.email}: signed in or has results, kept`); continue; }
        await q('UPDATE sessions SET user_ids=array_remove(user_ids,$1) WHERE $1 = ANY(user_ids)', [o.id]).catch(() => {});
        await q('DELETE FROM users WHERE id=$1', [o.id]); done.removed++;
        await audit(req, 'user.remove_duplicate', o.email, `same person as ${p.email}`);
      }
      if (p.email.toLowerCase() !== to) {
        if ((await q('SELECT 1 FROM users WHERE lower(email)=$1 AND id<>$2', [to, p.keep])).rowCount) { done.skipped.push(`${p.name}: ${to} is taken`); continue; }
        // ADMIN_EMAILS addresses become admins at the next start: a trainee is never renamed into one.
        const adminList = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
        if (adminList.includes(to) && (await q("SELECT role FROM users WHERE id=$1", [p.keep])).rows[0]?.role !== 'admin') { done.skipped.push(`${p.name}: ${to} is an admin address, kept as it is`); continue; }
        await q('UPDATE users SET email=$2 WHERE id=$1', [p.keep, to]); done.renamed++;
        await audit(req, 'user.academy_id', p.email, to);
      }
    }
    res.json(done);
  } catch (e) { next(e); }
});
