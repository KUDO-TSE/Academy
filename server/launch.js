// The launch checklist: everything left before the Academy opens, so any admin can pick an item and do it alone.
// This file is the source: Claude updates it as Nils brings new information (a fact confirmed, a recording in, a new
// task). On every start the items are synced to the database; what admins did (taken, notes, done) is kept.
// An item Claude closes here (closed: 'what was settled') shows as done with that note.
import { q } from './db.js';
import { Q1_ITEMS } from './launch-q1.js';

export const LAUNCH_DATE = '2026-12-17';

// who: 'any' (any admin can do it), 'nils' (Nils or Jack decides or supplies it; same level since 3 Dec 2026), 'trainer' (the KUDO Trainer), 'claude' (Claude builds it; admins only follow)
// waits: keys of the items that must be done first.
export const GROUPS = [
  ['record', 'Recordings to make', 'Screen recordings Claude needs to rebuild KUDO and client screens. No client names or real participant data on screen.'],
  ['facts', 'Facts to check', 'Lines in the lessons that go a step beyond the sources. Check them in KUDO or with the product team, and write the answer in the note.'],
  ['content', 'Facts for the team tracks', 'What the Finance, Infosec and Marketing courses need. Ask the lead of that team and write the facts in the note.'],
  ['decide', 'Decisions', 'Choices that change how the Academy behaves. Write the decision in the note.'],
  ['setup', 'Setup and assets', 'Settings and files outside the Academy.'],
  ['people', 'People and data', 'Getting the real team into the Academy. Real data stays in the Academy only: never in shared folders, chats or the code.'],
  ['golive', 'Launch day', 'On 17 December.'],
  ['claude', 'Claude builds', 'Built by Claude once what it waits on is done. Nothing to do here but follow.'],
  ['q1', 'Extended access (Q1 2027)', 'The rest of KUDO joins in Q1, each department with a track fitted to its role. Send each department head their questions (Copy the questions), paste the answers in the note, and Claude builds from them. Not counted in the launch.'],
  ['after', 'After launch', 'Planned for after 17 December.'],
];

const REC_HOW = 'Use a test KUDO meeting or a test account. Record the full screen at normal speed, clicking through every screen listed. Put the file in a folder the admins can reach and paste its link in the note, then mark it done.';

