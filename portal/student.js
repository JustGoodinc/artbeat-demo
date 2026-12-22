// Student portal: cohort link (/hms27) → profile → PIN → challenges, turn-in form, collection, reward shop.
import { MAX_TRIES } from './store.js';
import { acceptOf } from './data.js';
import { store, ui, esc, fmtDate, ago, fullName, avatar, chip, DECIDED, pts, num2, go, me, toast, bar, progressRow, workView, fmtSize, typesLabel, SELF_LABELS, STUDENT_KEY } from './shared.js';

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
    store.createPin(s.id, p.entry); return login(s, 'PIN saved! Welcome to ArtBeat 357 Kids 🎉');
  } else {
    Object.assign(p, { mode: 'create', first: '', entry: '', error: 'Those PINs didn’t match. Let’s try again.' });
  }
  render();
}
function login(s, msg) {
  sessionStorage.setItem(STUDENT_KEY, s.id);
  ui.pin = { mode: null, first: '', entry: '', error: '' };
  go(`${s.cohortId}/home`);
  if (msg) toast(msg);
}

// ---------- challenge page (owner's sketch: name + level, category tabs, title/thumbnail/description cards) ----------
function studentNav(s, page) {
  const co = s.cohortId, a = (p, l) => `<a href="#/${co}/${p}" class="${page === p ? 'on' : ''}">${l}</a>`;
  return `<header class="snav"><img class="ab sm" src="img/logo/AB.png" alt="ArtBeat kids">
    <nav>${a('home', 'Challenges')}${a('submit', 'Turn in work')}${a('collection', 'My Collection')}${a('rewards', 'Rewards')}</nav>
    <a class="tix" href="#/${co}/rewards" title="Points you can spend">🎟 ${store.wallet(s.id).available}</a>
    <button data-act="logout" class="ghost small">${avatar(s, 'sm')} Switch profile</button></header>`;
}
const cardState = (s, c) => (store.isOpen(c) ? store.statusOf(s.id, c.id) : 'soon');
function card(s, c) {
  const st = cardState(s, c), cat = store.category(c.categoryId);
  return `<button class="ccard st-${st}" style="--c:${esc(cat?.color)}" data-act="open" data-id="${c.id}">
    <span class="ctitle">${esc(c.title)}</span>
    <span class="thumb"><span>${esc(c.icon)}</span>${['available', 'soon'].includes(st) ? '' : `<span class="badge">${st === 'completed' ? '✓' : st === 'pending' ? '⏳' : '↩'}</span>`}</span>
    <span class="cdesc">${esc(c.desc)}</span>
    <span class="cfoot">${chip(st)}<span>${pts(c)}</span></span></button>`;
}

