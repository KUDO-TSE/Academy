#!/usr/bin/env node
// Restore a KUDO Academy backup (a .json.gz downloaded from Users & access, Backups). Run by a person, never by the app.
//   DATABASE_URL=postgres://… node scripts/restore-backup.mjs kudo-academy-backup-….json.gz          (shows what it would do)
//   DATABASE_URL=postgres://… node scripts/restore-backup.mjs kudo-academy-backup-….json.gz --yes    (replaces the data)
// Every table in the file is emptied and refilled in one transaction: if anything fails, nothing changes.
// Tables not in the file (backups, sign-in sessions) are left alone. Start the app once first so the schema is current.
import fs from 'node:fs';
import zlib from 'node:zlib';
import pg from 'pg';

const [file, flag] = process.argv.slice(2);
if (!file || !process.env.DATABASE_URL) { console.error('Usage: DATABASE_URL=… node scripts/restore-backup.mjs <backup.json.gz> [--yes]'); process.exit(1); }
const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'));
if (data.format !== 'kudo-academy-backup') { console.error('This file is not a KUDO Academy backup.'); process.exit(1); }
const tables = Object.keys(data.tables);
console.log(`Backup taken ${data.taken_at}: ${tables.length} tables, ${tables.reduce((n, t) => n + data.tables[t].length, 0)} rows.`);
if (flag !== '--yes') { for (const t of tables) console.log(`  ${t}: ${data.tables[t].length}`); console.log('Nothing changed. Add --yes to replace the data with this backup.'); process.exit(0); }

const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: /sslmode=require|railway|rlwy/.test(process.env.DATABASE_URL) ? { rejectUnauthorized: false } : undefined });
await client.connect();
const ident = (s) => `"${String(s).replace(/"/g, '""')}"`;
try {
  await client.query('BEGIN');
  // Foreign keys are checked by Postgres row by row; while refilling, rows arrive in any order, so they wait.
  await client.query("SET LOCAL session_replication_role = 'replica'");
  const existing = new Set((await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'")).rows.map((r) => r.table_name));
  const todo = tables.filter((t) => existing.has(t));
  for (const t of tables.filter((x) => !existing.has(x))) console.log(`  skipped ${t}: not in this database`);
  if (todo.length) await client.query(`TRUNCATE ${todo.map(ident).join(', ')} RESTART IDENTITY CASCADE`);
  for (const t of todo) {
    const rows = data.tables[t]; if (!rows.length) continue;
    const cols = (await client.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=$1", [t])).rows;
    const have = new Set(Object.keys(rows[0]));
    const use = cols.filter((c) => have.has(c.column_name));
    // Bytes were written as base64: Postgres reads them back as \x hex.
    const fixed = rows.map((r) => { const o = { ...r }; for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object' && o[k].$b64 !== undefined) o[k] = `\\x${Buffer.from(o[k].$b64, 'base64').toString('hex')}`; return o; });
    for (let i = 0; i < fixed.length; i += 500) {
      const list = use.map((c) => ident(c.column_name)).join(', ');
      await client.query(`INSERT INTO ${ident(t)} (${list}) SELECT ${list} FROM jsonb_populate_recordset(NULL::${ident(t)}, $1::jsonb)`, [JSON.stringify(fixed.slice(i, i + 500))]);
    }
    console.log(`  ${t}: ${rows.length}`);
  }
  // Counters (SERIAL ids) continue after the highest restored id.
  const seqs = (await client.query("SELECT table_name, column_name, pg_get_serial_sequence(quote_ident(table_name), column_name) AS seq FROM information_schema.columns WHERE table_schema='public' AND column_default LIKE 'nextval%'")).rows;
  for (const s of seqs) if (s.seq && todo.includes(s.table_name)) await client.query(`SELECT setval($1, COALESCE((SELECT max(${ident(s.column_name)}) FROM ${ident(s.table_name)}), 0) + 1, false)`, [s.seq]);
  // Everyone signs in again: a session from before the restore could otherwise point at an id that now belongs to
  // someone else. (Sessions are also bound to the account's creation time, as a second guard.)
  if (existing.has('user_sessions')) await client.query('DELETE FROM user_sessions');
  await client.query('COMMIT');
  console.log('Restored. Restart the app so it reloads everything.');
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  console.error(`Nothing changed: ${e.message}`);
  process.exitCode = 1;
} finally { await client.end(); }
