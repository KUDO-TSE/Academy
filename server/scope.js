// Practice mode ("Try as an Admin"): an admin switches their own session to a fictional team. While it is on, every
// admin page reads the test trainees instead of the real ones, the same pages, the same database. Changes are allowed
// only on test trainees (plans, notes, reviews, sign-offs, their team targets, kept apart); courses, content, people,
// imports and Program settings are read-only. The real team never sees anything done in practice.
import { AsyncLocalStorage } from 'node:async_hooks';
import { q } from './db.js';

const store = new AsyncLocalStorage();
/** True while the current request comes from an admin in practice mode. */
export const practice = () => !!store.getStore()?.practice;
/** Whether a person belongs to the team the admin is looking at: the test trainees in practice, the real ones otherwise. */
export const inScope = (isDemo) => (practice() ? !!isDemo : !isDemo);
/** SQL: real people only, or test trainees only in practice. "NOT is_demo" in a query is read through this. */
export const scopeSql = (col = 'is_demo') => (practice() ? col : `NOT ${col}`);

/** Express middleware for /api/admin: runs the request inside the admin's scope. */
export function scopeMiddleware(req, _res, next) {
  const on = !!req.session?.practice && !req.realAdmin && req.user?.role === 'admin';
  req.practice = on;
  store.run({ practice: on }, next);
}

/** Rewrites team-level SQL for practice mode: "NOT is_demo" (and "NOT u.is_demo") reads the test trainees instead. */
export function scopeText(text) {
  if (!practice() || typeof text !== 'string') return text;
  return text.replace(/\bNOT\s+((?:\w+\.)?is_demo)\b/g, '$1');
}

// What an admin may change in practice mode: actions on a test trainee, the practice team, and the practice copy of
// team targets. Everything else is read-only there.
const PERSON_ROUTES = [/^\/trainees\/(\d+)(\/|$)/];
const OWNED = [
  [/^\/notes\/(\d+)$/, 'SELECT user_id FROM notes WHERE id=$1'],
  [/^\/inputs\/(\d+)$/, 'SELECT user_id FROM inputs WHERE id=$1'],
  [/^\/submissions\/(\d+)\/review(\/preview)?$/, 'SELECT user_id FROM submissions WHERE id=$1'],
  [/^\/trainer-messages\/(\d+)\/reply$/, 'SELECT user_id FROM trainer_messages WHERE id=$1'],
];
const FREE = [/^\/programme\/approve-all$/, /^\/programme\/rebuild-waiting$/, /^\/group-targets\//, /^\/demo(\/|$)/, /^\/practice\//, /^\/inputs\/suggest$/, /^\/board\/tasks$/, /^\/board\/group-done$/];
const isDemoUser = async (id) => !!id && (await q('SELECT 1 FROM users WHERE id=$1 AND is_demo', [Number(id)])).rowCount > 0;

export async function practiceGuard(req, res, next) {
  if (!req.practice || req.method === 'GET' || req.method === 'HEAD') return next();
  const p = req.path;
  try {
    if (FREE.some((re) => re.test(p))) return next();
    for (const re of PERSON_ROUTES) { const m = p.match(re); if (m) return (await isDemoUser(m[1])) ? next() : deny(res); }
    for (const [re, sql] of OWNED) { const m = p.match(re); if (m) { const r = await q(sql, [Number(m[1])]); return (await isDemoUser(r.rows[0]?.user_id)) ? next() : deny(res); } }
    return deny(res);
  } catch (e) { return next(e); }
}
const deny = (res) => res.status(403).json({ code: 'PRACTICE', error: 'Practice mode: this is read-only here. Leave practice mode to change it.' });
