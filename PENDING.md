# KUDO Academy: pending items

Generated from the Launch items in the code (`npm run pending`). Reveal: 2026-12-17. The live list is the **Launch** page in the Academy (admins): items closed there with a note may not show as closed here. Pasting "Copy the updates for Claude" from the Launch page gives the live state.

68 open items in the code.

## Recordings to make

Screen recordings Claude needs to rebuild KUDO and client screens. No client names or real participant data on screen.

- **KUDO screens not recorded yet** (Any admin, due 2026-12-09)
  The live meeting page, AI detection and voices, the onsite QR code, the KUDO Live phone app (Meet Now), the preparation materials page and partial booking. Done on 4 Dec: creating an AI meeting (both types), the Overview and its links, the Mobile Link page (before the start, joining, Voice, Captions, Audio, Caption Settings), booking interpreters, adding the client's own interpreter, and the interpreter lobby and console. Done on 4 Dec, Audio Manager: the Audio manager switch, Users, Audio Managers, and the Audio Manager's Venue audio IN and OUT (built into the Hybrid course, KUDOG and exercise 17, "Set up a hybrid meeting for the venue's AV engineer").
  How: Use a test KUDO meeting or a test account. Record the full screen at normal speed, clicking through every screen listed. Put the file in a folder the admins can reach and paste its link in the note, then mark it done.
  Done when: Each screen listed appears in a recording linked in the note.
- **Usage & analytics in the KUDO admin interface** (Any admin, due 2026-12-10)
  No lesson covers Usage & analytics yet. Needed: every screen and filter of Usage & analytics in a KUDO client account (platform hours used and available, meetings, languages, attendees, exports), and what a client typically asks about it.
  How: Use a test KUDO meeting or a test account. Record the full screen at normal speed, clicking through every screen listed. Put the file in a folder the admins can reach and paste its link in the note, then mark it done. Add any Help Center article or internal guide on usage and billing reports to the note.
  Done when: A recording of every Usage & analytics screen is linked in the note.
- **The Meet Now app (KUDO Live)** (Any admin, due 2026-12-10)
  The Meet Now course was written from the Help Center and the product guide; no one has recorded the app yet. Needed, on a phone: signing in to KUDO Live, Meet Now, the meeting details with speaker and translation languages, Start, Share and the participant QR; then a second phone joining in each mode (Two-Way, One-Way by QR with no app, Only Captions), what each one sees and hears, and ending the meeting.
  How: Use a test KUDO meeting or a test account. Record the full screen at normal speed, clicking through every screen listed. Put the file in a folder the admins can reach and paste its link in the note, then mark it done.
  Done when: The link is in the note.

## Facts to check

Lines in the lessons that go a step beyond the sources. Check them in KUDO or with the product team, and write the answer in the note.

- **Check the new Explain it and quick recall questions** (Any admin, due 2026-12-10)
  Explain it now asks for the idea, not the clicks (14 courses). The written practice became a timed quick recall: a stage of the client's journey, a hidden question, keywords (14 courses). All built from facts already in each course.
  How: Courses, open a course: its Practice and Explain it show the question and the points that are scored. Try one quick recall in View as a trainee. Write anything to change in the note: course, question, point.
  Done when: The note lists the changes, or says they're fine.
- **Teams admin center: availability instead of permission policies** (Nils or Jack, due 2026-12-11)
  From the 4 Dec recording, the Teams course now says: the admin makes KUDO available to the hosts on the app page (Users and groups) and allows third-party apps in Org-wide app settings; changes can take up to 24 hours. It used to say "the app permission policy lets hosts use third-party apps", the older Microsoft model that some organizations may still have. In the new exercise, the labels the video didn't show (the "No third-party apps available" option, the group picker) are generic.
  How: Check against a real tenant or the IT guide you send clients; write anything that differs in the note.
  Done when: Confirmed or corrected in the note.
- **Teams lobby: "Unverified" or "Suspected threats"?** (Any admin, due 2026-12-11)
  Microsoft's page on external bots (updated 24 Nov 2026) has three policy options: "Do not detect bots", "When detected, require approval before joining" (default) and "Block all detected bots". The course and the Teams admin exercise now include all three. The same page says registered bots wait under "Waiting" and unverified bots under "Suspected threats" in the lobby. Our Teams lesson and exercise show the KUDO bot as "Unverified" in the waiting room, from an earlier real meeting. Also, the page names Set-CsTeamsMeetingPolicy in the text but Set-CsTeamsEventsPolicy in its examples; the course names neither.
  How: Join a Teams meeting with a KUDO AI bot on a current tenant and note the exact lobby heading and label the host sees. Write it in the note.
  Done when: The real lobby label is in the note, and the lesson and exercise match it.
