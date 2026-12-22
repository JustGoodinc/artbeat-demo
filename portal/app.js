// ArtBeat 357 Kids portal prototype: student portal (artbeatkids.org/<cohort>, e.g. /hms27) + staff portal (/staff).
// One shared mock store (store.js); screens in student.js and staff.js; this file does routing and input.
import { store, app, ui, go, route, me, staffMe, toast, hydrateFiles, esc, STUDENT_KEY, STAFF_KEY } from './shared.js';
import { DEMO_PASSWORD } from './data.js';
import { clearFiles } from './files.js';
import { randomIcon } from './icons.js';
import * as B from './turnin.js';
import { viewWork } from './work.js';
import { viewSongs } from './songs.js';
import * as S from './student.js';
import * as T from './staff.js';
import { demoBar, showCurrent } from './frame.js';
import * as juice from './juice.js';

// Old links (#/HMS/...) go to the Hoover class of 2027. A real host serving artbeatkids.org/hms27 lands on the same page.
const LEGACY = { HMS: 'hms27' };
const lastPart = location.pathname.split('/').filter(Boolean).pop();
if (!location.hash && store.cohort(lastPart)) location.hash = '#/' + lastPart;

function shell(inner, portal, co) {
  const url = portal === 'staff' ? 'artbeatkids.org/staff' : `artbeatkids.org/${store.cohort(co) ? co : ''}`;
  return demoBar(url, portal) + inner;
}

function staffPage(a, b, c) {
  const can = (p) => store.can(a, p);
  if (b === 'review') return c ? T.viewSubmission(a, c) : T.viewReview(a);
  if (b === 'students') return c ? T.viewStudent(a, c) : T.viewStudents(a);
  if (b === 'songs') return T.viewStaffSongs(a);
  if (b === 'analytics') return T.viewAnalytics(a);
  if (b === 'rewards' && can('rewards')) return T.viewStaffRewards(a);
  if (b === 'challenges' && can('cards')) return c ? T.viewChallengeEdit(a, c) : T.viewChallenges(a);
  if (b === 'categories' && can('categories')) return T.viewCategories(a);
  return T.viewDashboard(a);
}
function render() {
  const [a, b, c] = route();
  if (LEGACY[a]) return location.replace('#/' + [LEGACY[a], b, c].filter(Boolean).join('/'));
  // Keep focus and caret across redraws (typing in a search box or a form while another tab saves).
  const f = document.activeElement, focusId = f?.id, caret = f && 'selectionStart' in f ? [f.selectionStart, f.selectionEnd] : null;
  let html, portal = 'student';
  if (a === 'staff') {
    portal = 'staff';
    const who = staffMe();
    html = who ? staffPage(who, b, c) : T.viewLogin();
  } else if (!store.cohort(a)) html = S.viewCohorts();
  else {
    ui.lastCohort = a;
    html = { pin: () => S.viewPin(a, c), me: () => S.viewMe(a), home: () => S.viewHome(a), collection: () => S.viewCollection(a), work: () => viewWork(a), songs: () => viewSongs(a), rewards: () => S.viewRewards(a), look: () => S.viewLook(a), submit: () => (me(a) ? B.viewTurnIn(a, c) : void go(a)), dropped: () => (me(a) ? B.viewDropped(a, c) : void go(a)) }[b]?.() ?? S.viewProfiles(a);
  }
  if (html === undefined) return; // the view redirected
  juice.before(app);
  document.body.className = `is-${portal}`;
  app.innerHTML = shell(html, portal, a);
  juice.after(app, [a, b, c, b === 'home' && ui.cat, b === 'work' && ui.work].join('/'), { notes: ui.notes, who: portal === 'student' && me(a)?.id });
  hydrateFiles(app); showCurrent();
  const el = focusId && document.getElementById(focusId);
  if (el) { el.focus(); if (caret) try { el.setSelectionRange(...caret); } catch {} }
}

