import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { q, audit } from './db.js';

const ROUNDS = 12;
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', ROUNDS);
export const hash = (pw) => bcrypt.hash(pw, ROUNDS);
export const verify = (pw, h) => bcrypt.compare(pw, h);

export function initialPassword() {
  const pw = process.env.INITIAL_PASSWORD;
  if (!pw) throw new Error('INITIAL_PASSWORD is not set');
  return pw;
}

// A one-time password: readable (no 0/O, 1/l), with letters and digits, given once to the admin who creates or resets
// the account and valid 7 days. Admin accounts and resets never get the generic password, which every trainee knows.
export const ONE_TIME_DAYS = 7;
export function oneTimePassword() {
  const A = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ', D = '23456789', all = A + D;
  const pick = (set) => set[crypto.randomInt(set.length)];
  const chars = [pick(A), pick(D), ...Array.from({ length: 10 }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  const s = chars.join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}
/** A password nobody knows (test accounts, admins waiting for a reset): the account opens only through act-as or a reset. */
export const unusableHash = () => hash(crypto.randomBytes(32).toString('base64url'));
/** Give an account a one-time password: it must be changed at first sign-in, expires in 7 days, and ends its sessions. */
export async function setOneTimePassword(id) {
  const pw = oneTimePassword();
  const r = await q(`UPDATE users SET password_hash=$2, must_change_password=TRUE, failed_logins=0, locked_until=NULL,
                     temp_password_expires_at=now()+($3||' days')::interval WHERE id=$1 RETURNING id`, [id, await hash(pw), String(ONE_TIME_DAYS)]);
  if (!r.rowCount) return null;
  await q("DELETE FROM user_sessions WHERE (sess->>'userId')::int = $1", [id]).catch(() => {});
  return pw;
}

// Password policy for the password a user chooses.
export function checkNewPassword(pw, user) {
  if (typeof pw !== 'string' || pw.length < 10) return 'Use at least 10 characters.';
  if (pw.length > 200) return 'That password is too long.';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Use at least one letter and one number.';
  const local = String(user?.email || '').split('@')[0].toLowerCase();
  if (local.length >= 3 && pw.toLowerCase().includes(local)) return 'Do not include your email name in your password.';
  if (process.env.INITIAL_PASSWORD && pw === process.env.INITIAL_PASSWORD) return 'Choose a password that is different from the generic one.';
  return null;
}

// Create the admin accounts listed in ADMIN_EMAILS if they do not exist yet. Never touches existing admins.
// The generic password is used only to start a brand-new Academy (no admin has chosen a password yet). After that, a
// new ADMIN_EMAILS admin gets a password nobody knows: another admin uses Reset password to give them a one-time one.
export async function ensureAdmins() {
  const emails = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!emails.length) return;
  const started = (await q("SELECT 1 FROM users WHERE role='admin' AND active AND NOT must_change_password LIMIT 1")).rowCount > 0;
  let h;
  if (started) h = await unusableHash();
  else { let pw; try { pw = initialPassword(); } catch { console.warn('INITIAL_PASSWORD not set: admin accounts were not created.'); return; } h = await hash(pw); }
  for (const email of emails) {
    const name = email.split('@')[0].replace(/^./, (c) => c.toUpperCase());
    const r = await q(
      `INSERT INTO users (email, name, role, team, weight, password_hash, must_change_password)
       VALUES ($1,$2,'admin','Admin',0,$3,TRUE) ON CONFLICT (lower(email)) DO NOTHING RETURNING id`,
      [email, name, h]);
    if (r.rowCount) console.log('Created admin account', email, started ? '(another admin gives them a one-time password with Reset password)' : '');
    else {
      // Already exists (for example loaded from the roster as a trainee): make them an admin who also keeps their own
      // trainee data. A test account is never promoted. If they are still on the generic password, it stops working:
      // an admin with that password would be open to every trainee, so another admin gives them a one-time password.
      const p = await q(`UPDATE users SET role='admin', is_trainee=TRUE WHERE lower(email)=$1 AND role='trainee' AND NOT role_locked AND NOT is_demo RETURNING id, must_change_password`, [email]);
      if (p.rowCount) {
        if (p.rows[0].must_change_password && started) await q('UPDATE users SET password_hash=$2, temp_password_expires_at=NULL WHERE id=$1', [p.rows[0].id, await unusableHash()]);
        console.log('Promoted to admin (keeps own trainee data)', email);
      }
    }
  }
}

// Signed out after 30 minutes without activity (IDLE_TIMEOUT_MIN to change it). Every request the person makes
// counts as activity; requests the page sends on its own (a live standing refreshing) carry X-Background: 1 and do not.
export const IDLE_MS = Math.max(1, Number(process.env.IDLE_TIMEOUT_MIN) || 30) * 60 * 1000;
export async function loadUser(req, res, next) {
  req.user = null;
  const s = req.session;
  if (s?.userId) {
    const now = Date.now();
    if (s.lastActive && now - s.lastActive > IDLE_MS) {
      s.userId = null; s.actAs = null; s.lastActive = null;
      if (req.path.startsWith('/api/') && !req.path.startsWith('/api/auth/login')) return res.status(401).json({ error: 'You were signed out after 30 minutes without activity.', code: 'idle' });
    } else if (req.get('x-background') !== '1' || !s.lastActive) s.lastActive = now;
  }
  const id = s?.userId;
  if (!id) return next();
  try {
    const r = await q('SELECT id,email,name,role,region,team,is_trainee,is_demo,must_change_password,active,tour_seen_at,hints,track,stage,access_locked,opens_on,created_at FROM users WHERE id=$1', [id]);
    const u = r.rows[0];
    // A session belongs to one account: the account's creation time is kept at sign-in and must still match, so a
    // session can never pass to another account that later gets the same id (after a backup restore, say).
    const same = u && (s.uc == null || new Date(u.created_at).getTime() === s.uc);
    // A lock applied while someone is signed in ends their session at the next request.
    if (u && same && u.active && !isClosed(u)) req.user = u; else { req.session.userId = null; req.session.actAs = null; }
    // An admin can step into a test trainee to take the courses. The session stays the admin's; while acting, the
    // request runs as the test trainee only (no admin rights), and only ever for accounts flagged as test trainees.
    const actAs = req.session?.actAs;
    if (req.user && actAs) {
      const d = (await q('SELECT id,email,name,role,region,team,is_trainee,is_demo,must_change_password,active,tour_seen_at,hints,track,stage FROM users WHERE id=$1 AND is_demo AND active', [actAs])).rows[0];
      if (d && req.user.role === 'admin' && !req.user.must_change_password) { req.realAdmin = req.user; req.user = { ...d, must_change_password: false }; }
      else req.session.actAs = null;
    }
  } catch (e) { return next(e); }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
  if (req.user.must_change_password) return res.status(403).json({ error: 'Please set a new password first.', code: 'MUST_CHANGE' });
  next();
}
export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
  if (req.user.must_change_password) return res.status(403).json({ error: 'Please set a new password first.', code: 'MUST_CHANGE' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access only.' });
  next();
}

// CSRF defence for a same-origin JSON app: state-changing requests must carry a custom header and a matching Origin.
export function csrfGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-requested-with') !== 'academy') return res.status(403).json({ error: 'Blocked request.' });
  const origin = req.get('origin');
  if (origin) {
    try { if (new URL(origin).host !== req.get('host')) return res.status(403).json({ error: 'Blocked request.' }); }
    catch { return res.status(403).json({ error: 'Blocked request.' }); }
  }
  next();
}

// Today's date in Paris, and a DATE column as YYYY-MM-DD (pg returns it as a local-midnight Date).
export const parisToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const dayKey = (d) => (d instanceof Date ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : String(d).slice(0, 10));
/** Locked now: locked, and no opening date reached yet. */
export const isClosed = (u) => !!u?.access_locked && u.role !== 'admin' && !(u.opens_on && dayKey(u.opens_on) <= parisToday());

const MAX_FAILS = 5;
const LOCK_MIN = 15;
export async function login(req, email, password) {
  const r = await q('SELECT * FROM users WHERE lower(email)=lower($1)', [String(email || '').trim()]);
  const u = r.rows[0];
  // Same work and same message whether or not the account exists.
  if (!u || !u.active) { await verify(String(password || ''), DUMMY_HASH).catch(() => {}); return { ok: false }; }
  if (u.locked_until && new Date(u.locked_until) > new Date()) return { ok: false, locked: true };
  const ok = await verify(String(password || ''), u.password_hash);
  // A one-time password that was never used stops working after 7 days.
  if (ok && u.must_change_password && u.temp_password_expires_at && new Date(u.temp_password_expires_at) < new Date()) return { ok: false, expired: true };
  if (!ok) {
    const fails = u.failed_logins + 1;
    if (fails >= MAX_FAILS) {
      await q('UPDATE users SET failed_logins=0, locked_until=now()+($2||\' minutes\')::interval WHERE id=$1', [u.id, String(LOCK_MIN)]);
    } else {
      await q('UPDATE users SET failed_logins=$2 WHERE id=$1', [u.id, fails]);
    }
    return { ok: false };
  }
  // Access lock: the right password still doesn't open a locked account, until its opening date.
  if (u.access_locked && u.role !== 'admin') {
    if (!(u.opens_on && dayKey(u.opens_on) <= parisToday())) {
      await q('UPDATE users SET failed_logins=0 WHERE id=$1', [u.id]);
      return { ok: false, closed: true, opensOn: u.opens_on ? dayKey(u.opens_on) : null };
    }
    await q('UPDATE users SET access_locked=false, opens_on=NULL WHERE id=$1', [u.id]);
  }
  await q('UPDATE users SET failed_logins=0, locked_until=NULL, last_login_at=now() WHERE id=$1', [u.id]);
  return { ok: true, user: u };
}
export { audit };
