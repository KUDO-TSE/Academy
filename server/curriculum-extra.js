// Assessment content beyond single-answer questions. Written for KUDO from the same sources as curriculum.js.
// Types: multi = pick all that fit (wrong picks cancel right ones, so guessing does not pay);
// match = match each situation to the right answer; order = put the steps in the right order.

export const EXTRA_ITEMS = {
  foundations: [
    { t: 'multi', q: 'An AI meeting is live. Which of these are still true?', o: ['Translation languages can still be added', 'Speaker languages can be changed', 'A stopped meeting can be restarted', 'The Host can start or stop recording'], a: [0, 3], why: 'Translation languages can be updated live and the Host controls recording. Speaker languages are locked, and a stopped AI meeting cannot be restarted.' },
    { t: 'match', q: 'Match each person to the link they get.', pairs: [['A keynote speaker', 'Participant link'], ['A livestream viewer who never speaks', 'Viewer Only link'], ['An attendee in the room with a phone', 'Mobile Link and QR'], ['The web team embedding access on the event site', 'Widget embed code']], why: 'Participants speak; Viewer Only is browser only with no mic; the Mobile Link is for phones with no login; the Widget code goes on a web page.' },
    { t: 'order', q: 'Put the meeting lifecycle in order.', steps: ['Plan the scenario and delivery type', 'Create the meeting and set the languages', 'Rehearse with real speakers and devices', 'Run the event', 'Download the recordings on the day'], why: 'Plan first (speaker languages cannot change later), rehearse before the event, and download on the day because files go after 30 days.' },
    { q: 'A roundtable where everyone answers each other quickly. Which AI type?', o: ['Audio + Captions', 'Captions-Only', 'Human Interpretation only', 'Meet Now'], a: 1, why: 'Speed matters more than voice in a discussion: Captions-Only has lower latency.' },
  ],
  platform: [
    { t: 'multi', q: 'Which of these should be set before the event?', o: ['Automatic recording, ticked on the meeting form', 'A Host added from Users, Participants', 'The speaker languages', 'The Speedometer', 'The order in which attendees will speak'], a: [0, 1, 2], why: 'The Speedometer is a live coaching tool, not a setting.' },
    { t: 'order', q: 'Adding a translation language during a live meeting: put the steps in order.', steps: ['Open Edit meeting', 'Add the language and click Update', 'Restart the translation service', 'Tell attendees to refresh if they do not see it'], why: 'Add, restart the translation service (about 30 seconds), then attendees may need to refresh.' },
    { q: 'The client cannot see the recordings right after the meeting. What do you say?', o: ['They are lost', 'Wait 15 to 20 minutes and refresh the Content tab', 'The Host will receive them by email', 'Restart the meeting'], a: 1, why: 'Processing takes 15 to 20 minutes after the end.' },
    { q: 'The Speedometer needle is in the red. What does it mean?', o: ['The network is down', 'The speaker is going too fast for the AI', 'Recording has stopped', 'Too many attendees'], a: 1, why: 'Red means the AI is struggling to keep up with the pace: coach the speaker to slow down.' },
  ],
  ai: [
    { t: 'multi', q: 'Which of these improve AI translation quality?', o: ['A good microphone or headset', 'Speakers taking turns', 'Configuring more speaker languages than needed', 'A natural, steady pace', 'Switching language mid-sentence'], a: [0, 1, 3], why: 'Clean audio, turn-taking and a natural pace help. Extra languages slow detection; switching mid-sentence confuses it.' },
    { t: 'match', q: 'Match each client need to the right delivery.', pairs: [['Attendees want to hear a translated voice', 'Audio + Captions'], ['Fast back-and-forth where speed matters most', 'Captions-Only'], ['A legal hearing that needs professional interpreters', 'Human Interpretation']], why: 'Voice: Audio + Captions. Speed: Captions-Only. Professional interpreters: Human Interpretation.' },
    { q: 'Captions lag for a few seconds right after a speaker switches from English to Spanish. Why?', o: ['A fault: restart the meeting', 'Detection needs a few phrases of the new language', 'Spanish is not supported', 'The glossary is missing'], a: 1, why: 'Automatic Language Detection needs several seconds and a few phrases to settle.' },
  ],
  hi: [
    { t: 'multi', q: 'What should a client upload for their interpreters?', o: ['Slides', 'Speaker list', 'Agenda', 'Glossary', 'Their KUDO password', 'The attendee email list'], a: [0, 1, 2, 3], why: 'Preparation materials, drafts welcome. Never credentials.' },
    { t: 'match', q: 'Match each case to the right answer.', pairs: [['The bot on a Human Interpretation meeting', '15 minutes before'], ['The bot on an AI meeting', '1 minute before'], ['A 90-minute meeting', 'Two interpreters per language']], why: 'The bot joins 15 minutes early on HI meetings so interpreters can prepare, 1 minute on AI meetings. One interpreter works one hour at most.' },
    { q: 'What makes captions appear on the Mobile Link in a Human Interpretation meeting?', o: ['Nothing, they always appear', 'AI Assist & Transcripts is enabled', 'A glossary is applied', 'Captions-Only mode'], a: 1, why: 'In HI meetings captions only show when AI Assist & Transcripts is enabled.' },
  ],
  teams: [
    { t: 'multi', q: 'Which Teams setups does the KUDO app support?', o: ['A scheduled meeting on Teams desktop', 'A recurring scheduled meeting', 'Teams in a web browser', 'A town hall', 'The Teams mobile app'], a: [0, 1, 4], why: 'Scheduled meetings, including recurring, on desktop and mobile. Not browser Teams, town halls, webinars, channel meetings or breakout rooms.' },
    { t: 'order', q: 'Day one of an AI meeting in Teams: put it in order.', steps: ['The bot arrives about 1 minute before and waits in the lobby', 'The host opens People and admits the bot', 'Attendees open the KUDO tab', 'Attendees choose Captions, Voice or both'], why: 'The bot always waits in the lobby; once admitted, attendees use the KUDO tab.' },
    { t: 'match', q: 'Match each problem to the fix.', pairs: [['The bot left after waiting too long in the lobby', 'Add bot, then admit it again'], ['The Teams meeting moved to Thursday', 'Sync meeting'], ['An attendee hears nothing in the KUDO tab', 'Match the audio device in Teams and on the computer'], ['1,500 attendees expected', 'Share the Mobile Link for the overflow']], why: 'Each has a standard fix; the in-app limit is 1,000 attendees.' },
  ],
  zoom: [
    { t: 'multi', q: 'Which Zoom settings can stop the KUDO bot?', o: ['"Only authenticated users can join"', 'A waiting room where nobody admits it', 'End-to-end encryption', 'Gallery view', 'A recording request the host did not approve', 'Speaker view', 'Meeting chat turned off'], a: [0, 1, 2, 4], why: 'Authentication, the waiting room, end-to-end encryption and recording approval all block or silence the bot.' },
    { t: 'order', q: 'Linking a Zoom meeting to KUDO: put the steps in order.', steps: ['Create a standard, new, non-recurring Zoom meeting', 'Set encryption to Enhanced', 'Create the KUDO AI meeting with the same title, date and time', 'Turn on External meeting, choose Zoom and paste the full join link'], why: 'Zoom first, by the rules, then KUDO with the full link.' },
    { q: 'The bot was in the meeting and disconnected. What do you use?', o: ['Add bot', 'Restart bot service', 'A new Zoom meeting', 'Nothing'], a: 1, why: 'Add bot brings a missing bot; Restart bot service reconnects one that dropped.' },
  ],
  external: [
    { t: 'multi', q: 'Which Webex settings can keep the KUDO bot out?', o: ['Blocked email domains, or external users blocked', '"They can\'t join the meeting" for unlocked meetings', 'A locked meeting where no one can join', '"Require login before site access"', 'Virtual backgrounds', 'Screen sharing limited to the host', 'Meeting chat turned off'], a: [0, 1, 2, 3], why: 'All four keep guests out, and the bot joins as a guest. They belong to the client\'s Webex admin.' },
    { t: 'order', q: 'Linking a partner\'s Webex meeting to KUDO: put it in order.', steps: ['The partner schedules a standard Webex meeting, automatic lock off', 'Their admin allows guests and recording for that host', 'A KUDO meeting at the same time, External meeting on, Webex, the link only', 'On the day: let the bot in from the lobby, then paste the Mobile Link in the chat'], why: 'Same KUDO setup as Zoom. On Webex the admin opens the door, and the host shares the Mobile Link because the bot cannot post in the chat.' },
    { q: 'The bot dropped out of the Google Meet call halfway through. What brings it back?', o: ['Restart bot service, on the KUDO Overview', 'Restart the Google Meet call', 'A new KUDO meeting', 'Nothing: it rejoins by itself'], a: 0, why: 'The KUDO Overview has Add bot (missing) and Restart bot service (disconnected). On Webex, turn off the automatic lock so it can rejoin.' },
  ],
  onsite: [
    { t: 'order', q: 'Put the onsite audio chain in order.', steps: ['Mixing desk', 'USB audio interface', 'Dedicated laptop on wired internet', 'KUDO session, joined as a Participant'], why: 'The AV team owns this chain; one laptop per translated room.' },
    { t: 'multi', q: 'What should the attendee network have?', o: ['UDP allowed', 'No captive portal', 'A captive portal for registration', 'No per-device bandwidth limits', 'A dedicated 5 GHz network', 'A separate network for each language', 'Bluetooth turned on at the access points'], a: [0, 1, 3, 4], why: 'No captive portal, no per-device limits, UDP allowed, ideally a dedicated 5 GHz network.' },
    { q: 'What does the 60-second ritual before every onsite event check?', o: ['Scan the QR on a real phone, choose a language, confirm audio and captions', 'Restart the room laptop and the mixing desk', 'Count the access points in the hall', 'Send the Mobile Link to every attendee by email'], a: 0, why: 'One real phone, one real scan, audio and captions confirmed, before the doors open.' },
  ],
  meetnow: [
    { t: 'match', q: 'Match each situation to the Meet Now mode.', pairs: [['Two colleagues on a site visit, both with the app, both speaking', 'Two-Way'], ['Visitors who only want to listen, no app', 'One-Way'], ['A quick one-to-one in a noisy warehouse', 'Only Captions']], why: 'Two-Way is interactive, One-Way is passive by QR, Only Captions is text only.' },
    { q: 'What is the difference between Meet Now and the Mobile Link?', o: ['None', 'Meet Now is the app for small spontaneous conversations; the Mobile Link is a browser selector for large audiences', 'The Mobile Link needs the app', 'Meet Now needs a desktop'], a: 1, why: 'Different products for different situations.' },
  ],
  widget: [
    { t: 'order', q: 'The full Widget test before an event: put it in order.', steps: ['The AV operator sends the platform audio into KUDO', 'Confirm translation is running', 'Open the event page and check the language list loads', 'Check captions and audio play where expected'], why: 'Ingest first, then translation, then the page.' },
    { t: 'multi', q: 'Which are true about the Widget?', o: ['It is the Mobile Link selector embedded as an iFrame', 'It captures the platform audio automatically', 'The code changes for every session', 'Attendees should mute the player to hear only the translation', 'Viewers need a KUDO account to use it'], a: [0, 2, 3], why: 'There is no automatic capture: someone must ingest the audio.' },
  ],
  hybrid: [
    { t: 'match', q: 'Match each need to the right piece.', pairs: [['Send KUDO translations to the room\'s receivers', 'Venue Audio OUT'], ['Bring onsite booth interpreters into KUDO for remote attendees', 'Venue Audio IN'], ['Software that creates Dante devices on Windows', 'Dante Virtual Soundcard']], why: 'OUT goes to the venue (AI and HI), IN comes from the venue (HI only), DVS bridges Dante.' },
    { t: 'multi', q: 'What do you collect before handing a Hybrid request to Technical Support?', o: ['The conference system brand', 'Whether Dante is available', 'The AV contact', 'The event date and languages', 'The client\'s network passwords', 'The attendees\' phone models', 'The speakers\' slides'], a: [0, 1, 2, 3], why: 'Enough for Technical Support to plan the routing. Never credentials.' },
  ],
  rtmp: [
    { t: 'order', q: 'Streaming three languages to YouTube: put it in order.', steps: ['Create one YouTube Live destination per language', 'In KUDO, add one RTMP stream per language with its URL and key', 'Start the KUDO meeting', 'Start the RTMP broadcast'], why: 'One destination and key per language; meeting first, then broadcast.' },
    { t: 'multi', q: 'A stream will not start. What do you check?', o: ['The Stream URL and key', 'That the destination stream is active', 'That the language channel is available', 'That the broadcast was started in KUDO', 'The glossary', 'The attendees\' browsers', 'The meeting\'s caption font'], a: [0, 1, 2, 3], why: 'The four standard checks. The glossary has nothing to do with it.' },
  ],
  hls: [
    { t: 'match', q: 'Match each need to the right option.', pairs: [['Unlimited viewers on the client\'s page, delay is fine', 'Broadcasting (HLS) widget'], ['Push each language to YouTube', 'RTMP'], ['A normal-sized audience who register with name and email', 'Real Time Widget']], why: 'HLS for unlimited viewers with delay, RTMP for social platforms, Real Time Widget for normal capacity.' },
    { t: 'multi', q: 'Which limits apply to HLS?', o: ['Only on .com and .eu servers', 'No sign language on the HLS widget', 'Interpreters must publish within 15 minutes of the start', 'Viewers must install an app', 'Viewers hear the stream with under 1 second of delay'], a: [0, 1, 2], why: 'Viewers need no app; the other three are real limits.' },
  ],
  glossary: [
    { t: 'match', q: 'Match each term to the right glossary action.', pairs: [['The client\'s product name keeps being misheard', 'Recognize'], ['The CEO\'s name must stay as it is in every language', 'Do-not-translate'], ['An unannounced product must never appear', 'Block'], ['Legal wants an approved French translation of a term', 'Translate as']], why: 'Hearing: Recognize. Keep as is: Do-not-translate. Keep out: Block. Approved translation: Translate as.' },
    { t: 'multi', q: 'Which actions work in an Captions-Only meeting?', o: ['Recognize', 'Replace', 'Block', 'Do-not-translate', 'Translate as'], a: [0, 1, 2], why: 'Do-not-translate and Translate as need Audio + Captions.' },
  ],
  network: [
    { t: 'multi', q: 'What do you give the client IT team?', o: ['TCP 443', 'UDP 3478', 'The kudoway domain for their region', '*.tokbox.com and *.opentok.com', 'TCP 21', 'TCP 22', 'The KUDO admin password'], a: [0, 1, 2, 3], why: 'TCP 443 required, UDP 3478 recommended, regional kudoway domains plus tokbox and opentok.' },
    { q: 'What can a VPN do to a KUDO meeting?', o: ['Nothing', 'Cause a time zone mismatch that delays the bot, and hurt audio', 'Delete recordings', 'Double the languages'], a: 1, why: 'Check both platforms show the same time zone when a VPN is used.' },
  ],
  marketplace: [
    { t: 'match', q: 'Match each cancellation to the charge.', pairs: [['5 days before', 'No charge'], ['2 days before', '50%'], ['12 hours before', '100%']], why: 'More than 72 hours: free. 72 to 24 hours: 50%. Under 24 hours: 100%.' },
    { q: 'The client moved the meeting date after booking. Who do they tell?', o: ['Nobody, it updates itself', 'Language Services', 'The interpreter directly', 'The Host'], a: 1, why: 'Changes are not passed on to interpreters automatically.' },
  ],
  ringcentral: [
    { t: 'order', q: 'Setting up KUDO for a RingCentral event: put it in order.', steps: ['Schedule the KUDO meeting and set the languages', 'Copy the Meeting ID from the Mobile Link', 'Enable the KUDO app in RingCentral with that Meeting ID', 'The AV operator sends the event audio to KUDO', 'Test end to end'], why: 'Both parts must run together, then test.' },
    { q: 'Why clear the RingCentral captions option?', o: ['They are English only and KUDO has its own captions', 'They cost extra', 'They block audio', 'It is required by law'], a: 0, why: 'KUDO provides captions in its own tab.' },
  ],
};