const did = (r, msg) => toast(r.ok ? msg : r.error);
const co = () => route()[0];
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || (el.dataset.act === 'close' && e.target.closest('[data-stop]') && !e.target.closest('.x'))) return;
  const { act, id } = el.dataset, who = staffMe(), name = (sid) => store.student(sid)?.first;
  switch (act) {
    case 'portal-student': { const c = ui.lastCohort; return go(c ? (me(c) ? `${c}/me` : c) : ''); }
    case 'portal-staff': return go('staff/dashboard');
    case 'reset': if (confirm('Reset all demo data back to the starting sample?')) {
      ui.form = null; store.reset(); localStorage.removeItem('ab357-staffsite-v1'); clearFiles().catch(() => {}); sessionStorage.removeItem(STUDENT_KEY); sessionStorage.removeItem(STAFF_KEY);
      Object.assign(ui, { open: null, reward: null, form: null, look: null, cohort: '' }); go(''); toast('Demo data reset.'); } return;
    // student
    case 'pick': ui.pin = { mode: null }; return go(`${co()}/pin/${id}`);
    case 'key': return S.pinKey(el.dataset.k, render);
    case 'back-profiles': return go(co());
    case 'logout': B.saveNow(); ui.work = ''; sessionStorage.removeItem(STUDENT_KEY); ui.open = null; ui.form = null; ui.look = null; return go(co());
    case 'cat': ui.cat = id; return render();
    case 'cat-open': ui.cat = id; return go(`${co()}/home`);
    case 'work': ui.work = el.dataset.k; return render();
    case 'open': ui.open = id; return render();
    case 'close': ui.open = null; ui.reward = null; return render();
    case 'open-reward': ui.reward = id; return render();
    case 'request-reward': { const r = store.requestReward(me(co()).id, id); if (r.ok) ui.reward = null; return did(r, `Requested “${store.reward(id)?.name}”! Your site lead will approve it. 🎟`); }
    case 'rm-file': ui.form.files.splice(Number(el.dataset.i), 1); B.saveNow(); return render();
    case 'song-put': return B.putSong(id);
    case 'step': return B.toStep(Number(el.dataset.i), render);
    case 'step-back': return B.toStep(ui.form.at - 1, render);
    case 'look': ui.look[el.dataset.k] = el.dataset.v; render(); return juice.bump('.avatar.giant');
    case 'look-mix': Object.assign(ui.look, randomIcon()); render(); return juice.bump('.avatar.giant');
    // staff
    case 'demo-login': { const r = store.staffLogin(el.dataset.u, DEMO_PASSWORD); if (r.ok) { sessionStorage.setItem(STAFF_KEY, r.staff.id); ui.cohort = ''; go('staff/dashboard'); render(); } return; }
    case 'staff-logout': sessionStorage.removeItem(STAFF_KEY); ui.cohort = ''; go('staff'); return render();
    case 'open-sub': if (!e.target.closest('a')) go(`staff/review/${id}`); return;
    case 'student': if (!e.target.closest('a')) go(`staff/students/${id}`); return;
    case 'approve': case 'deny': {
      const ok = act === 'approve', note = document.getElementById('f-decision')?.value || '';
      if (!ok && note.trim() && !confirm('Deny this submission? The student will see your note and can try again.')) return;
      const r = store.decide(who, id, ok, note);
      return did(r, r.ok && (ok ? `Approved — ${name(r.submission.studentId)} earned the card.` : `Denied — ${name(r.submission.studentId)} can fix it and send it again.`));
    }
    case 'approve-reward': { const r = store.decideReward(who, id, true); return did(r, r.ok && `Approved — ${r.request.cost} points taken from ${name(r.request.studentId)}’s total.`); }
    case 'deny-reward': { const r = store.decideReward(who, id, false); return did(r, r.ok && `Denied — ${name(r.request.studentId)}’s ${r.request.cost} points are back.`); }
    case 'song-no': { const r = store.decideSong(who, id, false, el.form.elements.note.value); return did(r, r.ok && `Sent back. ${name(r.song.by)} will see your reason.`); }
    case 'song-off': { const x = store.song(id); if (x && confirm(`Take “${x.title}” off the Song List? Students won’t be able to pick it any more.`)) { const r = store.removeSong(who, id); did(r, 'Song taken off the list.'); } return; }
    case 'unlock': return did(store.unlock(who, id), `${name(id)} can try their PIN 3 more times.`);
    case 'color': return did(store.setColor(who, id, el.dataset.c), 'Icon color updated.');
    case 'pin-reset': if (confirm('Reset this mock PIN? The student will create a new one at next login.')) did(store.setPin(who, id, null), 'PIN reset. They’ll make a new one next login.'); return;
    case 'toggle-cat': return did(store.toggleCategory(who, id), 'Category updated.');
  }
});