- **AI types: "AI speech & captions" is still on the KUDO form** (Any admin, due 2026-12-11)
  On 2 Dec the names were settled as Audio + Captions and Captions-Only, and the lesson called "AI Speech & Captions" and "AI Captions Only" older names. The KUDO meeting form recorded on 4 Dec still says "AI speech & captions" and "AI captions only" (the KUDO for Teams tab says Audio + Captions). The lessons now say the form uses those labels, and the sandbox form uses them word for word. Teaching names elsewhere are unchanged.
  How: Say which names trainees should say to clients: the form labels, Audio + Captions and Captions-Only, or both. Write it in the note.
  Done when: The note says which names to teach.
- **Interpreter-credits, and when booking goes grey** (Any admin, due 2026-12-11)
  From the 4 Dec booking recording: a 1-hour meeting with English, French and Spanish showed 2 interpreter-credits, and Book Interpreters was grey for a meeting the same day. (Settled by Nils on 4 Dec: one interpreter works up to one hour on KUDO; the ISO 23155 line on the form says 45 minutes, and the lesson now says KUDO allows up to one hour.)
  How: Say what decides the number of interpreter-credits, and how close to the meeting Book Interpreters goes grey. Write it in the note.
  Done when: The note answers both questions.
- **AI Assist: what it does, for interpreters and for participants** (Any admin, due 2026-12-11)
  The courses only say that captions appear on the Mobile Link of a Human Interpretation meeting when "AI Assist & Transcripts" is on. Nils gave the outline on 4 Dec: AI Assist helps the interpreter, it enables captions for participants in Human Interpretation meetings, and those captions are generated from the interpreter's output. The form's disclaimer adds that it "provides real-time captions in the source language to support interpreters" and that they may contain inaccuracies. Still missing: what the interpreter sees and does with it on the console, where participants see the captions (the Mobile Link only, or the meeting too), and what the transcripts are and who gets them.
  How: Write the details in the note, or record a minute of the interpreter console and the participant's view with AI Assist on.
  Done when: The note answers the three missing points.
