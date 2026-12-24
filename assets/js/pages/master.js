/* Master data and configuration lists */
(function (A) {
  'use strict';
  const { esc, fmt } = A;
  const E = () => A.can('master.edit');
  const TABS = [['depts', 'Departments'], ['faculty', 'Faculty and guides'], ['committees', 'Committees'], ['checklist', 'Review checklist'], ['templates', 'Email templates'], ['dean', 'Dean’s list'], ['lists', 'Venues and sections']];

  A.EXPORTS.dean = () => ({ title: 'Dean’s list', file: 'deans-list', head: ['Enrolment number', 'Name', 'Department', 'Course', 'Batch', 'Status'], rows: A.S.dean.map(d => [d.en, d.name, d.dept, d.course, d.batch, deanStatus(d)[0]]) });
  A.EXPORTS.faculty = () => ({ title: 'Faculty', head: ['Name', 'Department', 'Email', 'Type', 'Active students', 'Status'], rows: A.S.m.guides.map(g => [g.n, g.dept, g.email, g.type, A.S.th.filter(t => t.guide === g.n && t.step < 10).length, g.active ? 'Active' : 'Inactive']) });
  const deanStatus = d => A.S.acc.some(a => a.en === d.en) ? ['Registered online', 'ok'] : A.S.th.some(t => t.en === d.en) ? ['Record on file', 'info'] : ['Not registered', 'plain'];

  A.pages.master = {
    title: 'Master data', group: 'Administration', perm: 'master.view', crumb: a => (TABS.find(t => t[0] === a[0]) || TABS[0])[1],
    render([tab = 'depts']) {
      let body = '', acts = '';
      if (tab === 'depts') {
        acts = E() ? A.btn('Add department', 'deptDlg', '', '', 'plus') : '';
        body = A.card('', A.table({ id: 'depts', rows: A.S.m.depts, foot: false, size: 100, cols: [{ l: 'Department', v: d => d.n, r: d => `<b class="b">${esc(d.n)}</b>` }, { l: 'Code', v: d => d.c, r: d => `<span class="mono">${esc(d.c)}</span>` }, { l: 'Course', r: d => esc(d.course) }, { l: 'Head of department', r: d => esc(d.hod) || '<span class="mut">—</span>' }, { l: 'Theses', v: d => A.S.th.filter(t => t.dept === d.n).length, r: d => A.S.th.filter(t => t.dept === d.n).length }, { l: 'Status', r: d => A.chip(d.active ? 'Active' : 'Inactive', d.active ? 'ok' : 'plain') }, { l: '', r: d => E() ? A.btn('Edit', 'deptDlg', d.c, 'ghost sm') : '' }] }), { p0: true });
      }
      if (tab === 'faculty') {
        const f = A.F.fac ||= {}, L = A.S.m.guides.filter(g => (!f.d || g.dept === f.d) && (!f.q || g.n.toLowerCase().includes(f.q.toLowerCase())));
        acts = A.exportBtns('faculty|reports.export') + (E() ? A.btn('Add faculty member', 'facDlg', '', '', 'plus') : '');
        body = `<section class="card"><div class="filters"><div class="f search">${A.ic('search')}<input data-f="fac.q" value="${esc(f.q || '')}" placeholder="Search by name"></div>${A.fld('Department', `<select data-f="fac.d">${A.opt(A.S.m.depts.map(d => d.n), f.d, 'All')}</select>`)}</div>${A.table({ id: 'fac', rows: L, cols: [{ l: 'Name', v: g => g.n, r: g => A.who(g.n, g.email) }, { l: 'Department', v: g => g.dept, r: g => esc(g.dept) }, { l: 'Can be', r: g => esc(g.type) }, { l: 'Students', v: g => A.S.th.filter(t => t.guide === g.n || t.coguide === g.n).length, r: g => { const a = A.S.th.filter(t => (t.guide === g.n || t.coguide === g.n) && t.step < 10).length; return `${a} active`; } }, { l: 'Login', r: g => A.S.staff.some(s => s.name === g.n) ? A.chip('Has account', 'ok') : A.chip('No account', 'plain') }, { l: 'Status', r: g => A.chip(g.active ? 'Active' : 'Inactive', g.active ? 'ok' : 'plain') }, { l: '', r: g => E() ? A.btn('Edit', 'facDlg', g.n, 'ghost sm') : '' }] })}</section>`;
      }
      if (tab === 'committees') {
        acts = E() ? A.btn('Add committee', 'comAdd', '', 'ghost', 'plus') : '';
        body = `<div class="g3">${Object.entries(A.S.m.com).map(([c, ms]) => { const i = A.S.comInfo[c] ||= { chair: ms[0] || '', focus: '' }; return A.card('Committee ' + c, `<div class="stack sm"><p class="sm mut">${esc(i.focus || 'No focus set')}</p><ul class="rows" style="margin:0 -18px;border-top:1px solid var(--line-2)">${ms.map(n => { const u = A.S.staff.find(s => s.name === n), busy = A.S.th.some(t => t.committee === c && t.step === 2 && t.ss === 'review' && !t.dec[A.nv(t)]?.[n] && !t.coi[n]?.c); return `<li>${A.av(n)}<div class="body"><b>${esc(n)}</b><span class="meta">${n === i.chair ? 'Chair · ' : ''}${u ? (u.active ? 'Login active' : 'Login deactivated') : 'No login'}${busy ? ' · reviews pending' : ''}</span></div>${E() ? `<button class="x" data-act="comRemove" data-v="${c}|${esc(n)}" aria-label="Remove ${esc(n)}" title="Remove">×</button>` : ''}</li>`; }).join('') || '<li class="mut">No members</li>'}</ul>${E() ? `<div class="acts">${A.btn('Add member', 'comMember', c, 'ghost sm', 'plus')}${A.btn('Edit details', 'comEdit', c, 'ghost sm')}</div>` : ''}</div>`); }).join('')}</div><div class="note info sm" style="margin-top:18px">Adding a member creates a login with the Committee Reviewer role if they do not have one. Members must declare any conflict of interest on each protocol.</div>`;
      }
      if (tab === 'checklist') {
        acts = E() ? A.btn('Add item', 'chkAdd', '', '', 'plus') : '';
        body = A.card('', `<ul class="rows">${A.S.m.chk.map((q, i) => `<li><span class="ic">${i + 1}</span><div class="body"><b class="b" style="font-weight:500">${esc(q)}</b></div>${E() ? `<div class="acts"><button class="btn ghost sm" data-act="chkMove" data-v="${i}|-1" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="btn ghost sm" data-act="chkMove" data-v="${i}|1" ${i < A.S.m.chk.length - 1 ? '' : 'disabled'} aria-label="Move down">↓</button>${A.btn('Edit', 'chkEdit', i, 'ghost sm')}${A.btn('Delete', 'chkDel', i, 'danger sm')}</div>` : ''}</li>`).join('')}</ul>`, { p0: true }) + '<div class="note info sm" style="margin-top:18px">Reviewers fill this checklist for each protocol version. Saved checklists keep the answers they had when they were saved.</div>';
      }
      if (tab === 'templates') {
        const k = A.F.tplk || A.S.m.tpl[0].k, t = A.S.m.tpl.find(x => x.k === k), th = A.S.th[0];
        const vars = ['student', 'name', 'id', 'title', 'guide', 'committee', 'v', 'date', 'venue', 'out', 'fc', 'what', 'no', 'n', 'days', 'step', 'copies', 'code', 'msg'];
        const sample = { student: th.name, name: 'Dr. Meera Nair', id: th.id, title: th.title, guide: th.guide, committee: th.committee, v: 2, date: fmt(A.day(7)), venue: A.S.lists.venues[0], out: 'Approved with revisions', fc: 'Add a data safety plan.', what: 'IEC approval', no: 'IEC/2026/142', n: 2, days: 6, step: 'Committee review', copies: 3, code: 'K7Q2-M9XD', msg: 'Sample message.', role: 'Guide / Co-guide', email: 'name@aiims.example', when: 'in 7 days', why: 'Sample reason' };
        const fill = s => s.replace(/\{\{(\w+)\}\}/g, (_, x) => sample[x] ?? `{{${x}}}`);
        body = `<div style="display:grid;grid-template-columns:280px minmax(0,1fr);gap:18px;align-items:start" class="tpl-grid">${A.card('', `<ul class="rows" style="margin:-16px -18px">${A.S.m.tpl.map(x => `<li style="cursor:pointer;${x.k === k ? 'background:var(--navy-50)' : ''}" data-act="tplPick" data-v="${x.k}"><div class="body"><b class="b" style="font-weight:${x.k === k ? 600 : 500}">${esc(x.n)}</b><span class="meta">${A.S.mail.filter(m => m.k === x.k).length} sent</span></div></li>`).join('')}</ul>`)}
          <div class="g2">${A.card(esc(t.n), `<form class="stack" data-form="tpl" novalidate><input type="hidden" name="k" value="${t.k}">${A.fld('Subject', A.inp('subj', t.subj, E() ? '' : 'readonly'))}${A.fld('Body', A.area('body', t.body, `rows="12" ${E() ? '' : 'readonly'}`))}<div class="acts" style="flex-wrap:wrap;gap:5px">${vars.map(v => `<button type="button" class="chip plain" data-act="tplVar" data-v="${v}" style="border:0;cursor:pointer">{{${v}}}</button>`).join('')}</div>${E() ? '<div class="acts"><button class="btn">Save template</button><button type="button" class="btn ghost" data-act="tplTest">Send a test to me</button></div>' : ''}</form>`)}
          ${A.card('Preview', `<p class="sm mut">With sample values</p><h3 style="margin:8px 0">${esc(fill(t.subj))}</h3><pre class="mailb">${esc(fill(t.body))}</pre>`)}</div></div>`;
      }
      if (tab === 'dean') {
        const f = A.F.dean ||= {}, L = A.S.dean.filter(d => (!f.q || (d.en + d.name).toLowerCase().includes(f.q.toLowerCase())) && (!f.d || d.dept === f.d) && (!f.s || deanStatus(d)[0] === f.s));
        acts = A.exportBtns('dean|reports.export') + (A.can('import.create') ? `<a class="btn ghost" href="#import/dean">${A.ic('upload')}Import from Excel</a>` : '') + (E() ? A.btn('Add student', 'deanDlg', '', '', 'plus') : '');
        body = `<div class="note info sm" style="margin-bottom:18px">Students can register only if their enrolment number is on this list. To enrol students with their email and send them an invitation, use <a href="#enrol">Student enrolment</a>. The Dean’s office supplies it in Excel each year.</div><section class="card"><div class="filters"><div class="f search">${A.ic('search')}<input data-f="dean.q" value="${esc(f.q || '')}" placeholder="Search enrolment or name"></div>${A.fld('Department', `<select data-f="dean.d">${A.opt(A.S.m.depts.map(d => d.n), f.d, 'All')}</select>`)}${A.fld('Status', `<select data-f="dean.s">${A.opt(['Registered online', 'Record on file', 'Not registered'], f.s, 'Any')}</select>`)}</div>${A.table({ id: 'dean', rows: L, size: 15, cols: [{ l: 'Enrolment', v: d => d.en, r: d => `<span class="mono">${esc(d.en)}</span>` }, { l: 'Name', v: d => d.name, r: d => esc(d.name) }, { l: 'Department', v: d => d.dept, r: d => esc(d.dept) }, { l: 'Course', r: d => esc(d.course) }, { l: 'Batch', v: d => d.batch, r: d => esc(d.batch) }, { l: 'Status', r: d => A.chip(...deanStatus(d)) }, { l: '', r: d => E() && deanStatus(d)[0] === 'Not registered' ? `<div class="acts">${A.btn('Edit', 'deanDlg', d.en, 'ghost sm')}${A.btn('Remove', 'deanDel', d.en, 'danger sm')}</div>` : (A.S.th.some(t => t.en === d.en) ? `<a class="btn ghost sm" href="#thesis/${d.en}">Thesis</a>` : '') }] })}</section>`;
      }
      if (tab === 'lists') {
        const box = (k, title, sub) => A.card(title, `<ul class="rows" style="margin:-16px -18px 12px">${A.S.lists[k].map((v, i) => `<li><div class="body">${esc(v)}</div>${E() ? `<button class="x" data-act="listDel" data-v="${k}|${i}" aria-label="Remove">×</button>` : ''}</li>`).join('')}</ul>${E() ? `<form class="acts" data-form="listAdd" novalidate><input type="hidden" name="k" value="${k}"><input class="in grow" name="v" placeholder="Add an item" style="flex:1"><button class="btn ghost sm">Add</button></form>` : ''}`, { sub });
        body = `<div class="g3">${box('venues', 'Presentation venues', 'Offered when scheduling')}${box('sections', 'Comment sections', 'Reviewers tag each comment')}${A.card('Presentation outcomes', `<ul class="rows" style="margin:-16px -18px">${A.S.lists.outcomes.map(v => `<li>${esc(v)}</li>`).join('')}</ul>`, { sub: 'Fixed: each outcome drives the next workflow step' })}</div>`;
      }
      return A.ph('Administration', 'Master data', 'Lists used across the portal. Changes apply at once and are recorded in the audit log.', acts)
        + `<div class="tabs">${TABS.map(([k, l]) => `<a href="#master/${k}" aria-selected="${k === tab}">${l}</a>`).join('')}</div>` + body;
    }
  };

  /* Departments */
  A.act.deptDlg = c => {
    const d = A.S.m.depts.find(x => x.c === c) || { n: '', c: '', course: '', hod: '', active: true };
    A.modal({ title: c ? 'Edit department' : 'Add department', form: 'dept', body: `<input type="hidden" name="old" value="${esc(c)}"><div class="fg">${A.fld('Department name', A.inp('n', d.n), '', 'w')}${A.fld('Code', A.inp('c', d.c, `maxlength="4" ${c ? 'readonly' : ''}`), 'Used in thesis IDs, cannot change later')}${A.fld('PG course', A.inp('course', d.course, 'placeholder="MD General Medicine"'))}${A.fld('Head of department', A.inp('hod', d.hod))}<label class="ck" style="align-self:end"><input type="checkbox" name="active" ${d.active ? 'checked' : ''}> Active</label></div>`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Save</button>' });
  };
  A.form.dept = (f, d) => {
    if (!A.need(f, d, ['n', 'c', 'course'])) return;
    const c = d.c.trim().toUpperCase();
    if (!d.old && A.S.m.depts.some(x => x.c === c)) return A.invalid(f, { c: 'This code is already used' });
    if (A.S.m.depts.some(x => x.n.toLowerCase() === d.n.trim().toLowerCase() && x.c !== d.old)) return A.invalid(f, { n: 'This department already exists' });
    let x = A.S.m.depts.find(y => y.c === d.old);
    if (x && x.n !== d.n.trim()) { A.S.th.forEach(t => { if (t.dept === x.n) t.dept = d.n.trim(); }); A.S.m.guides.forEach(g => { if (g.dept === x.n) g.dept = d.n.trim(); }); A.S.dean.forEach(g => { if (g.dept === x.n) g.dept = d.n.trim(); }); }
    if (!x) { x = {}; A.S.m.depts.push(x); }
    Object.assign(x, { n: d.n.trim(), c, course: d.course.trim(), hod: d.hod.trim(), active: !!d.active });
    A.log((d.old ? 'Department updated: ' : 'Department added: ') + x.n); A.after('Department saved');
  };
  /* Faculty */
  A.act.facDlg = n => {
    const g = A.S.m.guides.find(x => x.n === n) || { n: '', dept: '', email: '', type: 'Guide and co-guide', active: true };
    A.modal({ title: n ? 'Edit faculty member' : 'Add faculty member', form: 'fac', body: `<input type="hidden" name="old" value="${esc(n)}"><div class="fg">${A.fld('Full name', A.inp('n', g.n, 'placeholder="Dr. First Last"'))}${A.fld('Department', A.sel('dept', A.S.m.depts.map(d => d.n), g.dept))}${A.fld('Official email', A.inp('email', g.email, 'type="email"'))}${A.fld('Can be', A.sel('type', ['Guide and co-guide', 'Guide only', 'Co-guide only'], g.type, null))}<label class="ck"><input type="checkbox" name="active" ${g.active ? 'checked' : ''}> Active, can be chosen by students</label>${n ? '' : '<label class="ck"><input type="checkbox" name="login" checked> Create a login with the Guide role</label>'}</div>`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Save</button>' });
  };
  A.form.fac = (f, d) => {
    if (!A.need(f, d, ['n', 'dept', 'email'])) return;
    if (!/^\S+@\S+\.\S+$/.test(d.email)) return A.invalid(f, { email: 'Enter a valid email' });
    if (A.S.m.guides.some(x => x.n === d.n.trim() && x.n !== d.old)) return A.invalid(f, { n: 'Already on the list' });
    let g = A.S.m.guides.find(x => x.n === d.old);
    if (!g) { g = {}; A.S.m.guides.push(g); }
    Object.assign(g, { n: d.n.trim(), dept: d.dept, email: d.email.trim().toLowerCase(), type: d.type, active: !!d.active });
    if (d.login && !A.S.staff.some(s => s.email === g.email || s.name === g.n)) { A.S.staff.push({ id: A.uid('u'), name: g.n, email: g.email, role: 'guide', dept: g.dept, desig: 'Faculty, ' + g.dept, active: true, mfa: true, pw: 'admin123', created: A.day(0), last: '' }); A.mail('staffWelcome', g.n, null, { role: 'Guide / Co-guide', email: g.email }); }
    A.log((d.old ? 'Faculty updated: ' : 'Faculty added: ') + g.n); A.after('Saved');
  };
  /* Committees */
  A.act.comAdd = () => { const c = String.fromCharCode(65 + Object.keys(A.S.m.com).length); A.S.m.com[c] = []; A.S.comInfo[c] = { chair: '', focus: '' }; A.log('Committee ' + c + ' created'); A.after('Committee ' + c + ' created'); };
  A.act.comEdit = c => { const i = A.S.comInfo[c]; A.modal({ title: 'Committee ' + c, form: 'comEdit', body: `<input type="hidden" name="c" value="${c}">${A.fld('Chair', A.sel('chair', A.S.m.com[c], i.chair, 'None'))}${A.fld('Focus', A.inp('focus', i.focus))}`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Save</button>' }); };
  A.form.comEdit = (f, d) => { Object.assign(A.S.comInfo[d.c], { chair: d.chair, focus: d.focus.trim() }); A.log('Committee ' + d.c + ' details updated'); A.after('Saved'); };
  A.act.comMember = c => {
    const inAny = Object.values(A.S.m.com).flat(), pool = [...new Set([...A.S.m.guides.map(g => g.n), ...A.S.staff.filter(s => s.role === 'reviewer').map(s => s.name)])].filter(n => !A.S.m.com[c].includes(n));
    A.modal({ title: 'Add member to Committee ' + c, form: 'comMember', body: `<input type="hidden" name="c" value="${c}">${A.fld('Faculty member', A.sel('n', pool.map(n => [n, n + (inAny.includes(n) ? ' (on another committee)' : '')]), '', 'Select'))}${A.fld('Or a new person', A.inp('nn', '', 'placeholder="Dr. First Last"'), 'A reviewer login will be created')}`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Add member</button>' });
  };
  A.form.comMember = (f, d) => {
    const n = (d.nn.trim() || d.n); if (!n) return A.invalid(f, { n: 'Choose or type a name' });
    A.S.m.com[d.c].push(n);
    if (!A.S.staff.some(s => s.name === n)) { const email = A.slug(n) + '@aiims.example'; A.S.staff.push({ id: A.uid('u'), name: n, email, role: 'reviewer', dept: '', desig: 'Committee member', active: true, mfa: true, pw: 'admin123', created: A.day(0), last: '' }); A.mail('staffWelcome', n, null, { role: 'Committee Reviewer', email }); }
    A.S.th.filter(t => t.committee === d.c && t.step === 2 && t.ss === 'review').forEach(t => A.mail('assigned', n, t));
    A.log(`${n} added to Committee ${d.c}`); A.after(n + ' added');
  };
  A.act.comRemove = v => { const [c, n] = v.split('|'); A.confirm(`Remove ${esc(n)} from Committee ${c}?`, 'Their past comments and decisions stay on the records. Pending reviews will no longer wait for them.', () => { A.S.m.com[c] = A.S.m.com[c].filter(x => x !== n); A.S.th.filter(t => t.committee === c && t.step === 2 && t.ss === 'review').forEach(t => { t.coi[n] = { c: true, why: 'Removed from committee', d: A.day(0) }; }); A.log(`${n} removed from Committee ${c}`); A.after('Member removed'); }, { danger: true, label: 'Remove' }); };
  /* Checklist */
  A.act.chkAdd = () => A.modal({ title: 'Add checklist item', form: 'chk1', body: `<input type="hidden" name="i" value="">${A.fld('Item', A.area('q', '', 'rows="2"'))}`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Add</button>' });
  A.act.chkEdit = i => A.modal({ title: 'Edit checklist item', form: 'chk1', body: `<input type="hidden" name="i" value="${i}">${A.fld('Item', A.area('q', A.S.m.chk[i], 'rows="2"'))}`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Save</button>' });
  A.form.chk1 = (f, d) => { if (!A.need(f, d, ['q'])) return; if (d.i === '') A.S.m.chk.push(d.q.trim()); else A.S.m.chk[+d.i] = d.q.trim(); A.log('Review checklist changed'); A.after('Checklist saved'); };
  A.act.chkMove = v => { const [i, dir] = v.split('|').map(Number), c = A.S.m.chk;[c[i], c[i + dir]] = [c[i + dir], c[i]]; A.log('Review checklist reordered'); A.after(); };
  A.act.chkDel = i => A.confirm('Delete this checklist item?', esc(A.S.m.chk[i]), () => { A.S.m.chk.splice(+i, 1); A.log('Review checklist item deleted'); A.after('Item deleted'); }, { danger: true, label: 'Delete' });
  /* Templates */
  A.act.tplPick = k => { A.F.tplk = k; A.render(); };
  A.act.tplVar = v => { const ta = A.$('[name=body]'); if (!ta || ta.readOnly) return; const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + `{{${v}}}` + ta.value.slice(ta.selectionEnd); ta.focus(); ta.setSelectionRange(s + v.length + 4, s + v.length + 4); };
  A.form.tpl = (f, d) => { if (!A.need(f, d, ['subj', 'body'])) return; const t = A.S.m.tpl.find(x => x.k === d.k); Object.assign(t, { subj: d.subj, body: d.body }); A.log('Email template changed: ' + t.n); A.after('Template saved'); };
  A.act.tplTest = () => { const t = A.S.m.tpl.find(x => x.k === (A.F.tplk || A.S.m.tpl[0].k)); A.mail(t.k, A.me().name, A.S.th[0], { msg: 'Test message', v: 2, days: 6 }); A.after('Test sent to your inbox'); };
  /* Dean's list */
  A.act.deanDlg = en => {
    const d = A.S.dean.find(x => x.en === en) || { en: '', name: '', dept: '', course: '', batch: `${A.YR} to ${A.YR + 3}` };
    A.modal({ title: en ? 'Edit student' : 'Add student to the Dean’s list', form: 'dean', body: `<input type="hidden" name="old" value="${esc(en)}"><div class="fg">${A.fld('Enrolment number', A.inp('en', d.en, `placeholder="PG${A.YR}-0001" ${en ? 'readonly' : ''}`), 'Format PGYYYY-NNNN')}${A.fld('Full name', A.inp('name', d.name))}${A.fld('Department', A.sel('dept', A.S.m.depts.filter(x => x.active).map(x => x.n), d.dept))}${A.fld('Batch', A.inp('batch', d.batch))}</div>`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Save</button>' });
  };
  A.form.dean = (f, d) => {
    if (!A.need(f, d, ['en', 'name', 'dept', 'batch'])) return;
    const en = d.en.trim().toUpperCase(); if (!/^PG\d{4}-\d{4}$/.test(en)) return A.invalid(f, { en: 'Use the format PG2026-0001' });
    if (!d.old && A.S.dean.some(x => x.en === en)) return A.invalid(f, { en: 'Already on the list' });
    let x = A.S.dean.find(y => y.en === d.old); if (!x) { x = {}; A.S.dean.push(x); }
    Object.assign(x, { en, name: d.name.trim(), dept: d.dept, course: A.S.m.depts.find(y => y.n === d.dept).course, batch: d.batch.trim() });
    A.log((d.old ? 'Dean’s list entry updated: ' : 'Added to the Dean’s list: ') + en); A.after('Saved');
  };
  A.act.deanDel = en => A.confirm('Remove from the Dean’s list?', `${esc(en)} will not be able to register.`, () => { A.S.dean = A.S.dean.filter(x => x.en !== en); A.log('Removed from the Dean’s list: ' + en); A.after('Removed'); }, { danger: true, label: 'Remove' });
  /* Lists */
  A.form.listAdd = (f, d) => { if (!d.v.trim()) return; A.S.lists[d.k].push(d.v.trim()); A.log('List updated: ' + d.k); A.after('Added'); };
  A.act.listDel = v => { const [k, i] = v.split('|'); if (A.S.lists[k].length < 2) return A.toast('Keep at least one item', true); A.S.lists[k].splice(+i, 1); A.log('List updated: ' + k); A.after('Removed'); };
})(window.A);
