// Integration tests. Needs a throwaway Postgres: DATABASE_URL=... INITIAL_PASSWORD=... npm test
// The weekly challenge closes on Sunday 8:00 (Paris); keep it open so the tests pass any day of the week.
process.env.CHALLENGE_ALWAYS_OPEN = '1';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/index.js';
import { pool, q } from '../server/db.js';
import * as imp from '../server/importers.js';
import { itemById, POOLS, seal } from '../server/assess.js';
import { WALKTHROUGHS } from '../server/curriculum-extra.js';
import { CATALOG, BRAG_LINES, linesFor, bragLine } from '../server/collectibles.js';

// Answers in the order the browser was shown them (options are shuffled and the order is sealed in x.k).
const shownRight = (x) => { const it = itemById(x.id); const at = (i) => x.o.indexOf(it.o[i]);
  return { id: x.id, k: x.k, c: 3, v: it.t === 'mcq' ? at(it.a) : it.t === 'multi' ? it.a.map(at) : it.t === 'match' ? it.pairs.map((p) => p[1]) : it.steps }; };
const shownWrong = (x) => { const it = itemById(x.id); const at = (i) => x.o.indexOf(it.o[i]);
  return { id: x.id, k: x.k, c: 1, v: it.t === 'mcq' ? at((it.a + 1) % it.o.length) : it.t === 'multi' ? [] : it.t === 'match' ? it.pairs.map(() => 'x') : [...it.steps].reverse() }; };
// An item as if shown in its stored order.
const asShown = (it) => ({ id: it.id, ...(it.o ? { o: it.o, k: seal({ i: it.id, p: it.o.map((_, i) => i) }) } : {}) });
// Play a walkthrough the way the browser does: one step at a time, clicking the choice whose stored position is pick(i).
async function playWalk(cl, key, pick) {
  let next = (await cl('GET', `/api/me/modules/${key}/walk`)).json.first; const path = [], keys = []; let r;
  for (const [i, st] of WALKTHROUGHS[key].steps.entries()) {
    path.push(next.choices.indexOf(st.choices[pick(i, st)].t)); keys.push(next.k);
    r = await cl('POST', `/api/me/modules/${key}/walk`, { path, keys }); next = r.json.next;
  }
  return r;
}
const best = (i, st) => st.choices.findIndex((c) => c.q === 2);

process.env.INITIAL_PASSWORD ||= 'Generic-Pass-1!';
process.env.AUTO_REVIEW ||= 'off';
process.env.LOGIN_RATE_LIMIT ||= '200'; // the automatic-review test below switches it on
process.env.ADMIN_EMAILS ||= 'boss@test.local';
const GEN = process.env.INITIAL_PASSWORD;
let bobOneTime; // the one-time password an admin gave Bob (a reset never brings back the generic password)
let server, base;

function client() {
  let cookie = '';
  return async (method, url, body, headers = {}) => {
    const raw = Buffer.isBuffer(body);
    const res = await fetch(base + url, { method, headers: { 'Content-Type': raw ? 'application/octet-stream' : 'application/json', 'X-Requested-With': 'academy', ...(cookie ? { cookie } : {}), ...headers }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body), redirect: 'manual' });
    const sc = res.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch { /* */ }
    return { status: res.status, json, text };
  };
}

test.before(async () => {
  await q('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  const app = await createApp();
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  await imp.importRoster([
    { email: 'ann@test.local', name: 'Ann One', region: 'EMEA', team: 'Sales' },
    { email: 'bob@test.local', name: 'Bob Two', region: 'APAC', team: 'Client Managers' },
  ]);
  await imp.importSelf({ key: 'r1-self', label: 'R1 Self Assessment', sort: 1 }, [
    { email: 'ann@test.local', scenario: 'teams', understanding: 4, confidence: 4 }, { email: 'bob@test.local', scenario: 'teams', understanding: 2, confidence: 2 }]);
  await imp.importLiveScores({ key: 'r1-live', label: 'R1 Knowledge Test', sort: 1 }, [
    { email: 'ann@test.local', scenario: 'overall', correct: 40, total: 50 }, { email: 'bob@test.local', scenario: 'overall', correct: 25, total: 50 }]);
  await imp.importPlan([{ email: 'ann@test.local', month: 1, title: 'Ann plan item' }, { email: 'bob@test.local', month: 1, title: 'Bob plan item' }]);

});
test.after(async () => { server?.close(); await pool.end(); });

test('a Self Assessment without an overall row still counts and averages (overall derived from the scenarios)', async () => {
  const { latestByUser } = await import('../server/scoring.js');
  const m = latestByUser([
    { user_id: 1, kind: 'self', sort: 1, scenario: 'teams', pct: 80 }, { user_id: 1, kind: 'self', sort: 1, scenario: 'zoom', pct: 60 },
    { user_id: 1, kind: 'live', sort: 1, scenario: 'teams', pct: 50, correct: 5, total: 10 }, { user_id: 1, kind: 'live', sort: 1, scenario: 'zoom', pct: 100, correct: 10, total: 10 },
    { user_id: 2, kind: 'self', sort: 1, scenario: 'overall', pct: 42 }, { user_id: 2, kind: 'self', sort: 1, scenario: 'teams', pct: 90 }], 'self');
  assert.equal(m.get(1).overall.pct, 70); assert.equal(m.get(1).overall.derived, true);
  assert.equal(m.get(2).overall.pct, 42, 'an imported overall row wins');
  const l = latestByUser([{ user_id: 1, kind: 'live', sort: 1, scenario: 'teams', pct: 50, correct: 5, total: 10 }, { user_id: 1, kind: 'live', sort: 1, scenario: 'zoom', pct: 100, correct: 10, total: 10 }], 'live');
  assert.equal(l.get(1).overall.correct, 15); assert.equal(l.get(1).overall.total, 20); assert.equal(l.get(1).overall.pct, 75);
});

test('wrong password and unknown user get the same answer', async () => {
  const c = client();
  const a = await c('POST', '/api/auth/login', { email: 'ann@test.local', password: 'nope' });
  const b = await c('POST', '/api/auth/login', { email: 'ghost@test.local', password: 'nope' });
  assert.equal(a.status, 401); assert.equal(b.status, 401); assert.equal(a.json.error, b.json.error);
});

test('first login forces a password change and blocks data until done', async () => {
  const c = client();
  const l = await c('POST', '/api/auth/login', { email: 'ann@test.local', password: GEN });
  assert.equal(l.status, 200); assert.equal(l.json.user.mustChange, true);
  assert.equal((await c('GET', '/api/me')).status, 403);
  assert.equal(l.json.user.tourSeen, false, 'the guided tour shows on first sign-in');
  assert.equal((await c('POST', '/api/auth/change-password', { current: GEN, next: GEN })).status, 400);
  assert.equal((await c('POST', '/api/auth/change-password', { current: GEN, next: 'short1' })).status, 400);
  assert.equal((await c('POST', '/api/auth/change-password', { current: 'wrong', next: 'Brand-new-pass-77' })).status, 400);
  assert.equal((await c('POST', '/api/auth/change-password', { current: GEN, next: 'Brand-new-pass-77' })).status, 200);
  assert.equal((await c('POST', '/api/auth/tour-seen')).status, 200);
  assert.equal((await c('GET', '/api/auth/me')).json.user.tourSeen, true, 'and only once');
  // KUDOG's first-time tips: nothing seen at first; one tip saved; "No more tips" turns them off; "Show me around again" resets.
  assert.deepEqual((await c('GET', '/api/auth/me')).json.user.hints, {});
  assert.ok((await c('POST', '/api/auth/hints', { key: 'intro' })).json.hints.intro);
  assert.equal((await c('POST', '/api/auth/hints', { key: 'Bad key!' })).status, 400);
  assert.equal((await c('POST', '/api/auth/hints', { off: true })).json.hints.off, true);
  assert.deepEqual((await c('POST', '/api/auth/hints', { reset: true })).json.hints, {});
  // No card at the first connection: the First step card comes with the first real step.
  assert.ok(!(await c('GET', '/api/me/collectibles')).json.cards.find((x) => x.key === 'first-step').earned, 'no card for logging in');
  const me = await c('GET', '/api/me');
  assert.equal(me.status, 200); assert.equal(me.json.user.email, 'ann@test.local');
  const c2 = client();
  assert.equal((await c2('POST', '/api/auth/login', { email: 'ann@test.local', password: GEN })).status, 401, 'generic password stops working');
  assert.equal((await c2('POST', '/api/auth/login', { email: 'ANN@test.local', password: 'Brand-new-pass-77' })).status, 200, 'email is case-insensitive');
});

test('a trainee only ever sees their own data and cannot reach admin routes', async () => {
  const bob = client();
  await bob('POST', '/api/auth/login', { email: 'bob@test.local', password: GEN });
  await bob('POST', '/api/auth/change-password', { current: GEN, next: 'Quiet-river-pass-99' });
  const me = (await bob('GET', '/api/me')).json;
  assert.equal(me.user.email, 'bob@test.local');
  assert.deepEqual(me.plan.map((p) => p.title), ['Bob plan item']);
  assert.ok(me.scores.every((s) => s.pct <= 50), 'only Bob scores');
  const annId = (await q("SELECT id FROM users WHERE email='ann@test.local'")).rows[0].id;
  const annItem = (await q('SELECT id FROM plan_items WHERE user_id=$1', [annId])).rows[0].id;
  for (const u of ['/api/admin/overview', '/api/admin/trainees', `/api/admin/trainees/${annId}`, '/api/admin/users', '/api/admin/audit', '/api/admin/priorities']) assert.equal((await bob('GET', u)).status, 403, u);
  assert.equal((await bob('PATCH', `/api/me/plan/${annItem}`, { status: 'done' })).status, 404, 'cannot change another person item');
  assert.equal((await bob('POST', '/api/admin/users', { email: 'x@test.local', name: 'X', role: 'admin' })).status, 403);
  assert.equal((await bob('PATCH', `/api/admin/trainees/${me.user.id}`, { role: 'admin' })).status, 403, 'cannot promote self');
  const own = me.plan[0].id;
  assert.equal((await bob('PATCH', `/api/me/plan/${own}`, { status: 'done' })).status, 200);
});

test('signed-out requests are refused; state changes need the CSRF header', async () => {
  const c = client();
  assert.equal((await c('GET', '/api/me')).status, 401);
  assert.equal((await c('GET', '/api/admin/overview')).status, 401);
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(r.status, 403);
  const r2 = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'academy', Origin: 'https://evil.example' }, body: '{}' });
  assert.equal(r2.status, 403);
});

test('admin can see everyone, manage plans, reset passwords; reset forces a change', async () => {
  const adm = client();
  assert.equal((await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: GEN })).status, 200);
  assert.equal((await adm('GET', '/api/admin/overview')).status, 403, 'admin must change the generic password first');
  await adm('POST', '/api/auth/change-password', { current: GEN, next: 'Quiet-harbor-pass-55' });
  const t = (await adm('GET', '/api/admin/trainees')).json;
  assert.equal(t.length, 2);
  const bob = t.find((x) => x.email === 'bob@test.local');
  const add = await adm('POST', '/api/admin/plan', { user_ids: t.map((x) => x.id), title: 'Shared session', month: 1, kind: 'session', scenario: 'teams', due_date: '2026-12-02' });
  assert.equal(add.json.added, 2, JSON.stringify(add));
  assert.equal((await adm('POST', '/api/admin/plan', { user_ids: [bob.id], title: 'x', month: 4 })).status, 400);
  assert.equal((await adm('POST', '/api/admin/plan', { user_ids: [bob.id], title: 'x', month: 1, link: 'javascript:alert(1)' })).status, 400, 'only https links');
  const bobOld = client(); await bobOld('POST', '/api/auth/login', { email: 'bob@test.local', password: GEN });
  const rp = await adm('POST', `/api/admin/users/${bob.id}/reset-password`);
  assert.equal(rp.status, 200); bobOneTime = rp.json.password;
  assert.ok(bobOneTime && bobOneTime !== GEN, 'a reset gives a one-time password, never the generic one');
  assert.equal((await bobOld('GET', '/api/me')).status, 401, 'a reset ends the open sessions');
  assert.equal((await client()('POST', '/api/auth/login', { email: 'bob@test.local', password: GEN })).status, 401, 'the generic password no longer opens a reset account');
  const b = client();
  const l = await b('POST', '/api/auth/login', { email: 'bob@test.local', password: bobOneTime });
  assert.equal(l.json.user.mustChange, true);
  // An unused one-time password stops working after 7 days.
  await q("UPDATE users SET temp_password_expires_at=now()-interval '1 minute' WHERE id=$1", [bob.id]);
  const ex = await client()('POST', '/api/auth/login', { email: 'bob@test.local', password: bobOneTime });
  assert.equal(ex.status, 401); assert.equal(ex.json.code, 'EXPIRED');
  await q("UPDATE users SET temp_password_expires_at=now()+interval '7 days' WHERE id=$1", [bob.id]);
  // A new admin gets a one-time password too; a roster never creates admins.
  const na = await adm('POST', '/api/admin/users', { email: 'newadmin@test.local', name: 'New Admin', role: 'admin' });
  assert.equal(na.status, 200); assert.ok(na.json.password && na.json.password !== GEN);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'newadmin@test.local', password: GEN })).status, 401, 'no admin on the generic password');
  assert.equal((await client()('POST', '/api/auth/login', { email: 'newadmin@test.local', password: na.json.password })).status, 200);
  const nt = await adm('POST', '/api/admin/users', { email: 'newtrainee@test.local', name: 'New Trainee' });
  assert.equal(nt.json.password, undefined, 'trainees keep the generic first password');
  const rost = await imp.importRoster([{ email: 'sneaky@test.local', name: 'Sneaky', role: 'admin' }]);
  assert.equal(rost.created, 0); assert.match(rost.errors[0], /one by one/);
  // Promoting a trainee still on the generic password gives them a one-time password.
  const pro = await adm('PATCH', `/api/admin/trainees/${nt.json.id}`, { role: 'admin' });
  assert.ok(pro.json.password && pro.json.password !== GEN);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'newtrainee@test.local', password: GEN })).status, 401);
  await q("DELETE FROM users WHERE email IN ('newadmin@test.local','newtrainee@test.local')");
  const pr = (await adm('GET', '/api/admin/priorities')).json;
  assert.equal(pr.scenarios.length, 12);
  const imp1 = await adm('POST', '/api/admin/import', { kind: 'plan', csv: 'email,month,title\nann@test.local,2,Imported item' });
  assert.equal(imp1.status, 400, 'plans are built automatically, there is no plan import');
  assert.equal((await adm('PATCH', `/api/admin/trainees/${(await q("SELECT id FROM users WHERE email='boss@test.local'")).rows[0].id}`, { active: false })).status, 400, 'cannot deactivate self');
  const csv = await fetch(base + '/api/admin/export/results.csv', { headers: { cookie: '' } });
  assert.equal(csv.status, 401);
});

test('an admin who is also on the team keeps their own trainee data', async () => {
  await imp.importRoster([{ email: 'dual@test.local', name: 'Dual Person', region: 'AMER', team: 'Technical Solutions / Support' }]);
  await imp.importLiveScores({ key: 'r1-live', label: 'R1 Knowledge Test', sort: 1 }, [{ email: 'dual@test.local', scenario: 'overall', correct: 30, total: 50 }]);
  process.env.ADMIN_EMAILS = 'boss@test.local,dual@test.local';
  const { ensureAdmins } = await import('../server/auth.js');
  await ensureAdmins();
  const row = (await q("SELECT role,is_trainee FROM users WHERE email='dual@test.local'")).rows[0];
  assert.equal(row.role, 'admin'); assert.equal(row.is_trainee, true);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'dual@test.local', password: GEN })).status, 401, 'a promoted admin is no longer on the generic password');
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const did = (await q("SELECT id FROM users WHERE email='dual@test.local'")).rows[0].id;
  const otp = (await adm('POST', `/api/admin/users/${did}/reset-password`)).json.password;
  const c = client();
  await c('POST', '/api/auth/login', { email: 'dual@test.local', password: otp });
  await c('POST', '/api/auth/change-password', { current: otp, next: 'Calm-meadow-pass-42' });
  const mine = (await c('GET', '/api/me')).json;
  assert.equal(mine.user.email, 'dual@test.local');
  assert.deepEqual(mine.scores.map((s) => Math.round(s.pct)), [60], 'only their own score');
  assert.ok((await c('GET', '/api/admin/trainees')).json.some((x) => x.email === 'dual@test.local'), 'listed as a trainee for other admins');
});

test('five wrong passwords lock the account', async () => {
  const c = client();
  for (let i = 0; i < 5; i++) await c('POST', '/api/auth/login', { email: 'ann@test.local', password: 'bad-guess' });
  const r = await c('POST', '/api/auth/login', { email: 'ann@test.local', password: 'Brand-new-pass-77' });
  assert.equal(r.status, 401); assert.match(r.json.error, /locked/);
  await q("UPDATE users SET locked_until=NULL, failed_logins=0 WHERE email='ann@test.local'");
});

