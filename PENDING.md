# KUDO Academy: pending items

Updated 3 Dec 2026 (admin audit follow-ups, account lock, Q1 extended access). The live list is the **Launch** page in the Academy (admins), with Jack's catch-up section on top; this file mirrors its open items. Items marked done in the app (with a note) may be ahead of this file.

## Before the 17 December reveal

### Nils or Jack (decisions, recordings, facts; same level)
- **When does the 12-week clock start?** (due 2026-12-14): Today a 12-week plan starts the day an admin approves it. Plans are due for approval by 16 December, so week 1 would fall in the holidays and the capstone in late February, while the plan was to start on 1 January. Claude's suggestion: one …
- **Who covers the KUDO Trainer role when Jack is away?** (due 2026-12-16): Approvals, 1:1s, capstones and trainees' messages wait for the KUDO Trainer. Erick and Nils are admins: who takes over during Jack's time off, and how do they know? The backup then runs one week in Practice mode before January.
- **How long do we keep trainees' data?** (due 2026-12-16): Explain it audio is already deleted after 60 days and session recordings right after transcription. Transcripts, answers, notes and results stay until the person is deleted, and nothing deletes leavers. Claude's proposal: keep the 60 days for audio; delete everything else 12 months after a person is deactivated. Claude then builds the clean-up.
- **Turn on daily backups of the Academy database** (due 2026-12-10): checked 3 Dec, the Railway Postgres has no backups and no schedule. Say yes and Claude sets daily and weekly backups (a Railway Pro setting), then tests one restore.
- **Connect a Teams channel for the Monday summary** (due 2026-12-16): built and previewed on Today. Add the Workflows template "Post to a channel when a webhook request is received" in the admins' channel and put its link in Railway as DIGEST_WEBHOOK_URL (a Slack webhook works too).
- **What happens when a trainee falls far behind?** (due 2026-12-16): Today suggests a friendly check-in when a trainee is behind pace or quiet for 10 days. Is there a point where their manager is told, or where the plan is rebuilt for them?
- **Do you still want Jack's handover ZIP?** (due 2026-12-10): The "Catching up, Jack?" section on this page now covers the briefing. A ZIP would only add the sandbox scenario notes, once the recordings are in.

### The KUDO Trainer
- **Set the expert pace of each sandbox** (due 2026-12-12): Each sandbox scores time against an expert run (10% of the score). Today the expert times are estimates. The KUDO Trainer sets them.

### Any admin
- **A live meeting seen by the Operator** (due 2026-12-09): Record a live KUDO meeting from the Operator's seat: the chats, the user list, mute and remove, recording, a poll from start to published results, a live document upload, then End Meeting.
- **The client's side of three integrations** (due 2026-12-09): Record the Microsoft Teams admin center (app approval and policies), ON24 (Console Builder) and RingCentral Events (app settings).
- **KUDO screens not recorded yet** (due 2026-12-09): The live meeting page, AI detection and voices, Audio Manager, the onsite QR code, the KUDO Live phone app (Meet Now), the preparation materials page and partial booking.
- **Usage & analytics in the KUDO admin interface** (due 2026-12-10): No lesson covers Usage & analytics yet. Needed: every screen and filter of Usage & analytics in a KUDO client account (platform hours used and available, meetings, languages, attendees, exports), and what a client typically asks about it.
- **Screen sharing in KUDO** (due 2026-12-10): Share a Chrome tab with sound, then a window.
- **Users, the client's own interpreters, and booking** (due 2026-12-10): Users, Interpreters (adding a client's own interpreters), and the Book Interpreters screens: subject and tags, credits, confirmation.
- **AI meeting setup and the Mobile Link captions** (due 2026-12-10): Setting up an AI meeting today (the translation types, what a speaker sees on joining), and the Mobile Link caption display.
- **The questions asked in the client calls** (due 2026-12-11): The client-call exercises (Teams, Zoom, Google Meet, Webex, Widget, RTMP, HLS) each use seven deciding questions. Are they KUDO's real discovery list for that request? Anything missing?
- **Check the new Explain it and quick recall questions** (due 2026-12-10): Explain it now asks for the idea, not the clicks (14 courses). The written practice became a timed quick recall: a stage of the client's journey, a hidden question, keywords (14 courses). All built from facts already in each course.
- **Check the new courses: Security, and Running a client session** (due 2026-12-11): Built on 2 Dec from the documents you shared: Security, privacy and compliance (Infosec and Engineering tracks, and week 7 of the Program) and Running a client session (week 2 of the Program, from the client call cheat sheet). The Network, …
- **Give everyone their track** (due 2026-12-12): Client-facing people take the 12-week Program. Marketing, Finance, Infosec, Engineering and Product, and everyone else get their own short track. Tick New to KUDO for newcomers: they start with Month 0.
- **Take one course as a trainee, end to end** (due 2026-12-14): Every admin takes at least one course start to finish, as trainees will.
- **Approve every 12-week plan** (due 2026-12-16), waits for: tracks, dec-clock: Nothing reaches a trainee before an admin approves it. Month 0 and the other tracks approve themselves.
- **Book the kick-off 1:1s and the first group session** (due 2026-12-16), waits for: approve: Each client-facing trainee has a kick-off 1:1 in week 1; newcomers have a welcome 1:1.
- **Send everyone their access** (due 2026-12-17): The Academy address (academy.kudo.ai) and the generic password. They choose their own password at first sign-in.
- **Watch the first day** (due 2026-12-17): Messages from trainees, and people who have not signed in yet.