- **The questions asked in the client calls** (Any admin, due 2026-12-11)
  The client-call exercises (Teams, Zoom, Google Meet, Webex, Widget, RTMP, HLS) each use seven deciding questions (Teams: eight since 4 Dec, with who speaks and the attendees' mic and camera). Are they KUDO's real discovery list for that request? Anything missing?
  How: Open each exercise in View as a trainee, compare with how the team qualifies a request.
  Done when: The note lists any question to add, change or remove (or says they're right).
- **Check the new courses: Security, and Running a client session** (Any admin, due 2026-12-11)
  Built on 2 Dec from the documents you shared: Security, privacy and compliance (Infosec and Engineering tracks, and week 7 of the Program) and Running a client session (week 2 of the Program, from the client call cheat sheet). The Network, AI, Teams and Widget courses also gained new points.
  How: Courses: open each one. Ask the Infosec lead to read Security. Write anything to change in the note.
  Done when: The note lists the changes, or says they're fine.
- **Deep review of every course** (Any admin, due 2026-12-14)
  Every course read in full by someone who knows the product, before the team sees it: the lesson, the client story and call, the questions, the Explain it prompt, the sandbox and the hand-over rules. Look for wrong or outdated facts, steps that don't match the platform today, unclear wording, and anything missing a trainee would need on a real call.
  How: Courses: split the 17 courses between the admins. Write each change in the note with the course name, or say a course is fine.
  Done when: The note covers all 17 courses.

## Decisions

Choices that change how the Academy behaves. Write the decision in the note.

- **How long do we keep trainees' data?** (Nils or Jack, due 2026-12-16)
  Today: Explain it audio is deleted after 60 days (its transcript and score stay); session recordings are deleted as soon as they're transcribed. Transcripts, answers, notes and results are kept until the person is deleted, and nothing deletes leavers. Infosec may want a limit, and trainees may ask. Claude's proposal: keep the 60 days for audio; delete everything else 12 months after a person is deactivated. Once decided, Claude builds the automatic clean-up.
  How: Write the rule in the note; ask the Infosec lead if needed.
  Done when: The rule is in the note.
- **What happens when a trainee falls far behind?** (Nils or Jack, due 2026-12-16)
  Today suggests a friendly check-in when a trainee is behind pace or quiet for 10 days. Is there a point where their manager is told, or where the plan is rebuilt for them?
  How: Write the rule in the note, or "check-ins only".
  Done when: The rule is in the note.

## Setup and assets

Settings and files outside the Academy.

- **Turn on daily backups of the Academy database** (Nils or Jack, due 2026-12-10)
  Checked on 3 December: the Postgres database on Railway has no backups and no backup schedule. One bad delete or a failed update would lose every result, plan and note. Daily and weekly backups are a Railway Pro setting.
  How: Say yes to Claude in chat and Claude sets the schedule (daily and weekly), or do it in Railway: Postgres, Backups. Then Claude restores one backup into a copy to check it works.
  Done when: A schedule exists and one restore has been tested.
- **Every lesson needs at least one video** (Any admin, due 2026-12-11)
  Each of the 17 courses must have at least one video: the full journey, the concept video, or both. Checked on 4 Dec 2026 against the links set in the code, 11 have none: The KUDO Meeting Platform; AI Translation and the Glossary; Human Interpretation and Marketplace; KUDO bot for Google Meet and Webex; Onsite events and the Mobile Link; Meet Now in the KUDO Live app; KUDO essentials; Getting to know you; From the field: what clients run into; Security, privacy and compliance; Running a client session. The six with a video: Teams, Zoom, the Widget and RingCentral, Hybrid, RTMP, HLS. The Academy updates this list from the live links each time it starts and each time a video link is saved, and closes the item when none is missing.
  How: Courses, open the course, the video link field: paste the Vimeo link (full journey) or the concept video. Record the video first if it doesn't exist. Ready to use: the "How to use the Mobile Link" Vimeo video for Onsite (see its own item). The screen recordings of 4 Dec could become full-journey videos for the Platform (AI meeting setup, screen sharing), AI (Mobile Link) and Human Interpretation (booking, own interpreter) courses once edited: they show saved logins and client account names in Chrome's autofill, so cut those parts first.
  Done when: Every course has a video (the item closes by itself).
- **Put the "How to use the Mobile Link" video in the Onsite course** (Any admin, due 2026-12-11)
  The short KUDO video of the attendee journey (scan the QR code, choose a language, captions, caption settings, audio on and off) that Nils shared on 4 Dec. The course text now follows it; trainees should see it next to the Onsite lesson, and it's the video to send attendees before an onsite event.
  How: Courses, Onsite events and the Mobile Link, the video link field: paste the Vimeo link from the 4 Dec message.
  Done when: The video plays in the Onsite course.
- **Bring trainees' photos from the BambooHR org chart, through the browser** (Nils or Jack, due 2026-12-12)
  The Academy shows each person's photo next to their name. Decision of 5 Dec: no BambooHR API key for now; Claude collects the photos from the org chart in Nils's browser and uploads them in the Academy.
  How: With Nils's computer on, Chrome open and Claude in Chrome signed in, ask Claude: "bring the trainees' photos from BambooHR". Claude opens the org chart, matches each Academy person by name and work email, and uploads each photo on their profile (Account tab, Photo). People without a photo in BambooHR keep their initials. New hires need the same step later (or the API key, if that decision changes).
  Done when: Users & access, Photos, says most people have a photo.
- **Try Session recordings once, with real files** (Any admin, due 2026-12-15)
  Session recordings now take three kinds: a product recording (the Academy proposes course updates, the video included), a 1:1 and a group session (questions asked, and a recap with key takeaways to send). Each trainee profile opens on At a glance.
  How: Upload one real Teams transcript of a 1:1 with a test trainee, draft the recap, edit it and send it; check it on their Home with View as a trainee. Then upload the transcript of a release walkthrough as a product recording, review the proposed changes and apply only what is right (Undo all changes puts everything back). Note anything unclear.
  Done when: A recap was sent and a product recording reviewed. What was unclear is in the note.
- **Connect a Teams channel for the Monday summary** (Nils or Jack, due 2026-12-16)
  Every Monday at 8:00 Paris time the Academy can post what it needs from the admins this week: plans to approve, messages, reviews, who's behind, last week's challenge. It's built and previewed on Today (Monday summary); it only needs a channel.
  How: In the admins' Teams channel, add the Workflows template "Post to a channel when a webhook request is received" and copy its link. In Railway, add it to academy-tracker as DIGEST_WEBHOOK_URL. A Slack incoming webhook works too.
  Done when: Today, Monday summary, Send now posts in the channel.

## People and data

Getting the real team into the Academy. Real data stays in the Academy only: never in shared folders, chats or the code.

- **Set the expert pace of each sandbox** (The KUDO Trainer, due 2026-12-12)
  Each sandbox scores time against an expert run (10% of the score). Today the expert times are estimates. The KUDO Trainer sets them.
  How: View as a trainee, then run each of the 17 sandbox exercises once at your normal pace, without hints. At the end, the result shows your time and the expert's path. Write in the note each exercise with your time, and any step that doesn't match KUDO.
  Done when: The note has a time for each of the 17 exercises.
- **Give everyone their track** (Any admin, due 2026-12-12)
  Waits for: Add the real team.
  Client-facing people take the 12-week Program. Marketing, Finance, Infosec, Engineering and Product, and everyone else get their own short track. Tick New to KUDO for newcomers: they start with Month 0. The other departments open in Q1: lock them with their track (Users & access, Lock or unlock a group) so their accounts are ready but closed.
  How: Users & access, open a person, Account tab, Track. The Team page then filters by track.
  Done when: Every person has the right track, and every department outside the client-facing team is locked.
- **Take one course as a trainee, end to end** (Any admin, due 2026-12-14)
  Every admin takes at least one course start to finish, as trainees will.
  How: View as a trainee, pick a test trainee, take a course: Learn, Practice, Decide, Explain it, Prove it. Write anything wrong or unclear in the note (page and what you saw).
  Done when: Each admin has written their course and findings in the note.
- **Approve every 12-week plan** (Any admin, due 2026-12-16)
  Waits for: Import the initial assessment; Give everyone their track; When does the 12-week clock start?.
  Nothing reaches a trainee before an admin approves it. Month 0 and the other tracks approve themselves.
  How: Plans: open each plan waiting for approval, check the focus areas, Approve.
  Done when: Plans shows no plan waiting.
- **Book the kick-off 1:1s and the first group session** (Any admin, due 2026-12-16)
  Waits for: Approve every 12-week plan.
  Each client-facing trainee has a kick-off 1:1 in week 1; newcomers have a welcome 1:1.
  How: Today lists the 1:1s due. Add the group session in Plans, Group sessions. Send the calendar invites from your own calendar.
  Done when: Every week-1 session has a date.

## Launch day

On 17 December.

- **Send everyone their access** (Any admin, due 2026-12-17)
  Waits for: Add the real team.
  The Academy address (academy.kudo.ai) and the generic password. They choose their own password at first sign-in.
  How: Send the address to everyone. Give the generic password privately, never in a shared channel or a group email.
  Done when: Everyone has been sent their access.
- **Watch the first day** (Any admin, due 2026-12-17)
  Messages from trainees, and people who haven't signed in yet.
  How: Today shows messages and who to nudge. Users & access shows who hasn't chosen a password yet; Reset password if someone is locked out (it gives a one-time password, shown to you once, to pass on yourself).
  Done when: Every message has an answer by the end of the day.

## Claude builds

Built by Claude once what it waits on is done. Nothing to do here but follow.

- **Listen to the lesson: an audio version of Learn** (Claude builds it, due 2026-12-12)
  A "Listen" button in the Learn step reads the lesson aloud, page by page, with the book turning by itself, so people can learn between calls or on the go. Works with the story (slides) and with Key points. Idea from the 5 Dec market review (Confirm Learn:Up turns content into podcast or narration).
  How: First version with the voice built into the browser: free, no key, works on computers and phones; KUDO is read as one word. A more natural voice later would need a text-to-speech service and its key, added in Railway by a person (a decision for Nils or Jack). Pauses when the trainee turns a page or leaves; respects the reduced-motion and sound settings of the device.
  Done when: Every Learn page of the 12 courses can be listened to, on a computer and a phone, and the KUDOG tips mention it.
- **Apply the expert times to the sandboxes** (Claude builds it, due 2026-12-14)
  Waits for: Set the expert pace of each sandbox.
  Each sandbox's expert time follows the KUDO Trainer's runs, and any step that differs from KUDO is fixed.
- **Talk to the client: an AI role play in each course** (Claude builds it, due 2026-12-15)
  A new practice in the Practice step: the trainee talks with a simulated client (an event organizer who needs Teams, RTMP, the Widget, a hybrid event...) by voice or in writing. KUDOG plays the client from the course's client call brief, asks follow-up questions, and pushes back like a real client would. At the end, KUDOG gives feedback on the course's key points: what the trainee asked, what they explained, and whether they said when to bring in Technical Support or Language Services. Idea from the 5 Dec market review (Confirm Learn:Up sells AI simulations).
  How: Practice only: as many runs as the trainee likes, never a result of record, never moves the level. The KUDO Trainer sees the conversations on the trainee's page. Uses the AI already set up for KUDOG; when it's off, the role play says it can't run and the step stays complete without it. Starts with the courses that have a client call brief.
  Done when: Each course with a client call brief has its role play, KUDOG's feedback names the key points covered and missed, and the KUDO Trainer can read the conversations.
- **Correct the screen mocks in the lesson slides** (Claude builds it, due 2026-12-15)
  Waits for: The client's side of the integrations; KUDO screens not recorded yet.
  The slides follow the real screens.
- **A lesson on Usage & analytics** (Claude builds it, due 2026-12-15)
  Waits for: Usage & analytics in the KUDO admin interface.
  Built from the recording: a new section in the KUDO Meeting Platform course (what the client admin sees, how to read it, what to answer when a client asks about hours or attendance), slides in its story, test questions, the Usage & analytics screen in the sandbox made to match, and KUDOG's knowledge.
- **Apply the checked facts and decisions** (Claude builds it, due 2026-12-15)
  Waits for: The questions asked in the client calls; In courses with a sandbox, is the sandbox enough for Practice?.
  Lessons, exercises and KUDOG's knowledge follow the answers. Done so far: End Meeting, the RingCentral Meeting ID, ON24, RTMP start, interpreter lead time, sandbox scoring, the AI type names, 48 kbps, Mobile Link and WebLink, Teams on mobile, the glossary tools and the 24-hour advice, the Recognize limit, Webex recording and chat, roles, Zoom (bot, not Marketplace). Still waiting: the client-call questions.
- **AI Assist in the courses and KUDOG** (Claude builds it, due 2026-12-15)
  Waits for: AI Assist: what it does, for interpreters and for participants.
  The Human Interpretation course, its questions and KUDOG explain AI Assist: what it does for the interpreter, the captions it gives participants, and that those captions come from the interpreter's output, not the speaker.
- **Meet Now course matched to the app** (Claude builds it, due 2026-12-15)
  Waits for: The Meet Now app (KUDO Live).
  The Meet Now lesson, questions and KUDOG use the app's real screen labels and steps from the recording, and anything the recording contradicts is fixed.
- **Apply the deep course review** (Claude builds it, due 2026-12-16)
  Waits for: Deep review of every course.
  Every change from the deep review is made in the courses, questions, sandboxes and KUDOG; anything the sources disagree on goes to Facts to check.

## Extended access (Q1 2027)

The rest of KUDO joins in Q1, each department with a track fitted to its role. Send each department head their questions (Copy the questions), paste the answers in the note, and Claude builds from them. Not counted in the launch.

- **When does each department open, and in what order?** (Nils or Jack, due 2027-01-08)
  The all-hands on 17 December announces extended access in Q1. One opening date for everyone, or department by department as each track is ready? The date goes on the locked accounts, which then open by themselves.
  How: Agree it with Fardad; write the dates in the note.
  Done when: The dates are in the note.
- **Required or optional for the other departments, and how much time?** (Nils or Jack, due 2027-01-08)
  The client-facing team follows a 12-week Program. For the others: a required track with a deadline, or open learning? A fair time a week (for example 30 minutes)? Do department heads see their people's progress? That last answer decides whether the read-only role comes first.
  How: Agree it with Fardad and the department heads; write it in the note.
  Done when: The rule is in the note.
- **Finance: in Q1, and with whom?** (Nils or Jack, due 2027-01-08)
  A Finance and accounting track exists (KUDO essentials, platform, human interpretation) and waits for pricing and invoicing facts. Finance isn't in the list of departments for Q1. Keep it, and who answers its questions, or fold its people into Everyone else?
  How: Write the choice and the contact in the note.
  Done when: The choice is in the note.
- **Language Services: the 12-week Program, or a track of its own?** (Nils or Jack, due 2027-01-08)
  Today Language Services is one of the client-facing teams, so its people get the full 12-week Program from January. You listed it with Marketing and Product under Chloe for Q1. Keep it in the Program, or give it its own track (interpreters, quality, booking) in Q1?
  How: Write the choice in the note. If it moves, lock its people now (Users & access, Lock or unlock a group, team Language Services).
  Done when: The choice is in the note.
- **Split Engineering and Product into two tracks?** (Nils or Jack, due 2027-01-08)
  One track covers both today. Product sits with Chloe and Engineering with Nitin, and they need different depth: Product explains and decides, Engineering builds and fixes.
  How: Write the choice in the note.
  Done when: The choice is in the note.
- **Fardad (CEO): the KUDO identity everyone shares** (Nils or Jack, due 2027-01-15)
  One conversation that sets the frame for every track: the words everyone at KUDO uses, what success means, and what stays out.
  How: Send the questions or ask them in a 30-minute call; paste the answers in the note.
  Done when: The answers are in the note.
  Questions for Fardad:
  1. In one or two sentences, what should every person at KUDO be able to say about what KUDO does and for whom?
  2. Which three things about KUDO should nobody at KUDO ever get wrong?
  3. What would success look like at the end of Q1 for the whole company, and how would you like it measured (completion, a short test, fewer questions to Support, something else)?
  4. Should the Academy be required for every department? How much time a week is fair to ask?
  5. Who should see progress: department heads, managers, or only the person?
  6. Would you record a 2-minute welcome video to open the Academy to the whole company?
  7. Is anything off limits for the courses (numbers, strategy, roadmap, client names)?
- **Chloe (Marketing): what the Marketing track needs** (Nils or Jack, due 2027-01-15)
  The Marketing track exists (KUDO essentials, platform, AI Translation, human interpretation) and waits for positioning and claims.
  How: Send the questions to Chloe; paste the answers or links in the note.
  Done when: The answers are in the note.
  Questions for Chloe:
  1. What are the approved positioning line and the three messages Marketing repeats most?
  2. Which claims may we make and which not (AI quality, number of languages, other numbers, "certified")?
  3. Which client names and logos are cleared for use, and where is that list kept?
  4. What should a marketer be able to explain on their own after the track (for example AI vs human interpretation, the integrations, events)?
  5. What do prospects, partners or press ask most that the team should answer without help?
  6. Which documents should the track link to (brand guidelines, press kit, product sheets)?
  7. Who in Marketing reviews the track before it opens?
- **Chloe (Product): what the Product track needs, and who checks the facts** (Nils or Jack, due 2027-01-15)
  Product is part of the Engineering and Product track today. Product is also the best reviewer for the facts in every course (the Facts to check items).
  How: Send the questions to Chloe; paste the answers in the note.
  Done when: The answers are in the note.
  Questions for Chloe:
  1. What should people outside Product be able to say about what's coming, and what must they never say?
  2. Which product areas should each department understand in depth, and which only at a high level?
  3. What changes in Q1 would make the current courses out of date (new features, renamed screens, retired options)?
  4. How are release notes produced, and can the Academy get them as soon as they're published (it turns them into lesson updates)?
  5. Who in Product can review the facts in the courses, and how often?
  6. What should a product manager be able to do after the track?
- **Chloe (Language Services): what the Language Services track needs** (Nils or Jack, due 2027-01-15)
  Goes with the decision on whether Language Services stays in the 12-week Program.
  How: Send the questions to Chloe; paste the answers in the note.
  Done when: The answers are in the note.
  Questions for Chloe:
  1. Which of the client-facing courses matter most for Language Services (human interpretation and Marketplace, glossary, events, AI Translation)?
  2. What should the team know about interpreters that isn't in the courses yet: onboarding, quality, booking lead times, rates, cancellations?
  3. What do clients ask Language Services most, and which answers should be the same across the team?
  4. Where do Language Services and AI Translation meet, and how should the team talk about choosing one or the other?
  5. Is anything interpreter-facing (outside KUDO staff) in scope later?
  6. What should a Language Services team member be able to do after the track, and who reviews it?
- **Nitin (Engineering): what the Engineering track needs** (Nils or Jack, due 2027-01-15)
  The Engineering and Product track exists (KUDO essentials, what happens in the field, platform, AI Translation, Zoom, Teams, security). Engineering is also the source for technical facts in the client-facing courses.
  How: Send the questions to Nitin; paste the answers in the note.
  Done when: The answers are in the note.
  Questions for Nitin:
  1. What should every engineer understand about how clients use KUDO in live events, and what goes wrong most?
  2. Does the depth differ by role (backend, frontend, mobile, QA, DevOps)? Which parts matter for each?
  3. How should a support escalation reach Engineering, and what must it contain? (The client-facing courses can teach that too.)
  4. Which technical facts in the courses should an engineer check (ports and domains, limits, integration behavior)?
  5. Who in Engineering reviews the technical accuracy, and how often?
  6. How much time a week can engineers give, and what should they be able to do after the track?
- **Franck (Infosec): review the security course and set the data rules** (Nils or Jack, due 2027-01-15)
  The Security, privacy and compliance course was built on 2 Dec from published KUDO documents. Franck's review makes it the reference, and two Academy decisions need him too: data retention and backups.
  How: Send the questions to Franck; paste the answers in the note.
  Done when: The answers are in the note.
  Questions for Franck:
  1. Could you review the Security, privacy and compliance course (about 60 minutes) and mark anything wrong or missing?
  2. Which answers to security questionnaires may staff give on their own, and when must they hand over to Infosec?
  3. What are the rules for staff on client data: recordings, transcripts, sharing files, using AI tools?
  4. Should required yearly trainings (security awareness, privacy) live in the Academy?
  5. How long should the Academy keep trainees' recordings, answers and notes, and does it need backups kept for a set time?
  6. Should the Academy sign in with KUDO company accounts (single sign-on), and who in IT sets it up?
- **Annabelle (Legal): what the Legal track needs, and what every course must respect** (Nils or Jack, due 2027-01-15)
  There's no Legal track yet. Legal also sets the limits on what every course says (claims, promises, client names).
  How: Send the questions to Annabelle; paste the answers in the note.
  Done when: The answers are in the note.
  Questions for Annabelle:
  1. What should every person at KUDO know about contracts, data processing agreements and the terms of service?
  2. What must staff never promise a client (accuracy of AI, availability, liability, confidentiality)?
  3. What are the rules for using client names, logos and recordings?
  4. What applies to interpreters' work: consent to record, rights on recordings, confidentiality?
  5. Does the Academy itself need a notice for employees about their recordings and answers?
  6. Would a short Legal track for everyone be useful, and who reviews it?
- **KUDO essentials for everyone, in the CEO's words** (Claude builds it, due 2027-02-01)
  Waits for: Fardad (CEO): the KUDO identity everyone shares.
  The shared lines, the three things nobody gets wrong, and what stays out, built into KUDO essentials and KUDOG's knowledge, so every track starts from the same identity.
- **A read-only view for department heads** (Claude builds it, due 2027-02-01)
  Waits for: Required or optional for the other departments, and how much time?.
  When the other departments join, each department head sees their own team's progress (who started, courses done, test results, who is falling behind) without being an Academy admin. Only their department's people, read only: no AI drafts, no other teams, no admin pages, no changes. Idea from the 5 Dec market review (TalentLMS sells it as Group Supervisor).
  How: An admin gives the view to a person for one or more departments, under Users & access. The department head signs in as usual and finds a "My team" page. Every view is in the Activity log. Test accounts and the practice team never show. Nils or Jack decide who gets it (a note on this item is enough).
  Done when: A department head can follow their team, sees nothing else, and the KUDO Trainer can give or take the view back in one step.
- **An accessibility check before the other departments join** (Claude builds it, due 2027-02-01)
  A full check of the trainee and admin pages against WCAG 2.2 AA, the common standard for accessible websites: color contrast, everything usable with the keyboard alone, screen reader labels, captions or transcripts for videos and recordings, text that still works at 200% zoom, and the sandboxes and book reader on a phone. The Academy already respects reduced motion and labels its icons; this closes the remaining gaps. Idea from the 5 Dec market review (TalentLMS shows an accessibility certification).
  How: Claude runs automated checks on every page, then goes through the main journeys with the keyboard and a screen reader, fixes what it finds, and lists anything that needs a person (for example captions on outside videos).
  Done when: Every page passes the automated check, the main journeys work with the keyboard and a screen reader, and what is left is listed in the note.
- **The Marketing track, fine-tuned** (Claude builds it, due 2027-02-15)
  Waits for: Chloe (Marketing): what the Marketing track needs.
  Positioning and claims in the lessons, a client story for a marketer, test questions on what may and may not be said, and the outcomes Chloe set.
- **The Product track, and the facts checked** (Claude builds it, due 2027-02-15)
  Waits for: Chloe (Product): what the Product track needs, and who checks the facts; Split Engineering and Product into two tracks?.
  A Product track (or the shared one, adjusted), the release-note flow from Product, and the open Facts to check closed with Product's answers.
- **Language Services: its track or its Program, fine-tuned** (Claude builds it, due 2027-02-15)
  Waits for: Chloe (Language Services): what the Language Services track needs; Language Services: the 12-week Program, or a track of its own?.
  Interpreter-side knowledge in the human interpretation course, and a track of its own if Language Services leaves the Program.
- **The Engineering track, by role** (Claude builds it, due 2027-02-15)
  Waits for: Nitin (Engineering): what the Engineering track needs; Split Engineering and Product into two tracks?.
  Field knowledge and escalations for engineers, depth by role if Nitin wants it, and the technical facts in the client-facing courses checked.
- **Security course reviewed, and the data rules applied** (Claude builds it, due 2027-02-15)
  Waits for: Franck (Infosec): review the security course and set the data rules.
  Franck's corrections in the course, the questionnaire hand-over rule in every track, and the retention rule built into the Academy.
- **A Legal track, and Legal's limits in every course** (Claude builds it, due 2027-02-15)
  Waits for: Annabelle (Legal): what the Legal track needs, and what every course must respect.
  A new Legal track (or a Legal course for everyone), and the never-promise list checked against every lesson and KUDOG's answers.
- **Prepare each department locked, then open it** (Any admin, due 2027-02-15)
  Waits for: When does each department open, and in what order?.
  Import each department's people with their track, lock them with the opening date (Users & access, Lock or unlock a group), check one account per track with View as a trainee, then let the date open them. Their credentials can go out early: nothing works before the date.
  How: One department at a time, as its track is ready.
  Done when: Every department is open.

## After launch

Planned for after 17 December.

- **How do we fit the capstones into week 11?** (Nils or Jack, due 2027-01-15)
  About 30 minutes per client-facing trainee, all in the same week, next to the Final knowledge test. Spread them over weeks 10 to 12, or keep week 11?
  How: Write the choice in the note.
  Done when: The choice is in the note.
- **Is the Certificate card enough?** (Nils or Jack, due 2027-01-15)
  The certificate is a card in My Collection. Some may want something to show outside the Academy: a PDF, or a line in their HR file.
  How: Write the choice in the note.
  Done when: The choice is in the note.
- **Seasons: the Academy after the 12 weeks** (Claude builds it, due 2027-01-15)
  What changed and Up to date (from KUDO releases), refreshers, an Expert level, mentoring newcomers, a yearly re-baseline, seasonal card sets.
- **A new course: Zoom with Marketplace** (Nils or Jack, due 2027-01-15)
  Zoom with Marketplace is a different product from the KUDO Zoom integration (the bot). It needs its own course.
  How: Share the product documentation or a recording with Claude.
  Done when: The sources are with Claude.
- **One Program overview for the whole cohort** (Claude builds it, due 2027-01-15)
  Waits for: When does the 12-week clock start?.
  The cohort week by week: who's in which week, what's due, where the group slips. It brings Team's header and the team readiness on Targets onto one page, for the monthly update.
- **Search across the admin side** (Claude builds it, due 2027-01-15)
  One search box in the menu for people, courses and questions.
- **Host the lesson videos in the Academy?** (Nils or Jack, due 2027-01-15)
  Play the videos in an Academy player (speed, resume, chapters, captions) instead of Vimeo. Trade-off: storage and streaming costs on Railway, and new versions uploaded in the Academy.
  How: Parked: to weigh.
  Done when: The decision is in the note.
- **A read-only role for team leads and management** (Claude builds it, due 2027-02-01)
  Sees Team, Targets and Weekly Challenge for their people, without 1:1 notes, recordings or settings. Today the only choice is full admin rights.
- **Send nudges from the Academy** (Claude builds it, due 2027-02-01)
  Waits for: Connect a Teams channel for the Monday summary.
  Today's check-in messages, and the Weekly Challenge's Not played yet list, sent from the Academy (Teams or email) instead of copied and pasted.
- **Sign in with KUDO company accounts** (Nils or Jack, due 2027-03-31)
  Single sign-on would remove the shared first password and forgotten-password requests. It needs IT to register the Academy with KUDO's sign-in provider.
  How: Ask IT whether and when; write the answer in the note.
  Done when: IT has answered.
