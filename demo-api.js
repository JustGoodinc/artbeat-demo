// In-browser stand-in for the staff site's server (server.js), so the demo runs as plain files, e.g. on GitHub Pages.
// Same calls and rules as the server: api(path, method, body) -> data, or throws Error(message).
// Students and staff accounts come from the challenge portal's store, so both sites share one list and one sign-in.
// Everything else (logs, skills, songs...) is kept in this browser's localStorage. Sample data only.
import { createStore } from './portal/store.js';
import { DEMO_PASSWORD } from './portal/data.js';
import { iconOf } from './portal/icons.js';

export { DEMO_PASSWORD };
export const store = createStore();
export const KEY = 'ab357-staffsite-v1', STAFF_KEY = 'ab357-staff'; // STAFF_KEY is the portal's sign-in key (per tab)

// Same whitelist as TABLES in server.js (students live in the portal store instead).
const TABLES = {
  progress: ['student_id', 'week', 'station', 'rating', 'notes'],
  skills: ['student_id', 'skill'],
  songs: ['student_id', 'title', 'artist', 'words', 'audience', 'mood', 'bpm', 'music_key', 'approved'],
  portfolio: ['student_id', 'title', 'station', 'link'],
  behavior: ['student_id', 'what', 'action_taken', 'parent_contacted'],
  leave: ['student_id', 'reason', 'back_at'],
  equipment: ['item', 'student_id', 'returned_at'],
  reflections: ['student_id', 'went_well', 'goal_next'],
  rewards: ['student_id', 'milestone', 'note'],
  duties: ['day', 'staff_name', 'duty'],
};
const PROFILE = ['grade', 'guardian', 'tshirt_size', 'drive_folder', 'brand_colors', 'brand_fonts', 'brand_shapes', 'notes']; // kept on the portal's student record
const sqlTime = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');

let db = load();
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.v === 1) return d; } catch {}
  return sampleLogs();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* private window: keep working in memory */ } };
addEventListener('storage', (e) => { if (e.key?.startsWith('ab357-portal')) store.reload(); if (e.key === KEY) db = load(); });

// A few made-up entries so Today, Logs, Songs and Milestones aren't empty.
function sampleLogs() {
  let id = 1;
  const rows = (list, fields) => list.map(([mins, by, ...v]) => ({ id: id++, ...Object.fromEntries(fields.map((f, i) => [f, v[i] ?? null])), created_at: sqlTime(Date.now() - mins * 6e4), created_by: by }));
  const J = 'Jordan Lee', D = 'Dana Cruz', DAY = 1440, day = new Date().toISOString().slice(0, 10), wk = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10);
  const song = (n, i, ok) => [DAY * (12 - i), J, 'HMS-0412', n, 'Sample Artist', 'bright, steady', 'Middle school', 'Happy', String(96 + i * 4), 'C major', ok];
  return { v: 1, seq: 1000, tables: {
    songs: rows(['Morning Bell', 'Locker Bounce', 'Rainy Bus Ride', 'Friday Shine', 'Gym Echo', 'Paper Planes Up', 'Hallway Glow', 'Snack Break', 'Library Whisper', 'Final Bell'].map((n, i) => song(n, i, '1')).concat([song('Lunch Table Loop', 10, '0')]), TABLES.songs),
    skills: rows([[DAY * 9, J, 'HMS-0412', 'Practice/Skills: Feels the beat (nod, tap, move)'], [DAY * 9, J, 'HMS-0412', 'Practice/Skills: Counts bars 1-2-3-4, 2-2-3-4…'], [DAY * 6, J, 'HMS-0412', 'Curation: Picks songs aligned by key & BPM'], [DAY * 5, J, 'HMS-0436', 'Design: Logo ID activity']], TABLES.skills),
    progress: rows([[DAY * 3, J, 'HMS-0412', wk, 'Practice/Skills', '3 Proficient', 'Clean transitions with sync off.'], [DAY * 3, J, 'HMS-0436', wk, 'Design', '4 Advanced', 'Logo digitized and printed.'], [DAY * 3, J, 'HMS-0442', wk, 'Curation', '2 Developing', 'Finding key matches with help.']], TABLES.progress),
    portfolio: rows([[DAY * 4, J, 'HMS-0436', 'Logo sketch (sample)', 'Design', '']], TABLES.portfolio),
    behavior: rows([[DAY * 2, D, 'HMS-0453', 'Talked over the demo twice.', 'Quiet reminder, moved seats.', '0']], TABLES.behavior),
    leave: rows([[4, J, 'HMS-0431', 'Water', null], [DAY * 1, J, 'HMS-0458', 'Bathroom', sqlTime(Date.now() - DAY * 6e4 + 5 * 6e4)]], TABLES.leave),
    equipment: rows([[30, J, 'MacBook #3', 'HMS-0412', null], [DAY * 1, J, 'SD card 12', 'HMS-0436', sqlTime(Date.now() - DAY * 6e4 + 60 * 6e4)]], TABLES.equipment),
    reflections: rows([[DAY * 2, J, 'HMS-0412', 'Finished my setlist order.', 'Practice the drop on song 4.']], TABLES.reflections),
    rewards: [],
    duties: rows([[60, D, day, 'Jordan Lee', 'Practice station'], [60, D, day, 'Marcus Bell', 'Design station + SD card uploads']], TABLES.duties),
  } };
}