export function viewHome(co) {
  const s = me(co); if (!s) return go(co), undefined;
  const cats = store.activeCategories();
  const all = cats.flatMap((c) => store.challengesIn(c.id));
  const by = (st) => all.filter((c) => cardState(s, c) === st);
  const pending = by('pending'), denied = by('denied'), done = by('completed');
  const notes = store.submissionsOf(s.id).filter((x) => !x.seen).map((x) => { const c = store.challenge(x.challengeId); return x.status === 'approved'
    ? `<li class="good">🎉 New card unlocked: <b>${esc(c.title)}</b> — your site lead approved it! +${c.points || 0} points</li>`
    : `<li class="warn">↩ <b>${esc(c.title)}</b> wasn’t approved yet: “${esc(x.decisionNote)}” Fix it up and send it again.</li>`; }).join('')
    + store.rewardRequestsOf(s.id).filter((x) => !x.seen).map((x) => { const r = store.reward(x.rewardId); return x.status === 'approved'
    ? `<li class="good">🎟 Your reward <b>${esc(r?.name)}</b> was approved! Pick it up from your site lead.</li>`
    : `<li class="warn">🎟 Your request for <b>${esc(r?.name)}</b> wasn’t approved. Your ${x.cost} points are back.</li>`; }).join('');
  // Keep the notes on screen until the student navigates away (marking them seen re-renders straight away).
  if (notes) { ui.notes = { id: s.id, html: notes }; queueMicrotask(() => store.markSeen(s.id)); }
  const shown = ui.notes?.id === s.id ? ui.notes.html : '';
  if (!cats.some((c) => c.id === ui.cat)) ui.cat = cats[0]?.id;
  const cat = store.category(ui.cat), lv = store.level(s.id);
  return `${studentNav(s, 'home')}<main class="student home">
    <section class="top">
      <div class="welcome">${avatar(s, 'lg')}<div><h1>${esc(s.first)}</h1><p class="sub">${s.djName ? `<b>${esc(s.djName)}</b> · ` : ''}${esc(store.cohortLabel(co))}</p></div></div>
      <div class="level" aria-label="Level ${lv.level}"><span class="lvl-label">Level</span><span class="lvl">${lv.level}</span>
        <div class="lvl-bar">${bar({ pct: (lv.into / lv.per) * 100 }, s.color)}<span class="sub small">${lv.points} pts · ${lv.per - lv.into} to level ${lv.level + 1}</span></div></div>
    </section>
    ${shown ? `<ul class="notes">${shown}</ul>` : ''}
    ${pending.length ? `<p class="waiting">⏳ Waiting for review: ${pending.map((c) => `<button class="pill" data-act="open" data-id="${c.id}">${esc(c.title)}</button>`).join('')}</p>` : ''}
    <nav class="cattabs" role="tablist" aria-label="Challenge categories">${cats.map((c) => { const q = store.progress(s.id, c.id);
      return `<button role="tab" aria-selected="${c.id === ui.cat}" class="cattab ${c.id === ui.cat ? 'on' : ''}" style="--c:${esc(c.color)}" data-act="cat" data-id="${esc(c.id)}">
        <b>${esc(c.icon)} ${esc(c.name)}</b><span>${q.done}/${q.total}</span>${bar(q, c.color)}</button>`; }).join('')}</nav>
    ${cat ? `${progressRow(s.id, cat)}
    <div class="cards grid">${store.challengesIn(cat.id).map((c) => card(s, c)).join('') || '<p class="empty">No challenges here yet.</p>'}</div>` : '<p class="empty">No categories yet.</p>'}
    <p class="sub small center">${done.length} completed · ${pending.length} waiting · ${denied.length ? `${denied.length} to try again · ` : ''}<a href="#/${co}/collection">See my collection →</a></p>
  </main>${modal(s)}`;
}

// ---------- completed collection ----------
export function viewCollection(co) {
  const s = me(co); if (!s) return go(co), undefined;
  const cats = store.activeCategories();
  const approved = new Map(store.submissionsOf(s.id, 'approved').map((x) => [x.challengeId, x]));
  const total = cats.reduce((n, c) => n + store.challengesIn(c.id).length, 0);
  return `${studentNav(s, 'collection')}<main class="student collection">
    <h1>COMPLETED CHALLENGES</h1><p class="sub">${approved.size} of ${total} cards collected. Keep going to fill every slot!</p>
    ${cats.map((cat) => `<section><h2>${esc(cat.icon)} ${esc(cat.name)} <span class="sub small">${store.progress(s.id, cat.id).done} / ${store.challengesIn(cat.id).length}</span></h2>
      <div class="cards">${store.challengesIn(cat.id).map((c) => { const a = approved.get(c.id); return a
        ? `<button class="card got" style="--c:${esc(cat.color)}" data-act="open" data-id="${c.id}"><span class="art">${esc(c.icon)}</span><span class="tt">${esc(c.title)}</span><span class="meta">${esc(cat.name)} · ${fmtDate(a.decidedAt)}</span></button>`
        : `<div class="card locked" title="Not collected yet"><span class="art">?</span><span class="tt">#${num2(c)}</span></div>`; }).join('')}</div></section>`).join('')}
  </main>${modal(s)}`;
}