// Decision walkthroughs: a realistic prompt, choices that matter, feedback after each choice. Quality 2 = best, 1 = acceptable, 0 = wrong.
export const WALKTHROUGHS = {
  // Each walkthrough follows the client of the course's Learn story through its five scenarios, one decision each.
  teams: {
    title: 'The all-hands on Teams',
    intro: 'Maya, internal events lead at a client (fictional), calls: "Our quarterly all-hands is in five weeks. It is a Teams meeting on everyone\'s calendar, about 400 colleagues, and our teams in Madrid, Lyon and Munich would follow better in their own language."',
    steps: [
      { text: 'The first call. One word worries you: "all-hands". What do you ask?', choices: [
        { t: 'Is it set up as a Teams meeting, or as a town hall, webinar or Live event?', q: 2, fb: 'Right. The KUDO app works in scheduled meetings, recurring ones included, not in town halls, webinars or Live events.' },
        { t: 'How many languages do you need?', q: 1, fb: 'Useful, but if it is a town hall the app will not work at all. The format comes first.' },
        { t: 'Great, KUDO works in Teams: add the app to the invitation.', q: 0, fb: 'Too fast. Check the format, and IT has not approved the app yet.' }] },
      { text: 'Two days later, Daniel, her Microsoft 365 administrator: "We keep Microsoft\'s default bot policy."', choices: [
        { t: 'Then the host admits the bot from the lobby before each meeting: whoever runs KUDO meetings must be able to admit people.', q: 2, fb: 'That is what the default means, said before the day.' },
        { t: 'Then the bot cannot join your meetings.', q: 0, fb: 'It can: it waits in the lobby until someone admits it.' },
        { t: 'You must switch to "Do not detect bots" for KUDO to work.', q: 1, fb: 'An option, not a requirement. The default works with the host admitting the bot.' }] },
      { text: 'Next week, Maya and her colleague Sam set it up. Maya says: "I will add KUDO to the meeting, and Sam runs it on the day."', choices: [
        { t: 'Let Sam add KUDO: only the person who adds it sees Sync, Cancel and End Meeting.', q: 2, fb: 'One owner per meeting: the person who runs it adds it.' },
        { t: 'Fine, anyone on the team can manage it afterwards.', q: 0, fb: 'Sync, Cancel and End Meeting are visible only to whoever added KUDO.' },
        { t: 'Both add KUDO to the same meeting, to be safe.', q: 0, fb: 'One meeting, one owner. Have the person who runs it add it.' }] },
      { text: 'The day. One minute before the start, Sam: "The KUDO bot is stuck in the lobby, even though our lobby is open to everyone."', choices: [
        { t: 'That is expected: open People, admit "KUDO AI Translator bot", and run a quick sound check.', q: 2, fb: 'Teams holds detected bots in the lobby even when it is open.' },
        { t: 'Recreate the meeting and add KUDO again.', q: 0, fb: 'Nothing is broken. Recreating it loses the set-up.' },
        { t: 'Wait: it comes in by itself once the meeting starts.', q: 0, fb: 'It will not. After 10 minutes in the lobby it leaves; then + Add Bot.' }] },
      { text: 'After the meeting, Maya: "The CEO wants the German recording on the intranet next month. We will grab it then."', choices: [
        { t: 'Download it today: the recordings are in KUDO, one per language, and deleted after 30 days.', q: 2, fb: 'Next month the file is gone.' },
        { t: 'Fine, it is in the Teams recording.', q: 0, fb: 'The translated recordings are in KUDO, not in Teams.' },
        { t: 'KUDO Support can send it next month.', q: 0, fb: 'After 30 days the files are deleted.' }] },
    ],
  },
  zoom: {
    title: 'The partner webinar on Zoom',
    intro: 'Lucas, partner marketing manager at a client (fictional): "We run a monthly partner webinar on Zoom, always from my Personal Meeting Room, with the same link every month. Our partners in Brazil and Japan struggle to follow in English."',
    steps: [
      { text: 'The first call. What do you tell Lucas first?', choices: [
        { t: 'KUDO works with Zoom, with three changes: a standard Meeting, a new meeting each time instead of the Personal Meeting Room, and not recurring.', q: 2, fb: 'The good news, then the three rules, before anything is built.' },
        { t: 'Fine: paste the webinar link into KUDO and the bot will join it.', q: 0, fb: 'A Zoom Webinar, the Personal Meeting Room and a recurring meeting all stop the bot.' },
        { t: 'Zoom does not work with KUDO: move to Teams.', q: 0, fb: 'It does, with a standard Meeting.' }] },
      { text: 'Two days later, Aiko, his Zoom admin: "We will not allow external participants to record across the account."', choices: [
        { t: 'The bot still works: on the day, the host approves its recording request by hand.', q: 2, fb: 'Auto-approval is a convenience, not a requirement.' },
        { t: 'Then KUDO cannot work on your Zoom.', q: 0, fb: 'It can. The host approves the request each time.' },
        { t: 'Turn on end-to-end encryption instead.', q: 0, fb: 'That stops the bot from capturing audio. Enhanced encryption is the right one.' }] },
      { text: 'Setting it up, Lucas: "I copied the meeting ID from Zoom into KUDO. Done?"', choices: [
        { t: 'Paste the full Zoom join link instead: it carries the passcode. And keep the same date and time as in Zoom.', q: 2, fb: 'A wrong link and mismatched schedules are the first reasons the bot does not join.' },
        { t: 'That is fine, KUDO finds the meeting.', q: 0, fb: 'The bot needs the full join link.' },
        { t: 'Also tick External meeting later, once it is created.', q: 1, fb: 'External meeting is set when creating, and locked after. And the link must be the full one.' }] },
      { text: 'The day. Two minutes in: "The bot is in our meeting, but nobody gets any translation."', choices: [
        { t: 'Has the host approved the bot\'s recording request?', q: 2, fb: 'Zoom treats the bot as a recorder: without approval it hears nothing.' },
        { t: 'Use Add bot.', q: 0, fb: 'Add bot is for a missing bot. This one is in.' },
        { t: 'Restart Bot Service.', q: 1, fb: 'The right tool if it disconnected, but a bot that is in and hears nothing usually lacks approval.' }] },
      { text: 'Five weeks later, Lucas: "Can you send me the Japanese recording?"', choices: [
        { t: 'After 30 days the files are deleted. Next time, download them on the day from KUDO.', q: 2, fb: 'Honest, and he will not lose the next one.' },
        { t: 'It is in your Zoom cloud recordings.', q: 0, fb: 'The translated recordings are in KUDO, not Zoom.' },
        { t: 'KUDO Support can restore it.', q: 0, fb: 'Deleted after 30 days.' }] },
    ],
  },
  onsite: {
    title: 'The annual conference, on attendees\' own phones',
    intro: 'Noor, conference producer at a client (fictional): "Our annual conference is in a convention center, about 800 people in the main hall and a breakout room. Speakers are on stage, the audience listens, and we do not want to hand out receivers."',
    steps: [
      { text: 'The first call. What do you raise first?', choices: [
        { t: 'The venue Wi-Fi: every listener streams audio at the same time, so the venue IT must plan it with us, starting now.', q: 2, fb: 'The network makes or breaks an onsite event.' },
        { t: 'Printing the QR codes for every seat.', q: 1, fb: 'Needed, but it is not what fails on the day.' },
        { t: 'Nothing special: the phones use the venue guest Wi-Fi.', q: 0, fb: '800 phones streaming at once need a planned network.' }] },
      { text: 'Two weeks later, Raj, the venue IT manager: "We have a 1 Gbps line, so we are fine."', choices: [
        { t: 'Internet speed is not the limit: listeners per access point is. 48 kbps per listener, 35 listeners or fewer per Wi-Fi 6 access point with OFDMA, a written channel plan, a test with the hall full.', q: 2, fb: 'Airtime per access point is the real constraint.' },
        { t: '1 Gbps is plenty: 800 × 48 kbps is only about 38 Mbps.', q: 0, fb: 'The arithmetic is right, but the access points are what saturate.' },
        { t: 'Ask them to double the line.', q: 0, fb: 'More internet speed does not fix airtime on the access points.' }] },
      { text: 'Setting up the rooms, the AV team asks how the audio gets to KUDO.', choices: [
        { t: 'A direct feed from the mixing desk into a USB audio interface, on a dedicated laptop on wired internet, joined as a Participant: one per room.', q: 2, fb: 'The standard chain, one session and one laptop per room.' },
        { t: 'A laptop near the stage speakers, with its built-in microphone.', q: 0, fb: 'Room sound through a laptop microphone gives poor translation.' },
        { t: 'The same chain, with the laptop on Wi-Fi so it can sit anywhere.', q: 1, fb: 'Close, but the laptop must be wired.' }] },
      { text: 'The day, before the doors open.', choices: [
        { t: 'In each room, scan the QR code on a real phone, pick a language, check audio and captions.', q: 2, fb: 'The 60-second test catches most day-of issues.' },
        { t: 'Trust yesterday\'s test.', q: 0, fb: 'Test every time.' },
        { t: 'Ask attendees to report problems at the help desk.', q: 0, fb: 'By then the audience has noticed.' }] },
      { text: 'After the conference, Noor: "The Spanish count in the report looks low compared to the hall."', choices: [
        { t: 'The report counts unique viewers per language on the Mobile Link: people reading the big-screen captions are not in it.', q: 2, fb: 'A big screen serves many people with no phone in hand.' },
        { t: 'The report must be wrong.', q: 0, fb: 'It counts what it says.' },
        { t: 'Add the Floor count to the Spanish count.', q: 0, fb: 'The Floor counts everyone who opened the selector: it is not a language.' }] },
    ],
  },
  external: {
    title: 'The analyst briefing on Google Meet, and the partner\'s Q&A on Webex',
    intro: 'Hannah, head of investor communications at a client (fictional): "We brief analysts on Google Meet every quarter. This time our bank partner hosts the CEO\'s Q&A on their Webex, and for that one we want real interpreters."',
    steps: [
      { text: 'The first call. Hannah: "Last time we used Zoom. Is it the same thing on Meet and Webex?"', choices: [
        { t: 'The same bot and the same KUDO setup. What changes is each platform\'s settings, and interpreters work on Webex but not on Meet.', q: 2, fb: 'Start from what she knows, then name what differs.' },
        { t: 'Completely different: each platform has its own KUDO product.', q: 0, fb: 'It is the same bot and the same External meeting setup.' },
        { t: 'Exactly the same, interpreters included.', q: 1, fb: 'Not on Google Meet: it takes AI Translation only.' }] },
      { text: 'The partner\'s Webex admin: "Recording is off for our hosts. The bot can join as a guest, isn\'t that enough?"', choices: [
        { t: 'The bot records the meeting to translate it: please allow recording for the host who runs the Q&A.', q: 2, fb: 'She can allow it for one host instead of the whole site.' },
        { t: 'Yes, the guest setting is enough.', q: 0, fb: 'Then the bot is in but captures nothing.' },
        { t: 'Send us an admin login and we will do it.', q: 0, fb: 'Never ask for a client\'s admin login.' }] },
      { text: 'Setting it up. The partner wants to use their host\'s Personal Room, "so the link never changes".', choices: [
        { t: 'Schedule a new meeting instead: Personal Rooms have fewer security options and can show guests a CAPTCHA.', q: 2, fb: 'A scheduled, standard, non-recurring meeting, as on Zoom.' },
        { t: 'Fine, a Personal Room works the same.', q: 0, fb: 'The bot can be stopped by a CAPTCHA or a room rule.' },
        { t: 'Fine, as long as it is recurring.', q: 0, fb: 'Recurring meetings are not supported either.' }] },
      { text: 'The day, Webex. An analyst asks in the chat where the translation link is. The bot posted nothing.', choices: [
        { t: 'The host pastes the Mobile Link from the KUDO Overview in the chat, and points to the QR code on the bot\'s video.', q: 2, fb: 'On Webex the bot cannot post in the chat.' },
        { t: 'Restart bot service until it posts the link.', q: 0, fb: 'It never posts in the Webex chat: nothing is broken.' },
        { t: 'Tell the analyst to switch on Webex captions.', q: 1, fb: 'Webex captions are not the KUDO translation.' }] },
      { text: 'Afterwards. Hannah: "The Webex recording only has English. Where are the other languages?"', choices: [
        { t: 'In KUDO: the client account that scheduled it, Content, one recording per language.', q: 2, fb: 'For Meet and Webex alike.' },
        { t: 'Ask the partner to export the Webex recording again.', q: 0, fb: 'The platform only has the original audio.' },
        { t: 'They were not recorded.', q: 0, fb: 'They are in KUDO when automatic recording was on.' }] },
    ],
  },
  hybrid: {
    title: 'The general assembly, in the room and online',
    intro: 'Clara, head of conferences at a client (fictional): "Our general assembly is in our plenary hall, with our Televic system and four booths. This year half the delegates join online, and they must speak too. Two interpreters will work from home."',
    steps: [
      { text: 'The first call. What is this, and what do you do?', choices: [
        { t: 'A hybrid meeting: a participant PC for the floor, the Audio Manager for the languages over Dante. I bring in Technical Support now.', q: 2, fb: 'Right scenario, right hand-over, early.' },
        { t: 'The Mobile Link on delegates\' phones.', q: 0, fb: 'Online delegates must speak and be heard in the hall: that is hybrid.' },
        { t: 'Send them the Help Center article and let their AV team do it the day before.', q: 0, fb: 'A first routing is a technical project with Technical Support.' }] },
      { text: 'A week later, Marc, the AV engineer: "Can the Audio Manager PC run on the venue Wi-Fi?"', choices: [
        { t: 'Wired Ethernet for Dante, and a second network card for the internet.', q: 2, fb: 'Dante needs a stable wired network and clock.' },
        { t: 'Wi-Fi is fine if the signal is strong.', q: 0, fb: 'Avoid Wi-Fi for Dante.' },
        { t: 'Use the same network card for both.', q: 1, fb: 'PC 2 has two network cards: one internet, one Dante.' }] },
      { text: 'Setting it up: which goes where?', choices: [
        { t: 'Venue Audio IN brings the four booths in the hall into KUDO; Venue Audio OUT sends the two remote interpreters to the hall.', q: 2, fb: 'IN for booths in the room (interpreters only), OUT for KUDO languages to the room.' },
        { t: 'Venue Audio OUT for everything.', q: 0, fb: 'The booths in the room come in through IN.' },
        { t: 'The floor PC carries the languages too.', q: 0, fb: 'PC 1 carries the floor only. The Audio Manager carries the languages.' }] },
      { text: 'The day, during a vote: "The French channel just dropped for the online delegates."', choices: [
        { t: 'The Audio Manager reopens Audio Manager, restarts Dante Virtual Soundcard and checks the subscriptions.', q: 2, fb: 'The documented steps for unstable routing.' },
        { t: 'Stop the meeting and start again.', q: 0, fb: 'That stops every language for everyone.' },
        { t: 'Ask the French interpreters to speak louder.', q: 0, fb: 'It is a routing problem.' }] },
      { text: 'After the assembly, Clara: "Next year, can our AV team do it without you?"', choices: [
        { t: 'Yes: the same computers and routing, the readiness list, and a test in the hall. We stay one call away.', q: 2, fb: 'The first routing is the project; the next ones are a checklist.' },
        { t: 'No, KUDO must always set it up.', q: 0, fb: 'Once routed and tested, the client\'s AV team runs it.' },
        { t: 'Yes, and no test is needed next time.', q: 0, fb: 'Always test every channel in the hall.' }] },
    ],
  },
  ai: {
    title: 'The product launch keynote, in AI Translation',
    intro: 'Sofia, events director at a client (fictional): "Our launch is a keynote, one speaker after another. Our CEO speaks English, our Madrid lead Spanish, and people should hear it in French, German and Portuguese. At the end, a panel where everyone talks at once."',
    steps: [
      { text: 'The first call. "Can the AI handle the panel if everyone speaks at once?"', choices: [
        { t: 'Overlapping speech lowers quality: panelists take turns, and switch language between sentences, never in the middle.', q: 2, fb: 'Honest, with a plan for her moderator.' },
        { t: 'Yes, it handles any number of people at once.', q: 0, fb: 'Overlapping speech is a main cause of poor quality.' },
        { t: 'No, AI cannot do panels.', q: 0, fb: 'It can, with turns. Captions-Only also suits fast discussions.' }] },
      { text: 'A week later, Pablo, product marketing: "Our product name keeps coming out translated in French."', choices: [
        { t: 'Do-not-translate, and Recognize too if it is misheard.', q: 2, fb: 'Do-not-translate keeps the name; Recognize helps the AI hear it.' },
        { t: 'Block.', q: 0, fb: 'Block removes it from the output.' },
        { t: 'Replace.', q: 1, fb: 'Replace corrects a spelling; it does not stop a translation.' }] },
      { text: 'Setting it up, three weeks before: "Automatic Language Detection is not there. We forgot to tick it."', choices: [
        { t: 'It can only be enabled when scheduling: create a new session with detection on.', q: 2, fb: 'Three weeks before, a quick fix.' },
        { t: 'Turn it on in the live meeting.', q: 0, fb: 'It cannot be switched on later.' },
        { t: 'Leave it, the AI guesses the language.', q: 0, fb: 'Without detection, the speaking language is whatever is selected.' }] },
      { text: 'The day, 30 minutes in: "Our Italian partners just arrived. Can we add Italian now?"', choices: [
        { t: 'Yes: Edit Meeting, add Italian to the translation languages, Update, then restart the translation service.', q: 2, fb: 'Translation languages can change live; speaker languages cannot.' },
        { t: 'No, nothing changes once live.', q: 0, fb: 'Translation languages can be added live.' },
        { t: 'Add Italian as a speaker language.', q: 0, fb: 'Speaker languages are locked once the meeting begins.' }] },
      { text: 'After the launch, Pablo: "How do we make next quarter\'s glossary better?"', choices: [
        { t: 'Start from this meeting\'s transcripts: they show which words were misheard or mistranslated.', q: 2, fb: 'The best source for the next glossary update.' },
        { t: 'Generate 1,000 terms with AI and add them all.', q: 1, fb: 'AI suggestions help, but start with what actually went wrong.' },
        { t: 'Nothing: the AI learns by itself.', q: 0, fb: 'The glossary is how you teach it.' }] },
    ],
  },
};

