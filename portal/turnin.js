// "Build Your Track": turning in a challenge, one small card at a time. Each finished card adds a layer to the track,
// and the last card drops it (sends it). The answers and rules are the same as before: store.checkSubmission / submit.
import { store, ui, esc, fullName, num2, go, me, toast, pts, fmtSize, typesLabel, workView, SELF_LABELS } from './shared.js';
import { acceptOf } from './data.js';
import { putFile } from './files.js';
import { studentNav } from './student.js';
import { songSearch, songKey } from './songs.js';

export const canSend = (s, c) => { const st = c && store.statusOf(s.id, c.id); return store.isOpen(c) && (st === 'available' || (st === 'denied' && c.rules.resubmit)); };
const FACES = { 1: '🌱', 2: '🎧', 3: '🎛️', 4: '🎵' };

// ---------- the record a finished track is pressed onto ----------
export const record = (c, size = '') => `<span class="rec ${size}" style="--c:${esc(store.category(c.categoryId)?.color)}" aria-hidden="true"><b>${esc(c.icon)}</b></span>`;

// ---------- layers ----------
const ORDER = ['Drums', 'Percussion', 'Bass', 'Chords', 'Melody', 'Vocals', 'FX', 'Transitions'];
const FIRST = ['Drums', 'Bass', 'Melody', 'Chords', 'Vocals', 'Percussion', 'FX', 'Transitions'];
const HUES = ['#ff9655', '#ff5d8f', '#bca0ff', '#56d9ff', '#79e3af', '#e36bff', '#5b8cff', '#2ec4b6'];
export function layers(n) {
  const use = FIRST.slice(0, n - 1), out = ORDER.filter((l) => use.includes(l)).map((name) => ({ name, hue: HUES[ORDER.indexOf(name)] }));
  while (out.length < n - 1) out.push({ name: `Layer ${out.length + 1}`, hue: HUES[out.length % HUES.length] });
  return [...out, { name: 'Master', hue: '#ffd166' }];
}

// ---------- the form ----------
const BLANK = { at: 0, max: 0, songs: [], text: '', files: [], reflection: [], checklist: [], selfRating: '' };
function start(s, c) {
  const last = store.latestFor(s.id, c.id), tutors = store.tutorsFor(s.cohortId), ok = (id) => tutors.some((t) => t.id === id);
  const lastTutor = store.submissionsOf(s.id).map((x) => x.tutorId).find(ok) || '';
  // Sent back: start from what they sent, so they fix it instead of starting over.
  const old = last?.status === 'denied' ? { songs: [...(last.songs || [])], text: last.text, files: last.files.map((x) => ({ ...x })), reflection: [...last.reflection], checklist: [...last.checklist], selfRating: last.selfRating || '' } : {};
  const base = { ...structuredClone(BLANK), ...old, djName: s.djName || '', tutorId: lastTutor, askDj: !s.djName, askTutor: !lastTutor };
  const f = { ...base, ...structuredClone(store.draft(s.id, c.id) || {}), studentId: s.id, challengeId: c.id, errors: {}, fresh: -1 };
  f.songs = store.usableSongs(f.songs);
  if (!ok(f.tutorId)) { f.tutorId = ''; f.askTutor = true; }
  const n = steps(c, f).length; f.at = Math.min(f.at, n - 1); f.max = Math.min(f.max, n - 1); // staff may have changed the card since
  return f;
}
function steps(c, f) {
  const r = c.rules, out = [];
  if (r.songs) out.push({ k: 'songs' });
  if (r.kind !== 'file') out.push({ k: 'text' });
  if (r.kind !== 'text') out.push({ k: 'files' });
  r.reflection.forEach((q, i) => out.push({ k: 'reflection', i, q }));
  if (r.checklist.length || r.needsSelf) out.push({ k: 'selfRating' });
  if (f.askDj) out.push({ k: 'djName' });
  if (f.askTutor) out.push({ k: 'tutorId' });
  return [...out, { k: 'send' }];
}
const problems = (f) => store.checkSubmission(f.studentId, f);
function stepError(st, f, all = problems(f)) {
  if (st.k === 'reflection') return String(f.reflection[st.i] || '').trim() ? '' : 'Write a few words first.';
  return st.k === 'send' ? '' : all[st.k] || '';
}

