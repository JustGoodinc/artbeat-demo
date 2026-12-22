// Staff portal: demo login with roles, one central review area, students, analytics, rewards, card management.
// Buttons a role can't use are hidden here, AND the store refuses the action (see store.js guard()).
import { MAX_TRIES, ROLES, SCORE_ROLES } from './store.js';
import { FILE_TYPES } from './data.js';
import { COLORS, iconOf } from './icons.js';
import { store, ui, esc, COIN, rewardIcon, fmtDate, ago, fullName, avatar, chip, DECIDED, pts, num2, catIcon, staffMe, bar, progressRow, hbars, workView, typesLabel, SELF_LABELS, SCORE_LABELS } from './shared.js';
import { sideMenu, loginView } from './frame.js';
import { songFields, songTags, songSearch, songKey, listenLink } from './songs.js';

const cohortsNow = (a) => (ui.cohort && store.inScope(a, ui.cohort) ? [ui.cohort] : store.scope(a));
const subsNow = (a) => { const ids = new Set(cohortsNow(a)); return store.state.submissions.filter((x) => ids.has(x.cohortId)); };
const cohortTag = (id) => { const c = store.cohort(id); return `<span class="tag2">${esc(c?.school.toUpperCase())} ’${String(c?.year).slice(2)}</span>`; };
const scoreCell = (x, r) => (x.scores[r] ? `<b class="sc s${x.scores[r].score}">${x.scores[r].score}</b>` : '<span class="sub small">—</span>');
const STAGE = { tutor: 'Waiting for tutor', lead: 'Ready for lead' };

// ---------- login ----------
export const viewLogin = () => loginView(store);

// ---------- frame ----------
function staffShell(a, page, inner) {
  const scope = store.scope(a);
  return `<div class="staff">${sideMenu(store, a, 'c/' + page, { ids: cohortsNow(a) })}
    <main class="smain"><div class="scopebar"><label>Viewing <select data-act="cohort-filter">${scope.length > 1 ? `<option value="">All my cohorts (${scope.length})</option>` : ''}${scope.map((id) => `<option value="${id}" ${ui.cohort === id ? 'selected' : ''}>${esc(store.cohortLabel(id))}</option>`).join('')}</select></label></div>${inner}</main></div>`;
}

// ---------- dashboard ----------
export function viewDashboard(a) {
  const ids = cohortsNow(a), st = store.stats(ids), pend = subsNow(a).filter((x) => x.status === 'pending');
  const todo = a.role === 'tutor' ? pend.filter((x) => !x.scores.tutor) : a.role === 'coach' ? pend.filter((x) => !x.scores.coach) : pend.filter((x) => store.stage(x) === 'lead');
  const stat = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
  const locked = store.can(a, 'students') ? store.lockedStudents(ids) : [], rq = store.can(a, 'rewards') ? store.rewardRequestsIn(ids, 'pending') : [];
  return staffShell(a, 'dashboard', `<h1>Dashboard</h1>
    <div class="stats">${stat(st.students, 'Students')}${stat(st.pending, 'Waiting for review')}${stat(st.completed, 'Completed challenges')}${stat(st.points, 'Points earned')}${stat(st.completionPct + '%', 'Completion rate')}${store.can(a, 'rewards') ? stat(rq.length, 'Reward requests') : ''}</div>
    ${locked.length ? `<section class="panel alert"><h2>🔒 Locked out (${locked.length})</h2><p class="sub small">These students used all ${MAX_TRIES} PIN tries. Check it’s really them, then allow ${MAX_TRIES} more.</p>
      <ul class="subs">${locked.map((s) => `<li class="subrow">${avatar(s)}<div class="who2"><a href="#/staff/students/${esc(s.id)}"><b>${esc(fullName(s))}</b></a><span class="mono">${esc(s.id)} ${cohortTag(s.cohortId)}</span></div>
        <div class="acts"><button class="approve" data-act="unlock" data-id="${esc(s.id)}">ALLOW ${MAX_TRIES} MORE TRIES</button></div></li>`).join('')}</ul></section>` : ''}
    <section class="panel"><div class="ph"><h2>Needs your review (${todo.length})</h2><a href="#/staff/review">Open Submission Review →</a></div>
      ${todo.length ? queueTable(todo.slice(0, 6)) : '<p class="empty">Nothing waiting for you. 🎉</p>'}</section>
    ${rq.length ? `<section class="panel"><div class="ph"><h2>Reward requests</h2><a href="#/staff/rewards">See all →</a></div><ul class="subs">${rq.slice(0, 3).map((x) => rewardRow(a, x)).join('')}</ul></section>` : ''}
    <section class="panel"><div class="ph"><h2>Completed challenges by category</h2><a href="#/staff/analytics">All charts →</a></div>${hbars(st.byCategory, { empty: 'No completed challenges yet.' })}</section>`);
}

