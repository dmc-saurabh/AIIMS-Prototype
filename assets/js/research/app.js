/* Research admin and reviewer dashboards; body[data-portal] says which one.
   The page is chosen by the address: #inbox, #under, ... and #p/<enrolment number> for one protocol.
   Records are shared with the student portal, the student admin and the staff console (same localStorage key). */
(() => {
'use strict';
const KEY = 'thesis-proto-3', LOGIN = '../student/index.html', RS = document.body.dataset.portal === 'research';
const ROLE = RS ? 'research' : 'reviewer', TITLE = RS ? 'Research administrator' : 'Reviewer', SES = `thesis-${ROLE}-session`;
const $ = i => document.getElementById(i);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const loc = s => { const [a, b, c] = s.slice(0, 10).split('-').map(Number); return new Date(a, b - 1, c); };
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const dOf = s => s ? (s.length > 10 ? iso(new Date(s)) : s) : '';
const fmt = s => s ? loc(dOf(s)).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
const until = s => Math.round((loc(dOf(s)) - loc(day(0))) / 864e5);
const stamp = () => new Date().toISOString();
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- State ---------- */
let S;
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && o.v === 2 && o.th ? studentAdminSetup(o) : null; } catch { return null; } };
const save = () => { mailOut(KEY, S); localStorage.setItem(KEY, JSON.stringify(S)); };
S = read();
const me = () => S && S.acc.find(a => a.role === ROLE && a.mail === localStorage.getItem(SES));
if (!me()) { location.replace(LOGIN); return; }
save();
/* Students see the activity of their thesis: never write a reviewer's name in an entry of the Research admin */
const log = (act, rec) => S.audit.unshift({ d: stamp(), who: me().name, role: TITLE, act, rec: rec || '—' });
const mail = (to, subj, body, rec) => to && S.mail.unshift({ to, subj, body: `Dear ${to},\n\n${body}\n\nResearch section`, d: stamp(), rec: rec || '', r: 0 });
let tt; const toast = t => { $('toast').textContent = t; clearTimeout(tt); tt = setTimeout(() => $('toast').textContent = '', 4500); };
const done = t => { save(); $('dlg').close(); draw(); toast(t); };

/* ---------- Protocols ---------- */
const nv = th => th.docs.protocol.length, get = en => S.th.find(t => t.en === en && !t.deleted);
const revs = th => reviewersOf(th, S), decs = th => th.dec[nv(th)] || {}, left = th => revs(th).filter(r => !decs(th)[r]);
const changes = th => Object.values(decs(th)).includes('revise');
const stageOf = th => PROTOCOL_STAGES[protocolStage(th).at - 1] || 'IEC approved';
/* The checklists of all versions; th.chk keeps the latest one per reviewer for the staff console */
const revOf = (th, r, v) => (th.revs || []).find(x => x.r === r && x.v === v);
const myLast = th => Math.max(0, ...Object.keys(th.dec).filter(v => th.dec[v][me().name]).map(Number));
const mineNow = th => th.step === 2 && th.ss === 'review' && left(th).includes(me().name);
/* Each protocol is in exactly one list of the Research admin */
const bucket = th => {
  if (!nv(th) || !withResearch(th)) return '';
  const s = th.step;
  return s === 1 ? (th.ss === 'review' ? 'inbox' : '') : s === 2 ? 'under' : s === 3 ? 'reviewed' : s === 4 && th.ss !== 'review' ? 'post' : s < 6 ? 'final' : 'iec';
};
const LISTS = RS ? {
  inbox: ['Inbox', 'New protocols from the student admin. Assign the reviewers.', 'No new protocols.'],
  under: ['Under review', 'Follow the reviews. When all are in, schedule the presentation.', 'No protocol is under review.'],
  reviewed: ['Reviewed protocols', 'Reviews are complete and the presentation is scheduled. Record its outcome here.', 'No reviewed protocol is waiting for a presentation.'],
  post: ['Post presentation', 'Students are making the changes asked for at the presentation.', 'No student is making changes after a presentation.'],
  final: ['Final protocol', 'Check the final protocol, then record the RRB approval.', 'No final protocols.'],
  iec: ['IEC certificate', 'Record the IEC approval. Approved protocols stay on this list.', 'No protocol has reached the IEC.']
} : {
  pending: ['Pending review', 'Protocols that need your checklist.', 'No protocol is waiting for your review.'],
  reviewed: ['Reviewed protocols', 'Protocols you have reviewed.', 'You have not reviewed any protocol yet.'],
  assigned: ['Total assigned', 'Every protocol assigned to you.', 'No protocol is assigned to you yet.']
};
const ours = () => S.th.filter(t => !t.deleted && (RS ? !t.a2 || t.a2.mail === me().mail || !S.acc.some(a => a.role === 'research' && a.mail === t.a2.mail) : t.step > 1 && revs(t).includes(me().name))).sort((a, b) => a.upd < b.upd ? 1 : -1);
const inList = (k, th) => RS ? bucket(th) === k : k === 'assigned' || (k === 'pending' ? mineNow(th) : !mineNow(th) && myLast(th) > 0);