export const ITEMS = [
  // ---------------------------------------------------------------- recordings
  { key: 'rec-operator', grp: 'record', who: 'any', due: '2026-12-09', title: 'A live meeting seen by the Operator',
    what: 'Record a live KUDO meeting from the Operator\'s seat: the chats, the user list, mute and remove, recording, a poll from start to published results, a live document upload, then End Meeting.',
    how: REC_HOW, doneWhen: 'The link to the recording is in the note.' },
  { key: 'rec-client-tools', grp: 'record', who: 'any', due: '2026-12-09', title: 'The client\'s side of the integrations',
    closed: 'Done 4 Dec 2026 from public walkthroughs and the Help Center: Teams admin center (new exercise), ON24 Console Builder (new exercise), RingCentral Events (the exercise rebuilt from the Help Center screenshots of 19 Nov 2026). Nice to have later: the Teams meeting policy screen for external bots, and the ON24 URL tool\'s Configuration window.',
    what: 'Record the client\'s side of Teams, ON24 and RingCentral Events.', how: REC_HOW, doneWhen: 'Each tool has its exercise.' },
  { key: 'fact-teams-admin', grp: 'facts', who: 'nils', due: '2026-12-11', title: 'Teams admin center: availability instead of permission policies',
    what: 'From the 4 Dec recording, the Teams course now says: the admin makes KUDO available to the hosts on the app page (Users and groups) and allows third-party apps in Org-wide app settings; changes can take up to 24 hours. It used to say "the app permission policy lets hosts use third-party apps", the older Microsoft model that some organizations may still have. In the new exercise, the labels the video didn\'t show (the "No third-party apps available" option, the group picker) are generic.',
    how: 'Check against a real tenant or the IT guide you send clients; write anything that differs in the note.', doneWhen: 'Confirmed or corrected in the note.' },
  { key: 'fact-teams-bot-lobby', grp: 'facts', who: 'any', due: '2026-12-11', title: 'Teams lobby: "Unverified" or "Suspected threats"?',
    what: 'Microsoft\'s page on external bots (updated 24 Nov 2026) has three policy options: "Do not detect bots", "When detected, require approval before joining" (default) and "Block all detected bots". The course and the Teams admin exercise now include all three. The same page says registered bots wait under "Waiting" and unverified bots under "Suspected threats" in the lobby. Our Teams lesson and exercise show the KUDO bot as "Unverified" in the waiting room, from an earlier real meeting. Also, the page names Set-CsTeamsMeetingPolicy in the text but Set-CsTeamsEventsPolicy in its examples; the course names neither.',
    how: 'Join a Teams meeting with a KUDO AI bot on a current tenant and note the exact lobby heading and label the host sees. Write it in the note.', doneWhen: 'The real lobby label is in the note, and the lesson and exercise match it.' },
  { key: 'rec-kudo-screens', grp: 'record', who: 'any', due: '2026-12-09', title: 'KUDO screens not recorded yet',
    what: 'The live meeting page, AI detection and voices, Audio Manager, the onsite QR code, the KUDO Live phone app (Meet Now), the preparation materials page and partial booking.',
    how: REC_HOW, doneWhen: 'Each screen listed appears in a recording linked in the note.' },
  { key: 'rec-usage', grp: 'record', who: 'any', due: '2026-12-10', title: 'Usage & analytics in the KUDO admin interface',
    what: 'No lesson covers Usage & analytics yet. Needed: every screen and filter of Usage & analytics in a KUDO client account (platform hours used and available, meetings, languages, attendees, exports), and what a client typically asks about it.',
    how: `${REC_HOW} Add any Help Center article or internal guide on usage and billing reports to the note.`, doneWhen: 'A recording of every Usage & analytics screen is linked in the note.' },
  { key: 'rec-sharing', grp: 'record', who: 'any', due: '2026-12-10', title: 'Screen sharing in KUDO',
    what: 'Share a Chrome tab with sound, then a window.', how: REC_HOW, doneWhen: 'The link is in the note.' },
  { key: 'rec-booking', grp: 'record', who: 'any', due: '2026-12-10', title: 'Users, the client\'s own interpreters, and booking',
    what: 'Users, Interpreters (adding a client\'s own interpreters), and the Book Interpreters screens: subject and tags, credits, confirmation.',
    how: REC_HOW, doneWhen: 'The link is in the note.' },
  { key: 'rec-ai-setup', grp: 'record', who: 'any', due: '2026-12-10', title: 'AI meeting setup and the Mobile Link captions',
    what: 'Setting up an AI meeting today (the translation types, what a speaker sees on joining), and the Mobile Link caption display.',
    how: REC_HOW, doneWhen: 'The link is in the note.' },

  // ---------------------------------------------------------------- facts
  { key: 'fact-end-meeting', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Does End Meeting drop every partner?',
    what: 'The platform story says ending the meeting makes "every partner drop out". It also says "ten minutes on Monday decides whether Thursday runs itself". Are both right to keep?',
    how: 'Try it in a test meeting with a second account, or ask the product team.', doneWhen: 'The note says yes, or gives the right wording.',
    closed: 'Settled 2 Dec: End Meeting closes the meeting for good; every participant is dropped from the meeting interface and redirected to a page saying the meeting is now closed. Applied in the platform course and its story.' },
  { key: 'fact-mobile-link', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Pasting the whole Mobile Link in RingCentral Events',
    what: 'The RingCentral story says pasting the whole Mobile Link "gives no access" (it\'s read as a wrong Meeting ID). Is that what happens?',
    how: 'Try it in a RingCentral Events test event, or ask the product team.', doneWhen: 'The note says what happens.',
    closed: 'Confirmed 2 Dec: RingCentral needs only the Meeting ID digits from the link; the whole link reads as a wrong Meeting ID. The course already says so.' },
  { key: 'fact-recognize-500', grp: 'facts', who: 'nils', due: '2026-12-09', title: 'Recognize: 1,000 or 500 terms per glossary?',
    what: 'The 4 Dec checklist says both: "Recognize is 1,000 per glossary" and, on the same line, "recognize 500, Translate as 2000, Block 500, Do-not-translate 1000, Replace 500". On 2 Dec you confirmed 1,000 in chat, and the Glossary course, its question and the glossary sandbox (limit 1,000) say 1,000. Nothing was changed.',
    how: 'Write 1,000 or 500 in the note; if 500, Claude changes the course, the question (in place) and the sandbox.', doneWhen: 'The number is in the note.' },
  { key: 'fact-discovery', grp: 'facts', who: 'any', due: '2026-12-11', title: 'The questions asked in the client calls',
    what: 'The client-call exercises (Teams, Zoom, Google Meet, Webex, Widget, RTMP, HLS) each use seven deciding questions (Teams: eight since 4 Dec, with who speaks and the attendees\' mic and camera). Are they KUDO\'s real discovery list for that request? Anything missing?',
    how: 'Open each exercise in View as a trainee, compare with how the team qualifies a request.', doneWhen: 'The note lists any question to add, change or remove (or says they\'re right).' },
  { key: 'fact-on24', grp: 'facts', who: 'nils', due: '2026-12-11', title: 'ON24: still offered, and under which name?',
    what: 'ON24 is still offered and may have been renamed. The courses use "ON24" today.', how: 'Confirm the current name.', doneWhen: 'The note gives the name to use.',
    closed: 'Confirmed 2 Dec: still live, still called ON24. The courses keep the name.' },

  // ---------------------------------------------------------------- team-track facts
  { key: 'track-infosec', grp: 'content', who: 'any', due: '2026-12-10', title: 'Infosec and IT: the facts for their course',
    what: 'How recordings, transcripts and captions are handled and how long they\'re kept, where data is hosted, certifications, and the standard answers to security questionnaires.',
    how: 'Ask the Infosec lead. Paste the facts or a link to an approved document in the note.', doneWhen: 'The facts are in the note.' ,
    closed: 'Built on 2 Dec from the Security, Privacy and Compliance article (May 2026), the KUDO AI Technical Specification 2026 and the SSO sales enablement guide: the new Security, privacy and compliance course. The Infosec lead can still review it (see Check the new courses).'},
  { key: 'review-prompts', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Check the new Explain it and quick recall questions',
    what: 'Explain it now asks for the idea, not the clicks (14 courses). The written practice became a timed quick recall: a stage of the client\'s journey, a hidden question, keywords (14 courses). All built from facts already in each course.',
    how: 'Courses, open a course: its Practice and Explain it show the question and the points that are scored. Try one quick recall in View as a trainee. Write anything to change in the note: course, question, point.',
    doneWhen: 'The note lists the changes, or says they\'re fine.' },

  { key: 'conf-ai-names', grp: 'facts', who: 'any', due: '2026-12-10', title: 'AI translation types: which names, which delays?',
    what: 'The Help Center articles of May 2026 call the two AI types One-Way and Interactive (Interactive: captions only, about 1 to 2 seconds; One-Way: 2 to 5 seconds, higher accuracy). The AI technical specification says Audio + Captions and Captions-Only. The Academy uses AI Speech & Captions and AI Captions Only (the names in the KUDO screens it was built from), without delay figures.',
    how: 'Check the names in KUDO today. Say which names trainees should use, and whether the 2 to 5 and 1 to 2 second figures can be taught.', doneWhen: 'The note says which version is right.' ,
    closed: 'Settled 2 Dec: the names are Audio + Captions and Captions-Only; Audio + Captions runs about 2 to 8 seconds behind depending on the language combination. Renamed across the courses, the sandbox and KUDOG, with a note on the older names.'},
  { key: 'conf-bandwidth', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Bandwidth per listener: 48 kbps or 0.17 Mbit/s?',
    what: 'The Onsite course says to plan 48 kbps per listener (from the onsite specifications). The WebLink User Readiness Guide says about 0.17 Mbit/s per stream (0.13 Mbit/s of audio plus a 30% margin), about 56 MB an hour.',
    how: 'Ask Technical Support which figure a venue network should plan for, and whether they measure different things.', doneWhen: 'The note says which version is right.' ,
    closed: 'Settled 2 Dec: keep 48 kbps per Mobile Link listener.'},
  { key: 'conf-weblink', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Mobile Link or WebLink?',
    what: 'The Academy says Mobile Link everywhere (the QR code and link for phones and the Widget). The WebLink User Readiness Guide, the SSO guide (WebLink Viewer) and your note on RingCentral say WebLink.',
    how: 'Say whether WebLink is the current name of the Mobile Link, or a different thing.', doneWhen: 'The note says which version is right.' ,
    closed: 'Settled 2 Dec: Mobile Link is the client-facing name; WebLink is the product and engineering term for the same thing. Added to the Onsite course and KUDOG.'},
  { key: 'conf-teams-mobile', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Teams attendees: desktop only, or mobile too?',
    what: 'The Teams course says KUDO works in Teams desktop and mobile. The Teams participant checklist (materials library) says the Teams desktop app only, browser and mobile not supported yet; the Teams link guide says desktop or mobile.',
    how: 'Check on a phone in a test Teams meeting with KUDO.', doneWhen: 'The note says which version is right.' ,
    closed: 'Settled 2 Dec: KUDO works on the mobile version of Teams. The course already says so.'},
  { key: 'conf-glossary-tools', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Two glossary tools: do they exist today?',
    what: 'The Glossary course teaches the actions trainees set per term (Recognize, Do-not-translate, Translate as, Block), applied to the meeting before it starts. A Help Center article (May 2026) also names two other tools: "Sounds Like" (you write how a name sounds, so the AI recognizes it) and a "Voice Pronunciation Tool" (you set how the AI voice says a word). The same article advises setting the glossary at least 24 hours before an important event.',
    how: 'The November 2026 Help Center glossary articles (Get started with KUDO glossaries; Create a glossary and add terms) list the five actions only and name neither tool, which suggests they\'re gone. Open a glossary in KUDO and look for these two tools. Answer three things in the note: does "Sounds Like" exist, does the "Voice Pronunciation Tool" exist, and should trainees learn the 24-hour advice?', doneWhen: 'The note answers the three questions.',
    closed: 'Settled 2 Dec: "Sounds Like" no longer exists (the newer glossary actions replaced it); the Voice Pronunciation Tool doesn\'t exist yet and isn\'t taught or advertised; trainees learn to set the glossary at least 24 hours before an important event. Applied in the AI course, its story, a new question and KUDOG.' },
  { key: 'conf-glossary-recognize', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Recognize limit: 500 or 1,000 terms per glossary?',
    what: 'The Help Center limits article (November 2026) says Recognize 1,000 terms per glossary. The platform counter in the Help Center screenshots shows Recognize 0/500 and 2/500, and the Glossaries Cheat Sheet (October 2026) says 500. The course tells trainees to read the counter and asks no question on this number until it\'s settled.',
    how: 'Open any glossary in a KUDO client account and read the Recognize counter at the top (for example 0 / 500). Write the number in the note.', doneWhen: 'The note gives the Recognize limit shown in the platform.',
    closed: 'Settled 2 Dec: Recognize is 1,000 terms per glossary. Applied in the AI course, its story, the glossary sandbox counter and KUDOG.',
    amend: 'Confirmed in chat on 2 Dec: Recognize is 1,000 per glossary (Replace 500, Block 500, Do-not-translate 1,000, Translate as 2,000).' },
  { key: 'conf-webex-bot-domain', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Webex: the KUDO bot\'s email domain, and does it need recording rights?',
    what: 'The Webex Help Center lets admins allow only approved email domains, or block selected domains (their way to keep AI bots out). To tell a client\'s Webex admin what to allow, trainees need the email domain the KUDO bot joins with. The Help Center also describes no guest recording permission like Zoom\'s: confirm the Webex bot needs none.',
    how: 'Ask Technical Support or check the bot in a test Webex meeting (participant details). Answer in the note: the bot\'s email domain, and whether any Webex recording setting matters.', doneWhen: 'The note gives the domain and the recording answer.',
    closed: 'Settled 2 Dec: the domain isn\'t taught; the client\'s admin gets it from KUDO Support if needed. Recording must be allowed for the Webex host, and the bot can\'t post in the Webex chat (the host pastes the Mobile Link). Applied in the Google Meet and Webex course, its story, the Webex sandbox and KUDOG.' },
  { key: 'conf-roles', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Can one person hold several roles?',
    what: 'The roles article (May 2026) says in most cases no: each link opens one role. You confirmed that one account can hold several roles, with the email as login, connected in one place at a time. The Academy follows your confirmation.',
    how: 'Confirm the Academy keeps your version, or say what to adjust.', doneWhen: 'The note says which version is right.' ,
    closed: 'Settled 2 Dec: one account can hold several roles, with one connection at a time in one role (not admin and Operator at once). Applied in the Platform course, its story and KUDOG.'},
  { key: 'conf-zoom', grp: 'facts', who: 'any', due: '2026-12-10', title: 'Zoom: the KUDO bot, or the Marketplace?',
    what: 'The "What is KUDO" article says Zoom works through the KUDO Interpreter Marketplace and the Widget. The Academy teaches the KUDO bot that joins a Zoom meeting (with the AI specification: native Zoom support).',
    how: 'Confirm the bot is right, so the article can be flagged as outdated.', doneWhen: 'The note says which version is right.' ,
    closed: 'Settled 2 Dec: Zoom with Marketplace is a different product from the Zoom integration. The Academy keeps the KUDO bot for Zoom; a Zoom with Marketplace course is planned (After launch).'},
  { key: 'review-new-courses', grp: 'facts', who: 'any', due: '2026-12-11', title: 'Check the new courses: Security, and Running a client session',
    what: 'Built on 2 Dec from the documents you shared: Security, privacy and compliance (Infosec and Engineering tracks, and week 7 of the Program) and Running a client session (week 2 of the Program, from the client call cheat sheet). The Network, AI, Teams and Widget courses also gained new points.',
    how: 'Courses: open each one. Ask the Infosec lead to read Security. Write anything to change in the note.', doneWhen: 'The note lists the changes, or says they\'re fine.' },

  // ---------------------------------------------------------------- decisions
  { key: 'dec-rtmp', grp: 'decide', who: 'nils', due: '2026-12-11', title: 'Does starting an RTMP broadcast need a confirmation step?',
    what: 'The RTMP sandbox and lesson follow the answer.', how: 'Check in KUDO.', doneWhen: 'Yes or no in the note.' ,
    closed: 'Settled 2 Dec: no confirmation. One click on Start broadcast and the button turns to Stop broadcast. The RTMP sandbox already works that way; KUDOG knows it.'},
  { key: 'dec-lead-time', grp: 'decide', who: 'nils', due: '2026-12-11', title: 'Interpreter booking lead time used in the exercises',
    what: 'The exercises need one figure for how far ahead interpreters must be booked.', how: '', doneWhen: 'The figure is in the note.' ,
    closed: 'Settled 2 Dec: no single figure. The sooner the better; common languages (English, French, German, Spanish) are easier to staff than rarer ones (Tigrinya, Lao, Somali); the cancellation terms shape it too. Added to the Interpretation and Marketplace courses, the story, a new question, and KUDOG.'},
  { key: 'dec-practice-sandbox', grp: 'decide', who: 'nils', due: '2026-12-11', title: 'In courses with a sandbox, is the sandbox enough for Practice?',
    what: 'In the KUDO Platform course, the sandbox is the whole Practice step: pass it and Practice is done. In the other courses with a sandbox (Interpretation, Teams, Zoom, Google Meet and Webex, Widget and RingCentral Events, RTMP, HLS), trainees do the sandbox and then a short written task, and Practice is done only with both. Should those courses work like Platform (the sandbox alone), or keep both? Claude\'s suggestion: the sandbox alone, since the Explain it step already asks trainees to put it in words.',
    how: 'Write "Sandbox alone" or "Keep both" in the note.', doneWhen: 'The choice is in the note.',
    closed: 'Settled 2 Dec: keep both. Courses with a sandbox keep the sandbox and the short timed writing task (the question stays hidden until revealed, which starts the timer; keywords are enough). The Academy already works this way.' },
  { key: 'dec-sandbox-level', grp: 'decide', who: 'nils', due: '2026-12-11', title: 'Should sandbox runs count towards the level?', what: 'Today they don\'t move readiness.', how: '', doneWhen: 'The decision is in the note.' ,
    closed: 'Settled 2 Dec: yes, like the other exercises. The first run counts towards readiness, later runs are practice. The Academy already works this way.'},
  { key: 'dec-expert-runs', grp: 'decide', who: 'nils', due: '2026-12-11', title: 'Who records the expert runs of the sandboxes?', what: 'The KUDO Trainer, or a product specialist per area.', how: '', doneWhen: 'The name or role is in the note.' ,
    closed: "Settled 2 Dec: the KUDO Trainer. See the new item 'Set the expert pace of each sandbox'."},
  { key: 'dec-sandbox-split', grp: 'decide', who: 'nils', due: '2026-12-11', title: 'The sandbox scoring split', what: 'Today: outcome 70%, path 20%, time 10%. Keep it or change it?', how: '', doneWhen: 'The split is in the note.' ,
    closed: 'Settled 2 Dec: keep outcome 70%, path 20%, time 10%.'},

  // Raised while preparing Jack's handover (2 Dec 2026): see "What do we still need to settle?" on the Launch page.
  { key: 'dec-clock', grp: 'decide', who: 'nils', due: '2026-12-14', title: 'When does the 12-week clock start?',
    closed: 'Decided 4 Dec 2026: for the launch, plans start on 17 December 2026 (the reveal), but nothing reaches a trainee until their plan is approved (their Program is delivered). After launch, a new trainee\'s 12 weeks start the day their plan is approved. Built: plans approved before 17 December start on 17 December.',
    what: 'Today a 12-week plan starts the day an admin approves it. Plans are due for approval by 16 December, so week 1 would fall in the holidays and the capstone in late February, while the plan was to start on 1 January. Claude\'s suggestion: one start date for everyone, Monday 4 January 2027 (1 January is a Friday and a holiday); plans approved earlier wait for it.',
    how: 'Write the start date in the note, or "at approval".', doneWhen: 'The start date is in the note.' },
  { key: 'dec-backup-trainer', grp: 'decide', who: 'nils', due: '2026-12-16', title: 'Who covers the KUDO Trainer role when Jack is away?',
    closed: 'Decided 4 Dec 2026: the other admins. Every admin is a KUDO Trainer (settled 3 Dec), so approvals, 1:1s, capstones and messages are visible to all of them on Today; Jack runs it day to day.',
    what: 'Settled 3 Dec: every admin is a KUDO Trainer, and any admin from the Technical Support team covers when Jack is on PTO or takes over if he leaves. Still open: who covers by default during Jack\'s time off, and how they hear that approvals, 1:1s, capstones and trainees\' messages are waiting.',
    how: 'Write the name in the note. The backup then runs one week in Practice mode before January.', doneWhen: 'A backup is named and has run a week in Practice mode.' },
  { key: 'dec-recording-retention', grp: 'decide', who: 'nils', due: '2026-12-16', title: 'How long do we keep trainees\' data?',
    what: 'Today: Explain it audio is deleted after 60 days (its transcript and score stay); session recordings are deleted as soon as they\'re transcribed. Transcripts, answers, notes and results are kept until the person is deleted, and nothing deletes leavers. Infosec may want a limit, and trainees may ask. Claude\'s proposal: keep the 60 days for audio; delete everything else 12 months after a person is deactivated. Once decided, Claude builds the automatic clean-up.',
    how: 'Write the rule in the note; ask the Infosec lead if needed.', doneWhen: 'The rule is in the note.' },
  { key: 'dec-behind-pace', grp: 'decide', who: 'nils', due: '2026-12-16', title: 'What happens when a trainee falls far behind?',
    what: 'Today suggests a friendly check-in when a trainee is behind pace or quiet for 10 days. Is there a point where their manager is told, or where the plan is rebuilt for them?',
    how: 'Write the rule in the note, or "check-ins only".', doneWhen: 'The rule is in the note.' },
  { key: 'dec-handover-zip', grp: 'decide', who: 'nils', due: '2026-12-10', title: 'Do you still want Jack\'s handover ZIP?',
    closed: 'Decided 4 Dec 2026: no ZIP. The Launch page (with Jack\'s catch-up), CLAUDE.md and docs/HISTORY.md replace it.',
    what: 'The "Catching up, Jack?" section on this page now covers the briefing. A ZIP would only add the sandbox scenario notes, once the recordings are in.',
    how: 'Write "Yes" or "No" in the note.', doneWhen: 'The answer is in the note.' },
  { key: 'video-mobile-link', grp: 'setup', who: 'any', due: '2026-12-11', title: 'Put the "How to use the Mobile Link" video in the Onsite course',
    what: 'The short KUDO video of the attendee journey (scan the QR code, choose a language, captions, caption settings, audio on and off) that Nils shared on 4 Dec. The course text now follows it; trainees should see it next to the Onsite lesson, and it\'s the video to send attendees before an onsite event.',
    how: 'Courses, Onsite events and the Mobile Link, the video link field: paste the Vimeo link from the 4 Dec message.', doneWhen: 'The video plays in the Onsite course.' },
  { key: 'expert-pace', grp: 'people', who: 'trainer', due: '2026-12-12', title: 'Set the expert pace of each sandbox',
    what: 'Each sandbox scores time against an expert run (10% of the score). Today the expert times are estimates. The KUDO Trainer sets them.',
    how: 'View as a trainee, then run each of the 14 sandbox exercises once at your normal pace, without hints. At the end, the result shows your time and the expert\'s path. Write in the note each exercise with your time, and any step that doesn\'t match KUDO.',
    doneWhen: 'The note has a time for each of the 14 exercises.' },

  // ---------------------------------------------------------------- setup
  { key: 'vimeo', grp: 'setup', who: 'any', due: '2026-12-09', title: 'Let the lesson videos play in the Academy',
    what: 'The six explainer videos on Vimeo (Teams, Zoom, Hybrid, Widget, RTMP, HLS) play inside their lessons. If Vimeo blocks them, trainees see "Because of its privacy settings, this video cannot be played here".',
    how: 'In Vimeo, set each video\'s Embed privacy to allow academy.kudo.ai (or Anywhere). Then open each lesson in View as a trainee and press play.', doneWhen: 'All six play in their lessons.',
    closed: 'Done 2 Dec: confirmed on Vimeo.' },
  { key: 'kudog-marker', grp: 'setup', who: 'nils', due: '2026-12-12', title: 'KUDOG holding a marker, for the Team wall',
    what: 'A render in the style of the Home scenes: KUDOG standing, slightly turned to the board, holding an uncapped black marker. Transparent background, about 1000 × 1000 px.',
    how: 'Share the file with Claude.', doneWhen: 'The file is with Claude. Until then he stands beside the board.',
    closed: 'Done 2 Dec: KUDOG now stands beside the Team wall board, marker in paw (public/kudog-marker.webp, cut out from the render). Tap him and he hops.' },

  // ---------------------------------------------------------------- people and data
  { key: 'roster', grp: 'people', who: 'any', due: '2026-12-12', title: 'Add the real team',
    what: 'Everyone who takes the Academy, with email, name, region and team.',
    how: 'Users & access, Import from CSV (or Add a person, one by one). Delete the file from your computer afterwards.', doneWhen: 'Everyone is listed in Users & access.',
    closed: 'Done 2 Dec: the real team is imported, with the Academy IDs on @kudo.ai.' },
  { key: 'tracks', grp: 'people', who: 'any', due: '2026-12-12', title: 'Give everyone their track', waits: ['roster'],
    what: 'Client-facing people take the 12-week Program. Marketing, Finance, Infosec, Engineering and Product, and everyone else get their own short track. Tick New to KUDO for newcomers: they start with Month 0. The other departments open in Q1: lock them with their track (Users & access, Lock or unlock a group) so their accounts are ready but closed.',
    how: 'Users & access, open a person, Account tab, Track. The Team page then filters by track.', doneWhen: 'Every person has the right track, and every department outside the client-facing team is locked.' },
  { key: 'assessment', grp: 'people', who: 'any', due: '2026-12-13', title: 'Import the initial assessment', waits: ['roster'],
    what: 'The Self Assessment and the live knowledge test results of the client-facing team. Their 12-week plans are built from them.',
    how: 'Users & access, Import from CSV, the Self Assessment then the knowledge test. Check a few people on Team afterwards.', doneWhen: 'Every client-facing person shows a knowledge test score on Team.',
    closed: 'Done 2 Dec: imported by Nils.' },
  { key: 'dry-run', grp: 'people', who: 'any', due: '2026-12-14', title: 'Take one course as a trainee, end to end',
    what: 'Every admin takes at least one course start to finish, as trainees will.',
    how: 'View as a trainee, pick a test trainee, take a course: Learn, Practice, Decide, Explain it, Prove it. Write anything wrong or unclear in the note (page and what you saw).', doneWhen: 'Each admin has written their course and findings in the note.' },
  { key: 'approve', grp: 'people', who: 'any', due: '2026-12-16', title: 'Approve every 12-week plan', waits: ['assessment', 'tracks', 'dec-clock'],
    what: 'Nothing reaches a trainee before an admin approves it. Month 0 and the other tracks approve themselves.',
    how: 'Plans: open each plan waiting for approval, check the focus areas, Approve.', doneWhen: 'Plans shows no plan waiting.' },
  { key: 'sessions', grp: 'people', who: 'any', due: '2026-12-16', title: 'Book the kick-off 1:1s and the first group session', waits: ['approve'],
    what: 'Each client-facing trainee has a kick-off 1:1 in week 1; newcomers have a welcome 1:1.',
    how: 'Today lists the 1:1s due. Add the group session in Plans, Group sessions. Send the calendar invites from your own calendar.', doneWhen: 'Every week-1 session has a date.' },

  // ---------------------------------------------------------------- launch day
  { key: 'access', grp: 'golive', who: 'any', due: '2026-12-17', title: 'Send everyone their access', waits: ['roster'],
    what: 'The Academy address (academy.kudo.ai) and the generic password. They choose their own password at first sign-in.',
    how: 'Send the address to everyone. Give the generic password privately, never in a shared channel or a group email.', doneWhen: 'Everyone has been sent their access.' },
  { key: 'day-one', grp: 'golive', who: 'any', due: '2026-12-17', title: 'Watch the first day',
    what: 'Messages from trainees, and people who haven\'t signed in yet.',
    how: 'Today shows messages and who to nudge. Users & access shows who hasn\'t chosen a password yet; Reset password if someone is locked out.', doneWhen: 'Every message has an answer by the end of the day.' },

  // ---------------------------------------------------------------- Claude
  { key: 'c-operator', grp: 'claude', who: 'claude', due: '2026-12-14', title: 'The "Be the Operator" sandbox exercise', waits: ['rec-operator'],
    what: 'Chats, mute, recording, a poll published, End Meeting, built from the Operator recording.' },
  { key: 'c-lookalikes', grp: 'claude', who: 'claude', due: '2026-12-14', title: 'ON24 and RingCentral Events look-alikes', waits: ['rec-client-tools'],
    closed: 'Built 4 Dec 2026: the ON24 Console Builder exercise and the RingCentral Events exercise rebuilt from the Help Center screenshots, plus the Teams admin center exercise.',
    what: 'The client\'s screens in the sandboxes (Zoom, Teams, Google Meet and Webex are done).' },
  { key: 'c-mocks', grp: 'claude', who: 'claude', due: '2026-12-15', title: 'Correct the screen mocks in the lesson slides', waits: ['rec-client-tools', 'rec-kudo-screens'],
    what: 'The slides follow the real screens.' },
  { key: 'c-usage', grp: 'claude', who: 'claude', due: '2026-12-15', title: 'A lesson on Usage & analytics', waits: ['rec-usage'],
    what: 'Built from the recording: a new section in the KUDO Meeting Platform course (what the client admin sees, how to read it, what to answer when a client asks about hours or attendance), slides in its story, test questions, the Usage & analytics screen in the sandbox made to match, and KUDOG\'s knowledge.' },
  { key: 'c-lessons-facts', grp: 'claude', who: 'claude', due: '2026-12-15', title: 'Apply the checked facts and decisions', waits: ['fact-discovery', 'dec-practice-sandbox'],
    what: 'Lessons, exercises and KUDOG\'s knowledge follow the answers. Done so far: End Meeting, the RingCentral Meeting ID, ON24, RTMP start, interpreter lead time, sandbox scoring, the AI type names, 48 kbps, Mobile Link and WebLink, Teams on mobile, the glossary tools and the 24-hour advice, the Recognize limit, Webex recording and chat, roles, Zoom (bot, not Marketplace). Still waiting: the client-call questions.' },
  { key: 'c-expert-pace', grp: 'claude', who: 'claude', due: '2026-12-14', title: 'Apply the expert times to the sandboxes', waits: ['expert-pace'],
    what: 'Each sandbox\'s expert time follows the KUDO Trainer\'s runs, and any step that differs from KUDO is fixed.' },
  { key: 'c-zip', grp: 'claude', who: 'claude', due: '2026-12-16', title: 'Jack\'s handover pack, up to date', waits: ['dec-handover-zip', 'c-operator', 'c-mocks'],
    closed: 'Not needed: no handover ZIP (decided 4 Dec 2026).',
    what: 'One current version once the recordings are in.' },

  { key: 'setup-backups', grp: 'setup', who: 'nils', due: '2026-12-10', title: 'Turn on daily backups of the Academy database',
    what: 'Checked on 3 December: the Postgres database on Railway has no backups and no backup schedule. One bad delete or a failed update would lose every result, plan and note. Daily and weekly backups are a Railway Pro setting.',
    how: 'Say yes to Claude in chat and Claude sets the schedule (daily and weekly), or do it in Railway: Postgres, Backups. Then Claude restores one backup into a copy to check it works.', doneWhen: 'A schedule exists and one restore has been tested.' },
  { key: 'setup-digest', grp: 'setup', who: 'nils', due: '2026-12-16', title: 'Connect a Teams channel for the Monday summary',
    what: 'Every Monday at 8:00 Paris time the Academy can post what it needs from the admins this week: plans to approve, messages, reviews, who\'s behind, last week\'s challenge. It\'s built and previewed on Today (Monday summary); it only needs a channel.',
    how: 'In the admins\' Teams channel, add the Workflows template "Post to a channel when a webhook request is received" and copy its link. In Railway, add it to academy-tracker as DIGEST_WEBHOOK_URL. A Slack incoming webhook works too.', doneWhen: 'Today, Monday summary, Send now posts in the channel.' },

  ...Q1_ITEMS,

  // ---------------------------------------------------------------- after launch
  { key: 'dec-capstone-load', grp: 'after', who: 'nils', due: '2027-01-15', title: 'How do we fit the capstones into week 11?',
    what: 'About 30 minutes per client-facing trainee, all in the same week, next to the Final knowledge test. Spread them over weeks 10 to 12, or keep week 11?',
    how: 'Write the choice in the note.', doneWhen: 'The choice is in the note.' },
  { key: 'dec-certificate', grp: 'after', who: 'nils', due: '2027-01-15', title: 'Is the Certificate card enough?',
    what: 'The certificate is a card in My Collection. Some may want something to show outside the Academy: a PDF, or a line in their HR file.',
    how: 'Write the choice in the note.', doneWhen: 'The choice is in the note.' },
  { key: 'seasons', grp: 'after', who: 'claude', due: '2027-01-15', title: 'Seasons: the Academy after the 12 weeks',
    what: 'What changed and Up to date (from KUDO releases), refreshers, an Expert level, mentoring newcomers, a yearly re-baseline, seasonal card sets.' },
  { key: 'zoom-marketplace', grp: 'after', who: 'nils', due: '2027-01-15', title: 'A new course: Zoom with Marketplace',
    what: 'Zoom with Marketplace is a different product from the KUDO Zoom integration (the bot). It needs its own course.', how: 'Share the product documentation or a recording with Claude.', doneWhen: 'The sources are with Claude.' },
  { key: 'c-overview', grp: 'after', who: 'claude', due: '2027-01-15', title: 'One Program overview for the whole cohort', waits: ['dec-clock'],
    what: 'The cohort week by week: who\'s in which week, what\'s due, where the group slips. It brings Team\'s header and the team readiness on Targets onto one page, for the monthly update.' },
  { key: 'c-viewer', grp: 'after', who: 'claude', due: '2027-02-01', title: 'A read-only role for team leads and management',
    what: 'Sees Team, Targets and Weekly Challenge for their people, without 1:1 notes, recordings or settings. Today the only choice is full admin rights.' },
  { key: 'c-nudge-send', grp: 'after', who: 'claude', due: '2027-02-01', title: 'Send nudges from the Academy', waits: ['setup-digest'],
    what: 'Today\'s check-in messages, and the Weekly Challenge\'s Not played yet list, sent from the Academy (Teams or email) instead of copied and pasted.' },
  { key: 'c-search', grp: 'after', who: 'claude', due: '2027-01-15', title: 'Search across the admin side',
    what: 'One search box in the menu for people, courses and questions.' },
  { key: 'c-sso', grp: 'after', who: 'nils', due: '2027-03-31', title: 'Sign in with KUDO company accounts',
    what: 'Single sign-on would remove the shared first password and forgotten-password requests. It needs IT to register the Academy with KUDO\'s sign-in provider.', how: 'Ask IT whether and when; write the answer in the note.', doneWhen: 'IT has answered.' },
  { key: 'self-hosted-video', grp: 'after', who: 'nils', due: '2027-01-15', title: 'Host the lesson videos in the Academy?',
    what: 'Play the videos in an Academy player (speed, resume, chapters, captions) instead of Vimeo. Trade-off: storage and streaming costs on Railway, and new versions uploaded in the Academy.', how: 'Parked: to weigh.', doneWhen: 'The decision is in the note.' },
];

