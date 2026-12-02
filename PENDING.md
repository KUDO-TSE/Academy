# KUDO Academy: pending items

Updated 2 Dec 2026 (five-scenario courses, trainee screens revamped, Team wall). Earlier: 27 Nov 2026 (Teams and Zoom recordings in: sandbox exercises 4 and 6, Teams and Zoom lessons corrected; Google Meet and Webex exercises 7 and 8 built on the Zoom journey; KUDOG answers with Claude, test trainees start fresh, content from the old KUDO Academy course). Ask "what is still pending?" at any time; this list is kept up to date with every change.

## Waiting on Nils
- **KUDOG with a marker (Team wall):** a render in the style of the Home scenes, KUDOG standing, slightly turned to the board, holding an uncapped black marker; transparent background, about 1000 × 1000 px. Until then he stands beside the board and the marker rests on its ledge.
- **Two answers to square with the Help Center (2 Dec):**
  - Large Meeting: confirmed as recommended for broadcasting (the RTMP and HLS exercises do not require or score it). The RTMP and HLS lessons still say it is required, following the Help Center (the Broadcast tab and HLS only on Large Meetings). Keep "required" in the lessons, or change them to "recommended"?
  - Marketplace: the credits estimate and the non-refundable confirmation are still shown. The lesson says cancellation is free more than 72 hours ahead. Which holds?
- **Railway clean-up:** SLACK_WEBHOOK_URL and SLACK_CHANNEL_NAME can be deleted if they were set (the Team wall replaced Slack).
- **Explainer videos on Vimeo (Teams, Zoom, Hybrid, Widget, RTMP, HLS):** they now play inside their lessons. If trainees see "Because of its privacy settings, this video cannot be played here", set the video's Embed privacy in Vimeo to allow the Academy's address (or Anywhere).
- **Recordings (announced for 27 Nov):**
  - The client's side of each integration, to rebuild as generic look-alikes and to correct the screen mocks in the lesson slides: Microsoft Teams admin center (app approval and policies), ON24 (Console Builder), RingCentral Events (app settings). Exercises 7 (Google Meet) and 8 (Webex) follow Google's and Cisco's help pages; the bot behaves the same on every platform (confirmed 27 Nov).
  - KUDO screens not recorded yet: the live meeting page, Create glossary and term screens, AI detection and voices, Audio Manager, onsite QR, the KUDO Live phone app (Meet Now), the preparation materials page, partial booking, the full Usage & analytics.
- **Recordings asked for on 27 Nov (old course follow-up):** a live meeting seen by the Operator (chats, user list, mute and remove, recording, a poll from start to published results, a live document upload, End meeting); screen sharing a Chrome tab with sound, then a window; Users, Interpreters for a client's own interpreters; the Book Interpreters screens (subject and tags, credits, confirmation); the AI meeting setup today (translation types, what a speaker sees on joining); the Mobile Link caption display.
- **ON24:** still offered, possibly renamed; to revisit later (note: Hopin's events business became RingCentral Events, which the Academy already teaches; ON24 is a separate company).
- **Facts to confirm** (wording drafted from the lessons, a step beyond them):
  - Platform story: ending the meeting makes "every partner drop out"; "ten minutes on Monday decides whether Thursday runs itself".
  - RingCentral story: pasting the whole Mobile Link "gives no access" (treated as a wrong Meeting ID).
  - Client calls (Teams, Zoom, Google Meet, Webex, Widget, RTMP, HLS exercises): the seven deciding questions and the client's answers per exercise are KUDO's real discovery list for that request (anything missing?).
- **Open decisions:**
  - Does starting an RTMP broadcast need a confirmation step?
  - Interpreter booking lead time used in the exercises.
  - Should a passed sandbox sign off the practice for scenarios 4 to 8, 10, 11, 12 and 15 (today only scenario 1 does)?
  - Should sandbox runs count towards the level?
  - Who records the expert runs: the KUDO Trainer, or a product specialist per area?
  - The sandbox scoring split (outcome / path / time).
- **Security:** reset the YouTube stream key visible in the RTMP recording.

## Next to build (Claude)
- A "board vote" client story for voting-only participants in hybrid meetings (the fact is in the Hybrid course since 2 Dec).
- "Be the Operator" sandbox exercise (chats, mute, recording, poll published, End meeting), once the live meeting recording as Operator is in.
- Third-party look-alikes for ON24 and RingCentral Events, from the recordings (Zoom, Teams, Google Meet and Webex done 27 Nov).
- Correct the slide mocks of the client tools from the recordings.
- Regenerate Jack's handover ZIP (outdated: predates card rules v2, both UX passes, the client call, the lesson stories, the virtual coach and trainer messages). Do it once the recordings are in, so he gets one current version.

## Settled on 2 Dec 2026 (applied in the courses, KUDOG's knowledge and memory)
- Bot join: 1 minute before AI meetings, 15 minutes before Human Interpretation meetings (source of truth).
- Recurring Teams meetings supported; End Meeting is the label; the KUDO meeting starts by itself at the Teams start time; Teams attendees in the KUDO app count as Viewers (the app is a built-in WebLink).
- Operator: the client's own person or assigned by Meeting Services (white glove), for every solution; one account can hold several roles, the email is the login and connects in one place at a time.
- At most 25 people on camera or microphone recommended. AI meetings: speakers pick their language, or Automatic with detection on. Zoom: the bot waits in the Waiting Room until the organizer admits it. Voting-only participants for hybrid votes; Events (folders) ignored.

## Known limits
- The virtual coach shows on trainee pages, and for an admin who is also on the team, in their own Academy (My Academy in the menu).
- Questions to the coach are not stored; messages to the KUDO Trainer are (they need a reply).
- KUDOG answers with Claude since 27 Nov (ANTHROPIC_API_KEY in Railway): grounded in the lessons, the KUDO Trainer's FAQ and the trainee's own data; built-in answers if Claude does not respond. The server log says "KUDOG AI: ready" at start-up when the key works.
