import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scopeText } from './scope.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 10,
});

// Team-level queries read the test trainees instead of the real team while an admin is in practice mode (scope.js).
export const q = (text, params) => pool.query(scopeText(text), params);
/** Several writes that succeed or fail together, on one connection: fn receives a q-like function. */
export async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const out = await fn((text, params) => c.query(scopeText(text), params));
    await c.query('COMMIT');
    return out;
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

export async function migrate() {
  const sql = fs.readFileSync(path.join(here, 'schema.sql'), 'utf8');
  await pool.query(sql);
  await pool.query(`CREATE TABLE IF NOT EXISTS scenario_settings (
    key TEXT PRIMARY KEY, critical_steps INT NOT NULL DEFAULT 0
  )`);
}

export async function audit(req, action, target, detail) {
  try {
    const u = req?.user;
    await q('INSERT INTO audit_log (actor_id, actor_email, action, target, detail) VALUES ($1,$2,$3,$4,$5)',
      [u?.id ?? null, u?.email ?? null, action, target ?? null, detail ?? null]);
  } catch (e) { console.error('audit failed', e.message); }
}