/* ---------- Pieces ---------- */
const chip = (t, c = '') => `<span class="chip ${c}">${esc(t)}</span>`, wait = t => `<span class="mut">${esc(t)}</span>`;
const btn = (t, act, en, c = 'alt sm') => `<button type="button" class="btn ${c}" data-act="${act}" data-en="${esc(en)}">${esc(t)}</button>`;
const svg = (p, n = 20) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
const IC = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z', inbox: 'M4 13l3-8h10l3 8v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 13h5a3 3 0 0 0 6 0h5',
  under: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2', pending: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',
  reviewed: 'M13 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8zM13 3v5h5M9.5 14.5l2 2 3.500-4', post: 'M3 4h18M5 4v11h14V4M12 15v3M8 21l4-3 4 3', final: 'M13 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8zM13 3v5h5',
  iec: 'M12 15a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11zM8.500 14l-1.500 7 5-2.500 5 2.500-1.500-7', assigned: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'
};
const ini = n => esc(n.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, '').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase());
const person = (th, sub) => `<div class="who"><span class="av" aria-hidden="true">${ini(th.name)}</span><div><a href="#p/${encodeURIComponent(th.en)}">${esc(th.name)}</a><br><span class="mut sm">${sub}</span></div></div>`;
const openBtn = (th, t, c = 'sm') => `<a class="btn ${c}" href="#p/${encodeURIComponent(th.en)}">${t}</a>`;
/* What the Research admin does next with a protocol */
function action(th) {
  const s = th.step, x = th.ss, en = th.en;
  if (!withResearch(th)) return '';
  if (s === 1) return x === 'review' ? btn('Assign reviewers', 'assign', en, 'sm') : wait('With student');
  if (s === 2) return x === 'revise' ? wait('With student') : x === 'wait' ? btn('Schedule presentation', 'sched', en, 'sm') + (changes(th) ? btn('Ask for changes', 'fix', en) : '') : revs(th).length ? wait('With reviewers') : btn('Assign reviewers', 'assign', en, 'sm');
  if (s === 3) return th.pres && th.pres.d ? btn('Record outcome', 'out', en, 'sm') : btn('Schedule presentation', 'sched', en, 'sm');
  if (s === 4) return x === 'review' ? btn('Check final protocol', 'fin', en, 'sm') : wait('With student');
  if (s === 5) return btn('Record RRB approval', 'rrb', en, 'sm');
  if (s === 6) return btn('Record IEC approval', 'iec', en, 'sm');
  return '';
}
const todo = th => RS ? action(th).includes('<button') : mineNow(th);
function result(th) {
  const D = Object.values(decs(th)), n = revs(th).length;
  if (th.ss === 'revise') return chip('Changes asked', 'hot');
  if (th.ss === 'wait') return changes(th) ? chip('Reviewed, changes suggested', 'hot') : chip('Reviewed, all in order', 'ok');
  return n ? chip(`${D.length} of ${n} reviews in`) : chip('No reviewer', 'hot');
}
const num = t => `<span class="num">${t}</span>`, lastDoc = th => th.docs.protocol.at(-1);
const C = {
  stu: ['Student', th => person(th, num(esc(th.en)))], title: ['Title', th => esc(th.title)], dept: ['Department', th => esc(th.dept)],
  ver: ['Version', th => num(`${nv(th)}, ${fmt(lastDoc(th).d)}`)], act: ['Action', th => `<div class="acts">${action(th) || wait('—')}</div>`],
  revs: ['Reviewers', th => revs(th).map(r => `<span class="nw">${esc(r)}${decs(th)[r] ? ' ✓<span class="vh"> reviewed</span>' : ''}</span>`).join('<br>') || '—']
};
const COLS = RS ? {
  inbox: [C.stu, C.title, C.dept, ['Received on', th => num(fmt(th.a2 ? th.a2.d : th.res || th.upd))], ['Note', th => esc(th.a2 && th.a2.note) || '—'], C.act],
  under: [C.stu, C.title, C.revs, ['Review status', result], C.act],
  reviewed: [C.stu, C.title, C.revs, ['Presentation', th => th.pres && th.pres.d ? `${num(`${fmt(th.pres.d)}, ${esc(th.pres.time)}`)}<br><span class="mut sm">${esc(th.pres.venue)}</span>` : chip('New date needed', 'hot')], C.act],
  post: [C.stu, C.title, ['Changes asked for', th => esc(th.ss === 'revise' && th.finNote || th.pres && th.pres.fc) || '—'], ['Due', th => num(fmt(th.finDue))], C.act],
  final: [C.stu, C.title, C.ver, ['Status', th => th.step === 4 ? chip('To be checked') : chip('Accepted', 'ok')], C.act],
  iec: [C.stu, C.title, ['RRB approval', th => th.rrb ? `${num(esc(th.rrb.no))}<br><span class="mut sm">${fmt(th.rrb.d)}</span>` : '—'], ['IEC approval', th => th.iec ? `${num(esc(th.iec.no))}<br><span class="mut sm">${fmt(th.iec.d)}</span>` : chip('Waiting')], C.act]
} : {
  pending: [C.stu, C.title, C.dept, C.ver, ['Action', th => openBtn(th, 'Fill checklist')]],
  reviewed: [C.stu, C.title, ['Reviewed on', th => { const x = revOf(th, me().name, myLast(th)); return `${x ? num(fmt(x.d)) + '<br>' : ''}<span class="mut sm">Version ${myLast(th)}</span>`; }], ['Your review', th => th.dec[myLast(th)][me().name] === 'ok' ? chip('All in order', 'ok') : chip('Changes suggested', 'hot')], ['Action', th => openBtn(th, 'View', 'alt sm')]],
  assigned: [C.stu, C.title, C.dept, ['Assigned on', th => num(fmt(th.assigned))], ['Status', th => mineNow(th) ? chip('Pending', 'hot') : myLast(th) ? chip('Reviewed', 'ok') : chip('Closed')], ['Action', th => mineNow(th) ? openBtn(th, 'Fill checklist') : openBtn(th, 'View', 'alt sm')]]
};
const table = (cols, L, empty) => `<div class="tw"><table><thead><tr>${cols.map(c => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>${L.map(th => `<tr>${cols.map(c => `<td data-l="${c[0]}"><div>${c[1](th)}</div></td>`).join('')}</tr>`).join('') || `<tr><td class="empty" colspan="${cols.length}">${esc(empty)}</td></tr>`}</tbody></table></div>`;
const band = (h, p) => `<header class="band"><div><h1>${h}</h1><p>${p}</p></div></header>`;

