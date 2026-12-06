// KUDO Academy curriculum. Content is written for KUDO from: the CM Onboarding Guide V3, the KUDO explainer video scripts
// (Academy SharePoint folder) and the current Help Center (support.kudoway.com). Where the sources disagree, the
// decision recorded in the programme document is used (see SOURCE_DECISIONS at the bottom).
// Depth: know = explain it and when to propose it; setup = configure it with the client and run event day;
// handover = spot the trigger, brief Technical Support, stay in the conversation.

export const ACADEMY_FOLDER = 'https://kudolive.sharepoint.com/:f:/g/techsupport/IgC9rpe-0QEST7B7F2PXuJVnAeeaXCwU-OcQ9IxSHBq6pE0?e=lAaHQC';
import { EXTRA_MODULES } from './tracks.js';
const HC = 'https://support.kudoway.com/hc/en-us/articles/';
const hc = (id, title) => ({ type: 'article', title, url: HC + id });
const video = (title) => ({ type: 'video', title: `Explainer video: ${title}`, url: ACADEMY_FOLDER, note: 'In the Academy SharePoint folder' });
const guide = (part) => ({ type: 'guide', title: `CM Onboarding Guide V3: ${part}`, url: ACADEMY_FOLDER, note: 'In the Academy SharePoint folder' });

export const DEPTH = {
  know: { label: 'Know', can: 'Explain what it is, who it is for and when to propose it' },
  setup: { label: 'Set up', can: 'Configure it with the client and run event day' },
  handover: { label: 'Set up with Support', can: 'Plan it with the client, set it up as you did in the sandbox, and hand the live part to Technical Support' },
};

// What KUDO can do (editorial audit, 2 Dec 2026; KUDO Core Platform group, 6 Dec 2026): the client requests KUDO
// answers, in four groups, each with the course that teaches it. Shown as the opening page of the KUDO Meeting Platform
// course, which opens every Program, so trainees see the whole picture before their first lesson. The Program orders
// courses by focus areas; this is the reading order when there is a choice.
export const COURSE_MAP = [
  { group: 'KUDO Core Platform (KCP)', intro: 'The KUDO meeting and the KUDO Live app. Every request starts here.', courses: [
    { key: 'platform', when: '"We want a multilingual meeting."' },
    { key: 'ai', when: '"Can AI do it?" Speed, scale, captions, the glossary.' },
    { key: 'hi', when: '"We want real interpreters." Booking, preparation, timing.' },
    { key: 'meetnow', when: '"A quick conversation, from a phone."' }] },
  { group: 'In the client\'s own tools', intro: 'The client keeps their meeting tool, and KUDO comes to it.', courses: [
    { key: 'teams', when: '"We run it in Microsoft Teams."' },
    { key: 'zoom', when: '"We run it on Zoom." The KUDO bot, first time.' },
    { key: 'external', when: '"It is on Google Meet, or a partner\'s Webex." The same bot, other rules.' }] },
  { group: 'In the room', intro: 'People in a venue, with or without people online.', courses: [
    { key: 'onsite', when: '"The audience is in the room, on their phones."' },
    { key: 'hybrid', when: '"Some speak in the room, some online, with the venue\'s system."' }] },
  { group: 'Big online audiences', intro: 'Many listeners, one way: KUDO on the client\'s web page, event platform or video channel.', courses: [
    { key: 'widget', when: '"On our website, ON24, Bizzabo or RingCentral."' },
    { key: 'rtmp', when: '"Stream it to YouTube or Facebook."' },
    { key: 'hls', when: '"An unlimited audience on our own web page."' }] },
];

