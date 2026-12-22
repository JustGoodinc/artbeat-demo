// Shared mock state for the student AND staff portals. Both read and write the same object,
// so a staff decision shows up in the student portal straight away (and in other tabs via `storage`).
// Every staff action takes the signed-in staff member ("actor") and is checked here, not just hidden in the UI.
// ponytail: localStorage + demo passwords in plain text. A real build moves all of this behind a server
// (real logins, database row-level security, file storage); see README "What needs a real backend".
import { seed, seedSongs, SONG_PICK, DEMO_PASSWORD, FILE_TYPES, PALETTE } from './data.js';
import { COLORS, NEON, goodIcon, iconOf } from './icons.js';

const KEY = 'ab357-portal-v3';
export const MAX_TRIES = 3;
export const ROLES = { tutor: 'Tutor', coach: 'Instructional Coach', lead: 'Site Lead', manager: 'Program Manager' };
export const SCORE_ROLES = ['tutor', 'coach', 'lead', 'manager'];
// What each role may change. Every role may view (within its cohorts) and see analytics.
const CAN = {
  tutor: ['score:tutor', 'songs'],
  coach: ['score:coach', 'songs'],
  lead: ['score:lead', 'songs', 'decide', 'cards', 'students', 'rewards', 'categories'],
  manager: ['score:manager', 'songs', 'decide', 'cards', 'students', 'rewards', 'categories', 'staff'],
};
const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clean = (v, max = 4000) => String(v ?? '').trim().slice(0, max);
const lines = (v) => (Array.isArray(v) ? v : String(v ?? '').split('\n')).map((x) => clean(x, 300)).filter(Boolean);

// Does a file ({name, type}) match a card's allowed type keys? Same rules the browser's picker uses.
export function fileOk(file, types = []) {
  const name = String(file.name || '').toLowerCase(), type = String(file.type || '').toLowerCase();
  return types.some((t) => (FILE_TYPES[t]?.accept || '').split(',').some((a) => (a.startsWith('.') ? name.endsWith(a)
    : a.endsWith('/*') ? type.startsWith(a.slice(0, -1)) : type === a)));
}

