// Mock seed data for the ArtBeat 357 Kids portal prototype. Nothing here is real student or staff data.
// Challenge cards come from the "Challenge Cards" tab of the AB Winter Work Projects Tracker (2026-12-21).

// Schools and class-year cohorts. A cohort link is artbeatkids.org/<id>, e.g. /hms27 = Hoover Middle School, class of 2027.
export const SCHOOLS = [{ code: 'hms', name: 'Hoover Middle School' }, { code: 'lms', name: 'Lincoln Middle School' }];
export const COHORTS = [
  { id: 'hms27', school: 'hms', year: 2027 },
  { id: 'hms28', school: 'hms', year: 2028 },
  { id: 'lms27', school: 'lms', year: 2027 },
];

// Staff directory. DEMO accounts only: every password is "demo". Roles: tutor, coach, lead, manager.
// cohorts: '*' = every cohort (program managers).
export const DEMO_PASSWORD = 'demo';
export const STAFF = [
  { id: 'st-t1', name: 'Jordan Lee', username: 'tutor1', role: 'tutor', cohorts: ['hms27'] },
  { id: 'st-t2', name: 'Priya Shah', username: 'tutor2', role: 'tutor', cohorts: ['hms28', 'lms27'] },
  { id: 'st-c1', name: 'Marcus Bell', username: 'coach1', role: 'coach', cohorts: ['hms27', 'hms28'] },
  { id: 'st-l1', name: 'Dana Cruz', username: 'lead1', role: 'lead', cohorts: ['hms27', 'hms28'] },
  { id: 'st-l2', name: 'Sam Okafor', username: 'lead2', role: 'lead', cohorts: ['lms27'] },
  { id: 'st-m1', name: 'Rita Gomez', username: 'manager1', role: 'manager', cohorts: '*' },
];

// Add a category here (or in Staff > Challenge Categories) and every screen picks it up.
export const CATEGORIES = [
  { id: 'create', name: 'Create', color: '#ff9655', icon: '🎵', blurb: 'Make songs, beats and research the music world.' },
  { id: 'design', name: 'Design', color: '#bca0ff', icon: '🎨', blurb: 'Logos, visuals, merch and the yearbook.' },
  { id: 'performance', name: 'Performance', color: '#56d9ff', icon: '🎧', blurb: 'Mix, perform live and share your work.' },
];