let timer;
export function saveSoon() { clearTimeout(timer); timer = setTimeout(saveNow, 400); }
export function saveNow() {
  clearTimeout(timer);
  const f = ui.form; if (!f) return;
  const { errors, fresh, studentId, challengeId, ...draft } = f;
  if (draft.max || draft.songs.length || draft.text || draft.files.length) store.saveDraft(studentId, challengeId, draft);
}

// ---------- screens ----------
function choose(s, co) {
  const mine = store.activeCategories().map((cat) => [cat, store.challengesIn(cat.id).filter((c) => canSend(s, c))]).filter(([, l]) => l.length);
  const tile = (c) => `<a class="pickcard" style="--c:${esc(store.category(c.categoryId)?.color)}" href="#/${co}/submit/${c.id}"><span>${esc(c.icon)}</span><b>${esc(c.title)}</b><small>${store.draft(s.id, c.id) ? 'Keep going' : store.statusOf(s.id, c.id) === 'denied' ? 'Remix it' : pts(c)}</small></a>`;
  return `${studentNav(s, 'submit')}<main class="student"><h1>What did you finish?</h1><p class="sub">Tap the challenge you want to turn in.</p>
    ${mine.map(([cat, l]) => `<section><h2 class="pickhead">${esc(cat.icon)} ${esc(cat.name)}</h2><div class="pickgrid">${l.map(tile).join('')}</div></section>`).join('') || '<p class="empty">Nothing to turn in right now. Nice work!</p>'}</main>`;
}

