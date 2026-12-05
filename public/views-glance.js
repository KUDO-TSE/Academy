// A trainee at a glance: the first tab of their profile. Where they stand, what a KUDO Trainer can do now, their strong
// and weak courses, and what their sessions said. Everything in words: no legend to decode.
import { h, api, fmtDate, metaRow } from './ui.js';
import { scoreRing } from './assess-ui.js';
import { reportFor } from './views-reports.js';

const PACE = { on: 'on pace', close: 'slightly behind', behind: 'behind pace' };
const KINDS = { one_to_one: '1:1', group: 'Group session' };
const RATING = { solid: 'solid', developing: 'getting there', gap: 'needs work' };
const ago = (d) => { if (!d) return null; const n = Math.floor((Date.now() - new Date(d).getTime()) / 864e5); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 14 ? `${n} days ago` : fmtDate(d); };

/** One course as a bar: today's level, where they started, the target. */
function courseBar(l) {
  const now = Math.round(l.now ?? 0), base = Math.round(l.baseline ?? 0), tg = Math.round(l.target ?? 80);
  const ok = now >= tg;
  return h('div', { class: 'gl-bar', title: `${l.label}: ${now}% today, started at ${base}%, target ${tg}%` },
    h('span', { class: 'gl-bl' }, l.short || l.label, l.focus ? h('small', null, ' focus') : null),
    h('span', { class: 'gl-track' }, h('i', { class: ok ? 'ok' : now >= tg - 15 ? 'mid' : 'low', style: `width:${now}%` }), h('b', { class: 'gl-tg', style: `left:${tg}%` }), base ? h('em', { class: 'gl-base', style: `left:${base}%` }) : null),
    h('span', { class: 'gl-v' }, l.now == null ? 'no data' : `${now}%`));
}