/* ---------- Pages ---------- */
let q = '';
const listBody = k => {
  const L = ours().filter(t => inList(k, t)), t = q.trim().toLowerCase(), F = L.filter(th => [th.name, th.en, th.title, th.dept].join(' ').toLowerCase().includes(t));
  $('cnt').textContent = F.length === L.length ? pl(L.length, 'protocol') : `${F.length} of ${pl(L.length, 'protocol')}`;
  $('list').innerHTML = table(COLS[k], F, L.length ? 'No protocol matches this search.' : LISTS[k][2]);
};
function listPage(k) {
  $('main').innerHTML = band(LISTS[k][0], LISTS[k][1]) + `<div class="wrap"><div class="filt"><div class="f"><label for="q">Search</label><input id="q" type="search" placeholder="Name, enrolment number or title" value="${esc(q)}"></div><p class="cnt mut" id="cnt" role="status"></p></div><div id="list"></div></div>`;
  $('q').oninput = () => { q = $('q').value; listBody(k); }; listBody(k);
}
function home() {
  const L = ours(), W = L.filter(todo), n = W.length;
  const tiles = Object.keys(LISTS).map(k => `<a class="tile" href="#${k}"><b>${L.filter(t => inList(k, t)).length}</b><i>${svg(IC[k])}</i><span>${LISTS[k][0]}</span></a>`).join('');
  const row = (th, sub, r) => `<li>${person(th, sub)}${r}</li>`, none = t => `<li class="mut">${t}</li>`;
  const side = RS ? ['Next presentations', L.filter(t => t.step === 3 && t.pres && t.pres.d).sort((a, b) => a.pres.d < b.pres.d ? -1 : 1).slice(0, 6).map(t => row(t, esc(t.pres.venue), `<span class="left">${fmt(t.pres.d)}<br><span class="mut">${esc(t.pres.time)}</span></span>`)).join('') || none('No presentation is scheduled.')]
    : ['Reviewed by you', L.filter(t => inList('reviewed', t)).slice(0, 6).map(t => row(t, stageOf(t), openBtn(t, 'View', 'alt sm'))).join('') || none('No reviews yet.')];
  $('main').innerHTML = band(n ? (RS ? `${pl(n, 'protocol')} ${n === 1 ? 'is' : 'are'} waiting for you` : `${pl(n, 'protocol')} to review`) : 'Nothing is waiting for you', RS ? 'Protocols from the student admin, up to IEC approval.' : 'Fill in the checklist for each protocol assigned to you.')
    + `<div class="wrap"><nav class="tiles${RS ? '' : ' t3'}" aria-label="Protocol lists">${tiles}</nav><div class="two"><section class="sec"><h2>Waiting for you</h2><ul class="rows">${W.slice(0, 8).map(t => row(t, RS ? LISTS[bucket(t)][0] : esc(t.title), `<div class="acts">${RS ? action(t) : openBtn(t, 'Fill checklist')}</div>`)).join('') || none('Nothing is waiting for you.')}</ul></section><section class="sec"><h2>${side[0]}</h2><ul class="rows">${side[1]}</ul></section></div></div>`;
}
/* One filled checklist */
const review = (x, name) => `<section class="sec"><div class="hd"><h2>${esc(name)}</h2>${x.a.every(Boolean) ? chip('All in order', 'ok') : chip(pl(x.a.filter(a => !a).length, 'point') + ' marked No', 'hot')}</div><p class="mut sm">Version ${x.v}, ${fmt(x.d)}</p><ul class="rows">${x.q.map((t, i) => `<li><div>${esc(t)}${x.c[i] ? `<br><span class="bad">${esc(x.c[i])}</span>` : ''}</div>${x.a[i] ? chip('Yes', 'ok') : chip('No', 'hot')}</li>`).join('')}</ul><dl><dt>Final remark</dt><dd>${esc(x.fr)}</dd></dl></section>`;
const row = (l, v) => `<dt>${l}</dt><dd>${v || '<span class="mut">Not added</span>'}</dd>`;
const checklist = th => `<form class="sec chkf" data-form="review" data-en="${esc(th.en)}" novalidate><div class="hd"><h2>Review checklist</h2><span class="mut sm" id="ans" role="status">0 of ${S.m.chk.length} answered</span></div><p class="mut sm">Answer Yes or No. Each No needs a comment. The student can read your comments and final remark, but not your name.</p>
  ${S.m.chk.map((t, i) => `<fieldset class="qa"><legend>${i + 1}. ${esc(t)}</legend><div class="yn"><label><input type="radio" name="a${i}" value="y"> Yes</label><label><input type="radio" name="a${i}" value="n"> No</label></div><div class="f" id="cw${i}" hidden><label for="c${i}">Comment</label><textarea id="c${i}" name="c${i}"></textarea></div></fieldset>`).join('')}
  <div class="f"><label for="fr">Final remark</label><textarea id="fr" name="fr"></textarea></div><div class="acts"><button class="btn">Submit checklist</button></div></form>`;
