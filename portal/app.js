// ArtBeat 357 Kids portal prototype: student portal (artbeatkids.org/<cohort>, e.g. /hms27) + staff portal (/staff).
// One shared mock store (store.js); screens in student.js and staff.js; this file does routing and input.
import { store, app, ui, go, route, me, staffMe, toast, hydrateFiles, esc, STUDENT_KEY, STAFF_KEY } from './shared.js';
import { DEMO_PASSWORD } from './data.js';
import { putFile, clearFiles } from './files.js';
import * as S from './student.js';
import * as T from './staff.js';

// Old links (#/HMS/...) go to the Hoover class of 2027. A real host serving artbeatkids.org/hms27 lands on the same page.
const LEGACY = { HMS: 'hms27' };
const lastPart = location.pathname.split('/').filter(Boolean).pop();
if (!location.hash && store.cohort(lastPart)) location.hash = '#/' + lastPart;

function shell(inner, portal, co) {
  const url = portal === 'staff' ? 'artbeatkids.org/staff' : `artbeatkids.org/${store.cohort(co) ? co : ''}`;
  return `<div class="demobar"><span class="tag">Demo · sample data only</span>
    <span class="fakeurl" title="Simulated address">🔒 ${esc(url)}</span>
    <div class="switch" role="group" aria-label="Switch portal">
      <button data-act="portal-student" class="${portal === 'student' ? 'on' : ''}">Student portal</button>
      <button data-act="portal-staff" class="${portal === 'staff' ? 'on' : ''}">Staff portal</button></div>
    <button data-act="reset" class="ghost">Reset demo data</button></div>${inner}`;
}

function staffPage(a, b, c) {
  const can = (p) => store.can(a, p);
  if (b === 'review') return c ? T.viewSubmission(a, c) : T.viewReview(a);
  if (b === 'students') return c ? T.viewStudent(a, c) : T.viewStudents(a);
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
    html = { pin: () => S.viewPin(a, c), home: () => S.viewHome(a), collection: () => S.viewCollection(a), rewards: () => S.viewRewards(a), submit: () => S.viewSubmit(a, c) }[b]?.() ?? S.viewProfiles(a);
  }
  if (html === undefined) return; // the view redirected
  document.body.className = `is-${portal}`;
  app.innerHTML = shell(html, portal, a);
  hydrateFiles(app);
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
    case 'portal-student': { const c = ui.lastCohort; return go(c ? (me(c) ? `${c}/home` : c) : ''); }
    case 'portal-staff': return go('staff/dashboard');
    case 'reset': if (confirm('Reset all demo data back to the starting sample?')) {
      store.reset(); localStorage.removeItem('ab357-staffsite-v1'); clearFiles().catch(() => {}); sessionStorage.removeItem(STUDENT_KEY); sessionStorage.removeItem(STAFF_KEY);
      Object.assign(ui, { open: null, reward: null, form: null, cohort: '' }); go(''); toast('Demo data reset.'); } return;
    // student
    case 'pick': ui.pin = { mode: null }; return go(`${co()}/pin/${id}`);
    case 'key': return S.pinKey(el.dataset.k, render);
    case 'back-profiles': return go(co());
    case 'logout': sessionStorage.removeItem(STUDENT_KEY); ui.open = null; ui.form = null; return go(co());
    case 'cat': ui.cat = id; return render();
    case 'open': ui.open = id; return render();
    case 'close': ui.open = null; ui.reward = null; return render();
    case 'open-reward': ui.reward = id; return render();
    case 'request-reward': { const r = store.requestReward(me(co()).id, id); if (r.ok) ui.reward = null; return did(r, `Requested “${store.reward(id)?.name}”! Your site lead will approve it. 🎟`); }
    case 'rm-file': ui.form.files.splice(Number(el.dataset.i), 1); return render();
    case 'jump': { e.preventDefault(); const k = el.dataset.k;
      const t = document.getElementById({ files: 'f-files', reflection: 'f-ref-0' }[k] || `f-${k}`);
      (k === 'selfRating' ? t?.querySelector('input') : k === 'files' ? document.querySelector('label[for="f-files"]') : t)?.focus(); t?.scrollIntoView({ block: 'center' }); return; }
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
    case 'unlock': return did(store.unlock(who, id), `${name(id)} can try their PIN 3 more times.`);
    case 'color': return did(store.setColor(who, id, el.dataset.c), 'Profile colour updated.');
    case 'pin-reset': if (confirm('Reset this mock PIN? The student will create a new one at next login.')) did(store.setPin(who, id, null), 'PIN reset. They’ll make a new one next login.'); return;
    case 'toggle-cat': return did(store.toggleCategory(who, id), 'Category updated.');
  }
});

