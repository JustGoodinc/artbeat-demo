// The Song List: students suggest songs, staff check them, and approved songs can be picked inside challenges.
import { store, esc, chip, go, me } from './shared.js';
import { studentNav } from './student.js';
import { canSend } from './turnin.js';

export const MOODS = ['Happy', 'Hype', 'Calm', 'Moody', 'Sad', 'Dreamy'];
// Shared by the student form and the staff form.
export const KEYS = Array.from({ length: 12 }, (_, i) => [`${i + 1}A`, `${i + 1}B`]).flat();
const GENRES = ['Pop', 'Hip-hop', 'R&B', 'Dance', 'House', 'Rock', 'Latin', 'Lo-fi', 'Indie', 'Other'], GOOD_FOR = ['School dance', 'Pep rally', 'Party', 'Cookout', 'Hanging out', 'Studying', 'Winding down'];
// x: the song being checked or edited. staff: BPM and key are required, because approved songs always have them.
export function songFields(x = {}, staff = false) {
  const need = staff ? 'required' : '', opt = (list, cur) => [...new Set([...list, cur].filter(Boolean))].map((v) => `<option value="${esc(v)}" ${String(v) === String(cur ?? '') ? 'selected' : ''}>${esc(v)}</option>`).join('');
  return `<label>Song title <input name="title" required maxlength="80" autocomplete="off" value="${esc(x.title)}"></label><label>Artist <input name="artist" required maxlength="80" autocomplete="off" value="${esc(x.artist)}"></label>
  <label>BPM <input name="bpm" type="number" min="40" max="240" placeholder="${staff ? 'e.g. 120' : 'Not sure? Leave blank'}" value="${esc(x.bpm ?? '')}" ${need}></label>
  <label>Camelot key <select name="camelot" ${need}><option value="">${staff ? 'Choose…' : 'Not sure'}</option>${opt(KEYS, x.camelot)}</select></label>
  <label>Intended mood <select name="mood" required><option value="">Choose…</option>${opt(MOODS, x.mood)}</select></label>
  <label>Energy <select name="energy"><option value="">Not sure</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${x.energy === n ? 'selected' : ''}>${n} – ${['Very chill', 'Chill', 'Medium', 'High', 'Full power'][n - 1]}</option>`).join('')}</select></label>
  <label>Genre <select name="genre"><option value="">Not sure</option>${opt(GENRES, x.genre)}</select></label>
  <label>Good for <select name="goodFor"><option value="">Not sure</option>${opt(GOOD_FOR, x.goodFor)}</select></label>
  <label class="wide">Link to listen (optional) <input name="link" type="url" maxlength="300" placeholder="https://…" value="${esc(x.link)}"></label>`;
}
export const listenLink = (x) => (x.link ? ` <a href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">Listen ↗</a>` : '');
export const songTags = (x) => `<span class="stags">${[x.bpm ? [`${x.bpm} BPM`, 'bpm'] : 0, x.camelot ? [`Key ${x.camelot}`, 'key'] : 0, x.mood ? [x.mood, ''] : 0, x.energy ? [`Energy ${x.energy}/5`, ''] : 0, x.genre ? [x.genre, ''] : 0, x.goodFor ? [`Good for: ${x.goodFor}`, ''] : 0].filter(Boolean).map(([t, c]) => `<i class="${c}">${esc(t)}</i>`).join('')}</span>`;
export const songSearch = (n) => (n > 5 ? '<input type="search" class="songq" data-songq placeholder="Search by title, artist, mood, key…" aria-label="Search songs">' : '');
export const songKey = (x) => esc([x.title, x.artist, x.mood, x.genre, x.goodFor, x.camelot && `key ${x.camelot}`, x.bpm && `${x.bpm} bpm`].filter(Boolean).join(' ').toLowerCase());

export function viewSongs(co) {
  const s = me(co); if (!s) return go(co), undefined;
  const list = store.songList(), mine = store.songsOf(s.id).filter((x) => x.status !== 'approved');
  const cards = store.activeCategories().flatMap((c) => store.challengesIn(c.id)).filter((c) => c.rules.songs && canSend(s, c));
  // First names only, and only for classmates: another class never sees who suggested a song.
  const from = (x) => { const k = store.student(x.by); return x.by === s.id ? '⭐ You added this' : k?.cohortId === co ? `Added by ${esc(k.first)}` : ''; };
  return `${studentNav(s, 'songs')}<main class="student songs"><h1>SONG LIST</h1><p class="sub">Every song here is approved for school. Use them in your challenges, or add one of your own.</p>
    <details class="songadd"><summary>＋ Add a song</summary><form class="stack" data-act="song-form">${songFields()}
      <p class="sub small wide">Not sure of the BPM or key? Leave them blank and staff will fill them in.</p>
      <label class="wide">Why should we add it? (optional) <input name="why" maxlength="200"></label>
      <label class="tick big wide"><input type="checkbox" name="clean" required> I listened to the whole song and the words are OK for school</label>
      <button class="nextbtn">Send for approval</button></form></details>
    ${mine.length ? `<section><h2>My suggestions</h2><ul class="songlist">${mine.map((x) => `<li><span class="note" aria-hidden="true">🎵</span><div><b>${esc(x.title)}</b><span class="sub small">${esc(x.artist)}</span>${songTags(x)}${x.status === 'denied' ? `<span class="sub small">“${esc(x.note)}”</span>` : ''}</div>${x.status === 'pending' ? chip('pending', '⏳ Waiting for approval') : chip('denied', 'Not this one')}</li>`).join('')}</ul></section>` : ''}
    ${cards.length ? `<section class="usein"><h2>Use these songs in</h2><p>${cards.map((c) => `<a class="pill" href="#/${co}/submit/${c.id}">${esc(c.icon)} ${esc(c.title)}</a>`).join('')}</p></section>` : ''}
    <section><h2>Approved songs <span class="sub small">${list.length}</span></h2>${songSearch(list.length)}
      <ul class="songlist two">${list.map((x) => `<li data-song="${songKey(x)}"><span class="note" aria-hidden="true">🎵</span><div><b>${esc(x.title)}</b><span class="sub small">${esc(x.artist)}${listenLink(x)}</span>${songTags(x)}${from(x) ? `<span class="sub small">${from(x)}</span>` : ''}</div></li>`).join('')}</ul>
      ${list.length ? '' : '<p class="empty">No songs yet. Add the first one!</p>'}<p class="empty" data-songnone hidden>No song like that yet. You can add it above.</p></section></main>`;
}