export const MODULES = [
  {
    key: 'foundations', title: 'Foundations: how KUDO delivers languages', scenario: null, track: 'core', depth: 'setup', minutes: 60, delivery: 'both',
    summary: 'The two ways KUDO delivers languages, who does what in a meeting, and the lifecycle every scenario follows.',
    objectives: [
      'Explain the difference between Human Interpretation and AI Translation, and say which one a client scenario needs.',
      'Choose between Audio + Captions and Captions-Only with the one-speaker-to-many rule.',
      'Describe the Client, Host, Participant and Viewer roles.',
      'Walk through the meeting lifecycle: plan, create, prepare, rehearse, run, record, review.',
      'Say what to escalate, to whom, and with what information.',
    ],
    sections: [
      { title: 'Two ways to deliver languages', points: [
        'Human Interpretation (HI): professional interpreters work on dedicated language channels.',
        'AI Translation: KUDO listens to the speaker and translates live into speech, captions and transcripts.',
        'On Zoom and the other External meeting platforms (Google Meet, Webex), a KUDO bot joins the meeting; Teams has its own KUDO app with the bot. AI Translation works on all of them. Human Interpretation works on Zoom and Microsoft Teams (since May 2026, switched on account by account) and on Webex (all clients since November 2026). ON24 has no bot: it uses the KUDO widget.',
      ] },
      { title: 'The two AI types', points: [
        'Audio + Captions: one speaker, many listeners (keynotes, webinars, town halls). AI voice, captions, multilingual recordings and the AI customization tools. About 90% of clients use it.',
        'Captions-Only: discussions where speed matters more than voice. Lower latency, captions and transcripts, no AI speech.',
        'The rule: one speaker to many listeners, Audio + Captions. Everyone talks and speed matters, Captions-Only. The type is chosen when the meeting is created.',
      ] },
      { title: 'Roles', points: [
        'Client: the admin account where meetings are created and recordings downloaded. It belongs to the team, so recommend a shared inbox.',
        'Host: operates the live meeting (recording, ending the meeting, participants). Joins from an email link and is separate from the Client account.',
        'Participant: speaks with mic and camera. Viewer Only: watches and listens, no mic. Mobile Link and QR: attendees in the room or on mobile, no login.',
      ] },
      { title: 'Lifecycle and habits', points: [
        'Plan the scenario and delivery type before scheduling. Speaker languages are the one decision that can\'t change once the meeting starts.',
        'Rehearse with real speakers and real devices before every event.',
        'Recording isn\'t automatic by default: recommend Automatic Recording.',
        'Recordings and transcripts are deleted after 30 days: download on event day.',
        'KUDO has no pause, and a stopped AI meeting can\'t be restarted. A full-day event uses one session per block.',
      ] },
    ],
    learn: [video('AI meetings'), guide('Product 01 KUDO Platform'), hc('41123904451735', 'What is the difference between AI Speech & Captions and AI Captions Only?'), hc('41124561864727', 'What happens if the meeting is stopped?')],
    practice: [
      'In a test account, create one Audio + Captions meeting and one Captions-Only meeting, and find the Overview page links.',
      'Explain to a colleague in two minutes which type you would offer for a board town hall and which for a roundtable, and why.',
    ],
    escalate: [
      'Client needs interpreters: Language Services (see the Marketplace module).',
      'A setting is locked or a meeting must be recreated: Technical Support, with the meeting link and what the client expected.',
    ],
    quiz: [
      { q: 'A client runs a keynote with one speaker and 400 listeners who want to hear a translated voice. Which AI type fits?', o: ['Captions-Only', 'Audio + Captions', 'Human Interpretation only', 'Meet Now on the speaker\'s phone'], a: 1, why: 'One speaker to many listeners who want a voice is the Audio + Captions case. Captions-Only gives text, no AI speech.' },
      { q: 'Which decision can\'t be changed once an AI meeting has started?', o: ['The translation languages', 'The speaker languages', 'The Host', 'The meeting links shared'], a: 1, why: 'Speaker languages (and AI customization) are locked once live. Translation languages can still be updated.' },
      { q: 'Who operates the live meeting (recording, ending it, managing participants)?', o: ['The Client account', 'The Host', 'Any Viewer', 'The interpreter'], a: 1, why: 'The Host is the live operator. They join from an email link and are separate from the Client account.' },
      { q: 'How long are KUDO recordings and transcripts kept?', o: ['7 days', '30 days', '90 days', 'Forever'], a: 1, why: 'They\'re permanently deleted after 30 days, so the habit is to download them on event day.' },
      { q: 'A full-day event has a lunch break. What is the standard way to handle it in KUDO?', o: ['Press Pause', 'Leave the meeting running', 'One session per content block', 'Restart the stopped meeting after lunch'], a: 2, why: 'KUDO has no pause, and a stopped AI meeting can\'t be restarted. Plan one session per block.' },
    ],
  },
  {
    key: 'platform', title: 'The KUDO Meeting Platform', scenario: 'platform', track: 'scenario', depth: 'setup', minutes: 75, delivery: 'both',
    summary: 'Creating and running a meeting on the KUDO platform itself, from New Meeting to downloading recordings.',
    objectives: [
      'Create a meeting with the right type, languages, Host and recording settings.',
      'Map each meeting link to the right audience.',
      'Coach a Host on the live controls and the first troubleshooting step.',
      'Explain billing, the grace period and multi-session events.',
      'Guide the client to the Content tab and the 30-day rule.',
      'Brief the Host and the Operator on the live meeting: roles, polls, documents, screen sharing and ending it.',
    ],
    sections: [
      { title: 'Create the meeting', points: [
        'Sign in at live.kudoway.com with the Client account, select New meeting and choose "AI speech translation" or "Human interpretation".',
        'Give it a clear name: attendees see it on the QR landing page.',
        'Set speaker and translation languages and, under Recording and transcript, tick "Automatically record this meeting when it starts". Save, then add the Host: Users, Participants, Add participant, then Make host on their row (or + Add host on the form, two hosts at most).',
        'Advanced Settings also hold the logo and Preparation Time, which opens the room early for rehearsals.',
        'On the AI form, Translation type is "AI speech & captions" or "AI captions only", and it can\'t be changed once the meeting is created. With AI captions only, speaker languages come with their regional variant, such as English (US) or English (UK). Each speaker language you pick is added to the translation languages too.',
        'Save shows "Meeting scheduled successfully" and opens the Overview: the meeting links on the right, and three buttons at the top: start (green), edit and cancel (red). Once started, the meeting shows Live and the buttons become the circular arrow (Restart translation service), edit and the red square that ends the meeting.',
      ] },
      { title: 'Who gets which link', points: [
        'Participant link: speakers and co-hosts with mic and camera.',
        'Viewer Only link: livestream attendees, browser only, no mic.',
        'Widget embed code: an iFrame for third-party event platforms.',
        'Mobile Link and QR: onsite or mobile attendees, no login.',
        'Operator link: the behind-the-scenes seat, often Technical Support. Not seen or heard; watches the chats, the user list and the language channels.',
        'Before the meeting starts, the Mobile Link shows an hourglass and says the meeting hasn\'t started yet. Once it\'s live: "Welcome!", the meeting name, "Please select your language" (Original audio, then each language as EN - English, FR - Français), Join.',
        'On the Mobile Link page, an AI speech & captions meeting has Voice, Captions, Audio and Leave at the top. AI captions only has no Voice: Leave, Captions and Audio, with the audio off when they join. Captions show line by line under the speaker\'s name.',
        'Aa opens Caption Settings: font size, font type (one is easier to read with dyslexia), a light, beige or dark theme, and a preview. The square button next to it shows the captions full screen.',
      ] },
      { title: 'Roles in the live meeting', points: [
        'Participant: speaks with mic and camera, picks the language to listen to and the captions to read.',
        'Host: a participant you promote (Users, Participants, Make host). Can start and stop the recording, run polls, share documents, mute a microphone or turn off a camera, remove someone and end the meeting.',
        'Operator: added under Users, Operators, joins with the Operator link. Watches the Technical Support and interpreter chats, listens to the language channels and keeps an eye on the user list. Agree in advance whether they also run the recording, the polls, documents or the end of the meeting.',
        'Who operates: the client\'s own trained person, or KUDO\'s Meeting Services team runs the event white-glove and assigns an Operator. That option exists for every KUDO solution.',
        'The Operator needs a KUDO account with the Operator role. One account can hold several roles, so one person needs one email. The email is the login ID, and an account has one connection at a time, in one role: the same person can\'t be connected as admin and as Operator at once, and signing in on a second device disconnects the first.',
        'Viewer: watches and listens in the language they choose, never speaks. The right seat when the audience is larger than the speakers.',
        'Removing someone is final: they can\'t come back into that meeting. For a noisy line, mute the microphone instead.',
        'The Operator\'s room: Share screen, Messages, Polls, Document, Request list and User list on the right; the language, captions, Recording, Audio and Broadcast at the bottom. Recording OFF starts the recording ("This meeting is being recorded" for everyone); stopping it asks "Are you sure?".',
        'User list: with the lobby on, people wait under "Waiting in lobby": the check mark lets one person in, the one next to Select all lets everyone in, the cross rejects. Once in, they show under On screen or Off screen; the menu next to a name has Live insights (their browser, and the audio and video packets sent, received and lost: useful when someone has a bad connection) and Remove from meeting. The microphone icon next to a name mutes it: the right move for a noisy line.',
        'To end the meeting from the Operator\'s seat: the arrow next to Leave, End Meeting, then confirm. Leave on its own only takes the Operator out.',
        'Request list: people asking to speak, numbered in order. The check mark gives them the floor (they move to Accepted), and Done speaking ends their turn.',
        'Messages has three tabs: Participants (everyone), Technical Support (where participants ask for help, and where the Operator introduces themselves at the start) and Private. Download message history keeps a copy.',
        'Cameras and microphones: KUDO can take more, but recommend no more than 20 people on the floor (camera or microphone on) at once: more is heavier on bandwidth and network stability for every participant. A Human Interpretation meeting is stricter: 2 or 3, one speaker at a time.',
      ] },
      { title: 'In the meeting: polls, documents, screen sharing', points: [
        'Polls are prepared when scheduling. The Host or Operator starts one, attendees answer, then the Host or Operator ends it and publishes the results: until then attendees don\'t see them.',
        'Documents: the organizer adds them when scheduling, and a Host or Operator can upload one live (Document, Upload: the type, PDF, Document, Presentation or Image, then the file, Save) for attendees to download. Preparation material for interpreters goes under Users, Interpreters instead.',
        'A poll in the room: Polls, Start poll, then End poll, then Publish results. The Results tab shows Eligible, Total votes, Not voted and each answer with its share.',
        'Screen sharing: Share screen on the right, then Chrome asks what to share: a Chrome tab, a window or the entire screen. A Chrome tab carries its sound (the tab audio switch is on by default), so play videos from a tab. A window never carries sound. In Chrome on Windows, the entire screen can carry the computer\'s sound too (the system audio switch). On a Mac, the browser may first need Screen Recording permission (System Settings, Privacy & Security).',
        'While sharing, the shared content fills the stage, the cameras move to a strip at the top, and the button becomes Stop sharing (Chrome also shows a Stop sharing bar). Sharing the entire screen shows "You are sharing your screen" to the presenter, so they don\'t see a mirror of a mirror.',
        'End Meeting closes the meeting for good: every participant, interpreters and viewers included, is dropped from the meeting interface and sent to a page saying the meeting is now closed. Nobody can join again: carrying on means a new meeting. Agree before the event who ends it, the Host or the Operator.',
      ] },
      { title: 'Running it live', points: [
        'The Host joins from the email link in Chrome, Firefox or Edge (not Safari) and checks the source audio reaches KUDO.',
        'Host controls: start and stop recording, end the meeting, manage participants. Ten minutes of practice in a test session makes a big difference.',
        'Adding a language live: Edit meeting, add it to the translation languages, Update, then Restart translation service (the circular arrow on the Overview). It takes a few seconds; attendees may need to refresh.',
        'First troubleshooting step for quality issues: restart the translation service.',
        'The Speedometer shows speaking pace. Red means the AI is struggling: coach speakers to a natural pace.',
      ] },
      { title: 'Time, billing and recordings', points: [
        'Usage is billed from when someone joins an active session until it\'s stopped. There is a one-hour grace period after the end time, or Force Close stops it on time.',
        'Create all sessions of a multi-session day in advance so links are ready.',
        'Recordings are under Content, Recordings & transcripts, 15 to 20 minutes after the end. Download lists one file per language plus the original audio, each with its transcript, or everything as one zip.',
      ] },
    ],
    learn: [guide('Product 01 KUDO Platform (setup, live, post-meeting)'), hc('40522205896087', 'Schedule and Configure a KUDO AI Meeting'), hc('28327799023127', 'Advanced Settings for KUDO Meetings'), hc('40843242019095', 'Download KUDO Recordings and Transcripts'), hc('360049665174', 'Is KUDO compatible with all browsers?')],
    practice: [
      'Create a meeting with two speaker languages, three translation languages, a Host and Automatic Recording on.',
      'Run it with a colleague as Host: add a translation language live, then find the recording under Content, Recordings & transcripts afterwards. Or practice it in the sandbox.',
    ],
    escalate: [
      'Recording missing after 20 minutes and a refresh: Technical Support, with the meeting ID and end time.',
      'Joining or audio problems on a corporate network: use the IT and network module, then Technical Support.',
    ],
    quiz: [
      { q: 'A client wants someone behind the scenes to watch the chats and the language channels without being seen. Which role?', o: ['Host', 'Viewer', 'Operator', 'A second participant'], a: 2, why: 'The Operator is the behind-the-scenes seat (often Technical Support): not seen or heard, watching the chats, the user list and the channels.' },
      { q: 'A presenter plays a video in the meeting, but attendees hear nothing. What fixes it?', o: ['Share the video player\'s window instead', 'Play the video in a Chrome tab and share that tab', 'Unmute the presenter', 'Restart the translation service'], a: 1, why: 'A shared Chrome tab carries its sound. A window never does. (In Chrome on Windows, the entire screen can too, with the system audio switch on.)' },
      { q: 'Attendees answered a poll but can\'t see the results. Why?', o: ['Polls never show results', 'The Host or Operator hasn\'t ended and published it yet', 'Viewers can\'t answer polls', 'Results only appear in the recording'], a: 1, why: 'Results stay hidden until the Host or Operator ends the poll and publishes them.' },
      { q: 'A participant has a noisy line and keeps disturbing the meeting. What is the right first move?', o: ['Remove them from the meeting', 'Mute their microphone from the user list', 'End the meeting', 'Ask them to rejoin as a Viewer'], a: 1, why: 'Muting solves it. Removing is final: they couldn\'t come back into the meeting.' },
      { q: 'The Host clicks End Meeting ten minutes early by mistake. What now?', o: ['Restart it from the Overview', 'Everyone rejoins with the same links', 'Create a new meeting: an ended meeting can\'t be rejoined', 'Technical Support reopens it'], a: 2, why: 'End Meeting ends it for everyone and for good. Agree before the event who ends it.' },
      { q: 'An attendee will only watch a livestream in a browser and never speak. Which link do they get?', o: ['Participant link', 'Viewer Only link', 'Host email link', 'Operator link'], a: 1, why: 'Viewer Only is browser only with no mic. The Participant link is for people with mic and camera.' },
      { q: 'Translation quality drops during a live AI meeting. What is the first step?', o: ['End the meeting and recreate it with the same links', 'Restart the translation service', 'Change the speaker language to match the speaker', 'Ask every participant to leave and rejoin'], a: 1, why: 'Restarting the translation service resolves most real-time quality issues without disrupting the meeting.' },
      { q: 'Which browser isn\'t recommended for joining KUDO?', o: ['Chrome', 'Edge', 'Firefox', 'Safari'], a: 3, why: 'KUDO needs the latest Chrome, Firefox or Edge. Safari has limitations, such as no screen sharing.' },
      { q: 'The meeting runs past its scheduled end time. What happens by default?', o: ['It stops at the scheduled end time', 'A one-hour grace period applies', 'It keeps running until the Host ends it', 'It pauses until the Host resumes it'], a: 1, why: 'A one-hour grace period applies by default. Force Close stops it exactly at the end time.' },
      { q: 'Where does the client find recordings after the meeting?', o: ['In the Host invitation email', 'In the Content tab of the meeting', 'Behind the Mobile Link, after the event', 'In an email sent to the client automatically'], a: 1, why: 'The Content tab, 15 to 20 minutes after the end. One MP4 and one VTT per language.' },
    ],
  },
  {
    key: 'ai', title: 'AI Translation in depth', scenario: 'ai', track: 'scenario', depth: 'setup', minutes: 60, delivery: 'ai',
    summary: 'What drives AI quality, Automatic Language Detection, latency and what can change once a meeting is live.',
    objectives: [
      'Set speaker languages and Automatic Language Detection correctly.',
      'Explain why delay happens and what improves quality.',
      'Say what can and can\'t change once the meeting is live.',
      'Brief speakers so the AI performs well.',
    ],
    sections: [
      { title: 'Languages and detection', points: [
        'Speaker languages are what people speak. Translation languages are what attendees hear or read.',
        'Automatic Language Detection: choose up to ten speaker languages when scheduling. Only those are detected, and it can\'t be switched on later: create a new session instead.',
        'Joining as a speaker: each speaker selects the language they will speak, or Automatic when the meeting has Automatic Language Detection on. Brief speakers on which one applies before the day.',
        'Switching isn\'t instant: KUDO needs several seconds and a few phrases. Speak one at a time and never change language mid-sentence. Fewer configured languages means faster detection.',
        'For fast panels, a technician can switch the speaker language manually instead.',
      ] },
      { title: 'Delay and quality', points: [
        'Several seconds of delay is normal: at the start, after a restart, when speakers switch language quickly, or when the connection fluctuates.',
        'Captions-Only has lower latency. Audio + Captions listens to the full sentence, like an interpreter, for better output: expect about 2 to 8 seconds of delay for the audio, depending on the language combination.',
        'The names: Audio + Captions and Captions-Only. The KUDO meeting form says "AI speech & captions" and "AI captions only", and older documents and Help Center articles may say One-Way and Interactive: same two types.',
        'The biggest factor is clean audio: a good microphone or headset, natural pace, little background noise, no overlapping speakers.',
        'Attendees can keep the original audio and read translated captions at the same time.',
        'Language segmentation (release of May 11, 2026): in KUDO for Teams and Zoom, and KUDO meetings with Automatic Language Detection, speech is split into shorter segments automatically. It cuts latency, especially in Arabic, Chinese or Japanese, and improves punctuation. It reduces latency, it doesn\'t remove it. Nothing to set up.',
        'KUDO\'s own segmenter (release of November 6, 2026) now covers ten languages, Chinese, Korean, Japanese and Russian included. It works alongside the speech recognition provider\'s segmenter and keeps segments short without cutting sentences: less waiting, more natural sentences, especially in panels, Q&A and discussions.',
        'What hurts quality most: background noise and music, microphones left on, reading a text at reading speed, and a video played through the room speakers (route its audio into the ingestion computer instead). Tell KUDO in advance if music will play.',
        'Humor, idioms and cultural references come out literally, and proper nouns without a glossary entry may be approximated.',
        'KUDO doesn\'t train its AI on client meetings: the audio is processed to deliver the translation only.',
      ] },
      { title: 'Live changes', points: [
        'Translation languages can be added live: Edit meeting, Update, then Restart translation service.',
        'Speaker languages and AI customization are locked during the live session.',
        'A stopped AI meeting can never be restarted.',
        'Choose the voice variant where relevant, such as European or Latin American Spanish.',
      ] },
    ],
    learn: [video('AI meetings'), hc('40853761949719', 'Set Up Automatic Language Detection in KUDO'), hc('41124339587735', 'What affects AI translation quality?'), hc('41124350537111', 'Why are captions or translated speech delayed?'), hc('41123952550423', 'Can Speaker (Source) Languages be modified after the meeting begins?')],
    practice: [
      'Run a test AI meeting with Automatic Language Detection on two languages and switch between them. Note how long detection takes.',
      'Write the three-line speaker briefing you would send a client before an AI event.',
    ],
    escalate: ['Consistently poor output despite clean audio and a restart: Technical Support, with the time, languages and a recording.'],
    quiz: [
      { q: 'How many speaker languages can be set for Automatic Language Detection?', o: ['Up to 3', 'Up to 10', 'Up to 32', 'Unlimited'], a: 1, why: 'Up to ten speaker languages are chosen when scheduling, and only those are detected.' },
      { q: 'The meeting has Automatic Language Detection on. What does each speaker select when joining?', o: ['Automatic', 'The language they will speak', 'The host\'s language', 'Nothing: KUDO picks it from the account'], a: 0, why: 'With Automatic Language Detection on, speakers select Automatic; without it, each selects the language they will speak. Brief them on which one applies before the day.' },
      { q: 'Which factor has the biggest effect on AI translation quality?', o: ['The number of attendees', 'The quality of the captured audio', 'The meeting name', 'The number of translation languages'], a: 1, why: 'Clean audio matters most: good mic, natural pace, no background noise, no overlapping speakers.' },
      { q: 'What can still be changed once the AI meeting is live?', o: ['Speaker languages', 'AI customization', 'Translation languages', 'The AI type'], a: 2, why: 'Translation languages can be updated live. Speaker languages and AI customization are locked.' },
    ],
  },
  {
    key: 'hi', title: 'Human Interpretation', scenario: 'hi', track: 'scenario', depth: 'setup', minutes: 60, delivery: 'hi',
    summary: 'Running meetings with professional interpreters: channels, booking, preparation materials and timing.',
    objectives: [
      'Set up interpretation language channels and explain how interpreters work on them.',
      'Explain how interpreters are booked and why preparation materials matter.',
      'Tell a client when the bot and the interpreters join, and how many interpreters a long meeting needs.',
      'Say which hybrid audio option works only with Human Interpretation, and which works with both.',
    ],
    sections: [
      { title: 'Channels', points: [
        'Human Interpretation has no locked speaker language: select every language the interpreters will work in, and confirm the list with the interpreter team before saving.',
        'Interpreters join their channel and interpret in both directions.',
        'Interpretation needs a moderated meeting with one speaker at a time, so the interpreters can follow: recommend no more than 2 or 3 people on the floor at once. Request to Speak keeps it moderated: delegates ask, the host gives the floor.',
        'On the Mobile Link, captions only appear on Human Interpretation meetings when AI Assist & Transcripts is enabled.',
      ] },
      { title: 'Booking and preparation', points: [
        'On the Overview, Book Interpreters (under the languages). The form: Date / time (with a link if interpreters are needed for only a portion of the meeting), Subject matter (required, such as Banking / Finance or Sports), Specific topic for interpreters (key topics, such as machinery or device names), then the Additional Cost: the interpreter-credits taken from the prepaid bundle, and any extra added to the next invoice. Tick "I agree to this additional non-refundable cost", then Complete Booking.',
        'The Interpreter Booking page (Users, Interpreters) shows "Booking in progress..." then "Booking Completed", the summary, "+ Add preparation materials securely and exclusively for interpreters", and "Meet your interpreters" once they are assigned.',
        'For a meeting the same day, Book Interpreters is greyed out: talk to Language Services instead.',
        'Upload preparation materials under Users, Interpreters (slides, glossaries, speaker list, agenda). The Documents tab doesn\'t reach interpreters.',
        'Tell the KUDO Project Manager or Language Services about any change to date, languages or schedule. Cancellation charges may apply within 72 hours.',
        'Lead time: the sooner the better. Language Services can usually accommodate 48 hours before the meeting, down to 24 hours for common pairs such as French-English or German-English. Common languages such as English, French, German and Spanish are easier to staff than rarer ones such as Tigrinya, Lao or Somali: for those, book as early as possible. The cancellation terms count too: once booked, changes within 72 hours cost.',
      ] },
      { title: 'When the client brings its own interpreters', points: [
        'Skip Book Interpreters. Add each interpreter under Users, Interpreters with their email (and their name the first time): KUDO emails each one an invitation with their link.',
        'In Users, Interpreters: + Add Interpreter, the email, Next. "Interpreter added successfully", and the row shows Interpreter, Invited | Resend. KUDO says adding them is optional: they can also come in with the meeting\'s Interpreter link.',
        'Every interpreter needs their own KUDO account: an email and a password. The first time a client adds an interpreter, KUDO emails them to create a password, and that email and password become their KUDO account.',
        'The Interpreter link opens a lobby that asks for that email and password. Any other account, such as the client\'s, gets "User not a valid interpreter."',
        'In the interpreter console, the interpreter sets their languages with the gear on Outgoing Channel and Incoming Channel ("Configure Outgoing Channels", up to three), turns on the microphone, and can mix in the floor (Floor Mix: OFF, LOW, MED, HIGH). The boothmate panel shows whether their partner is there, with Nudge.',
        'Good practice: also send the interpreter link yourself, in one email with every interpreter in copy, and keep it somewhere safe for the day.',
        'Their preparation material goes under Users, Interpreters too, and they join early for the sound check like Marketplace interpreters.',
      ] },
      { title: 'Timing', points: [
        'On Human Interpretation meetings the bot joins 15 minutes before the start, so interpreters have preparation time. (AI meetings: 1 minute before.)',
        'Interpreters join at least 15 minutes early for a sound check. The Host should join early too.',
        'An interpreter works alone for one hour at most on KUDO, so a longer meeting needs two. The booking form also quotes ISO 23155, which recommends two per language beyond 45 minutes: KUDO allows up to one hour.',
      ] },
      { title: 'Venue audio (hybrid)', points: [
        'Venue Audio IN brings onsite interpreter booth audio into KUDO. It\'s for Human Interpretation only: on AI meetings the channels are already used by the AI.',
        'Venue Audio OUT sends KUDO audio to venue systems and works for both AI and Human Interpretation.',
      ] },
    ],
    learn: [guide('Product 01, Human Interpretation steps'), hc('40565164189335', 'Booking Interpreters for KUDO Meetings'), hc('41128252596247', 'What materials should be uploaded for interpreters?'), hc('41128186465687', 'Can meeting details be changed after interpreters are booked?'), hc('41125655990807', 'What is the difference between Venue Audio IN and Venue Audio OUT?')],
    practice: [
      'Create a Human Interpretation meeting with three languages and walk through Book Interpreters up to (not including) Complete Booking.',
      'Explain to a colleague, as if to a client, why preparation materials matter and where to upload them.',
    ],
    escalate: ['Bookings under 48 hours, uncommon pairs, date or language changes after booking: Language Services, straight away.'],
    quiz: [
      { q: 'The client brings its own interpreters. How do they get into the meeting?', o: ['Book Interpreters anyway', 'Add them under Users, Interpreters with their email', 'Send them the Participant link', 'Make them Hosts'], a: 1, why: 'Own interpreters are added under Users, Interpreters: KUDO emails each one their invitation and link.' },
      { q: 'When does the KUDO bot join a Human Interpretation meeting?', o: ['1 minute before', '5 minutes before', '15 minutes before', 'At the start time'], a: 2, why: 'Fifteen minutes before, so interpreters can prepare. On AI meetings it joins 1 minute before.' },
      { q: 'Where should the client upload preparation materials so interpreters receive them?', o: ['The Documents tab', 'Users, Interpreters', 'The Mobile Link', 'By email to the Host'], a: 1, why: 'Users, Interpreters. The Documents tab doesn\'t reach interpreters.' },
      { q: 'Venue Audio IN (bringing booth audio into KUDO) is available for which meetings?', o: ['AI meetings only', 'Human Interpretation only', 'AI and Human Interpretation meetings', 'Neither'], a: 1, why: 'Human Interpretation only. On AI meetings the channels are already used by the AI translation.' },
      { q: 'A client asks for interpreters for a French-English meeting in 30 hours. What do you tell them?', o: ['Not possible: Language Services needs at least 72 hours for every pair', 'Likely: common pairs can go to 24 hours, ask Language Services now', 'Book interpreters yourself in the meeting settings', 'Not possible: offer an AI meeting instead'], a: 1, why: 'The sooner the better, 48 hours is the usual minimum, and common pairs such as French-English can go down to 24 hours.' },
    ],
  },
  {
    key: 'teams', title: 'KUDO for Microsoft Teams', scenario: 'teams', track: 'scenario', depth: 'setup', minutes: 90, delivery: 'both',
    summary: 'Translation inside the Teams meeting through the KUDO app and bot, from the IT setup to the recordings.',
    objectives: [
      'Explain how KUDO works in Teams: a bot joins as an external guest and delivers captions and speech in the KUDO tab.',
      'Name what the client IT must do and send the guide on the first call.',
      'Add KUDO to a Teams meeting and choose the meeting type.',
      'Use Sync meeting, Add bot and Cancel Meeting.',
      'Run day one: admit the bot, fix the common audio problem, use the Mobile Link as a fallback.',
      'State what Teams doesn\'t support and what to offer instead.',
      'Spot the tells in a client\'s request that KUDO for Teams fits, and ask what settles it when they aren\'t enough.',
      'Close the meeting: end the KUDO session, download the recordings and transcripts, and read the Post-Meeting Report.',
    ],
    sections: [
      { title: 'IT first', points: [
        'Send the IT guide on the first call: approval can take 24 hours or more.',
        'The Teams admin makes the KUDO app available to the hosts (Manage apps, KUDO, Users and groups) and checks that Org-wide app settings allow third-party apps: both must allow it. Changes can take up to 24 hours to show in Teams.',
        'The external-bot policy decides whether the bot waits in the lobby. The bot needs no tenant-level permissions.',
        'If third-party apps are off for the organization, or KUDO is blocked, nobody can add it. Attendees from other organizations follow the host\'s policies; anonymous attendees need app interaction on. Anyone left out still has the Mobile Link.',
      ] },
      { title: 'Setting up', points: [
        'Scheduled meetings work, including recurring meetings, on Teams desktop and mobile. Invite at least one attendee.',
        'Open the meeting in the Teams calendar, click Apps, search KUDO and add it. KUDO asks you to log in with an active KUDO account (the client admin account, or "Use meeting link instead") and to choose where "Meeting data will be processed in": Canada (live.kudoway.ca), Asia (asia.kudoway.com), European Union (live.kudoway.eu) or United States (live.kudoway.com). Save.',
        'A KUDO tab appears in the meeting. Open it: Create meeting, Meeting type Human Interpretation or AI Translation, NEXT. For AI, the Translation type is Audio + Captions or Captions-Only; it can\'t be changed once the meeting is created.',
        'Meeting settings: Speaker language(s), Translation language(s), an optional Meeting Description, Force Close KUDO Meeting (ends KUDO with Teams; otherwise a 1-hour grace period after the scheduled end), Recording and Transcript (on by default, with "Automatically record this meeting when it starts"), Mobile Link (on by default) and Audio Manager. Force Close and recording are locked once the meeting starts; Mobile Link and Audio Manager once it\'s created. SAVE.',
        'KUDO creates its meeting with the same start and end time as the Teams meeting. If the Teams meeting moves, open the KUDO tab and click Sync meeting.',
        'Pick the glossary before the meeting: changes during a live Teams meeting don\'t apply. Run a full end-to-end test before the first live event.',
        'Only the person who added KUDO to the meeting sees Sync Meeting, Cancel Meeting and End Meeting: the person who runs the meeting adds KUDO. If the Teams meeting is canceled, also select Cancel Meeting.',
        'KUDO for Teams is the full integration: the bot captures the meeting and attendees get the translation or interpretation inside Teams, in the KUDO panel. Choosing Microsoft Teams under External meeting in KUDO is a limited integration: the bot joins and captures, but there is no KUDO app in Teams, so attendees follow on the Mobile Link.',
        'With "Use meeting link instead", the KUDO meeting link works once: each Teams meeting needs its own KUDO link.',
        'An attendee doesn\'t see KUDO in Teams: check they\'re signed in with their company Microsoft 365 account (not a personal one) and not on a VPN; if it still doesn\'t show, sign out, clear the Teams cache and rejoin.',
        'Glossary: in the KUDO panel, My glossaries, the menu next to a glossary, Use for this meeting; otherwise the account default applies. Glossaries are created in the KUDO platform by users with the Client role.',
        'For important meetings, rehearse in the live Teams meeting with a host, a KUDO Operator, a speaker and a test attendee, and practice recovering the bot (+ Add Bot, or Restart Bot Service by the Operator) before attendees join.',
      ] },
      { title: 'On the day', points: [
        'Nothing to start in KUDO: the KUDO meeting starts by itself at the Teams start time.',
        'AI meetings: the bot arrives about 1 minute before the start and waits in the lobby even if the lobby is open. That is expected. The host sees "KUDO AI Translator bot" (marked Unverified) in the waiting room and clicks Admit.',
        'Once in, the bot shows a QR code on its video and posts in the meeting chat: "This is the KUDO AI Translator bot, which provides secure real-time speech translation and captions in this meeting", with the Mobile Link for anyone joining from a phone or another computer.',
        'KUDO bot timeout: the bot disconnects if no participant is detected after 10 minutes, or if it waits too long in the lobby. Click + Add bot in the KUDO tab and admit it again. If another organization hosts the meeting, their organizer admits it.',
        'Attendees click KUDO in the meeting toolbar: a side panel opens. After the AI notice (OK) they choose Voice and Captions separately, for example Spanish voice with English captions. The panel must stay open: opening the chat or closing the panel stops both the audio and the captions.',
        'No sound: match the audio device in Teams with the computer. If the panel was closed and reopened, click away and back, or reload the app.',
      ] },
      { title: 'Limits and after', points: [
        'Not supported: channel meetings, town halls, webinars, Live events, breakout rooms and Teams in a browser. Town halls and webinars use a manual setup with the Mobile Link.',
        'The in-app limit is 1,000 attendees; the Mobile Link takes the overflow, so share both links for big events.',
        'Recordings are in KUDO (Recordings & transcripts in the KUDO tab, or the Content tab of the KUDO portal), not in the Teams recording. Files are deleted after 30 days.',
        'Speaker names (release of July 2026): the live captions and the VTT and document transcripts name each speaker, with a timestamp per segment. Nothing to set up.',
        'Download them from the KUDO client account that scheduled the meeting: Previous Meetings, the session, Content, then Recordings or Transcripts (one per language). Only recorded meetings have them; allow time for processing. Missing: check the recording, the account and the processing, then KUDO Support.',
        'When the translation is finished, end the KUDO session with End Meeting in the KUDO app on the meeting: it stops the session and disconnects the bot.',
        'The Post-Meeting Report\'s Viewer Language Statistics count unique viewers per language channel joined through the KUDO Meeting, the Mobile Link or the KUDO Widget; the Floor count also includes anyone who only opened the language selector. Attendees who follow in the KUDO app in Teams count as Viewers: for KUDO, the app in Teams is a built-in version of the WebLink.',
      ] },
    ],
    learn: [video('KUDO for Teams'), guide('Product 05 KUDO for MS Teams'), hc('44072899383319', 'Allow the KUDO app in your Teams environment'), hc('43884055707031', 'Which Teams meeting types and apps support KUDO?'), hc('44116343509783', 'Why is the KUDO bot waiting in the lobby?'), hc('43884276472087', 'Why is KUDO translation playing through the wrong device in Teams?'), hc('44074923541143', 'Set up a Teams meeting with the KUDO app')],
    practice: [
      'Create a Teams meeting, add KUDO, start it, admit the bot from the lobby and join as an attendee on a second device with Voice in one language and Captions in another.',
      'Sandbox: add KUDO to the client\'s Teams meeting in a replica of their meetings app, admit the bot and follow it as an attendee.',
      'Remove the bot and bring it back with Add bot. Move the meeting time and use Sync meeting.',
      'Role-play the first client call with a colleague acting as IT: explain the admin tasks and timing in under three minutes.',
    ],
    escalate: [
      'Bot never appears after Add bot, or the app can\'t be added: Technical Support with the tenant name, meeting link and a screenshot of the policy.',
      'Town hall, webinar, channel meeting or browser Teams: offer the manual setup with the Mobile Link and involve Technical Support before scheduling.',
    ],
    quiz: [
      { q: 'The KUDO bot is waiting in the Teams lobby although the lobby is open to everyone. What is going on?', o: ['A KUDO fault: the bot should skip the lobby, so call Technical Support', 'Expected: Teams holds detected bots in the lobby, the host admits it', 'The Teams admin has blocked the KUDO app for the organization', 'The bot joined too early and waits for the scheduled start time'], a: 1, why: 'Teams treats it as an external bot and holds it in the lobby by default. The host admits it from People.' },
      { q: 'Which Teams setup does KUDO NOT support?', o: ['A scheduled meeting on Teams desktop', 'A recurring scheduled meeting', 'A Teams town hall through the KUDO app', 'A scheduled meeting joined from the Teams mobile app'], a: 2, why: 'Town halls, webinars, channel meetings, Live events, breakout rooms and browser Teams aren\'t supported in-app. Town halls use a manual setup with the Mobile Link.' },
      { q: 'A Teams meeting with KUDO is moved to another time. What does the client do in KUDO?', o: ['Nothing', 'Sync meeting', 'Cancel and recreate', 'Add bot'], a: 1, why: 'Sync meeting updates the KUDO meeting and bot timing.' },
      { q: 'An attendee in the Teams meeting opens the chat while following the translation in the KUDO panel. What happens?', o: ['Nothing: translation keeps playing in the background', 'The KUDO panel closes and the translated audio and captions stop until it\'s reopened', 'The chat is translated too', 'The bot leaves the meeting'], a: 1, why: 'The KUDO panel must stay open. Moving to the chat closes it, and with it the voice and captions.' },
      { q: 'A client in Germany adds KUDO to a Teams meeting. Where should "Meeting data will be processed in" point?', o: ['United States (live.kudoway.com), the default', 'European Union (live.kudoway.eu)', 'Asia (asia.kudoway.com)', 'It doesn\'t matter'], a: 1, why: 'Choose the client\'s region at sign-in: European Union for a European client.' },
      { q: 'What is the in-app attendee limit, and what takes the overflow?', o: ['300, with the Widget on the event page taking the overflow', '1,000, with the Mobile Link taking the overflow', '5,000, with no overflow needed', 'No limit, so no overflow is needed'], a: 1, why: '1,000 attendees in the app. The Mobile Link takes the overflow.' },
      { q: 'An attendee hears nothing in the KUDO tab. What is the first check?', o: ['Recreate the meeting and send everyone the new Teams link', 'Match the audio device in Teams and on the computer', 'Change the speaker language in the KUDO tab', 'Switch the meeting to Captions-Only'], a: 1, why: 'The common cause is a device mismatch between Teams and the computer.' },
    ],
  },
  {
    key: 'zoom', title: 'KUDO for Zoom', scenario: 'zoom', track: 'scenario', depth: 'setup', minutes: 75, delivery: 'both',
    summary: 'AI translation next to a Zoom meeting: a bot listens in Zoom, attendees follow on the Mobile Link.',
    objectives: [
      'Explain the two-platform model: Zoom stays Zoom, attendees use the Mobile Link.',
      'Create the Zoom meeting by the three rules and fix the encryption setting.',
      'Name the Zoom admin settings that block the bot.',
      'Link the meeting in KUDO and run the day-of checks.',
    ],
    sections: [
      { title: 'How it works', points: [
        'A KUDO bot joins the Zoom meeting as an external participant and listens. Attendees open translation in the KUDO Mobile Link, on a phone or a second tab.',
        'KUDO for Zoom works with AI Translation and, since May 2026 (KUDO 67.6), with Human Interpretation too, through the same bot with video and screen sharing. It\'s switched on account by account: check it\'s on for the client before you promise interpreters.',
      ] },
      { title: 'In Zoom', points: [
        'Three rules: a standard Meeting (not a Webinar), a new Meeting ID (not the Personal Meeting Room), not recurring.',
        'End-to-end encryption must be off: choose Enhanced encryption, otherwise the bot can\'t capture audio.',
        'What blocks the bot: "Only authenticated users can join", the waiting room (the host must admit it), and recording permissions. Zoom treats the bot as a recorder; to auto-approve, allow recording to computer files, allow external participants to record and auto-approve recording permissions. Greyed-out options mean an admin locked them.',
      ] },
      { title: 'In KUDO', points: [
        'New meeting, then "AI speech translation meeting": the same name, date and time as in Zoom. Tick "Force close meeting" so KUDO ends with Zoom; otherwise it stays open for the 1-hour grace period.',
        'Translation type: "AI speech & captions" or "Captions-Only". It can\'t be changed once the meeting is created. Speaker language(s) with "Detect language automatically" (a little latency when the speaker switches language), then the translation language(s).',
        'Turn on "External meeting: Using KUDO on another platform?", choose Zoom as the Meeting platform and paste the full Zoom join link (it carries the passcode) in Meeting link. The switch is locked once the meeting is created, and the Host field disappears. No Zoom option: ask the Client Manager.',
        'Recording and transcript: tick "Automatically record this meeting when it starts". Check both show the same time zone, especially with a VPN. The glossary chosen on KUDO carries over automatically.',
      ] },
      { title: 'On the day and after', points: [
        'Nothing to start in KUDO: the KUDO meeting starts by itself when the Zoom meeting starts, so the host stays in Zoom. The bot joins by itself as an external, non-registered user, captures the audio and video and sends them to KUDO. The bot tries to join 1 minute before the start; with a waiting room on, the host admits it.',
        'In Zoom the host sees "KUDO AI Translator bot is requesting to record to computer": tick "Apply these permissions to all future requests in this meeting" and Approve. Without approval the bot hears nothing.',
        'Once in, the bot shows a QR code on its video and posts the Mobile Link in the Zoom chat. On the Mobile Link page attendees pick a language and Join, then choose voice and captions separately (for example hear German, read English), next to Zoom.',
        'KUDO bot timeout: the bot disconnects if no participant is detected after 10 minutes. Missing bot: Add bot. Disconnected: Restart bot service. Both are on the KUDO Overview.',
        'Speaker names (release of July 2026, Zoom and Microsoft Teams): KUDO picks up each speaker from the platform, shows their name next to the live captions, and the VTT and document transcripts carry a timestamped speaker header per segment. Nothing to set up. Useful for long meetings, decisions and audits: who said what, and when.',
        'Bot won\'t join: check the link, that the schedules match, recording permissions, and host approval. Last step: a new Zoom meeting, reconnected.',
        'Afterwards: ending the Zoom meeting closes KUDO when Force close meeting is ticked. The multilingual recordings are in KUDO, not Zoom: log in to the KUDO client account, open the meeting, Content, Recordings & transcripts, then Download (they appear 15 to 20 minutes after the end and are kept 30 days).',
      ] },
    ],
    learn: [video('KUDO for Zoom'), guide('Product 04 KUDO for Zoom'), hc('40516264139415', 'Connect KUDO to Zoom, Google Meet or ON24'), hc('41125087550487', 'Why is the KUDO Bot not joining my Zoom meeting?'), hc('41124967575447', 'Why is the KUDO AI Bot requesting recording permissions in Zoom?')],
    practice: [
      'Sandbox: schedule the client\'s meeting in a replica of their video-meeting app, link it in KUDO and approve the bot.',
      'Create a Zoom meeting by the three rules with Enhanced encryption, link it in KUDO and admit the bot, approving the recording request.',
      'Follow the translation on the Mobile Link on your phone while watching Zoom on your computer.',
    ],
    escalate: ['Bot still refused after the four checks and a new meeting: Technical Support with the Zoom account type and a screenshot of the admin settings.'],
    quiz: [
      { q: 'Which Zoom setting stops the KUDO bot from capturing audio?', o: ['A waiting room with the host admitting people', 'End-to-end encryption', 'Enhanced encryption', 'Gallery view for all participants'], a: 1, why: 'With end-to-end encryption on, the bot can\'t capture audio. Use Enhanced encryption.' },
      { q: 'Which Zoom meeting is right for KUDO?', o: ['A Zoom Webinar with panelists and attendees', 'The Personal Meeting Room', 'A new, standard, non-recurring Meeting', 'A recurring meeting reused every week'], a: 2, why: 'Standard Meeting, new Meeting ID, not recurring.' },
      { q: 'A Zoom attendee wants to hear German but read English. Where is that set?', o: ['On the Mobile Link page: voice and captions are chosen separately', 'In the Zoom interpretation menu', 'In the KUDO meeting settings, by the host', 'It can\'t be done: voice and captions use the same language'], a: 0, why: 'On the Mobile Link page attendees pick a language and Join, then choose voice and captions separately, next to Zoom.' },
      { q: 'The client wants KUDO to stop when they close their Zoom meeting. What do you set?', o: ['Nothing: KUDO always ends with Zoom', 'Tick "Force close meeting" when you create the KUDO meeting', 'Remove the bot from Zoom before the end', 'Turn off automatic recording'], a: 1, why: 'With "Force close meeting" KUDO ends with Zoom. Without it, the KUDO meeting stays open for the 1-hour grace period.' },
      { q: 'The KUDO meeting was started early and nobody joined Zoom for a while. The bot is gone. Why, and what do you do?', o: ['The bot only joins once, so create a new meeting', 'The bot disconnects when no participant is detected for 10 minutes: use Add bot or Restart bot service', 'The glossary failed to load: restart the browser', 'Zoom removed it for recording: turn recording off in KUDO'], a: 1, why: 'The KUDO bot timeout is 10 minutes without a participant. Add bot or Restart bot service brings it back.' },
      { q: 'How do Zoom attendees follow the translation?', o: ['In a KUDO tab inside the Zoom meeting window', 'In the KUDO Mobile Link, on a phone or second tab', 'Through the Zoom language interpretation channels in the toolbar', 'In the KUDO app, signed in with a KUDO account'], a: 1, why: 'Through the Mobile Link or its QR code: no login, no app, no Zoom account needed.' },
    ],
  },
  {
    key: 'external', title: 'KUDO bot for Google Meet and Webex', scenario: 'external', track: 'scenario', depth: 'setup', minutes: 60, delivery: 'both',
    summary: 'The KUDO bot you met in KUDO for Zoom, on Google Meet and Webex: what stays the same, what differs, and each platform\'s own way to let the bot in or keep it out.',
    objectives: [
      'Link a Google Meet or Webex meeting to KUDO with External meeting.',
      'Name the Google Meet and Webex settings that keep the bot out, and who owns them.',
      'Say what differs from Zoom: interpreters, the chat and recording on Webex.',
      'Run the day-of checks and avoid double audio.',
    ],
    sections: [
      { title: 'What carries over from Zoom', points: [
        'This course builds on KUDO for Zoom: take that one first. The model doesn\'t change: the KUDO AI Translator bot joins the client\'s meeting by itself as a guest (an external, non-registered user), captures the audio and video for the matching KUDO meeting, and attendees follow on the KUDO Mobile Link.',
        'The KUDO side doesn\'t change either: AI speech translation meeting, the same name, date and start time, Force close meeting, "External meeting: Using KUDO on another platform?" on, the platform chosen, the join link only, automatic recording on. The bot tries to join 1 minute before the start of an AI meeting (15 minutes before an interpretation meeting), and the recordings and transcripts are in KUDO, not in the platform.',
        'The platform rules don\'t change: a standard, scheduled meeting (not a webinar, Webex Events, seminar or live stream), a new meeting, not recurring.',
        'What differs: interpreters (Webex takes Human Interpretation and AI meetings for all clients since November 2026, KUDO 69.5; Google Meet takes AI Translation only), the chat (on Webex the bot can\'t post in the chat), recording on Webex, and each platform\'s own way to keep guests out.',
        'Microsoft Teams also appears in the Meeting platform list, with limited integration: the bot joins and captures, attendees follow on the Mobile Link. The full KUDO for Teams integration has its own course. ON24 has no bot: see the Widget course.',
      ] },
      { title: 'Google Meet', points: [
        'Create the call: from Google Calendar (Add video conferencing, then the gear for Video call options) or straight from meet.google.com: New meeting, Create a meeting for later. Meet shows "Your joining info" with the link (meet.google.com/abc-defg-hij): copy it. Paste that link only, never the whole invitation text.',
        'Host controls: Meeting access type Open (nobody asks to join), Trusted or Restricted. With Trusted or Restricted, keep "Anyone with the meeting link can ask to join" ticked: with it off, everyone who asks, the KUDO bot included, is denied automatically.',
        'In KUDO: New meeting, AI speech translation meeting, the same name, date and time. AI speech & captions (voice and captions) or Captions-Only. Speaker language(s), for example English and French, with Detect language automatically on; the speaker languages are added to the translation languages by themselves (English (US), French (France)), then add the others (German). External meeting on, Meeting platform Google Meet, Meeting link: the Meet link. Recording and transcript on with "Automatically record this meeting when it starts" ticked. The Host field disappears once External meeting is on. Save: "Meeting scheduled successfully".',
        'The KUDO Overview then shows Meeting platform Google Meet, the Meeting link, and the "KUDO bot timeout" notice: the bot disconnects if no participant is detected after 10 minutes; Add bot or Restart bot service brings it back. KUDO language access lists the iframe widget, the Mobile Link and the QR code to download.',
        'On the day the host joins Meet. About 1 minute before the start the bot asks to join: Meet shows "1 waiting" at the top; open it and the request reads "1 unverified user, KUDO AI Translator bot". Admit it. With Host management on, only the host and co-hosts can admit people.',
        'Once in, the bot appears as "KUDO AI Translator bot", its video tile is a large KUDO QR code, and it posts in the Meet chat: "This is the KUDO AI Translator bot, which provides secure real-time speech translation and captions in this meeting. To access the meeting in the language of your choice, scan the QR code on screen. You can also join in your language directly via this link", followed by the Mobile Link.',
        'Attendees scan the QR code or open the link: a page "Welcome!" with the meeting name, "Please select your language" (Original audio, then each language: DE - Deutsch, EN - English, FR - Français), Join. They get the translated voice and live captions, with Voice, Captions, Audio and Leave at the bottom and Aa for the text size. On the same computer as Meet, mute the Meet tab.',
      ] },
      { title: 'Webex', points: [
        'To Webex, the KUDO bot is a guest: it doesn\'t sign in, so it lands with the "Unverified users" in the lobby, and the host lets it in. Everything that keeps guests out keeps the bot out.',
        'The lobby rule, per meeting (Advanced options, Security) within what the site allows, and per site (Control Hub, Services, Meetings, Sites, the site, Common Settings, Security, "When a meeting is unlocked"): "They can join the meeting", "They wait in the lobby until the host lets them in" (the default since Webex 43.3) or "They can\'t join the meeting". The last one makes meetings internal only: the bot is refused. Older sites say "Guests can join", "Guests wait in the lobby", "Guests can\'t join".',
        'Meeting lock: by default Webex meetings lock 5 minutes after the start (the admin can set 0, 5, 10, 15 or 20 and force it). Once locked, everyone waits in the lobby until the host admits them, or, if the admin chose it, no one can join: a bot that drops then can\'t come back. The host can unlock during the meeting.',
        'Organization rule (Control Hub, Services, Meeting, Settings, Meetings, Internal): "Allow all external users", "Allow external users with approved email domains", "Block external users with selected email domains" (Webex\'s own way to keep AI bots out, by their email domain; it replaces the Site Admin Blocked email list) or "Block all external users". It can apply to Personal Room meetings only, and settings templates can set it for one group of hosts.',
        '"Require login before site access" (Common Settings, Site Options) keeps every meeting to people with an account on the site: no guest, so no bot.',
        'Recording: the KUDO bot records the meeting to translate it, so the client\'s Webex must allow recording for the meeting\'s host. If the Webex admin has turned recording off for that host or the whole site (Control Hub, Services, Meeting, Settings), the bot can\'t capture the meeting. Check it with the admin, together with the guest settings.',
        'The chat: the bot can\'t post in the Webex chat. Once it\'s in, its video shows the KUDO QR code; the host copies the Mobile Link from the KUDO Overview and pastes it in the Webex chat for attendees on a computer.',
        'What the announcement says, and what you check: KUDO\'s Webex release (26 November 2026) promises nothing to install and no extra setup on the Webex side. That holds on a site that lets guests in and allows recording for the host. On a locked-down site, the admin opens those first: say so before the client finds out on the day.',
        'Use a scheduled meeting, not a Personal Room: Personal Rooms have fewer security options and can show guests a CAPTCHA. If the site doesn\'t let attendees join before the host, the host starts the meeting on time so the bot gets in when it arrives.',
        'All of these belong to the client\'s Webex admin; the host only picks the lobby option allowed. Bot missing: look in the lobby first (Unverified users), then whether the meeting is locked, then the site\'s lobby rule, then the organization\'s external-user rule and sign-in requirement. Bot in but no translation: the recording permission for the host.',
      ] },
    ],
    learn: [guide('Product 10 External Meeting Link'), hc('40516264139415', 'Connect KUDO to Zoom, Google Meet or ON24'), hc('40601760089367', 'Start KUDO translation in a Zoom or Google Meet meeting')],
    practice: [
      'Sandbox: the Google Meet and Webex exercises, from the client call to the recordings.',
      'Link a Google Meet or Webex test meeting to KUDO, let the bot in and follow the translation on your phone.',
      'Explain to a colleague why an attendee on the same computer mutes the meeting tab.',
    ],
    escalate: ['A platform not listed, or a client admin who can\'t change the guest or recording settings: Technical Support before scheduling.'],
    quiz: [
      { q: 'A Webex meeting is set to "They can\'t join the meeting" for unlocked meetings. What happens to the KUDO bot?', o: ['It joins anyway as a host', 'It\'s refused: let guests join, or wait in the lobby until the host lets them in', 'It waits until the meeting ends', 'It joins as an interpreter'], a: 1, why: 'The bot joins as a guest. "They can\'t join the meeting" makes the meeting internal only.' },
      { q: 'Which Webex setting was built to keep AI bots out and can refuse the KUDO bot?', o: ['Blocked email domains', 'Screen share permissions', 'Breakout session assignment', 'Video layout lock'], a: 0, why: 'In Control Hub (Services, Meeting, Settings), "Block external users with selected email domains" is Webex\'s way to keep AI bots out. Ask the admin to remove the bot\'s domain.' },
      { q: 'In a Google Meet call, the host sees "1 waiting": the request reads "1 unverified user, KUDO AI Translator bot". What does the host do?', o: ['Deny it: unverified users are a security risk', 'Admit it: it\'s the KUDO bot that brings the translation', 'Ignore it: the bot comes in by itself after a minute', 'Restart bot service in KUDO first'], a: 1, why: 'The bot joins as an external, non-registered guest, so Meet marks it unverified. Admit it; once in, it shows its QR code and posts the Mobile Link in the chat.' },
      { q: 'What do attendees of a Google Meet call get from the KUDO bot to follow in their language?', o: ['A Participant/Speaker link by email', 'A QR code in its video tile and the Mobile Link in the Meet chat', 'A Meet captions setting to switch on', 'Nothing: they hear the translation in Meet'], a: 1, why: 'The bot shows a large KUDO QR code as its video and posts the Mobile Link in the chat. Attendees pick their language there.' },
      { q: 'When does the bot try to join a Google Meet or Webex AI meeting?', o: ['15 minutes before', '1 minute before', 'At the end', 'Only when the host clicks Add bot'], a: 1, why: 'For AI meetings the bot joins 1 minute before the start.' },
      { q: 'The client asks for Microsoft Teams in External meeting. What do they get?', o: ['Limited integration: the bot joins and captures, attendees follow on the Mobile Link', 'The full KUDO for Teams app, inside Teams', 'Nothing: External meeting doesn\'t list Teams', 'Translation inside the Teams captions panel'], a: 0, why: 'Teams can be chosen in External meeting with limited integration (capture only). The full KUDO for Teams integration also delivers the translation inside Teams.' },
    ],
  },
  {
    key: 'onsite', title: 'Onsite events and the Mobile Link', scenario: 'onsite', track: 'scenario', depth: 'setup', minutes: 90, delivery: 'both',
    summary: 'A passive audience in a room listening on their own phones: the audio chain, the venue network and the QR journey.',
    objectives: [
      'Describe the audio chain from the mixing desk to KUDO.',
      'Size the venue Wi-Fi with the venue network provider.',
      'Explain the attendee journey and the Mobile Link settings.',
      'Run the pre-event checks and the 60-second test.',
    ],
    sections: [
      { title: 'Audio chain', points: [
        'Mixing desk, to a USB audio interface, to a dedicated laptop joined to the KUDO session as a Participant. One laptop per translated room, on wired internet.',
        'The feed: one balanced audio feed of the room (usually XLR from the mixing desk) into an analog audio-to-USB interface. No video capture is needed for AI translation of a room: only the audio side of the technical specifications applies.',
        'Laptop: Windows 10 or macOS 13 or later, Intel Core i5 minimum, i7 recommended, 8 GB memory, Chrome preferred (Firefox or Edge also work, never Safari), 20 Mbps down and 10 up, TCP 443 and UDP 3478 open, notifications, sleep and updates off.',
        'Passive audience only. If the audience also speaks, it\'s a hybrid meeting.',
        'Mobile Link is the client-facing name: attendees use their phone to follow live interpretation or AI translation, with nothing to download first. WebLink is the product and engineering term for the same thing (technically, it\'s a web link).',
      ] },
      { title: 'Venue network', points: [
        'Involve the venue network provider early and give them the number of attendees: every listener streams audio at the same time.',
        'Plan 48 kbps per listener (500 listeners, about 24 Mbps of wireless capacity). Two independent internet connections with automatic failover for a large event.',
        'Provide wired earphones, and phone adapters (dongles) for phones without a headphone jack, at registration. Advise against Bluetooth headphones unless the venue has a 5 GHz network: Bluetooth interferes with 2.4 GHz Wi-Fi.',
        'The limit is airtime per access point, not internet speed: plan 35 listeners or fewer per access point with Wi-Fi 6 and OFDMA (about 11 without), never more than 80 seats per access point. A dedicated 5 GHz network, UDP allowed, no captive portal, no per-device limits. Ask for a written channel plan and test coverage in the seats.',
      ] },
      { title: 'Attendee journey', points: [
        'The Mobile Link and QR are generated with every session on the Overview page. Scan, a browser page opens, pick Voice and Captions, earphones in. No app, no login.',
        'Voice and Captions are independent. Wired earphones are best; keep a supply at registration.',
        'Auto Floor (on by default) sends the original audio. Horizontal Screen Projection suits captions on a big screen. Dynamic QR suits permanent signage.',
        'Each session has its own Mobile Link and QR. Plan one session per block.',
        'Download the QR as an image or PDF for signage, printed handouts or a slide. On their phone, attendees open Caption Settings to change the font size, choose a font that is easier to read with dyslexia, and pick a light, sepia or dark theme.',
        'On the Welcome page, the language list starts with Floor (meeting audio): the original sound of the room. Then the bar at the bottom: the voice language, Captions, Audio on or off, Leave. (An older version of the page called the first button Language.)',
      ] },
      { title: 'Planning the test with the client', points: [
        'A short kit, a few days before. For the client\'s technician: the AI Audio Ingest guide (how to join, choose the audio source, confirm the captions), the onsite technical specifications (only the audio part when there\'s no video capture), and the Participant link, often called the ingest link.',
        'The ingest link is for the technician only: it sends the room\'s sound into KUDO. Never give it to attendees, and never put it on the QR slide. It can be shared as a short dynamic link or QR for the technician.',
        'For attendees: the QR code slide, the short "How to use the Mobile Link" video and the Help Center article on the Mobile Link and QR code.',
        'Confirm with the client before the test: do they want a recording, and should captions show on the room screen beneath the slides? Either way the attendees\' link stays the same: only the setup on your side changes.',
        'If the XLR feed isn\'t ready on the test day, test with the laptop\'s microphone or a USB microphone. The test checks the link, the captions, the screen display and the QR code; the audio quality is confirmed on the event day with the venue\'s AV lead.',
      ] },
      { title: 'Event day', points: [
        'The AV team opens the Participant link on the dedicated laptop in Chrome, Firefox or Edge (never Safari), selects the USB interface as the microphone and checks KUDO receives the room audio.',
        'The landing page, before Join: Display Name is the name listeners see as the speaker on the Mobile Link (and on recordings), for example "Keynote"; Email can be anything, it\'s only for the attendance record; My language is the presenter\'s language (Auto detect, if it\'s on, suits a panel or a Q&A where speakers switch); then the AI voice others hear (Male, Female or No preference). Under Media Settings, choose the USB interface as Microphone, then Join.',
        'Inside the meeting, captions filling the panel prove the audio reaches KUDO. The Settings cogwheel holds Media settings (to switch the microphone) and AI voice.',
        'The 60-second ritual before every event: scan the QR on a real phone, choose a language, confirm audio and captions.',
        'No sound after scanning: first ask whether they have earphones in and the volume is up.',
      ] },
    ],
    learn: [video('Onsite events'), guide('Product 02 KUDO Mobile Link'), hc('15106976725399', 'Set up KUDO translation for an onsite event'), hc('44597099026199', 'Plan Wi-Fi requirements for a large event'), hc('41124477228183', 'What Are the KUDO Mobile Link and QR Code?'), hc('43884691886231', 'Why Is There No Audio After I Scan the KUDO QR Code?')],
    practice: [
      'Work out the wireless capacity and the number of access points for a 600-person conference, and write the email to the venue network provider.',
      'Run the 60-second test on a test session with your phone.',
    ],
    escalate: ['Venues with more than a few hundred listeners, or a venue that can\'t meet the network requirements: involve Technical Support early.'],
    quiz: [
      { q: 'An attendee at an onsite event finds the captions on their phone too small. What do you tell them?', o: ['Use a tablet instead', 'Change the caption display on the Mobile Link page: bigger text or dark mode', 'Ask the AV team to zoom the projector', 'Switch the meeting to Human Interpretation'], a: 1, why: 'The Mobile Link page lets each attendee adjust how captions look on their own phone.' },
      { q: 'How much wireless capacity should be planned per listener?', o: ['8 kbps', '48 kbps', '1 Mbps', '5 Mbps'], a: 1, why: '48 kbps per listener is the minimum in KUDO\'s guide, so 500 listeners need about 24 Mbps.' },
      { q: 'What usually limits how many listeners a venue Wi-Fi can serve?', o: ['Internet speed at the venue', 'Airtime per access point', 'The number of languages offered', 'The phone brands attendees use'], a: 1, why: 'Each listener receives many small audio packets, so the limit is listeners per access point.' },
      { q: 'What should the room laptop use to connect?', o: ['Venue guest Wi-Fi', 'Wired internet', 'A phone hotspot', 'Bluetooth'], a: 1, why: 'Wired internet, 20 Mbps down and 10 up.' },
      { q: 'An attendee scanned the QR code and hears nothing. First question?', o: ['Which phone and operating system do you have?', 'Do you have earphones in and the volume up?', 'Did you register for the event first?', 'Is the KUDO app updated on your phone?'], a: 1, why: 'The most common cause is no earphones or volume. No app is needed.' },
      { q: 'The audience also asks questions into microphones. What scenario is this?', o: ['Onsite', 'Hybrid', 'Meet Now', 'HLS'], a: 1, why: 'The onsite setup is for a passive audience. An interactive audience is a hybrid meeting.' },
    ],
  },
  {
    key: 'meetnow', title: 'Meet Now in the KUDO Live app', scenario: 'meetnow', track: 'scenario', depth: 'setup', minutes: 40, delivery: 'ai',
    summary: 'Instant multilingual conversations from a phone, for field teams and spontaneous meetings.',
    objectives: [
      'Say when to recommend Meet Now and how it differs from the Mobile Link.',
      'Start a Meet Now meeting with the right languages and share the QR.',
      'Pick the right participation mode.',
      'Fix the common issues and know the limit to flag.',
    ],
    sections: [
      { title: 'What it is', points: [
        'The instant meeting in the KUDO Live mobile app (iOS and Android, free). Sign in with the KUDO account.',
        'Not the Mobile Link: the Mobile Link is a browser selector for large audiences; Meet Now is the app, for small spontaneous conversations.',
        'More than 60 languages and about 3,000 pairs.',
      ] },
      { title: 'Running it', points: [
        'Tap Meet Now, enter the details with speaker and translation languages, tap Start, then Share to show the participant QR.',
        'Speaker and translation languages can\'t be changed once the meeting has started.',
        'Two-Way: everyone has the app and speaks. One-Way: scan the QR, listen or read, no app. Only Captions: text only, good for one-to-one or noisy rooms. Older names: Speaker mode is Two-Way, Viewer-Only is One-Way.',
      ] },
      { title: 'Tips and limits', points: [
        'Use a headset, speak clearly at a natural pace, one at a time, on a stable connection.',
        'Can\'t hear: check the listening language and volume. QR fails: check the meeting is active and update the app.',
        'Meet Now has no documented recording or transcript export. If a client asks, take it to the product team.',
      ] },
    ],
    learn: [video('Meet Now'), guide('Product 09 Meet Now'), hc('41136066081047', 'Scheduling to Meet Now on KUDO Live App')],
    practice: ['Start a Meet Now meeting with a colleague in Two-Way mode, then join a second one in One-Way mode by QR only.'],
    escalate: ['Recording or export requests: product team, through Technical Support.'],
    quiz: [
      { q: 'A participant only wants to listen and doesn\'t want to install anything. Which mode?', o: ['Two-Way', 'One-Way', 'Only Captions', 'Speaker mode'], a: 1, why: 'One-Way: scan the QR and listen or read along. No app, no login.' },
      { q: 'What can\'t change once a Meet Now meeting starts?', o: ['Who can join the meeting', 'Speaker and translation languages', 'The listening volume on each phone', 'Whether the QR code is on screen'], a: 1, why: 'Set the languages before tapping Start.' },
      { q: 'A client asks to download the Meet Now transcript. What do you say?', o: ['It\'s in the meeting\'s Content tab, like any other KUDO recording', 'There is no documented export: you take it to the product team', 'It\'s emailed to the organizer automatically after the meeting ends', 'Embed the Widget on a page and export the transcript from there'], a: 1, why: 'Meet Now has no documented recording or transcript export.' },
    ],
  },
  {
    key: 'widget', title: 'Third-party event platforms: the KUDO Widget', scenario: 'widget', track: 'scenario', depth: 'handover', minutes: 60, delivery: 'both',
    summary: 'The Mobile Link embedded in the client\'s website or event platform (ON24 and Bizzabo included), fed by a manual AV ingest.',
    objectives: [
      'Explain the two parts that must both run: AV ingest and the embed.',
      'Spot when a technical person and Technical Support are needed.',
      'Brief the web team on the session-specific code and placement.',
      'Plan the joint end-to-end test.',
      'Set up the KUDO widget in an ON24 webcast.',
    ],
    sections: [
      { title: 'Two parts', points: [
        'The Widget is the Mobile Link language selector embedded as an iFrame. It only delivers language access: KUDO doesn\'t tap into the platform audio like a bot.',
        'Part one, AV ingest: an AV operator captures the platform audio and video with OBS Studio or VB-Cable and joins the KUDO session as a Participant. Needs a technical person, tested in advance.',
        'Part two, the embed: copy the Widget code from Language Access on the Overview page and give it to the web team. Place it beside the player (starting size 375 by 500 pixels), below it on mobile.',
      ] },
      { title: 'Rules', points: [
        'The code is specific to the session: every event needs a new one, and it deactivates when the session ends.',
        'The player and the Widget are separate audio sources: mute the player to hear only the translation. The Auto-Floor API can automate this; the iFrame alone doesn\'t.',
        'Up to 32 languages per event, spoken and sign.',
        'One full test with the AV operator, the web team and KUDO active at the same time.',
      ] },
      { title: 'ON24', points: [
        'ON24 isn\'t an External meeting platform: no KUDO bot joins. KUDO is an ON24 ISV partner integration: ON24 builds a widget from the KUDO meeting\'s Mobile Link.',
        'The client needs a KUDO account and the KUDO meeting booked with its languages.',
        'The audio and video reach KUDO by manual capture and ingest: a technician joins the ON24 webcast as an attendee (the Preview session, the Media Player in full screen) and sends it into the KUDO meeting through the Participant link, with OBS Studio and VB-Audio Cable (see Capture and ingest).',
        'In ON24 Elite: Create a webcast, then Console Builder in the left menu. The Engagement Tools Manager icon in the top menu (double-click or drag a tool to add it), then the URL tool at the bottom: a new widget appears in the console.',
        'Its gear, Configuration: paste the KUDO Mobile Link, choose the options for Desktop/Tablet and Mobile Phone, Save. The KUDO Language Selector shows the languages of the KUDO booking.',
        'Preview: the URL icon in the top menu, then Preview next to the webcast URL. Adjust the height and width so the whole dropdown is visible, then publish.',
        'Attendees see a KUDO tab, choose their language (spoken languages as audio, sign languages as video) and mute the main audio by hand; otherwise they hear both. Up to 32 languages per event, up to 3,000 users per language.',
      ] },
      { title: 'Capture and ingest, step by step', points: [
        'The ingest computer: an i7 processor or equivalent, 8 GB of memory (16 GB recommended), with OBS Studio and VB-Audio Cable installed.',
        'Sound: on Windows, in the Sound control panel, Playback: Cable Input, Set Default; Recording: Cable Output, Set Default. On a Mac, System Settings, Sound: Output VB-Cable and Input VB-Cable.',
        'OBS Studio: Sources, +, Display Capture (it captures what is on screen). Controls, Settings, Video: output resolution 1280x720, 30 FPS, Apply, OK. Then Controls, Start Virtual Camera.',
        'KUDO: join the meeting with its Participant link. Settings, Media Settings: Camera "OBS Virtual Camera", Microphone "Default - VB-Audio Cable", Speaker any device except "Cable Input"; confirm. Turn the microphone and camera on in KUDO.',
        'Play the source in full screen (for ON24, the Preview session in the Media Player): its audio and video now reach the interpreters or the AI in KUDO.',
      ] },
      { title: 'Example: Bizzabo', points: [
        'Each interpreted session needs a KUDO meeting and its Widget link (the KUDO source URL).',
        'The organizer edits KUDO\'s embed script: for each session, the Bizzabo session ID (the 6-digit number at the end of the session URL in Website & Mobile, Agenda) and its KUDO source URL; nothing below the "DO NOT EDIT" line changes.',
        'Paste it in Website & Mobile, Edit Website, Pages, the settings of Agenda, the code icon: tick Enable Agenda code, Publish, then Save. The Widget appears under the session\'s live broadcast.',
        'Attendees click the Translations or Interpretation button under the session, pick a language and mute the player; Original Audio and the CC icon bring back the floor and the captions.',
      ] },
    ],
    learn: [video('Widget'), guide('Product 03 KUDO Widget'), hc('43897688162711', 'Embed the KUDO Widget Beside a Livestream on Your Website'), hc('10726578611223', 'Implement Auto-Floor API for KUDO Widget'), hc('40629295397271', 'Add the KUDO Widget to an ON24 webinar'), hc('40782565823895', 'Send Computer Audio and Video to KUDO')],
    practice: ['Draw the two-track runsheet (AV ingest and web) for a client webinar on their own platform and review it with a TSE.'],
    escalate: ['Every first Widget deployment and any ingest setup: Technical Support, with the platform name, who the AV operator is and the event date.'],
    quiz: [
      { q: 'The Widget shows on the page but nothing is translated. What is missing?', o: ['A glossary for the speaker names', 'The AV ingest into the KUDO session', 'A KUDO bot admitted to the platform meeting', 'Captions-Only on the session'], a: 1, why: 'Without someone capturing the platform audio and sending it into KUDO, there is nothing to translate.' },
      { q: 'Can the same Widget code be reused for next month\'s event?', o: ['Yes, the code stays valid for the account', 'No, the code is session-specific', 'Only if the event uses the same platform', 'Only if Auto Floor is switched on'], a: 1, why: 'Each session has its own code. Updating it\'s a fixed step every time.' },
      { q: 'Which tools are typically used for AV ingest?', o: ['Dante and DVS on the venue network', 'OBS Studio or VB-Cable', 'YouTube Studio', 'The KUDO Live app on a phone'], a: 1, why: 'OBS Studio or VB-Cable capture the platform audio and send it into KUDO as a Participant.' },
    ],
  },
  {
    key: 'hybrid', title: 'Hybrid events and the Audio Manager', scenario: 'hybrid', track: 'scenario', depth: 'handover', minutes: 60, delivery: 'both',
    summary: 'Giving people in the room and people on KUDO the same meeting: two PCs bridge a venue conference system (Bosch, Televic, TAIDEN) and KUDO, one for the floor audio and video, the Audio Manager for the languages, over Dante.',
    objectives: [
      'Explain the two bridges of a hybrid meeting: a participant PC for the floor audio and video, the Audio Manager PC for the languages.',
      'Explain what the Audio Manager does and when Hybrid is the answer.',
      'Choose Venue Audio IN or OUT for a client need, and say which meetings each supports.',
      'List what the client\'s AV engineer needs, and hand the routing to Technical Support.',
      'Explain why a hybrid vote runs as one KUDO vote for both groups, with onsite voters as voting-only participants.',
    ],
    sections: [
      { title: 'One meeting, two worlds', points: [
        'The goal: people on site and people on KUDO get the same meeting, both the floor (the original speech and the video) and every interpretation language, whichever side the interpreters work from.',
        'Typical case: a venue with Bosch DICENTIS, Televic PLIXUS or TAIDEN that the client keeps. Interpreters can all be on site, all on KUDO, or a mix (say four booths in the room and four on KUDO): the most complex case, and it works.',
        'It takes two bridges, two PCs in the venue\'s technical room, each with its own job.',
      ] },
      { title: 'Bridge 1: the floor (PC 1, a participant)', points: [
        'PC 1 joins the KUDO meeting as an ordinary participant. It carries the floor audio and the room video, both ways. It has nothing to do with the languages.',
        'Room to KUDO: an audio and video to USB converter (for example Magewell USB Capture, AJA U-TAP, Blackmagic UltraStudio, Vaddio AV Bridge) brings the conference system\'s floor audio and the room camera in; KUDO sees them as its microphone and camera.',
        'KUDO to room: the PC\'s HDMI output carries the KUDO video and audio to the room screens and sound system (an HDMI audio extractor splits the two when needed).',
        'PC 1: Intel i7 or equivalent, 16 GB of RAM, a wired internet connection.',
      ] },
      { title: 'Bridge 2: the languages (PC 2, the Audio Manager)', points: [
        'KUDO Hybrid adds the Audio Manager role, which routes language channels OUT of KUDO to the room and IN from the venue for remote attendees.',
        'The host turns Audio manager on in the meeting form, under Advanced settings, and picks "On-Site And Online Participants Join Via KUDO" or "Online Participants Only Join Via KUDO". It can\'t be changed once the meeting has been created, so decide before saving: a meeting created without it has to be created again.',
        'Then Users, Audio Managers: + Add Audio Manager, the email, Next, the first and last name (the role is already audio_manager), Save. KUDO invites the person; the list shows Invited, with Resend. Do it before the meeting starts.',
        'The Audio Manager signs in to KUDO and opens the meeting: no meeting links, just Overview and Settings, with Venue audio IN and Venue audio OUT. Each screen lists the PC\'s audio channels (the Dante Virtual Soundcard pairs, DVS Receive 1-2 to 15-16 and DVS Transmit 1-2 to 15-16, plus any virtual cable and microphones); Edit Audio Settings gives each channel a language (on Venue audio OUT, picking a language that\'s already on another channel gets "language already selected"). The mapping can be done while the meeting is still scheduled. A mapping can be saved with Create Template and reused with Select template.',
        'Dante carries many audio channels with low delay over an ordinary network cable: PC 2 and the conference system join the same Dante network, so every language is reachable without a cable per channel. A conference system without a Dante card gets a Dante adapter.',
        'PC 2: Intel i7 minimum (i9 recommended), 16 GB of RAM minimum (32 recommended), two network cards (one for the internet, one for Dante), Dante Virtual Soundcard (it turns the PC into a Dante device) and Dante Controller (the routing grid).',
      ] },
      { title: 'IN and OUT', points: [
        'Venue Audio IN brings the booths working in the room into KUDO: in Dante Controller the conference system sends, PC 2 receives; in KUDO each language is matched to its Dante receive channel, Save, then Publish All (each shows LIVE; Unpublish All takes them off). Ch 00 stays the Floor, from KUDO. Human Interpretation only.',
        'Venue Audio OUT sends the booths working on KUDO to the room: PC 2 sends, the conference system receives; in KUDO each language (the Floor too, if the room needs it) is matched to its Dante transmit channel, Save, then Subscribe on each line (it turns to Unsubscribe). It also feeds PA systems, recorders or listening devices. AI and Human Interpretation.',
        'The Audio Manager is a technical person, usually the AV engineer, running Dante Virtual Soundcard on Windows (WDM, 16 by 16 channels) on a wired connection. The browser tab stays open all meeting.',
      ] },
      { title: 'Votes in a hybrid meeting', points: [
        'Why it matters: with two voting systems, one in the hall and one online, the client gets two sets of results to add together by hand. That is heavy work, and it isn\'t live: the meeting pauses while the votes are counted.',
        'One vote for everyone: KUDO gives both groups one voting solution, with one set of results, live. remote attendees vote in the KUDO Live interface, onsite attendees vote in the KUDO app on their phone.',
        'Onsite voters join as voting-only participants: the same features as a participant, but no microphone and no speaker. They use the room\'s conference system to speak and listen, so there is no echo or feedback if both microphones were opened.',
      ] },
      { title: 'Hand over', points: [
        'The first Dante routing is a technical project, not a day-of setup: involve KUDO Technical Support from the start.',
        'Test everything together in the real venue, channel by channel, IN and OUT, at least 30 minutes before go-live.',
        'During the event: the AV team runs PC 1 (the floor) and the Audio Manager runs PC 2 (the languages), the KUDO Host runs the meeting, with a direct line between them.',
      ] },
    ],
    learn: [video('Hybrid'), guide('Product 06 KUDO Hybrid'), hc('41125660822423', 'What is Audio Manager used for?'), hc('41125655990807', 'What is the difference between Venue Audio IN and Venue Audio OUT?'), hc('40782661072279', 'Route KUDO Translation Audio to a Dante Network'), hc('40563161655319', 'Receiving Interpreter Booth Audio Via Dante')],
    practice: ['Write the hand-over email to Technical Support for a client with a Televic system, using what you would ask on the first call.'],
    escalate: ['Any Hybrid request: Technical Support, with the conference system, whether Dante is available, the AV contact and the date.'],
    quiz: [
      { q: 'A client wants onsite interpreter booth audio sent into KUDO for an AI meeting. Is that possible?', o: ['Yes: Venue Audio IN works for AI and Human Interpretation meetings', 'No: Venue Audio IN is for Human Interpretation only', 'Yes, if the AV ingest sends it through the Widget', 'Yes, by running it as a Meet Now session'], a: 1, why: 'Venue Audio IN works only for Human Interpretation. Venue Audio OUT works for both.' },
      { q: 'In a hybrid meeting, what carries the floor audio and the room video into KUDO?', o: ['A PC joined as a participant, with an audio and video to USB converter', 'The Audio Manager, through Venue Audio IN', 'The interpreters\' consoles in the booths', 'The KUDO Mobile Link on a phone in the room'], a: 0, why: 'PC 1 joins as a participant: the converter makes the floor audio and room camera its microphone and camera. The Audio Manager only handles the languages.' },
      { q: 'Who usually acts as Audio Manager?', o: ['The keynote speaker', 'The client\'s AV engineer', 'An interpreter in the booth', 'Any attendee with a laptop'], a: 1, why: 'A technical person, usually the AV engineer or conference system operator.' },
      { q: 'What is your role on a first Hybrid deployment?', o: ['Configure the Dante routing yourself with the AV team', 'Spot it, brief Technical Support, stay in the loop', 'Decline it: KUDO doesn\'t support hybrid events', 'Send the Mobile Link and let the venue handle the rest'], a: 1, why: 'Hybrid is a hand-over scenario: the first routing is a technical project for Technical Support.' },
    ],
  },
  {
    key: 'rtmp', title: 'Streaming to YouTube and Facebook (RTMP)', scenario: 'rtmp', track: 'scenario', depth: 'handover', minutes: 45, delivery: 'both',
    summary: 'Pushing each KUDO language as its own live stream to social or video platforms.',
    objectives: [
      'Explain RTMP and when to propose it instead of HLS.',
      'Check the prerequisites and tell a client the per-platform limits.',
      'Avoid the most common mistake: reusing a stream key.',
      'Run the first troubleshooting checks and decide when to hand over.',
    ],
    sections: [
      { title: 'Prerequisites and limits', points: [
        'The meeting must be a Large Meeting and RTMP must be enabled on the account. No Broadcast tab means it isn\'t enabled: customer service.',
        'Rule of thumb: every broadcast runs as a Large Meeting, the meeting type optimized for one-to-many.',
        'YouTube and Facebook: one language per stream, three streams maximum each.',
        'Up to 15 stream and language combinations per meeting, at most three of them sign language.',
      ] },
      { title: 'Setup', points: [
        'Each language needs its own YouTube destination and stream key. Reusing a key interrupts the live stream.',
        'Settings, Broadcast, RTMP Stream on, Add RTMP Stream: casting medium, Server URL, Stream Key and language. Repeat per language.',
        'Start the KUDO meeting first, then the broadcast. Expect 10 to 25 seconds of delay on YouTube.',
        'Avoid Safari, which publishes audio only.',
      ] },
      { title: 'Troubleshooting', points: [
        'Won\'t start: check the URL and key, that the destination stream is active, the language channel is available, and the broadcast was started in KUDO.',
        'Unstable: check upload bandwidth, stop, verify URL and key, restart.',
      ] },
    ],
    learn: [video('YouTube RTMP'), guide('Product 08 Broadcast to YouTube / Facebook'), hc('40566660461847', 'Configuring RTMP Streaming to YouTube'), hc('41128268189847', 'Can multiple languages share the same YouTube Stream Key?')],
    practice: ['Explain to a colleague, as to a client, why three languages on YouTube need three destinations and three keys.'],
    escalate: ['First RTMP setup for a client, and sign language combinations: Technical Support.'],
    quiz: [
      { q: 'A client wants English, French and Spanish on YouTube. How many stream keys?', o: ['One', 'Two', 'Three', 'None'], a: 2, why: 'One language, one destination, one key. Reusing a key interrupts the stream.' },
      { q: 'The Broadcast tab is missing in the meeting. Most likely reason?', o: ['The Host joined from Safari, which hides the Broadcast tab', 'RTMP is off for the account, or it isn\'t a Large Meeting', 'The meeting has more languages than the Broadcast tab allows', 'The glossary hasn\'t been published for the meeting'], a: 1, why: 'RTMP must be enabled on the account and the meeting set to Large Meeting.' },
      { q: 'In which order do you start things?', o: ['Broadcast first, then the meeting', 'Meeting first, then the broadcast', 'Either order works', 'YouTube starts both together'], a: 1, why: 'The RTMP stream needs a live session to connect.' },
    ],
  },
  {
    key: 'hls', title: 'Broadcast to another web page (HLS)', scenario: 'hls', track: 'scenario', depth: 'handover', minutes: 45, delivery: 'both',
    summary: 'An unlimited audience on the client\'s own web page through the Broadcasting widget.',
    objectives: [
      'Say when HLS is the right choice and how it differs from RTMP and the real-time widget.',
      'Walk a client through the setup steps and flag the limits up front.',
      'Set expectations on delay and auto-floor.',
    ],
    sections: [
      { title: 'When', points: [
        'For large or unlimited audiences on the client\'s own page, or a platform that can\'t take RTMP.',
        'Three viewer options for Large Meetings: Real Time Widget (normal capacity, registration), Broadcasting HLS widget (unlimited viewers, about 15 to 20 seconds delay, no registration) and SmartLink.',
      ] },
      { title: 'Setup', points: [
        'Rule of thumb: every broadcast runs as a Large Meeting, the meeting type optimized for one-to-many.',
        'Large Meeting only. Resolution 720 at 30 fps on Configuration, then Broadcast tab, HLS on. Missing tab: customer service to enable it.',
        'Stream duration up to 4 hours (default 30 minutes).',
        'Copy Widget Code, choose Broadcasting (not Real Time) and place it inside the page body.',
        'Up to 9 video tiles and 50 audio language streams. Only add languages that will be used.',
      ] },
      { title: 'Limits and live behavior', points: [
        'Only on .com and .eu servers. No sign language on the HLS widget. Interpreters must publish within 15 minutes of the broadcast start.',
        'Start the meeting, have participants and interpreters join with mics on, then Start Broadcast.',
        'A channel idle for 50 seconds switches viewers to the Floor. If everyone stops publishing for 1 minute, the broadcast stops.',
      ] },
    ],
    learn: [guide('Product 07 Broadcast to another Web Page'), hc('41128351153687', 'Can KUDO stream both original audio and translated languages?')],
    practice: ['Compare HLS, RTMP and the real-time widget for three client cases with a colleague and agree on the right one for each.'],
    escalate: ['Any HLS setup and any event over a few thousand viewers: Technical Support.'],
    quiz: [
      { q: 'What delay should a client expect on the HLS widget?', o: ['None', 'About 1 second', 'About 15 to 20 seconds', 'About 2 minutes'], a: 2, why: 'Fifteen to twenty seconds behind the live session is normal.' },
      { q: 'Which meeting setting is required for HLS?', o: ['Captions-Only', 'Large Meeting', 'Recurring', 'Meet Now'], a: 1, why: 'HLS only works on meetings set to Large Meeting.' },
      { q: 'Interpreters must start publishing within what time of the broadcast start?', o: ['1 minute', '15 minutes', '1 hour', 'Any time'], a: 1, why: 'Within 15 minutes, or their channel won\'t be available to viewers.' },
    ],
  },
  {
    key: 'glossary', title: 'KUDO Glossary', scenario: null, related: ['ai'], track: 'cross', depth: 'setup', minutes: 50, delivery: 'ai',
    summary: 'The briefing pack for the AI: the five actions, where the terms come from, building a glossary in the KUDO platform and choosing it for a meeting.',
    objectives: [
      'Choose the right action for a term.',
      'State the limits and who can create glossaries.',
      'Apply a glossary to a meeting and know what happens live.',
      'Build a glossary in the KUDO platform from the client\'s materials: create it, add, import or generate terms.',
    ],
    sections: [
      { title: 'Five actions', points: [
        'Recognize: a term that is often misheard is recognized correctly ("KUDO", not "kudos"). Replace: corrects a spelling or enforces a preferred one ("mobilink" becomes "Mobile Link"). Block: keeps a term out of the output (a product not announced yet).',
        'Do-not-translate: keeps a name in its original language ("Live Insights" stays in English in a French meeting). Translate as: uses an approved translation for each language (the client\'s approved French title for "Client Manager"), up to 32 languages in one entry.',
        'Do-not-translate and Translate as work only with Audio + Captions. Human Interpretation and Captions-Only meetings support Recognize, Replace and Block.',
        'A Do-not-translate or Translate as term doesn\'t need Recognize to work. If it isn\'t recognized correctly in a meeting, add it with Recognize too.',
        'Minimum for every event: the client\'s company, product and presenter names.',
      ] },
      { title: 'Where the terms come from', points: [
        'Agenda and session titles: product names, program names, event branding, so Do-not-translate.',
        'Speaker list: names that are hard to spell or easy to mishear, so Recognize, or Replace to enforce a spelling. Slides and handouts: acronyms and how people say them, so Replace.',
        'Terminology lists and style guides: approved translations, so Translate as. Briefing notes: codenames and topics that must not appear, so Block.',
        'Transcripts of past meetings: words misrecognized or mistranslated before. Start there: they need attention most.',
      ] },
      { title: 'Limits', points: [
        'Unlimited glossaries per account, one per meeting. Only the Client role creates and edits them.',
        'Per glossary: Recognize 500, Replace 500, Block 500, Do-not-translate 1,000, Translate as 2,000 entries (one row = one entry, whatever the number of languages). Translate as covers 32 target languages; the other actions work in every supported language. Older screenshots and the October cheat sheet show Recognize 500: the limit is 1,000.',
        'Generate terms with AI: 10 to 100 terms per request, 1,000 per day for the whole account, reset at 00:00 UTC.',
        'Only terms in the meeting\'s languages apply and count: a term with English as speaking language doesn\'t apply in a meeting with another source language.',
      ] },
      { title: 'Build it in the KUDO platform', points: [
        'Sign in to the KUDO platform with a Client account. In the left menu, My glossaries. Two tabs: Terms (every term, with its action, glossary and language) and Glossaries (the account\'s glossaries; the default one is labeled Default glossary).',
        'Glossaries tab, Create glossary: Glossary name (required, for example the event), Glossary description (optional, shown under the name), Save. Select the name to open it: the filters at the top show each action with its count and limit, for example Recognize 1/1,000.',
        'New terms, Add term: choose the Glossary action, then the Term and Speaking language (All languages by default). Replace also needs Replace with. Translate as: one row per language under Translations, Add translation for more. Pick the glossary in Add to glossary, Save. The same term for the same language can\'t be added twice.',
        'New terms, Import terms: one action per import. Download template (XLSX), fill it, then Click to upload or Or paste data directly, Add to glossary, Import. No commas, one translation per term per language, up to 12 words or 100 characters per term. Duplicates are refused row by row.',
        'New terms, Generate terms: Recognize, Translate as or Do-not-translate only. Speaking language (or Glossary language(s) for Translate as), Topic or industry (required), Number of terms, and optionally Add text with the agenda or script (files and URLs aren\'t supported yet). Review, edit or deselect each suggestion, then add them: terms already in the glossary are skipped. AI suggestions can contain errors.',
      ] },
      { title: 'Using it in a meeting', points: [
        'My meetings, open the meeting, the My glossaries tab, the menu next to the glossary, Use for this meeting. The glossary is then labeled Use for this meeting, and Terms in this meeting shows the count per action against the limit. Without a choice, the account\'s Default glossary applies.',
        'Set the glossary at least 24 hours before an important event: time to test it in a rehearsal and fix what the AI still gets wrong.',
        'One glossary per meeting: put all the meeting\'s terms in the same glossary. Set as default for all meetings changes the account default, not only this meeting.',
        'Zoom, Webex, Google Meet and ON24: the glossary chosen for the meeting on the KUDO platform applies automatically, nothing to set up again there.',
        'KUDO app in Microsoft Teams: choose the glossary in My glossaries in the KUDO meeting interface (Use for this meeting, or a default). Terms are managed in the KUDO platform, not in Teams, and live changes don\'t apply in Teams: finish the glossary before the meeting.',
        'On the other platforms, a Client can add terms during the meeting and restart translation: captions pause about five seconds.',
      ] },
    ],
    learn: [video('Glossary'), hc('44101630720663', 'Get started with KUDO glossaries'), hc('44219832457367', 'What are the limits for KUDO glossaries?'), hc('28614844039703', 'Which glossary action should I use for a term?'), hc('44218969734423', 'Create a glossary and add terms in KUDO'), hc('44133495219991', 'How do KUDO glossaries work in Microsoft Teams meetings?')],
    practice: ['Build a 10-term glossary for a fictional client event using at least four actions, and apply it to a test meeting.'],
    escalate: ['Glossary not applied on a platform where it should carry over: Technical Support with the meeting ID.'],
    quiz: [
      { q: 'The AI keeps writing "kudos" instead of "KUDO". Which action?', o: ['Block', 'Recognize', 'Translate as', 'Do-not-translate'], a: 1, why: 'Recognize helps the AI hear the term correctly.' },
      { q: 'How many glossaries can a meeting use?', o: ['One', 'Five', 'Ten', 'Unlimited'], a: 0, why: 'Unlimited per account, one per meeting.' },
      { q: 'Which actions need Audio + Captions?', o: ['Recognize and Block', 'Replace and Block', 'Do-not-translate and Translate as', 'All five'], a: 2, why: 'Do-not-translate and Translate as only work with Audio + Captions.' },
      { q: 'What is the Replace limit per glossary?', o: ['100', '500', '1,000', '2,000'], a: 1, why: 'Replace and Block: 500. Do-not-translate: 1,000. Translate as: 2,000 entries.' },
    ],
  },
  {
    key: 'network', title: 'IT, security and network basics', scenario: null, related: ['onsite', 'teams', 'widget', 'platform'], track: 'cross', depth: 'know', minutes: 40, delivery: 'both',
    summary: 'What to tell a client IT team: domains, ports, proxies, VPNs and the signs of a blocked network.',
    objectives: ['Give IT the domains and ports KUDO needs.', 'Recognise the signs of a network restriction.', 'Decide when to bring in Technical Support.'],
    sections: [
      { title: 'What IT allows', points: [
        'Domains by region: *.kudoway.com (USA, live.kudoway.com, and Asia, asia.kudoway.com), *.kudoway.eu (Europe), *.kudoway.ca (Canada), plus *.tokbox.com and *.opentok.com.',
        'Ports: TCP 443 required; UDP 3478 recommended for better quality. Don\'t block or throttle UDP; without it media falls back to TCP 443 at lower quality.',
        'Proxies must be transparent or set in the browser. Proxies that need authentication aren\'t supported.',
        'SSO is available for client accounts.',
        'KUDO for Teams also needs teams-bot.kudoway.com and teams-web.kudoway.com, and TCP 8445 (bot) and TCP 9444 (web).',
        'Whitelist by domain, not IP: KUDO uses dynamic IPs. If a policy requires IPs, the account team adds the client to the IP change mailing list: changes are announced at least three weeks ahead.',
        'Every connection is outbound from the attendee\'s device: KUDO needs no inbound connection to the client network.',
        'To test a network: open https://live.kudoway.com/test (or the regional equivalent) in Chrome, from the same machine and network as the event. The page doesn\'t load: check TCP 443 and the domains. It loads but no audio or video: check UDP 3478.',
      ] },
      { title: 'On the attendee\'s computer', points: [
        'Join in Chrome, Firefox or Edge and allow the camera and microphone when the browser asks.',
        'No camera or microphone found: check the site permission in the browser (the icon left of the address), then close other apps that hold them, such as Teams or Zoom.',
        'Screen sharing on a Mac needs Screen Recording permission for the browser (System Settings, Privacy & Security).',
      ] },
      { title: 'Signs and habits', points: [
        'Signs: meetings that won\'t join, endless loading, missing audio, channels that don\'t load, the KUDO panel missing in Teams, frequent disconnects.',
        'Page and captions load but no audio: check whether UDP is blocked first.',
        'VPNs can cause time zone mismatches that delay the bot and can hurt audio.',
        'At onsite events: no captive portal, no per-device limits, no UDP filtering on the attendee network.',
      ] },
      { title: 'Countries with restricted access', points: [
        'Some countries restrict international services: China (the Great Firewall: packet inspection, packet loss, little international bandwidth), Iran, Russia, Belarus, North Korea, and some networks in the UAE and Saudi Arabia that block VoIP and so WebRTC.',
        'China: the KUDO China Relay, infrastructure in Chinese data centers between participants in China and KUDO\'s servers. It isn\'t on by default: the account team enables it, and the minutes through it cost extra. Results still vary by provider.',
        'An event with participants in China: enable the Relay before the event, test with them at least 48 hours ahead (audio both ways, translation active), ask speakers to use wired Ethernet, and keep the Mobile Link ready as a backup.',
        'Elsewhere, mobile data (4G or 5G) or the Mobile Link can work better than a filtered network. VPNs are subject to local law: KUDO doesn\'t recommend one or advise on its legality.',
      ] },
    ],
    learn: [hc('360023782574', 'Firewall & Network Requirements'), hc('360062473013', 'How using VPNs affect KUDO meetings'), hc('40387422089239', 'KUDO Single Sign-On (SSO) Implementation'), hc('360050873954', 'Network Access & Regional Restrictions')],
    practice: ['Write the short email you would send a client IT team before their first KUDO event.'],
    escalate: ['Firewall inspection, regional restrictions or SSO setup: Technical Support with the client IT contact.'],
    quiz: [
      { q: 'A speaker\'s camera isn\'t found in KUDO, yet it worked in Teams a minute ago. Most likely cause?', o: ['KUDO doesn\'t support external cameras', 'Teams is still open and holding the camera', 'UDP is blocked', 'The meeting is AI only'], a: 1, why: 'Another app holding the camera or microphone is the usual cause: close it, then check the site permission in the browser.' },
      { q: 'Which port is required for KUDO?', o: ['TCP 21', 'TCP 443', 'UDP 53', 'TCP 8080'], a: 1, why: 'TCP 443 is required. UDP 3478 is recommended for quality.' },
      { q: 'The page and captions load but there is no audio on a corporate network. First thing to check?', o: ['Whether the glossary loaded', 'Whether UDP is blocked', 'Whether the meeting name is valid', 'The browser zoom level'], a: 1, why: 'Blocked or filtered UDP is the first suspect.' },
      { q: 'Which proxies does KUDO not support?', o: ['Transparent proxies', 'Proxies set in the browser', 'Proxies that require authentication', 'None: every proxy is supported'], a: 2, why: 'Proxies that need authentication aren\'t supported.' },
    ],
  },
  {
    key: 'marketplace', title: 'Marketplace and KUDO interpreters', scenario: null, related: ['hi'], track: 'cross', depth: 'know', minutes: 30, delivery: 'hi',
    summary: 'What Marketplace is, what it does and how clients reach it. Surface level: Language Services owns the detail.',
    objectives: ['Explain what Marketplace does for a client.', 'Say how a client books and what they must provide.', 'Give the right lead time and point to Language Services.'],
    sections: [
      { title: 'What it is', points: [
        'KUDO Marketplace books professional simultaneous interpreters: KUDO Pro interpreters, vetted and KUDO Certified.',
        'It matches interpreters by language, expertise and availability. If an interpreter doesn\'t show, another is engaged automatically.',
      ] },
      { title: 'How clients reach it', points: [
        'Schedule the meeting with its languages, then Book Interpreters from the meeting. Book only part of a meeting if needed; add subject matter and tags.',
        'Upload preparation materials under Users, Interpreters. Interpreters join at least 15 minutes early.',
        'Lead time: the sooner the better for the best match. Language Services can usually do 48 hours, down to 24 hours for common pairs. Common languages such as English, French, German and Spanish are easier to staff than rarer ones such as Tigrinya, Lao or Somali: for those, book as early as possible. The cancellation terms count too: once booked, changes within 72 hours cost.',
        'Booking: the Marketplace shows an interpreter credits estimate for the languages and the duration, and asks the client to confirm before the booking is placed.',
        'Cancellation: free more than 72 hours ahead, 50% between 72 and 24 hours, 100% under 24 hours. Changes to date, time or languages go to Language Services.',
      ] },
    ],
    learn: [video('Marketplace'), hc('40565164189335', 'Booking Interpreters for KUDO Meetings'), hc('41128176050711', 'Can interpreters be booked for only part of a meeting?'), hc('41128153728279', 'Why should preparation materials be uploaded?')],
    practice: ['Explain Marketplace to a colleague in one minute, including the lead time and where materials go.'],
    escalate: ['Everything beyond surface level (rates, specific interpreters, quality complaints, last-minute bookings): Language Services.'],
    quiz: [
      { q: 'What helps KUDO match the right interpreters when a client books?', o: ['Nothing: matching is by language only', 'The subject matter and tags added to the booking', 'The number of attendees', 'The meeting title'], a: 1, why: 'Subject matter and tags tell Language Services which expertise the meeting needs.' },
      { q: 'What lead time do you give a client for interpreters?', o: ['12 hours is enough for any language pair', '48 hours usually, 24 for common pairs', 'One month minimum for any human interpretation', 'Same day is always possible for common pairs'], a: 1, why: 'Language Services can usually do 48 hours, down to 24 hours for common pairs like French-English.' },
      { q: 'A client needs Tigrinya and Lao interpreters for a meeting next month. What do you advise?', o: ['Book now: rarer languages are harder to staff, so the earlier the better', 'Wait until 48 hours before, like any pair', 'Book 24 hours before: that works for every language', 'Rare languages can\'t be booked through KUDO'], a: 0, why: 'The sooner the better for every booking, and even more for rarer languages such as Tigrinya, Lao or Somali: common languages are easier to staff.' },
      { q: 'A client cancels 50 hours before the meeting. What applies?', o: ['No charge', '50%', '100%', 'It depends on the interpreter'], a: 1, why: 'Between 72 and 24 hours: 50%. More than 72 hours: free. Under 24 hours: 100%.' },
    ],
  },
  {
    key: 'ringcentral', title: 'KUDO for RingCentral events', scenario: null, related: ['widget', 'external'], track: 'cross', depth: 'handover', minutes: 30, delivery: 'both',
    summary: 'A KUDO tab inside RingCentral stages and sessions, fed by the event audio. Not a bot.',
    objectives: ['Explain the two parts that must run together.', 'Put the KUDO Meeting ID in the right place in RingCentral.', 'Run the basic checks.'],
    sections: [
      { title: 'How it works', points: [
        'Not a bot: KUDO is an app in the right-side activity panel of a Stage, a Session or an Expo Booth, as a tab next to Chat, Polls and Q&A. AI or Human Interpretation. Attendees pick a language under Select Language and hear the translation live.',
        'Desktop only: the KUDO tab isn\'t in the RingCentral attendee app or in a mobile browser. Tell attendees to join from a computer.',
        'Attendees mute the stage audio, otherwise they hear the original and the translation on top of each other (the tab reminds them: "Please mute the original audio").',
        'RingCentral\'s own AI caption translation (Enterprise plan) gives captions only, from English only. KUDO adds a translated voice, several speaker languages and human interpreters.',
        'Two parts: the event audio and video must reach KUDO (an AV operator joins with the Participant link, virtual audio cable as mic, OBS virtual camera for video), and the KUDO tab must be enabled in RingCentral.',
      ] },
      { title: 'Setup and checks', points: [
        'Once per Organization: KUDO needs a paid KUDO license. In the RingCentral Organization Dashboard, Apps tab, Discover More on App Store; in the App Gallery find KUDO for Events, Install, then Install app and confirm.',
        'Copy the Mobile Link: the 11 or 12 digit Meeting ID at the end (https://audio-widget.kudoway.com/[Widget ID]) is the Widget ID. Paste the ID only, never the whole link.',
        'Virtual and Hybrid events: Event Dashboard, Venue, Stages, Sessions or Expo, edit the area, Apps, KUDO: Tab name (for example "Translation"), Widget ID, Enabled, Save. Each Stage, Session and Expo Booth is set on its own. Webinar events have one activity panel: Event Dashboard, Setup, Basics, Apps.',
        'Leave "Enabled in breakout rooms" off: every breakout room would get the main room\'s KUDO configuration. Clear RingCentral\'s live closed captioning (English only): KUDO brings the captions.',
        'Check with Preview Event: the tab shows, a language plays. No tab: not enabled or not saved. No access: wrong Meeting ID. No audio: the KUDO meeting hasn\'t started. Changes not applied: save again and refresh. To remove KUDO, clear Enabled on the area, or uninstall it from the Organization Apps tab.',
      ] },
    ],
    learn: [video('RingCentral'), hc('40788487466391', 'Integrating with RingCentral')],
    practice: ['Walk a colleague through where the Meeting ID goes in RingCentral, from memory.'],
    escalate: ['Every first RingCentral event and the AV ingest: Technical Support.'],
    quiz: [
      { q: 'What does RingCentral need from KUDO to show the KUDO tab?', o: ['The Zoom link of the event', 'The KUDO Meeting ID from the Mobile Link', 'The Webinar ID that RingCentral shows on the event page', 'The glossary file for the event'], a: 1, why: 'The 11 or 12 digit Meeting ID inside the Mobile Link goes into Widget ID.' },
      { q: 'The KUDO tab shows but there is no audio. Likely cause?', o: ['The KUDO meeting hasn\'t started', 'The tab name is wrong', 'RingCentral captions are switched on for the event', 'Too many attendees in the event'], a: 0, why: 'No audio usually means the KUDO meeting isn\'t running.' },
    ],
  },
];