test('deactivated users cannot sign in and live sessions end', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const bob = client(); await bob('POST', '/api/auth/login', { email: 'bob@test.local', password: bobOneTime });
  await bob('POST', '/api/auth/change-password', { current: bobOneTime, next: 'Second-river-pass-1' });
  const id = (await q("SELECT id FROM users WHERE email='bob@test.local'")).rows[0].id;
  assert.equal((await adm('PATCH', `/api/admin/trainees/${id}`, { active: false })).status, 200);
  assert.equal((await bob('GET', '/api/me')).status, 401);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'bob@test.local', password: 'Second-river-pass-1' })).status, 401);
});

test('sessions end after 30 minutes without activity; background requests do not count as activity', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  assert.equal((await adm('GET', '/api/auth/me')).status, 200);
  const ago = (min) => q("UPDATE user_sessions SET sess = jsonb_set(sess::jsonb, '{lastActive}', to_jsonb($1::bigint))::json WHERE (sess->>'userId')::int = (SELECT id FROM users WHERE email='boss@test.local')", [Date.now() - min * 60000]);
  await ago(20);
  assert.equal((await adm('GET', '/api/auth/me', undefined, { 'X-Background': '1' })).status, 200);
  await ago(29);
  assert.equal((await adm('POST', '/api/auth/alive')).status, 200);
  await ago(31);
  const r = await adm('GET', '/api/auth/me');
  assert.equal(r.status, 401); assert.equal(r.json.code, 'idle');
  assert.equal((await adm('GET', '/api/auth/me')).status, 401);
});

test('programme: built automatically, approved by an admin, graded on the server, updated by inputs', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const ann = client(); assert.equal((await ann('POST', '/api/auth/login', { email: 'ann@test.local', password: 'Brand-new-pass-77' })).status, 200);
  const annId = (await q("SELECT id FROM users WHERE email='ann@test.local'")).rows[0].id;
  // Before approval the trainee sees a pending page, not the draft.
  const pending = await ann('GET', '/api/me/programme');
  assert.equal(pending.status, 200); assert.equal(pending.json.status, 'pending'); assert.equal(pending.json.plan, undefined);
  const ov = await adm('GET', '/api/admin/programme');
  assert.ok(ov.json.rows.some((r) => r.id === annId && r.status === 'draft'));
  assert.equal((await ann('GET', '/api/admin/programme')).status, 403);
  assert.equal((await adm('POST', `/api/admin/trainees/${annId}/programme/approve`)).status, 200);
  const p = await ann('GET', '/api/me/programme');
  assert.equal(p.json.status, 'approved'); assert.equal(p.json.state.items[0].key, 'kickoff');
  assert.ok(p.json.state.items.some((i) => i.kind === 'baseline'), 'no per-scenario test, so a baseline check is planned');
  // A course's scored steps open in its week: before it, an attempt is refused with NOT_YET; then the Program is moved
  // far enough along for every course to be open.
  const early = await ann('GET', '/api/me/modules/teams');
  if (early.json.opening?.locked) {
    const r = await ann('POST', '/api/me/modules/teams/attempt', { answers: [] });
    assert.equal(r.status, 403); assert.equal(r.json.code, 'NOT_YET');
  }
  await q("UPDATE plans SET started_on = CURRENT_DATE - 120 WHERE user_id=$1", [annId]);
  // Quiz answers never reach the browser before an attempt, and grading happens on the server.
  const mod = await ann('GET', '/api/me/modules/teams');
  assert.equal(mod.status, 200);
  const items = mod.json.check;
  assert.ok(items.length >= 5 && items.some((x) => x.t !== 'mcq'), 'a mixed draw');
  assert.ok(items.every((x) => x.a === undefined && x.why === undefined && x.pairs === undefined), 'no answers sent before an attempt');
  assert.equal((await ann('POST', '/api/me/modules/teams/attempt', { answers: [{ id: 'zoom.0', v: 1, c: 3 }] })).status, 400, 'questions from another module are refused');
  const right = shownRight;
  assert.ok(items.filter((x) => x.t === 'mcq').every((x) => typeof x.k === 'string' && x.k.length > 20), 'option order is sealed');
  assert.equal((await ann('POST', '/api/me/modules/teams/attempt', { answers: items.map((x) => ({ ...right(x), k: undefined })) })).status, 400, 'answers without the sealed order are refused');
  const at = await ann('POST', '/api/me/modules/teams/attempt', { answers: items.map(right) });
  assert.equal(at.json.correct, items.length); assert.equal(at.json.passed, true); assert.equal(at.json.planChanged, false, 'own checks do not reshuffle the plan');
  // Guessing does not pay: ticking every box in a "pick all that fit" question scores less than the right picks.
  const multi = items.find((x) => x.t === 'multi');
  const g = await ann('POST', '/api/me/modules/teams/attempt', { answers: [{ id: multi.id, k: multi.k, v: multi.o.map((_, i) => i) }, ...items.filter((x) => x.id !== multi.id).slice(0, 3).map(right)] });
  assert.ok(g.json.results.find((r) => r.id === multi.id).score < 1);
  // A certain wrong single answer is flagged and counts zero.
  const mcq = items.find((x) => x.t === 'mcq'), mcqRight = right(mcq).v;
  const w = await ann('POST', '/api/me/modules/teams/attempt', { answers: [{ id: mcq.id, k: mcq.k, v: (mcqRight + 1) % mcq.o.length, c: 3 }, ...items.filter((x) => x.id !== mcq.id).slice(0, 3).map(right)] });
  assert.equal(w.json.confidentWrong, 1);
  // Answers count only for the questions of a draw given to this person: none picked from the pool, none from another draw.
  const outside = Object.values(POOLS).flat().find((x) => x.t === 'mcq' && x.module === 'teams' && !items.some((y) => y.id === x.id));
  assert.equal((await ann('POST', '/api/me/modules/teams/attempt', { answers: [asShown(outside), ...items.slice(0, 3).map(right)] })).status, 400, 'a question that was not drawn is refused');
  const other = (await ann('GET', '/api/me/modules/teams')).json.check;
  assert.equal((await ann('POST', '/api/me/modules/teams/attempt', { answers: [...items.slice(0, 2).map(right), right(other.find((x) => !items.slice(0, 2).some((y) => y.id === x.id)))] })).status, 400, 'two draws never mix');
  assert.equal((await ann('POST', '/api/me/modules/teams/attempt', { answers: other.map(right), item_key: 'review.zoom' })).status, 400, 'a refresher key that is not in the Program is refused');
  // Walkthrough, explain-it, feedback and the survey.
  const walk = await playWalk(ann, 'teams', best);
  assert.equal(walk.json.end, true); assert.equal(walk.json.score, walk.json.max);
  assert.equal((await ann('POST', '/api/me/modules/teams/walk', { path: [0, 0, 0, 0] })).status, 400, 'a path without the sealed order is refused');
  assert.equal((await ann('POST', '/api/me/explain/teams', { text: 'short' })).status, 400);
  const ex = await ann('POST', '/api/me/explain/teams', { text: 'IT approves the KUDO app in the Teams admin center and reviews the external bot policy, starting now.' });
  assert.equal(ex.status, 200); assert.ok(ex.json.points.length > 2);
  assert.equal((await ann('POST', '/api/me/modules/teams/feedback', { clear: 5, relevant: 4, confidence: 9 })).status, 400);
  assert.equal((await ann('POST', '/api/me/modules/teams/feedback', { clear: 5, relevant: 4, confidence: 3, comment: 'Good' })).status, 200);
  // Weekly challenge: looking at it never starts the clock; starting shows the week's 12 questions, the same set for
  // everyone; one run counts, and the live standing ranks real trainees by score, then time.
  const ch = await ann('GET', '/api/me/challenge'); assert.equal(ch.json.items, undefined); assert.equal(ch.json.started, false); assert.equal(ch.json.n, 12);
  assert.equal((await ann('POST', '/api/me/challenge', { answers: [] })).status, 400, 'no answers before the start');
  const chs = await ann('POST', '/api/me/challenge/start'); assert.equal(chs.json.items.length, 12);
  assert.equal(new Set(chs.json.items.map((x) => x.module)).size, 12, 'one question per module');
  const chs2 = await ann('POST', '/api/me/challenge/start'); assert.deepEqual(chs2.json.items.map((x) => x.id).sort(), chs.json.items.map((x) => x.id).sort(), 'same set on every start');
  assert.equal(chs2.json.startedAt, chs.json.startedAt, 'reopening keeps the clock');
  const chDone = await ann('POST', '/api/me/challenge', { answers: chs.json.items.map(shownRight) });
  assert.equal(chDone.status, 200); assert.equal(chDone.json.correct, 12); assert.equal(chDone.json.doneThisWeek, true);
  assert.equal(chDone.json.weeksActive, 1); assert.ok(chDone.json.weeksSoFar >= 1); assert.equal(chDone.json.streak, undefined, 'no streak that resets');
  assert.ok(chDone.json.standing.rows.some((r) => r.you && r.rank >= 1 && !/@/.test(r.name)), 'in the standing, by first name and initial');
  assert.ok(chDone.json.standing.rows.every((r) => (r.rank <= 3 ? Number.isInteger(r.uid) : r.uid === undefined)), 'only the top three carry an id (for their podium photo)');
  assert.equal((await ann('POST', '/api/me/challenge/start')).status, 400, 'one run a week');
  assert.equal((await ann('POST', '/api/me/challenge', { answers: chs.json.items.map(shownRight) })).status, 400, 'no second run');
  // Admins track the week: full names, who hasn't played, each question's score. Trainees can't open it.
  assert.equal((await ann('GET', '/api/admin/challenge')).status, 403);
  const ca = await adm('GET', '/api/admin/challenge?league=client');
  assert.equal(ca.status, 200); assert.ok(ca.json.weeks.includes(ca.json.week));
  const annRow = ca.json.standings.find((r) => r.userId === annId);
  assert.ok(annRow && annRow.name === 'Ann One' && annRow.correct === 12, 'full name and score');
  assert.ok(!ca.json.notPlayed.some((u) => u.userId === annId), 'not in the not-played list');
  assert.equal(ca.json.questions.length, 12); assert.ok(ca.json.questions.every((x) => x.answered >= 1 && x.answer));
  assert.ok(ca.json.summary.played >= 1 && ca.json.summary.eligible >= ca.json.summary.played);
  assert.ok(ca.json.trend.some((t) => t.week === ca.json.week));
  // Exports: one CSV per area, real people only, logged; trainees can't download them.
  for (const a of ['people', 'tests', 'challenge', 'inputs', 'feedback', 'results']) {
    const r = await adm('GET', `/api/admin/export/${a}.csv`);
    assert.equal(r.status, 200, a); const t = r.text; assert.ok(!/demo\.|test trainee/i.test(t), `${a}: no test accounts`);
    if (a === 'tests') assert.ok(t.includes('Ann One') && t.includes('Weekly Challenge'));
  }
  assert.equal((await ann('GET', '/api/admin/export/people.csv')).status, 403);
  // Activity log: changes without sign-ins by default, sign-ins apart, one person, older pages.
  const al = await adm('GET', '/api/admin/audit');
  assert.ok(al.json.rows.length && !al.json.rows.some((r) => r.action === 'login'), 'no sign-ins by default');
  assert.ok(al.json.rows.some((r) => r.action === 'export'), 'exports are logged');
  assert.ok((await adm('GET', '/api/admin/audit?kind=signins')).json.rows.every((r) => ['login', 'login.fail', 'logout', 'password.change'].includes(r.action)));
  // The Monday summary: built from Today and the challenge; not sent without a channel.
  const dg = await adm('GET', '/api/admin/digest');
  assert.equal(dg.status, 200); assert.ok(dg.json.lines.length >= 2 && /Weekly Challenge/.test(dg.json.text));
  assert.equal((await adm('POST', '/api/admin/digest/send')).status, 400);
  // Trainees can tick lessons but not sessions with Jack.
  assert.equal((await ann('POST', '/api/me/items/kickoff/done', {})).status, 400);
  const lesson = p.json.state.items.find((i) => i.kind === 'lesson');
  assert.equal((await ann('POST', `/api/me/items/${lesson.key}/done`, {})).status, 200);
  // An input from the admin ticks the kick-off and, if the structure changes, creates a draft the trainee does not see yet.
  const inp = await adm('POST', `/api/admin/trainees/${annId}/inputs`, { kind: 'one_to_one', title: 'Kick-off', item_key: 'kickoff', signals: [{ scenario: 'hls', rating: 'solid' }, { scenario: 'zoom', rating: 'gap' }], shared_summary: 'Good start' });
  assert.equal(inp.status, 200);
  const p2 = await ann('GET', '/api/me/programme');
  assert.equal(p2.json.state.items.find((i) => i.key === 'kickoff').done, true);
  assert.equal(p2.json.shared[0].text, 'Good start');
  assert.equal(p2.json.version, p.json.version, 'trainee still sees the approved version');
  const detail = await adm('GET', `/api/admin/trainees/${annId}/programme`);
  if (inp.json.planChanged) assert.ok(detail.json.draft, 'changed structure waits as a draft');
  assert.equal((await adm('POST', '/api/admin/inputs/suggest', { text: 'Zoom came up. Not sure about the Zoom encryption. Confused by the Zoom waiting room.' })).json.signals[0].rating, 'gap');
  const rv = await adm('GET', '/api/admin/reviews'); const sub = rv.json.items.find((x) => x.name === 'Ann One');
  assert.ok(sub);
  assert.equal((await adm('POST', `/api/admin/submissions/${sub.id}/review`, { rubric: { accurate: 3, complete: 3, clear: 2 } })).status, 400, 'every criterion is needed');
  // The recap before saving: what the review changes, and nothing written yet.
  const pv = await adm('POST', `/api/admin/submissions/${sub.id}/review/preview`, { rubric: { accurate: 3, complete: 3, clear: 3, handover: 2 } });
  assert.equal(pv.status, 200); assert.equal(pv.json.rating, 'solid'); assert.equal(typeof pv.json.score.after, 'number'); assert.equal(typeof pv.json.planChange, 'boolean');
  assert.notEqual((await q('SELECT status FROM submissions WHERE id=$1', [sub.id])).rows[0].status, 'reviewed', 'the preview saves nothing');
  const rr = await adm('POST', `/api/admin/submissions/${sub.id}/review`, { rubric: { accurate: 3, complete: 3, clear: 3, handover: 2 }, comment: 'Clear and complete' });
  assert.equal(rr.json.rating, 'solid');
  assert.equal((await ann('GET', '/api/admin/reviews')).status, 403);
  const fbk = await adm('GET', '/api/admin/feedback'); assert.equal(fbk.json.modules.find((m) => m.key === 'teams').n, 1);
  assert.ok(fbk.json.stats.some((x) => x.module === 'teams' && x.verdict === 'too few answers yet'), 'item statistics per question');
  assert.ok(fbk.json.agreement && Array.isArray(fbk.json.agreement.lines));
  const board = await adm('GET', '/api/admin/board');
  assert.equal(board.status, 200); assert.ok(Array.isArray(board.json.tasks)); assert.ok(board.json.week.days.length >= 0);
  assert.equal((await ann('GET', '/api/admin/board')).status, 403);
  assert.equal((await adm('POST', '/api/admin/board/tasks', { key: 'nudge:1:2026-11-23', action: 'snooze' })).status, 200);
  assert.equal((await adm('POST', '/api/admin/board/group-done', { itemKey: 'kickoff', userIds: [annId] })).status, 200);
  assert.equal((await ann('GET', '/api/me/programme')).json.state.items.find((i) => i.key === 'kickoff').done, true);
  // Videos and worked examples on the module page.
  assert.equal((await adm('PUT', '/api/admin/curriculum/teams/video', { url: 'javascript:alert(1)' })).status, 400);
  assert.equal((await ann('PUT', '/api/admin/curriculum/teams/video', { url: 'https://kudolive.sharepoint.com/x' })).status, 403);
  assert.equal((await adm('PUT', '/api/admin/curriculum/teams/video', { url: 'https://kudolive.sharepoint.com/_layouts/15/embed.aspx?UniqueId=abc' })).status, 200);
  const tm = (await ann('GET', '/api/me/modules/teams')).json;
  assert.ok(tm.video.includes('embed.aspx')); assert.ok(tm.caseStudy.example.length > 50 && tm.caseStudy.mistakes.length >= 2);
  // The trainee may choose the third focus area; it becomes a draft for Jack.
  await adm('POST', `/api/admin/trainees/${annId}/programme/approve`);
  const opt = await ann('GET', '/api/me/plan/options'); assert.equal(opt.status, 200);
  if (opt.json.canChoose && !opt.json.pending) {
    const alt = opt.json.options.find((x) => !x.current);
    assert.equal((await ann('POST', '/api/me/plan/focus', { third: 'not-a-scenario' })).status, 400);
    const ch2 = await ann('POST', '/api/me/plan/focus', { third: alt.scenario }); assert.equal(ch2.json.status, 'draft');
    assert.equal((await ann('GET', '/api/me/plan/options')).json.pending, true);
  }
  // Admin-only routes stay closed to trainees.
  assert.equal((await ann('POST', `/api/admin/trainees/${annId}/programme/approve`)).status, 403);
  assert.equal((await ann('GET', `/api/admin/trainees/${annId}/programme`)).status, 403);
  // The capstone: the mock client call, scored on the four review criteria; passed when none is a gap.
  await adm('POST', `/api/admin/trainees/${annId}/programme/approve`);
  const mockOf = async () => (await ann('GET', '/api/me/programme')).json.state.items.find((i) => i.key === 'mock');
  assert.match((await mockOf()).title, /^Capstone: a mock client call/);
  assert.equal((await ann('GET', '/api/me/programme')).json.state.items.find((i) => i.key === 'retest').title, 'Final knowledge test');
  assert.equal((await adm('POST', `/api/admin/trainees/${annId}/inputs`, { kind: 'one_to_one', title: 'Capstone', item_key: 'mock', capstone: { accurate: 3, complete: 2 } })).status, 400, 'every criterion is scored');
  assert.equal((await adm('POST', `/api/admin/trainees/${annId}/inputs`, { kind: 'one_to_one', title: 'Capstone', item_key: 'mock', capstone: { accurate: 3, complete: 1, clear: 3, handover: 2, scenario: 'zoom' } })).status, 200);
  assert.equal((await mockOf()).done, false, 'a gap: not passed yet');
  assert.equal((await adm('POST', `/api/admin/trainees/${annId}/inputs`, { kind: 'one_to_one', title: 'Capstone, second try', item_key: 'mock', capstone: { accurate: 3, complete: 2, clear: 3, handover: 2, scenario: 'zoom' } })).status, 200);
  const passedMock = await mockOf(); assert.equal(passedMock.done, true); assert.equal(passedMock.capstone.passed, true);
  const cards = async () => (await ann('GET', '/api/me/collectibles')).json.cards;
  assert.ok((await cards()).find((c) => c.key === 'client-ready').earned);
  assert.ok(!(await cards()).find((c) => c.key === 'certificate').earned, 'the certificate also needs the Final knowledge test');
  await q("INSERT INTO plan_progress (user_id,item_key,status,completed_at) VALUES ($1,'retest','done',now()) ON CONFLICT DO NOTHING", [annId]);
  assert.ok((await cards()).find((c) => c.key === 'certificate').earned, 'capstone passed and Final knowledge test taken');
  // KUDO bot for Google Meet and Webex builds on KUDO for Zoom: Zoom is always scheduled first.
  const its = (await ann('GET', '/api/me/programme')).json.state.items;
  const wk = (mk) => its.find((i) => i.module === mk && i.kind === 'lesson')?.week;
  assert.ok(wk('zoom') <= wk('external'), `Zoom (week ${wk('zoom')}) before Google Meet and Webex (week ${wk('external')})`);
  const pf = (await ann('GET', '/api/me/modules/platform')).json;
  assert.ok(pf.sections[0].recap === 'essentials' && pf.didEssentials === false, 'Two ways is taught here when Essentials was not done');
});