function onePage(en) {
  const th = ours().find(t => t.en === en);
  if (!th || !nv(th) || RS && !withResearch(th)) { $('main').innerHTML = band('Protocol not found', 'It may have been deleted, or it is not assigned to you.') + '<div class="wrap"><p><a href="#home">Back to the overview</a></p></div>'; return; }
  const n = me().name, now = !RS && mineNow(th);
  if (now && th.rv && !(th.rv.seen || {})[n]) { (th.rv.seen ||= {})[n] = stamp(); save(); }
  const files = ['protocol', 'ppt'].flatMap(k => th.docs[k].map(d => [k === 'ppt' ? 'Presentation' : 'Protocol', d])).sort((a, b) => a[1].d < b[1].d ? 1 : -1);
  const R = (th.revs || []).filter(x => RS || x.r === n).sort((a, b) => b.v - a.v || (a.d < b.d ? 1 : -1));
  const old = th.com.filter(c => (RS || c.r === n) && !revOf(th, c.r, c.v));
  const info = `<section class="sec"><div class="hd"><h2>Protocol</h2>${chip(stageOf(th), 'ok')}</div>${RS && todo(th) ? `<div class="acts">${action(th)}</div>` : ''}<dl>${row('Title', esc(th.title))}${row('Description', esc(th.desc))}${row('Department', esc(th.dept))}${row('Guide', esc(th.guide))}${th.coguide ? row('Co-guide', esc(th.coguide)) : ''}${RS && th.step > 1 ? row('Reviewers', C.revs[1](th)) : ''}${th.pres && th.pres.d ? row('Presentation', `${fmt(th.pres.d)}, ${esc(th.pres.time)}<br>${esc(th.pres.venue)}`) : ''}${th.pres && th.pres.out ? row('Outcome', esc(th.pres.out) + (th.pres.fc ? '<br>' + esc(th.pres.fc) : '')) : ''}${th.rrb ? row('RRB approval', `${esc(th.rrb.no)}, ${fmt(th.rrb.d)}`) : ''}${th.iec ? row('IEC approval', `${esc(th.iec.no)}, ${fmt(th.iec.d)}`) : ''}</dl></section>`;
  const fileBox = `<section class="sec"><h2>Uploaded files</h2><ul class="rows">${files.map(([k, x]) => `<li class="fl"><i>${svg(IC.final)}</i><div><b>${k}, version ${x.v}</b><br><span class="mut sm">${esc(x.n)} · ${esc(x.s)} · ${fmt(x.d)}</span>${k === 'Protocol' && th.resp[x.v] ? `<br><span class="sm">Student’s changes: ${esc(th.resp[x.v])}</span>` : ''}</div></li>`).join('')}</ul></section>`;
  const revBox = R.map(x => review(x, RS ? x.r : 'Your review')).join('') + (old.length ? `<section class="sec"><h2>${RS ? 'Reviewer comments' : 'Your comments'}</h2><ul class="rows">${old.map(c => `<li><div>${esc(c.t)}<br><span class="mut sm">${RS ? esc(c.r) + ' · ' : ''}Version ${c.v} · ${esc(c.sec)} · ${fmt(c.d)}</span></div></li>`).join('')}</ul></section>` : '');
  const left = now ? checklist(th) + revBox : revBox || `<section class="sec"><h2>Reviews</h2><p class="mut">No review yet.</p></section>`;
  $('main').innerHTML = band(esc(th.name), `${esc(th.id)} · version ${nv(th)}`) + `<div class="wrap"><div class="two"><div class="stk">${RS ? info + left : left}</div><div class="stk">${RS ? '' : info}${fileBox}</div></div></div>`;
}