// Explain it: record or write an explanation for a client. Key points are shown after submitting, for self-review.
// Explain it: the concept, not the clicks. Can a client who hears it understand the idea and feel confident, rather than
// more confused? The sandbox already checks that the trainee can do it; this checks they can explain it. Each answer is
// read for the key ideas (points, with keywords kw at the same index) and for how easy it is to follow.
export const EXPLAIN = {
  foundations: { prompt: 'Sarah, chief of staff at a client, asks: "Interpreters or AI, what is the difference for my quarterly review?" It has presentations by country managers, then an open discussion. Explain the idea so she can decide.',
    points: ['Two ways to deliver languages: professional interpreters on language channels, or AI translation', 'Audio + Captions gives a translated voice, suited to one speaker addressing many', 'Captions-Only is faster, suited to a lively discussion', 'The choice is made when the meeting is created, with the speaker languages', 'A rehearsal shows her what attendees will experience'],
    kw: [['interpret', 'channel', 'human', 'ai translation'], ['audio + captions', 'audio and captions', 'speech and captions', 'speech & captions', 'voice', 'one speaker', 'presentation'], ['captions-only', 'captions only', 'discussion', 'faster', 'latency', 'back and forth'], ['speaker language', 'when the meeting is created', 'set up front', 'in advance', 'before'], ['rehears', 'test', 'try it']] },
  platform: { prompt: 'Jonas will host Sarah\'s quarterly review on the KUDO platform. He asks: "What does KUDO actually do in my meeting, and what is my job as Host?" Explain the idea, not the clicks.',
    points: ['KUDO is the meeting itself: speakers, languages and listeners in one place', 'Each person joins with a role; the Host runs the meeting', 'Translation can only be as good as the audio that reaches KUDO', 'If translation quality drops, restarting the translation service is the first fix', 'End Meeting closes it for good and drops everyone, so it is the very last action'],
    kw: [['meeting itself', 'one place', 'platform', 'everyone joins'], ['role', 'host', 'runs the meeting', 'in charge'], ['audio', 'microphone', 'mic', 'source', 'sound'], ['restart', 'translation service'], ['end meeting', 'for good', 'final', 'last', 'cannot rejoin', 'closed']] },
  ai: { prompt: 'Sofia, events director, asks: "How good will AI translation be for my keynote and the panel after it?" Explain what the quality depends on, so she knows what to expect.',
    points: ['AI translation follows the speaker with a short delay: that is normal', 'Quality depends first on the audio: good microphones, one speaker at a time', 'The AI must know each speaker language in advance', 'A glossary teaches it names and terms', 'For a fast panel, captions keep up better'],
    kw: [['delay', 'few seconds', 'normal', 'expected', 'behind'], ['microphone', 'mic', 'headset', 'one at a time', 'one speaker', 'overlap', 'audio'], ['speaker language', 'in advance', 'detection', 'detect', 'beforehand'], ['glossary', 'terms', 'names', 'acronym'], ['captions-only', 'captions only', 'captions', 'panel', 'fast']] },
  hi: { prompt: 'Elena, head of a federation secretariat, asks: "How do interpreters work in our online council, and what do you need from us?" Explain the idea.',
    points: ['Professional interpreters, booked through KUDO, each language on its own channel', 'The sooner she books, the better; rarer languages need more notice', 'Past an hour, two interpreters per language take turns', 'Interpreters prepare from her documents: materials make the difference', 'Changes go to the Project Manager at once: late changes and cancellations cost'],
    kw: [['professional', 'interpreter', 'channel', 'booked', 'book'], ['sooner', 'early', 'in advance', 'rare', 'notice'], ['two interpreters', 'two per language', 'take turns', 'an hour', 'one hour'], ['document', 'material', 'slides', 'agenda', 'prepare'], ['project manager', 'language services', 'change', 'cancel', '72']] },
  teams: { prompt: 'Maya, internal events lead, asks: "How can 400 colleagues follow my all-hands in their language without leaving Teams?" Explain the idea and what it asks of her team.',
    points: ['Attendees stay in Teams and choose voice, captions or both in the KUDO panel', 'KUDO joins as a bot, added by the person who runs the meeting', 'Her IT approves the app and the bot policy, which takes time: start early', 'On the day, someone admits the bot from the lobby', 'For town halls and webinars, the Mobile Link, with Technical Support'],
    kw: [['stay in teams', 'panel', 'voice', 'captions', 'without leaving'], ['bot', 'person who runs', 'organizer', 'owner', 'adds kudo'], ['approve', 'approval', 'it team', 'your it', 'admin', 'start early', 'takes time'], ['lobby', 'admit', 'let it in'], ['town hall', 'mobile link', 'technical support', 'large']] },
  zoom: { prompt: 'Lucas asks: "Why can\'t KUDO just join my usual Zoom room for the partner webinar?" Explain the idea.',
    points: ['KUDO joins Zoom as a bot that listens and translates', 'It needs a standard, new, non-recurring meeting, not a Personal Meeting Room', 'Encryption must be Enhanced, not end-to-end', 'The host lets the bot in and approves its recording request', 'Partners listen through the Mobile Link: no app, no Zoom account'],
    kw: [['bot', 'listens', 'joins'], ['standard', 'new meeting', 'recurring', 'personal meeting room', 'personal room'], ['encryption', 'end-to-end', 'end to end', 'enhanced'], ['approve', 'admit', 'recording', 'let it in'], ['mobile link', 'no app', 'no zoom account', 'phone', 'browser']] },
  external: { prompt: 'Hannah asks: "Our briefings run on Google Meet, and one on a partner\'s Webex. How does KUDO get into a meeting on someone else\'s platform?" Explain the idea.',
    points: ['A KUDO bot joins the meeting as a guest and brings the audio to KUDO', 'The KUDO meeting is linked to it: same date and start time, the platform and the meeting link', 'Attendees follow with the QR code on the bot\'s video or the Mobile Link (the bot posts it on Meet; the host pastes it on Webex)', 'The host has to let the bot in; the platform\'s guest settings decide it', 'On the same computer, mute the meeting tab, or use a second device'],
    kw: [['bot', 'guest', 'joins', 'external meeting'], ['same time', 'same date', 'linked', 'link', 'start time'], ['qr', 'mobile link', 'phone'], ['admit', 'approve', 'let the bot in', 'lobby', 'guest settings'], ['mute', 'second device', 'tab', 'two voices']] },
  onsite: { prompt: 'Raj, the venue IT manager, asks: "Why would 800 phones listening to audio stress my Wi-Fi?" Explain the idea.',
    points: ['Every listener streams audio at the same time', 'About 48 kbps per listener', 'The limit is listeners per access point, not internet speed', 'UDP allowed, no captive portal, no per-device limits', 'A channel plan and a test with the hall full'],
    kw: [['same time', 'every listener', 'each listener', 'all at once', 'stream'], ['48', 'kilobit', 'kbps'], ['access point', 'airtime', 'not internet speed', 'not bandwidth'], ['udp', 'captive portal', 'per-device', 'per device'], ['channel plan', 'test', 'hall full', 'full room']] },
  meetnow: { prompt: 'Tomás asks: "Is Meet Now the right tool for my inspectors\' site visits?" Explain what it is for, and what it is not for.',
    points: ['Meet Now is for small, spontaneous conversations', 'For large audiences, the Mobile Link fits instead', 'Three modes, depending on who speaks and who listens', 'Languages are set before starting and cannot change after', 'No documented recording: when a record is needed, a scheduled meeting'],
    kw: [['small', 'spontaneous', 'on the spot', 'instant', 'site'], ['mobile link', 'large audience', 'large'], ['two-way', 'two way', 'one-way', 'one way', 'captions', 'mode'], ['cannot change', "can't change", 'before starting', 'before you start', 'set first'], ['record', 'scheduled meeting', 'no recording']] },
  widget: { prompt: 'Leila asks: "Why do my studio and my web team both need to be there on the day of my translated livestream?" Explain the idea.',
    points: ['The Widget only gives attendees access to the languages', 'The languages come from the program audio, which the studio sends into KUDO', 'The web team places a new code for each session', 'Both meet in one joint test before the event', 'When something does not fit, Technical Support comes in'],
    kw: [['language access', 'only gives', 'only delivers', 'selector', 'choose their language'], ['studio', 'program audio', 'sends the audio', 'audio into kudo', 'obs'], ['web team', 'code', 'embed', 'each session', 'new code'], ['test', 'rehearsal', 'together', 'joint'], ['technical support', 'support']] },
  hybrid: { prompt: 'Clara asks: "How can my hall and my online delegates follow the same assembly?" Explain the idea, then how you hand the request over.',
    points: ['KUDO and the venue sound system are bridged, so both sides follow the same assembly', 'The floor reaches online delegates through KUDO, and the languages reach the room', 'Venue Audio IN (Human Interpretation only) and OUT link the two systems', 'The venue\'s AV engineer runs the connection, over Dante', 'Technical Support prepares it: hand over early with the system, the AV contact and the date'],
    kw: [['bridge', 'connect', 'sound system', 'conference system', 'both sides'], ['floor', 'online delegates', 'room', 'hall', 'remote'], ['venue audio in', 'audio in', 'audio out', 'venue audio out', 'human interpretation'], ['dante', 'av engineer', 'av team', 'audio engineer'], ['technical support', 'hand over', 'early', 'av contact', 'date']] },
  rtmp: { prompt: 'Grace asks: "How can my YouTube audience choose their language for the town hall?" Explain the idea.',
    points: ['Each language becomes its own YouTube stream', 'So each language needs its own destination and stream key', 'It needs a Large Meeting with RTMP enabled', 'The meeting starts first, then the broadcast', 'Viewers are 10 to 25 seconds behind: normal for streaming'],
    kw: [['own stream', 'each language', 'one stream per', 'separate stream', 'per language'], ['stream key', 'key', 'destination', 'channel'], ['large meeting', 'rtmp enabled', 'enabled'], ['meeting first', 'start the meeting', 'then the broadcast', 'then stream'], ['delay', 'seconds', 'behind', 'latency']] },
  hls: { prompt: 'Mia asks: "Why HLS for my launch on our own page, and what do I give up?" Explain the idea.',
    points: ['HLS plays on her own page for an unlimited audience', 'It runs 15 to 20 seconds behind live', 'It needs a Large Meeting with HLS enabled', 'Limits: servers, sign language, interpreters within 15 minutes'],
    kw: [['unlimited', 'own page', 'web page', 'webpage', 'any number'], ['15', '20 seconds', 'delay', 'behind'], ['large meeting', 'enabled'], ['sign language', 'server', '15 minutes', 'limit']] },
  glossary: { prompt: 'Pablo asks: "Why do I need a glossary if the AI already translates?" Explain the idea.',
    points: ['A glossary tells the AI how to treat specific words', 'Each term gets an action: recognize it, keep it untranslated, translate it a set way, or block it', 'At minimum: company, product and presenter names', 'It is applied to the meeting before it starts', 'Live changes pause captions, and are not possible in Teams'],
    kw: [['specific words', 'terms', 'how to treat', 'teach'], ['recognize', 'do-not-translate', 'do not translate', 'translate as', 'block', 'action'], ['company name', 'product name', 'presenter', 'names'], ['before the meeting', 'before it starts', 'apply', 'applied'], ['pause', 'live change', 'teams']] },
};