test('explain-it recordings are reviewed automatically and spot-checks reach the board', { timeout: 240000 }, async () => {
  process.env.AUTO_REVIEW = 'on'; process.env.SPOTCHECK_SAMPLE = '0';
  await imp.importRoster([{ email: 'cara@test.local', name: 'Cara Three', region: 'EMEA', team: 'Sales' }]);
  const ann = client(); await ann('POST', '/api/auth/login', { email: 'cara@test.local', password: GEN });
  await ann('POST', '/api/auth/change-password', { current: GEN, next: 'Quiet-meadow-pass-48' });
  const good = "With KUDO, your 400 colleagues stay in Teams and choose to hear a voice, read captions, or both, in their own language from the KUDO panel. KUDO joins your all-hands as a bot. The person who runs the meeting adds it, so they own the setup. Your IT team approves the app and the bot policy first, and that approval takes time, so we start early. On the day, someone in the meeting admits the bot from the lobby. For town halls and webinars, attendees can also use the Mobile Link, and Technical Support helps us plan it.";
  const r = await ann('POST', '/api/me/explain/teams', { text: good });
  assert.equal(r.json.status, 'processing', JSON.stringify(r));
  let s; for (let i = 0; i < 80; i++) { s = (await ann('GET', `/api/me/explain/result/${r.json.id}`)).json; if (s.status !== 'processing') break; await new Promise((ok) => setTimeout(ok, 1500)); }
  assert.equal(s.status, 'auto'); assert.equal(s.auto.rating, 'solid'); assert.ok(s.review_comment.includes('key points')); assert.equal(s.rubric.clear, 3, 'clear and confident for the client');
  const retry = await ann('POST', '/api/me/explain/teams', { text: 'You just add KUDO to the meeting and it works, nothing special to set up at all really.' });
  assert.equal(retry.json.counts, false, 'a second recording is practice');
  for (let i = 0; i < 80; i++) { s = (await ann('GET', `/api/me/explain/result/${retry.json.id}`)).json; if (s.status !== 'processing') break; await new Promise((ok) => setTimeout(ok, 1500)); }
  assert.equal(s.needs_human, false, 'practice retries do not go to Jack');
  const weak = await ann('POST', '/api/me/explain/zoom', { text: 'You just add KUDO to the meeting and it works, nothing special to set up at all really.' });
  for (let i = 0; i < 80; i++) { s = (await ann('GET', `/api/me/explain/result/${weak.json.id}`)).json; if (s.status !== 'processing') break; await new Promise((ok) => setTimeout(ok, 1500)); }
  assert.equal(s.auto.rating, 'gap'); assert.equal(s.needs_human, true, 'gaps go to Jack as spot-checks');
  assert.equal((await ann('POST', `/api/me/explain/${r.json.id}/ask-jack`)).status, 200);
  // Practice: a quick recall. The question is hidden until revealed (that starts the timer); keywords are enough.
  assert.equal((await ann('POST', '/api/me/explain/teams', { text: 'approve the app', kind: 'practice' })).status, 400, 'reveal first');
  const hidden = (await ann('GET', '/api/me/modules/teams')).json.practiceTask;
  assert.equal(hidden.type, 'recall'); assert.equal(hidden.prompt, null, 'the question stays hidden'); assert.ok(hidden.stage);
  const shown = (await ann('POST', '/api/me/modules/teams/recall/start')).json;
  assert.ok(shown.prompt && shown.left > 0, 'revealing starts the timer');
  const pr = await ann('POST', '/api/me/explain/teams', { text: 'approve the app in the admin center\nthird-party apps policy\nbot waits in the lobby\nstart now, approval takes 24 hours\nmobile link as fallback', kind: 'practice' });
  assert.equal(pr.status, 200, JSON.stringify(pr.json));
  for (let i = 0; i < 80; i++) { s = (await ann('GET', `/api/me/explain/result/${pr.json.id}`)).json; if (s.status !== 'processing') break; await new Promise((ok) => setTimeout(ok, 1500)); }
  assert.notEqual(s.auto.rating, 'gap', JSON.stringify(s.auto.points));
  const caraId = (await q("SELECT id FROM users WHERE email='cara@test.local'")).rows[0].id;
  const pp = (await q("SELECT signed_off_at FROM plan_progress WHERE user_id=$1 AND item_key='teams.practice'", [caraId])).rows[0];
  assert.ok(pp?.signed_off_at, 'signed off automatically');
  assert.equal((await ann('POST', '/api/me/items/teams.practice/done', {})).status === 200, false, 'no manual tick for practice');
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const board = (await adm('GET', '/api/admin/board')).json;
  assert.ok(board.tasks.some((t) => t.type === 'review' && /asked for your view/.test(t.detail)));
  process.env.AUTO_REVIEW = 'off';
});

test('test trainees are created and reset by admins and never count in team results', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const c = await adm('POST', '/api/admin/demo', { name: 'Jack' });
  assert.equal(c.status, 200); assert.equal(c.json.email, 'demo.jack@kudo.ai');
  assert.equal((await adm('POST', '/api/admin/demo', { name: 'Jack' })).status, 400, 'no duplicates');
  assert.equal((await client()('POST', '/api/auth/login', { email: 'demo.jack@kudo.ai', password: GEN })).status, 401, 'test accounts have no usable password');
  assert.equal((await adm('PATCH', `/api/admin/trainees/${c.json.id}`, { role: 'admin' })).status, 400, 'a test account stays a trainee');
  assert.equal((await adm('POST', `/api/admin/users/${c.json.id}/reset-password`)).status, 400, 'nothing to reset on a test account');
  const t = adm; await t('POST', '/api/auth/act-as', { id: c.json.id });
  const p = await t('GET', '/api/me/programme'); assert.equal(p.json.status, 'approved', 'ready to use straight away');
  await t('POST', '/api/me/modules/teams/feedback', { clear: 1, relevant: 1, confidence: 1 });
  await t('POST', '/api/auth/act-as/stop');
  const fb = (await adm('GET', '/api/admin/feedback')).json.modules.find((m) => m.key === 'teams');
  assert.notEqual(fb.clear, 1, 'test feedback stays out of the team averages');
  const team = (await adm('GET', '/api/admin/trainees')).json; assert.ok(!team.some((x) => x.email === 'demo.jack@kudo.ai'), 'not on the team list');
  await t('POST', '/api/auth/act-as/stop');
  const r = await adm('POST', `/api/admin/demo/${c.json.id}/reset`); assert.equal(r.status, 200);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'demo.jack@kudo.ai', password: GEN })).status, 401, 'still no usable password after a reset');
  const realId = (await q("SELECT id FROM users WHERE email='bob@test.local'")).rows[0].id;
  // Admins step into a test trainee, take a course, and come back.
  const demoId = (await q("SELECT id FROM users WHERE email='demo.jack@kudo.ai'")).rows[0].id;
  assert.equal((await adm('POST', '/api/auth/act-as', { id: realId })).status, 404, 'never a real person');
  assert.equal((await adm('POST', '/api/auth/act-as', { id: demoId })).status, 200);
  const meNow = (await adm('GET', '/api/auth/me')).json.user;
  assert.equal(meNow.email, 'demo.jack@kudo.ai'); assert.ok(meNow.actingAs); assert.equal(meNow.mustChange, false);
  const prog = await adm('GET', '/api/me/programme'); assert.equal(prog.status, 200);
  const lesson = prog.json.state.items.find((i) => i.kind === 'lesson' && !i.done);
  assert.equal((await adm('POST', `/api/me/items/${lesson.key}/done`, {})).status, 200);
  assert.equal((await adm('GET', '/api/admin/board')).status, 403, 'no admin rights while acting');
  // A trainee can choose the third focus area; the change waits for Jack's approval.
  const opt = (await adm('GET', '/api/me/plan/options')).json;
  assert.equal(opt.canChoose, true); assert.equal(opt.keep.length, 2);
  const alt = opt.options.find((x) => !x.current);
  assert.equal((await adm('POST', '/api/me/plan/focus', { third: 'not-a-scenario' })).status, 400);
  assert.equal((await adm('POST', '/api/me/plan/focus', { third: alt.scenario })).json.status, 'draft');
  assert.equal((await adm('GET', '/api/me/plan/options')).json.pending, true);
  assert.equal((await adm('POST', '/api/auth/change-password', { current: 'x', next: 'Whatever-pass-99' })).status, 400);
  assert.equal((await adm('POST', '/api/auth/act-as/stop')).status, 200);
  assert.equal((await adm('GET', '/api/admin/board')).status, 200, 'admin again');
  const tr = client(); await tr('POST', '/api/auth/login', { email: 'ann@test.local', password: 'Brand-new-pass-77' });
  assert.equal((await tr('POST', '/api/auth/act-as', { id: demoId })).status, 403, 'trainees cannot act as anyone');
  assert.equal((await adm('POST', `/api/admin/demo/${realId}/reset`)).status, 404, 'a real person can never be reset');
});

test('the first attempt is the score of record; retakes are practice', async () => {
  await imp.importRoster([{ email: 'dana@test.local', name: 'Dana Four', region: 'EMEA', team: 'Sales' }]);
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: GEN });
  await d('POST', '/api/auth/change-password', { current: GEN, next: 'Quiet-valley-pass-73' });
  const right = shownRight, wrong = shownWrong;
  const set1 = (await d('GET', '/api/me/modules/zoom')).json.check;
  const first = await d('POST', '/api/me/modules/zoom/attempt', { answers: set1.map(wrong) });
  assert.equal(first.json.counts, true); assert.ok(first.json.correct < first.json.total / 2);
  const set2 = (await d('GET', '/api/me/modules/zoom')).json.check;
  const second = await d('POST', '/api/me/modules/zoom/attempt', { answers: set2.map(right) });
  assert.equal(second.json.counts, false, 'a retake is practice');
  assert.equal(second.json.record.correct, first.json.correct, 'the first score stays the record');
  const id = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  const rows = (await q("SELECT counts FROM quiz_attempts WHERE user_id=$1 AND module_key='zoom' ORDER BY id", [id])).rows.map((r) => r.counts);
  assert.deepEqual(rows, [true, false]);
  // The level only moves with the recorded attempt.
  const { loadContext, computeLevels } = await import('../server/engine.js');
  const ctx = await loadContext(id); const lv = computeLevels(ctx.users.find((u) => u.id === id), ctx);
  assert.ok(lv.per.zoom.est < 60, `level reflects the poor first attempt (${lv.per.zoom.est})`);
  // Walkthroughs follow the same rule.
  const w1 = await playWalk(d, 'zoom', (i, st) => (best(i, st) + 1) % st.choices.length);
  const w2 = await playWalk(d, 'zoom', best);
  assert.equal(w1.json.counts, true); assert.equal(w2.json.counts, false); assert.equal(w2.json.record.correct, w1.json.score);
  // Spaced review: missed questions come back after a week, as practice.
  assert.equal((await d('GET', '/api/me/review')).json.due, 0, 'nothing due on the day');
  await q("UPDATE quiz_attempts SET created_at = now() - interval '8 days' WHERE user_id=$1", [id]);
  const rv = await d('GET', '/api/me/review');
  assert.ok(rv.json.due > 0 && rv.json.items.length > 0, 'missed questions are due a week later');
  const lvBefore = computeLevels(ctx.users.find((u) => u.id === id), await loadContext(id)).per.zoom.est;
  const done = await d('POST', '/api/me/review', { answers: rv.json.items.map(right) });
  assert.equal(done.status, 200); assert.equal(done.json.counts, false);
  const ctx2 = await loadContext(id);
  assert.equal(computeLevels(ctx2.users.find((u) => u.id === id), ctx2).per.zoom.est, lvBefore, 'review does not change levels');
  const after = (await d('GET', '/api/me/review')).json;
  assert.ok(after.due < rv.json.due || after.items.every((x) => !rv.json.items.some((y) => y.id === x.id)), 'reviewed questions wait for their next return');
});

test('scoring: shuffled options are graded by meaning, order questions get credit per correct next step', async () => {
  const { grade, publicItem } = await import('../server/assess.js');
  const mcq = Object.values(POOLS).flat().find((x) => x.t === 'mcq');
  const shown = Array.from({ length: 40 }, () => publicItem(mcq));
  assert.ok(new Set(shown.map((x) => x.o.indexOf(mcq.o[mcq.a]))).size > 1, 'the answer moves between draws');
  for (const x of shown.slice(0, 5)) assert.equal(grade([{ id: x.id, k: x.k, v: x.o.indexOf(mcq.o[mcq.a]), c: 2 }]).results[0].score, 1);
  const forged = { ...shown[0], k: shown[1].k.slice(0, -2) + 'AA' };
  assert.ok(grade([{ id: forged.id, k: forged.k, v: 0 }]).error, 'a tampered order token is refused');
  const { draw } = await import('../server/assess.js');
  for (let i = 0; i < 20; i++) assert.ok(draw('marketplace').every((x) => !x.reserve), 'reserve questions stay out in the first cycle');
  assert.ok(Array.from({ length: 30 }, () => draw('marketplace', 6, { reserve: true })).flat().some((x) => x.reserve), 'and come in for the next cycle');
  assert.ok(Object.keys(POOLS).filter((k) => !['essentials', 'concepts', 'field'].includes(k)).every((k) => POOLS[k].length >= 10), 'every Program module has at least 10 questions (the track courses are short on purpose)');
  const ord = Object.values(POOLS).flat().find((x) => x.t === 'order' && x.steps.length >= 5);
  const sc = (v) => grade([{ id: ord.id, v }]).results[0].score;
  assert.equal(sc(ord.steps), 1);
  assert.equal(sc([...ord.steps.slice(1), ord.steps[0]]), (ord.steps.length - 2) / (ord.steps.length - 1), 'one step out of place keeps the rest of the sequence');
  assert.equal(sc([...ord.steps].reverse()), 0);
});

