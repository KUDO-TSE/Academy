// Tracks: who takes what in the Academy.
//  - client: the client-facing team, the full 12-week Program (newcomers start with Month 0, onboarding).
//  - every other track is self-serve: KUDO essentials, then a few existing courses at Know depth (Learn and Prove it
//    only), one course a week, approved automatically. No 1:1s, no reviews: nothing lands on the KUDO Trainer's Today.
// The three courses below are not part of the client-facing Program (they are not in MODULES): essentials (everyone,
// and newcomers in Month 0), concepts (the newcomer's starting check, generic, no KUDO product facts) and field (the
// Engineering / Product lens). Every KUDO fact in them comes from the existing courses.

export const TRACKS = {
  client: { label: 'Client-facing', short: 'Client-facing', courses: null, about: 'The full 12-week Program.' },
  marketing: { label: 'Marketing', short: 'Marketing', courses: ['essentials', 'platform', 'ai', 'hi'], about: 'KUDO essentials, then the platform and the two ways KUDO delivers languages.', pending: 'Positioning and claims guidelines' },
  finance: { label: 'Finance and accounting', short: 'Finance', courses: ['essentials', 'platform', 'hi'], about: 'KUDO essentials, then the platform and human interpretation (Marketplace, booking, cancellation terms).', pending: 'Pricing models and how usage becomes an invoice' },
  infosec: { label: 'Infosec and IT', short: 'Infosec', courses: ['essentials', 'platform', 'teams'], about: 'KUDO essentials, then the platform (with what a client IT team must allow) and the Teams IT setup.', pending: 'Data handling, recordings, retention and certifications' },
  engineering: { label: 'Engineering and Product', short: 'Engineering', courses: ['essentials', 'field', 'platform', 'ai', 'zoom', 'teams'], about: 'KUDO essentials, what happens in the field, then the platform, AI Translation and the two main integrations.' },
  general: { label: 'Everyone else', short: 'General', courses: ['essentials'], about: 'KUDO essentials.' },
};
export const TRACK_KEYS = Object.keys(TRACKS);
export const trackOf = (u) => (TRACKS[u?.track] ? u.track : 'client');
export const isSelfServe = (u) => trackOf(u) !== 'client';

// What a newcomer brings: five questions, stored on the user (background). Not scored.
export const BACKGROUND = [
  { key: 'role', q: 'What did you do before KUDO?', o: ['Sales or account management', 'Customer support or success', 'Events or AV production', 'Interpreting or translation', 'Something else'] },
  { key: 'meetings', q: 'Have you hosted online meetings or webinars (Teams, Zoom, Webex…)?', o: ['Often', 'A few times', 'Never as host'] },
  { key: 'interpreters', q: 'Have you worked with interpreters or multilingual events?', o: ['Yes, often', 'Once or twice', 'Never'] },
  { key: 'it', q: 'How comfortable are you explaining a technical setup to a client\'s IT team?', o: ['Comfortable', 'Somewhat', 'Not yet'] },
  { key: 'languages', q: 'How many languages do you speak well?', o: ['One', 'Two', 'Three or more'] },
];

// The concept areas of the newcomer check, and the course whose Learn step closes a gap in each (Month 0).
export const CONCEPT_AREAS = [
  { key: 'meetings', label: 'Online meetings', module: 'platform' },
  { key: 'interpretation', label: 'Interpretation', module: 'hi' },
  { key: 'ai', label: 'AI speech translation', module: 'ai' },
  { key: 'audio', label: 'Audio and networks', module: 'onsite' },
  { key: 'formats', label: 'Event formats', module: 'hybrid' },
  { key: 'client', label: 'Client conversations', module: null },
];