// ------------------------------------------------------------------ The 12 modules (November 2026)
// The program has the same 12 modules as My Readiness, four a month. The five cross-cutting topics now live inside the
// module they belong to: their lessons, links, objectives and questions join that module. The topic entries stay in
// MODULES (flagged merged) so past results, admin pages and question ids keep working; trainees no longer see them alone.
export const MERGED_INTO = { foundations: 'platform', network: 'platform', glossary: 'ai', marketplace: 'hi', ringcentral: 'widget' };
(function mergeTopics() {
  const M = Object.fromEntries(MODULES.map((m) => [m.key, m]));
  const sec = (k, t) => M[k].sections.find((x) => x.title === t);
  const take = (k, t, title = t, keep = () => true) => ({ title, points: sec(k, t).points.filter(keep) });
  const not = (...starts) => (pt) => !starts.some((x) => pt.startsWith(x));
  const addLinks = (to, from) => { const seen = new Set(M[to].learn.map((l) => l.title)); for (const l of M[from].learn) if (!seen.has(l.title)) { M[to].learn.push(l); seen.add(l.title); } };

  // Platform: how KUDO delivers languages, the platform itself, the habits of every event and what to tell IT.
  const pf = M.platform;
  sec('platform', 'Create the meeting').points.push('The Client account is the team\'s admin account, where meetings are created and recordings downloaded: recommend a shared inbox, not one person\'s email.');
  // The two ways and the two AI types are first taught in KUDO essentials (Month 0, other teams). For a trainee who
  // did Essentials they show as a recap, closed; for the others they are taught here, once.
  pf.sections = [
    { ...take('foundations', 'Two ways to deliver languages'), recap: 'essentials' },
    ...pf.sections,
    take('foundations', 'Lifecycle and habits', 'Habits for every event', not('Recording isn\'t automatic')),
    take('network', 'What IT allows', 'What the client\'s IT must allow'),
    { title: 'Signs of a blocked network', points: sec('network', 'Signs and habits').points.filter(not('At onsite events')) },
    take('network', 'On the attendee\'s computer'),
  ];
  pf.objectives.push(M.foundations.objectives[0], M.foundations.objectives[3], ...M.network.objectives);
  pf.escalate.push(...M.network.escalate);
  pf.minutes += 60;
  pf.summary = 'How KUDO delivers languages, then the platform itself: creating and running a meeting, the habits of every event and what the client\'s IT must allow.';
  addLinks('platform', 'foundations'); addLinks('platform', 'network');

  // AI Translation: the two AI types, then AI in depth, then the Glossary that briefs the AI.
  const ai = M.ai;
  ai.sections = [
    { ...take('foundations', 'The two AI types'), recap: 'essentials' },
    ...ai.sections,
    take('glossary', 'Five actions', 'Glossary: the five actions'),
    take('glossary', 'Limits', 'Glossary: the limits'),
    take('glossary', 'Where the terms come from', 'Glossary: where the terms come from'),
    take('glossary', 'Build it in the KUDO platform', 'Glossary: build it in the KUDO platform'),
    take('glossary', 'Using it in a meeting', 'Glossary: using it in a meeting'),
  ];
  ai.objectives.push(M.foundations.objectives[1], ...M.glossary.objectives);
  ai.escalate.push(...M.glossary.escalate);
  ai.minutes += 50;
  ai.title = 'AI Translation and the Glossary';
  ai.summary = 'The two AI types, what drives AI quality, language detection and live changes, and the Glossary that briefs the AI on the client\'s terms.';
  addLinks('ai', 'glossary');

  // Human Interpretation: booking goes through Marketplace. Venue audio belongs to the Hybrid module, which covers it.
  const hi = M.hi;
  hi.sections = hi.sections.filter((x) => x.title !== 'Venue audio (hybrid)');
  const booking = hi.sections.findIndex((x) => x.title === 'Booking and preparation');
  hi.sections.splice(booking, 0, { title: 'KUDO Marketplace', points: [...sec('marketplace', 'What it is').points, ...sec('marketplace', 'How clients reach it').points.filter((pt) => pt.startsWith('Cancellation'))] });
  sec('hi', 'Booking and preparation').points = sec('hi', 'Booking and preparation').points.filter(not('Tell the KUDO Project Manager'));
  hi.objectives.push(...M.marketplace.objectives.slice(0, 1));
  hi.escalate.push(...M.marketplace.escalate);
  hi.minutes += 15;
  hi.title = 'Human Interpretation and Marketplace';
  hi.summary = 'Running meetings with professional interpreters: Marketplace, booking, preparation materials, channels and timing.';
  addLinks('hi', 'marketplace');

  // The Widget: the KUDO tab in RingCentral events uses the same Widget ID, so RingCentral sits here.
  const wd = M.widget;
  wd.sections.push(take('ringcentral', 'How it works', 'RingCentral events: the KUDO tab'), take('ringcentral', 'Setup and checks', 'RingCentral events: setup and checks'));
  wd.objectives.push(...M.ringcentral.objectives.slice(1));
  wd.escalate.push(...M.ringcentral.escalate);
  wd.minutes += 30;
  wd.title = 'Event platforms: the KUDO Widget and RingCentral';
  wd.summary = 'The Mobile Link embedded in the client\'s website or event platform, fed by a manual AV ingest, and the KUDO tab in RingCentral events.';
  addLinks('widget', 'ringcentral');

  // Onsite: the venue network line from the old IT topic.
  sec('onsite', 'Venue network').points.push(...sec('network', 'Signs and habits').points.filter((pt) => pt.startsWith('At onsite events')));

  for (const [k, into] of Object.entries(MERGED_INTO)) M[k].merged = into;
}());
export const TRAINEE_MODULES = MODULES.filter((m) => !m.merged);

