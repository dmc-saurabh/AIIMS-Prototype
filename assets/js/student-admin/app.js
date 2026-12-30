/* Student admin pages. Every page is its own HTML file; body[data-page] says which one.
   Records are shared with the student portal and the staff console (same localStorage key). */
(() => {
'use strict';
const KEY = 'thesis-proto-3', SES = 'thesis-admin-session', LOGIN = '../student/index.html';
const $ = i => document.getElementById(i), PAGE = document.body.dataset.page;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const loc = s => { const [a, b, c] = s.slice(0, 10).split('-').map(Number); return new Date(a, b - 1, c); };
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const dOf = s => s ? (s.length > 10 ? iso(new Date(s)) : s) : '';
const fmt = s => s ? loc(dOf(s)).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
const until = s => Math.round((loc(dOf(s)) - loc(day(0))) / 864e5);
const stamp = () => new Date().toISOString();
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const mailOk = m => /^\S+@\S+\.\S+$/.test(m);

/* ---------- State ---------- */
let S;
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && o.v === 2 && o.th ? studentAdminSetup(o) : null; } catch { return null; } };
const save = () => { mailOut(KEY, S); localStorage.setItem(KEY, JSON.stringify(S)); };
S = read();
const me = () => S && S.acc.find(a => a.role === 'admin' && a.mail === localStorage.getItem(SES));
if (!me()) { location.replace(LOGIN); return; }
save();

const log = (act, rec) => S.audit.unshift({ d: stamp(), who: me().name, role: 'Administrator', act, rec: rec || '—' });
const mail = (to, subj, body, rec) => S.mail.unshift({ to, subj, body: `Dear ${to},\n\n${body}\n\nAcademic section`, d: stamp(), rec: rec || '', r: 0 });
let tt; const toast = t => { $('toast').textContent = t; clearTimeout(tt); tt = setTimeout(() => $('toast').textContent = '', 4500); };
const done = t => { save(); $('dlg').close(); draw(); toast(t); };

/* ---------- One row per student on the Dean's list ---------- */
const rowOf = d => {
  const th = S.th.find(t => t.en === d.en && !t.deleted), nv = th ? th.docs.protocol.length : 0;
  return { d, th, nv, rec: th ? th.id : d.en, reg: !!th && !registrationDue(d, th), sub: nv > 0, ret: !!th && th.ss === 'revise', ext: d.ext && d.ext.st === 'pending' && !nv };
};
const all = () => S.dean.map(rowOf).sort((a, b) => a.d.en < b.d.en ? 1 : -1);
const get = en => rowOf(S.dean.find(d => d.en === en));
const LISTS = {
  all: ['All students', 'all-students.html', () => true],
  reg: ['Registration complete', 'registration-complete.html', r => r.reg],
  sub: ['Protocols submitted', 'protocols-submitted.html', r => r.sub],
  pend: ['Protocols pending', 'protocols-pending.html', r => !r.sub],
  ret: ['Returned for correction', 'returned-for-correction.html', r => r.ret],
  ext: ['Extension requests', 'extension-requests.html', r => r.ext]
};
const invited = d => d.inv && d.inv.st === 'sent' && until(d.inv.exp) >= 0;

/* ---------- Pieces ---------- */
const chip = (t, c = '') => `<span class="chip ${c}">${esc(t)}</span>`;
const btn = (t, act, en, c = 'alt sm') => `<button type="button" class="btn ${c}" data-act="${act}" data-en="${esc(en)}">${esc(t)}</button>`;
const svg = (p, n = 20) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
const IC = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z', all: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.500-6s6.500 2.400 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2.200.8 3.500 2.800 3.500 5.500',
  reg: 'M10 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.600 3-6 7-6 1.300 0 2.500.3 3.500.7M15 18.500l2 2 4-4.500', sub: 'M13 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8zM13 3v5h5M9.500 14.500l2 2 3.500-4',
  pend: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.500V12l3 2', ret: 'M9 14l-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3', ext: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4M12 13v4M10 15h4',
  add: 'M10 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.600 3-6 7-6 1.500 0 2.800.3 4 .9M18 15v6M15 18h6', bulk: 'M12 16V4M7.500 8.500L12 4l4.500 4.500M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  mail: 'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM3.5 7.5l8.500 6 8.500-6',
  note: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', file: 'M13 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8zM13 3v5h5'
};
const ini = n => esc(n.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, '').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase());
const person = (r, sub) => `<div class="who"><span class="av" aria-hidden="true">${ini(r.d.name)}</span><div>${link(r)}<br><span class="mut sm">${sub}</span></div></div>`;
const link = r => `<a href="student.html?en=${encodeURIComponent(r.d.en)}">${esc(r.d.name)}</a>`;
const regChip = r => r.reg ? chip('Complete', 'ok') : r.th ? chip('Incomplete', 'hot') : invited(r.d) ? chip('Invited') : chip('Not registered');
const subChip = r => r.ret ? chip('Returned', 'hot') : r.sub ? chip('Submitted', 'ok') : until(r.d.subDue) < 0 ? chip('Overdue', 'hot') : chip('Pending');
const wait = t => `<span class="mut">${esc(t)}</span>`;
/* The next step for the admin; empty when the protocol is through */
function action(r) {
  const { d, th } = r, en = d.en;
  if (r.ext) return btn('Review extension', 'ext', en, 'sm');
  if (!r.reg && th) return btn('Send reminder', 'remind', en);
  if (!r.reg) return btn(d.inv ? 'Resend invitation' : 'Send invitation', 'invite', en);
  if (!r.sub) return btn('Send reminder', 'remind', en);
  if (th.step === 1 && th.ss === 'review') return (th.res ? btn('Assign committee', 'assign', en, 'sm') : btn('Send to Research', 'research', en, 'sm')) + btn('Return', 'ret', en);
  if (r.ret) return wait('With student');
  if (th.step === 2 && th.ss === 'review') return wait('With Committee ' + th.committee);
  if (th.step === 2 || th.step === 3 && !th.pres.d) return btn('Schedule presentation', 'sched', en, 'sm');
  if (th.step === 3) return btn('Record outcome', 'out', en, 'sm');
  if (th.step === 4) return th.ss === 'review' ? btn('Check final protocol', 'fin', en, 'sm') : wait('With student');
  if (th.step === 5) return btn('Record RRB approval', 'rrb', en, 'sm');
  if (th.step === 6) return btn('Record IEC approval', 'iec', en, 'sm');
  return '';
}
/* Needs a decision from the admin */
const waiting = r => r.ext || r.sub && action(r).includes('<button');
const stageNo = th => Math.min(protocolStage(th).at, 12);
const stageOf = th => PROTOCOL_STAGES[protocolStage(th).at - 1] || 'IEC approved';
function remark(r) {
  const { d, th } = r;
  if (r.ext) return `Asked for time until <span class="num">${fmt(d.ext.to)}</span>`;
  if (r.ret) return th.step === 1 ? esc(th.retNote) : th.step === 2 ? 'Committee asked for changes' : esc(th.finNote || 'Revised protocol returned');
  if (!r.sub && until(d.subDue) < 0) return `<span class="bad">Deadline passed ${pl(-until(d.subDue), 'day')} ago</span>`;
  if (r.sub) return stageOf(th);
  if (d.ext) return d.ext.st === 'ok' ? 'Extension approved' : 'Extension declined';
  return '—';
}
const notes = r => { const n = (r.d.notes || []).length; return `<button type="button" class="cm${n ? ' has' : ''}" data-act="note" data-en="${esc(r.d.en)}" aria-label="${n ? pl(n, 'comment') : 'Add a comment'} for ${esc(r.d.name)}">${svg(IC.note, 18)}${n || ''}</button>`; };
const bin = r => `<button type="button" class="del" data-act="del" data-en="${esc(r.d.en)}" aria-label="Delete ${esc(r.d.name)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>`;
const COLS = [
  ['Student', r => person(r, `<span class="num">${esc(r.d.en)}</span>`)], ['Registration', regChip],
  ['Submission deadline', r => `<span class="num">${fmt(r.d.subDue)}</span>`], ['Protocol', subChip], ['Stage or remark', remark],
  ['Action', r => `<div class="acts">${action(r) || wait('—')}</div>`], ['Comments', notes], ['Delete', bin]];
