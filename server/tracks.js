// Tracks: who takes what in the Academy.
//  - client: the client-facing team, the full 12-week Program (newcomers start with Month 0, onboarding).
//  - every other track is self-serve: KUDO essentials, then a few existing courses at Know depth (Learn and Prove it
//    only), one course a week, approved automatically. No 1:1s, no reviews: nothing lands on the KUDO Trainer's Today.
// The three courses below are not part of the client-facing Program (they are not in MODULES): essentials (everyone,
// and newcomers in Month 0), concepts (the newcomer's starting check, generic, no KUDO product facts) and field (the
// Engineering / Product lens), security (Infosec, from the Security, Privacy and Compliance article and the KUDO AI
// technical specification, May 2026) and clientsession (the client-facing playbook for onboarding, test and pilot calls).
// Every KUDO fact in them comes from the existing courses or those sources.

export const TRACKS = {
  client: { label: 'Client-facing', short: 'Client-facing', courses: null, about: 'The full 12-week Program.' },
  marketing: { label: 'Marketing', short: 'Marketing', courses: ['essentials', 'platform', 'ai', 'hi'], about: 'KUDO essentials, then the platform and the two ways KUDO delivers languages.', pending: 'Positioning and claims guidelines' },
  finance: { label: 'Finance and accounting', short: 'Finance', courses: ['essentials', 'platform', 'hi'], about: 'KUDO essentials, then the platform and human interpretation (Marketplace, booking, cancellation terms).', pending: 'Pricing models and how usage becomes an invoice' },
  infosec: { label: 'Infosec and IT', short: 'Infosec', courses: ['essentials', 'security', 'platform', 'teams'], about: 'KUDO essentials, security, privacy and compliance, then the platform, with what a client network must allow, and the Teams IT setup.' },
  engineering: { label: 'Engineering and Product', short: 'Engineering', courses: ['essentials', 'field', 'platform', 'ai', 'zoom', 'teams', 'security'], about: 'KUDO essentials, what happens in the field, then the platform, AI Translation and the two main integrations.' },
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
        'It does it in two ways: people or AI. With Human Interpretation, professional interpreters carry each language. With AI Translation, KUDO itself turns each speaker into translated speech, captions and transcripts, live.',
        'The client picks the way when the meeting is created, by the event: people and nuance, or speed and scale.',
        'KUDO\'s promise is any language, on any platform: one solution across the tools a client already uses (Microsoft Teams, Zoom, Google Meet, Webex, ON24), set up once in KUDO. Clients keep their tools; KUDO comes to them. Behind Human Interpretation is a network of 12,000 professional interpreters.',
      ] },
      { title: 'The two AI types', points: [
        'Most clients (about 90%) choose Audio + Captions: attendees hear a translated voice and read captions. It fits a speaker talking to many listeners, such as a keynote, a webinar or a town hall.',
        'Captions-Only drops the voice to be faster: the right choice when everyone talks and speed matters more than hearing a voice.',
        'The Glossary briefs the AI on the client\'s terms: company, product and presenter names at the very least.',
      ] },
      { title: 'Where KUDO runs', points: [
        'On its own meeting platform, in the browser.',
        'Inside the tools clients already use: Microsoft Teams (the KUDO app), Zoom, Google Meet and Webex (a KUDO bot joins the meeting).',
        'Onsite: a room listens on their own phones through the Mobile Link. Hybrid: the room and people online get the same meeting, with the Audio Manager.',
        'Broadcast: each language streamed to YouTube or Facebook (RTMP), or to the client\'s own web page (HLS). And Meet Now, the instant meeting in the KUDO Live mobile app.',
      ] },
      { title: 'Who is who', points: [
        'The Client account creates meetings. A Host runs the meeting on the day. Participants speak. Interpreters work on their language channel.',
        'An Operator runs the technical side for the client: either the client\'s own trained person, or one assigned by KUDO\'s Meeting Services team as a white-glove service.',
        'Attendees who only follow use the Mobile Link on their phone (WebLink is the product name for it) or the Viewer Only link in a browser.',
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
      { obj: 1, q: 'A client wants professional interpreters on dedicated language channels. Which way is it?', o: ['Audio + Captions', 'Captions-Only', 'Human Interpretation', 'Meet Now'], a: 2, why: 'Human Interpretation: professional interpreters on language channels.' },
      { obj: 1, q: 'A CEO speaks to 3,000 employees in a town hall and wants a translated voice. Which AI type?', o: ['Captions-Only', 'Audio + Captions', 'Neither: AI can\'t do town halls', 'Human Interpretation only'], a: 1, why: 'One speaker, many listeners, with a voice: Audio + Captions.' },
      { obj: 1, q: 'A fast discussion where everyone talks and speed matters more than a voice. Which AI type?', o: ['Captions-Only', 'Audio + Captions', 'RTMP', 'The Glossary'], a: 0, why: 'Captions-Only: lower latency, captions and transcripts, no AI speech.' },
      { obj: 2, q: 'A client wants KUDO inside their Zoom meetings. How does KUDO get there?', o: ['Zoom has KUDO built in', 'A KUDO bot joins the Zoom meeting', 'The client must move to the KUDO platform', 'It can\'t'], a: 1, why: 'On Zoom, Google Meet and Webex, a KUDO bot joins the meeting.' },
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
      { obj: 0, area: 'meetings', q: 'What is the main difference between a webinar and a meeting?', o: ['A webinar can\'t have video', 'In a webinar a few present and most only watch; in a meeting everyone can take part', 'A meeting is always recorded', 'There is none'], a: 1, why: 'Webinars are one-to-many; meetings are many-to-many.' },
      { obj: 0, area: 'meetings', q: 'Someone shares their screen but attendees see a black window. A common first check?', o: ['Restart the internet router', 'The sharing permission of the computer or browser', 'Change the meeting title', 'Ask everyone to leave and rejoin'], a: 1, why: 'Screen sharing often needs a permission on the computer (on a Mac, Screen Recording).' },
      { obj: 1, area: 'interpretation', q: 'What is simultaneous interpretation?', o: ['The speaker pauses and the interpreter speaks after', 'The interpreter speaks while the speaker is still speaking', 'A written translation of the slides', 'Subtitles generated after the event'], a: 1, why: 'Simultaneous: at the same time. Consecutive: after the speaker pauses.' },
      { obj: 1, area: 'interpretation', q: 'Why do interpreters ask for the slides and documents before an event?', o: ['To check the speaker\'s spelling', 'To prepare the terms and names so the interpretation is accurate', 'It\'s a legal requirement', 'To translate the slides'], a: 1, why: 'Preparation materials are how interpreters get the terms right.' },
      { obj: 1, area: 'interpretation', q: 'An event has a long agenda in several languages. Why do interpreters usually work in pairs?', o: ['To save money', 'Simultaneous interpretation is tiring: they take turns to keep quality up', 'One speaks, one types', 'For security'], a: 1, why: 'Taking turns keeps the quality up over a long event.' },
      { obj: 2, area: 'ai', q: 'Live AI speech translation goes through a few steps. Which order is right?', o: ['Translate, then recognize speech, then speak', 'Recognize the speech, translate the text, then speak or caption it', 'Speak, then recognize', 'Caption, then record'], a: 1, why: 'Speech recognition, then translation, then a voice or captions.' },
      { obj: 2, area: 'ai', q: 'Why give an AI translator a list of the company\'s product names before an event?', o: ['It isn\'t useful', 'So it recognizes and keeps those names right', 'To make it faster', 'To translate the slides'], a: 1, why: 'Names and terms the AI doesn\'t know are where it goes wrong.' },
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
        'One speaker to many listeners: Audio + Captions. Everyone talks and speed matters: Captions-Only. Nuance and people: Human Interpretation.',
        'Inside Teams through the KUDO app; on Zoom, Google Meet and Webex through the KUDO bot; onsite on the Mobile Link; hybrid with the Audio Manager; broadcast through RTMP or HLS.',
        'The bot joins 1 minute before an AI meeting and 15 minutes before a Human Interpretation meeting.',
      ] },
      { title: 'What clients run into most', points: [
        'Zoom: "Only authenticated users can join" keeps the bot out, the waiting room holds it until the host admits it, and recording permissions or end-to-end encryption can stop it too.',
        'Teams: the app isn\'t yet approved in the Teams admin center. Approval can take 24 hours or more, so the IT guide goes out on the first call.',
        'Onsite: the venue Wi-Fi. The limit is airtime per access point, not internet speed.',
        'Widget: the player and the Widget are two audio sources, so attendees hear both unless the player is muted.',
        'YouTube: reusing a stream key for a second language interrupts the live stream.',
        'Networks: UDP blocked means media falls back to TCP 443 at lower quality; proxies that need authentication aren\'t supported.',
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
      { obj: 1, q: 'The KUDO bot can\'t join a client\'s Zoom meeting. Which setting is a usual cause?', o: ['The meeting has a long title', '"Only authenticated users can join" is on', 'The host uses Zoom on a Mac', 'The meeting has more than 100 attendees'], a: 1, why: 'The bot joins as a guest: authentication-only meetings keep it out.' },
      { obj: 1, q: 'Why does the client-facing team send the Teams IT guide on the very first call?', o: ['It\'s a contract requirement', 'The app approval in the Teams admin center can take 24 hours or more', 'To sell more licenses', 'Teams asks for it'], a: 1, why: 'IT approval is the usual delay: starting it early keeps the event on time.' },
      { obj: 1, q: 'Attendees on a client\'s event page hear the speaker twice, in two languages. Likely cause?', o: ['The interpreter is too loud', 'The player isn\'t muted next to the Widget', 'The bot joined twice', 'The glossary is wrong'], a: 1, why: 'The player and the Widget are two audio sources: mute the player.' },
      { obj: 2, q: 'How does a new release reach the trainees in the Academy?', o: ['It doesn\'t', 'Its release note is imported: trainees read it on KUDO News and the lessons are updated', 'By email only', 'At the next yearly assessment'], a: 1, why: 'Imported release notes feed KUDO News and draft the lesson updates.' },
    ],
  },
  {
    key: 'security', title: 'Security, privacy and compliance', scenario: null, track: 'core', depth: 'know', minutes: 40, delivery: 'both', extra: true,
    summary: 'What an enterprise IT, security or procurement team asks before KUDO joins their meetings: certifications, GDPR, encryption, recordings, the AI and client data, regions, SSO and the Managed Private Cloud.',
    objectives: ['Name KUDO\'s certifications and its GDPR role.', 'Explain how meeting data is encrypted, who can reach recordings and how long they\'re kept.', 'Answer "Do you train your AI on our meetings?" correctly.', 'Explain regions, SSO and the Managed Private Cloud, and when to hand over.'],
    sections: [
      { title: 'Certifications and GDPR', points: [
        'ISO/IEC 27001:2022 for the whole platform, KUDO AI and Marketplace included, and SOC 2 Type 2 continuously since 2021: the controls are independently audited, not just written down.',
        'Under the GDPR, KUDO is the data processor and the client (the organization hosting the meeting) is the data controller.',
        'Regional hosting in the USA, Canada, the EU and Asia; cross-border transfers under Standard Contractual Clauses where required. Requests from data subjects go to privacy@kudo.ai.',
        'KUDO runs on AWS with tenant isolation. The KUDO regions aren\'t connected to each other: data stays in its region unless explicitly configured. EU-only processing can be set up when the infrastructure and AI providers support it: it\'s agreed during deployment planning.',
      ] },
      { title: 'Encryption and recordings', points: [
        'In transit: TLS on TCP 443 for signaling, DTLS-SRTP for audio and video. At rest: recordings and transcriptions encrypted with AES-128 and AES-256.',
        'End-to-end encryption with the client\'s own key is available on the KUDO Managed Private Cloud only.',
        'Only the Client role downloads recordings and transcriptions; hosts, speakers and participants can\'t. Recordings are deleted automatically after 30 days.',
        'KUDO staff don\'t access meeting content, except for technical support with the client\'s authorization.',
      ] },
      { title: 'The AI and client data', points: [
        'KUDO doesn\'t use client audio, transcripts or translations to train or improve AI models. They\'re processed to deliver the translation, ephemerally by default, and not kept unless the client configures it (recordings, for example).',
        'KUDO AI combines its own segmentation layer with third-party models: speech recognition (Microsoft Azure, Speechmatics), machine translation (DeepL, Microsoft Azure) and AI voices (Google Cloud, Microsoft Azure). A language model (Azure) is used only for optional summaries, never for the translation itself.',
        'Sub-processors use the data only to process it and don\'t store it. KUDO doesn\'t share personal data with third parties.',
      ] },
      { title: 'Access: roles, SSO and the Managed Private Cloud', points: [
        'Each role has its own link and rights: Client (full account access), Host (runs assigned meetings), Speaker and Interpreter (microphone and camera in a session), Participant and Viewer (listen and read). Host, interpreter and client links are never shared publicly.',
        'SSO with any SAML 2.0 identity provider (Okta, Azure AD, OneLogin, ADFS…), for the roles that sign in with an email and password. Viewers and WebLink viewers don\'t sign in, so SSO doesn\'t apply to them.',
        'SSO takes 1 to 2 weeks once the client sends its identity provider details, an SSO admin contact and the list of users. KUDO tests each identity provider, and each KUDO region needs its own configuration; a new identity provider means a new setup.',
        'KUDO Managed Private Cloud (KMPC): dedicated infrastructure, 24/7 monitoring, IP whitelisting, custom SSL certificates and client-controlled encryption keys, in the USA, Canada, Europe or Asia. Usually deployed in under two weeks; for governments and the strictest requirements.',
        'Monitoring, tested incident response aligned with ISO 27001, regular penetration tests and prompt patching. Changes to KUDO\'s IP ranges are announced at least three weeks ahead.',
      ] },
    ],
    learn: [],
    practice: ['A procurement team asks three questions: are you certified, do you train AI on our meetings, and who can download recordings? Answer each in one sentence.'],
    escalate: ['Security questionnaires, contract terms (DPA), SSO setup, EU-only processing and the Managed Private Cloud: Technical Support and the account team, with the client\'s IT or security contact.', 'Requests from data subjects: privacy@kudo.ai.'],
    quiz: [
      { q: 'A procurement team asks which security certifications KUDO holds. What do you say?', o: ['ISO/IEC 27001:2022 and SOC 2 Type 2', 'PCI DSS only', 'None: KUDO relies on AWS certifications', 'HIPAA certification'], a: 0, why: 'ISO/IEC 27001:2022 for the whole platform and SOC 2 Type 2 continuously since 2021.' },
      { q: 'Under the GDPR, what is KUDO\'s role?', o: ['Data controller', 'Data processor: the client is the controller', 'Joint controller with Microsoft', 'Neither: GDPR doesn\'t apply to meetings'], a: 1, why: 'The organization hosting the meeting decides the purpose: it\'s the controller. KUDO processes the data for it.' },
      { q: 'A client asks: "Will you train your AI on our board meetings?"', o: ['Yes, to improve quality for them', 'Only when captions are on', 'No: client data is never used to train or improve AI models', 'Only with an opt-out'], a: 2, why: 'Client audio, transcripts and translations are processed to deliver the service only.' },
      { q: 'Who can download a meeting\'s recordings and transcriptions?', o: ['Any participant', 'The Host', 'The Client role only', 'Every interpreter'], a: 2, why: 'Only the Client role (the account holder) downloads them.' },
      { q: 'Can KUDO staff listen to a client\'s meeting?', o: ['No, except for technical support with the client\'s authorization', 'Yes, to check translation quality', 'Only the Language Services team', 'Only when the meeting is recorded'], a: 0, why: 'KUDO staff don\'t access meeting content, except for technical support with the client\'s authorization.' },
      { q: 'A government client needs end-to-end encryption with its own key. What fits?', o: ['Any KUDO account, by default', 'The KUDO Managed Private Cloud', 'A VPN for every attendee', 'Captions-Only'], a: 1, why: 'E2EE with the client\'s own key comes with the Managed Private Cloud.' },
      { q: 'A client wants SSO for the thousands of viewers of a public webinar. What do you say?', o: ['Yes, any role can use SSO', 'SSO covers the roles that sign in; viewers join without signing in, so SSO doesn\'t apply to them', 'SSO only works with Okta', 'Viewers must create KUDO accounts first'], a: 1, why: 'Viewer and WebLink viewer roles are built for access without credentials. Requiring SSO for them is a Technical Support conversation.' },
      { q: 'How long does an SSO setup usually take?', o: ['The same day', '1 to 2 weeks after KUDO receives the identity provider details and user list', 'Three months', 'It\'s self-service in the client account'], a: 1, why: 'KUDO tests and maps each identity provider: 1 to 2 weeks, depending on the client\'s IT.' },
      { q: 'A client on the EU servers asks whether their data leaves the EU.', o: ['Yes, every meeting goes through the US', 'The regions are separate: data stays in its region unless explicitly configured', 'Only recordings leave the EU', 'It depends on the browser'], a: 1, why: 'KUDO regions aren\'t connected to each other.' },
      { q: 'What is the language model (LLM) used for in KUDO AI?', o: ['The live translation', 'Optional meeting summaries only, never the translation', 'Speech recognition', 'The AI voices'], a: 1, why: 'The translation chain is speech recognition, machine translation and AI voices; the LLM only writes optional summaries.' },
    ],
  },
  {
    key: 'clientsession', title: 'Running a client session: onboarding, test and pilot calls', scenario: null, track: 'core', depth: 'know', minutes: 35, delivery: 'both', extra: true,
    summary: 'How the client-facing team runs onboarding, test and pilot calls as outcomes for the client, not product tours: the intel sheet, discovery, the run of show, the demo loop, the controlled live test, concerns, and a close with a real next step.',
    objectives: ['Prepare a session with the intel sheet and a one-sentence objective.', 'Ask the discovery questions that decide the demo, starting with one-way or back and forth.', 'Run the demo loop and a controlled live test.', 'Handle an AI concern in the right order and close with a next step that has a what, a who, a when and a success measure.'],
    sections: [
      { title: 'Before: the intel sheet and the objective', points: [
        'Nothing is scheduled until the intel sheet is shared between the Relationship Manager and the Solutions Engineer: what the client does, which languages in which direction, which platform (Teams, Zoom, Webex, KUDO), how many meetings, the people and who decides. A blank field becomes the first question of the call.',
        'The field that decides everything: are the meetings interactive (workshops, negotiations, Q&A) or one-way (presentations, training, webinars)?',
        'The one-sentence test: "By the end of this hour, the client will be able to ___, which matters to them because ___." If you can\'t finish it, the session isn\'t ready.',
        'If the decision-maker can\'t attend, say so and plan for it: a recording of the key part and a dated session with them.',
        'Two people, two jobs agreed before the call: the Relationship Manager owns the room, the commercial threads and the close; the Solutions Engineer drives the product and owns the technical answers.',
      ] },
      { title: 'The run of show (60 minutes)', points: [
        '0 to 5: open and level the room: welcome and roles, a bridge from last time, KUDO in one sentence, each attendee says what would make the hour useful, objectives, agenda and end time, and "please interrupt".',
        '5 to 12: discovery, before any screen share. Six questions: a typical meeting where language bites; one direction or back and forth; how they handle it today; what that costs; what changes in six months if this works; what they need to see to call the hour worth it.',
        '15 to 35: hands-on in their scenario, with their languages, meeting type and terms. 35 to 45: their turn to speak and test. 45 to 52: administration (scheduling, data residency, recording, glossary, fallbacks), only now and only what applies. 52 to 60: the close.',
        'Prove value before explaining administration. If twenty minutes pass without a moment of value for the client, change course. A 30-minute session keeps the same shape: drop demo breadth, never the open or the close.',
      ] },
      { title: 'The demo loop and the live test', points: [
        'Never more than two minutes of uninterrupted presenting: show, pause, ask, validate, move on. Every feature opens a business question ("Which language pairs hurt most today?"). The client should talk at least 30% of the time.',
        'Benefit before feature: "Your data stays in the EU, and here is where you set that", not "you can choose your server region here".',
        'Name the known friction first: a few seconds of delay, text before voice, the headset requirement. Said early and honestly, it buys credibility.',
        'Run the live test under control: set the rules (complete sentences, one person at a time, headset on, expect a short delay), start with one speaker and one language, ask each person what they understood, then add a second speaker. When something breaks (audio leaking, no headset), stop, fix it and restart.',
      ] },
      { title: 'Concerns and the close', points: [
        'Explore before you justify: acknowledge, ask how often it happens, then explain only as far as needed. Never contradict first: "show me what you are seeing".',
        'An AI concern follows a ladder: optimize the AI first (glossary, captions, speaking discipline, audio), then match the mode to the meeting (captions only for interactive sessions, translated voice for one-way), and only then offer human interpretation for the high-stakes calls, as a recommended upgrade, not a retreat.',
        'Size the buying signal: how many people, engagements and costs today. Without a number there is no business case.',
        'Close in the last eight minutes: recap in three sentences, check the objective out loud, list open concerns with an owner and a date, recommend, and book the next meeting before anyone leaves. A next step has four parts: what, who, when, and how we will know it worked.',
        'After: a follow-up pack within 24 hours that someone absent can read, written technical answers within 48 hours, the session logged, and a 15-minute internal debrief.',
      ] },
    ],
    learn: [],
    practice: ['Write the one-sentence objective and the six discovery questions for your next client session.'],
    escalate: ['Commercial questions (price, scope, contract, pilot): the Relationship Manager. Technical depth: the Solutions Engineer or Technical Support.'],
    quiz: [
      { q: 'Which discovery question decides the whole session?', o: ['Which browser they use', 'Whether their meetings are one direction or back and forth', 'How many attendees joined today', 'Which glossary they want'], a: 1, why: 'Interactive and one-way meetings need different demos, recommendations and latency expectations.' },
      { q: 'When does administration (scheduling, data residency, recording, glossary) come in a 60-minute session?', o: ['First, to set the scene', 'After the client has experienced the value, around minute 45', 'Never', 'Only by email'], a: 1, why: 'Prove value before explaining administration: it reassures once value is established.' },
      { q: 'What is the longest you present without stopping?', o: ['Two minutes', 'Ten minutes', 'Until the feature list is done', 'Half the session'], a: 0, why: 'Show, pause, ask, validate, move on: never more than two minutes alone.' },
      { q: 'A client says the AI mistranslated a term. What comes first?', o: ['Offer human interpreters straight away', 'Optimize the AI: add the term to the glossary, check audio and speaking discipline', 'Say it shouldn\'t happen', 'Move on to the next feature'], a: 1, why: 'Optimize the AI, then match the mode to the meeting, and only then offer human interpretation for high-stakes calls.' },
      { q: 'Which of these is a real next step?', o: ['"I\'ll reach back out in a couple of days"', '"Let us know your thoughts"', '"A two-week pilot on your Dutch workshops, four users, starting the 6th; success is three workshops without a local consultant"', '"This could be piloted with anyone"'], a: 2, why: 'A next step has a what, a who, a when and a success measure.' },
      { q: 'During the live test, an attendee on laptop speakers leaks audio into the translation. What do you do?', o: ['Keep going and apologize later', 'Stop, name the problem, fix it (headset or mute), then restart the exercise', 'Switch to human interpretation', 'End the session'], a: 1, why: 'Continuing through a broken setup turns every impression into a broken product.' },
      { q: 'How do you start the live test?', o: ['Everyone talks at once to show scale', 'One speaker, one language, one success, then add a second speaker', 'Free conversation from the start', 'With music to test the audio'], a: 1, why: 'Set the rules, prove one controlled case, then widen.' },
      { q: 'The decision-maker can\'t attend. What do you do?', o: ['Run the session and hope the notes reach them', 'Say it in the opening, record the key part and book a dated session with them', 'Cancel without notice', 'Ask the client to explain it to them'], a: 1, why: 'Never run and hope: name the absence and plan the decision-maker path.' },
      { q: 'What should the client be able to say at the end of a successful session?', o: ['How many features KUDO has', 'What they will do next and why it\'s worth doing', 'The name of every setting', 'Nothing: the follow-up email covers it'], a: 1, why: 'A client-success session ends when the client can say what they will do next and why.' },
      { q: 'When do the written technical answers go out after the call?', o: ['Within 48 hours', 'Within a month', 'Only if asked twice', 'Never: verbal answers are enough'], a: 0, why: 'The follow-up pack within 24 hours, the technical answers in writing within 48 hours.' },
    ],
  },
];
export const EXTRA_BY_KEY = Object.fromEntries(EXTRA_MODULES.map((m) => [m.key, m]));
