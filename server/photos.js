// Photos of the people in the Academy: from KUDO's BambooHR org chart (matched on the work email) or uploaded by an
// admin. Stored in the database, never in the repo. A trainee can hide theirs: then only they see it.
// BambooHR needs two Railway variables, added by a person: BAMBOO_SUBDOMAIN (the part before .bamboohr.com) and
// BAMBOO_API_KEY (an API key of a BambooHR user who can see the directory and photos).
import { Router } from 'express';
import { q, audit } from './db.js';

const MAX = 4 * 1024 * 1024;
const bambooOn = () => !!(process.env.BAMBOO_SUBDOMAIN && process.env.BAMBOO_API_KEY);
const bambooUrl = (p) => `https://api.bamboohr.com/api/gateway.php/${encodeURIComponent(process.env.BAMBOO_SUBDOMAIN)}/v1${p}`;
const bambooHeaders = () => ({ Authorization: `Basic ${Buffer.from(`${process.env.BAMBOO_API_KEY}:x`).toString('base64')}`, Accept: 'application/json' });

/** Square, 320 px, JPEG: small, sharp enough for every avatar in the app. */
async function normalize(buf) {
  const sharp = (await import('sharp')).default;
  return sharp(buf, { failOn: 'error', limitInputPixels: 40e6 }).rotate().resize(320, 320, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

async function readBody(req) {
  const parts = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > MAX) throw Object.assign(new Error('The photo is too large (4 MB at most).'), { status: 413 }); parts.push(c); }
  return Buffer.concat(parts);
}

// ------------------------------------------------------------------ everyone signed in
export const photosRouter = Router(); // mounted at /api/photos
export const mePhotoRouter = Router(); // mounted at /api/me
// A test account that stands for a real colleague shows that colleague's real photo, from BambooHR: the showcase
// accounts (name-test@) and each tester's own test trainee (demo.name@). Same face, so the demo looks like the real
// thing. Only when their photo isn't hidden; fictional test trainees (demo.halfway...) keep their initials.
// One colleague per test account: when two accounts share the name (kudo.ai and kudoway.com), the one with a photo wins.
const TEST_FACES = `SELECT DISTINCT ON (t.id) t.id AS tid, r.id AS rid FROM users t JOIN users r ON r.active AND NOT r.is_demo
  AND split_part(lower(r.email),'@',1) = regexp_replace(regexp_replace(split_part(lower(t.email),'@',1), '-test$', ''), '^demo\\.', '')
  LEFT JOIN user_photos ph ON ph.user_id = r.id
  WHERE t.is_demo AND (split_part(lower(t.email),'@',1) LIKE '%-test' OR split_part(lower(t.email),'@',1) LIKE 'demo.%')
  ORDER BY t.id, (ph.user_id IS NOT NULL) DESC, r.id`;
// Which people have a photo you may see, with a version for the cache: one call when the app opens.
photosRouter.get('/', async (req, res, next) => {
  try {
    // Someone who left (deactivated) no longer shows a face to the team; admins still see it.
    const r = await q('SELECT p.user_id, extract(epoch from p.updated_at)::bigint AS v FROM user_photos p JOIN users u ON u.id=p.user_id WHERE u.id=$1 OR (NOT u.photo_hidden AND (u.active OR $2))', [req.user.id, req.user.role === 'admin']);
    const map = Object.fromEntries(r.rows.map((x) => [x.user_id, Number(x.v)]));
    for (const a of (await q(TEST_FACES)).rows) if (map[a.rid] && !map[a.tid]) map[a.tid] = map[a.rid];
    res.json({ photos: map });
  } catch (e) { next(e); }
});
photosRouter.get('/:id', async (req, res, next) => {
  try {
    let id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(404).end();
    // A test account without its own photo shows its colleague's (looked up only for test accounts).
    if (!(await q('SELECT 1 FROM user_photos WHERE user_id=$1', [id])).rowCount && (await q('SELECT 1 FROM users WHERE id=$1 AND is_demo', [id])).rowCount) {
      const a = (await q(`SELECT rid FROM (${TEST_FACES}) f WHERE tid=$1`, [id])).rows[0];
      if (a) id = a.rid;
    }
    const r = (await q('SELECT p.data,p.mime,p.updated_at,u.photo_hidden,u.active FROM user_photos p JOIN users u ON u.id=p.user_id WHERE p.user_id=$1', [id])).rows[0];
    if (!r || (id !== req.user.id && (r.photo_hidden || (!r.active && req.user.role !== 'admin')))) return res.status(404).end();
    res.setHeader('Content-Type', r.mime);
    res.setHeader('Cache-Control', 'private, max-age=604800'); // the address carries the version, so a new photo is a new address
    res.end(r.data);
  } catch (e) { next(e); }
});
// The trainee's own choice: hide my photo from everyone else.
mePhotoRouter.get('/photo', async (req, res, next) => {
  try {
    const r = (await q('SELECT u.photo_hidden, p.user_id IS NOT NULL AS has FROM users u LEFT JOIN user_photos p ON p.user_id=u.id WHERE u.id=$1', [req.user.id])).rows[0];
    res.json({ hidden: !!r?.photo_hidden, hasPhoto: !!r?.has });
  } catch (e) { next(e); }
});
mePhotoRouter.put('/photo-hidden', async (req, res, next) => {
  try {
    await q('UPDATE users SET photo_hidden=$2 WHERE id=$1', [req.user.id, req.body?.hidden === true]);
    await audit(req, req.body?.hidden === true ? 'photo.hide' : 'photo.show', String(req.user.id), '');
    res.json({ ok: true, hidden: req.body?.hidden === true });
  } catch (e) { next(e); }
});