const EXT = [
  COLS[0], ['Current deadline', COLS[2][1]], ['New date asked for', r => `<span class="num">${fmt(r.d.ext.to)}</span>`], ['Reason', r => esc(r.d.ext.why)],
  ['Asked on', r => `<span class="num">${fmt(r.d.ext.d)}</span>`], ['Action', r => btn('Review extension', 'ext', r.d.en, 'sm')]];
const table = (cols, L, empty) => `<div class="tw"><table><thead><tr>${cols.map(c => `<th scope="col">${c[0] === 'Delete' ? '<span class="vh">Delete</span>' : c[0]}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr>${cols.map(c => `<td data-l="${c[0]}"><div>${c[1](r)}</div></td>`).join('')}</tr>`).join('') || `<tr><td class="empty" colspan="${cols.length}">${esc(empty)}</td></tr>`}</tbody></table></div>`;

/* ---------- Pages ---------- */
const SIZE = 25; let shown = SIZE;
const EMPTY = { ext: 'No extension requests are waiting.', ret: 'No protocol is with a student for correction.' };
function listPage() {
  const q = $('q').value.trim().toLowerCase(), dep = $('dep').value, stage = PAGE === 'sub' ? +$('stage').value : 0, base = all().filter(LISTS[PAGE][2]);
  const L = base.filter(r => (!stage || stageNo(r.th) === stage) && (!dep || r.d.dept === dep) && (!q || [r.d.en, r.d.name, r.d.email, r.th && r.th.title].join(' ').toLowerCase().includes(q)));
  $('cnt').textContent = L.length === base.length ? pl(L.length, 'student') : `${L.length} of ${pl(base.length, 'student')}`;
  $('list').innerHTML = table(PAGE === 'ext' ? EXT : COLS, L.slice(0, shown), base.length ? 'No student matches these filters.' : EMPTY[PAGE] || 'No students here yet.')
    + (L.length > shown ? `<p style="margin-top:14px"><button type="button" class="btn alt" data-act="more">Show ${Math.min(SIZE, L.length - shown)} more</button></p>` : '');
}
const PAGES = {
  home() {
    const L = all();
    $('tiles').innerHTML = Object.entries(LISTS).map(([k, [n, h, f]]) => { const c = L.filter(f).length; return `<a class="tile${c && (k === 'ret' || k === 'ext') ? ' act' : ''}" href="${h}"><b>${c}</b><i>${svg(IC[k])}</i><span>${n}</span></a>`; }).join('');
    const due = L.filter(waiting);
    $('lead').textContent = due.length ? `${pl(due.length, 'student')} ${due.length === 1 ? 'is' : 'are'} waiting for your decision` : 'Nothing is waiting for your decision';
    $('more').hidden = due.length <= 6; $('more').textContent = `See all ${due.length}`; $('more').href = 'all-students.html';
    $('todo').innerHTML = due.slice(0, 6).map(r => `<li>${person(r, r.ext ? 'Asked for more time' : stageOf(r.th))}<div class="acts">${action(r)}</div></li>`).join('') || '<li class="mut">Nothing is waiting for you.</li>';
    $('soon').innerHTML = L.filter(r => !r.sub).sort((a, b) => a.d.subDue < b.d.subDue ? -1 : 1).slice(0, 6).map(r => { const n = until(r.d.subDue); return `<li>${person(r, esc(r.d.dept))}<span class="left">${fmt(r.d.subDue)}<br><span class="${n < 0 ? 'bad' : 'mut'}">${n < 0 ? pl(-n, 'day') + ' overdue' : pl(n, 'day') + ' left'}</span></span></li>`; }).join('') || '<li class="mut">Every student has submitted a protocol.</li>';
  },
  add() { },
  mail() { const c = mailSetup.conf(); $('mst').innerHTML = c ? chip('On in this browser', 'ok') : mailSetup.local ? chip('Local mail server', 'ok') : chip('Off', 'hot'); $('moff').hidden = !c; },
  bulk() { },
  student() {
    const d = S.dean.find(x => x.en === new URLSearchParams(location.search).get('en'));
    if (!d) { $('name').textContent = 'Student not found'; $('meta').textContent = 'The record may have been deleted.'; $('body').innerHTML = '<p><a href="all-students.html">Back to all students</a></p>'; return; }
    const r = rowOf(d), th = r.th, row = (l, v) => `<dt>${l}</dt><dd>${v || '<span class="mut">Not added</span>'}</dd>`;
    document.title = d.name + ' · Student admin'; $('name').textContent = d.name; $('meta').textContent = `${d.en} · ${d.course}`;
    const docs = th ? [...th.docs.protocol.map(x => ['Protocol', x]), ...th.docs.ppt.map(x => ['Presentation', x])].sort((a, b) => a[1].d < b[1].d ? 1 : -1) : [];
    const acts = S.audit.filter(a => a.rec === r.rec || a.rec === d.en).slice(0, 8);
    const g = th && th.regn, pic = regFiles.get(d.en);
    const regn = g ? `<section class="sec"><h2>Registration details</h2>${pic.photo ? `<img src="${esc(pic.photo.url)}" alt="Passport photo of ${esc(d.name)}" style="height:120px;max-width:100%;object-fit:contain;justify-self:start;border-radius:6px">` : ''}<dl>${row('Completed on', fmt(g.d))}${row('Course', esc(d.course))}${row('Guide', esc(g.guide))}${row('Guide email', esc(g.guideMail))}${row('Co-guides', g.co.map(c => `${esc(c.n)}, ${esc(c.d)}`).join('<br>'))}${row('Aadhaar card', pic.aadhaar ? btn('View photo', 'aadhaar', d.en) : '')}</dl></section>` : '';
    $('body').innerHTML = `<div class="two"><div class="stk">
      <section class="sec"><div class="hd"><h2>Protocol</h2>${r.sub && !r.ret ? chip(stageOf(th), 'ok') : subChip(r)}</div>${action(r) || !r.sub ? `<div class="acts">${action(r)}${r.sub ? '' : btn('Change deadline', 'due', d.en)}</div>` : ''}${r.ret ? `<p class="note hot">${remark(r)}</p>` : ''}
      <dl>${row('Deadline', fmt(d.subDue))}${row('Title', esc(th && th.title))}${row('Description', esc(th && th.desc))}${row('Guide', esc(th && th.guide))}${row('Committee', th && th.committee ? 'Committee ' + esc(th.committee) : '')}</dl></section>
      <section class="sec"><h2>Uploaded files</h2><ul class="rows">${docs.map(([k, x]) => `<li class="fl"><i>${svg(IC.file)}</i><div><b>${k}, version ${x.v}</b><br><span class="mut sm">${esc(x.n)} · ${esc(x.s)} · ${fmt(x.d)}</span></div></li>`).join('') || '<li class="mut">No files yet</li>'}</ul></section></div>
      <div class="stk"><section class="sec"><h2>Student</h2><dl>${row('Registration', regChip(r))}${row('Enrolment number', esc(d.en))}${row('Email', esc((S.acc.find(a => a.en === d.en) || d).mail || d.email))}${row('Mobile', esc(d.phone))}${row('Department', esc(d.dept))}${row('Batch', esc(d.batch))}${row('Thesis ID', esc(th && th.id))}</dl></section>
      ${regn}<section class="sec"><h2>Comments</h2>${noteList(d)}<div>${btn('Add comment', 'note', d.en)}</div></section>
      <section class="sec"><h2>Activity</h2><ul class="tl">${acts.map(a => `<li><div>${esc(a.act)}<br><span class="mut sm">${fmt(a.d)} · ${esc(a.who)}</span></div></li>`).join('') || '<li class="mut">No activity yet</li>'}</ul></section></div></div>`;
  }
};
const noteList = d => `<ul class="rows">${(d.notes || []).map(n => `<li><div>${esc(n.t)}<br><span class="mut sm">${fmt(n.d)} · ${esc(n.by)}${n.sent ? ' · emailed to the student' : ''}</span></div></li>`).join('') || '<li class="mut">No comments yet</li>'}</ul>`;