// Turn-in form fields write straight into ui.form (no redraw while typing), so nothing typed is lost.
function formField(el, redraw) {
  const f = ui.form, k = el.dataset.f;
  if (!f || !k) return;
  if (k === 'reflection') f.reflection[el.dataset.i] = el.value;
  else if (k === 'checklist') f.checklist[el.dataset.i] = el.checked;
  else f[k] = el.value;
  delete f.errors[k];
  if (k === 'challengeId') { f.reflection = []; f.checklist = []; f.files = []; delete f.errors.files; delete f.errors.text; delete f.errors.reflection; }
  if (redraw && ['challengeId', 'selfRating', 'tutorId'].includes(k)) render();
}
app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.f) formField(el, false);
  if (el.dataset.rf === 'q') { ui.rf.q = el.value; render(); }
});
app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.f) return formField(el, true);
  if (el.dataset.rf && el.dataset.rf !== 'q') { ui.rf[el.dataset.rf] = el.value; return render(); }
  if (el.dataset.act === 'pick-files') { ui.form.files.push(...el.files); delete ui.form.errors.files; el.value = ''; return render(); }
  if (el.dataset.act === 'cohort-filter') { ui.cohort = el.value; return render(); }
  if (el.dataset.act === 'color-input') did(store.setColor(staffMe(), el.dataset.id, el.value), 'Profile colour updated.');
});

const newKey = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
async function turnIn() {
  const c = co(), s = me(c), f = ui.form;
  if (!s || !f) return;
  const meta = f.files.map((x) => ({ name: x.name, type: x.type, size: x.size }));
  const errors = store.checkSubmission(s.id, { ...f, files: meta });
  if (Object.keys(errors).length) {
    f.errors = errors; render(); toast('Some parts need attention — see the red notes.');
    return document.querySelector('.errbox a')?.click();
  }
  try { for (const m of meta) { m.key = newKey(); await putFile(m.key, f.files[meta.indexOf(m)]); } }
  catch { return toast('Couldn’t save the file in this browser (storage full?). Try a smaller file.'); }
  const r = store.submit(s.id, { ...f, files: meta });
  if (!r.ok) { f.errors = r.errors || {}; render(); return toast(r.error); }
  ui.form = null; ui.openAfter = r.submission.challengeId;
  go(`${c}/home`);
  toast('Sent! Your tutor will score it, then your site lead reviews it. ⏳');
}
app.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target, fd = new FormData(form), data = Object.fromEntries(fd), act = form.dataset.act, id = form.dataset.id, who = staffMe();
  switch (act) {
    case 'turn-in': return turnIn();
    case 'staff-login': { const r = store.staffLogin(data.username, data.password);
      if (!r.ok) return toast(r.error);
      sessionStorage.setItem(STAFF_KEY, r.staff.id); ui.cohort = ''; go('staff/dashboard'); return render(); }
    case 'score-form': return did(store.score(who, id, data.score, data.notes), 'Score saved.');
    case 'card-form': {
      const rules = { kind: data.kind, maxMB: data.maxMB, maxFiles: data.maxFiles, types: fd.getAll('types'), prompt: data.prompt, reflection: data.reflection, checklist: data.checklist,
        needsSelf: fd.has('needsSelf'), needsTutor: fd.has('needsTutor'), resubmit: fd.has('resubmit'), configured: fd.has('configured') };
      const r = store.saveChallenge(who, { id, num: data.num, title: data.title, categoryId: data.categoryId, points: data.points, format: data.format, icon: data.icon, desc: data.desc, active: fd.has('active'), rules });
      if (r.ok) go('staff/challenges');
      return did(r, `Card “${data.title}” saved. Students see the change straight away.`);
    }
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
addEventListener('hashchange', () => { ui.open = ui.openAfter || null; ui.openAfter = null; ui.reward = null; ui.notes = null; render(); scrollTo(0, 0); });
addEventListener('storage', (e) => { if (e.key?.startsWith('ab357-portal')) store.reload(); }); // another tab changed the mock data
render();
