// "My Work": everything a student has turned in, by kind of work. Approved work first; the rest is under "Not approved yet".
import { store, ui, esc, fmtDate, chip, go, me, evFile } from './shared.js';
import { studentNav, modal } from './student.js';

export const KINDS = { art: ['🎨', 'Logos & art'], writing: ['📝', 'Song lists & writing'], audio: ['🎧', 'Recordings'], video: ['🎬', 'Videos'], doc: ['📄', 'Documents'] };
export function kindOf(file) {
  const t = file.type || '', ext = String(file.name).split('.').pop().toLowerCase();
  if (t.startsWith('image/') || ['ai', 'psd', 'svg'].includes(ext)) return 'art';
  if (t.startsWith('audio/') || ['wav', 'mp3', 'aif', 'aiff', 'als'].includes(ext)) return 'audio';
  if (t.startsWith('video/') || ['mp4', 'mov'].includes(ext)) return 'video';
  return 'doc';
}
// One piece per file, plus one for written work: [{ kind, sub, file? }]
export const piecesOf = (sub) => [...(sub.text ? [{ kind: 'writing', sub }] : []), ...sub.files.map((file) => ({ kind: kindOf(file), sub, file }))];

function tile({ kind, sub, file }) {
  const c = store.challenge(sub.challengeId); if (!c) return '';
  const inside = kind === 'writing' ? `<blockquote class="paper">${esc(sub.text)}</blockquote>`
    : `<div class="wmedia k-${kind}"><span class="wicon" aria-hidden="true">${KINDS[kind][0]}</span>${evFile(sub, file)}</div>`;
  const when = sub.status === 'approved' ? `✓ Approved ${fmtDate(sub.decidedAt)}` : sub.status === 'pending' ? chip('pending', '⏳ Waiting for review') : chip('denied', '🔁 Remix it');
  return `<li class="wtile" style="--c:${esc(store.category(c.categoryId)?.color)}">${inside}<div class="wfoot"><b>${esc(c.title)}</b><span class="sub small">${when}</span>
    <button class="ghost small" data-act="open" data-id="${c.id}" aria-label="Open ${esc(c.title)}">Open</button></div></li>`;
}

export function viewWork(co) {
  const s = me(co); if (!s) return go(co), undefined;
  // One entry per challenge: the approved try if there is one, otherwise the latest.
  const seen = new Map();
  for (const x of store.submissionsOf(s.id)) if (!seen.has(x.challengeId) || (x.status === 'approved' && seen.get(x.challengeId).status !== 'approved')) seen.set(x.challengeId, x);
  const all = [...seen.values()].sort((a, b) => (b.decidedAt || b.submittedAt) - (a.decidedAt || a.submittedAt)).flatMap(piecesOf);
  const done = all.filter((p) => p.sub.status === 'approved'), rest = all.filter((p) => p.sub.status !== 'approved');
  const kinds = Object.keys(KINDS).filter((k) => done.some((p) => p.kind === k));
  const f = kinds.includes(ui.work) || (ui.work === 'rest' && rest.length) ? ui.work : '';
  const tab = (k, label, n) => `<button id="wk-${k || 'all'}" data-act="work" data-k="${k}" aria-pressed="${f === k}">${label} <span>${n}</span></button>`;
  const group = (title, list) => (list.length ? `<section><h2>${title}</h2><ul class="wgrid">${list.map(tile).join('')}</ul></section>` : '');
  return `${studentNav(s, 'work')}<main class="student mywork"><h1>MY WORK</h1><p class="sub">Everything you’ve made. Look at it, play it or read it again any time.</p>
    ${all.length ? `<div class="wtabs" role="group" aria-label="Show">${tab('', 'All approved', done.length)}${kinds.map((k) => tab(k, `${KINDS[k][0]} ${KINDS[k][1]}`, done.filter((p) => p.kind === k).length)).join('')}${rest.length ? tab('rest', '⏳ Not approved yet', rest.length) : ''}</div>` : ''}
    ${f === 'rest' ? group('⏳ Not approved yet', rest) : kinds.filter((k) => !f || f === k).map((k) => group(`${KINDS[k][0]} ${KINDS[k][1]}`, done.filter((p) => p.kind === k))).join('')}
    ${!done.length && f !== 'rest' ? `<div class="wempty"><p><b>${all.length ? 'Nothing approved yet.' : 'Your studio is empty for now.'}</b></p><p class="sub">When your site lead approves a challenge, your work shows up here.</p><a class="nextbtn" href="#/${co}/home">Pick a challenge</a></div>` : ''}
  </main>${modal(s)}`;
}