export function viewTurnIn(co, chId) {
  const s = me(co), c = store.challenge(chId);
  if (!chId) return choose(s, co);
  if (!canSend(s, c)) return `<main class="student center"><h1>This card isn’t open right now</h1><p class="sub">It may already be waiting for review, or finished.</p><a class="primary" href="#/${co}/home">Back to challenges</a></main>`;
  if (ui.form?.studentId !== s.id || ui.form.challengeId !== c.id) ui.form = start(s, c);
  const f = ui.form, list = steps(c, f), st = list[f.at], r = c.rules, all = problems(f), last = f.at === list.length - 1;
  const err = f.errors[st.k] ? `<p class="ferr" id="step-err" role="alert">⚠ ${esc(f.errors[st.k])}</p>` : '';
  const inv = err ? 'aria-invalid="true" aria-describedby="step-err"' : '';
  const area = (k, i, v, rows) => `<textarea id="f-${k}${i}" data-f="${k}" data-i="${i}" rows="${rows}" aria-labelledby="step-h" placeholder="Type here…" ${inv}>${esc(v || '')}</textarea>`;
  const tutorSel = () => `<select id="f-tutorId" data-f="tutorId" aria-label="Your tutor" ${inv}><option value="">Choose…</option>${store.tutorsFor(co).map((t) => `<option value="${t.id}" ${t.id === f.tutorId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>`;
  const djIn = () => `<input id="f-djName" data-f="djName" value="${esc(f.djName)}" maxlength="40" placeholder="e.g. DJ Nova" aria-label="DJ name" autocomplete="off" ${inv}>`;

  const [title, sub, body] = {
    songs: () => { const all = store.songList(); return ['Pick your songs!', `Choose at least ${r.songs} from the Song List.`, `${songSearch(all.length)}
      <div class="songpick" role="group" aria-labelledby="step-h">${all.map((x) => `<label class="tick big" data-song="${songKey(x)}"><input type="checkbox" data-f="songs" value="${esc(x.id)}" ${f.songs.includes(x.id) ? 'checked' : ''}> <span>${esc(x.title)}<small>${esc(x.artist)}</small><small>${x.bpm} BPM · ${esc(x.camelot)}</small></span></label>`).join('')}</div>
      <p class="sub small"><b id="songcount">${f.songs.length} picked</b> · Song not here? <a href="#/${co}/songs">Add it to the Song List</a>. Your work is saved.</p>`]; },
    text: () => ['Show us what you did!', r.prompt, `${f.songs.length && r.songs ? `<div class="songput"><span class="sub small">Tap a song to add it to your answer:</span>${f.songs.map((id) => `<button type="button" class="ghost small" data-act="song-put" data-id="${esc(id)}">${esc(store.song(id)?.title)}</button>`).join('')}</div>` : ''}${area('text', '', f.text, 6)}`],
    files: () => ['Drop your work here!', r.kind === 'file' ? r.prompt : 'Now add the file that goes with it.', `
      <input type="file" id="f-files" class="sr" data-act="pick-files" accept="${esc(acceptOf(r.types))}" ${r.maxFiles > 1 ? 'multiple' : ''} ${inv}>
      <label for="f-files" class="dropzone"><span>📎</span><b>${f.files.length ? (r.maxFiles > 1 ? 'Add another file' : 'Swap the file') : 'Choose a file'}</b><small>${esc(typesLabel(r.types))} · up to ${r.maxMB} MB${r.maxFiles > 1 ? ` · ${r.maxFiles} files max` : ''}</small></label>
      ${f.files.length ? `<ul class="chosenlist">${f.files.map((x, i) => `<li>✓ ${esc(x.name)} <span class="sub small">${fmtSize(x.size)}</span> <button type="button" class="ghost small" data-act="rm-file" data-i="${i}" aria-label="Remove ${esc(x.name)}">Remove</button></li>`).join('')}</ul>` : ''}`],
    reflection: () => [st.q, 'A sentence or two is great.', area('reflection', st.i, f.reflection[st.i], 4)],
    selfRating: () => ['How did it go?', 'Be honest. There is no wrong answer.', `
      ${r.needsSelf ? `<div class="rating" id="f-selfRating" role="radiogroup" aria-labelledby="step-h">${[1, 2, 3, 4].map((n) => `<label class="rate"><input type="radio" name="selfRating" value="${n}" data-f="selfRating" ${String(f.selfRating) === String(n) ? 'checked' : ''}><b>${FACES[n]}</b><span>${SELF_LABELS[n]}</span></label>`).join('')}</div>` : ''}
      ${r.checklist.length ? `<p class="sub small tickhead">Tap everything you did:</p><div class="checks">${r.checklist.map((q, i) => `<label class="tick big"><input type="checkbox" data-f="checklist" data-i="${i}" ${f.checklist[i] ? 'checked' : ''}> ${esc(q)}</label>`).join('')}</div>` : ''}`],
    djName: () => ['What’s your DJ name?', 'We’ll remember it, so you only do this once.', djIn()],
    tutorId: () => ['Who worked with you?', 'Pick your tutor. We’ll remember them for next time.', `<div class="tutors" role="radiogroup" aria-labelledby="step-h">${store.tutorsFor(co).map((t) => `<label class="rate"><input type="radio" name="tutorId" value="${t.id}" data-f="tutorId" ${t.id === f.tutorId ? 'checked' : ''}><span class="tname">${esc(t.name)}</span></label>`).join('')}</div>`],
    send: () => ['Your track is ready!', 'Tap any layer above to check it, or drop it now.', `
      <details class="who3"><summary><b>${esc(f.djName)}</b> · Tutor: <b>${esc(store.staffMember(f.tutorId)?.name || 'not picked')}</b> <u>Change</u></summary><div class="stack"><label>DJ name ${djIn()}</label><label>Tutor ${tutorSel()}</label></div></details>`],
  }[st.k]();

  const back = store.latestFor(s.id, c.id), remix = back?.status === 'denied' && f.at === 0;
  const lanes = layers(list.length).map((l, i) => {
    const on = last || (i < f.max && !stepError(list[i], f, all)), can = i <= f.max && i !== f.at;
    return `<button type="button" class="lane ${on ? 'on' : ''} ${i === f.fresh ? 'fresh' : ''}" style="--c:${l.hue}" data-act="step" data-i="${i}" ${i === f.at ? 'aria-current="step"' : ''} ${can ? '' : 'disabled'} aria-label="${l.name}: card ${i + 1} of ${list.length}${on ? ', done' : ''}"><span>${l.name}</span><i>${Array.from({ length: 28 }, (_, n) => `<u style="--h:${22 + Math.round(Math.abs(Math.sin((n + 1) * (i + 1.3))) * 74)}%;--n:${n}"></u>`).join('')}</i></button>`;
  }).join('');
  f.fresh = -1;
  return `<main class="student turnin" style="--c:${esc(store.category(c.categoryId)?.color)}">
    <div class="thead"><span class="ticon">${esc(c.icon)}</span><div><b>${esc(c.title)}</b><span class="sub small">Card ${f.at + 1} of ${list.length}</span></div><a class="ghost small" href="#/${co}/home">Save &amp; exit</a></div>
    <div class="track" role="group" aria-label="Your track">${lanes}</div>
    ${remix ? `<div class="remix"><b>🔁 Remix time!</b> ${back.decisionNote ? `Your site lead said: “${esc(back.decisionNote)}”` : 'Make your changes and send it again.'} <span class="sub small">Your old answers are still here.</span></div>` : ''}
    <form class="stepcard" data-act="turn-in" novalidate><h1 id="step-h" tabindex="-1">${esc(title)}</h1><p class="sub">${esc(sub)}</p>${body}${err}
      <div class="stepnav">${f.at ? '<button type="button" class="ghost" data-act="step-back">Back</button>' : '<span></span>'}
        ${last ? '<button class="dropit" id="step-go">DROP IT</button>' : '<button class="nextbtn" id="step-go">Next</button>'}</div></form></main>`;
}

export function viewDropped(co, subId) {
  const s = me(co), sub = store.submission(subId), c = sub && store.challenge(sub.challengeId);
  if (!c || sub.studentId !== s.id) return go(`${co}/home`), undefined;
  return `<main class="student dropped">${record(c, 'huge')}<h1 id="step-h" tabindex="-1">Dropped!</h1>
    <p><b>${esc(c.title)}</b> is waiting for review.</p><p class="sub">When your site lead approves it, the record joins your collection and you get ${c.points == null ? 'your points' : `${c.points} point${c.points === 1 ? '' : 's'}`}.</p>
    <div class="stepnav mid"><a class="nextbtn" href="#/${co}/home">Pick another challenge</a><a class="ghost" href="#/${co}/collection">See my collection</a></div></main>`;
}

// ---------- moving between cards ----------
const show = (render) => { render(); scrollTo(0, 0); document.getElementById('step-h')?.focus({ preventScroll: true }); };
export function toStep(i, render) {
  const f = ui.form; if (!f || i < 0 || i > f.max) return;
  f.at = i; f.errors = {}; saveNow(); show(render);
}
export function next(co, render) {
  const s = me(co), f = ui.form; if (!s || !f) return;
  const c = store.challenge(f.challengeId), list = steps(c, f), st = list[f.at];
  if (st.k !== 'send') {
    const e = stepError(st, f);
    if (e) { f.errors = { [st.k]: e }; render(); return document.querySelector('.stepcard :is(textarea, input, select)')?.focus(); }
    if (f.at === f.max) f.fresh = f.at; // this layer just got added: play it once
    f.at += 1; f.max = Math.max(f.max, f.at); f.errors = {}; saveNow(); return show(render);
  }
  const all = problems(f), bad = list.findIndex((x) => stepError(x, f, all));
  if (bad >= 0) { f.at = bad; f.errors = { [list[bad].k]: stepError(list[bad], f, all) }; toast('One layer needs a fix first.'); return show(render); }
  const other = Object.values(all)[0]; if (other) return toast(other); // tutor or DJ name cleared on the last card
  clearTimeout(timer);
  const r = store.submit(s.id, f);
  if (!r.ok) return toast(Object.values(r.errors || {})[0] || r.error);
  store.saveDraft(s.id, c.id, null); ui.form = null;
  go(`${co}/dropped/${r.submission.id}`);
}
// Drops a picked song's title into the answer, where the cursor is.
export function putSong(id) {
  const t = document.getElementById('f-text'), title = store.song(id)?.title; if (!t || !title) return;
  const before = t.value.slice(0, t.selectionStart), gap = !before || /\n$|\s$/.test(before) ? '' : /[:,.]$/.test(before) ? ' ' : ', ';
  t.setRangeText(gap + title, t.selectionStart, t.selectionEnd, 'end'); t.focus(); t.dispatchEvent(new Event('input', { bubbles: true }));
}
export async function addFiles(files, render) {
  const f = ui.form; if (!f) return;
  const r = store.challenge(f.challengeId).rules, metas = [];
  for (const x of files) {
    const m = { name: x.name, type: x.type, size: x.size, key: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) };
    const e = store.fileProblem(m, r);
    if (e) { f.errors = { files: e }; continue; }
    try { await putFile(m.key, x); metas.push(m); } catch { f.errors = { files: 'This browser couldn’t save that file. Try a smaller one.' }; }
  }
  if (metas.length) { f.files = r.maxFiles === 1 ? metas.slice(-1) : [...f.files, ...metas]; f.errors = {}; }
  saveNow(); if (ui.form === f) render();
}