// ---- who is signed in ----
const toUser = (s) => ({ id: s.id, name: s.name, username: s.username, role: s.role === 'manager' ? 'admin' : s.role, active: s.active ? 1 : 0, cohorts: s.cohorts });
const current = () => { const s = store.staffMember(sessionStorage.getItem(STAFF_KEY)); return s?.active ? s : null; };

// ---- students: one list, shared with the portal ----
const toRow = (s) => ({ ...Object.fromEntries(PROFILE.map((k) => [k, s.profile?.[k] ?? ''])), id: s.id, name: `${s.first} ${s.last}`.trim(),
  icon: iconOf(s), school: store.school(store.cohort(s.cohortId)?.school)?.name || '', cohort: s.cohortId, active: s.active === false ? '0' : '1' });
const splitName = (n) => { const [first, ...rest] = String(n || '').trim().split(/\s+/); return { first, last: rest.join(' ') }; };

export async function api(path, method = 'GET', body = {}) {
  const [route, query] = path.split('?'), [table, id] = route.split('/');
  const fail = (msg) => { throw new Error(msg); };

  if (table === 'setup') return { needed: false };
  if (table === 'login') {
    const r = store.staffLogin(body.username, body.password);
    if (!r.ok) fail('Wrong username or password');
    sessionStorage.setItem(STAFF_KEY, r.staff.id);
    return { ok: true };
  }
  const me = current();
  if (!me) { if (table !== 'me') location.hash = '#/login'; fail('Sign in first'); }
  const admin = me.role === 'manager';
  if (table === 'logout') { sessionStorage.removeItem(STAFF_KEY); return { ok: true }; }
  if (table === 'me') return toUser(me);

  if (table === 'users') { // staff accounts (program manager only)
    if (!admin) fail('Admins only');
    if (method === 'GET') return store.state.staff.map(toUser);
    const r = method === 'POST' ? store.addStaff(me, { ...body, role: body.role === 'admin' ? 'manager' : body.role }) : store.toggleStaff(me, id);
    return r.ok ? { ok: true } : fail(r.error);
  }

  const mine = new Set(store.scope(me)); // the classes this person works with
  if (table === 'students') {
    if (method === 'GET') return store.studentsIn([...mine]).map(toRow).sort((a, b) => a.name.localeCompare(b.name));
    if (method === 'POST') {
      const r = store.addStudent(me, { id: body.student_code, ...splitName(body.name), cohortId: body.cohort });
      return r.ok ? { id: r.student.id } : fail(r.error);
    }
    if (method === 'PATCH') {
      const r = store.updateStudent(me, id, { ...(body.name ? splitName(body.name) : {}), ...('active' in body ? { active: body.active !== '0' } : {}),
        profile: Object.fromEntries(PROFILE.filter((k) => k in body).map((k) => [k, String(body[k] ?? '').slice(0, 5000)])) });
      return r.ok ? { ok: true } : fail(r.error);
    }
    fail('Not allowed');
  }

  const cols = TABLES[table] || fail('Not found'), rows = db.tables[table];
  const visible = (r) => !r.student_id || (store.student(r.student_id) && mine.has(store.student(r.student_id).cohortId));
  if (method === 'GET') {
    const f = [...new URLSearchParams(query || '')].filter(([k]) => k === 'since' || cols.includes(k));
    return rows.filter((r) => visible(r) && f.every(([k, v]) => (k === 'since' ? r.created_at >= v : v === '' ? !r[k] : String(r[k] ?? '') === v)))
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
  }
  const clean = Object.fromEntries(cols.filter((c) => c in body).map((c) => [c, body[c] == null ? null : String(body[c]).slice(0, 5000)]));
  if (method === 'POST') {
    if (!['duties', 'equipment'].includes(table) && !clean.student_id) fail('Pick a student');
    if (clean.student_id && !visible(clean)) fail('That student isn’t in your classes.');
    if (table === 'skills' && rows.some((r) => r.student_id === clean.student_id && r.skill === clean.skill)) fail('Already recorded');
    const row = { id: ++db.seq, ...Object.fromEntries(cols.map((c) => [c, null])), ...clean, created_at: sqlTime(), created_by: me.name };
    rows.push(row); save(); return { id: row.id };
  }
  const row = rows.find((r) => String(r.id) === id && visible(r)) || fail('Not found');
  if (method === 'PATCH') { Object.assign(row, clean); save(); return { ok: true }; }
  if (method === 'DELETE') {
    if (!admin && table !== 'skills') fail('Only an admin can delete records'); // same rule as the server: logs can't silently vanish
    db.tables[table] = rows.filter((r) => r !== row); save(); return { ok: true };
  }
  fail('Not allowed');
}

export function resetDemo() {
  store.reset(); localStorage.removeItem(KEY); sessionStorage.clear();
  indexedDB.deleteDatabase('ab357-files'); // uploaded work files
  db = load();
}