/** Readiness week by week since the plan started, as a small line. */
function trajectory(points, target) {
  if (!points || points.length < 2) return null;
  const W = 260, H = 64, n = points.length - 1, y = (v) => H - 6 - ((Math.max(0, Math.min(100, v)) / 100) * (H - 12));
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${((i / n) * (W - 8) + 4).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const el = h('div', { class: 'gl-traj' });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Readiness week by week, from ${Math.round(points[0].v)}% to ${Math.round(points[n].v)}%"><line x1="4" x2="${W - 4}" y1="${y(target)}" y2="${y(target)}" stroke="var(--ink-400)" stroke-dasharray="4 4"/><path d="${d}" fill="none" stroke="var(--c-2f7a45)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return h('div', null, el, h('p', { class: 'muted small', style: 'margin:2px 0 0' }, `Week by week since the plan started. The dotted line is the ${target}% target.`));
}

/** Where the recap of a session stands for this trainee: sent, opened, or still to do. */
function recapState(s) {
  const [cls, text] = s.status === 'failed' ? ['todo', 'Analysis failed'] : s.status !== 'ready' ? ['', 'Being analyzed']
    : s.received ? (s.seen_at ? ['done', `Recap read ${fmtDate(s.seen_at)}`] : ['wait', 'Recap sent, not opened yet'])
      : s.recap_sent_at ? ['', 'Recap not sent to them'] : s.recap_skipped_at ? ['', 'No recap needed'] : s.has_recap ? ['todo', 'Recap drafted, not sent'] : ['todo', 'No recap yet'];
  return h('span', { class: `gl-rc ${cls}` }, text);
}

export function tabGlance(personId, goTab) {
  const box = h('div', { class: 'stack gl' }, h('div', { class: 'muted' }, 'Loading…'));
  (async () => {
    const g = await api('GET', `/api/admin/trainees/${personId}/glance`);
    const first = g.user.name.split(' ')[0];
    const r = g.readiness || {}, p = g.progress;
    const tgt = g.target || 80;
    const now = r.now != null ? Math.round(r.now) : null;
    // The headline in one sentence.
    const head = g.plan === 'none' ? `${first} has no plan yet: it's built after their self rating or knowledge test.`
      : g.notStarted ? `${first}'s plan is approved. Their 12 weeks start on ${fmtDate(g.started_on)}.`
      : g.plan === 'draft' ? `${first}'s plan is drafted and waits for your approval before their 12 weeks start.`
        : `Week ${g.week} of ${g.weeks}, ${PACE[p?.pace] || 'on pace'}.${now != null ? ` ${now}% ready today against a ${tgt}% target${r.start != null ? `, up from ${Math.round(r.start)}%` : ''}.` : ''}`;
    const go = (t) => (t.href ? h('a', { class: `gl-do t-${t.tone}`, href: t.href }, t.what) : h('button', { type: 'button', class: `gl-do t-${t.tone}`, on: { click: () => goTab(t.tab) } }, t.what));
    const hero = h('section', { class: 'card gl-hero' },
      now != null ? scoreRing(now, { target: tgt, label: `${now}%`, size: 'lg' }) : null,
      h('div', { class: 'gl-hero-t' },
        h('p', { class: 'gl-head' }, head),
        p ? h('div', { class: 'gl-plan' }, h('div', { class: 'gl-planbar', role: 'img', 'aria-label': `${p.done} of ${p.total} plan steps done` }, h('i', { style: `width:${p.pct}%` })), h('span', null, `${p.done} of ${p.total} plan steps done`)) : null,
        h('p', { class: 'muted small', style: 'margin:0' }, metaRow([g.user.last_login_at ? `Last sign-in ${ago(g.user.last_login_at)}` : 'Hasn\'t signed in yet', g.lastActivity ? `last test or exercise ${ago(g.lastActivity)}` : null, g.lastTest ? `knowledge test: ${g.lastTest.label}` : 'no knowledge test yet']))),
      trajectory(g.trajectory, tgt));
    const todo = h('section', { class: 'card' }, h('div', { class: 'row spread' }, h('h2', null, 'What you can do now'), h('button', { class: 'btn sm', type: 'button', on: { click: () => reportFor(personId) } }, 'Executive summary (PDF)')),
      g.todo.length ? h('div', { class: 'gl-dos' }, g.todo.map(go)) : h('p', { class: 'muted' }, `Nothing waits for you. ${first} is on track.`));
    const strongGaps = h('div', { class: 'grid g2' },
      h('section', { class: 'card' }, h('h2', null, 'Strong'), g.strong.length ? g.strong.map(courseBar) : h('p', { class: 'muted' }, 'No course at target yet.')),
      h('section', { class: 'card' }, h('h2', null, 'Needs work'), g.gaps.length ? g.gaps.map(courseBar) : h('p', { class: 'muted' }, g.levels.length ? 'Every course with results is at target.' : 'No results yet.')));
    const all = g.levels.length ? h('details', { class: 'card' }, h('summary', null, h('h2', { style: 'display:inline' }, `All ${g.levels.length} courses`)),
      h('p', { class: 'muted small' }, 'The bar is today\'s level, the thin mark where they started, the dark line their target.'), g.levels.map(courseBar)) : null;
    const sessions = h('section', { class: 'card' }, h('div', { class: 'row spread' }, h('h2', null, 'Sessions and recaps'), h('a', { class: 'small', href: '#sessions' }, 'Upload a recording')),
      g.sessions.length ? h('ul', { class: 'gl-sess' }, g.sessions.map((s) => h('li', null,
        h('div', null, h('a', { href: `#session-${s.id}` }, h('b', null, s.title)), h('div', { class: 'muted small' }, metaRow([KINDS[s.kind] || 'Recording', fmtDate(s.happened_on), s.questions ? `${s.questions} question${s.questions > 1 ? 's' : ''} asked` : null, s.gaps ? `${s.gaps} not covered by the courses` : null])),
          s.signals?.length ? h('div', { class: 'small', style: 'margin-top:4px' }, 'What it said: ', s.signals.map((x) => `${x.label} ${RATING[x.rating] || x.rating}`).join(', ')) : null),
        recapState(s))))
        : h('p', { class: 'muted' }, `No recorded session with ${first} yet. Upload a 1:1 on Session recordings: you get their questions, a recap to send and what it says about their level.`));
    if (g.sessionsTotal > g.sessions.length) sessions.append(h('p', { class: 'muted small' }, `The ${g.sessions.length} most recent of ${g.sessionsTotal}. All of them are on `, h('a', { href: '#sessions' }, 'Session recordings'), '.'));
    const msgs = (g.messages || []).length ? h('section', { class: 'card' }, h('h2', null, 'Messages to the KUDO Trainer'),
      h('ul', { class: 'gl-sess' }, g.messages.map((m) => h('li', { style: 'flex-direction:column;gap:4px' },
        h('div', null, h('span', { class: 'muted small' }, `${fmtDate(m.created_at)}, ${m.kind === 'question' ? 'question' : m.kind}`), h('p', { style: 'margin:2px 0 0' }, m.text)),
        m.reply ? h('p', { class: 'small', style: 'margin:0;color:var(--ink-700)' }, h('b', null, `Answered ${fmtDate(m.replied_at)}${m.replied_by ? ` by ${m.replied_by}` : ''}: `), m.reply)
          : h('span', { class: `gl-rc ${m.status === 'open' ? 'todo' : ''}` }, m.status === 'open' ? 'Not answered yet: it\'s on Today' : 'Noted'))))) : null;
    const next = g.theirNext.length ? h('section', { class: 'card' }, h('h2', null, `${first}'s next steps`), h('ol', { class: 'gl-next' }, g.theirNext.map((t) => h('li', null, t.title, t.week ? h('span', { class: 'muted small' }, ` week ${t.week}`) : null)))) : null;
    box.replaceChildren(hero, h('div', { class: 'grid g-8-4' }, h('div', { class: 'stack' }, todo, strongGaps, all), h('div', { class: 'stack' }, sessions, msgs, next)));
  })().catch((e) => box.replaceChildren(h('div', { class: 'card warn-card' }, e.message)));
  return box;
}