// ---------- reward shop (arcade ticket counter) ----------
export function viewRewards(co) {
  const s = me(co); if (!s) return go(co), undefined;
  const w = store.wallet(s.id), reqs = store.rewardRequestsOf(s.id);
  const rewards = [...store.state.rewards].sort((a, b) => a.cost - b.cost);
  return `${studentNav(s, 'rewards')}<main class="student shop">
    <div class="shophead"><div><h1>🎟 REWARD SHOP</h1><p class="sub">Finish challenges to earn points. Pick a reward and request it. When your site lead approves it, the points come off your total.</p></div>
      <div class="tickets"><b>${w.available}</b><span>points to spend</span>${w.held ? `<span class="sub small">${w.held} on hold for requests</span>` : ''}</div></div>
    <div class="rewards">${rewards.map((r) => { const pend = store.rewardStatus(s.id, r.id) === 'pending', short = r.cost - w.available;
      return `<button class="rw ${pend ? 'pend' : short > 0 ? 'short' : ''}" data-act="open-reward" data-id="${esc(r.id)}">
        <span class="rw-icon">${esc(r.icon)}</span><span class="rw-name">${esc(r.name)}</span><span class="rw-cost">🎟 ${r.cost}</span>
        <span class="rw-state">${pend ? '⏳ Requested' : short > 0 ? `Need ${short} more` : 'Request it!'}</span></button>`; }).join('')}</div>
    <section class="myreq"><h2>My reward requests</h2>${reqs.length ? `<ul class="clist">${reqs.map((x) => { const r = store.reward(x.rewardId);
      return `<li>${esc(r?.icon)} ${esc(r?.name)} · 🎟 ${x.cost} ${chip(x.status === 'pending' ? 'pending' : x.status, x.status === 'pending' ? 'Waiting for approval' : DECIDED[x.status])} <span class="sub small">${fmtDate(x.decidedAt ?? x.requestedAt)}</span></li>`; }).join('')}</ul>` : '<p class="empty">No requests yet.</p>'}
      <p class="sub small">Points earned: ${w.earned} · spent: ${w.spent}</p></section>
  </main>${rewardModal(s)}`;
}
function rewardModal(s) {
  const r = ui.reward && store.reward(ui.reward);
  if (!r) return '';
  const w = store.wallet(s.id), pend = store.rewardStatus(s.id, r.id) === 'pending', short = r.cost - w.available;
  return `<div class="scrim" data-act="close"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="rt" data-stop>
    <div class="m-art" style="--c:#ffc145"><span>${esc(r.icon)}</span><button class="x" data-act="close" aria-label="Close">✕</button></div>
    <div class="m-body"><h2 id="rt">${esc(r.name)}</h2><p class="meta"><b>🎟 ${r.cost} points</b> · you have ${w.available} to spend</p><p>${esc(r.blurb)}</p>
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
function modal(s) {
  const c = ui.open && store.challenge(ui.open);
  if (!c) return '';
  const cat = store.category(c.categoryId), st = cardState(s, c), co = s.cohortId;
  const sub = store.latestFor(s.id, c.id);
  const r = c.rules, how = r.kind === 'text' ? '📝 Written answer' : r.kind === 'file' ? `📎 File upload (${typesLabel(r.types)})` : `📝 Written answer + 📎 file (${typesLabel(r.types)})`;
  const turnIn = `<p class="howto"><b>How to turn it in:</b> ${how}. ${esc(r.prompt)}</p><a class="primary big" href="#/${co}/submit/${c.id}">TURN IT IN →</a>`;
  const sent = () => `<div class="sent"><p class="sublabel">What you sent</p>${workView(sub)}</div>`;
  const action = {
    soon: () => '<p class="warnline">Coming soon — your site lead is still setting up this card.</p>',
    available: () => turnIn,
    denied: () => `<p class="warnline">Your last try wasn’t approved (${fmtDate(sub.decidedAt)}).</p>${feedback(sub)}${r.resubmit ? turnIn : '<p class="sub">This card can’t be sent again. Talk to your site lead.</p>'}`,
    pending: () => `<button class="primary big" disabled>⏳ Waiting for review</button><p class="sub small">Sent ${ago(sub.submittedAt)}. ${store.stage(sub) === 'tutor' ? 'Your tutor will score it first, then your site lead.' : 'Your site lead will check it soon.'}</p>${sent()}`,
    completed: () => `<p class="goodline">✓ Completed on ${fmtDate(sub.decidedAt)}. This card is in your collection!</p>${feedback(sub)}${sent()}`,
  }[st]();
  return `<div class="scrim" data-act="close"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" data-stop>
    <div class="m-art" style="--c:${esc(cat.color)}"><span>${esc(c.icon)}</span><button class="x" data-act="close" aria-label="Close">✕</button></div>
    <div class="m-body"><h2 id="mt">${esc(c.title)}</h2>
      <p class="meta">${chip(st)} <span>${esc(cat.name)}</span> · <span>${pts(c)}</span> · <span>${esc(c.format)}</span> · <span>Card #${num2(c)}</span></p>
      <p>${esc(c.desc)}</p>${action}</div></div></div>`;
}

// ---------- the full turn-in form (requirement 6) ----------
const canSend = (s, c) => { const st = store.statusOf(s.id, c.id); return store.isOpen(c) && (st === 'available' || (st === 'denied' && c.rules.resubmit)); };
export function startForm(s, chId) {
  const last = store.submissionsOf(s.id)[0];
  ui.form = { studentId: s.id, routeCh: chId, challengeId: chId || '', djName: s.djName || '', text: '', files: [], reflection: [], checklist: [], selfRating: '', tutorId: last?.tutorId || '', errors: {} };
}
export function viewSubmit(co, chId) {
  const s = me(co); if (!s) return go(co), undefined;
  if (!ui.form || ui.form.studentId !== s.id || (chId && ui.form.routeCh !== chId)) startForm(s, chId);
  const f = ui.form, e = f.errors, c = store.challenge(f.challengeId), r = c?.rules;
  const err = (k) => (e[k] ? `<p class="ferr" id="err-${k}" role="alert">⚠ ${esc(e[k])}</p>` : '');
  const inv = (k) => (e[k] ? `aria-invalid="true" aria-describedby="err-${k}"` : '');
  const cats = store.activeCategories();
  const options = cats.map((cat) => `<optgroup label="${esc(cat.name)}">${store.challengesIn(cat.id).filter((x) => store.isOpen(x)).map((x) => {
    const st = store.statusOf(s.id, x.id), off = !canSend(s, x);
    return `<option value="${x.id}" ${x.id === f.challengeId ? 'selected' : ''} ${off ? 'disabled' : ''}>#${num2(x)} ${esc(x.title)}${off ? ` — ${st === 'completed' ? 'done' : st === 'pending' ? 'waiting' : 'closed'}` : ''}</option>`; }).join('')}</optgroup>`).join('');
  const tutors = store.tutorsFor(co);
  const files = f.files.map((x, i) => `<li>📎 ${esc(x.name)} <span class="sub small">${fmtSize(x.size)}</span> <button type="button" class="ghost small" data-act="rm-file" data-i="${i}" aria-label="Remove ${esc(x.name)}">Remove</button></li>`).join('');
  const nErr = Object.keys(e).length;
  return `${studentNav(s, 'submit')}<main class="student submit">
    <h1>Turn in a challenge</h1><p class="sub">Fill in every part, then send it. Your tutor scores it first, then your site lead approves it.</p>
    ${nErr ? `<div class="errbox" role="alert"><b>${nErr} part${nErr === 1 ? ' needs' : 's need'} attention:</b> ${Object.keys(e).map((k) => `<a href="#" data-act="jump" data-k="${k}">${esc(e[k])}</a>`).join(' · ')}</div>` : ''}
    <form class="tform" data-act="turn-in" novalidate>
      <fieldset><legend>1. About you</legend><div class="row3">
        <label>Student name <input value="${esc(fullName(s))}" readonly></label>
        <label>Student ID <input value="${esc(s.id)}" readonly class="mono"></label>
        <label>DJ name <span class="req">*</span><input id="f-djName" data-f="djName" value="${esc(f.djName)}" maxlength="40" placeholder="e.g. DJ Nova" ${inv('djName')}></label></div>
        ${err('djName')}<p class="sub small">Name and ID come from your profile. Your DJ name is saved for next time.</p></fieldset>
      <fieldset><legend>2. Challenge card</legend>
        <label>Card number and title <span class="req">*</span><select id="f-challengeId" data-f="challengeId" ${inv('challengeId')}><option value="">Choose a card…</option>${options}</select></label>${err('challengeId')}
        ${c ? `<p class="howto">${esc(c.icon)} <b>${esc(c.title)}</b> · ${pts(c)} — ${esc(c.desc)}</p>` : ''}</fieldset>
      ${c ? `<fieldset><legend>3. Your work</legend><p class="howto">${esc(r.prompt)}</p>
        ${r.kind !== 'file' ? `<label>Your answer <span class="req">*</span><textarea id="f-text" data-f="text" rows="5" ${inv('text')}>${esc(f.text)}</textarea></label>${err('text')}` : ''}
        ${r.kind !== 'text' ? `<div class="filepick"><input type="file" id="f-files" class="sr" data-act="pick-files" accept="${esc(acceptOf(r.types))}" ${r.maxFiles > 1 ? 'multiple' : ''}>
          <label for="f-files" class="ghost">📎 ${f.files.length ? 'Add another file' : 'Choose a file'}</label>
          <span class="sub small">${esc(typesLabel(r.types))} · up to ${r.maxMB} MB · ${r.maxFiles} file${r.maxFiles === 1 ? '' : 's'} max</span></div>
          ${files ? `<ul class="chosenlist">${files}</ul>` : ''}${err('files')}` : ''}</fieldset>
      ${r.reflection.length ? `<fieldset><legend>4. Reflection</legend>${r.reflection.map((q, i) => `<label>${esc(q)} <span class="req">*</span><textarea id="f-ref-${i}" data-f="reflection" data-i="${i}" rows="2" ${i === 0 ? inv('reflection') : ''}>${esc(f.reflection[i] || '')}</textarea></label>`).join('')}${err('reflection')}</fieldset>` : ''}
      <fieldset><legend>5. Self-assessment</legend>
        ${r.checklist.length ? `<p class="sub small">Tick everything you did:</p><div class="checks">${r.checklist.map((q, i) => `<label class="tick"><input type="checkbox" data-f="checklist" data-i="${i}" ${f.checklist[i] ? 'checked' : ''}> ${esc(q)}</label>`).join('')}</div>` : ''}
        ${r.needsSelf ? `<p class="sub small">How well do you think you did? <span class="req">*</span></p><div class="rating" id="f-selfRating" role="radiogroup" aria-label="Self-assessment rating">${[1, 2, 3, 4].map((n) => `<label class="rate"><input type="radio" name="selfRating" value="${n}" data-f="selfRating" ${String(f.selfRating) === String(n) ? 'checked' : ''}><b>${n}</b><span>${SELF_LABELS[n]}</span></label>`).join('')}</div>${err('selfRating')}` : ''}</fieldset>` : ''}
      <fieldset><legend>${c ? '6' : '3'}. Your tutor</legend>
        <label>Tutor / instructional staff <span class="req">*</span><select id="f-tutorId" data-f="tutorId" ${inv('tutorId')}><option value="">Choose your tutor…</option>${tutors.map((t) => `<option value="${t.id}" ${t.id === f.tutorId ? 'selected' : ''}>${esc(t.name)} — ${t.role === 'coach' ? 'Instructional Coach' : 'Tutor'}</option>`).join('')}</select></label>${err('tutorId')}
        <p class="sub small">Your tutor gives the score (1–4) and notes from their staff login after you send this.</p></fieldset>
      <button class="primary big" ${c ? '' : 'disabled'}>SEND FOR REVIEW</button>
    </form></main>`;
}
