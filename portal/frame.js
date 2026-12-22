// The frame every page shares: demo bar, staff side menu and staff sign-in. Used by the portal (portal/) AND the
// staff site pages one folder up, so both always look the same. `base` / `site` are the paths between the two.
import { ROLES } from './store.js';
import { DEMO_PASSWORD, REWARDS } from './data.js';

// The points coin. Always next to a number and the word points, so it has no text of its own.
export const COIN = `<img class="coin" src="${new URL('img/nav/coin.webp', import.meta.url).href}" alt="" width="24" height="24" decoding="sync">`;
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// A reward's drawn icon. Rewards staff add, or give a new icon, show their emoji.
const PRIZES = new Map(REWARDS.map((r) => [r.id, r.icon]));
export const rewardIcon = (r) => (r && PRIZES.get(r.id) === r.icon ? `<img class="rwi" src="${new URL(`img/rewards/${r.id}.webp`, import.meta.url).href}" alt="" width="48" height="48" decoding="sync">` : esc(r?.icon));

export const demoBar = (url, portal) => `<div class="demobar"><span class="tag">Demo · sample data only</span>
  <span class="fakeurl" title="Simulated address">🔒 ${esc(url)}</span>
  <div class="switch" role="group" aria-label="Switch portal">
    <button data-act="portal-student" class="${portal === 'student' ? 'on' : ''}">Student portal</button>
    <button data-act="portal-staff" class="${portal === 'staff' ? 'on' : ''}">Staff portal</button></div>
  <button data-act="reset" class="ghost">Reset demo data</button></div>`;

// page: 'today', 'students'... for the staff site, 'c/dashboard', 'c/review'... for the challenge pages.
export function sideMenu(store, a, page, { ids = store.scope(a), portal = '', site = '../' } = {}) {
  const inIds = new Set(ids), pend = store.state.submissions.filter((x) => x.status === 'pending' && inIds.has(x.cohortId));
  const mine = ['tutor', 'coach'].includes(a.role) ? pend.filter((x) => !x.scores[a.role]).length : pend.filter((x) => store.stage(x) === 'lead').length;
  const can = (p) => store.can(a, p), locked = can('students') ? store.lockedStudents(ids).length : 0, asks = can('rewards') ? store.rewardRequestsIn(ids, 'pending').length : 0;
  const link = (key, label, badge = '') => `<a href="${key.startsWith('c/') ? `${portal}#/staff/${key.slice(2)}` : `${site}#/${key}`}" ${page === key ? 'class="on" aria-current="page"' : ''}>${label}${badge}</a>`;
  const count = (n, title) => (n ? `<span class="count" title="${title}">${n}</span>` : '');
  return `<aside class="side"><img class="logo sm" src="${portal}img/logo/artbeat.png" alt="ArtBeat"><p class="side-sub">357 Kids · Staff</p>
    <nav aria-label="Staff menu"><span class="side-head">Program</span>
      ${link('today', 'Today')}${link('students', 'Student records')}${link('logs', 'Logs')}${link('duties', 'Duties')}${link('training', 'Training')}${can('staff') ? link('staff', 'Staff accounts') : ''}
      <span class="side-head">Challenge cards</span>
      ${link('c/dashboard', 'Dashboard')}${link('c/review', 'Submission Review', count(mine, 'waiting for you'))}${link('c/students', 'Student progress', locked ? `<span class="count red" title="locked out">🔒${locked}</span>` : '')}${link('c/analytics', 'Analytics')}
      ${link('c/songs', 'Song List', count(store.songsWaiting(ids).length, 'waiting for approval'))}
      ${can('rewards') ? link('c/rewards', 'Student Rewards', count(asks, 'waiting for you')) : ''}${can('cards') ? link('c/challenges', 'Challenge Management') : ''}${can('categories') ? link('c/categories', 'Categories') : ''}</nav>
    <div class="side-foot">Signed in as <b>${esc(a.name)}</b><br>${ROLES[a.role]} (demo)<br><button class="ghost small" data-act="staff-logout">Sign out</button></div></aside>`;
}
// On a phone the menu is one scrolling row: bring the current page into view.
export function showCurrent() { const on = document.querySelector('.side nav a.on, .snav nav a.on'); if (on) on.parentElement.scrollLeft = on.offsetLeft - 60; }

export function loginView(store, portal = '') {
  return `<main class="login"><img class="logo" src="${portal}img/logo/artbeat.png" alt="ArtBeat"><h1>Staff sign in</h1>
    <form class="stack one" data-act="staff-login"><label>Username <input name="username" id="f-user" autocomplete="username" required></label>
      <label>Password <input name="password" type="password" autocomplete="current-password" required></label><button class="primary">Sign in</button></form>
    <section class="panel demo"><h2>Demo accounts</h2><p class="sub small">Everyone here is made up, and changes stay in this browser. The password for all accounts is <b class="mono">${DEMO_PASSWORD}</b>. Please don’t enter real student information.</p>
      <div class="tablewrap"><table><thead><tr><th>Username</th><th>Role</th><th>Classes</th><th></th></tr></thead><tbody>${store.state.staff.filter((s) => s.active).map((s) => `<tr><td class="mono">${esc(s.username)}</td><td>${ROLES[s.role]}</td>
        <td>${s.cohorts === '*' ? 'All' : s.cohorts.map(esc).join(', ')}</td><td><button class="ghost small" data-act="demo-login" data-u="${esc(s.username)}">Sign in as ${esc(s.name.split(' ')[0])}</button></td></tr>`).join('')}</tbody></table></div></section></main>`;
}
