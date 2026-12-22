// Shared pieces for the student and staff screens: the one store, screen state, and small view helpers.
import { createStore } from './store.js';
import { getFile } from './files.js';
import { sampleBlob } from './samples.js';
import { CHALLENGES, FILE_TYPES, CATEGORIES } from './data.js';
import { esc, COIN, rewardIcon } from './frame.js';
import { iconHtml, iconOf } from './icons.js';

export const store = createStore();
export const app = document.getElementById('app');
// Screen-only state (not saved): open pop-ups, the PIN pad, the turn-in form being filled in, staff filters.
export const ui = { open: null, reward: null, pin: { mode: null, first: '', entry: '', error: '' }, form: null, cohort: '', rf: { status: 'pending', cat: '', card: '', tutor: '', q: '' } };
export const STUDENT_KEY = 'ab357-student', STAFF_KEY = 'ab357-staff';

export { esc, COIN, rewardIcon };
export const fmtDate = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
export const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
export const fmtSize = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
export const fullName = (s) => `${s.first} ${s.last}`;
export const num2 = (c) => String(c.num).padStart(2, '0');
// The original cards have a character picture (made with character-rig, one per card id). Cards staff add, or give a new icon, show their emoji.
const DRAWN = new Map(CHALLENGES.map((c) => [c.id, c.icon]));
// A group's drawn icon, as long as staff haven't picked another one for it.
const GROUPS = new Map(CATEGORIES.map((c) => [c.id, c.icon]));
export const catIcon = (c) => (c && GROUPS.get(c.id) === c.icon ? `<img class="cati" src="img/nav/${c.id}.webp" alt="" width="28" height="28" decoding="sync">` : esc(c?.icon));
export const picture = (c) => (DRAWN.get(c.id) === c.icon ? `<span class="pic"><img src="img/cards/${c.id}.webp" alt="" width="720" height="480" loading="lazy"></span>` : `<span>${esc(c.icon)}</span>`);
export const avatar = (s, size = '') => iconHtml(iconOf(s), s.first, size);
export const STATUS = { available: 'Available', pending: 'Pending Review', completed: 'Completed', denied: 'Denied · try again', approved: 'Approved', soon: 'Coming soon' };
export const chip = (st, label = STATUS[st]) => `<span class="chip st-${st}">${label}</span>`;
export const DECIDED = { approved: 'Approved', denied: 'Denied' };
export const pts = (c) => (c.points == null ? 'Points TBD' : `${c.points} pts`);
export const SELF_LABELS = { 1: 'I need more practice', 2: 'I am learning', 3: 'I can do this', 4: 'I can do this confidently' };
export const SCORE_LABELS = { 1: 'Beginning', 2: 'Developing', 3: 'Proficient', 4: 'Advanced' };
export const typesLabel = (types) => types.map((t) => FILE_TYPES[t]?.label).join(', ');