// The track courses (tracks.js: essentials, concepts, field) open by key like any course, but are not in MODULES: they
// never enter the client-facing Program, the challenge's course list, the cards or the release mapping.
export { EXTRA_MODULES };
// The lead under each course title (6 Dec 2026): one sentence, "You'll…", what the trainee will be able to do. The
// longer summary stays for the admin curriculum and KUDOG's knowledge.
const LEADS = {
  platform: 'You\'ll learn how KUDO delivers languages, then create and run a meeting on the platform, from New Meeting to the recordings.',
  ai: 'You\'ll learn the two AI types, what drives AI quality and latency, and how the Glossary briefs the AI on the client\'s terms.',
  hi: 'You\'ll run meetings with professional interpreters, from booking in Marketplace to channels, preparation materials and timing.',
  teams: 'You\'ll bring translation into a Teams meeting with the KUDO app and bot, from the IT setup to the recordings.',
  zoom: 'You\'ll add AI translation next to a Zoom meeting. A bot listens in Zoom, and attendees follow on the Mobile Link.',
  external: 'You\'ll take the KUDO bot from Zoom to Google Meet and Webex, and learn how each one lets it in or keeps it out.',
  onsite: 'You\'ll get a room audience listening on their own phones, from the audio chain and the venue network to the QR code.',
  meetnow: 'You\'ll start an instant multilingual conversation from a phone, for field teams and meetings nobody planned.',
  widget: 'You\'ll put the Mobile Link on a client\'s website or event platform, and the KUDO tab in RingCentral events.',
  hybrid: 'You\'ll give the people in the room and the people on KUDO one shared meeting, with two PCs, the Audio Manager and Dante.',
  rtmp: 'You\'ll push each KUDO language as its own live stream to YouTube or Facebook.',
  hls: 'You\'ll reach an unlimited audience on the client\'s own web page with the Broadcasting widget.',
  essentials: 'You\'ll learn what KUDO does, the two ways it delivers languages, where it runs, and when to bring in the client-facing team.',
  concepts: 'You\'ll answer fifteen short situations with no product questions, so your first month skips what you already know.',
  field: 'You\'ll see what the client-facing team promises, the problems clients hit most, and how a release reaches them.',
  security: 'You\'ll answer what a client\'s IT, security or procurement team asks before KUDO joins their meetings.',
  clientsession: 'You\'ll run onboarding, test and pilot calls that give the client an outcome, not a product tour.',
};
for (const m of [...MODULES, ...EXTRA_MODULES]) if (LEADS[m.key]) m.lead = LEADS[m.key];
export const MODULE_BY_KEY = Object.fromEntries([...MODULES, ...EXTRA_MODULES].map((m) => [m.key, m]));
export const MODULE_FOR_SCENARIO = Object.fromEntries(MODULES.filter((m) => m.scenario).map((m) => [m.scenario, m.key]));

