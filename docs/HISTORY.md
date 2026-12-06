# KUDO Academy: project history and context

For any Claude session taking over the Academy (Jack's first). `CLAUDE.md` has the rules; this file has the
background: what was decided, when, and why, so you don't undo a choice that was made on purpose. Written 3 Dec 2026
from the build conversation with Nils (Nov 23 to Dec 3, 2026, about 320 commits). Newer decisions live on the Launch
page and in `README.md`; when they disagree with this file, they win.

## Who's who
- **Nils**: started and built the project. Leads Technical Support and Meeting Services at KUDO. Reports to Fardad.
- **Jack**: Academy owner and the KUDO Trainer who runs it day to day (plan approvals, 1:1s, capstones,
  spot-checks, trainee messages). Contributes to the build alongside Nils from 3 Dec 2026.
- **KUDO Trainer is a role** (settled 3 Dec 2026 by Nils): every admin is a KUDO Trainer. Jack does most of the
  day-to-day work; any admin from the Technical Support team covers when Jack is on PTO, or takes over if he leaves.
- **Nils and Jack decide at the same level** (from 3 Dec 2026): either one can make a decision or close a Launch
  decision. If they disagree, say so and ask both.
- **Erick**: admin; holds the team's documentation, videos and articles (Help Center).
- **Admins** are Jack, Erick and Nils only. Bayardo is a trainee, not an admin.
- **Department heads for Q1 2027**: Fardad (CEO), Chloe (Marketing, Product, Language Services), Nitin (VP of
  Engineering), Franck (Infosec), Annabelle (Legal). Their questions are on the Launch page.
- The tool always says "your KUDO Trainer", never "Jack", so the role can pass to someone else.

## What the Academy is for
- Train KUDO's internal client-facing team (about 22 people at first) so they speak about KUDO with confidence:
  what problem it solves, why it fits the client's case, how to set it up. Ambition: the best training program of its
  kind on the market.
- From 17 Dec 2026 (all-hands reveal, at academy.kudo.ai): the client-facing team. The 12-week Program,
  decided 4 Dec: the launch team's 12 weeks start on 17 December 2026 (plans approved earlier wait for that day; a trainee sees nothing until their plan is approved); after launch, a plan starts the day it's approved.
- From Q1 2027: every other department, with a track fitted to its role, built from its head's answers. Their
  accounts are prepared locked until then.

## How it grew (by date)
- **25 Nov**: first build: admin and trainee sides, generic first password changed at first sign-in, real roster
  and the October 2026 assessment (Self Assessment + live knowledge test) as the baseline. Then automatic 12-week
  plans with draft/approved states, mixed-format tests with certainty, Explain it recordings reviewed automatically
  (free speech-to-text, no paid service), Jack's action board (now "Today"), the Weekly Challenge.
- **26 to 27 Nov**: KUDOG the coach (Claude behind it when `ANTHROPIC_API_KEY` is set), session recordings that turn
  questions into content, KUDO News from release notes, collectible cards, the Team wall, academy.kudo.ai live.
- **28 to 30 Nov**: sandboxes (replicas of KUDO and the client's tools, scored on outcome 70%, path 20%, time 10%),
  client stories as the Learn step, the program rebuilt on 12 courses (one per scenario, 4 per month), the warm
  design and its rules.
- **1 to 2 Dec**: content pass with confirmed product facts (below), Month 0 for newcomers, team tracks, team
  targets, Practice mode, the Launch page, the course audit, capstone and certificate, the External course refocused
  on Google Meet and Webex, soft onboarding by KUDOG for trainees (the guided tour stays for admins), IBM removed.
- **3 Dec**: Jack's catch-up on the Launch page, the writing pass, the admin Weekly Challenge page, the admin audit
  and its fixes (glossary of figures, exports, Activity log filters, Monday summary), account lock with opening
  date, the Q1 plan, this file.
- **4 to 5 Dec**: focus mode for course steps, the Learn step as a book with no scrolling, then a security audit
  (Cloudflare security-audit skill) and its fixes, all of them (README, Security notes).

## Decisions to respect (and why)
- **Plans are built automatically** from inputs (tests, 1:1s, recordings) and evolve; nothing reaches a trainee
  before an admin approves it. Self-serve tracks and Month 0 approve themselves.
- **Backups without a Railway upgrade** (Nils, 5 Dec 2026): Railway's backups are Pro only, so the app snapshots
  itself every night and admins keep a weekly copy in KUDO's SharePoint. Restores are run by a person.
- **Photos from BambooHR** (Nils, 5 Dec 2026): each person's org chart photo, matched on the work email. The API key
  is added by a person in Railway. A trainee can hide their photo.
- **Recordings are drafted, then approved** (Nils, 5 Dec 2026): a product recording proposes course updates, a 1:1
  or group session gets a recap with key takeaways. Claude drafts when `ANTHROPIC_API_KEY` is set, otherwise the
  Academy's own rules do; an admin edits and approves before anything reaches a trainee. The Academy keeps no video
  file: an admin pastes the link.
- **Only tests move readiness.** Reading a lesson doesn't. Explain it recordings count, and the KUDO Trainer's score
  replaces the automatic one. Retakes are allowed for practice; the first scored attempt counts.
- **Practice is checked by the system**, not by Jack. Jack only sees spot-checks, flags and trainee requests.
- **The Learn step is a client story**, not a feature tour: the client's tells, the qualifying questions, the IT
  side, the day itself, the follow-up. It must work for newcomers from other industries. Most lessons get two
  videos: a concept video and a full-journey walkthrough.
- **Practice** tests "can you do it" (sandbox); **Explain it** tests "can you explain it so the client feels
  confident"; written practice is a timed keyword recall with the question hidden until revealed.
- **Sandboxes are named after the real platforms** and replicate them, with realistic links. They replaced "try it
  in a test account".
- **Learn is open any time; scored steps open in the course's week.** Plans are balanced week to week.
- **Warm, low cognitive load, no performance anxiety.** No chart legends or status chips; charts explain
  themselves, with hover. KUDOG carries the warmth and his interactions must be pixel-perfect.
- **Cards:** none at first sign-in; a reveal never interrupts a course (rest time only). The Certificate card comes
  with the capstone passed and the Final knowledge test taken.
- **Naming:** "My courses" (not "My training"); every button that opens a step says "Take the course".
- **Program end:** week 11 capstone (a mock client call the KUDO Trainer scores on four criteria), week 12 survey and
  Final knowledge test. What comes after ("Seasons") is a proposal, not decided.
- **Team wall brags stay inside the Academy** (Slack was dropped).
- **Passwords (5 Dec, Nils):** trainees keep the shared generic first password until SSO. Admin accounts, promotions
  to admin and every reset get a one-time password (random, 7 days, shown once to the admin). Test accounts have no
  usable password: admins open them with View as a trainee, so the showcase accounts are presented that way too.
- **Sandbox scores are practice (5 Dec):** worked out in the browser, so they never move a level or sign off Practise.
- **IDs:** everyone's Academy ID is on @kudo.ai, keeping the part before the @ from their KUDO email.
- **Admin side:** one name per figure (see "What the figures mean"), exports per area, sign-ins apart in the
  Activity log, the Monday summary once a Teams channel is connected.
- **KUDO Core Platform (KCP)** (Nils, 6 Dec 2026): the KUDO meeting and the KUDO Live app are one group, KCP, and
  Meet Now belongs to it (not to the client's own tools). What KUDO can do is explained at the start of the Program,
  as the first page of the KUDO Meeting Platform course, not as a card on My Courses. The course titles are unchanged.

## Product facts Nils confirmed (source of truth)
- Human Interpretation meetings must be moderated, one speaker at a time for the interpreters: recommend no more than 2 or 3 people on the floor at once (4 Dec 2026). Request to Speak helps. Every other KUDO meeting: recommend no more than 20 people on the floor (camera or microphone on) at once, for bandwidth and network stability (Nils, 5 Dec 2026; replaces the earlier 25).
Use these over older documents. Anything not here or in the sources: ask, don't guess.
- The KUDO bot joins 1 minute before the meeting for AI-translated meetings, 15 minutes before for Human
  Interpretation. In Zoom it waits in the Waiting Room until the organizer admits it. A KUDO meeting in Teams starts
  by itself at the Teams start time.
- AI types: "Audio + Captions" (audio delay about 2 to 8 seconds depending on the languages) and "Captions-Only".
  A speaker picks their speaking language, or Automatic when automatic detection is on.
- "Mobile Link" is the client-facing name; "WebLink" is the product/engineering term for the same thing. Onsite plan:
  48 kbps per Mobile Link listener.
- Teams: recurring meetings are supported; KUDO works on Teams mobile; Teams users count as Viewers in the
  Post-Meeting Report (the KUDO app in Teams is a built-in WebLink).
- "End Meeting" (exact label) closes a KUDO meeting for good: everyone is dropped and sees that it's closed.
- Operator: the client's own person or assigned by Meeting Services as a white-glove service. Needs the Operator
  role. One account can hold several roles but is connected in one place, in one role, at a time (a second device
  disconnects the first).
- Voting-only participants exist for hybrid votes (no microphone or speaker, to avoid echo with the room system).
- No more than 20 people on the floor (camera or microphone on) at once is the recommendation, for bandwidth and network stability (was 25 until 5 Dec 2026). Human Interpretation: 2 or 3. Large Meeting is recommended for
  broadcasting and taught as required in the RTMP and HLS lessons.
- RTMP: YouTube and Facebook only; starting a broadcast has no confirmation step (the button turns to Stop).
- RingCentral Events: enter only the Meeting ID digits from the link.
- Marketplace: shows the credits estimate and the non-refundable confirmation; free cancellation more than 72 hours
  ahead. Interpreter lead time: the sooner the better; rarer languages (for example Tigrinya, Lao, Somali) need more
  notice.
- Glossary: Recognize limit is 500 (Nils, 4 Dec 2026; it was 1,000 from 2 Dec). ON24 is still offered under that name. "Events" (folders of meetings): ignore.
- "Zoom with Marketplace" is a different product from the Zoom integration (the bot): its own course later.
- The bot is built on Recall.ai: never say so in a course. Webex recording rights are needed for the bot.

## Sources Nils uses
CM Onboarding Guide, the KUDO Help Center (support.kudoway.com, newest articles first), the TSE explainer videos
("Explanatory Videos" folder on the Academy SharePoint), KUDO press releases (kudo.ai newsroom) for positioning, and
screen recordings Nils makes on request. The old course at academy.kudoway.com is about three years old: same
concepts, outdated screens.

## How Nils works with Claude
- Gives decisions in short messages or checklists (often the Launch page's "Copy the updates for Claude").
- Expects the whole job: build, test, check dependencies, update README/PENDING/Launch, push, check the deploy,
  then a short summary with any open question.
- Wants source conflicts flagged, not silently decided, and challenge questions when something is missing.
- Reviews by looking: take screenshots of what you change (desktop and phone widths) before saying it's done.

## Skills that were used on this project
Writing: anti-ai-slop-writing (every learner-facing text). UI: humanize-ui, unslop, frontend-design. Learning
design: master-instructional-design, learning-experience, test-builder, assessment-validity-checker,
gamification-loops, drive-motivation. Videos: kudo-explainer-videos. Documents: docs.