// [num, title, category, format, points, what counts, icon]
const RAW = [
  [1, 'Sort Songs by Theme', 'create', 'Independent', 2, 'Group the tutor’s song list by shared ideas or messages, and name each group.', '🗂️'],
  [2, 'Sort Songs by Mood', 'create', 'Independent', 2, 'Group the songs by how they feel — calm, energetic, moody — and name each group.', '🌗'],
  [3, 'Match Songs to Events', 'create', 'Independent', 2, 'Match songs to events and think about who the audience is.', '🎉'],
  [4, 'Rank the Songs', 'create', 'Independent', 2, 'Rank the song list and give a reason for your top pick.', '🏆'],
  [5, 'Pick Your Favorite DJ', 'create', 'Independent', 2, 'Name your favorite DJ, a specific set or track, and why.', '🎧'],
  [6, 'Pick a Music Producer', 'create', 'Independent', 2, 'Pick a producer, a track they worked on, and your reason.', '🎚️'],
  [7, 'Pick a Graphic Artist', 'create', 'Independent', 2, 'Pick an artist, one specific piece, and why you chose them.', '🖌️'],
  [8, 'Pick a Dancer or Crew', 'create', 'Independent', 2, 'Pick a dancer or crew, one performance, and your reason.', '🕺'],
  [9, 'Explore Music Careers', 'create', 'Independent', 4, 'Find three or more music careers, each with a job description and a skill.', '🧭'],
  [10, 'Explore Media Careers', 'create', 'Independent', 4, 'Find three or more media careers, each with a job description and a skill.', '🎬'],
  [11, 'Build a Beat and Melody', 'create', 'Independent', 6, 'Make an Ableton clip that has both a beat and a melody.', '🥁'],
  [12, 'Make a Complete Song', 'create', 'Group', 8, 'Finish an Ableton song that runs at least 2 minutes 30 seconds.', '🎼'],
  [13, 'Record Live Instruments', 'create', 'Group', 12, 'A full Ableton song, 2:30 or longer, with live instruments recorded in.', '🎸'],
  [14, 'Record a Synth Riff', 'create', 'Group', 6, 'Record one melody or riff played on a synthesizer.', '🎹'],
  [33, 'Build a Music Plug-in', 'create', 'TBD', null, 'Build a working plug-in and use it in an original song.', '🔌'],
  [15, 'Digitize Your Logo', 'design', 'Independent', 4, 'Turn your own original logo into a clean digital version.', '✏️'],
  [16, 'Make Logo Stickers', 'design', 'Independent', 2, 'Print finished stickers of your original digital logo.', '⭐'],
  [17, 'Make a Song Visual', 'design', 'Independent', 6, 'Make a short original video with visuals that fit a song.', '📽️'],
  [18, 'Make Visuals for a DJ Set', 'design', 'Pair', 8, 'Time visuals to an original set recording of 10 minutes or more.', '🌈'],
  [19, 'Create 20-Minute Set Visuals', 'design', 'Group', 10, 'Original video visuals timed to a set of 20 minutes or more.', '🖥️'],
  [20, 'Make an Art Beat Yearbook', 'design', 'Group', 10, 'A digital journal or yearbook of the program’s highlights.', '📒'],
  [21, 'Design a Gift for Home', 'design', 'Independent', 6, 'Design a tote or merch piece as a gift for your parent or guardian.', '🎁'],
  [22, 'Design a Thank-You Mug', 'design', 'Independent', 6, 'Design a mug for a teacher or staff member you want to thank.', '☕'],
  [23, 'Label the DJ Controller', 'performance', 'Independent', 2, 'Label every part of the DJ controller diagram correctly.', '🏷️'],
  [24, 'Mix Three Songs with FX', 'performance', 'Independent', 2, 'Record a mix of three songs using effects in both transitions.', '✨'],
  [25, 'Mix Two Songs in Phrase', 'performance', 'Independent', 4, 'One smooth transition where the musical phrases line up.', '🔁'],
  [26, 'Perform at Lunchtime', 'performance', 'Pair', 6, 'Play a live lunchtime set on campus with your partner.', '🍕'],
  [27, 'Perform at a Dance or Rally', 'performance', 'Group', 8, 'Perform live as a group at a school dance or rally.', '📣'],
  [28, 'Community Performance', 'performance', 'Group', 10, 'Perform live as a group at a community event.', '🏙️'],
  [29, 'Share at a Board Meeting', 'performance', 'Group', 10, 'Present or perform as a group at a school board meeting.', '🏛️'],
  [30, 'Publish an Original Song', 'performance', 'Group', 10, 'Publish your group’s original song on Art Beat Kids’ SoundCloud.', '🚀'],
  [31, 'Dance Routine #1 (100 BPM)', 'performance', 'Group', 6, 'Dance the full 100 BPM routine in time, then reflect on it.', '💃'],
  [32, 'Dance Routine #2 (125 BPM)', 'performance', 'Group', 6, 'Dance the full 125 BPM routine with coordinated steps and timing.', '⚡'],
];

// File types a card can accept. A card's rules list type keys; the file picker and the checks use these.
export const FILE_TYPES = {
  audio: { label: 'Audio', accept: 'audio/*,.wav,.mp3,.aif,.aiff,.als' },
  image: { label: 'Image', accept: 'image/*,.ai,.psd,.svg' },
  video: { label: 'Video', accept: 'video/*,.mp4,.mov' },
  doc: { label: 'Document', accept: '.pdf,.doc,.docx,.txt' },
};
export const acceptOf = (types = []) => types.map((t) => FILE_TYPES[t]?.accept).filter(Boolean).join(',');