// ------------------------------------------------------------------ admins
export const adminPhotosRouter = Router();
adminPhotosRouter.get('/photos/status', async (_req, res, next) => {
  try {
    const r = (await q("SELECT count(*) FILTER (WHERE source='bamboo')::int AS from_bamboo, count(*) FILTER (WHERE source='upload')::int AS uploaded, max(updated_at) FILTER (WHERE source='bamboo') AS last_sync FROM user_photos")).rows[0];
    const people = Number((await q('SELECT count(*) FROM users WHERE active')).rows[0].count);
    res.json({ ...r, connected: bambooOn(), people });
  } catch (e) { next(e); }
});

adminPhotosRouter.put('/users/:id/photo', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!(await q('SELECT 1 FROM users WHERE id=$1', [id])).rowCount) return res.status(404).json({ error: 'Not found.' });
    let img;
    try { img = await normalize(await readBody(req)); } catch (e) { return res.status(e.status || 400).json({ error: e.status ? e.message : 'That file isn\'t a photo we can read. Use a JPEG, PNG or WebP.' }); }
    await q("INSERT INTO user_photos (user_id,data,mime,source,updated_at) VALUES ($1,$2,'image/jpeg','upload',now()) ON CONFLICT (user_id) DO UPDATE SET data=EXCLUDED.data, mime=EXCLUDED.mime, source='upload', bamboo_id=NULL, updated_at=now()", [id, img]);
    await audit(req, 'photo.upload', String(id), `${img.length} bytes`);
    res.json({ ok: true });
  } catch (e) { next(e); }
});
adminPhotosRouter.delete('/users/:id/photo', async (req, res, next) => {
  try {
    const r = await q('DELETE FROM user_photos WHERE user_id=$1', [Number(req.params.id)]);
    await audit(req, 'photo.remove', String(req.params.id), '');
    res.json({ ok: true, removed: r.rowCount });
  } catch (e) { next(e); }
});

/** Bring the org chart photos in. A photo an admin uploaded by hand is kept unless replace is asked. */
export async function syncBamboo({ replaceUploads = false } = {}) {
  if (!bambooOn()) throw Object.assign(new Error('BambooHR isn\'t connected yet: a person adds BAMBOO_SUBDOMAIN and BAMBOO_API_KEY in Railway.'), { status: 400 });
  const dir = await fetch(bambooUrl('/employees/directory'), { headers: bambooHeaders(), signal: AbortSignal.timeout(30000) });
  if (!dir.ok) throw Object.assign(new Error(dir.status === 401 || dir.status === 403 ? 'BambooHR refused the API key: check BAMBOO_API_KEY and that its user can see the directory.' : `BambooHR answered ${dir.status}.`), { status: 502 });
  const staff = ((await dir.json()).employees || []).filter((e) => e.workEmail);
  const users = (await q('SELECT u.id, lower(u.email) AS email, p.source, p.bamboo_id FROM users u LEFT JOIN user_photos p ON p.user_id=u.id WHERE u.active')).rows;
  const byEmail = new Map(users.map((u) => [u.email, u]));
  const out = { matched: 0, updated: 0, noPhoto: 0, keptUploads: 0, failed: 0, notInBamboo: 0 };
  const seen = new Set();
  for (const e of staff) {
    const u = byEmail.get(String(e.workEmail).toLowerCase()); if (!u) continue;
    out.matched++; seen.add(u.id);
    if (e.photoUploaded === false) { out.noPhoto++; continue; }
    if (u.source === 'upload' && !replaceUploads) { out.keptUploads++; continue; }
    try {
      const r = await fetch(bambooUrl(`/employees/${encodeURIComponent(e.id)}/photo/large`), { headers: { Authorization: bambooHeaders().Authorization }, signal: AbortSignal.timeout(20000) });
      if (r.status === 404) { out.noPhoto++; continue; }
      if (!r.ok) { out.failed++; continue; }
      const img = await normalize(Buffer.from(await r.arrayBuffer()));
      await q("INSERT INTO user_photos (user_id,data,mime,source,bamboo_id,updated_at) VALUES ($1,$2,'image/jpeg','bamboo',$3,now()) ON CONFLICT (user_id) DO UPDATE SET data=EXCLUDED.data, mime=EXCLUDED.mime, source='bamboo', bamboo_id=EXCLUDED.bamboo_id, updated_at=now()", [u.id, img, String(e.id)]);
      out.updated++;
    } catch { out.failed++; }
  }
  out.notInBamboo = users.filter((u) => !seen.has(u.id)).length;
  return out;
}
adminPhotosRouter.post('/photos/sync', async (req, res, next) => {
  try {
    let out;
    try { out = await syncBamboo({ replaceUploads: req.body?.replaceUploads === true }); }
    catch (e) { if (e.status) return res.status(e.status).json({ error: e.message }); throw e; }
    await audit(req, 'photo.sync', 'bamboo', JSON.stringify(out));
    res.json(out);
  } catch (e) { next(e); }
});

/** Every Monday night, when BambooHR is connected: new hires get their photo without anyone thinking of it. */
export function startPhotoSync() {
  if (process.env.NODE_ENV === 'test') return;
  setInterval(() => {
    const d = new Date();
    if (bambooOn() && d.getUTCDay() === 1 && d.getUTCHours() === 3) syncBamboo().then((o) => console.log(`BambooHR photos: ${o.updated} updated, ${o.matched} matched`)).catch((e) => console.error(`BambooHR photos: ${e.message}`));
  }, 60 * 60 * 1000).unref();
}
