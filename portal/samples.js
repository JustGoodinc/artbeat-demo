// Stand-in files for the made-up students, so their work has something to look at and listen to. Nothing here is real work.
import { TEXTURES, COLORS, NEON } from './icons.js';
import { esc } from './frame.js';
const nth = (set, n) => Object.values(set)[n % Object.keys(set).length];

function art(n, icon, name) {
  const size = Math.min(44, 420 / Math.max(6, name.length));
  return new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" width="640" height="480"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${nth(COLORS, n * 3)}"/><stop offset="1" stop-color="${nth(COLORS, n * 3 + 4)}"/></linearGradient></defs>
    <rect width="320" height="240" fill="url(#g)"/><svg viewBox="0 0 100 100" width="320" height="320" y="-40" opacity=".3">${nth(TEXTURES, n)}</svg>
    <circle cx="160" cy="96" r="58" fill="#101219" stroke="${nth(NEON, n)}" stroke-width="7"/><text x="160" y="117" font-size="58" text-anchor="middle">${esc(icon)}</text>
    <text x="160" y="204" font-size="${size}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-style="italic" fill="#fff" text-anchor="middle">${esc(name)}</text></svg>`], { type: 'image/svg+xml' });
}
// Four seconds of kick, hat and a little melody as a WAV file.
function beat(n) {
  const rate = 11025, len = rate * 4, step = rate / 4, notes = [0, 3, 5, 7, 10, 12], v = new DataView(new ArrayBuffer(44 + len * 2));
  const str = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) {
    const k = Math.floor(i / step), t = (i % step) / rate, f = 220 * 2 ** (notes[(k * (n % 5 + 2) + n) % 6] / 12);
    const kick = k % 2 ? 0 : Math.sin(2 * Math.PI * 9 * (1 - Math.exp(-t * 30))) * Math.exp(-t * 14), hat = k % 2 ? (Math.random() * 2 - 1) * Math.exp(-t * 60) : 0;
    v.setInt16(44 + i * 2, 32767 * 0.8 * (kick * 0.6 + hat * 0.2 + Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 7) * 0.2), true);
  }
  return new Blob([v], { type: 'audio/wav' });
}
export function sampleBlob(type, n, icon, name) { return type.startsWith('image/') ? art(n, icon, name) : type.startsWith('audio/') ? beat(n) : null; }