// Sample reflection questions and self-check items per category. Every card gets its own editable copy.
const REFLECT = {
  create: ['What did you learn while doing this challenge?', 'What was the hardest part, and how did you handle it?'],
  design: ['What idea or feeling were you going for?', 'What would you change or improve next time?'],
  performance: ['What DJ skill did you practise?', 'What are you most proud of?'],
};
const CHECK = {
  create: ['I followed every step on the card', 'The work is my own (or my group’s)', 'I checked my work before turning it in'],
  design: ['I followed every step on the card', 'My design is original', 'I checked my work before turning it in'],
  performance: ['I practised before I performed or recorded', 'I stayed on beat', 'I followed every step on the card'],
};

// How each card is turned in, from its "Show or submit" rule in the tracker. Google Form cards became text boxes;
// design and audio work is a file upload; "show your tutor" / live cards get a text box about when and where it happened.
const T = (prompt) => ({ kind: 'text', prompt, types: [] });
const F = (prompt, ...types) => ({ kind: 'file', prompt, types });
const SUBMIT = {
  1: T('List your theme groups (which songs are in each), then explain one choice.'),
  2: T('List your mood groups (which songs are in each), then explain one choice.'),
  3: T('List which song goes with which event, then explain one match and who the audience is.'),
  4: T('Write your ranking, then give the reason for your top pick.'),
  5: T('Your DJ’s name, one specific set or track, and why you picked them.'),
  6: T('The producer, a track they worked on, and why you picked them.'),
  7: T('The artist, one specific piece, and why you picked them.'),
  8: T('The dancer or crew, one performance, and why you picked them.'),
  9: T('Three or more music careers, each with a job description and one skill it needs.'),
  10: T('Three or more media careers, each with a job description and one skill it needs.'),
  11: F('Upload your audio clip (beat + melody).', 'audio'),
  12: F('Upload your finished song (2:30 or longer).', 'audio'),
  13: F('Upload your finished song with the live instruments.', 'audio'),
  14: F('Upload your synth riff recording.', 'audio'),
  15: F('Upload your digital logo file.', 'image', 'doc'),
  16: F('Upload a photo of your finished stickers.', 'image'),
  17: F('Upload your song visual video.', 'video'),
  18: F('Upload your DJ set visuals (or a clip of the key moments).', 'video'),
  19: F('Upload your 20-minute set visuals (or a clip of the key moments).', 'video'),
  20: F('Upload the yearbook file or a preview of it.', 'image', 'doc'),
  21: F('Upload your gift design.', 'image'),
  22: F('Upload your mug design.', 'image'),
  23: F('Upload a photo of your labeled controller diagram.', 'image'),
  24: F('Upload your mix recording (three songs with FX).', 'audio'),
  25: F('Upload your recording of the phrase-matched transition.', 'audio'),
  26: T('When and where did you perform, and who was your partner? Your tutor confirms they watched it.'),
  27: T('Which dance or rally did your group perform at, and when? Your tutor confirms they watched it.'),
  28: T('Which community event did your group perform at, and when? Your tutor confirms they watched it.'),
  29: T('Which board meeting did your group present at, and what did you share?'),
  30: T('Paste the link to your published song.'),
  31: T('Write your reflection on the 100 BPM routine. Your tutor confirms they watched it.'),
  32: T('When did you perform the 125 BPM routine for your tutor?'),
  33: F('Upload the part of your song that uses your plug-in.', 'audio'),
};
// Cards that use songs from the Song List, and how many a student picks at least. Staff can change it per card.
export const SONG_PICK = { 1: 4, 2: 4, 3: 3, 4: 5, 24: 3, 25: 2 };
const MAX_MB = { audio: 50, video: 100, image: 20, doc: 20 };