export function createStore(storage = globalThis.localStorage, now = () => Date.now()) {
  let state = load();
  const subs = new Set();

  function load() {
    try { const s = JSON.parse(storage?.getItem(KEY)); if (s?.version === 3) return upgrade(s); } catch {}
    return seed(now());
  }
  // Demo data saved before the Song List existed: add the list and the cards' song settings, keep everything else.
  function upgrade(s) {
    if (!s.songs) { s.songs = seedSongs(now()); s.challenges.forEach((c) => { c.rules.songs ??= SONG_PICK[c.num] || 0; }); }
    return s;
  }
  function commit() {
    try { storage?.setItem(KEY, JSON.stringify(state)); } catch { /* full storage: keep working in memory */ }
    subs.forEach((f) => f(state));
  }
  const fail = (msg, errors) => ({ ok: false, error: msg, errors });
  const ok = (extra) => ({ ok: true, ...extra });
  const who = (actor) => state.staff.find((s) => s.id === (actor?.id ?? actor) && s.active);
  // Returns an error message if this staff member may not do `perm` for `cohortId`, else null.
  const guard = (actor, perm, cohortId) => {
    const a = who(actor);
    if (!a) return 'Please sign in as staff first.';
    if (perm && !CAN[a.role].includes(perm)) return `A ${ROLES[a.role]} can’t do that.`;
    if (cohortId && !api.inScope(a, cohortId)) return 'That student isn’t in your cohorts.';
    return null;
  };
  const log = (sub, entry) => sub.history.push({ at: now(), ...entry });

  const api = {
    get state() { return state; },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    reload() { state = load(); subs.forEach((f) => f(state)); },
    reset() { state = seed(now()); commit(); },

    // ---------- lookups ----------
    student: (id) => state.students.find((s) => s.id === id),
    challenge: (id) => state.challenges.find((c) => c.id === id),
    category: (id) => state.categories.find((c) => c.id === id),
    cohort: (id) => state.cohorts.find((c) => c.id === id),
    school: (code) => state.schools.find((s) => s.code === code),
    staffMember: (id) => state.staff.find((s) => s.id === id),
    submission: (id) => state.submissions.find((s) => s.id === id),
    cohortLabel(id) { const c = api.cohort(id); return c ? `${api.school(c.school)?.name} · Class of ${c.year}` : id; },
    activeCategories: () => state.categories.filter((c) => c.active),
    challengesIn: (catId) => state.challenges.filter((c) => c.categoryId === catId && c.active).sort((a, b) => a.num - b.num),
    // A student can turn a card in only if it, and its category, are active and its rules are set up.
    isOpen: (c) => !!(c?.active && c.rules.configured && api.category(c.categoryId)?.active),
    studentsIn: (cohortIds) => state.students.filter((s) => cohortIds.includes(s.cohortId)),
    tutorsFor: (cohortId) => state.staff.filter((s) => s.active && ['tutor', 'coach'].includes(s.role) && api.inScope(s, cohortId)),

    // ---------- staff sign-in and scope ----------
    staffLogin(username, password) {
      const s = state.staff.find((x) => x.active && x.username.toLowerCase() === clean(username).toLowerCase());
      if (!s || password !== DEMO_PASSWORD) return fail('That username or password doesn’t match.');
      return ok({ staff: s });
    },
    can: (actor, perm) => { const a = who(actor); return !!a && CAN[a.role].includes(perm); },
    scope(actor) { const a = who(actor); if (!a) return []; return a.cohorts === '*' ? state.cohorts.map((c) => c.id) : a.cohorts.filter((id) => api.cohort(id)); },
    inScope: (actor, cohortId) => api.scope(actor).includes(cohortId),

    // ---------- progress ----------
    // Available | Pending Review | Completed | Denied (denied can be sent again if the card allows it).
    statusOf(studentId, challengeId) {
      const list = state.submissions.filter((s) => s.studentId === studentId && s.challengeId === challengeId);
      if (list.some((s) => s.status === 'approved')) return 'completed';
      if (list.some((s) => s.status === 'pending')) return 'pending';
      const last = list.sort((a, b) => b.submittedAt - a.submittedAt)[0];
      return last?.status === 'denied' ? 'denied' : 'available';
    },
    submissionsOf: (studentId, status) => state.submissions
      .filter((s) => s.studentId === studentId && (!status || s.status === status))
      .sort((a, b) => (b.decidedAt ?? b.submittedAt) - (a.decidedAt ?? a.submittedAt)),
    latestFor: (studentId, challengeId) => api.submissionsOf(studentId).find((x) => x.challengeId === challengeId),
    // Only approved challenges count. done / total × 100.
    progress(studentId, catId) {
      const ids = new Set(api.challengesIn(catId).map((c) => c.id));
      const done = new Set(state.submissions.filter((s) => s.studentId === studentId && s.status === 'approved' && ids.has(s.challengeId)).map((s) => s.challengeId)).size;
      return { done, total: ids.size, pct: ids.size ? Math.round((done / ids.size) * 100) : 0 };
    },
    // Points come from approved cards, once per card. Every 10 points is a level.
    level(studentId) {
      const points = state.submissions.filter((s) => s.studentId === studentId && s.status === 'approved')
        .reduce((n, s) => n + (api.challenge(s.challengeId)?.points || 0), 0);
      return { level: 1 + Math.floor(points / 10), points, into: points % 10, per: 10 };
    },
    // Up to n cards to try next, each with the reason it was picked. Started and sent-back work is left out: Home shows that first.
    suggest(id, n = 3) {
      const lv = api.level(id), left = lv.per - lv.into, out = [];
      const cats = api.activeCategories().map((cat) => ({ ...cat, ...api.progress(id, cat.id) })).filter((x) => x.total).sort((a, b) => a.pct - b.pct);
      let open = cats.flatMap((k) => api.challengesIn(k.id)).filter((c) => api.isOpen(c) && api.statusOf(id, c.id) === 'available' && !api.draft(id, c.id));
      const take = (why, fits) => { // the smallest card that fits, from a group that isn't in the list yet if there is one
        const used = (c) => out.some((x) => x.c.categoryId === c.categoryId), c = open.filter(fits).sort((a, b) => used(a) - used(b) || (a.points || 0) - (b.points || 0) || a.num - b.num)[0];
        if (c && out.length < n) { out.push({ c, why }); open = open.filter((x) => x !== c); }
      };
      const low = cats.find((k) => open.some((c) => c.categoryId === k.id)), best = [...cats].reverse().find((k) => k.done && open.some((c) => c.categoryId === k.id)), solo = (c) => c.format === 'Independent';
      if (!lv.points) take('A good first challenge', solo); else take(`Enough points for level ${lv.level + 1}`, (c) => c.points >= left);
      if (low) take(low.done ? `More to explore in ${low.name}` : `Your first ${low.name} challenge`, (c) => c.categoryId === low.id);
      take('A quick one', (c) => solo(c) && c.points && c.points <= 4);
      if (best) take(`You’re good at ${best.name}`, (c) => c.categoryId === best.id);
      while (out.length < n && open.length) take('Something different', () => true);
      return out;
    },
    wallet(studentId) {
      const earned = api.level(studentId).points;
      const sum = (st) => state.rewardRequests.filter((r) => r.studentId === studentId && r.status === st).reduce((n, r) => n + r.cost, 0);
      const spent = sum('approved'), held = sum('pending');
      return { earned, spent, held, balance: earned - spent, available: earned - spent - held };
    },
    // Where a pending submission is in the review chain.
    stage(sub) {
      if (sub.status !== 'pending') return sub.status;
      return api.challenge(sub.challengeId)?.rules.needsTutor && !sub.scores.tutor ? 'tutor' : 'lead';
    },

    // ---------- student turn-in ----------
    fileProblem: (x, r) => (!fileOk(x, r.types) ? `“${x.name}” isn’t a file type this card takes (${r.types.map((t) => FILE_TYPES[t]?.label).join(', ')}).`
      : x.size > r.maxMB * 1e6 ? `“${x.name}” is bigger than ${r.maxMB} MB.` : ''),
    // Half-finished turn-ins, so a student can leave and carry on. Saved without a redraw, because it happens while typing.
    draft: (studentId, chId) => state.drafts?.[studentId]?.[chId] || null,
    draftsOf: (studentId) => Object.keys(state.drafts?.[studentId] || {}),
    saveDraft(studentId, chId, draft) {
      const mine = ((state.drafts ??= {})[studentId] ??= {});
      if (draft) mine[chId] = structuredClone(draft); else delete mine[chId];
      try { storage?.setItem(KEY, JSON.stringify(state)); } catch { /* full storage: kept in memory */ }
    },
    // form: { challengeId, djName, text, files: [{name, type, size, key}], reflection: [..], checklist: [bool..], selfRating, tutorId }
    // Returns { field: message } for every problem (empty object = fine).
    checkSubmission(studentId, f = {}) {
      const s = api.student(studentId), ch = api.challenge(f.challengeId), e = {};
      if (!s) return { form: 'Unknown student.' };
      if (!clean(f.djName, 40)) e.djName = 'Type your DJ name.';
      if (!ch || !api.isOpen(ch)) e.challengeId = 'Pick a challenge card.';
      else {
        const st = api.statusOf(studentId, ch.id), r = ch.rules, files = f.files || [];
        if (st === 'pending') e.challengeId = 'This card is already waiting for review.';
        if (st === 'completed') e.challengeId = 'You already earned this card.';
        if (st === 'denied' && !r.resubmit) e.challengeId = 'This card can’t be sent again. Ask your site lead.';
        if (r.songs && api.usableSongs(f.songs).length < r.songs) e.songs = `Pick at least ${r.songs} song${r.songs === 1 ? '' : 's'}.`;
        if (r.kind !== 'file' && clean(f.text).length < 3) e.text = 'Write your answer in the box.';
        if (r.kind !== 'text') {
          const bad = files.map((x) => api.fileProblem(x, r)).find(Boolean);
          if (!files.length) e.files = 'Add your work file.';
          else if (files.length > r.maxFiles) e.files = `This card takes up to ${r.maxFiles} file${r.maxFiles === 1 ? '' : 's'}.`;
          else if (bad) e.files = bad;
        }
        if (r.reflection.some((q, i) => !clean(f.reflection?.[i]))) e.reflection = 'Answer every reflection question.';
        if (r.needsSelf && ![1, 2, 3, 4].includes(Number(f.selfRating))) e.selfRating = 'Pick how well you think you did (1–4).';
      }
      const t = api.staffMember(f.tutorId);
      if (!t || !t.active || !['tutor', 'coach'].includes(t.role) || !api.inScope(t, s.cohortId)) e.tutorId = 'Pick your tutor.';
      return e;
    },
    submit(studentId, f = {}) {
      const errors = api.checkSubmission(studentId, f);
      if (Object.keys(errors).length) return fail('Some parts need attention.', errors);
      const s = api.student(studentId), ch = api.challenge(f.challengeId);
      const prev = api.latestFor(studentId, ch.id);
      s.djName = clean(f.djName, 40);
      const sub = {
        id: newId('s'), studentId, cohortId: s.cohortId, challengeId: ch.id, status: 'pending', submittedAt: now(), decidedAt: null, seen: true,
        name: `${s.first} ${s.last}`, sid: s.id, djName: s.djName,
        text: ch.rules.kind === 'file' ? '' : clean(f.text),
        files: ch.rules.kind === 'text' ? [] : f.files.map((x) => ({ name: clean(x.name, 200), type: String(x.type || ''), size: Number(x.size) || 0, key: x.key || null })),
        songs: ch.rules.songs ? api.usableSongs(f.songs) : [],
        reflection: ch.rules.reflection.map((q, i) => clean(f.reflection[i])),
        checklist: ch.rules.checklist.map((q, i) => !!f.checklist?.[i]),
        selfRating: ch.rules.needsSelf ? Number(f.selfRating) : null,
        tutorId: f.tutorId, scores: {}, history: [], decisionNote: '', prevId: prev?.status === 'denied' ? prev.id : null,
      };
      log(sub, { by: studentId, role: 'student', action: prev?.status === 'denied' ? 'resubmitted' : 'submitted' });
      state.submissions.push(sub); commit();
      return ok({ submission: sub });
    },

    // ---------- staff review ----------
    // Each role scores in its own slot, so scores never overwrite one another. The history keeps every change.
    score(actor, submissionId, score, notes) {
      const sub = api.submission(submissionId), a = who(actor);
      if (!sub) return fail('Unknown submission.');
      const err = guard(actor, a && `score:${a.role}`, sub.cohortId); if (err) return fail(err);
      score = Number(score);
      if (![1, 2, 3, 4].includes(score)) return fail('Pick a score from 1 to 4.');
      notes = clean(notes, 2000);
      sub.scores[a.role] = { score, notes, by: a.id, at: now() };
      log(sub, { by: a.id, role: a.role, action: 'scored', score, notes });
      commit(); return ok({ submission: sub });
    },
    // Approve awards the card (points come from approved cards, so they count once). Deny needs a reason.
    decide(actor, submissionId, approve, note) {
      const sub = api.submission(submissionId);
      if (!sub) return fail('Unknown submission.');
      const err = guard(actor, 'decide', sub.cohortId); if (err) return fail(err);
      if (sub.status !== 'pending') return fail('That submission was already decided.');
      note = clean(note, 2000);
      if (approve && api.challenge(sub.challengeId)?.rules.needsTutor && !sub.scores.tutor) return fail('The tutor needs to score this first.');
      if (!approve && !note) return fail('Write a short reason so the student knows what to fix.');
      const a = who(actor);
      sub.status = approve ? 'approved' : 'denied'; sub.decidedAt = now(); sub.seen = false; sub.decisionNote = note;
      log(sub, { by: a.id, role: a.role, action: sub.status, notes: note });
      commit(); return ok({ submission: sub });
    },
    markSeen(studentId) {
      let changed = false;
      [...state.submissions, ...state.rewardRequests, ...state.songs.map((x) => (x.by === studentId ? x : {}))].forEach((s) => { if ((s.studentId ?? s.by) === studentId && !s.seen) { s.seen = true; changed = true; } });
      if (changed) commit();
    },

    // ---------- PINs and lockout ----------
    createPin(studentId, pin) { // first login only
      const s = api.student(studentId);
      if (!s) return fail('Unknown student.');
      if (s.pin) return fail('This profile already has a PIN.');
      if (!/^\d{4}$/.test(pin)) return fail('A PIN is exactly 4 digits.');
      s.pin = pin; s.pinTries = 0; commit(); return ok();
    },
    setPin(actor, studentId, pin) { // staff set or reset (null) a PIN; this also unlocks
      const s = api.student(studentId);
      if (!s) return fail('Unknown student.');
      const err = guard(actor, 'students', s.cohortId); if (err) return fail(err);
      if (pin !== null && !/^\d{4}$/.test(pin)) return fail('A PIN is exactly 4 digits.');
      s.pin = pin; s.pinTries = 0; s.locked = false; commit(); return ok();
    },
    // 3 wrong PINs locks the profile until a site lead allows 3 more tries.
    tryPin(studentId, pin) {
      const s = api.student(studentId);
      if (!s) return fail('Unknown student.');
      if (s.locked) return { ok: false, locked: true, left: 0 };
      if (s.pin === pin) { if (s.pinTries) { s.pinTries = 0; commit(); } return ok(); }
      s.pinTries = (s.pinTries || 0) + 1;
      s.locked = s.pinTries >= MAX_TRIES;
      commit();
      return { ok: false, locked: s.locked, left: MAX_TRIES - s.pinTries };
    },
    unlock(actor, studentId) {
      const s = api.student(studentId);
      if (!s) return fail('Unknown student.');
      const err = guard(actor, 'students', s.cohortId); if (err) return fail(err);
      s.pinTries = 0; s.locked = false; commit(); return ok();
    },
    lockedStudents: (cohortIds) => state.students.filter((s) => s.locked && cohortIds.includes(s.cohortId)),
    // ---------- roster (used by the staff site; both sites share these students) ----------
    addStudent(actor, { id, first, last, cohortId }) {
      const code = clean(id, 20).toUpperCase();
      if (!clean(first, 40)) return fail('Student name is required');
      if (!api.cohort(cohortId)) return fail('Pick a class.');
      const err = guard(actor, null, cohortId); if (err) return fail(err);
      if (!/^[A-Z0-9-]{3,20}$/.test(code)) return fail('Type a student ID, like HMS-0499.');
      if (api.student(code)) return fail('That student ID is already used.');
      const s = { id: code, first: clean(first, 40), last: clean(last, 60), cohortId, color: PALETTE[state.students.length % PALETTE.length], pin: null, djName: '', pinTries: 0, locked: false };
      state.students.push(s); commit(); return ok({ student: s });
    },
    updateStudent(actor, studentId, { first, last, active, profile } = {}) {
      const s = api.student(studentId);
      if (!s) return fail('Unknown student.');
      const err = guard(actor, null, s.cohortId); if (err) return fail(err);
      if (first !== undefined && clean(first, 40)) { s.first = clean(first, 40); s.last = clean(last, 60); }
      if (active !== undefined) s.active = !!active;
      if (profile) s.profile = { ...s.profile, ...profile };
      commit(); return ok();
    },
    // Icons only use the safe colours in icons.js, so the white letter can always be read.
    setColor(actor, studentId, name) { // staff: one plain colour
      const s = api.student(studentId);
      if (!s) return fail('Unknown student.');
      const err = guard(actor, 'students', s.cohortId); if (err) return fail(err);
      if (!Object.hasOwn(COLORS, name)) return fail('Pick a colour.');
      s.icon = { ...iconOf(s), a: name, b: name }; commit(); return ok();
    },
    setLook(studentId, icon, djName) { // the student's own icon and DJ name
      const s = api.student(studentId);
      if (!s) return fail('Unknown student.');
      if (!goodIcon(icon)) return fail('Pick a texture and colors.');
      s.icon = { t: icon.t, a: icon.a, b: icon.b, n: icon.n }; s.color = NEON[icon.n];
      if (clean(djName, 40)) s.djName = clean(djName, 40);
      commit(); return ok();
    },

    // ---------- Song List: students suggest, staff check, approved songs can be used in challenges ----------
    song: (id) => state.songs.find((x) => x.id === id),
    songList: () => state.songs.filter((x) => x.status === 'approved').sort((a, b) => a.title.localeCompare(b.title)),
    songsOf: (studentId) => state.songs.filter((x) => x.by === studentId).sort((a, b) => b.at - a.at),
    songsWaiting: (cohortIds) => state.songs.filter((x) => x.status === 'pending' && cohortIds.includes(api.student(x.by)?.cohortId)).sort((a, b) => a.at - b.at),
    usableSongs: (ids) => [...new Set(Array.isArray(ids) ? ids : [])].filter((id) => api.song(id)?.status === 'approved'),
    // Checks a song's details. Returns { error } or { fields }. `full`: BPM, key and mood must be there (needed to go on the list).
    readSong(d = {}, { id, full = false } = {}) {
      const title = clean(d.title, 80), artist = clean(d.artist, 80), link = clean(d.link, 300), bpm = d.bpm ? Number(d.bpm) : null, energy = d.energy ? Number(d.energy) : null;
      const camelot = clean(d.camelot, 4).toUpperCase(), mood = clean(d.mood, 20);
      if (!title || !artist) return { error: 'Type the song title and the artist.' };
      if (bpm !== null && !(bpm >= 40 && bpm <= 240)) return { error: 'BPM is a number from 40 to 240.' };
      if (camelot && !/^(1[0-2]|[1-9])[AB]$/.test(camelot)) return { error: 'A Camelot key is 1–12 with A or B, like 8A.' };
      if (energy !== null && ![1, 2, 3, 4, 5].includes(energy)) return { error: 'Energy is 1 to 5.' };
      if (full && !(bpm && camelot && mood)) return { error: 'Fill in the BPM, Camelot key and mood first.' };
      if (link && !/^https:\/\/[^\s]+\.[^\s]+$/i.test(link)) return { error: 'The link should start with https://' };
      const key = (x) => `${x.title}|${x.artist}`.toLowerCase().replace(/[^\p{L}\p{N}|]+/gu, '');
      const same = state.songs.find((x) => x.id !== id && x.status !== 'denied' && key(x) === key({ title, artist }));
      if (same) return { error: same.status === 'approved' ? 'That song is already on the list.' : 'Someone already suggested that song. It’s waiting for approval.' };
      return { fields: { title, artist, mood, bpm, camelot, energy, genre: clean(d.genre, 30), goodFor: clean(d.goodFor, 40), link } };
    },
    suggestSong(studentId, d = {}) {
      if (!api.student(studentId)) return fail('Unknown student.');
      if (!d.clean) return fail('Listen to the whole song first, then tick the box.');
      if (api.songsOf(studentId).filter((x) => x.status === 'pending').length >= 5) return fail('You have 5 songs waiting. Let staff check those first.');
      const r = api.readSong(d); if (r.error) return fail(r.error);
      if (!r.fields.mood) return fail('Pick the mood.');
      const x = { id: newId('song'), ...r.fields, why: clean(d.why, 200), note: '', by: studentId, status: 'pending', at: now(), decidedAt: null, seen: true };
      state.songs.push(x); commit(); return ok({ song: x });
    },
    addSong(actor, d) { // staff: straight onto the list
      const err = guard(actor, 'songs'); if (err) return fail(err);
      const r = api.readSong(d, { full: true }); if (r.error) return fail(r.error);
      const x = { id: newId('song'), ...r.fields, why: '', note: '', by: null, staff: who(actor).id, status: 'approved', at: now(), decidedAt: now(), seen: true };
      state.songs.push(x); commit(); return ok({ song: x });
    },
    editSong(actor, id, d) { // staff fix a song's details; every class sees the change
      const x = api.song(id); if (!x) return fail('Unknown song.');
      const err = guard(actor, 'songs', api.student(x.by)?.cohortId); if (err) return fail(err);
      const r = api.readSong({ ...x, ...d }, { id, full: x.status === 'approved' }); if (r.error) return fail(r.error);
      Object.assign(x, r.fields); commit(); return ok({ song: x });
    },
    // `d`: details staff checked or filled in. A song only goes on the list with a BPM, key and mood.
    decideSong(actor, id, approve, note, d = {}) {
      const x = api.song(id); if (!x) return fail('Unknown song.');
      const err = guard(actor, 'songs', api.student(x.by)?.cohortId); if (err) return fail(err);
      if (x.status !== 'pending') return fail('That song was already decided.');
      note = clean(note, 300);
      if (!approve && !note) return fail('Write a short reason so the student knows why.');
      const r = approve ? api.readSong({ ...x, ...d }, { id, full: true }) : {}; if (r.error) return fail(r.error);
      Object.assign(x, r.fields, { status: approve ? 'approved' : 'denied', note, decidedAt: now(), seen: false, staff: who(actor).id });
      commit(); return ok({ song: x });
    },
    // Takes a song off the list. Work already turned in keeps showing it.
    removeSong(actor, id) {
      const x = api.song(id); if (!x) return fail('Unknown song.');
      const err = guard(actor, 'decide', api.student(x.by)?.cohortId); if (err) return fail(err);
      if (x.status !== 'approved') return fail('That song isn’t on the list.');
      Object.assign(x, { status: 'denied', note: 'Taken off the list by staff.', decidedAt: now(), seen: false }); commit(); return ok({ song: x });
    },

    // ---------- reward shop: requesting holds the points; approving spends them; denying gives them back ----------
    reward: (id) => state.rewards.find((r) => r.id === id),
    rewardStatus: (studentId, rewardId) => state.rewardRequests.some((r) => r.studentId === studentId && r.rewardId === rewardId && r.status === 'pending') ? 'pending' : 'open',
    rewardRequestsOf: (studentId) => state.rewardRequests.filter((r) => r.studentId === studentId).sort((a, b) => (b.decidedAt ?? b.requestedAt) - (a.decidedAt ?? a.requestedAt)),
    rewardRequestsIn(cohortIds, status) {
      const ids = new Set(api.studentsIn(cohortIds).map((s) => s.id));
      return state.rewardRequests.filter((r) => ids.has(r.studentId) && (status === 'pending' ? r.status === 'pending' : r.status !== 'pending'))
        .sort((a, b) => (status === 'pending' ? a.requestedAt - b.requestedAt : b.decidedAt - a.decidedAt));
    },
    requestReward(studentId, rewardId) {
      const rw = api.reward(rewardId);
      if (!api.student(studentId) || !rw) return fail('Unknown student or reward.');
      if (api.rewardStatus(studentId, rewardId) === 'pending') return fail('You already asked for this reward.');
      const w = api.wallet(studentId);
      if (w.available < rw.cost) return fail(`You need ${rw.cost - w.available} more points for this one.`);
      const req = { id: newId('r'), studentId, rewardId, cost: rw.cost, status: 'pending', requestedAt: now(), decidedAt: null, seen: true };
      state.rewardRequests.push(req); commit(); return ok({ request: req });
    },
    decideReward(actor, requestId, approve) {
      const r = state.rewardRequests.find((x) => x.id === requestId);
      if (!r) return fail('Unknown reward request.');
      const err = guard(actor, 'rewards', api.student(r.studentId)?.cohortId); if (err) return fail(err);
      if (r.status !== 'pending') return fail('That reward request was already handled.');
      if (approve && api.wallet(r.studentId).balance < r.cost) return fail('Not enough points left to approve this.');
      r.status = approve ? 'approved' : 'denied'; r.decidedAt = now(); r.seen = false; r.by = who(actor).id;
      commit(); return ok({ request: r });
    },
    addReward(actor, { name, cost, icon, blurb }) {
      const err = guard(actor, 'rewards'); if (err) return fail(err);
      name = clean(name, 80); cost = Number(cost);
      if (!name) return fail('Give the reward a name.');
      if (!Number.isInteger(cost) || cost < 1) return fail('Cost must be a whole number of points.');
      const rw = { id: newId('rw-'), name, cost, icon: clean(icon, 4) || '🎁', blurb: clean(blurb, 200) };
      state.rewards.push(rw); commit(); return ok({ id: rw.id });
    },

    // ---------- program setup (leads and managers) ----------
    addCategory(actor, { name, color, icon, blurb }) {
      const err = guard(actor, 'categories'); if (err) return fail(err);
      name = clean(name, 40);
      if (!name) return fail('Give the category a name.');
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cat';
      if (state.categories.some((c) => c.id === id)) return fail('That category already exists.');
      state.categories.push({ id, name, color: /^#[0-9a-f]{6}$/i.test(color) ? color : '#79e3af', icon: clean(icon, 4) || '⭐', blurb: clean(blurb, 200), active: true });
      commit(); return ok({ id });
    },
    toggleCategory(actor, id) {
      const err = guard(actor, 'categories'); if (err) return fail(err);
      const c = api.category(id); if (!c) return fail('Unknown category.');
      c.active = !c.active; commit(); return ok();
    },
    // Create (no id) or edit a challenge card and its turn-in rules.
    saveChallenge(actor, d = {}) {
      const err = guard(actor, 'cards'); if (err) return fail(err);
      const old = d.id ? api.challenge(d.id) : null;
      if (d.id && !old) return fail('Unknown challenge.');
      const num = Number(d.num), points = d.points === '' || d.points == null ? null : Number(d.points);
      const r = d.rules || {}, kind = ['text', 'file', 'both'].includes(r.kind) ? r.kind : 'text';
      const types = (r.types || []).filter((t) => FILE_TYPES[t]);
      const rules = {
        kind, prompt: clean(r.prompt, 400), types: kind === 'text' ? [] : types,
        maxMB: Number(r.maxMB) || 20, maxFiles: Number(r.maxFiles) || 1, songs: Number(r.songs) || 0,
        reflection: lines(r.reflection), checklist: lines(r.checklist),
        needsSelf: !!r.needsSelf, needsTutor: !!r.needsTutor, resubmit: !!r.resubmit, configured: !!r.configured,
      };
      const title = clean(d.title, 80);
      if (!title) return fail('Give the challenge a title.');
      if (!api.category(d.categoryId)) return fail('Pick a category.');
      if (!Number.isInteger(num) || num < 1) return fail('Card number must be a whole number.');
      if (state.challenges.some((c) => c.num === num && c.id !== old?.id)) return fail(`Card #${num} already exists.`);
      if (points != null && (!Number.isInteger(points) || points < 0 || points > 100)) return fail('Points must be a whole number from 0 to 100.');
      if (kind !== 'text' && !types.length) return fail('Pick at least one file type students can upload.');
      if (rules.maxMB < 1 || rules.maxMB > 500) return fail('Max file size must be 1–500 MB.');
      if (rules.maxFiles < 1 || rules.maxFiles > 10) return fail('Max files must be 1–10.');
      if (!Number.isInteger(rules.songs) || rules.songs < 0 || rules.songs > 10) return fail('Songs to pick must be 0–10.');
      if (rules.configured && points == null) return fail('Set the points before marking the card ready for students.');
      if (!rules.prompt) rules.prompt = kind === 'text' ? 'Describe what you did.' : 'Upload your work.';
      const fields = { num, title, categoryId: d.categoryId, desc: clean(d.desc, 400), icon: clean(d.icon, 4) || '⭐', points, format: clean(d.format, 20) || 'Independent', active: d.active !== false, rules };
      if (old) { Object.assign(old, fields); commit(); return ok({ id: old.id }); }
      const pad = 'ch' + String(num).padStart(2, '0'), id = api.challenge(pad) ? newId('ch') : pad;
      state.challenges.push({ id, ...fields }); commit(); return ok({ id });
    },
    addStaff(actor, { name, username, role, cohorts }) {
      const err = guard(actor, 'staff'); if (err) return fail(err);
      name = clean(name, 60); username = clean(username, 30).toLowerCase();
      if (!name || !username) return fail('Give a name and a username.');
      if (!ROLES[role]) return fail('Pick a role.');
      if (state.staff.some((s) => s.username === username)) return fail('That username is taken.');
      const list = role === 'manager' ? '*' : (cohorts || []).filter((c) => api.cohort(c));
      if (list !== '*' && !list.length) return fail('Pick at least one cohort.');
      const s = { id: newId('st-'), name, username, role, cohorts: list, active: true };
      state.staff.push(s); commit(); return ok({ id: s.id });
    },
    toggleStaff(actor, id) {
      const err = guard(actor, 'staff'); if (err) return fail(err);
      const s = api.staffMember(id); if (!s) return fail('Unknown staff member.');
      if (s.id === who(actor).id) return fail('You can’t switch off your own account.');
      s.active = !s.active; commit(); return ok();
    },

    // ---------- analytics, always computed from the submissions (never typed in) ----------
    stats(cohortIds) {
      const ids = new Set(cohortIds);
      const kids = state.students.filter((s) => ids.has(s.cohortId));
      const all = state.submissions.filter((x) => ids.has(x.cohortId));
      const ap = all.filter((x) => x.status === 'approved');
      const pts = (x) => api.challenge(x.challengeId)?.points || 0;
      const catOf = (x) => api.challenge(x.challengeId)?.categoryId;
      const open = state.challenges.filter(api.isOpen), openIds = new Set(open.map((c) => c.id));
      const avg = (a) => (a.length ? Math.round((a.reduce((n, v) => n + v, 0) / a.length) * 10) / 10 : null);
      const scoreAvg = (list, role) => avg(list.map((x) => x.scores?.[role]?.score).filter(Boolean));
      const pctOf = (k, a) => (k.length && open.length ? Math.round((a.filter((x) => openIds.has(x.challengeId)).length / (k.length * open.length)) * 100) : 0);
      const ptsOf = (list) => list.reduce((n, x) => n + pts(x), 0);
      return {
        students: kids.length, submissions: all.length, completed: ap.length,
        pending: all.filter((x) => x.status === 'pending').length, denied: all.filter((x) => x.status === 'denied').length,
        points: ptsOf(ap), completionPct: pctOf(kids, ap),
        byCategory: state.categories.map((c) => ({ label: `${c.icon} ${c.name}`, color: c.color, value: ap.filter((x) => catOf(x) === c.id).length })),
        byCard: [...state.challenges].sort((a, b) => a.num - b.num).map((c) => ({ label: `#${String(c.num).padStart(2, '0')} ${c.title}`, color: api.category(c.categoryId)?.color, value: ap.filter((x) => x.challengeId === c.id).length })),
        pointsByStudent: kids.map((s) => ({ label: `${s.first} ${s.last}`, color: s.color, value: ptsOf(ap.filter((x) => x.studentId === s.id)) })).sort((a, b) => b.value - a.value),
        byCohort: state.cohorts.filter((c) => ids.has(c.id)).map((c) => { const k = kids.filter((s) => s.cohortId === c.id), a = ap.filter((x) => x.cohortId === c.id);
          return { id: c.id, label: api.cohortLabel(c.id), students: k.length, completed: a.length, points: ptsOf(a), value: pctOf(k, a) }; }),
        bySchool: state.schools.filter((s) => state.cohorts.some((c) => c.school === s.code && ids.has(c.id)))
          .map((s) => ({ label: s.name, value: ptsOf(ap.filter((x) => api.cohort(x.cohortId)?.school === s.code)) })),
        avgScores: { self: avg(all.map((x) => x.selfRating).filter(Boolean)), ...Object.fromEntries(SCORE_ROLES.map((r) => [r, scoreAvg(all, r)])) },
        selfVsTutor: state.categories.map((c) => { const both = all.filter((x) => catOf(x) === c.id && x.selfRating && x.scores?.tutor);
          return { label: `${c.icon} ${c.name}`, self: avg(both.map((x) => x.selfRating)), tutor: scoreAvg(both, 'tutor'), n: both.length }; }),
      };
    },
  };
  return api;
}
