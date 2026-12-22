// ArtBeat staff site, DEMO version: a copy of public/app.js that runs without a server (see demo-api.js)
// and shares its students, staff accounts and sign-in with the challenge portal in portal/.
import { api as demoApi, store, resetDemo, DEMO_PASSWORD } from './demo-api.js';
import { ROLES } from './portal/store.js';

// ---- Program content from the staff training deck ----
const STATIONS = ['Practice/Skills', 'Curation', 'Performance', 'Design'];
const SKILLS = {
  'Practice/Skills': [
    'Feels the beat (nod, tap, move)', 'Counts bars 1-2-3-4, 2-2-3-4…', 'Hears song form changes (intro, verse, chorus…)',
    'Names controller parts (jog wheel, pitch fader, EQ, crossfader…)', 'Sets cues / hot cues on phrases',
    'Matches BPM (sync / pitch fader)', 'Uses EQ & filter in a mix', 'Plays a smooth transition',
  ],
  Curation: [
    'Finds student-friendly songs on a streaming service', 'Completes a Challenge Sheet (title, artist, words, audience, mood, BPM, key)',
    'Picks songs aligned by key & BPM', 'Adds approved songs to the school playlist folder',
  ],
  Performance: ['Performs a setlist for the group', 'Lunchtime event (Fun Friday)', 'End of Program Celebration', 'School Dance', 'Teacher & Staff Celebration'],
  Design: [
    'Logo ID activity', 'Brand kit chosen (colors, fonts, shapes)', 'Logo sketch drafted',
    'Logo digitized in Adobe', 'Merch designed / produced',
  ],
};
const MILESTONES = [
  [10, 'Challenge 1: Personal Setlist', '5 Raffle Tickets + AB T-shirt'],
  [15, 'Challenge 2: Lunchtime Event', 'Perform at lunch on Fun Friday'],
  [20, 'Challenge 3: Personal Setlist', '10 Raffle Tickets'],
  [30, 'Challenge 4: End of Program Celebration', 'Perform at the End of Program Celebration'],
  [45, 'Challenge 5: School Dance', 'Perform at the School Dance'],
  [60, 'Challenge 6: Teacher & Staff Celebration', '20 Raffle Tickets + AB Hat'],
];
const LEAVE_WARN_MIN = 10; // training scenario #4: don't wait until end of day

// ---- Helpers ----
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const now = () => new Date().toISOString().slice(0, 19).replace('T', ' '); // same format as SQLite datetime('now') (UTC)
const today = () => new Date().toISOString().slice(0, 10);
const minsSince = (t) => Math.round((Date.now() - Date.parse(t.replace(' ', 'T') + 'Z')) / 60000);
const local = (t) => (t ? new Date(t.replace(' ', 'T') + 'Z').toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '');
const safeLink = (u) => (/^https?:\/\//i.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">open</a>` : esc(u));
let ME = null;
let STUDENTS = [];

const api = demoApi;
const roleName = (r) => (r === 'admin' ? 'Program Manager (admin)' : ROLES[r]);
const classes = () => store.scope(ME.id).map((id) => [id, store.cohortLabel(id)]); // the classes I work with
const cardWork = (id) => ({ done: store.submissionsOf(id, 'approved').length, waiting: store.submissionsOf(id, 'pending').length });
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('show'), 2200);
}
const COLORS = ['#f0542d', '#2f5bea', '#6d3fe0', '#1f9d55', '#e0892a'];
const avatar = (name = '') => `<span class="avatar" style="background:${COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]}">${esc(name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase())}</span>`;
const studentName = (id) =>STUDENTS.find((s) => String(s.id) === String(id))?.name || '(removed)';
const loadStudents = async () => (STUDENTS = await api('students'));