export const CHALLENGES = RAW.map(([num, title, categoryId, format, points, desc, icon]) => {
  const s = SUBMIT[num];
  return {
    id: 'ch' + String(num).padStart(2, '0'), num, title, categoryId, format, points, desc, icon, active: true,
    rules: {
      ...s, maxMB: Math.max(10, ...s.types.map((t) => MAX_MB[t])), maxFiles: 1, songs: SONG_PICK[num] || 0,
      reflection: [...REFLECT[categoryId]], checklist: [...CHECK[categoryId]],
      needsSelf: true, needsTutor: true, resubmit: true,
      configured: points != null, // card 33 has no points or format yet: staff must set it up before students can turn it in
    },
  };
});

// Reward shop ("arcade ticket counter"). Costs are mock values; staff can add more in Student Rewards.
export const REWARDS = [
  { id: 'rw-gift5', name: '$5 gift card', icon: '🎁', cost: 10, blurb: 'A $5 gift card.' },
  { id: 'rw-gift10', name: '$10 gift card', icon: '💳', cost: 20, blurb: 'A $10 gift card.' },
  { id: 'rw-gift25', name: '$25 gift card', icon: '💰', cost: 45, blurb: 'A $25 gift card.' },
  { id: 'rw-slipmats', name: 'DJ slipmats (pair)', icon: '💿', cost: 12, blurb: 'A pair of slipmats for the decks.' },
  { id: 'rw-usb', name: 'USB drive for your sets', icon: '💾', cost: 15, blurb: 'Carry your crates to any booth.' },
  { id: 'rw-speaker', name: 'Portable speaker', icon: '🔊', cost: 50, blurb: 'A small Bluetooth speaker.' },
  { id: 'rw-headphones', name: 'DJ headphones', icon: '🎧', cost: 60, blurb: 'Closed-back DJ headphones.' },
  { id: 'rw-controller', name: 'Mini DJ controller', icon: '🎹', cost: 120, blurb: 'A starter controller to practise at home.' },
];

// Profile colours staff can pick from (any hex also works).
export const PALETTE = ['#ff5d8f', '#ff9655', '#ffc145', '#79e3af', '#2ec4b6', '#56d9ff', '#5b8cff', '#bca0ff', '#e36bff', '#ff6b6b'];

// [first, last, profile id, cohort, colour, mock PIN or null (first login), DJ name, approved nums, pending nums, denied nums]
const KIDS = [
  ['Maya', 'Thompson', 'HMS-0412', 'hms27', '#ff5d8f', '1234', 'DJ Mayday', [1, 2, 3, 4, 5, 6, 11, 12, 15, 16, 23, 24], [13], []],
  ['Jayden', 'Ruiz', 'HMS-0418', 'hms27', '#56d9ff', null, '', [], [], []],
  ['Aaliyah', 'Brooks', 'HMS-0423', 'hms27', '#bca0ff', '2468', 'Lyric', [1, 2, 5, 9, 15, 17, 23], [10, 25], [6]],
  ['Ethan', 'Nguyen', 'HMS-0431', 'hms27', '#79e3af', '1111', '', [23, 24, 25, 26], [], [11]],
  ['Sofia', 'Martinez', 'HMS-0436', 'hms27', '#ffc145', '0707', 'Sofi Spins', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 21, 22, 23], [18], []],
  ['Malik', 'Johnson', 'HMS-0442', 'hms27', '#5b8cff', '4321', 'MJ Beats', [5, 23], [], []],
  ['Chloe', 'Kim', 'HMS-0447', 'hms27', '#e36bff', null, '', [], [], []],
  ['Diego', 'Hernandez', 'HMS-0453', 'hms27', '#ff9655', '9090', 'DJ Dee', [1, 3, 11, 14, 24, 26], [27], []],
  ['Zoe', 'Patel', 'HMS-0458', 'hms27', '#2ec4b6', '5555', '', [15, 16, 17, 20], [], [21]],
  ['Isaiah', 'Carter', 'HMS-0464', 'hms27', '#ff6b6b', '8080', '', [1], [2], []],
  ['Ava', 'Robinson', 'HMS-0471', 'hms27', '#ffc145', '3141', 'Ava Wave', [7, 8, 15, 22, 31], [], []],
  ['Noah', 'Williams', 'HMS-0477', 'hms27', '#56d9ff', null, '', [], [], []],
  ['Lena', 'Ortiz', 'HMS-0512', 'hms28', '#79e3af', '2222', 'Lena Loop', [1, 2, 23], [3], []],
  ['Marcus', 'Reed', 'HMS-0518', 'hms28', '#5b8cff', '3333', '', [23], [], []],
  ['Grace', 'Chen', 'HMS-0524', 'hms28', '#ff5d8f', null, '', [], [], []],
  ['Omar', 'Haddad', 'HMS-0531', 'hms28', '#ffc145', '4444', 'O-Mix', [1, 5, 15], [24], []],
  ['Bella', 'Santos', 'LMS-0103', 'lms27', '#e36bff', '6666', 'Bella B', [1, 2, 3, 15, 23, 24], [11], []],
  ['Kai', 'Morgan', 'LMS-0109', 'lms27', '#56d9ff', '7777', '', [23], [], [24]],
  ['Riya', 'Desai', 'LMS-0114', 'lms27', '#2ec4b6', null, '', [], [], []],
  ['Tyler', 'Brooks', 'LMS-0120', 'lms27', '#ff9655', '8888', 'T-Bass', [5, 6, 23, 25], [], []],
];