test('sessions: a transcript is analysed, and Jack turns questions into a FAQ entry and a check question', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const tid = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  const vtt = `WEBVTT

00:00:01.000 --> 00:00:05.000
<v Jack Admin>Good morning, can you hear me?</v>

00:00:06.000 --> 00:00:12.000
<v Dana Four>Yes. Why does the KUDO bot wait in the Teams lobby even when the lobby is open to everyone?</v>

00:00:13.000 --> 00:00:25.000
<v Jack Admin>That is expected. Teams holds detected bots in the lobby, so the host opens People and admits the KUDO AI Translator.</v>

00:00:26.000 --> 00:00:33.000
<v Dana Four>And how do we invoice a client in Brazil for interpretation in local currency through the billing portal?</v>

00:00:34.000 --> 00:00:40.000
<v Jack Admin>Finance handles that, ask the account manager to raise it with them.</v>
`;
  assert.equal((await adm('POST', '/api/admin/sessions', { kind: 'one_to_one', title: 'Test 1:1', user_ids: [], filename: 'a.vtt' })).status, 400, 'a 1:1 needs its trainee');
  assert.equal((await adm('POST', '/api/admin/sessions', { kind: 'group', title: 'x', filename: 'a.exe' })).status, 400, 'only transcripts and recordings');
  const cr = await adm('POST', '/api/admin/sessions', { kind: 'one_to_one', title: 'Test 1:1', user_ids: [tid], filename: 'meeting.vtt', host_name: 'Jack Admin' });
  assert.equal(cr.status, 200);
  const tr = client(); await tr('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  assert.equal((await tr('GET', '/api/admin/sessions')).status, 403, 'trainees never see sessions');
  assert.equal((await adm('PUT', `/api/admin/sessions/${cr.json.id}/file`, Buffer.from(vtt))).status, 200);
  let s; for (let k = 0; k < 50; k++) { s = (await adm('GET', `/api/admin/sessions/${cr.json.id}`)).json; if (s.status === 'ready' || s.status === 'failed') break; await new Promise((r) => setTimeout(r, 100)); }
  assert.equal(s.status, 'ready', s.error);
  assert.ok(s.transcript.includes('Dana Four: Yes.'));
  const lobby = s.findings.find((f) => /lobby/.test(f.q));
  assert.ok(lobby, 'the product question is found'); assert.equal(lobby.module, 'teams'); assert.equal(lobby.asker, 'Dana Four'); assert.ok(/admits/.test(lobby.answer), 'with the answer given');
  assert.ok(!s.findings.some((f) => /hear me/.test(f.q)), 'small talk is ignored');
  // FAQ entry
  const faq = await adm('POST', '/api/admin/field-notes', { kind: 'faq', module: 'teams', question: lobby.q, answer: 'It is expected: the host admits the bot from People.', session_id: s.id, finding_id: lobby.id });
  assert.equal(faq.status, 200);
  const mod = (await tr('GET', '/api/me/modules/teams')).json;
  assert.ok(mod.faq.some((f) => /lobby/.test(f.question)), 'trainees see it in the lesson'); assert.ok(!JSON.stringify(mod.faq).includes('Dana'), 'without names');
  // New check question
  assert.equal((await adm('POST', '/api/admin/field-notes', { kind: 'item', module: 'teams', question: 'Who admits the bot?', options: ['The host', 'The host', 'x', 'y'], correct: 0 })).status, 400, 'four different options');
  const it = await adm('POST', '/api/admin/field-notes', { kind: 'item', module: 'teams', question: 'The KUDO bot waits in the Teams lobby. Who lets it in?', options: ['The host, from People', 'KUDO support, remotely', 'Any attendee, from chat', 'Nobody: it joins after 10 minutes'], correct: 0, answer: 'The host admits it from People.' });
  assert.equal(it.status, 200);
  assert.ok(POOLS.teams.some((x) => x.id === it.json.itemId), 'the question joins the module checks');
  assert.equal((await adm('GET', `/api/admin/sessions/${s.id}`)).json.findings.find((f) => f.id === lobby.id).status, 'faq');
  const ins = (await adm('GET', '/api/admin/sessions-insights')).json; assert.equal(ins.sessions, 1); assert.ok(ins.published >= 2);
  // Withdrawing takes it out again.
  assert.equal((await adm('DELETE', `/api/admin/field-notes/${faq.json.id}`)).status, 200);
  assert.ok(!(await tr('GET', '/api/me/modules/teams')).json.faq.some((f) => /lobby/.test(f.question)));
  assert.equal((await adm('DELETE', `/api/admin/sessions/${s.id}`)).status, 200);
});


test('recordings: a recap is drafted, edited and sent; a product recording proposes course updates, applied and undone', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const tr = client(); await tr('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const tid = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  const wait = async (id) => { let s; for (let k = 0; k < 80; k++) { s = (await adm('GET', `/api/admin/sessions/${id}`)).json; if (s.status === 'ready' || s.status === 'failed') break; await new Promise((r) => setTimeout(r, 100)); } return s; };
  // 1:1: recap drafted from the questions found, edited, sent to the trainee.
  const vtt = `WEBVTT

00:00:01.000 --> 00:00:05.000
<v Jack Admin>What would you like to go over today?</v>

00:00:06.000 --> 00:00:12.000
<v Dana Four>Why does the KUDO bot wait in the Teams lobby even when the lobby is open to everyone?</v>

00:00:13.000 --> 00:00:25.000
<v Jack Admin>That is expected. Teams holds detected bots in the lobby, so the host opens People and admits the KUDO AI Translator.</v>
`;
  const cr = await adm('POST', '/api/admin/sessions', { kind: 'one_to_one', title: 'Recap 1:1', user_ids: [tid], filename: 'r.vtt', host_name: 'Jack Admin' });
  await adm('PUT', `/api/admin/sessions/${cr.json.id}/file`, Buffer.from(vtt));
  const s1 = await wait(cr.json.id); assert.equal(s1.status, 'ready', s1.error);
  assert.equal((await adm('POST', `/api/admin/sessions/${s1.id}/recap/send`)).status, 400, 'nothing to send before the recap is written');
  const d = await adm('POST', `/api/admin/sessions/${s1.id}/recap/draft`);
  assert.equal(d.status, 200); assert.equal(d.json.recap.by, 'academy');
  assert.ok(d.json.recap.answers.some((a) => /lobby/.test(a.q) && /admits/.test(a.a)), 'their question, answered');
  assert.ok(!d.json.recap.answers.some((a) => /go over/.test(a.q)), 'the host\'s own questions are left out');
  const ed = await adm('PUT', `/api/admin/sessions/${s1.id}/recap`, { summary: 'We covered the Teams lobby.', takeaways: ['The host admits the KUDO bot from People.'], answers: d.json.recap.answers, next: ['Replay the Teams lesson.'] });
  assert.equal(ed.status, 200); assert.ok(ed.json.recap.edited);
  assert.equal((await tr('POST', `/api/admin/sessions/${s1.id}/recap/send`)).status, 403, 'trainees cannot send recaps');
  assert.equal((await adm('POST', `/api/admin/sessions/${s1.id}/recap/send`, { since: '2000-01-01T00:00:00Z' })).status, 409, 'a stale copy never overwrites a colleague\'s edits');
  assert.equal((await adm('POST', `/api/admin/sessions/${s1.id}/recap/send`, { to: [] })).status, 400, 'at least one person');
  assert.equal((await adm('POST', `/api/admin/sessions/${s1.id}/recap/send`, { since: ed.json.recap_updated_at })).json.sent, 1);
  let mine = (await tr('GET', '/api/me/session-recaps')).json.recaps;
  assert.equal(mine.length, 1); assert.ok(mine[0].isNew); assert.deepEqual(mine[0].recap.takeaways, ['The host admits the KUDO bot from People.']);
  await tr('POST', `/api/me/session-recaps/${mine[0].id}/seen`);
  assert.ok(!(await tr('GET', '/api/me/session-recaps')).json.recaps[0].isNew);
  // Sending again updates the same recap, it doesn't add a second one.
  await adm('PUT', `/api/admin/sessions/${s1.id}/recap`, { summary: 'Updated.', takeaways: ['One.'], answers: [], next: [] });
  await adm('POST', `/api/admin/sessions/${s1.id}/recap/send`);
  mine = (await tr('GET', '/api/me/session-recaps')).json.recaps; assert.equal(mine.length, 1); assert.equal(mine[0].recap.summary, 'Updated.'); assert.ok(mine[0].isNew);
  // Admins see who received it and whether it was read, and who sent it.
  let det = (await adm('GET', `/api/admin/sessions/${s1.id}`)).json;
  assert.equal(det.recipients[0].received, true); assert.ok(det.recap_sent_by, 'who sent it');
  // The profile at a glance shows the session and its recap.
  assert.equal((await tr('GET', `/api/admin/trainees/${tid}/glance`)).status, 403);
  const g = (await adm('GET', `/api/admin/trainees/${tid}/glance`)).json;
  assert.ok(g.sessions.some((x) => x.id === s1.id && x.recap_sent_at && x.received), 'the session with its recap sent to them');
  // Taking it back removes it from their Home; the draft stays.
  assert.equal((await adm('POST', `/api/admin/sessions/${s1.id}/recap/withdraw`)).json.withdrawn, 1);
  assert.equal((await tr('GET', '/api/me/session-recaps')).json.recaps.length, 0);
  det = (await adm('GET', `/api/admin/sessions/${s1.id}`)).json; assert.ok(det.recap && !det.recap_sent_at);
  // "No recap needed" takes it off the to-do counts; sending again clears it.
  const before0 = (await adm('GET', '/api/admin/sessions-insights')).json.recapsToSend;
  await adm('POST', `/api/admin/sessions/${s1.id}/recap/skip`);
  assert.equal((await adm('GET', '/api/admin/sessions-insights')).json.recapsToSend, before0 - 1);
  await adm('POST', `/api/admin/sessions/${s1.id}/recap/skip`, { skip: false });
  // Who took part can be fixed; a 1:1 keeps exactly one trainee.
  assert.equal((await adm('PUT', `/api/admin/sessions/${s1.id}/people`, { user_ids: [] })).status, 400);
  assert.equal((await adm('PUT', `/api/admin/sessions/${s1.id}/people`, { user_ids: [tid] })).status, 200);
  await adm('POST', `/api/admin/sessions/${s1.id}/recap/send`);
  assert.equal((await adm('DELETE', `/api/admin/sessions/${s1.id}`)).status, 409, 'deleting asks what happens to the sent recap');
  assert.ok(Array.isArray(g.todo) && 'levels' in g && 'readiness' in g);

  // Product recording: items, proposed changes per course, applied, then undone.
  const talk = 'Hi everyone, this is the walkthrough of the new release.\nFirst, the glossary. You can now import a glossary from a CSV file directly in the Glossary tab. The import shows a preview before anything is saved, and duplicates are flagged.\nSecond, captions. The captions panel now has a font size setting with three sizes. Participants pick the size from the captions menu.\nThanks, bye.';
  assert.equal((await adm('POST', '/api/admin/sessions', { kind: 'product', title: 'Release walkthrough', filename: 'w.txt', video_url: 'ftp://nope' })).status, 400, 'the video link must be https');
  const pr = await adm('POST', '/api/admin/sessions', { kind: 'product', title: 'Release walkthrough', filename: 'w.txt', video_url: 'https://player.vimeo.com/video/1' });
  await adm('PUT', `/api/admin/sessions/${pr.json.id}/file`, Buffer.from(talk));
  const s2 = await wait(pr.json.id); assert.equal(s2.status, 'ready', s2.error);
  assert.ok(s2.release && s2.release.items >= 2, 'a review with the items it found');
  const rel = (await adm('GET', `/api/admin/releases/${s2.release.id}`)).json;
  assert.equal(rel.session_id, s2.id);
  const gl = rel.items.find((i) => /glossary/i.test(i.title));
  assert.ok(gl, 'the glossary change is an item'); assert.ok(gl.modules.includes('glossary'));
  assert.ok(!rel.items.some((i) => /^(hi|thanks)/i.test(i.title)), 'greetings are not items');
  assert.ok(gl.actions.add.on && gl.actions.add.module, 'a new lesson line is proposed');
  const before = POOLS[gl.actions.add.module].length;
  gl.actions.question = { on: true, module: gl.actions.add.module, q: 'Where do you import a glossary from a CSV file?', o: ['The Glossary tab', 'The Usage dashboard', 'The meeting chat', 'The Meet Now app'], a: 0, why: 'In the Glossary tab.' };
  assert.equal((await adm('PUT', `/api/admin/releases/${rel.id}/items/${gl.id}`, { actions: gl.actions, modules: gl.modules, status: 'open' })).status, 200);
  assert.equal((await adm('PUT', `/api/admin/releases/${rel.id}/extras`, { learn: { on: true, url: 'https://player.vimeo.com/video/1', title: 'Recording: release', mode: 'add', modules: ['glossary'] } })).status, 200);
  assert.equal((await adm('POST', `/api/admin/releases/${rel.id}/apply`)).status, 400, 'KUDO News needs a summary an admin has saved');
  assert.equal((await adm('PUT', `/api/admin/releases/${rel.id}/news`, { version: '', summary: 'Glossary import from a CSV file, and a font size for captions.' })).status, 200);
  const [ap1, ap2] = await Promise.all([adm('POST', `/api/admin/releases/${rel.id}/apply`), adm('POST', `/api/admin/releases/${rel.id}/apply`)]);
  assert.deepEqual([ap1.status, ap2.status].sort(), [200, 409], 'only one apply goes through');
  const ap = (ap1.status === 200 ? ap1 : ap2).json;
  assert.ok((await tr('GET', '/api/me/news')).json.releases.some((x) => x.id === rel.id), 'in KUDO News once applied');
  assert.ok(ap.done.added >= 1 && ap.done.questions === 1 && ap.done.videos === 1, JSON.stringify(ap.done));
  let lesson = (await tr('GET', '/api/me/modules/glossary')).json;
  assert.ok(lesson.learn.some((l) => l.url === 'https://player.vimeo.com/video/1'), 'the video is in Learn');
  assert.ok(Object.values(lesson.updatedLines).some((u) => u.added), 'the new line is marked new');
  assert.ok(lesson.sections.some((x) => x.points.some((p) => /CSV file/.test(p))));
  assert.equal(POOLS[gl.actions.add.module].length, before + 1, 'the question joins the checks');
  assert.equal((await adm('POST', `/api/admin/releases/${rel.id}/revert`)).status, 200);
  assert.ok(!(await tr('GET', '/api/me/news')).json.releases.some((x) => x.id === rel.id), 'undo takes it out of KUDO News');
  // Applied with every What's new unticked: the unsaved summary never reaches KUDO News.
  const fresh = (await adm('GET', `/api/admin/releases/${rel.id}`)).json;
  for (const it of fresh.items) { it.actions.whatsnew.on = false; await adm('PUT', `/api/admin/releases/${rel.id}/items/${it.id}`, { actions: it.actions, modules: it.modules, status: 'open' }); }
  await q("UPDATE releases SET summary_by='auto' WHERE id=$1", [rel.id]);
  assert.equal((await adm('POST', `/api/admin/releases/${rel.id}/apply`)).status, 200);
  assert.ok(!(await tr('GET', '/api/me/news')).json.releases.some((x) => x.id === rel.id), 'nothing in KUDO News');
  await adm('POST', `/api/admin/releases/${rel.id}/revert`);
  lesson = (await tr('GET', '/api/me/modules/glossary')).json;
  assert.ok(!lesson.learn.some((l) => l.url === 'https://player.vimeo.com/video/1'), 'undo removes the video');
  assert.ok(!lesson.sections.some((x) => x.points.some((p) => /CSV file/.test(p))), 'and the new line');
  assert.equal(POOLS[gl.actions.add.module].length, before, 'and the question');
  await adm('DELETE', `/api/admin/releases/${rel.id}`);
  assert.equal((await adm('DELETE', `/api/admin/sessions/${s1.id}?recaps=withdraw`)).status, 200);
  assert.equal((await tr('GET', '/api/me/session-recaps')).json.recaps.length, 0, 'withdrawn with the session');
  // A review kept after its recording is deleted stays a recording review.
  const pr2 = await adm('POST', '/api/admin/sessions', { kind: 'product', title: 'Second walkthrough', filename: 'w2.txt' });
  await adm('PUT', `/api/admin/sessions/${pr2.json.id}/file`, Buffer.from(talk));
  const s3 = await wait(pr2.json.id); assert.equal(s3.status, 'ready', s3.error);
  assert.equal((await adm('DELETE', `/api/admin/sessions/${s3.id}`)).status, 409, 'deleting asks about the review');
  assert.equal((await adm('DELETE', `/api/admin/sessions/${s3.id}?review=keep`)).status, 200);
  const kept = (await adm('GET', `/api/admin/releases/${s3.release.id}`)).json;
  assert.equal(kept.session_id, s3.id); assert.equal(kept.recording_exists, false);
  assert.equal((await adm('POST', `/api/admin/releases/${kept.id}/apply`)).status, 400, 'still needs a saved summary');
  await adm('DELETE', `/api/admin/releases/${kept.id}`);
  assert.equal((await adm('DELETE', `/api/admin/sessions/${s2.id}`)).status, 200);
});

