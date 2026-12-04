# KUDO Academy: working rules for Claude

Read this first, then `docs/HISTORY.md` (who's who, what was decided and why, confirmed product facts), `README.md` (how everything works, section by section) and `PENDING.md` (what's left). The live
to-do list is the **Launch** page in the Academy (admins); "Copy the updates for Claude" there gives you what changed.

## The project
- KUDO Academy at academy.kudo.ai: internal training for KUDO teams. Client-facing team from 17 Dec 2026 (all-hands
  reveal; the launch team's 12 weeks start on 17 Dec, each trainee seeing their Program once it's approved); the other departments in Q1 2027 (Launch page, Extended access).
- Owners: Nils and Jack, at the same level since 3 Dec 2026: either of them decides, and decisions on the Launch page
  can be closed by either. Admins: Jack, Erick, Nils.
  If Nils and Jack give conflicting instructions, point out the conflict and ask; don't pick one.
- **KUDO Trainer is a role, not a person:** every admin is a KUDO Trainer. Jack runs the Academy day to day; any
  admin from the Technical Support team takes the role over when Jack is on PTO or if he leaves KUDO. So the tool
  says "your KUDO Trainer", never a name, and nothing may be tied to one admin's account.
- Repo KUDO-TSE/Academy, branch `initial-tracker` (deployed). Hosted on Railway, project `kudo-tac-academy`:
  service `academy-tracker` (deploys on push) and `Postgres`.

## Stack and commands
- Node 20+ (Railway runs Node 20), Express, PostgreSQL, plain JS front end (`h()` in `public/ui.js`, no framework). Styles in
  `public/warm.css` (admin side under `body.warm.adm`). Schema in `server/schema.sql` (idempotent, runs at start).
- Tests: `DATABASE_URL=postgres://…/academy_test INITIAL_PASSWORD=<any throwaway> AUTO_REVIEW=off LOGIN_RATE_LIMIT=200 npm test`
  (a throwaway database: the tests drop the schema). All tests must pass before a push.
- Lint the files you touch (eslint, flat config); `node --check` at least.
- After a push, check the Railway deployment succeeded.

## Rules that never bend
- **Brand:** always "KUDO", all caps. Never "Kudo", "Cudo" or "CUDA".
- **Secrets:** the generic first password lives only in the `INITIAL_PASSWORD` Railway variable. Never commit it, print
  it or share it. API keys and webhooks (`ANTHROPIC_API_KEY`, `DIGEST_WEBHOOK_URL`, …) are added by a person in
  Railway, never by Claude, never in the code.
- **Real data:** no real trainee data in the repo (rosters, results, recordings). Imports happen in the app.
- **Test accounts** (`is_demo`) never count in team figures. Practice mode reads them instead (`server/scope.js`).
- **Courses:** never mention Recall.ai (the bot is built on it). Never mention IBM (streaming is YouTube and Facebook
  only). No client names, personal emails, real links or keys in content. Real KUDO screen labels stay word for word.
- **Facts:** don't invent product facts. When sources disagree, flag it on the Launch page (Facts to check) and ask.
- **Question ids are by position** (`module.index`): replace a question in place or append at the end of a pool,
  never insert or delete in the middle (it would shift every saved answer).
- **Cards never interrupt a course:** collectibles are revealed at rest time only.

## Writing style (everything a trainee or admin reads)
- American English, plain words, contractions (can't, doesn't, it's). Short sentences.
- No em dashes. No AI filler words (delve, leverage, seamless, robust, elevate, unlock, …).
- KUDOG (the dog mascot) keeps his exclamation marks; handwriting (Caveat font) means KUDOG is speaking.
- No legends or chips to decode; say it in words. Warm, low cognitive load.

## After every change, check what depends on it
Admin guided tour (`public/tour.js`), trainee soft onboarding (`public/onboard.js`), cards (`server/collectibles.js`),
lessons and stories, KUDOG's knowledge (`server/coach.js`), `README.md`, Jack's catch-up (`public/launch-catchup.js`),
the Launch items (`server/launch.js`, `server/launch-q1.js`) and `PENDING.md`: after changing a Launch item, run `npm run pending` (it writes PENDING.md from the code; never edit it by hand).

## Git
- Commit and push to `initial-tracker` only. One clear message per change.
- Ask before anything that can't be undone: deleting data, changing Railway settings (backups, variables), sending
  messages.