/* ---------- Shell ---------- */
const NAV = [['home', 'Overview', 'index.html'], ...Object.entries(LISTS).map(([k, v]) => [k, v[0], v[1]]), 'Add students', ['add', 'Add student', 'add-student.html'], ['bulk', 'Bulk upload', 'bulk-upload.html'], 'Settings', ['mail', 'Email setup', 'email-setup.html']];
/* Side menu: icons only or full. The choice is kept for every page; small screens use the drawer instead. */
const MINI = 'student-admin-menu', wide = matchMedia('(min-width:1101px)');
function menuState() {
  const mini = wide.matches && localStorage.getItem(MINI) === 'mini', open = wide.matches ? !mini : $('side').classList.contains('on');
  $('app').classList.toggle('mini', mini);
  $('side').querySelectorAll('a').forEach(a => { mini ? a.title = a.querySelector('span').textContent : a.removeAttribute('title'); });
  $('menu').setAttribute('aria-expanded', open); $('menu').setAttribute('aria-label', open ? 'Collapse menu' : 'Expand menu');
}
function draw() {
  const L = all();
  $('side').innerHTML = '<img src="../assets/img/dynamic-mavens-white.png" alt="Dynamic Mavens Consultancy" width="1250" height="450">' + NAV.map(n => typeof n === 'string' ? `<h2>${n}</h2>` : `<a href="${n[2]}"${n[0] === PAGE ? ' aria-current="page"' : PAGE === 'student' && n[0] === 'all' ? ' aria-current="true"' : ''}>${svg(IC[n[0]])}<span>${n[1]}</span>${LISTS[n[0]] ? (c => `<b${c && (n[0] === 'ret' || n[0] === 'ext') ? ' class="act"' : ''}>${c}</b>`)(L.filter(LISTS[n[0]][2]).length) : ''}</a>`).join('');
  menuState();
  const w = L.filter(waiting).length;
  $('bell').innerHTML = svg('M5 17h14l-2-3V10a5 5 0 0 0-10 0v4zM10 20h4', 22) + (w ? `<b>${w}</b>` : ''); $('bell').setAttribute('aria-label', `${pl(w, 'student')} waiting for your decision`);
  $('av').innerHTML = ini(me().name);
  $('who').innerHTML = `<b>${esc(me().name)}</b><br><span class="mut">Administrator</span>`;
  LISTS[PAGE] ? listPage() : PAGES[PAGE]();
}
document.body.insertAdjacentHTML('afterbegin', `<div id="app"><nav id="side" aria-label="Main"></nav><div id="col"><header id="top"><button class="ib" id="menu" aria-label="Expand menu" aria-controls="side"><svg width="20" height="16" stroke="currentColor" stroke-width="2.5"><path d="M0 2h20M0 8h20M0 14h20"/></svg></button><a class="ib" id="bell" href="index.html#todo"></a>${LISTS[PAGE] ? '' : `<form id="find" role="search" action="all-students.html">${svg('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', 18)}<input name="q" type="search" placeholder="Find a student" aria-label="Find a student"></form>`}<div class="um"><button class="ib" id="umb" aria-expanded="false" aria-controls="umm"><span class="av" id="av" aria-hidden="true"></span><span id="who"></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button><div id="umm" hidden><button type="button" id="out">Sign out</button></div></div></header></div></div><dialog id="dlg"></dialog><div id="toast" role="status"></div>`);
$('col').append(document.querySelector('main'));