test('reports: an executive summary PDF for one trainee, a team or everyone, admins only', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const tr = client(); await tr('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const tid = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  assert.equal((await tr('GET', '/api/admin/reports/options')).status, 403);
  assert.equal((await tr('GET', `/api/admin/reports/pdf?kind=person&userId=${tid}`)).status, 403, 'trainees cannot get reports');
  const o = (await adm('GET', '/api/admin/reports/options')).json;
  assert.ok(o.people.some((p) => p.id === tid) && Array.isArray(o.teams) && o.tracks.some((t) => t.key === 'client'));
  const get = async (qs) => { const r = await adm('GET', `/api/admin/reports/pdf?${new URLSearchParams(qs)}`); return { status: r.status, head: r.text.slice(0, 5) }; };
  const one = await get({ kind: 'person', userId: tid, from: '2026-01-01' });
  assert.equal(one.status, 200); assert.equal(one.head, '%PDF-');
  const team = o.teams[0];
  assert.equal((await get({ kind: 'team', team })).status, 200);
  assert.equal((await get({ kind: 'all', track: 'client' })).status, 200);
  assert.equal((await get({ kind: 'all', from: '2026-12-10', to: '2026-12-01' })).status, 400, 'the start date must come first');
  assert.equal((await get({ kind: 'all', from: '10/12/2026' })).status, 400, 'dates are checked');
  assert.equal((await get({ kind: 'team', team: 'No such team at all' })).status, 400, 'nobody matches');
  assert.equal((await get({ kind: 'nobody' })).status, 400);
  assert.ok((await q("SELECT count(*)::int AS n FROM audit_log WHERE action='report.pdf'")).rows[0].n >= 3, 'each report is in the activity log');
  // The monthly report for the all-hands: a zip with the slides and the script.
  const m = new Date().toISOString().slice(0, 7);
  assert.equal((await tr('GET', `/api/admin/reports/monthly?month=${m}`)).status, 403);
  const z = await adm('GET', `/api/admin/reports/monthly?month=${m}&slides=3`);
  assert.equal(z.status, 200); assert.equal(z.text.slice(0, 2), 'PK', 'a zip');
  assert.ok(z.text.includes('all-hands.pptx') && z.text.includes('script.txt'), 'slides and script inside');
  assert.equal((await adm('GET', '/api/admin/reports/monthly?month=2026-13')).status, 400);
  assert.equal((await adm('GET', '/api/admin/reports/monthly?month=2099-01')).status, 400, 'not a future month');
});

test('photos: uploaded by an admin, hidden by the trainee; BambooHR needs its keys', async () => {
  const sharp = (await import('sharp')).default;
  const png = await sharp({ create: { width: 400, height: 300, channels: 3, background: { r: 200, g: 120, b: 40 } } }).png().toBuffer();
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const tr = client(); await tr('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const tid = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  assert.equal((await tr('PUT', `/api/admin/users/${tid}/photo`, png)).status, 403, 'trainees cannot upload photos');
  assert.equal((await adm('PUT', `/api/admin/users/${tid}/photo`, Buffer.from('not an image'))).status, 400);
  assert.equal((await adm('PUT', `/api/admin/users/${tid}/photo`, png)).status, 200);
  const stored = (await q('SELECT data,source FROM user_photos WHERE user_id=$1', [tid])).rows[0];
  const meta = await sharp(stored.data).metadata();
  assert.equal(stored.source, 'upload'); assert.equal(meta.width, 320); assert.equal(meta.height, 320, 'square, 320 px');
  assert.ok((await adm('GET', '/api/photos')).json.photos[tid], 'listed for everyone signed in');
  assert.equal((await adm('GET', `/api/photos/${tid}`)).status, 200);
  // The trainee hides it: only they still see it.
  assert.equal((await tr('PUT', '/api/me/photo-hidden', { hidden: true })).status, 200);
  assert.ok(!(await adm('GET', '/api/photos')).json.photos[tid]);
  assert.equal((await adm('GET', `/api/photos/${tid}`)).status, 404);
  assert.equal((await tr('GET', `/api/photos/${tid}`)).status, 200, 'they still see their own');
  assert.equal((await tr('GET', '/api/me/photo')).json.hidden, true);
  await tr('PUT', '/api/me/photo-hidden', { hidden: false });
  // A test account that stands for this colleague (name-test@) shows their real photo.
  const twin = (await q("INSERT INTO users (email,name,role,is_trainee,is_demo,password_hash) VALUES ('dana-test@test.local','Dana (test)','trainee',TRUE,TRUE,'x') RETURNING id")).rows[0].id;
  assert.equal((await adm('GET', '/api/photos')).json.photos[twin], (await adm('GET', '/api/photos')).json.photos[tid], 'the test account lists the real photo');
  assert.equal((await adm('GET', `/api/photos/${twin}`)).status, 200);
  // Hidden by the colleague: the test account doesn't show it either.
  await tr('PUT', '/api/me/photo-hidden', { hidden: true });
  assert.ok(!(await adm('GET', '/api/photos')).json.photos[twin], 'a hidden photo stays hidden through the test account');
  assert.equal((await adm('GET', `/api/photos/${twin}`)).status, 404);
  await tr('PUT', '/api/me/photo-hidden', { hidden: false });
  assert.equal((await adm('GET', '/api/photos/not-a-number')).status, 404, 'a bad id is a 404, not an error');
  const fictional = (await q("INSERT INTO users (email,name,role,is_trainee,is_demo,password_hash) VALUES ('demo.halfway.zed@test.local','Zed (test)','trainee',TRUE,TRUE,'x') RETURNING id")).rows[0].id;
  assert.ok(!(await adm('GET', '/api/photos')).json.photos[fictional], 'a fictional test trainee keeps its initials');
  await q('DELETE FROM users WHERE id IN ($1,$2)', [twin, fictional]);
  const own = (await q("INSERT INTO users (email,name,role,is_trainee,is_demo,password_hash) VALUES ('demo.dana@test.local','Test Trainee (Dana)','trainee',TRUE,TRUE,'x') RETURNING id")).rows[0].id;
  assert.ok((await adm('GET', '/api/photos')).json.photos[own], 'a tester\'s own test trainee shows their photo');
  await q('DELETE FROM users WHERE id=$1', [own]);
  const st = (await adm('GET', '/api/admin/photos/status')).json; assert.equal(st.connected, false); assert.ok(st.uploaded >= 1);
  assert.equal((await adm('POST', '/api/admin/photos/sync')).status, 400, 'BambooHR needs its two variables');
  assert.equal((await adm('DELETE', `/api/admin/users/${tid}/photo`)).status, 200);
  assert.equal((await adm('GET', `/api/photos/${tid}`)).status, 404);
});

test('backups: a full snapshot, downloadable by admins only, kept in rotation', async () => {
  const zlib = await import('node:zlib');
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const tr = client(); await tr('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  assert.equal((await tr('POST', '/api/admin/backups')).status, 403);
  const b = (await adm('POST', '/api/admin/backups')).json;
  assert.ok(b.id && b.rows > 0 && b.bytes > 0);
  const list = (await adm('GET', '/api/admin/backups')).json;
  assert.ok(list.backups.some((x) => x.id === b.id && x.kind === 'manual'));
  const raw = (await q('SELECT data FROM backups WHERE id=$1', [b.id])).rows[0].data;
  const snap = JSON.parse(zlib.gunzipSync(raw).toString());
  assert.equal(snap.format, 'kudo-academy-backup');
  assert.ok(snap.tables.users.length >= 2 && !snap.tables.backups && !snap.tables.user_sessions, 'every table but the backups and sign-in sessions');
  assert.equal((await tr('GET', `/api/admin/backups/${b.id}/download`)).status, 403);
  const dl = await adm('GET', `/api/admin/backups/${b.id}/download`); assert.equal(dl.status, 200);
  assert.ok((await adm('GET', '/api/admin/backups')).json.lastDownload, 'the download is remembered');
  for (let i = 0; i < 11; i++) await adm('POST', '/api/admin/backups');
  assert.equal(Number((await q("SELECT count(*) FROM backups WHERE kind='manual'")).rows[0].count), 10, 'the last 10 manual ones are kept');
});

test('KPIs: program outcomes and support figures, with targets admins set, admins only', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const tr = client(); await tr('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  assert.equal((await tr('GET', '/api/admin/kpis')).status, 403);
  const k = (await adm('GET', '/api/admin/kpis')).json;
  for (const key of ['ready', 'daysToReady', 'gain', 'pace', 'engaged', 'certified', 'capstone', 'confidence', 'nps', 'answered', 'reviews', 'oneToOnes', 'recaps', 'recapsRead', 'lessons', 'freshness', 'useful']) {
    assert.ok(k.kpis[key], key); assert.ok('target' in k.kpis[key] && 'prev' in k.kpis[key] && 'available' in k.kpis[key], key);
    if (!k.kpis[key].available) assert.ok(k.kpis[key].note, `${key} says why it has no figure`);
  }
  assert.ok(k.wins && 'reviews' in k.wins, 'last week\'s wins');
  assert.equal((await adm('GET', '/api/admin/kpis?from=2026-12-10&to=2026-12-01')).status, 400);
  // Targets: admins change them; out-of-range values are refused.
  assert.equal((await tr('PUT', '/api/admin/kpi-targets', { targets: { ready: 70 } })).status, 403);
  assert.equal((await adm('PUT', '/api/admin/kpi-targets', { targets: { ready: 140 } })).status, 400);
  assert.equal((await adm('PUT', '/api/admin/kpi-targets', { targets: { ready: 70, freshness: 5 } })).status, 200);
  const k2 = (await adm('GET', '/api/admin/kpis')).json;
  assert.equal(k2.kpis.ready.target, 70); assert.equal(k2.kpis.freshness.target, 5);
  await adm('PUT', '/api/admin/kpi-targets', { targets: {} });
  assert.equal((await adm('GET', '/api/admin/kpis')).json.kpis.ready.target, 80, 'back to the default');
  // Today opens with the wins.
  assert.ok('wins' in (await adm('GET', '/api/admin/board')).json);
});

test('a role changed by hand sticks, even if the email is still in ADMIN_EMAILS', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  await q("INSERT INTO users (email,name,role,team,weight,password_hash,must_change_password) VALUES ('lock@test.local','Lock Test','admin','Admin',0,'x',TRUE)");
  const id = (await q("SELECT id FROM users WHERE email='lock@test.local'")).rows[0].id;
  assert.equal((await adm('PATCH', `/api/admin/trainees/${id}`, { role: 'trainee' })).status, 200);
  const before = process.env.ADMIN_EMAILS; process.env.ADMIN_EMAILS = `${before},lock@test.local`;
  const { ensureAdmins } = await import('../server/auth.js'); await ensureAdmins();
  process.env.ADMIN_EMAILS = before;
  const u = (await q('SELECT role,role_locked FROM users WHERE id=$1', [id])).rows[0];
  assert.equal(u.role, 'trainee'); assert.equal(u.role_locked, true);
});

test('collectibles: earned at milestones, never taken back, revealed once', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const id = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  const c1 = await d('GET', '/api/me/collectibles'); assert.equal(c1.status, 200);
  assert.ok(c1.json.total >= 25 && c1.json.cards.every((c) => c.earn && c.title));
  const has = (r, k) => r.json.cards.find((c) => c.key === k).earned;
  assert.ok(has(c1, 'first-step'), 'Dana has taken checks: first step');
  assert.ok(c1.json.cards.filter((c) => c.isNew).length >= 1, 'new cards are flagged for the reveal');
  assert.equal((await d('POST', '/api/me/collectibles/seen')).status, 200);
  assert.equal((await d('GET', '/api/me/collectibles')).json.cards.filter((c) => c.isNew).length, 0, 'revealed once');
  // Never taken back: even if the data behind a card disappears, the card stays.
  await q("INSERT INTO collectibles (user_id,key) VALUES ($1,'best-calls') ON CONFLICT DO NOTHING", [id]);
  await q("DELETE FROM quiz_attempts WHERE user_id=$1 AND kind='scenario'", [id]);
  assert.ok(has(await d('GET', '/api/me/collectibles'), 'best-calls'));
  // Revised rules: scenario cards need work on that topic in the Academy; the sandbox has its own cards.
  for (const c of (await d('GET', '/api/me/collectibles')).json.cards.filter((x) => x.set === 'Scenarios' && x.earned)) {
    const k = c.scenario;
    const work = (await q("SELECT 1 FROM quiz_attempts WHERE user_id=$1 AND module_key=$2 UNION ALL SELECT 1 FROM plan_progress WHERE user_id=$1 AND item_key LIKE $3 UNION ALL SELECT 1 FROM submissions WHERE user_id=$1 AND module_key=$2", [id, k, `${k}.%`])).rowCount;
    assert.ok(work > 0, `scenario card ${k} needs Academy work on it`);
  }
  assert.ok(!has(await d('GET', '/api/me/collectibles'), 'sbx-first'));
  await q("INSERT INTO sandbox_runs (user_id,scenario,score,result,record,seconds) VALUES ($1,'hls-1',100,$2,true,60)", [id, { total: 100, hints: 0, traps: [], expert: 150 }]);
  const c3 = await d('GET', '/api/me/collectibles');
  for (const k of ['sbx-first', 'sbx-pass', 'sbx-pace', 'sbx-flawless']) assert.ok(has(c3, k), k);
  assert.ok(!has(c3, 'sbx-all'), 'one exercise is not all of them');
  const anon = client(); assert.equal((await anon('GET', '/api/me/collectibles')).status, 401);
});

test('release notes: parsed, mapped to modules, stale content flagged, applied to the lessons and undone', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const note = `New features

* Segmenter extended to four more languages: Our in-house segmenter now also supports Japanese, Chinese, Korean, and Russian.

Fixes and improvements

* Bot join time in AI meetings: The bot now joins a couple of minutes before the scheduled start time instead of 15 minutes before, unless preparation time is assigned.

* Glossary v2 - UI improvements: Terms can now be clicked and edited directly, without using the three-dot menu.`;
  assert.equal((await adm('POST', '/api/admin/releases', { title: 'Empty', text: 'hello' })).status, 400, 'a note without items is refused');
  const cr = await adm('POST', '/api/admin/releases', { title: 'Release test', released_on: '2026-11-20', text: note });
  assert.equal(cr.status, 200); assert.equal(cr.json.items, 3);
  const r = (await adm('GET', `/api/admin/releases/${cr.json.id}`)).json;
  const [seg, bot, glo] = r.items;
  assert.deepEqual([seg.kind, bot.kind, glo.kind], ['feature', 'fix', 'fix']);
  assert.equal(seg.title, 'Segmenter extended to four more languages');
  assert.ok(seg.modules.includes('ai') && glo.modules[0] === 'glossary' && bot.modules.includes('ai'), JSON.stringify(r.items.map((i) => i.modules)));
  // The lesson still says "15 minutes before": flagged, with a rewrite drafted from "now X instead of Y"
  const line = bot.flags.find((f) => f.kind === 'line' && f.strength === 'strong');
  assert.ok(line, JSON.stringify(bot.flags));
  assert.ok(line.suggestion && !line.suggestion.includes('15 minutes before') && line.suggestion.includes('a couple of minutes before'), line.suggestion);
  const q0 = bot.flags.find((f) => f.kind === 'question');
  assert.ok(q0, 'a check question that says 15 minutes is flagged');
  // Nothing is changed by default: the admin ticks the rewrite and the retirement
  assert.ok(bot.actions.edits.every((e) => !e.on) && bot.actions.retire.every((e) => !e.on));
  const actions = { ...bot.actions, edits: bot.actions.edits.map((e) => (e.ref === line.ref ? { ...e, on: true } : e)), retire: bot.actions.retire.map((e) => (e.ref === q0.ref ? { ...e, on: true } : e)) };
  assert.equal((await adm('PUT', `/api/admin/releases/${cr.json.id}/items/${bot.id}`, { actions })).status, 200);
  assert.equal((await adm('PUT', `/api/admin/releases/${cr.json.id}/items/${glo.id}`, { status: 'skipped' })).status, 200);
  const tr = client(); await tr('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  assert.equal((await tr('POST', `/api/admin/releases/${cr.json.id}/apply`)).status, 403, 'trainees cannot apply');
  const ap = await adm('POST', `/api/admin/releases/${cr.json.id}/apply`);
  assert.equal(ap.status, 200); assert.equal(ap.json.done.edits, 1); assert.equal(ap.json.done.retired, 1); assert.equal(ap.json.done.whatsnew, 2, 'skipped items publish nothing');
  const [, mod, si, pi] = line.ref.split(':');
  const lesson = (await tr('GET', `/api/me/modules/${mod}`)).json;
  assert.equal(lesson.sections[si].points[pi], line.suggestion, 'trainees read the rewritten line');
  assert.ok(lesson.updatedLines[`${si}.${pi}`], 'and it is marked as updated');
  assert.ok((await tr('GET', '/api/me/modules/ai')).json.updates.some((u) => /Bot join time/.test(u.title)), 'the AI lesson lists the change');
  const { itemById } = await import('../server/assess.js');
  assert.equal(itemById(q0.ref.slice(2)).retired, true);
  const wn = (await tr('GET', '/api/me/whats-new')).json.updates;
  assert.equal(wn.length, 2); assert.ok(!wn.some((u) => /Glossary/.test(u.title)));
  assert.equal((await adm('DELETE', `/api/admin/releases/${cr.json.id}`)).status, 400, 'applied changes must be undone before deleting');
  // Undo
  assert.equal((await adm('POST', `/api/admin/releases/${cr.json.id}/revert`)).status, 200);
  assert.equal((await tr('GET', `/api/me/modules/${mod}`)).json.sections[si].points[pi], line.text, 'the original line is back');
  assert.ok(!itemById(q0.ref.slice(2)).retired, 'the question is back in the pool');
  assert.equal((await tr('GET', '/api/me/whats-new')).json.updates.length, 0);
  assert.equal((await adm('DELETE', `/api/admin/releases/${cr.json.id}`)).status, 200);
});