/* ---------- Shell ---------- */
document.body.insertAdjacentHTML('afterbegin', `<div id="app"><nav id="side" aria-label="Main"></nav><div id="col"><header id="top"><button class="ib" id="menu" aria-label="Expand menu" aria-controls="side"><svg width="20" height="16" stroke="currentColor" stroke-width="2.5"><path d="M0 2h20M0 8h20M0 14h20"/></svg></button><div class="um"><button class="ib" id="umb" aria-expanded="false" aria-controls="umm"><span class="av" id="av" aria-hidden="true"></span><span id="who"></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button><div id="umm" hidden><button type="button" id="out">Sign out</button></div></div></header></div></div><dialog id="dlg"></dialog><div id="toast" role="status"></div>`);
$('col').append($('main'));
const MINI = 'student-admin-menu', wide = matchMedia('(min-width:1101px)');
function menuState() {
  const mini = wide.matches && localStorage.getItem(MINI) === 'mini', open = wide.matches ? !mini : $('side').classList.contains('on');
  $('app').classList.toggle('mini', mini);
  $('side').querySelectorAll('a').forEach(a => { mini ? a.title = a.querySelector('span').textContent : a.removeAttribute('title'); });
  $('menu').setAttribute('aria-expanded', open); $('menu').setAttribute('aria-label', open ? 'Collapse menu' : 'Expand menu');
}
const route = () => { const h = decodeURIComponent(location.hash.slice(1)); return h.startsWith('p/') ? ['p', h.slice(2)] : [LISTS[h] ? h : 'home']; };
function drawSide() {
  const L = ours(), [k] = route(), act = RS ? 'inbox' : 'pending';
  $('side').innerHTML = '<img src="../assets/img/dynamic-mavens-white.png" alt="Dynamic Mavens Consultancy" width="1250" height="450">' + [['home', 'Overview'], ...Object.entries(LISTS).map(([i, v]) => [i, v[0]])].map(([i, t]) => { const c = L.filter(x => LISTS[i] && inList(i, x)).length; return `<a href="#${i}"${i === k ? ' aria-current="page"' : ''}>${svg(IC[i])}<span>${t}</span>${LISTS[i] ? `<b${c && i === act ? ' class="act"' : ''}>${c}</b>` : ''}</a>`; }).join('');
  menuState(); $('av').innerHTML = ini(me().name); $('who').innerHTML = `<b>${esc(me().name)}</b><br><span class="mut">${TITLE}</span>`;
}
function draw() {
  const [k, en] = route();
  k === 'p' ? onePage(en) : k === 'home' ? home() : listPage(k); drawSide();
  document.title = `${$('main').querySelector('h1').textContent} · ${RS ? 'Research admin' : 'Reviewer'}`;
}

