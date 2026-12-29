/* Shell, router, sign-in and shared UI components */
(function (A) {
  'use strict';
  const { $, $$, esc } = A;
  A.pages = {}; A.act = {}; A.form = {}; A.F = {}; A.TS = {};

  /* ---------- Icons ---------- */
  const I = {
    dash: 'M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z',
    book: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5zM4 21.5A2.5 2.5 0 0 0 6.5 24H20v-5',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    review: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9',
    cal: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    seal: 'M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8.2 13.9L7 23l5-3 5 3-1.2-9.1',
    chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
    box: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
    cert: 'M4 4h16v12H4zM8 20l4-2 4 2v-4H8zM8 8h8M8 11h5',
    mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
    db: 'M12 8c4.97 0 9-1.34 9-3s-4.03-3-9-3-9 1.34-9 3 4.03 3 9 3zM21 12c0 1.66-4 3-9 3s-9-1.34-9-3M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5',
    upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
    key: 'M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    bell: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
    menu: 'M3 6h18M3 12h18M3 18h18',
    out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    plus: 'M12 5v14M5 12h14',
    dl: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    pdf: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15h6M9 18h4',
    alert: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
    check: 'M20 6L9 17l-5-5',
    eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
    user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    file: 'M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM13 2v7h7',
    inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
    home: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10'
  };
  A.ic = (k, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${I[k] || I.file}"/></svg>`;

  /* ---------- Small components ---------- */
  A.chip = (t, k = '') => `<span class="chip ${k}">${esc(t)}</span>`;
  A.ssChip = th => {
    if (th.archived) return A.chip('Archived', 'plain');
    if (th.step >= 10) return A.chip('Complete', 'ok');
    const m = { open: 'gold', revise: 'bad', review: 'info', wait: 'navy' };
    return A.chip(A.LAB[th.ss], m[th.ss] || '');
  };
  A.hChip = th => { const h = A.health(th), m = { red: 'bad', amber: 'warn', green: 'ok', grey: 'plain' }; return A.chip(h.t, m[h.k]); };
  A.miniTrack = th => `<span class="mini-track" title="${esc(A.stage(th))}">${A.STEPS.map((s, i) => `<i class="${i < th.step ? 'd' : i === th.step && th.step < 10 ? 'n' : ''}"></i>`).join('')}</span>`;
  A.track = th => `<ol class="track">${A.STEPS.map((s, i) => { const x = A.stStat(th, i), c = x === 'done' ? 'done' : x === 'locked' ? '' : 'now'; return `<li class="${c}"><i>${x === 'done' ? '✓' : i + 1}</i><span>${esc(s.name)}</span></li>`; }).join('')}</ol>`;
  A.av = n => `<span class="av">${esc(A.initials(n))}</span>`;
  A.who = (n, sub) => `<span class="who">${A.av(n)}<span><b class="b">${esc(n)}</b>${sub ? `<br><span class="mut sm">${esc(sub)}</span>` : ''}</span></span>`;
  A.empty = (t, sub = '') => `<div class="empty-state">${A.ic('inbox')}<b>${esc(t)}</b>${sub ? `<span class="sm">${esc(sub)}</span>` : ''}</div>`;
  A.ph = (eyebrow, title, sub, acts = '') => `<div class="ph"><div><div class="eyebrow">${esc(eyebrow)}</div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="acts">${acts}</div></div>`;
  A.card = (title, body, { sub = '', acts = '', p0 = false, id = '' } = {}) => `<section class="card"${id ? ` id="${id}"` : ''}>${title ? `<div class="card-h"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><div class="acts">${acts}</div></div>` : ''}<div class="card-b${p0 ? ' p0' : ''}">${body}</div></section>`;
  A.kpi = (k, v, d = '', { act = '', val = '', pressed = false, dot = '' } = {}) => act ? `<button class="kpi" data-act="${act}" data-v="${esc(val)}" aria-pressed="${pressed}">${dot ? `<span class="tag" style="background:${dot}"></span>` : ''}<span class="k">${esc(k)}</span><span class="v">${v}</span><span class="d">${d}</span></button>` : `<div class="kpi">${dot ? `<span class="tag" style="background:${dot}"></span>` : ''}<span class="k">${esc(k)}</span><span class="v">${v}</span><span class="d">${d}</span></div>`;
  A.dl = pairs => `<dl class="dl">${pairs.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v === '' || v == null ? '<span class="mut">—</span>' : v}</dd>`).join('')}</dl>`;
  A.opt = (list, sel, ph = 'Select') => (ph != null ? `<option value="">${esc(ph)}</option>` : '') + list.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(sel ?? '') ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
  A.fld = (label, inner, hint = '', cls = '') => `<div class="f ${cls}"><label>${esc(label)}</label>${inner}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</div>`;
  A.inp = (name, val = '', attrs = '') => `<input name="${name}" value="${esc(val)}" ${attrs}>`;
  A.sel = (name, list, val, ph, attrs = '') => `<select name="${name}" ${attrs}>${A.opt(list, val, ph)}</select>`;
  A.area = (name, val = '', attrs = '') => `<textarea name="${name}" ${attrs}>${esc(val)}</textarea>`;
  A.btn = (label, act, v = '', cls = '', icon = '') => `<button class="btn ${cls}" data-act="${act}" data-v="${esc(v)}">${icon ? A.ic(icon) : ''}${esc(label)}</button>`;
  A.exportBtns = key => A.can(key.split('|')[1] || 'reports.export') ? `<button class="btn ghost sm" data-act="export" data-v="${esc(key.split('|')[0])}|xlsx">${A.ic('dl')}Excel</button><button class="btn ghost sm" data-act="export" data-v="${esc(key.split('|')[0])}|pdf">${A.ic('pdf')}PDF</button>` : '';
  A.hbars = (items, act) => { const mx = Math.max(1, ...items.map(i => i.v)); return `<div class="hbars">${items.map(i => `<${act ? 'button' : 'div'} class="hbar" ${act ? `data-act="${act}" data-v="${esc(i.k)}"` : ''} title="${esc(i.l)}: ${i.v}"><span>${esc(i.l)}</span><span class="track-bg"><span class="fill" style="width:${i.v / mx * 100}%;display:block"></span></span><span class="val">${i.v}</span></${act ? 'button' : 'div'}>`).join('')}</div>`; };

  /* ---------- Sortable, paged tables ---------- */
  A.table = ({ id, cols, rows, size = 12, empty = 'Nothing to show', click, foot = true }) => {
    const st = A.TS[id] ||= { s: null, d: 1, p: 1 };
    let R = rows.slice();
    if (st.s != null) { const c = cols[st.s], v = c.v || (r => r[c.k]); R.sort((a, b) => { const x = v(a), y = v(b); return (x > y ? 1 : x < y ? -1 : 0) * st.d; }); }
    const pages = Math.max(1, Math.ceil(R.length / size)); st.p = Math.min(st.p, pages);
    const P = R.slice((st.p - 1) * size, st.p * size);
    const head = cols.map((c, i) => `<th${c.v || c.k ? ` class="sort" data-act="sort" data-v="${id}|${i}"` : ''}${c.cls ? ` style="${c.cls}"` : ''}>${esc(c.l)}${st.s === i ? (st.d > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('');
    const body = P.length ? P.map(r => `<tr${click ? ` class="click" data-act="${click.act}" data-v="${esc(click.v(r))}"` : ''}>${cols.map(c => `<td${c.cls ? ` style="${c.cls}"` : ''}>${c.r ? c.r(r) : esc(r[c.k])}</td>`).join('')}</tr>`).join('') : `<tr><td class="empty" colspan="${cols.length}">${esc(empty)}</td></tr>`;
    const pg = pages > 1 ? `<div class="pager">${Array.from({ length: pages }, (_, i) => `<button data-act="page" data-v="${id}|${i + 1}"${st.p === i + 1 ? ' aria-current="page"' : ''}>${i + 1}</button>`).join('')}</div>` : '';
    return `<div class="tw"><table class="t"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${foot ? `<div class="tfoot"><span>${R.length ? `Showing ${(st.p - 1) * size + 1}–${Math.min(st.p * size, R.length)} of ${R.length}` : 'No rows'}</span>${pg}</div>` : ''}`;
  };
  A.act.sort = v => { const [id, i] = v.split('|'), st = A.TS[id]; if (st.s === +i) st.d *= -1; else { st.s = +i; st.d = 1; } A.render(); };
  A.act.page = v => { const [id, p] = v.split('|'); A.TS[id].p = +p; A.render(); };

  /* ---------- Toast and modal ---------- */
  A.toast = (t, bad) => { const el = document.createElement('div'); el.className = 'toast' + (bad ? ' bad' : ''); el.textContent = t; $('#toasts').append(el); setTimeout(() => el.remove(), 3800); };
  A.modal = ({ title, sub = '', body, foot, size = '', form = '' }) => {
    const d = $('#dlg'); d.className = size;
    const f = foot ?? `<button type="button" class="btn ghost" data-act="close">Cancel</button>`;
    d.innerHTML = form ? `<form data-form="${form}" novalidate><div class="md-h"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="x" data-act="close" aria-label="Close">×</button></div><div class="md-b">${body}</div><div class="md-f">${f}</div></form>` : `<div class="md-h"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="x" data-act="close" aria-label="Close">×</button></div><div class="md-b">${body}</div><div class="md-f">${f}</div>`;
    if (!d.open) d.showModal();
    setTimeout(() => d.querySelector('input:not([type=hidden]):not([type=checkbox]),select,textarea')?.focus(), 30);
  };
  A.close = () => $('#dlg').open && $('#dlg').close();
  A.act.close = () => A.close();
  A.confirm = (title, msg, onYes, { danger = false, label = 'Confirm', reason = false } = {}) => {
    A._confirm = onYes;
    A.modal({ title, form: 'confirm', body: `<p>${msg}</p>${reason ? A.fld('Reason', A.area('why', '', 'required'), 'This is recorded in the audit log') : ''}`, foot: `<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn ${danger ? 'danger' : ''}">${esc(label)}</button>` });
  };
  A.form.confirm = (f, d) => { if (f.why && !d.why.trim()) return A.invalid(f, { why: 'Give a reason' }); A.close(); A._confirm?.(d.why?.trim()); };
  /* Mark invalid fields of a form */
  A.invalid = (f, errs) => {
    $$('.err', f).forEach(e => e.remove()); $$('[aria-invalid]', f).forEach(e => e.removeAttribute('aria-invalid'));
    let first;
    Object.entries(errs).forEach(([k, m]) => { const el = f.elements[k]; if (!el) return; const t = el.length && !el.tagName ? el[0] : el; t.setAttribute?.('aria-invalid', 'true'); const s = document.createElement('span'); s.className = 'err'; s.textContent = m; (t.closest('.f') || t.parentNode).append(s); first ||= t; });
    first?.focus?.(); return false;
  };
  A.need = (f, d, keys) => { const e = {}; keys.forEach(k => { if (!String(d[k] ?? '').trim()) e[k] = 'Required'; }); return Object.keys(e).length ? A.invalid(f, e) : true; };

  /* ---------- Navigation ---------- */
  A.NAV = [
    ['Overview', [['dashboard', 'Dashboard', 'dash', 'dashboard.view'], ['myreviews', 'My reviews', 'review', 'committee.review'], ['mystudents', 'My students', 'users', 'progress.verify']]],
    ['Thesis workflow', [['enrol', 'Student enrolment', 'user', 'enrol.view'], ['theses', 'All theses', 'book', 'thesis.view'], ['committees', 'Committee review', 'review', 'committee.view'], ['presentations', 'Presentations', 'cal', 'presentation.view'], ['approvals', 'RRB and IEC approvals', 'seal', 'approval.view'], ['progress', 'Progress reports', 'chart', 'progress.view'], ['hardcopies', 'Final submission', 'box', 'hardcopy.view'], ['certificates', 'Certificates', 'cert', 'certificate.view']]],
    ['Communication', [['emails', 'Emails and reminders', 'mail', 'notification.view']]],
    ['Administration', [['master', 'Master data', 'db', 'master.view'], ['import', 'Bulk import', 'upload', 'import.view'], ['users', 'Users and access', 'users', 'users.view'], ['roles', 'Roles and permissions', 'key', 'roles.view'], ['settings', 'Settings', 'gear', 'settings.view']]],
    ['Oversight', [['reports', 'Reports', 'list', 'reports.view'], ['audit', 'Audit log', 'shield', 'audit.view']]]];
  A.NAV2 = [
    ['Overview', [['rdash', 'Research dashboard', 'dash', 'project.view'], ['actions', 'Action required', 'alert', 'project.view']]],
    ['Research projects', [['projects', 'All projects', 'book', 'project.view'], ['newproject', 'New project', 'plus', 'project.create'], ['frc', 'Review committee', 'review', 'frc.view'], ['milestones', 'Milestones', 'list', 'milestone.view'], ['quarterly', 'Quarterly updates', 'chart', 'quarterly.view'], ['ethics', 'Ethics and registration', 'shield', 'ethics.view'], ['funding', 'Funding', 'box', 'funding.view'], ['outputs', 'Publications and IPR', 'seal', 'outputs.view'], ['support', 'Support desk', 'inbox', 'support.view'], ['closures', 'Closure and certificates', 'cert', 'closure.view']]],
    ['Communication', [['emails', 'Emails and reminders', 'mail', 'notification.view']]],
    ['R-MID administration', [['rmaster', 'R-MID master data', 'db', 'rmaster.view'], ['migration', 'Data migration', 'upload', 'migration.view']]],
    ['Administration', [['import', 'Bulk import', 'upload', 'import.view'], ['users', 'Users and access', 'users', 'users.view'], ['roles', 'Roles and permissions', 'key', 'roles.view'], ['settings', 'Settings', 'gear', 'settings.view']]],
    ['Oversight', [['rreports', 'Research reports', 'list', 'rreports.view'], ['audit', 'Audit log', 'shield', 'audit.view']]]];
  /* Two modules in one console: Student Thesis (1) and Faculty Research (2) */
  A.hasMod = m => m === 1 ? A.can('dashboard.view') || A.can('thesis.view') : A.can('project.view');
  A.mod = () => { const m = +sessionStorage.getItem('aiims-mod'); if (m && A.hasMod(m)) return m; return A.hasMod(1) ? 1 : 2; };
  A.setMod = m => sessionStorage.setItem('aiims-mod', m);
  A.home = (m = A.mod()) => m === 2 && A.hasMod(2) ? 'rdash' : A.can('dashboard.view') ? 'dashboard' : A.hasMod(2) ? 'rdash' : 'inbox';
  A.act.modSwitch = v => { A.setMod(+v); A.go(A.home(+v)); };
  const counts = () => {
    const T = A.visible(), u = A.me(), Q = A.queue(T);
    return {
      theses: Q.filter(q => A.can(q.perm)).length || '',
      myreviews: A.can('committee.review') ? T.filter(t => t.step === 2 && t.ss === 'review' && A.reviewers(t).includes(u.name) && !t.dec[A.nv(t)]?.[u.name]).length || '' : '',
      mystudents: T.filter(t => t.step === 7 && t.ss === 'review').length || '',
      emails: A.can('notification.administer') ? A.dueReminders().length || '' : '',
      ...(A.S.rp && A.can('project.view') ? { actions: A.pqueue().filter(x => A.can(x.perm) && (A.myRole().scope !== 'guide' || x.resp === u.name || A.team(x.p).includes(u.name))).length || '', frc: A.S.rp.filter(p => p.cur === 2 && p.rev?.m.includes(u.name) && !p.rev.coi[u.name]?.c && !p.rev.dec[A.pv(p)]?.[u.name]).length || '', support: A.can('support.edit') ? A.S.sup.filter(t => t.s === 'Open' && !t.to).length || '' : '' } : {})
    };
  };
  function drawSide(route) {
    const u = A.me(), r = A.myRole(), m = A.mod(), c = counts(), both = A.hasMod(1) && A.hasMod(2);
    const nav = (m === 2 ? A.NAV2 : A.NAV).map(([g, items]) => { const ok = items.filter(i => A.can(i[3]) && (i[0] !== 'myreviews' || A.isReviewer()) && (i[0] !== 'mystudents' || A.isGuide())); return ok.length ? `<h4>${g}</h4>` + ok.map(([id, l, ic]) => `<a href="#${id}"${route === id ? ' aria-current="page"' : ''}>${A.ic(ic)}<span>${esc(l)}</span>${c[id] ? `<span class="cnt">${c[id]}</span>` : ''}</a>`).join('') : ''; }).join('');
    $('#side').innerHTML = `<div class="side-brand"><img src="../assets/img/logo.jpg" alt=""><div><b>AIIMS Rishikesh</b><span>Research Cell console</span></div></div>
      ${both ? `<div class="mod-sw" role="group" aria-label="Module"><button data-act="modSwitch" data-v="1" aria-pressed="${m === 1}"><span>Module 1</span><b>Student Thesis</b></button><button data-act="modSwitch" data-v="2" aria-pressed="${m === 2}"><span>Module 2</span><b>Faculty Research</b></button></div>` : `<div class="side-mod"><span>Module ${m}</span><b>${m === 2 ? 'Faculty Research' : 'Student Thesis'}</b></div>`}
      <nav aria-label="Main">${nav}<h4>Account</h4><a href="#inbox"${route === 'inbox' ? ' aria-current="page"' : ''}>${A.ic('inbox')}<span>My inbox</span></a><a href="#profile"${route === 'profile' ? ' aria-current="page"' : ''}>${A.ic('user')}<span>Profile and security</span></a><a href="../student/" target="_blank" rel="noopener">${A.ic('home')}<span>Open student portal</span></a></nav>
      <div class="side-user">${A.av(u.name)}<div class="grow"><b>${esc(u.name)}</b><span>${esc(r.name)}</span></div><button class="icon-btn" data-act="signout" aria-label="Sign out" title="Sign out" style="background:transparent;border-color:rgb(255 255 255/.15);color:#c8d2e4">${A.ic('out')}</button></div>`;
  }
  function drawTop(page, args) {
    const u = A.me(), un = A.S.mail.filter(m => m.to === u.name && !m.r).length;
    const crumb = typeof page.crumb === 'function' ? page.crumb(args) : page.crumb || page.title;
    $('#crumbs').innerHTML = `<span>${esc(page.group || 'Console')}</span><i>/</i><b>${esc(crumb)}</b>`;
    $('#bell').innerHTML = A.ic('bell') + (un ? `<span class="dot">${un}</span>` : '');
    $('#bell').setAttribute('aria-label', un + ' unread emails');
  }

  /* ---------- Router ---------- */
  A.route = () => { const h = decodeURIComponent(location.hash.slice(1) || 'dashboard'); const [r, ...args] = h.split('/'); return { r, args }; };
  A.render = (scroll) => {
    const u = A.me();
    if (!u) { $('#app').hidden = true; $('#auth').hidden = false; A.drawAuth(); return; }
    $('#auth').hidden = true; $('#app').hidden = false;
    let { r, args } = A.route();
    let page = A.pages[r];
    if (!page || (page.perm && !A.can(page.perm)) || (page.ok && !page.ok())) { r = A.home(); page = A.pages[r]; }
    if (page.mod && page.mod !== A.mod() && A.hasMod(page.mod)) A.setMod(page.mod);
    const ae = document.activeElement, fk = ae?.dataset?.f, pos = ae?.selectionStart;
    drawSide(r); drawTop(page, args);
    $('#view').innerHTML = (A.banner?.() || '') + page.render(args);
    page.mount?.(args);
    document.title = (typeof page.crumb === 'function' ? page.crumb(args) : page.title) + ' · AIIMS Rishikesh Research Cell';
    if (fk) { const el = $(`[data-f="${fk}"]`); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch { } } }
    if (scroll) { scrollTo(0, 0); }
  };
  A.go = h => { if (location.hash === '#' + h) A.render(1); else location.hash = h; };
  A.after = (msg, keepModal) => { A.save(); if (!keepModal) A.close(); A.render(); if (msg) A.toast(msg); };

  /* Filters: inputs with data-f="page.key" keep their values in A.F */
  A.fv = (k, def = '') => { const [p, f] = k.split('.'); return (A.F[p] ||= {})[f] ?? def; };
  let ft;
  document.addEventListener('input', e => {
    const t = e.target, k = t.dataset?.f; if (!k) return;
    const [p, f] = k.split('.'); (A.F[p] ||= {})[f] = t.type === 'checkbox' ? t.checked : t.value;
    Object.values(A.TS).forEach(s => s.p = 1);
    clearTimeout(ft); ft = setTimeout(() => A.render(), t.tagName === 'INPUT' && t.type !== 'checkbox' && t.type !== 'date' ? 160 : 0);
  });

  /* ---------- Events ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) { e.preventDefault(); A.act[b.dataset.act]?.(b.dataset.v, b, e); return; }
    if (!e.target.closest('#gsearch')) $('#cmdk')?.remove();
    if (e.target.closest('#side a')) $('#side').classList.remove('on');
    if (e.target.closest('dialog a[href^="#"]')) A.close();
  });
  document.addEventListener('submit', e => {
    const f = e.target, k = f.dataset.form; if (!k) return; e.preventDefault();
    const d = {}; new FormData(f).forEach((v, key) => { d[key] = d[key] !== undefined ? [].concat(d[key], v) : v; });
    A.form[k]?.(f, d);
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && A.me()) { e.preventDefault(); $('#gsearch input')?.focus(); }
    if (e.key === 'Escape') { $('#side')?.classList.remove('on'); $('#cmdk')?.remove(); }
  });
  addEventListener('hashchange', () => A.render(1));
  /* Another tab (student portal or second console) changed the data */
  A.keepForm = (sel, fn) => { const m={},L=[...document.querySelectorAll(sel)].filter(e=>e.id||e.name),k=e=>(e.closest('form')?.dataset.form||'')+'#'+(e.id||e.name)+(e.type==='radio'||e.type==='checkbox'?'|'+e.value:'');L.forEach(e=>{if(e.type==='file')m[k(e)]=e.files;else if(e.type==='radio'||e.type==='checkbox')m[k(e)]=e.checked;else m[k(e)]=e.value});const a=document.activeElement,ak=a&&(a.id||a.name)?k(a):null,ss=a&&'selectionStart' in a?[a.selectionStart,a.selectionEnd]:null;fn();[...document.querySelectorAll(sel)].filter(e=>e.id||e.name).forEach(e=>{const v=m[k(e)];if(v===undefined)return;try{if(e.type==='file'){if(v.length){const d=new DataTransfer();[...v].forEach(f=>d.items.add(f));e.files=d.files;e.dispatchEvent(new Event('change',{bubbles:true}))}}else if(e.type==='radio'||e.type==='checkbox')e.checked=v;else if(e.value!==v){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}}catch{}if(k(e)===ak){e.focus();if(ss)try{e.setSelectionRange(...ss)}catch{}}}) };
  addEventListener('storage', e => { if (e.key === A.KEY && e.newValue) { try { const o = JSON.parse(e.newValue); if (o?.th) { A.S = A.ensure(o); if (!$('#dlg').open) A.keepForm('#view input,#view textarea,#view select', A.render); } } catch { } } });

  /* ---------- Global search ---------- */
  function search(q) {
    q = q.trim().toLowerCase(); $('#cmdk')?.remove(); if (!q) return;
    const T = A.visible().filter(t => [t.id, t.en, t.name, t.title, t.guide].join(' ').toLowerCase().includes(q)).slice(0, 6);
    const PR = A.can('project.view') ? A.pvisible().filter(p => [p.id, p.title, p.pi, p.legacy || ''].join(' ').toLowerCase().includes(q)).slice(0, 5) : [];
    const U = A.can('users.view') ? A.S.staff.filter(s => (s.name + s.email).toLowerCase().includes(q)).slice(0, 4) : [];
    const P = [...new Map([...A.NAV, ...A.NAV2].flatMap(g => g[1]).map(i => [i[0], i])).values()].filter(i => A.can(i[3]) && i[1].toLowerCase().includes(q)).slice(0, 4);
    const html = [...T.map(t => `<a href="#thesis/${t.en}">${A.ic('book', 'width="16"')}<span><b>${esc(t.name)}</b> · ${esc(t.id)}<br><small>${esc(t.title || 'No title yet')}</small></span></a>`),
    ...PR.map(p => `<a href="#project/${p.key}">${A.ic('chart', 'width="16"')}<span><b>${esc(p.id)}</b> · ${esc(p.pi)}<br><small>${esc(p.title)}</small></span></a>`),
    ...U.map(s => `<a href="#users/${s.id}">${A.ic('user', 'width="16"')}<span><b>${esc(s.name)}</b><br><small>${esc(s.email)} · ${esc(A.S.roles.find(r => r.id === s.role)?.name)}</small></span></a>`),
    ...P.map(p => `<a href="#${p[0]}">${A.ic(p[2], 'width="16"')}<span>Go to <b>${esc(p[1])}</b></span></a>`)].join('');
    const d = document.createElement('div'); d.id = 'cmdk'; d.className = 'cmdk'; d.innerHTML = html || '<div style="padding:14px" class="mut">No matches</div>'; $('#gsearch').append(d);
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('#gsearch input').addEventListener('input', e => search(e.target.value));
    $('#gsearch input').addEventListener('keydown', e => { if (e.key === 'Enter') { const a = $('#cmdk a'); if (a) { location.hash = a.getAttribute('href').slice(1); $('#cmdk').remove(); e.target.value = ''; e.target.blur(); } } });
    $('#menu').onclick = () => $('#side').classList.add('on');
  });

  /* ---------- Sign in with MFA ---------- */
  let AU = { step: 'in', email: '', err: {} };
  const DEMO = [['researchcell@aiims.example', 'Research Cell admin'], ['rrb@aiims.example', 'RRB admin'], ['dean.research@aiims.example', 'Dean Research'], ['hod.medicine@aiims.example', 'Head of Department'], ['guide@aiims.example', 'Faculty: guide and PI'], ['coi@aiims.example', 'Co-investigator'], ['reviewer@aiims.example', 'Thesis committee reviewer'], ['frc@aiims.example', 'Faculty Review Committee'], ['iec@aiims.example', 'IEC coordinator'], ['finance@aiims.example', 'Finance and grants'], ['support@aiims.example', 'Research support desk'], ['sysadmin@aiims.example', 'System admin']];
  A.drawAuth = () => {
    const E = k => AU.err[k] ? `<span class="err">${esc(AU.err[k])}</span>` : '';
    let b = '';
    if (AU.step === 'in') b = `<div><h2>Staff sign in</h2><p class="mut" style="margin-top:4px">Research Cell, committees, faculty, finance and leadership.</p></div>
      <form class="stack" data-form="signin" novalidate>
        ${A.fld('Official email', `<input name="email" type="email" autocomplete="username" value="${esc(AU.email)}"${AU.err.email ? ' aria-invalid="true"' : ''}>${E('email')}`)}
        ${A.fld('Password', `<input name="pw" type="password" autocomplete="current-password"${AU.err.pw ? ' aria-invalid="true"' : ''}>${E('pw')}`)}
        <button class="btn lg">Sign in</button>
        <div class="acts" style="justify-content:space-between"><button type="button" class="link sm" data-act="authStep" data-v="forgot">Forgot password?</button><a class="sm" href="../student/">Student portal</a></div>
      </form>
      <div class="demo-box"><div class="sm"><b>Prototype demo accounts.</b> Password <b>admin123</b> for all. One-time code <b>246810</b>.</div><label class="switch w" style="margin-top:10px"><input type="checkbox" data-act="skipOtp" ${A.skipOtp() ? 'checked' : ''}><span><b class="sm">Testing mode: skip one-time codes</b><br><span class="xs mut">Sign-in, password reset and student email codes are not asked, in the staff console and the student portal.</span></span></label><div class="demo-acc">${DEMO.map(([m, l]) => `<button type="button" data-act="demoFill" data-v="${m}" style="grid-column:1/-1"><span>${esc(l)}</span><span class="mut">${esc(m)}</span></button>`).join('')}</div></div>
      <p class="xs mut">All names and data are sample data. <button type="button" class="link xs" data-act="resetAll">Reset demo data</button></p>`;
    if (AU.step === 'mfa') b = `<div><h2>Two-step verification</h2><p class="mut" style="margin-top:4px">Your role requires a one-time code. Enter the 6-digit code from your authenticator app for <b>${esc(AU.email)}</b>.</p></div>
      <form class="stack" data-form="mfa" novalidate><div class="otp">${Array.from({ length: 6 }, (_, i) => `<input class="in" name="o${i}" inputmode="numeric" maxlength="1" autocomplete="${i ? 'off' : 'one-time-code'}" aria-label="Digit ${i + 1}">`).join('')}</div>${E('otp')}
      <label class="ck sm"><input type="checkbox" name="trust"> Trust this browser for 30 days</label>
      <div class="note gold sm">Demo code: <b>246810</b></div><button class="btn lg">Verify and continue</button><button type="button" class="link sm" data-act="authStep" data-v="in">Back to sign in</button></form>`;
    if (AU.step === 'forgot') b = `<div><h2>Reset your password</h2><p class="mut" style="margin-top:4px">We will email a reset code to your official address.</p></div>
      <form class="stack" data-form="forgot" novalidate>${A.fld('Official email', `<input name="email" type="email" value="${esc(AU.email)}">${E('email')}`)}<button class="btn lg">Send reset code</button><button type="button" class="link sm" data-act="authStep" data-v="in">Back to sign in</button></form>`;
    if (AU.step === 'forgot2') b = `<div><h2>Choose a new password</h2><p class="mut" style="margin-top:4px">If an account exists for ${esc(AU.email)}, a code was sent to it.</p></div>
      <form class="stack" data-form="forgot2" novalidate>${A.fld('Reset code', `<input name="code" inputmode="numeric" maxlength="6">${E('code')}`)}${A.fld('New password', `<input name="pw" type="password" autocomplete="new-password">${E('pw')}`, `At least ${A.S.cfg.pwMin} characters`)}${A.skipOtp() ? '<div class="note info sm">Testing mode: no code needed, leave it blank.</div>' : '<div class="note gold sm">Demo code: <b>112233</b></div>'}<button class="btn lg">Change password</button><button type="button" class="link sm" data-act="authStep" data-v="in">Back to sign in</button></form>`;
    $('#authForm').innerHTML = b;
    if (AU.step === 'mfa') { const ins = $$('.otp input'); ins.forEach((x, i) => { x.addEventListener('input', () => { x.value = x.value.replace(/\D/g, ''); if (x.value && ins[i + 1]) ins[i + 1].focus(); }); x.addEventListener('keydown', e => { if (e.key === 'Backspace' && !x.value && ins[i - 1]) ins[i - 1].focus(); }); x.addEventListener('paste', e => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (t.length > 1) { e.preventDefault(); ins.forEach((y, j) => y.value = t[j] || ''); ins[Math.min(5, t.length)].focus(); } }); }); ins[0].focus(); }
    else $('#authForm input')?.focus();
  };
  A.OTPKEY = 'aiims-skip-otp';
  A.skipOtp = () => localStorage.getItem(A.OTPKEY) !== '0';
  A.act.skipOtp = (v, el) => { localStorage.setItem(A.OTPKEY, A.skipOtp() ? '0' : '1'); A.toast(A.skipOtp() ? 'Testing mode on: one-time codes are skipped everywhere' : 'One-time codes are asked again'); if (A.me()) A.render(); else A.drawAuth(); };
  A.act.authStep = v => { AU = { step: v, email: AU.email, err: {} }; A.drawAuth(); };
  A.act.demoFill = v => { AU = { step: 'in', email: v, err: {} }; A.drawAuth(); $('#authForm [name=pw]').value = 'admin123'; $('#authForm .btn').focus(); };
  A.act.resetAll = () => { if (!confirm('Reset all demo data, for both the staff console and the student portal?')) return; localStorage.removeItem(A.KEY); A.load(); A.toast('Demo data reset'); A.drawAuth(); };
  const finish = u => {
    sessionStorage.setItem(A.SESSION, u.email); u.last = A.stamp(); AU = { step: 'in', email: '', err: {} };
    A.log('Signed in' + (A.myRole().mfa && A.S.cfg.mfa ? (A.skipOtp() ? ', one-time code skipped (testing mode)' : ' with a one-time code') : ''));
    if (A.S.cfg.auto && A.can('notification.administer')) { const d = A.dueReminders(); if (d.length) { A.sendReminders(d, true); setTimeout(() => A.toast(`${A.plural(d.length, 'reminder')} sent automatically`), 400); } }
    A.save(); A.touchActivity(); sessionStorage.removeItem('aiims-mod'); location.hash = A.home(); A.render(1);
  };
  A.form.signin = (f, d) => {
    const m = d.email.trim().toLowerCase(); AU.email = m; AU.err = {};
    if (!/^\S+@\S+\.\S+$/.test(m)) AU.err.email = 'Enter a valid email';
    if (!d.pw) AU.err.pw = 'Enter your password';
    const u = A.S.staff.find(s => s.email === m);
    if (!Object.keys(AU.err).length) { if (!u || u.pw !== d.pw) AU.err.pw = 'Email or password is wrong'; else if (!u.active) AU.err.email = 'This account is deactivated. Contact the Research Cell.'; }
    if (Object.keys(AU.err).length) { A.drawAuth(); return; }
    const r = A.S.roles.find(x => x.id === u.role);
    if (r?.mfa && A.S.cfg.mfa && localStorage.getItem('aiims-trust-' + u.email) !== '1' && !A.skipOtp()) { AU.step = 'mfa'; A.drawAuth(); } else finish(u);
  };
  A.form.mfa = (f, d) => {
    const c = Array.from({ length: 6 }, (_, i) => d['o' + i] || '').join('');
    if (c !== '246810') { AU.err = { otp: 'That code is not right. Use the demo code 246810.' }; A.drawAuth(); return; }
    const u = A.S.staff.find(s => s.email === AU.email); if (d.trust) localStorage.setItem('aiims-trust-' + u.email, '1'); finish(u);
  };
  A.form.forgot = (f, d) => { const m = d.email.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(m)) { AU.err = { email: 'Enter a valid email' }; return A.drawAuth(); } AU = { step: 'forgot2', email: m, err: {} }; A.drawAuth(); };
  A.form.forgot2 = (f, d) => {
    AU.err = {}; if (d.code !== '112233' && !A.skipOtp()) AU.err.code = 'That code is wrong. Use 112233.'; if ((d.pw || '').length < +A.S.cfg.pwMin) AU.err.pw = `Use at least ${A.S.cfg.pwMin} characters`;
    if (Object.keys(AU.err).length) return A.drawAuth();
    const u = A.S.staff.find(s => s.email === AU.email); if (u) { u.pw = d.pw; A.S.audit.unshift({ d: A.stamp(), who: u.name, role: A.S.roles.find(r => r.id === u.role)?.name, act: 'Password reset by email code', rec: '—' }); A.save(); }
    AU = { step: 'in', email: AU.email, err: {} }; A.drawAuth(); A.toast('Password changed. Sign in with the new password.');
  };
  A.act.signout = () => { A.log('Signed out'); A.save(); sessionStorage.removeItem(A.SESSION); A.close(); location.hash = ''; A.render(); };

  /* Session timeout */
  let lastAct = Date.now();
  A.touchActivity = () => { lastAct = Date.now(); };
  ['click', 'keydown'].forEach(ev => addEventListener(ev, A.touchActivity, { passive: true }));
  setInterval(() => { if (A.me() && Date.now() - lastAct > (+A.S.cfg.timeout || 30) * 60000) { A.log('Session timed out'); A.save(); sessionStorage.removeItem(A.SESSION); A.render(); A.toast('You were signed out after a period of inactivity', true); } }, 30000);
})(window.A);