### Claude (building, once its inputs are in)
- **The "Be the Operator" sandbox exercise** (due 2026-12-14), waits for: rec-operator: Chats, mute, recording, a poll published, End Meeting, built from the Operator recording.
- **ON24 and RingCentral Events look-alikes** (due 2026-12-14), waits for: rec-client-tools: The client's screens in the sandboxes (Zoom, Teams, Google Meet and Webex are done).
- **Correct the screen mocks in the lesson slides** (due 2026-12-15), waits for: rec-client-tools, rec-kudo-screens: The slides follow the real screens.
- **A lesson on Usage & analytics** (due 2026-12-15), waits for: rec-usage: Built from the recording: a new section in the KUDO Meeting Platform course (what the client admin sees, how to read it, what to answer when a client asks about hours or attendance), slides in its story, test questions, the Usage & analytic…
- **Apply the checked facts and decisions** (due 2026-12-15), waits for: fact-discovery: Lessons, exercises and KUDOG's knowledge follow the answers. Done so far: End Meeting, the RingCentral Meeting ID, ON24, RTMP start, interpreter lead time, sandbox scoring, the AI type names, 48 kbps, Mobile Link and WebLink, Teams on mobil…
- **Apply the expert times to the sandboxes** (due 2026-12-14), waits for: expert-pace: Each sandbox's expert time follows the KUDO Trainer's runs, and any step that differs from KUDO is fixed.
- **Jack's handover pack, up to date** (due 2026-12-16), waits for: dec-handover-zip, c-operator, c-mocks: One current version once the recordings are in.

## Extended access (Q1 2027)

The other departments join in Q1. Prepare their accounts locked (Users & access, Lock or unlock a group). The full questions for each department head are on the Launch page (Copy the questions).

### Decisions (Nils or Jack, by 8 Jan)
- **When does each department open, and in what order?**
- **Required or optional for the other departments, and how much time?** Also: do department heads see progress?
- **Finance: in Q1, and with whom?** Finance has a track but isn't in the Q1 list.
- **Language Services: the 12-week Program, or a track of its own?** Today it's a client-facing team.
- **Split Engineering and Product into two tracks?**

### Questions to send (Nils or Jack, answers by 15 Jan)
- **Fardad (CEO):** the KUDO identity everyone shares, success measure, required or not, who sees progress, a welcome video, what's off limits.
- **Chloe (Marketing):** positioning, claims allowed and not, cleared client names, outcomes, reviewer.
- **Chloe (Product):** what can be said about what's coming, depth by department, Q1 changes, release notes, fact reviewer.
- **Chloe (Language Services):** courses that matter, interpreter knowledge, client questions, AI vs human, outcomes.
- **Nitin (Engineering):** field knowledge, depth by role, escalations, technical facts to check, reviewer, time.
- **Franck (Infosec):** review the security course, questionnaire hand-over, staff data rules, yearly trainings, Academy retention and backups, single sign-on.
- **Annabelle (Legal):** contracts and terms basics, what never to promise, client names and recordings, interpreters, an employee notice for the Academy, a Legal track.

### Claude builds from the answers (by mid-February)
- KUDO essentials in the CEO's words; Marketing, Product, Language Services, Engineering tracks fine-tuned; security course reviewed and data rules applied; a Legal track.
- Then any admin prepares each department locked and opens it on its date.

## After launch

- **One Program overview for the whole cohort** (Claude, once the start date is decided): who's in which week, what's due, where the group slips.
- **A read-only role for team leads and management** (Claude): Team, Targets and Weekly Challenge without notes, recordings or settings.
- **Send nudges from the Academy** (Claude, once the Teams channel is connected): Today's check-ins and the challenge's Not played yet list.
- **Search across the admin side** (Claude).
- **Sign in with KUDO company accounts** (Nils or Jack, with IT).
- **How do we fit the capstones into week 11?** (due 2027-01-15): About 30 minutes per client-facing trainee, all in the same week, next to the Final knowledge test. Spread them over weeks 10 to 12, or keep week 11?
- **Is the Certificate card enough?** (due 2027-01-15): The certificate is a card in My Collection. Some may want something to show outside the Academy: a PDF, or a line in their HR file.
- **Seasons: the Academy after the 12 weeks** (due 2027-01-15): What changed and Up to date (from KUDO releases), refreshers, an Expert level, mentoring newcomers, a yearly re-baseline, seasonal card sets.
- **A new course: Zoom with Marketplace** (due 2027-01-15): Zoom with Marketplace is a different product from the KUDO Zoom integration (the bot). It needs its own course.
- **Host the lesson videos in the Academy?** (due 2027-01-15): Play the videos in an Academy player (speed, resume, chapters, captions) instead of Vimeo. Trade-off: storage and streaming costs on Railway, and new versions uploaded in the Academy.

## Known limits
- The virtual coach shows on trainee pages, and for an admin who is also on the team, in their own Academy (My Academy in the menu).
- Questions to the coach are not stored; messages to the KUDO Trainer are (they need a reply).
- KUDOG answers with Claude since 27 Nov (ANTHROPIC_API_KEY in Railway): grounded in the lessons, the KUDO Trainer's FAQ and the trainee's own data; built-in answers if Claude does not respond. The server log says "KUDOG AI: ready" at start-up when the key works.