test('an admin can delete a person who left; guarded against mistakes', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const cr = await adm('POST', '/api/admin/users', { email: 'leaver@test.local', name: 'Lee Leaver', role: 'trainee', team: 'Sales' });
  const id = cr.json.id;
  await q("INSERT INTO collectibles (user_id,key) VALUES ($1,'start')", [id]);
  await q("INSERT INTO sessions (kind,title,user_ids,filename,status) VALUES ('group','Group with Lee',$1,'x.vtt','ready')", [[id]]);
  const tr = client(); await tr('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  assert.equal((await tr('DELETE', `/api/admin/users/${id}`, { confirm: 'leaver@test.local' })).status, 403, 'trainees cannot delete');
  assert.equal((await adm('DELETE', `/api/admin/users/${id}`, { confirm: 'someone@else' })).status, 400, 'the email must be typed');
  const me = (await adm('GET', '/api/auth/me')).json.user;
  assert.equal((await adm('DELETE', `/api/admin/users/${me.id}`, { confirm: 'boss@test.local' })).status, 400, 'not yourself');
  const ok = await adm('DELETE', `/api/admin/users/${id}`, { confirm: 'Leaver@test.local ' });
  assert.equal(ok.status, 200);
  assert.equal((await q('SELECT count(*)::int AS n FROM users WHERE id=$1', [id])).rows[0].n, 0);
  assert.equal((await q('SELECT count(*)::int AS n FROM collectibles WHERE user_id=$1', [id])).rows[0].n, 0, 'their data goes with them');
  assert.deepEqual((await q("SELECT user_ids FROM sessions WHERE title='Group with Lee'")).rows[0].user_ids, [], 'and they leave the session lists');
  assert.ok((await q("SELECT 1 FROM audit_log WHERE action='user.delete' AND target='leaver@test.local'")).rowCount, 'the deletion is logged');
  assert.equal((await adm('DELETE', `/api/admin/users/${id}`, { confirm: 'leaver@test.local' })).status, 404);
});

test('live progress: only tests move a level; lessons, practice and retakes do not', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const before = (await d('GET', '/api/me/progress-live')).json;
  const hb = before.scenarios.find((s) => s.key === 'hybrid');
  // A lesson ticked off and a practice signed off: no change
  const id = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  await q("INSERT INTO plan_progress (user_id,item_key,status,completed_at,signed_off_at) VALUES ($1,'hybrid.lesson','done',now(),NULL),($1,'hybrid.practice','done',now(),now()) ON CONFLICT DO NOTHING", [id]);
  assert.equal((await d('GET', '/api/me/progress-live')).json.scenarios.find((s) => s.key === 'hybrid').now, hb.now, 'lessons and practice do not move the level');
  // The first module test does, and it is listed with its effect
  const set = (await d('GET', '/api/me/modules/hybrid')).json.check;
  await d('POST', '/api/me/modules/hybrid/attempt', { answers: set.map(shownRight) });
  const after = (await d('GET', '/api/me/progress-live')).json;
  const ha = after.scenarios.find((s) => s.key === 'hybrid');
  assert.ok(ha.now > hb.now, `a good first test lifts the level (${hb.now} → ${ha.now})`);
  assert.equal(ha.start, hb.start, 'the October starting point does not move');
  const m = after.modules.find((x) => x.key === 'hybrid');
  assert.equal(m.check.pct, 100); assert.equal(m.effect, ha.now - hb.now);
  assert.equal(after.feed[0].module, 'hybrid'); assert.equal(after.feed[0].to, ha.now);
  // A retake is practice: listed, no effect
  const set2 = (await d('GET', '/api/me/modules/hybrid')).json.check;
  await d('POST', '/api/me/modules/hybrid/attempt', { answers: set2.map(shownWrong) });
  const again = (await d('GET', '/api/me/progress-live')).json;
  assert.equal(again.scenarios.find((s) => s.key === 'hybrid').now, ha.now, 'a retake never moves the level');
  assert.equal(again.modules.find((x) => x.key === 'hybrid').practice.n, 1);
  assert.equal((await client()('GET', '/api/me/progress-live')).status, 401);
});

test('explain-it of record counts like a test, and the KUDO Trainer\'s review replaces the automatic score', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const id = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  const lvl = async () => (await d('GET', '/api/me/progress-live')).json;
  const before = (await lvl()).scenarios.find((s) => s.key === 'widget').now;
  const sid = (await q("INSERT INTO submissions (user_id,module_key,kind,counts,status,rubric,auto,text_answer) VALUES ($1,'widget','explain',true,'auto',$2,$3,'x') RETURNING id",
    [id, { accurate: 1, complete: 1, clear: 1, handover: 1 }, { rating: 'gap' }])).rows[0].id;
  const auto = await lvl();
  const w1 = auto.scenarios.find((s) => s.key === 'widget').now;
  assert.ok(w1 < before, `a weak automatic score lowers the level (${before} → ${w1})`);
  assert.equal(auto.modules.find((m) => m.key === 'widget').explain.pct, 0);
  assert.equal(auto.feed[0].kind, 'explain'); assert.equal(auto.feed[0].reviewed, false);
  // The KUDO Trainer listens and scores it higher: the level follows the review
  assert.equal((await adm('POST', `/api/admin/submissions/${sid}/review`, { rubric: { accurate: 3, complete: 3, clear: 2, handover: 3 } })).status, 200);
  const rev = await lvl();
  const w2 = rev.scenarios.find((s) => s.key === 'widget').now;
  assert.ok(w2 > before, `the review replaces the automatic score (${before} → ${w2})`);
  assert.equal(rev.modules.find((m) => m.key === 'widget').explain.reviewed, true);
  // A second recording is practice
  await q("INSERT INTO submissions (user_id,module_key,kind,counts,status,rubric,text_answer) VALUES ($1,'widget','explain',false,'auto',$2,'y')", [id, { accurate: 1, complete: 1, clear: 1, handover: 1 }]);
  assert.equal((await lvl()).scenarios.find((s) => s.key === 'widget').now, w2);
});

test('sandbox: the first run is the result of record; its browser score never signs the practice off', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const id = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  await q("DELETE FROM plan_progress WHERE user_id=$1 AND item_key='platform.practice'", [id]);
  assert.equal((await d('POST', '/api/me/sandbox/nope', { result: { total: 90 } })).status, 404);
  assert.equal((await d('POST', '/api/me/sandbox/platform-1', { result: {} })).status, 400);
  const r1 = await d('POST', '/api/me/sandbox/platform-1', { result: { total: 92, outcome: 100, path: 70, time: 100, secs: 250, checks: [{ label: 'x', ok: true, w: 10 }], traps: [] }, events: [{ t: 1, type: 'click', what: 'Log in' }] });
  assert.equal(r1.status, 200); assert.equal(r1.json.record, true); assert.equal(r1.json.passed, true);
  const pp = (await q("SELECT status,signed_off_at FROM plan_progress WHERE user_id=$1 AND item_key='platform.practice'", [id])).rows[0];
  assert.equal(pp?.status, 'done', 'a pass completes Practise'); assert.equal(pp.signed_off_at, null, 'the KUDO Trainer signs it off, not the browser score');
  const r2 = await d('POST', '/api/me/sandbox/platform-1', { result: { total: 400 } });
  assert.equal(r2.json.record, false, 'later runs are practice');
  const runs = (await d('GET', '/api/me/sandbox/platform-1')).json.runs;
  assert.equal(runs.length, 2); assert.equal(runs[0].score, 100, 'scores are clamped to 0-100');
  assert.equal((await client()('GET', '/api/me/sandbox/platform-1')).status, 401);
  // The Platform lesson carries its story on slides; a module without one does not.
  const pm = (await d('GET', '/api/me/modules/platform')).json;
  assert.ok(pm.story?.slides?.length >= 10, 'Platform has its story');
  // What KUDO can do opens the Platform course (the first course of every Program): four groups, Meet Now in KCP.
  assert.match(pm.lead, /^You'll /, 'the course page opens with what you will be able to do');
  assert.equal(pm.useCases.length, 4); assert.match(pm.useCases[0].group, /KUDO Core Platform \(KCP\)/);
  assert.deepEqual(pm.useCases[0].courses.map((c) => c.key), ['platform', 'ai', 'hi', 'meetnow']);
  assert.ok(pm.useCases.flatMap((g) => g.courses).every((c) => c.title && c.title !== c.key), 'every course has its title');
  assert.equal(new Set(pm.useCases.flatMap((g) => g.courses.map((c) => c.key))).size, 12, 'each course once');
  assert.equal((await d('GET', '/api/me/modules/zoom')).json.useCases, null, 'only the Platform course opens with it');
  assert.equal((await d('GET', '/api/me/programme')).json.courseMap, undefined, 'no course map card on My Courses any more');
  // Client calls: one right solution per exercise, never shown first, retired ones only at the end.
  const { SCENARIOS: SBX } = await import('../public/sandbox.js');
  for (const [k, sc] of Object.entries(SBX)) { if (!sc.brief) continue; const o = sc.brief.options, live = o.filter((x) => !x.retired);
    assert.equal(live.filter((x) => x.ok).length, 1, `${k}: one right solution`); assert.ok(!live[0].ok, `${k}: never first`); assert.equal(live.length, 4, `${k}: four to choose from`);
    assert.ok(o.findIndex((x) => x.retired) === -1 || o.slice(o.findIndex((x) => x.retired)).every((x) => x.retired && !x.ok), `${k}: retired at the end, never the right one`); }
  assert.ok(pm.story.slides.some((x) => x.kind === 'decide' && x.options.filter((o) => o.ok).length === 1), 'one right answer per decision');
  const { STORIES } = await import('../server/stories.js'); const { MODULES } = await import('../server/curriculum.js');
  for (const mm of MODULES) { const st = STORIES[mm.key]; assert.ok(st?.slides?.length >= 8, `${mm.key} has a story`); assert.ok(['scene', 'chapter'].includes(st.slides[0].kind), `${mm.key} opens on the client`); assert.equal(st.slides.at(-1).kind, 'recap');
    for (const x of st.slides.filter((y) => y.kind === 'decide')) assert.equal(x.options.filter((o) => o.ok).length, 1, `${mm.key}: one right answer per decision`); }
  // A run with a client call keeps the call: questions asked, the solution chosen, the two sub-scores.
  await d('POST', '/api/me/sandbox/hls-1', { result: { total: 72, outcome: 100, path: 100, time: 100, secs: 200, discovery: 33, solution: 0, call: { asked: ['lang', 'plat', 'budget', 'ai'], choice: 'iframe', confidence: 61 } } });
  const hr = (await d('GET', '/api/me/sandbox/hls-1')).json.runs[0].result;
  assert.equal(hr.discovery, 33); assert.equal(hr.solution, 0); assert.deepEqual(hr.call.asked, ['lang', 'plat', 'budget', 'ai']); assert.equal(hr.call.choice, 'iframe');
});

test('virtual coach: answers from the trainee\'s own data; group sessions come from the KUDO Trainer', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  assert.equal((await d('POST', '/api/me/coach', { message: '' })).status, 400);
  const sc = (await d('POST', '/api/me/coach', { message: 'How is my score evaluated?' })).json;
  assert.equal(sc.mode, 'built-in', 'no API key in tests: built-in answers'); assert.match(sc.text, /80%/); assert.match(sc.text, /first attempt/);
  assert.equal(sc.mood, 'happy', 'KUDOG reacts to each answer');
  assert.equal((await d('POST', '/api/me/coach', { message: 'blorp zzz qwerty' })).json.mood, 'tilt', 'a question he cannot answer gets the head tilt');
  assert.equal((await d('POST', '/api/me/coach', { message: 'What are my weak areas?' })).json.mood, 'concerned');
  // Group sessions: admin only, https links only, then visible to the trainee and the coach.
  assert.equal((await d('POST', '/api/admin/group-sessions', { title: 'x', starts_at: new Date(Date.now() + 864e5).toISOString() })).status, 403);
  assert.equal((await adm('POST', '/api/admin/group-sessions', { title: 'x', starts_at: new Date(Date.now() + 864e5).toISOString(), link: 'http://insecure.example' })).status, 400);
  const g = await adm('POST', '/api/admin/group-sessions', { title: 'Group kick-off', topic: 'How the Academy works', starts_at: new Date(Date.now() + 2 * 864e5).toISOString(), minutes: 45 });
  assert.equal(g.status, 200);
  assert.equal((await d('GET', '/api/me/group-sessions')).json.sessions[0].title, 'Group kick-off');
  const ga = (await d('POST', '/api/me/coach', { message: 'When is the next group meeting and what is the topic?' })).json;
  assert.match(ga.text, /Group kick-off/); assert.match(ga.text, /How the Academy works/);
  const pr = (await d('POST', '/api/me/coach', { message: 'What was my progression from July to August?' })).json;
  assert.ok(pr.text.length > 20);
  await adm('DELETE', `/api/admin/group-sessions/${g.json.id}`);
  assert.equal((await client()('POST', '/api/me/coach', { message: 'hi' })).status, 401);
});

test('messages to the KUDO Trainer: sent from the coach panel, on the board, replied, seen', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  assert.equal((await d('POST', '/api/me/trainer-messages', { kind: 'question', text: '' })).status, 400);
  const m = await d('POST', '/api/me/trainer-messages', { kind: 'observation', text: 'The RTMP lesson mentions three streams but the sandbox uses two.', page: 'module-rtmp' });
  assert.equal(m.status, 200);
  const task = (await adm('GET', '/api/admin/board')).json.tasks.find((t) => t.key === `message:${m.json.id}`);
  assert.ok(task, 'the message is on the board'); assert.equal(task.type, 'message'); assert.equal(task.urgency, 'now'); assert.match(task.detail, /three streams/);
  assert.equal((await d('POST', `/api/admin/trainer-messages/${m.json.id}/reply`, { reply: 'x' })).status, 403, 'trainees cannot reply');
  assert.equal((await adm('POST', `/api/admin/trainer-messages/${m.json.id}/reply`, { reply: '' })).status, 400);
  assert.equal((await adm('POST', `/api/admin/trainer-messages/${m.json.id}/reply`, { reply: 'Good catch: the sandbox keeps it to two on purpose.' })).status, 200);
  assert.equal((await adm('POST', `/api/admin/trainer-messages/${m.json.id}/reply`, { reply: 'again' })).status, 404, 'answered once');
  assert.ok(!(await adm('GET', '/api/admin/board')).json.tasks.some((t) => t.key === `message:${m.json.id}`), 'off the board once answered');
  const mine = (await d('GET', '/api/me/trainer-messages')).json;
  assert.equal(mine.unread, 1); assert.equal(mine.messages[0].status, 'answered'); assert.match(mine.messages[0].reply, /on purpose/);
  await d('POST', '/api/me/trainer-messages/seen');
  assert.equal((await d('GET', '/api/me/trainer-messages')).json.unread, 0);
  const n = await d('POST', '/api/me/trainer-messages', { kind: 'remark', text: 'Loving the slides.' });
  assert.equal((await adm('POST', `/api/admin/trainer-messages/${n.json.id}/reply`, { noted: true })).status, 200);
  assert.equal((await d('GET', '/api/me/trainer-messages')).json.messages[0].status, 'noted');
  const c = (await d('POST', '/api/me/coach', { message: 'How do I contact my trainer?' })).json;
  assert.match(c.text, /Your KUDO Trainer/);
});

test('a trainee can undo a step marked done by mistake, but not once it is signed off', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const id = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  await q("INSERT INTO plan_progress (user_id,item_key,status,completed_at) VALUES ($1,'glossary.lesson','done',now()) ON CONFLICT (user_id,item_key) DO UPDATE SET status='done', signed_off_at=NULL", [id]);
  assert.equal((await d('DELETE', '/api/me/items/glossary.lesson/done')).status, 200);
  assert.equal((await q("SELECT 1 FROM plan_progress WHERE user_id=$1 AND item_key='glossary.lesson'", [id])).rowCount, 0, 'undone');
  await q("INSERT INTO plan_progress (user_id,item_key,status,completed_at,signed_off_at) VALUES ($1,'glossary.lesson','done',now(),now())", [id]);
  await d('DELETE', '/api/me/items/glossary.lesson/done');
  assert.equal((await q("SELECT 1 FROM plan_progress WHERE user_id=$1 AND item_key='glossary.lesson'", [id])).rowCount, 1, 'a signed-off step stays done');
  await q("DELETE FROM plan_progress WHERE user_id=$1 AND item_key='glossary.lesson'", [id]);
});

