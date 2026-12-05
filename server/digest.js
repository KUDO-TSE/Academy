// The Monday summary for admins (December 2026 audit): what the Academy needs from them this week, in a few lines,
// so nobody has to open Today to find out. Built from Today (board.js) and the last Weekly Challenge.
// Previewed on Today. Sent every Monday at 8:00 Paris time to a Teams or Slack channel once DIGEST_WEBHOOK_URL is set
// (a Teams Workflows webhook gets an Adaptive Card, a Slack incoming webhook gets { text }). Real people only. Without the webhook nothing is sent.
import { Router } from 'express';
import { q, audit } from './db.js';
import { buildBoard } from './board.js';
import { ranked, lastClosedWeek, weekOf } from './challenge.js';

export const digestRouter = Router();
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const fmtDay = (w) => new Date(`${w}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const names = (list, max = 5) => (list.length > max ? `${list.slice(0, max).join(', ')} and ${list.length - max} more` : list.join(', '));

export async function buildDigest() {
  const b = await buildBoard();
  const real = b.tasks.filter((t) => !t.demo);
  const c = b.counts;
  const nudge = real.filter((t) => t.type === 'nudge').map((t) => t.person);
  const week = lastClosedWeek();
  const [client, everyone, eligible] = await Promise.all([ranked(week, { league: 'client' }), ranked(week, { league: 'everyone' }),
    q("SELECT count(*)::int n FROM users WHERE (role='trainee' OR is_trainee) AND active AND NOT is_demo AND NOT (access_locked AND role<>'admin' AND (opens_on IS NULL OR opens_on > (now() AT TIME ZONE 'Europe/Paris')::date))")]);
  const fullName = async (id) => (await q('SELECT name FROM users WHERE id=$1', [id])).rows[0]?.name;
  const lines = [];
  // The wins first: what the Academy team did last week.
  const w = await (await import('./kpis.js')).lastWeekWins().catch(() => null);
  const won = w ? [[w.reviews, 'review'], [w.answered, 'question answered', 'questions answered'], [w.recaps, 'recap sent', 'recaps sent'], [w.one_to_ones, '1:1 logged', '1:1s logged'], [w.lessons, 'new FAQ entry or check question', 'new FAQ entries and check questions']].filter(([n]) => n).map(([n, one, many]) => `${n} ${n === 1 ? one : many || `${one}s`}`) : [];
  if (won.length) lines.push(`Last week, the Academy team: ${won.join(', ')}.`);
  if (c.approval) lines.push(`${plural(c.approval, 'plan')} waiting for your approval.`);
  if (c.message) lines.push(`${plural(c.message, 'trainee message')} to answer.`);
  if (c.review) lines.push(`${plural(c.review, 'review')} waiting (${b.reviewSplit.recording} recordings, ${b.reviewSplit.practice} practice).`);
  if (c.signoff) lines.push(`${plural(c.signoff, 'practice')} to sign off.`);
  if (c.session) lines.push(`${plural(c.session, 'session')} to hold or book this week.`);
  if (nudge.length) lines.push(`Behind and worth a short message: ${names(nudge)}.`);
  const players = client.length + everyone.length;
  if (players) {
    const win = client[0] ? await fullName(client[0].userId) : null;
    lines.push(`Weekly Challenge, week of ${fmtDay(week)}: ${players} of ${eligible.rows[0].n} played.${win ? ` ${win} won the Program league with ${client[0].correct}/${client[0].total}.` : ''}`);
  } else lines.push(`Weekly Challenge, week of ${fmtDay(week)}: nobody played.`);
  const hours = Math.round(b.week.needMinutes / 6) / 10;
  lines.push(`This week needs about ${hours} hours of your time${b.week.overflow?.length ? `, more than the ${b.settings.hours} you set: ${plural(b.week.overflow.length, 'task')} don't fit` : ''}.`);
  const title = `KUDO Academy, week of ${fmtDay(weekOf())}`;
  return { title, lines, text: `**${title}**\n\n${lines.map((l) => `- ${l}`).join('\n')}\n\nOpen Today: ${process.env.PUBLIC_URL || 'https://academy.kudo.ai'}/#board` };
}

async function send(d) {
  const url = process.env.DIGEST_WEBHOOK_URL;
  if (!url) return false;
  // Slack takes { text }; a Teams Workflows webhook takes an Adaptive Card.
  const body = /hooks\.slack\.com/.test(url) ? { text: d.text } : { type: 'message', attachments: [{ contentType: 'application/vnd.microsoft.card.adaptive', content: {
    $schema: 'http://adaptivecards.io/schemas/adaptive-card.json', type: 'AdaptiveCard', version: '1.4',
    body: [{ type: 'TextBlock', text: d.title, weight: 'Bolder', size: 'Medium', wrap: true }, ...d.lines.map((l) => ({ type: 'TextBlock', text: `- ${l}`, wrap: true, spacing: 'Small' }))],
    actions: [{ type: 'Action.OpenUrl', title: 'Open Today', url: `${process.env.PUBLIC_URL || 'https://academy.kudo.ai'}/#board` }] } }] };
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`Webhook answered ${r.status}`);
  return true;
}

digestRouter.get('/digest', async (_req, res, next) => {
  try { res.json({ ...(await buildDigest()), webhook: !!process.env.DIGEST_WEBHOOK_URL }); } catch (e) { next(e); }
});
digestRouter.post('/digest/send', async (req, res, next) => {
  try {
    if (!process.env.DIGEST_WEBHOOK_URL) return res.status(400).json({ error: 'No channel is connected yet (DIGEST_WEBHOOK_URL).' });
    await send(await buildDigest());
    await audit(req, 'digest.send', null, 'by hand');
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Every 10 minutes: on Monday from 8:00 Paris time, send once per week.
const PARIS = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', hourCycle: 'h23' });
export function startDigestClock() {
  if (!process.env.DIGEST_WEBHOOK_URL || process.env.NODE_ENV === 'test') return;
  const tick = async () => {
    try {
      const p = Object.fromEntries(PARIS.formatToParts(new Date()).map((x) => [x.type, x.value]));
      if (p.weekday !== 'Mon' || Number(p.hour) < 8) return;
      const wk = weekOf();
      const done = (await q("SELECT value FROM app_settings WHERE key='digest_sent'")).rows[0]?.value?.week;
      if (done === wk) return;
      await q("INSERT INTO app_settings (key,value) VALUES ('digest_sent',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [{ week: wk }]);
      await send(await buildDigest());
    } catch (e) { console.error('Monday summary:', e.message); }
  };
  setInterval(tick, 10 * 60 * 1000).unref();
  tick();
}