const DAY = 864e5;
const chId = (n) => 'ch' + String(n).padStart(2, '0');
const tutorFor = (cohortId) => STAFF.find((s) => s.role === 'tutor' && s.cohorts.includes(cohortId));
const leadFor = (cohortId) => STAFF.find((s) => s.role === 'lead' && s.cohorts.includes(cohortId));

// Mock "what the student turned in" for seeded submissions (file names only, no real files).
const EXT = { audio: ['wav', 'audio/wav', 4.2e6], image: ['png', 'image/png', 1.1e6], video: ['mp4', 'video/mp4', 18e6], doc: ['pdf', 'application/pdf', 0.4e6] };
// Made-up songs, people and places.
const SAMPLE_TEXT = {
  1: 'Summer: Sunset Drive, Pool Party, Ocean Static\nFriends: Day Ones, Group Chat\nDreams: Level Up, City of Stars Above\n\nI put Level Up in Dreams because it is about not giving up.',
  2: 'Calm: Slow Rain, Night Bus, Paper Moon Walk\nHype: Jump the Fence, Bass Alarm, Go Go Go\nMoody: Empty Hallway, Gray Hoodie\n\nBass Alarm is hype because the drop makes everybody move.',
  3: 'School dance: Bass Alarm\nFamily cookout: Sunset Drive\nPep rally: Go Go Go\n\nSunset Drive fits a cookout because all ages can enjoy it.',
  4: '1. Level Up\n2. Bass Alarm\n3. Sunset Drive\n4. Night Bus\n5. Gray Hoodie\n\nLevel Up is first because the chorus gets stuck in your head.',
  5: 'My pick is DJ Comet and the Rooftop Set. The transitions are so smooth you can’t tell when the song changes.',
  6: 'I picked producer Mila Waves. She made the beat for Night Bus, and I like how she uses real rain sounds.',
  7: 'I picked the artist Neon Fox and the City Birds mural. The colors look like they are glowing.',
  8: 'I picked the Gravity Kids crew and their Winter Jam routine. Everybody stays in time, even on the flips.',
  9: 'Sound engineer: records and mixes music. Skill: careful listening.\nTour manager: plans the trips. Skill: being organized.\nSongwriter: writes lyrics. Skill: storytelling.',
  10: 'Video editor: cuts clips together. Skill: timing.\nAnimator: makes drawings move. Skill: patience.\nPodcast host: interviews people. Skill: asking good questions.',
  26: 'We played on Fun Friday at lunch in the quad. My partner did the first two songs and I did the last three.',
  31: 'The hardest part was the turn on count 7. We practiced it slowly first, then at full speed.',
};
// Which starting songs each sample turn-in used (positions in SONGS).
const SAMPLE_SONGS = { 1: [1, 2, 3, 4, 5, 6, 7], 2: [8, 9, 10, 11, 12, 13, 14, 15], 3: [12, 1, 13], 4: [6, 12, 1, 9, 15], 24: [6, 12, 13], 25: [11, 12] };
function sampleWork(first, ch) {
  if (ch.rules.kind === 'text') return { text: `(Sample) ${SAMPLE_TEXT[ch.num] || `${first}’s answer.`}`, files: [] };
  const [ext, type, size] = EXT[ch.rules.types[0]];
  return { text: '', files: [{ name: `${first.toLowerCase()}-${ch.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext}`, type, size, key: null }] };
}