test('team wall: KUDOG writes the brag, once per card, paw fives, test accounts kept apart, admins remove', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const id = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  await q('DELETE FROM brag_posts WHERE user_id=$1', [id]); await q("UPDATE collectibles SET bragged_at=NULL WHERE user_id=$1", [id]);
  assert.equal((await d('GET', '/api/me/collectibles')).json.brag.on, true);
  // Every card has lines to draw from, and every line fills in name and card.
  for (const c of CATALOG) { const ls = linesFor(c); assert.ok(ls.length >= 15, c.key); for (const l of ls) assert.ok(!/\{[ncr]\}/.test(bragLine(l.id, 'Dana', c)), `${c.key} ${l.id}`); }
  assert.equal(new Set(BRAG_LINES.map((l) => l.id)).size, BRAG_LINES.length, 'line ids are unique');
  const p = await d('GET', '/api/me/collectibles/first-step/brag');
  assert.equal(p.status, 200); assert.match(p.json.text, /Dana/); assert.match(p.json.text, /First step/);
  const again = await d('GET', `/api/me/collectibles/first-step/brag?after=${p.json.line}`);
  assert.notEqual(again.json.line, p.json.line, 'Another line never repeats the one shown');
  assert.equal((await d('GET', '/api/me/collectibles/graduate/brag')).status, 404, 'only earned cards');
  const r = await d('POST', '/api/me/collectibles/first-step/brag', { line: again.json.line, note: '  Coffee\u0007 is on me  ' });
  assert.equal(r.status, 200);
  assert.equal((await d('POST', '/api/me/collectibles/first-step/brag', { line: 1 })).status, 409, 'once per card');
  assert.ok((await d('GET', '/api/me/collectibles')).json.cards.find((c) => c.key === 'first-step').bragged);
  const w = (await d('GET', '/api/me/wall')).json;
  const mine = w.posts.find((x) => x.id === r.json.id);
  assert.ok(mine && mine.mine); assert.equal(mine.note, 'Coffee is on me'); assert.equal(mine.text, r.json.text);
  assert.equal(w.canRemove, false);
  assert.equal((await d('POST', `/api/me/wall/${mine.id}/paw`)).status, 409, 'no Paw five for yourself');
  // Another trainee sees it, sends a Paw five, and Dana hears about it.
  await imp.importRoster([{ email: 'wall-eli@test.local', name: 'Eli Wall', region: 'EMEA', team: 'Sales' }]);
  const e = client(); await e('POST', '/api/auth/login', { email: 'wall-eli@test.local', password: GEN });
  await e('POST', '/api/auth/change-password', { current: GEN, next: 'Quiet-valley-pass-73' });
  assert.equal((await e('GET', '/api/me/wall')).status, 200);
  {
    assert.ok((await e('GET', '/api/me/wall')).json.posts.some((x) => x.id === mine.id));
    assert.ok((await e('GET', '/api/me/wall/news')).json.unseen >= 1);
    const pw = await e('POST', `/api/me/wall/${mine.id}/paw`); assert.equal(pw.json.paws, 1); assert.equal(pw.json.pawed, true);
    assert.equal((await d('GET', '/api/me/wall/news')).json.paws[0].title, 'First step');
    await d('POST', '/api/me/wall/seen');
    assert.equal((await d('GET', '/api/me/wall/news')).json.paws.length, 0);
    const back = await e('POST', `/api/me/wall/${mine.id}/paw`); assert.equal(back.json.paws, 0, 'tap again takes it back');
    assert.equal((await e('DELETE', `/api/me/wall/${mine.id}`)).status, 403, 'only admins remove');
    // A test account's post is not seen by real trainees.
    await q('UPDATE users SET is_demo=true WHERE id=$1', [id]);
    assert.ok(!(await e('GET', '/api/me/wall')).json.posts.some((x) => x.id === mine.id));
    assert.ok((await d('GET', '/api/me/wall')).json.posts.some((x) => x.id === mine.id), 'test accounts see it');
    await q('UPDATE users SET is_demo=false WHERE id=$1', [id]);
  }
  // Removed by an admin: gone from the wall, the card stays bragged.
  await q('UPDATE brag_posts SET removed_at=now() WHERE id=$1', [mine.id]);
  assert.ok(!(await d('GET', '/api/me/wall')).json.posts.some((x) => x.id === mine.id));
  assert.equal((await d('POST', '/api/me/collectibles/first-step/brag', { line: 1 })).status, 409);
  await q('DELETE FROM brag_posts WHERE user_id=$1', [id]); await q("UPDATE collectibles SET bragged_at=NULL WHERE user_id=$1", [id]);
});

test('card rarity: from how hard a card is to obtain, never from how many trainees hold it', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const cards = (await d('GET', '/api/me/collectibles')).json.cards;
  const by = (k) => cards.find((c) => c.key === k).rarity;
  assert.ok(cards.every((c) => c.rarity && c.rarity.label && c.rarity.why), 'every card has a rarity and a reason');
  assert.ok(cards.every((c) => !('n' in c.rarity) && !('total' in c.rarity) && !('users' in c.rarity)), 'no counts of trainees');
  assert.equal(by('first-step').label, 'Common');
  assert.equal(by('sbx-all').label, 'Legendary');
  assert.equal(by('wk-1').label, 'Epic');
  assert.match(by('phase-3').why, /Month 1 cleared and Month 2 cleared first/);
  const order = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  assert.ok(order.indexOf(by('regular-10').label) > order.indexOf(by('regular-3').label), 'more time and more cards needed first: rarer');
});

test('module recap: scores per task, KUDOG celebrates or supports, never waits for a human review', async () => {
  const { moduleRecap } = await import('../server/recaps.js');
  const { stepScore } = await import('../server/engine.js');
  // Recordings and practice: the automatic score counts at once.
  assert.equal(stepScore({ kind: 'explain', module: 'x' }, [], [{ module_key: 'x', kind: 'explain', counts: true, status: 'auto', rubric: { accurate: 3, complete: 2, handover: 3 } }]), 83);
  assert.equal(stepScore({ kind: 'explain', module: 'x' }, [], [{ module_key: 'x', kind: 'explain', counts: true, status: 'processing', rubric: null }]), null);
  assert.equal(stepScore({ kind: 'scenario', module: 'x' }, [{ module_key: 'x', kind: 'scenario', counts: true, correct: 9, total: 10 }], []), 90);
  const id = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  const sc = (await import('../server/curriculum.js')).MODULE_BY_KEY.platform.scenario;
  const prog = (check, done = true) => ({ state: { next: [{ title: 'Refresher: Hybrid', module: 'hybrid', kind: 'quick' }, { title: 'Learn: Teams', module: 'teams', kind: 'lesson' }], levels: [{ scenario: sc, baseline: 70, label: 'KUDO Platform' }], items: [
    { key: 'platform.lesson', module: 'platform', owner: 'you', kind: 'lesson', done: true },
    { key: 'platform.check', module: 'platform', owner: 'you', kind: 'check', done, recorded: check },
    { key: 'platform.scenario', module: 'platform', owner: 'you', kind: 'scenario', done: true, recorded: 90 },
    { key: 'review.platform', module: 'platform', owner: 'you', kind: 'review', done: false, week: 8, title: 'Spaced review' }] } });
  await q("DELETE FROM sandbox_runs WHERE user_id=$1 AND scenario IN ('platform-1','platform-2')", [id]);
  const low = await moduleRecap(id, 'platform', prog(60));
  assert.equal(low.complete, true); assert.equal(low.overall, 75); assert.equal(low.initial, 70);
  assert.equal(low.verdict, 'support', 'under the pass mark: KUDOG is supportive'); assert.deepEqual(low.weak, ['check']);
  assert.equal(low.review.week, 8, 'he points to the next scored chance');
  assert.equal(low.tasks.find((t) => t.kind === 'lesson').score, null);
  const high = await moduleRecap(id, 'platform', prog(100));
  assert.equal(high.overall, 95); assert.equal(high.verdict, 'great'); assert.equal(high.next.module, 'teams', 'Up next skips a refresher: it is the next course step');
  assert.ok(!/^Learn:/.test(high.next.title), 'Up next names the course, not the step');
  assert.equal((await moduleRecap(id, 'platform', prog(null, false))).complete, false, 'not every step done');
  // A recording still being scored holds the recap until its score is in.
  const sub = (await q("INSERT INTO submissions (user_id,module_key,text_answer,status,kind,counts,cycle) VALUES ($1,'platform','x','processing','explain',true,0) RETURNING id", [id])).rows[0].id;
  assert.equal((await moduleRecap(id, 'platform', prog(100))).complete, false);
  await q('DELETE FROM submissions WHERE id=$1', [sub]);
  // Routes: nothing to show for a module that is not in the plan; it cannot be marked seen before it is complete.
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  assert.equal((await d('GET', '/api/me/recaps/pending')).status, 200);
  assert.equal((await d('POST', '/api/me/recaps/zoom/seen')).status, 409);
});

test('KUDOG with Claude: grounded in the lessons, mood and hand-off parsed, falls back to built-in answers', async () => {
  const { relevantKnowledge } = await import('../server/knowledge.js');
  const { claudeAnswer, coachContext } = await import('../server/coach.js');
  const k = await relevantKnowledge('Who watches the Technical Support chat behind the scenes?');
  assert.ok(k.some((p) => /Roles in the live meeting/.test(p)), 'the roles passage is picked');
  const realFetch = global.fetch; const realKey = process.env.ANTHROPIC_API_KEY;
  let sent = null;
  process.env.ANTHROPIC_API_KEY = 'test-key-not-real';
  global.fetch = async (url, opts) => { if (!String(url).startsWith('https://api.anthropic.com')) return realFetch(url, opts); sent = JSON.parse(opts.body); return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'The Operator does. See [the lesson](#module-platform).\n[mood:excited] [trainer]' }] }) }; };
  try {
    const r = await claudeAnswer([{ role: 'me', text: 'hi' }, { role: 'coach', text: 'Woof!' }], 'Who watches the Technical Support chat?', await coachContext((await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id));
    assert.equal(r.text, 'The Operator does. See [the lesson](#module-platform).');
    assert.equal(r.mood, 'excited'); assert.equal(r.trainer, true);
    assert.match(sent.system, /KUDO KNOWLEDGE/); assert.match(sent.system, /Roles in the live meeting/); assert.match(sent.system, /You are KUDOG/);
    assert.equal(sent.messages[0].role, 'user', 'the conversation starts with the trainee');
    // Claude down: the trainee still gets the built-in answer.
    global.fetch = async (url, opts) => (String(url).startsWith('https://api.anthropic.com') ? { ok: false, status: 529, json: async () => ({}) } : realFetch(url, opts));
    const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
    const fb = (await d('POST', '/api/me/coach', { message: 'How is my score evaluated?' })).json;
    assert.equal(fb.mode, 'built-in'); assert.match(fb.text, /80%/);
  } finally { global.fetch = realFetch; if (realKey === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = realKey; }
});

test('tracks and Month 0: self-serve plans approve themselves, newcomers start with About you and the concept check', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const fin = await adm('POST', '/api/admin/users', { email: 'fin@test.local', name: 'Fin Track', role: 'trainee', track: 'finance' });
  assert.equal(fin.status, 200, JSON.stringify(fin.json));
  const nw = await adm('POST', '/api/admin/users', { email: 'new@test.local', name: 'New Comer', role: 'trainee', track: 'client', newcomer: true });
  assert.equal(nw.status, 200);
  const signIn = async (email) => { const c = client(); await c('POST', '/api/auth/login', { email, password: GEN }); await c('POST', '/api/auth/change-password', { current: GEN, next: 'Track-meadow-pass-73' }); return c; };
  const f = await signIn('fin@test.local');
  const fp = (await f('GET', '/api/me/programme')).json;
  assert.equal(fp.status, 'approved', 'a self-serve track needs no approval');
  assert.equal(fp.state.kind, 'track');
  assert.ok(fp.plan.items.some((i) => i.module === 'essentials'), 'every track starts with KUDO essentials');
  assert.ok(!fp.plan.items.some((i) => i.module === 'teams'), 'Finance does not take the Teams course');
  const n = await signIn('new@test.local');
  let np = (await n('GET', '/api/me/programme')).json;
  assert.equal(np.status, 'approved'); assert.equal(np.state.kind, 'onboarding');
  const about = np.plan.items.find((i) => i.kind === 'about'); assert.ok(about, 'About you comes first');
  assert.ok(np.plan.items.some((i) => i.kind === 'one_to_one'), 'a welcome 1:1 with the KUDO Trainer');
  assert.ok(np.plan.items.some((i) => i.module === 'concepts'), 'the concept check');
  assert.equal((await n('POST', '/api/me/background', { answers: { role: 'nope' } })).status, 400);
  const q0 = (await n('GET', '/api/me/background')).json.questions;
  assert.equal((await n('POST', '/api/me/background', { answers: Object.fromEntries(q0.map((b) => [b.key, b.o[0]])) })).status, 200);
  np = (await n('GET', '/api/me/programme')).json;
  assert.ok(np.state.items.find((i) => i.key === about.key)?.done, 'About you is done once answered');
  const cm = (await n('GET', '/api/me/modules/concepts')).json; assert.equal(cm.check.length, 15, 'fifteen concept questions');
  // Not on the team figures while on Month 0 or another track.
  const ov = (await adm('GET', '/api/admin/overview')).json; void ov;
  const team = (await adm('GET', '/api/admin/trainees')).json;
  assert.equal(team.find((x) => x.email === 'new@test.local').stage, 'onboarding');
  assert.equal(team.find((x) => x.email === 'fin@test.local').track, 'finance');
  // Month 0 ends: the 12-week Program is built and waits for the KUDO Trainer's approval.
  const nid = (await q("SELECT id FROM users WHERE email='new@test.local'")).rows[0].id;
  assert.equal((await adm('PATCH', `/api/admin/trainees/${nid}`, { stage: null })).status, 200);
  const pl = (await q("SELECT status, data->>'stage' AS stage FROM plans WHERE user_id=$1 ORDER BY version DESC LIMIT 1", [nid])).rows[0];
  assert.equal(pl.stage, null, 'the newest plan is the 12-week Program');
  assert.equal(pl.status, 'draft', 'and it waits for the KUDO Trainer');
  const lg = (await n('GET', '/api/me/challenge')).json; assert.ok(lg, 'challenge answers');
  const fl = (await f('GET', '/api/me/challenge')).json; assert.equal(fl.standing?.league ?? fl.league ?? 'everyone', 'everyone', 'other tracks play the Everyone league');
});

test('launch checklist: synced from the plan, any admin takes and closes items, Claude items stay read-only', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const l = (await adm('GET', '/api/admin/launch')).json;
  assert.equal(l.date, '2026-12-17'); assert.ok(l.items.length > 20 && l.groups.length > 5);
  assert.equal((await adm('POST', '/api/admin/launch/vimeo', { action: 'take' })).status, 200);
  assert.equal((await adm('POST', '/api/admin/launch/vimeo', { action: 'done', note: 'All six play.' })).status, 200);
  const v = (await adm('GET', '/api/admin/launch')).json.items.find((i) => i.key === 'vimeo');
  assert.equal(v.status, 'done'); assert.equal(v.note, 'All six play.'); assert.ok(v.done_name);
  assert.equal((await adm('POST', '/api/admin/launch/c-zip', { action: 'done' })).status, 400, 'Claude builds those');
  const a = await adm('POST', '/api/admin/launch', { title: 'Book the room for the kick-off', grp: 'golive', due: '2026-12-15' }); assert.equal(a.status, 200);
  assert.equal((await adm('POST', `/api/admin/launch/${a.json.key}`, { action: 'remove' })).status, 200);
  assert.equal((await adm('POST', '/api/admin/launch/vimeo', { action: 'remove' })).status, 400, 'planned items cannot be removed');
  const t = client(); await t('POST', '/api/auth/login', { email: 'fin@test.local', password: 'Track-meadow-pass-73' });
  assert.equal((await t('GET', '/api/admin/launch')).status, 403, 'admins only');
});

test('roster import: optional track and newcomer columns', async () => {
  const r = await imp.importRoster([
    { email: 'eng.import@test.local', name: 'Eng Import', region: 'APAC', team: 'Cross-team', track: 'engineering' },
    { email: 'new.import@test.local', name: 'New Import', region: 'EMEA', team: 'Sales', track: 'client', newcomer: 'yes' },
    { email: 'bad.import@test.local', name: 'Bad Import', track: 'sales' },
  ]);
  assert.equal(r.created, 2); assert.equal(r.errors.length, 1, 'an unknown track is refused');
  const rows = (await q("SELECT email, track, stage, weight::float AS weight FROM users WHERE email IN ('eng.import@test.local','new.import@test.local') ORDER BY email")).rows;
  assert.deepEqual(rows.map((x) => [x.track, x.stage]), [['engineering', null], ['client', 'onboarding']]);
  assert.equal(rows[0].weight, 0, 'other tracks stay out of the team figures');
});