/** Copy the list into the database: new items appear, wording follows this file, admins' work is kept. */
export async function syncLaunch() {
  const keys = [];
  for (const [i, it] of ITEMS.entries()) {
    keys.push(it.key);
    await q(`INSERT INTO launch_items (key, grp, who, due, title, what, how, done_when, waits, sort, source)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'plan')
             ON CONFLICT (key) DO UPDATE SET grp=$2, who=$3, due=$4, title=$5, what=$6, how=$7, done_when=$8, waits=$9, sort=$10, retired=false`,
    [it.key, it.grp, it.who, it.due, it.title, it.what || '', it.how || '', it.doneWhen || '', it.waits || [], i]);
    if (it.closed) await q(`UPDATE launch_items SET status='done', done_at=COALESCE(done_at, now()), note=COALESCE(NULLIF(note,''), $2), updated_at=now() WHERE key=$1 AND status<>'done'`, [it.key, it.closed]);
    if (it.amend) await q("UPDATE launch_items SET note = $2 || CASE WHEN COALESCE(note,'') = '' THEN '' ELSE E'\\n' || note END WHERE key=$1 AND position($2 in COALESCE(note,'')) = 0", [it.key, it.amend]);
  }
  // Items no longer in this file leave the list (their history stays in the database).
  await q("UPDATE launch_items SET retired=true WHERE source='plan' AND NOT (key = ANY($1))", [keys]);
}
