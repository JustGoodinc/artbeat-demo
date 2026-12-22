// Student portal: cohort link (/hms27) → profile → PIN → challenges, turn-in form, collection, reward shop.
import { MAX_TRIES } from './store.js';
import { COLORS, NEON, TEXTURES, iconHtml, iconOf } from './icons.js';
import { canSend, record } from './turnin.js';
import { store, ui, esc, COIN, rewardIcon, fmtDate, ago, fullName, avatar, chip, DECIDED, pts, num2, picture, catIcon, go, me, toast, bar, progressRow, workView, typesLabel, STUDENT_KEY } from './shared.js';

// ---------- cohort chooser (artbeatkids.org with no cohort in the link) ----------
export function viewCohorts() {
  const st = store.state;
  return `<main class="student picker"><header class="brand"><img class="ab" src="img/logo/AB.png" alt=""><h1>ARTBEAT <small>kids</small></h1></header>
    <p class="sub">Pick your school and class. (Each class has its own link, like <b>artbeatkids.org/hms27</b>.)</p>
    <div class="cohorts">${st.schools.map((sc) => `<section><h2>${esc(sc.name)}</h2>${st.cohorts.filter((c) => c.school === sc.code && c.active).map((c) =>
      `<a class="cohort" href="#/${c.id}"><b>Class of ${c.year}</b><span>/${c.id} · ${store.studentsIn([c.id]).length} students</span></a>`).join('')}</section>`).join('')}</div></main>`;
}
const brand = (co) => { const c = store.cohort(co); return `<header class="brand"><img class="ab" src="img/logo/AB.png" alt=""><h1>ARTBEAT <small>kids</small> <span>– ${esc(store.school(c.school)?.name)}</span></h1><p class="classof">CLASS OF ${c.year}</p></header>`; };

// ---------- profile picker (Netflix-style) ----------
export function viewProfiles(co) {
  const kids = store.studentsIn([co]).filter((s) => s.active !== false).sort((a, b) => a.first.localeCompare(b.first));
  return `<main class="student picker">${brand(co)}<p class="sub">Tap your name to sign in. <a href="#/">Not your class?</a></p>
    <ul class="profiles">${kids.map((s) => `<li><button class="profile" data-act="pick" data-id="${esc(s.id)}">
      ${avatar(s, 'xl')}<span class="pname">${esc(fullName(s))}</span>${s.locked ? '<span class="plock">🔒 Locked</span>' : ''}</button></li>`).join('')}</ul></main>`;
}