// [student id, reward id, status, days ago]
const REWARD_REQS = [['HMS-0436', 'rw-gift10', 'approved', 9], ['HMS-0412', 'rw-slipmats', 'pending', 1], ['HMS-0453', 'rw-gift5', 'pending', 2]];
const LOCKED = ['HMS-0464']; // Isaiah used up his 3 PIN tries, so staff see an unlock request

// The starting Song List. Made-up songs and artists. [title, artist, mood, BPM, Camelot key, energy 1–5, genre, good for, suggested by (student id) or '' for staff]
const SONGS = [
  ['Sunset Drive', 'The Paper Kites Club', 'Happy', 104, '8B', 3, 'Pop', 'Cookout', ''],
  ['Pool Party', 'Mango Static', 'Hype', 122, '9B', 4, 'Dance', 'Party', 'HMS-0412'],
  ['Ocean Static', 'Lena Tides', 'Calm', 88, '5A', 2, 'Lo-fi', 'Studying', ''],
  ['Day Ones', 'Corner Store Kids', 'Happy', 96, '8A', 3, 'Hip-hop', 'Hanging out', 'HMS-0436'],
  ['Group Chat', 'Ping Ping', 'Happy', 115, '10B', 3, 'Pop', 'Hanging out', ''],
  ['Level Up', 'Nova Reyes', 'Hype', 128, '8A', 5, 'Dance', 'Pep rally', ''],
  ['City of Stars Above', 'Nova Reyes', 'Dreamy', 92, '4A', 2, 'R&B', 'Winding down', ''],
  ['Slow Rain', 'Mila Waves', 'Calm', 72, '5A', 1, 'Lo-fi', 'Studying', 'HMS-0453'],
  ['Night Bus', 'Mila Waves', 'Dreamy', 84, '6A', 2, 'Lo-fi', 'Winding down', ''],
  ['Paper Moon Walk', 'Quiet Giants', 'Calm', 78, '5B', 1, 'Indie', 'Studying', ''],
  ['Jump the Fence', 'Loud Neighbors', 'Hype', 130, '9A', 5, 'Rock', 'Pep rally', ''],
  ['Bass Alarm', 'DJ Comet', 'Hype', 126, '8A', 5, 'Dance', 'School dance', ''],
  ['Go Go Go', 'Rally Crew', 'Hype', 132, '9A', 5, 'Hip-hop', 'Pep rally', ''],
  ['Empty Hallway', 'Gray Hours', 'Moody', 80, '2A', 2, 'Indie', 'Winding down', ''],
  ['Gray Hoodie', 'Gray Hours', 'Moody', 86, '3A', 2, 'R&B', 'Winding down', ''],
];
// Bike Lane has no key yet: staff fill in what the student didn't know.
const SONGS_WAITING = [['Bike Lane', 'Mango Static', 'Happy', 110, '', 3, 'Pop', '', 'HMS-0412', 'It feels like riding to school with friends.'], ['Glow Sticks', 'Ping Ping', 'Hype', 124, '9A', 5, 'Dance', 'School dance', 'HMS-0436', 'Good for the dance.']];
export function seedSongs(now = Date.now()) {
  const row = ([title, artist, mood, bpm, camelot, energy, genre, goodFor, by, why = ''], i, status, at) => ({ id: `song${status === 'pending' ? 'p' : ''}${i + 1}`, title, artist, mood, bpm, camelot, energy, genre, goodFor, link: '', why, by: by || null, status, note: '', at, decidedAt: status === 'pending' ? null : at + DAY, seen: true });
  return [...SONGS.map((x, i) => row(x, i, 'approved', now - (40 - i) * DAY)), ...SONGS_WAITING.map((x, i) => row(x, i, 'pending', now - (i + 1) * DAY))];
}

