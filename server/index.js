import { coachRouter, groupAdminRouter, checkCoachAI } from './coach.js';
import { targetsRouter } from './group-targets.js';
import { challengeAdminRouter } from './challenge-admin.js';
import { exportsRouter } from './exports.js';
import { digestRouter, startDigestClock } from './digest.js';
import { scopeMiddleware, practiceGuard } from './scope.js';
import { ensurePracticeTeam } from './practice-team.js';
import express from 'express';
import helmet from 'helmet';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { pool, q, migrate, audit } from './db.js';
import { ensureAdmins, loadUser, IDLE_MS, requireAuth, requireAdmin, csrfGuard, login, hash, verify, checkNewPassword } from './auth.js';
import { meRouter } from './routes-me.js';
import { adminRouter } from './routes-admin.js';
import { meProgramme, adminProgramme, applyDefaultVideos, syncVideoGaps } from './programme.js';
import { ensureDemo } from './demo.js';
import { syncLaunch } from './launch.js';
import { ensureHalfway, ensureHalfwayTrio, ensureShowcase } from './demo-halfway.js';
import { trackVisit, meActivity, adminActivity } from './activity.js';
import compression from 'compression';
import { boardRouter } from './board.js';
import { warmUp, resumePending } from './autoreview.js';
import { sessionsRouter, loadFieldItems, failInterrupted } from './sessions.js';
import { recordingsRouter, meRecapsRouter } from './recordings.js';
import { reportsRouter } from './reports.js';
import { monthlyRouter } from './monthly.js';
import { photosRouter, mePhotoRouter, adminPhotosRouter, startPhotoSync } from './photos.js';
import { backupRouter, startBackupClock } from './backup.js';
import { kpiRouter, startKpiClock } from './kpis.js';
import { collectiblesRouter } from './collectibles.js';
import { recapRouter } from './recaps.js';
import { releasesRouter, whatsNewRouter, loadContentEdits, loadReleaseHistory } from './releases.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const prod = process.env.NODE_ENV === 'production';
// Local work and tests only: everywhere else (production, or NODE_ENV not set at all) the safe settings apply.
const devOrTest = ['development', 'test'].includes(process.env.NODE_ENV);
// Without SESSION_SECRET outside local work, a random secret is made at start (everyone signs in again after a
// restart) rather than a value written in the code. The seal key of the knowledge checks follows the same secret.
if (!process.env.SESSION_SECRET && !devOrTest) {
  process.env.SESSION_SECRET = crypto.randomBytes(32).toString('base64url');
  console.warn('SESSION_SECRET is not set: using a random one for this run. Set it in Railway so sessions survive restarts.');
}