/* ---------- Dialogs and actions ---------- */
const F = (id, l, inner, hint = '') => `<div class="f" data-f="${id}"><label for="${id}">${l}</label>${inner}${hint ? `<span class="mut sm">${hint}</span>` : ''}</div>`;
const dlg = (title, sub, body, form, en, ok, cls = '') => {
  $('dlg').innerHTML = `<form data-form="${form}" data-en="${esc(en)}" novalidate><div><h2>${esc(title)}</h2>${sub ? `<p class="mut sm">${esc(sub)}</p>` : ''}</div>${body}<div class="acts"><button class="btn ${cls}">${esc(ok)}</button><button type="button" class="btn alt" data-act="close">Cancel</button></div></form>`;
  $('dlg').showModal();
};
const info = (title, body) => { $('dlg').innerHTML = `<div class="stk"><h2>${esc(title)}</h2>${body}<div class="acts"><button type="button" class="btn" data-act="close">Done</button></div></div>`; if (!$('dlg').open) $('dlg').showModal(); };
/* Show field errors; true when there is any */
const fail = (f, e) => {
  f.querySelectorAll('.err').forEach(x => x.remove()); f.querySelectorAll('[aria-invalid]').forEach(x => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
  Object.entries(e).forEach(([k, t]) => { const i = f.elements[k]; i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'er-' + k); i.closest('.f').insertAdjacentHTML('beforeend', `<span class="err" id="er-${k}">${esc(t)}</span>`); });
  const k = Object.keys(e)[0]; if (k) f.elements[k].focus(); return !!k;
};
const mailTaken = (m, en) => S.dean.some(x => x.email === m && x.en !== en) || S.acc.some(a => a.mail === m && a.en !== en) || (S.staff || []).some(s => s.email === m);
function sendInvite(d) {
  const pw = 'Welcome@' + (1000 + Math.floor(Math.random() * 9000)), exp = day(14), again = !!d.inv;
  d.inv = { st: 'sent', pw, d: stamp(), exp, by: me().name, n: ((d.inv && d.inv.n) || 0) + 1 };
  mail(d.name, 'Activate your student thesis portal account', `You have been enrolled for ${d.course} (${d.en}).\n\nSign in to the student thesis portal: ${new URL(LOGIN, location.href).href}\nEmail: ${d.email}\nTemporary password: ${pw}\n\nAfter you sign in, complete your registration. Keep a passport photo, a photo of your Aadhaar card, and your guide's name and email ready.\n\nThe invitation is valid until ${fmt(exp)}. Submit your thesis protocol by ${fmt(d.subDue)}.`, d.en);
  log(`Invitation ${again ? 'resent' : 'sent'} to ${d.name}`, d.en);
}
const mailOn = () => mailSetup.local || !!mailSetup.conf();
const mailOff = '<p class="note hot"><span>Emails are off in this browser, so the student did not get this by email. <a href="email-setup.html">Open Email setup</a></span></p>';
const invited1 = d => info('Invitation ready', `<p>${esc(d.name)} can now sign in on the student login page.</p><dl><dt>Email</dt><dd>${esc(d.email)}</dd><dt>Temporary password</dt><dd><b>${esc(d.inv.pw)}</b></dd><dt>Valid until</dt><dd>${fmt(d.inv.exp)}</dd></dl>${mailOn() ? `<p class="mut sm">These details are also emailed to ${esc(d.email)}.</p>` : mailOff}`);