// Turn-in answers write straight into ui.form (no redraw while typing) and are saved as a draft a moment later.
function formField(el) {
  const f = ui.form, k = el.dataset.f;
  if (!f) return;
  if (k === 'reflection') f.reflection[el.dataset.i] = el.value;
  else if (k === 'checklist') f.checklist[el.dataset.i] = el.checked;
  else if (k === 'songs') { f.songs = f.songs.filter((x) => x !== el.value); if (el.checked) f.songs.push(el.value); document.getElementById('songcount').textContent = `${f.songs.length} picked`; }
  else f[k] = el.value;
  f.errors = {}; document.getElementById('step-err')?.remove(); el.removeAttribute('aria-invalid');
  B.saveSoon();
}
// Song search hides rows in place, so ticked songs and the cursor stay put.
function filterSongs(el) {
  const q = el.value.trim().toLowerCase(), rows = [...document.querySelectorAll('[data-song]')];
  rows.forEach((r) => { r.hidden = !r.dataset.song.includes(q); });
  const none = document.querySelector('[data-songnone]'); if (none) none.hidden = rows.some((r) => !r.hidden);
}
app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.f) formField(el);
  if ('songq' in el.dataset) return filterSongs(el);
  if (el.dataset.lf) ui.look.djName = el.value;
  if (el.dataset.rf === 'q') { ui.rf.q = el.value; render(); }
});
app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.rf && el.dataset.rf !== 'q') { ui.rf[el.dataset.rf] = el.value; return render(); }
  if (el.dataset.act === 'pick-files') { const files = [...el.files]; el.value = ''; return B.addFiles(files, render); }
  if (el.dataset.act === 'cohort-filter') { ui.cohort = el.value; return render(); }
});

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target, fd = new FormData(form), data = Object.fromEntries(fd), act = form.dataset.act, id = form.dataset.id, who = staffMe();
  switch (act) {
    case 'turn-in': return B.next(co(), render);
    case 'look-form': { const o = ui.look, first = o.first, r = store.setLook(me(co()).id, o, o.djName); if (!r.ok) return toast(r.error);
      go(`${co()}/me`); return toast(first ? 'Your studio is ready! Pick your first challenge. 🎧' : 'New look saved!'); }
    case 'staff-login': { const r = store.staffLogin(data.username, data.password);
      if (!r.ok) return toast(r.error);
      sessionStorage.setItem(STAFF_KEY, r.staff.id); ui.cohort = ''; go('staff/dashboard'); return render(); }
    case 'score-form': return did(store.score(who, id, data.score, data.notes), 'Score saved.');
    case 'card-form': {
      const rules = { kind: data.kind, maxMB: data.maxMB, maxFiles: data.maxFiles, songs: data.songs, types: fd.getAll('types'), prompt: data.prompt, reflection: data.reflection, checklist: data.checklist,
        needsSelf: fd.has('needsSelf'), needsTutor: fd.has('needsTutor'), resubmit: fd.has('resubmit'), configured: fd.has('configured') };
      const r = store.saveChallenge(who, { id, num: data.num, title: data.title, categoryId: data.categoryId, points: data.points, format: data.format, icon: data.icon, desc: data.desc, active: fd.has('active'), rules });
      if (r.ok) go('staff/challenges');
      return did(r, `Card “${data.title}” saved. Students see the change straight away.`);
    }
    case 'song-form': return did(store.suggestSong(me(co()).id, data), `“${data.title}” sent! Staff will listen and let you know.`);
    case 'song-check': { const r = store.decideSong(who, id, true, '', data); return did(r, r.ok && `“${r.song.title}” is on the Song List.`); }
    case 'song-edit': return did(store.editSong(who, id, data), 'Song details saved.');
    case 'staff-song-form': return did(store.addSong(who, data), `“${data.title}” is on the Song List.`);
    case 'pin-form': return did(store.setPin(who, id, data.pin), 'PIN saved.');
    case 'cat-form': return did(store.addCategory(who, data), `Category “${data.name}” added.`);
    case 'reward-form': return did(store.addReward(who, data), `Reward “${data.name}” added.`);
  }
});
app.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('tr[data-act]')) e.target.click();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (ui.open || ui.reward)) { ui.open = null; ui.reward = null; render(); }
  if (route()[1] === 'pin' && !e.target.closest?.('input, select, textarea')) {
    if (/^\d$/.test(e.key)) S.pinKey(e.key, render);
    else if (e.key === 'Backspace') S.pinKey('del', render);
  }
});

store.subscribe(render);
addEventListener('hashchange', () => { B.saveNow(); ui.form = null; ui.look = null; ui.open = null; ui.reward = null; ui.notes = null; render(); scrollTo(0, 0); });
addEventListener('pagehide', B.saveNow);
addEventListener('storage', (e) => { if (e.key?.startsWith('ab357-portal')) store.reload(); }); // another tab changed the mock data
render();