// A field list drives both the add-form and the table columns.
// f = { k, label, type: text|textarea|select|date|number|student|checkbox, options, hide }
function input(f, v = '') {
  if (f.type === 'textarea') return `<textarea name="${f.k}" rows="2">${esc(v)}</textarea>`;
  if (f.type === 'select' || f.type === 'student') {
    const opts = f.type === 'student' ? STUDENTS.filter((s) => s.active !== '0').map((s) => [s.id, s.name]) : f.options.map((o) => (Array.isArray(o) ? o : [o, o]));
    return `<select name="${f.k}"><option value="">—</option>${opts.map(([val, txt]) => `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select>`;
  }
  if (f.type === 'checkbox') return `<input type="checkbox" name="${f.k}" ${v === '1' ? 'checked' : ''}>`;
  return `<input name="${f.k}" type="${f.type || 'text'}" value="${esc(v)}" ${f.required ? 'required' : ''}>`;
}
const formValues = (form, fields) => Object.fromEntries(fields.map((f) => [f.k, f.type === 'checkbox' ? (form[f.k].checked ? '1' : '0') : form[f.k].value.trim()]));

// Renders a "log" section: add form + table. opts: { studentId, where, actions(row) -> html, onAction, cols }
async function logSection(el, title, table, fields, opts = {}) {
  const query = new URLSearchParams(opts.where || {});
  if (opts.studentId) query.set('student_id', opts.studentId);
  const rows = await api(`${table}?${query}`);
  const formFields = fields.filter((f) => !f.noForm && !(opts.studentId && f.type === 'student'));
  const cols = fields.filter((f) => !f.hide && !(opts.studentId && f.type === 'student') && !(opts.where && f.k in opts.where)); // a column we filter on is the same in every row
  el.innerHTML = `<h3>${esc(title)} <span class="count">${rows.length}</span></h3>
    <details ${opts.open ? 'open' : ''}><summary>+ ${esc(opts.addLabel || 'Add')}</summary>
      <form class="grid">${formFields.map((f) => `<label>${esc(f.label)}${input(f, f.default?.() ?? '')}</label>`).join('')}
      <div><button>Save</button> <span class="err"></span></div></form></details>
    ${rows.length ? `<div class="tbl"><table><tr>${cols.map((f) => `<th>${esc(f.th || f.label)}</th>`).join('')}<th>Logged</th><th></th></tr>
    ${rows.map((r) => `<tr class="${opts.rowClass?.(r) || ''}">${cols.map((f) => `<td data-label="${esc(f.th || f.label)}">${
      f.type === 'student' ? `<a href="#/student/${esc(r[f.k])}">${esc(studentName(r[f.k]))}</a>`
      : f.type === 'checkbox' ? (r[f.k] === '1' ? '<span class="done">✔</span>' : '')
      : f.time ? local(r[f.k]) : f.link ? safeLink(r[f.k]) : esc(r[f.k])}</td>`).join('')}
      <td class="muted" data-label="Logged">${local(r.created_at)} · ${esc(r.created_by)}</td>
      <td class="actions">${opts.actions?.(r) || ''}${ME.role === 'admin' ? ` <button class="del" data-del="${r.id}" title="Delete" aria-label="Delete">✕</button>` : ''}</td></tr>`).join('')}</table></div>`
    : `<p class="empty">${esc(opts.empty || 'Nothing logged yet.')}</p>`}`;
  const form = el.querySelector('form');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const body = formValues(form, formFields);
    if (opts.studentId) body.student_id = opts.studentId;
    try { await api(table, 'POST', body); await logSection(el, title, table, fields, { ...opts, open: false }); opts.onChange?.(); toast('Saved'); }
    catch (err) { form.querySelector('.err').textContent = err.message; }
  };
  el.onclick = async (e) => {
    const b = e.target.closest('button[data-del], button[data-act]');
    if (!b) return;
    if (b.dataset.del && !confirm('Delete this record? This cannot be undone.')) return;
    try {
      if (b.dataset.del) await api(`${table}/${b.dataset.del}`, 'DELETE');
      else await opts.onAction(b.dataset.act, b.dataset.id);
      await logSection(el, title, table, fields, opts); opts.onChange?.();
      toast(b.dataset.del ? 'Deleted' : 'Updated');
    } catch (err) { alert(err.message); }
  };
}

// Field definitions shared by student pages and the all-students log pages.
const F = {
  behavior: [{ k: 'student_id', label: 'Student', type: 'student' }, { k: 'what', label: 'What happened', type: 'textarea' },
    { k: 'action_taken', label: 'Action taken', type: 'textarea' }, { k: 'parent_contacted', label: 'Parent contacted', type: 'checkbox' }],
  leave: [{ k: 'student_id', label: 'Student', type: 'student' }, { k: 'reason', label: 'Reason', type: 'select', options: ['Bathroom', 'Water', 'Nurse', 'Office', 'Picked up early', 'Other'] },
    { k: 'back_at', label: 'Back at', type: 'hidden' }],
  equipment: [{ k: 'item', label: 'Item (e.g. MacBook #3, SD card 12)', th: 'Item' }, { k: 'student_id', label: 'Checked out to', type: 'student' }, { k: 'returned_at', label: 'Returned', type: 'hidden' }],
  progress: [{ k: 'student_id', label: 'Student', type: 'student' }, { k: 'week', label: 'Week of', type: 'date', default: today },
    { k: 'station', label: 'Station', type: 'select', options: STATIONS }, { k: 'rating', label: 'Level (1-4)', type: 'select', options: ['1 Beginning', '2 Developing', '3 Proficient', '4 Advanced'] },
    { k: 'notes', label: 'Notes', type: 'textarea' }],
  songs: [{ k: 'student_id', label: 'Student', type: 'student' }, { k: 'title', label: 'Song title' }, { k: 'artist', label: 'Artist' }, { k: 'words', label: 'Descriptive words' },
    { k: 'audience', label: 'Audience' }, { k: 'mood', label: 'Intended mood' }, { k: 'bpm', label: 'BPM', type: 'number' }, { k: 'music_key', label: 'Key' },
    { k: 'approved', label: 'Tutor approved (clean, age appropriate)', th: 'Approved', type: 'checkbox' }],
  portfolio: [{ k: 'student_id', label: 'Student', type: 'student' }, { k: 'title', label: 'File / project' }, { k: 'station', label: 'Station', type: 'select', options: STATIONS },
    { k: 'link', label: 'Google Drive link', link: true }],
  reflections: [{ k: 'student_id', label: 'Student', type: 'student' }, { k: 'went_well', label: 'What I accomplished today', type: 'textarea' }, { k: 'goal_next', label: 'Goal for next session', type: 'textarea' }],
  rewards: [{ k: 'student_id', label: 'Student', type: 'student' }, { k: 'milestone', label: 'Reward given' }, { k: 'note', label: 'Note' }],
};
// "hidden" fields show in the table but not the add form.
for (const list of Object.values(F)) for (const f of list) if (f.type === 'hidden') { f.type = 'text'; f.noForm = true; f.time = true; }
const section = (el, title, table, opts) => logSection(el, title, table, F[table], opts);

const leaveOpts = {
  rowClass: (r) => (!r.back_at && minsSince(r.created_at) >= LEAVE_WARN_MIN ? 'warn' : ''),
  actions: (r) => {
    if (r.back_at) return '';
    const m = minsSince(r.created_at);
    return `<span class="pill ${m >= LEAVE_WARN_MIN ? 'red' : 'yellow'}">${m} min out</span> <button class="ok" data-act="back" data-id="${r.id}">✔ Back</button>`;
  },
  onAction: (act, id) => api(`leave/${id}`, 'PATCH', { back_at: now() }),
  addLabel: 'Sign a student out',
};
const equipOpts = {
  actions: (r) => (r.returned_at ? '' : `<button class="ok" data-act="return" data-id="${r.id}">✔ Returned</button>`),
  addLabel: 'Check out equipment',
  onAction: (act, id) => api(`equipment/${id}`, 'PATCH', { returned_at: now() }),
};

// ---- Pages ----
const pages = {
  async login() {
    $('#nav').hidden = true;
    const { needed } = await api('setup');
    $('#app').innerHTML = `<section class="login"><div class="logo"><span class="bars"><i></i><i></i><i></i><i></i></span>ARTBEAT</div>
      <h2>${needed ? 'Create the admin account' : 'Staff sign in'}</h2>
      <form class="grid">
        ${needed ? '<label>Your name<input name="name" required></label>' : ''}
        <label>Username<input name="username" autocomplete="username" required></label>
        <label>Password${needed ? ' (8+ characters)' : ''}<input name="password" type="password" autocomplete="${needed ? 'new-password' : 'current-password'}" required></label>
        <button>${needed ? 'Create admin' : 'Sign in'}</button><span class="err"></span></form>
      <h3 style="margin-top:1.5rem">Demo accounts</h3><p class="muted">Made-up staff. The password for all of them is <b>${DEMO_PASSWORD}</b>.</p>
      <div class="demo-accts">${store.state.staff.filter((s) => s.active).map((s) => `<button class="light" data-demo="${esc(s.username)}"><b>${esc(s.name)}</b><span class="muted">${ROLES[s.role]} · ${s.cohorts === '*' ? 'all classes' : esc(s.cohorts.join(', '))}</span></button>`).join('')}</div></section>`;
    $('.demo-accts').onclick = async (e) => { const b = e.target.closest('[data-demo]'); if (!b) return; await api('login', 'POST', { username: b.dataset.demo, password: DEMO_PASSWORD }); location.hash = '#/today'; route(); };
    const form = $('#app form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const b = { username: form.username.value.trim(), password: form.password.value };
      try {
        if (needed) await api('setup', 'POST', { ...b, name: form.name.value.trim() });
        await api('login', 'POST', b);
        location.hash = '#/today'; route();
      } catch (err) { form.querySelector('.err').textContent = err.message; }
    };
  },

  async today() {
    const [out, gear, duties] = await Promise.all([api('leave?back_at='), api('equipment?returned_at='), api(`duties?day=${today()}`)]);
    const late = out.filter((r) => minsSince(r.created_at) >= LEAVE_WARN_MIN).length;
    const hello = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';
    $('#app').innerHTML = `<h2>${hello}, ${esc(ME.name.split(' ')[0])}</h2>
      <div class="stats">
        <a class="stat ${late ? 'alert' : ''}" href="#/today"><b>${out.length}</b><span>out of the room${late ? ` · ${late} over ${LEAVE_WARN_MIN} min` : ''}</span></a>
        <a class="stat" href="#/today"><b>${gear.length}</b><span>devices checked out</span></a>
        <a class="stat" href="#/students"><b>${STUDENTS.filter((s) => s.active !== '0').length}</b><span>active students</span></a>
        <a class="stat" href="#/duties"><b>${duties.length}</b><span>duties today</span></a>
        <a class="stat" href="portal/#/staff/review"><b>${STUDENTS.reduce((n, s) => n + cardWork(s.id).waiting, 0)}</b><span>challenge cards waiting for review</span></a>
      </div>
      ${late ? `<p class="pill red">Someone has been out over ${LEAVE_WARN_MIN} minutes: tell the program manager now.</p>` : ''}
      <section id="out"></section><section id="gear"></section><section id="duty"></section>`;
    await section($('#out'), 'Out of the room', 'leave', { where: { back_at: '' }, ...leaveOpts, empty: 'Everyone is in the room.', onChange: () => pages.today() });
    await section($('#gear'), 'Equipment checked out', 'equipment', { where: { returned_at: '' }, ...equipOpts, empty: 'All equipment is put away.', onChange: () => pages.today() });
    $('#duty').innerHTML = `<h3>Today's responsibilities</h3>${duties.length ? `<div class="tbl"><table>${duties.map((d) => `<tr><td><b>${esc(d.staff_name)}</b></td><td>${esc(d.duty)}</td></tr>`).join('')}</table></div>` : '<p class="empty">None set yet. <a href="#/duties">Add duties</a></p>'}`;
  },

  async students() {
    await loadStudents();
    const fields = [{ k: 'name', label: 'Name', required: true }, { k: 'student_code', label: 'Student ID (e.g. HMS-0499)', required: true }, { k: 'cohort', label: 'School and class', type: 'select', options: classes() }];
    $('#app').innerHTML = `<h2>Students</h2>
      <section><details><summary>+ Add a student</summary><form class="grid">${fields.map((f) => `<label>${f.label}${input(f)}</label>`).join('')}<div><button>Add student</button> <span class="err"></span></div></form></details>
      <div class="toolbar"><input id="q" type="search" placeholder="Search by name or school…"><label><input type="checkbox" id="showOld"> Show inactive</label></div>
      <div class="cards" id="list"></div></section>`;
    const draw = () => {
      const q = $('#q').value.toLowerCase();
      const list = STUDENTS.filter((s) => ($('#showOld').checked || s.active !== '0') && `${s.name} ${s.school}`.toLowerCase().includes(q));
      $('#list').innerHTML = list.map((s) => `<a class="card" href="#/student/${s.id}">${avatar(s.name)}<div><b>${esc(s.name)}</b>
        <div class="muted">${esc(store.cohortLabel(s.cohort))}${s.active === '0' ? ' · inactive' : ''}</div><div class="muted">🎴 ${cardWork(s.id).done} cards done${cardWork(s.id).waiting ? ` · ${cardWork(s.id).waiting} waiting` : ''}</div></div></a>`).join('')
        || `<p class="empty">${STUDENTS.length ? 'No students match that search.' : 'No students yet. Add your first one above.'}</p>`;
    };
    $('#q').oninput = $('#showOld').onchange = draw; draw();
    const form = $('#app form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      try { const { id } = await api('students', 'POST', formValues(form, fields)); location.hash = `#/student/${id}`; }
      catch (err) { form.querySelector('.err').textContent = err.message; }
    };
  },

  async student(id) {
    await loadStudents();
    const s = STUDENTS.find((x) => String(x.id) === id);
    if (!s) { $('#app').innerHTML = '<p>Student not found.</p>'; return; }
    const profile = [{ k: 'name', label: 'Name' }, { k: 'grade', label: 'Grade' }, { k: 'guardian', label: 'Guardian contact' },
      { k: 'tshirt_size', label: 'T-shirt size', type: 'select', options: ['YS', 'YM', 'YL', 'S', 'M', 'L', 'XL', 'XXL'] }, { k: 'drive_folder', label: 'Google Drive folder link' },
      { k: 'brand_colors', label: 'Brand kit: colors' }, { k: 'brand_fonts', label: 'Brand kit: fonts' }, { k: 'brand_shapes', label: 'Brand kit: shapes' },
      { k: 'notes', label: 'Notes', type: 'textarea' }, { k: 'active', label: 'Active', type: 'select', options: ['1', '0'] }];
    const parts = [['cards', 'Challenge cards'], ['mile', 'Milestones'], ['skills', 'Skills'], ['songs', 'Songs'], ['prog', 'Progress'], ['port', 'Portfolio'],
      ['refl', 'Reflections'], ['beh', 'Behavior'], ['leave', 'Leave'], ['rew', 'Rewards'], ['profile', 'Profile']];
    $('#app').innerHTML = `<p><a href="#/students">← All students</a></p>
      <div class="head">${avatar(s.name)}<div><h2>${esc(s.name)}</h2><div class="muted">${[s.id, store.cohortLabel(s.cohort), s.grade && `Grade ${s.grade}`, s.tshirt_size && `Shirt ${s.tshirt_size}`].filter(Boolean).map(esc).join(' · ')}</div></div>
        ${s.drive_folder && /^https?:\/\//i.test(s.drive_folder) ? `<a class="btn light" href="${esc(s.drive_folder)}" target="_blank" rel="noopener">Open Drive folder ↗</a>` : ''}</div>
      <div class="jump">${parts.map(([k, label]) => `<a href="#" data-jump="${k}">${label}</a>`).join('')}</div>
      ${parts.map(([k]) => `<section id="${k}"></section>`).join('')}`;
    $('.jump').onclick = (e) => { const a = e.target.closest('[data-jump]'); if (!a) return; e.preventDefault(); $('#' + a.dataset.jump).scrollIntoView({ behavior: 'smooth' }); };
    $('#profile').innerHTML = `<h3>Profile & brand kit</h3><form class="grid" id="prof">${profile.map((f) => `<label>${f.label}${input(f, f.k === 'active' ? (s.active ?? '1') : s[f.k])}</label>`).join('')}
        <div><button>Save profile</button> <span class="err"></span></div></form>`;
    const form = $('#prof');
    form.onsubmit = async (e) => {
      e.preventDefault();
      try { await api(`students/${id}`, 'PATCH', formValues(form, profile)); toast('Profile saved'); await loadStudents(); }
      catch (err) { form.querySelector('.err').textContent = err.message; }
    };
    const waiting = store.submissionsOf(id, 'pending'), w = store.wallet(id);
    $('#cards').innerHTML = `<h3>Challenge cards <span class="count">${cardWork(id).done} done</span></h3>
      ${store.activeCategories().map((c) => { const p = store.progress(id, c.id); return `<h4>${esc(c.name)} <span class="bar" style="max-width:160px"><i style="width:${p.pct}%"></i></span> ${p.done}/${p.total}</h4>`; }).join('')}
      <p class="muted">${waiting.length ? `Waiting for review: ${waiting.map((x) => `<a href="portal/#/staff/review/${esc(x.id)}">${esc(store.challenge(x.challengeId)?.title)}</a>`).join(', ')} · ` : ''}🎟 ${w.balance} points to spend</p>
      <a class="btn light" href="portal/#/staff/students/${esc(id)}">Open in the challenge portal</a>`;
    await drawSkills(id);
    const drawMile = async () => {
      const [songs, rewards] = await Promise.all([api(`songs?student_id=${id}&approved=1`), api(`rewards?student_id=${id}`)]);
      const given = new Set(rewards.map((r) => r.milestone));
      const n = songs.length, next = MILESTONES.find(([goal]) => goal > n);
      const prev = [...MILESTONES].reverse().find(([goal]) => goal <= n)?.[0] || 0;
      $('#mile').innerHTML = `<h3>Challenge milestones <span class="count">${n} approved songs</span></h3>
        ${next ? `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .75rem;margin:.25rem 0 .75rem"><div class="bar" style="min-width:160px"><i style="width:${Math.round(((n - prev) / (next[0] - prev)) * 100)}%"></i></div>
          <span class="muted"><b>${next[0] - n}</b> more for <b>${esc(next[1].split(': ')[1])}</b> (${esc(next[2])})</span></div>` : '<p class="done">All six challenges complete!</p>'}
        <div class="tbl keep"><table><tr><th>Songs</th><th>Challenge & incentive</th><th></th></tr>
        ${MILESTONES.map(([goal, name, prize]) => `<tr><td><b>${goal}</b></td><td>${esc(name)}<div class="muted">${esc(prize)}</div></td><td class="actions">${given.has(name) ? '<span class="pill green">✔ Given</span>'
          : n >= goal ? `<button class="ok" data-give="${esc(name)}">🎉 Mark given</button>` : `<span class="muted">${goal - n} to go</span>`}</td></tr>`).join('')}</table></div>`;
      $('#mile').onclick = async (e) => {
        const b = e.target.closest('button[data-give]');
        if (!b) return;
        await api('rewards', 'POST', { student_id: id, milestone: b.dataset.give, note: MILESTONES.find((m) => m[1] === b.dataset.give)[2] });
        await drawMile(); await section($('#rew'), 'Rewards given', 'rewards', { studentId: id }); toast('Reward recorded');
      };
    };
    await drawMile();
    await section($('#songs'), 'Setlist / Challenge Sheet songs', 'songs', { studentId: id, onChange: drawMile, addLabel: 'Add a song',
      actions: (r) => (r.approved === '1' ? '' : `<button class="ok" data-act="approve" data-id="${r.id}">Approve</button>`),
      onAction: (act, rid) => api(`songs/${rid}`, 'PATCH', { approved: '1' }) });
    await section($('#prog'), 'Weekly progress', 'progress', { studentId: id, addLabel: 'Add this week', empty: 'No progress notes yet. Add one at least once a week.' });
    await section($('#port'), 'Portfolio files', 'portfolio', { studentId: id, addLabel: 'Add a Drive link' });
    await section($('#refl'), 'Closing reflections', 'reflections', { studentId: id, addLabel: 'Add reflection' });
    await section($('#beh'), 'Behavior log', 'behavior', { studentId: id, addLabel: 'Log behavior' });
    await section($('#leave'), 'Temporary leave log', 'leave', { studentId: id, ...leaveOpts });
    await section($('#rew'), 'Rewards given', 'rewards', { studentId: id });
  },

  async logs() {
    await loadStudents();
    $('#app').innerHTML = `<h2>Program logs</h2><p class="muted">Every student, newest first.</p><section id="l1"></section><section id="l2"></section><section id="l3"></section><section id="l4"></section>`;
    await section($('#l1'), 'Temporary leave log', 'leave', leaveOpts);
    await section($('#l2'), 'Equipment check-out', 'equipment', equipOpts);
    await section($('#l3'), 'Student behavior log', 'behavior', {});
    await section($('#l4'), 'Weekly progress (all)', 'progress', {});
  },

  async duties() {
    $('#app').innerHTML = `<h2>Daily responsibilities</h2><section id="d"></section>`;
    await logSection($('#d'), 'Duties', 'duties', [{ k: 'day', label: 'Day', type: 'date', default: today }, { k: 'staff_name', label: 'Staff member' },
      { k: 'duty', label: 'Responsibility (e.g. Practice station, SD card uploads)' }], { addLabel: 'Add a duty', empty: 'No duties yet.' });
  },

  async training() {
    $('#app').innerHTML = await (await fetch('training.html')).text();
  },

  async staff() {
    if (ME.role !== 'admin') { $('#app').innerHTML = '<p>Admins only.</p>'; return; }
    const users = await api('users');
    $('#app').innerHTML = `<h2>Staff accounts</h2>
      <section><h3>Accounts <span class="count">${users.length}</span></h3>
      <details><summary>+ Add staff member</summary><form class="grid" id="add">
        <label>Name<input name="name" required></label><label>Username<input name="username" required></label>
        <label>Role<select name="role">${['tutor', 'coach', 'lead', 'admin'].map((r) => `<option value="${r}">${roleName(r)}</option>`).join('')}</select></label>
        <fieldset><legend>Classes (program managers see all)</legend>${store.state.cohorts.map((c) => `<label class="check"><input type="checkbox" name="cohorts" value="${c.id}"> ${esc(store.cohortLabel(c.id))}</label>`).join('')}</fieldset>
        <p class="muted">Demo accounts all use the password <b>${DEMO_PASSWORD}</b>.</p><div><button>Add</button> <span class="err"></span></div></form></details>
      <div class="tbl"><table><tr><th>Name</th><th>Username</th><th>Role</th><th>Classes</th><th>Status</th><th></th></tr>
      ${users.map((u) => `<tr><td><b>${esc(u.name)}</b></td><td>${esc(u.username)}</td><td>${roleName(u.role)}</td><td>${u.cohorts === '*' ? 'All' : esc(u.cohorts.join(', '))}</td>
        <td>${u.active ? '<span class="pill green">Active</span>' : '<span class="pill red">Disabled</span>'}</td>
        <td class="actions"><button class="light" data-u="${u.id}" data-a="${u.active ? 0 : 1}">${u.active ? 'Disable' : 'Enable'}</button></td></tr>`).join('')}</table></div></section>`;
    const form = $('#add');
    form.onsubmit = async (e) => {
      e.preventDefault();
      try { const fd = new FormData(form); await api('users', 'POST', { ...Object.fromEntries(fd), cohorts: fd.getAll('cohorts') }); pages.staff(); }
      catch (err) { form.querySelector('.err').textContent = err.message; }
    };
    $('#app table').onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      try {
        if (b.dataset.u) await api(`users/${b.dataset.u}`, 'PATCH', { active: Number(b.dataset.a) });
        await pages.staff(); toast('Updated');
      } catch (err) { alert(err.message); }
    };
  },
};