// ---------- central submission review ----------
function queueTable(list) {
  return `<div class="tablewrap"><table class="queue"><thead><tr><th>Student</th><th>School · year</th><th>Card</th><th>Tutor</th><th>Sent</th><th>Status</th><th title="Tutor score">Tutor</th><th title="Coach score">Coach</th><th title="Site lead score">Lead</th><th title="Program manager score">Mgr</th></tr></thead><tbody>
    ${list.map((x) => { const s = store.student(x.studentId), c = store.challenge(x.challengeId), cat = store.category(c?.categoryId);
      return `<tr data-act="open-sub" data-id="${x.id}" tabindex="0"><td><span class="cell-who">${avatar(s, 'sm')}<span><a href="#/staff/review/${x.id}">${esc(fullName(s))}</a><br><span class="mono small">${esc(s.id)}</span></span></span></td>
        <td>${cohortTag(x.cohortId)}</td><td><b>#${num2(c)}</b> ${esc(c.title)}<br><span class="sub small"><span class="dot" style="--c:${esc(cat?.color)}"></span>${esc(cat?.name)}</span></td>
        <td>${esc(store.staffMember(x.tutorId)?.name || '—')}</td><td>${fmtDate(x.submittedAt)}<br><span class="sub small">${ago(x.submittedAt)}</span></td>
        <td>${x.status === 'pending' ? chip('pending', STAGE[store.stage(x)]) : chip(x.status, DECIDED[x.status])}</td>
        ${SCORE_ROLES.map((r) => `<td class="center">${scoreCell(x, r)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`;
}
export function viewReview(a) {
  const f = ui.rf, q = f.q.trim().toLowerCase();
  const list = subsNow(a).filter((x) => {
    const c = store.challenge(x.challengeId), s = store.student(x.studentId);
    return (f.status === 'all' || (f.status === 'tutor' ? x.status === 'pending' && store.stage(x) === 'tutor' : f.status === 'lead' ? x.status === 'pending' && store.stage(x) === 'lead' : x.status === f.status))
      && (!f.cat || c?.categoryId === f.cat) && (!f.card || x.challengeId === f.card) && (!f.tutor || x.tutorId === f.tutor)
      && (!q || `${fullName(s)} ${s.id} ${x.djName}`.toLowerCase().includes(q));
  }).sort((x, y) => (f.status === 'pending' || f.status === 'tutor' || f.status === 'lead' ? x.submittedAt - y.submittedAt : (y.decidedAt ?? y.submittedAt) - (x.decidedAt ?? x.submittedAt)));
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  const tutors = store.state.staff.filter((t) => ['tutor', 'coach'].includes(t.role) && cohortsNow(a).some((id) => store.inScope(t, id)));
  return staffShell(a, 'review', `<h1>Submission Review</h1><p class="sub">Every student turn-in, in one place. Click a row to see the work, the scores and to review it.</p>
    <div class="filters">
      <label>Status <select data-rf="status">${opt('pending', 'All waiting', f.status)}${opt('tutor', 'Waiting for tutor', f.status)}${opt('lead', 'Ready for lead', f.status)}${opt('approved', 'Approved', f.status)}${opt('denied', 'Denied', f.status)}${opt('all', 'Everything', f.status)}</select></label>
      <label>Category <select data-rf="cat">${opt('', 'All', f.cat)}${store.state.categories.map((c) => opt(c.id, c.name, f.cat)).join('')}</select></label>
      <label>Card <select data-rf="card">${opt('', 'All cards', f.card)}${[...store.state.challenges].sort((x, y) => x.num - y.num).map((c) => opt(c.id, `#${num2(c)} ${c.title}`, f.card)).join('')}</select></label>
      <label>Tutor <select data-rf="tutor">${opt('', 'Anyone', f.tutor)}${tutors.map((t) => opt(t.id, t.name, f.tutor)).join('')}</select></label>
      <label>Search <input id="f-q" data-rf="q" value="${esc(f.q)}" placeholder="Name, ID or DJ name" type="search"></label>
    </div>
    <p class="sub small">${list.length} submission${list.length === 1 ? '' : 's'}</p>
    <section class="panel">${list.length ? queueTable(list) : '<p class="empty">Nothing matches these filters.</p>'}</section>`);
}
export function viewSubmission(a, id) {
  const x = store.submission(id);
  if (!x || !store.inScope(a, x.cohortId)) return staffShell(a, 'review', '<p>Submission not found, or not in your cohorts. <a href="#/staff/review">Back to review</a></p>');
  const s = store.student(x.studentId), c = store.challenge(x.challengeId), cat = store.category(c.categoryId);
  const canScore = store.can(a, `score:${a.role}`), mine = x.scores[a.role];
  const needsTutor = c.rules.needsTutor && !x.scores.tutor;
  const box = (label, val, note, by) => `<div class="scorebox ${val ? '' : 'empty'}"><span>${label}</span><b class="${val ? `sc s${val}` : ''}">${val ?? '—'}</b><small>${val ? esc(by) : 'Not scored yet'}</small>${note ? `<p>${esc(note)}</p>` : ''}</div>`;
  const prev = x.prevId && store.submission(x.prevId);
  return staffShell(a, 'review', `<p><a href="#/staff/review">← Submission Review</a></p>
    <div class="profhead">${avatar(s, 'lg')}<div><h1>${esc(c.icon)} #${num2(c)} ${esc(c.title)}</h1>
      <p class="sub"><a href="#/staff/students/${esc(s.id)}"><b>${esc(x.name)}</b></a> · <span class="mono">${esc(x.sid)}</span> · DJ <b>${esc(x.djName)}</b> · ${esc(store.cohortLabel(x.cohortId))}</p>
      <p class="meta">${x.status === 'pending' ? chip('pending', STAGE[store.stage(x)]) : chip(x.status, DECIDED[x.status])} <span class="dot" style="--c:${esc(cat.color)}"></span>${esc(cat.name)} · ${pts(c)} · sent ${fmtDate(x.submittedAt)} · tutor: ${esc(store.staffMember(x.tutorId)?.name)}${prev ? ` · <a href="#/staff/review/${prev.id}">earlier denied try</a>` : ''}</p></div></div>
    <div class="grid2 review">
      <section class="panel"><h2>What the student sent</h2><p class="sub small">${esc(c.rules.prompt)}</p>${workView(x)}</section>
      <div>
        <section class="panel"><h2>Scores</h2><div class="scoregrid">
          ${box('Student self', x.selfRating, x.selfRating ? SELF_LABELS[x.selfRating] : '', x.name)}
          ${SCORE_ROLES.map((r) => box(ROLES[r], x.scores[r]?.score, x.scores[r]?.notes, store.staffMember(x.scores[r]?.by)?.name)).join('')}</div>
          <p class="sub small">1 Beginning · 2 Developing · 3 Proficient · 4 Advanced. 3 or 4 counts as satisfactory. Each role has its own score; none overwrites another.</p></section>
        ${canScore ? `<section class="panel"><h2>Your score (${ROLES[a.role]})</h2><form class="scoreform" data-act="score-form" data-id="${x.id}">
          <div class="rating">${[1, 2, 3, 4].map((n) => `<label class="rate"><input type="radio" name="score" value="${n}" ${mine?.score === n ? 'checked' : ''} required><b>${n}</b><span>${SCORE_LABELS[n]}</span></label>`).join('')}</div>
          <label>Notes <textarea name="notes" id="f-notes" rows="3" placeholder="Feedback, observations, next steps">${esc(mine?.notes || '')}</textarea></label>
          <button class="primary">${mine ? 'Update my score' : 'Save my score'}</button></form></section>` : ''}
        ${store.can(a, 'decide') && x.status === 'pending' ? `<section class="panel"><h2>Decision</h2>
          ${needsTutor ? '<p class="warnline">The tutor needs to score this before it can be approved.</p>' : ''}
          <label class="stackl">Note to the student (required to deny) <textarea id="f-decision" rows="2" placeholder="What to fix, or a well-done note"></textarea></label>
          <div class="acts"><button class="approve" data-act="approve" data-id="${x.id}" ${needsTutor ? 'disabled' : ''}>APPROVE</button><button class="deny" data-act="deny" data-id="${x.id}">DENY</button></div>
          <p class="sub small">Approving awards the card and its ${c.points ?? 0} points (once). Denying sends it back so the student can fix it${c.rules.resubmit ? ' and send it again' : ''}.</p></section>` : ''}
        ${x.decisionNote ? `<section class="panel"><h2>Decision note</h2><p>${esc(x.decisionNote)}</p></section>` : ''}
        <section class="panel"><h2>History</h2><ol class="history">${x.history.map((h) => `<li><span class="sub small">${fmtDate(h.at)}</span> <b>${esc(h.role === 'student' ? x.name : store.staffMember(h.by)?.name || h.by)}</b> ${h.role === 'student' ? '' : `(${ROLES[h.role]})`} ${esc(h.action)}${h.score ? ` · score ${h.score}` : ''}${h.notes ? ` — “${esc(h.notes)}”` : ''}</li>`).join('')}</ol></section>
      </div></div>`);
}

// ---------- students ----------
export function viewStudents(a) {
  const cats = store.activeCategories(), edit = store.can(a, 'students');
  const kids = store.studentsIn(cohortsNow(a)).sort((x, y) => x.last.localeCompare(y.last));
  return staffShell(a, 'students', `<h1>Student progress</h1><p class="sub">${kids.length} students. ${edit ? 'Click a student to edit their colour or PIN.' : 'Click a student to see their progress.'}</p>
    <div class="tablewrap"><table><thead><tr><th>Student</th><th>Cohort</th><th>DJ name</th>${edit ? '<th>Mock PIN</th>' : ''}${cats.map((c) => `<th>${esc(c.name)}</th>`).join('')}<th>Done</th><th>Waiting</th><th>Points</th></tr></thead><tbody>
    ${kids.map((s) => `<tr data-act="student" data-id="${esc(s.id)}" tabindex="0"><td><span class="cell-who">${avatar(s, 'sm')}<span><a href="#/staff/students/${esc(s.id)}">${esc(fullName(s))}</a><br><span class="mono small">${esc(s.id)}</span></span></span></td>
      <td>${cohortTag(s.cohortId)}</td><td>${esc(s.djName) || '<span class="sub small">—</span>'}</td>
      ${edit ? `<td class="mono">${s.pin ? esc(s.pin) : '<span class="sub small">not set</span>'}${s.locked ? ' <span class="chip st-denied">🔒 Locked</span>' : ''}</td>` : ''}
      ${cats.map((c) => { const p = store.progress(s.id, c.id); return `<td><span class="mini">${p.done}/${p.total}</span>${bar(p, c.color)}</td>`; }).join('')}
      <td>${store.submissionsOf(s.id, 'approved').length}</td><td>${store.submissionsOf(s.id, 'pending').length || '—'}</td><td>${COIN} ${store.wallet(s.id).balance}</td></tr>`).join('')}
    </tbody></table></div>`);
}
export function viewStudent(a, id) {
  const s = store.student(id);
  if (!s || !store.inScope(a, s.cohortId)) return staffShell(a, 'students', '<p>Student not found, or not in your cohorts. <a href="#/staff/students">Back to students</a></p>');
  const edit = store.can(a, 'students'), cats = store.activeCategories(), w = store.wallet(s.id);
  const subs = store.submissionsOf(id);
  return staffShell(a, 'students', `<p><a href="#/staff/students">← All students</a></p>
    <div class="profhead">${avatar(s, 'lg')}<div><h1>${esc(fullName(s))}</h1><p class="sub"><span class="mono">${esc(s.id)}</span> · ${esc(store.cohortLabel(s.cohortId))}${s.djName ? ` · DJ <b>${esc(s.djName)}</b>` : ''} · <a href="../#/student/${esc(s.id)}">Full record (skills, songs, logs)</a></p></div></div>
    ${edit ? `<div class="grid2">
      <section class="panel"><h2>Profile icon</h2><p class="sub small">Students design their own. You can change it to one plain color.</p><div class="swatches">${Object.entries(COLORS).map(([n, h]) => `<button class="sw ${iconOf(s).a === n && iconOf(s).b === n ? 'on' : ''}" style="--c:${h}" data-act="color" data-id="${esc(s.id)}" data-c="${n}" aria-label="${n}" title="${n}"></button>`).join('')}</div></section>
      <section class="panel"><h2>Mock PIN</h2><p>Current PIN: <b class="mono big">${s.pin ? esc(s.pin) : 'not set'}</b></p>
        <form class="inline" data-act="pin-form" data-id="${esc(s.id)}"><input name="pin" inputmode="numeric" pattern="\\d{4}" maxlength="4" placeholder="4 digits" aria-label="New PIN" required><button>Save PIN</button></form>
        <button class="ghost" data-act="pin-reset" data-id="${esc(s.id)}">Reset PIN</button><p class="sub small">Reset clears the PIN; the student makes a new one at their next login. Demo only — not real security.</p>
        <p>Login: ${s.locked ? `<span class="chip st-denied">🔒 Locked — ${MAX_TRIES} wrong tries</span> <button class="approve" data-act="unlock" data-id="${esc(s.id)}">ALLOW ${MAX_TRIES} MORE TRIES</button>` : `${MAX_TRIES - (s.pinTries || 0)} of ${MAX_TRIES} tries left`}</p></section>
    </div>` : ''}
    <section class="panel"><h2>${COIN} Points &amp; rewards</h2><p>Earned <b>${w.earned}</b> · spent <b>${w.spent}</b> · on hold <b>${w.held}</b> · balance <b>${w.balance}</b></p>
      ${store.rewardRequestsOf(s.id).length ? `<ul class="subs">${store.rewardRequestsOf(s.id).map((x) => rewardRow(a, x)).join('')}</ul>` : '<p class="empty">No reward requests yet.</p>'}</section>
    <section class="panel"><h2>Category progress</h2>${cats.map((c) => progressRow(s.id, c)).join('')}</section>
    <section class="panel"><h2>Submissions (${subs.length})</h2>${subs.length ? queueTable(subs) : '<p class="empty">Nothing sent yet.</p>'}</section>`);
}

// ---------- analytics (all computed from the data; redraws on every change) ----------
export function viewAnalytics(a) {
  const st = store.stats(cohortsNow(a)), stat = (n, l) => `<div class="stat"><b>${n ?? '—'}</b><span>${l}</span></div>`;
  const avg = st.avgScores, card = (t, body, wide) => `<section class="panel ${wide ? 'wide' : ''}"><h2>${t}</h2>${body}</section>`;
  const pairs = st.selfVsTutor.filter((r) => r.n);
  return staffShell(a, 'analytics', `<h1>Analytics</h1><p class="sub">Live from the submissions: every turn-in, score and approval updates these straight away. Use “Viewing” above to pick one cohort.</p>
    <div class="stats">${stat(st.submissions, 'Total submissions')}${stat(st.completed, 'Completed')}${stat(st.pending, 'Pending')}${stat(st.denied, 'Denied')}${stat(st.points, 'Points awarded')}${stat(st.completionPct + '%', 'Completion rate')}</div>
    <div class="charts">
      ${card('Completed by category', hbars(st.byCategory))}
      ${card('Progress by cohort (completion %)', hbars(st.byCohort.map((c) => ({ ...c, color: '#2ec4b6' })), { fmt: (v) => v + '%', max: 100 }) + `<p class="sub small">${st.byCohort.map((c) => `${esc(c.label)}: ${c.completed} cards, ${c.points} pts, ${c.students} students`).join('<br>')}</p>`)}
      ${card('Points earned by school', hbars(st.bySchool.map((s) => ({ ...s, color: '#ffc145' }))))}
      ${card('Average scores (1–4)', hbars([['Student self', avg.self], ...SCORE_ROLES.map((r) => [ROLES[r], avg[r]])].map(([label, value]) => ({ label, value: value || 0, color: '#5b8cff' })), { max: 4, fmt: (v) => v || '—' }))}
      ${card('Self-assessment vs. tutor score', pairs.length ? `<div class="chart">${pairs.map((r) => `<div class="crow two"><span class="clabel">${esc(r.label)}</span><span class="ctrack"><span class="cfill" style="--p:${r.self / 4};--c:#bca0ff"></span></span><b class="cval">${r.self}</b>
        <span></span><span class="ctrack"><span class="cfill" style="--p:${r.tutor / 4};--c:#2ec4b6"></span></span><b class="cval">${r.tutor}</b></div>`).join('')}</div><p class="sub small"><span class="dot" style="--c:#bca0ff"></span>Student self-rating · <span class="dot" style="--c:#2ec4b6"></span>Tutor score (averages)</p>` : '<p class="empty">No scored submissions yet.</p>')}
      ${card('Points earned by student', hbars(st.pointsByStudent.slice(0, 15)), true)}
      ${card('Completed by challenge card', hbars(st.byCard), true)}
    </div>`);
}

// ---------- rewards ----------
function rewardRow(a, x) {
  const s = store.student(x.studentId), r = store.reward(x.rewardId), w = store.wallet(s.id);
  return `<li class="subrow">${avatar(s)}<div class="who2"><a href="#/staff/students/${esc(s.id)}"><b>${esc(fullName(s))}</b></a><span class="mono">${esc(s.id)} ${cohortTag(s.cohortId)}</span></div>
    <div class="what"><b>${rewardIcon(r)} ${esc(r?.name)}</b><span>${COIN} ${x.cost} points · student balance ${w.balance}</span></div>
    <div class="when">${x.status === 'pending' ? `Requested ${fmtDate(x.requestedAt)}<br><span class="sub small">${ago(x.requestedAt)}</span>` : `${DECIDED[x.status]} ${fmtDate(x.decidedAt)}`}</div>
    ${x.status === 'pending' && store.can(a, 'rewards') ? `<div class="acts"><button class="approve" data-act="approve-reward" data-id="${x.id}">APPROVE</button><button class="deny" data-act="deny-reward" data-id="${x.id}">DENY</button></div>` : chip(x.status, DECIDED[x.status] || 'Waiting')}</li>`;
}
export function viewStaffRewards(a) {
  const ids = cohortsNow(a), pend = store.rewardRequestsIn(ids, 'pending'), done = store.rewardRequestsIn(ids, 'done').slice(0, 12);
  return staffShell(a, 'rewards', `<h1>Student Rewards</h1><p class="sub">Approving takes the points off the student’s total. Denying gives the held points back.</p>
    <section class="panel"><h2>Reward requests waiting (${pend.length})</h2>${pend.length ? `<ul class="subs">${pend.map((x) => rewardRow(a, x)).join('')}</ul>` : '<p class="empty">No reward requests waiting.</p>'}</section>
    <section class="panel"><h2>Recently decided</h2>${done.length ? `<ul class="subs">${done.map((x) => rewardRow(a, x)).join('')}</ul>` : '<p class="empty">No decisions yet.</p>'}</section>
    <section class="panel"><h2>Reward shop (${store.state.rewards.length})</h2><ul class="catlist">${[...store.state.rewards].sort((x, y) => x.cost - y.cost).map((r) => `<li><span class="caticon" style="--c:#ffe2a8">${rewardIcon(r)}</span><div><b>${esc(r.name)}</b><span class="sub small">${COIN} ${r.cost} points${r.blurb ? ' · ' + esc(r.blurb) : ''}</span></div></li>`).join('')}</ul></section>
    <section class="panel"><h2>Add a reward</h2><form class="stack" data-act="reward-form">
      <label>Name <input name="name" required placeholder="e.g. $15 gift card"></label><label>Cost (points) <input name="cost" type="number" min="1" required></label>
      <label>Icon (emoji) <input name="icon" maxlength="4" placeholder="🎁"></label><label class="wide">Short description <input name="blurb"></label>
      <button>Add reward</button></form></section>`);
}

// ---------- song list ----------
export function viewStaffSongs(a) {
  const wait = store.songsWaiting(cohortsNow(a)), list = store.songList(), canRemove = store.can(a, 'decide');
  const used = (id) => store.state.submissions.filter((x) => x.songs?.includes(id)).length;
  return staffShell(a, 'songs', `<h1>Song List</h1><p class="sub">One list for every class. Listen before you approve: approved songs can be picked in challenges straight away.</p>
    <section class="panel"><h2>Waiting for approval (${wait.length})</h2>${wait.length ? `<ul class="songlist">${wait.map((x) => { const s = store.student(x.by), miss = [!x.bpm && 'BPM', !x.camelot && 'Camelot key', !x.mood && 'mood'].filter(Boolean);
      return `<li><form class="songcheck" data-act="song-check" data-id="${esc(x.id)}"><p><b>🎵 ${esc(x.title)}</b> · ${esc(x.artist)}${listenLink(x) || ' <span class="sub small">(no link, search for it by name)</span>'}<br><span class="sub small">From ${esc(fullName(s))} ${cohortTag(s.cohortId)} ${ago(x.at)}${x.why ? ` · “${esc(x.why)}”` : ''}</span></p>
        ${miss.length ? `<p class="warnline">Fill in before approving: ${miss.join(', ')}</p>` : ''}<div class="stack">${songFields(x, true)}</div>
        <div class="songact"><input name="note" aria-label="Reason, needed to say no" placeholder="Reason (needed to say no)" maxlength="300"><button class="approve">APPROVE</button><button type="button" class="deny" data-act="song-no" data-id="${esc(x.id)}">DENY</button></div></form></li>`; }).join('')}</ul>` : '<p class="empty">No songs waiting.</p>'}</section>
    <section class="panel"><h2>Approved songs (${list.length})</h2>${songSearch(list.length)}<ul class="songlist two">${list.map((x) => { const s = store.student(x.by), n = used(x.id);
      return `<li data-song="${songKey(x)}"><span class="note" aria-hidden="true">🎵</span><div><b>${esc(x.title)}</b><span class="sub small">${esc(x.artist)}${listenLink(x)}</span>${songTags(x)}<span class="sub small">${s ? (store.inScope(a, s.cohortId) ? `From ${esc(fullName(s))}` : 'From another class') : 'Added by staff'} · used in ${n} turn-in${n === 1 ? '' : 's'}</span></div>${!s || store.inScope(a, s.cohortId) ? `<details class="songedit"><summary class="ghost small">Edit</summary><form class="stack" data-act="song-edit" data-id="${esc(x.id)}">${songFields(x, true)}<button>Save details</button></form></details>` : ''}${canRemove && (!s || store.inScope(a, s.cohortId)) ? `<button class="ghost small" data-act="song-off" data-id="${esc(x.id)}" aria-label="Take ${esc(x.title)} off the list">Remove</button>` : ''}</li>`; }).join('')}</ul></section>
    <section class="panel"><h2>Add a song</h2><form class="stack" data-act="staff-song-form">${songFields({}, true)}<button>Add to the list</button></form></section>`);
}

// ---------- challenge management (create + edit cards and their turn-in rules) ----------
export function viewChallenges(a) {
  const cats = store.state.categories;
  const warn = store.state.challenges.filter((c) => !c.rules.configured);
  return staffShell(a, 'challenges', `<div class="ph"><h1>Challenge Management</h1><a class="primary" href="#/staff/challenges/new">+ New challenge card</a></div>
    <p class="sub">${store.state.challenges.length} cards. Cards are shared by every cohort. Click Edit to change a card’s info or how students turn it in.</p>
    ${warn.length ? `<p class="warnline">⚠ ${warn.map((c) => `#${num2(c)} ${esc(c.title)}`).join(', ')} ${warn.length === 1 ? 'is' : 'are'} not set up yet (points or turn-in rules missing), so students can’t turn ${warn.length === 1 ? 'it' : 'them'} in.</p>` : ''}
    ${cats.map((cat) => `<section class="panel"><h2><span class="dot" style="--c:${esc(cat.color)}"></span>${esc(cat.name)}${cat.active ? '' : ' <span class="sub small">(hidden)</span>'}</h2>
      <div class="tablewrap"><table><thead><tr><th>#</th><th>Challenge</th><th>Turn in</th><th>Points</th><th>Status</th><th>Earned by</th><th></th></tr></thead><tbody>
      ${store.state.challenges.filter((c) => c.categoryId === cat.id).sort((x, y) => x.num - y.num).map((c) => `<tr><td class="mono">${num2(c)}</td><td><b>${esc(c.icon)} ${esc(c.title)}</b><br><span class="sub small">${esc(c.desc)}</span></td>
        <td>${c.rules.kind === 'text' ? '📝 Text' : c.rules.kind === 'file' ? `📎 ${esc(typesLabel(c.rules.types))}` : `📝 + 📎 ${esc(typesLabel(c.rules.types))}`}<br><span class="sub small">${c.rules.reflection.length} reflection Qs · ${c.rules.checklist.length} checks${c.rules.songs ? ` · 🎵 ${c.rules.songs}+ songs` : ''}</span></td>
        <td>${c.points ?? 'TBD'}</td><td>${!c.active ? chip('denied', 'Off') : c.rules.configured ? chip('approved', 'Live') : chip('pending', '⚠ Not set up')}</td>
        <td>${store.state.students.filter((s) => store.statusOf(s.id, c.id) === 'completed').length}</td><td><a class="ghost small" href="#/staff/challenges/${c.id}">Edit</a></td></tr>`).join('') || '<tr><td colspan="7" class="empty">No challenges yet.</td></tr>'}
      </tbody></table></div></section>`).join('')}`);
}
export function viewChallengeEdit(a, id) {
  const isNew = id === 'new', c = isNew ? null : store.challenge(id);
  if (!isNew && !c) return staffShell(a, 'challenges', '<p>Card not found. <a href="#/staff/challenges">Back</a></p>');
  const r = c?.rules || { kind: 'text', types: [], maxMB: 20, maxFiles: 1, reflection: ['What did you learn while doing this challenge?'], checklist: ['I followed every step on the card'], needsSelf: true, needsTutor: true, resubmit: true, configured: true, prompt: '' };
  const v = c || { num: Math.max(...store.state.challenges.map((x) => x.num)) + 1, title: '', categoryId: store.state.categories[0]?.id, desc: '', icon: '⭐', points: '', format: 'Independent', active: true };
  const ck = (name, on, label) => `<label class="tick"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}> ${label}</label>`;
  return staffShell(a, 'challenges', `<p><a href="#/staff/challenges">← Challenge Management</a></p><h1>${isNew ? 'New challenge card' : `Edit #${num2(c)} ${esc(c.title)}`}</h1>
    ${c && !r.configured ? '<p class="warnline">⚠ This card isn’t set up yet. Set the points and turn-in rules, then tick “Ready for students”.</p>' : ''}
    <form class="cardform" data-act="card-form" data-id="${isNew ? '' : c.id}">
      <section class="panel"><h2>Card info</h2><div class="stack">
        <label>Card number <input name="num" type="number" min="1" value="${esc(v.num)}" required></label>
        <label>Title <input name="title" value="${esc(v.title)}" required maxlength="80"></label>
        <label>Category <select name="categoryId">${store.state.categories.map((x) => `<option value="${esc(x.id)}" ${x.id === v.categoryId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <label>Points <input name="points" type="number" min="0" max="100" value="${esc(v.points ?? '')}" placeholder="TBD"></label>
        <label>Format <select name="format">${['Independent', 'Pair', 'Group', 'TBD'].map((f) => `<option ${f === v.format ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
        <label>Icon (emoji) <input name="icon" maxlength="4" value="${esc(v.icon)}"></label>
        <label class="wide">Description (what counts) <input name="desc" value="${esc(v.desc)}" maxlength="400"></label>
        ${ck('active', v.active, 'Card is on (shown to students)')}</div></section>
      <section class="panel"><h2>How students turn it in</h2><div class="stack">
        <label>Submission type <select name="kind">${[['text', '📝 Text answer'], ['file', '📎 File upload'], ['both', '📝 Text + 📎 file']].map(([k, l]) => `<option value="${k}" ${k === r.kind ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Max file size (MB) <input name="maxMB" type="number" min="1" max="500" value="${esc(r.maxMB)}"></label>
        <label>Max number of files <input name="maxFiles" type="number" min="1" max="10" value="${esc(r.maxFiles)}"></label>
        <label>Songs to pick from the Song List (0 = none) <input name="songs" type="number" min="0" max="10" value="${esc(r.songs || 0)}"></label>
        <fieldset class="wide"><legend>Allowed file types (for file uploads)</legend>${Object.entries(FILE_TYPES).map(([k, t]) => `<label class="tick"><input type="checkbox" name="types" value="${k}" ${r.types.includes(k) ? 'checked' : ''}> ${t.label} <span class="sub small">${esc(t.accept)}</span></label>`).join('')}</fieldset>
        <label class="wide">Instructions shown in the turn-in form <input name="prompt" value="${esc(r.prompt)}" maxlength="400"></label>
        <label class="wide">Reflection questions (one per line) <textarea name="reflection" rows="3">${esc(r.reflection.join('\n'))}</textarea></label>
        <label class="wide">Self-assessment checklist (one item per line) <textarea name="checklist" rows="3">${esc(r.checklist.join('\n'))}</textarea></label>
        ${ck('needsSelf', r.needsSelf, 'Student must give a 1–4 self-rating')}${ck('needsTutor', r.needsTutor, 'Tutor must score before a lead can approve')}
        ${ck('resubmit', r.resubmit, 'Students can send it again after a denial')}${ck('configured', r.configured, '<b>Ready for students</b> (needs points)')}</div></section>
      <button class="primary big">${isNew ? 'Create card' : 'Save changes'}</button></form>`);
}

// ---------- categories ----------
export function viewCategories(a) {
  return staffShell(a, 'categories', `<h1>Challenge Categories</h1><p class="sub">Each category gets its own tab for students and its own progress bar.</p>
    <section class="panel"><ul class="catlist">${store.state.categories.map((c) => { const n = store.challengesIn(c.id).length;
      return `<li class="${c.active ? '' : 'off'}"><span class="caticon" style="--c:${esc(c.color)}">${catIcon(c)}</span><div><b>${esc(c.name)}</b><span class="sub small">${n} challenge${n === 1 ? '' : 's'}${c.blurb ? ' · ' + esc(c.blurb) : ''}</span></div>
        <button class="ghost" data-act="toggle-cat" data-id="${esc(c.id)}">${c.active ? 'Active — hide' : 'Hidden — show'}</button></li>`; }).join('')}</ul></section>
    <section class="panel"><h2>Add a category</h2><form class="stack" data-act="cat-form">
      <label>Name <input name="name" required placeholder="e.g. Business"></label><label>Icon (emoji) <input name="icon" maxlength="4" placeholder="💼"></label>
      <label>Colour <input name="color" type="color" value="#79e3af"></label><label class="wide">Short description <input name="blurb"></label>
      <button>Add category</button></form></section>`);
}