/* ---------- Dialogs and actions ---------- */
const F = (id, l, inner, hint = '') => `<div class="f" data-f="${id}"><label for="${id}">${l}</label>${inner}${hint ? `<span class="mut sm">${hint}</span>` : ''}</div>`;
const dlg = (title, sub, body, form, en, ok) => {
  $('dlg').innerHTML = `<form data-form="${form}" data-en="${esc(en)}" novalidate><div><h2>${esc(title)}</h2>${sub ? `<p class="mut sm">${esc(sub)}</p>` : ''}</div>${body}<div class="acts"><button class="btn">${esc(ok)}</button><button type="button" class="btn alt" data-act="close">Cancel</button></div></form>`;
  $('dlg').showModal();
};
/* Show field errors; true when there is any */
const fail = (f, e) => {
  f.querySelectorAll('.err').forEach(x => x.remove()); f.querySelectorAll('[aria-invalid]').forEach(x => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
  const at = k => { const i = f.elements[k]; return i instanceof RadioNodeList ? i[0] : i; };
  Object.entries(e).forEach(([k, t]) => { const i = at(k); i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'er-' + k); i.closest('.f,fieldset').insertAdjacentHTML('beforeend', `<span class="err" id="er-${k}">${esc(t)}</span>`); });
  const k = Object.keys(e)[0]; if (k) at(k).focus(); return !!k;
};
const approval = (en, k) => dlg(`Record ${k} approval`, get(en).name, F('no', 'Approval number', `<input id="no" name="no" autocomplete="off" value="${k}/${new Date().getFullYear()}/${esc(en.slice(-3))}">`) + F('on', 'Approved on', `<input id="on" name="on" type="date" value="${day(0)}">`), k.toLowerCase(), en, 'Save approval');
const saveApproval = (f, th, v, k, next) => {
  if (fail(f, { ...(v.no ? {} : { no: 'Enter the approval number' }), ...(!v.on || until(v.on) > 0 ? { on: 'Choose today or an earlier date' } : {}) })) return;
  th[k.toLowerCase()] = { no: v.no, d: v.on }; th.upd = day(0); next(th);
  [th.name, th.guide].forEach(n => mail(n, `${k} approval recorded for ${th.id}`, `${k} approval has been recorded for ${th.id}. Reference ${v.no}, dated ${fmt(v.on)}.`, th.id)); log(`${k} approval recorded: ${v.no}`, th.id); done(k + ' approval recorded');
};
const ACT = {
  close() { $('dlg').close(); },
  assign(en) {
    const th = get(en), busy = n => S.th.filter(t => !t.deleted && t.step === 2 && t.ss === 'review' && left(t).includes(n)).length;
    dlg('Assign reviewers', `${th.name} · ${th.title}`, `<fieldset class="pick"><legend>Choose one or more reviewers</legend>${[...new Set(Object.values(S.m.com).flat())].map((n, i) => { const no = th.coi[n] && th.coi[n].c; return `<label class="ck"><input type="checkbox" name="rev" value="${esc(n)}"${no ? ' disabled' : ''}> <span>${esc(n)} <span class="mut sm">${no ? 'conflict of interest' : busy(n) ? pl(busy(n), 'pending review') : 'free'}</span></span></label>`; }).join('')}</fieldset>`, 'assign', en, 'Assign reviewers');
  },
  sched(en) { const th = get(en); dlg('Schedule presentation', th.name, F('date', 'Date', `<input id="date" name="date" type="date" value="${day(7)}">`) + F('time', 'Time', '<input id="time" name="time" type="time" value="10:00">') + F('venue', 'Venue', '<input id="venue" name="venue" value="Seminar room 2, Academic block">', 'The student, the guide and the reviewers get an email.'), 'sched', en, 'Schedule'); },
  fix(en) { const th = get(en); dlg('Ask the student for changes', `${th.name} · version ${nv(th)}`, '<p>The student gets the reviewers’ comments and uploads a corrected version. It then goes back to the same reviewers.</p>', 'fix', en, 'Send to the student'); },
  out(en) { const th = get(en); dlg('Presentation outcome', `${th.name} · ${fmt(th.pres.d)}`, F('res', 'Outcome', '<select id="res" name="res"><option value="">Select</option><option>Approved</option><option>Approved with revisions</option><option>Present again</option></select>') + F('fc', 'Final comments', '<textarea id="fc" name="fc"></textarea>', 'Needed unless the protocol is approved without changes.'), 'out', en, 'Save outcome'); },
  fin(en) { const th = get(en); dlg('Check final protocol', `${th.name} · version ${nv(th)}`, `<dl><dt>Comments given</dt><dd>${esc(th.pres.fc)}</dd><dt>Student’s changes</dt><dd>${esc(th.resp[nv(th)])}</dd></dl>` + F('dec', 'Decision', '<select id="dec" name="dec"><option value="ok">Accept and send for RRB and IEC approval</option><option value="no">Return to the student</option></select>') + F('msg', 'Message to the student', '<textarea id="msg" name="msg"></textarea>', 'Needed when you return it.'), 'fin', en, 'Save decision'); },
  rrb(en) { approval(en, 'RRB'); },
  iec(en) { approval(en, 'IEC'); }
};
/* Which stage each form belongs to: the protocol may have moved on in another tab */
const OK = {
  assign: th => th.step === 1 && th.ss === 'review' || th.step === 2 && th.ss === 'review' && !revs(th).length, sched: th => th.step === 2 && th.ss === 'wait' || th.step === 3 && !th.pres.d,
  fix: th => th.step === 2 && th.ss === 'wait', out: th => th.step === 3 && !!th.pres.d, fin: th => th.step === 4 && th.ss === 'review', rrb: th => th.step === 5, iec: th => th.step === 6, review: th => mineNow(th)
};
const FORM = {
  assign(f, th) {
    const n = new FormData(f).getAll('rev'); if (fail(f, n.length ? {} : { rev: 'Choose at least one reviewer' })) return;
    const com = Object.keys(S.m.com).find(c => S.m.com[c].includes(n[0])) || '';
    Object.assign(th, { rv: { n: [...(th.rv ? th.rv.n : []), ...n.filter(x => !(th.rv && th.rv.n.includes(x)))], by: me().name, d: stamp(), seen: {} }, committee: com, step: 2, ss: 'review', assigned: day(0), upd: day(0) }); th.dec[nv(th)] = {};
    n.forEach(r => mail(r, `Protocol ${th.id} is assigned to you for review`, `The protocol "${th.title}" is in your pending reviews. Please sign in, read it and fill in the checklist. If you have a conflict of interest, tell the Research section before you start.`, th.id));
    mail(th.name, `Update on thesis ${th.id}`, 'Your protocol is now with the reviewers.', th.id); log(`${pl(n.length, 'reviewer')} assigned`, th.id); done(`Assigned to ${pl(n.length, 'reviewer')}`);
  },
  sched(f, th, v) {
    if (fail(f, { ...(!v.date || until(v.date) < 0 ? { date: 'Choose today or a later date' } : {}), ...(v.time ? {} : { time: 'Enter the time' }), ...(v.venue ? {} : { venue: 'Enter the venue' }) })) return;
    Object.assign(th, { step: 3, ss: 'review', upd: day(0), pres: { ...(th.pres || {}), d: v.date, time: v.time, venue: v.venue, out: '' } });
    [th.name, th.guide, ...revs(th)].forEach(n => mail(n, 'Presentation on ' + fmt(v.date), `The presentation of protocol ${th.id} is on ${fmt(v.date)}, ${v.time} in ${v.venue}.`, th.id)); log('Presentation scheduled for ' + fmt(v.date), th.id); done('Presentation scheduled');
  },
  fix(f, th) {
    Object.assign(th, { ss: 'revise', upd: day(0) }); mail(th.name, 'Reviewer comments on your protocol', `The reviewers have read version ${nv(th)} of your protocol ${th.id}. Please read their comments on the portal and upload a corrected version.`, th.id);
    log(`Changes asked for on version ${nv(th)}`, th.id); done('Sent to the student for changes');
  },
  out(f, th, v) {
    if (fail(f, !v.res ? { res: 'Choose an outcome' } : v.res !== 'Approved' && !v.fc ? { fc: 'Write the comments for the student' } : {})) return;
    Object.assign(th.pres, { out: v.res, fc: v.fc, od: day(0) }); th.upd = day(0);
    if (v.res === 'Approved') Object.assign(th, { step: 5, ss: 'wait', finSkip: true }); else if (v.res === 'Present again') { th.ss = 'wait'; th.pres.d = ''; } else Object.assign(th, { step: 4, ss: 'open', finDue: day(+S.cfg.fin) });
    [th.name, th.guide].forEach(n => mail(n, 'Presentation outcome: ' + v.res, `Outcome of the presentation of ${th.id}: ${v.res}.${v.fc ? '\nFinal comments: ' + v.fc : ''}`, th.id)); log('Presentation outcome recorded: ' + v.res, th.id); done('Outcome saved');
  },
  fin(f, th, v) {
    const yes = v.dec === 'ok'; if (fail(f, !yes && !v.msg ? { msg: 'Tell the student what to change' } : {})) return; th.upd = day(0);
    if (yes) Object.assign(th, { step: 5, ss: 'wait' }); else Object.assign(th, { ss: 'revise', finNote: v.msg });
    mail(th.name, `Update on thesis ${th.id}`, yes ? 'Your final protocol was accepted and sent for RRB and IEC approval.' : 'Your final protocol was returned: ' + v.msg, th.id); log(yes ? 'Final protocol accepted, sent for RRB and IEC approval' : 'Final protocol returned with a comment', th.id); done(yes ? 'Final protocol accepted' : 'Returned to the student');
  },
  rrb(f, th, v) { saveApproval(f, th, v, 'RRB', t => { t.step = 6; t.ss = 'wait'; }); },
  iec(f, th, v) { saveApproval(f, th, v, 'IEC', t => { t.step = 7; t.ss = 'open'; t.reps = Array.from({ length: +S.cfg.reps || 4 }, (_, i) => { const x = loc(v.on); x.setDate(x.getDate() + 180 * (i + 1)); return { n: i + 1, due: iso(x), s: 'draft', t: '', note: '', d: '' }; }); }); },
  review(f, th, v) {
    const Q = [...f.querySelectorAll('legend')].map(l => l.textContent.replace(/^\d+\. /, '')), e = {}, r = me().name, n = nv(th), d = stamp();
    Q.forEach((_, i) => { if (!v['a' + i]) e['a' + i] = 'Choose Yes or No'; else if (v['a' + i] === 'n' && !v['c' + i]) e['c' + i] = 'Write a comment for this No'; });
    if (!v.fr) e.fr = 'Write your final remark'; if (fail(f, e)) return;
    const a = Q.map((_, i) => v['a' + i] === 'y'), c = Q.map((_, i) => a[i] ? '' : v['c' + i]);
    (th.revs ||= []).push({ r, v: n, d, q: Q, a, c, fr: v.fr }); th.chk[r] = { v: n, a, d };
    Q.forEach((t, i) => { if (!a[i]) th.com.push({ r, v: n, sec: 'Checklist', t: `${t}: ${c[i]}`, d }); }); th.com.push({ r, v: n, sec: 'Final remark', t: v.fr, d });
    (th.dec[n] ||= {})[r] = a.every(Boolean) ? 'ok' : 'revise'; th.upd = day(0); log(`Checklist submitted for version ${n}`, th.id);
    const all = !left(th).length, to = th.a2 ? th.a2.to : (S.acc.find(x => x.role === 'research') || {}).name;
    if (all) th.ss = 'wait';
    mail(to, all ? `All reviews of ${th.id} are in` : `Review received for ${th.id}`, `${r} submitted the checklist for "${th.title}", version ${n}.${all ? ' All reviews are in: please schedule the presentation or ask the student for changes.' : ''}`, th.id);
    save(); location.hash = 'reviewed'; toast('Checklist submitted');
  }
};

