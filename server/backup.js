// Backups without a Railway plan upgrade: every night the app takes a consistent snapshot of every table, compresses it
// and keeps it in the database (14 nightly + one a week for 8 weeks + the last 10 taken by hand). That protects against
// mistakes (a bad delete, a bad import). Against losing the database itself, admins download a snapshot and keep it
// outside Railway (KUDO's SharePoint): Today reminds them every week. Restoring is done by a person, with
// scripts/restore-backup.mjs, never from the app.
import { Router } from 'express';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { pool, q, audit } from './db.js';

const gzip = promisify(zlib.gzip);
// Not backed up: the backups themselves, and sign-in sessions (people simply sign in again).
const SKIP = new Set(['backups', 'user_sessions']);
const KEEP = { nightly: 14, weekly: 8, manual: 10 };

/** Bytes (photos) as base64, so the file is plain JSON. */
const enc = (row) => { for (const k of Object.keys(row)) if (Buffer.isBuffer(row[k])) row[k] = { $b64: row[k].toString('base64') }; return row; };

/** One consistent snapshot: every table read in the same transaction, so they all show the same moment. */
export async function snapshot() {
  const c = await pool.connect();
  try {
    await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const tables = (await c.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name")).rows.map((r) => r.table_name).filter((t) => !SKIP.has(t));
    const out = { format: 'kudo-academy-backup', version: 1, taken_at: new Date().toISOString(), tables: {} };
    const counts = {};
    for (const t of tables) {
      const rows = (await c.query(`SELECT * FROM "${t.replace(/"/g, '""')}"`)).rows.map(enc);
      out.tables[t] = rows; counts[t] = rows.length;
    }
    await c.query('COMMIT');
    return { buf: await gzip(Buffer.from(JSON.stringify(out)), { level: 9 }), counts };
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

export async function takeBackup(kind = 'nightly', userId = null) {
  const { buf, counts } = await snapshot();
  const r = await q('INSERT INTO backups (kind,bytes,tables,data,created_by) VALUES ($1,$2,$3,$4,$5) RETURNING id,created_at', [kind, buf.length, JSON.stringify(counts), buf, userId]);
  await prune();
  return { id: r.rows[0].id, created_at: r.rows[0].created_at, bytes: buf.length, rows: Object.values(counts).reduce((a, b) => a + b, 0) };
}

/** Keep the last 14 nightly, the newest of each of the last 8 weeks, and the last 10 manual ones. */
async function prune() {
  const all = (await q('SELECT id,kind,created_at FROM backups ORDER BY created_at DESC')).rows;
  const keep = new Set();
  all.filter((b) => b.kind === 'manual').slice(0, KEEP.manual).forEach((b) => keep.add(b.id));
  const nightly = all.filter((b) => b.kind === 'nightly');
  nightly.slice(0, KEEP.nightly).forEach((b) => keep.add(b.id));
  const weeks = new Map();
  for (const b of nightly) { const w = Math.floor(new Date(b.created_at).getTime() / (7 * 864e5)); if (!weeks.has(w)) weeks.set(w, b.id); }
  [...weeks.values()].slice(0, KEEP.weekly).forEach((id) => keep.add(id));
  const drop = all.filter((b) => !keep.has(b.id)).map((b) => b.id);
  if (drop.length) await q('DELETE FROM backups WHERE id = ANY($1)', [drop]);
}

/** Every night around 02:00 UTC, or at start-up when the last one is more than a day old. */
export function startBackupClock() {
  if (process.env.NODE_ENV === 'test' || process.env.BACKUPS === 'off') return;
  const tick = async () => {
    try {
      const last = (await q("SELECT max(created_at) AS at FROM backups WHERE kind='nightly'")).rows[0].at;
      const age = last ? Date.now() - new Date(last).getTime() : Infinity;
      if (age > 26 * 3600e3 || (new Date().getUTCHours() === 2 && age > 20 * 3600e3)) {
        const b = await takeBackup('nightly');
        console.log(`Backup ${b.id}: ${b.rows} rows, ${Math.round(b.bytes / 1024)} KB`);
      }
    } catch (e) { console.error(`Backup failed: ${e.message}`); }
  };
  setTimeout(tick, 60 * 1000).unref();
  setInterval(tick, 30 * 60 * 1000).unref();
}

// ------------------------------------------------------------------ admin routes
export const backupRouter = Router();
backupRouter.get('/backups', async (_req, res, next) => {
  try {
    const r = await q('SELECT b.id,b.kind,b.created_at,b.bytes,b.tables,b.downloaded_at,u.name AS downloaded_by FROM backups b LEFT JOIN users u ON u.id=b.downloaded_by ORDER BY b.created_at DESC');
    const lastDownload = (await q('SELECT max(downloaded_at) AS at FROM backups')).rows[0].at;
    res.json({ backups: r.rows.map((b) => ({ ...b, rows: Object.values(b.tables || {}).reduce((x, y) => x + y, 0), tables: Object.keys(b.tables || {}).length })), lastDownload, on: process.env.BACKUPS !== 'off' });
  } catch (e) { next(e); }
});
backupRouter.post('/backups', async (req, res, next) => {
  try {
    const b = await takeBackup('manual', req.user.id);
    await audit(req, 'backup.take', String(b.id), `${b.rows} rows`);
    res.json(b);
  } catch (e) { next(e); }
});
backupRouter.get('/backups/:id/download', async (req, res, next) => {
  try {
    const b = (await q('SELECT id,created_at,data FROM backups WHERE id=$1', [Number(req.params.id)])).rows[0];
    if (!b) return res.status(404).json({ error: 'Not found.' });
    await q('UPDATE backups SET downloaded_at=now(), downloaded_by=$2 WHERE id=$1', [b.id, req.user.id]);
    await audit(req, 'backup.download', String(b.id), '');
    const name = `kudo-academy-backup-${new Date(b.created_at).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json.gz`;
    res.setHeader('Content-Type', 'application/gzip');
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.end(b.data);
  } catch (e) { next(e); }
});
