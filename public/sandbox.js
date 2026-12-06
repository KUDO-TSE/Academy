// Sandbox: a replica of the KUDO screens a scenario needs, rebuilt from an expert's screen recording.
// The trainee does the task here instead of in a test account. Everything they do is recorded (clicks, fields,
// screens, time, detours, hints) and the run is scored: outcome first, then path, then time.
// Twelve exercises (see SCENARIOS); scenarios with a brief start with a client call. Test data only.
import { h, api, toast, svg, metaRow, mark } from './ui.js';
import { kudogConfirm } from './kudog.js';
import { kudogNote } from './assess-ui.js';
// Line icons (stroke) in the style of the KUDO screens.
const I = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', ban: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>', swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>', up: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/>', dots: '<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  lang: '<path d="M4 6h9M8.5 4v2M6 6c.5 3 2.5 5.5 5 7M11 6c-.6 3.4-3 6.4-6 8M13 20l4-9 4 9M14.5 17h5"/>', play: '<path d="M8 5l11 7-11 7z"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>', restart: '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 5a3.5 3.5 0 010 7M18 14c2 .6 3.5 2.4 3.5 6"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  doc: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>', plus: '<path d="M12 5v14M5 12h14"/>', speaker: '<path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 010 6"/>', cc: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 10a2 2 0 100 4M17 10a2 2 0 100 4"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.3-1.5 2.5M12 17v.01"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', warn: '<path d="M12 4l9 16H3zM12 10v4M12 17v.01"/>',
};
const ic = (n, size = 16) => svg(`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`);


const SPEAKER = ['Arabic', 'Basque', 'Bulgarian', 'Cantonese', 'Catalan', 'Chinese', 'Dutch', 'English', 'Estonian', 'Filipino', 'Finnish', 'French', 'Galician', 'Georgian', 'German', 'Italian', 'Japanese', 'Korean', 'Portuguese', 'Russian', 'Spanish'];
const TRANSLATION = ['Afrikaans', 'Arabic', 'Bulgarian', 'Dutch', 'English (UK)', 'English (US)', 'Estonian', 'Filipino', 'Finnish', 'French (Canada)', 'French (France)', 'Galician', 'Georgian', 'German', 'Italian', 'Japanese', 'Korean', 'Portuguese (Brazil)', 'Portuguese (Portugal)', 'Russian', 'Spanish (Mexico)', 'Spanish (Spain)'];
const SIGN = ['American Sign Language', 'British Sign Language', 'French Sign Language', 'International Sign', 'German Sign Language'];
const HOST = 'host@client-demo.com';
const NAME = 'Quarterly Partner Update';
const fr = (l) => /^French/.test(l), de = (l) => l === 'German', es = (l) => /^Spanish/.test(l);

// ---- The client call: how a confident discovery goes. Four stages, in order: 1 the event (who, where, which
// platform), 2 the languages and how people follow, 3 the technical set-up and access, 4 timing and wrap-up.
// A key question asked after a later stage's question is out of order: the client loses some confidence.
// Each scenario also gets more questions that do not change the set-up, some repeating what the client already said.
const STAGE = { plat: 1, aud: 1, vid: 1, type: 1, lang: 2, ai: 2, follow: 2, talk: 2, stay: 2, per: 2, keys: 3, acct: 3, site: 3, av: 3, it: 3, sec: 3, admin: 3, region: 3, day: 3, when: 4, len: 4, time: 4, rec: 4, end: 4, test: 4 };
export const STAGE_NAME = { 1: 'the event: who, where, which platform', 2: 'the languages and how people follow', 3: 'the technical set-up and access', 4: 'timing and wrap-up' };
const SAID = 'The client already told you in the first message: asking again shows you were not listening.';
const EXTRA = {
  'rtmp-1': [
    { id: 'x-plat', q: 'Which platform is the event on?', a: 'As I said, our YouTube channel.', why: SAID },
    { id: 'x-chat', q: 'Should viewers be able to chat in their language?', a: 'YouTube chat is fine as it is.', why: 'The chat stays on YouTube: it does not change the set-up.' },
    { id: 'x-promo', q: 'Do you want us to promote the stream on social media?', a: 'Our social team does that.', why: 'Promotion is not part of the set-up.' },
  ],
  'hls-1': [
    { id: 'x-when', q: 'Is the event today?', a: 'Yes, as I said, today.', why: SAID },
    { id: 'x-print', q: 'Should we translate the printed agenda too?', a: 'No, just the event.', why: 'Documents are not part of a live set-up.' },
    { id: 'x-app', q: 'Do viewers need to download an app?', a: 'We would rather they did not.', why: 'They watch on the event page: no app either way, so it does not decide anything.' },
  ],
  'widget-1': [
    { id: 'x-page', q: 'Is the video on your own event page?', a: 'Yes, as I said, our own event page.', why: SAID },
    { id: 'x-slides', q: 'Should we translate the slides as well?', a: 'No, the speakers are enough.', why: 'Slides are not part of the widget set-up.' },
    { id: 'x-welcome', q: 'Do you want a KUDO welcome screen before Day 2 starts?', a: 'Our page has its own.', why: 'It does not change what you build.' },
  ],
  'teams-1': [
    { id: 'x-plat', q: 'Is the meeting on Teams?', a: 'Yes, as I said, a scheduled Teams meeting.', why: SAID },
    { id: 'x-chat', q: 'Should we translate the Teams chat?', a: 'No need.', why: 'The chat is not part of the set-up.' },
    { id: 'x-survey', q: 'Would you like a satisfaction survey after the meeting?', a: 'We have our own.', why: 'It does not change what you build.' },
  ],
  'meet-1': [
    { id: 'x-time', q: 'What time does it start?', a: 'As I said, today at 11:00, for an hour.', why: SAID },
    { id: 'x-slides', q: 'Should we translate the slides too?', a: 'No, the speakers are enough.', why: 'Slides are not part of the set-up.' },
    { id: 'x-invite', q: 'Would you like KUDO to send the invitations?', a: 'No, HR sends them.', why: 'The client sends the invitations: it does not change what you build.' },
  ],
  'webex-1': [
    { id: 'x-where', q: 'Which countries are the teams in?', a: 'As I said, Japan and Brazil.', why: SAID },
    { id: 'x-chat', q: 'Should we translate the Webex chat?', a: 'No need.', why: 'The chat is not part of the set-up.' },
    { id: 'x-bg', q: 'Should we design a branded background for the speakers?', a: 'They have their own.', why: 'It does not change what you build.' },
  ],
  'zoom-1': [
    { id: 'x-when', q: 'When is the Q&A?', a: 'As I said, today at 14:00, for an hour.', why: SAID },
    { id: 'x-chat', q: 'Should we translate the Zoom chat?', a: 'No need.', why: 'The chat is not part of the set-up.' },
    { id: 'x-mod', q: 'Should KUDO moderate the questions from staff?', a: 'Our team moderates.', why: 'Moderation is the client\'s: it does not change the set-up.' },
  ],
};
/** Key questions asked out of order (asked after a question from a later stage). */
export function outOfOrder(b, asked) {
  let top = 0, n = 0; const ids = [];
  for (const id of asked) { const q = b.questions.find((x) => x.id === id); if (!q?.key) continue; const st = STAGE[id] || 2; if (st < top) { n++; ids.push(id); } top = Math.max(top, st); }
  return { n, ids };
}

export const SCENARIOS = {
  'platform-1': {
    module: 'platform', title: 'Run a meeting, add a language live, find the recording',
    request: `A client runs "${NAME}" with AI Translation. Create the meeting with English as the speaker language and French and German as translation languages. Add the Host (${HOST}) and make sure the meeting is recorded. Start it. While it is live, the client asks for Spanish: add it. Then end the meeting and show where the client will find the recordings.`,
    expert: ['Log in with the Client account', 'New meeting, AI speech translation', 'Name, date and time', 'Speaker language English; translation languages French and German', 'Tick "Automatically record this meeting when it starts"', 'Save', 'Users, Participants', 'Add participant: the Host\'s email, Next', 'Make host', 'Start meeting', 'Edit meeting: add Spanish, Update', 'Restart translation service', 'End Meeting', 'Content, Recordings & transcripts', 'Download: one file per language'],
    expertSeconds: 180, num: 1, replaces: true,
    // Screens the task needs. Anything else is fully built but logged as a detour.
    screens: ['login', 'home', 'meetings', 'new-ai', 'meeting', 'participants', 'users', 'edit', 'recordings'],
  },
  'hi-1': {
    module: 'hi', num: 4, title: 'Set up a Human Interpretation meeting and book the interpreters',
    request: 'A client holds "Board Meeting" on Monday 30 November 2026, in English and French, with interpreters. Create the Human interpretation meeting for that day, then book the interpreters: the subject matter is Banking / Finance and the interpreters should know the topic "Annual results". The client accepts the cost. Finally, open the place where the client will add the agenda and slides for the interpreters.',
    expert: ['Log in with the Client account', 'New meeting, Human interpretation', 'Name "Board Meeting"', 'Start date: Monday 30 November 2026', 'Spoken languages English and French', 'Save', 'Book Interpreters on the Overview', 'Subject matter: Banking / Finance', 'Specific topic: Annual results', 'Tick "I agree to this additional non-refundable cost"', 'Complete Booking', 'Add preparation materials'],
    expertSeconds: 150,
    screens: ['login', 'home', 'meetings', 'new-hi', 'meeting', 'edit', 'interpreters'],
  },
  'rtmp-1': {
    module: 'rtmp', num: 9, title: 'Stream a meeting to YouTube in two languages (RTMP)', apps: ['studio'],
    request: 'Build what the client needs from your notes: the KUDO meeting "Product Day" and its live streams. Then start it and check in the client\'s channel studio that viewers get each language.',
    brief: {
      who: 'Social media manager at the client', event: '"Product Day", today',
      opening: 'Hi! Product Day goes live today on our YouTube channel, and we want it in other languages. Can you set it up?',
      questions: [
        { id: 'plat', key: true, q: 'Where will people watch, and on which platform?', a: 'On our YouTube channel, live.', note: 'Viewers watch live on the client\'s YouTube channel', why: 'A video platform like YouTube receives KUDO through RTMP.' },
        { id: 'lang', key: true, q: 'Which language do the speakers use, and which languages do viewers need?', a: 'Our speakers present in English. Viewers need French and German.', note: 'Speakers in English; viewers need French and German', why: 'Without it you cannot set the speaker and translation languages, or know how many streams to create.' },
        { id: 'per', key: true, q: 'One live stream per language, or one stream for everyone?', a: 'One live stream per language, so each audience has its own.', note: 'One YouTube live stream per language', why: 'YouTube carries one language per stream, three streams at most.' },
        { id: 'keys', key: true, q: 'Can we create the stream keys in your channel?', a: 'Yes, we gave you access to our channel studio: it is the "YouTube Studio" tab.', note: 'Access to the channel studio: the "YouTube Studio" tab', why: 'Each language needs its own stream key from their channel; a shared key interrupts the stream.' },
        { id: 'acct', key: true, q: 'Is there a Broadcast tab in your meeting settings?', a: 'Yes, our account has it.', note: 'The account has the Broadcast tab (RTMP enabled)', why: 'No Broadcast tab means RTMP is not enabled: that is a request to customer service, and it is today.' },
        { id: 'ai', key: true, q: 'Interpreters, or AI speech translation?', a: 'AI speech translation is fine.', note: 'AI speech translation', why: 'It decides the meeting type. Booking interpreters usually needs 24 to 48 hours\' notice.' },
        { id: 'when', key: true, q: 'When does it start, and how long does it run?', a: 'Today at 15:00, for about an hour.', note: 'Today at 15:00, about an hour', why: 'Today leaves no time to fix a missing Broadcast tab, and the meeting must be running before the broadcast starts.' },
        { id: 'budget', q: 'What is your budget for this event?', a: 'That is agreed with our account manager.', why: 'Pricing is the account manager\'s: it does not change the set-up.' },
        { id: 'thumb', q: 'Do you want a thumbnail for the YouTube video?', a: 'Our social team handles that.', why: 'It does not change what you build.' },
      ],
      options: [
        { id: 'one', label: 'RTMP to their YouTube channel: one stream for every language', why: 'YouTube takes one language per stream: each language needs its own stream and key.' },
        { id: 'rtmp', ok: true, label: 'RTMP to their YouTube channel: one stream and key per language, with AI speech translation', why: 'They watch on YouTube, one live stream per language: one RTMP stream and one stream key per language.' },
        { id: 'hi', label: 'RTMP to their YouTube channel: one stream and key per language, with interpreters', why: 'They chose AI speech translation. And Product Day is today: Book Interpreters is greyed out on the same day, and booking usually needs 24 to 48 hours\' notice.' },
        { id: 'hls', retired: true, label: 'HLS broadcast with the code on their website', why: 'They want it on their YouTube channel, not on a web page.' },
        { id: 'iframe', label: 'The KUDO language widget next to their YouTube video', why: 'The widget sits on the client\'s own web page. They want separate live streams per language on YouTube.' },
      ],
    },
    expert: ['Ask the client the seven questions that decide the set-up (platform, languages, one stream per language, access to the channel, Broadcast tab, AI or interpreters, timing)', 'Choose RTMP: one stream and one key per language', 'Log in with the Client account', 'New meeting, AI speech translation: "Product Day", English; French and German; Save', 'YouTube Studio: create a stream key "French", copy the stream URL and the key', 'KUDO: Settings, Broadcast, RTMP Stream on, + Add RTMP stream: YouTube Live, paste URL and key, French; Save', 'YouTube Studio: create "German", copy its key', 'KUDO: + Add RTMP stream for German; Save', 'Overview, Start meeting, confirm', 'Settings, Broadcast, Start broadcast', 'YouTube Studio: each stream key shows Live'],
    expertSeconds: 390,
    screens: ['login', 'home', 'meetings', 'new-ai', 'meeting', 'broadcast', 'rtmp'],
  },

  'hls-1': {
    module: 'hls', num: 10, title: 'Broadcast to the client\'s web page (HLS)', apps: ['site'],
    request: 'Build what the client needs from your notes: the KUDO meeting "Investor Day" and the client\'s event page. Then start it and check on the published page that viewers get the event in their language.',
    // The call: the brief starts incomplete. Seven questions decide the set-up; two do not. Only what was asked shows in the notes.
    brief: {
      who: 'Event manager at the client', event: '"Investor Day", today',
      opening: 'Hi, thanks for taking this. Our "Investor Day" is today and we want it on our own website, in several languages. Can you set it up for us?',
      questions: [
        { id: 'aud', key: true, q: 'Who will watch, how many, and do they need to register?', a: 'About 2,000 investors and analysts. No registration: anyone who opens our event page should be able to watch.', note: 'About 2,000 viewers on the client\'s event page, no registration', why: 'A large audience with no registration points to a broadcast, not a link per person.' },
        { id: 'lang', key: true, q: 'Which language do the speakers use, and which languages do viewers need?', a: 'Our speakers present in English. Viewers need French and German.', note: 'Speakers in English; viewers need French and German', why: 'Without it you cannot set the speaker and translation languages.' },
        { id: 'talk', key: true, q: 'Do viewers need to speak, appear on camera or vote?', a: 'No, they only watch and listen. Questions come in by email.', note: 'Viewers only watch and listen', why: 'Watch-only viewers can use a broadcast; people who speak need to join the meeting.' },
        { id: 'plat', key: true, q: 'Do you already stream the video somewhere, for example on YouTube?', a: 'No, we have no streaming platform and do not want one. Everything should be on our page.', note: 'No video platform: the stream has to play on the page itself', why: 'With no platform of their own, RTMP and the language widget next to their video are out.' },
        { id: 'len', key: true, q: 'How long does it last?', a: 'It starts at 14:00 and should be over by 16:30.', note: 'From 14:00 to about 16:30', why: 'The HLS stream duration must cover the whole event.' },
        { id: 'site', key: true, q: 'Who can change your event page, and can it take embed code?', a: 'Our site builder has an embed element. We gave you access: it is the "Client website" tab.', note: 'The page has an embed element; access in the "Client website" tab', why: 'The broadcast code goes on their page: you need to know who puts it there and how.' },
        { id: 'ai', key: true, q: 'Interpreters, or AI speech translation?', a: 'AI speech translation: it is in our plan and fine for this audience.', note: 'AI speech translation', why: 'It decides the meeting type. Booking interpreters usually needs 24 to 48 hours\' notice.' },
        { id: 'budget', q: 'What is your budget for this event?', a: 'That is already agreed with our account manager.', why: 'Pricing is the account manager\'s: it does not change the set-up.' },
        { id: 'brand', q: 'Should the player match your brand colors?', a: 'Not important today.', why: 'It does not change what you build.' },
      ],
      options: [
        { id: 'iframe', retired: true, label: 'The KUDO language widget next to their own video', why: 'The widget adds languages next to a video the client already streams. They have none.' },
        { id: 'viewer', label: 'Send every viewer the Viewer-only link', why: 'Viewers would leave the client\'s page for the KUDO room, and the client wants it on their page.' },
        { id: 'hls', ok: true, label: 'HLS broadcast: the KUDO broadcasting code on their page', why: 'Viewers watch on the page without registering, nobody speaks, and there is no video platform: HLS plays KUDO\'s own stream on the page.' },
        { id: 'rtw', label: 'The Real Time Widget on their page, with registration', why: 'About 2,000 viewers who don\'t register: the Real Time Widget asks viewers to register and has normal capacity. HLS takes an unlimited audience.' },
        { id: 'rtmp', label: 'Stream to a video platform (RTMP), then embed that player', why: 'They have no platform and do not want one; it adds a channel, keys and a second player.' },
      ],
    },
    expert: ['Ask the client the seven questions that decide the set-up (audience and registration, languages, interaction, video platform, length, access to the page, AI or interpreters)', 'Choose HLS: viewers watch on the page, no registration, no platform', 'Log in with the Client account', 'New meeting, AI speech translation: "Investor Day", English; French and German; Save', 'Settings, Broadcast: HLS Stream on, Stream Duration 3 hours', 'Viewer-Only, Copy widget code, Broadcasting', 'Client website: Enter code in the embed element, paste, Apply, Publish', 'KUDO: Overview, Start meeting, confirm', 'Settings, Broadcast, Start broadcast, Start HLS broadcast', 'Client website: View site, the player is live with the language selector'],
    expertSeconds: 330,
    screens: ['login', 'home', 'meetings', 'new-ai', 'meeting', 'broadcast'],
  },

  'platform-2': {
    module: 'platform', num: 2, title: 'Send the right link to each person', links: true,
    request: 'The client runs "Partner Summit" tomorrow (already scheduled in the account). Give each person the right access: (1) the two speakers, who speak on camera; (2) the 300 attendees, who only watch and listen in their browser; (3) the client\'s event producer, who runs the polls and the recording; (4) the client\'s web team, who will put KUDO on their own event page; (5) the 80 people in the room, who listen on their phones. Copy what each one needs in the KUDO portal, then use "Reply to the client" to give it to them.',
    expert: ['Log in with the Client account', 'Open "Partner Summit"', 'Copy the Participant/Speaker link', 'Copy the Viewer-Only link', 'Copy the Operator link', 'Copy the iframe widget', 'Copy the Mobile Link (or download the QR code)', 'Reply to the client: one item per person'],
    expertSeconds: 120,
    screens: ['login', 'home', 'meetings', 'meeting', 'preview'],
    reply: [{ id: 'speakers', label: 'The two speakers' }, { id: 'attendees', label: 'The 300 browser attendees' }, { id: 'producer', label: 'The event producer' }, { id: 'web', label: 'The web team' }, { id: 'room', label: 'The 80 people in the room' }],
    setup: ({ base }) => { const m = base({ name: 'Partner Summit', date: 'Fri, Nov 27, 2026', time: '10:00 - 12:00', dur: '2 hours', speakers: ['English'], translations: ['English (US)', 'French (France)', 'German'], status: 'scheduled' }); return { list: [m], mine: m }; },
  },
  'widget-1': {
    module: 'widget', num: 8, title: 'Put the KUDO widget on the client\'s event page', links: true, apps: ['site'],
    request: 'Build what the client needs from your notes: the KUDO language access on the client\'s event page. Then publish the page and check that viewers see it.',
    brief: {
      who: 'Event manager at the client', event: '"Global Summit", Day 2 tomorrow',
      opening: 'Hi! We stream our two-day Global Summit on our own event page, and we want languages right next to our video. Can you set that up for Day 2?',
      questions: [
        { id: 'vid', key: true, q: 'Where does your video play, and whose stream is it?', a: 'On our own event page, in our own player. The stream is ours.', note: 'Their own player on their own event page', why: 'They already have video on their page: KUDO adds languages next to it, it does not replace it.' },
        { id: 'day', key: true, q: 'Is each day a separate KUDO session?', a: 'Yes, Day 1 and Day 2 are both already in our account.', note: 'Day 1 and Day 2 are separate KUDO sessions, already in the account', why: 'Each session has its own code: Day 2 needs the Day 2 code.' },
        { id: 'av', key: true, q: 'Who can send the event audio into KUDO?', a: 'Our AV operator: they capture the stream with OBS Studio and can join KUDO.', note: 'Their AV operator captures the audio (OBS Studio) and joins KUDO as a Participant', why: 'The widget does not hear their player: someone has to send the event audio into KUDO.' },
        { id: 'site', key: true, q: 'Who can put code on the event page?', a: 'Our site builder has an embed element. We gave you access: it is the "Client website" tab.', note: 'The page has an embed element; access in the "Client website" tab', why: 'The code goes beside the player: you need to know who places it and how.' },
        { id: 'talk', key: true, q: 'Do viewers need to speak or appear on camera?', a: 'No, they watch and listen.', note: 'Viewers only watch and listen', why: 'Watch-only viewers need language access next to the video, not a seat in the meeting.' },
        { id: 'lang', key: true, q: 'Which languages do viewers need?', a: 'The ones already set for Day 2: English, Spanish and Japanese.', note: 'English, Spanish and Japanese, already set on Day 2', why: 'The widget offers the session\'s languages: they must be right before the day.' },
        { id: 'test', key: true, q: 'Can your AV operator and web team join one test together before Day 2?', a: 'Yes, tomorrow at 8:00.', note: 'Joint test with the AV operator and the web team, tomorrow 8:00', why: 'One full test with the AV operator, the web team and KUDO at the same time catches what separate tests miss.' },
        { id: 'budget', q: 'What is your budget for this event?', a: 'That is agreed with our account manager.', why: 'Pricing is the account manager\'s: it does not change the set-up.' },
        { id: 'brand', q: 'Should the widget match your brand colors?', a: 'Nice to have, not important.', why: 'It does not change what you build.' },
      ],
      options: [
        { id: 'hls', label: 'HLS broadcast: the KUDO broadcasting code on their page', why: 'They already stream their own video in their own player. The widget adds languages next to it.' },
        { id: 'viewer', label: 'Send every viewer the Viewer-only link', why: 'Viewers would leave the event page for the KUDO room.' },
        { id: 'rtmp', retired: true, label: 'Stream each language to a video platform (RTMP)', why: 'They stream on their own page, not to a platform: RTMP would add channels and keys they do not need.' },
        { id: 'iframe', ok: true, label: 'The KUDO widget beside their player, with the Day 2 code', why: 'Their video, their page, watch-only viewers: the widget gives language access next to the player, fed by their AV operator.' },
        { id: 'day1', label: 'The KUDO widget beside their player, with one code for both days', why: 'Day 1 and Day 2 are separate KUDO sessions, and each has its own code: Day 2 needs the Day 2 code.' },
      ],
    },
    expert: ['Ask the client the seven questions that decide the set-up (where the video plays, sessions per day, who sends the audio, who edits the page, interaction, languages, a joint test)', 'Choose the KUDO widget with the Day 2 code', 'Log in with the Client account', 'My meetings: open "Global Summit - Day 2"', 'KUDO language access: copy the iframe widget', 'Client website: Enter code in the embed element, paste, Apply', 'Publish, View site: the widget shows "Welcome! Global Summit - Day 2"'],
    expertSeconds: 210,
    screens: ['login', 'home', 'meetings', 'meeting', 'preview'],
    setup: ({ base }) => { const d1 = base({ name: 'Global Summit - Day 1', date: 'Thu, Nov 26, 2026', time: '09:00 - 17:00', dur: '8 hours', speakers: ['English'], translations: ['English (US)', 'Spanish (Spain)', 'Japanese'], status: 'scheduled' });
      const d2 = base({ name: 'Global Summit - Day 2', date: 'Fri, Nov 27, 2026', time: '09:00 - 17:00', dur: '8 hours', speakers: ['English'], translations: ['English (US)', 'Spanish (Spain)', 'Japanese'], status: 'scheduled' }); return { list: [d1, d2], mine: d2 }; },
  },
  'ringcentral-1': {
    module: 'widget', num: 11, title: 'Add the KUDO tab to the client\'s RingCentral event', links: true, apps: ['rcevents'],
    request: 'The client runs "Sales Town Hall" on RingCentral Events with KUDO AI translation; the KUDO session is already in the account and the KUDO app is installed for their Organization. Their producer shares their screen: find the Widget ID in KUDO, add the KUDO tab to the Main Stage in RingCentral Events (tab name "Translation"), check it in Preview Event as an attendee, then send the producer the Widget ID with "Reply to the client" for their other stages.',
    expert: ['Log in with the Client account', 'Open "Sales Town Hall"', 'Copy the Mobile Link: the Widget ID is the meeting ID at the end', 'RingCentral Events: Venue, Stages, edit Main Stage', 'Apps, the KUDO app (not KUDO (Preview)): Tab Name, Widget ID, Enabled', 'Live closed captioning: clear "Enable RingCentral closed captions (English only)" (KUDO brings the captions)', 'Save', 'Preview Event, Stage: the Translation tab, choose a language under Voice', 'Reply to the client: the ID only'],
    expertSeconds: 150,
    screens: ['login', 'home', 'meetings', 'meeting', 'preview'],
    reply: [{ id: 'wid', label: 'Widget ID for the producer', type: 'text', placeholder: 'The ID only, not the whole link' }],
    setup: ({ base }) => { const m = base({ name: 'Sales Town Hall', date: 'Mon, Nov 30, 2026', time: '16:00 - 17:30', dur: '1 hour 30 minutes', speakers: ['English'], translations: ['English (US)', 'Portuguese (Brazil)', 'Spanish (Mexico)'], status: 'scheduled' }); return { list: [m], mine: m }; },
  },
  'teams-1': {
    module: 'teams', num: 3, title: 'Add KUDO to the client\'s Teams meeting and follow it as an attendee', apps: ['teams'], startTab: 'teams',
    request: 'Build what the client needs from your notes in their meetings app: KUDO in their Teams meeting, set before the start. Then join, let the KUDO bot in and check the translation the way their Madrid lead wants it.',
    brief: {
      who: 'Internal events lead at the client', event: '"Quarterly All-hands", a scheduled Teams meeting today',
      opening: 'Hi! Our Quarterly All-hands is a scheduled Teams meeting today. Our leaders present in English, and our teams in Madrid and Dubai would like it in their language. Can KUDO do that inside Teams?',
      questions: [
        { id: 'type', key: true, q: 'Is it a scheduled Teams meeting, a town hall or a webinar?', a: 'A normal scheduled meeting in our calendar. I gave you access: it is the "Microsoft Teams" tab.', note: 'A scheduled Teams meeting; access in the "Microsoft Teams" tab', why: 'The KUDO app works in scheduled meetings. Town halls and webinars need a manual setup with the Mobile Link.' },
        { id: 'it', key: true, q: 'Has your IT approved the KUDO app in Teams?', a: 'Yes, our Teams admin approved it last week.', note: 'KUDO app approved by their Teams admin', why: 'Without IT approval nobody can add KUDO, and approval can take 24 hours or more.' },
        { id: 'time', key: true, q: 'Is the time final?', a: 'Not quite: we are moving it to 14:00 today, same length. Could you move it in the calendar?', note: 'Move the meeting to 14:00 today, same length', why: 'KUDO takes its time from Teams. If Teams moves after KUDO is added, Sync meeting.' },
        { id: 'lang', key: true, q: 'Which language do the presenters speak, and which do the teams need?', a: 'Presenters speak English. Madrid needs Spanish, Dubai needs Arabic.', note: 'Speaker: English. Translation: Spanish and Arabic', why: 'Speaker language English, translation languages Spanish and Arabic.' },
        { id: 'ai', key: true, q: 'Interpreters, or AI speech translation?', a: 'AI speech translation: it\'s in our plan, and the All-hands is today.', note: 'AI speech translation', why: 'It decides the meeting type. Booking interpreters usually needs 24 to 48 hours\' notice.' },
        { id: 'follow', key: true, q: 'How will people follow: voice, captions, or both?', a: 'Our Madrid lead wants to hear Spanish but read English captions. Please check that works before the start.', note: 'Madrid lead: Spanish voice, English captions; check it', why: 'Voice and captions are chosen separately in the KUDO panel: you can show exactly that.' },
        { id: 'talk', key: true, q: 'Who speaks in the meeting? Will attendees use their mic or camera?', a: 'Only our three leaders present: Sara, Tomás and Amira. Everyone else just listens: no mics, no cameras.', note: 'Presenters: Sara, Tomás and Amira only; attendees without mic or camera', why: 'Teams Meeting options decide this: Who can present?, and the attendees\' mic and camera. KUDO translates whoever speaks, so keep it to the presenters.' },
        { id: 'region', key: true, q: 'Where must meeting data be processed?', a: 'In the EU: we are a European company.', note: 'Meeting data processed in the European Union', why: 'You choose the data region when you log in to KUDO in Teams: European Union (live.kudoway.eu).' },
        { id: 'end', key: true, q: 'Do you need a recording, and should KUDO stop with Teams?', a: 'Yes to both: a recording, and nothing running after we leave.', note: 'Recording on; KUDO ends with Teams', why: 'Recording and Transcript on, and Force Close KUDO Meeting so KUDO ends with Teams.' },
        { id: 'budget', q: 'What is your budget for this event?', a: 'That is with our account manager.', why: 'Pricing is the account manager\'s: it does not change the set-up.' },
        { id: 'logo', q: 'Would you like your logo on the KUDO page?', a: 'Not needed.', why: 'It does not change what you build.' },
      ],
      options: [
        { id: 'app', ok: true, label: 'Audio + Captions (AI Translation), with the KUDO app in their Teams meeting', why: 'A scheduled Teams meeting with the app approved: KUDO runs inside Teams, attendees follow in the KUDO panel or on the Mobile Link.' },
        { id: 'capt', label: 'Captions-Only (AI Translation), with the KUDO app in their Teams meeting', why: 'The Madrid lead wants to hear Spanish, and three leaders speak to everyone: that\'s Audio + Captions. Captions-Only has no AI voice.' },
        { id: 'hi', label: 'Human Interpretation, with the KUDO app in their Teams meeting', why: 'They asked for AI speech translation. And the All-hands is today: Book Interpreters is greyed out on the same day, and booking usually needs 24 to 48 hours\' notice.' },
        { id: 'manual', label: 'The manual town hall setup: send everyone the Mobile Link', why: 'It is a scheduled meeting, not a town hall: the app gives voice and captions inside Teams.' },
        { id: 'move', retired: true, label: 'Move the All-hands into a KUDO meeting and send the Participant link', why: 'They want to stay in Teams, and a Participant link gives everyone a microphone and camera.' },
        { id: 'rtmp', retired: true, label: 'Stream the meeting to a video platform (RTMP)', why: 'Everyone is in Teams: a one-way stream does not fit.' },
      ],
    },
    expert: ['Ask the client the nine questions that decide the set-up (meeting type, IT approval, time, languages, AI or interpreters, voice and captions, who speaks, data region, recording and end)', 'Choose the KUDO app in their Teams meeting', 'Microsoft Teams: open "Quarterly All-hands", move it to 14:00, Save and close', 'Open it again: Apps, search KUDO, Add', 'Log in, Meeting data processed in: European Union, Save', 'KUDO tab: AI Translation, NEXT, Audio + Captions', 'Speaker English; translation Spanish and Arabic', 'Force Close KUDO Meeting on; keep Recording and Transcript and Mobile Link on; SAVE', 'Meeting options: Who can present? Specific people (the three leaders); attendees\' mic and camera off; Save (leave the lobby as it is)', 'Join the meeting and Admit the KUDO AI Translator bot from the waiting room', 'Chat: the bot posted the Mobile Link', 'KUDO in the toolbar: OK, Voice Spanish, Captions English, and keep the panel open'],
    expertSeconds: 330,
    screens: ['login', 'home', 'meetings', 'meeting', 'preview'],
  },
  'meet-1': {
    module: 'external', num: 6, title: 'Bring KUDO AI translation into the client\'s Google Meet call', apps: ['vmeet'],
    request: 'Build what the client needs from your notes: create the call in their Google Calendar and link it in KUDO. Run it: join the call (KUDO starts with it), let the bot in, check what attendees get. Afterwards, get the translated recordings from KUDO.',
    vm: 'meet', want: { name: 'benefits briefing', label: 'Benefits Briefing', time: '11:00', langs: [[de, 'German'], [(l) => l === 'Italian', 'Italian']] },
    brief: {
      who: 'HR lead at the client', event: '"Benefits Briefing", today 11:00 to 12:00',
      opening: 'Hi! HR runs a Benefits Briefing on Google Meet today at 11:00 for an hour. Our teams in Germany and Italy would follow it better in their language. Can KUDO help?',
      questions: [
        { id: 'plat', key: true, q: 'Which platform is it on, and who creates the call?', a: 'Google Meet, from my calendar. I gave you access: it is the "Google Calendar" tab.', note: 'Google Meet, created from the client\'s calendar; access in the "Google Calendar" tab', why: 'KUDO joins Google Meet as a bot: you need the call\'s link from the calendar event.' },
        { id: 'stay', key: true, q: 'Do attendees stay in the call, and do they speak?', a: 'Yes, everyone stays in Meet. Questions at the end, in English.', note: 'Attendees stay in Meet; questions in English', why: 'They stay in Meet: the bot listens there, attendees follow on the Mobile Link.' },
        { id: 'lang', key: true, q: 'Which language do the speakers use, and which do attendees need?', a: 'English on stage. German and Italian for the teams.', note: 'Speakers: English. Translation: German and Italian', why: 'Speaker language English, translation languages German and Italian.' },
        { id: 'ai', key: true, q: 'Interpreters, or AI speech translation?', a: 'AI speech translation, with a translated voice: it\'s in our plan, and the briefing is today.', note: 'AI speech translation, with a voice', why: 'It decides the meeting type. Booking interpreters usually needs 24 to 48 hours\' notice.' },
        { id: 'sec', key: true, q: 'How do you control who can join your calls?', a: 'Restricted to invited people, and we turned off asking to join to stop note-taker bots.', note: 'Default: Restricted, asking to join turned off', why: 'With asking to join off, every bot that asks is denied automatically, KUDO\'s too: allow asking to join (or Open) and admit the bot.' },
        { id: 'rec', key: true, q: 'Do you need a recording?', a: 'Yes, with the translations.', note: 'Recording with the translations', why: 'KUDO records the translations: automatic recording on before the start, downloaded from KUDO afterwards.' },
        { id: 'end', key: true, q: 'Should the translation stop when you end the call?', a: 'Yes, nothing should run after.', note: 'KUDO must end with Meet', why: '"Force close meeting" ends KUDO with Meet; otherwise the 1-hour grace period.' },
        { id: 'budget', q: 'What is the budget?', a: 'That is with our account manager.', why: 'Pricing is the account manager\'s: it does not change the set-up.' },
        { id: 'brand', q: 'Do you want your logo on the KUDO page?', a: 'Not today.', why: 'It does not change what you build.' },
      ],
      options: [
        { id: 'meet', ok: true, label: 'AI speech & captions, linked to their Google Meet call as an External meeting', why: 'They stay in Meet and listen to one speaker at a time: AI speech & captions, with the KUDO bot in the call and the Mobile Link for attendees.' },
        { id: 'capt', label: 'AI captions only, linked to their Google Meet call as an External meeting', why: 'HR speaks to the teams: one speaker to many is AI speech & captions. AI captions only has no AI voice.' },
        { id: 'hi', label: 'Human interpretation, linked to their Google Meet call as an External meeting', why: 'They asked for AI speech translation, and Google Meet takes AI only: interpreters work with Zoom, Teams and Webex (Zoom and Teams are switched on account by account).' },
        { id: 'move', label: 'Move the briefing into a KUDO meeting and send everyone the Participant link', why: 'They want to stay in Meet, and a Participant link gives everyone a microphone and camera.' },
        { id: 'rtmp', retired: true, label: 'Stream the call to a video platform (RTMP)', why: 'Attendees are in the call and ask questions: a one-way stream does not fit.' },
        { id: 'widget', retired: true, label: 'The KUDO widget (iframe) on their intranet', why: 'Attendees are in Meet, not on a web page.' },
      ],
    },
    expert: ['Ask the client the seven questions that decide the set-up', 'Choose an AI speech translation meeting linked to their Google Meet', 'Google Calendar: + Create, title "Benefits Briefing", today 11:00, Add Google Meet video conferencing', 'Gear (Video call options), Host controls: keep Restricted, tick "Anyone with the meeting link can ask to join", Save, then Save the event', 'Open the event in the calendar: Copy link', 'KUDO: New meeting, AI speech translation meeting, the same name, Force close meeting, English to German and Italian', 'External meeting on: platform Google Meet, paste the link; automatic recording; Save', 'Calendar: Join with Google Meet, then Join now (KUDO starts by itself)', '"Someone wants to join this call": Admit the KUDO AI Translator bot', 'Chat (In-call messages): the bot posted the Mobile Link', 'Leave call, then End the call (for everyone): KUDO closes with it', 'KUDO: Content, Recordings & transcripts, Download'],
    expertSeconds: 300,
    screens: ['login', 'home', 'meetings', 'new-ai', 'meeting', 'preview', 'recordings'],
  },
  'webex-1': {
    module: 'external', num: 7, title: 'Bring KUDO AI translation into the client\'s Webex meeting', apps: ['vmeet'],
    request: 'Build what the client needs from your notes: schedule the meeting in their conferencing app and link it in KUDO. Run it: start the meeting (KUDO starts with it), let the bot in, check what attendees get. Afterwards, get the translated recordings from KUDO.',
    vm: 'webex', want: { name: 'sales kickoff', label: 'Sales Kickoff', time: '15:00', langs: [[(l) => l === 'Japanese', 'Japanese'], [(l) => /^Portuguese/.test(l), 'Portuguese']] },
    brief: {
      who: 'Sales operations manager at the client', event: '"Sales Kickoff", today 15:00 to 16:00',
      opening: 'Hi! Our Sales Kickoff is a Webex meeting today at 15:00, for an hour. Our teams in Japan and Brazil asked for their language. Can KUDO do it?',
      questions: [
        { id: 'plat', key: true, q: 'Which platform is it on, and who schedules the meeting?', a: 'Webex, on our company site. I schedule it, and you have access: the "Webex" tab.', note: 'Webex, scheduled by the client; access in the "Webex" tab', why: 'KUDO joins Webex as a bot: you need the meeting\'s join link.' },
        { id: 'stay', key: true, q: 'Do attendees stay in Webex, and do they speak?', a: 'They stay in Webex. A short Q&A at the end, in English.', note: 'Attendees stay in Webex; Q&A in English', why: 'They stay in Webex: the bot listens there, attendees follow on the Mobile Link.' },
        { id: 'lang', key: true, q: 'Which language do the speakers use, and which do attendees need?', a: 'English. Japanese and Portuguese for the teams.', note: 'Speakers: English. Translation: Japanese and Portuguese', why: 'Speaker language English, translation languages Japanese and Portuguese.' },
        { id: 'ai', key: true, q: 'Interpreters, or AI speech translation?', a: 'AI speech translation, with a translated voice: it\'s in our plan, and the kickoff is today.', note: 'AI speech translation, with a voice', why: 'It decides the meeting type. Booking interpreters usually needs 24 to 48 hours\' notice.' },
        { id: 'sec', key: true, q: 'What are your Webex security settings?', a: 'Unlocked meetings: "They can\'t join the meeting" for guests, and meetings lock automatically after 10 minutes.', note: 'Guests: "They can\'t join the meeting"; automatic lock after 10 minutes', why: 'The bot joins as a guest: guests must be let in (directly or through the lobby), and an automatic lock keeps the bot out if it has to rejoin.' },
        { id: 'admin', key: true, q: 'Has your Webex admin blocked any external email domains?', a: 'Not that I know. Our admin can check if needed.', note: 'Blocked email domains: the admin checks if the bot never appears', why: 'A blocked domain in the admin settings stops the bot before the lobby: the admin checks it if the bot never appears.' },
        { id: 'recperm', key: true, q: 'Is recording allowed for you as a host on your Webex site?', a: 'Yes, our hosts can record.', note: 'Recording allowed for the host: the bot can capture', why: 'The bot records the meeting to translate it: if the Webex admin turned recording off for the host, the bot joins but captures nothing.' },
        { id: 'rec', key: true, q: 'Do you need a recording, and should KUDO stop with Webex?', a: 'Yes, a recording, and nothing running after we end.', note: 'Recording on; KUDO ends with Webex', why: 'Automatic recording, and Force close meeting so KUDO ends with Webex; recordings come from KUDO afterwards.' },
        { id: 'budget', q: 'What is the budget?', a: 'That is with our account manager.', why: 'Pricing is the account manager\'s: it does not change the set-up.' },
      ],
      options: [
        { id: 'webex', ok: true, label: 'AI speech & captions, linked to their Webex meeting as an External meeting', why: 'They stay in Webex and listen to one speaker at a time: AI speech & captions, with the KUDO bot in the meeting and the Mobile Link for attendees.' },
        { id: 'capt', label: 'AI captions only, linked to their Webex meeting as an External meeting', why: 'Sales leaders speak to the teams: one speaker to many is AI speech & captions. AI captions only has no AI voice.' },
        { id: 'hi', label: 'Human interpretation, linked to their Webex meeting as an External meeting', why: 'They asked for AI speech translation. And the kickoff is today: Book Interpreters is greyed out on the same day, and booking usually needs 24 to 48 hours\' notice.' },
        { id: 'move', label: 'Move the kickoff into a KUDO meeting and send everyone the Participant link', why: 'They want to stay in Webex, and a Participant link gives everyone a microphone and camera.' },
        { id: 'rtmp', retired: true, label: 'Stream the meeting to a video platform (RTMP)', why: 'Attendees are in the meeting and ask questions: a one-way stream does not fit.' },
        { id: 'hls', retired: true, label: 'HLS broadcast on their intranet', why: 'Attendees are in Webex, not on a web page.' },
      ],
    },
    expert: ['Ask the client the eight questions that decide the set-up', 'Choose an AI speech translation meeting linked to their Webex', 'Webex, Meetings: Schedule, topic "Sales Kickoff", today 15:00, 1 hour', 'Show advanced options, Scheduling options: Unlocked meetings, guests wait in the lobby (or join directly); untick Automatic lock; Schedule', 'On the meeting page: Copy link next to Meeting link', 'KUDO: New meeting, AI speech translation meeting, the same name, Force close meeting, English to Japanese and Portuguese', 'External meeting on: platform Webex, paste the link; automatic recording; Save', 'Webex: Start (KUDO starts by itself)', '"1 person is waiting in the lobby": View lobby, Let in the KUDO AI Translator bot (Unverified)', 'KUDO meeting page: copy the Mobile Link; Webex Chat: paste it (the bot cannot post there)', 'Red X, End meeting for all: KUDO closes with it', 'KUDO: Content, Recordings & transcripts, Download'],
    expertSeconds: 300,
    screens: ['login', 'home', 'meetings', 'new-ai', 'meeting', 'preview', 'recordings'],
  },
  'glossary-1': {
    module: 'ai', num: 12, title: 'Build the client\'s glossary and use it in their meeting',
    request: 'The client runs "Brightwave Partner Webinar" (already scheduled: AI speech & captions, English speaker, French, Spanish and Japanese). From their notes, create a glossary named "Brightwave Partner Webinar" with a short description, add these terms, then make it the glossary of that meeting only. Notes: (1) the speaker, Ngozi Okafor, is often misheard; (2) people say "B-Studio": it must appear as "Brightwave Studio"; (3) "Brightwave Studio" is a product name and stays in English; (4) "Project Falcon" is not announced and must never appear; (5) approved translations of "Account Manager": French "Responsable de compte", Spanish "Gerente de cuenta" (Japanese is not approved yet: leave it out).',
    expert: ['Log in with the Client account', 'My glossaries, Glossaries tab, Create glossary', 'Glossary name and description, Save', 'Open the glossary, New terms, Add term', 'Recognize: Ngozi Okafor', 'Replace: B-Studio, Replace with Brightwave Studio', 'Do-not-translate: Brightwave Studio', 'Block: Project Falcon', 'Translate as: English Account Manager, French Responsable de compte, Spanish Gerente de cuenta', 'My meetings, open Brightwave Partner Webinar', 'My glossaries tab, the menu next to the glossary, Use for this meeting, OK', 'Check Terms in this meeting'],
    expertSeconds: 240,
    screens: ['login', 'home', 'glossaries', 'gpage', 'meetings', 'meeting', 'mglossaries'],
    setup: ({ base }) => { const m = base({ name: 'Brightwave Partner Webinar', date: 'Thu, Dec 03, 2026', time: '16:00 - 17:00', dur: '1 hour', speakers: ['English'], translations: ['French (France)', 'Spanish (Spain)', 'Japanese'], status: 'scheduled' }); return { list: [m], mine: m }; },
  },
  'zoom-1': {
    module: 'zoom', num: 5, title: 'Bring KUDO AI translation into the client\'s Zoom meeting', apps: ['vmeet'],
    request: 'Build what the client needs from your notes: schedule the meeting in their Zoom and link it in KUDO. Run it: start the meeting (KUDO starts with it), let the bot in, check what attendees get. Afterwards, get the translated recordings from KUDO.',
    vm: 'zoom', want: { name: 'leadership q&a', label: 'Leadership Q&A', time: '14:00', langs: [[fr, 'French'], [es, 'Spanish']] },
    brief: {
      who: 'Internal communications manager at the client', event: '"Leadership Q&A", today 14:00 to 15:00',
      opening: 'Hi! Our leadership team hosts a Q&A for all staff today at 14:00, for an hour, on Zoom, as usual. Many colleagues would follow better in French or Spanish. Can KUDO help?',
      questions: [
        { id: 'plat', key: true, q: 'Which platform is it on, and who schedules the meeting?', a: 'Zoom, on our company account. I schedule it, and I gave you access: it is the "Zoom" tab.', note: 'Zoom, scheduled by the client; access in the "Zoom" tab', why: 'KUDO joins Zoom as a bot: you need a Zoom meeting scheduled for it, and its join link.' },
        { id: 'stay', key: true, q: 'Do attendees stay in Zoom, and do they speak?', a: 'Everyone stays in Zoom. Staff ask questions at the end, in English.', note: 'Attendees stay in Zoom; questions at the end, in English', why: 'They stay in Zoom: the bot listens there, and attendees follow the translation on the Mobile Link next to Zoom.' },
        { id: 'lang', key: true, q: 'Which language do the speakers use, and which do attendees need?', a: 'Everyone speaks English. Attendees need French and Spanish.', note: 'Speakers: English. Translation: French and Spanish', why: 'Speaker language English, translation languages French and Spanish, nothing extra.' },
        { id: 'ai', key: true, q: 'Interpreters, or AI speech translation?', a: 'AI speech translation, with a translated voice: it\'s in our plan, and the Q&A is today.', note: 'AI speech translation, with a voice', why: 'It decides the meeting type. Booking interpreters usually needs 24 to 48 hours\' notice.' },
        { id: 'sec', key: true, q: 'How are your Zoom meetings secured by default?', a: 'End-to-end encryption, a passcode and the waiting room, for every meeting.', note: 'Default: end-to-end encryption, passcode, waiting room', why: 'The bot cannot join an end-to-end encrypted meeting, and a waiting room holds it at the door: Enhanced encryption, passcode on, waiting room off.' },
        { id: 'rec', key: true, q: 'Do you need a recording?', a: 'Yes, with the translations, for colleagues who miss it.', note: 'Recording with the translations', why: 'KUDO records the translations: turn on automatic recording before the start.' },
        { id: 'end', key: true, q: 'Should the translation stop when you close Zoom?', a: 'Yes. Nothing should keep running once we end the meeting.', note: 'KUDO must end with Zoom', why: '"Force close meeting" ends KUDO with Zoom; otherwise it stays open for the 1-hour grace period.' },
        { id: 'budget', q: 'What is the budget for this event?', a: 'That is with our account manager.', why: 'Pricing is the account manager\'s: it does not change the set-up.' },
        { id: 'brand', q: 'Would you like your logo on the KUDO page?', a: 'Not needed today.', why: 'It does not change what you build.' },
      ],
      options: [
        { id: 'zoom', ok: true, label: 'AI speech & captions, linked to their Zoom meeting as an External meeting', why: 'They stay in Zoom and listen to one speaker at a time: AI speech & captions, with the KUDO bot in the meeting and the Mobile Link for attendees.' },
        { id: 'capt', label: 'AI captions only, linked to their Zoom meeting as an External meeting', why: 'Leaders speak to the whole staff: one speaker to many is AI speech & captions. AI captions only has no AI voice.' },
        { id: 'hi', label: 'Human interpretation, linked to their Zoom meeting as an External meeting', why: 'They asked for AI speech translation. And the Q&A is today: Book Interpreters is greyed out on the same day, and booking usually needs 24 to 48 hours\' notice.' },
        { id: 'move', label: 'Move the Q&A into a KUDO meeting and send everyone the Participant link', why: 'They want to stay in their Zoom, and a Participant link gives everyone a microphone and camera.' },
        { id: 'rtmp', retired: true, label: 'Stream the Zoom meeting to a video platform (RTMP)', why: 'Attendees are in Zoom and ask questions: a one-way stream does not fit.' },
        { id: 'widget', retired: true, label: 'The KUDO widget (iframe) on their intranet', why: 'Attendees are in Zoom, not on a web page: the bot brings the Mobile Link into Zoom.' },
      ],
    },
    expert: ['Ask the client the seven questions that decide the set-up (platform, attendees, languages, AI or interpreters, Zoom security, recording, the end)', 'Choose an AI speech translation meeting linked to their Zoom', 'Zoom: Schedule "Leadership Q&A", today 14:00, 1 hour', 'Keep the passcode, untick the waiting room, choose Enhanced encryption, Save', 'Copy the join link from the invitation', 'KUDO: log in, New meeting, AI speech translation meeting, the same name; tick Force close meeting', 'Speaker language English with Detect language automatically; translation languages French and Spanish', 'External meeting on: platform Zoom, paste the join link', 'Tick "Automatically record this meeting when it starts", Save', 'Zoom: Start the meeting (the KUDO meeting starts by itself) and Approve the bot\'s recording request', 'Open the chat: the bot posted the Mobile Link', 'End the meeting: KUDO closes with it (Force close)', 'KUDO: Content, Recordings & transcripts, Download'],
    expertSeconds: 300,
    screens: ['login', 'home', 'meetings', 'new-ai', 'meeting', 'preview', 'recordings'],
  },
  'teams-admin-1': {
    module: 'teams', num: 13, title: 'Approve the KUDO app in the client\'s Teams admin center', apps: ['tadmin'], startTab: 'tadmin',
    request: 'The client\'s Teams admin shares their screen in the Microsoft Teams admin center: the events team can\'t find KUDO in Teams. Make the KUDO app available to the "Events team" group only, make sure the organization lets people use third-party apps, and install KUDO for the Events team so it\'s already in their Teams. Then tell the events lead how long it can take.',
    expert: ['Teams apps, Manage apps: search KUDO and open it', 'Users and groups, Availability: Edit availability, Specific users or groups, the Events team, Apply', 'Manage apps, Actions, Org-wide app settings: Third-party apps, All third-party apps available, Save', 'Back on KUDO, Users and groups, Installs: Edit installs, add the Events team, Apply', 'Reply to the events lead: changes can take up to 24 hours to show in Teams'],
    expertSeconds: 150,
    screens: ['login', 'home', 'meetings', 'meeting', 'preview'],
    reply: [{ id: 'lead', label: 'Message to the events lead', type: 'text', placeholder: 'What happens now, and how long it can take' }],
    setup: ({ base }) => { const m = base({ name: 'Quarterly All-hands', date: 'Mon, Nov 30, 2026', time: '14:00 - 15:00', dur: '1 hour', speakers: ['English'], translations: ['Spanish (Spain)', 'Arabic'], status: 'scheduled' }); return { list: [m], mine: m }; },
  },
  'on24-1': {
    module: 'widget', num: 14, title: 'Add the KUDO widget to the client\'s ON24 webcast', links: true, apps: ['on24'],
    request: 'The client runs "Product Launch Webcast" on ON24 with KUDO AI translation; the KUDO meeting is already in the account. Their producer shares their screen in ON24 Console Builder: add the KUDO widget with the URL tool, paste the right KUDO link, make the widget big enough to show the whole language list, check it in Preview as an attendee, then tell the producer what attendees must do. (A technician sends the webcast\'s sound into KUDO separately: not part of this task.)',
    expert: ['Log in with the Client account', 'Open "Product Launch Webcast" and copy the Mobile Link', 'ON24 Console Builder: Engagement Tools Manager, the URL tool at the bottom, double-click to add it', 'The URL widget\'s gear: paste the Mobile Link, Save', 'Make the widget tall enough for the whole language list', 'Preview: the KUDO widget, choose a language', 'Reply to the producer: attendees mute the ON24 Media Player once they pick a language, or they hear both'],
    expertSeconds: 180,
    screens: ['login', 'home', 'meetings', 'meeting', 'preview'],
    reply: [{ id: 'att', label: 'What attendees must do, for the producer', type: 'text', placeholder: 'One or two sentences' }],
    setup: ({ base }) => { const m = base({ name: 'Product Launch Webcast', date: 'Thu, Dec 10, 2026', time: '17:00 - 18:00', dur: '1 hour', speakers: ['English'], translations: ['French (France)', 'German', 'Japanese'], status: 'scheduled' }); return { list: [m], mine: m }; },
  },
  'hi-2': {
    module: 'hi', num: 15, title: 'The client brings its own interpreter', links: true,
    request: 'A client holds "Partner Briefing" on Friday 11 December 2026 in English and Spanish, with Human interpretation (the meeting is already in the account). This time they bring their own interpreter, Lucia Moreno (lucia.moreno@interp-demo.com): don\'t book KUDO interpreters. Add her to the meeting, open her link yourself to see what she will get, then use "Reply to the client" to give her the right link and tell her in one line how she gets in.',
    expert: ['Log in with the Client account', 'Open "Partner Briefing"', 'Users, Interpreters: + Add Interpreter, her email, Next', 'Copy the Interpreter link', 'Open it: your own login gets "User not a valid interpreter."', 'Reply: the Interpreter link, and she signs in with her KUDO account: this email and the password she creates from KUDO\'s invitation email'],
    expertSeconds: 120,
    screens: ['login', 'home', 'meetings', 'meeting', 'interpreters', 'preview'],
    reply: [{ id: 'link', label: 'Lucia, the interpreter' }, { id: 'how', label: 'How she gets in', type: 'text', placeholder: 'One line for Lucia' }],
    setup: ({ base }) => { const m = base({ name: 'Partner Briefing', day: '2026-12-11', time: '15:00', kind: 'hi', type: 'hi', speakers: ['English', 'Spanish'], translations: [], status: 'scheduled' }); return { list: [m], mine: m }; },
  },
  'operator-1': {
    module: 'platform', num: 16, title: 'Run the client\'s live meeting as the Operator', links: true,
    request: 'The client\'s "Board Update" is live now, with the lobby on, and you are their Operator. Open the meeting as the Operator, then: let in the two people waiting in the lobby; a participant writes to Technical Support that their microphone won\'t open: answer them; start the recording; give the floor to the person asking to speak; Jean Martin\'s microphone picks up loud background noise: deal with it without losing him; run the prepared poll and publish its results; upload the agenda (Agenda.pdf) for everyone. When all that is done, the client asks you to close the meeting for everyone.',
    expert: ['Log in with the Client account', 'Open "Board Update", then the Operator link (the arrow), OK for the audio', 'User list: the lobby, ✓ next to Select all (or each person)', 'Messages, Technical Support: tell them to allow the microphone for the site (the icon next to the address) and pick the right one', 'Recording OFF: it turns Recording ON', 'Request list: ✓ next to the person', 'Polls: Start poll, End poll, Publish results', 'Document: Upload, type PDF, Agenda.pdf, Save', 'User list: the microphone next to Jean Martin, to mute him (not Remove)', 'The arrow next to Leave: End Meeting, confirm'],
    expertSeconds: 170,
    screens: ['login', 'home', 'meetings', 'meeting', 'preview'],
    setup: ({ base }) => { const m = base({ name: 'Board Update', day: '2026-11-26', time: '10:00', speakers: ['English'], translations: ['English (US)', 'French (France)'], status: 'live',
      polls: [{ title: 'Next meeting', q: 'Which day suits you for the next board update?', type: 'Multiple Choice', sel: 1, min: 1, answers: ['Tuesday', 'Wednesday', 'Thursday'], status: 'POLL CREATED', rights: 'all', selected: new Set(), weights: {}, control: { client: true, operator: true, host: true }, exp: 'yes', timed: 'no', time: '01:00' }] });
      m.features = { ...m.features, lobby: true, lobbyP: true }; return { list: [m], mine: m }; },
  },
  'hybrid-1': {
    module: 'hybrid', num: 17, title: 'Set up a hybrid meeting for the venue\'s AV engineer',
    request: 'A client holds "Annual Assembly" in a venue that keeps its own conference system: delegates in the hall and online, English, French and Spanish, with interpreters. Create the Human interpretation meeting (the date doesn\'t matter here). The venue\'s AV engineer, Marc Dubois (marc.dubois@av-demo.com), will route the languages between the hall and KUDO: set the meeting up so he can, and add him in the right place. Then use "Reply to the client" to tell Marc in one line what he does next.',
    expert: ['Log in with the Client account', 'New meeting, Human interpretation', 'Name "Annual Assembly", spoken languages English, French and Spanish', 'Advanced settings: turn Audio manager on (it can\'t be changed once the meeting is created)', 'Save', 'Users, Audio Managers: + Add Audio Manager, his email, Next, his first and last name, Save', 'Reply: he accepts KUDO\'s invitation email, signs in, opens "Annual Assembly", then Settings, Venue audio IN and Venue audio OUT to match each Dante channel to its language'],
    expertSeconds: 150,
    screens: ['login', 'home', 'meetings', 'new-hi', 'meeting', 'audiomgrs', 'users', 'advanced'],
    reply: [{ id: 'how', label: 'What Marc does next', type: 'text', placeholder: 'One line for Marc' }],
  },
};
// The extra questions mix in with the others, in a fixed shuffled order per scenario (no clue in the order).
// The solutions too: a fixed shuffle per scenario.
// The right solution is never first; its place, from second to last, changes from one exercise to the next.
// Retired solutions stay at the end, for the reports of older runs only: never shown, never chosen.
for (const [k, sc] of Object.entries(SCENARIOS)) { const b = sc.brief; if (!b?.options) continue; const live = b.options.filter((x) => !x.retired); const o = live.filter((x) => !x.ok).map((x, n) => [((n + 3) * 6151 + k.length * 17) % 97, x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); o.splice(1 + ([...k].reduce((t, ch) => t + ch.charCodeAt(0), 0) % Math.max(1, o.length)), 0, live.find((x) => x.ok)); b.options = [...o, ...b.options.filter((x) => x.retired)]; }
for (const [k, xs] of Object.entries(EXTRA)) { const b = SCENARIOS[k]?.brief; if (!b) continue; const all = [...b.questions, ...xs]; b.questions = all.map((q, n) => [((n + 1) * 7919 + k.length * 31) % 101, q]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); }

// ------------------------------------------------------------------ the run

export function sandboxView(key, { onExit } = {}) {
  const sc = SCENARIOS[key]; if (!sc) return h('div', { class: 'page' }, h('div', { class: 'empty-kd' }, h('img', { src: '/kudog-face.webp', alt: '' }), h('h2', null, 'This sandbox does not exist'), h('p', null, 'The link may be old or mistyped. Your sandboxes are in the Practice step of each course.'), h('a', { class: 'btn primary', href: '#training' }, 'Go to My Courses')));
  // Everything a trainee can see in the replica. Screens the scenario does not need are fully built too, so the
  // replica never hints at the path; entering one is logged silently as a detour and shows only in the report.
  const S = { screen: 'login', menu: null, modal: null, meeting: null, form: null, picker: null, t0: Date.now(), events: [], hints: 0, flags: {}, finished: false,
    // The client's glossaries: a few sample terms each, plus terms counted but not listed (older imports).
    glossaries: [['Default Glossary', 'Terms for every meeting of the account', [14, 0, 0, 106, 0], [['KUDO', 'rec'], ['Mobile Link', 'dnt']]], ['Acme Launch', 'Product launch, March', [20, 10, 2, 30, 2], [['Acme Cloud', 'dnt']]], ['Board Meetings', '', [12, 0, 4, 25, 0], []], ['Product Names', 'All product and feature names', [30, 8, 0, 50, 0], []], ['Medical Terms', 'Medical Symposium', [37, 0, 0, 0, 0], []]]
      .map(([name, desc, [rec, tr, block, dnt, rep], items], i) => ({ name, desc, def: i === 0, created: ['12 Mar 2026', '2 Sep 2026', '18 Jun 2026', '5 Oct 2026', '1 Oct 2026'][i], modified: ['20 Nov 2026', '2 Sep 2026', '18 Jun 2026', '8 Oct 2026', '14 Oct 2026'][i], hidden: { rec, tr, block, dnt, rep }, items: items.map(([term, act]) => ({ term, act, lang: 'All languages' })) })) };
  const RELEVANT = new Set(sc.screens || []);
  // Flags score the trainee's own meeting only; actions on the sample meetings go to a scratch object.
  const F = () => (S.meeting && S.meeting === S.mine ? S.flags : (S.scratch = S.scratch || {}));
  const log = (type, what, extra = {}) => S.events.push({ t: Math.round((Date.now() - S.t0) / 1000), screen: S.screen, type, what, ...extra });
  const detour = (what) => { log('detour', what); S.flags.detours = (S.flags.detours || 0) + 1; };
  const root = h('div', { class: 'sbx' });
  const app = h('div', { class: 'sbx-app' });
  const timer = h('span', { class: 'sbx-timer' }, '0:00');
  const tick = setInterval(() => { if (!document.body.contains(root)) return clearInterval(tick); const s = Math.round((Date.now() - S.t0) / 1000); timer.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 1000);
  const replyPanel = h('div', { class: 'sbx-reply', hidden: true });
  // The task, handed over by KUDOG: his face, "Your task" in his handwriting, then the brief in plain reading size.
  const kdFace = () => h('img', { class: 'sbx-kd-face', src: '/kudog-face.webp', alt: '' });
  const taskHead = () => [kdFace(), h('b', { class: 'sbx-hand' }, 'Your task')];
  const taskBox = h('div', { class: 'sbx-task', tabindex: '0', role: 'region', 'aria-label': 'Your task' }, ...taskHead(), h('p', null, sc.request));
  // KUDOG's hint: he says it in his handwriting, under the bar, until you close it.
  const hintBox = h('div', { class: 'sbx-hint', hidden: true, role: 'status' });
  // The client call (exercises with a brief): ask, choose the solution, then build from your notes.
  S.call = sc.brief ? { asked: [], done: false, choice: null, stage: 'talk' } : null;
  const callBox = h('div', { class: 'sbx-call' });
  const callScore = () => {
    if (!S.call) return null;
    const qs = sc.brief.questions, keys = qs.filter((q) => q.key), askedKey = keys.filter((q) => S.call.asked.includes(q.id)).length, noise = qs.filter((q) => !q.key && S.call.asked.includes(q.id)).length;
    const opt = sc.brief.options.find((o) => o.id === S.call.choice);
    const order = outOfOrder(sc.brief, S.call.asked).n;
    return { discovery: Math.max(0, Math.min(100, Math.round((100 * askedKey) / keys.length) - 10 * noise - 8 * order)), solution: opt?.ok ? 100 : 0, confidence: Math.max(0, Math.min(100, 50 + Math.round((50 * askedKey) / keys.length) - 10 * noise - 6 * order)), askedKey, keys: keys.length, noise, order };
  };
  function drawCall() {
    const b = sc.brief, c = S.call, cs = callScore();
    const meter = h('div', { class: `sbx-meter ${cs.confidence >= 70 ? 'is-good' : cs.confidence >= 50 ? 'is-mid' : 'is-low'}` }, h('small', null, 'Client confidence'), h('i', { class: 'ph-bar' }, h('i', { style: `width:${cs.confidence}%` })), h('b', null, `${cs.confidence}%`));
    const chat = h('div', { class: 'sbx-chat' }, h('div', { class: 'bub them' }, h('small', null, b.who), b.opening),
      ...(() => { const late = new Set(outOfOrder(b, c.asked).ids); return c.asked.flatMap((id) => { const q = b.questions.find((x) => x.id === id);
        return [h('div', { class: 'bub me' }, q.q), h('div', { class: 'bub them' }, q.a), late.has(id) ? h('div', { class: 'bub aside' }, 'The client hesitates: this belongs earlier in the conversation.') : null]; }); })());
    if (c.stage === 'talk') {
      const left = b.questions.filter((q) => !c.asked.includes(q.id));
      callBox.replaceChildren(h('div', { class: 'sbx-call-h' }, h('div', null, h('b', null, 'Client call'), h('p', { class: 'sbx-kd-say' }, kdFace(), h('span', null, 'Ask what decides the set-up, in the order a real call would go. Off-topic questions cost the client\'s confidence.'))), meter),
        h('div', { class: 'sbx-call-body' }, chat,
        h('div', { class: 'sbx-asks-wrap' }, h('b', { class: 'sbx-asks-h' }, left.length ? 'Your questions' : 'No questions left'), h('div', { class: 'sbx-asks' }, left.map((q) => h('button', { class: 'sbx-ask', type: 'button', on: { click: () => { c.asked.push(q.id); log('ask', `Asked: ${q.q}`); drawCall(); chat.scrollTop = chat.scrollHeight; } } }, q.q))))),
        h('div', { class: 'row', style: 'justify-content:flex-end;margin-top:12px' }, h('button', { class: 'btn primary', type: 'button', on: { click: () => { c.stage = 'choose'; log('click', `Ended the call (${c.asked.length} question${c.asked.length === 1 ? '' : 's'})`); drawCall(); } } }, 'I have what I need: choose the solution')));
      const ch = callBox.querySelector('.sbx-chat'); ch.scrollTop = ch.scrollHeight; return;
    }
    if (c.stage === 'verdict') {
      // A wrong choice: yours in red, the right one in green, with why. It counts in the score; you then build the right one.
      const mine = b.options.find((o) => o.id === c.choice), best = b.options.find((o) => o.ok);
      callBox.replaceChildren(h('div', { class: 'sbx-call-h' }, h('div', null, h('b', null, 'Not the best fit'), h('p', { class: 'sbx-kd-say' }, kdFace(), h('span', null, 'Not quite. Your choice counts in your score; now let\'s build the one that fits the client.'))), meter),
        h('div', { class: 'sbx-opts is-verdict' }, b.options.filter((o) => !o.retired).map((o) => h('div', { class: `sbx-opt ${o.ok ? 'is-right' : o.id === c.choice ? 'is-wrong' : 'is-other'}` },
          h('span', { class: 'sbx-v', 'aria-hidden': 'true' }, o.ok ? '✓' : o.id === c.choice ? '✕' : ''), h('span', null, h('b', null, o.label), o.ok || o.id === c.choice ? h('span', { class: 'sbx-why' }, o.why) : null),
          h('span', { class: 'sr' }, o.ok ? ' (the right solution)' : o.id === c.choice ? ' (your choice)' : '')))),
        h('div', { class: 'row', style: 'justify-content:flex-end;margin-top:12px' }, h('button', { class: 'btn primary', type: 'button', on: { click: () => { log('click', `Building the right solution: ${best.label}`); startBuild(); } } }, 'Build the right solution')));
      void mine; return;
    }
    callBox.replaceChildren(h('div', { class: 'sbx-call-h' }, h('div', null, h('b', null, 'Which solution do you build?'), h('p', { class: 'sbx-kd-say' }, kdFace(), h('span', null, 'Look at your notes, then choose. You build what you choose: no changing once you start.'))), meter),
      h('div', { class: 'sbx-notes' }, h('b', null, 'Your notes'), notesList()),
      h('div', { class: 'sbx-opts' }, b.options.filter((o) => !o.retired).map((o) => h('label', { class: `sbx-opt ${c.choice === o.id ? 'on' : ''}` }, h('input', { type: 'radio', name: 'sbx-opt', checked: c.choice === o.id, on: { change: () => { c.choice = o.id; drawCall(); } } }), o.label))),
      h('div', { class: 'row', style: 'justify-content:space-between;margin-top:12px' }, h('button', { class: 'btn', type: 'button', on: { click: () => { c.stage = 'talk'; drawCall(); } } }, 'Back to the call'),
        h('button', { class: 'btn primary', type: 'button', disabled: !c.choice, on: { click: () => { const o = b.options.find((x) => x.id === c.choice); log('choose', `Solution: ${o.label}`); c.done = true; if (o.ok) startBuild(); else { c.stage = 'verdict'; drawCall(); } } } }, 'Confirm my choice')));
  }
  const notesList = () => { const n = sc.brief.questions.filter((q) => q.note && S.call.asked.includes(q.id)); return n.length ? h('ul', null, h('li', null, `Event: ${sc.brief.event}`), n.map((q) => h('li', null, q.note))) : h('p', { class: 'muted small' }, 'Nothing noted: you did not ask anything.'); };
  function startBuild() {
    const o = sc.brief.options.find((x) => x.id === S.call.choice), best = sc.brief.options.find((x) => x.ok);
    taskBox.replaceChildren(...taskHead(), h('p', null, sc.request), h('div', { class: 'sbx-notes' }, h('b', null, o?.ok ? `You chose: ${o.label}` : `Build: ${best.label}`), notesList()));
    barTitle.textContent = sc.title; callBox.hidden = true; root.querySelector('.sbx-browser').hidden = false; taskBox.hidden = false; draw();
  }
  // Until the solution is chosen, the bar names the client's event, not the solution: the call decides it.
  const barTitle = h('b', null, S.call ? `A client call: ${sc.brief.event}` : sc.title);
  const bar = h('div', { class: 'sbx-bar' },
    h('div', { class: 'sbx-bar-l' }, h('img', { class: 'sbx-bar-dog', src: '/kudog-face.webp', alt: '' }), h('div', { class: 'sbx-bar-t' }, h('span', { class: 'sbx-hand' }, `Sandbox, scenario ${sc.num}`), barTitle), timer),
    h('div', { class: 'sbx-bar-r' },
      h('button', { class: 'btn sm', type: 'button', on: { click: () => { taskBox.hidden = !taskBox.hidden; } } }, 'Task'),
      h('button', { class: 'btn sm', type: 'button', on: { click: hint } }, 'Hint'),
      sc.reply ? h('button', { class: 'btn sm', type: 'button', on: { click: () => { replyPanel.hidden = !replyPanel.hidden; drawReply(); } } }, 'Reply to the client') : null,
      h('button', { class: 'btn sm primary', type: 'button', on: { click: () => finish() } }, 'I am done'),
      h('button', { class: 'btn sm sbx-leave', type: 'button', on: { click: async () => { if (await kudogConfirm({ title: 'Leave the sandbox?', text: 'Your run is not saved: if you leave now, you start this exercise again from the beginning next time.', say: 'Sure you want to go? You were doing well!', yes: 'Leave without saving', no: 'Keep practicing' })) { clearInterval(tick); onExit?.(); } } } }, 'Leave')));
  root.append(bar, hintBox, callBox, taskBox, replyPanel, h('div', { class: 'sbx-browser' }, h('div', { class: 'sbx-tabs-wrap' }), h('div', { class: 'sbx-url' }, ic('lock', 13), h('span', { class: 'sbx-url-t' }), h('span', { class: 'sbx-note' }, 'Replica for training, test data only')), app));

  // Navigation. Entering a screen the scenario does not need is a detour (silent).
  const go = (screen, what, extra = {}) => {
    S.screen = screen; S.menu = null; S.modal = null; S.picker = null; Object.assign(S, extra);
    log('nav', what || screen);
    if (!RELEVANT.has(screen)) detour(what || screen);
    draw(); app.scrollTop = 0; app.querySelector('.k-main')?.scrollTo?.(0, 0);
  };
  const URL = { login: 'users/sign_in', home: '', meetings: 'sessions', glossaries: 'glossaries', gpage: 'glossaries/1048', usage: 'usage', 'new-ai': 'sessions/new?ai_interpretation=true', 'new-hi': 'sessions/new', meeting: 'sessions/800212907037', users: 'sessions/800212907037/users', participants: 'sessions/800212907037/participants', operators: 'sessions/800212907037/operators', viewers: 'sessions/800212907037/viewers', edit: 'sessions/800212907037/edit', polls: 'sessions/800212907037/polls', 'poll-new': 'sessions/800212907037/polls/new', poll: 'sessions/800212907037/polls/2', files: 'sessions/800212907037/documents', messages: 'sessions/800212907037/messages', recordings: 'sessions/800212907037/recordings', av: 'sessions/800212907037/configurations', features: 'sessions/800212907037/security', mglossaries: 'sessions/800212907037/meeting_glossaries', stats: 'sessions/800212907037/report', broadcast: 'sessions/800212907037/broadcasts', rtmp: 'sessions/800212907037/broadcasts/new?str=rtmp', interpreters: 'sessions/800212907037/interpreters', audiomgrs: 'sessions/800212907037/audio_managers' };
  const url = () => `live.kudoway.eu/${URL[S.screen] ?? ''}`;

  // ---------------------------------------------------------------- shared pieces
  const toastK = (msg) => { const t = h('div', { class: 'k-toast' }, h('span', { class: 'k-dot' }), msg); app.append(t); setTimeout(() => t.remove(), 2600); };
  const toggle = (on, label, fn, disabled) => h('label', { class: `k-toggle ${on ? 'on' : ''} ${disabled ? 'off' : ''}` }, h('input', { type: 'checkbox', checked: on, disabled, on: { change: (e) => fn(e.target.checked) } }), h('span', { class: 'k-sw' }), label ? h('span', null, label) : null);
  const radio = (name, opts, val, fn, disabled) => h('div', { class: 'k-radios' }, opts.map(([v, l, note]) => h('label', { class: 'k-check' }, h('input', { type: 'radio', name, checked: val === v, disabled, on: { change: () => fn(v) } }), ' ', l, note ? h('small', { class: 'k-mini' }, ` ${note}`) : null)));
  const check = (on, label, fn, disabled) => h('label', { class: 'k-check' }, h('input', { type: 'checkbox', checked: on, disabled, on: { change: (e) => fn(e.target.checked) } }), ' ', label);
  const select = (opts, val, fn, cls = '') => h('select', { class: `k-in k-sel ${cls}`, on: { change: (e) => fn(e.target.value) } }, opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, selected: String(v) === String(val) }, l); }));
  const warn = (t) => h('div', { class: 'k-warn' }, ic('warn', 13), t);
  const row = (label, ...body) => h('div', { class: 'k-frow' }, h('div', { class: 'k-flabel' }, label), h('div', { class: 'k-fbody' }, ...body));
  const set = (obj, k, label) => (v) => { obj[k] = v; log('change', `${label}: ${v}`); draw(); };
  const pager = (n) => h('div', { class: 'k-pager' }, h('span', { class: 'k-mini' }, `Showing ${n ? 1 : 0} to ${n} of ${n} entries`), h('span', { class: 'k-mini' }, '‹  1  ›   10 per page ▾'));

  const sidebar = () => h('aside', { class: 'k-side' },
    h('div', { class: 'k-newwrap' }, h('button', { class: 'k-new', type: 'button', on: { click: () => { S.menu = S.menu === 'new' ? null : 'new'; log('click', 'New meeting'); draw(); } } }, ic('plus'), ' New meeting ▾'),
      S.menu === 'new' ? h('div', { class: 'k-menu' }, h('button', { type: 'button', on: { click: () => startForm('hi') } }, 'Human interpretation'), h('button', { type: 'button', on: { click: () => startForm('ai') } }, 'AI speech translation')) : null),
    ...[['home', 'Home'], ['meetings', 'My meetings'], ['glossaries', 'My glossaries', 'New'], ['usage', 'Usage & analytics']].map(([k, l, badge]) => h('button', { class: `k-nav ${S.screen === k || (k === 'glossaries' && S.screen === 'gpage') || (k === 'meetings' && S.meeting && !['home', 'glossaries', 'gpage', 'usage', 'login', 'new-ai', 'new-hi'].includes(S.screen)) ? 'on' : ''}`, type: 'button', on: { click: () => go(k, l) } }, l, badge ? h('span', { class: 'k-badge' }, badge) : null)),
    h('div', { class: 'k-acct' }, h('span', { class: 'k-av' }, 'DN'), 'Demo NDK ▾'));
  const top = () => h('header', { class: 'k-top' }, h('img', { src: '/kudo-logo-navy.png', alt: 'KUDO', class: 'k-logo' }), h('span', { class: 'k-top-r' }, ic('help', 20), ic('bell', 20)));
  const shell = (...main) => h('div', { class: 'k-shell' }, top(), h('div', { class: 'k-body' }, sidebar(), h('main', { class: 'k-main' }, ...main)));

  // ---------------------------------------------------------------- account-level screens
  function loginScreen() {
    return h('div', { class: 'k-login' }, h('div', { class: 'k-login-card' },
      h('img', { src: '/kudo-logo-navy.png', alt: 'KUDO', class: 'k-login-logo' }),
      h('div', { class: 'k-seg' }, h('span', { class: 'on' }, 'Log In'), h('span', null, 'Join a Meeting')),
      h('h3', null, 'Log into your KUDO account'),
      h('input', { type: 'email', value: 'client-demo@kudoway.com', readonly: true, 'aria-label': 'Email' }), h('input', { type: 'password', value: '••••••••••', readonly: true, 'aria-label': 'Password' }),
      h('label', { class: 'k-check' }, h('input', { type: 'checkbox' }), ' Remember me'),
      h('button', { class: 'k-yellow', type: 'button', on: { click: () => { go('home', 'Log in'); toastK('Logged in successfully.'); } } }, 'Log In'),
      h('p', { class: 'k-mini' }, 'Sandbox account: the Client role, filled in for you')));
  }
  const baseMeeting = (o) => ({ kind: 'ai', type: 'speech', speakers: ['English'], translations: [], sign: [], recording: true, autoRecord: true, external: false, adv: advDefaults(), prep: '0 minutes', aiAssist: false,
    participants: [{ email: 'speaker@client-demo.com', name: 'Speaker Demo', role: 'Host' }], operators: [], viewers: [], polls: [], files: [], glossary: null,
    av: { res: 'Auto (adaptive)', fps: 'Auto (adaptive)', bitrate: 'Auto (adaptive)', stereo: false, level: 50, processing: true },
    features: { lobby: false, lobbyP: false, lobbyV: false, users: true, docs: true, msg: true, polls: true, request: false, share: true }, ...o });
  // Other meetings in the demo account, with generic names. Opening one is a detour; nothing done there counts.
  const samples = () => (S.samples = S.samples || [
    ['Weekly Partner Sync', 'Fri, Nov 27, 2026', '10:00 - 10:30', '30 minutes', ['English'], ['Italian'], 'ai', 'scheduled'],
    ['Customer Advisory Board', 'Fri, Nov 20, 2026', '14:08 - 15:08', '1 hour', ['Chinese', 'English', 'French'], ['English (US)', 'French (France)', 'German', 'Spanish (Spain)', 'Japanese'], 'ai', 'finished'],
    ['Q3 Board Review', 'Mon, Nov 16, 2026', '15:34 - 18:34', '3 hours', ['English', 'French', 'Spanish'], ['English (US)', 'French (France)', 'Spanish (Spain)'], 'ai', 'finished'],
    ['Partner Webinar', 'Fri, Oct 30, 2026', '10:15 - 12:15', '2 hours', ['English'], ['English (UK)'], 'captions', 'finished'],
    ['Medical Symposium', 'Thu, Oct 15, 2026', '07:00 - 11:55', '4 hours 55 minutes', ['Chinese', 'English', 'French', 'German'], [], 'hi', 'finished'],
    ['Multilingual Town Hall', 'Wed, Oct 14, 2026', '17:00 - 18:00', '1 hour', ['Arabic', 'Chinese', 'English'], ['Arabic', 'English (US)', 'French (France)', 'German', 'Italian', 'Korean', 'Russian', 'Spanish (Spain)'], 'ai', 'finished'],
    ['Interpreter Briefing', 'Mon, Oct 12, 2026', '15:59 - 16:59', '1 hour', ['Amharic', 'English'], [], 'hi', 'finished'],
    ['Sales Kick-off', 'Mon, Oct 05, 2026', '10:35 - 11:35', '1 hour', ['English', 'French'], [], 'hi', 'finished'],
    ['Product Day rehearsal', 'Mon, Oct 05, 2026', '10:31 - 11:31', '1 hour', ['English'], ['French (France)'], 'ai', 'finished'],
    ['Press Briefing', 'Thu, Sep 24, 2026', '12:53 - 13:53', '1 hour', ['English', 'French'], [], 'hi', 'finished'],
    ['Investor Call', 'Tue, Sep 22, 2026', '16:00 - 17:00', '1 hour', ['English'], ['German'], 'ai', 'canceled'],
  ].map(([name, date, time, dur, speakers, translations, k, status]) => baseMeeting({ name, date, time, dur, speakers, translations, kind: k === 'hi' ? 'hi' : 'ai', type: k === 'hi' ? 'hi' : k === 'captions' ? 'captions' : 'speech', status, sample: true })));
  const powered = (m) => (m.kind === 'hi' ? 'Human interpretation' : m.type === 'captions' ? 'AI captions only' : 'AI speech & captions');
  const langsOf = (m) => { const all = [...new Set([...m.speakers, ...m.translations.map((l) => l.replace(/ \(.*\)$/, ''))])]; return all.length > 3 ? `${all.slice(0, 3).join(', ')} +${all.length - 3}` : all.join(', '); };
  const mineRow = () => (S.own ? S.own : S.mine ? [S.mine] : []);
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dt = (iso) => new Date(`${iso}T12:00:00`);
  const fmtLong = (iso) => { const d = dt(iso); return `${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}, ${d.getFullYear()}`; };
  const fmtForm = (iso) => { const d = dt(iso); return `${DOW[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
  const TODAY = '2026-11-26';
  // The start time of a KUDO meeting is chosen in the form (one hour long), 14:00 by default.
  const plus1 = (t) => `${String(Number(t.slice(0, 2)) + 1).padStart(2, '0')}:${t.slice(3)}`;
  const ampm = (t) => { const hh = Number(t.slice(0, 2)); return `${String(((hh + 11) % 12) + 1).padStart(2, '0')}:${t.slice(3)} ${hh >= 12 ? 'PM' : 'AM'}`; };
  const KTIMES = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  const dOf = (m) => (m.date ? m : { date: fmtLong(m.day || TODAY), time: `${m.time || '14:00'} - ${plus1(m.time || '14:00')}`, dur: '1 hour' });
  const notYetBox = () => h('div', { class: 'k-note' }, 'This page is not available in the sandbox yet');
  const openMeeting = (m) => { S.meeting = m; S.ovAdv = false; if (!m.sample) go('meeting', `Open ${m.name}`); else { go('meeting', `Open ${m.name}`); detour(`Opened another meeting: ${m.name}`); } };
  function homeScreen() {
    const card = (m) => { const d = dOf(m); return h('button', { class: 'k-mcard', type: 'button', on: { click: () => openMeeting(m) } },
      h('b', null, m.name, ' ›'), h('div', null, ic('cal', 14), d.date), h('div', null, ic('clock', 14), d.time, ' CET'), h('div', null, ic('lang', 14), langsOf(m)), h('span', { class: `k-chip ${m.status}` }, m.status.toUpperCase())); };
    const list = [...mineRow(), ...samples()].filter((m) => m.status === 'scheduled' || m.status === 'live').slice(0, 3);
    const empty = (i) => h('div', { class: 'k-mcard empty' }, ic('help', 16), h('span', null, 'No more meetings scheduled'), i === 0 ? h('button', { class: 'k-btn soft', type: 'button', on: { click: (e) => { e.stopPropagation(); S.menu = 'new'; log('click', 'New meeting (home card)'); draw(); } } }, 'New meeting ▾') : null);
    const stat = (k, v) => h('div', null, h('small', null, k), h('b', null, v));
    return shell(h('h1', { class: 'k-h1' }, 'Welcome back, Demo'), h('h3', { class: 'k-h3' }, 'Upcoming meetings'), h('div', { class: 'k-cards' }, list.map(card), ...Array.from({ length: 3 - list.length }, (_, i) => empty(i))),
      h('button', { class: 'k-link', type: 'button', on: { click: () => go('meetings', 'View all my meetings', { mtab: 'upcoming' }) } }, 'View all my meetings'),
      h('div', { class: 'k-grid2' },
        h('div', { class: 'k-panel' }, h('h3', null, 'Usage & analytics'), h('div', { class: 'k-rowsp' }, h('b', null, 'Platform hours'), h('div', { class: 'k-big' }, '412.5', h('small', null, ' / 500 available'))), h('div', { class: 'k-bar' }, h('i', { style: 'width:82%' })),
          h('div', { class: 'k-stats' }, stat('Completed', '38'), stat('Upcoming', String(list.length)), stat('Booked', '52 h 30 m'), stat('Consumed', '41 h 10 m')),
          h('div', { class: 'k-rowsp' }, h('button', { class: 'k-link', type: 'button', on: { click: () => go('usage', 'View all my data') } }, 'View all my data'), h('small', { class: 'k-mini' }, '214 days left this billing cycle'))),
        h('div', { class: 'k-panel' }, h('h3', null, 'Your productivity gain'), h('div', { class: 'k-roi' }, h('small', null, 'Index ROI'), h('div', { class: 'k-big green' }, '41.2'), h('small', null, 'Of your KUDO plan')),
          h('button', { class: 'k-link', type: 'button', on: { click: () => go('usage', 'View my ROI analysis') } }, 'View my ROI analysis'))));
  }
  function meetingsScreen() {
    const tab = S.mtab || 'upcoming';
    const all = [...mineRow(), ...samples()];
    const list = all.filter((m) => (tab === 'upcoming' ? ['scheduled', 'live'].includes(m.status) : tab === 'previous' ? m.status === 'finished' : m.status === 'canceled'));
    const total = tab === 'previous' ? 602 : list.length;
    const tabBtn = (k, l) => h('button', { class: `k-tab ${tab === k ? 'on' : ''}`, type: 'button', on: { click: () => { S.mtab = k; log('nav', `My meetings: ${l}`); if (k === 'canceled' || (k === 'previous' && S.mine?.status !== 'finished')) detour(`My meetings: ${l}`); draw(); } } }, l);
    const statsBtn = (m) => h('button', { class: 'k-ic', type: 'button', title: 'Meeting statistics', 'aria-label': 'Meeting statistics', on: { click: (e) => { e.stopPropagation(); S.meeting = m; go('stats', `Meeting statistics: ${m.name}`); if (m !== S.mine) detour(`Opened another meeting: ${m.name}`); } } }, ic('doc', 14));
    const row = (m) => { const d = dOf(m); return h('tr', { class: 'k-click', on: { click: () => openMeeting(m) } },
      h('td', null, h('span', { class: `k-dot ${m.status}` }), m.status === 'finished' ? h('span', { class: 'k-chip finished k-hoverchip' }, 'FINISHED') : null, h('span', { class: 'k-link' }, m.name)), h('td', null, d.date), h('td', null, d.time, h('small', { class: 'k-mini' }, ' CET')), h('td', null, d.dur), h('td', null, langsOf(m)), h('td', null, powered(m)),
      h('td', null, m.status === 'finished' && m.type !== 'captions' ? statsBtn(m) : null)); };
    return shell(h('div', { class: 'k-rowsp' }, h('div', null, h('h1', { class: 'k-h1' }, 'My meetings'), h('nav', { class: 'k-tabs' }, tabBtn('upcoming', 'Upcoming'), tabBtn('previous', 'Previous'), tabBtn('canceled', 'Canceled'))), h('input', { class: 'k-in k-search', placeholder: 'Search' })),
      h('section', { class: 'k-card' }, h('div', { class: 'k-row end' }, h('button', { class: 'k-ic', type: 'button', title: 'Columns', on: { click: () => { log('click', 'Columns'); toastK('Choose the columns to show'); } } }, ic('doc', 14))),
        h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['Meeting name', 'Date', 'Time', 'Duration', 'Languages', 'Powered by', ''].map((x) => h('th', null, x)))),
          h('tbody', null, list.length ? list.map(row) : h('tr', null, h('td', { colspan: 7, class: 'k-empty' }, 'No meetings to show')))),
        h('div', { class: 'k-pager' }, h('span', { class: 'k-mini' }, `Showing ${list.length ? 1 : 0} to ${list.length} of ${total} meetings`), h('span', { class: 'k-mini' }, tab === 'previous' ? '‹  1  2  3  4  5  …  61  ›   10 per page ▾' : '‹  1  ›   10 per page ▾'))));
  }
  // ---------------------------------------------------------------- glossaries (My glossaries, the glossary page,
  // and the meeting's My glossaries tab), rebuilt from the Help Center screenshots (Get started with KUDO glossaries,
  // Create a glossary and add terms in KUDO). The counters show each action's limit as the platform does.
  const ACT = { rec: ['Recognize', 'eye', 'The term will be detected and preserved in its recognized form.'], tr: ['Translate as', 'lang', 'The term will be translated with the translation you enter for each language.'], block: ['Block', 'ban', 'The term will be kept out of the output.'], dnt: ['Do-not-translate', 'lock', 'The term will stay in its original language.'], rep: ['Replace', 'swap', 'The recognized term will be replaced with the text you enter.'] };
  const ACT_ORDER = ['rec', 'tr', 'block', 'dnt', 'rep'];
  const LIMIT = { rec: 500, tr: 2000, block: 500, dnt: 1000, rep: 500 };
  const GLANGS = ['All languages', 'English', 'French', 'Spanish', 'Japanese', 'German', 'Italian', 'Portuguese', 'Arabic', 'Chinese', 'Korean', 'Dutch'];
  const TRLANGS = GLANGS.slice(1);
  const gCount = (g, a) => (g.hidden?.[a] || 0) + g.items.filter((t) => t.act === a).length;
  const gTotal = (g) => ACT_ORDER.reduce((t, a) => t + gCount(g, a), 0);
  const termText = (t) => (t.act === 'tr' ? Object.entries(t.tr).map(([l, v]) => `${l}: ${v}`).join('\n') : t.act === 'rep' ? `${t.term} → ${t.with}` : t.term);
  const actPill = (a) => h('span', { class: `k-act a-${a}` }, ic(ACT[a][1], 13), ACT[a][0]);
  const actChips = (g) => h('span', { class: 'k-actchips' }, ACT_ORDER.filter((a) => gCount(g, a)).map((a) => h('span', { class: `k-actchip a-${a}`, title: ACT[a][0] }, ic(ACT[a][1], 12), String(gCount(g, a)))));
  S.gl = { tab: 'glossaries', filter: 'all', q: '', open: null, daily: 8 };
  const touch = (g) => { g.modified = '26 Nov 2026'; };
  // Filters with counts (and the limit on a glossary's own page).
  const gFilters = (list, withLimit) => h('div', { class: 'k-gfilter' },
    h('button', { class: `k-gchip ${S.gl.filter === 'all' ? 'on' : ''}`, type: 'button', on: { click: () => { S.gl.filter = 'all'; draw(); } } }, 'All actions', h('b', null, String(list.reduce((t, g) => t + gTotal(g), 0)))),
    ...ACT_ORDER.map((a) => h('button', { class: `k-gchip ${S.gl.filter === a ? 'on' : ''}`, type: 'button', on: { click: () => { S.gl.filter = a; log('click', `Filter: ${ACT[a][0]}`); draw(); } } }, ic(ACT[a][1], 13), ACT[a][0], h('b', null, withLimit ? `${list.reduce((t, g) => t + gCount(g, a), 0)} / ${LIMIT[a].toLocaleString('en-US')}` : String(list.reduce((t, g) => t + gCount(g, a), 0))))));
  const newTermsBtn = () => h('div', { class: 'k-rel' }, h('button', { class: 'k-btn', type: 'button', on: { click: () => { S.menu = S.menu === 'newterms' ? null : 'newterms'; log('click', 'New terms'); draw(); } } }, ic('plus', 14), ' New terms ▾'),
    S.menu === 'newterms' ? h('div', { class: 'k-menu right' },
      h('button', { type: 'button', on: { click: () => openTerm('add') } }, ic('plus', 14), ' Add term'),
      h('button', { type: 'button', on: { click: () => openTerm('import') } }, ic('up', 14), ' Import terms'),
      h('button', { type: 'button', on: { click: () => openTerm('gen') } }, ic('spark', 14), ' Generate terms')) : null);
  function openTerm(kind) {
    const into = S.screen === 'gpage' ? S.gl.open : (S.glossaries.find((g) => g.def) || S.glossaries[0]);
    S.menu = null;
    S.modal = { kind: `t-${kind}`, act: kind === 'gen' ? 'rec' : 'rec', term: '', lang: 'All languages', with: '', tr: [['English', ''], ['French', '']], into: into.name, again: false, paste: '', topic: '', n: 50, text: '', sugg: null, err: '' };
    log('click', kind === 'add' ? 'Add term' : kind === 'import' ? 'Import terms' : 'Generate terms');
    draw();
  }
  function termsTable(items) {
    const list = items.filter(({ t }) => (S.gl.filter === 'all' || t.act === S.gl.filter) && (!S.gl.q || termText(t).toLowerCase().includes(S.gl.q.toLowerCase())));
    return h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, h('th', { class: 'k-cb' }, h('input', { type: 'checkbox', 'aria-label': 'Select all' })), ['Term', 'Action', 'Language(s)', ...(items.some((x) => x.g) ? ['Glossary'] : []), ''].map((x) => h('th', null, x)))),
      h('tbody', null, list.length ? list.map(({ t, g }) => h('tr', null, h('td', { class: 'k-cb' }, h('input', { type: 'checkbox', 'aria-label': `Select ${t.term}` })),
        h('td', null, h('span', { class: 'k-term' }, termText(t))), h('td', null, actPill(t.act)), h('td', null, t.act === 'tr' ? Object.keys(t.tr).join(', ') : t.lang), g ? h('td', null, g.name) : null,
        h('td', { class: 'k-rel' }, h('button', { class: 'k-dots', type: 'button', 'aria-label': 'Term menu', on: { click: () => { S.menu = S.menu === `t:${termText(t)}` ? null : `t:${termText(t)}`; draw(); } } }, '⋮'),
          S.menu === `t:${termText(t)}` ? h('div', { class: 'k-menu right' }, h('button', { type: 'button', on: { click: () => { const gg = g || S.gl.open; gg.items = gg.items.filter((x) => x !== t); touch(gg); log('remove', `Deleted term: ${termText(t)} (${ACT[t.act][0]})`); S.menu = null; toastK('Term deleted'); draw(); } } }, 'Delete')) : null)))
        : h('tr', null, h('td', { colspan: 6, class: 'k-empty' }, h('div', null, ic('search', 18)), h('b', null, 'No matching terms'), h('div', { class: 'k-mini' }, 'Try another search or action filter.')))));
  }
  function glossariesScreen() {
    const tab = S.gl.tab, G = S.glossaries;
    const allItems = G.flatMap((g) => g.items.map((t) => ({ t, g })));
    const glist = G.filter((g) => !S.gl.q || g.name.toLowerCase().includes(S.gl.q.toLowerCase()));
    const gmenu = (g) => S.menu === `gl:${g.name}` ? h('div', { class: 'k-menu right' },
      h('button', { type: 'button', on: { click: () => { S.gl.open = g; S.gl.filter = 'all'; S.gl.q = ''; go('gpage', `Opened glossary: ${g.name}`); } } }, 'View terms'),
      h('button', { type: 'button', on: { click: () => { S.modal = { kind: 'gconfirm', g, def: true }; S.menu = null; draw(); } } }, 'Set as default for all meetings')) : null;
    return shell(
      h('h1', { class: 'k-h1' }, 'My glossaries'),
      h('div', { class: 'k-rowsp' }, h('div', { class: 'k-utabs' }, ...[['terms', 'Terms', allItems.length], ['glossaries', 'Glossaries', G.length]].map(([k, l, n]) => h('button', { class: `k-utab ${tab === k ? 'on' : ''}`, type: 'button', on: { click: () => { S.gl.tab = k; S.gl.filter = 'all'; S.gl.q = ''; log('click', `Tab: ${l}`); draw(); } } }, l, h('span', { class: 'k-n' }, String(n))))),
        h('input', { class: 'k-in k-search', placeholder: tab === 'terms' ? 'Search terms...' : 'Search glossaries...', value: S.gl.q, on: { change: (e) => { S.gl.q = e.target.value; draw(); } } })),
      h('section', { class: 'k-card' },
        h('div', { class: 'k-rowsp' }, gFilters(tab === 'terms' ? [{ items: allItems.map((x) => x.t) }] : G, false),
          tab === 'terms' ? newTermsBtn() : h('button', { class: 'k-btn', type: 'button', on: { click: () => { S.modal = { kind: 'g-create', name: '', desc: '', again: false, err: '' }; log('click', 'Create glossary'); draw(); } } }, ic('plus', 14), ' Create glossary')),
        tab === 'terms' ? termsTable(allItems)
          : h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['Glossary name', 'Terms', 'Actions', 'Date created', 'Last modified', ''].map((x) => h('th', null, x)))),
            h('tbody', null, glist.map((g) => h('tr', null,
              h('td', null, h('button', { class: 'k-link', type: 'button', on: { click: () => { S.gl.open = g; S.gl.filter = 'all'; S.gl.q = ''; go('gpage', `Opened glossary: ${g.name}`); } } }, g.name), g.def ? h('span', { class: 'k-tag' }, 'Default glossary') : null, g.desc ? h('div', { class: 'k-mini' }, g.desc) : null),
              h('td', null, String(gTotal(g))), h('td', null, actChips(g)), h('td', null, g.created), h('td', null, g.modified),
              h('td', { class: 'k-rel' }, h('button', { class: 'k-dots', type: 'button', 'aria-label': `Menu for ${g.name}`, on: { click: () => { S.menu = S.menu === `gl:${g.name}` ? null : `gl:${g.name}`; log('click', `Glossary menu: ${g.name}`); draw(); } } }, '⋮'), gmenu(g)))))),
        tab === 'glossaries' ? pager(glist.length) : null),
      glossaryModal());
  }
  function gpageScreen() {
    const g = S.gl.open; if (!g) return glossariesScreen();
    return shell(
      h('button', { class: 'k-back', type: 'button', on: { click: () => { S.gl.tab = 'glossaries'; go('glossaries', 'Back to My glossaries'); } } }, '‹ My glossaries'),
      h('section', { class: 'k-card' },
        h('div', { class: 'k-rowsp' }, h('div', null, h('h1', { class: 'k-h1', style: 'margin:0' }, g.name), g.desc ? h('div', { class: 'k-mini' }, g.desc) : null), h('div', { class: 'k-row' }, newTermsBtn(), h('button', { class: 'k-dots', type: 'button', 'aria-label': 'Glossary menu' }, '⋮'))),
        gFilters([g], true),
        termsTable(g.items.map((t) => ({ t, g: null }))),
        g.hidden && ACT_ORDER.some((a) => g.hidden[a]) ? h('div', { class: 'k-mini', style: 'margin-top:6px' }, `Showing ${g.items.length} of ${gTotal(g)} terms`) : null),
      glossaryModal());
  }
  // Create glossary, Add term, Import terms, Generate terms with AI.
  function glossaryModal() {
    const M = S.modal; if (!M) return null;
    const close = () => { S.modal = null; draw(); };
    const gsel = () => select(S.glossaries.map((g) => g.name), M.into, (v) => { M.into = v; log('pick', `Add to glossary: ${v}`); });
    const actSeg = (list) => h('div', { class: 'k-actseg' }, list.map((a) => h('button', { class: `${M.act === a ? 'on' : ''}`, type: 'button', on: { click: () => { M.act = a; M.err = ''; log('pick', `Glossary action: ${ACT[a][0]}`); draw(); } } }, ic(ACT[a][1], 14), ACT[a][0])));
    const err = M.err ? warn(M.err) : null;
    if (M.kind === 'gconfirm') {
      return modal('Confirm default glossary change', [h('p', null, `Set "${M.g.name}" as your default glossary for all meetings?`)], [['Cancel', close, 'ghost'], ['OK', () => { S.glossaries.forEach((x) => { x.def = x === M.g; }); log('change', `Default glossary: ${M.g.name}`); S.flags.setDefault = M.g.name; S.modal = null; toastK('Default glossary updated'); draw(); }]]);
    }
    if (M.kind === 'g-create') {
      const save = () => {
        const n = M.name.trim(); if (!n) { M.err = 'Glossary name is required'; return draw(); }
        if (S.glossaries.some((g) => g.name.toLowerCase() === n.toLowerCase())) { M.err = 'A glossary with this name already exists'; return draw(); }
        const g = { name: n, desc: M.desc.trim(), def: false, created: '26 Nov 2026', modified: '26 Nov 2026', items: [], mine: true };
        S.glossaries.push(g); log('save', `Created glossary: ${n}${g.desc ? ' (with a description)' : ''}`); toastK('Glossary created');
        if (M.again) { S.modal = { kind: 'g-create', name: '', desc: '', again: true, err: '' }; } else S.modal = null;
        draw();
      };
      return modal('Create a glossary', [row('Glossary name *', h('input', { class: 'k-in', value: M.name, placeholder: 'e.g. KUDO Products & Services', on: { input: (e) => { M.name = e.target.value; } } })),
        row('Glossary description', h('textarea', { class: 'k-in', rows: 2, placeholder: 'What is this glossary for?', on: { input: (e) => { M.desc = e.target.value; } } }, M.desc)),
        check(M.again, 'Create another glossary', (v) => { M.again = v; }), err], [['Cancel', close, 'ghost'], ['Save', save]]);
    }
    if (M.kind === 't-add') {
      const fields = M.act === 'tr'
        ? [row('Translations', ...M.tr.map((pair, i) => h('div', { class: 'k-trrow' }, select(TRLANGS, pair[0], (v) => { pair[0] = v; }), h('input', { class: 'k-in', value: pair[1], placeholder: `Term in ${pair[0]}`, on: { input: (e) => { pair[1] = e.target.value; } } }),
            M.tr.length > 1 ? h('button', { class: 'k-dots', type: 'button', 'aria-label': 'Remove translation', on: { click: () => { M.tr.splice(i, 1); draw(); } } }, '×') : null)),
          h('button', { class: 'k-link', type: 'button', on: { click: () => { M.tr.push([TRLANGS.find((l) => !M.tr.some((p) => p[0] === l)) || 'German', '']); log('click', 'Add translation'); draw(); } } }, '+ Add translation'))]
        : [row('Term', h('input', { class: 'k-in', value: M.term, placeholder: M.act === 'rep' ? 'The term as it is recognized' : 'Enter a term', on: { input: (e) => { M.term = e.target.value; } } })),
          ...(M.act === 'rep' ? [row('Replace with', h('input', { class: 'k-in', value: M.with, placeholder: 'The text that appears instead', on: { input: (e) => { M.with = e.target.value; } } }))] : []),
          row('Speaking language', select(GLANGS, M.lang, (v) => { M.lang = v; log('pick', `Speaking language: ${v}`); }))];
      const save = () => {
        const g = S.glossaries.find((x) => x.name === M.into);
        let t;
        if (M.act === 'tr') {
          const pairs = M.tr.filter(([, v]) => v.trim()); const langs = pairs.map(([l]) => l);
          if (pairs.length < 2) { M.err = 'Enter the term in at least two languages'; return draw(); }
          if (new Set(langs).size !== langs.length) { M.err = 'Enter only one translation per language'; return draw(); }
          t = { term: pairs[0][1].trim(), act: 'tr', tr: Object.fromEntries(pairs.map(([l, v]) => [l, v.trim()])) };
        } else {
          if (!M.term.trim()) { M.err = 'Term is required'; return draw(); }
          if (M.act === 'rep' && !M.with.trim()) { M.err = 'Replace with is required'; return draw(); }
          t = { term: M.term.trim(), act: M.act, lang: M.lang, ...(M.act === 'rep' ? { with: M.with.trim() } : {}) };
        }
        if (g.items.some((x) => x.act === t.act && x.term.toLowerCase() === t.term.toLowerCase() && (x.lang || '') === (t.lang || ''))) { M.err = 'This term already exists in the selected glossary for the same language'; return draw(); }
        g.items.push(t); touch(g);
        log('save', `Added term: ${termText(t).replace(/\n/g, ', ')} (${ACT[t.act][0]}${t.lang && t.lang !== 'All languages' ? `, ${t.lang}` : ''}) to ${g.name}`);
        toastK('Term added');
        if (M.again) Object.assign(M, { term: '', with: '', tr: [['English', ''], ['French', '']], err: '' }); else S.modal = null;
        draw();
      };
      return modal('Add term', [row('Glossary action', actSeg(ACT_ORDER), h('small', { class: 'k-mini' }, ACT[M.act][2])), ...fields, row('Add to glossary', gsel()),
        check(M.again, 'Add a new term after saving current one', (v) => { M.again = v; }), err], [['Cancel', close, 'ghost'], ['Save', save]]);
    }
    if (M.kind === 't-import') {
      const layout = { rec: 'Term in column A. Source language in column B (optional). No header row.', block: 'Term in column A. Source language in column B (optional). No header row.', dnt: 'Term in column A. No header row.', rep: 'Original term in column A, replacement in column B, source language in column C. No header row.', tr: 'One language per column, with language names in row 1. Each row below is one term with its translations.' }[M.act];
      const run = () => {
        const g = S.glossaries.find((x) => x.name === M.into);
        const lines = M.paste.split(/\r?\n/).map((l) => l.split(/\t|;|\|/).map((c) => c.trim())).filter((c) => c[0]);
        if (!lines.length) { M.err = 'Upload a file or paste data first'; return draw(); }
        let added = 0; const dup = [];
        if (M.act === 'tr') {
          const head = lines.shift();
          lines.forEach((r, i) => { const tr = Object.fromEntries(head.map((l, k) => [l, r[k]]).filter(([l, v]) => l && v)); const first = Object.values(tr)[0]; if (!first) return; if (g.items.some((x) => x.act === 'tr' && x.term.toLowerCase() === first.toLowerCase())) { dup.push(i + 2); return; } g.items.push({ term: first, act: 'tr', tr }); added++; });
        } else {
          lines.forEach((r, i) => { const t = { term: r[0], act: M.act, lang: (M.act === 'rep' ? r[2] : r[1]) || 'All languages', ...(M.act === 'rep' ? { with: r[1] || '' } : {}) }; if (M.act === 'rep' && !t.with) return; if (g.items.some((x) => x.act === t.act && x.term.toLowerCase() === t.term.toLowerCase())) { dup.push(i + 1); return; } g.items.push(t); added++; });
        }
        if (dup.length) { M.err = dup.map((r) => `Row ${r} – Duplicate term in import`).join('. '); log('input', `Import: ${dup.length} duplicate rows`); return draw(); }
        touch(g); log('save', `Imported ${added} ${ACT[M.act][0]} term${added === 1 ? '' : 's'} into ${g.name}`); toastK(`${added} terms imported`); S.modal = null; draw();
      };
      return modal('Import terms', [row('Glossary action', actSeg(ACT_ORDER), h('small', { class: 'k-mini' }, 'Each import adds terms for one action.')),
        row('Template', h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { log('click', `Download template: ${ACT[M.act][0]}`); toastK('Template downloaded (XLSX)'); } } }, ic('dl', 14), ' Download template'), h('small', { class: 'k-mini' }, layout)),
        h('div', { class: 'k-drop' }, ic('up', 20), h('b', null, 'Click to upload'), ' or drag your file here', h('div', { class: 'k-mini' }, 'XLSX, from the KUDO template. No commas in entries.')),
        row('Or paste data directly', h('textarea', { class: 'k-in', rows: 4, placeholder: M.act === 'rep' ? 'original term [Tab] replacement [Tab] language' : M.act === 'tr' ? 'English [Tab] French [Tab] Spanish\nClient Manager [Tab] Responsable client [Tab] Gerente de cuenta' : 'One term per line', on: { input: (e) => { M.paste = e.target.value; } } }, M.paste)),
        row('Add to glossary', gsel()), err], [['Cancel', close, 'ghost'], ['Import', run]]);
    }
    if (M.kind === 't-gen') {
      // Suggestions come from the topic and the pasted text: capitalized names and product-like words it finds.
      const suggest = () => {
        if (!M.topic.trim()) { M.err = 'Topic or industry is required'; return draw(); }
        const g = S.glossaries.find((x) => x.name === M.into);
        const words = [...new Set((`${M.text} `).match(/\b[A-Z][A-Za-z0-9]+(?:[ -][A-Z][A-Za-z0-9]+)*\b/g) || [])].filter((w) => w.length > 2 && !/^(The|This|And|Our|We|Before|First|Second|Third|Good|Today|If|Thank|For|In|On|With|You|It)$/.test(w));
        const base = words.length ? words : ['Keynote', 'Q&A', 'Breakout session'];
        M.sugg = base.slice(0, Math.min(M.n, 12)).map((w) => ({ term: w, on: !g.items.some((x) => x.term.toLowerCase() === w.toLowerCase()), have: g.items.some((x) => x.term.toLowerCase() === w.toLowerCase()) }));
        S.gl.daily += M.sugg.length; log('click', `Generate terms (${M.sugg.length} suggested)`); M.err = ''; draw();
      };
      const add = () => {
        const g = S.glossaries.find((x) => x.name === M.into); const pick = M.sugg.filter((x) => x.on && !x.have);
        pick.forEach((x) => g.items.push(M.act === 'tr' ? { term: x.term, act: 'tr', tr: { English: x.term } } : { term: x.term, act: M.act, lang: M.lang }));
        touch(g); log('save', `Added ${pick.length} generated term${pick.length === 1 ? '' : 's'} (${ACT[M.act][0]}) to ${g.name}`); toastK(`${pick.length} terms added`); S.modal = null; draw();
      };
      if (M.sugg) {
        return modal('Generate terms with AI', [h('p', { class: 'k-mini' }, 'Review the suggestions: edit or deselect any term before you add them. Terms already in your glossary are skipped.'),
          h('div', { class: 'k-sugg' }, M.sugg.map((x) => h('label', { class: `k-check ${x.have ? 'off' : ''}` }, h('input', { type: 'checkbox', checked: x.on && !x.have, disabled: x.have, on: { change: (e) => { x.on = e.target.checked; } } }), ' ', x.term, x.have ? h('small', { class: 'k-mini' }, ' already in the glossary') : null))),
          h('small', { class: 'k-mini' }, 'AI suggestions can contain errors: review each one.')], [['Back', () => { M.sugg = null; draw(); }, 'ghost'], ['Add terms', add]]);
      }
      return modal('Generate terms with AI', [h('p', { class: 'k-mini' }, 'Describe your topic and KUDO will suggest relevant glossary terms. Terms already in your glossary will be automatically skipped.'),
        row('Glossary action', actSeg(['rec', 'tr', 'dnt']), h('small', { class: 'k-mini' }, ACT[M.act][2])),
        row(M.act === 'tr' ? 'Glossary language(s)' : 'Speaking language', select(GLANGS.slice(1), M.lang === 'All languages' ? 'English' : M.lang, (v) => { M.lang = v; })),
        row('Topic or industry *', h('input', { class: 'k-in', value: M.topic, placeholder: 'eg. International patent law conference', on: { input: (e) => { M.topic = e.target.value; } } })),
        row(h('span', null, 'Number of terms ', h('small', { class: 'k-mini' }, `(Daily limit: ${S.gl.daily} / 1,000 used)`)), h('div', { class: 'k-row' }, h('input', { type: 'range', min: 10, max: 100, value: M.n, on: { input: (e) => { M.n = Number(e.target.value); e.target.nextSibling.textContent = `${M.n} terms`; } } }), h('b', null, `${M.n} terms`))),
        row(h('span', null, 'Reference sources ', h('small', { class: 'k-mini' }, '– optional')), h('div', { class: 'k-row' }, h('button', { class: 'k-btn soft on', type: 'button' }, 'Add text'), h('button', { class: 'k-btn soft', type: 'button', disabled: true }, 'Add file'), h('button', { class: 'k-btn soft', type: 'button', disabled: true }, 'Add URL')),
          h('textarea', { class: 'k-in', rows: 3, placeholder: 'Paste an agenda, brief, or document excerpt – KUDO will extract terms from your actual content for more precise results.', on: { input: (e) => { M.text = e.target.value; } } }, M.text)),
        row('Add to glossary', gsel()), err], [['Cancel', close, 'ghost'], ['Generate terms', suggest]]);
    }
    return null;
  }
  // The meeting's My glossaries tab: one glossary per meeting; terms counted only in the meeting's languages.
  const meetingLangs = (m) => new Set([...m.speakers, ...m.translations].map((l) => l.replace(/ \(.*\)$/, '')));
  const inMeeting = (t, m) => { const L = meetingLangs(m); return t.act === 'tr' ? Object.keys(t.tr).filter((l) => L.has(l)).length >= 2 : t.lang === 'All languages' || m.speakers.includes(t.lang); };
  function glossaryTable() {
    const m = S.meeting;
    const used = S.glossaries.find((g) => g.name === m.glossary) || S.glossaries.find((g) => g.def);
    const n = (a) => (used.hidden?.[a] || 0) + used.items.filter((t) => t.act === a && inMeeting(t, m)).length;
    const menu = (g) => S.menu === `g:${g.name}` ? h('div', { class: 'k-menu right' }, h('button', { type: 'button', on: { click: () => { S.modal = { kind: 'gconfirm-m', g }; S.menu = null; draw(); } } }, 'Use for this meeting'),
      h('button', { type: 'button', on: { click: () => { S.modal = { kind: 'gconfirm', g, def: true }; S.menu = null; draw(); } } }, 'Set as default for all meetings')) : null;
    return [gFilters(S.glossaries, false), h('input', { class: 'k-in k-search', style: 'margin:8px 0', placeholder: 'Search glossaries...' }),
      h('div', { class: 'k-intm' }, h('span', null, 'Terms in this meeting'), ...ACT_ORDER.map((a) => h('span', { class: 'k-gchip sm', title: ACT[a][0] }, ic(ACT[a][1], 12), `${n(a)} / ${LIMIT[a].toLocaleString('en-US')}`))),
      h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['Glossary name', 'Terms', 'Actions', ''].map((x) => h('th', null, x)))),
        h('tbody', null, S.glossaries.map((g) => h('tr', null, h('td', null, h('b', null, g.name), used === g && m.glossary ? h('span', { class: 'k-tag green' }, 'Use for this meeting') : null, g.def ? h('span', { class: 'k-tag' }, 'Default glossary') : null),
          h('td', null, String(gTotal(g))), h('td', null, actChips(g)),
          h('td', { class: 'k-rel' }, h('button', { class: 'k-dots', type: 'button', 'aria-label': `Menu for ${g.name}`, on: { click: () => { S.menu = S.menu === `g:${g.name}` ? null : `g:${g.name}`; log('click', `Glossary menu: ${g.name}`); draw(); } } }, '⋮'), menu(g)))))),
      pager(S.glossaries.length)];
  }
  function usageScreen() {
    return shell(h('h1', { class: 'k-h1' }, 'Usage & analytics'), h('div', { class: 'k-grid2' }, h('div', { class: 'k-panel' }, h('h3', null, 'Platform hours'), h('div', { class: 'k-big' }, '412.5', h('small', null, ' / 500 available')), h('div', { class: 'k-bar' }, h('i', { style: 'width:82%' }))),
      h('div', { class: 'k-panel' }, h('h3', null, 'This billing cycle'), h('div', { class: 'k-stats' }, ...[['Completed', '38'], ['Upcoming', '4'], ['Booked', '52 h 30 m'], ['Consumed', '41 h 10 m']].map(([k, v]) => h('div', null, h('small', null, k), h('b', null, v)))))),
      h('section', { class: 'k-card', style: 'margin-top:14px' }, h('b', null, 'Meetings this cycle'), h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['Meeting', 'Date', 'Duration', 'Languages'].map((x) => h('th', null, x)))), h('tbody', null, [['Q3 Board Review', '19 Nov 2026', '1 h 02 m', '2'], ['Weekly Partner Sync', '20 Nov 2026', '31 m', '2'], ['Sales Kick-off', '12 Nov 2026', '2 h 15 m', '4']].map((r) => h('tr', null, r.map((c) => h('td', null, c))))))));
  }

  // ---------------------------------------------------------------- the meeting form (new AI, new HI, edit)
  function startForm(kind) {
    S.menu = null; log('click', `New meeting: ${kind === 'ai' ? 'AI speech translation' : 'Human interpretation'}`);
    S.form = { day: TODAY, time: '14:00', kind, name: '', type: 'speech', speakers: [], translations: [], sign: [], detect: false, recording: true, autoRecord: false, hosts: [], external: false, platform: '', link: '', recurring: false, every: 1, unit: 'day(s)', prep: '0 minutes', aiAssist: false, adv: advDefaults(), advOpen: false, defaults: false };
    go(kind === 'ai' ? 'new-ai' : 'new-hi', kind === 'ai' ? 'New AI speech translation meeting' : 'New Human interpretation meeting');
  }
  const advDefaults = () => ({ size: 'small', desktop: 'off', widget: true, autoFloor: true, projection: false, speaking: 'open', mics: 1, poo: false, raise: true, camera: true, stream: 'av', invite: 'links', viewerAuth: false, pin: false, pinSend: 'link', audioMgr: false, audioMode: 'both', pro: false });
  function picker(id, list, selected, { locked = false, onChange } = {}) {
    const open = S.picker === id;
    const input = h('input', { class: 'k-pick-in', placeholder: selected.length ? '' : 'Select an option', disabled: locked, on: { input: (e) => { S.pq = e.target.value; drawList(); } } });
    const listBox = h('div', { class: 'k-pick-list' });
    const drawList = () => listBox.replaceChildren(...list.filter((l) => !selected.includes(l) && l.toLowerCase().includes((S.pq || '').toLowerCase())).map((l) => h('button', { type: 'button', on: { mousedown: (e) => { e.preventDefault(); selected.push(l); S.pq = ''; log('pick', `${id}: ${l}`); onChange?.(l); draw(); } } }, l)));
    drawList();
    const box = h('div', { class: `k-pick ${locked ? 'locked' : ''} ${open ? 'open' : ''}`, 'data-pick': id, on: { click: () => { if (locked) { log('locked', `${id} is locked`); S.flags[`locked_${id}`] = true; toastK('This setting cannot be changed once the meeting has started'); return; } if (S.picker !== id) { S.picker = id; draw(); app.querySelector(`[data-pick="${id}"] input`)?.focus(); } } } },
      h('div', { class: 'k-pick-chips' }, selected.map((l) => h('span', { class: 'k-lchip' }, locked ? null : h('button', { type: 'button', on: { click: (e) => { e.stopPropagation(); selected.splice(selected.indexOf(l), 1); log('remove', `${id}: ${l}`); draw(); } } }, '×'), l)), input), h('span', { class: 'k-caret' }, '▾'));
    return h('div', { class: 'k-pick-wrap' }, box, open && !locked ? listBox : null, selected.length && !locked ? h('button', { class: 'k-link small', type: 'button', on: { click: () => { selected.length = 0; draw(); } } }, 'Clear all languages') : null);
  }
  function advancedBlock(f, editing, live) {
    const a = f.adv, created = 'This setting cannot be changed once the meeting has been created', starts = 'This setting cannot be changed once the meeting starts';
    const lockC = editing, lockS = live;
    return h('div', { class: 'k-adv' },
      warn(created), row('Meeting type', radio('size', [['small', 'Small - Optimised for interactive meetings'], ['large', 'Large - Optimised for broadcasting']], a.size, set(a, 'size', 'Meeting type'), lockC)),
      warn(created), row('Language Access Desktop App', radio('desk', [['on', 'On'], ['off', 'Off']], a.desktop, set(a, 'desktop', 'Language Access Desktop App'), lockC)),
      row('Mobile link and iframe widget', toggle(a.widget, null, set(a, 'widget', 'Mobile link and iframe widget')), a.widget ? h('div', null, check(a.autoFloor, 'Enable auto-floor', set(a, 'autoFloor', 'Auto-floor')), check(a.projection, 'Enable horizontal screen projection', set(a, 'projection', 'Horizontal screen projection'))) : null),
      warn(starts), row('Your logo', h('button', { class: 'k-link', type: 'button', on: { click: () => { log('click', 'Upload logo'); a.logo = true; toastK('Logo uploaded'); draw(); } } }, a.logo ? 'logo.png  ×' : '↑ Upload logo')),
      row('Speaking mode', radio('speak', [['open', 'Open microphone'], ['rts', 'Request-to-speak']], a.speaking, set(a, 'speaking', 'Speaking mode'), lockS),
        a.speaking === 'rts' ? h('div', { class: 'k-sub' }, h('span', null, 'Number of active mics '), select(Array.from({ length: 20 }, (_, i) => i + 1), a.mics, set(a, 'mics', 'Number of active mics'), 'sm'), h('span', null, '  Point of order request '), toggle(a.poo, null, set(a, 'poo', 'Point of order request'))) : null),
      row('Raise hand', toggle(a.raise, null, set(a, 'raise', 'Raise hand'))),
      row('Mobile application settings', h('div', { class: 'k-sub' }, h('span', null, "Participants' camera access "), toggle(a.camera, null, set(a, 'camera', 'Camera access'))), h('div', { class: 'k-sub' }, h('span', null, "Participant's live stream "), radio('stream', [['av', 'Deliver audio and video'], ['a', 'Deliver audio only']], a.stream, set(a, 'stream', 'Live stream')))),
      warn(starts), row('Invite method', radio('invite', [['links', 'Shareable links and user invites'], ['pre', 'Pre-approved users']], a.invite, set(a, 'invite', 'Invite method'), lockS), a.invite === 'pre' ? h('div', { class: 'k-sub' }, h('span', null, 'Viewer authentication '), toggle(a.viewerAuth, null, set(a, 'viewerAuth', 'Viewer authentication'))) : null),
      warn("You can't enable it after the meeting starts. Once enabled, it can't be turned off"), row('PIN protection', toggle(a.pin, null, set(a, 'pin', 'PIN protection'), lockS), a.pin ? radio('pinsend', [['link', 'Send PIN with the invite link'], ['sep', 'Send PIN separately']], a.pinSend, set(a, 'pinSend', 'Send PIN')) : null),
      warn(created), row('Audio manager', toggle(a.audioMgr, null, set(a, 'audioMgr', 'Audio manager'), lockC), h('small', { class: 'k-mini' }, 'Enable on-site and online participants to join the meeting'),
        a.audioMgr ? h('div', null, h('div', { class: 'k-warn strong' }, 'Remember to add an Audio manager (in the Users tab) before the start of your meeting.'), radio('amode', [['both', 'On-Site And Online Participants Join Via KUDO'], ['online', 'Online Participants Only Join Via KUDO']], a.audioMode, set(a, 'audioMode', 'Audio manager mode'), lockC), h('small', { class: 'k-mini' }, 'Suitable for when you have a mix of online and on-site participants')) : null),
      row('Professional services', toggle(a.pro, null, set(a, 'pro', 'Professional services'))));
  }
  function calendar(f) {
    const [y, mo] = S.cal.split('-').map(Number), first = new Date(y, mo - 1, 1), days = new Date(y, mo, 0).getDate();
    const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
    const iso = (d) => `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const shift = (n) => { const d = new Date(y, mo - 1 + n, 1); S.cal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; draw(); };
    return h('div', { class: 'k-cal' }, h('div', { class: 'k-rowsp' }, h('button', { type: 'button', on: { click: () => shift(-1) } }, '‹'), h('b', null, `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mo - 1]} ${y}`), h('button', { type: 'button', on: { click: () => shift(1) } }, '›')),
      h('div', { class: 'k-calgrid' }, ...['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => h('small', null, d)), ...cells.map((d) => (d ? h('button', { type: 'button', disabled: iso(d) < TODAY, class: iso(d) === f.day ? 'on' : '', on: { click: () => { f.day = iso(d); S.cal = null; log('change', `Date: ${fmtForm(f.day)}`); draw(); } } }, String(d)) : h('span')))));
  }
  function formScreen(mode) {
    const editing = mode === 'edit', f = S.form, live = editing && S.meeting.status === 'live', hi = f.kind === 'hi';
    const name = h('input', { class: 'k-in', value: f.name, placeholder: 'Enter your meeting title', on: { input: (e) => { f.name = e.target.value; }, change: (e) => log('input', `Meeting name: ${e.target.value}`) } });
    const hostEmail = h('input', { class: 'k-in', placeholder: 'Email' });
    const created = 'This setting cannot be changed once the meeting has been created', starts = 'This setting cannot be changed once the meeting starts';
    const form = h('div', { class: 'k-form' }, h('h2', null, editing ? 'Edit a meeting' : hi ? 'Human interpretation meeting' : 'AI speech translation meeting'),
      row('Meeting name *', name, h('div', { class: 'k-mini' }, h('span', { class: 'k-link' }, 'Add description'))),
      row(hi ? 'Date/Time *' : 'Date/time *', h('div', { class: 'k-dt' }, h('div', null, h('small', null, 'Start date/time'), h('button', { class: 'k-in fake k-click', type: 'button', on: { click: () => { S.cal = S.cal ? null : (f.day || TODAY).slice(0, 7); log('click', 'Start date'); draw(); } } }, ic('cal', 14), fmtForm(f.day || TODAY)), h('label', { class: 'k-in k-time' }, ic('clock', 14), h('select', { 'aria-label': 'Start time', on: { change: (e) => { f.time = e.target.value; log('change', `Start time: ${ampm(f.time)}`); draw(); } } }, KTIMES.map((t) => h('option', { value: t, selected: (f.time || '14:00') === t }, ampm(t).replace(/^0/, ''))))), S.cal ? calendar(f) : null), h('div', null, h('small', null, 'End date/time'), h('span', { class: 'k-in fake k-fixed', title: 'Same day as the start', 'aria-disabled': 'true' }, ic('cal', 14), fmtForm(f.day || TODAY)), h('span', { class: 'k-in fake k-fixed', title: 'One hour after the start', 'aria-disabled': 'true' }, ic('clock', 14), ampm(plus1(f.time || '14:00')).replace(/^0/, '')))),
        h('div', { class: 'k-mini' }, h('span', { class: 'k-link' }, 'Change time zone (CET)'), '   ', check(!!f.force, 'Force close meeting', set(f, 'force', 'Force close meeting')))),
      editing ? null : row('Recurring meeting', toggle(f.recurring, null, set(f, 'recurring', 'Recurring meeting')), f.recurring ? h('div', { class: 'k-sub' }, h('span', null, 'Repeat every '), select([1, 2, 3, 4], f.every, set(f, 'every', 'Repeat every'), 'sm'), select(['day(s)', 'week(s)', 'month(s)'], f.unit, set(f, 'unit', 'Repeat unit'), 'sm'), h('span', null, '  Ends '), select(['On this day', 'After'], 'On this day', set(f, 'ends', 'Ends'), 'sm'), h('span', { class: 'k-in fake' }, ic('cal', 14), 'Select date')) : null),
      hi ? row(h('span', null, 'Preparation time', h('small', { class: 'k-mini' }, ' Optional')), select(['0 minutes', '15 minutes', '30 minutes', '45 minutes', '60 minutes', '2 hours'], f.prep, set(f, 'prep', 'Preparation time'), 'sm')) : null,
      hi ? null : warn(created),
      hi ? null : row('Translation type', ...[['speech', 'AI speech & captions', 'Offer multilingual audio, captions, recording, transcriptions, and AI customization for greater accuracy.'], ['captions', 'AI captions only', 'Supports multilingual closed captioning only, with enhanced display speed. This mode does not support AI customization features.']].map(([k, t, d]) =>
        h('label', { class: `k-type ${f.type === k ? 'on' : ''} ${editing ? 'dis' : ''}` }, h('input', { type: 'radio', name: 'ttype', checked: f.type === k, disabled: editing, on: { change: () => { f.type = k; f.speakers = f.speakers.filter((l) => (k === 'captions' ? TRANSLATION : SPEAKER).includes(l)); log('choose', `Translation type: ${t}`); draw(); } } }), h('span', { class: 'k-type-ic' }, ic(k === 'speech' ? 'speaker' : 'cc', 22)), h('span', null, h('b', null, t), h('small', null, d))))),
      hi ? row('Languages', h('small', null, 'Spoken language(s)'), picker('Spoken language', SPEAKER, f.speakers, { locked: live }), h('small', null, 'Sign language(s)'), picker('Sign language', SIGN, f.sign, { locked: live }))
        : row('Languages', h('small', null, 'Speaker language(s)'), picker('Speaker language', f.type === 'captions' ? TRANSLATION : SPEAKER, f.speakers, { locked: live, onChange: (l) => { const t = f.type === 'captions' ? l : l === 'English' ? 'English (US)' : TRANSLATION.find((x) => x === l || x.startsWith(`${l} (`)); if (t && !f.translations.includes(t)) f.translations.unshift(t); } }),
          toggle(f.detect, 'Detect language automatically', set(f, 'detect', 'Detect language automatically'), live), h('small', { class: 'k-mini' }, 'Up to 10 speaker languages, accuracy may be affected'), h('small', null, 'Translation language(s)'), picker('Translation language', TRANSLATION, f.translations)),
      warn(created),
      row(h('span', null, 'External meeting: Using KUDO on another platform?', h('span', { class: 'k-tip', tabindex: 0, title: 'KUDO automatically joins your chosen 3rd party meeting platform to capture the audio / video and provide AI-powered speech translation via the Mobile Link. To ensure the KUDO bot (audio/video receiver) joins at the beginning, make sure the KUDO meeting start time matches the start time on the meeting platform.' }, ' ⓘ')), toggle(f.external, null, set(f, 'external', 'External meeting'), editing),
        f.external ? h('div', null, h('small', null, 'Meeting platform *'), select([['', 'Please select'], 'Microsoft Teams', 'Google Meet', 'Zoom', 'Webex'], f.platform, set(f, 'platform', 'Meeting platform')), h('div', { class: 'k-rowsp' }, h('small', null, 'Meeting link *'), sc.apps?.includes('vmeet') ? pasteSel((t) => { f.link = t; log('input', 'Meeting link'); draw(); }) : null), h('input', { class: 'k-in', placeholder: 'Enter your meeting link', value: f.link, on: { change: (e) => { f.link = e.target.value; log('input', 'Meeting link'); } } })) : null),
      hi ? warn(starts) : null, hi ? row('AI Assist & Transcripts', toggle(f.aiAssist, null, (v) => { if (v) { S.modal = { kind: 'aiassist' }; log('click', 'AI Assist & Transcripts on'); draw(); } else set(f, 'aiAssist', 'AI Assist & Transcripts')(false); }, live)) : null,
      editing || f.external ? null : row(h('span', null, 'Host', h('small', { class: 'k-mini' }, ' Optional')), ...f.hosts.map((x) => h('div', { class: 'k-hostrow' }, ic('user', 14), x)), h('button', { class: 'k-link', type: 'button', on: { click: () => { S.modal = { kind: 'addhost' }; log('click', '+ Add host'); draw(); } } }, '+ Add host'), h('small', { class: 'k-mini' }, 'Max. 2 hosts per meeting')),
      warn(starts),
      row(hi ? 'Recording' : 'Recording and transcript', toggle(f.recording, null, set(f, 'recording', 'Recording'), live), check(f.autoRecord, 'Automatically record this meeting when it starts', (v) => { f.autoRecord = v; log('toggle', `Automatically record: ${v}`); }, live || !f.recording)),
      f.advOpen ? advancedBlock(f, editing, live) : null,
      h('div', { class: 'k-formfoot' }, h('button', { class: 'k-link', type: 'button', on: { click: () => { f.advOpen = !f.advOpen; log('click', f.advOpen ? 'Advanced settings' : 'Less settings'); if (f.advOpen && !RELEVANT.has('advanced')) detour('Advanced settings'); draw(); } } }, f.advOpen ? 'Less settings ▴' : 'Advanced settings ▾'),
        h('div', { class: 'k-row' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { log('click', 'Cancel'); go(editing ? 'meeting' : 'home', 'Cancel'); } } }, 'Cancel'),
          h('button', { class: 'k-btn', type: 'button', on: { click: () => (editing ? update() : save()) } }, editing ? 'Update' : 'Save'))),
      editing ? null : h('div', { class: 'k-defaults' }, toggle(f.defaults, 'Save settings as default for future meetings', set(f, 'defaults', 'Save settings as default')), h('small', { class: 'k-mini' }, 'Meeting name, description, date/time, recurrence, host, logo, and meeting integration settings are not saved as default.')));
    const extra = S.modal?.kind === 'aiassist' ? modal('AI Assist & Transcripts disclaimer', [h('p', { class: 'k-mini' }, 'AI Assist & Transcripts provides real-time captions in the source language to support interpreters. These captions are automatically generated and may contain inaccuracies. KUDO and its interpreters are not responsible for any errors or omissions.')], [['Cancel', () => { S.modal = null; log('click', 'AI Assist disclaimer: Cancel'); draw(); }, 'ghost'], ['Ok', () => { f.aiAssist = true; S.modal = null; log('toggle', 'AI Assist & Transcripts: true'); draw(); }]])
      : S.modal?.kind === 'editconfirm' ? modal('Are you sure you want to edit this meeting?', [h('div', { class: 'k-kv' }, ...[['Meeting title', f.name], ['Start date', `${fmtForm(f.day || TODAY)}, ${ampm(f.time || '14:00')}`], ['End date', `${fmtForm(f.day || TODAY)}, ${ampm(plus1(f.time || '14:00'))}`], ['Timezone', 'Brussels']].map(([k, v]) => h('div', null, h('b', null, k), h('span', null, v)))),
        h('p', { class: 'k-mini' }, "If you invited attendees by sending invite links or through calendar don't forget to let them know about the update."), check(S.modal.notify !== false, 'Send a notification email about the update to the users who were added to the meeting in KUDO interface', (v) => { S.modal.notify = v; })],
        [['Cancel', () => { S.modal = null; draw(); }, 'ghost'], ['Edit Meeting', () => { log('click', `Edit Meeting (notify: ${S.modal.notify !== false})`); S.modal = null; update(true); }]]) : null;
    return shell(form, h('div', { class: 'k-terms' }, ic('help', 14), ' By continuing to use KUDO, you agree to our ', h('span', { class: 'k-link' }, 'Terms and Conditions')), extra, S.modal?.kind === 'addhost' ? modal('Add host', [row('Email', hostEmail)], [['Close', () => { S.modal = null; draw(); }, 'ghost'], ['Next', () => { const v = hostEmail.value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return toastK('Enter a valid email'); if (f.hosts.length >= 2) return toastK('Max. 2 hosts per meeting'); f.hosts.push(v); S.modal = null; log('input', `Host added in the form: ${v}`); draw(); }]]) : null);
  }
  const modal = (title, body, actions) => h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal' }, h('div', { class: 'k-modal-h' }, h('b', null, title), h('button', { type: 'button', on: { click: () => { S.modal = null; draw(); } } }, '×')), ...body,
    h('div', { class: 'k-row end' }, actions.map(([l, fn, cls]) => h('button', { class: `k-btn ${cls || ''}`, type: 'button', on: { click: fn } }, l)))));
  function save() {
    const f = S.form;
    if (!f.name.trim()) return toastK('Meeting name is required');
    if (!f.speakers.length || (f.kind === 'ai' && !f.translations.length)) return toastK('Choose the languages');
    if (f.external && (!f.platform || !f.link)) return toastK('Choose the meeting platform and paste the meeting link');
    S.meeting = { day: f.day || TODAY, time: f.time || '14:00', kind: f.kind, name: f.name.trim(), type: f.kind === 'ai' ? f.type : 'hi', speakers: [...f.speakers], translations: f.kind === 'ai' ? [...f.translations] : [], sign: [...f.sign], recording: f.recording, autoRecord: f.autoRecord, external: f.external, platform: f.external ? f.platform : '', link: f.external ? f.link.trim() : '', force: !!f.force, detect: !!f.detect, adv: { ...f.adv }, prep: f.prep, aiAssist: f.aiAssist,
      participants: f.hosts.map((e) => ({ email: e, name: e.split('@')[0], role: 'Host', via: 'form' })), operators: [], viewers: [], polls: [], files: [], status: 'scheduled', glossary: null,
      av: { res: 'Auto (adaptive)', fps: 'Auto (adaptive)', bitrate: 'Auto (adaptive)', stereo: false, level: 50, processing: true },
      features: { lobby: false, lobbyP: false, lobbyV: false, users: true, docs: true, msg: true, polls: true, request: false, share: true } };
    S.mine = S.meeting; S.flags.created = [...(S.flags.created || []), f.kind];
    log('save', 'Save: meeting created', { meeting: { kind: f.kind, name: S.meeting.name, speakers: S.meeting.speakers, translations: S.meeting.translations, autoRecord: f.autoRecord } });
    go('meeting', 'Meeting created'); toastK('Meeting scheduled successfully');
  }
  function update(confirmed) {
    const f = S.form, m = S.meeting;
    if (m.status === 'scheduled' && !confirmed) { S.modal = { kind: 'editconfirm' }; log('click', 'Update'); draw(); return; }
    const added = f.translations.filter((l) => !m.translations.includes(l)), removed = m.translations.filter((l) => !f.translations.includes(l));
    m.translations = [...f.translations]; m.name = f.name.trim() || m.name; Object.assign(m.adv, f.adv);
    if (m.status !== 'live') { m.time = f.time || m.time || '14:00'; m.speakers = [...f.speakers]; m.autoRecord = f.autoRecord; m.recording = f.recording; m.sign = [...f.sign]; m.aiAssist = f.aiAssist; m.prep = f.prep; m.force = !!f.force; m.detect = !!f.detect; if (m.external) { m.platform = f.platform; m.link = (f.link || '').trim(); } if (f.day && f.day !== m.day) log('change', `Meeting moved to ${fmtForm(f.day)}`); m.day = f.day; }
    if (added.length && m.status === 'live') { m.pendingRestart = true; F().liveAdded = [...(F().liveAdded || []), ...added]; }
    if (added.length && m.status === 'scheduled') F().addedBeforeStart = [...(F().addedBeforeStart || []), ...added];
    if (removed.length) F().removed = [...(F().removed || []), ...removed];
    log('save', `Update: ${added.length ? `added ${added.join(', ')}` : 'no new language'}${removed.length ? `, removed ${removed.join(', ')}` : ''}`);
    go('meeting', 'Meeting updated'); toastK('Meeting updated successfully');
  }

  // ---------------------------------------------------------------- the meeting page and its tabs
  const TAB_OF = { meeting: 'overview', users: 'users', participants: 'users', operators: 'users', viewers: 'users', polls: 'content', 'poll-new': 'content', poll: 'content', files: 'content', messages: 'content', recordings: 'content', av: 'settings', features: 'settings', broadcast: 'settings', rtmp: 'settings', interpreters: 'users', audiomgrs: 'users', mglossaries: 'glossaries', stats: 'stats' };
  const tabs = () => {
    const m = S.meeting, cur = TAB_OF[S.screen];
    const menu = (k, label, items) => h('span', { class: 'k-tabw' }, h('button', { class: `k-tab ${cur === k ? 'on' : ''}`, type: 'button', on: { click: () => { S.menu = S.menu === k ? null : k; log('click', `${label} menu`); draw(); } } }, `${label} ▾`),
      S.menu === k ? h('div', { class: 'k-menu' }, items.filter(Boolean).map(([l, fn, dis]) => h('button', { type: 'button', disabled: !!dis, class: dis ? 'dis' : '', on: { click: fn } }, l))) : null);
    return h('div', { class: 'k-mhead' }, h('div', { class: 'k-mtitle' }, h('h2', null, m.name), h('span', { class: `k-chip ${m.status}` }, m.status.toUpperCase())),
      h('nav', { class: 'k-tabs' }, h('button', { class: `k-tab ${cur === 'overview' ? 'on' : ''}`, type: 'button', on: { click: () => go('meeting', 'Overview') } }, 'Overview'),
        menu('users', 'Users', [['All users', () => go('users', 'Users: All users')], ['Participants', () => go('participants', 'Users: Participants')], ['Operators', () => go('operators', 'Users: Operators')], ['Viewers', () => go('viewers', 'Users: Viewers')], m.kind === 'hi' ? ['Interpreters', () => go('interpreters', 'Users: Interpreters')] : null, m.adv?.audioMgr ? ['Audio Managers', () => go('audiomgrs', 'Users: Audio Managers')] : null]),
        menu('content', 'Content', [['Polls', () => go('polls', 'Content: Polls')], ['Files', () => go('files', 'Content: Files')], m.status !== 'scheduled' ? ['Messages', () => go('messages', 'Content: Messages')] : null, ['Recordings & transcripts', () => go('recordings', 'Content: Recordings & transcripts')]]),
        menu('settings', 'Settings', [['AV configurations', () => go('av', 'Settings: AV configurations')], ['Meeting features', () => go('features', 'Settings: Meeting features')], ['Broadcast', () => go('broadcast', 'Settings: Broadcast')]]),
        h('button', { class: `k-tab ${cur === 'glossaries' ? 'on' : ''}`, type: 'button', on: { click: () => go('mglossaries', 'My glossaries (meeting)') } }, 'My glossaries'),
        m.status === 'finished' ? h('button', { class: `k-tab ${cur === 'stats' ? 'on' : ''}`, type: 'button', on: { click: () => go('stats', 'Meeting statistics') } }, 'Meeting statistics') : null));
  };
  // Links: each meeting has its own IDs. Copying puts the item on the sandbox clipboard; "Reply to the client" sends it.
  let idSeq = 0;
  const idsOf = (m) => (m.ids = m.ids || (() => { const n = String(219330417 + 111 * (idSeq++)).padStart(9, '0'); return { p: `240${n}`, o: `480${n}`, v: `770${n}`, i: `330${n}` }; })());
  const LINK = {
    participant: (m) => `https://live.kudoway.eu/k8/${idsOf(m).p}`, operator: (m) => `https://live.kudoway.eu/k8/${idsOf(m).o}`, viewer: (m) => `https://live.kudoway.eu/k8/${idsOf(m).v}`,
    interpreter: (m) => `https://live.kudoway.eu/ad/${idsOf(m).i}`, mobile: (m) => `https://audio-widget.kudoway.com/${idsOf(m).v}`,
    iframe: (m) => `<iframe name="KUDO Widget" src="https://audio-widget.kudoway.com/${idsOf(m).v}" width="375px" height="500px" style="border:0px #fff none;" allowfullscreen></iframe>`,
    'wcode-real time': (m) => `<div id="kudo_wrapper" class="kudo-widget"></div><script src="https://kudo-widget.example/live/main.js"></script><script>window.mid = "${idsOf(m).v}"</script>`,
    'wcode-broadcasting': (m) => `<div id="kudo_wrapper" class="kudo-widget"></div><script src="https://kudo-widget.example/hls/main.js"></script><script>window.mid = "${idsOf(m).v}"</script>`,
    qr: (m) => `QR code (PNG) for ${m.name}`,
  };
  const LABEL = { participant: 'Participant/Speaker link', operator: 'Operator link', viewer: 'Viewer-Only link', interpreter: 'Interpreter link', mobile: 'Mobile Link', iframe: 'iframe widget code', 'wcode-real time': 'Widget code (Real time stream)', 'wcode-broadcasting': 'Widget code (Broadcasting)', qr: 'QR code image' };
  S.clip = [];
  const copy = (kind, m = S.meeting) => {
    const item = { kind, meeting: m, text: LINK[kind](m), label: `${LABEL[kind]}, ${m.name}` };
    S.clip = [item, ...S.clip.filter((c) => !(c.kind === kind && c.meeting === m))].slice(0, 12);
    try { if (kind !== 'qr') navigator.clipboard?.writeText(item.text).catch(() => {}); } catch { /* the sandbox list below still has it */ }
    log('copy', `Copied ${LABEL[kind]} of ${m.name}`);
    if (!sc.links && !kind.startsWith('wcode') && m === S.meeting) detour(`Copied the ${LABEL[kind]}`);
    if (kind === 'qr') toastK('QR code downloaded'); else toastK('Copy Successful! Copied!');
  };
  const openLink = (role) => { log('click', `Opened the ${LABEL[role]}`); go('preview', `Preview: ${LABEL[role]}`, { pv: { role, m: S.meeting, step: role === 'participant' || role === 'interpreter' ? 'lobby' : role === 'operator' ? 'audio' : role === 'mobile' ? 'welcome' : 'room', panel: null, lang: role === 'mobile' ? null : 'Original audio' } }); };
  const linkBox = (label, role, extra) => h('div', { class: 'k-lbox' }, h('div', { class: 'k-rowsp' }, h('b', null, label), extra || null),
    h('div', { class: 'k-linkrow' }, h('button', { class: 'k-copy', type: 'button', title: 'Copy', on: { click: () => copy(role) } }, LINK[role](S.meeting).replace(/^https:\/\//, 'https://').slice(0, 34) + '…'),
      h('button', { class: 'k-open', type: 'button', title: 'Open link', 'aria-label': `Open the ${label} link`, on: { click: () => openLink(role) } }, '↗')),
    role === 'mobile' ? null : h('div', { class: 'k-rowsp' }, h('span', { class: 'k-mini' }, 'Add to calendar:'), h('span', null, ...['Google', 'Outlook'].map((c) => h('button', { class: 'k-cal-ic', type: 'button', title: c, on: { click: () => { detour(`Add to calendar (${c}): ${label}`); toastK(`${c} calendar invite downloaded`); } } }, ic('cal', 12))))));
  const links = () => (['finished', 'canceled'].includes(S.meeting.status) ? h('aside', { class: 'k-links' }, h('p', { class: 'k-mini' }, 'The meeting is finished. The invite links are not available.'))
    : h('aside', { class: 'k-links' }, h('h4', null, ic('link'), ' KUDO meeting links ', h('small', { class: 'k-click', on: { click: () => { ['participant', 'operator', 'viewer'].forEach((k) => copy(k)); log('click', 'Copy all links'); } } }, 'Copy all links')),
      linkBox('Participant/Speaker', 'participant'), S.meeting.kind === 'hi' ? linkBox('Interpreter', 'interpreter') : null, linkBox('Operator', 'operator'),
      linkBox('Viewer-Only', 'viewer', h('span', { class: 'k-rel' }, h('button', { class: 'k-link small', type: 'button', on: { click: () => { S.menu = S.menu === 'wcode' ? null : 'wcode'; log('click', 'Copy widget code'); draw(); } } }, 'Copy widget code ▾'),
        S.menu === 'wcode' ? h('div', { class: 'k-menu right' }, ...[['Real time stream *', 'real time'], ['Broadcasting **', 'broadcasting']].map(([t, k]) => h('button', { type: 'button', on: { click: () => { S.menu = null; S.wcode = k; if (S.meeting === S.mine) S.flags.wcodes = [...(S.flags.wcodes || []), k]; copy(`wcode-${k}`); draw(); } } }, t))) : null)),
      h('h4', null, 'KUDO language access'),
      h('div', { class: 'k-lbox' }, h('b', null, 'iframe widget'), h('button', { class: 'k-copy', type: 'button', on: { click: () => copy('iframe') } }, '<iframe name="KUDO Widget"…')),
      linkBox('Mobile Link', 'mobile'),
      h('div', { class: 'k-lbox k-qr' }, h('span', null, 'Download QR code'), h('button', { class: 'k-qrbox', type: 'button', title: 'Download QR code', on: { click: () => copy('qr') } }))));

  // The Mobile Link page, from the screen recordings of 4 Dec 2026 (AI speech & captions and AI captions only):
  // before the start an hourglass; once live, Welcome and the language, then the bar (Voice, Captions, Audio,
  // Leave; no Voice in AI captions only), the captions with Aa (Caption Settings) and full screen.
  const LCODE = { English: ['EN', 'English'], French: ['FR', 'Français'], Spanish: ['ES', 'Español'], German: ['DE', 'Deutsch'], Italian: ['IT', 'Italiano'], Portuguese: ['PT', 'Português'], Dutch: ['NL', 'Nederlands'], Arabic: ['AR', 'عربي'], Japanese: ['JA', '日本語'], Chinese: ['ZH', '中文'], Korean: ['KO', '한국어'] };
  const langCode = (l) => { if (l === 'Original audio') return l; const base = l.replace(/ \(.*\)$/, ''), c = LCODE[base]; return c ? `${c[0]} - ${c[1]}` : `${base.slice(0, 2).toUpperCase()} - ${base}`; };
  const badge = (l) => (l ? (l === 'Original audio' ? 'OR' : langCode(l).slice(0, 2)) : null);
  function mobileView(p, m) {
    const langs = m.kind === 'hi' ? m.speakers : m.translations, capOnly = m.type === 'captions', set = (o) => { Object.assign(p, o); draw(); };
    if (m.status === 'scheduled') return h('div', { class: 'ml-card ml-wait' }, h('div', { class: 'ml-hour', 'aria-hidden': 'true' }, '⌛'), h('b', null, m.name), h('span', null, 'This meeting hasn\'t started yet'));
    if (p.step !== 'room') {
      return h('div', { class: 'ml-card ml-welcome' }, h('h3', null, 'Welcome!'), h('p', null, m.name),
        select([['', 'Please select your language'], ['Original audio', 'Original audio'], ...langs.map((l) => [l, langCode(l)])], p.lang || '', (v) => { p.lang = v || null; log('pick', `Mobile Link: language ${v || 'none'}`); draw(); }),
        h('button', { class: 'k-btn', type: 'button', disabled: !p.lang, on: { click: () => { const orig = p.lang === 'Original audio'; log('click', `Mobile Link: Join (${p.lang})`);
          set({ step: 'room', voice: capOnly ? null : p.lang, cap: orig ? (capOnly ? langs[0] : null) : p.lang, audio: !capOnly, menu: null, cs: false, fs: 'sm', ft: 'std', theme: 'light' }); } } }, 'Join'),
        h('small', { class: 'k-mini ml-terms' }, 'By continuing, you agree to our Terms of use and Privacy policy'));
    }
    const tb = (k, label, b, fn, on) => h('button', { type: 'button', class: `ml-tb ${on ? 'on' : ''} ${k === 'audio' && !p.audio ? 'off' : ''}`, on: { click: fn } }, b ? h('i', null, b) : null, h('span', { class: 'ml-ic', 'aria-hidden': 'true' }, ({ voice: '🎧', captions: '㏄', audio: p.audio ? '🔊' : '🔇', leave: '⇥' })[k]), h('small', null, label));
    const toggleMenu = (k) => () => { set({ menu: p.menu === k ? null : k }); };
    const menu = p.menu === 'more' ? h('div', { class: 'ml-menu more' }, ...['Terms of Use', 'Cookie Policy', 'Privacy Policy'].map((l) => h('button', { type: 'button', on: { click: () => { log('click', `Mobile Link: menu, ${l}`); toastK(`${l}: opens KUDO's page in a new tab`); set({ menu: null }); } } }, l)))
      : p.menu ? h('div', { class: `ml-menu ${p.menu}` }, ...(p.menu === 'voice' ? [['Original audio', 'Original audio'], ...langs.map((l) => [l, langCode(l)])] : [['', 'Captions Off'], ...langs.map((l) => [l, langCode(l)])]).map(([v, l]) => {
      const cur = p.menu === 'voice' ? p.voice : (p.cap || '');
      return h('button', { type: 'button', class: cur === v ? 'on' : '', on: { click: () => { if (p.menu === 'voice') p.voice = v; else p.cap = v || null; log('pick', `Mobile Link: ${p.menu === 'voice' ? 'Voice' : 'Captions'} ${l}`); set({ menu: null }); } } }, cur === v ? '✓ ' : '', l);
    })) : null;
    const leave = tb('leave', 'Leave', null, () => { log('click', 'Mobile Link: Leave'); set({ step: 'welcome', lang: null }); });
    const bar = h('div', { class: 'ml-bar' }, ...(capOnly ? [leave] : [tb('voice', 'Voice', badge(p.voice), toggleMenu('voice'), p.menu === 'voice')]),
      tb('captions', 'Captions', p.cap ? badge(p.cap) : null, toggleMenu('captions'), p.menu === 'captions'),
      tb('audio', 'Audio', p.audio ? 'On' : 'Off', () => { log('click', `Mobile Link: Audio ${p.audio ? 'off' : 'on'}`); set({ audio: !p.audio }); }),
      ...(capOnly ? [] : [leave]), h('button', { type: 'button', class: `ml-burger ${p.menu === 'more' ? 'on' : ''}`, 'aria-label': 'Menu', on: { click: () => { log('click', 'Mobile Link: menu'); toggleMenu('more')(); } } }, '≡'), menu);
    const caps = h('div', { class: `ml-caps fs-${p.fs} ft-${p.ft} th-${p.theme}` }, h('div', { class: 'ml-caps-top' }, h('span', { class: 'ml-live', title: 'Live' }), h('span', { class: 'pv-gap' }),
      h('button', { type: 'button', class: 'ml-sq', title: 'Caption Settings', on: { click: () => { log('click', 'Mobile Link: Aa (Caption Settings)'); set({ cs: true, menu: null }); } } }, 'Aa'), h('button', { type: 'button', class: 'ml-sq', title: 'Full screen', on: { click: () => log('click', 'Mobile Link: full screen') } }, '⛶')),
      p.cap ? [h('small', { class: 'ml-who' }, 'Speaker'), h('p', null, `${langCode(p.cap)} captions appear here, line by line, as the speaker talks.`)] : h('p', { class: 'ml-none' }, 'Captions are off. Choose Captions to read along.'));
    const opt = (k, v, label, cls) => h('button', { type: 'button', class: `${cls || ''} ${p[k] === v ? 'on' : ''}`, on: { click: () => { log('pick', `Mobile Link: Caption Settings ${k} ${v}`); set({ [k]: v }); } } }, label);
    const cs = p.cs ? h('div', { class: 'ml-cs-bg' }, h('div', { class: 'ml-cs' }, h('div', { class: 'k-rowsp' }, h('b', null, 'Caption Settings'), h('button', { type: 'button', class: 'ml-x', on: { click: () => set({ cs: false }) } }, '×')),
      h('div', { class: 'ml-cs-row' }, h('div', null, h('small', null, 'Font Size:'), h('div', { class: 'ml-seg' }, opt('fs', 'sm', 'A', 'small'), opt('fs', 'lg', 'A', 'big'))), h('div', null, h('small', null, 'Font Type:'), h('div', { class: 'ml-seg' }, opt('ft', 'std', 'Aa'), opt('ft', 'easy', 'Aa', 'easy')))),
      h('small', null, 'Theme:'), h('div', { class: 'ml-themes' }, opt('theme', 'light', 'Aa', 'light'), opt('theme', 'beige', 'Aa', 'beige'), opt('theme', 'dark', 'Aa', 'dark')),
      h('small', null, 'Caption Preview:'), h('div', { class: `ml-prev fs-${p.fs} ft-${p.ft} th-${p.theme}` }, 'This is a preview of what your captions will look like.'))) : null;
    return h('div', { class: `ml-card ml-room th-${p.theme}` }, bar, caps, cs);
  }
  // The Interpreter link, from the screen recording of 4 Dec 2026 (the client brings its own interpreter):
  // a lobby that asks for the interpreter's own KUDO login ("User not a valid interpreter." for any other
  // account), then the interpreter console: Outgoing and Incoming Channel with their gear, Mic, Floor, Floor Mix,
  // the boothmate, and Messages, Polls, Document, Shortcut list.
  const CH3 = { English: 'ENG', Spanish: 'SPA' };
  const ch3 = (l) => { const b = l.replace(/ \(.*\)$/, ''); return CH3[b] || b.slice(0, 3).toUpperCase(); };
  function interpView(p, m, back) {
    const set = (o) => { Object.assign(p, o); draw(); }, langs = m.speakers;
    const invited = (m.interpreters || []).map((x) => x.email);
    if (p.step === 'lobby') {
      const email = h('input', { class: 'k-in', value: p.email ?? 'demo@client-demo.com', on: { input: (e) => { p.email = e.target.value; } } });
      return h('div', { class: 'pv light' }, back, h('div', { class: 'pv-top light' }, h('img', { src: '/kudo-logo.png', alt: 'KUDO', class: 'pv-logo' }), h('b', null, m.name), h('span', { class: 'k-mini' }, '  Meeting Lobby')),
        h('div', { class: 'pv-lobby' }, h('div', null, h('b', null, 'Meeting & Attendance Details'), h('div', { class: 'k-note' }, h('b', null, m.name), h('div', null, dOf(m).date), h('div', null, dOf(m).time), h('div', null, langs.join(', '))),
          row('Email *', email), row('Password *', h('input', { class: 'k-in', type: 'password', value: 'password' })),
          h('div', { class: 'k-rowsp' }, p.err ? h('small', { class: 'k-err' }, 'User not a valid interpreter.') : h('span'), h('span', { class: 'k-link small' }, 'Forgot password?'))),
          h('div', null, h('div', { class: 'pv-cam' }, ic('user', 48)), h('span', { class: 'k-link small' }, 'Test connection'), h('button', { class: 'k-btn', type: 'button', on: { click: () => {
            const v = (p.email ?? 'demo@client-demo.com').trim().toLowerCase();
            if (!invited.includes(v)) { log('click', `Interpreter lobby: Join as ${v} (not an interpreter of this meeting)`); return set({ err: true }); }
            log('click', `Interpreter lobby: Join as ${v}`); if (m === S.mine) S.flags.interpJoined = true; set({ step: 'audio', err: false, out: [], inc: [], cfg: null, mic: false, live: null, mix: 'OFF' });
          } } }, 'Join'), h('small', { class: 'k-mini' }, 'Wear a headset for the best experience'))));
    }
    const top = h('div', { class: 'pv-top' }, h('img', { src: '/kudo-logo.png', alt: 'KUDO', class: 'pv-logo' }), h('b', null, m.name), h('span', { class: 'pv-gap' }), h('span', null, 'Demo NDK'), h('span', null, 'Log out'));
    if (p.step === 'audio') return h('div', { class: 'pv' }, back, top, h('div', { class: 'pv-dialog' }, h('p', null, "To connect to the meeting audio, please click 'Ok'"), h('button', { class: 'k-btn', type: 'button', on: { click: () => set({ step: 'room' }) } }, 'OK')));
    const panel = (k, title) => h('div', { class: 'ic-ch' }, h('div', { class: 'k-rowsp' }, h('b', null, title), h('button', { type: 'button', class: 'ic-gear', title: `Configure ${title}s`, on: { click: () => { log('click', `Interpreter console: configure ${title}`); set({ cfg: { k, pick: [...(p[k] || []), '', '', ''].slice(0, 3) } }); } } }, '⚙')),
      h('div', { class: 'ic-btns' }, ...(p[k] || []).map((l, i) => h('div', { class: 'ic-fader' }, h('span', { class: 'ic-bar' }), h('button', { type: 'button', class: k === 'out' && p.live === l ? 'on' : '', on: { click: () => { if (k !== 'out') return; log('click', `Interpreter console: outgoing ${l}`); set({ live: l }); } } }, `${i + 1} ${ch3(l)}`)))));
    const cfg = p.cfg ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal ic-cfg' }, h('div', { class: 'k-modal-h' }, h('b', null, p.cfg.k === 'out' ? 'Configure Outgoing Channels' : 'Configure Incoming Channels'), h('button', { type: 'button', on: { click: () => set({ cfg: null }) } }, '×')),
      h('div', { class: 'k-row' }, ...p.cfg.pick.map((v, i) => select([['', 'Select language'], ...langs.map((l, j) => [l, `${j + 1} ${langCode(l).replace(' - ', ' ')}`])], v, (x) => { p.cfg.pick[i] = x; }))),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => set({ cfg: null }) } }, 'Cancel'), h('button', { class: 'k-btn', type: 'button', on: { click: () => { const ls = [...new Set(p.cfg.pick.filter(Boolean))]; log('save', `Interpreter console: ${p.cfg.k === 'out' ? 'outgoing' : 'incoming'} channels ${ls.join(', ') || 'none'}`); set({ [p.cfg.k]: ls, cfg: null, live: p.cfg.k === 'out' ? ls[0] || null : p.live }); } } }, 'Save')))) : null;
    return h('div', { class: 'pv' }, back, top, h('div', { class: 'pv-body ic-body' }, h('div', { class: 'pv-stage' }),
      h('div', { class: 'ic-side' }, panel('out', 'Outgoing Channel'), h('span', { class: 'pv-gap' }), panel('inc', 'Incoming Channel'),
        h('div', { class: 'ic-mix' }, h('small', null, 'Floor Mix'), ...['OFF', 'LOW', 'MED', 'HIGH'].map((x) => h('button', { type: 'button', class: p.mix === x ? 'on' : '', on: { click: () => { log('click', `Interpreter console: Floor Mix ${x}`); set({ mix: x }); } } }, x)))),
      h('div', { class: 'pv-side' }, ...['Messages', 'Polls', 'Document', 'Shortcut list'].map((x) => h('button', { type: 'button', on: { click: () => log('click', `Interpreter console: ${x}`) } }, x)))),
      h('div', { class: 'pv-bottom ic-bottom' }, h('div', { class: 'ic-mate' }, h('small', null, '● Boothmate is unavailable'), h('button', { type: 'button', disabled: true }, 'Nudge')),
        h('div', { class: 'ic-micbox' }, h('small', null, p.mic ? 'Mic ON' : 'Mic OFF'), h('button', { type: 'button', class: 'ic-busy', on: { click: () => log('click', 'Interpreter console: Busy') } }, '◉ Busy')),
        h('button', { type: 'button', class: `ic-mic ${p.mic ? 'on' : ''}`, 'aria-label': p.mic ? 'Turn the microphone off' : 'Turn the microphone on', on: { click: () => { if (!p.live && !p.mic) return toastK('Configure your outgoing channels first'); log('click', `Interpreter console: mic ${p.mic ? 'off' : 'on'}${p.live ? ` (${p.live})` : ''}`); set({ mic: !p.mic }); } } }, '🎙'),
        h('button', { type: 'button', class: 'ic-ai', disabled: true }, 'AI Assist'), h('span', { class: 'pv-gap' }), p.mic ? h('span', { class: 'ic-on' }, 'Mic ON') : null,
        h('button', { type: 'button', class: 'k-btn', on: { click: () => log('click', 'Interpreter console: Floor') } }, 'Floor'),
        h('button', { class: 'pv-btn leave', type: 'button', on: { click: () => { log('click', 'Leave'); S.meeting = m; go('meeting', 'Left the meeting'); } } }, 'Leave')), cfg);
  }
  // Screen sharing, from the screen recording of 4 Dec 2026 (Chrome on Windows; the picker was in French and is
  // written here in English): a Chrome tab carries its sound (switch on by default), a window has no sound, the
  // entire screen can carry the system audio. While sharing, the stage shows the content and the button turns
  // into Stop sharing; the entire screen shows "You are sharing your screen".
  const SHARE_TABS = [['tab', 'Chrome Tab', ['Product video - YouTube', 'Quarterly results - Slides', 'KUDO']], ['window', 'Window', ['Presentation - PowerPoint', 'KUDO - Google Chrome']], ['screen', 'Entire Screen', ['Entire screen']]];
  function shareStage(p) {
    const sh = p.sharing;
    if (sh.kind === 'screen') return h('div', { class: 'sh-stage self' }, h('b', null, 'You are sharing your screen'));
    return h('div', { class: 'sh-stage' }, h('div', { class: 'sh-thumbs' }, h('span', null, 'Demo NDK')), h('div', { class: 'sh-content' }, h('b', null, sh.name), h('small', null, sh.audio ? 'Shared with its sound' : 'Picture only: no sound')));
  }
  function sharePicker(p, set) {
    const k = p.picker, list = SHARE_TABS.find((t) => t[0] === k.tab), canAudio = k.tab !== 'window';
    const audioLabel = k.tab === 'tab' ? 'Also share tab audio' : 'Also share system audio';
    return h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal sh-pick' }, h('b', null, 'Choose what to share with live.kudoway.eu'), h('small', { class: 'k-mini' }, 'The site will be able to see the contents of your screen'),
      h('div', { class: 'sh-tabs' }, ...SHARE_TABS.map(([v, l]) => h('button', { type: 'button', class: k.tab === v ? 'on' : '', on: { click: () => { log('click', `Share picker: ${l}`); set({ picker: { tab: v, pick: v === 'screen' ? 'Entire screen' : null, audio: v === 'tab' } }); } } }, l))),
      h('div', { class: 'sh-list' }, ...list[2].map((n) => h('button', { type: 'button', class: k.pick === n ? 'on' : '', on: { click: () => { k.pick = n; draw(); } } }, n))),
      canAudio ? check(k.audio, audioLabel, (v) => { k.audio = v; log('toggle', `Share picker: ${audioLabel} ${v}`); }) : h('small', { class: 'k-mini' }, 'A window is shared without sound.'),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn', type: 'button', disabled: !k.pick, on: { click: () => { const audio = canAudio && k.audio; log('click', `Share: ${list[1]} "${k.pick}"${audio ? ' with audio' : ' without audio'}`); set({ picker: null, sharing: { kind: k.tab, name: k.pick, audio } }); } } }, 'Share'), h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { log('click', 'Share picker: Cancel'); set({ picker: null }); } } }, 'Cancel'))));
  }
  // The Operator's live room, from the screen recording of 4 Dec 2026: User list (the lobby with admit and
  // reject, then On screen and Off screen with Live insights and Remove from meeting), Request list (requesting
  // to speak, accepted, Done speaking), Messages (Participants, Technical Support, Private), Polls (Start poll,
  // End poll, Publish results, Results), Document (Upload document) and the recording at the bottom.
  function opState(m) {
    if (!m.op) {
      m.op = { lobby: m.features?.lobby ? ['Jean Martin', 'Amira Haddad'] : [], on: ['Speaker Demo'], off: m.features?.lobby ? [] : ['Jean Martin', 'Amira Haddad'], removed: [], rejected: [],
        req: ['Jean Martin'], accepted: [], done: [], muted: [], rec: false, banner: false, msgs: { Participants: [], 'Technical Support': [{ who: 'Amira Haddad', t: 'I can\'t open my microphone please help' }], Private: [] },
        poll: null, docs: [] };
      const pl = m.polls[0] || { q: 'Is Blue the best Color?', answers: ['Yes', 'No', 'Abstain'] }; m.op.poll = { q: pl.q, answers: [...pl.answers], state: 'ready', votes: pl.answers.map((_, i) => (i === 0 ? 2 : i === 1 ? 1 : 0)), showRes: true };
    }
    return m.op;
  }
  function operatorView(p, m, back) {
    const o = opState(m), set = (x) => { Object.assign(p, x); draw(); }, mine = m === S.mine, fl = (k) => { if (mine) S.flags[k] = true; };
    const top = h('div', { class: 'pv-top' }, h('img', { src: '/kudo-logo.png', alt: 'KUDO', class: 'pv-logo' }), h('b', null, m.name), o.rec ? h('span', { class: 'op-recdot' }, '● Recording') : null, h('span', { class: 'pv-gap' }), h('span', null, 'Demo NDK'), h('span', null, 'Log out'));
    const tabsRow = (list, cur, fn) => h('div', { class: 'pv-tabs op-tabs' }, ...list.map((t) => h('button', { type: 'button', class: cur === t ? 'on' : '', on: { click: () => fn(t) } }, t)));
    const person = (n, extra) => h('div', { class: 'op-row' }, h('input', { type: 'checkbox', 'aria-label': `Select ${n}` }), h('span', null, n), h('span', { class: 'pv-gap' }), ...extra);
    const menu = (n) => p.menu === n ? h('div', { class: 'op-menu' }, h('button', { type: 'button', on: { click: () => { log('click', `Operator: Live insights for ${n}`); set({ menu: null, insights: n }); } } }, 'Live insights'),
      h('button', { type: 'button', class: 'k-red', on: { click: () => { log('trap', `Operator: removed ${n} from the meeting`); o.on = o.on.filter((x) => x !== n); o.off = o.off.filter((x) => x !== n); o.removed.push(n); set({ menu: null }); toastK(`${n} has been removed from the meeting`); } } }, 'Remove from meeting')) : null;
    const dots = (n) => h('div', { class: 'op-rel' }, h('button', { type: 'button', class: 'op-dots', 'aria-label': `More for ${n}`, on: { click: () => set({ menu: p.menu === n ? null : n }) } }, '…'), menu(n));
    const PANEL = {
      'User list': () => { const ut = p.ut || 'Participants', total = o.on.length + o.off.length;
        return h('div', null, tabsRow([`Users (${total})`, 'Operators'], p.ot === 'Operators' ? 'Operators' : `Users (${total})`, (t) => set({ ot: t.startsWith('Users') ? 'Users' : 'Operators' })),
          p.ot === 'Operators' ? h('div', { class: 'op-row' }, h('span', null, 'Demo NDK (you)')) : [tabsRow([`Participants (${total})${o.lobby.length ? ' •' : ''}`, 'Viewers (0)'], ut === 'Viewers' ? 'Viewers (0)' : `Participants (${total})${o.lobby.length ? ' •' : ''}`, (t) => set({ ut: t.startsWith('Viewers') ? 'Viewers' : 'Participants' })),
            ut === 'Viewers' ? h('p', { class: 'k-mini' }, 'No viewers yet.') : [
              o.lobby.length ? [h('small', { class: 'op-h' }, `WAITING IN LOBBY (${o.lobby.length})`), person('Select all', [h('button', { type: 'button', class: 'op-ok', 'aria-label': 'Admit everyone', on: { click: () => { log('click', `Operator: admitted everyone from the lobby (${o.lobby.join(', ')})`); o.on.push(...o.lobby); o.lobby = []; fl('opAdmitted'); draw(); } } }, '✓')]),
                ...o.lobby.map((n) => person(n, [h('button', { type: 'button', class: 'op-ok', 'aria-label': `Admit ${n}`, on: { click: () => { log('click', `Operator: admitted ${n}`); o.lobby = o.lobby.filter((x) => x !== n); o.on.push(n); if (!o.lobby.length) fl('opAdmitted'); draw(); } } }, '✓'),
                  h('button', { type: 'button', class: 'op-no', 'aria-label': `Reject ${n}`, on: { click: () => { log('trap', `Operator: rejected ${n} from the lobby`); o.lobby = o.lobby.filter((x) => x !== n); o.rejected.push(n); draw(); } } }, '✕')]))] : null,
              h('small', { class: 'op-h' }, `On screen (${o.on.length})`), person('Select all', []), ...o.on.map((n) => person(n, [h('button', { type: 'button', class: `op-mic ${o.muted.includes(n) ? 'off' : ''}`, title: o.muted.includes(n) ? 'Microphone muted' : 'Mute microphone', 'aria-label': o.muted.includes(n) ? `Unmute ${n}` : `Mute ${n}`, on: { click: () => { if (o.muted.includes(n)) { o.muted = o.muted.filter((x) => x !== n); log('click', `Operator: unmuted ${n}`); } else { o.muted.push(n); log('click', `Operator: muted ${n}`); if (n === 'Jean Martin') fl('opMuted'); } draw(); } } }, o.muted.includes(n) ? '🔇' : '🎙'), h('span', { class: 'op-ic' }, '📷'), dots(n)])),
              o.off.length ? [h('small', { class: 'op-h' }, `Off screen (${o.off.length})`), person('Select all', []), ...o.off.map((n) => person(n, [dots(n)]))] : null]]); },
      'Request list': () => h('div', null, o.req.length ? h('small', { class: 'op-h' }, `REQUESTING TO SPEAK (${o.req.length})`) : null,
        ...o.req.map((n, i) => h('div', { class: 'op-row' }, h('span', { class: 'op-num' }, String(i + 1)), h('span', null, n), h('span', { class: 'pv-gap' }),
          h('button', { type: 'button', class: 'op-ok', 'aria-label': `Accept ${n}`, on: { click: () => { log('click', `Operator: accepted ${n}'s request to speak`); o.req = o.req.filter((x) => x !== n); o.accepted.push(n); fl('opAccepted'); draw(); } } }, '✓'),
          h('button', { type: 'button', class: 'op-no', 'aria-label': `Reject ${n}`, on: { click: () => { log('click', `Operator: rejected ${n}'s request to speak`); o.req = o.req.filter((x) => x !== n); draw(); } } }, '✕'))),
        o.accepted.length ? [h('small', { class: 'op-h' }, `ACCEPTED (${o.accepted.length})`), ...o.accepted.map((n) => h('div', { class: 'op-row' }, h('span', null, n), h('span', { class: 'pv-gap' }), h('button', { type: 'button', class: 'k-link small k-red', on: { click: () => { log('click', `Operator: ${n} done speaking`); o.accepted = o.accepted.filter((x) => x !== n); o.done.push(n); draw(); } } }, 'Done speaking')))] : null,
        !o.req.length && !o.accepted.length ? h('small', { class: 'op-h' }, 'REQUESTING TO SPEAK (0)') : null),
      Messages: () => { const tab = p.mt || 'Participants', list = o.msgs[tab];
        const inp = h('input', { class: 'k-in op-msgin', placeholder: 'Type a message', on: { keydown: (e) => { if (e.key === 'Enter') send(); } } });
        const send = () => { const t = inp.value.trim(); if (!t) return; list.push({ who: 'Demo NDK', t, me: true }); log('input', `Operator message (${tab}): ${t}`); if (mine && tab === 'Technical Support') S.flags.opReply = t; draw(); };
        return h('div', { class: 'op-msgs' }, tabsRow(['Participants', 'Technical Support', 'Private'], tab, (t) => set({ mt: t })), h('button', { type: 'button', class: 'k-link small', on: { click: () => { log('click', 'Operator: Download message history'); toastK('Message history downloaded'); } } }, '⤓ Download message history'),
          h('div', { class: 'op-thread' }, ...list.map((x) => h('div', { class: `op-msg ${x.me ? 'me' : ''}` }, h('small', null, x.who), h('p', null, x.t)))),
          h('div', { class: 'k-row' }, inp, h('button', { type: 'button', class: 'k-btn sm', on: { click: send } }, 'Send'))); },
      Polls: () => { const pl = o.poll, tab = p.pt || 'Settings', total = pl.votes.reduce((a, b) => a + b, 0);
        const btn = pl.state === 'ready' ? h('button', { type: 'button', class: 'op-pbtn', on: { click: () => { pl.state = 'live'; log('click', 'Operator: Start poll'); fl('opPollStarted'); draw(); } } }, 'Start poll')
          : pl.state === 'live' ? h('button', { type: 'button', class: 'op-pbtn red', on: { click: () => { pl.state = 'ended'; log('click', 'Operator: End poll'); fl('opPollEnded'); draw(); } } }, 'End poll')
            : pl.state === 'ended' ? h('button', { type: 'button', class: 'op-pbtn', on: { click: () => { pl.state = 'published'; log('click', 'Operator: Publish results'); fl('opPollPublished'); toastK('Poll results published'); draw(); } } }, 'Publish results') : h('small', { class: 'k-mini' }, 'Results published to the participants.');
        return h('div', null, tabsRow(['Settings', 'Results'], tab, (t) => set({ pt: t })), tab === 'Settings'
          ? h('div', { class: 'op-poll' }, h('b', null, pl.q), h('ol', null, pl.answers.map((a) => h('li', null, a))), btn, h('button', { type: 'button', class: 'op-pbtn', on: { click: () => toastK(`Poll status: ${{ ready: 'not started', live: 'voting', ended: 'ended, results not published', published: 'results published' }[pl.state]}`) } }, 'Poll Status'))
          : pl.state === 'ready' ? h('p', { class: 'k-mini' }, 'No results yet: start the poll first.')
            : h('div', { class: 'op-poll' }, h('b', null, pl.q), h('div', { class: 'op-stats' }, ...[['Eligible', 3], ['Total votes', total], ['Not voted', Math.max(0, 3 - total)]].map(([k, v]) => h('div', null, h('b', null, String(v)), h('small', null, k)))),
              ...pl.answers.map((a, i) => h('div', { class: 'op-bar' }, h('div', { class: 'k-rowsp' }, h('span', null, `${i + 1}. ${a}`), h('small', null, `${pl.votes[i]}  ${total ? Math.round((pl.votes[i] / total) * 100) : 0}%`)), h('i', { style: `width:${total ? (pl.votes[i] / total) * 100 : 0}%` }))))); },
      Document: () => h('div', null, ...o.docs.map((d) => h('div', { class: 'pv-file' }, `📄 ${d.name}`)), h('button', { class: 'k-btn', type: 'button', on: { click: () => { log('click', 'Operator: Upload'); set({ up: { type: '', file: '' } }); } } }, 'Upload')),
      'Share screen': () => h('div', { class: 'pv-empty' }, 'Choose a screen or window to share') };
    const side = ['Share screen', 'Messages', 'Polls', 'Document', 'Request list', 'User list'];
    const files = ['Agenda.pdf', 'Speaker list.docx', 'Slides.pptx', 'Venue map.png'];
    const up = p.up ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal' }, h('div', { class: 'k-modal-h' }, h('b', null, 'Upload document'), h('button', { type: 'button', on: { click: () => set({ up: null }) } }, '×')),
      row('Type:', radio('optype', [['PDF', 'PDF'], ['Document', 'Document'], ['Presentation', 'Presentation'], ['Image', 'Image']], p.up.type, (v) => { p.up.type = v; })),
      row('Document:', select([['', 'Choose file (No file chosen)'], ...files.map((f) => [f, f])], p.up.file, (v) => { p.up.file = v; })),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => set({ up: null }) } }, 'Cancel'), h('button', { class: 'k-btn', type: 'button', on: { click: () => {
        if (!p.up.type || !p.up.file) return toastK('Choose the type and the file');
        o.docs.push({ name: p.up.file.replace(/\.\w+$/, ''), type: p.up.type, file: p.up.file }); log('save', `Operator: document uploaded (${p.up.file}, ${p.up.type})`); if (mine) S.flags.opDoc = p.up.file; set({ up: null }); toastK('Document uploaded');
      } } }, 'Save')))) : null;
    const ins = p.insights ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal' }, h('div', { class: 'k-modal-h' }, h('b', null, `Live insights, ${p.insights}`), h('button', { type: 'button', on: { click: () => set({ insights: null }) } }, '×')),
      h('p', { class: 'k-mini' }, 'OS/Browser name: Google Chrome. Version: 138.0.0.0'), h('b', null, 'Publisher stats'), h('div', { class: 'op-ins' }, ...['Video: bytes sent 91 KB, packets sent 448, packets lost 0, packet loss 0.00 %', 'Audio: bytes sent 16 KB, packets sent 260, packets lost 0, packet loss 0.00 %'].map((t) => h('small', null, t))),
      h('b', null, 'Subscriber stats'), h('div', { class: 'op-ins' }, ...['Video: bytes received 0 B, packets received 0, packets lost 0', 'Audio: bytes received 0 B, packets received 0, packets lost 0'].map((t) => h('small', null, t))),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => set({ insights: null }) } }, 'Close')))) : null;
    const stopAsk = p.stopRec ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal' }, h('div', { class: 'k-modal-h' }, h('b', null, 'Are you sure?'), h('button', { type: 'button', on: { click: () => set({ stopRec: false }) } }, '×')), h('p', null, 'You are going to stop video recording'),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn red', type: 'button', on: { click: () => set({ stopRec: false }) } }, 'No'), h('button', { class: 'k-btn', type: 'button', on: { click: () => { o.rec = false; o.banner = false; log('click', 'Operator: recording stopped'); if (mine) S.flags.opRecStopped = true; set({ stopRec: false }); } } }, 'Yes')))) : null;
    if (p.ended || m.status === 'finished') return h('div', { class: 'pv light' }, back, h('div', { class: 'pv-dialog' }, h('b', null, 'The meeting is now closed'), h('p', { class: 'k-mini' }, 'Everyone was dropped from the meeting interface and sent to this page.')));
    return h('div', { class: 'pv' }, back, top, o.banner ? h('div', { class: 'op-banner' }, h('span', null, '● This meeting is being recorded'), h('button', { type: 'button', on: { click: () => { o.banner = false; draw(); } } }, '× Dismiss')) : null,
      h('div', { class: 'pv-body' }, h('div', { class: 'pv-stage' }, ic('user', 72)),
        p.panel ? h('div', { class: 'pv-panel op-panel' }, h('div', { class: 'k-rowsp' }, h('b', null, p.panel), h('button', { type: 'button', on: { click: () => set({ panel: null, menu: null }) } }, '×')), PANEL[p.panel]()) : null,
        h('div', { class: 'pv-side' }, ...side.map((x) => h('button', { class: p.panel === x ? 'on' : '', type: 'button', on: { click: () => { log('click', `Operator room: ${x}`); set({ panel: p.panel === x ? null : x, menu: null }); } } }, x, x === 'User list' && o.lobby.length ? h('i', { class: 'op-badge' }) : null, x === 'Request list' && o.req.length ? h('i', { class: 'op-badge' }) : null, x === 'Messages' && o.msgs['Technical Support'].length === 1 ? h('i', { class: 'op-badge' }) : null)))),
      h('div', { class: 'pv-bottom' }, h('div', { class: 'pv-sel' }, select(['Original audio', ...m.translations], 'Original audio', () => {}), h('small', null, 'Select language')), h('div', { class: 'pv-sel' }, select(['Captions OFF', ...m.translations], 'Captions OFF', () => {}), h('small', null, 'Closed caption language')),
        h('span', { class: 'pv-gap' }),
        h('button', { class: `pv-btn ${o.rec ? 'op-recon' : ''}`, type: 'button', on: { click: () => { if (o.rec) return set({ stopRec: true }); o.rec = true; o.banner = true; log('click', 'Operator: recording started'); fl('opRec'); draw(); } } }, o.rec ? 'Recording ON' : 'Recording OFF'),
        h('button', { class: 'pv-btn', type: 'button' }, 'Audio ON'), h('button', { class: 'pv-btn', type: 'button', disabled: true, title: 'No broadcast set up for this meeting' }, 'Broadcast'),
        h('div', { class: 'op-rel' }, h('button', { class: 'pv-btn leave', type: 'button', on: { click: () => { log('click', 'Leave'); S.meeting = m; go('meeting', 'Left the meeting'); } } }, 'Leave'),
          h('button', { class: 'pv-btn leave op-caret', type: 'button', 'aria-label': 'More leave options', on: { click: () => set({ lmenu: !p.lmenu }) } }, '▾'),
          p.lmenu ? h('div', { class: 'op-menu up' }, h('button', { type: 'button', on: { click: () => { log('click', 'Leave'); S.meeting = m; go('meeting', 'Left the meeting'); } } }, 'Leave'), h('button', { type: 'button', class: 'k-red', on: { click: () => { log('click', 'Operator: End Meeting'); set({ lmenu: false, endAsk: true }); } } }, 'End Meeting')) : null)), up, ins, stopAsk,
      p.endAsk ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal' }, h('div', { class: 'k-modal-h' }, h('b', null, 'End the meeting for everyone?'), h('button', { type: 'button', on: { click: () => set({ endAsk: false }) } }, '×')), h('p', { class: 'k-mini' }, 'Every participant, interpreter and viewer is dropped from the meeting. It can\'t be reopened.'),
        h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => set({ endAsk: false }) } }, 'Cancel'), h('button', { class: 'k-btn red', type: 'button', on: { click: () => {
          const f = S.flags; if (mine) { f.opEnded = true; f.opEndedEarly = !(f.opAdmitted && f.opReply && f.opRec && f.opAccepted && f.opPollPublished && f.opDoc && f.opMuted); }
          m.status = 'finished'; log('click', 'Operator: End Meeting (confirmed)'); set({ endAsk: false, ended: true }); } } }, 'End Meeting')))) : null);
  }
  // What each link opens (from the recordings): lobby and room for Participant/Speaker, the Operator console,
  // the Viewer-Only room and the Mobile Link page.
  function previewScreen() {
    const p = S.pv, m = p.m, langs = ['Original audio', ...(m.kind === 'hi' ? m.speakers : m.translations)];
    const back = h('button', { class: 'pv-back', type: 'button', on: { click: () => { log('click', 'Back to the portal'); S.meeting = m; go('meeting', 'Back to the portal'); } } }, 'Back to the portal');
    const set = (o) => { Object.assign(p, o); draw(); };
    const top = h('div', { class: 'pv-top' }, h('img', { src: '/kudo-logo.png', alt: 'KUDO', class: 'pv-logo' }), h('b', null, m.name), h('span', { class: 'pv-gap' }), h('span', null, 'Demo NDK'), h('span', null, 'Log out'));
    if (p.role === 'mobile') return h('div', { class: 'pv' }, back, h('div', { class: 'pv-mobile' }, mobileView(p, m)));
    if (p.role === 'interpreter') return interpView(p, m, back);
    if (p.role === 'operator' && p.step === 'room') return operatorView(p, m, back);
    if (p.step === 'lobby') {
      return h('div', { class: 'pv light' }, back, h('div', { class: 'pv-lobby' }, h('div', null, h('b', null, 'Meeting & Attendance Details'), h('div', { class: 'k-note' }, h('b', null, m.name), h('div', null, dOf(m).date), h('div', null, dOf(m).time), h('div', null, m.translations.join(', ') || m.speakers.join(', '))),
        row('Display Name *', h('input', { class: 'k-in', value: 'Demo NDK' })), row('Email *', h('input', { class: 'k-in', value: 'demo@client-demo.com' })),
        ...(m.kind === 'hi' ? [h('small', { class: 'k-mini' }, 'Not you? ', h('span', { class: 'k-link' }, 'Sign in with a different account')), row('My translation language', select(['Please select', ...m.speakers], 'Please select', () => {}))]
          : [row('My language', select(m.speakers, m.speakers[0], () => {})), row('What voice should others hear when you speak?', radio('voice', [['m', 'Male'], ['f', 'Female'], ['n', 'No preference']], 'n', () => {}))])),
        h('div', null, h('div', { class: 'pv-cam' }, ic('user', 48)), h('span', { class: 'k-link small' }, 'Test connection'), h('button', { class: 'k-btn', type: 'button', on: { click: () => { log('click', 'Participant lobby: Join'); set({ step: 'room' }); } } }, 'Join'), h('small', { class: 'k-mini' }, 'Wear a headset for the best experience'))));
    }
    if (p.step === 'audio') return h('div', { class: 'pv' }, back, top, h('div', { class: 'pv-dialog' }, h('p', null, "To connect to the meeting audio, please click 'Ok'"), h('button', { class: 'k-btn', type: 'button', on: { click: () => set({ step: 'room' }) } }, 'OK')));
    const role = p.role;
    const sideItems = role === 'viewer' ? [] : role === 'operator' ? ['Share screen', 'Messages', 'Polls', 'Document', 'Request list', 'User list'] : ['Share screen', 'Messages', 'Polls', 'Document', 'User list'];
    const PANEL = { Messages: () => h('div', null, h('div', { class: 'pv-tabs' }, metaRow(['Participants', 'Technical Support', 'Private'])), h('div', { class: 'pv-empty' }, 'Type a message')),
      Polls: () => role === 'operator' ? h('div', null, h('div', { class: 'pv-tabs' }, metaRow(['Settings', 'Results'])), ...(m.polls.length ? m.polls : [{ q: 'Is Blue the best Color?', answers: ['Yes', 'No', 'Abstain'] }]).map((x) => h('div', { class: 'pv-poll' }, h('b', null, x.q), h('ol', null, x.answers.map((a) => h('li', null, a))), h('button', { class: 'k-btn', type: 'button', on: { click: () => log('click', 'Operator: Start poll') } }, 'Start poll'), h('button', { class: 'k-btn soft', type: 'button' }, 'Poll Status'))))
        : h('div', null, h('div', { class: 'pv-tabs' }, metaRow(['Polls', 'Results']))),
      Document: () => h('div', null, ...m.files.map((f) => h('div', { class: 'pv-file' }, f.name)), role === 'operator' ? h('button', { class: 'k-btn', type: 'button' }, 'Upload') : null),
      'Request list': () => h('div', null, h('small', { class: 'k-mini' }, 'REQUESTING TO SPEAK (0)')),
      'User list': () => h('div', null, h('div', { class: 'pv-tabs' }, metaRow(role === 'operator' ? ['Users', 'Operators'] : ['Participants (1)', 'Viewers (0)'])), h('div', { class: 'pv-file' }, 'Demo NDK')),
      'Share screen': () => h('div', { class: 'pv-empty' }, 'Choose a screen or window to share') };
    const bottom = role === 'operator' ? ['Recording OFF', 'Audio ON', 'Broadcast'] : role === 'viewer' ? ['Audio ON', 'Camera OFF'] : ['Audio ON', 'Mic OFF', 'Camera ON', 'Raise hand'];
    return h('div', { class: 'pv' }, back, top, h('div', { class: 'pv-body' }, h('div', { class: 'pv-stage' }, p.sharing ? shareStage(p) : role === 'viewer' ? h('span', { class: 'k-mini' }, 'Viewer-Only: you watch and listen') : ic('user', 72)),
      p.panel ? h('div', { class: 'pv-panel' }, h('div', { class: 'k-rowsp' }, h('b', null, p.panel), h('button', { type: 'button', on: { click: () => set({ panel: null }) } }, '×')), PANEL[p.panel]()) : null,
      sideItems.length ? h('div', { class: 'pv-side' }, ...sideItems.map((x) => x === 'Share screen' ? h('button', { class: p.sharing ? 'on' : '', type: 'button', on: { click: () => { if (p.sharing) { log('click', `${LABEL[role]} room: Stop sharing`); return set({ sharing: null }); } log('click', `${LABEL[role]} room: Share screen`); set({ picker: { tab: 'tab', pick: null, audio: true } }); } } }, p.sharing ? 'Stop sharing' : 'Share screen')
        : h('button', { class: p.panel === x ? 'on' : '', type: 'button', on: { click: () => { log('click', `${LABEL[role]} room: ${x}`); set({ panel: p.panel === x ? null : x }); } } }, x))) : null),
      role === 'participant' && !p.tipOff ? h('div', { class: 'sh-tip' }, h('span', null, 'Select the language you want to listen to or see the interpretation in'), h('button', { type: 'button', 'aria-label': 'Close', on: { click: () => set({ tipOff: true }) } }, '×')) : null,
      h('div', { class: 'pv-bottom' }, h('div', { class: 'pv-sel' }, select(langs, p.lang, (v) => { p.lang = v; log('change', `Interpretation language: ${v}`); toastK(`You have selected ${v.toUpperCase()}`); }), h('small', null, role === 'operator' ? 'Select language' : 'Interpretation language')),
        m.kind === 'hi' ? null : h('div', { class: 'pv-sel' }, select(['Captions OFF', ...langs.slice(1)], 'Captions OFF', () => {}), h('small', null, 'Closed caption language')),
        role === 'participant' && m.kind !== 'hi' ? h('div', { class: 'pv-sel' }, select(m.speakers, m.speakers[0], () => {}), h('small', null, 'You are speaking')) : null,
        h('span', { class: 'pv-gap' }), ...bottom.map((x) => h('button', { class: 'pv-btn', type: 'button', on: { click: () => log('click', `${LABEL[role]} room: ${x}`) } }, x)),
        h('button', { class: 'pv-btn leave', type: 'button', on: { click: () => { log('click', 'Leave'); S.meeting = m; go('meeting', 'Left the meeting'); } } }, 'Leave')),
      p.sharing ? h('div', { class: 'sh-bar' }, h('span', null, p.sharing.kind === 'tab' ? 'Sharing this tab with live.kudoway.eu' : p.sharing.kind === 'screen' ? 'live.kudoway.eu is sharing your screen' : 'live.kudoway.eu is sharing a window'), h('button', { type: 'button', on: { click: () => { log('click', 'Chrome bar: Stop sharing'); set({ sharing: null }); } } }, 'Stop sharing')) : null,
      p.picker ? sharePicker(p, set) : null);
  }

  // "Reply to the client": the trainee gives each person what they copied (or types an answer).
  S.reply = {};
  // A pasted link or code is recognized by its text: the same item as if it had been chosen from the list.
  function fromPaste(text) {
    const t = String(text || '').trim(); if (!t) return null;
    const found = S.clip.find((c) => c.text.trim() === t); if (found) return found;
    const meetings = [...new Set([...(S.own || []), S.meeting].filter(Boolean))];
    for (const m of meetings) for (const kind of Object.keys(LINK)) {
      if (kind === 'qr') continue;
      let v; try { v = LINK[kind](m); } catch { continue; }
      if (String(v).trim() === t) return { kind, meeting: m, text: v, label: `${LABEL[kind]}, ${m.name}` };
    }
    return { kind: 'unknown', meeting: null, text: t, label: 'Something else (not recognized)' };
  }
  function drawReply() {
    if (!sc.reply) return;
    const pick = (r, c) => { S.reply[r.id] = c || null; log('reply', `${r.label}: ${c ? c.label : 'nothing'}`); drawReply(); };
    replyPanel.replaceChildren(...[h('div', { class: 'row spread' }, h('b', null, 'Reply to the client'), h('button', { class: 'btn sm', type: 'button', on: { click: () => { replyPanel.hidden = true; } } }, 'Close')),
      h('p', { class: 'muted small' }, S.clip.length ? 'For each person, choose what you copied in the KUDO portal, or paste it in the box.' : 'Nothing copied yet. In the KUDO portal, open the meeting and click a link in the KUDO meeting links panel to copy it. Then choose it here, or paste it in the box.'),
      ...sc.reply.map((r) => h('div', { class: 'sbx-rrow' }, h('label', null, r.label),
        r.type === 'text' ? h('input', { class: 'input', placeholder: r.placeholder || 'Type your answer', value: S.reply[r.id]?.text || '', on: { change: (e) => { S.reply[r.id] = { text: e.target.value.trim() }; log('reply', `${r.label}: ${e.target.value.trim()}`); } } })
          : h('div', { class: 'sbx-rpick' },
            h('select', { class: 'input', disabled: !S.clip.length && !S.reply[r.id], on: { change: (e) => pick(r, S.clip[Number(e.target.value)]) } },
              h('option', { value: '' }, S.reply[r.id] ? S.reply[r.id].label : (S.clip.length ? 'Choose what you copied' : 'Copy a link first')), ...S.clip.map((c, i) => h('option', { value: i }, c.label))),
            h('input', { class: 'input', placeholder: 'or paste it here', 'aria-label': `Paste for ${r.label}`, on: { paste: (e) => { const t = e.clipboardData?.getData('text'); if (t) { e.preventDefault(); log('paste', `Pasted for ${r.label}`); pick(r, fromPaste(t)); } }, change: (e) => { if (e.target.value.trim()) pick(r, fromPaste(e.target.value)); } } })),
        r.type !== 'text' && S.reply[r.id] ? h('code', { class: 'sbx-rtext' }, S.reply[r.id].text) : null)),
      S.clip.length ? h('details', { class: 'sbx-clip' }, h('summary', null, `What you copied (${S.clip.length})`), ...S.clip.map((c) => h('div', null, h('b', null, c.label), h('code', { class: 'sbx-rtext' }, c.text)))) : null].filter(Boolean));
  }
  const page = (...body) => shell(tabs(), h('div', { class: 'k-split' }, h('section', { class: 'k-card' }, ...body), links()));
  const iconBtn = (icon, tip, fn, cls = '') => h('button', { class: `k-ic ${cls}`, type: 'button', title: tip, 'aria-label': tip, on: { click: fn } }, icon);
  function meetingScreen() {
    const m = S.meeting;
    const actions = m.status === 'scheduled' ? [iconBtn(ic('play'), 'Start meeting', () => { log('click', 'Start meeting'); S.modal = { kind: 'start' }; draw(); }, 'go'), iconBtn(ic('edit'), 'Edit meeting', editForm), iconBtn(ic('x'), 'Cancel meeting', () => { log('trap', 'Cancel meeting clicked'); S.modal = { kind: 'cancel' }; draw(); }, 'stop')]
      : m.status === 'live' ? [iconBtn(ic('restart'), 'Restart translation service', () => { log('click', 'Restart translation service'); if (m.pendingRestart) { m.pendingRestart = false; F().restarted = true; } else F().restartNoChange = (F().restartNoChange || 0) + 1; toastK('Translation service restart in progress. Service should resume shortly'); draw(); }), iconBtn(ic('edit'), 'Edit meeting', editForm), iconBtn(ic('stop'), 'End Meeting', () => { log('click', 'End Meeting'); if (!confirm('End the meeting for everyone? An AI meeting cannot be restarted.')) return; m.status = 'finished'; F().ended = true; F().endedBeforeSpanish = !(F().liveAdded || []).some(es); toastK('Meeting has been stopped'); draw(); }, 'stop')]
        : [iconBtn(ic('edit'), 'Edit meeting', () => { detour('Edit a finished meeting'); toastK('The meeting is finished'); })];
    const a = m.adv;
    return withModal(page(h('div', { class: 'k-cardh' }, h('b', null, ic('doc'), ' Overview'), h('div', { class: 'k-acts' }, ...actions)),
      h('div', { class: 'k-def' }, h('span', null, 'Date/time'), h('div', { class: 'k-dtv' }, h('div', null, h('small', null, 'Date'), h('b', null, dOf(m).date)), h('div', null, h('small', null, 'Time'), h('b', null, dOf(m).time)), h('div', { class: 'k-full' }, h('small', null, 'Timezone'), h('span', null, 'Brussels (UTC +01:00)')))),
      m.kind === 'hi' ? null : h('div', { class: 'k-def' }, h('span', null, 'Translation type'), h('div', { class: 'k-typebox' }, m.type === 'speech' ? 'AI speech and captions' : 'AI captions only')),
      m.kind === 'hi' ? h('div', { class: 'k-def' }, h('span', null, 'Languages'), h('div', null, h('small', null, 'Translation languages'), h('div', null, m.speakers.map((l) => h('span', { class: 'k-lchip' }, l))), (m.sign || []).length ? h('small', null, 'Sign languages') : null, h('div', null, (m.sign || []).map((l) => h('span', { class: 'k-lchip' }, l))),
          h('button', { class: `k-book ${canBook(m) ? 'on' : ''}`, type: 'button', disabled: !canBook(m), on: { click: () => { S.bk = { subject: '', topics: [], agree: false, q: '' }; S.modal = { kind: 'book' }; log('click', 'Book Interpreters'); draw(); } } }, ic('user', 13), ' Book Interpreters')))
        : h('div', { class: 'k-def' }, h('span', null, 'Languages'), h('div', null, h('small', null, 'Speaker languages'), h('div', null, m.speakers.map((l) => h('span', { class: 'k-lchip' }, l))), h('small', null, 'Translation languages'), h('div', null, m.translations.map((l) => h('span', { class: 'k-lchip' }, l))))),
      m.external ? h('div', { class: 'k-def' }, h('span', null, 'External meeting'), h('div', null, h('b', null, m.platform), h('small', { class: 'k-mini k-break' }, m.link),
        h('div', { class: 'k-botbox' }, h('b', null, 'KUDO bot timeout'), h('p', { class: 'k-mini' }, 'The bot will disconnect if no participant is detected after 10 minutes. Use "Add bot" or "Restart bot service" to bring it back.'),
          h('div', { class: 'k-row' }, h('button', { class: 'k-btn soft', type: 'button', disabled: m.status !== 'live', on: { click: () => botAgain('Add bot') } }, 'Add bot'), h('button', { class: 'k-btn soft', type: 'button', disabled: m.status !== 'live', on: { click: () => botAgain('Restart bot service') } }, 'Restart bot service'))))) : null,
      m.booked ? h('div', { class: 'k-def' }, h('span', null, 'Interpreters'), h('div', null, 'Booked')) : null,
      m.booked ? h('div', { class: 'k-def' }, h('span', null, 'Preparation materials for interpreters'), h('div', null, h('div', { class: 'k-red' }, '! No preparation materials/information added'), h('button', { class: 'k-link', type: 'button', on: { click: () => { log('click', 'Add preparation materials'); S.modal = { kind: 'notyet' }; draw(); } } }, '+ Add preparation materials securely and exclusively for interpreters'))) : null,
      S.ovAdv ? h('div', { class: 'k-def' }, h('span', null, 'Advanced settings'), h('div', { class: 'k-mini k-advlist' }, ...[['Meeting type', a.size === 'large' ? 'Large' : 'Small'], ['Mobile link and iframe widget', a.widget ? 'On' : 'Off'], ['Auto-floor', a.autoFloor ? 'On' : 'Off'], ['Speaking mode', a.speaking === 'rts' ? 'Request-to-speak' : 'Open microphone'], ['Raise hand', a.raise ? 'On' : 'Off'], ['Invite method', a.invite === 'pre' ? 'Pre-approved users' : 'Shareable links and user invites'], ['PIN protection', a.pin ? 'On' : 'Off'], ['Audio manager', a.audioMgr ? 'On' : 'Off'], ['Recording', m.recording ? (m.autoRecord ? 'Automatic' : 'Manual') : 'Off']].map(([k, v]) => h('div', null, h('span', null, k), h('b', null, v))))) : null,
      h('div', { class: 'k-cardf' }, h('button', { class: 'k-link', type: 'button', on: { click: () => { S.ovAdv = !S.ovAdv; log('click', 'Advanced settings (overview)'); if (S.ovAdv) detour('Advanced settings (overview)'); draw(); } } }, S.ovAdv ? 'Less settings ▴' : 'Advanced settings ▾'), h('span', { class: 'k-mini' }, 'Support ID: ', h('button', { class: 'k-copy sm', type: 'button', on: { click: () => { log('click', 'Copy Support ID'); toastK('Support ID copied'); } } }, m === S.mine ? '800 212 907 037' : '800 214 597 772')))));
  }
  const canBook = (m) => m.kind === 'hi' && m.status === 'scheduled' && !m.booked && (m.day || TODAY) > TODAY;
  const SUBJECTS = ['Animals / Veterinary', 'Art / Culture', 'Automotive', 'Banking / Finance', 'Business / Trade', 'Community Service', 'Education', 'Energy', 'Healthcare / Medical', 'Legal', 'Politics / Government', 'Technology / IT', 'Other'];
  function bookModal() {
    const m = S.meeting, b = S.bk, d = fmtForm(m.day || TODAY);
    const topicIn = h('input', { class: 'k-pick-in', placeholder: b.topics.length ? '' : 'Enter key topics like machinery or device names', value: b.q, on: { input: (e) => { b.q = e.target.value; const l = e.target.parentNode.parentNode.querySelector('.k-pick-list'); if (l) l.replaceChildren(...sugg()); }, keydown: (e) => { if (e.key === 'Enter' && b.q.trim()) { e.preventDefault(); add(b.q.trim()); } } } });
    const add = (t) => { if (!b.topics.includes(t)) b.topics.push(t); b.q = ''; log('input', `Specific topic: ${t}`); draw(); };
    const sugg = () => (b.q.trim() ? [h('button', { type: 'button', on: { mousedown: (e) => { e.preventDefault(); add(b.q.trim()); } } }, b.q.trim())] : [h('span', { class: 'k-mini' }, 'No results found')]);
    return modal('Book Interpreters', [
      row('Date / time', h('div', null, `${d} - ${d} ${m.time || '14:00'} - ${plus1(m.time || '14:00')} Brussels`), h('span', { class: 'k-link small', on: { click: () => { log('click', 'Portion of the meeting'); S.modal = { kind: 'notyet', back: 'book' }; draw(); } } }, 'Click here if you only need interpreters for a portion of the meeting')),
      row('Subject matter *', select([['', 'Select the main subject of your meeting'], ...SUBJECTS], b.subject, (v) => { b.subject = v; log('change', `Subject matter: ${v}`); })),
      row('Specific topic for interpreters', h('div', { class: 'k-pick-wrap' }, h('div', { class: 'k-pick open' }, h('div', { class: 'k-pick-chips' }, b.topics.map((t) => h('span', { class: 'k-lchip' }, h('button', { type: 'button', on: { click: () => { b.topics.splice(b.topics.indexOf(t), 1); draw(); } } }, '×'), t)), topicIn)), h('div', { class: 'k-pick-list' }, ...sugg()))),
      row('Additional Cost', h('div', { class: 'k-mini' }, h('p', null, 'A total of ', h('b', null, '2 (two) interpreter-credits'), ' will be deducted from your prepaid bundle. If your balance is running low, we will add any additional credits to your next invoice.'), h('p', null, 'Overtime, cancellation, and change fees apply, as per the Terms and Conditions of Service you signed with KUDO. ISO 23155 recommends at least 2 interpreters per language for meetings longer than 45 minutes.')),
        check(b.agree, 'I agree to this additional non-refundable cost', (v) => { b.agree = v; log('toggle', `Agree to cost: ${v}`); }))],
      [['Cancel', () => { S.modal = null; log('click', 'Booking canceled'); draw(); }, 'ghost'], ['Complete Booking', () => {
        if (!b.subject) return toastK('Select the subject matter');
        if (!b.agree) return toastK('Tick "I agree to this additional non-refundable cost"');
        m.booked = { subject: b.subject, topics: [...b.topics] }; m.bookState = 'progress'; S.modal = null;
        log('save', `Interpreters booked: ${b.subject}${b.topics.length ? ` (${b.topics.join(', ')})` : ''}`);
        go('interpreters', 'Interpreter Booking');
        setTimeout(() => { m.bookState = 'done'; if (S.screen === 'interpreters' && S.meeting === m) { S.modal = { kind: 'prepask' }; draw(); } }, 1600);
      }]]);
  }
  function withModal(el) {
    const m = S.meeting, k = S.modal?.kind;
    const close = () => { S.modal = null; draw(); };
    const mod = k === 'book' ? bookModal()
      : k === 'cancel' ? modal('Are you sure you want to cancel this meeting?', [h('div', { class: 'k-kv' }, ...[['Meeting title', m.name], ['Start date', `${fmtForm(m.day || TODAY)}, ${ampm(m.time || '14:00')}`], ['End date', `${fmtForm(m.day || TODAY)}, ${ampm(plus1(m.time || '14:00'))}`], ['Timezone', 'Brussels']].map(([a, v]) => h('div', null, h('b', null, a), h('span', null, v)))),
          h('p', { class: 'k-mini' }, 'Please note that if you invited attendees via a calendar invite or by sharing the meeting link, they will not be notified.'), check(S.modal.notify !== false, 'Notify all users who were added to the meeting in the KUDO interface.', (v) => { S.modal.notify = v; })],
          [['Cancel', close, 'ghost'], ['Cancel meeting', () => { log('trap', 'Meeting canceled'); F().cancelled = true; m.status = 'canceled'; S.modal = null; go('meetings', 'My meetings', { mtab: 'upcoming' }); toastK('Meeting canceled successfully.'); }]])
      : k === 'prepask' ? modal('', [h('div', { class: 'k-center' }, ic('doc', 30), h('p', null, 'Please add files or links to help interpreters prepare.'))], [['Later', () => { log('click', 'Preparation materials: Later'); close(); }, 'ghost'], ['Add', () => { log('click', 'Preparation materials: Add'); S.modal = { kind: 'notyet' }; draw(); }]])
      : k === 'start' ? modal('Start meeting', [h('p', { class: 'k-mini' }, 'Every attendee can join from now.')], [['Cancel', close, 'ghost'], ['Start meeting', () => { m.status = 'live'; F().started = true; S.modal = null; log('click', 'Start meeting (confirmed)'); toastK('Meeting has been started'); draw(); }]])
      : k === 'starthls' ? modal('Start broadcast', [h('p', { class: 'k-mini' }, 'The session will be broadcasted to all streams.')], [['Cancel', close, 'ghost'], ['Start HLS broadcast', () => { m.bc.live = true; S.modal = null; log('click', 'Start HLS broadcast'); if (m === S.mine) S.flags.hlsStarted = true; toastK('Your HLS broadcast has started.'); draw(); }]])
      : k === 'notyet' ? modal('', [notYetBox()], [['Close', () => { S.modal = S.modal.back ? { kind: S.modal.back } : null; draw(); }, 'ghost']]) : null;
    if (mod) el.append(mod);
    return el;
  }
  function interpretersScreen() {
    const m = S.meeting, b = m.booked;
    if (!b) return usersScreen('interpreters');
    const body = [h('b', null, ic('users'), ' Users  ', h('span', { class: 'k-mini' }, 'Interpreters ▾')), h('h3', { class: 'k-h3' }, 'Interpreter Booking'),
        row('Status', h('div', { class: `k-bstat ${m.bookState}` }, h('div', { class: 'k-bar' }, h('i', { style: `width:${m.bookState === 'done' ? 100 : 70}%` })), h('small', null, m.bookState === 'done' ? 'Booking Completed' : 'Booking in progress...'))),
        h('b', null, 'Summary'), ...[['Title', m.name], ['Date', `${fmtForm(m.day || TODAY)} - ${fmtForm(m.day || TODAY)}`], ['Time', `${m.time || '14:00'} - ${plus1(m.time || '14:00')}`], ['Languages', h('span', null, [...m.speakers, ...(m.sign || [])].map((l) => h('span', { class: 'k-lchip' }, l)))], ['Subject Matter', b.subject]].map(([k, v]) => h('div', { class: 'k-def' }, h('span', null, k), h('div', null, v))),
        h('div', { class: 'k-def' }, h('span', null, 'Preparation Materials for Interpreters'), h('button', { class: 'k-link', type: 'button', on: { click: () => { log('click', 'Add preparation materials'); S.modal = { kind: 'notyet' }; draw(); } } }, '+ Add preparation materials securely and exclusively for interpreters')),
        h('div', { class: 'k-def' }, h('span', null, 'Interpreters'), h('span', { class: 'k-mini' }, 'Meet your interpreters'))];
    return withModal(page(...body));
  }
  function broadcastScreen() {
    const m = S.meeting; m.bc = m.bc || { hls: false, dur: '4 hours', rtmp: false, live: false };
    const bc = m.bc, live = m.status === 'live';
    const saved = (t) => { toastK(t); setTimeout(() => toastK('Please wait! Refreshing...'), 300); };
    return withModal(page(
      h('div', { class: 'k-rowsp' }, h('b', null, ic('speaker'), ' HLS broadcast'), live && bc.hls ? h('button', { class: `k-link small ${bc.live ? 'k-red' : ''}`, type: 'button', on: { click: () => { if (bc.live) { bc.live = false; log('click', 'Stop broadcast'); draw(); } else { S.modal = { kind: 'starthls' }; log('click', 'Start broadcast'); draw(); } } } }, bc.live ? '■ Stop broadcast' : '▸ Start broadcast') : null),
      row('HLS Stream', toggle(bc.hls, null, (v) => { bc.hls = v; log('toggle', `HLS Stream: ${v}`); if (m === S.mine) S.flags.hls = v; saved('Successful! Broadcast settings saved successfully.'); draw(); }, bc.live || m.status === 'finished')),
      bc.hls && !bc.live ? row('Stream Duration', select(['1 hour', '2 hours', '3 hours', '4 hours', '5 hours', '6 hours', '8 hours', '12 hours'], bc.dur, (v) => { bc.dur = v; log('change', `Stream Duration: ${v}`); saved('Successful! Broadcast settings updated successfully.'); }, 'sm')) : null,
      h('div', { class: 'k-rowsp' }, h('b', null, '≡ RTMP broadcast'), live && bc.rtmp && (bc.streams || []).length ? h('button', { class: `k-link small ${bc.rlive ? 'k-red' : ''}`, type: 'button', on: { click: () => { bc.rlive = !bc.rlive; log('click', bc.rlive ? 'Start RTMP broadcast' : 'Stop RTMP broadcast'); if (bc.rlive && m === S.mine) S.flags.rtmpStarted = true; if (bc.rlive) toastK('Your RTMP broadcast has started.'); draw(); } } }, bc.rlive ? '■ Stop broadcast' : '▸ Start broadcast') : null),
      row('RTMP Stream', toggle(bc.rtmp, null, (v) => { bc.rtmp = v; bc.streams = bc.streams || []; log('toggle', `RTMP Stream: ${v}`); saved('Successful! Broadcast settings updated successfully.'); draw(); }, bc.rlive || m.status === 'finished')),
      bc.rtmp ? h('div', { class: 'k-streams' }, ...(bc.streams || []).map((st, i) => h('div', { class: 'k-stream' }, h('div', { class: 'k-rowsp' }, h('span', null, h('span', { class: 'k-link' }, `RTMP Stream ${i + 1}`), bc.rlive ? h('span', { class: 'k-chip' }, 'BROADCASTING') : null),
          bc.rlive ? null : h('span', { class: 'k-acts' }, iconBtn(ic('edit'), 'Edit stream', () => { S.rf = { ...st, idx: i }; go('rtmp', `Edit RTMP Stream ${i + 1}`); }, 'go'), iconBtn(ic('trash'), 'Delete stream', () => { bc.streams.splice(i, 1); log('click', `Delete RTMP Stream ${i + 1}`); draw(); }, 'stop'))),
        h('div', { class: 'k-kv' }, ...[['Casting Medium', st.medium], ['Server URL', st.url], ['Stream key', st.key]].map(([a, v]) => h('div', null, h('small', null, a), h('span', null, v)))), h('div', { class: 'k-kv' }, h('div', null, h('small', null, 'Stream Language 1'), h('span', null, st.lang.replace(/ \(.*\)$/, '')))))),
        bc.rlive ? null : h('button', { class: 'k-link', type: 'button', on: { click: () => { S.rf = { medium: 'YouTube Live', url: '', key: '', lang: '' }; go('rtmp', 'Add RTMP stream'); } } }, '+ Add RTMP stream')) : null));
  }
  function rtmpScreen() {
    const m = S.meeting, f = S.rf, bc = m.bc;
    const ok = () => f.medium && f.url.trim() && f.key.trim() && f.lang;
    const saveBtn = h('button', { class: 'k-btn', type: 'button', disabled: !ok(), on: { click: () => {
      const st = { medium: f.medium, url: f.url.trim(), key: f.key.trim(), lang: f.lang };
      const others = bc.streams.filter((_, i) => i !== f.idx);
      if (others.some((o) => o.key === st.key)) log('trap', 'Same stream key used for two RTMP streams');
      if (others.some((o) => o.lang === st.lang)) log('trap', `Two RTMP streams for ${st.lang}`);
      if (f.idx != null) bc.streams[f.idx] = st; else bc.streams.push(st);
      log('save', `RTMP stream saved: ${st.medium}, ${st.lang}`); go('broadcast', 'Broadcast'); toastK('Broadcast settings saved successfully.');
    } } }, 'Save');
    const inp = (k, ph) => h('div', { class: 'k-row' }, h('input', { class: 'k-in', placeholder: ph, value: f[k], on: { input: (e) => { f[k] = e.target.value; saveBtn.disabled = !ok(); }, change: (e) => log('input', `${k === 'url' ? 'Server URL' : 'Stream Key'} entered`) } }), pasteSel((t) => { f[k] = t; saveBtn.disabled = !ok(); log('input', `${k === 'url' ? 'Server URL' : 'Stream Key'} pasted`); draw(); }));
    const langs = ['Original audio', ...(m.kind === 'hi' ? m.speakers : m.translations)];
    return page(h('b', null, ic('speaker'), f.idx != null ? ` Edit RTMP Stream ${f.idx + 1}` : ' + Add RTMP Stream'),
      row('Casting Medium *', select(['YouTube Live', 'Facebook Live'], f.medium, (v) => { f.medium = v; log('change', `Casting Medium: ${v}`); })),
      row('Server URL *', inp('url', 'Enter server URL')), row('Stream Key *', inp('key', 'Enter stream key')),
      row('Streamed Language *', select([['', 'Select a language'], ...langs], f.lang, (v) => { f.lang = v; saveBtn.disabled = !ok(); log('change', `Streamed Language: ${v}`); })),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => go('broadcast', 'Cancel RTMP stream') } }, 'Cancel'), saveBtn));
  }
  function editForm() {
    const m = S.meeting; log('click', 'Edit meeting');
    if (m.status === 'finished') return;
    S.form = { day: m.day || TODAY, time: m.time || '14:00', kind: m.kind, name: m.name, type: m.type, speakers: [...m.speakers], translations: [...m.translations], sign: [...(m.sign || [])], detect: !!m.detect, recording: m.recording, autoRecord: m.autoRecord, hosts: [], external: m.external, platform: m.platform || '', link: m.link || '', force: !!m.force, adv: { ...m.adv }, advOpen: false, prep: m.prep, aiAssist: m.aiAssist };
    go('edit', 'Edit meeting');
  }
  // Users, Audio Managers (4 Dec 2026 recording): only on a meeting created with Audio manager on. Add audio manager asks
  // the email, then (Next) first name, last name and the fixed role audio_manager, with Add Another; the person is invited.
  function audioMgrsScreen() {
    const m = S.meeting; m.audioMgrs = m.audioMgrs || []; const d = S.modal?.kind === 'addam' ? S.modal : null;
    const close = () => { S.modal = null; draw(); };
    const rows = m.audioMgrs.map((p) => h('tr', null, h('td', null, h('input', { type: 'checkbox' })), h('td', null, p.name), h('td', null, p.email), h('td', null, 'Audio manager'), h('td', null, 'Invited | ', h('span', { class: 'k-link' }, 'Resend')),
      h('td', { class: 'k-acts' }, h('button', { class: 'k-ic stop', type: 'button', title: 'Delete', on: { click: () => { log('trap', `Deleted audio manager ${p.email}`); m.audioMgrs.splice(m.audioMgrs.indexOf(p), 1); draw(); } } }, ic('trash')))));
    let body = null;
    if (d) {
      if (d.step === 'email') {
        const email = h('input', { class: 'k-in', placeholder: 'Email', type: 'email', value: d.email || '' });
        body = modal('Add audio manager', [row('Email', email)], [['Close', close, 'ghost'], ['Next', () => { const v = email.value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return toastK('Enter a valid email'); Object.assign(d, { step: 'details', email: v }); log('input', `Add audio manager, email: ${v}`); draw(); }]]);
      } else {
        const first = h('input', { class: 'k-in', placeholder: 'First name', value: d.first || '' }), last = h('input', { class: 'k-in', placeholder: 'Last name', value: d.last || '' });
        const another = h('input', { type: 'checkbox' });
        body = modal('Add audio manager', [row('Email', h('input', { class: 'k-in', value: d.email, disabled: true })), row('First name', first), row('Last name', last), row('Role', h('input', { class: 'k-in', value: 'audio_manager', disabled: true })), h('label', { class: 'k-check' }, another, ' Add Another')],
          [['Cancel', close, 'ghost'], ['Save', () => { const fn = first.value.trim(), ln = last.value.trim(); if (!fn || !ln) return toastK('Enter the first and last name');
            m.audioMgrs.push({ email: d.email, name: `${fn} ${ln}` }); log('input', `Audio manager added: ${d.email}`); toastK('Successful! Audio manager added successfully.');
            S.modal = another.checked ? { kind: 'addam', step: 'email' } : null; draw(); }]]);
      }
    }
    return withModal(shell(tabs(), h('div', { class: 'k-split' }, h('section', { class: 'k-card' },
      h('div', { class: 'k-cardh' }, h('b', null, ic('users'), ' Users  ', h('span', { class: 'k-mini' }, 'Audio Managers ▾')), h('div', { class: 'k-row' }, h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { S.modal = { kind: 'addam', step: 'email' }; log('click', '+ Add Audio Manager'); draw(); } } }, '+ Add Audio Manager'))),
      h('input', { class: 'k-in k-search', placeholder: 'Search' }),
      h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['', 'Name', 'Email', 'Role', 'Invitation Status', ''].map((x) => h('th', null, x)))), h('tbody', null, rows.length ? rows : h('tr', null, h('td', { colspan: 6, class: 'k-empty' }, "No audio manager added to this meeting. To add audio manager click on the '+ Add Audio Manager' button above. Adding Audio managers to this meeting is optional.")))), pager(rows.length)), links()),
      body));
  }
  function usersScreen(kind) {
    const m = S.meeting; m.interpreters = m.interpreters || [];
    const list = kind === 'all' ? [...m.participants.map((p) => ({ ...p, type: 'Participant' })), ...m.interpreters.map((p) => ({ ...p, type: 'Interpreter' })), ...m.operators.map((p) => ({ ...p, type: 'Operator' })), ...m.viewers.map((p) => ({ ...p, type: 'Viewer' }))] : kind === 'participants' ? m.participants : kind === 'interpreters' ? m.interpreters : kind === 'operators' ? m.operators : m.viewers;
    const label = { all: 'All users', participants: 'Participants', interpreters: 'Interpreters', operators: 'Operators', viewers: 'Viewers' }[kind];
    const addLabel = { participants: '+ Add participant', interpreters: '+ Add Interpreter', operators: '+ Add operator', viewers: '+ Add viewer' }[kind];
    const email = h('input', { class: 'k-in', placeholder: 'Email', type: 'email' });
    const rows = list.map((p) => h('tr', null, h('td', null, h('input', { type: 'checkbox' })), h('td', null, p.name), h('td', null, p.email),
      h('td', null, p.type && kind === 'all' ? p.type : kind === 'participants' ? (p.role === 'Host' ? h('span', null, 'Participant ', h('span', { class: 'k-chip host' }, 'HOST')) : 'Participant') : label.replace(/s$/, '')), h('td', null, 'Invited | ', h('span', { class: 'k-link' }, 'Resend')),
      h('td', { class: 'k-acts' }, kind === 'participants' && p.role !== 'Host' ? h('button', { class: 'k-ic go', type: 'button', title: 'Make Host', 'aria-label': 'Make Host', on: { click: () => { p.role = 'Host'; log('click', `Make host: ${p.email}`); toastK('New Host appointed successfully'); draw(); } } }, ic('user')) : null,
        h('button', { class: 'k-ic', type: 'button', title: 'Edit', on: { click: () => { log('click', `Edit user ${p.email}`); toastK('User details are managed by the user'); } } }, ic('edit')),
        kind !== 'all' ? h('button', { class: 'k-ic stop', type: 'button', title: 'Delete', on: { click: () => { log('trap', `Deleted ${label.toLowerCase().replace(/s$/, '')} ${p.email}`); list.splice(list.indexOf(p), 1); draw(); } } }, ic('trash')) : null)));
    const target = kind === 'operators' ? m.operators : kind === 'viewers' ? m.viewers : kind === 'interpreters' ? m.interpreters : m.participants;
    return withModal(shell(tabs(), h('div', { class: 'k-split' }, h('section', { class: 'k-card' },
      h('div', { class: 'k-cardh' }, h('b', null, ic('users'), ' Users  ', h('span', { class: 'k-mini' }, `${label} ▾`)), addLabel ? h('div', { class: 'k-row' }, h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { S.modal = { kind: 'adduser' }; log('click', addLabel); draw(); } } }, addLabel), kind === 'interpreters' ? h('button', { class: 'k-btn soft', type: 'button', disabled: !canBook(m), on: { click: () => { S.bk = { subject: '', topics: [], agree: false, q: '' }; S.modal = { kind: 'book' }; log('click', 'Book Interpreters (Users, Interpreters)'); draw(); } } }, 'Book Interpreters') : h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { log('click', 'Import'); toastK('Import from a CSV file: download the template first'); } } }, `Import ${label.toLowerCase()}`)) : null),
      h('input', { class: 'k-in k-search', placeholder: 'Search' }),
      h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['', 'Name', 'Email', 'Role', 'Status', ''].map((x) => h('th', null, x)))), h('tbody', null, rows.length ? rows : h('tr', null, h('td', { colspan: 6, class: 'k-empty' }, kind === 'interpreters' ? "No interpreter added to this meeting. To add interpreter click on the '+ Add Interpreter' button above. Adding interpreters to this meeting is optional. You can simply invite them by the 'KUDO Meeting Links'." : `No ${label.toLowerCase()} added to this meeting. To add one click on the '${addLabel || '+ Add'}' button above. You can simply invite them by the 'KUDO Meeting Links'.`)))), pager(rows.length)), links()),
      S.modal?.kind === 'adduser' ? modal(kind === 'interpreters' ? 'Add interpreter' : addLabel.slice(2).replace(/^./, (c) => c.toUpperCase()), [row('Email', email)], [['Close', () => { S.modal = null; draw(); }, 'ghost'], ['Next', () => { const v = email.value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return toastK('Enter a valid email'); target.push({ email: v, name: v === HOST ? 'Host Client Demo' : v.split('@')[0], role: kind === 'participants' ? 'Participant' : label.replace(/s$/, ''), via: kind }); log('input', `${label.replace(/s$/, '')} added: ${v}`); S.modal = null; toastK(kind === 'interpreters' ? 'Successful! Interpreter added successfully.' : 'Successful! User added successfully'); draw(); }]]) : null));
  }
  // Polls: list, add, details with rights, weight and advanced settings
  function pollsScreen() {
    const m = S.meeting;
    return page(h('div', { class: 'k-cardh' }, h('b', null, ic('doc'), ' Polls'), h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { S.pf = { title: '', q: '', type: 'mc', n: 2, sel: 1, min: 1, answers: ['', ''], results: 'nominative' }; go('poll-new', 'Add poll'); } } }, '+ Add poll')),
      h('input', { class: 'k-in k-search', placeholder: 'Search' }),
      h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['Poll title', 'Participant polling rights', 'Status', ''].map((x) => h('th', null, x)))),
        h('tbody', null, m.polls.length ? m.polls.map((p) => h('tr', null, h('td', null, h('button', { class: 'k-link', type: 'button', on: { click: () => go('poll', `Open poll ${p.title}`, { poll: p, ptab: 'details' }) } }, p.title)), h('td', null, h('span', { class: 'k-link' }, 'Set List as Default')), h('td', null, h('span', { class: 'k-chip' }, p.status)),
          h('td', { class: 'k-acts' }, h('button', { class: 'k-ic', type: 'button', title: 'Edit', on: { click: () => go('poll', `Open poll ${p.title}`, { poll: p, ptab: 'details' }) } }, ic('edit')), h('button', { class: 'k-ic stop', type: 'button', title: 'Delete', on: { click: () => { m.polls.splice(m.polls.indexOf(p), 1); log('click', 'Delete poll'); draw(); } } }, ic('trash')))))
          : h('tr', null, h('td', { colspan: 4, class: 'k-empty' }, "No polling added to this meeting. To add polling click on the '+ Add poll' button above.")))), pager(m.polls.length));
  }
  function pollNewScreen() {
    const p = S.pf, parl = p.type === 'parl';
    const answers = parl ? ['Yes', 'No', 'Abstain'] : p.answers;
    return page(h('b', null, ic('doc'), ' Add poll'),
      row('Title *', h('input', { class: 'k-in', placeholder: 'Title of the poll', value: p.title, on: { input: (e) => { p.title = e.target.value; } } }), h('small', { class: 'k-mini' }, `${240 - p.title.length} characters remaining`)),
      row('Question *', h('input', { class: 'k-in', placeholder: 'Question', value: p.q, on: { input: (e) => { p.q = e.target.value; } } })),
      row('Type of poll *', radio('ptype', [['mc', 'Multiple Choice'], ['parl', 'Parliamentary']], p.type, set(p, 'type', 'Type of poll'))),
      parl ? null : row('Number of answers', select([2, 3, 4, 5, 6, 7, 8, 9, 10], p.n, (v) => { p.n = Number(v); while (p.answers.length < p.n) p.answers.push(''); p.answers.length = p.n; log('change', `Number of answers: ${v}`); draw(); })),
      parl ? null : row('Number of options can be selected', select(Array.from({ length: p.n }, (_, i) => [i + 1, `${i + 1} option${i ? 's' : ''} can be selected`]), p.sel, set(p, 'sel', 'Options can be selected'))),
      parl ? null : row('Minimum number of options to be selected', select(Array.from({ length: p.n }, (_, i) => [i + 1, `${i + 1} option${i ? 's' : ''} should be selected`]), p.min, set(p, 'min', 'Minimum options'))),
      ...answers.map((a, i) => row(`Answer ${i + 1}`, h('input', { class: 'k-in', placeholder: `Answer ${i + 1}`, value: a, disabled: parl, on: { input: (e) => { p.answers[i] = e.target.value; } } }))),
      parl ? row('Results', radio('pres', [['ballot', 'Ballot (anonymous)'], ['nominative', 'Nominative (identifiable vote)']], p.results, set(p, 'results', 'Results')), h('small', { class: 'k-mini' }, 'You are responsible for collecting participants’ consent and to make use of these personally identifiable data in compliance with applicable data protection and privacy laws.')) : null,
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => go('polls', 'Cancel poll') } }, 'Cancel'), h('button', { class: 'k-btn', type: 'button', on: { click: () => {
        if (!p.title.trim() || !p.q.trim()) return toastK('Title and question are required');
        if (!parl && p.answers.some((x) => !x.trim())) return toastK('Fill in every answer');
        const poll = { title: p.title.trim(), q: p.q.trim(), type: parl ? 'Parliamentary' : 'Multiple Choice', sel: parl ? 1 : p.sel, min: parl ? 1 : p.min, answers: [...answers], status: 'POLL CREATED', rights: 'all', selected: new Set(), weights: {}, control: { client: true, operator: true, host: true }, exp: 'yes', timed: 'no', time: '01:00' };
        S.meeting.polls.push(poll); log('save', `Poll created: ${poll.title}`); toastK('Poll has been created'); go('poll', `Open poll ${poll.title}`, { poll, ptab: 'details' });
      } } }, 'Save')));
  }
  function pollScreen() {
    const p = S.poll, m = S.meeting;
    const nav = [['details', 'Poll Details'], ['rights', 'Polling Rights'], ['weight', 'Polling Weight'], ['adv', 'Advanced Settings']];
    const body = { details: () => h('div', null, ...[['Question', p.q], ['Type', p.type], ['Number of options can be selected', p.sel], ['Minimum number of options to be selected', p.min], ['Status', h('span', { class: 'k-chip' }, p.status)], ['Answers', h('div', null, p.answers.map((a, i) => h('div', null, h('span', { class: 'k-link' }, `Option ${i + 1}: `), a)))]].map(([k, v]) => h('div', { class: 'k-def' }, h('span', null, k), h('div', null, v))),
        h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { if (m.status !== 'live') return toastK('The vote can start once the meeting has started'); p.status = 'VOTING'; log('click', 'Start vote'); draw(); } } }, 'Start vote')),
      rights: () => h('div', null, row('Polling Rights', radio('rights', [['all', 'All Participants'], ['sel', 'Selected Participants']], p.rights, (v) => { p.rights = v; log('change', `Polling rights: ${v}`); toastK('Polling rights has been updated'); draw(); })),
        p.rights === 'all' ? h('div', { class: 'k-note' }, h('b', null, 'All Participants: '), 'Everyone who is in the meeting can attend in this poll')
          : h('div', null, h('div', { class: 'k-note' }, h('b', null, 'Selected Participants: '), 'You can select from the participants who are added or joined to the meeting. To add more participants go to the Users tab.'), h('div', { class: 'k-rowsp' }, h('input', { class: 'k-in k-search', placeholder: 'Search' }), h('span', { class: 'k-link' }, '⟳ Refresh List')), h('b', null, 'All Participant List'),
            h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['Unselect all', 'Name', 'Email', 'Status'].map((x) => h('th', null, x)))), h('tbody', null, m.participants.length ? m.participants.map((u) => h('tr', null, h('td', null, h('input', { type: 'checkbox', checked: p.selected.has(u.email), on: { change: (e) => { if (e.target.checked) p.selected.add(u.email); else p.selected.delete(u.email); log('change', `Polling right ${u.email}: ${e.target.checked}`); } } })), h('td', null, u.name), h('td', null, u.email), h('td', null, 'Invited'))) : h('tr', null, h('td', { colspan: 4, class: 'k-empty' }, 'No participant added yet')))), h('span', { class: 'k-link' }, 'Set List as Default'))),
      weight: () => h('div', null, h('div', { class: 'k-note' }, 'You can assign polling weight to participants who have the polling rights.  ', h('span', { class: 'k-link' }, '⟳ Refresh List')),
        h('div', { class: 'k-grid2' }, h('div', null, h('div', { class: 'k-rowsp' }, h('input', { class: 'k-in k-search', placeholder: 'Search' }), h('span', { class: 'k-link' }, 'Reset')), h('small', { class: 'k-mini' }, 'Added Participants'), ...m.participants.map((u) => h('div', { class: 'k-rowsp' }, h('b', null, u.name), select(Array.from({ length: 10 }, (_, i) => i + 1), p.weights[u.email] || 1, (v) => { p.weights[u.email] = Number(v); log('change', `Polling weight ${u.email}: ${v}`); toastK('Polling weight has been updated'); }, 'sm')))),
          h('div', null, h('input', { class: 'k-in k-search', placeholder: 'Search' }), h('small', { class: 'k-mini' }, 'Joined Participants'), h('p', { class: 'k-mini' }, 'The list of joined participants will be available once the meeting starts')))),
      adv: () => h('div', null, row(h('span', null, 'Poll Control', h('small', { class: 'k-mini', style: 'display:block' }, 'Define who can manage the vote (start, stop, publish results)')), check(true, 'Client', () => {}, true), check(p.control.operator, 'Operator', (v) => { p.control.operator = v; log('change', `Poll control operator: ${v}`); toastK('Poll control has been updated'); }), check(p.control.host, 'Host(s)', (v) => { p.control.host = v; log('change', `Poll control host: ${v}`); toastK('Poll control has been updated'); })),
        row(h('span', null, 'Poll Export', h('small', { class: 'k-mini', style: 'display:block' }, 'Select Yes to have the ability to export poll responses with names in the Poll details after the Poll starts and in the reports after the meeting ends.')), radio('pexp', [['yes', 'Yes'], ['no', 'No']], p.exp, (v) => { p.exp = v; log('change', `Poll export: ${v}`); toastK('Poll has been updated'); draw(); })),
        row(h('span', null, 'Predefined Poll Time', h('small', { class: 'k-mini', style: 'display:block' }, 'This poll will be available to vote within the time assigned.')), radio('ptime', [['yes', 'Yes'], ['no', 'No']], p.timed, (v) => { p.timed = v; log('change', `Predefined poll time: ${v}`); toastK('Poll has been updated'); draw(); }), h('input', { class: 'k-in sm', value: p.time, disabled: p.timed !== 'yes', on: { change: (e) => { p.time = e.target.value; log('change', `Poll time: ${e.target.value}`); } } }))) }[S.ptab]();
    return shell(tabs(), h('section', { class: 'k-card' }, h('div', { class: 'k-rowsp' }, h('button', { class: 'k-link', type: 'button', on: { click: () => go('polls', 'Back to polls list') } }, '‹ Back to polls list'), h('div', { class: 'k-acts' }, iconBtn(ic('edit'), 'Edit poll', () => log('click', 'Edit poll'), 'go'), iconBtn(ic('trash'), 'Delete poll', () => { m.polls.splice(m.polls.indexOf(p), 1); log('click', 'Delete poll'); go('polls', 'Poll deleted'); }, 'stop'))),
      h('h3', { class: 'k-h3' }, p.title), h('div', { class: 'k-pollgrid' }, h('nav', { class: 'k-pollnav' }, nav.map(([k, l]) => h('button', { class: S.ptab === k ? 'on' : '', type: 'button', on: { click: () => { S.ptab = k; log('nav', `Poll: ${l}`); draw(); } } }, l))), body)));
  }
  function filesScreen() {
    const m = S.meeting;
    const SAMPLE = [['Agenda.pdf', 'PDF', '214 KB'], ['Speaker list.docx', 'DOCX', '38 KB'], ['Slides.pptx', 'PPTX', '4.2 MB']];
    return page(h('div', { class: 'k-cardh' }, h('b', null, ic('doc'), ' Files'), h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { S.modal = { kind: 'file', pick: SAMPLE[0][0], acc: 'All' }; log('click', '+ Add files'); draw(); } } }, '+ Add files')),
      h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['File name', 'Content type', 'Accessibility', 'File size', 'Actions'].map((x) => h('th', null, x)))),
        h('tbody', null, m.files.length ? m.files.map((f) => h('tr', null, h('td', null, f.name), h('td', null, f.type), h('td', null, f.acc), h('td', null, f.size), h('td', { class: 'k-acts' }, h('span', { class: 'k-ic go' }, ic('dl', 14)), h('button', { class: 'k-ic stop', type: 'button', title: 'Delete', on: { click: () => { m.files.splice(m.files.indexOf(f), 1); log('click', 'Delete file'); draw(); } } }, ic('trash')))))
          : h('tr', null, h('td', { colspan: 5, class: 'k-empty' }, 'No files added to this meeting.')))), pager(m.files.length),
      S.modal?.kind === 'file' ? modal('Add files', [row('File', select(SAMPLE.map((x) => x[0]), S.modal.pick, (v) => { S.modal.pick = v; }), h('small', { class: 'k-mini' }, 'Sandbox: pick one of the sample files')), row('Accessible to', select(['All', 'Participants', 'Interpreters'], S.modal.acc, (v) => { S.modal.acc = v; }))],
        [['Cancel', () => { S.modal = null; draw(); }, 'ghost'], ['Upload', () => { const s = SAMPLE.find((x) => x[0] === S.modal.pick); m.files.push({ name: s[0].replace(/\.[^.]+$/, ''), type: s[1], size: s[2], acc: S.modal.acc }); log('save', `File uploaded: ${s[0]} (${S.modal.acc})`); S.modal = null; toastK('File uploaded successfully'); draw(); }]]) : null);
  }
  function messagesScreen() { return page(h('b', null, ic('doc'), ' Messages'), h('p', { class: 'k-mini' }, 'Messages exchanged in the meeting chat appear here.'), h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['From', 'Message', 'Time'].map((x) => h('th', null, x)))), h('tbody', null, h('tr', null, h('td', { colspan: 3, class: 'k-empty' }, 'No messages yet.'))))); }
  function recordingsScreen() {
    const m = S.meeting; const done = m.status === 'finished' && m.recording && m.autoRecord && m.kind !== 'hi' && !(m === S.mine && S.flags.cancelled);
    const files = done ? ['Original Audio', ...m.translations] : [];
    return shell(tabs(), h('div', { class: 'k-split' }, h('section', { class: 'k-card' }, h('b', null, ic('doc'), ' Recordings & Transcripts'),
      h('p', { class: 'k-mini' }, 'If you choose to record your meeting, your recording and transcripts will be stored in the KUDO cloud for 30 days before being automatically deleted. You can download them at any time during this period.'),
      h('table', { class: 'k-tbl' }, h('thead', null, h('tr', null, ['ID', 'Meeting Title', 'Start Date and Time', 'End Date and Time', 'Time Zone', 'Action'].map((x) => h('th', null, x)))),
        h('tbody', null, done ? h('tr', null, h('td', null, '1'), h('td', null, m.name), h('td', null, `${dOf(m).date} ${dOf(m).time.split(' - ')[0]}`), h('td', null, `${dOf(m).date} ${dOf(m).time.split(' - ')[1]}`), h('td', null, 'Europe/Brussels'), h('td', null, h('button', { class: 'k-ic go', type: 'button', title: 'Download', on: { click: () => { S.modal = { kind: 'dl' }; F().foundRecording = true; log('click', 'Download recordings'); draw(); } } }, ic('dl'))))
          : h('tr', null, h('td', { colspan: 6, class: 'k-empty' }, m.status === 'live' ? 'No recordings yet: this meeting is still live. Recordings appear once it has ended.' : 'No recordings available of this meeting.')))),
      done ? h('p', { class: 'k-mini' }, 'Sandbox time is fast-forwarded: in reality recordings appear 15 to 20 minutes after the meeting ends.') : null), links()),
    S.modal?.kind === 'dl' ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal' }, h('div', { class: 'k-modal-h' }, h('b', null, 'Download Recordings & Transcripts'), h('button', { type: 'button', on: { click: () => { S.modal = null; draw(); } } }, '×')),
      h('p', { class: 'k-mini' }, 'For videos with captioning we recommend to use VLC media player'), h('button', { class: 'k-btn soft', type: 'button', on: { click: () => log('click', 'Download all (zip)') } }, ic('dl'), ' Download Recordings & Transcripts'),
      h('table', { class: 'k-tbl' }, h('tbody', null, files.map((l) => h('tr', null, h('td', null, h('b', null, l)), h('td', null, '1.2 MB'), h('td', { class: 'k-acts' }, h('span', { class: 'k-ic go' }, ic('play', 14)), h('span', { class: 'k-ic go' }, ic('dl', 14)), h('span', { class: 'k-ic go' }, ic('dl', 14))))))))) : null);
  }
  function avScreen() {
    const v = S.meeting.av;
    return page(h('b', null, ic('doc'), ' AV configurations'), h('b', { class: 'k-subh' }, 'Participant/Speaker'),
      row('Video resolution', select(['Auto (adaptive)', 'High definition (1280×720)', 'Standard definition (640×480)', 'Low definition (320×240)'], v.res, (x) => { v.res = x; log('change', `Video resolution: ${x}`); })),
      row('Frame rate', select(['Auto (adaptive)', '15', '24', '30'], v.fps, (x) => { v.fps = x; log('change', `Frame rate: ${x}`); })),
      row('Audio bitrate', select(['Auto (adaptive)', 'Narrowband (8-12 kbps)', 'Wideband (16-20 kbps)', 'Fullband (28-40 kbps)', 'Fullband (48-64 kbps)'], v.bitrate, (x) => { v.bitrate = x; log('change', `Audio bitrate: ${x}`); })),
      row('Stereo sound', toggle(v.stereo, null, set(v, 'stereo', 'Stereo sound'))),
      row('Audio level', h('input', { type: 'range', min: 0, max: 100, value: v.level, class: 'k-range', on: { change: (e) => { v.level = Number(e.target.value); log('change', `Audio level: ${e.target.value}`); } } })),
      row('Audio processing *', toggle(v.processing, null, set(v, 'processing', 'Audio processing')), h('small', { class: 'k-mini' }, '* Echo cancellation, Automatic gain control, Noise suppression (Default is ON)')),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { log('save', 'AV configurations updated'); toastK('AV configurations updated'); } } }, 'Update')));
  }
  function featuresScreen() {
    const ft = S.meeting.features, locked = S.meeting.status !== 'scheduled';
    const t = (k, label) => h('div', { class: 'k-rowsp k-feat' }, h('span', null, label), toggle(ft[k], null, set(ft, k, label), locked));
    return page(h('b', null, ic('lock'), ' Meeting features'), h('div', { class: 'k-warn strong' }, "You can't enable these after the meeting starts. Once enabled, they can't be turned off."),
      row('Lobby (waiting room)', check(ft.lobby, 'Enable Lobby (waiting room)', set(ft, 'lobby', 'Enable lobby'), locked), h('div', { class: 'k-sub' }, check(ft.lobbyP, 'Lobby for participants/speakers', set(ft, 'lobbyP', 'Lobby for participants/speakers'), locked || !ft.lobby), check(ft.lobbyV, 'Lobby for viewers-only', set(ft, 'lobbyV', 'Lobby for viewers-only'), locked || !ft.lobby))),
      row('Available features for participant/speaker', t('users', 'Active user list'), t('docs', 'Documents'), t('msg', 'Messaging'), t('polls', 'Polls'), t('request', 'Request list'), t('share', 'Screen share')),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { log('save', 'Meeting features saved'); toastK('Meeting features updated'); } } }, 'Save')));
  }
  function mGlossariesScreen() {
    const M = S.modal;
    const g = M?.kind === 'gconfirm-m' ? M : null;
    return shell(tabs(), h('section', { class: 'k-card' }, ...glossaryTable()),
      g ? modal('Confirm glossary change', [h('p', null, `Use "${g.g.name}" for this meeting?`)], [['Cancel', () => { S.modal = null; draw(); }, 'ghost'], ['OK', () => { S.meeting.glossary = g.g.name; if (S.meeting === S.mine) S.flags.usedGlossary = g.g.name; log('change', `Glossary for this meeting: ${g.g.name}`); S.modal = null; toastK('Glossary updated'); draw(); }]]) : glossaryModal());
  }

  // Meeting statistics (finished meetings): the report, as in the client portal.
  function statsScreen() {
    const m = S.meeting, mine = m === S.mine;
    const mins = mine ? Math.max(1, Math.round((Date.now() - S.t0) / 60000)) : ({ '30 minutes': 30, '1 hour': 58, '2 hours': 117, '3 hours': 176, '4 hours 55 minutes': 291 })[m.dur] || 60;
    const langs = m.kind === 'hi' ? m.speakers : m.translations;
    const users = m.participants.length + m.operators.length + m.viewers.length + 1;
    const tile = (k, icn, v, sub) => h('div', { class: 'k-tile' }, h('small', null, k), h('div', null, h('span', { class: 'k-tile-ic' }, ic(icn, 15)), h('b', null, String(v)), sub ? h('small', { class: 'k-mini' }, ` ${sub}`) : null));
    const bars = (labels) => h('div', { class: 'k-chart' }, svg(`<svg viewBox="0 0 220 120" width="100%" height="120"><g stroke="var(--mock-e5e5e5)">${[20, 45, 70, 95].map((y) => `<line x1="24" x2="215" y1="${y}" y2="${y}"/>`).join('')}</g>${labels.map((l, i, a) => { const w = 150 / a.length; const x = 40 + i * (180 / a.length); return `<rect x="${x}" y="${20 + (i * 17) % 40}" width="${w}" height="${75 - (i * 17) % 40}" fill="var(--mock-14a88a)"/><text x="${x + w / 2}" y="112" font-size="8" text-anchor="middle" fill="var(--c-555555)">${l}</text>`; }).join('')}</svg>`));
    const pie = () => h('div', { class: 'k-chart' }, svg('<svg viewBox="0 0 120 120" width="120" height="120"><circle cx="60" cy="55" r="45" fill="var(--mock-14a88a)"/><line x1="60" y1="10" x2="60" y2="55" stroke="var(--white)"/><text x="60" y="115" font-size="9" text-anchor="middle" fill="var(--c-555555)">participant</text></svg>'));
    const map = () => h('div', { class: 'k-chart k-map' }, svg('<svg viewBox="0 0 220 110" width="100%" height="110"><g fill="var(--mock-e3e6ea)"><ellipse cx="55" cy="40" rx="38" ry="22"/><ellipse cx="70" cy="82" rx="16" ry="22"/><ellipse cx="118" cy="38" rx="20" ry="16"/><ellipse cx="122" cy="76" rx="18" ry="24"/><ellipse cx="170" cy="42" rx="40" ry="24"/><ellipse cx="190" cy="90" rx="16" ry="10"/></g><circle cx="114" cy="36" r="3.5" fill="var(--mock-2c6e9b)"/></svg>'));
    const panel = (t, d, body) => h('div', { class: 'k-panel k-stat' }, h('b', null, t), h('small', { class: 'k-mini' }, d), body);
    const none = () => h('div', { class: 'k-none' }, ic('help', 18), h('b', null, 'No viewer data'));
    const lang = S.rtab === 'languages';
    return shell(tabs(), h('section', { class: 'k-card' },
      h('div', { class: 'k-cardh' }, h('b', null, ic('doc'), ' Report'), iconBtn(ic('dl'), 'Print report', () => { log('click', 'Print report'); toastK("The browser's print window opens: save it as a PDF"); })),
      h('div', { class: 'k-report' },
        h('div', null, h('nav', { class: 'k-tabs' }, ...[['details', 'Details'], ['languages', 'Languages']].map(([k, l]) => h('button', { class: `k-tab ${(S.rtab || 'details') === k ? 'on' : ''}`, type: 'button', on: { click: () => { S.rtab = k; log('nav', `Report: ${l}`); draw(); } } }, l))),
          lang ? h('div', { class: 'k-rdet' }, h('small', { class: 'k-mini' }, m.kind === 'hi' ? 'Human interpretation' : 'Powered by KUDO AI'), h('ol', null, langs.map((l) => h('li', null, l))))
            : h('div', { class: 'k-rdet' }, ...[['Meeting Name', m.name], ['Description', '-'], ['Created By', 'Demo NDK'], ['Scheduled Date', dOf(m).date], ['Timezone', 'Brussels']].map(([k, v]) => h('div', null, h('small', null, k), h('div', null, v))))),
        h('div', { class: 'k-tiles' }, tile('Duration', 'clock', mins, 'minutes'), tile('Languages', 'lang', langs.length), tile('Users', 'users', users), tile('Polls', 'doc', m.polls.length), tile('Documents', 'doc', m.files.length), tile('Participants', 'user', m.participants.length))),
      h('h4', { class: 'k-subh' }, 'Attendees Details'), h('small', { class: 'k-mini' }, 'This section provides insights into the users who actively participated in the meeting such as Participants and Hosts.'),
      h('div', { class: 'k-grid3' }, panel('User Statistics', 'Overview of the Roles distribution.', pie()), panel('Browser Details', 'Web browser used by participants and hosts.', bars(['Chrome', 'Edge'])), panel('Operating Systems', 'Operating systems used by participants and hosts.', bars(['Windows', 'macOS']))),
      h('div', { class: 'k-grid2' }, panel('Regional Statistics', 'Geographical distribution of the people connected to the meeting.', map()), panel('Language Statistics', 'Languages used by participants and hosts based on the number of individuals that selected each language. Note that a single user could have selected multiple languages.', bars(['Floor', ...langs.slice(0, 2).map((l) => l.replace(/ \(.*\)$/, ''))]))),
      h('h4', { class: 'k-subh' }, 'Audience Details'), h('small', { class: 'k-mini' }, 'This section provides insights into the users who passively followed the meeting such as Viewers.'),
      h('div', { class: 'k-grid2' }, panel('Browser Details', 'Web browser used by viewers.', none()), panel('Operating Systems', 'Operating systems used by viewers.', none()), panel('Regional Statistics', 'Geographical distribution of the people connected to the meeting.', none()), panel('Language Statistics', 'Languages used by viewers based on the number of individuals that selected each language. Note that a single user could have selected multiple languages.', none()))));
  }

  // ---------------------------------------------------------------- hints, scoring, report
  const evd = (re) => S.events.some((e) => re.test(e.what || ''));
  const named = (m, n) => !!m && m.name.toLowerCase().includes(n.toLowerCase());
  const aiLangs = (m) => m && m.speakers.length === 1 && m.speakers[0] === 'English' && m.translations.some(fr) && m.translations.some(de);
  // One scoring for the three video-meeting platforms: the platform's own settings (from VM), then KUDO, then the day.
  function vmRules() {
    const want = sc.want; // { name, label, time, langs: [[test, name]...] }
    const ok = (l) => ['English (US)', 'English (UK)'].includes(l) || want.langs.some(([t]) => t(l));
    return {
      next() {
        const x = S.vm.meet, m = S.mine, app = PL.app;
        if (!x) return `${app} tab: schedule "${want.label}", today ${want.time}, for 1 hour.`;
        if (!S.vm.ended && PL.bad(x)) return `${app}: ${PL.fix}`;
        if (!S.clip.some((c) => c.kind === 'vm-link')) return PL.copy;
        if (!m) return `KUDO portal: New meeting, AI speech translation meeting, with the same name as in the ${app.toLowerCase()}.`;
        if ((m.time || '14:00') !== want.time && m.status === 'scheduled') return `Edit the KUDO meeting: set its start time to ${want.time}, the time of the client's meeting.`;
        if (!m.force && m.status === 'scheduled') return 'Edit the KUDO meeting: tick "Force close meeting" so KUDO ends with the client\'s meeting.';
        if (!linked(m, x)) return m.external ? `The KUDO meeting must point at the client's meeting: platform ${PL.kudo} and the join link only (not the whole invitation). The External meeting switch is locked once created: create the meeting again.` : `Create the KUDO meeting with "External meeting" on: platform ${PL.kudo}, paste the join link. The switch is locked once the meeting is created.`;
        if (!m.autoRecord && m.status === 'scheduled') return 'Edit meeting: tick "Automatically record this meeting when it starts".';
        if (!S.vm.ended && S.vm.mode !== 'live') return `${app}: ${PL.start}. The KUDO meeting starts by itself with it.`;
        if (!S.vm.ended && S.vm.bot === 'waiting') return `The KUDO AI Translator bot is asking to come in: ${PL.admit}.`;
        if (!S.vm.ended && S.vm.bot === 'request') return 'Approve the bot\'s recording request: without it the bot hears nothing.';
        if (!S.vm.ended && S.vm.bot === 'denied') return 'The bot was turned away: KUDO Overview, "Add bot", then let it in this time.';
        if (!S.vm.ended && !S.flags.sawBotChat) return sc.vm === 'webex' ? 'The bot cannot post in the Webex chat: copy the Mobile Link on the KUDO meeting page, then paste it in the Webex Chat for attendees.' : 'Open the Chat: the bot posted the Mobile Link for attendees.';
        if (!S.vm.ended) return sc.vm === 'meet' ? 'The meeting is over: Leave call, then End the call (for everyone).' : sc.vm === 'webex' ? 'The meeting is over: the red X, then End meeting for all.' : 'The meeting is over: End it for all.';
        if (m.status === 'live') return 'KUDO stays open for the 1-hour grace period (no Force close): End Meeting on the KUDO Overview.';
        if (!S.flags.foundRecording) return 'KUDO portal: open the meeting, Content, Recordings & transcripts, then Download.';
        return null;
      },
      checks(m) {
        const x = S.vm.meet, own = !!S.mine, extra = m.translations.filter((l) => !ok(l));
        return [
          [`Meeting scheduled: "${want.label}", today ${want.time}, 1 hour`, !!x && x.topic.toLowerCase().includes(want.name) && x.time === want.time && x.dur === '1 hour', 8],
          ...PL.checks(x),
          ['AI speech & captions meeting with the same name', own && m.kind === 'ai' && m.type === 'speech' && named(S.mine, want.name), 8],
          [`KUDO meeting at the same time as the client's (${want.time})`, own && (m.time || '14:00') === want.time, 4],
          [`English speaker, ${want.langs.map((l) => l[1]).join(' and ')} translation, nothing extra`, own && m.speakers.length === 1 && m.speakers[0] === 'English' && want.langs.every(([t]) => m.translations.some(t)) && !extra.length, 8],
          ['"Force close meeting" ticked', own && !!m.force, 8],
          [`External meeting on, platform ${PL.kudo}`, own && m.external && m.platform === PL.kudo, 8],
          ['The join link pasted in KUDO', own && linked(m, x), 8],
          ['Automatic recording on', own && !!m.autoRecord && !!m.recording, 6],
          [PL.record ? 'Bot let in and its recording request approved' : 'Bot let in', !!S.flags.botIn, 10],
          [sc.vm === 'webex' ? 'Pasted the Mobile Link in the Webex chat (the bot cannot)' : 'Checked the Mobile Link the bot posted in the chat', !!S.flags.sawBotChat, 4],
          ['Meeting ended and KUDO closed', !!S.flags.vmEnded && own && m.status === 'finished', 4],
          ['Recordings downloaded from KUDO (Content, Recordings & transcripts)', !!S.flags.foundRecording, 6],
        ];
      },
      traps() {
        const t = [], F = S.flags, mn = S.mine;
        PL.traps(S.vm.meet, F).forEach((x) => x && t.push(x));
        if (mn?.external && mn.platform && mn.platform !== PL.kudo) t.push([`Chose ${mn.platform} as the meeting platform: the client is on ${PL.kudo}`, 5]);
        if (/\n/.test(mn?.link || '')) t.push(['Pasted the whole invitation in Meeting link: KUDO needs the join link only', 4]);
        if (F.botDenied) t.push(['Turned the bot away: it cannot translate until it is let in', 4]);
        if (F.cancelled) t.push(['Canceled the meeting', 10]);
        return t; },
    };
  }
  const RULES = {
    'platform-1': {
      next() {
        const m = S.mine, host = m?.participants.find((p) => p.email === HOST && p.role === 'Host');
        if (!m) return 'Create the meeting: New meeting, then AI speech translation.';
        if (m.kind !== 'ai') return 'This meeting is not an AI speech translation meeting: the client wants AI Translation.';
        if (!host) return m.participants.some((p) => p.email === HOST) ? 'The person is a participant, not the Host yet: Users, Participants, then Make Host on their row.' : 'Add the Host: Users, Participants, + Add participant.';
        if (!m.autoRecord) return 'The meeting must record itself: Edit meeting, Recording and transcript, tick "Automatically record this meeting when it starts". Do it before you start.';
        if (m.status === 'scheduled') return 'Start the meeting from the Overview.';
        if (m.status === 'live' && !(S.flags.liveAdded || []).some(es)) return 'Add Spanish while it is live: Edit meeting, translation languages, Update.';
        if (m.status === 'live' && m.pendingRestart) return 'The new language needs the translation service restarted: the circular arrow on the Overview.';
        if (m.status === 'live') return 'End the meeting from the Overview.';
        if (!S.flags.foundRecording) return 'Find the recordings: Content, Recordings & transcripts, then Download.';
        return null;
      },
      checks(m, F) {
        const host = m.participants.find((p) => p.email === HOST && p.role === 'Host');
        const extra = m.translations.filter((l) => !['English (US)', 'English (UK)'].includes(l) && !fr(l) && !de(l) && !es(l));
        return [
          ['AI speech & captions meeting created', !!S.mine && m.kind === 'ai' && m.type === 'speech', 8],
          [`Named "${NAME}"`, named(S.mine, 'quarterly partner update'), 4],
          ['English as the only speaker language', m.speakers.length === 1 && m.speakers[0] === 'English', 8],
          ['French and German as translation languages, nothing extra', m.translations.some(fr) && m.translations.some(de) && !extra.length, 8],
          ['Automatic recording on before the start', !!m.autoRecord && !!m.recording, 10],
          [`${HOST} is the Host`, !!host, 10],
          ['Meeting started', !!F.started && !F.cancelled, 6],
          ['Spanish added while live', (F.liveAdded || []).some(es), 12],
          ['Translation service restarted after adding Spanish', !!F.restarted, 12],
          ['Meeting ended after Spanish was added', !!F.ended && !F.endedBeforeSpanish, 6],
          ['Recordings found in Content, Recordings & transcripts', !!F.foundRecording, 16],
        ];
      },
      traps(m, F) {
        const t = [];
        if (F.endedBeforeSpanish && F.ended) t.push(['Ended the meeting before adding Spanish: an AI meeting cannot be restarted', 10]);
        if (F.cancelled) t.push(['Canceled the meeting', 10]);
        if ((F.addedBeforeStart || []).some(es)) t.push(['Added Spanish before the start, not while live', 4]);
        if (F['locked_Speaker language']) t.push(['Tried to change the speaker language while live (locked)', 3]);
        if ((F.removed || []).length) t.push([`Removed a language (${F.removed.join(', ')})`, 4]);
        if (F.restartNoChange) t.push(['Restarted the translation service with nothing to apply', 2]);
        if (S.events.some((e) => e.type === 'trap' && /Deleted/.test(e.what))) t.push(['Deleted a user from the meeting', 3]);
        return t;
      },
    },
    'operator-1': {
      next() {
        const o = S.mine.op, f = S.flags;
        if (!o) return 'Open "Board Update" and its Operator link (the arrow next to Operator), then OK for the audio.';
        if (o.lobby.length) return 'User list: two people wait in the lobby. Let them in with the ✓.';
        if (!f.opReply) return 'Messages, Technical Support: answer the participant whose microphone won\'t open.';
        if (!f.opRec) return 'Start the recording: Recording OFF at the bottom.';
        if (!f.opAccepted) return 'Request list: give the floor with the ✓ next to the person asking to speak.';
        if (!f.opPollPublished) return 'Polls: Start poll, then End poll, then Publish results.';
        if (!f.opDoc) return 'Document: Upload, choose the type PDF and Agenda.pdf, Save.';
        if (!f.opMuted) return 'User list: mute Jean Martin with the microphone next to his name (removing him would be final).';
        if (!f.opEnded) return 'Close the meeting for everyone: the arrow next to Leave, End Meeting.';
        return null;
      },
      checks() { const o = S.mine.op || { lobby: [1], on: [], rejected: [] }, f = S.flags, r = f.opReply || ''; return [
        ['Both people let in from the lobby', !o.lobby.length && ['Jean Martin', 'Amira Haddad'].every((n) => o.on.includes(n)), 15],
        ['Answered Technical Support about the microphone (allow it for the site, check the device)', /micro|mic\b/i.test(r) && /allow|permission|authori|approve|icon|address|url|lock|browser|settings|device|select/i.test(r), 15],
        ['Recording started, and still on', !!f.opRec && !!o.rec, 15],
        ['Gave the floor to the person asking to speak', !!f.opAccepted, 10],
        ['Poll started, ended and results published', !!f.opPollPublished, 15],
        ['Agenda.pdf uploaded as a PDF', f.opDoc === 'Agenda.pdf' && (o.docs || []).some((d) => d.file === 'Agenda.pdf' && d.type === 'PDF'), 10],
        ['Muted Jean Martin\'s noisy microphone (without removing him)', !!f.opMuted && !(o.removed || []).includes('Jean Martin'), 10],
        ['Ended the meeting for everyone once the rest was done', !!f.opEnded && !f.opEndedEarly, 10],
      ]; },
      traps() { const t = [], o = S.mine.op || { removed: [], rejected: [] };
        if (o.rejected.length) t.push([`Rejected ${o.rejected.join(' and ')} from the lobby`, 8]);
        if (o.removed.length) t.push([`Removed ${o.removed.join(' and ')} from the meeting: removing is final`, 10]);
        if (S.flags.opRecStopped) t.push(['Stopped the recording', 5]);
        if (S.flags.opEnded && S.flags.opEndedEarly) t.push(['Ended the meeting before everything was done: it can\'t be reopened', 10]);
        return t; },
    },
    'hybrid-1': {
      next() {
        const m = S.mine, em = 'marc.dubois@av-demo.com';
        if (!m || m.kind !== 'hi') return 'Create the meeting: New meeting, then Human interpretation.';
        if (!m.adv?.audioMgr) return 'Audio manager is off, and it can\'t be changed once the meeting is created: create the meeting again with Advanced settings, Audio manager on.';
        if (!(m.audioMgrs || []).some((x) => x.email === em)) return 'Add Marc: Users, Audio Managers, + Add Audio Manager.';
        if (!R('how')) return 'Open "Reply to the client": one line on what Marc does next.';
        return null;
      },
      checks(m) { const em = 'marc.dubois@av-demo.com', txt = R('how')?.text || ''; return [
        ['Human interpretation meeting created', !!S.mine && m.kind === 'hi', 10],
        ['Named "Annual Assembly"', named(S.mine, 'annual assembly'), 5],
        ['English, French and Spanish as spoken languages', ['English', 'French', 'Spanish'].every((l) => m.speakers.includes(l)), 10],
        ['Audio manager turned on when creating the meeting', !!m.adv?.audioMgr, 30],
        ['Marc added under Users, Audio Managers', (m.audioMgrs || []).some((x) => x.email === em), 30],
        ['Told Marc his next step: sign in, then Venue audio IN and OUT (or the Dante channels) in the meeting\'s Settings', /venue audio|dante|channel|rout/i.test(txt) && /sign|log|invit|account|e-?mail|settings/i.test(txt), 15],
      ]; },
      traps(m, F) { const t = [], em = 'marc.dubois@av-demo.com';
        if ((F.created || []).includes('ai')) t.push(['Created an AI meeting: the booths in the hall come into KUDO through Venue audio IN, which is for Human interpretation only', 5]);
        if (m.participants.some((x) => x.email === em) || m.operators.some((x) => x.email === em)) t.push(['Added Marc as a participant or operator: the routing needs the Audio Manager role', 8]);
        if (F.started) t.push(['Started the meeting: the routing is set up and tested before it starts', 6]);
        if (F.cancelled) t.push(['Canceled the meeting', 10]);
        return t; },
    },
    'hi-2': {
      next() {
        const m = S.mine, em = 'lucia.moreno@interp-demo.com';
        if (!(m.interpreters || []).some((x) => x.email === em)) return 'Open "Partner Briefing", then Users, Interpreters: + Add Interpreter with her email.';
        if (!S.clip.some((c) => c.kind === 'interpreter' && c.meeting === m)) return 'Copy the Interpreter link from the links panel.';
        if (!evd(/Opened the Interpreter link/)) return 'Open the Interpreter link (the arrow next to it) to see what Lucia gets.';
        if (!R('link') || !R('how')) return 'Open "Reply to the client": her link, and one line on how she gets in.';
        return null;
      },
      checks(m) { const em = 'lucia.moreno@interp-demo.com', txt = R('how')?.text || ''; return [
        ['Lucia added under Users, Interpreters', (m.interpreters || []).some((x) => x.email === em), 30],
        ['No KUDO interpreters booked', !m.booked, 15],
        ['Gave Lucia the Interpreter link of "Partner Briefing"', isK('link', ['interpreter']), 30],
        ['Told her to sign in with her own KUDO account (her email and the password she creates from the invitation)', /password/i.test(txt) && /(sign|log)\s?(in|on)|e-?mail|account|login|invit/i.test(txt), 15],
        ['Opened the Interpreter link to see what she gets', evd(/Opened the Interpreter link/), 10],
      ]; },
      traps(m, F) { const t = [];
        if (m.booked) t.push(['Booked KUDO interpreters: the client brings its own', 10]);
        if (F.cancelled) t.push(['Canceled the meeting', 10]);
        if (F.started) t.push(['Started the meeting a week early', 6]);
        if (m.participants.some((x) => x.email === 'lucia.moreno@interp-demo.com')) t.push(['Added Lucia as a participant: interpreters go under Users, Interpreters', 5]);
        if (R('link') && R('link').kind === 'participant') t.push(['Gave the interpreter the Participant/Speaker link', 6]);
        return t; },
    },
    'hi-1': {
      next() {
        const m = S.mine;
        if (!m || m.kind !== 'hi') return 'Create the meeting: New meeting, then Human interpretation.';
        if (m.day !== '2026-11-30') return 'The meeting must be on Monday 30 November: Edit meeting, click the start date and pick 30 in the calendar, Update.';
        if (!m.booked) return 'Book the interpreters: the Book Interpreters button on the Overview.';
        if (!evd(/preparation materials/i)) return 'Open the place for the agenda and slides: "Add preparation materials" (on the booking page or the Overview).';
        return null;
      },
      checks(m, F) {
        const b = m.booked || {};
        return [
          ['Human interpretation meeting created', !!S.mine && m.kind === 'hi', 10],
          ['Named "Board Meeting"', named(S.mine, 'board meeting'), 4],
          ['English and French as spoken languages, nothing extra', m.speakers.length === 2 && m.speakers.includes('English') && m.speakers.includes('French'), 10],
          ['Scheduled on Monday 30 November 2026', m.day === '2026-11-30', 12],
          ['Interpreters booked', !!m.booked, 20],
          ['Subject matter Banking / Finance', b.subject === 'Banking / Finance', 10],
          ['Topic "Annual results" given to the interpreters', (b.topics || []).some((t) => /annual results/i.test(t)), 8],
          ['Meeting kept scheduled (not started or canceled)', !!S.mine && m.status === 'scheduled', 8],
          ['Found where to add preparation materials', evd(/preparation materials/i), 18],
        ];
      },
      traps(m, F) {
        const t = [];
        if ((F.created || []).includes('ai')) t.push(['Created an AI meeting: interpreters are booked on Human interpretation meetings', 5]);
        if (F.cancelled) t.push(['Canceled the meeting', 10]);
        if (F.started) t.push(['Started the meeting days before it takes place', 6]);
        return t;
      },
    },
    'rtmp-1': {
      next() {
        const m = S.mine, st = m?.bc?.streams || [], keys = S.studio.keys.map((k) => k.key);
        if (!m || m.kind !== 'ai') return 'Create the meeting: New meeting, then AI speech translation.';
        if (S.studio.keys.length < 3) return 'In the YouTube Studio tab, create one stream key per language (+ Create stream key): French, then German.';
        if (!m.bc?.rtmp) return 'In KUDO, turn RTMP on: Settings, Broadcast, RTMP Stream.';
        if (!st.some((x) => fr(x.lang) && keys.includes(x.key))) return 'Add the French stream: + Add RTMP stream, YouTube Live, paste the studio\'s stream URL and the French key, French.';
        if (!st.some((x) => de(x.lang) && keys.includes(x.key))) return 'Add the German stream with the German key from the studio.';
        if (m.status !== 'live') return 'Start the meeting from the Overview first: the broadcast can only start once the meeting runs.';
        if (!m.bc.rlive) return 'Start the broadcast: Settings, Broadcast, Start broadcast (RTMP).';
        if ((S.flags.studioSaw?.size || 0) < 2) return 'Check in YouTube Studio that each stream key shows LIVE (switch the stream key to see each one).';
        return null;
      },
      checks(m, F) {
        const st = m.bc?.streams || [], keys = S.studio.keys.slice(1).map((k) => k.key), URLOK = (x) => x.url.replace(/\/+$/, '') === S.studio.url && x.medium === 'YouTube Live';
        const frS = st.find((x) => fr(x.lang)), deS = st.find((x) => de(x.lang));
        return [
          ['AI speech & captions meeting "Product Day"', !!S.mine && m.kind === 'ai' && m.type === 'speech' && named(S.mine, 'product day'), 6],
          ['English speaker language; French and German translation', aiLangs(m), 6],
          ['A stream key created in the studio for each language', keys.length >= 2, 10],
          ['RTMP Stream on', !!m.bc?.rtmp, 6],
          ['French stream: YouTube Live, the studio URL and a studio key', !!frS && URLOK(frS) && S.studio.keys.some((k) => k.key === frS.key), 14],
          ['German stream: YouTube Live, the studio URL and a studio key', !!deS && URLOK(deS) && S.studio.keys.some((k) => k.key === deS.key), 14],
          ['One stream per language, each with its own key', st.length === 2 && new Set(st.map((x) => x.key)).size === 2, 8],
          ['Meeting started', !!F.started && !F.cancelled, 10],
          ['RTMP broadcast started', !!F.rtmpStarted, 14],
          ['Checked in the studio that both streams are live', (F.studioSaw?.size || 0) >= 2, 12],
        ];
      },
      traps(m, F) {
        const t = [], st = m.bc?.streams || [];
        if (evd(/Same stream key/)) t.push(['Used one stream key for two streams: it interrupts both', 6]);
        if (st.some((x) => !S.studio.keys.some((k) => k.key === x.key))) t.push(['Typed a stream key that does not exist in the studio', 5]);
        if (m.bc?.hls) t.push(['Turned HLS on: the client asked for YouTube (RTMP)', 3]);
        if (F.cancelled) t.push(['Canceled the meeting', 10]);
        if (F.ended) t.push(['Ended the meeting', 8]);
        return t;
      },
    },
    'hls-1': {
      next() {
        const m = S.mine, pub = readCode(S.site.published?.find((b) => b.type === 'embed')?.code);
        if (!m || m.kind !== 'ai') return 'Create the meeting: New meeting, then AI speech translation.';
        if (!m.bc?.hls) return 'Turn HLS on: Settings, Broadcast, HLS Stream.';
        if (m.bc.dur !== '3 hours') return 'Set the Stream Duration to 3 hours.';
        if (!(S.flags.wcodes || []).includes('broadcasting')) return 'Copy the code for the web page: Viewer-Only, Copy widget code, Broadcasting.';
        if (!(pub?.kind === 'wcode-broadcasting' && pub.m === m)) return 'Client website tab: Enter code in the embed element, paste the Broadcasting code, Apply, then Publish.';
        if (m.status !== 'live') return 'Back in KUDO, start the meeting from the Overview.';
        if (!m.bc.live) return 'Start the HLS broadcast: Settings, Broadcast, Start broadcast.';
        if (!S.flags.sawHls) return 'Client website tab: View site (or Reload) and check the player is live.';
        return null;
      },
      checks(m, F) {
        const pub = readCode(S.site.published?.find((b) => b.type === 'embed')?.code);
        return [
          ['AI speech & captions meeting "Investor Day"', !!S.mine && m.kind === 'ai' && m.type === 'speech' && named(S.mine, 'investor day'), 6],
          ['English speaker language; French and German translation', aiLangs(m), 6],
          ['HLS Stream on', !!m.bc?.hls, 10],
          ['Stream Duration 3 hours', m.bc?.dur === '3 hours', 8],
          ['Broadcasting widget code copied', (F.wcodes || []).includes('broadcasting'), 8],
          ['The Broadcasting code of this meeting published on the client\'s page', pub?.kind === 'wcode-broadcasting' && pub.m === m, 20],
          ['Meeting started', !!F.started && !F.cancelled, 10],
          ['HLS broadcast started', !!F.hlsStarted, 14],
          ['Checked the live player on the published page', !!F.sawHls, 13],
          ['Only HLS used (RTMP left off)', !m.bc?.rtmp, 5],
        ];
      },
      traps(m, F) {
        const t = [], pub = readCode(S.site.published?.find((b) => b.type === 'embed')?.code);
        if ((F.wcodes || []).includes('real time') || pub?.kind === 'wcode-real time') t.push(['Used the Real time stream code: the page would not show the broadcast', 6]);
        if (pub && pub.kind !== 'wcode-broadcasting' && pub.kind !== 'wcode-real time') t.push(['Put the wrong code on the page (a link or the iframe widget instead of the Broadcasting code)', 6]);
        if (F.cancelled) t.push(['Canceled the meeting', 10]);
        if (F.ended) t.push(['Ended the meeting', 8]);
        return t;
      },
    },
  };
  const R = (id) => S.reply[id];
  const isK = (id, kinds, m = S.mine) => !!R(id) && kinds.includes(R(id).kind) && R(id).meeting === m;
  const WRONG = { participant: 'a Participant/Speaker link: it gives them a microphone and camera', operator: 'the Operator link: it gives full control of the meeting', viewer: 'the Viewer-Only link', mobile: 'the Mobile Link', qr: 'the QR code', iframe: 'the iframe widget code', interpreter: 'the Interpreter link', 'wcode-real time': 'the Real time stream code', 'wcode-broadcasting': 'the Broadcasting code (for HLS)' };
  Object.assign(RULES, {
    'platform-2': {
      next() {
        const need = [['speakers', 'participant', 'Participant/Speaker link'], ['attendees', 'viewer', 'Viewer-Only link'], ['producer', 'operator', 'Operator link'], ['web', 'iframe', 'iframe widget'], ['room', 'mobile', 'Mobile Link (or the QR code)']];
        for (const [, k, l] of need) if (!S.clip.some((c) => c.kind === k)) return `Open "Partner Summit" and copy the ${l} from the links panel.`;
        const miss = sc.reply.find((r) => !R(r.id)); if (miss) return `Open "Reply to the client" and choose what ${miss.label.toLowerCase()} need.`;
        return null;
      },
      checks() { return [
        ['Speakers: the Participant/Speaker link', isK('speakers', ['participant']), 20],
        ['Browser attendees: the Viewer-Only link', isK('attendees', ['viewer']), 20],
        ['Event producer: the Operator link', isK('producer', ['operator']), 20],
        ['Web team: the iframe widget code', isK('web', ['iframe']), 20],
        ['People in the room: the Mobile Link or its QR code', isK('room', ['mobile', 'qr']), 20],
      ]; },
      traps() { const t = [];
        sc.reply.forEach((r) => { const c = R(r.id); if (!c) return; if (c.kind === 'participant' && r.id !== 'speakers') t.push([`Gave ${r.label.toLowerCase()} ${WRONG.participant}`, 6]); if (c.kind === 'operator' && r.id !== 'producer') t.push([`Gave ${r.label.toLowerCase()} ${WRONG.operator}`, 8]); if (c.meeting !== S.mine) t.push([`Gave ${r.label.toLowerCase()} a link from another meeting`, 6]); });
        return t; },
    },
    'widget-1': {
      next() {
        const pub = readCode(S.site.published?.find((b) => b.type === 'embed')?.code), draft = readCode(S.site.blocks.find((b) => b.type === 'embed')?.code);
        if (!S.clip.some((c) => c.kind === 'iframe' && c.meeting === S.mine)) return 'Open "Global Summit - Day 2" (Day 2, not Day 1) and copy the iframe widget under KUDO language access.';
        if (!(draft?.kind === 'iframe' && draft.m === S.mine)) return 'Client website tab: Enter code in the embed element, paste the Day 2 iframe widget, Apply.';
        if (!(pub?.kind === 'iframe' && pub.m === S.mine)) return 'Publish the page.';
        if (!S.flags.sawWidget) return 'View site: check the widget shows "Welcome! Global Summit - Day 2".';
        return null;
      },
      checks() { const pub = readCode(S.site.published?.find((b) => b.type === 'embed')?.code); return [
        ['Opened the Day 2 session', S.events.some((e) => /Open Global Summit - Day 2/.test(e.what)), 15],
        ['An iframe widget code on the page', pub?.kind === 'iframe', 25],
        ['The widget of Day 2, not Day 1', pub?.kind === 'iframe' && pub.m === S.mine, 25],
        ['Page published', !!S.site.published, 15],
        ['Checked the widget on the published page', !!S.flags.sawWidget, 20],
      ]; },
      traps() { const t = [], pub = readCode(S.site.published?.find((b) => b.type === 'embed')?.code);
        if (pub?.m && pub.m !== S.mine) t.push(['Put the Day 1 widget on the page: each session has its own, and it stops working when that session ends', 8]);
        if (pub && pub.kind !== 'iframe') t.push([`Put ${WRONG[pub.kind] || 'something else'} on the page instead of the iframe widget`, 6]);
        return t; },
    },
    'ringcentral-1': {
      next() {
        const sv = S.rc.saved, id = idsOf(S.mine).v;
        if (!S.clip.some((c) => c.kind === 'mobile' && c.meeting === S.mine)) return 'Open "Sales Town Hall" and copy its Mobile Link: the Widget ID is the meeting ID at the end of it.';
        if (!(sv.on && sv.wid === id)) return 'RingCentral Events tab: Venue, Stages, the pencil on Main Stage. Under Apps, the KUDO app (not KUDO (Preview)): Tab Name "Translation", the Widget ID (the ID only), tick Enabled, then Save.';
        if (sv.cc) return 'Edit Main Stage again: under Live closed captioning, clear "Enable RingCentral closed captions (English only)". KUDO brings the captions in its own tab. Save.';
        if (sv.pOn) return 'Edit Main Stage again and clear Enabled on KUDO (Preview): it is a test version, attendees would see two tabs. Save.';
        if (!S.flags.rcPreviewed) return 'Preview Event, Stage, the Translation tab: choose a language under Voice, as an attendee would.';
        if (!R('wid')) return 'Open "Reply to the client" and type the Widget ID (the ID only) for the producer\'s other stages.';
        return null;
      },
      checks() { const v = (R('wid')?.text || '').replace(/\s/g, ''), id = idsOf(S.mine).v, sv = S.rc.saved; return [
        ['Looked in the right session ("Sales Town Hall")', S.events.some((e) => /Open Sales Town Hall/.test(e.what)), 5],
        ['Copied the Mobile Link', S.clip.some((c) => c.kind === 'mobile' && c.meeting === S.mine), 10],
        ['KUDO app on the Main Stage with the right Widget ID, saved', sv.wid === id, 25],
        ['KUDO app Enabled', !!sv.on, 10],
        ['Tab named "Translation"', /^translation$/i.test(String(sv.tab).trim()), 5],
        ['RingCentral closed captions cleared (English only: KUDO brings the captions)', sv.cc === false, 5],
        ['Checked it in Preview Event, language chosen', !!S.flags.rcPreviewed, 15],
        ['Gave the producer the right Widget ID', v === id, 15],
        ['Gave the ID only, not the whole link', !!v && !/[/:.]/.test(v), 10],
      ]; },
      traps() { const t = [], v = (R('wid')?.text || '').replace(/\s/g, ''), ids = idsOf(S.mine), w = S.rc.saved.wid;
        if (/[/:]/.test(w)) t.push(['Pasted the whole link into Widget ID: RingCentral needs the meeting ID only', 5]);
        if (S.rc.saved.pOn) t.push(['Enabled KUDO (Preview): a test version of the app, and attendees would see two tabs', 6]);
        if (S.rc.saved.eUrl) t.push(['Put a link in URL embed (sidepanel): KUDO goes through its own app, with the Widget ID', 4]);
        if (w && (w.includes(ids.p) || w.includes(ids.o))) t.push(['Used the Participant or Operator meeting ID in RingCentral: the Widget ID is the one in the Mobile Link', 8]);
        if (/[/:]/.test(v)) t.push(['Gave the whole link: the producer needs the meeting ID only', 5]);
        if (v.includes(ids.p) || v.includes(ids.o)) t.push(['Gave the Participant or Operator meeting ID: the Widget ID is the one in the Mobile Link', 8]);
        return t; },
    },
    'teams-1': {
      next() {
        const t = S.tm, k = t.kudo;
        if (t.ev.start !== '14:00') return 'Microsoft Teams: open "Quarterly All-hands", move it to 14:00 and click "Save and close".';
        if (!t.added) return 'In the meeting, click Apps, search KUDO and Add it.';
        if (t.region !== 'eu' && !k?.step) return 'Log in to KUDO with "Meeting data will be processed in" set to European Union.';
        if (k.step !== 'overview') return 'KUDO tab: AI Translation, NEXT, Audio + Captions, English to Spanish and Arabic, Force Close KUDO Meeting on, SAVE.';
        if (k.start !== t.ev.start) return 'The Teams meeting moved after KUDO was set up: KUDO tab, Sync meeting.';
        if (!tmOptsOk()) return 'Meeting options: Who can present? Specific people (Sara, Tomás and Amira), Allow mic for attendees? No, Allow camera for attendees? No, then Save.';
        if (t.view !== 'live') return 'Join the meeting.';
        if (t.bot === 'lobby') return 'The KUDO AI Translator bot is in the waiting room: Admit it.';
        if (t.bot === 'denied' || t.bot === 'gone') return 'Leave, open the KUDO tab and click "+ Add bot", then join and Admit it.';
        if (!S.flags.tmSawChat) return 'Open the Chat: the bot posted the Mobile Link for anyone on a phone.';
        if (t.panel !== 'kudo' || !t.ok) return 'Click KUDO in the meeting toolbar and accept the notice (OK).';
        if (t.voice !== 'Spanish (Spain)' || t.cap !== 'English (US)') return 'In the KUDO panel: Voice Spanish, Captions English. Keep the panel open.';
        return null;
      },
      checks() {
        const t = S.tm, k = t.kudo || {}, made = k.step === 'overview', extra = (k.translations || []).filter((l) => !['English (US)', 'English (UK)', 'Arabic'].includes(l) && !es(l));
        return [
          ['Teams meeting moved to 14:00 and saved', t.ev.start === '14:00', 6],
          ['KUDO added to the meeting from Apps', !!t.added, 6],
          ['Meeting data processed in the European Union', t.region === 'eu', 10],
          ['AI Translation, Audio + Captions', made && k.type === 'ai' && k.ttype === 'speech', 8],
          ['English speaker, Spanish and Arabic translation, nothing extra', made && k.speakers.length === 1 && k.speakers[0] === 'English' && k.translations.some(es) && k.translations.includes('Arabic') && !extra.length, 8],
          ['Force Close KUDO Meeting on', made && !!k.force, 8],
          ['Recording and Transcript on, recorded automatically', made && !!k.rec && !!k.auto, 6],
          ['Mobile Link on', made && !!k.mobile, 4],
          ['KUDO meeting at the Teams time (Sync meeting if it moved)', made && k.start === t.ev.start && t.ev.start === '14:00', 10],
          ['Meeting options: only the three leaders present, attendees without mic or camera, saved', tmOptsOk(), 10],
          ['Bot admitted from the waiting room', !!S.flags.tmAdmitted, 12],
          ['Saw the Mobile Link the bot posted in the chat', !!S.flags.tmSawChat, 6],
          ['KUDO panel open with Spanish voice and English captions', t.view === 'live' && t.panel === 'kudo' && t.ok && t.bot === 'in' && t.voice === 'Spanish (Spain)' && t.cap === 'English (US)', 16],
        ];
      },
      traps() {
        const t = [], F = S.flags, k = S.tm.kudo;
        if (F.tmDenied) t.push(['Denied the KUDO bot in the waiting room: it had to be added again', 4]);
        if (S.tm.opts.lobby === 'everyone') t.push(['Let everyone bypass the lobby: the KUDO bot still waits there (the external-bot policy), and anyone with the link walks straight in', 6]);
        if (k?.audio) t.push(['Turned on Audio Manager: it is for venue audio in hybrid events, not needed here', 2]);
        if (k?.type === 'hi') t.push(['Chose Human Interpretation: the client wants AI translation', 4]);
        if (F.cancelled) t.push(['Canceled the meeting', 10]);
        return t; },
    },
    'glossary-1': (() => {
      const GN = 'brightwave partner webinar';
      const gl = () => S.glossaries.find((g) => g.mine && g.name.trim().toLowerCase() === GN);
      const has = (g, act, term, extra = () => true) => !!g && g.items.some((t) => t.act === act && t.term.trim().toLowerCase() === term && extra(t));
      const eq = (a, b) => String(a || '').trim().toLowerCase() === b.toLowerCase();
      const trOk = (g) => has(g, 'tr', 'account manager', (t) => eq(t.tr.English, 'Account Manager') && eq(t.tr.French, 'Responsable de compte') && eq(t.tr.Spanish, 'Gerente de cuenta'))
        || (!!g && g.items.some((t) => t.act === 'tr' && eq(t.tr.English, 'Account Manager') && eq(t.tr.French, 'Responsable de compte') && eq(t.tr.Spanish, 'Gerente de cuenta')));
      const repOk = (g) => has(g, 'rep', 'b-studio', (t) => eq(t.with, 'Brightwave Studio'));
      return {
        next() {
          const g = gl();
          if (!g) return 'My glossaries, the Glossaries tab, then Create glossary: name it "Brightwave Partner Webinar".';
          if (!has(g, 'rec', 'ngozi okafor')) return 'Open the glossary, New terms, Add term: Recognize for the speaker, Ngozi Okafor.';
          if (!repOk(g)) return 'Add term with Replace: Term "B-Studio", Replace with "Brightwave Studio".';
          if (!has(g, 'dnt', 'brightwave studio')) return 'Add term with Do-not-translate: Brightwave Studio stays in English.';
          if (!has(g, 'block', 'project falcon')) return 'Add term with Block: Project Falcon must never appear.';
          if (!trOk(g)) return 'Add term with Translate as: English "Account Manager", then Add translation for French and Spanish with the approved terms.';
          if (S.flags.usedGlossary !== g.name) return 'My meetings, open Brightwave Partner Webinar, the My glossaries tab, the menu next to your glossary, Use for this meeting.';
          return null;
        },
        checks() {
          const g = gl(), m = S.mine;
          const counted = !!g && g.items.length > 0 && g.items.every((t) => inMeeting(t, m));
          return [
            ['Glossary "Brightwave Partner Webinar" created', !!g, 8],
            ['A description that says what it is for', !!g && !!g.desc, 2],
            ['Speaker name with Recognize', has(g, 'rec', 'ngozi okafor'), 12],
            ['"B-Studio" replaced with "Brightwave Studio"', repOk(g), 12],
            ['"Brightwave Studio" with Do-not-translate', has(g, 'dnt', 'brightwave studio'), 12],
            ['"Project Falcon" with Block', has(g, 'block', 'project falcon'), 12],
            ['"Account Manager" with Translate as: approved French and Spanish', trOk(g), 14],
            ['Every term applies in this meeting (speaking language All languages or English)', counted, 8],
            ['Glossary used for this meeting', !!g && S.flags.usedGlossary === g.name && m.glossary === g.name, 20],
          ];
        },
        traps() {
          const t = [], g = gl();
          if (S.flags.setDefault) t.push([`Changed the account's default glossary to "${S.flags.setDefault}": it applies to every meeting, not only this one`, 5]);
          const other = S.glossaries.filter((x) => x !== g).some((x) => x.items.some((i) => /ngozi|b-studio|falcon|account manager|brightwave/i.test(termText(i))));
          if (other) t.push(['Added the client\'s terms to another glossary: a meeting uses one glossary only', 3]);
          if (g && g.items.some((i) => i.act === 'tr' && i.tr.Japanese)) t.push(['Added a Japanese translation that is not approved yet', 2]);
          return t;
        },
      };
    })(),
    'teams-admin-1': {
      next() {
        const a = S.ta;
        if (!S.flags.taOpened) return 'Teams apps, Manage apps: search KUDO and open it.';
        if (!(a.avail.mode === 'some' && a.avail.groups.includes('Events team'))) return 'On the KUDO page: Users and groups, Availability, Edit availability. Choose Specific users or groups, add the Events team, Apply.';
        if (a.blocked) return 'KUDO is blocked: Actions, Unblock app.';
        if (a.orgTp !== 'all') return 'Manage apps, Actions, Org-wide app settings: under Third-party apps, choose "All third-party apps available", then Save.';
        if (!a.installs.includes('Events team')) return 'On the KUDO page: Users and groups, choose Installs, Edit installs, add the Events team, Apply.';
        if (!R('lead')) return 'Open "Reply to the client" and tell the events lead how long it can take to show in Teams.';
        return null;
      },
      checks() { const a = S.ta, txt = R('lead')?.text || ''; return [
        ['Found the KUDO app in Manage apps', !!S.flags.taOpened, 10],
        ['KUDO available to the Events team only', a.avail.mode === 'some' && a.avail.groups.includes('Events team') && !a.avail.groups.includes('All staff'), 25],
        ['Third-party apps allowed in Org-wide app settings, saved', a.orgTp === 'all', 20],
        ['KUDO installed for the Events team', a.installs.includes('Events team'), 20],
        ['KUDO not blocked', !a.blocked, 10],
        ['Told the events lead it can take up to 24 hours', /24|day|tomorrow/i.test(txt), 15],
      ]; },
      traps() { const t = [], a = S.ta;
        if (a.avail.mode === 'all') t.push(['Made KUDO available to everyone: the client asked for the events team only', 5]);
        if (a.everBlocked) t.push(['Blocked the KUDO app: nobody can add it while it\'s blocked', 8]);
        if (a.installs.includes('All staff')) t.push(['Installed KUDO for all staff: only the events team hosts with it', 5]);
        if (a.mp.bots === 'block') t.push(['Set external bots to "Block all detected bots": the KUDO bot is blocked and can\'t be admitted to any meeting', 10]);
        if (a.mpChanged) t.push(['Changed the org-wide meeting policy: not part of the request, and it changes every meeting in the company', 6]);
        return t; },
    },
    'on24-1': {
      next() {
        const o = S.o24, w = o.url, r = w && readCode(w.link);
        if (!S.clip.some((c) => c.kind === 'mobile' && c.meeting === S.mine)) return 'KUDO portal: open "Product Launch Webcast" and copy its Mobile Link.';
        if (!w) return 'ON24 tab: the Engagement Tools Manager icon (the grid), scroll to the URL tool at the bottom and double-click it.';
        if (!(r?.kind === 'mobile' && r.m === S.mine)) return 'The URL widget\'s gear: paste the Mobile Link (not the Participant or Operator link), then Save.';
        if (w.h < 300 || w.w < 280) return 'Make the URL widget bigger (drag its bottom-right corner): at least 280 wide and 300 high, so the whole language list shows.';
        if (!S.flags.o24Previewed) return 'Preview (the eye icon): in the KUDO widget, choose a language as an attendee would.';
        if (!R('att')) return 'Open "Reply to the client" and tell the producer what attendees must do once they pick a language.';
        return null;
      },
      checks() { const o = S.o24, w = o.url, r = w && readCode(w.link), txt = R('att')?.text || ''; return [
        ['Copied the Mobile Link of "Product Launch Webcast"', S.clip.some((c) => c.kind === 'mobile' && c.meeting === S.mine), 10],
        ['Added the URL tool from the Engagement Tools Manager', !!w, 15],
        ['The Mobile Link in the URL widget, saved', r?.kind === 'mobile' && r.m === S.mine, 25],
        ['Widget big enough for the whole language list', !!w && w.h >= 300 && w.w >= 280, 15],
        ['Checked it in Preview, language chosen', !!S.flags.o24Previewed, 15],
        ['Told the producer attendees mute the ON24 player', /mute|turn (the )?(sound|volume|player) (off|down)/i.test(txt), 20],
      ]; },
      traps() { const t = [], w = S.o24.url, r = w && readCode(w.link);
        if (r?.kind === 'participant') t.push(['Pasted the Participant link: every attendee would join KUDO with a microphone and camera', 8]);
        if (r?.kind === 'operator') t.push(['Pasted the Operator link: it controls the meeting, never for attendees', 8]);
        if (r?.m && r.m !== S.mine) t.push(['Used another meeting\'s link', 6]);
        if (S.o24.extra > 0) t.push(['Added more than one URL widget: attendees would see KUDO twice', 3]);
        return t; },
    },
    'zoom-1': vmRules(),
    'meet-1': vmRules(),
    'webex-1': vmRules(),
  });
  const RULE = RULES[key];
  function nextStep() {
    if (S.call && !S.call.done) { const miss = sc.brief.questions.find((x) => x.key && !S.call.asked.includes(x.id)); return S.call.stage === 'talk' ? (miss ? `Ask what decides the set-up. For example: "${miss.q}"` : 'You have what you need: choose the solution.') : 'Pick the solution that fits your notes, then Confirm and start building.'; }
    if (S.screen === 'login' && !sc.startTab) return 'Log in: the account is filled in for you.';
    return RULE.next() || 'All done: click "I am done".';
  }
  function hint() {
    S.hints++; const t = nextStep(); log('hint', t);
    hintBox.replaceChildren(kdFace(), h('div', null, h('span', { class: 'sbx-hand' }, t), h('small', null, 'Each hint takes a few points off your path score.')),
      h('button', { class: 'sbx-hint-x', type: 'button', 'aria-label': 'Close the hint', on: { click: () => { hintBox.hidden = true; } } }, '×'));
    hintBox.hidden = false;
  }

  function score() {
    const m = S.mine || { participants: [], translations: [], speakers: [], bc: null }, F = S.flags;
    const checks = RULE.checks(m, F);
    const outcome = Math.round(checks.reduce((t, c) => t + (c[1] ? c[2] : 0), 0));
    const traps = RULE.traps(m, F);
    const detours = S.events.filter((e) => e.type === 'detour').length;
    const path = Math.max(0, 100 - detours * 6 - traps.reduce((t, x) => t + x[1], 0) * 3 - S.hints * 8);
    const secs = Math.round((Date.now() - S.t0) / 1000);
    const extra = sc.brief ? 120 : 0; // the call takes time too
    const time = secs <= 300 + extra ? 100 : secs >= 720 + extra ? 0 : Math.round(100 - ((secs - 300 - extra) / 420) * 100);
    const cs = callScore();
    const total = cs ? Math.round(outcome * 0.45 + cs.discovery * 0.2 + cs.solution * 0.15 + path * 0.1 + time * 0.1) : Math.round(outcome * 0.7 + path * 0.2 + time * 0.1);
    return { total, outcome, path, time, secs, ...(cs ? { discovery: cs.discovery, solution: cs.solution, call: { asked: [...S.call.asked], choice: S.call.choice, confidence: cs.confidence } } : {}), expert: sc.expertSeconds, checks: checks.map(([label, ok, w]) => ({ label, ok, w })), traps: traps.map(([label]) => label), detours, hints: S.hints, actions: S.events.filter((e) => ['click', 'pick', 'input', 'toggle', 'choose', 'save', 'remove', 'change'].includes(e.type)).length };
  }
  async function finish() {
    if (S.finished) return;
    if (!(await kudogConfirm({ title: 'Finish this run?', text: 'Your result is worked out now. Your first run is the one kept, and your KUDO Trainer looks at it.', say: 'Ready? Let\'s see how you did!', yes: 'See my result', no: 'Keep working', mood: 'thinking' }))) return;
    S.finished = true; clearInterval(tick);
    const r = score();
    let saved = null;
    try { saved = await api('POST', `/api/me/sandbox/${key}`, { result: r, events: S.events }); } catch (e) { toast(`Your run could not be saved: ${e.message}`, true); }
    root.replaceChildren(report(sc, r, S.events, saved, onExit));
  }

  // ---------------------------------------------------------------- third-party look-alikes
  // Replicas of the client's own tools, named after the platform (no logos): the client's website builder, YouTube
  // Studio, the video-meeting platform of the exercise (Zoom, Google Calendar with Google Meet, or Webex) and Microsoft
  // Teams. The trainee does the client's side too, so they can show a client how.
  const APPS = { rcevents: 'RingCentral Events', site: 'Client website', studio: 'YouTube Studio', vmeet: ({ zoom: 'Zoom', meet: 'Google Calendar', webex: 'Webex' })[sc.vm || 'zoom'], teams: 'Microsoft Teams', tadmin: 'Microsoft Teams admin center', on24: 'ON24' };
  const viewLog = (what) => { if (!S.events.some((e) => e.type === 'view' && e.what === what)) log('view', what); };
  S.tab = sc.startTab || 'kudo';
  S.site = { blocks: [{ type: 'video' }, { type: 'embed', code: '' }], published: null, mode: 'editor', dlg: null };
  const keyGen = (n) => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let x = 7 + n * 131, out = ''; for (let i = 0; i < 16; i++) { x = (x * 1103515245 + 12345) % 2147483648; out += a[x % a.length]; if (i % 4 === 3 && i < 15) out += '-'; } return out; };
  S.studio = { keys: [{ name: 'Default stream key', key: keyGen(0) }], sel: 0, show: false, naming: null, url: 'rtmp://a.rtmp.youtube.com/live2' };
  const tabTo = (t) => { if (S.tab === t) return; S.tab = t; S.menu = null; S.modal = null; log('nav', `Tab: ${t === 'kudo' ? 'KUDO portal' : APPS[t]}`); draw(); };
  const tabStrip = h('div', { class: 'sbx-tabs' });
  const drawTabs = () => tabStrip.replaceChildren(...(sc.apps ? [['kudo', 'KUDO portal'], ...sc.apps.map((a) => [a, APPS[a]])] : []).map(([k, l]) => h('button', { class: S.tab === k ? 'on' : '', type: 'button', on: { click: () => tabTo(k) } }, l)));
  const clipItem = (kind, text, label) => { S.clip = [{ kind, text, label, meeting: null }, ...S.clip.filter((c) => c.text !== text)].slice(0, 14); try { navigator.clipboard?.writeText(text).catch(() => {}); } catch { /* list below */ } log('copy', `Copied ${label}`); toastK('Copied to the clipboard'); };
  // A paste helper for fields: the sandbox clipboard (keyboard paste works too).
  const pasteSel = (onPick) => h('select', { class: 'k-paste', title: 'Paste what you copied', on: { change: (e) => { const c = S.clip[Number(e.target.value)]; e.target.value = ''; if (c) { log('paste', `Pasted ${c.label}`); onPick(c.text); } } } }, h('option', { value: '' }, 'Paste ▾'), ...S.clip.map((c, i) => h('option', { value: i }, c.label)));
  // What a piece of code shows on a web page.
  const allMeetings = () => [...(S.own || (S.mine ? [S.mine] : [])), ...samples()];
  const readCode = (code) => {
    const t = String(code || '').replace(/\s+/g, ' ');
    if (!t.trim()) return null;
    for (const m of allMeetings()) { const v = idsOf(m).v;
      if (t.includes('<iframe') && t.includes(`audio-widget.kudoway.com/${v}`)) return { kind: 'iframe', m };
      if (t.includes(`window.mid = "${v}"`) && t.includes('hls/main.js')) return { kind: 'wcode-broadcasting', m };
      if (t.includes(`window.mid = "${v}"`) && t.includes('live/main.js')) return { kind: 'wcode-real time', m };
      if (t.includes(`audio-widget.kudoway.com/${v}`)) return { kind: 'mobile', m };
      for (const [k, id] of [['participant', idsOf(m).p], ['operator', idsOf(m).o], ['viewer', v]]) if (t.includes(`live.kudoway.eu/k8/${id}`)) return { kind: k, m }; }
    return { kind: 'other' };
  };
  const embedView = (code, live) => {
    const r = readCode(code);
    if (!r) return h('div', { class: 'ws-empty' }, live ? '' : 'Empty embed: click "Edit code"');
    if (r.kind === 'iframe') return h('div', { class: 'ws-widget' }, h('h3', null, 'Welcome!'), h('p', null, r.m.name), select(['Please select your language', ...r.m.translations], 'Please select your language', () => {}), h('button', { class: 'k-btn', type: 'button', on: { click: () => log('click', 'Site: widget Join') } }, 'Join'), h('small', { class: 'k-mini' }, 'Powered by KUDO'));
    if (r.kind === 'wcode-broadcasting') return r.m.bc?.live
      ? h('div', { class: 'ws-player' }, h('div', { class: 'ws-video' }, 'LIVE'), h('div', { class: 'ws-pbar' }, h('small', null, 'Select Language:'), select(['Floor', ...r.m.translations], 'Floor', (v) => log('change', `Site player language: ${v}`)), h('span', { class: 'ws-ctrl' }, ic('stop', 14), ic('speaker', 14), h('i', { class: 'ws-live', 'aria-hidden': 'true' }), 'LIVE'), h('small', null, 'Powered by KUDO')))
      : h('div', { class: 'ws-player off' }, h('p', null, 'Broadcasting has not started yet, please reload after some time'), h('button', { class: 'k-btn', type: 'button', on: { click: () => { log('click', 'Site: Reload'); draw(); } } }, 'Reload'));
    if (r.kind === 'wcode-real time') return h('div', { class: 'ws-widget' }, h('h3', null, 'Welcome!'), h('p', null, r.m.name), h('small', { class: 'k-mini' }, 'Real time stream widget: viewers join the meeting in real time'), h('button', { class: 'k-btn', type: 'button' }, 'Join'));
    return h('div', { class: 'ws-empty err' }, 'This content cannot be displayed here. Check the code you pasted.');
  };
  function siteScreen() {
    const st = S.site;
    if (st.mode === 'live') {
      const r = readCode(st.published?.find((b) => b.type === 'embed')?.code);
      viewLog(`Site: viewed the published page (${r ? (r.kind === 'wcode-broadcasting' ? (r.m.bc?.live ? 'HLS player live' : 'HLS not started') : r.kind) : 'empty'})`);
      if (r?.kind === 'wcode-broadcasting' && r.m.bc?.live && r.m === S.mine) S.flags.sawHls = true;
      if (r?.kind === 'iframe' && r.m === S.mine) S.flags.sawWidget = true;
      return h('div', { class: 'ws-live' }, h('div', { class: 'ws-livebar' }, h('span', null, 'client-events.example.com/live'), h('button', { class: 'k-link small', type: 'button', on: { click: () => { st.mode = 'editor'; log('click', 'Site: back to the editor'); draw(); } } }, 'Back to the editor')),
        h('h1', null, 'Client Event'), h('div', { class: 'ws-row' }, ...(st.published || []).map((b) => (b.type === 'video' ? h('div', { class: 'ws-video own' }, 'Event video') : h('div', { class: 'ws-embedbox' }, embedView(b.code, true))))));
    }
    const dlg = st.dlg != null ? (() => { const b = st.blocks[st.dlg]; const ta = h('textarea', { class: 'k-in ws-code', placeholder: '<iframe … or <script …', on: { input: (e) => { b.draft = e.target.value; } } }, b.draft ?? b.code);
      return h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal ws-dlg' }, h('div', { class: 'k-modal-h' }, h('b', null, 'Embed settings'), h('button', { type: 'button', on: { click: () => { st.dlg = null; draw(); } } }, '×')),
        h('small', null, 'What do you want to add?'), radio('wsk', [['url', 'Website address'], ['code', 'Code']], 'code', () => {}),
        h('div', { class: 'k-rowsp' }, h('small', null, 'Add your code here (HTTPS only):'), pasteSel((t) => { ta.value = t; b.draft = t; })), ta,
        h('div', { class: 'k-row end' }, h('button', { class: 'k-btn', type: 'button', on: { click: () => { b.code = (b.draft ?? b.code).trim(); delete b.draft; st.dlg = null; const r = readCode(b.code); log('save', `Site: embed code applied (${r ? r.kind : 'empty'}${r?.m ? `, ${r.m.name}` : ''})`); draw(); } } }, 'Apply')))); })() : null;
    return h('div', { class: 'ws' }, h('div', { class: 'ws-top' }, h('b', null, 'Site editor'), h('span', { class: 'k-mini' }, 'Page: Home'), h('span', { class: 'pv-gap' }),
        h('span', { class: 'k-rel' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { S.menu = S.menu === 'wsadd' ? null : 'wsadd'; draw(); } } }, '+ Add element'),
          S.menu === 'wsadd' ? h('div', { class: 'k-menu right' }, ...[['Embed code', 'embed'], ['Video', 'video']].map(([l, t]) => h('button', { type: 'button', on: { click: () => { st.blocks.push({ type: t, code: '' }); S.menu = null; log('click', `Site: add ${l}`); draw(); } } }, l))) : null),
        h('button', { class: 'k-btn', type: 'button', on: { click: () => { st.published = st.blocks.map((b) => ({ ...b })); log('save', 'Site: published'); S.modal = { kind: 'wspub' }; draw(); } } }, 'Publish')),
      h('div', { class: 'ws-canvas' }, h('h1', null, 'Client Event'), h('div', { class: 'ws-row' }, ...st.blocks.map((b, i) => (b.type === 'video' ? h('div', { class: 'ws-video own' }, 'Event video')
        : h('div', { class: 'ws-embedbox edit' }, h('div', { class: 'ws-tool' }, h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { st.dlg = i; log('click', 'Site: edit embed code'); draw(); } } }, b.code ? 'Edit code' : 'Enter code'), h('button', { class: 'k-link small', type: 'button', on: { click: () => { st.blocks.splice(i, 1); draw(); } } }, 'Remove')), embedView(b.code, false)))))),
      dlg, S.modal?.kind === 'wspub' ? modal('Congratulations', [h('p', null, 'Your site is published and visible online.'), h('code', { class: 'sbx-rtext' }, 'https://client-events.example.com/live')], [['Done', () => { S.modal = null; draw(); }, 'ghost'], ['View site', () => { S.modal = null; st.mode = 'live'; log('click', 'Site: view site'); draw(); }]]) : null);
  }
  const keyLive = (key) => { const m = S.mine; const s = m?.bc?.streams?.find((x) => x.key === key); return s && m.bc.rlive ? s : null; };
  function studioScreen() {
    const st = S.studio, k = st.keys[st.sel], live = keyLive(k.key);
    if (live && S.mine?.bc?.streams?.length) { S.flags.studioSaw = new Set([...(S.flags.studioSaw || []), k.key]); viewLog(`Studio: ${k.name} is live (${live.lang})`); }
    const field = (label, val, kind, hide) => h('div', { class: 'yt-field' }, h('small', null, label), h('div', { class: 'k-rowsp' }, h('code', null, hide && !st.show ? '••••••••••••••••••••' : val), hide ? h('button', { class: 'yt-btn ghost', type: 'button', on: { click: () => { st.show = !st.show; draw(); } } }, st.show ? 'Hide' : 'Show') : null, h('button', { class: 'yt-btn', type: 'button', on: { click: () => clipItem(kind, val, `${label}${hide ? `, ${k.name}` : ''}`) } }, 'Copy')));
    return h('div', { class: 'yt' }, h('div', { class: 'yt-top' }, h('b', null, '▶ Studio'), h('span', { class: 'k-mini' }, 'Client channel'), h('span', { class: 'pv-gap' }), live ? h('span', { class: 'yt-live' }, 'LIVE') : null),
      h('div', { class: 'yt-preview' }, h('span', { class: `yt-status ${live ? 'ok' : ''}` }, live ? '● Excellent' : '● No data'), live ? h('div', null, h('b', null, 'You are live'), h('p', null, `Receiving the ${live.lang.replace(/ \(.*\)$/, '')} stream from KUDO`)) : h('div', null, h('b', null, 'Connect your encoder to go live'), h('p', null, 'Copy a stream key into your streaming software (here: KUDO) to start sending your video'))),
      h('div', { class: 'yt-card' }, h('div', { class: 'k-rowsp' }, h('b', null, 'Stream settings'), h('div', { class: 'k-row' }, h('small', null, 'Stream key'), select(st.keys.map((x, i) => [i, `${x.name}${keyLive(x.key) ? ', live' : ''}`]), st.sel, (v) => { st.sel = Number(v); st.show = false; log('change', `Studio: stream key ${st.keys[st.sel].name}`); draw(); }),
          st.naming == null ? h('button', { class: 'yt-btn ghost', type: 'button', on: { click: () => { st.naming = ''; draw(); } } }, '+ Create stream key')
            : h('span', { class: 'k-row' }, h('input', { class: 'k-in sm', placeholder: 'Name, e.g. French', on: { input: (e) => { st.naming = e.target.value; } } }), h('button', { class: 'yt-btn', type: 'button', on: { click: () => { const n = (st.naming || '').trim() || `Stream key ${st.keys.length + 1}`; st.keys.push({ name: n, key: keyGen(st.keys.length) }); st.sel = st.keys.length - 1; st.naming = null; st.show = false; log('save', `Studio: created stream key "${n}"`); draw(); } } }, 'Create')))),
        field('Stream URL', st.url, 'yt-url'), field('Backup server URL', `${st.url.replace('//a.', '//b.')}?backup=1`, 'yt-url2'), field('Stream key (paste in encoder)', k.key, 'yt-key', true),
        h('small', { class: 'k-mini' }, 'One stream key per stream: a key used by two streams interrupts both.')));
  }
  // RingCentral Events, named after the platform (no logos), rebuilt from the RingCentral Support Center (Integrating
  // KUDO with RingCentral Events, Stage tutorial): the Event Dashboard, Venue, Stages, the Edit Stage settings with the
  // KUDO app (Tab name, Widget ID, Enabled), Save, and Preview Event with the attendee's activity panel. The KUDO app is
  // already installed for the client's Organization (Organization Dashboard, Apps tab).
  // The client's Microsoft Teams admin center (teams-admin-1), rebuilt from a public walkthrough of the current admin
  // center: Manage apps, the app page (Users and groups: Availability and Installs), Actions (Block app) and Org-wide
  // app settings. An app works only when both the org-wide setting and the app itself allow it. Fictional names only.
  // The client's ON24 Console Builder (on24-1), rebuilt from an ON24 walkthrough: the toolbar (Console Customization,
  // Engagement Tools Manager, Preview), tool windows with a gear, minimize and maximize and their size, the tools
  // manager ("Double-click or drag to add engagement tools"), and Preview as the attendee console. The URL tool's
  // configuration follows the KUDO lesson; its option labels are generic.
  S.o24 = { mgr: false, cfg: false, url: null, extra: 0, preview: false, lang: '', open: false, draft: '' };
  S.ta = { mp: { lobby: 'org-guests', bots: 'approve', anon: true }, mpDraft: null, mpChanged: false, view: 'dash', q: '', tab: 'about', sel: 'availability', avail: { mode: 'none', groups: [] }, installs: [], orgTp: 'none', drawer: false, dlg: null, blocked: false, everBlocked: false, actions: false };
  S.rc = { view: 'stages', form: null, saved: { title: 'Main Stage', record: true, cc: true, tab: '', wid: '', on: false, hTab: '', hOn: false, pTab: '', pWid: '', pOn: false, eName: '', eUrl: '' }, panel: 'Chat', lang: '', cap: '', audio: true, menu: null };
  const rcValid = (wid) => { const w = String(wid || '').trim(); const m = allMeetings().find((x) => idsOf(x).v === w); return m || null; };
  function o24Screen() {
    const o = S.o24;
    const TOOLS = ['Call To Action', 'Certification', 'Chapters', 'Contact Us', 'Content', 'Group Chat', 'Help', 'Image', 'Media Player', 'Q&A', 'Resource List', 'Share This', 'Survey', 'URL'];
    const addTool = (t) => {
      if (t !== 'URL') { detour(`ON24: added ${t}`); toastK(`${t} isn't needed for KUDO`); return; }
      if (o.url) { o.extra++; log('click', 'ON24: added a second URL tool'); toastK('A second URL widget was added'); return; }
      o.url = { link: '', w: 320, h: 180, desk: true, phone: true }; o.mgr = false; log('click', 'ON24: added the URL tool'); draw();
    };
    if (o.preview) {
      const r = o.url && readCode(o.url.link), ok = r?.kind === 'mobile';
      const list = ok ? ['Original', ...r.m.translations] : [];
      const tall = o.url && o.url.h >= 300 && o.url.w >= 280;
      const kudo = o.url ? h('div', { class: 'o24-win o24-prev-url', style: `width:${Math.min(o.url.w, 360)}px;height:${Math.min(o.url.h, 420)}px` },
        h('div', { class: 'o24-wh' }, h('b', null, 'URL')),
        ok ? h('div', { class: 'o24-kudo' }, h('b', null, 'KUDO Language Selector'), h('button', { class: 'k-btn sm', type: 'button', on: { click: () => { o.open = !o.open; draw(); } } }, o.lang || 'Select a language ▾'),
          o.open ? h('div', { class: `o24-list ${tall ? '' : 'cut'}` }, list.map((l, n) => h('button', { type: 'button', on: { click: () => { if (!tall && n > 1) return; o.lang = l; o.open = false; if (l !== 'Original') { S.flags.o24Previewed = true; viewLog(`ON24 preview: KUDO widget, ${l}`); } draw(); } } }, l))) : null,
          !tall && o.open ? h('small', { class: 'k-mini' }, 'The list is cut off: the widget is too small.') : null)
          : h('p', { class: 'k-mini' }, o.url.link ? 'This page can\'t be shown here. Check the link you pasted.' : 'Empty URL widget.')) : null;
      return h('div', { class: 'o24-wrap o24-console' }, h('div', { class: 'o24-stage' },
        h('div', { class: 'o24-win' }, h('div', { class: 'o24-wh' }, h('b', null, 'Media Player')), h('div', { class: 'o24-video' }, 'Product Launch Webcast')),
        h('div', { class: 'o24-win o24-slides' }, h('div', { class: 'o24-wh' }, h('b', null, 'Slides')), h('div', { class: 'o24-blank' })), kudo),
        h('div', { class: 'o24-dock' }, h('button', { class: 'k-btn ghost sm', type: 'button', on: { click: () => { o.preview = false; o.open = false; log('click', 'ON24: closed Preview'); draw(); } } }, 'Close preview')));
    }
    const win = (title, size, extra) => h('div', { class: 'o24-win' }, h('div', { class: 'o24-wh' }, h('b', null, title), h('span', { class: 'pv-gap' }), extra || h('span', { class: 'o24-ic' }, '⚙ – □')), h('div', { class: 'o24-size' }, size));
    let urlWin = null;
    if (o.url) {
      const w = o.url;
      const label = h('div', { class: 'o24-size' }, `${w.w}X${w.h}`);
      urlWin = h('div', { class: 'o24-win o24-url', style: `width:${w.w}px;height:${w.h}px` },
        h('div', { class: 'o24-wh' }, h('b', null, 'URL'), h('span', { class: 'pv-gap' }), h('button', { class: 'o24-gear', type: 'button', 'aria-label': 'URL widget settings', on: { click: () => { o.cfg = true; o.draft = w.link; log('click', 'ON24: URL widget gear'); draw(); } } }, '⚙'), h('span', { class: 'o24-ic' }, '– □')),
        label, w.link ? h('small', { class: 'o24-linked' }, 'Link set') : null,
        h('span', { class: 'o24-grip', title: 'Drag to resize', on: { pointerdown: (e) => {
          e.preventDefault(); const el = e.target.closest('.o24-url'), x0 = e.clientX, y0 = e.clientY, w0 = w.w, h0 = w.h;
          const mv = (ev) => { w.w = Math.max(160, Math.min(520, Math.round(w0 + ev.clientX - x0))); w.h = Math.max(120, Math.min(520, Math.round(h0 + ev.clientY - y0))); el.style.width = `${w.w}px`; el.style.height = `${w.h}px`; label.textContent = `${w.w}X${w.h}`; };
          const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); log('change', `ON24: URL widget resized to ${w.w}X${w.h}`); draw(); };
          window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); } } }));
    }
    const bar = h('div', { class: 'o24-bar' }, h('span', { class: 'o24-logo' }, 'console', h('b', null, 'builder')),
      h('button', { class: 'o24-tb', type: 'button', title: 'Console Customization', 'aria-label': 'Console Customization', on: { click: () => { detour('ON24: Console Customization'); toastK('Console Customization: colors and background, not needed for KUDO'); } } }, '⚙'),
      h('button', { class: 'o24-tb', type: 'button', title: 'Engagement Tools Manager', 'aria-label': 'Engagement Tools Manager', on: { click: () => { o.mgr = !o.mgr; log('click', 'ON24: Engagement Tools Manager'); draw(); } } }, '▦'),
      h('button', { class: 'o24-tb', type: 'button', title: 'Preview', 'aria-label': 'Preview', on: { click: () => { o.preview = true; o.mgr = false; o.cfg = false; log('click', 'ON24: Preview'); draw(); } } }, '👁'),
      select(['Select a Template', 'Lite Console', 'Basic Training Console'], 'Select a Template', (v) => { if (v !== 'Select a Template') { detour(`ON24: template ${v}`); toastK('Templates change the whole layout: not needed here'); } }),
      h('span', { class: 'pv-gap' }), h('b', { class: 'o24-title' }, 'Product Launch Webcast'));
    let over = null;
    if (o.mgr) over = h('div', { class: 'o24-mgr' }, h('div', { class: 'o24-wh' }, h('b', null, 'Engagement Tools Manager'), h('span', { class: 'pv-gap' }), h('button', { class: 'o24-gear', type: 'button', 'aria-label': 'Close', on: { click: () => { o.mgr = false; draw(); } } }, '×')),
      h('small', { class: 'k-mini' }, 'Double-click or drag to add engagement tools'),
      h('div', { class: 'o24-tools' }, TOOLS.map((t) => h('button', { type: 'button', class: 'o24-tool', on: { dblclick: () => addTool(t), click: (e) => { if (e.detail === 1) toastK('Double-click to add it'); } } }, h('span', { class: 'o24-ti' }, t.slice(0, 1)), t))));
    else if (o.cfg && o.url) over = h('div', { class: 'o24-mgr' }, h('div', { class: 'o24-wh' }, h('b', null, 'Configuration'), h('span', { class: 'pv-gap' }), h('button', { class: 'o24-gear', type: 'button', 'aria-label': 'Close', on: { click: () => { o.cfg = false; draw(); } } }, '×')),
      h('label', null, h('small', null, 'URL'), h('span', { class: 'k-row' }, h('input', { class: 'k-in', value: o.draft, 'aria-label': 'URL', on: { input: (e) => { o.draft = e.target.value; } } }), pasteSel((t) => { o.draft = t; draw(); }))),
      check(o.url.desk, 'Show on Desktop/Tablet', (v) => { o.url.desk = v; }), check(o.url.phone, 'Show on Mobile Phone', (v) => { o.url.phone = v; }),
      h('div', { class: 'k-row' }, h('button', { class: 'k-btn', type: 'button', on: { click: () => { o.url.link = o.draft.trim(); o.cfg = false; log('click', 'ON24: URL widget saved'); toastK('Saved'); draw(); } } }, 'Save')));
    return h('div', { class: 'o24-wrap' }, h('div', { class: 'o24-top' }, h('b', null, 'ON24'), h('span', null, 'Webcast Elite')), bar,
      h('div', { class: 'o24-canvas' }, h('div', { class: 'o24-col' }, win('Media Player', '320X180 (16:9)'), win('Q&A', '320X160')), win('Slides', '640X360 (16:9)'), urlWin, over));
  }
  function taScreen() {
    const a = S.ta;
    const GROUPS = [['Events team', 'Maya Chen, Omar Haddad, Lena Fischer'], ['All staff', 'Everyone at the company'], ['Sales EMEA', '12 members']];
    const APPLIST = [['Polls Pro', 'Everyone (org-wide default)'], ['Team Calendar', 'Everyone (org-wide default)'], ['KUDO', null], ['Shift Notes', 'Everyone (org-wide default)']];
    const availText = () => a.blocked ? 'Blocked' : a.avail.mode === 'all' ? 'Everyone' : a.avail.mode === 'some' ? (a.avail.groups.join(', ') || 'No one') : 'No one';
    const instText = () => (a.installs.length ? a.installs.join(', ') : 'No one');
    const go = (v, what) => { a.view = v; a.drawer = false; a.dlg = null; a.actions = false; log('nav', `Teams admin center: ${what}`); draw(); };
    const nav = (k, l, sub) => h('button', { class: `ta-nav ${sub ? 'sub' : ''} ${a.view === k || (k === 'manage' && a.view === 'app') || (k === 'mpol' && a.view === 'mpedit') ? 'on' : ''}`, type: 'button', on: { click: () => (['dash', 'manage', 'mpol'].includes(k) ? go(k, l) : (detour(`Teams admin center: ${l}`), toastK(`${l}: not needed for this request`))) } }, l);
    const side = h('aside', { class: 'ta-side' }, nav('dash', 'Dashboard'), nav('teams', 'Teams'), nav('users', 'Users'),
      h('div', { class: 'ta-grp' }, 'Teams apps'), nav('manage', 'Manage apps', 1), nav('perm', 'Permission policies', 1), nav('setup', 'Setup policies', 1),
      h('div', { class: 'ta-grp' }, 'Meetings'), nav('mpol', 'Meeting policies', 1));
    let main;
    if (a.view === 'mpol') {
      // Meeting policies, as in Microsoft's walkthrough: the list (Global (Org-wide default) and the built-in policies), + Add, Manage users.
      const POL = ['Global (Org-wide default)', 'AllOn', 'RestrictedAnonymousAccess', 'AllOff', 'RestrictedAnonymousNoRecording', 'Kiosk'];
      main = h('div', { class: 'ta-main' }, h('h2', null, 'Meeting policies'),
        h('p', { class: 'k-mini' }, 'Meeting policies let you control what features are available to meeting participants when they join Teams meetings, and allow you to manage the meeting join and lobby experience.'),
        h('div', { class: 'k-row' }, h('button', { class: 'ta-link', type: 'button', on: { click: () => { detour('Teams admin center: Add meeting policy'); toastK('A new meeting policy isn\'t needed for this request'); } } }, '+ Add'),
          h('button', { class: 'ta-link', type: 'button', on: { click: () => { detour('Teams admin center: Manage users (meeting policy)'); toastK('Not needed for this request'); } } }, 'Manage users')),
        h('table', { class: 'ta-tbl' }, h('thead', null, h('tr', null, h('th', null, 'Name'), h('th', null, 'Custom policy'), h('th', null, 'Assigned to users'))),
          h('tbody', null, POL.map((n, i) => h('tr', null, h('td', null, i ? n : h('button', { class: 'ta-link', type: 'button', on: { click: () => { a.view = 'mpedit'; a.mpDraft = { ...a.mp }; log('click', 'Teams admin center: open the Global (Org-wide default) meeting policy'); draw(); } } }, n)), h('td', null, 'No'), h('td', null, i ? 'View users' : ''))))));
    } else if (a.view === 'mpedit') {
      const d = a.mpDraft, sw = (label, on) => h('div', { class: 'ta-opt' }, h('span', null, label), h('small', { class: 'k-mini' }, on ? 'On' : 'Off'));
      main = h('div', { class: 'ta-main' }, h('small', { class: 'k-mini' }, h('button', { class: 'ta-link', type: 'button', on: { click: () => go('mpol', 'Meeting policies') } }, 'Meeting policies'), ' \\ Global (Org-wide default)'),
        h('h2', null, 'Global (Org-wide default)'),
        h('div', { class: 'ta-card' }, h('b', null, 'Meeting scheduling'), sw('Private meeting scheduling', true), sw('Meet now in private meetings', true), sw('Outlook add-in', true)),
        h('div', { class: 'ta-card' }, h('b', null, 'Meeting join & lobby'), h('p', { class: 'k-mini' }, 'Meeting join and lobby settings let you control how people join meetings and allow you to manage the lobby for Teams meetings.'),
          h('div', { class: 'ta-opt' }, h('span', null, 'Anonymous users can join a meeting'), check(d.anon, d.anon ? 'On' : 'Off', (v) => { d.anon = v; draw(); })),
          sw('Anonymous users and dial-in callers can start a meeting', false),
          h('div', { class: 'ta-opt' }, h('span', null, 'Who can bypass the lobby'), select([['everyone', 'Everyone'], ['trusted', 'People in my org, trusted orgs, and guests'], ['org-guests', 'People in my org and guests'], ['org', 'People in my org'], ['invited', 'People who were invited'], ['organizers', 'Only organizers and co-organizers']], d.lobby, (v) => { d.lobby = v; })),
          sw('People dialing in can bypass the lobby', false),
          h('div', { class: 'ta-opt' }, h('span', null, 'Manage external bots and their access to meetings'), select([['approve', 'When detected, require approval before joining'], ['nodetect', 'Do not detect bots'], ['block', 'Block all detected bots']], d.bots, (v) => { d.bots = v; }))),
        h('div', { class: 'ta-card' }, h('b', null, 'Content sharing'), h('div', { class: 'ta-opt' }, h('span', null, 'Who can present'), h('small', { class: 'k-mini' }, 'Everyone'))),
        h('div', { class: 'ta-card' }, h('b', null, 'Recording & transcription'), sw('Meeting recording', true), sw('Transcription', false)),
        h('div', { class: 'k-row' }, h('button', { class: 'k-btn', type: 'button', on: { click: () => {
          const changed = d.lobby !== a.mp.lobby || d.bots !== a.mp.bots || d.anon !== a.mp.anon; a.mp = { ...d }; if (changed) a.mpChanged = true;
          log('save', `Teams admin center: Global meeting policy saved (lobby ${d.lobby}, external bots ${d.bots}, anonymous ${d.anon ? 'on' : 'off'})`); toastK('Policy saved. It applies to every meeting in the organization.'); go('mpol', 'Meeting policies'); } } }, 'Save'),
          h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => go('mpol', 'Meeting policies') } }, 'Cancel')));
    } else if (a.view === 'dash') {
      main = h('div', { class: 'ta-main' }, h('h2', null, 'Dashboard'), h('div', { class: 'ta-card' }, h('b', null, 'Settings and policies'), h('p', { class: 'k-mini' }, 'Manage your organization\'s apps, users and meetings from the menu on the left.')),
        h('div', { class: 'ta-card' }, h('b', null, 'Review user app requests'), h('p', { class: 'k-mini' }, 'No app requests.')));
    } else if (a.view === 'manage') {
      const rows = APPLIST.filter(([n]) => !a.q || n.toLowerCase().includes(a.q.toLowerCase()));
      main = h('div', { class: 'ta-main' }, h('div', { class: 'ta-head' }, h('h2', null, 'Manage apps'), h('span', { class: 'pv-gap' }),
        h('div', { class: 'ta-rel' }, h('button', { class: 'ta-link', type: 'button', on: { click: () => { a.actions = !a.actions; draw(); } } }, 'Actions ▾'),
          a.actions ? h('div', { class: 'ta-menu' }, h('button', { type: 'button', on: { click: () => { a.actions = false; a.drawer = true; a.orgDraft = a.orgTp; log('click', 'Teams admin center: Org-wide app settings'); draw(); } } }, 'Org-wide app settings')) : null)),
        h('p', { class: 'k-mini' }, 'Control which apps are available and installed for people in your organization by installing, allowing, and blocking apps.'),
        h('input', { class: 'k-in ta-search', placeholder: 'Search by name', 'aria-label': 'Search by name', value: a.q, on: { input: (e) => { a.q = e.target.value; draw(); const el = app.querySelector('.ta-search'); el?.focus(); el?.setSelectionRange(a.q.length, a.q.length); } } }),
        h('table', { class: 'ta-tbl' }, h('thead', null, h('tr', null, h('th', null, 'Name'), h('th', null, 'Installed for'), h('th', null, 'Available to'))),
          h('tbody', null, rows.map(([n, av]) => h('tr', null, h('td', null, h('button', { class: 'ta-link', type: 'button', on: { click: () => { if (n !== 'KUDO') { detour(`Teams admin center: opened ${n}`); toastK(`${n} isn't part of this request`); return; } S.flags.taOpened = true; a.tab = 'about'; go('app', 'KUDO app page'); } } }, n)),
            h('td', null, n === 'KUDO' ? instText() : 'No one'), h('td', null, a.orgTp !== 'all' ? (n === 'KUDO' && a.avail.mode !== 'none' ? `${availText()} (blocked by org-wide settings)` : 'Blocked by org-wide settings') : n === 'KUDO' ? availText() : av))))));
    } else {
      const tabs = [['about', 'About'], ['users', 'Users and groups'], ['perms', 'Permissions'], ['settings', 'Settings']];
      let body;
      if (a.tab === 'users') {
        const isAvail = a.sel === 'availability';
        body = h('div', null, h('p', { class: 'k-mini' }, 'Select to manage who this app is installed for or available to in your organization'),
          select([['availability', 'Availability'], ['installs', 'Installs']], a.sel, (v) => { a.sel = v; log('change', `Teams admin center: ${v === 'installs' ? 'Installs' : 'Availability'}`); draw(); }),
          isAvail ? h('div', { class: 'ta-box' }, h('p', null, h('b', null, a.blocked ? 'Blocked' : a.avail.mode === 'all' ? 'Available to everyone' : a.avail.mode === 'some' ? `Available to ${availText()}` : 'Available to no one')),
            h('small', { class: 'k-mini' }, 'Make this app available so users can install and use it.'),
            h('button', { class: 'k-btn', type: 'button', on: { click: () => { a.dlg = { kind: 'avail', mode: a.avail.mode, groups: [...a.avail.groups] }; log('click', 'Teams admin center: Edit availability'); draw(); } } }, 'Edit availability'))
            : h('div', { class: 'ta-box' }, h('p', null, h('b', null, a.installs.length ? 'Installed for specific users or groups' : 'Not installed for anyone')),
              h('button', { class: 'k-btn', type: 'button', on: { click: () => { a.dlg = { kind: 'inst', groups: [...a.installs] }; log('click', 'Teams admin center: Edit installs'); draw(); } } }, 'Edit installs'),
              a.installs.length ? h('table', { class: 'ta-tbl' }, h('thead', null, h('tr', null, h('th', null, 'Installed for'), h('th', null, 'Install type'))), h('tbody', null, a.installs.map((g) => h('tr', null, h('td', null, g), h('td', null, 'Group'))))) : null));
      } else body = h('p', { class: 'k-mini' }, a.tab === 'about' ? 'KUDO brings real-time AI translation and interpretation into Teams meetings.' : 'Nothing to change here for this request.');
      main = h('div', { class: 'ta-main' }, h('small', { class: 'k-mini' }, h('button', { class: 'ta-link', type: 'button', on: { click: () => go('manage', 'Manage apps') } }, 'Manage apps'), ' \\ KUDO'),
        h('div', { class: 'ta-card ta-app' }, h('div', null, h('h2', null, 'KUDO'), h('p', { class: 'k-mini' }, 'Supported on: Teams')),
          h('div', null, h('small', { class: 'k-mini' }, 'Installed for'), h('p', null, instText()), h('small', { class: 'k-mini' }, 'Available to'), h('p', null, availText())),
          h('div', { class: 'ta-rel' }, h('button', { class: 'ta-link', type: 'button', on: { click: () => { a.actions = !a.actions; draw(); } } }, 'Actions ▾'),
            a.actions ? h('div', { class: 'ta-menu' }, h('button', { type: 'button', on: { click: () => { a.actions = false; a.blocked = !a.blocked; if (a.blocked) a.everBlocked = true; log('click', `Teams admin center: ${a.blocked ? 'Block app' : 'Unblock app'}`); toastK(a.blocked ? 'KUDO is blocked' : 'KUDO is unblocked'); draw(); } } }, a.blocked ? 'Unblock app' : 'Block app')) : null)),
        h('div', { class: 'ta-tabs' }, tabs.map(([k, l]) => h('button', { class: a.tab === k ? 'on' : '', type: 'button', on: { click: () => { a.tab = k; log('nav', `Teams admin center: KUDO ${l}`); draw(); } } }, l))), body);
    }
    let over = null;
    if (a.drawer) {
      over = h('div', { class: 'ta-drawer' }, h('h3', null, 'Org-wide app settings'),
        h('b', null, 'Microsoft apps'), h('p', { class: 'k-mini' }, 'Let users install and use available apps by default: On'),
        h('b', null, 'Third-party apps'), h('p', { class: 'k-mini' }, 'Let users install and use third-party apps.'),
        h('label', null, h('small', null, 'Availability options'), select([['none', 'No third-party apps available'], ['all', 'All third-party apps available']], a.orgDraft, (v) => { a.orgDraft = v; })),
        h('b', null, 'Custom apps'), h('p', { class: 'k-mini' }, 'Not needed for this request.'),
        h('div', { class: 'k-row' }, h('button', { class: 'k-btn', type: 'button', on: { click: () => { a.orgTp = a.orgDraft; a.drawer = false; log('click', `Teams admin center: Org-wide app settings saved (${a.orgTp === 'all' ? 'all third-party apps available' : 'no third-party apps'})`); toastK('Org-wide app settings saved'); draw(); } } }, 'Save'),
          h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { a.drawer = false; draw(); } } }, 'Cancel')));
    } else if (a.dlg) {
      const d = a.dlg, pick = (g) => check(d.groups.includes(g), g, (on) => { d.groups = on ? [...d.groups, g] : d.groups.filter((x) => x !== g); });
      over = h('div', { class: 'ta-drawer' }, h('h3', null, d.kind === 'avail' ? 'Edit availability' : 'Edit installs'),
        d.kind === 'avail' ? radio('ta-av', [['all', 'Everyone'], ['some', 'Specific users or groups'], ['none', 'No one']], d.mode, (v) => { d.mode = v; draw(); }) : h('p', { class: 'k-mini' }, 'Install the app for these users or groups. It appears in their Teams.'),
        d.kind === 'inst' || d.mode === 'some' ? h('div', { class: 'ta-picks' }, GROUPS.map(([g, who]) => h('div', null, pick(g), h('small', { class: 'k-mini' }, ` ${who}`)))) : null,
        h('div', { class: 'k-row' }, h('button', { class: 'k-btn', type: 'button', on: { click: () => {
          if (d.kind === 'avail') { a.avail = { mode: d.mode, groups: d.mode === 'some' ? d.groups : [] }; log('click', `Teams admin center: availability set to ${availText()}`); }
          else { a.installs = d.groups; log('click', `Teams admin center: installed for ${instText()}`); }
          a.dlg = null; toastK('Saved. Changes can take up to 24 hours to show in Teams.'); draw(); } } }, 'Apply'),
          h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { a.dlg = null; draw(); } } }, 'Cancel')));
    }
    return h('div', { class: 'ta-wrap' }, h('div', { class: 'ta-top' }, h('b', null, 'Microsoft Teams admin center'), h('span', { class: 'ta-srch' }, 'Search')), h('div', { class: 'ta-body' }, side, main, over));
  }
  function rcScreen() {
    const rc = S.rc, sv = rc.saved;
    const nav = (k, l, sub) => h('button', { class: `rc-nav ${sub ? 'sub' : ''} ${rc.view === k || (k === 'stages' && rc.view === 'edit') ? 'on' : ''}`, type: 'button', on: { click: () => { rc.view = k; rc.form = null; log('nav', `RingCentral Events: ${l}`); if (!['stages', 'edit'].includes(k)) detour(`RingCentral Events: ${l}`); draw(); } } }, l);
    const side = h('aside', { class: 'rc-side' }, h('div', { class: 'rc-brand' }, h('b', null, 'RingCentral Events')),
      h('div', { class: 'rc-ev' }, h('b', null, 'Sales Town Hall'), h('small', null, 'Mon, Nov 30, 4:00 PM')),
      h('button', { class: 'rc-sbtn', type: 'button', on: { click: () => { detour('RingCentral Events: Unpublish'); toastK('Unpublishing would take the event offline: not part of this task'); } } }, '↶ Unpublish'),
      h('button', { class: 'rc-sbtn', type: 'button', on: { click: () => { detour('RingCentral Events: Duplicate Event'); toastK('Not needed: KUDO goes on this event'); } } }, '⧉ Duplicate Event'),
      nav('overview', 'Overview'), nav('setup', 'Setup'), nav('registration', 'Registration'), h('div', { class: 'rc-grp' }, '▾ Venue'),
      nav('reception', 'Reception', 1), nav('schedule', 'Schedule', 1), nav('stages', 'Stages', 1), nav('sessions', 'Sessions', 1), nav('networking', 'Networking', 1), nav('expo', 'Expo', 1),
      h('div', { class: 'rc-user' }, 'Producer @ Client'));
    const head = (title) => h('div', { class: 'rc-head' }, h('b', null, title), h('span', { class: 'pv-gap' }),
      h('button', { class: 'rc-out', type: 'button', on: { click: () => { detour('RingCentral Events: Preview Registration'); toastK('Registration page opened in a new tab'); } } }, '↗ Preview Registration'),
      h('button', { class: 'rc-out', type: 'button', on: { click: () => { rc.view = 'preview'; rc.panel = 'Chat'; log('click', 'RingCentral Events: Preview Event'); draw(); } } }, '↗ Preview Event'));
    let main;
    if (rc.view === 'stages') {
      main = [head('Stages'), h('p', { class: 'k-mini' }, 'You can create up to 5 Stages. The default Stage cannot be removed.'),
        h('div', { class: 'rc-list' }, h('div', { class: 'rc-item' }, h('div', null, h('b', null, sv.title), h('small', null, sv.on ? `Apps: ${sv.tab || 'KUDO'}` : 'Default Stage')),
          h('button', { class: 'rc-pen', type: 'button', 'aria-label': 'Edit Main Stage', on: { click: () => { rc.view = 'edit'; rc.form = { ...sv }; log('click', 'RingCentral Events: edit Main Stage'); draw(); } } }, '✎')),
          h('button', { class: 'rc-add', type: 'button', on: { click: () => { detour('RingCentral Events: Add Stage'); toastK('A second Stage is not needed for this event'); } } }, '+ Add Stage'))];
    } else if (rc.view === 'edit') {
      const f = rc.form;
      const inp = (k, label, ph) => h('input', { class: 'k-in', value: f[k], placeholder: ph || '', 'aria-label': label, on: { input: (e) => { f[k] = e.target.value; } } });
      main = [head('Edit Stage'),
        h('div', { class: 'rc-form' },
          h('label', null, 'Stage title', inp('title', 'Stage title')),
          h('label', null, 'Who can watch', select(['All ticket types'], 'All ticket types', () => {})),
          check(f.record, 'Record this stage', (v) => { f.record = v; log('toggle', `RingCentral Events: Record this stage ${v ? 'on' : 'off'}`); }),
          h('div', { class: 'rc-sec' }, h('b', null, 'Broadcast'), radio('rcbc', [['studio', 'Studio'], ['rtmp', 'RTMP Stream']], 'studio', (v) => { if (v === 'rtmp') detour('RingCentral Events: RTMP Stream'); })),
          h('div', { class: 'rc-sec' }, h('b', null, 'Live closed captioning'),
            h('small', { class: 'k-mini' }, 'If not using your own captioning, we recommend enabling RingCentral closed captions for better accessibility. Attendees will be able to enable and disable the captions at any time.'),
            check(f.cc, 'Enable RingCentral closed captions (English only)', (v) => { f.cc = v; log('toggle', `RingCentral Events: Enable RingCentral closed captions ${v ? 'on' : 'off'}`); })),
          h('div', { class: 'rc-sec' }, h('b', null, 'Apps'),
            h('div', { class: 'rc-app' }, h('b', null, 'KUDO'),
              h('div', { class: 'rc-app-row' },
                h('label', null, 'Tab Name', inp('tab', 'Tab Name')),
                h('label', null, 'Widget ID', h('span', { class: 'k-row' }, inp('wid', 'Widget ID'), pasteSel((t) => { f.wid = t; draw(); }))),
                h('label', { class: 'rc-on' }, 'Enabled', h('input', { type: 'checkbox', checked: f.on, on: { change: (e) => { f.on = e.target.checked; log('toggle', `RingCentral Events: KUDO Enabled ${f.on ? 'on' : 'off'}`); } } })))),
            h('div', { class: 'rc-app' }, h('b', null, 'Hopin SDK Development App'),
              h('div', { class: 'rc-app-row' },
                h('label', null, 'Tab Name', inp('hTab', 'Hopin SDK Development App Tab Name')),
                h('label', { class: 'rc-on' }, 'Enabled', h('input', { type: 'checkbox', checked: f.hOn, on: { change: (e) => { f.hOn = e.target.checked; log('toggle', `RingCentral Events: Hopin SDK Development App Enabled ${f.hOn ? 'on' : 'off'}`); } } })))),
            h('div', { class: 'rc-app' }, h('b', null, 'KUDO (Preview)'),
              h('div', { class: 'rc-app-row' },
                h('label', null, 'Tab Name', inp('pTab', 'KUDO (Preview) Tab Name')),
                h('label', null, 'Widget ID', h('span', { class: 'k-row' }, inp('pWid', 'KUDO (Preview) Widget ID'), pasteSel((t) => { f.pWid = t; draw(); }))),
                h('label', { class: 'rc-on' }, 'Enabled', h('input', { type: 'checkbox', checked: f.pOn, on: { change: (e) => { f.pOn = e.target.checked; log('toggle', `RingCentral Events: KUDO (Preview) Enabled ${f.pOn ? 'on' : 'off'}`); } } })))),
            h('div', { class: 'rc-app' }, h('b', null, 'URL embed (sidepanel)'),
              h('div', { class: 'rc-app-row' },
                h('label', null, 'Embed Name', inp('eName', 'Embed Name', 'Name')),
                h('label', null, 'Embed URL', h('span', { class: 'k-row' }, inp('eUrl', 'Embed URL', 'URL'), pasteSel((t) => { f.eUrl = t; draw(); }))))),
            h('button', { class: 'rc-out', type: 'button', on: { click: () => { detour('RingCentral Events: Discover more apps'); toastK('KUDO is already installed for this Organization'); } } }, '⠿ Discover more apps'))),
        h('div', { class: 'rc-save' }, h('button', { class: 'rc-btn', type: 'button', on: { click: () => {
          rc.saved = { ...f, wid: String(f.wid).trim(), pWid: String(f.pWid || '').trim(), eUrl: String(f.eUrl || '').trim() }; S.flags.rcSaved = true;
          log('save', `RingCentral Events: Main Stage saved (KUDO ${f.on ? 'enabled' : 'not enabled'}, tab "${f.tab}", Widget ID "${String(f.wid).trim()}", captions ${f.cc ? 'on' : 'off'})`);
          toastK('Stage updated'); rc.view = 'stages'; rc.form = null; draw(); } } }, 'Save'))];
    } else if (rc.view === 'preview') {
      // The attendee side, as in the Help Center screenshot (19 Nov 2026): Event / Stage, then Chat, Polls, Q&A and the
      // KUDO tab; the KUDO panel shows live captions (Aa for their display) over a bar with Voice, Captions, Audio, Leave.
      const m = sv.on ? rcValid(sv.wid) : null;
      const tabs = ['Chat', 'Polls', 'Q&A', ...(sv.on ? [sv.tab || 'KUDO'] : []), ...(sv.pOn ? [sv.pTab || 'KUDO (Preview)'] : []), ...(sv.eName && sv.eUrl ? [sv.eName] : [])];
      const kudo = sv.on && rc.panel === (sv.tab || 'KUDO');
      const code = (l) => (l.match(/^(\w+)/)?.[1] || l).slice(0, 2).toUpperCase();
      let body;
      if (kudo && !m) body = h('div', { class: 'rc-kudo' }, h('b', null, 'No access'), h('p', { class: 'k-mini' }, 'This KUDO meeting could not be found. Check the Widget ID.'));
      else if (kudo) {
        if (rc.lang) { S.flags.rcPreviewed = true; viewLog(`RingCentral Events preview: KUDO tab, ${rc.lang}`); }
        const menu = rc.menu ? h('div', { class: 'rc-kmenu' }, h('b', null, rc.menu === 'voice' ? 'Voice' : 'Captions'),
          ...(rc.menu === 'captions' ? [['', 'Off']] : []).map(([v, l]) => h('button', { type: 'button', on: { click: () => { rc.cap = v; rc.menu = null; log('pick', 'RingCentral Events preview: captions off'); draw(); } } }, l)),
          ...m.translations.map((l) => h('button', { type: 'button', class: (rc.menu === 'voice' ? rc.lang : rc.cap) === l ? 'on' : '', on: { click: () => { if (rc.menu === 'voice') rc.lang = l; else rc.cap = l; log('pick', `RingCentral Events preview: ${rc.menu === 'voice' ? 'Voice' : 'Captions'} ${l}`); rc.menu = null; draw(); } } }, l))) : null;
        const tb = (k, label, badge, fn) => h('button', { type: 'button', class: 'rc-kb', on: { click: fn } }, badge ? h('i', null, badge) : null, h('span', { class: 'rc-kic' }, ({ voice: '🎧', captions: '㏄', audio: '🔊', leave: '⇥' })[k]), h('small', null, label));
        body = h('div', { class: 'rc-kudo2' },
          h('div', { class: 'rc-caps' }, h('div', { class: 'rc-caps-top' }, h('span', { class: 'rc-live' }), h('span', { class: 'pv-gap' }), h('button', { type: 'button', class: 'rc-aa', on: { click: () => { detour('RingCentral Events preview: Aa (caption display)'); toastK('Aa changes how the captions look'); } } }, 'Aa')),
            rc.cap ? h('p', null, `${rc.cap.replace(/ \(.*\)$/, '')} captions of the Sales Town Hall appear here as the speaker talks.`) : h('p', { class: 'k-mini' }, 'Choose Captions below to read along.')),
          menu,
          h('div', { class: 'rc-kbar' }, tb('voice', 'Voice', rc.lang ? code(rc.lang) : null, () => { rc.menu = rc.menu === 'voice' ? null : 'voice'; draw(); }),
            tb('captions', 'Captions', rc.cap ? code(rc.cap) : null, () => { rc.menu = rc.menu === 'captions' ? null : 'captions'; draw(); }),
            tb('audio', 'Audio', rc.audio ? 'On' : 'Off', () => { rc.audio = !rc.audio; log('click', `RingCentral Events preview: KUDO audio ${rc.audio ? 'on' : 'off'}`); draw(); }),
            tb('leave', 'Leave', null, () => { detour('RingCentral Events preview: Leave'); toastK('Leave closes the translation'); })));
      } else if (sv.pOn && rc.panel === (sv.pTab || 'KUDO (Preview)')) body = h('div', { class: 'rc-kudo' }, h('b', null, 'KUDO (Preview)'), h('p', { class: 'k-mini' }, 'A test version of the KUDO app: not the one to give attendees.'));
      else if (sv.eName && rc.panel === sv.eName) body = h('div', { class: 'rc-kudo' }, h('p', { class: 'k-mini' }, 'A web page in the side panel: not the KUDO integration.'));
      else body = h('p', { class: 'k-mini', style: 'padding:14px' }, `${rc.panel}: nothing yet.`);
      main = [h('div', { class: 'rc-head' }, h('b', null, 'Preview: Sales Town Hall'), h('span', { class: 'pv-gap' }), h('button', { class: 'rc-out', type: 'button', on: { click: () => { rc.view = 'stages'; draw(); } } }, '← Back to the Event Dashboard')),
        h('div', { class: 'rc-att' }, h('div', { class: 'rc-stage' }, h('span', null, sv.title), h('div', { class: 'rc-video' }, '▶ Stage broadcast')),
          h('div', { class: 'rc-panel' }, h('div', { class: 'rc-pt' }, h('span', null, 'Event'), h('span', { class: 'on' }, 'Stage')),
            h('div', { class: 'rc-tabs' }, tabs.map((t) => h('button', { class: rc.panel === t ? 'on' : '', type: 'button', on: { click: () => { rc.panel = t; log('click', `RingCentral Events preview: ${t}`); draw(); } } }, t))), body)),
        h('small', { class: 'k-mini' }, 'Desktop only: the KUDO tab is not in the RingCentral attendee app or a mobile browser.')];
    } else main = [head(({ overview: 'Overview', setup: 'Setup', registration: 'Registration', reception: 'Reception', schedule: 'Schedule', sessions: 'Sessions', networking: 'Networking', expo: 'Expo' })[rc.view]), h('p', { class: 'k-mini' }, 'Nothing to change here for this task.')];
    return h('div', { class: 'rc' }, side, h('main', { class: 'rc-main' }, ...main));
  }
  // Replicas of the client's video-meeting platform, named after it (no logos): one engine for Zoom, Google Calendar
  // with Google Meet, and Webex, with meeting links in each platform's real format (fictional IDs). The trainee schedules the
  // meeting with settings that let the KUDO bot in, links it in KUDO, starts it (KUDO starts with it), lets the bot in,
  // finds the Mobile Link it posts, ends the meeting and downloads the recordings from KUDO.
  const VM = {
    zoom: { app: 'Zoom', host: 'zoom.us', kudo: 'Zoom', record: true, client: 'Client Communications',
      fresh: () => ({ topic: '', time: '10:00', dur: '1 hour', recurring: false, idMode: 'auto', passcode: true, waiting: true, enc: 'e2e' }),
      ids: (f, keep) => ({ id: f.idMode === 'pmi' ? '555 010 4477' : (keep && keep.id !== '555 010 4477' ? keep.id : '842 6619 3075'), pwd: f.passcode ? 'Rk7Qm2xV9pLwT4cZ' : 'none', pwdShow: f.passcode ? '508214' : 'none' }),
      link: (x) => `https://us06web.zoom.us/j/${x.id.replace(/\s/g, '')}?pwd=${x.pwd}.1`,
      invite: (x, l) => `Client Communications is inviting you to a scheduled Zoom meeting.\n\nTopic: ${x.topic}\nTime: today ${x.time}\n\nJoin Zoom Meeting\n${l}\n\nMeeting ID: ${x.id}\nPasscode: ${x.pwdShow}`,
      fields: (f, set2, tick) => [
        row('Recurring meeting', check(f.recurring, 'Recurring meeting', tick('recurring', 'Recurring'))),
        row('Meeting ID', radio('vmid', [['auto', 'Generate automatically'], ['pmi', 'Personal Meeting ID 555 010 4477']], f.idMode, set2('idMode', 'Meeting ID'))),
        row('Security', check(f.passcode, 'Passcode', tick('passcode', 'Passcode')), h('small', { class: 'k-mini' }, 'Only users who have the invite link or passcode can join the meeting'),
          check(f.waiting, 'Waiting Room', tick('waiting', 'Waiting Room')), h('small', { class: 'k-mini' }, 'Only users admitted by the host can join the meeting')),
        row('Encryption', radio('vmenc', [['enhanced', 'Enhanced encryption'], ['e2e', 'End-to-end encryption']], f.enc, set2('enc', 'Encryption')), h('small', { class: 'k-mini' }, f.enc === 'e2e' ? 'Some features, such as apps and recording, are not available with end-to-end encryption.' : 'Encryption keys are stored in the cloud.'))],
      blocked: (x) => (x.enc === 'e2e' ? 'End-to-end encryption is on: apps and bots cannot join this meeting. End the meeting, edit it and choose Enhanced encryption.' : null),
      lobby: (x) => x.waiting, lobbyText: 'KUDO AI Translator entered the waiting room.',
      fix: 'Edit the meeting. Keep the passcode, untick the Waiting Room and choose Enhanced encryption, then Save.',
      copy: 'Copy the join link from the invitation ("Copy link").', start: 'start the meeting', admit: 'Admit', 
      bad: (x) => x.enc === 'e2e' || x.waiting || !x.passcode,
      checks: (x) => [
        ['A new, non-recurring meeting ID (not the Personal Meeting ID)', !!x && !x.recurring && x.idMode === 'auto', 4],
        ['Enhanced encryption, not end-to-end', !!x && x.enc === 'enhanced', 12],
        ['Waiting Room off, passcode kept on', !!x && !x.waiting && x.passcode, 6]],
      traps: (x, F) => [F.vmBlocked ? ['Started the meeting with end-to-end encryption: the bot cannot join', 6] : null, F.botWaited ? ['Left the Waiting Room on: the bot had to be admitted by hand', 2] : null, x?.idMode === 'pmi' ? ['Used the Personal Meeting ID: KUDO needs a new meeting ID', 3] : null] },
    meet: { app: 'Google Calendar', host: 'calendar.google.com', kudo: 'Google Meet', record: false, client: 'Client People Team',
      fresh: () => ({ topic: '', time: '10:00', dur: '1 hour', repeat: 'none', conf: false, access: 'restricted', ask: false, hostFirst: true }),
      ids: () => ({ id: 'kdu-wqzp-rtm' }),
      link: (x) => `https://meet.google.com/${x.id}`,
      invite: (x, l) => `${x.topic}\nToday · ${x.time}\nGoogle Meet joining info\nVideo call link: ${l}`,
      fields: (f, set2, tick) => [
        row('Repeat', select([['none', 'Does not repeat'], ['weekly', 'Weekly on this day']], f.repeat, set2('repeat', 'Repeat'), 'sm')),
        row('Video conferencing', f.conf ? h('div', null, h('b', null, 'Video call added'), h('small', { class: 'k-mini k-break' }, 'The link is created when you save'))
          : h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { f.conf = true; log('click', 'App: Add video conferencing'); draw(); } } }, 'Add video conferencing')),
        f.conf ? row('Video call options: Host controls', h('small', null, 'Meeting access type'),
          radio('vmacc', [['open', 'Open', 'No one has to ask to join. Anyone can dial in.'], ['trusted', 'Trusted', 'People in your organization and invited guests join without asking.'], ['restricted', 'Restricted', 'Only people invited by the host join without asking.']], f.access, set2('access', 'Meeting access type')),
          check(f.access === 'open' || f.ask, 'Anyone with the meeting link can ask to join', tick('ask', 'Anyone with the meeting link can ask to join'), f.access === 'open'),
          h('small', { class: 'k-mini' }, f.access !== 'open' && !f.ask ? 'Asking to join is off: anyone who asks, bots included, is denied automatically.' : 'People who are not invited ask to join and a host admits them.'),
          check(f.hostFirst, 'Host must join before anyone else can join', tick('hostFirst', 'Host must join before anyone else'))) : null],
      blocked: (x) => (x.access !== 'open' && !x.ask ? 'KUDO AI Translator bot asked to join and was denied automatically: asking to join is turned off for this meeting. End the call, edit the event (Video call options) and allow asking to join.' : null),
      lobby: (x) => x.access !== 'open', lobbyText: 'KUDO AI Translator bot wants to join this call.',
      fix: 'Open the event, Edit event, then the gear (Video call options), Host controls: tick "Anyone with the meeting link can ask to join" (or choose Open), Save, then Save the event.',
      copy: 'Open the event in the calendar and use "Copy link" (the link only, not the joining info).', start: 'open the event, Join with Google Meet, then Join now', admit: 'Admit', 
      bad: (x) => !x.conf || (x.access !== 'open' && !x.ask),
      checks: (x) => [
        ['Video conferencing added to the event, not repeating', !!x && x.conf && x.repeat === 'none', 6],
        ['Host controls let the bot in: Open, or asking to join allowed', !!x && (x.access === 'open' || x.ask), 16]],
      traps: (x, F) => [F.vmBlocked ? ['Started the call with asking to join off: the bot was denied automatically', 6] : null] },
    webex: { app: 'Webex', host: 'clientco.webex.com', kudo: 'Webex', record: false, client: 'Client Sales Operations',
      fresh: () => ({ topic: '', time: '10:00', dur: '1 hour', recurring: false, guests: 'cant', autoLock: true, lockMin: '10' }),
      ids: () => ({ id: '2734 118 905', pwd: 'mP3vK8qw' }),
      link: () => 'https://clientco.webex.com/clientco/j.php?MTID=m4c7e19d2a8b05f6c3e9a1d7b2f40c86e',
      invite: (x, l) => `Client Sales Operations invites you to join this Webex meeting.\nMeeting topic: ${x.topic}\nToday ${x.time}\nJoin link: ${l}\nMeeting number: ${x.id}\nMeeting password: ${x.pwd}`,
      fields: (f, set2, tick) => [
        row('Recurrence', check(f.recurring, 'Recurring meeting', tick('recurring', 'Recurring'))),
        row('Meeting password', h('div', { class: 'k-in fake' }, 'mP3vK8qw (generated)')),
        row('Advanced options: Security', h('small', null, 'When the meeting is unlocked, guests (not signed in, or from another organization)'),
          radio('vmguest', [['direct', 'They can join the meeting'], ['lobby', 'They wait in the lobby until the host lets them in'], ['cant', 'They can\'t join the meeting']], f.guests, set2('guests', 'Guests')),
          check(f.autoLock, 'Automatically lock meeting after it starts', tick('autoLock', 'Automatically lock meeting')),
          f.autoLock ? h('div', { class: 'k-row' }, select(['0', '5', '10', '15', '20'], f.lockMin, set2('lockMin', 'Lock after (minutes)'), 'sm'), h('small', { class: 'k-mini' }, 'minutes after the meeting starts. Once locked, everyone waits in the lobby until the host admits them.')) : null)],
      blocked: (x) => (x.guests === 'cant' ? 'A guest tried to join and was refused: "They can\'t join the meeting" is set for guests. The KUDO AI Translator bot joins as a guest. End the meeting, edit it (Advanced options, Security) and let guests in.' : null),
      lobby: (x) => x.guests === 'lobby', lobbyText: 'KUDO AI Translator bot is waiting in the lobby (Unverified users).',
      fix: 'Open the meeting, Edit, Show advanced options, Advanced options, Security: for unlocked meetings choose "They can join the meeting" or "They wait in the lobby until the host lets them in", and untick Automatic lock, then Save.',
      copy: 'Open the meeting and use "Copy link" next to Meeting link (not the whole invitation).', start: 'open the meeting and click Start', admit: 'Let in', 
      bad: (x) => x.guests === 'cant' || x.autoLock,
      checks: (x) => [
        ['Not recurring', !!x && !x.recurring, 4],
        ['Guests allowed in, directly or through the lobby', !!x && x.guests !== 'cant', 12],
        ['Automatic lock off, so the bot can come back if it drops', !!x && !x.autoLock, 6]],
      traps: (x, F) => [F.vmBlocked ? ['Started the meeting with "They can\'t join the meeting": the bot was refused', 6] : null, F.botWaited ? ['Guests wait in the lobby: the bot had to be admitted by hand', 1] : null] },
  };
  const PL = VM[sc.vm || 'zoom'];
  APPS.vmeet = PL.app;
  S.vm = { mode: 'home', meet: null, dlg: null, chat: false, bot: null, f: null, started: 0 };
  const vmLink = (x) => PL.link(x);
  const vmInvite = (x) => PL.invite(x, vmLink(x));
  // Does the KUDO meeting point at this app meeting? The bot joins only when both are live and nothing blocks it.
  const linked = (m, x) => !!(m && x && m.external && m.platform === PL.kudo && m.link && m.link.trim() === vmLink(x));
  // The KUDO meeting starts by itself when the client's meeting starts; then the bot comes to the door.
  function botTick() {
    const v = S.vm, x = v.meet, m = S.mine;
    if (!x || v.mode !== 'live' || !m || !linked(m, x)) return;
    if (m.status === 'scheduled') { m.status = 'live'; S.flags.started = true; S.flags.autoStarted = true; log('view', `KUDO meeting started by itself with the ${PL.app.toLowerCase()} meeting`); }
    if (m.status !== 'live') return;
    const why = PL.blocked(x);
    if (why) { if (!S.flags.vmBlocked) { S.flags.vmBlocked = true; log('trap', `Bot refused: ${why.split(':')[0]}`); } return; }
    if (v.bot) return;
    v.bot = PL.lobby(x) ? 'waiting' : PL.record ? 'request' : 'in';
    if (v.bot === 'in') { S.flags.botIn = true; toastK('KUDO AI Translator bot joined'); }
    log('view', v.bot === 'waiting' ? 'Bot at the door (waiting room or lobby)' : v.bot === 'request' ? 'Bot asks to record' : 'Bot joined');
    if (v.bot === 'waiting') S.flags.botWaited = true;
  }
  function botAgain(what) {
    const m = S.meeting; log('click', what); F()[what === 'Add bot' ? 'addBot' : 'restartBot'] = true;
    if (m === S.mine && ['denied', 'gone'].includes(S.vm.bot)) S.vm.bot = null;
    toastK(what === 'Add bot' ? 'The bot is on its way to the meeting' : 'Bot service restart in progress'); draw();
  }
  // Shared moves for the three platforms.
  const vmSave = (f) => { const v = S.vm, keep = v.editing && v.meet ? v.meet : null; v.meet = { ...f, topic: f.topic.trim(), ...PL.ids(f, keep) }; v.editing = false; log('save', `App: meeting saved (${v.meet.topic}, ${v.meet.time}, ${v.meet.dur})`, { vm: { ...v.meet } }); };
  const vmStart = () => { const v = S.vm; v.mode = 'live'; v.started++; S.flags.vmStarted = true; log('click', 'App: Start the meeting'); };
  const vmAdmit = () => { const v = S.vm; v.bot = PL.record ? 'request' : 'in'; if (v.bot === 'in') { S.flags.botIn = true; toastK('KUDO AI Translator bot joined'); } log('click', 'App: Admit the bot'); draw(); };
  const vmDeny = () => { S.vm.bot = 'denied'; S.flags.botDenied = true; log('click', 'App: Deny the bot'); draw(); };
  const vmEnd = (forAll) => {
    const v = S.vm, x = v.meet, m = S.mine; v.chat = false; v.panel = null; v.menu = null;
    if (!forAll) { v.mode = 'home'; log('click', 'App: Leave (the meeting goes on)'); toastK('You left. The meeting goes on without you'); draw(); return; }
    log('click', 'App: End the meeting for everyone'); v.mode = 'home'; v.ended = true; S.flags.vmEnded = true; if (['in', 'waiting', 'request'].includes(v.bot)) v.bot = 'gone';
    if (m && m.status === 'live' && linked(m, x) && m.force) { m.status = 'finished'; S.flags.ended = true; S.flags.forceClosed = true; log('view', 'KUDO meeting closed with the client\'s meeting (Force close)'); toastK('The meeting ended. KUDO closed with it (Force close meeting)'); }
    else if (m && m.status === 'live' && linked(m, x)) { log('view', 'KUDO meeting still open: 1-hour grace period'); toastK('The meeting ended. The KUDO meeting stays open for the 1-hour grace period'); }
    else toastK('The meeting ended'); draw();
  };
  const botMsg = (url) => h('div', { class: 'vm-msg' }, h('b', null, 'KUDO AI Translator bot'), h('p', null, 'This is the KUDO AI Translator bot, which provides secure real-time speech translation and captions in this meeting. To access the meeting in the language of your choice, scan the QR code on screen. You can also join in your language directly via this link: ', h('button', { class: 'k-link', type: 'button', on: { click: () => clipItem('mobile', url, 'Mobile Link (from the bot)') } }, url)));
  const botTile = () => h('div', { class: 'vm-tile bot' }, h('div', { class: 'vm-qr', 'aria-hidden': 'true' }, ...Array.from({ length: 49 }, (_, i) => h('i', { class: (i * 7 + (i >> 2)) % 3 ? '' : 'on' }))), h('span', null, 'KUDO AI Translator bot'));
  const sawChat = () => { if (S.vm.bot === 'in' && !S.flags.sawBotChat) { S.flags.sawBotChat = true; log('view', 'App: the bot posted the Mobile Link in the chat'); } };
  const TIMES = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];

  // ---- Google Meet-like: a calendar, the event editor with "Add video conferencing" and Video call options (gear),
  // a "Ready to join?" screen, then the call with the join request, In-call messages and Leave call.
  function meetScreen() {
    const v = S.vm, x = v.meet, m = S.mine;
    if (v.mode === 'schedule') {
      const f = v.f, set2 = (k, l) => (val) => { f[k] = val; log('change', `App: ${l}: ${val}`); draw(); };
      const title = h('input', { class: 'gm-title', value: f.topic, placeholder: 'Add title', 'aria-label': 'Title', on: { input: (e) => { f.topic = e.target.value; }, change: (e) => log('input', `App: Title: ${e.target.value}`) } });
      const opts = v.dlg === 'vco' ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal gm-vco' }, h('div', { class: 'k-modal-h' }, h('b', null, 'Video call options'), h('button', { type: 'button', 'aria-label': 'Close', on: { click: () => { v.dlg = null; draw(); } } }, '×')),
        h('div', { class: 'gm-vtabs' }, h('span', { class: 'on' }, 'Host controls'), h('span', null, 'Co-hosts'), h('span', null, 'Meeting records')),
        h('div', { class: 'gm-row' }, h('div', null, h('b', null, 'Host management'), h('small', { class: 'k-mini' }, 'Lets you control what participants can do in the meeting')), toggle(true, null, () => {})),
        h('b', null, 'Meeting access'), h('small', { class: 'k-mini' }, 'These settings also apply to future instances of this meeting'),
        radio('vmacc', [['open', 'Open', 'No one has to ask to join. Anyone can dial in.'], ['trusted', 'Trusted', 'People in your organization and guests invited with the Calendar event join without asking. Everyone else must ask to join.'], ['restricted', 'Restricted', 'Only people invited with the Calendar event or by a host join without asking. Everyone else must ask to join.']], f.access, set2('access', 'Meeting access type')),
        check(f.access === 'open' || f.ask, 'Anyone with the meeting link can ask to join', (val) => { f.ask = val; log('toggle', `App: Anyone with the meeting link can ask to join: ${val}`); draw(); }, f.access === 'open'),
        h('div', { class: 'gm-row' }, h('span', null, 'Host must join before anyone else'), toggle(f.hostFirst, null, (val) => { f.hostFirst = val; log('toggle', `App: Host must join first: ${val}`); draw(); })),
        h('div', { class: 'k-row end' }, h('button', { class: 'gm-btn', type: 'button', on: { click: () => { v.dlg = null; log('click', 'App: Video call options saved'); draw(); } } }, 'Save')))) : null;
      return h('div', { class: 'gm' }, h('div', { class: 'gm-edtop' }, h('button', { class: 'gm-x', type: 'button', 'aria-label': 'Close', on: { click: () => { v.mode = 'home'; v.editing = false; log('click', 'App: close the editor'); draw(); } } }, '×'), title, h('span', { class: 'pv-gap' }),
          h('button', { class: 'gm-btn', type: 'button', on: { click: () => { if (!f.topic.trim()) return toastK('Add a title'); vmSave(f); v.mode = 'home'; v.pop = true; toastK('Event saved'); draw(); } } }, 'Save')),
        h('div', { class: 'gm-when' }, h('span', null, 'Today'), select(TIMES, f.time, (val) => { f.time = val; f.dur = '1 hour'; log('change', `App: Start: ${val}`); draw(); }, 'sm'), h('span', null, `to ${plus1(f.time)}`),
          select([['none', 'Does not repeat'], ['weekly', 'Weekly on Thursday'], ['daily', 'Every weekday']], f.repeat, set2('repeat', 'Repeat'), 'sm')),
        h('div', { class: 'gm-body' }, h('div', { class: 'gm-main' }, h('div', { class: 'gm-tabs' }, h('span', { class: 'on' }, 'Event details'), h('span', null, 'Find a time')),
            f.conf ? h('div', { class: 'gm-conf' }, h('div', { class: 'gm-meetbtn' }, 'Join with Google Meet'), h('small', { class: 'k-mini' }, 'Link created when you save'),
              h('button', { class: 'gm-gear', type: 'button', title: 'Video call options', 'aria-label': 'Video call options', on: { click: () => { v.dlg = 'vco'; log('click', 'App: Video call options'); draw(); } } }, ic('cog', 16)))
              : h('button', { class: 'gm-btn', type: 'button', on: { click: () => { f.conf = true; log('click', 'App: Add video conferencing'); draw(); } } }, 'Add Google Meet video conferencing'),
            h('div', { class: 'gm-field' }, 'Add location'), h('div', { class: 'gm-field' }, 'Notification: 10 minutes before'), h('div', { class: 'gm-field tall' }, 'Add description')),
          h('div', { class: 'gm-side' }, h('div', { class: 'gm-tabs' }, h('span', { class: 'on' }, 'Guests')), h('div', { class: 'gm-field' }, 'Add guests'), h('small', { class: 'k-mini' }, 'Guest permissions: invite others, see guest list'))), opts);
    }
    if (v.mode === 'prejoin' && x) return h('div', { class: 'gm gm-pre' }, h('div', { class: 'gm-pretile' }, h('span', null, 'Camera is off')), h('div', { class: 'gm-prego' }, h('h2', null, 'Ready to join?'), h('small', { class: 'k-mini' }, x.topic), h('button', { class: 'gm-btn big', type: 'button', on: { click: () => { vmStart(); draw(); } } }, 'Join now')));
    if (v.mode === 'live' && x) {
      botTick();
      const bot = v.bot, url = m ? LINK.mobile(m) : '';
      if (v.panel === 'chat') sawChat();
      const blockedWhy = m?.status === 'live' && linked(m, x) ? PL.blocked(x) : null;
      const panel = v.panel === 'chat' ? h('aside', { class: 'gm-panel' }, h('b', null, 'In-call messages'), h('small', { class: 'k-mini' }, 'Messages can only be seen by people in the call'), bot === 'in' ? botMsg(url) : h('small', { class: 'k-mini' }, 'No chat messages yet'))
        : v.panel === 'people' ? h('aside', { class: 'gm-panel' }, h('b', null, 'People'), bot === 'waiting' ? h('div', { class: 'gm-wait' }, h('small', null, 'Waiting to join'), h('div', { class: 'k-row' }, h('span', null, 'KUDO AI Translator bot'), h('span', { class: 'pv-gap' }), h('button', { class: 'k-link', type: 'button', on: { click: vmDeny } }, 'Deny entry'), h('button', { class: 'k-link', type: 'button', on: { click: vmAdmit } }, 'Admit'))) : null,
          h('small', { class: 'k-mini' }, 'In the meeting'), h('div', null, 'You (Meeting host)'), bot === 'in' ? h('div', null, 'KUDO AI Translator bot') : null)
          : v.panel === 'info' ? h('aside', { class: 'gm-panel' }, h('b', null, 'Meeting details'), h('small', { class: 'k-mini' }, 'Joining info'), h('span', { class: 'k-break' }, vmLink(x).replace('https://', '')), h('button', { class: 'k-link small', type: 'button', on: { click: () => clipItem('vm-invite', vmInvite(x), 'Joining info (whole text)') } }, 'Copy joining info'))
          : v.panel === 'host' ? h('aside', { class: 'gm-panel' }, h('b', null, 'Host controls'), h('small', { class: 'k-mini' }, `Meeting access type: ${{ open: 'Open', trusted: 'Trusted', restricted: 'Restricted' }[x.access]}`), h('small', { class: 'k-mini' }, `Anyone with the meeting link can ask to join: ${x.access === 'open' || x.ask ? 'on' : 'off'}`)) : null;
      const knock = bot === 'waiting' && v.panel !== 'people' ? h('div', { class: 'gm-knock', role: 'alert' }, h('span', { class: 'gm-waitpill' }, '1 waiting'), h('b', null, 'Waiting to join'), h('span', null, '1 unverified user'), h('small', { class: 'k-mini' }, 'KUDO AI Translator bot'), h('div', { class: 'k-row end' }, h('button', { class: 'k-link', type: 'button', on: { click: vmDeny } }, 'Deny entry'), h('button', { class: 'k-link', type: 'button', on: { click: vmAdmit } }, 'Admit'))) : null;
      const snack = blockedWhy ? h('div', { class: 'gm-snack' }, 'A request to join was denied automatically: asking to join is off for this call.') : bot === 'denied' ? h('div', { class: 'gm-snack' }, 'You denied the KUDO AI Translator bot. Use "Add bot" on the KUDO Overview to bring it back.') : null;
      const btn = (label, on, cls = '') => h('button', { type: 'button', class: `gm-c ${cls}`, title: label, 'aria-label': label, on: { click: on } }, label);
      const side = (k, label) => h('button', { type: 'button', class: `gm-c side ${v.panel === k ? 'on' : ''}`, 'aria-label': label, on: { click: () => { v.panel = v.panel === k ? null : k; log('click', `App: ${label}`); draw(); } } }, label);
      const leave = v.menu === 'leave' ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal gm-leave' }, h('b', null, 'Leave call'), h('p', { class: 'k-mini' }, 'You can leave and let others stay, or end the call for everyone.'),
        h('div', { class: 'k-row end' }, h('button', { class: 'gm-btn ghost', type: 'button', on: { click: () => vmEnd(false) } }, 'Just leave the call'), h('button', { class: 'gm-btn red', type: 'button', on: { click: () => vmEnd(true) } }, 'End the call')))) : null;
      return h('div', { class: 'gm gm-call' }, h('div', { class: 'gm-stage' }, h('div', { class: 'gm-grid' }, h('div', { class: 'gm-tile' }, h('span', { class: 'gm-av' }, 'C'), h('small', null, 'You')), bot === 'in' ? botTile() : null), panel), knock, snack,
        h('div', { class: 'gm-bar' }, h('small', null, `${x.time} | ${x.id}`), h('div', { class: 'gm-mid' }, btn('Microphone', () => log('click', 'App: Microphone')), btn('Camera', () => log('click', 'App: Camera')), btn('Captions', () => log('click', 'App: Captions')), btn('Raise hand', () => log('click', 'App: Raise hand')), btn('Present now', () => log('click', 'App: Present now')),
          btn('Leave call', () => { v.menu = 'leave'; log('click', 'App: Leave call'); draw(); }, 'red')), h('div', { class: 'gm-right' }, side('info', 'Meeting details'), side('people', 'People'), side('chat', 'Chat'), side('host', 'Host controls'))), leave);
    }
    // The calendar: today, with the event and its pop-up card.
    const hours = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
    const card = v.pop && x ? h('div', { class: 'gm-pop' }, h('div', { class: 'k-row end' }, h('button', { class: 'k-link small', type: 'button', on: { click: () => { v.mode = 'schedule'; v.editing = true; v.f = { ...x }; v.pop = false; log('click', 'App: Edit event'); draw(); } } }, 'Edit event'), h('button', { class: 'k-link small', type: 'button', 'aria-label': 'Close', on: { click: () => { v.pop = false; draw(); } } }, '×')),
      h('b', { class: 'gm-poptitle' }, x.topic), h('small', { class: 'k-mini' }, `Today, ${x.time} to ${plus1(x.time)}${x.repeat !== 'none' ? ', repeats' : ''}`),
      x.conf ? h('div', { class: 'stack' }, v.ended ? h('small', { class: 'k-mini' }, 'The call has ended') : h('button', { class: 'gm-btn', type: 'button', on: { click: () => { v.mode = 'prejoin'; v.pop = false; log('click', 'App: Join with Google Meet'); draw(); } } }, 'Join with Google Meet'),
        h('div', { class: 'k-row' }, h('small', { class: 'k-break' }, vmLink(x).replace('https://', '')), h('button', { class: 'k-link small', type: 'button', on: { click: () => clipItem('vm-link', vmLink(x), 'Video meeting join link') } }, 'Copy link'), h('button', { class: 'k-link small', type: 'button', on: { click: () => clipItem('vm-invite', vmInvite(x), 'Joining info (whole text)') } }, 'Copy joining info')))
        : h('small', { class: 'k-mini' }, 'No video conferencing on this event: edit it and add one')) : null;
    return h('div', { class: 'gm' }, h('div', { class: 'gm-top' }, h('b', null, 'Calendar'), h('small', { class: 'k-mini' }, 'Client People Team'), h('span', { class: 'pv-gap' }), h('span', { class: 'k-mini' }, 'Today, Thursday')),
      h('div', { class: 'gm-cal' }, h('div', { class: 'gm-left' }, h('button', { class: 'gm-create', type: 'button', on: { click: () => { v.mode = 'schedule'; v.editing = false; v.f = PL.fresh(); v.pop = false; log('click', 'App: Create'); draw(); } } }, '+ Create'), h('small', { class: 'k-mini' }, 'My calendars'), h('small', null, 'Client People Team')),
        h('div', { class: 'gm-day' }, ...hours.map((t) => h('div', { class: 'gm-slot' }, h('small', null, t), x && x.time === t ? h('button', { class: `gm-ev ${v.ended ? 'past' : ''}`, type: 'button', on: { click: () => { v.pop = true; log('click', `App: open ${x.topic}`); draw(); } } }, `${x.topic}, ${x.time}`) : null)), card)));
  }

  // ---- Webex-like: the Webex site (Meetings, Schedule a Meeting with Show advanced options, Scheduling options),
  // the meeting's page (link, number, password, Start), then the meeting with the lobby, Participants, Chat and the red X.
  // Webex: the bot cannot post in the chat. The host pastes the Mobile Link copied from the KUDO meeting page.
  function wxChat(bot, url) {
    const have = S.clip.some((c) => c.kind === 'mobile' && c.meeting === S.mine);
    const posted = S.flags.sawBotChat ? h('div', { class: 'vm-msg' }, h('b', null, 'You (Host)'), h('p', null, 'Follow this meeting in your language: ', url)) : null;
    return h('div', null, posted || h('small', { class: 'k-mini' }, bot === 'in' ? 'No messages yet. The KUDO bot cannot post in the Webex chat.' : 'No messages yet'),
      S.flags.sawBotChat ? null : h('button', { class: 'wx-btn sm', type: 'button', disabled: !have, title: have ? 'Paste the Mobile Link' : 'Copy the Mobile Link on the KUDO meeting page first',
        on: { click: () => { S.flags.sawBotChat = true; log('click', 'App: pasted the Mobile Link in the Webex chat'); draw(); } } }, have ? 'Paste the Mobile Link' : 'Paste (copy the Mobile Link in KUDO first)'));
  }
  function webexScreen() {
    const v = S.vm, x = v.meet, m = S.mine;
    const nav = h('nav', { class: 'wx-nav' }, ...['Home', 'Meetings', 'Recordings', 'Preferences'].map((l) => h('span', { class: l === 'Meetings' ? 'on' : '' }, l)));
    if (v.mode === 'schedule') {
      const f = v.f, set2 = (k, l) => (val) => { f[k] = val; log('change', `App: ${l}: ${val}`); draw(); }, tick = (k, l) => (val) => { f[k] = val; log('toggle', `App: ${l}: ${val}`); draw(); };
      const topic = h('input', { class: 'k-in', value: f.topic, placeholder: 'Enter meeting topic', on: { input: (e) => { f.topic = e.target.value; }, change: (e) => log('input', `App: Meeting topic: ${e.target.value}`) } });
      const adv = v.adv ? h('div', { class: 'wx-adv' }, h('div', { class: 'wx-advtabs' }, h('span', null, 'Agenda'), h('span', { class: 'on' }, 'Scheduling options'), h('span', null, 'Audio connection options'), h('span', null, 'Attendee privileges')),
        row('Exclude password', check(false, 'Exclude password from email invitation', () => log('toggle', 'App: Exclude password'))),
        row('Automatic lock', check(f.autoLock, 'Automatically lock my meeting', tick('autoLock', 'Automatic lock')), f.autoLock ? h('div', { class: 'k-row' }, select(['0', '5', '10', '15', '20'], f.lockMin, set2('lockMin', 'Lock after (minutes)'), 'sm'), h('small', { class: 'k-mini' }, 'minutes after the meeting starts')) : null),
        row('Unlocked meetings', radio('vmguest', [['direct', 'They can join the meeting'], ['lobby', 'They wait in the lobby until the host lets them in'], ['cant', 'They can\'t join the meeting']], f.guests, set2('guests', 'Unlocked meetings'))),
        row('Join before host', check(false, 'Attendees can join before the host', () => log('toggle', 'App: Join before host')))) : null;
      return h('div', { class: 'wx' }, h('div', { class: 'wx-top' }, h('b', null, 'Meetings'), h('small', { class: 'k-mini' }, 'Client Sales Operations site')), h('div', { class: 'wx-body' }, nav,
        h('div', { class: 'wx-main' }, h('h2', null, v.editing ? 'Edit a Meeting' : 'Schedule a Meeting'),
          row('Meeting templates', select(['Webex Meetings default'], 'Webex Meetings default', () => {}, 'sm')),
          row('Meeting topic', topic), row('Meeting password', h('div', { class: 'k-row' }, h('div', { class: 'k-in fake' }, 'mP3vK8qw'), h('small', { class: 'k-mini' }, 'Generated'))),
          row('Date and time', h('div', { class: 'k-row' }, h('span', { class: 'k-mini' }, 'Thursday, Today'), select(TIMES, f.time, set2('time', 'Start time'), 'sm'), h('small', { class: 'k-mini' }, 'Duration'), select(['30 minutes', '1 hour', '1 hour 30 minutes', '2 hours'], f.dur, set2('dur', 'Duration'), 'sm'))),
          row('Recurrence', check(f.recurring, 'Recurrence', tick('recurring', 'Recurrence'))),
          row('Attendees', h('div', { class: 'k-in fake' }, 'Enter email addresses')),
          h('button', { class: 'k-link', type: 'button', on: { click: () => { v.adv = !v.adv; log('click', `App: ${v.adv ? 'Show' : 'Hide'} advanced options`); draw(); } } }, v.adv ? 'Hide advanced options' : 'Show advanced options'), adv,
          h('div', { class: 'k-row end' }, h('button', { class: 'wx-btn ghost', type: 'button', on: { click: () => { v.mode = 'home'; v.editing = false; draw(); } } }, 'Cancel'),
            h('button', { class: 'wx-btn', type: 'button', on: { click: () => { if (!f.topic.trim()) return toastK('Enter a meeting topic'); vmSave(f); v.mode = 'info'; toastK('Your meeting is scheduled'); draw(); } } }, v.editing ? 'Save' : 'Schedule')))));
    }
    if (v.mode === 'info' && x) return h('div', { class: 'wx' }, h('div', { class: 'wx-top' }, h('b', null, 'Meetings'), h('small', { class: 'k-mini' }, 'Client Sales Operations site')), h('div', { class: 'wx-body' }, nav,
      h('div', { class: 'wx-main' }, h('button', { class: 'k-link small', type: 'button', on: { click: () => { v.mode = 'home'; draw(); } } }, 'Back to Meetings'), h('h2', null, x.topic), h('small', { class: 'k-mini' }, `Today, ${x.time} to ${plus1(x.time)}${v.ended ? ', ended' : ''}`),
        h('div', { class: 'wx-info' }, h('div', null, h('small', null, 'Meeting link'), h('div', { class: 'k-row' }, h('span', { class: 'k-break' }, vmLink(x)), h('button', { class: 'k-link small', type: 'button', on: { click: () => clipItem('vm-link', vmLink(x), 'Video meeting join link') } }, 'Copy link'))),
          h('div', null, h('small', null, 'Meeting number'), h('b', null, x.id)), h('div', null, h('small', null, 'Meeting password'), h('b', null, x.pwd)),
          h('div', null, h('small', null, 'Security'), h('span', null, { direct: 'Guests can join', lobby: 'Guests wait in the lobby', cant: 'Guests can\'t join' }[x.guests], x.autoLock ? `, locks ${x.lockMin} minutes after the start` : ', no automatic lock'))),
        h('div', { class: 'k-row' }, v.ended ? null : h('button', { class: 'wx-btn', type: 'button', on: { click: () => { vmStart(); draw(); } } }, 'Start'), v.ended ? null : h('button', { class: 'wx-btn ghost', type: 'button', on: { click: () => { v.mode = 'schedule'; v.editing = true; v.f = { ...x }; log('click', 'App: Edit'); draw(); } } }, 'Edit'),
          h('button', { class: 'wx-btn ghost', type: 'button', on: { click: () => clipItem('vm-invite', vmInvite(x), 'Meeting invitation (whole text)') } }, 'Copy invitation')))));
    if (v.mode === 'live' && x) {
      botTick();
      const bot = v.bot, url = m ? LINK.mobile(m) : '';
      const blockedWhy = m?.status === 'live' && linked(m, x) ? PL.blocked(x) : null;
      const lobby = bot === 'waiting' ? h('div', { class: 'wx-lobby' }, h('small', null, 'Waiting in lobby (1)'), h('div', null, h('span', null, 'KUDO AI Translator bot '), h('small', { class: 'tm-unv' }, 'Unverified')), h('small', { class: 'k-mini' }, 'Guest, not signed in'), h('div', { class: 'k-row end' }, h('button', { class: 'wx-btn ghost sm', type: 'button', on: { click: vmDeny } }, 'Remove'), h('button', { class: 'wx-btn sm', type: 'button', on: { click: vmAdmit } }, 'Let in'))) : null;
      const panel = v.panel === 'chat' ? h('aside', { class: 'wx-panel' }, h('b', null, 'Chat'), h('small', { class: 'k-mini' }, 'To: Everyone'), wxChat(bot, url))
        : v.panel === 'people' ? h('aside', { class: 'wx-panel' }, h('b', null, 'Participants'), lobby, h('small', { class: 'k-mini' }, 'In the meeting'), h('div', null, 'You (Host, me)'), bot === 'in' ? h('div', null, 'KUDO AI Translator bot ', h('small', { class: 'tm-unv' }, 'Unverified')) : null) : null;
      const note = bot === 'waiting' && v.panel !== 'people' ? h('div', { class: 'wx-note', role: 'alert' }, h('span', null, '1 person is waiting in the lobby'), h('button', { class: 'wx-btn sm', type: 'button', on: { click: () => { v.panel = 'people'; log('click', 'App: View the lobby'); draw(); } } }, 'View lobby'))
        : blockedWhy ? h('div', { class: 'wx-note bad' }, 'A guest could not join: guests can\'t join this meeting.') : bot === 'denied' ? h('div', { class: 'wx-note bad' }, 'You removed the KUDO AI Translator bot. Use "Add bot" on the KUDO Overview to bring it back.') : null;
      const c = (label) => h('button', { type: 'button', class: 'wx-c', on: { click: () => log('click', `App: ${label}`) } }, label);
      const pbtn = (k, label) => h('button', { type: 'button', class: `wx-c ${v.panel === k ? 'on' : ''}`, on: { click: () => { v.panel = v.panel === k ? null : k; log('click', `App: ${label}`); draw(); } } }, label);
      const endMenu = v.menu === 'end' ? h('div', { class: 'wx-endmenu' }, h('button', { class: 'wx-btn red', type: 'button', on: { click: () => vmEnd(true) } }, 'End meeting for all'), h('button', { class: 'wx-btn ghost', type: 'button', on: { click: () => vmEnd(false) } }, 'Leave meeting'), h('button', { class: 'k-link small', type: 'button', on: { click: () => { v.menu = null; draw(); } } }, 'Cancel')) : null;
      return h('div', { class: 'wx wx-live' }, h('div', { class: 'wx-livetop' }, h('b', null, x.topic), h('small', null, `Meeting number ${x.id}`), h('span', { class: 'pv-gap' }), h('small', null, x.autoLock ? `Locks ${x.lockMin} min after start` : 'Unlocked')),
        note, h('div', { class: 'wx-stage' }, h('div', { class: 'gm-grid' }, h('div', { class: 'wx-tile' }, h('span', null, 'You')), bot === 'in' ? botTile() : null), panel),
        h('div', { class: 'wx-bar' }, c('Mute'), c('Stop video'), c('Share'), c('Record'), c('Reactions'), c('More'),
          h('button', { type: 'button', class: 'wx-x', 'aria-label': 'Leave or end the meeting', title: 'Leave or end', on: { click: () => { v.menu = v.menu === 'end' ? null : 'end'; log('click', 'App: red X'); draw(); } } }, '×'),
          h('span', { class: 'pv-gap' }), pbtn('people', 'Participants'), pbtn('chat', 'Chat')), endMenu);
    }
    return h('div', { class: 'wx' }, h('div', { class: 'wx-top' }, h('b', null, 'Meetings'), h('small', { class: 'k-mini' }, 'Client Sales Operations site')), h('div', { class: 'wx-body' }, nav,
      h('div', { class: 'wx-main' }, h('div', { class: 'k-row' }, h('h2', null, 'Meetings'), h('span', { class: 'pv-gap' }), h('button', { class: 'wx-btn ghost', type: 'button', on: { click: () => { log('click', 'App: Start a meeting (personal room)'); detour('Personal room meeting'); toastK('Use a scheduled meeting for KUDO: not the personal room'); } } }, 'Start a meeting'),
        h('button', { class: 'wx-btn', type: 'button', on: { click: () => { v.mode = 'schedule'; v.editing = false; v.adv = false; v.f = PL.fresh(); log('click', 'App: Schedule'); draw(); } } }, 'Schedule')),
        h('div', { class: 'wx-tabs' }, h('span', { class: 'on' }, 'Upcoming'), h('span', null, 'Recent')),
        x ? h('button', { class: 'wx-row', type: 'button', on: { click: () => { v.mode = 'info'; log('click', `App: open ${x.topic}`); draw(); } } }, h('b', null, x.topic), h('small', { class: 'k-mini' }, `Today ${x.time} to ${plus1(x.time)}${v.ended ? ', ended' : ''}`)) : h('p', { class: 'k-mini' }, 'No upcoming meetings.'))));
  }

  function vmScreen() {
    if (sc.vm === 'meet') return meetScreen();
    if (sc.vm === 'webex') return webexScreen();
    const v = S.vm, x = v.meet;
    const top = (extra) => h('div', { class: 'vm-top' }, h('b', null, sc.vm === 'meet' ? 'Calendar' : 'Meetings'), h('span', { class: 'k-mini' }, PL.client), h('span', { class: 'pv-gap' }), extra);
    if (v.mode === 'schedule') {
      const f = v.f, set2 = (k, l) => (val) => { f[k] = val; log('change', `App: ${l}: ${val}`); draw(); }, tick = (k, l) => (val) => { f[k] = val; log('toggle', `App: ${l}: ${val}`); draw(); };
      const topic = h('input', { class: 'k-in', value: f.topic, placeholder: sc.vm === 'meet' ? 'Add title' : 'My Meeting', on: { input: (e) => { f.topic = e.target.value; }, change: (e) => log('input', `App: Topic: ${e.target.value}`) } });
      return h('div', { class: 'vm' }, top(null), h('div', { class: 'vm-form' }, h('h2', null, v.editing ? (sc.vm === 'meet' ? 'Edit event' : 'Edit meeting') : sc.vm === 'meet' ? 'New event' : 'Schedule meeting'),
        row(sc.vm === 'meet' ? 'Title' : sc.vm === 'webex' ? 'Meeting topic' : 'Topic', topic),
        row('When', h('div', { class: 'k-row' }, h('span', { class: 'k-mini' }, 'Today'), select(['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'], f.time, set2('time', 'Time'), 'sm'))),
        row('Duration', select(['30 minutes', '1 hour', '1 hour 30 minutes', '2 hours'], f.dur, set2('dur', 'Duration'), 'sm')),
        ...PL.fields(f, set2, tick),
        h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { v.mode = 'home'; v.editing = false; log('click', 'App: Cancel'); draw(); } } }, 'Cancel'),
          h('button', { class: 'k-btn', type: 'button', on: { click: () => {
            if (!f.topic.trim()) return toastK('Enter a title');
            const keep = v.editing && x ? x : null;
            v.meet = { ...f, topic: f.topic.trim(), ...PL.ids(f, keep) };
            v.mode = 'home'; v.dlg = 'invite'; v.editing = false;
            log('save', `App: meeting saved (${v.meet.topic}, ${v.meet.time}, ${v.meet.dur})`, { vm: { ...v.meet } });
            draw(); } } }, 'Save'))));
    }
    if (v.mode === 'live' && x) {
      botTick();
      const bot = v.bot, m = S.mine, url = m ? LINK.mobile(m) : '';
      const chatMsg = bot === 'in' ? h('div', { class: 'vm-msg' }, h('b', null, 'KUDO AI Translator bot'), h('p', null, 'This is the KUDO AI Translator bot, which provides secure real-time speech translation and captions in this meeting. To access the meeting in the language of your choice, scan the QR code on screen. You can also join in your language directly via this link: ', h('button', { class: 'k-link', type: 'button', on: { click: () => clipItem('mobile', url, 'Mobile Link (from the bot)') } }, url))) : null;
      if (v.chat && bot === 'in' && !S.flags.sawBotChat) { S.flags.sawBotChat = true; log('view', 'App: the bot posted the Mobile Link in the chat'); }
      if (bot === 'in' && !S.flags.sawQr) { S.flags.sawQr = true; log('view', 'App: the bot shows its QR code'); }
      const tiles = [h('div', { class: 'vm-tile' }, h('span', null, 'You (Host)'))];
      if (bot === 'in') tiles.push(h('div', { class: 'vm-tile bot' }, h('div', { class: 'vm-qr', 'aria-hidden': 'true' }, ...Array.from({ length: 49 }, (_, i) => h('i', { class: (i * 7 + (i >> 2)) % 3 ? '' : 'on' }))), h('span', null, 'KUDO AI Translator bot'), h('small', null, 'Scan to follow in your language')));
      const blockedWhy = m?.status === 'live' && linked(m, x) ? PL.blocked(x) : null;
      const banner = blockedWhy ? h('div', { class: 'vm-note bad' }, blockedWhy)
        : bot === 'waiting' ? h('div', { class: 'vm-note' }, h('span', null, PL.lobbyText), h('span', { class: 'pv-gap' }),
          h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { v.bot = 'denied'; S.flags.botDenied = true; log('click', 'App: Deny the bot'); draw(); } } }, 'Deny'),
          h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { v.bot = PL.record ? 'request' : 'in'; if (v.bot === 'in') S.flags.botIn = true; log('click', 'App: Admit the bot'); draw(); } } }, 'Admit'))
          : bot === 'denied' ? h('div', { class: 'vm-note bad' }, 'The KUDO AI Translator bot was turned away. Use "Add bot" on the KUDO Overview to bring it back.') : null;
      const req = bot === 'request' ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal vm-req' }, h('b', null, 'KUDO AI Translator bot is requesting to record to computer'), h('p', { class: 'k-mini' }, 'The recording will be saved on the computer of the participant who records.'),
        check(!!v.applyAll, 'Apply these permissions to all future requests in this meeting', (val) => { v.applyAll = val; }),
        h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { v.bot = 'denied'; S.flags.botDenied = true; log('click', 'App: Deny the bot recording'); draw(); } } }, 'Deny'),
          h('button', { class: 'k-btn', type: 'button', on: { click: () => { v.bot = 'in'; S.flags.botIn = true; log('click', `App: Approve the bot recording${v.applyAll ? ' (all future requests)' : ''}`); toastK('KUDO AI Translator joined'); draw(); } } }, 'Approve')))) : null;
      return h('div', { class: 'vm live' }, h('div', { class: 'vm-top dark' }, h('b', null, x.topic), h('span', { class: 'k-mini' }, x.id ? `Meeting ${x.id}` : ''), h('span', { class: 'pv-gap' }), m && linked(m, x) ? h('span', { class: 'vm-enc' }, `KUDO meeting: ${m.status === 'live' ? 'live' : m.status === 'finished' ? 'ended' : 'scheduled'}`) : null),
        banner, h('div', { class: 'vm-stage' }, h('div', { class: 'vm-grid' }, ...tiles), v.chat ? h('aside', { class: 'vm-chat' }, h('b', null, 'Chat'), chatMsg || h('small', { class: 'k-mini' }, 'No messages yet')) : null),
        h('div', { class: 'vm-bar' }, ...['Mute', 'Stop video', 'Participants'].map((l) => h('button', { type: 'button', on: { click: () => log('click', `App: ${l}`) } }, l)),
          h('button', { type: 'button', class: v.chat ? 'on' : '', on: { click: () => { v.chat = !v.chat; log('click', 'App: Chat'); draw(); } } }, 'Chat'), h('span', { class: 'pv-gap' }),
          h('button', { type: 'button', class: 'end', on: { click: () => {
            log('click', 'App: End meeting for all'); v.mode = 'home'; v.chat = false; v.ended = true; S.flags.vmEnded = true; if (['in', 'waiting', 'request'].includes(v.bot)) v.bot = 'gone';
            if (m && m.status === 'live' && linked(m, x) && m.force) { m.status = 'finished'; S.flags.ended = true; S.flags.forceClosed = true; log('view', 'KUDO meeting closed with the client\'s meeting (Force close)'); toastK('The meeting ended. KUDO closed with it (Force close meeting)'); }
            else if (m && m.status === 'live' && linked(m, x)) { log('view', 'KUDO meeting still open: 1-hour grace period'); toastK('The meeting ended. The KUDO meeting stays open for the 1-hour grace period'); }
            else toastK('The meeting ended'); draw(); } } }, 'End')), req);
    }
    const inv = v.dlg === 'invite' && x ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal vm-inv' }, h('div', { class: 'k-modal-h' }, h('b', null, sc.vm === 'meet' ? 'Event saved' : 'Meeting saved'), h('button', { type: 'button', on: { click: () => { v.dlg = null; draw(); } } }, '×')),
      h('pre', { class: 'vm-invtext' }, vmInvite(x)),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => clipItem('vm-invite', vmInvite(x), sc.vm === 'meet' ? 'Joining info (whole text)' : 'Meeting invitation (whole text)') } }, sc.vm === 'meet' ? 'Copy joining info' : 'Copy invitation'), h('button', { class: 'k-btn', type: 'button', on: { click: () => clipItem('vm-link', vmLink(x), 'Video meeting join link') } }, 'Copy link')))) : null;
    return h('div', { class: 'vm' }, top(h('button', { class: 'k-btn', type: 'button', on: { click: () => { v.mode = 'schedule'; v.editing = false; v.f = PL.fresh(); log('click', 'App: Schedule'); draw(); } } }, sc.vm === 'meet' ? 'Create' : 'Schedule')),
      h('div', { class: 'vm-list' }, h('h3', null, v.ended ? 'Today' : 'Upcoming'), x ? h('div', { class: 'vm-item' }, h('div', null, h('b', null, x.topic), h('small', { class: 'k-mini' }, `Today ${x.time}, ${x.dur}${x.id ? `, ${sc.vm === 'meet' ? 'video call' : 'meeting'} ${x.id}` : ''}${v.ended ? ', ended' : ''}`)), h('span', { class: 'pv-gap' }),
        h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { v.dlg = 'invite'; log('click', 'App: Show invitation'); draw(); } } }, sc.vm === 'meet' ? 'Joining info' : 'Invitation'),
        v.ended ? null : h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { v.mode = 'schedule'; v.editing = true; v.f = { ...x }; log('click', 'App: Edit'); draw(); } } }, 'Edit'),
        v.ended ? null : h('button', { class: 'k-btn', type: 'button', on: { click: () => { v.mode = 'live'; v.started++; S.flags.vmStarted = true; log('click', 'App: Start the meeting'); draw(); } } }, sc.vm === 'meet' ? 'Join' : 'Start'))
        : h('p', { class: 'k-mini' }, 'No upcoming meetings. Schedule one.')), inv);
  }
  // A generic team-meetings app (Teams-like, no name or logo): the calendar event, Apps, the KUDO sign-in with the
  // data region, the KUDO tab (create, settings, overview), and the live meeting with the lobby, the bot's chat
  // message and the KUDO side panel where attendees choose voice and captions.
  S.tm = { opts: { lobby: 'org-guests', callers: false, announce: true, present: 'everyone', presenters: [], mic: true, cam: true, rec: false, chat: 'Enabled', react: true }, ev: { title: 'Quarterly All-hands', start: '10:00' }, view: 'cal', etab: 'details', store: null, signin: null, kudo: null, draft: null, bot: null, panel: null, ok: false, voice: 'Original audio', cap: '', added: false };
  const hourEnd = (t) => `${String(Number(t.slice(0, 2)) + 1).padStart(2, '0')}:${t.slice(3)}`;
  const REGIONS = [['ca', 'Canada (live.kudoway.ca)'], ['asia', 'Asia (asia.kudoway.com)'], ['eu', 'European Union (live.kudoway.eu)'], ['us', 'United States (live.kudoway.com)']];
  const CODE = { 'Spanish (Spain)': 'ES - Español', Arabic: 'AR - عربي', 'English (US)': 'EN - English', 'English (UK)': 'EN - English (UK)', 'French (France)': 'FR - Français', German: 'DE - Deutsch' };
  const LINE = { 'Spanish (Spain)': 'Bienvenidos a nuestra reunión trimestral.', Arabic: 'مرحبا بكم في اجتماعنا الفصلي.', 'English (US)': 'Welcome to our quarterly all-hands.' };
  const tmKudoMeeting = () => { const k = S.tm.kudo; if (!k || k.step !== 'overview') return null; return (k.m = k.m || baseMeeting({ name: S.tm.ev.title, date: 'Today', time: `${k.start} - ${hourEnd(k.start)}`, dur: '1 hour', speakers: k.speakers, translations: k.translations, status: 'scheduled' })); };
  function tmKudoTab() {
    const t = S.tm, k = t.kudo;
    if (k.step === 'type') return h('div', { class: 'tm-kudo' }, h('div', { class: 'tm-kh' }, h('b', null, 'KUDO'), h('h2', null, 'Create meeting')),
      h('div', { class: 'tm-kbox' }, h('small', null, 'Meeting type'), radio('tmtype', [['hi', 'Human Interpretation', 'Real time language interpretation powered by human interpreters.'], ['ai', 'AI Translation', 'Real time translated audio and/or captions powered by AI.']], k.type, (v) => { k.type = v; log('choose', `Teams KUDO: Meeting type ${v === 'ai' ? 'AI Translation' : 'Human Interpretation'}`); draw(); }),
        h('div', { class: 'k-row end' }, h('button', { class: 'k-btn', type: 'button', on: { click: () => { if (!k.type) return toastK('Choose a meeting type'); k.step = 'settings'; t.draft = { ttype: 'speech', speakers: [], translations: [], desc: '', force: false, rec: true, auto: true, mobile: true, audio: false }; log('click', 'Teams KUDO: NEXT'); draw(); } } }, 'NEXT'))));
    if (k.step === 'settings') {
      const d = t.draft, ai = k.type === 'ai', tg = (key, label) => (v) => { d[key] = v; log('toggle', `Teams KUDO: ${label}: ${v}`); draw(); };
      const lock = (x) => h('small', { class: 'tm-lock' }, x === 'c' ? 'This setting cannot be changed once the meeting has been created.' : 'This setting cannot be changed once the meeting starts.');
      return h('div', { class: 'tm-kudo' }, h('div', { class: 'tm-kh' }, h('b', null, 'KUDO'), h('h2', null, 'Meeting settings')),
        h('div', { class: 'tm-kbox' },
          ai ? row(h('span', null, 'Translation type', lock('c')), radio('tmtt', [['speech', 'Audio + Captions', 'Offer multilingual audio, captions, recording, transcriptions, and AI customization for greater accuracy.'], ['captions', 'Captions-Only', 'Supports multilingual closed captioning only, minimizing perceived latency.']], d.ttype, (v) => { d.ttype = v; log('choose', `Teams KUDO: Translation type ${v}`); draw(); })) : null,
          row('Languages', h('small', null, ai ? 'Speaker language(s)' : 'Spoken language(s)'), picker('Teams speaker language', SPEAKER, d.speakers, { onChange: (l) => { if (ai && l === 'English' && !d.translations.includes('English (US)')) d.translations.unshift('English (US)'); } }),
            ai ? h('small', null, 'Translation language(s)') : null, ai ? picker('Teams translation language', TRANSLATION, d.translations) : null),
          row(h('span', null, 'Meeting Description', h('small', { class: 'k-mini' }, ' Optional')), h('textarea', { class: 'k-in', rows: 2, on: { input: (e) => { d.desc = e.target.value; } } }, d.desc)),
          row(h('span', null, 'Force Close KUDO Meeting', lock('s')), toggle(d.force, null, tg('force', 'Force Close KUDO Meeting'))),
          row(h('span', null, 'Recording and Transcript', lock('s')), toggle(d.rec, null, tg('rec', 'Recording and Transcript')), check(d.auto, 'Automatically record this meeting when it starts', (v) => { d.auto = v; log('toggle', `Teams KUDO: Automatically record: ${v}`); }, !d.rec)),
          row(h('span', null, 'Mobile Link', lock('c')), toggle(d.mobile, null, tg('mobile', 'Mobile Link'))),
          row(h('span', null, 'Audio Manager', lock('c')), toggle(d.audio, null, tg('audio', 'Audio Manager'))),
          h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { k.step = 'type'; draw(); } } }, 'Back'),
            h('button', { class: 'k-btn', type: 'button', on: { click: () => {
              if (!d.speakers.length || (ai && !d.translations.length)) return toastK('Choose the languages');
              Object.assign(k, { ttype: ai ? d.ttype : 'hi', speakers: [...d.speakers], translations: [...d.translations], desc: d.desc, force: d.force, rec: d.rec, auto: d.rec && d.auto, mobile: d.mobile, audio: d.audio, start: t.ev.start, step: 'overview', status: 'scheduled' });
              log('save', `Teams KUDO: meeting created (${k.type}, ${k.speakers.join(', ')} to ${k.translations.join(', ')}, ${k.start})`); toastK('Meeting created'); draw(); } } }, 'SAVE'))));
    }
    const m = tmKudoMeeting(), url = m ? LINK.mobile(m) : '';
    return h('div', { class: 'tm-kudo' }, h('div', { class: 'tm-ktabs' }, h('b', null, 'KUDO'), ...['Overview', 'Users', 'Recordings & transcripts', 'My glossaries'].map((x, i) => h('span', { class: i ? '' : 'on', on: { click: () => { if (i) { log('click', `Teams KUDO: ${x}`); detour(`Teams KUDO: ${x}`); } } } }, x))),
      h('div', { class: 'tm-ov' }, h('div', null,
        h('div', { class: 'k-row' }, h('b', null, 'Meeting Details'), h('button', { class: 'k-link', type: 'button', on: { click: () => { const was = k.start; k.start = t.ev.start; if (k.m) k.m.time = `${k.start} - ${hourEnd(k.start)}`; log('click', `Teams KUDO: Sync meeting (${was} to ${k.start})`); if (was !== k.start) S.flags.synced = true; toastK('Meeting synced with Teams'); draw(); } } }, 'Sync meeting'), h('span', { class: 'pv-gap' }),
          h('button', { class: 'k-link', type: 'button', on: { click: () => { log('click', 'Teams KUDO: + Add bot'); if (['denied', 'gone'].includes(t.bot)) t.bot = k.status === 'live' ? 'lobby' : null; toastK('The bot is on its way to the meeting'); draw(); } } }, '+ Add bot')),
        h('h3', null, t.ev.title), h('small', { class: k.status === 'live' ? 'tm-live' : 'k-mini' }, k.status === 'live' ? 'LIVE' : 'Scheduled'),
        h('div', { class: 'k-kv' }, ...[['Description', k.desc || 'None'], ['Date', 'Today'], ['Time', `${k.start} - ${hourEnd(k.start)}`], ['Time zone', 'Europe/Brussels'], ['Languages', k.type === 'ai' ? k.translations.join(', ') : k.speakers.join(', ')]].map(([a, v]) => h('div', null, h('b', null, a), h('span', null, v))))),
      h('div', null, k.mobile ? h('div', null, h('b', null, 'Mobile Link'), h('small', { class: 'k-mini k-break' }, url), h('button', { class: 'k-link', type: 'button', on: { click: () => clipItem('mobile', url, 'Mobile Link (KUDO tab)') } }, 'Copy')) : null,
        h('div', { class: 'k-botbox' }, h('b', null, 'KUDO bot timeout'), h('p', { class: 'k-mini' }, 'The KUDO AI Translator bot will automatically disconnect if no participant is detected after 10 minutes. If the bot drops, simply click "Add bot" to reconnect and resume translation.')))));
  }
  // Teams Meeting options (the organizer's page for one meeting), from a walkthrough of the page: who bypasses the lobby,
  // who presents, attendees' mic and camera, recording, chat, reactions. The KUDO bot waits in the lobby whatever the
  // lobby setting (the organization's external-bot policy), so opening the lobby to everyone doesn't help it.
  const LEADERS = ['Sara Klein', 'Tomás Ruiz', 'Amira Haddad'];
  function tmOptsOk() { const o = S.tm.opts; return o.present === 'specific' && LEADERS.every((n) => o.presenters.includes(n)) && o.presenters.length === 3 && !o.mic && !o.cam; }
  function tmOptions() {
    const t = S.tm, d = t.odraft || (t.odraft = { ...t.opts, presenters: [...t.opts.presenters] });
    const yes = (k, label) => h('div', { class: 'tm-opt' }, h('span', null, label), h('label', { class: 'tm-sw' }, h('small', null, d[k] ? 'Yes' : 'No'), h('input', { type: 'checkbox', checked: d[k], 'aria-label': label, on: { change: (e) => { d[k] = e.target.checked; draw(); } } })));
    const sel = (k, label, opts) => h('div', { class: 'tm-opt' }, h('span', null, label), select(opts, d[k], (v) => { d[k] = v; draw(); }, 'sm'));
    return h('div', { class: 'tm-opts' }, h('h3', null, 'Meeting options'),
      sel('lobby', 'Who can bypass the lobby?', [['everyone', 'Everyone'], ['trusted', 'People in my organization, trusted organizations, and guests'], ['org-guests', 'People in my organization and guests'], ['org', 'People in my organization'], ['invited', 'People I invite'], ['me', 'Only me']]),
      yes('callers', 'Always let callers bypass the lobby'), yes('announce', 'Announce when callers join or leave'),
      sel('present', 'Who can present?', [['everyone', 'Everyone'], ['org-guests', 'People in my organization and guests'], ['specific', 'Specific people'], ['me', 'Only me']]),
      d.present === 'specific' ? h('div', { class: 'tm-opt' }, h('span', null, 'Choose presenters'), h('div', { class: 'tm-pick' }, LEADERS.map((n) => check(d.presenters.includes(n), n, (on) => { d.presenters = on ? [...d.presenters, n] : d.presenters.filter((x) => x !== n); })))) : null,
      yes('mic', 'Allow mic for attendees?'), yes('cam', 'Allow camera for attendees?'), yes('rec', 'Record automatically'),
      sel('chat', 'Allow meeting chat', ['Enabled', 'Disabled', 'In-meeting only']), yes('react', 'Allow reactions'),
      h('div', { class: 'k-row' }, h('button', { class: 'k-btn', type: 'button', on: { click: () => {
        t.opts = { ...d, presenters: [...d.presenters] };
        log('save', `Teams: Meeting options saved (lobby: ${d.lobby}, presenters: ${d.present === 'specific' ? d.presenters.join(', ') || 'none' : d.present}, attendee mic ${d.mic ? 'on' : 'off'}, camera ${d.cam ? 'on' : 'off'})`);
        toastK('Your meeting options have been saved'); draw(); } } }, 'Save')));
  }
  function teamsScreen() {
    const t = S.tm, ev = t.ev;
    if (t.view === 'live') {
      const k = t.kudo, live = k?.step === 'overview';
      if (t.panel === 'chat' && t.bot === 'in' && !S.flags.tmSawChat) { S.flags.tmSawChat = true; log('view', 'Teams: the bot posted the Mobile Link in the chat'); }
      const m = tmKudoMeeting(), url = m ? LINK.mobile(m) : '';
      const opts = ['Original audio', ...(k?.translations || []).map((l) => [l, CODE[l] || l])], capOpts = [['', 'Off'], ...(k?.translations || []).map((l) => [l, CODE[l] || l])];
      const kudoPanel = h('aside', { class: 'tm-side' }, h('b', null, 'KUDO'),
        !t.ok ? h('div', { class: 'tm-disc' }, h('p', null, 'The interpretation and closed captions for this meeting are powered by Artificial Intelligence and automatically generated. The service provider has not actively reviewed the content for accuracy and disclaims any liability for errors or omissions. By continuing, you agree to our Terms of use and Privacy Policy.'), h('button', { class: 'k-btn', type: 'button', on: { click: () => { t.ok = true; log('click', 'Teams KUDO panel: OK'); draw(); } } }, 'OK'))
          : t.bot !== 'in' ? h('p', { class: 'k-mini' }, 'Waiting for the KUDO AI Translator bot to join the meeting.')
            : h('div', { class: 'tm-panel' }, h('div', { class: 'tm-keep' }, 'Keep this window open to continue the live translation and captions. To use the chat, please use the main meetings app.'),
              h('div', { class: 'tm-caps' }, t.cap ? LINE[t.cap] || `(${t.cap} captions)` : h('small', { class: 'k-mini' }, 'Select your preferred listening language')),
              h('small', { class: 'k-mini' }, 'Captions are AI generated'),
              h('div', { class: 'k-row' }, h('label', null, h('small', null, 'Voice'), select(opts, t.voice, (v) => { t.voice = v; log('change', `Teams KUDO panel: Voice ${v}`); draw(); }, 'sm')), h('label', null, h('small', null, 'Captions'), select(capOpts, t.cap, (v) => { t.cap = v; log('change', `Teams KUDO panel: Captions ${v || 'Off'}`); draw(); }, 'sm')))));
      const chat = h('aside', { class: 'tm-side' }, h('b', null, 'Meeting chat'), h('small', { class: 'k-mini' }, `${ev.title}: the meeting started`),
        live ? h('small', { class: 'k-mini' }, 'KUDO was added to this meeting') : null,
        t.bot === 'in' ? h('div', { class: 'vm-msg' }, h('b', null, 'KUDO AI Translator bot'), h('p', null, 'This is the KUDO AI Translator bot, which provides secure real-time speech translation and captions in this meeting. To access the meeting in the language of your choice, scan the QR code on screen. You can also join in your language directly via this link: ', h('button', { class: 'k-link', type: 'button', on: { click: () => clipItem('mobile', url, 'Mobile Link (from the bot)') } }, url))) : null);
      const setPanel = (p) => { const was = t.panel; t.panel = t.panel === p ? null : p; if (was === 'kudo' && t.panel !== 'kudo' && t.bot === 'in' && t.ok) { log('view', 'Teams: KUDO panel closed, translation stopped'); toastK('KUDO closed: the translated audio and captions stopped'); } log('click', `Teams: ${p === 'kudo' ? 'KUDO' : 'Chat'}`); draw(); };
      return h('div', { class: 'vm live tm' }, h('div', { class: 'tm-bar' }, h('b', null, ev.title), h('span', { class: 'pv-gap' }),
          h('button', { type: 'button', class: t.panel === 'chat' ? 'on' : '', on: { click: () => setPanel('chat') } }, 'Chat'), ...['People', 'Raise', 'React', 'Apps'].map((x) => h('button', { type: 'button', on: { click: () => log('click', `Teams: ${x}`) } }, x)),
          live ? h('button', { type: 'button', class: t.panel === 'kudo' ? 'on' : '', on: { click: () => setPanel('kudo') } }, 'KUDO') : null,
          h('button', { type: 'button', on: { click: () => log('click', 'Teams: Camera') } }, 'Camera'), h('button', { type: 'button', on: { click: () => log('click', 'Teams: Mic') } }, 'Mic'),
          h('button', { type: 'button', class: 'end', on: { click: () => { log('click', 'Teams: Leave'); S.flags.tmLeft = true; t.view = 'cal'; t.panel = null; draw(); } } }, 'Leave')),
        t.bot === 'lobby' ? h('div', { class: 'vm-note' }, h('span', null, 'In the waiting room: KUDO AI Translator bot '), h('small', { class: 'tm-unv' }, 'Unverified'), h('span', { class: 'pv-gap' }),
          h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { t.bot = 'denied'; S.flags.tmDenied = true; log('click', 'Teams: Deny the bot'); draw(); } } }, 'Deny'),
          h('button', { class: 'k-btn', type: 'button', on: { click: () => { t.bot = 'in'; S.flags.tmAdmitted = true; log('click', 'Teams: Admit the bot'); toastK('KUDO AI Translator bot joined'); draw(); } } }, 'Admit')) : null,
        t.bot === 'denied' ? h('div', { class: 'vm-note bad' }, 'The KUDO AI Translator bot was denied. Use "+ Add bot" in the KUDO tab of the meeting to bring it back.') : null,
        h('div', { class: 'vm-stage' }, h('div', { class: 'vm-grid' }, h('div', { class: 'vm-tile' }, h('span', null, 'You (Organiser)')),
          t.bot === 'in' ? h('div', { class: 'vm-tile bot' }, h('div', { class: 'vm-qr', 'aria-hidden': 'true' }, ...Array.from({ length: 49 }, (_, i) => h('i', { class: (i * 5 + (i >> 3)) % 3 ? '' : 'on' }))), h('span', null, 'KUDO AI Translator bot')) : null),
        t.panel === 'chat' ? chat : t.panel === 'kudo' ? kudoPanel : null));
    }
    const store = t.store ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal tm-store' }, h('div', { class: 'k-modal-h' }, h('b', null, 'Add an app to this meeting'), h('button', { type: 'button', on: { click: () => { t.store = null; draw(); } } }, '×')),
      h('input', { class: 'k-in', placeholder: 'Search apps', value: t.store.q, on: { input: (e) => { t.store.q = e.target.value; }, change: (e) => { log('input', `Teams: app search "${e.target.value}"`); draw(); } } }),
      ...[['KUDO', 'KUDO Inc.', 'Add live translation to any Teams meeting.'], ['Team Polls', 'Poll Labs', 'Quick polls in your meetings.'], ['Whiteboard Plus', 'Draw Co.', 'A shared canvas for your meetings.']].filter(([n]) => !t.store.q || n.toLowerCase().includes(t.store.q.toLowerCase())).map(([n, by, d]) => h('div', { class: 'vm-item' }, h('div', null, h('b', null, n), h('small', { class: 'k-mini' }, `${by}. ${d}`)), h('span', { class: 'pv-gap' }),
        h('button', { class: 'k-btn soft', type: 'button', on: { click: () => { log('click', `Teams: Add ${n}`); t.store = null; if (n === 'KUDO') { t.signin = { region: 'us' }; } else detour(`Teams: added ${n}`); draw(); } } }, 'Add'))))) : null;
    const signin = t.signin ? h('div', { class: 'k-modal-bg' }, h('div', { class: 'k-modal tm-signin' }, h('div', { class: 'k-modal-h' }, h('b', null, 'KUDO'), h('button', { type: 'button', on: { click: () => { t.signin = null; draw(); } } }, '×')),
      h('h3', null, 'Log in'), h('small', null, 'Email'), h('div', { class: 'k-in fake' }, 'events@client-demo.com'), h('small', null, 'Password'), h('div', { class: 'k-in fake' }, '••••••••••  (filled in for you)'),
      h('small', null, 'Meeting data will be processed in:'), select(REGIONS, t.signin.region, (v) => { t.signin.region = v; log('change', `Teams KUDO: data region ${REGIONS.find((r) => r[0] === v)[1]}`); draw(); }),
      h('button', { class: 'k-link', type: 'button', on: { click: () => { log('click', 'Teams KUDO: Use meeting link instead'); detour('Use meeting link instead'); toastK('Use the client account here'); } } }, 'Use meeting link instead'),
      h('p', { class: 'k-mini' }, 'Users must have an active KUDO account to access this integration. Please contact our Support Team to create an account.'),
      h('div', { class: 'k-row end' }, h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { t.signin = null; draw(); } } }, 'Back'),
        h('button', { class: 'k-btn', type: 'button', on: { click: () => { t.region = t.signin.region; t.signin = null; t.added = true; t.kudo = { step: 'type', type: null }; t.etab = 'kudo'; log('save', `Teams: KUDO added, data in ${REGIONS.find((r) => r[0] === t.region)[1]}`); draw(); } } }, 'Save')))) : null;
    if (t.view === 'event') {
      const f = t.form;
      return h('div', { class: 'vm tm-light' }, h('div', { class: 'vm-top' }, h('b', null, 'Meeting'), h('span', { class: 'pv-gap' }),
          h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { t.store = { q: '' }; log('click', 'Teams: Apps'); draw(); } } }, 'Apps'),
          h('button', { class: 'k-btn ghost', type: 'button', on: { click: () => { ev.start = f.start; t.view = 'cal'; log('save', `Teams: meeting saved (${ev.start})`); toastK('Meeting updated'); draw(); } } }, 'Save and close'),
          h('button', { class: 'k-btn', type: 'button', on: { click: () => {
            ev.start = f.start; t.view = 'live'; t.panel = null; log('click', 'Teams: Join'); S.flags.tmJoined = true;
            const k = t.kudo; if (k?.step === 'overview') { k.status = 'live'; if (!t.bot) { t.bot = 'lobby'; log('view', 'Teams: the bot waits in the lobby'); } }
            draw(); } } }, 'Join')),
        h('div', { class: 'tm-etabs' }, h('span', { class: t.etab === 'details' ? 'on' : '', on: { click: () => { t.etab = 'details'; draw(); } } }, 'Details'), h('span', { class: t.etab === 'options' ? 'on' : '', on: { click: () => { t.etab = 'options'; t.odraft = { ...t.opts, presenters: [...t.opts.presenters] }; log('click', 'Teams: Meeting options'); draw(); } } }, 'Meeting options'), t.added ? h('span', { class: t.etab === 'kudo' ? 'on' : '', on: { click: () => { t.etab = 'kudo'; log('click', 'Teams: KUDO tab'); draw(); } } }, 'KUDO') : null),
        t.etab === 'options' ? tmOptions() : t.etab === 'kudo' && t.kudo ? tmKudoTab() : h('div', { class: 'vm-form' }, row('Title', h('div', { class: 'k-in fake' }, ev.title)),
          row('Start', h('div', { class: 'k-row' }, h('span', { class: 'k-mini' }, 'Today'), select(['09:00', '10:00', '11:00', '13:00', '14:00', '15:00'], f.start, (v) => { f.start = v; log('change', `Teams: start ${v}`); draw(); }, 'sm'), h('span', { class: 'k-mini' }, `to ${hourEnd(f.start)}`))),
          row('Attendees', h('div', null, 'All staff (412)')), row('Location', h('div', { class: 'k-mini' }, 'Teams meeting'))), store, signin);
    }
    return h('div', { class: 'vm tm-light' }, h('div', { class: 'vm-top' }, h('b', null, 'Calendar'), h('span', { class: 'k-mini' }, 'Client Events')),
      h('div', { class: 'vm-list' }, h('h3', null, 'Today'), h('div', { class: 'vm-item k-click', on: { click: () => { t.view = 'event'; t.form = { start: ev.start }; t.etab = 'details'; log('click', `Teams: open ${ev.title}`); draw(); } } }, h('div', null, h('b', null, ev.title), h('small', { class: 'k-mini' }, `Today ${ev.start} - ${hourEnd(ev.start)}, Teams meeting`)), h('span', { class: 'pv-gap' }), h('span', { class: 'k-mini' }, 'Open')),
        h('div', { class: 'vm-item' }, h('div', null, h('b', null, 'Team sync'), h('small', { class: 'k-mini' }, 'Today 16:00 - 16:30, Teams meeting')))));
  }
  const SCREENS = { gpage: gpageScreen, preview: previewScreen, rtmp: rtmpScreen, interpreters: interpretersScreen, broadcast: broadcastScreen, login: loginScreen, home: homeScreen, meetings: meetingsScreen, glossaries: glossariesScreen, usage: usageScreen, 'new-ai': () => formScreen('new'), 'new-hi': () => formScreen('new'), edit: () => formScreen('edit'), meeting: meetingScreen,
    users: () => usersScreen('all'), participants: () => usersScreen('participants'), operators: () => usersScreen('operators'), viewers: () => usersScreen('viewers'), audiomgrs: audioMgrsScreen, polls: pollsScreen, 'poll-new': pollNewScreen, poll: pollScreen, files: filesScreen, messages: messagesScreen, recordings: recordingsScreen, av: avScreen, features: featuresScreen, mglossaries: mGlossariesScreen, stats: statsScreen };
  function draw() {
    if (sc.apps?.includes('vmeet')) botTick();
    drawTabs(); const tw = root.querySelector('.sbx-tabs-wrap'); if (tw && !tw.contains(tabStrip)) tw.append(tabStrip);
    if (S.tab !== 'kudo') { root.querySelector('.sbx-url-t').textContent = S.tab === 'site' ? (S.site.mode === 'live' ? 'client-events.example.com/live' : 'editor.sitebuilder.example/client-events') : S.tab === 'vmeet' ? ({ zoom: S.vm.mode === 'live' ? 'app.zoom.us/wc/meeting' : 'zoom.us/meeting', meet: S.vm.mode === 'live' ? 'meet.google.com/kdu-wqzp-rtm' : 'calendar.google.com/calendar/u/0/r', webex: S.vm.mode === 'live' ? 'clientco.webex.com/meet' : 'clientco.webex.com/webappng/sites/clientco/meeting' })[sc.vm || 'zoom'] : S.tab === 'teams' ? (S.tm.view === 'live' ? 'teams.microsoft.com/v2/meeting' : 'teams.microsoft.com/v2/calendar') : S.tab === 'on24' ? (S.o24.preview ? 'event.on24.com/eventRegistration/console/EventConsoleApollo.jsp' : 'wcc.on24.com/webcast/html5console') : S.tab === 'tadmin' ? (S.ta.view === 'mpol' || S.ta.view === 'mpedit' ? 'admin.teams.microsoft.com/policies/meetings' : S.ta.view === 'app' ? 'admin.teams.microsoft.com/policies/manage-apps/kudo' : S.ta.view === 'manage' ? 'admin.teams.microsoft.com/policies/manage-apps' : 'admin.teams.microsoft.com/dashboard') : S.tab === 'rcevents' ? (S.rc.view === 'preview' ? 'events.ringcentral.com/events/sales-town-hall/stage' : 'events.ringcentral.com/dashboard/sales-town-hall/venue/stages') : 'studio.youtube.com/channel/livestreaming'; app.replaceChildren(S.tab === 'on24' ? o24Screen() : S.tab === 'tadmin' ? taScreen() : S.tab === 'rcevents' ? rcScreen() : S.tab === 'site' ? siteScreen() : S.tab === 'vmeet' ? vmScreen() : S.tab === 'teams' ? teamsScreen() : studioScreen()); return; }
    root.querySelector('.sbx-url-t').textContent = S.screen === 'preview' ? (S.pv.role === 'mobile' ? LINK.mobile(S.pv.m).replace('https://', '') : `${LINK[S.pv.role](S.pv.m).replace('https://', '')}/join`) : url();
    app.replaceChildren(SCREENS[S.screen]());
  }
  app.addEventListener('click', (e) => {
    if (S.picker && !e.target.closest('.k-pick-wrap')) { S.picker = null; draw(); }
    if (S.menu && !e.target.closest('.k-tabw, .k-newwrap, .k-rel')) { S.menu = null; draw(); }
  });
  if (sc.setup) { const own = sc.setup({ base: baseMeeting, TODAY }); S.own = own.list; S.mine = own.mine; S.screen = 'login'; }
  log('start', 'Sandbox opened');
  draw();
  if (S.call) { taskBox.hidden = true; root.querySelector('.sbx-browser').hidden = true; drawCall(); } else callBox.hidden = true;
  return root;
}


const fmtS = (s) => `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
/** The client call in the report: what was asked, what was missed and why it mattered, the solution and why. */
function callReport(b, c) {
  const asked = new Set(c.asked || []), opt = b.options.find((o) => o.id === c.choice), best = b.options.find((o) => o.ok);
  const missed = b.questions.filter((q) => q.key && !asked.has(q.id)), noise = b.questions.filter((q) => !q.key && asked.has(q.id));
  return h('section', { class: 'card sr-call' }, h('div', { class: 'sr-h' }, h('h2', null, 'The client call'), h('span', { class: 'sr-count' }, `Client confidence ${c.confidence}%`)),
    h('div', { class: 'grid g2' },
      h('div', null, h('ul', { class: 'sbx-checks' }, b.questions.filter((q) => q.key).map((q) => h('li', { class: asked.has(q.id) ? 'yes' : 'no' }, mark(asked.has(q.id)), h('div', null, q.q, asked.has(q.id) ? null : h('div', { class: 'muted small' }, q.why))))),
        noise.length ? h('div', { class: 'sbx-traps' }, h('b', null, 'Did not change the set-up'), h('ul', null, noise.map((q) => h('li', null, `${q.q} ${q.why}`)))) : null),
      h('div', null, h('div', { class: 'sr-sol' }, mark(opt?.ok), h('b', null, opt?.label || 'No solution chosen')), h('p', { class: 'muted small' }, opt?.why || ''),
        opt?.ok ? null : h('p', { class: 'small' }, h('b', null, 'Best fit: '), `${best.label}. ${best.why}`),
        missed.length ? null : h('p', { class: 'ok small' }, 'You asked every question that decides the set-up.'),
        (() => { const o = outOfOrder(b, c.asked || []); return o.n ? h('p', { class: 'small' }, h('b', null, `${o.n} question${o.n > 1 ? 's' : ''} out of order. `), `A confident call goes: ${[1, 2, 3, 4].map((k) => STAGE_NAME[k]).join(', then ')}.`) : (c.asked || []).length ? h('p', { class: 'ok small' }, 'Your questions came in a natural order: the client felt in good hands.') : null; })())));
}
export function report(sc, r, events, saved, onExit) {
  // The result, in the Academy's identity: the score in a ring with KUDOG's word, what made it, the client call,
  // what you achieved, then the expert's path and yours, folded.
  const pass = r.total >= 80;
  const ok = r.checks.filter((c) => c.ok).length, outNote = r.outcome >= 100 ? 'The meeting ended up in the right state' : `${ok} of ${r.checks.length} set-up items right`;
  const keyQs = sc.brief ? sc.brief.questions.filter((q) => q.key) : [], gotQs = keyQs.filter((q) => (r.call?.asked || []).includes(q.id)).length;
  const callNote = r.discovery >= 100 ? 'The right questions, in the right order' : `${gotQs} of ${keyQs.length} key questions asked`;
  const slices = r.discovery != null
    ? [['Outcome', 45, r.outcome, outNote], ['Client call', 20, r.discovery, callNote], ['Solution', 15, r.solution, r.solution ? 'The right fit' : 'Not the best fit'],
      ['Path', 10, r.path, `${r.detours} detour${r.detours === 1 ? '' : 's'}, ${r.traps.length} mistake${r.traps.length === 1 ? '' : 's'}, ${r.hints} hint${r.hints === 1 ? '' : 's'}`], ['Time', 10, r.time, `${fmtS(r.secs)}, full marks up to 7 min`]]
    : [['Outcome', 70, r.outcome, outNote], ['Path', 20, r.path, `${r.detours} detour${r.detours === 1 ? '' : 's'}, ${r.traps.length} mistake${r.traps.length === 1 ? '' : 's'}, ${r.hints} hint${r.hints === 1 ? '' : 's'}`], ['Time', 10, r.time, `${fmtS(r.secs)}, full marks up to 5 min`]];
  const tone = (v) => (v >= 80 ? 'good' : v >= 50 ? 'mid' : 'low');
  const C = 2 * Math.PI * 52, ring = svg(`<svg viewBox="0 0 120 120" class="sr-ring" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="#F1E6D8" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="${pass ? '#4E7A1C' : '#E8913F'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * r.total) / 100} ${C}" transform="rotate(-90 60 60)"/></svg>`);
  const weakest = [...slices].sort((x, y) => x[2] - y[2])[0];
  const say = pass ? (r.total >= 95 ? 'Flawless work. The client is in great hands with you!' : 'Passed! Solid work. Have a look at what you missed, then on to the next one.')
    : `Not yet, and that is fine. ${weakest[0]} is where the points went: let's look at it together below.`;
  const steps = events.filter((e) => !['start'].includes(e.type));
    return h('div', { class: 'page sbx-report srx' },
    h('section', { class: `card sr-hero ${pass ? 'is-pass' : 'is-low'}` },
      h('div', { class: 'sr-score' }, ring, h('div', { class: 'sr-fig' }, h('b', null, `${r.total}%`), h('span', null, pass ? 'Passed' : '80% to pass'))),
      h('div', { class: 'sr-t' },
        h('span', { class: 'sr-k' }, `Sandbox, scenario ${sc.num}`),
        h('h1', null, sc.title),
        h('p', { class: 'sr-rec' }, saved?.record ? 'This is your first attempt: this score is the one that counts.' : saved ? 'This run is practice: your first-attempt score stays the one that counts.' : ''),
        kudogNote(say),
        h('div', { class: 'sr-acts' }, h('a', { class: 'btn primary', href: `#module-${sc.module}` }, 'Back to the course'), h('button', { class: 'btn', type: 'button', on: { click: () => onExit?.(true) } }, 'Try again')))),
    h('section', { class: 'card sr-parts' }, h('h2', null, 'What made your score'),
      h('ul', null, slices.map(([k, w, v, note]) => h('li', { class: `t-${tone(v)}` },
        h('div', { class: 'sr-pk' }, h('b', null, k), h('span', null, `${w}% of the score`)),
        h('div', { class: 'sr-pb' }, h('i', { style: `width:${v}%` })),
        h('b', { class: 'sr-pv' }, `${v}%`),
        h('span', { class: 'sr-pn' }, note))))),
    r.call && sc.brief ? callReport(sc.brief, r.call) : null,
    h('section', { class: 'card sr-done' }, h('div', { class: 'sr-h' }, h('h2', null, 'What you achieved'), h('span', { class: 'sr-count' }, `${ok} of ${r.checks.length}`)),
      h('ul', { class: 'sbx-checks sr-checks' }, r.checks.map((c) => h('li', { class: c.ok ? 'yes' : 'no' }, mark(c.ok), h('span', null, c.label)))),
      r.traps.length ? h('div', { class: 'sbx-traps' }, h('b', null, 'Mistakes'), h('ul', null, r.traps.map((t) => h('li', null, t)))) : null),
    h('section', { class: 'sr-paths' },
      h('details', { class: 'card sr-fold' }, h('summary', null, h('b', null, 'The expert\'s path'), h('span', null, `About ${Math.round(sc.expertSeconds / 60)} minutes, ${sc.expert.length} steps. You took ${r.actions} actions.`)),
        h('ol', { class: 'sbx-expert' }, sc.expert.map((x) => h('li', null, x)))),
      h('details', { class: 'card sr-fold' }, h('summary', null, h('b', null, 'Your path, step by step'), h('span', null, 'Detours and mistakes are marked.')),
        h('ol', { class: 'sbx-path' }, steps.map((e) => h('li', { class: e.type }, h('span', { class: 'muted small' }, `${Math.floor(e.t / 60)}:${String(e.t % 60).padStart(2, '0')}`), h('span', null, e.what), e.type === 'detour' ? h('span', { class: 'chip amber' }, 'Detour') : e.type === 'trap' ? h('span', { class: 'chip coral' }, 'Mistake') : e.type === 'hint' ? h('span', { class: 'chip grey' }, 'Hint') : null))))));
}