const approval = (en, k) => dlg(`Record ${k} approval`, get(en).d.name, F('no', 'Approval number', `<input id="no" name="no" autocomplete="off" value="${k}/${new Date().getFullYear()}/${esc(en.slice(-3))}">`) + F('on', 'Approved on', `<input id="on" name="on" type="date" value="${day(0)}">`), k.toLowerCase(), en, 'Save approval');
const saveApproval = (f, en, v, k, next) => {
  if (fail(f, { ...(v.no ? {} : { no: 'Enter the approval number' }), ...(!v.on || until(v.on) > 0 ? { on: 'Choose today or an earlier date' } : {}) })) return;
  const { th, d } = get(en); th[k.toLowerCase()] = { no: v.no, d: v.on }; th.upd = day(0); next(th);
  [d.name, th.guide].forEach(n => mail(n, `${k} approval recorded for ${th.id}`, `${k} approval has been recorded for ${th.id}. Reference ${v.no}, dated ${fmt(v.on)}.`, th.id)); log(`${k} approval recorded: ${v.no}`, th.id); done(k + ' approval recorded');
};
const ACT = {
  close() { $('dlg').close(); },
  mailoff() { mailSetup.save(null); draw(); toast('Emails turned off in this browser'); },
  more() { shown += SIZE; listPage(); },
  invite(en) { const { d } = get(en); dlg(d.inv ? 'Resend invitation' : 'Send invitation', `${d.name} · ${en}`, F('email', 'Email', `<input id="email" name="email" type="email" autocomplete="off" value="${esc(d.email)}">`, 'The student signs in with this email.'), 'invite', en, d.inv ? 'Resend invitation' : 'Send invitation'); },
  aadhaar(en) { const { d, rec } = get(en), f = regFiles.get(en).aadhaar; if (!f) return; log(`Viewed Aadhaar photo of ${d.name}`, rec); save(); info('Aadhaar card photo', `<p class="mut sm">${esc(d.name)} · ${esc(en)}</p><img src="${esc(f.url)}" alt="Aadhaar card of ${esc(d.name)}" style="max-width:100%;max-height:60vh;object-fit:contain">`); },
  remind(en) {
    const { d, rec, th, reg } = get(en);
    if (th && !reg) { mail(d.name, 'Reminder: complete your registration', 'Your registration on the student thesis portal is not complete. Please sign in, add your passport photo, Aadhaar card photo and guide details, and save the page.', rec); log('Registration reminder sent', rec); return done(`Reminder sent to ${d.name}`); }
    mail(d.name, 'Reminder: submit your thesis protocol', `Your thesis protocol is due by ${fmt(d.subDue)}. Please submit it on the portal, or ask for more time if you need it.`, rec); log('Protocol reminder sent', rec); done(`Reminder sent to ${d.name}`);
  },
  research(en) { const { d, th } = get(en); th.res = day(0); th.upd = day(0); mail(d.name, `Update on thesis ${th.id}`, 'Your protocol was sent to the Research section. A review committee is assigned next.', th.id); log('Protocol sent to the Research section', th.id); done('Sent to Research'); },
  sched(en) { const { d } = get(en); dlg('Schedule presentation', d.name, F('date', 'Date', `<input id="date" name="date" type="date" value="${day(7)}">`) + F('time', 'Time', '<input id="time" name="time" type="time" value="10:00">') + F('venue', 'Venue', '<input id="venue" name="venue" value="Seminar room 2, Academic block">'), 'sched', en, 'Schedule'); },
  out(en) { const { d, th } = get(en); dlg('Presentation outcome', `${d.name} · ${fmt(th.pres.d)}`, F('res', 'Outcome', '<select id="res" name="res"><option value="">Select</option><option>Approved</option><option>Approved with revisions</option><option>Present again</option></select>') + F('fc', 'Final comments', '<textarea id="fc" name="fc"></textarea>', 'Needed unless the protocol is approved without changes.'), 'out', en, 'Save outcome'); },
  fin(en) { const { d, th, nv } = get(en); dlg('Check final protocol', `${d.name} · version ${nv}`, `<dl><dt>Comments given</dt><dd>${esc(th.pres.fc)}</dd><dt>Student’s changes</dt><dd>${esc(th.resp[nv])}</dd></dl>` + F('dec', 'Decision', '<select id="dec" name="dec"><option value="ok">Accept and send for RRB and IEC approval</option><option value="no">Return to the student</option></select>') + F('msg', 'Message to the student', '<textarea id="msg" name="msg"></textarea>', 'Needed when you return it.'), 'fin', en, 'Save decision'); },
  rrb(en) { approval(en, 'RRB'); },
  iec(en) { approval(en, 'IEC'); },
  assign(en) { const { d, th } = get(en); dlg('Assign committee', `${d.name} · ${th.title}`, F('com', 'Review committee', `<select id="com" name="com"><option value="">Select</option>${Object.entries(S.m.com).map(([c, m]) => `<option value="${esc(c)}">Committee ${esc(c)}: ${esc(m.join(', '))}</option>`).join('')}</select>`), 'assign', en, 'Assign committee'); },
  ret(en) { const { d } = get(en); dlg('Return for correction', d.name, F('why', 'What needs to be corrected?', '<textarea id="why" name="why"></textarea>', 'The student sees this and uploads a corrected version.'), 'ret', en, 'Return protocol'); },
  ext(en) { const { d } = get(en); dlg('Extension request', d.name, `<dl><dt>Current deadline</dt><dd>${fmt(d.subDue)}</dd><dt>Date asked for</dt><dd>${fmt(d.ext.to)}</dd><dt>Reason</dt><dd>${esc(d.ext.why)}</dd></dl>${F('dec', 'Decision', '<select id="dec" name="dec"><option value="ok">Approve</option><option value="no">Decline</option></select>')}${F('to', 'New deadline', `<input id="to" name="to" type="date" value="${esc(d.ext.to)}">`, 'Used only when you approve.')}${F('msg', 'Message to the student', '<textarea id="msg" name="msg"></textarea>', 'Needed when you decline.')}`, 'ext', en, 'Save decision'); },
  due(en) { const { d } = get(en); dlg('Change deadline', d.name, F('to', 'Submission deadline', `<input id="to" name="to" type="date" value="${esc(d.subDue)}">`), 'due', en, 'Save deadline'); },
  note(en) { const { d } = get(en); dlg('Comments', d.name, noteList(d) + F('t', 'New comment', '<textarea id="t" name="t"></textarea>') + '<label class="ck"><input type="checkbox" name="send"> <span>Also email this comment to the student</span></label>', 'note', en, 'Add comment'); },
  del(en) {
    const r = get(en); if (r.th && r.th.cert) return info('This student cannot be deleted', `<p>${esc(r.d.name)} has a completion certificate. Deleting the record would break its public verification.</p>`);
    dlg('Delete student?', `${r.d.name} · ${en}`, `<p>This removes the student from the list${r.th ? ', with their account, thesis record and uploaded files' : ''}. It cannot be undone.</p>`, 'del', en, 'Delete student', 'red');
  },
  sample() {
    const csv = [HEAD.map(h => h[0]), ['PG2026-0301', 'Dr. Asha Negi', 'asha.negi@student.example', '98370 10301', 'General Medicine', '2026 to 2029'], ['PG2026-0302', 'Dr. Rohit Bisht', 'rohit.bisht@student.example', '98370 10302', 'Paediatrics', '2026 to 2029']].map(r => r.join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })); a.download = 'student-upload-sample.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  imp() {
    const ok = checkRows(BULK).filter(r => !r.err), inv = $('binv').checked;
    ok.forEach(({ v }) => { const d = addStudent(v); if (inv) sendInvite(d); });
    log(`${pl(ok.length, 'student')} added by bulk upload`); save(); BULK = null; draw();
    $('prev').innerHTML = `<div class="note"><b>${pl(ok.length, 'student')} added${inv ? ' and invited' : ''}.</b><a href="all-students.html">Open all students</a></div>${inv && ok.length && !mailOn() ? mailOff.replace('the student did not get this by email', 'the students did not get their invitations') : ''}`;
  }
};
const course = n => S.m.depts.find(x => x.n === n).course;
const addStudent = v => { const d = { en: v.en, name: v.name, email: v.email, phone: v.phone, dept: v.dept, course: course(v.dept), batch: v.batch, subDue: v.due || S.sadm.due }; S.dean.push(d); return d; };
/* Rules shared by the form and the upload */
function rules(v) {
  const e = {};
  if (!/^PG\d{4}-\d{4}$/.test(v.en)) e.en = 'Use the format PG2026-0001'; else if (S.dean.some(d => d.en === v.en)) e.en = 'This enrolment number is already on the list';
  if (v.name.length < 3) e.name = 'Enter the full name';
  if (!mailOk(v.email)) e.email = 'Enter a valid email'; else if (mailTaken(v.email, v.en)) e.email = 'This email is already used';
  if (v.phone && !/^[+\d][\d\s-]{7,15}$/.test(v.phone)) e.phone = 'Enter a valid mobile number';
  if (!S.m.depts.some(d => d.n === v.dept)) e.dept = v.dept ? 'Department not found: ' + v.dept : 'Choose a department';
  if (!v.batch) e.batch = 'Enter the batch';
  return e;
}
const vals = f => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()]));
const FORM = {
  async mail(f, _, v) {
    if (fail(f, { ...(mailSetup.valid(v.url) ? {} : { url: 'Paste the web app URL. It starts with https://script.google.com and ends with /exec' }), ...(v.key ? {} : { key: 'Paste the key from the script log' }) })) return;
    const b = f.querySelector('.btn'), c = { url: v.url, key: v.key }; b.disabled = true; b.textContent = 'Sending a test…';
    try { await mailSetup.test(c); mailSetup.save(c); f.reset(); draw(); toast('Test email sent. Emails are now on in this browser.'); }
    catch (e) { fail(f, { [/key/i.test(e.message) ? 'key' : 'url']: 'Not saved: ' + e.message }); }
    b.disabled = false; b.textContent = 'Save and send a test';
  },
  invite(f, en, v) { const { d } = get(en), m = v.email.toLowerCase(); if (fail(f, !mailOk(m) ? { email: 'Enter a valid email' } : mailTaken(m, en) ? { email: 'This email is already used' } : {})) return; d.email = m; sendInvite(d); save(); draw(); invited1(d); },
  assign(f, en, v) {
    if (fail(f, v.com ? {} : { com: 'Choose a committee' })) return; const { th, nv, d } = get(en);
    Object.assign(th, { committee: v.com, step: 2, ss: 'review', assigned: day(0), upd: day(0) }); th.dec[nv] = {};
    S.m.com[v.com].forEach(n => mail(n, `New protocol for Committee ${v.com}`, `Protocol ${th.id} is ready for your review. Please declare any conflict of interest before you open it.`, th.id));
    mail(d.name, `Update on thesis ${th.id}`, `Your protocol is now with review Committee ${v.com}.`, th.id); log('Assigned to Committee ' + v.com, th.id); done(`Assigned to Committee ${v.com}`);
  },
  sched(f, en, v) {
    if (fail(f, { ...(!v.date || until(v.date) < 0 ? { date: 'Choose today or a later date' } : {}), ...(v.time ? {} : { time: 'Enter the time' }), ...(v.venue ? {} : { venue: 'Enter the venue' }) })) return;
    const { th, d } = get(en); Object.assign(th, { step: 3, ss: 'review', upd: day(0), pres: { ...(th.pres || {}), d: v.date, time: v.time, venue: v.venue, out: '' } });
    [d.name, th.guide].forEach(n => mail(n, 'Presentation on ' + fmt(v.date), `The presentation of protocol ${th.id} is on ${fmt(v.date)}, ${v.time} in ${v.venue}.`, th.id)); log('Presentation scheduled for ' + fmt(v.date), th.id); done('Presentation scheduled');
  },
  out(f, en, v) {
    if (fail(f, !v.res ? { res: 'Choose an outcome' } : v.res !== 'Approved' && !v.fc ? { fc: 'Write the comments for the student' } : {})) return;
    const { th, d } = get(en); Object.assign(th.pres, { out: v.res, fc: v.fc, od: day(0) }); th.upd = day(0);
    if (v.res === 'Approved') Object.assign(th, { step: 5, ss: 'wait', finSkip: true }); else if (v.res === 'Present again') { th.ss = 'wait'; th.pres.d = ''; } else Object.assign(th, { step: 4, ss: 'open', finDue: day(+S.cfg.fin) });
    [d.name, th.guide].forEach(n => mail(n, 'Presentation outcome: ' + v.res, `Outcome of the presentation of ${th.id}: ${v.res}.${v.fc ? '\nFinal comments: ' + v.fc : ''}`, th.id)); log('Presentation outcome recorded: ' + v.res, th.id); done('Outcome saved');
  },
  fin(f, en, v) {
    const yes = v.dec === 'ok'; if (fail(f, !yes && !v.msg ? { msg: 'Tell the student what to change' } : {})) return; const { th, d } = get(en); th.upd = day(0);
    if (yes) Object.assign(th, { step: 5, ss: 'wait' }); else Object.assign(th, { ss: 'revise', finNote: v.msg });
    mail(d.name, `Update on thesis ${th.id}`, yes ? 'Your final protocol was accepted and sent for RRB and IEC approval.' : 'Your final protocol was returned: ' + v.msg, th.id); log(yes ? 'Final protocol accepted, sent for RRB and IEC approval' : 'Final protocol returned with a comment', th.id); done(yes ? 'Final protocol accepted' : 'Returned to the student');
  },
  rrb(f, en, v) { saveApproval(f, en, v, 'RRB', th => { th.step = 6; th.ss = 'wait'; }); },
  iec(f, en, v) { saveApproval(f, en, v, 'IEC', th => { th.step = 7; th.ss = 'open'; th.reps = Array.from({ length: +S.cfg.reps || 4 }, (_, i) => { const x = loc(v.on); x.setDate(x.getDate() + 180 * (i + 1)); return { n: i + 1, due: iso(x), s: 'draft', t: '', note: '', d: '' }; }); }); },
  ret(f, en, v) { if (fail(f, v.why ? {} : { why: 'Write what needs to be corrected' })) return; const { th, d } = get(en); Object.assign(th, { ss: 'revise', retNote: v.why, upd: day(0) }); mail(d.name, 'Your protocol was returned for correction', `Please correct your protocol and submit it again.\n\n${v.why}`, th.id); log('Protocol returned for correction: ' + v.why, th.id); done('Protocol returned to the student'); },
  ext(f, en, v) {
    const { d, rec } = get(en), yes = v.dec === 'ok';
    if (fail(f, yes && (!v.to || v.to <= d.subDue || until(v.to) < 0) ? { to: 'Choose a future date after the current deadline' } : !yes && !v.msg ? { msg: 'Tell the student why' } : {})) return;
    if (yes) d.subDue = v.to; Object.assign(d.ext, { st: yes ? 'ok' : 'no', msg: v.msg, done: day(0) });
    mail(d.name, yes ? 'Your extension was approved' : 'Your extension was declined', `${yes ? 'Your new submission deadline is' : 'Your submission deadline stays'} ${fmt(d.subDue)}.${v.msg ? '\n\n' + v.msg : ''}`, rec); log(yes ? 'Extension approved, new deadline ' + fmt(d.subDue) : 'Extension declined', rec); done(yes ? 'Extension approved' : 'Extension declined');
  },
  due(f, en, v) { if (fail(f, !v.to || until(v.to) < 0 ? { to: 'Choose today or a later date' } : {})) return; const { d, rec } = get(en); d.subDue = v.to; mail(d.name, 'Your submission deadline has changed', `Please submit your thesis protocol by ${fmt(v.to)}.`, rec); log('Submission deadline changed to ' + fmt(v.to), rec); done('Deadline changed'); },
  note(f, en, v) { if (fail(f, v.t ? {} : { t: 'Write a comment' })) return; const { d, rec } = get(en); (d.notes ||= []).unshift({ t: v.t, by: me().name, d: stamp(), sent: !!v.send }); if (v.send) { mail(d.name, 'Comment from the Academic section', v.t, rec); log('Comment emailed to the student', rec); } else log('Comment added for ' + d.name, rec); done('Comment added'); },
  del(f, en) { const { d } = get(en); S.dean = S.dean.filter(x => x.en !== en); S.acc = S.acc.filter(a => a.en !== en); S.th = S.th.filter(t => t.en !== en); regFiles.del(en); log(`Student deleted: ${d.name} (${en})`); done(`${d.name} deleted`); },
  add(f, _, v) {
    v.en = v.en.toUpperCase(); v.email = v.email.toLowerCase(); const e = rules(v); if (!v.due || until(v.due) < 0) e.due = 'Choose today or a later date'; if (fail(f, e)) return;
    const d = addStudent(v); log(`Student added: ${d.name} (${d.en})`, d.en); if (v.inv) sendInvite(d); save(); f.reset(); fresh(); draw(); v.inv ? invited1(d) : toast(`${d.name} added`);
  }
};