/* ---------- Events ---------- */
const um = on => { $('umm').hidden = !on; $('umb').setAttribute('aria-expanded', on); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (b) return ACT[b.dataset.act](b.dataset.en);
  if (!e.target.closest('#menu') && (!e.target.closest('#side') || e.target.closest('#side a')) && $('side').classList.contains('on')) { $('side').classList.remove('on'); menuState(); }
  if (!e.target.closest('#umb')) um(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('side').classList.remove('on'); menuState(); um(false); } });
document.addEventListener('submit', e => {
  const f = e.target, k = f.dataset.form; if (!k) return; e.preventDefault();
  const th = get(f.dataset.en); if (!th || !OK[k](th)) { $('dlg').close(); draw(); return toast('This protocol has already moved on'); }
  FORM[k](f, th, Object.fromEntries([...new FormData(f)].map(([a, b]) => [a, String(b).trim()])));
});
document.addEventListener('change', e => {
  const m = /^a(\d+)$/.exec(e.target.name || ''); if (!m) return;
  const f = e.target.form, no = e.target.value === 'n'; $('cw' + m[1]).hidden = !no; if (no) $('c' + m[1]).focus();
  $('ans').textContent = `${f.querySelectorAll('input[type=radio]:checked').length} of ${f.querySelectorAll('fieldset').length} answered`;
});
$('umb').onclick = () => um($('umm').hidden);
$('menu').onclick = () => {
  if (wide.matches) localStorage.setItem(MINI, $('app').classList.contains('mini') ? 'full' : 'mini');
  else { $('side').classList.add('on'); $('side').querySelector('a').focus(); }
  $('app').classList.add('anim'); menuState();
};
wide.onchange = () => { $('side').classList.remove('on'); menuState(); };
$('out').onclick = () => { log('Signed out'); save(); localStorage.removeItem(SES); location.href = LOGIN; };
addEventListener('hashchange', () => { q = ''; $('dlg').close(); draw(); scrollTo(0, 0); $('main').focus({ preventScroll: true }); });
addEventListener('storage', e => {
  if (e.key !== KEY && e.key !== SES) return; const o = read(); if (o) S = o;
  if (!me()) return location.replace(LOGIN);
  // Keep a checklist that is being filled in; its submit checks the record again
  const f = document.querySelector('form[data-form=review]'); if (f && f.querySelector('input:checked')) return drawSide();
  draw();
});
draw();
})();