export const EXTRA_MODULES = [
  {
    key: 'essentials', title: 'KUDO essentials', scenario: null, track: 'core', depth: 'know', minutes: 40, delivery: 'both', extra: true,
    summary: 'What KUDO does, the two ways it delivers languages, where it runs, who is who in a meeting, and when to bring in the client-facing team.',
    objectives: ['Say in two sentences what problem KUDO solves.', 'Tell Human Interpretation from AI Translation, and the two AI types apart.', 'Name where KUDO runs: its own platform, inside other meeting tools, onsite, hybrid and broadcast.', 'Use the right words for the people in a KUDO meeting.', 'Know when to hand a question to the client-facing team.'],
    sections: [
      { title: 'What KUDO does', points: [
        'KUDO makes meetings and events multilingual: everyone speaks their language and follows in theirs.',
        'Two ways to deliver languages. Human Interpretation (HI): professional interpreters work on dedicated language channels. AI Translation: KUDO listens to the speaker and translates live into speech, captions and transcripts.',
        'The client picks the way when the meeting is created, by the event: people and nuance, or speed and scale.',
      ] },
      { title: 'The two AI types', points: [
        'AI Speech & Captions: one speaker, many listeners (keynotes, webinars, town halls). AI voice, captions, multilingual recordings. About 90% of clients use it.',
        'AI Captions Only: discussions where speed matters more than voice. Lower latency, captions and transcripts, no AI speech.',
        'The Glossary briefs the AI on the client\'s terms: company, product and presenter names at the very least.',
      ] },
      { title: 'Where KUDO runs', points: [
        'On its own meeting platform, in the browser.',
        'Inside the tools clients already use: Microsoft Teams (the KUDO app), Zoom, Google Meet and Webex (a KUDO bot joins the meeting).',
        'Onsite: a room listens on their own phones through the Mobile Link. Hybrid: the room and people online get the same meeting, with the Audio Manager.',
        'Broadcast: each language streamed to YouTube, Facebook or IBM (RTMP), or to the client\'s own web page (HLS). And Meet Now, the instant meeting in the KUDO Live mobile app.',
      ] },
      { title: 'Who is who', points: [
        'The Client account creates meetings. A Host runs the meeting on the day. Participants speak. Interpreters work on their language channel.',
        'An Operator runs the technical side for the client: either the client\'s own trained person, or one assigned by KUDO\'s Meeting Services team as a white-glove service.',
        'Attendees who only follow use the Mobile Link or the WebLink.',
      ] },
      { title: 'When to bring in the client-facing team', points: [
        'A client asks for a setup, a price, a date or a promise: pass it to the client-facing team, with the client\'s name and the event.',
        'A client reports a problem during an event: Technical Support.',
        'Interpreters, bookings and Marketplace: Language Services.',
      ] },
    ],
    learn: [],
    practice: ['Explain KUDO to a friend in one minute: the problem, the two ways, one place it runs.'],
    escalate: ['Any client question beyond these basics: the client-facing team.'],
    quiz: [
      { obj: 0, q: 'In one sentence, what does KUDO do?', o: ['Records meetings and writes minutes', 'Makes meetings and events multilingual, live', 'Books meeting rooms', 'Replaces Teams and Zoom'], a: 1, why: 'Everyone speaks their language and follows in theirs, live.' },
      { obj: 1, q: 'A client wants professional interpreters on dedicated language channels. Which way is it?', o: ['AI Speech & Captions', 'AI Captions Only', 'Human Interpretation', 'Meet Now'], a: 2, why: 'Human Interpretation: professional interpreters on language channels.' },
      { obj: 1, q: 'A CEO speaks to 3,000 employees in a town hall and wants a translated voice. Which AI type?', o: ['AI Captions Only', 'AI Speech & Captions', 'Neither: AI cannot do town halls', 'Human Interpretation only'], a: 1, why: 'One speaker, many listeners, with a voice: AI Speech & Captions.' },
      { obj: 1, q: 'A fast discussion where everyone talks and speed matters more than a voice. Which AI type?', o: ['AI Captions Only', 'AI Speech & Captions', 'RTMP', 'The Glossary'], a: 0, why: 'Captions Only: lower latency, captions and transcripts, no AI speech.' },
      { obj: 2, q: 'A client wants KUDO inside their Zoom meetings. How does KUDO get there?', o: ['Zoom has KUDO built in', 'A KUDO bot joins the Zoom meeting', 'The client must move to the KUDO platform', 'It cannot'], a: 1, why: 'On Zoom, Google Meet and Webex, a KUDO bot joins the meeting.' },
      { obj: 2, q: 'An audience in a conference room listens to the translation. On what?', o: ['A headset rented from KUDO', 'Their own phones, through the Mobile Link', 'The room speakers only', 'A KUDO tablet on each seat'], a: 1, why: 'Onsite, people listen on their own phones through the Mobile Link.' },
      { obj: 3, q: 'Who can run the technical side of an event for a client?', o: ['Only KUDO engineers', 'The client\'s own trained Operator, or one assigned by KUDO\'s Meeting Services team', 'The interpreters', 'Nobody: it runs itself'], a: 1, why: 'Either the client\'s own Operator, or a white-glove Operator from Meeting Services.' },
      { obj: 4, q: 'A contact asks you what KUDO would cost for their event next month. What do you do?', o: ['Give a rough figure from memory', 'Pass it to the client-facing team with their name and the event', 'Tell them to check the website', 'Ignore it: not your job'], a: 1, why: 'Prices, setups, dates and promises go to the client-facing team.' },
    ],
  },
  {
    key: 'concepts', title: 'Getting to know you', scenario: null, track: 'core', depth: 'know', minutes: 15, delivery: 'both', extra: true, noLesson: true,
    summary: 'Fifteen short situations about meetings, interpretation, AI, audio and clients, with no KUDO product questions. It shows what you already know, so your first month skips what you have.',
    objectives: CONCEPT_AREAS.map((a) => `Concepts: ${a.label.toLowerCase()}.`),
    sections: [],
    learn: [], practice: [], escalate: [],
    quiz: [
      { obj: 0, area: 'meetings', q: 'In an online meeting, who can usually admit people waiting in the lobby?', o: ['Any attendee', 'The host (or a co-host)', 'Only the person who sent the invitation email', 'Nobody: the lobby opens by itself'], a: 1, why: 'Hosts and co-hosts manage the lobby.' },
      { obj: 0, area: 'meetings', q: 'What is the main difference between a webinar and a meeting?', o: ['A webinar cannot have video', 'In a webinar a few present and most only watch; in a meeting everyone can take part', 'A meeting is always recorded', 'There is none'], a: 1, why: 'Webinars are one-to-many; meetings are many-to-many.' },
      { obj: 0, area: 'meetings', q: 'Someone shares their screen but attendees see a black window. A common first check?', o: ['Restart the internet router', 'The sharing permission of the computer or browser', 'Change the meeting title', 'Ask everyone to leave and rejoin'], a: 1, why: 'Screen sharing often needs a permission on the computer (on a Mac, Screen Recording).' },
      { obj: 1, area: 'interpretation', q: 'What is simultaneous interpretation?', o: ['The speaker pauses and the interpreter speaks after', 'The interpreter speaks while the speaker is still speaking', 'A written translation of the slides', 'Subtitles generated after the event'], a: 1, why: 'Simultaneous: at the same time. Consecutive: after the speaker pauses.' },
      { obj: 1, area: 'interpretation', q: 'Why do interpreters ask for the slides and documents before an event?', o: ['To check the speaker\'s spelling', 'To prepare the terms and names so the interpretation is accurate', 'It is a legal requirement', 'To translate the slides'], a: 1, why: 'Preparation materials are how interpreters get the terms right.' },
      { obj: 1, area: 'interpretation', q: 'An event has a long agenda in several languages. Why do interpreters usually work in pairs?', o: ['To save money', 'Simultaneous interpretation is tiring: they take turns to keep quality up', 'One speaks, one types', 'For security'], a: 1, why: 'Taking turns keeps the quality up over a long event.' },
      { obj: 2, area: 'ai', q: 'Live AI speech translation goes through a few steps. Which order is right?', o: ['Translate, then recognize speech, then speak', 'Recognize the speech, translate the text, then speak or caption it', 'Speak, then recognize', 'Caption, then record'], a: 1, why: 'Speech recognition, then translation, then a voice or captions.' },
      { obj: 2, area: 'ai', q: 'Why give an AI translator a list of the company\'s product names before an event?', o: ['It is not useful', 'So it recognizes and keeps those names right', 'To make it faster', 'To translate the slides'], a: 1, why: 'Names and terms the AI does not know are where it goes wrong.' },
      { obj: 2, area: 'ai', q: 'In live translation, what is latency?', o: ['The number of languages', 'The delay between the speaker and the translation', 'The sound volume', 'The price per minute'], a: 1, why: 'Latency is the delay. Captions are usually faster than a voice.' },
      { obj: 3, area: 'audio', q: 'Two laptops in the same room both have their microphone and speakers on in the same call. What happens?', o: ['Better sound', 'Echo or feedback', 'Nothing', 'The call ends'], a: 1, why: 'Two open microphones near the same speakers loop the sound back: echo.' },
      { obj: 3, area: 'audio', q: 'Hundreds of people in one room stream audio on their phones over the venue Wi-Fi. What matters most?', o: ['The phone brand', 'The Wi-Fi capacity for that many people at once', 'The size of the room', 'The battery of the presenter\'s laptop'], a: 1, why: 'Every listener streams at the same time: the wireless capacity is the limit.' },
      { obj: 3, area: 'audio', q: 'A client\'s IT team blocks an app. What do they usually need from you?', o: ['A promise that it is safe', 'The exact domains and ports to allow', 'The meeting password', 'Nothing'], a: 1, why: 'IT teams allow traffic by domain and port.' },
      { obj: 4, area: 'formats', q: 'What is a hybrid event?', o: ['An event with two languages', 'Some people in the room, others online, in the same meeting', 'A recorded event', 'An event with two hosts'], a: 1, why: 'Hybrid: the room and online, together.' },
      { obj: 4, area: 'formats', q: 'A client wants 20,000 people to watch a keynote on their own website. What kind of event is it?', o: ['A small meeting', 'A one-to-many broadcast', 'A hybrid workshop', 'A one-to-one call'], a: 1, why: 'Thousands watching one stage: a broadcast.' },
      { obj: 5, area: 'client', q: 'A client says "we need translation for our event". What do you ask first?', o: ['Their budget', 'What the event is: who speaks, who listens, where, and in which languages', 'Their favorite meeting tool', 'Whether they have used AI before'], a: 1, why: 'The event decides the solution: who speaks, who listens, where, which languages.' },
    ],
  },
  {
    key: 'field', title: 'From the field: what clients run into', scenario: null, track: 'core', depth: 'know', minutes: 30, delivery: 'both', extra: true,
    summary: 'For Engineering and Product: what the client-facing team promises, the problems that come up most with clients, and how a release reaches them.',
    objectives: ['Say what the client-facing team promises on each kind of event.', 'Recognize the problems clients run into most, and their usual cause.', 'Know how a release reaches the client-facing team and the trainees.'],
    sections: [
      { title: 'What the field promises', points: [
        'One speaker to many listeners: AI Speech & Captions. Everyone talks and speed matters: AI Captions Only. Nuance and people: Human Interpretation.',
        'Inside Teams through the KUDO app; on Zoom, Google Meet and Webex through the KUDO bot; onsite on the Mobile Link; hybrid with the Audio Manager; broadcast through RTMP or HLS.',
        'The bot joins 1 minute before an AI meeting and 15 minutes before a Human Interpretation meeting.',
      ] },
      { title: 'What clients run into most', points: [
        'Zoom: the bot is blocked by "Only authenticated users can join", the waiting room (the host must admit it), recording permissions, or end-to-end encryption.',
        'Teams: the app is not yet approved in the Teams admin center. Approval can take 24 hours or more, so the IT guide goes out on the first call.',
        'Onsite: the venue Wi-Fi. The limit is airtime per access point, not internet speed.',
        'Widget: the player and the Widget are two audio sources, so attendees hear both unless the player is muted.',
        'YouTube: reusing a stream key for a second language interrupts the live stream.',
        'Networks: UDP blocked means media falls back to TCP 443 at lower quality; proxies that need authentication are not supported.',
      ] },
      { title: 'How a release reaches the field', points: [
        'Each KUDO release note is imported in the Academy: trainees read it on KUDO News, and the Academy drafts what it changes in the lessons and questions.',
        'Clear release notes, one change per line, with the screen names as they appear, make the lessons right the same day.',
        'The questions trainees miss most, and what clients ask in recorded sessions, show where the product or its wording confuses people.',
      ] },
    ],
    learn: [], practice: ['Pick one problem above and say what in the product could prevent it.'],
    escalate: ['Field issues and client reports: Technical Support.'],
    quiz: [
      { obj: 1, q: 'The KUDO bot cannot join a client\'s Zoom meeting. Which setting is a usual cause?', o: ['The meeting has a long title', '"Only authenticated users can join" is on', 'The host uses Zoom on a Mac', 'The meeting has more than 100 attendees'], a: 1, why: 'The bot joins as a guest: authentication-only meetings keep it out.' },
      { obj: 1, q: 'Why does the client-facing team send the Teams IT guide on the very first call?', o: ['It is a contract requirement', 'The app approval in the Teams admin center can take 24 hours or more', 'To sell more licenses', 'Teams asks for it'], a: 1, why: 'IT approval is the usual delay: starting it early keeps the event on time.' },
      { obj: 1, q: 'Attendees on a client\'s event page hear the speaker twice, in two languages. Likely cause?', o: ['The interpreter is too loud', 'The player is not muted next to the Widget', 'The bot joined twice', 'The glossary is wrong'], a: 1, why: 'The player and the Widget are two audio sources: mute the player.' },
      { obj: 2, q: 'How does a new release reach the trainees in the Academy?', o: ['It does not', 'Its release note is imported: trainees read it on KUDO News and the lessons are updated', 'By email only', 'At the next yearly assessment'], a: 1, why: 'Imported release notes feed KUDO News and draft the lesson updates.' },
    ],
  },
];
export const EXTRA_BY_KEY = Object.fromEntries(EXTRA_MODULES.map((m) => [m.key, m]));