/* ---------- Add student ---------- */
function fresh() {
  const y = new Date().getFullYear(), n = Math.max(0, ...S.dean.filter(d => d.en.startsWith('PG' + y)).map(d => +d.en.slice(-4) || 0)) + 1;
  $('en').value = `PG${y}-${String(n).padStart(4, '0')}`; $('batch').value = `${y} to ${y + 3}`; $('due').value = S.sadm.due;
}

/* ---------- Bulk upload ---------- */
const HEAD = [['Enrolment number', 'en', /enrol/], ['Name', 'name', /name/], ['Email', 'email', /mail/], ['Mobile', 'phone', /mobile|phone/], ['Department', 'dept', /dep/], ['Batch', 'batch', /batch/]];
let BULK = null;
function parseCsv(t) {
  const R = [[]]; let c = '', q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === ',') { R.at(-1).push(c); c = ''; } else if (x === '\n') { R.at(-1).push(c); c = ''; R.push([]); } else if (x !== '\r') c += x; }
  R.at(-1).push(c); return R;
}
function checkRows(R) {
  const seen = new Set();
  return R.map(v => { const e = Object.values(rules(v)); if (seen.has(v.en) || v.email && seen.has(v.email)) e.push('Repeated in this file'); seen.add(v.en); seen.add(v.email); return { v, err: e.join('. ') }; });
}
function loadRows(name, R) {
  R = R.filter(r => r.some(c => String(c ?? '').trim())); const h = (R.shift() || []).map(x => String(x ?? '').toLowerCase()), at = HEAD.map(([, , re]) => h.findIndex(x => re.test(x))), miss = HEAD.filter((x, i) => at[i] < 0 && x[1] !== 'phone');
  BULK = null;
  if (miss.length || !R.length) { $('prev').innerHTML = `<p class="note hot">${miss.length ? 'These columns are missing in the first row: ' + miss.map(m => m[0]).join(', ') + '.' : 'The file has no student rows.'}</p>`; return; }
  BULK = R.map(r => { const v = Object.fromEntries(HEAD.map(([, k], i) => [k, at[i] < 0 ? '' : String(r[at[i]] ?? '').trim()])); v.en = v.en.toUpperCase(); v.email = v.email.toLowerCase(); const D = S.m.depts.find(d => d.n.toLowerCase() === v.dept.toLowerCase()); if (D) v.dept = D.n; return v; });
  const C = checkRows(BULK), ok = C.filter(r => !r.err).length;
  $('prev').innerHTML = `<div><h2>${esc(name)}</h2><p>${pl(ok, 'student')} ready to add${ok < C.length ? `, ${pl(C.length - ok, 'row')} with a problem will be skipped` : ''}.</p></div>`
    + table([...HEAD.map(([l, k]) => [l, r => esc(r.v[k])]), ['Check', r => r.err ? `<span class="bad">${esc(r.err)}</span>` : chip('Ready', 'ok')]], C, '')
    + `<label class="ck"><input type="checkbox" id="binv" checked> <span>Send each student an invitation with a temporary password</span></label><button type="button" class="btn" data-act="imp" ${ok ? '' : 'disabled'}>Add ${pl(ok, 'student')}</button>`;
}
function takeFile(f) {
  if (!f) return; const bad = t => { BULK = null; $('prev').innerHTML = `<p class="note hot">${esc(t)}</p>`; };
  if (!/\.(csv|xlsx|xls)$/i.test(f.name)) return bad('Choose an Excel (.xlsx, .xls) or CSV file.');
  if (f.size > 5e6) return bad('The file is larger than 5 MB.');
  if (/\.csv$/i.test(f.name)) return f.text().then(t => loadRows(f.name, parseCsv(t.replace(/^\ufeff/, ''))));
  if (!window.XLSX) return bad('The Excel reader could not load. Save the file as CSV and try again.');
  f.arrayBuffer().then(b => { const w = XLSX.read(b, { type: 'array' }); loadRows(f.name, XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]], { header: 1, raw: false, defval: '' })); }).catch(() => bad('This file could not be read. Check that it is a normal Excel file.'));
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (b) return ACT[b.dataset.act](b.dataset.en);
  if (!e.target.closest('#menu') && !e.target.closest('#side') && $('side').classList.contains('on')) { $('side').classList.remove('on'); menuState(); }
  if (!e.target.closest('#umb')) um(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('side').classList.remove('on'); menuState(); um(false); } });