// ---------- PIN ----------
export function viewPin(co, id) {
  const s = store.student(id);
  if (!s || s.cohortId !== co) return go(co), undefined; // a student from another cohort can't be opened here
  const p = ui.pin;
  if (p.for !== id) Object.assign(p, { for: id, mode: s.pin ? 'enter' : 'create', first: '', entry: '', error: '' });
  if (!s.pin && p.mode === 'enter') Object.assign(p, { mode: 'create', entry: '', error: '' }); // staff reset it meanwhile
  if (s.locked) return `<main class="student pinpage">${avatar(s, 'xl')}
    <h1>🔒 Profile locked</h1><p class="sub">Too many wrong PINs. Ask your site lead to unlock your profile — they can give you ${MAX_TRIES} more tries.</p>
    <p class="sub small">This page opens again by itself once they do.</p><button class="ghost" data-act="back-profiles">Back to profiles</button></main>`;
  const title = { enter: 'Enter your PIN', create: 'Create a 4-digit PIN', confirm: 'Confirm your PIN' }[p.mode];
  const left = MAX_TRIES - (s.pinTries || 0);
  const hint = { enter: `Profile lock is on. Enter your PIN to open your page.${s.pinTries && !p.error ? ` ${left} ${left === 1 ? 'try' : 'tries'} left.` : ''}`, create: 'First time here! Pick 4 numbers you’ll remember.', confirm: 'Type the same 4 numbers again.' }[p.mode];
  return `<main class="student pinpage">${avatar(s, 'xl')}
    <h1>${esc(title)}</h1><p class="sub">${esc(hint)}</p>
    <div class="dots ${p.error ? 'shake' : ''}" aria-label="${p.entry.length} of 4 digits entered">${[0, 1, 2, 3].map((i) => `<span class="${i < p.entry.length ? 'on' : ''}"></span>`).join('')}</div>
    <p class="err" role="alert">${esc(p.error)}</p>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-act="key" data-k="${n}">${n}</button>`).join('')}
      <button data-act="back-profiles" class="ghost small">Back</button><button data-act="key" data-k="0">0</button><button data-act="key" data-k="del" aria-label="Delete">⌫</button></div>
    <p class="sub small">Not ${esc(s.first)}? <a href="#/${co}">Pick another profile</a></p></main>`;
}
export function pinKey(k, render) {
  const p = ui.pin, s = store.student(p.for);
  if (!s || s.locked) return;
  if (k === 'del') { p.entry = p.entry.slice(0, -1); p.error = ''; return render(); }
  if (p.entry.length >= 4) return;
  p.entry += k; p.error = '';
  if (p.entry.length < 4) return render();
  if (p.mode === 'enter') {
    const r = store.tryPin(s.id, p.entry);
    if (r.ok) return login(s);
    p.entry = '';
    p.error = r.locked ? '' : `That PIN doesn’t match. ${r.left} ${r.left === 1 ? 'try' : 'tries'} left.`;
  } else if (p.mode === 'create') {
    Object.assign(p, { mode: 'confirm', first: p.entry, entry: '' });
  } else if (p.entry === p.first) {
    store.createPin(s.id, p.entry); return s.icon ? login(s, 'PIN saved!') : login(s, '', 'look');
  } else {
    Object.assign(p, { mode: 'create', first: '', entry: '', error: 'Those PINs didn’t match. Let’s try again.' });
  }
  render();
}
function login(s, msg, page = 'me') {
  sessionStorage.setItem(STUDENT_KEY, s.id);
  ui.pin = { mode: null, first: '', entry: '', error: '' };
  go(`${s.cohortId}/${page}`);
  if (msg) toast(msg);
}

// ---------- icon studio: first login, and again any time from the home page ----------
export function viewLook(co) {
  const s = me(co); if (!s) return go(co), undefined;
  if (ui.look?.id !== s.id) ui.look = { id: s.id, first: !s.icon, djName: s.djName || '', ...iconOf(s) };
  const o = ui.look;
  const opt = (k, v, inner, cls = '') => `<button type="button" id="lk-${k}-${v.replace(/\W/g, '')}" class="${cls}" data-act="look" data-k="${k}" data-v="${v}" aria-pressed="${o[k] === v}" ${cls ? `aria-label="${v}" title="${v}"` : ''} ${cls ? `style="--c:${inner}"` : ''}>${cls ? '' : inner}</button>`;
  const row = (label, set, k) => `<h2>${label}</h2><div class="lookrow" role="group" aria-label="${label}">${Object.entries(set).map(([n, h]) => opt(k, n, h, 'dotbtn')).join('')}</div>`;
  return `<main class="student look"><h1>${o.first ? `Make it yours, ${esc(s.first)}!` : 'Change my look'}</h1><p class="sub">This is your icon. Everyone in your class sees it when they sign in.</p>
    <form class="lookgrid" data-act="look-form"><div class="lookside">${iconHtml(o, s.first, 'giant')}<button type="button" class="ghost small" id="lk-mix" data-act="look-mix">🎲 Surprise me</button></div>
      <div class="lookdone"><label class="djl">DJ name <span class="sub small">(you can add it later)</span><input id="lk-dj" data-lf="djName" value="${esc(o.djName)}" maxlength="40" placeholder="e.g. DJ Nova" autocomplete="off"></label>
        <button class="nextbtn">${o.first ? 'Looks good!' : 'Save'}</button>${o.first ? '' : `<a class="sub small" href="#/${co}/me">Never mind</a>`}</div>
      <div class="lookopts"><h2>Texture</h2><div class="texrow" role="group" aria-label="Texture">${Object.keys(TEXTURES).map((t) => opt('t', t, `${iconHtml({ ...o, t }, s.first)}<span>${t}</span>`)).join('')}</div>
        ${row('Color', COLORS, 'a')}${row('Blend into', COLORS, 'b')}${row('Ring', NEON, 'n')}</div></form></main>`;
}

// ---------- challenge page (owner's sketch: name + level, category tabs, title/thumbnail/description cards) ----------
export function studentNav(s, page) {
  const co = s.cohortId, a = (p, l) => `<a id="nav-${p}" href="#/${co}/${p}" ${page === p ? 'class="on" aria-current="page"' : ''}><span class="nl">${l}</span><i><img src="img/nav/${p}.webp" alt="" width="34" height="34" decoding="sync"></i></a>`;
  return `<header class="snav"><img class="ab sm" src="img/logo/AB.png" alt="ArtBeat kids">
    <nav aria-label="Student menu">${a('me', 'Home')}${a('home', 'Challenges')}${a('songs', 'Song List')}${a('work', 'My Work')}${a('collection', 'Collection')}${a('rewards', 'Rewards')}</nav>
    <a class="tix" href="#/${co}/rewards" title="Points you can spend">${COIN} <span data-count="pts">${store.wallet(s.id).available}</span></a>
    <button data-act="logout" class="ghost small">${avatar(s, 'sm')} Switch profile</button></header>`;
}
const cardState = (s, c) => (store.isOpen(c) ? store.statusOf(s.id, c.id) : 'soon');
// Laid out like a trading card: points sit where HP would, the move is how you turn it in, the symbol by the number is how rare (big) it is.
const MOVES = { text: 'Write It', file: 'Drop a File', both: 'Write & Drop' }, CREW = { Independent: 'Solo', Pair: 'Duo', Group: 'Crew' };
function card(s, c) {
  const st = cardState(s, c), cat = store.category(c.categoryId), p = c.points || 0, power = p >= 8 ? 3 : p >= 4 ? 2 : 1;
  const orb = `<i class="orb" aria-hidden="true">${catIcon(cat)}</i>`;
  return `<button class="ccard st-${st}" style="--c:${esc(cat?.color)}" data-act="open" data-id="${c.id}">
    <span class="ctop"><span class="stage">${esc(CREW[c.format] || c.format)}</span><span class="ctitle">${esc(c.title)}</span><span class="hp">${c.points == null ? '<small>pts</small> ?' : `<small>pts</small> ${c.points}`}</span>${orb}</span>
    <span class="thumb">${picture(c)}${['available', 'soon'].includes(st) ? '' : `<span class="badge">${st === 'completed' ? '✓' : st === 'pending' ? '⏳' : '↩'}</span>`}</span>
    <span class="cstrip">${esc(cat?.name)} challenge · No. ${num2(c)}</span>
    <span class="cmove"><span class="orbs">${orb.repeat(power)}</span><b>${MOVES[c.rules.kind] || MOVES.both}</b><span class="cdesc">${esc(c.desc)}</span></span>
    <span class="cfoot">${st === 'denied' ? chip(st, '🔁 Remix it') : chip(st)}<span title="${['', 'Common', 'Uncommon', 'Rare'][power]}">${num2(c)} <b aria-hidden="true">${['', '●', '◆', '★'][power]}</b></span></span></button>`;
}

// ---------- home: the first page after signing in. How am I doing, and what could I do next? ----------
export function viewMe(co) {
  const s = me(co); if (!s) return go(co), undefined;
  const cats = store.activeCategories();
  const all = cats.flatMap((c) => store.challengesIn(c.id));
  const by = (st) => all.filter((c) => cardState(s, c) === st);
  const pending = by('pending'), denied = by('denied'), done = by('completed');
  const news = store.submissionsOf(s.id).filter((x) => !x.seen), lv = store.level(s.id);
  const won = news.filter((x) => x.status === 'approved'), gained = won.reduce((n, x) => n + (store.challenge(x.challengeId).points || 0), 0);
  const leveled = gained && lv.level > 1 + Math.floor((lv.points - gained) / lv.per);
  const notes = (leveled ? `<li class="good lvlup"><b class="lvl">${lv.level}</b><span><b>Level up!</b> You’re now level ${lv.level}.</span></li>` : '') + news.map((x) => { const c = store.challenge(x.challengeId); return x.status === 'approved'
    ? `<li class="good">${record(c)}<span><b>${esc(c.title)}</b> was approved! The record is in your collection. <b>+${c.points || 0} points</b></span></li>`
    : `<li class="warn"><span>🔁 <b>Remix time: ${esc(c.title)}</b><br>“${esc(x.decisionNote)}”</span>${canSend(s, c) ? `<a class="nextbtn sm" href="#/${co}/submit/${c.id}">Remix it</a>` : ''}</li>`; }).join('')
    + store.rewardRequestsOf(s.id).filter((x) => !x.seen).map((x) => { const r = store.reward(x.rewardId); return x.status === 'approved'
    ? `<li class="good">${COIN} Your reward <b>${esc(r?.name)}</b> was approved! Pick it up from your site lead.</li>`
    : `<li class="warn">${COIN} Your request for <b>${esc(r?.name)}</b> wasn’t approved. Your ${x.cost} points are back.</li>`; }).join('')
    + store.songsOf(s.id).filter((x) => !x.seen).map((x) => (x.status === 'approved'
    ? `<li class="good"><span>🎵 Your song <b>${esc(x.title)}</b> is on the Song List! Now everyone can use it.</span><a class="nextbtn sm" href="#/${co}/songs">See the list</a></li>`
    : `<li class="warn"><span>🎵 <b>${esc(x.title)}</b> isn’t on the Song List: “${esc(x.note)}”</span></li>`)).join('');
  // Keep the notes on screen until the student navigates away (marking them seen re-renders straight away).
  if (notes) { ui.notes = { id: s.id, html: notes }; queueMicrotask(() => store.markSeen(s.id)); }
  const shown = ui.notes?.id === s.id ? ui.notes.html : '';
  const drafts = store.draftsOf(s.id).map(store.challenge).filter((c) => canSend(s, c)), fix = denied.filter((c) => canSend(s, c)), next = fix[0] || drafts[0];
  const rest = (l) => l.filter((c) => c !== next), keep = rest(drafts).filter((c) => !fix.includes(c)), sugs = store.suggest(s.id), records = store.submissionsOf(s.id, 'approved').filter((x) => store.challenge(x.challengeId)), total = records.length;
  const line = (cls, label, l) => (l.length ? `<p class="waiting ${cls}">${label} ${l.map((c) => (cls ? `<a class="pill" href="#/${co}/submit/${c.id}">${esc(c.title)}</a>` : `<button class="pill" data-act="open" data-id="${c.id}">${esc(c.title)}</button>`)).join('')}</p>` : '');
  return `${studentNav(s, 'me')}<main class="student mehome">
    <section class="top">
      <div class="welcome"><a class="mylook" href="#/${co}/look" aria-label="Change my look">${avatar(s, 'lg')}<span>✏️</span></a><div><h1>${esc(s.first)}</h1><p class="sub">${s.djName ? `<b>${esc(s.djName)}</b> · ` : ''}${esc(store.cohortLabel(co))}</p></div></div>
      <div class="level" aria-label="Level ${lv.level}"><span class="lvl-label">Level</span><span class="lvl">${lv.level}</span>
        <div class="lvl-bar">${bar({ pct: (lv.into / lv.per) * 100 }, s.color)}<span class="sub small">${lv.points} pts · ${lv.per - lv.into} to level ${lv.level + 1}</span></div></div>
    </section>
    ${shown ? `<ul class="notes">${shown}</ul>` : ''}
    ${next ? `<section class="donext"><span aria-hidden="true">${esc(next.icon)}</span><div><small>Do this first</small><b>${esc(next.title)}</b></div><a class="nextbtn sm" href="#/${co}/submit/${next.id}">${fix[0] ? 'Remix it' : 'Keep going'}</a></section>` : ''}
    ${line('fix', '🔁 Remix time:', rest(fix))}${line('keep', '🎚️ Pick up where you left off:', keep)}${line('', '⏳ Waiting for review:', pending)}
    <div class="meduo">
      <section class="mix"><h2>🎚️ My mix</h2><p class="sub small">${total ? 'Each block is a challenge you completed.' : 'Complete a challenge to light up your first block.'}</p>
        <div class="eq">${cats.map((c) => { const q = store.progress(s.id, c.id); return `<button class="eqcol" style="--c:${esc(c.color)}" data-act="cat-open" data-id="${esc(c.id)}" aria-label="${esc(c.name)}: ${q.done} of ${q.total} completed. See these challenges"><span class="segs" aria-hidden="true">${Array.from({ length: q.total }, (_, i) => `<i${i < q.done ? ' class="lit"' : ''}></i>`).join('')}</span><b><i aria-hidden="true">${catIcon(c)}</i>${esc(c.name)}</b><span>${q.done} of ${q.total}</span></button>`; }).join('')}</div></section>
      <section class="tries"><h2>✨ Try next</h2>${sugs.length ? sugs.map(({ c, why }) => `<button class="sug" style="--c:${esc(store.category(c.categoryId)?.color)}" data-act="open" data-id="${c.id}"><span class="thumb">${picture(c)}</span><span class="sugt"><small>${esc(why)}</small><b>${esc(c.title)}</b><span>${pts(c)} · ${esc(CREW[c.format] || c.format)}</span></span></button>`).join('') : `<p class="empty">${done.length === all.length ? '🏆 You completed every available challenge! New ones will show up here.' : 'You’ve started everything that’s open. Nice!'}</p>`}
        <a class="nextbtn sm" href="#/${co}/home">See all challenges</a></section>
    </div>
    <section class="shelf"><h2>💿 My newest records</h2><div>${records.slice(0, 6).map((x) => { const c = store.challenge(x.challengeId); return `<button data-act="open" data-id="${c.id}" class="recbtn">${record(c, 'big')}<span>${esc(c.title)}</span></button>`; }).join('') || '<p class="empty">Your first record will show up here.</p>'}</div>${total > 6 ? `<a class="pill" href="#/${co}/collection">See all ${total}</a>` : ''}</section>
  </main>${modal(s)}`;
}

// ---------- challenges: every card, by group (the route is still called "home") ----------
export function viewHome(co) {
  const s = me(co); if (!s) return go(co), undefined;
  const cats = store.activeCategories();
  if (!cats.some((c) => c.id === ui.cat)) ui.cat = cats[0]?.id;
  const cat = store.category(ui.cat);
  return `${studentNav(s, 'home')}<main class="student home"><h1>CHALLENGES</h1>
    <nav class="cattabs" role="tablist" aria-label="Challenge categories">${cats.map((c) => { const q = store.progress(s.id, c.id);
      return `<button role="tab" id="cat-${esc(c.id)}" aria-selected="${c.id === ui.cat}" class="cattab ${c.id === ui.cat ? 'on' : ''}" style="--c:${esc(c.color)}" data-act="cat" data-id="${esc(c.id)}">
        <b>${catIcon(c)} ${esc(c.name)}</b><span>${q.done}/${q.total}</span>${bar(q, c.color)}</button>`; }).join('')}</nav>
    ${cat ? `${progressRow(s.id, cat)}
    <div class="cards grid">${store.challengesIn(cat.id).map((c) => card(s, c)).join('') || '<p class="empty">No challenges here yet.</p>'}</div>` : '<p class="empty">No categories yet.</p>'}
  </main>${modal(s)}`;
}

// ---------- completed collection ----------
export function viewCollection(co) {
  const s = me(co); if (!s) return go(co), undefined;
  const cats = store.activeCategories();
  const approved = new Map(store.submissionsOf(s.id, 'approved').map((x) => [x.challengeId, x]));
  const total = cats.reduce((n, c) => n + store.challengesIn(c.id).length, 0);
  return `${studentNav(s, 'collection')}<main class="student collection">
    <h1>MY RECORDS</h1><p class="sub">${approved.size} of ${total} records collected.</p>
    ${cats.map((cat) => `<section><h2>${catIcon(cat)} ${esc(cat.name)} <span class="sub small">${store.progress(s.id, cat.id).done} / ${store.challengesIn(cat.id).length}</span></h2>
      <div class="cards">${store.challengesIn(cat.id).map((c) => { const a = approved.get(c.id); return a
        ? `<button class="card got" style="--c:${esc(cat.color)}" data-act="open" data-id="${c.id}"><span class="art">${record(c, 'big')}</span><span class="tt">${esc(c.title)}</span><span class="meta">${esc(cat.name)} · ${fmtDate(a.decidedAt)}</span></button>`
        : store.statusOf(s.id, c.id) === 'pending' ? `<button class="card wait" data-act="open" data-id="${c.id}"><span class="art">${record(c, 'big')}</span><span class="tt">${esc(c.title)}</span><span class="meta">⏳ Waiting for review</span></button>`
        : `<div class="card locked" title="Not collected yet"><span class="art">?</span><span class="tt">#${num2(c)}</span></div>`; }).join('')}</div></section>`).join('')}
  </main>${modal(s)}`;
}

// ---------- reward shop (arcade ticket counter) ----------
export function viewRewards(co) {
  const s = me(co); if (!s) return go(co), undefined;
  const w = store.wallet(s.id), reqs = store.rewardRequestsOf(s.id);
  const rewards = [...store.state.rewards].sort((a, b) => a.cost - b.cost);
  return `${studentNav(s, 'rewards')}<main class="student shop">
    <div class="shophead"><div><h1>${COIN} REWARD SHOP</h1><p class="sub">Finish challenges to earn points. Pick a reward and request it. When your site lead approves it, the points come off your total.</p></div>
      <div class="tickets"><b data-count="shop">${w.available}</b><span>points to spend</span>${w.held ? `<span class="sub small">${w.held} on hold for requests</span>` : ''}</div></div>
    <div class="rewards">${rewards.map((r) => { const pend = store.rewardStatus(s.id, r.id) === 'pending', short = r.cost - w.available;
      return `<button class="rw ${pend ? 'pend' : short > 0 ? 'short' : ''}" data-act="open-reward" data-id="${esc(r.id)}">
        <span class="rw-icon">${rewardIcon(r)}</span><span class="rw-name">${esc(r.name)}</span><span class="rw-cost">${COIN} ${r.cost}</span>
        <span class="rw-state">${pend ? '⏳ Requested' : short > 0 ? `Need ${short} more` : 'Request it!'}</span></button>`; }).join('')}</div>
    <section class="myreq"><h2>My reward requests</h2>${reqs.length ? `<ul class="clist">${reqs.map((x) => { const r = store.reward(x.rewardId);
      return `<li>${rewardIcon(r)} ${esc(r?.name)} · ${COIN} ${x.cost} ${chip(x.status === 'pending' ? 'pending' : x.status, x.status === 'pending' ? 'Waiting for approval' : DECIDED[x.status])} <span class="sub small">${fmtDate(x.decidedAt ?? x.requestedAt)}</span></li>`; }).join('')}</ul>` : '<p class="empty">No requests yet.</p>'}
      <p class="sub small">Points earned: ${w.earned} · spent: ${w.spent}</p></section>
  </main>${rewardModal(s)}`;
}
function rewardModal(s) {
  const r = ui.reward && store.reward(ui.reward);
  if (!r) return '';
  const w = store.wallet(s.id), pend = store.rewardStatus(s.id, r.id) === 'pending', short = r.cost - w.available;
  return `<div class="scrim" data-act="close"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="rt" data-stop>
    <div class="m-art" style="--c:#ffc145"><span>${rewardIcon(r)}</span><button class="x" data-act="close" aria-label="Close">✕</button></div>
    <div class="m-body"><h2 id="rt">${esc(r.name)}</h2><p class="meta"><b>${COIN} ${r.cost} points</b> · you have ${w.available} to spend</p><p>${esc(r.blurb)}</p>
      ${pend ? '<button class="primary big" disabled>⏳ Waiting for your site lead</button>'
        : short > 0 ? `<button class="primary big" disabled>Need ${short} more points</button><p class="sub small">Finish more challenges to earn them!</p>`
        : `<button class="primary big" data-act="request-reward" data-id="${esc(r.id)}">REQUEST REWARD</button><p class="sub small">Your site lead approves it, then ${r.cost} points come off your total.</p>`}</div></div></div>`;
}

// ---------- challenge detail pop-up ----------
function feedback(sub) {
  const notes = [sub.decisionNote && `<li><b>Site lead:</b> ${esc(sub.decisionNote)}</li>`,
    ...['tutor', 'coach', 'lead', 'manager'].map((r) => sub.scores[r]?.notes && r !== 'lead' ? `<li><b>${esc(store.staffMember(sub.scores[r].by)?.name || r)}:</b> ${esc(sub.scores[r].notes)}</li>` : '')].filter(Boolean);
  return notes.length ? `<div class="sent"><p class="sublabel">Feedback</p><ul class="clist">${notes.join('')}</ul></div>` : '';
}
export function modal(s) {
  const c = ui.open && store.challenge(ui.open);
  if (!c) return '';
  const cat = store.category(c.categoryId), st = cardState(s, c), co = s.cohortId;
  const sub = store.latestFor(s.id, c.id);
  const r = c.rules, how = r.kind === 'text' ? '📝 Written answer' : r.kind === 'file' ? `📎 File upload (${typesLabel(r.types)})` : `📝 Written answer + 📎 file (${typesLabel(r.types)})`;
  const turnIn = `<p class="howto"><b>How to turn it in:</b> ${how}. ${esc(r.prompt)}</p><a class="primary big" href="#/${co}/submit/${c.id}">${store.draft(s.id, c.id) ? 'KEEP GOING' : st === 'denied' ? 'REMIX IT' : 'TURN IN MY WORK'} →</a>`;
  const sent = () => `<div class="sent"><p class="sublabel">What you sent</p>${workView(sub)}</div>`;
  const action = {
    soon: () => '<p class="warnline">Coming soon — your site lead is still setting up this card.</p>',
    available: () => turnIn,
    denied: () => `<p class="warnline">Your last try wasn’t approved (${fmtDate(sub.decidedAt)}).</p>${feedback(sub)}${r.resubmit ? turnIn : '<p class="sub">This card can’t be sent again. Talk to your site lead.</p>'}`,
    pending: () => `<button class="primary big" disabled>⏳ Waiting for review</button><p class="sub small">Sent ${ago(sub.submittedAt)}. ${store.stage(sub) === 'tutor' ? 'Your tutor will score it first, then your site lead.' : 'Your site lead will check it soon.'}</p>${sent()}`,
    completed: () => `<p class="goodline">✓ Completed on ${fmtDate(sub.decidedAt)}. The record is in your collection!</p>${feedback(sub)}${sent()}`,
  }[st]();
  return `<div class="scrim" data-act="close"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" data-stop>
    <div class="m-art" style="--c:${esc(cat.color)}">${picture(c)}<button class="x" data-act="close" aria-label="Close">✕</button></div>
    <div class="m-body"><h2 id="mt">${esc(c.title)}</h2>
      <p class="meta">${st === 'denied' ? chip(st, '🔁 Remix it') : chip(st)} <span>${esc(cat.name)}</span> · <span>${pts(c)}</span> · <span>${esc(c.format)}</span> · <span>Card #${num2(c)}</span></p>
      <p>${esc(c.desc)}</p>${action}</div></div></div>`;
}