// Decisions where sources disagree (shown in the admin Curriculum page).
export const SOURCE_DECISIONS = [
  { topic: 'Bot join time in AI meetings (all platforms)', decision: 'Confirmed by the Academy owner in November 2026: the bot joins 1 minute before the start of an AI meeting. The KUDO 69.4 release note says "a couple of minutes"; the confirmed rule is the one taught.' },
  { topic: 'External meeting switch and platforms', decision: 'Confirmed by the Academy owner in November 2026 (screenshot of the scheduling page): the switch reads "External meeting: Using KUDO on another platform?" and the Meeting platform list is Microsoft Teams, Google Meet, Zoom and Webex. The KUDO 69.1 release note calls it "Meeting Integration"; the page label is the one taught. On 2 Dec 2026 the Academy owner confirmed External meeting is for Google Meet, Zoom and Webex, and that ON24 is a different solution: ON24 builds a widget from the KUDO Mobile Link (KUDO <> ON24 integration guide).' },
  { topic: 'Google Meet walkthrough', decision: 'From the Academy owner\'s screen recording of a Google Meet session (30 November 2026): link created from meet.google.com (Create a meeting for later), AI speech translation meeting with External meeting, platform Google Meet and the Meet link; speaker languages are added to the translation languages automatically; the Host field is hidden with External meeting; the bot asks to join as "1 unverified user, KUDO AI Translator bot" and is admitted by the host; it shows a KUDO QR code as its video and posts the Mobile Link in the chat; the Mobile Link page offers Original audio and each translation language, then voice and captions. The recording itself isn\'t published (it shows a personal account).' },
  { topic: 'Human Interpretation on bot platforms', decision: 'From the KUDO release notes, confirmed by the Academy owner: Human Interpretation works through the bot on Zoom and Microsoft Teams since KUDO 67.6 (May 2026, account by account), on Webex for all clients since KUDO 69.5 (26 November 2026). Google Meet: AI Translation. ON24 is taught as the widget model with manual capture and ingest (Academy owner, 2 Dec 2026).' },
  { topic: 'Bot join time', decision: 'AI meetings: 1 minute before the start. Human Interpretation meetings: 15 minutes before. The Guide says 15 minutes for Zoom and external platforms, which are AI meetings.' },
  { topic: 'Webex: recording and chat', decision: 'Academy owner, 2 Dec 2026: Webex recording rights are needed for the KUDO bot; the bot\'s email domain isn\'t taught. The bot can\'t post in the Webex chat and Webex webinars aren\'t supported (the bot provider\'s Webex documentation, which isn\'t named in the courses). Taught: recording allowed for the host, the host pastes the Mobile Link, a scheduled Webex Meeting.' },
  { topic: 'External course scope', decision: 'Academy owner, 2 Dec 2026 (editorial audit): the External course becomes "KUDO bot for Google Meet and Webex". It recalls the bot model from KUDO for Zoom and teaches only what differs; ON24 stays in the Widget course. The scenario key stays external so assessment history holds.' },
  { topic: 'Press releases', decision: 'KUDO newsroom, read 2 Dec 2026: Webex (26 Nov 2026), in-house segmentation (6 Nov 2026), glossary (9 Oct 2026), Google Meet (14 Aug 2026), speaker attribution for Zoom and Teams (July 2026). Taught: the any-platform promise, 12,000 interpreters, speaker names, ten segmenter languages, Translate as in 32 languages. Not taught: AI language counts (60+ and 80+ in different releases) and the Webex voice switching per speaker, which appears only in the page metadata.' },
  { topic: 'Glossary tools', decision: 'Academy owner, 2 Dec 2026: "Sounds Like" no longer exists (replaced by the newer glossary actions); the "Voice Pronunciation Tool" doesn\'t exist yet and isn\'t taught or advertised. Trainees learn to set the glossary at least 24 hours before an important event.' },
  { topic: 'Glossary limits', decision: 'Help Center (limits article, November 2026): unlimited glossaries, one per meeting; Replace and Block 500, Do-not-translate 1,000, Translate as 2,000 entries, Generate 100 per request and 1,000 per day (00:00 UTC). Recognize: 500, confirmed by the Academy owner on 4 Dec 2026 (as the platform counter and the October 2026 cheat sheet show; the Help Center limits article says 1,000).' },
  { topic: 'Venue Audio IN', decision: 'Human Interpretation only (confirmed by Nils). Venue Audio OUT works for both.' },
  { topic: 'Interpreter lead time', decision: 'The sooner the better; Language Services can usually do 48 hours, down to 24 hours for common pairs. Rarer languages (Tigrinya, Lao, Somali) need more notice than common ones (English, French, German, Spanish); the cancellation terms also shape it (confirmed 2 Dec 2026). The Marketplace video says 12 hours, which is outdated.' },
  { topic: 'Teams bot join time', decision: 'Kept at about 1 minute before for AI meetings (Nils\'s rule and the Teams video). The Help Center article "Set up a Teams meeting with the KUDO app" says about 10 minutes: to be aligned.' },
  { topic: 'Teams recurring meetings', decision: 'Help Center (October 2026): recurring scheduled meetings are supported. The Guide says never use them, which is outdated. Breakout rooms are still not supported.' },
];