document.addEventListener('submit', e => { const f = e.target; if (!f.dataset.form) return; e.preventDefault(); FORM[f.dataset.form](f, f.dataset.en, vals(f)); });
const um = on => { $('umm').hidden = !on; $('umb').setAttribute('aria-expanded', on); };
$('umb').onclick = () => um($('umm').hidden);
$('menu').onclick = () => {
  if (wide.matches) localStorage.setItem(MINI, $('app').classList.contains('mini') ? 'full' : 'mini');
  else { $('side').classList.add('on'); $('side').querySelector('a').focus(); }
  $('app').classList.add('anim'); menuState();
};
wide.onchange = () => { $('side').classList.remove('on'); menuState(); };
$('out').onclick = () => { log('Signed out'); save(); localStorage.removeItem(SES); location.href = LOGIN; };
addEventListener('storage', e => {
  if (e.key !== KEY && e.key !== SES) return; const o = read(); if (o) S = o;
  if (!me()) return location.replace(LOGIN);
  if ($('dlg').open && $('dlg').querySelector('form')) { const en = $('dlg').querySelector('form').dataset.en; if (en && !S.dean.some(d => d.en === en)) $('dlg').close(); }
  draw();
});
if (LISTS[PAGE]) {
  $('dep').innerHTML = '<option value="">All departments</option>' + S.m.depts.map(d => `<option>${esc(d.n)}</option>`).join('');
  const P = new URLSearchParams(location.search); $('q').value = P.get('q') || '';
  if (PAGE === 'sub') { $('stage').innerHTML = '<option value="0">All stages</option>' + PROTOCOL_STAGES.map((t, i) => `<option value="${i + 1}">${t}</option>`).join(''); $('stage').value = +P.get('stage') || 0; $('stage').onchange = () => { shown = SIZE; listPage(); }; }
  $('q').oninput = $('dep').onchange = () => { shown = SIZE; listPage(); };
}
if (PAGE === 'add') { $('dept').innerHTML = '<option value="">Select</option>' + S.m.depts.map(d => `<option>${esc(d.n)}</option>`).join(''); fresh(); }
if (PAGE === 'bulk') {
  $('dropic').innerHTML = svg(IC.bulk, 26);
  $('file').onchange = e => { takeFile(e.target.files[0]); e.target.value = ''; };
  const z = $('drop'); ['dragover', 'dragleave', 'drop'].forEach(t => z.addEventListener(t, e => { e.preventDefault(); z.classList.toggle('on', t === 'dragover'); if (t === 'drop') takeFile(e.dataTransfer.files[0]); }));
}
draw();
})();
