# KUDO Academy: pending items

Updated 2 Dec 2026 (five-scenario courses, trainee screens revamped, Team wall). Earlier: 27 Nov 2026 (Teams and Zoom recordings in: sandbox exercises 4 and 6, Teams and Zoom lessons corrected; Google Meet and Webex exercises 7 and 8 built on the Zoom journey; KUDOG answers with Claude, test trainees start fresh, content from the old KUDO Academy course). Ask "what is still pending?" at any time; this list is kept up to date with every change.

## Waiting on Nils
- **KUDOG with a marker (Team wall):** a render in the style of the Home scenes, KUDOG standing, slightly turned to the board, holding an uncapped black marker; transparent background, about 1000 × 1000 px. Until then he stands beside the board and the marker rests on its ledge.
- **Explainer videos on Vimeo (Teams, Zoom, Hybrid, Widget, RTMP, HLS):** they now play inside their lessons. If trainees see "Because of its privacy settings, this video cannot be played here", set the video's Embed privacy in Vimeo to allow the Academy's address (or Anywhere).
- **Recordings (announced for 27 Nov):**
  - The client's side of each integration, to rebuild as generic look-alikes and to correct the screen mocks in the lesson slides: Microsoft Teams admin center (app approval and policies), ON24 (Console Builder), RingCentral Events (app settings). Exercises 7 (Google Meet) and 8 (Webex) follow Google's and Cisco's help pages; the bot behaves the same on every platform (confirmed 27 Nov).
  - KUDO screens not recorded yet: the live meeting page, Create glossary and term screens, AI detection and voices, Audio Manager, onsite QR, the KUDO Live phone app (Meet Now), the preparation materials page, partial booking, the full Usage & analytics.
- **Recordings asked for on 27 Nov (old course follow-up):** a live meeting seen by the Operator (chats, user list, mute and remove, recording, a poll from start to published results, a live document upload, End meeting); screen sharing a Chrome tab with sound, then a window; Users, Interpreters for a client's own interpreters; the Book Interpreters screens (subject and tags, credits, confirmation); the AI meeting setup today (translation types, what a speaker sees on joining); the Mobile Link caption display.
- **Self-hosted lesson videos (parked, to weigh):** download the six Vimeo originals, encode them in three quality levels, keep them in private Railway storage and play them in an Academy player (speed, resume, scenario chapters, captions). Trade-off: Railway storage and streaming costs, and new versions uploaded in the Academy instead of Vimeo.
- **Facts to confirm** (wording drafted from the lessons, a step beyond them):
  - Client calls (Teams, Zoom, Google Meet, Webex, Widget, RTMP, HLS exercises): the seven deciding questions and the client's answers per exercise are KUDO's real discovery list for that request (anything missing?).
- **Facts for the team tracks (2 Dec):** the Finance, Infosec and Marketing tracks run on KUDO essentials and existing courses until these are in. Each needs a short role lens course, from facts you supply:
  - Finance and accounting: how KUDO is priced and invoiced (credits, minutes, interpreter hours), what a quote includes, cancellation terms as Finance applies them.
  - Infosec and IT: data handling and retention (recordings, transcripts, captions), where data is hosted, certifications and the standard security questionnaire answers.
  - Marketing: approved positioning lines, the claims marketing may and may not make (AI quality, languages, numbers), customer names cleared for use.
- **Open decision:** in courses with a sandbox, is the sandbox enough for Practice, as in the Platform course (sandbox alone), or do trainees keep the written task too?
- **KUDO Trainer:** run each of the 11 sandbox exercises once to set the expert times (on the Launch page).

## Next to build (Claude)
- Zoom with Marketplace: a separate product from the Zoom integration, its own course once the sources are in.
- Seasons after the 17 Dec reveal: What changed and Up to date (from releases), refreshers, an Expert level, mentoring newcomers, a yearly re-baseline, seasonal card sets.
- "Be the Operator" sandbox exercise (chats, mute, recording, poll published, End meeting), once the live meeting recording as Operator is in.
- Third-party look-alikes for ON24 and RingCentral Events, from the recordings (Zoom, Teams, Google Meet and Webex done 27 Nov).
- Correct the slide mocks of the client tools from the recordings.
- Regenerate Jack's handover ZIP (outdated: predates card rules v2, both UX passes, the client call, the lesson stories, the virtual coach and trainer messages). Do it once the recordings are in, so he gets one current version.

## Settled on 2 Dec 2026 (applied in the courses, KUDOG's knowledge and memory)
- End Meeting closes the meeting for good: every participant is dropped and redirected to a page saying the meeting is now closed.
- RingCentral Events: only the Meeting ID digits from the link; the whole link reads as a wrong Meeting ID.
- ON24 is still live under the name ON24. It is not an External meeting platform: ON24 builds the KUDO widget from the Mobile Link (taught in the Widget course), with manual capture and ingest by a technician (OBS Studio, VB-Audio Cable, the Participant link). External meeting = Google Meet, Zoom, Webex, and Microsoft Teams with limited integration (bot capture only; KUDO for Teams is the full integration). The ON24 bot beta is not taught.
- AI types: Audio + Captions (about 2 to 8 s for the audio, by language combination) and Captions-Only. Mobile Link is the client-facing name, WebLink the product term. KUDO works on Teams mobile. One account, several roles, one connection at a time in one role. Onsite: 48 kbps per Mobile Link listener.
- RTMP: no confirmation step when starting the broadcast.
- Interpreter lead time: the sooner the better; rarer languages (Tigrinya, Lao, Somali) need more notice than English, French, German or Spanish; cancellation terms shape it.
- Sandbox first runs count towards readiness like other exercises (already the case); later runs are practice. The scoring split stays 70/20/10. The KUDO Trainer records the expert runs.
- Bot join: 1 minute before AI meetings, 15 minutes before Human Interpretation meetings (source of truth).
- Recurring Teams meetings supported; End Meeting is the label; the KUDO meeting starts by itself at the Teams start time; Teams attendees in the KUDO app count as Viewers (the app is a built-in WebLink).
- Operator: the client's own person or assigned by Meeting Services (white glove), for every solution; one account can hold several roles, the email is the login and connects in one place at a time.
- Large Meeting for every broadcast (rule of thumb, kept as required in the RTMP and HLS lessons; not scored in the exercises). Marketplace: credits estimate and confirmation shown; cancellation free more than 72 hours ahead, 50% from 72 to 24 hours, 100% under 24 hours.
- At most 25 people on camera or microphone recommended. AI meetings: speakers pick their language, or Automatic with detection on. Zoom: the bot waits in the Waiting Room until the organizer admits it. Voting-only participants for hybrid votes, taught in the Hybrid course story (one KUDO vote for the hall and online: one live result, no merging, no pause); Events (folders) ignored.

## Known limits
- The virtual coach shows on trainee pages, and for an admin who is also on the team, in their own Academy (My Academy in the menu).
- Questions to the coach are not stored; messages to the KUDO Trainer are (they need a reply).
- KUDOG answers with Claude since 27 Nov (ANTHROPIC_API_KEY in Railway): grounded in the lessons, the KUDO Trainer's FAQ and the trainee's own data; built-in answers if Claude does not respond. The server log says "KUDOG AI: ready" at start-up when the key works.
