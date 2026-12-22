// Student icons: a white initial on a texture. Readable by design, so nobody has to check:
//  - every COLORS entry has at least 4.5:1 contrast with white (test-demo.mjs measures it),
//  - textures are only ever black on top of that colour, so they can only help the letter,
//  - bright NEON colours are used for the outer ring, which the letter never touches.
export const COLORS = { 'Hot pink': '#c2255c', Ember: '#b8420f', Gold: '#8a5a00', Lime: '#3f7a14', Teal: '#0b7a70', Sky: '#0b6fa4', Royal: '#2f55d4', Violet: '#6d3fd1', Magenta: '#a626b8', Cherry: '#c02a2a', Midnight: '#1e2440' };
export const NEON = { Cyan: '#56d9ff', Orange: '#ff9655', Mint: '#79e3af', Pink: '#ff5d8f', Lilac: '#bca0ff', Yellow: '#ffd166' };
const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const line = 'fill="none" stroke="#000"';
export const TEXTURES = {
  Vinyl: R(7, (i) => `<circle cx="50" cy="50" r="${8 + i * 7}" ${line} stroke-width="2.6"/>`),
  Equalizer: R(9, (i) => { const h = [30, 55, 80, 45, 95, 60, 85, 40, 65][i]; return `<rect x="${3 + i * 11}" y="${100 - h}" width="7" height="${h}"/>`; }),
  Waveform: R(5, (i) => `<path d="M0 ${12 + i * 20}l8-9 8 18 8-18 8 18 8-18 8 18 8-18 8 18 8-18 8 18 8-18 8 9" ${line} stroke-width="3"/>`),
  'Sound grid': R(64, (i) => `<circle cx="${6 + (i % 8) * 12.6}" cy="${6 + (i >> 3) * 12.6}" r="${2 + ((i * 7) % 4)}"/>`),
  Disco: R(100, (i) => { const x = i % 10, y = Math.floor(i / 10); return (x + y) % 2 ? '' : `<rect x="${x * 10}" y="${y * 10}" width="10" height="10" opacity="${0.5 + ((i * 3) % 5) / 10}"/>`; }),
  'Drum pads': R(16, (i) => `<rect x="${4 + (i % 4) * 24}" y="${4 + (i >> 2) * 24}" width="19" height="19" rx="4" opacity="${(0.5 + ((i * 5) % 4) / 6).toFixed(2)}"/>`),
  Cassette: `<rect x="8" y="22" width="84" height="56" rx="7" ${line} stroke-width="5"/><circle cx="32" cy="50" r="13"/><circle cx="68" cy="50" r="13"/><path d="M26 78l5-12h38l5 12M0 10h100M0 90h100" ${line} stroke-width="5"/>`,
  Speaker: `<circle cx="50" cy="50" r="46" ${line} stroke-width="7"/><circle cx="50" cy="50" r="33" ${line} stroke-width="5"/><circle cx="50" cy="50" r="20"/>`,
  Scratch: R(12, (i) => `<path d="M${-40 + i * 14} 100L${10 + i * 14} 0" stroke="#000" stroke-width="${[7, 2, 4][i % 3]}"/>`),
  'Bass wave': R(7, (i) => `<path d="M-10 ${8 + i * 15}q15-14 30 0t30 0 30 0 30 0" ${line} stroke-width="5"/>`),
};
const slug = (t) => t.replace(/\W/g, '-');
export const goodIcon = (o) => !!o && Object.hasOwn(TEXTURES, o.t) && Object.hasOwn(COLORS, o.a) && Object.hasOwn(COLORS, o.b) && Object.hasOwn(NEON, o.n);

// Until a student designs one, their ID picks a starter icon (always the same one).
const pick = (set, n) => Object.keys(set)[n % Object.keys(set).length];
export function iconOf(s) {
  if (goodIcon(s.icon)) return s.icon;
  let n = [...String(s.id)].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261); n = Math.imul(n ^ (n >>> 15), 2654435761); n = (n ^ (n >>> 13)) >>> 0; // spread similar IDs apart
  const { Gold, Midnight, Lime, ...bright } = COLORS; // the darker ones are for students who choose them
  return { t: pick(TEXTURES, n), a: pick(bright, n >>> 3), b: pick(bright, (n >>> 3) + 1 + ((n >>> 6) % 6)), n: pick(NEON, n >>> 9) };
}
export const randomIcon = () => { const r = () => Math.floor(Math.random() * 1000); return { t: pick(TEXTURES, r()), a: pick(COLORS, r()), b: pick(COLORS, r()), n: pick(NEON, r()) }; };
const first = (name) => ([...String(name || '?')][0] || '?').toUpperCase().replace(/[&<>"']/g, '');
export const iconHtml = (o, name, size = '') => `<span class="avatar tx-${slug(o.t)} ${size}" style="--ia:${COLORS[o.a]};--ib:${COLORS[o.b]};--in:${NEON[o.n]}" aria-hidden="true"><i>${first(name)}</i></span>`;

// Each texture is one CSS class, so a page with 20 icons does not repeat the drawing 20 times.
if (globalThis.document?.head) {
  const css = Object.entries(TEXTURES).map(([t, svg]) => `.tx-${slug(t)}{--tx:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g opacity=".34">${svg}</g></svg>`)}")}`).join('');
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
}