export const route = () => location.hash.replace(/^#\/?/, '').split('/');
export const go = (path) => { location.hash = '#/' + path; };
// The signed-in student, but only inside their own cohort's pages (a /hms28 page never shows a /hms27 student).
export const me = (cohortId) => { const s = store.student(sessionStorage.getItem(STUDENT_KEY)); return s && s.active !== false && s.cohortId === cohortId ? s : null; };
export const staffMe = () => { const s = store.staffMember(sessionStorage.getItem(STAFF_KEY)); return s?.active ? s : null; };

// The toast lives outside #app so showing or hiding it never redraws the page (and never wipes what someone is typing).
const toastEl = Object.assign(document.createElement('div'), { className: 'toast', role: 'status' });
toastEl.hidden = true; document.body.append(toastEl);
export function toast(msg) { toastEl.textContent = msg; toastEl.hidden = !msg; clearTimeout(toast.t); toast.t = setTimeout(() => { toastEl.hidden = true; }, 3200); }

export const bar = (p, color) => `<div class="bar" role="progressbar" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100"><span style="--p:${p.pct / 100};--c:${esc(color)}"></span></div>`;
export const progressRow = (studentId, cat) => {
  const p = store.progress(studentId, cat.id);
  return `<div class="prog"><div class="prog-head"><b>${catIcon(cat)} ${esc(cat.name.toUpperCase())}</b><span>${p.total ? `${p.done} / ${p.total} Challenges Completed · ${p.pct}%` : 'No challenges yet'}</span></div>${bar(p, cat.color)}</div>`;
};
// Horizontal bar chart from [{label, value, color}]. Plain HTML so it needs no chart library.
export function hbars(rows, { fmt = (v) => v, max, empty = 'No data yet.' } = {}) {
  if (!rows.length || rows.every((r) => !r.value)) return `<p class="empty">${empty}</p>`;
  const top = max ?? Math.max(...rows.map((r) => r.value), 1);
  return `<div class="chart">${rows.map((r) => `<div class="crow"><span class="clabel" title="${esc(r.label)}">${esc(r.label)}</span>
    <span class="ctrack"><span class="cfill" style="--p:${(r.value || 0) / top};--c:${esc(r.color || '#5b8cff')}"></span></span><b class="cval">${fmt(r.value)}</b></div>`).join('')}</div>`;
}

// One turned-in file. hydrateFiles() adds the picture or player after the page is drawn. No key = a made-up sample file.
export function evFile(sub, f) {
  const c = store.challenge(sub.challengeId);
  return `<div class="evfile" data-file="${esc(f.key || `sample:${sub.id}`)}" ${f.key ? '' : `data-n="${c?.num || 1}" data-icon="${esc(c?.icon)}" data-dj="${esc(sub.djName || sub.name)}"`} data-name="${esc(f.name)}" data-type="${esc(f.type)}">📎 <b>${esc(f.name)}</b>
    <span class="sub small">${f.key ? fmtSize(f.size || 0) : 'made-up sample'}</span></div>`;
}
// What a student turned in: answer text, files (loaded from IndexedDB after render), reflection and self-check.
export function workView(sub, { compact = false } = {}) {
  const ch = store.challenge(sub.challengeId), r = ch?.rules;
  const files = sub.files.map((f) => evFile(sub, f)).join('');
  const songs = (sub.songs || []).map((id) => store.song(id)).filter(Boolean);
  const work = `${songs.length ? `<p class="usedsongs">🎵 <b>Songs:</b> ${songs.map((x) => esc(`${x.title} (${x.artist})`)).join(', ')}</p>` : ''}${sub.text ? `<blockquote class="evtext">${esc(sub.text)}</blockquote>` : ''}${files}`;
  if (compact) return work;
  const refl = (r?.reflection || []).map((q, i) => `<dt>${esc(q)}</dt><dd>${esc(sub.reflection[i]) || '<span class="sub small">(no answer)</span>'}</dd>`).join('');
  const checks = (r?.checklist || []).map((q, i) => `<li>${sub.checklist[i] ? '☑' : '☐'} ${esc(q)}</li>`).join('');
  return `<div class="work"><h3>Work</h3>${work || '<p class="empty">Nothing attached.</p>'}
    ${refl ? `<h3>Reflection</h3><dl class="refl">${refl}</dl>` : ''}
    ${checks || sub.selfRating ? `<h3>Self-assessment</h3>${checks ? `<ul class="checks">${checks}</ul>` : ''}${sub.selfRating ? `<p>Rating: <b>${sub.selfRating} – ${SELF_LABELS[sub.selfRating]}</b></p>` : ''}` : ''}</div>`;
}

// After each render, swap file placeholders for playable previews and download links.
const urls = new Map();
export function hydrateFiles(root) {
  root.querySelectorAll('[data-file]').forEach(async (el) => {
    const key = el.dataset.file, sample = key.startsWith('sample:'), type = el.dataset.type || '', name = el.dataset.name;
    let url = urls.get(key);
    if (!url) {
      const blob = sample ? sampleBlob(type, Number(el.dataset.n), el.dataset.icon, el.dataset.dj) : await getFile(key).catch(() => null);
      if (!blob && sample) return; // e.g. a sample video: name only
      if (!blob) { el.querySelector('.sub').textContent = ' · file is not saved in this browser'; return; }
      url = URL.createObjectURL(blob); urls.set(key, url);
    }
    if (!el.isConnected) return;
    const media = type.startsWith('image/') ? `<img class="evmedia" src="${url}" alt="${esc(name)}">`
      : type.startsWith('audio/') ? `<audio class="evmedia" controls src="${url}"></audio>`
      : type.startsWith('video/') ? `<video class="evmedia" controls src="${url}"></video>` : '';
    if (!sample) el.querySelector('b').outerHTML = `<a href="${url}" download="${esc(name)}">${esc(name)}</a>`;
    if (media) el.insertAdjacentHTML('afterend', media);
  });
}