export const RUBRIC = [
  { key: 'accurate', label: 'The right idea', hint: 'Nothing wrong or misleading' },
  { key: 'complete', label: 'The key ideas come through', hint: 'What it is, why it fits, what it means for the client' },
  { key: 'clear', label: 'Leaves the client clear and confident', hint: 'Plain words, the idea before the details, no click paths, no hedging' },
  { key: 'handover', label: 'Knows when to hand over', hint: 'Says who to involve, and when' },
];

// End-of-programme survey, adapted from Coursecheck's end-of-course and follow-up templates.
export const SURVEY = [
  { key: 'readiness', type: 'scale5', q: 'How ready do you feel to handle KUDO scenarios with clients now?' },
  { key: 'understand', type: 'scale5', q: 'How well do you understand the scenarios your role covers?' },
  { key: 'confident', type: 'scale5', q: 'How confident are you applying them with a client?' },
  { key: 'applied', type: 'choice', q: 'Have you used what you learned with a client yet?', o: ['Yes, several times', 'Yes, once', 'Not yet, but I will in the next month', 'Not yet, no opportunity'] },
  { key: 'impact', type: 'scale5', q: 'How much has the program improved how you work with clients?' },
  { key: 'jack', type: 'scale5', q: 'How useful were your KUDO Trainer sessions?' },
  { key: 'barrier', type: 'text', q: 'What gets in the way of applying what you learned?' },
  { key: 'nps', type: 'nps', q: 'How likely are you to recommend the Academy to a colleague? (0 to 10)' },
  { key: 'worked', type: 'text', q: 'What worked best for you?' },
  { key: 'improve', type: 'text', q: 'What should we improve?' },
];