export async function createApp() {
  if (prod && process.env.SESSION_SECRET.length < 24) throw new Error('SESSION_SECRET must be 24+ characters in production.');
  await migrate();
  await ensureAdmins();
  await ensureDemo();
  await syncLaunch().catch((e) => console.error('Launch checklist not synced:', e.message));
  ensureHalfway().then(() => ensureHalfwayTrio()).then(() => ensureShowcase()).catch((e) => console.error('Halfway test trainees not created:', e.message));
  await applyDefaultVideos();
  await syncVideoGaps().then((m) => { if (m.length) console.log(`Courses without a video: ${m.map((x) => x.key).join(', ')}`); }).catch((e) => console.error('Video gaps not checked:', e.message));
  loadReleaseHistory().catch((e) => console.error('Release history:', e.message));
  await loadFieldItems(); await failInterrupted(); await loadContentEdits();
  if (process.env.AUTO_REVIEW !== 'off') { warmUp(); resumePending().catch((e) => console.error(e)); }

  const app = express();
  app.set('trust proxy', 1); // Railway terminates TLS in front of the app
  app.disable('x-powered-by');
  app.use(compression()); // text files (the KUDOG 3D bundle is ~550 KB, ~150 KB compressed)
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:'],
        mediaSrc: ["'self'", 'blob:'],
        frameSrc: ['https://kudolive.sharepoint.com', 'https://*.sharepoint.com', 'https://www.youtube-nocookie.com', 'https://player.vimeo.com'],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        formAction: ["'self'"],
      },
    },
    hsts: !devOrTest,
  }));
  // Explain-it recordings arrive as base64 audio; everything else stays small.
  const bigJson = express.json({ limit: '9mb' }), smallJson = express.json({ limit: '2.5mb' });
  const bundleJson = express.json({ limit: '12mb' }); // a Word file of release e-mails
  app.use((req, res, next) => (req.path === '/api/admin/releases/bundle' ? bundleJson : req.path.startsWith('/api/me/explain/') ? bigJson : smallJson)(req, res, next));

  const PgStore = connectPgSimple(session);
  app.use(session({
    store: new PgStore({ pool, createTableIfMissing: true, tableName: 'user_sessions' }),
    name: 'academy.sid',
    secret: process.env.SESSION_SECRET || 'local-dev-and-tests-only',
    resave: false,
    saveUninitialized: false,
    rolling: true,
    // Secure on every HTTPS request (Railway, behind its proxy), whatever NODE_ENV says; plain http stays for local work.
    cookie: { httpOnly: true, sameSite: 'lax', secure: devOrTest ? false : 'auto', maxAge: 1000 * 60 * 60 * 8 },
  }));
  app.use(loadUser);
  app.use(trackVisit);
  app.use('/api', csrfGuard);

  app.get('/healthz', async (_req, res) => { try { await q('SELECT 1'); res.json({ ok: true }); } catch { res.status(503).json({ ok: false }); } });

  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: Number(process.env.LOGIN_RATE_LIMIT) || 20, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again in a few minutes.' } });

  const publicUser = (u, admin = null) => ({ id: u.id, name: u.name, email: u.email, role: u.role, region: u.region, team: u.team, isTrainee: u.role === 'trainee' || !!u.is_trainee, mustChange: !!u.must_change_password, tourSeen: !!u.tour_seen_at, hints: u.hints || {}, track: u.track || 'client', stage: u.stage || null, actingAs: admin ? { adminName: admin.name } : null });

  app.post('/api/auth/login', loginLimiter, async (req, res, next) => {
    try {
      const r = await login(req, req.body?.email, req.body?.password);
      if (!r.ok) {
        await audit({ user: null }, 'login.fail', String(req.body?.email || '').slice(0, 120));
        if (r.closed) {
          await audit({ user: null }, 'login.closed', String(req.body?.email || '').slice(0, 120));
          const when = r.opensOn ? new Date(`${r.opensOn}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }) : null;
          return res.status(403).json({ code: 'CLOSED', opensOn: r.opensOn, error: when ? `Your KUDO Academy opens on ${when}. Your password will work from that day.` : 'Your KUDO Academy isn\'t open yet. Your admin will let you know when it is.' });
        }
        if (r.expired) return res.status(401).json({ code: 'EXPIRED', error: 'This one-time password has expired. Ask your KUDO Trainer for a new one.' });
        return res.status(401).json({ error: r.locked ? 'This account is temporarily locked. Try again in 15 minutes.' : 'Email or password is not right.' });
      }
      req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.userId = r.user.id;
        req.session.uc = new Date(r.user.created_at).getTime();
        req.session.save(async (err2) => {
          if (err2) return next(err2);
          await audit({ user: r.user }, 'login', r.user.email);
          res.json({ user: publicUser(r.user) });
        });
      });
    } catch (e) { next(e); }
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => { res.clearCookie('academy.sid'); res.json({ ok: true }); });
  });

  // The page says the person is still active (they move, type or scroll without calling the server).
  app.post('/api/auth/alive', (req, res) => {
    if (!req.user) return res.status(401).json({ error: 'Not signed in.' });
    res.json({ ok: true, idleMinutes: IDLE_MS / 60000 });
  });

  app.get('/api/auth/me', (req, res) => {
    if (!req.user) return res.status(401).json({ error: 'Not signed in.' });
    res.json({ user: { ...publicUser(req.user, req.realAdmin), practice: !req.realAdmin && req.user.role === 'admin' && !!req.session?.practice } });
  });

  // KUDOG's first-time tips: { key } marks one tip seen, { off: true } turns them all off ("I'll explore on my own"),
  // { reset: true } starts them over ("Show me around again").
  app.post('/api/auth/hints', async (req, res, next) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Not signed in.' });
      const b = req.body || {};
      if (b.reset) await q("UPDATE users SET hints='{}'::jsonb WHERE id=$1", [req.user.id]);
      else if (b.off) await q("UPDATE users SET hints = hints || jsonb_build_object('off', true) WHERE id=$1", [req.user.id]);
      else if (typeof b.key === 'string' && /^[a-z0-9-]{1,40}$/.test(b.key)) await q('UPDATE users SET hints = hints || jsonb_build_object($2::text, now()) WHERE id=$1', [req.user.id, b.key]);
      else return res.status(400).json({ error: 'Nothing to save.' });
      res.json({ hints: (await q('SELECT hints FROM users WHERE id=$1', [req.user.id])).rows[0]?.hints || {} });
    } catch (e) { next(e); }
  });

  // Guided tour (admins): shown once automatically (on first sign-in), then available from the menu. Done or skipped both count.
  app.post('/api/auth/tour-seen', async (req, res, next) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Not signed in.' });
      await q('UPDATE users SET tour_seen_at=COALESCE(tour_seen_at, now()) WHERE id=$1', [req.user.id]);
      res.json({ ok: true });
    } catch (e) { next(e); }
  });

  // Admins step into a test trainee to take the courses, then come back.
  app.post('/api/auth/act-as', async (req, res, next) => {
    try {
      if (!req.user || req.realAdmin || req.user.role !== 'admin' || req.user.must_change_password) return res.status(403).json({ error: 'Admin access only.' });
      const id = Number(req.body?.id);
      const d = await q('SELECT id,name FROM users WHERE id=$1 AND is_demo AND active', [id]);
      if (!d.rowCount) return res.status(404).json({ error: 'Not a test trainee.' });
      req.session.actAs = id;
      // Test accounts are never signed in to: opening one counts as its last sign-in, so the list shows it in use.
      await q('UPDATE users SET last_login_at=now() WHERE id=$1', [id]);
      await audit(req, 'act_as.start', d.rows[0].name);
      req.session.save((err) => (err ? next(err) : res.json({ ok: true })));
    } catch (e) { next(e); }
  });
  // Practice mode: the admin's own session switches to the fictional practice team, and back.
  app.post('/api/auth/practice', async (req, res, next) => {
    try {
      if (!req.user || req.realAdmin || req.user.role !== 'admin' || req.user.must_change_password) return res.status(403).json({ error: 'Admin access only.' });
      const on = req.body?.on === true;
      if (on) await ensurePracticeTeam();
      req.session.practice = on;
      await audit(req, on ? 'practice.start' : 'practice.stop', null);
      req.session.save((err) => (err ? next(err) : res.json({ ok: true, practice: on })));
    } catch (e) { next(e); }
  });
  app.post('/api/auth/act-as/stop', (req, res, next) => {
    if (!req.session?.actAs) return res.json({ ok: true });
    if (!req.realAdmin) { req.session.actAs = null; return res.json({ ok: true }); }
    const name = req.user?.name; req.session.actAs = null;
    audit({ user: req.realAdmin }, 'act_as.stop', name);
    req.session.save((err) => (err ? next(err) : res.json({ ok: true })));
  });

  app.post('/api/auth/change-password', async (req, res, next) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
      if (req.realAdmin) return res.status(400).json({ error: 'Go back to your admin account to change your password.' });
      const { current, next: np } = req.body || {};
      const r = await q('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
      if (!(await verify(String(current || ''), r.rows[0].password_hash))) return res.status(400).json({ error: 'Your current password is not right.' });
      const problem = checkNewPassword(np, req.user);
      if (problem) return res.status(400).json({ error: problem });
      if (await verify(String(np), r.rows[0].password_hash)) return res.status(400).json({ error: 'Choose a password that is different from the current one.' });
      await q('UPDATE users SET password_hash=$2, must_change_password=FALSE, temp_password_expires_at=NULL WHERE id=$1', [req.user.id, await hash(np)]);
      await audit(req, 'password.change', req.user.email);
      // Sign out other sessions of this user, keep this one.
      await q(`DELETE FROM user_sessions WHERE (sess->>'userId')::int = $1 AND sid <> $2`, [req.user.id, req.sessionID]).catch(() => {});
      res.json({ ok: true });
    } catch (e) { next(e); }
  });

  // Recordings and written answers sent for review: a few per course are normal, a burst is not. Per person (the
  // account, not the address), so a whole office behind one address is never blocked together.
  const explainLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: Number(process.env.EXPLAIN_RATE_LIMIT) || 15, standardHeaders: true, legacyHeaders: false,
    keyGenerator: (req) => `u${req.user?.id}`, skip: (req) => req.method !== 'POST' || !req.user, message: { error: 'That\'s a lot of answers in a short time. Wait a few minutes, then send it again.' } });
  app.use('/api/me/explain', requireAuth, explainLimiter);
  app.use('/api/me', requireAuth, meRouter);
  app.use('/api/me', requireAuth, meProgramme);
  app.use('/api/me', requireAuth, collectiblesRouter);
  app.use('/api/me', requireAuth, recapRouter);
  app.use('/api/me', requireAuth, whatsNewRouter);
  app.use('/api/me', requireAuth, meRecapsRouter);
  app.use('/api/me', requireAuth, mePhotoRouter);
  app.use('/api/me', requireAuth, coachRouter);
  app.use('/api/me', requireAuth, meActivity);
  // Practice mode (Practice mode): the admin's scope, and what may change there.
  app.use('/api/admin', requireAdmin, scopeMiddleware, practiceGuard);
  app.use('/api/admin', requireAdmin, adminRouter);
  app.use('/api/admin', requireAdmin, adminProgramme);
  app.use('/api/admin', requireAdmin, boardRouter);
  app.use('/api/admin', requireAdmin, sessionsRouter);
  app.use('/api/admin', requireAdmin, recordingsRouter);
  app.use('/api/admin', requireAdmin, reportsRouter);
  app.use('/api/admin', requireAdmin, monthlyRouter);
  app.use('/api/admin', requireAdmin, adminPhotosRouter);
  app.use('/api/admin', requireAdmin, backupRouter);
  app.use('/api/admin', requireAdmin, kpiRouter);
  app.use('/api/photos', requireAuth, photosRouter);
  app.use('/api/admin', requireAdmin, releasesRouter);
  app.use('/api/admin', requireAdmin, groupAdminRouter);
  app.use('/api/admin', requireAdmin, targetsRouter);
  app.use('/api/admin', requireAdmin, challengeAdminRouter);
  app.use('/api/admin', requireAdmin, exportsRouter);
  app.use('/api/admin', requireAdmin, digestRouter);
  app.use('/api/admin', requireAdmin, adminActivity);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

  // Browsers revalidate the app files on every visit (cheap 304s via ETag), so a new version shows up straight away.
  app.use(express.static(path.join(here, '..', 'public'), { index: 'index.html', etag: true, lastModified: true, setHeaders: (res, file) => { res.setHeader('Cache-Control', /\.(png|svg|ico)$/.test(file) ? 'public, max-age=86400' : 'no-cache'); } }));
  app.get('*', (_req, res) => res.sendFile(path.join(here, '..', 'public', 'index.html')));

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createApp().then((app) => { const srv = app.listen(port, () => { console.log(`KUDO Academy listening on ${port}`); checkCoachAI(); startDigestClock(); startBackupClock(); startPhotoSync(); startKpiClock(); }); srv.requestTimeout = 30 * 60 * 1000; /* large session recordings */ }).catch((e) => { console.error(e); process.exit(1); });
}