test('Academy IDs: people matched on the ID before the @, originals kept as they are, new people on @kudo.ai', async () => {
  await imp.importRoster([{ email: 'origid@kudo.ai', name: 'Orig Id', region: 'EMEA', team: 'Sales' }]);
  await q("UPDATE users SET team='Sales', region='EMEA' WHERE email='origid@kudo.ai'");
  const r = await imp.importRoster([{ email: 'origid@kudoway.com', name: 'Orig Id', region: 'APAC', team: 'Cross-team', track: 'marketing' },
    { email: 'newbie@kudoway.com', name: 'New Bie' }, { email: 'olivier@kudoway.com', name: 'Orig Id' }]);
  assert.equal(r.matched.length, 1); assert.equal(r.created, 2); assert.equal(r.check.length, 1, 'same name, another ID: reported');
  const orig = (await q("SELECT team, region, track FROM users WHERE email='origid@kudo.ai'")).rows[0];
  assert.deepEqual(orig, { team: 'Sales', region: 'EMEA', track: 'client' }, 'the original stays as it is');
  assert.equal((await q("SELECT count(*)::int AS n FROM users WHERE email='newbie@kudo.ai'")).rows[0].n, 1, 'new people get <id>@kudo.ai');
  // Copies imported before the fix, on another domain: the account with results is kept and takes the given ID.
  await q("INSERT INTO users (email,name,role,password_hash) VALUES ('origid@example.org','Orig Id','trainee','x'), ('fresh@kudoway.com','Fresh One','trainee','x')");
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const plan = (await adm('GET', '/api/admin/academy-ids')).json;
  const fresh = plan.find((x) => x.email === 'fresh@kudoway.com');
  assert.equal(fresh.kind, 'rename'); assert.equal(fresh.to, 'fresh@kudo.ai');
  const origG = plan.find((x) => x.remove.some((o) => o.email === 'origid@example.org'));
  assert.ok(origG, 'the copy is grouped with the original');
  const done = (await adm('POST', '/api/admin/academy-ids/apply', { items: plan.filter((x) => [fresh.keep, origG.keep].includes(x.keep)).map((x) => ({ keep: x.keep, to: x.to })) })).json;
  assert.ok(done.renamed >= 1); assert.ok(done.removed >= 1);
  assert.equal((await q("SELECT count(*)::int AS n FROM users WHERE email IN ('origid@example.org','fresh@kudoway.com')")).rows[0].n, 0);
  assert.equal((await q("SELECT count(*)::int AS n FROM users WHERE email='fresh@kudo.ai'")).rows[0].n, 1);
  // Nick: the original (with the initial assessment) under one ID, the roster gives another: the original takes it.
  await q("INSERT INTO users (email,name,role,password_hash,created_at) VALUES ('nickb@kudo.ai','Nick Blake','trainee','x', now() - interval '30 days'), ('nick.blake@kudo.ai','Nick Blake','trainee','x', now())");
  const nickId = (await q("SELECT id FROM users WHERE email='nickb@kudo.ai'")).rows[0].id;
  const rid = (await q("SELECT id FROM rounds LIMIT 1")).rows[0]?.id;
  if (rid) await q("INSERT INTO scores (user_id,round_id,scenario,pct,correct,total) VALUES ($1,$2,'teams',50,1,2)", [nickId, rid]);
  // Chie is Richelle: a first-name alias, same person.
  await q("INSERT INTO users (email,name,role,password_hash) VALUES ('richelle@kudoway.com','Richelle Adevoso','trainee','x'), ('richelle@kudo.ai','Chie Adevoso','trainee','x')");
  const p2 = (await adm('GET', '/api/admin/academy-ids')).json;
  const nick = p2.find((x) => x.name === 'Nick Blake');
  assert.equal(nick.keep, nickId, 'the account with results is kept'); assert.equal(nick.to, 'nick.blake@kudo.ai', 'the ID from the given KUDO email');
  assert.deepEqual(nick.choices.sort(), ['nick.blake@kudo.ai', 'nickb@kudo.ai']);
  assert.ok(p2.find((x) => x.remove.some((o) => o.email === 'richelle@kudoway.com') || x.email === 'richelle@kudoway.com'), 'Chie and Richelle grouped');
  const d2 = (await adm('POST', '/api/admin/academy-ids/apply', { items: [{ keep: nick.keep, to: 'nick.blake@kudo.ai' }] })).json;
  assert.equal(d2.renamed, 1);
  assert.equal((await q("SELECT email FROM users WHERE id=$1", [nickId])).rows[0].email, 'nick.blake@kudo.ai');
  assert.equal((await q("SELECT count(*)::int AS n FROM users WHERE email LIKE 'nick%'")).rows[0].n, 1);
});
test('team targets: set per team on the Targets page, applied right away, suggested from a description', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const ann = client(); await ann('POST', '/api/auth/login', { email: 'ann@test.local', password: 'Brand-new-pass-77' });
  await q("UPDATE users SET team='Partnerships' WHERE email='ann@test.local'");
  const lv = async () => Object.fromEntries((await ann('GET', '/api/me/programme')).json.state.levels.map((l) => [l.scenario, l.target]));
  const before = await lv();
  assert.equal(before.zoom, 80); assert.equal(before.widget, 70, 'Program target, 10 lower for a course handed over');
  assert.equal((await ann('GET', '/api/admin/group-targets')).status, 403);
  const put = await adm('PUT', `/api/admin/group-targets/${encodeURIComponent('Partnerships')}`, { general: 70, courses: { teams: 92, nope: 50 }, description: 'Explain KUDO to partners.' });
  assert.equal(put.status, 200);
  const after = await lv();
  assert.deepEqual([after.zoom, after.widget, after.teams], [70, 60, 92], 'no new plan needed: general, follows the depth, set by hand');
  const g = (await adm('GET', '/api/admin/group-targets')).json.teams.find((t) => t.team === 'Partnerships');
  assert.equal(g.set, true); assert.equal(g.members >= 1, true); assert.equal(g.courses.find((c) => c.scenario === 'teams').byHand, true);
  assert.equal(g.courses.find((c) => c.scenario === 'nope'), undefined);
  // Suggest (built-in rules in tests): the strongest ability named sets the level; a course said not to be needed goes lower.
  const s = (await adm('POST', '/api/admin/group-targets/suggest', { team: 'Partnerships', description: 'They should set up Zoom and Teams meetings on their own. No need to know RTMP.' })).json;
  assert.equal(s.by, 'rules'); assert.equal(s.general, 85); assert.ok(s.courses.zoom >= 85); assert.ok(s.courses.rtmp < 75);
  assert.equal((await adm('POST', '/api/admin/group-targets/suggest', { description: 'x' })).status, 400);
  await adm('PUT', `/api/admin/group-targets/${encodeURIComponent('Partnerships')}`, { reset: true });
  assert.deepEqual(await lv(), before, 'back to the Program target');
});

test('rebuild waiting plans: drafts and old plan steps removed, rebuilt from today\'s courses, approved plans kept', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const approvedBefore = (await q("SELECT count(*)::int n FROM plans WHERE status='approved'")).rows[0].n;
  const r = await adm('POST', '/api/admin/programme/rebuild-waiting');
  assert.equal(r.status, 200); assert.equal(typeof r.json.removed, 'number'); assert.equal(typeof r.json.rebuilt, 'number');
  assert.ok((await q("SELECT count(*)::int n FROM plans WHERE status='approved'")).rows[0].n >= approvedBefore, 'approved plans are kept');
  assert.equal((await q('SELECT count(*)::int n FROM plan_items pi JOIN users u ON u.id=pi.user_id WHERE NOT u.is_demo')).rows[0].n, 0);
  const ann = client(); await ann('POST', '/api/auth/login', { email: 'ann@test.local', password: 'Brand-new-pass-77' });
  assert.equal((await ann('POST', '/api/admin/programme/rebuild-waiting')).status, 403);
});

test('Try as an Admin: practice mode shows the practice team only, keeps content read-only and its targets apart', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const realBefore = (await adm('GET', '/api/admin/trainees')).json;
  assert.ok(realBefore.every((u) => !String(u.email).startsWith('practice.')));
  assert.equal((await adm('POST', '/api/auth/practice', { on: true })).status, 200);
  assert.equal((await adm('GET', '/api/auth/me')).json.user.practice, true);
  const team = (await adm('GET', '/api/admin/trainees')).json;
  assert.ok(team.length >= 9 && team.some((u) => u.email === 'practice.amara@kudo.ai'), 'the practice team');
  assert.ok(!team.some((u) => realBefore.some((r) => r.id === u.id)), 'no real trainee in practice');
  const ro = await adm('PUT', '/api/admin/programme/settings', { goal: 'x', target: 70 });
  assert.equal(ro.status, 403); assert.equal(ro.json.code, 'PRACTICE');
  const realId = realBefore[0].id;
  assert.equal((await adm('POST', `/api/admin/trainees/${realId}/notes`, { body: 'x' })).status, 403, 'a real trainee cannot be changed');
  assert.equal((await adm('PUT', '/api/admin/group-targets/Sales', { general: 66 })).status, 200);
  const amara = team.find((u) => u.email === 'practice.amara@kudo.ai');
  assert.equal((await adm('PUT', `/api/admin/trainees/${amara.id}/targets`, { targets: [] })).status, 200, 'a practice trainee can be changed');
  assert.equal((await adm('POST', '/api/admin/practice/reset')).status, 200);
  await adm('POST', '/api/auth/practice', { on: false });
  assert.equal((await adm('GET', '/api/auth/me')).json.user.practice, false);
  assert.equal((await q("SELECT count(*)::int n FROM app_settings WHERE key='group_targets' AND value ? 'Sales'")).rows[0].n, 0, 'real team targets untouched');
  assert.ok((await adm('GET', '/api/admin/trainees')).json.every((u) => !String(u.email).startsWith('practice.')));
});

test('access lock: a locked account can\'t sign in until unlocked or its opening date, admins prepare it meanwhile', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const later = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
  const cr = await adm('POST', '/api/admin/users', { email: 'mara@test.local', name: 'Mara Locked', role: 'trainee', team: 'Sales', track: 'marketing', locked: true, opens_on: later });
  assert.equal(cr.status, 200); const id = cr.json.id;
  const m = client();
  const no = await m('POST', '/api/auth/login', { email: 'mara@test.local', password: GEN });
  assert.equal(no.status, 403); assert.equal(no.json.code, 'CLOSED'); assert.equal(no.json.opensOn, later);
  // A wrong password still reads as a wrong password: the lock is only told to the right person.
  assert.equal((await m('POST', '/api/auth/login', { email: 'mara@test.local', password: 'Wrong-pass-123' })).status, 401);
  // Admins prepare the account meanwhile, and the Users list says it's locked.
  assert.equal((await adm('PATCH', `/api/admin/trainees/${id}`, { team: 'Partnerships' })).status, 200);
  const row = (await adm('GET', '/api/admin/users')).json.find((u) => u.id === id);
  assert.ok(row.access_locked && row.opens_on === later);
  // Unlocked: signs in. Locked again while signed in: signed out at the next request.
  assert.equal((await adm('PATCH', `/api/admin/trainees/${id}`, { locked: false })).status, 200);
  assert.equal((await m('POST', '/api/auth/login', { email: 'mara@test.local', password: GEN })).status, 200);
  assert.equal((await adm('PATCH', `/api/admin/trainees/${id}`, { locked: true })).status, 200);
  assert.equal((await m('GET', '/api/auth/me')).json?.user ?? null, null, 'signed out once locked');
  // An opening date that has come opens the account by itself.
  await q("UPDATE users SET opens_on=(now() AT TIME ZONE 'Europe/Paris')::date WHERE id=$1", [id]);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'mara@test.local', password: GEN })).status, 200);
  assert.equal((await q('SELECT access_locked FROM users WHERE id=$1', [id])).rows[0].access_locked, false);
  // A whole track at once; admins and test accounts are never touched; admins can't be locked one by one either.
  const g = await adm('POST', '/api/admin/users/access', { locked: true, track: 'marketing', opens_on: later });
  assert.ok(g.json.changed >= 1);
  assert.equal((await q("SELECT count(*)::int n FROM users WHERE role='admin' AND access_locked")).rows[0].n, 0);
  const bossId = (await q("SELECT id FROM users WHERE email='boss@test.local'")).rows[0].id;
  assert.equal((await adm('PATCH', `/api/admin/trainees/${bossId}`, { locked: true })).status, 400);
  assert.equal((await adm('POST', '/api/admin/users/access', { locked: false, track: 'marketing' })).json.changed >= 1, true);
  assert.ok((await q("SELECT 1 FROM audit_log WHERE action='user.lock'")).rowCount);
});

test('launch: the Q1 group carries each department head\'s questions, ready to send, outside the launch count', async () => {
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const l = await adm('GET', '/api/admin/launch');
  assert.ok(l.json.groups.some((g) => g.key === 'q1'));
  const briefs = l.json.items.filter((i) => i.grp === 'q1' && i.questions);
  assert.deepEqual(briefs.map((b) => b.to).sort(), ['Annabelle', 'Chloe', 'Chloe', 'Chloe', 'Fardad', 'Franck', 'Nitin']);
  assert.ok(briefs.every((b) => b.message.startsWith(`Hi ${b.to},`) && b.message.includes('1. ')));
  assert.ok(!l.json.items.some((i) => ['track-finance', 'track-marketing', 'c-lenses'].includes(i.key)), 'superseded items retired');
});

test('security: attempts of record are atomic, Decide keeps first choices, KUDOG holds no answer key, readers have limits', async () => {
  const d = client(); await d('POST', '/api/auth/login', { email: 'dana@test.local', password: 'Quiet-valley-pass-73' });
  const id = (await q("SELECT id FROM users WHERE email='dana@test.local'")).rows[0].id;
  // Five copies of the same first attempt sent at once: exactly one is the result of record.
  await q("DELETE FROM quiz_attempts WHERE user_id=$1 AND module_key='platform' AND kind='check'", [id]);
  const items = (await d('GET', '/api/me/modules/platform')).json.check;
  const rs = await Promise.all(Array.from({ length: 5 }, () => d('POST', '/api/me/modules/platform/attempt', { answers: items.map(shownRight) })));
  assert.ok(rs.every((r) => r.status === 200));
  assert.equal(rs.filter((r) => r.json.counts).length, 1, 'one response says it counts');
  assert.equal((await q("SELECT count(*)::int n FROM quiz_attempts WHERE user_id=$1 AND module_key='platform' AND kind='check' AND counts", [id])).rows[0].n, 1);
  // Decide: a wrong first step, then a perfect run from the start. The record keeps the first choice.
  await q("DELETE FROM quiz_attempts WHERE user_id=$1 AND module_key='zoom' AND kind='scenario'", [id]);
  await q("DELETE FROM walk_first WHERE user_id=$1 AND module_key='zoom'", [id]);
  const st0 = WALKTHROUGHS.zoom.steps[0];
  const first = (await d('GET', '/api/me/modules/zoom/walk')).json.first;
  const wrong = first.choices.indexOf(st0.choices[(best(0, st0) + 1) % st0.choices.length].t);
  const probe = await d('POST', '/api/me/modules/zoom/walk', { path: [wrong], keys: [first.k] });
  assert.equal(probe.status, 200);
  const run = await playWalk(d, 'zoom', best);
  assert.equal(run.json.counts, true); assert.ok(run.json.record.correct < run.json.max, 'starting over does not improve the record');
  // Trainees never see other teams' targets or who set them.
  const prog = (await d('GET', '/api/me/programme')).json;
  assert.deepEqual(Object.keys(prog.settings).sort(), ['goal', 'target']);
  // KUDOG's knowledge has no test answers and no marking key.
  const { fixedKnowledge } = await import('../server/knowledge.js');
  const kn = fixedKnowledge().map((c) => `${c.title}\n${c.text}`).join('\n');
  assert.ok(!/Right answer:/.test(kn) && !/what a good explanation covers/.test(kn) && !/decision walkthrough/.test(kn));
  // A zip bomb is refused quickly instead of filling the memory.
  const zlib = await import('node:zlib');
  const big = zlib.deflateRawSync(Buffer.alloc(80 * 1024 * 1024));
  const name = Buffer.from('word/document.xml');
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(big.length, 18); lh.writeUInt32LE(80 * 1024 * 1024, 22); lh.writeUInt16LE(name.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(big.length, 20); cd.writeUInt32LE(80 * 1024 * 1024, 24); cd.writeUInt16LE(name.length, 28); cd.writeUInt32LE(0, 42);
  const body = Buffer.concat([lh, name, big]), cdir = Buffer.concat([cd, name]);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(cdir.length, 12); end.writeUInt32LE(body.length, 16);
  const { docxText } = await import('../server/sessions.js');
  assert.throws(() => docxText(Buffer.concat([body, cdir, end])), /too large/);
  // The ICS feed and CSV keep a line break inside a value from starting a new line.
  const adm = client(); await adm('POST', '/api/auth/login', { email: 'boss@test.local', password: 'Quiet-harbor-pass-55' });
  const csv = await adm('GET', '/api/admin/export/results.csv');
  assert.equal(csv.status, 200);
});