// Practice tasks the system reviews on its own. One per module; the trainee writes it (email, runsheet, briefing),
// records it, or describes step by step what they did in a test account. Reviewed like explain-it: key points by
// meaning plus keyword cues, clarity and hand-over. A pass signs the practice off automatically; the KUDO Trainer only spot-checks.
// type: write | speak | steps. kw: keyword cues per point (any one counts).
// Practice task: a speaking task, or a quick recall. A quick recall names a stage of the client's journey; the question
// stays hidden until the trainee reveals it, which starts the timer (secs). Keywords are enough: what matters is scored,
// not the writing.
export const PRACTICE = {
  foundations: { type: 'speak', prompt: 'A colleague asks which AI type to offer for a board town hall, and which for a roundtable. Explain your choice and why, in under two minutes.',
    points: ['Town hall: Audio + Captions', 'One speaker to many listeners, a translated voice', 'Roundtable: Captions-Only', 'Lower latency matters in a discussion', 'Speaker languages are set before the meeting'],
    kw: [['audio + captions', 'audio and captions', 'speech and captions', 'speech & captions', 'speech and caption'], ['one speaker', 'many listeners', 'voice', 'keynote'], ['captions-only', 'captions only', 'caption only'], ['latency', 'faster', 'speed', 'back and forth', 'quick'], ['speaker language', 'before the meeting', 'cannot change', "can't change", 'locked']] },
  platform: { type: 'recall', stage: 'On the day', secs: 90, prompt: 'Your client hosts their first KUDO meeting tomorrow. What matters to know, from creating it to the recording?',
    points: ['Created the meeting and added the Host', 'Switched on Automatic Recording', 'Added the language with Edit meeting, then Update', 'Restarted the translation service', 'Found the recording in the Content tab'],
    kw: [['host', 'participant', 'add participant'], ['automatic recording', 'auto record', 'auto-record', 'automatically record', 'recording and transcript'], ['edit meeting', 'translation settings', 'added a language', 'add a language', 'added the language', 'update'], ['restart', 'translation service'], ['content tab', 'recordings & transcripts', 'recordings and transcripts', 'recording', 'download']] },
  ai: { type: 'recall', stage: 'Before the event: the speakers', secs: 90, prompt: 'A client\'s speakers present with AI translation next week. What matters for them to know?',
    points: ['Use a good microphone or headset', 'Speak at a natural, steady pace', 'One speaker at a time, no overlapping', 'Pause before switching language, never mid-sentence', 'Rehearse with the real setup'],
    kw: [['microphone', 'mic', 'headset'], ['pace', 'slow', 'steady', 'natural', 'speed'], ['one at a time', 'take turns', 'overlap', 'interrupt'], ['switch', 'pause', 'mid-sentence', 'language change'], ['rehears', 'test', 'dry run']] },
  hi: { type: 'recall', stage: 'Just after the booking', secs: 90, prompt: 'A client has just booked interpreters. What matters for them to know now?',
    points: ['Upload materials under Users, Interpreters (not Documents)', 'Slides, agenda, speaker list, glossary', 'Interpreters join at least 15 minutes early; the Host joins early too', 'Changes to date, time or languages go to Language Services', 'Cancellation charges apply within 72 hours'],
    kw: [['users', 'interpreters tab', 'interpreter tab', 'preparation material'], ['slides', 'agenda', 'speaker', 'glossary'], ['15 minutes', 'fifteen minutes', 'early', 'sound check'], ['language services', 'any change', 'changes'], ['72', 'cancel']] },
  teams: { type: 'recall', stage: 'Before the first event: the client\'s IT', secs: 90, prompt: 'A client plans its first KUDO event in Teams. What matters for their IT manager to know?',
    points: ['Approve the KUDO app in the Teams admin center', 'Allow hosts to use third-party apps', 'Review the external-bot policy (the bot waits in the lobby)', 'Start now: approval can take 24 hours or more', 'The Mobile Link as a fallback'],
    kw: KW_TEAMS() },
  zoom: { type: 'recall', stage: 'Setting it up', secs: 90, prompt: 'A client wants KUDO in their Zoom meeting. What matters when it is set up and when the bot arrives?',
    points: ['A standard, new, non-recurring Zoom meeting', 'Encryption set to Enhanced, not end-to-end', 'KUDO meeting with the same title and time, full invite link pasted', 'Automatic Language Detection and Auto-Record on', 'Admitted the bot and approved the recording request'],
    kw: [['standard meeting', 'new meeting', 'not a webinar', 'recurring', 'meeting id'], ['encryption', 'enhanced', 'end-to-end', 'end to end'], ['same title', 'same time', 'invite link', 'pasted', 'full link'], ['language detection', 'auto-record', 'auto record', 'automatic recording'], ['admit', 'approve', 'recording request', 'waiting room']] },
  external: { type: 'recall', stage: 'On the day: the attendees', secs: 90, prompt: 'Attendees will follow a Google Meet call with KUDO AI translation. What matters for them to know?',
    points: ['The KUDO bot joins the call: the host admits it', 'Scan the QR code on the bot\'s video, or open the Mobile Link it posts in the chat', 'Choose your language', 'No login or app needed', 'Use a second device, or mute the Meet tab'],
    kw: [['bot', 'admit', 'host'], ['qr', 'mobile link', 'chat', 'scan'], ['choose', 'select', 'pick', 'language'], ['no login', 'no app', 'no account', 'nothing to install'], ['second device', 'phone', 'mute', 'tab', 'two voices']] },
  onsite: { type: 'recall', stage: 'Before the event: the venue network', secs: 90, prompt: '600 listeners will follow KUDO on their phones at a venue. What matters for its network provider to know?',
    points: ['Every listener streams audio at the same time', 'About 48 kbps per listener (roughly 29 Mbps for 600)', 'The limit is listeners per access point, not internet speed', 'UDP allowed, no captive portal, no per-device limits', 'A channel plan and a coverage test in the seats'],
    kw: [['same time', 'simultaneous', 'every listener', 'each listener', 'all at once'], ['48', 'kbps', 'kilobit', '29'], ['access point', 'airtime', 'per access point'], ['udp', 'captive portal', 'per-device', 'per device'], ['channel plan', 'test', 'seats', 'coverage']] },
  meetnow: { type: 'speak', prompt: 'Explain to a field colleague how to start a Meet Now conversation with a visitor who only speaks Spanish.',
    points: ['Open KUDO Live and sign in', 'Set speaker and translation languages before tapping Start', 'Share the QR code', 'Pick the mode: Two-Way, One-Way or Only Captions', 'Headset, one at a time, stable connection'],
    kw: [['kudo live', 'the app', 'sign in'], ['before', 'start', 'cannot change', "can't change"], ['qr', 'share'], ['two-way', 'two way', 'one-way', 'one way', 'captions'], ['headset', 'one at a time', 'connection', 'wifi', 'wi-fi']] },
  widget: { type: 'recall', stage: 'Planning the day', secs: 90, prompt: 'A client runs a webinar on its own event platform with the KUDO Widget. What matters for the AV operator and the web team?',
    points: ['AV operator captures the platform audio (OBS or VB-Cable) and joins KUDO as a Participant', 'Web team embeds the new Widget code for this session', 'Widget placed beside the player', 'One joint test with everyone live', 'Attendees mute the player to hear only the translation'],
    kw: [['obs', 'vb-cable', 'vb cable', 'capture', 'ingest'], ['embed', 'widget code', 'new code', 'iframe'], ['beside', 'next to', 'below', 'player'], ['test', 'rehearsal', 'together'], ['mute']] },
  hybrid: { type: 'recall', stage: 'Handing over', secs: 90, prompt: 'A client with a Televic conference system wants remote attendees to hear its onsite interpreters. What matters to pass on to Technical Support?',
    points: ['The conference system (Televic) and whether Dante is available', 'The AV contact at the venue', 'The date and the languages', 'Venue Audio IN for the booths (Human Interpretation) and OUT to the room', 'Why it needs to start early'],
    kw: [['televic', 'conference system', 'dante'], ['av contact', 'av engineer', 'technician', 'contact'], ['date', 'languages', 'language'], ['audio in', 'audio out', 'booth', 'human interpretation'], ['early', 'lead time', 'in advance', 'test', 'asap']] },
  rtmp: { type: 'recall', stage: 'Planning the stream', secs: 90, prompt: 'A client streams to YouTube in English, French and Spanish. What matters for them to know?',
    points: ['Large Meeting, with RTMP enabled on the account', 'One YouTube destination and stream key per language', 'Add one RTMP stream per language in KUDO', 'Start the KUDO meeting first, then the broadcast', 'Expect 10 to 25 seconds of delay'],
    kw: [['large meeting', 'enabled', 'broadcast tab'], ['stream key', 'each language', 'per language', 'three', 'separate'], ['rtmp stream', 'add', 'server url'], ['start the meeting', 'meeting first', 'then the broadcast', 'then start'], ['delay', 'seconds', 'latency']] },
  hls: { type: 'recall', stage: 'Choosing the solution', secs: 120, prompt: 'Three clients: 20,000 viewers on their own website, a YouTube channel, 200 registered partners. What fits each, and what matters about HLS?',
    points: ['(a) HLS: unlimited viewers on their own page', '(b) RTMP to YouTube', '(c) Real Time Widget: normal capacity with registration', 'HLS has about 15 to 20 seconds of delay', 'HLS needs a Large Meeting and HLS enabled'],
    kw: [['hls', 'broadcasting widget'], ['rtmp', 'youtube'], ['real time widget', 'real-time widget', 'registration', 'register'], ['delay', '15', '20 seconds'], ['large meeting', 'enabled']] },
  glossary: { type: 'recall', stage: 'Preparing the meeting', secs: 90, prompt: 'A client prepares the glossary for a product launch. What matters about the actions and the timing?',
    points: ['Recognize for terms the AI mishears', 'Do-not-translate for company, product or people names', 'Block for something that must not appear', 'Translate as for approved translations', 'Applied to the meeting before it starts'],
    kw: [['recognize', 'recognise'], ['do-not-translate', 'do not translate', 'dnt'], ['block'], ['translate as'], ['before the meeting', 'before it starts', 'apply', 'use for this meeting', 'default']] },
  network: { type: 'recall', stage: 'Before the first event: the client\'s IT', secs: 90, prompt: 'A client\'s IT team prepares its network for KUDO. What matters for them to know?',
    points: ['TCP 443 (required)', 'UDP 3478 (recommended), do not throttle UDP', 'The kudoway domain for their region', '*.tokbox.com and *.opentok.com', 'No proxy that requires authentication'],
    kw: [['443'], ['3478', 'udp'], ['kudoway'], ['tokbox', 'opentok'], ['proxy', 'authentication']] },
  marketplace: { type: 'speak', prompt: 'Explain KUDO Marketplace to a new client in about a minute.',
    points: ['Vetted, KUDO Certified professional interpreters', 'Booked from the meeting with Book Interpreters', 'The sooner the better: usually 48 hours, 24 for common pairs', 'Preparation materials under Users, Interpreters', 'Changes and questions go to Language Services'],
    kw: [['vetted', 'certified', 'professional', 'kudo pro'], ['book interpreters', 'book', 'booking'], ['48', '24', 'sooner', 'advance'], ['material', 'slides', 'upload'], ['language services']] },
  ringcentral: { type: 'recall', stage: 'Setting it up', secs: 90, prompt: 'A client runs a RingCentral event with KUDO translation. What matters when it is set up?',
    points: ['Schedule the KUDO meeting and set the languages', 'Copy the Meeting ID from the Mobile Link', 'Enable the KUDO app in RingCentral with that ID as Widget ID', 'Clear the RingCentral captions option', 'An AV operator sends the event audio to KUDO, then test end to end'],
    kw: [['schedule', 'languages', 'kudo meeting'], ['meeting id', 'mobile link'], ['widget id', 'enabled', 'apps'], ['captions', 'closed caption'], ['av operator', 'audio', 'virtual cable', 'test']] },
};
function KW_TEAMS() { return [['admin center', 'admin centre', 'approve'], ['third party', 'third-party', 'permission policy'], ['bot', 'lobby', 'external'], ['24 hours', 'a day', 'today', 'start now', 'in advance'], ['mobile link', 'browser', 'fallback', 'backup']]; }