async function drawSkills(id) {
  const done = await api(`skills?student_id=${id}`);
  const has = new Map(done.map((d) => [d.skill, d]));
  const el = $('#skills');
  const total = Object.values(SKILLS).flat().length;
  el.innerHTML = `<h3>Station skills <span class="count">${done.length} / ${total}</span></h3>` + STATIONS.map((st) => {
    const got = SKILLS[st].filter((sk) => has.has(`${st}: ${sk}`)).length;
    return `<h4>${st} <span class="bar" style="max-width:120px"><i style="width:${Math.round((got / SKILLS[st].length) * 100)}%"></i></span> ${got}/${SKILLS[st].length}</h4><div class="skills">
    ${SKILLS[st].map((sk) => { const key = `${st}: ${sk}`, d = has.get(key);
      return `<label><input type="checkbox" data-skill="${esc(key)}" ${d ? `checked data-id="${d.id}"` : ''}><span>${esc(sk)}${d ? `<span class="muted">${local(d.created_at)} · ${esc(d.created_by)}</span>` : ''}</span></label>`; }).join('')}</div>`;
  }).join('');
  el.onchange = async (e) => {
    const cb = e.target;
    try {
      if (cb.checked) await api('skills', 'POST', { student_id: id, skill: cb.dataset.skill });
      else await api(`skills/${cb.dataset.id}`, 'DELETE');
    } catch (err) { alert(err.message); }
    drawSkills(id);
  };
}

async function route() {
  const [, page = 'today', arg] = location.hash.split('/');
  if (page === 'login') return pages.login();
  try { ME = ME || (await api('me')); } catch { return pages.login(); }
  $('#nav').hidden = false;
  $('#who').textContent = `${ME.name} · ${roleName(ME.role)}`;
  $('#staffLink').hidden = ME.role !== 'admin';
  for (const a of document.querySelectorAll('nav a')) a.classList.toggle('active', a.getAttribute('href') === `#/${page === 'student' ? 'students' : page}`);
  try {
    await loadStudents(); // the portal may have changed them
    await (pages[page] || pages.today)(arg);
  } catch (err) { $('#app').innerHTML = `<p class="err">${esc(err.message)}</p>`; }
}
$('#logout').onclick = async () => { await api('logout', 'POST').catch(() => {}); ME = null; STUDENTS = []; location.hash = '#/login'; };
$('#reset').onclick = () => { if (confirm('Put all the sample data back? This clears what you changed in this browser.')) { resetDemo(); location.hash = '#/login'; location.reload(); } };
window.onhashchange = route;
route();
setInterval(() => { if (location.hash.startsWith('#/today') && !document.querySelector('details[open]')) route(); }, 60000); // keep "minutes out" fresh