// Builds a fresh mock world. Dates are relative to `now` so "submitted 2 days ago" stays true.
export function seed(now = Date.now()) {
  const students = [], submissions = [];
  let seq = 1;
  KIDS.forEach(([first, last, id, cohortId, color, pin, djName, done, pending, denied], k) => {
    const locked = LOCKED.includes(id), tutor = tutorFor(cohortId), lead = leadFor(cohortId);
    students.push({ id, first, last, cohortId, color, pin, djName, pinTries: locked ? 3 : 0, locked });
    const add = (n, status, ageDays) => {
      const ch = CHALLENGES.find((c) => c.num === n), at = now - ageDays * DAY - k * 37e5, decidedAt = status === 'pending' ? null : now - (ageDays - 1) * DAY;
      const good = status === 'approved', tutorScored = status !== 'pending' || (k + n) % 2 === 0;
      const sc = (who, score, notes, t) => ({ score, notes, by: who.id, at: t });
      const scores = {};
      if (tutorScored) scores.tutor = sc(tutor, good ? 3 + (n % 2) : 2, good ? 'Solid work, nice effort.' : 'Needs another pass — see notes on the card.', at + DAY / 4);
      if (status !== 'pending') scores.lead = sc(lead, good ? 3 + ((n + k) % 2) : 2, good ? 'Approved.' : 'Not there yet.', decidedAt);
      const history = [{ at, by: id, role: 'student', action: 'submitted' }];
      if (scores.tutor) history.push({ at: scores.tutor.at, by: tutor.id, role: 'tutor', action: 'scored', score: scores.tutor.score, notes: scores.tutor.notes });
      if (status !== 'pending') history.push({ at: decidedAt, by: lead.id, role: 'lead', action: status, score: scores.lead.score, notes: scores.lead.notes });
      submissions.push({
        id: 's' + seq++, studentId: id, cohortId, challengeId: ch.id, status, submittedAt: at, decidedAt, seen: true,
        name: `${first} ${last}`, sid: id, djName: djName || first, ...sampleWork(first, ch), songs: (SAMPLE_SONGS[n] || []).map((i) => `song${i}`),
        reflection: ch.rules.reflection.map((q) => `(Sample) ${first}'s answer.`), checklist: ch.rules.checklist.map(() => true),
        selfRating: good ? 3 : 2, tutorId: tutor.id, scores, history,
        decisionNote: status === 'denied' ? 'Almost! Check the card again and add the missing piece, then send it back.' : '',
      });
    };
    done.forEach((n, i) => add(n, 'approved', 40 - i * 2));
    denied.forEach((n) => add(n, 'denied', 6));
    pending.forEach((n, i) => add(n, 'pending', 1 + i + (k % 3)));
  });
  const rewardRequests = REWARD_REQS.map(([studentId, rewardId, status, ago], i) => ({
    id: 'r' + (i + 1), studentId, rewardId, cost: REWARDS.find((r) => r.id === rewardId).cost, status,
    requestedAt: now - ago * DAY, decidedAt: status === 'pending' ? null : now - (ago - 1) * DAY, seen: true,
  }));
  return {
    version: 3,
    schools: SCHOOLS.map((s) => ({ ...s })),
    cohorts: COHORTS.map((c) => ({ ...c, active: true })),
    staff: STAFF.map((s) => ({ ...s, active: true })),
    categories: CATEGORIES.map((c) => ({ ...c, active: true })),
    challenges: CHALLENGES.map((c) => structuredClone(c)),
    rewards: REWARDS.map((r) => ({ ...r })),
    students,
    submissions,
    rewardRequests,
    songs: seedSongs(now),
  };
}
