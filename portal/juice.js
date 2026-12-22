// Student-side motion that needs code: entrances, pop-ups, card tilt, count-ups and reward bursts.
// Numbers come from the vault's "UI Motion Language and Timing" and "Game Feel and Juice". Staff pages get none of this.
// The app redraws everything on each change, so motion is played on the NEW elements, once, and only when something really changed.
import { COIN } from './frame.js';
const still = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover: hover) and (pointer: fine)');
const POP = 'cubic-bezier(.34,1.56,.64,1)', OUT = 'cubic-bezier(.23,1,.32,1)', INQ = 'cubic-bezier(.55,.06,.68,.19)';
const HUES = ['#ff9655', '#ff5d8f', '#bca0ff', '#56d9ff', '#79e3af', '#ffd166'];
const on = () => document.body.classList.contains('is-student');
const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- effects layer ----------
const fx = Object.assign(document.createElement('div'), { className: 'fx' }); fx.setAttribute('aria-hidden', 'true'); document.body.append(fx);
function bit(cls, text, frames, opts) {
  if (fx.childElementCount > 140) return Promise.resolve();
  const el = Object.assign(document.createElement('span'), { className: cls, textContent: text === COIN ? '' : text }); if (text === COIN) el.innerHTML = COIN; if (!text && cls === 'bit') el.style.background = opts.hue;
  fx.append(el); return el.animate(frames, { fill: 'both', ...opts }).finished.catch(() => {}).finally(() => el.remove());
}
function ring(x, y) { bit('ring', '', [{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: .9 }, { transform: `translate(${x}px,${y}px) scale(1.5)`, opacity: 0 }], { duration: 320, easing: OUT }); }
export function confetti(x, y, n = 34) {
  if (still.matches) return;
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI, 0), d = rnd(90, 300), dx = Math.cos(a) * d, dy = Math.sin(a) * d, sym = i % 5 === 0 ? '🎵' : '';
    const at = (px, py, r, s) => `translate(${x + px}px,${y + py}px) rotate(${r}deg) scale(${s})`;
    bit(sym ? 'sym' : 'bit', sym, [{ transform: at(0, 0, 0, .4), opacity: 1, easing: OUT }, { transform: at(dx, dy, rnd(-200, 200), 1), opacity: 1, offset: .4, easing: 'ease-in' }, { transform: at(dx * 1.25, dy + rnd(260, 420), rnd(-500, 500), .8), opacity: 0 }], { duration: rnd(1100, 1700), hue: HUES[i % HUES.length] });
  }
}
// Points fly from the approval note to the counter, which bumps as each one lands.
function flyPoints(from, to, n) {
  const [x, y] = mid(from), [tx, ty] = mid(to);
  for (let i = 0; i < n; i++) bit('sym', COIN, [{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x + rnd(-60, 60)}px,${y + rnd(-70, -20)}px) scale(1.2)`, opacity: 1, offset: .35, easing: INQ }, { transform: `translate(${tx}px,${ty}px) scale(.6)`, opacity: 1 }], { duration: 760, delay: 250 + i * 90, easing: OUT })
    .then(() => to.isConnected && to.animate({ scale: [1.22, 1] }, { duration: 220, easing: OUT }));
}
function countUp(el, a, b, ms = 700) {
  const t0 = performance.now(), f = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(a + (b - a) * (1 - (1 - k) ** 2)); if (k < 1 && el.isConnected) requestAnimationFrame(f); else el.textContent = b; };
  requestAnimationFrame(f);
}

// ---------- around each redraw ----------
let scene = '', oldScrim = null, oldTop = 0, pressed = '', notes = null, frame = 0, fresh = '', counts = new Map(), bars = new Map();
export function before(app) { oldScrim = on() ? app.querySelector('.scrim') : null; oldTop = oldScrim?.querySelector('.modal').scrollTop || 0; }
export function after(app, key, ui) {
  if (!on()) { scene = key; return; }
  const scrim = app.querySelector('.scrim'), newPop = scrim && !oldScrim, closed = oldScrim && !scrim && key === scene ? oldScrim : null;
  if (!newPop && scrim) scrim.querySelector('.modal').scrollTop = oldTop;
  if (still.matches) { scene = key; pressed = ''; return; }
  if (newPop) {
    scrim.animate({ opacity: [0, 1] }, { duration: 160 });
    scrim.querySelector('.modal').animate({ scale: [.82, 1], translate: ['0 40px', '0 0'] }, { duration: 260, easing: POP });
    scrim.querySelector('.m-art > span')?.animate({ scale: [.5, 1], rotate: ['-70deg', '0deg'] }, { duration: 420, delay: 60, easing: POP, fill: 'backwards' });
  }
  if (closed) { // the old pop-up leaves on its own; the page underneath is already live
    closed.inert = true; closed.style.pointerEvents = 'none'; closed.removeAttribute('data-act'); document.body.append(closed); closed.querySelector('.modal').scrollTop = oldTop;
    closed.querySelector('.modal').animate({ scale: [1, .9] }, { duration: 140, easing: INQ, fill: 'forwards' });
    closed.animate({ opacity: [1, 0] }, { duration: 140, fill: 'forwards' }).finished.finally(() => closed.remove());
  }
  // The pressed button was replaced by the redraw: let its replacement finish the springy release.
  if (pressed) { const el = app.querySelector(pressed); el?.animate({ scale: [.92, 1.05, 1] }, { duration: 280, easing: OUT }); pressed = ''; }
  app.querySelector('.stepcard .ferr')?.closest('.stepcard').animate({ translate: ['0', '-9px', '8px', '-5px', '3px', '0'] }, { duration: 340 });
  const dots = app.querySelectorAll('.dots .on'); if (dots.length && scene === key) dots[dots.length - 1].animate({ scale: [.6, 1.15, 1] }, { duration: 240, easing: OUT });
  const page = (k) => k.split('/').slice(0, 3).join('/');
  if (key !== scene) { fresh = fresh === 'page' || page(key) !== page(scene) ? 'page' : 'tab'; scene = key; } // a tab only brings in its own cards
  // Home redraws itself straight away when it marks news as seen, so entrances wait for the last redraw of this frame.
  cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { if (fresh) enter(app, fresh === 'page' ? LISTS : '.ccard, .wtile'); fresh = ''; settle(app, ui); rollTab(app); });
}
const LISTS = '.profiles > li, .cohort, .cattab, .ccard, .eqcol, .sug, .recbtn, .collection .card, .rw, .wtile, .songlist > li, .notes > li, .keypad button, .texrow button';
function enter(app, lists) {
  let i = 0;
  if (lists === LISTS) app.querySelector('main.student > h1, .shophead, .top')?.animate({ opacity: [0, 1], translate: ['0 -14px', '0 0'] }, { duration: 240, easing: OUT });
  for (const el of app.querySelectorAll(lists)) {
    const r = el.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) continue; if (i > 18) break;
    el.animate({ opacity: [0, 1], scale: [.9, 1], translate: ['0 18px', '0 0'] }, { duration: 300, delay: 30 + i++ * 28, easing: POP, fill: 'backwards' });
  }
  const rec = app.querySelector('.dropped .rec'); if (rec) {
    rec.getAnimations().forEach((a) => a.cancel());
    rec.animate([{ transform: 'translateY(-70vh) rotate(-200deg) scale(1.25)' , easing: INQ }, { transform: 'translateY(0) rotate(0) scale(1.1,.86)', offset: .5, easing: OUT }, { transform: 'translateY(-26px) rotate(14deg) scale(.97,1.04)', offset: .72, easing: 'ease-in' }, { transform: 'none' }], { duration: 760 });
    app.querySelector('.dropped h1').animate({ scale: [.4, 1], opacity: [0, 1] }, { duration: 380, delay: 380, easing: POP, fill: 'backwards' });
    setTimeout(() => { if (rec.isConnected) { const [x, y] = mid(rec); ring(x, y); confetti(x, y, 46); } }, 380);
  }
}
// The menu: the clicked icon rolls to the right and leaves its title behind it, while the last one rolls back over its own.
let tab = '';
function rollTab(app) {
  const now = app.querySelector('.snav nav a.on'), was = tab && tab !== now?.id && app.querySelector('#' + tab); if (tab === (now?.id || '')) return;
  tab = now?.id || ''; const o = { duration: 460, easing: 'cubic-bezier(.77,0,.175,1)' };
  if (now) { const l = now.querySelector('.nl'), w = l.offsetWidth; l.animate({ width: ['0px', w + 'px'], marginRight: ['0px', getComputedStyle(l).marginRight] }, o); now.querySelector('img').animate({ rotate: ['0deg', '360deg'] }, o); }
  if (was) { // a short-lived copy of the old title, for its icon to roll over
    const l = Object.assign(document.createElement('span'), { className: 'nl roll', textContent: was.querySelector('.nl').textContent }); l.ariaHidden = 'true'; was.prepend(l); const w = l.offsetWidth;
    l.animate({ width: [w + 'px', '0px'], marginRight: [getComputedStyle(l).marginRight, '0px'] }, o).finished.catch(() => {}).then(() => l.remove()); was.querySelector('img').animate({ rotate: ['0deg', '-360deg'] }, o);
  }
}
function settle(app, ui) { // bars and numbers move from what the student last saw to the new value
  app.querySelectorAll('.lvl-bar .bar span, .cattab .bar span').forEach((el) => {
    const p = parseFloat(el.style.getPropertyValue('--p')) || 0, k = `${ui.who}:${el.closest('.cattab')?.id || 'level'}`, was = bars.get(k) ?? 0; bars.set(k, p);
    if (was !== p) el.animate({ transform: [`scaleX(${was})`, `scaleX(${p})`] }, { duration: 650, delay: 150, easing: OUT, fill: 'backwards' });
  });
  app.querySelectorAll('[data-count]').forEach((el) => { const k = ui.who + ':' + el.dataset.count, v = Number(el.textContent), was = counts.get(k); counts.set(k, v); if (was !== undefined && was !== v) countUp(el, was, v); });
  if (ui.notes && ui.notes !== notes) {
    const good = app.querySelector('.notes .good'), tix = app.querySelector('.tix');
    if (good) { const [x, y] = mid(good); confetti(x, y, good.matches('.lvlup') ? 60 : 30); const pts = app.querySelector('.notes .good .rec'); if (pts && tix) flyPoints(pts, tix, 6); }
  }
  notes = ui.notes;
}
// A quick squash for something that changed in place, like the icon in the studio.
export const bump = (sel) => { if (!still.matches) document.querySelector(sel)?.animate({ scale: [.86, 1.07, 1], rotate: ['-6deg', '3deg', '0deg'] }, { duration: 340, easing: OUT }); };

// ---------- pointer ----------
document.addEventListener('click', (e) => { // detail 0 = keyboard: no effects
  const el = on() && e.detail && !still.matches ? e.target.closest('#app button, #app a') : null; if (!el || el.disabled || el.closest('.demobar')) return;
  if (el.matches('.snav a.on')) el.querySelector('img')?.animate({ rotate: ['0deg', '360deg'] }, { duration: 460, easing: OUT }); // already here: just a spin
  if (el.matches('.primary, .nextbtn, .dropit, .ccard, .rw, .profile, .cattab, .card, .snav a, .dotbtn')) ring(e.clientX, e.clientY);
  const d = el.dataset; pressed = el.id ? `#${CSS.escape(el.id)}` : d.act ? `[data-act="${d.act}"]${['id', 'k', 'v', 'i'].map((k) => (d[k] === undefined ? '' : `[data-${k}="${CSS.escape(d[k])}"]`)).join('')}` : '';
  setTimeout(() => { pressed = ''; }, 200);
}, true);
// Cards lean toward the mouse. Capped at 4 x 2.5 degrees: more than that and corners slide away from the pointer (Game Dev Bible).
let card = null; const TILT = '.ccard, .rw, .card.got';
const rest = () => { if (card) { card.style.transform = ''; sit(card); } card = null; };
// The character on a card moves while the mouse is on it: a strip of 10 drawn frames, fetched the first time, played forward and back.
const FRAMES = 10, moves = new WeakMap();
async function dance(el) {
  const pic = el.querySelector('.thumb > .pic'), img = pic?.querySelector('img'); if (!img) return;
  const src = img.getAttribute('src').replace('.webp', '-move.webp'), strip = new Image(); strip.src = src;
  try { await strip.decode(); } catch { return; } // no strip: the still picture stays
  if (card !== el || !el.isConnected) return;
  moves.get(pic)?.cancel(); pic.style.backgroundImage = `url("${src}")`; pic.classList.add('moving');
  const a = pic.animate({ backgroundPosition: ['0 0%', '0 100%'] }, { duration: 520, iterations: Infinity, direction: 'alternate', easing: `steps(${FRAMES}, jump-none)` }); moves.set(pic, a);
  a.finished.catch(() => {}).then(() => { if (moves.get(pic) === a) { pic.classList.remove('moving'); pic.style.backgroundImage = ''; moves.delete(pic); } });
}
function sit(el) { const a = moves.get(el.querySelector('.thumb > .pic')), t = a?.effect.getComputedTiming(); if (t && t.iterations === Infinity) a.effect.updateTiming({ iterations: 2 * Math.ceil((t.currentIteration + 1) / 2) }); } // finish the move, back at the still picture
document.addEventListener('pointermove', (e) => {
  if (!on() || still.matches || !fine.matches || e.pointerType !== 'mouse') return;
  const el = e.target.closest?.(TILT); const came = el !== card; if (came) rest(); if (!el) return; card = el; if (came) dance(el);
  const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  if (el.matches('.ccard.st-completed')) { el.style.setProperty('--hx', `${50 - x * 90}%`); el.style.setProperty('--hy', `${50 - y * 90}%`); }
  el.style.transform = `perspective(700px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) scale(${e.buttons ? .95 : 1.04})`;
}, { passive: true });
document.addEventListener('pointerdown', (e) => { const el = on() && !still.matches && e.target.closest?.(TILT); if (el) { card = el; el.style.transform = 'scale(.94)'; } }, { passive: true });
for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) addEventListener(t, rest, { passive: true });
document.documentElement.addEventListener('pointerleave', rest);
