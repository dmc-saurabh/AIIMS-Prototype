/* Core helpers, shared state and permissions.
   The state lives in localStorage under the same key as the student portal,
   so both apps work on the same records (same origin on GitHub Pages). */
window.A = window.A || {};
(function (A) {
  'use strict';
  A.KEY = 'thesis-proto-3';
  A.SESSION = 'aiims-staff-session';

  /* ---------- DOM and text ---------- */
  A.$ = (s, r = document) => r.querySelector(s);
  A.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  A.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  A.initials = n => String(n || '?').replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, '').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  A.slug = s => String(s).toLowerCase().replace(/^(dr|prof|mr|ms|mrs)\.?\s+/, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
  A.uid = (p = 'id') => p + '-' + Math.random().toString(36).slice(2, 9);
  A.plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + 's')}`;

  /* ---------- Dates (same conventions as the student portal) ---------- */
  const p2 = n => String(n).padStart(2, '0');
  A.toIso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  A.day = n => { const d = new Date(); d.setDate(d.getDate() + n); return A.toIso(d); };
  A.loc = s => { const [a, b, c] = s.slice(0, 10).split('-').map(Number); return new Date(a, b - 1, c); };
  A.addD = (s, n) => { const d = A.loc(s); d.setDate(d.getDate() + n); return A.toIso(d); };
  A.stamp = () => new Date().toISOString();
  A.ts = (n, h = 10, m = 0) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, m, 0, 0); return d.toISOString(); };
  A.dOf = s => s ? (s.length > 10 ? A.toIso(new Date(s)) : s) : '';
  A.fmt = s => s ? A.loc(A.dOf(s)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  A.fmtT = s => { if (!s) return ''; const d = new Date(s); return A.fmt(A.toIso(d)) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
  A.until = s => Math.round((A.loc(A.dOf(s)) - A.loc(A.day(0))) / 864e5);
  A.since = s => -A.until(s);
  A.dueTxt = s => { const n = A.until(s); return n < 0 ? `${-n} days overdue` : n === 0 ? 'due today' : `in ${n} day${n === 1 ? '' : 's'}`; };
  A.ago = s => { const n = A.since(s); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };
  A.YR = new Date().getFullYear();

  /* ---------- State ---------- */
  A.S = null;
  A.load = () => {
    let o = null;
    try { o = JSON.parse(localStorage.getItem(A.KEY)); } catch { }
    A.S = o && o.v === 2 && o.th ? o : A.seed();
    A.ensure(A.S);
    A.save();
  };
  A.save = () => { try { window.mailOut?.(A.KEY, A.S); localStorage.setItem(A.KEY, JSON.stringify(A.S)); } catch (e) { console.warn('Could not save', e); } };

  /* ---------- Session ---------- */
  A.me = () => {
    const m = sessionStorage.getItem(A.SESSION);
    const u = m && A.S.staff.find(s => s.email === m);
    return u && u.active ? u : null;
  };
  A.myRole = () => { const u = A.me(); return u && A.S.roles.find(r => r.id === u.role); };
  A.ACTOR = null; // used when the demo acts on behalf of someone else

  /* ---------- Permissions ---------- */
  A.ACTIONS = [
    ['view', 'View'], ['create', 'Create'], ['edit', 'Edit'], ['submit', 'Submit'], ['verify', 'Verify'], ['review', 'Review'],
    ['approve', 'Approve'], ['export', 'Export'], ['archive', 'Archive'], ['administer', 'Administer']];
  A.RESOURCES = [
    { g: 'Workflow' },
    { k: 'dashboard', n: 'Dashboard', a: { view: 'Open the dashboard' } },
    { k: 'thesis', n: 'Thesis records', a: { view: 'See thesis records', create: 'Add a thesis on behalf of a student', submit: 'Submit student steps on their behalf (paper submissions)', edit: 'Edit thesis details, extend deadlines', export: 'Export thesis lists', archive: 'Archive completed theses' } },
    { k: 'enrol', n: 'Student enrolment', a: { view: 'See enrolled students and invitations', create: 'Enrol students and send invitations', edit: 'Edit, resend or cancel invitations', export: 'Export the enrolment list' } },
    { k: 'committee', n: 'Committee review', a: { view: 'See review status and comments', edit: 'Assign or change the committee', review: 'Review as a committee member', administer: 'See reviewer identities' } },
    { k: 'presentation', n: 'Presentations', a: { view: 'See presentation schedule', edit: 'Schedule presentations', approve: 'Record the outcome' } },
    { k: 'approval', n: 'RRB and IEC approvals', a: { view: 'See approvals', approve: 'Record RRB and IEC approvals' } },
    { k: 'progress', n: 'Progress reports', a: { view: 'See progress reports', verify: 'Approve or return reports' } },
    { k: 'hardcopy', n: 'Final submission and hard copies', a: { view: 'See final submissions', edit: 'Record hard-copy receipt' } },
    { k: 'certificate', n: 'Completion certificates', a: { view: 'See certificates', approve: 'Issue certificates', export: 'Download certificate PDF', archive: 'Revoke certificates' } },
    { g: 'Communication' },
    { k: 'notification', n: 'Emails and reminders', a: { view: 'See the email outbox', create: 'Send messages and reminders', administer: 'Run the reminder engine' } },
    { g: 'Administration' },
    { k: 'master', n: 'Master data', a: { view: 'See master data', edit: 'Change departments, faculty, committees, checklist and templates' } },
    { k: 'import', n: 'Bulk Excel import', a: { view: 'See import history', create: 'Run imports' } },
    { k: 'users', n: 'Users and access', a: { view: 'See user accounts', create: 'Create users', edit: 'Edit users, reset passwords and MFA', archive: 'Deactivate users' } },
    { k: 'roles', n: 'Roles and permissions', a: { view: 'See roles', create: 'Create roles', edit: 'Change role permissions', archive: 'Delete roles' } },
    { k: 'settings', n: 'System settings', a: { view: 'See settings', edit: 'Change workflow, reminder and security settings', administer: 'Back up, restore and reset data' } },
    { g: 'Faculty research (Module 2)' },
    { k: 'project', n: 'Research projects', a: { view: 'See research projects', create: 'Register new projects', edit: 'Edit project details', submit: 'Submit projects and revisions', verify: 'Administrative and completeness screening', approve: 'Record project approval', export: 'Export project lists', archive: 'Archive closed projects', administer: 'Move or skip research stages' } },
    { k: 'forms', n: 'Five digital forms', a: { view: 'See the forms', edit: 'Fill in the forms', submit: 'Mark forms complete', export: 'Export forms as PDF' } },
    { k: 'frc', n: 'Faculty Review Committee', a: { view: 'See committee review', edit: 'Assign committee members', review: 'Review as a committee member', approve: 'Record presentation outcome and final decision', administer: 'See reviewer identities' } },
    { k: 'milestone', n: 'Stages and milestones', a: { view: 'See milestones', edit: 'Add and update milestones, delays and corrective actions', verify: 'Verify milestone completion' } },
    { k: 'quarterly', n: 'Quarterly updates', a: { view: 'See quarterly updates', submit: 'Submit quarterly updates (PI)', verify: 'Verify updates (HOD)', approve: 'Validate updates and set RAG (Research Cell)' } },
    { k: 'ethics', n: 'Ethics and registration', a: { view: 'See approvals and registrations', edit: 'Record approvals, renewals, amendments, registration and recruitment' } },
    { k: 'funding', n: 'Funding and grant ledger', a: { view: 'See funding', edit: 'Record instalments, expenditure and UC/SE', approve: 'Record sanctions and accept UC/SE', export: 'Export funding reports' } },
    { k: 'outputs', n: 'Publications and IPR', a: { view: 'See outputs', edit: 'Add publications, patents and innovations', verify: 'Verify outputs' } },
    { k: 'rag', n: 'At-risk monitoring', a: { view: 'See RAG status and the action queue', edit: 'Record interventions and close action items' } },
    { k: 'support', n: 'Research support desk', a: { view: 'See support requests', create: 'Raise requests', edit: 'Work on assigned requests', administer: 'See and assign all requests' } },
    { k: 'closure', n: 'Project closure', a: { view: 'See closures', submit: 'Request closure', verify: 'Verify closure (HOD)', approve: 'Close and issue the certificate' } },
    { k: 'rmaster', n: 'R-MID master data', a: { view: 'See R-MID master data', edit: 'Change lists, stages, monitoring rules and the committee' } },
    { k: 'migration', n: 'R-MID data migration', a: { view: 'See migrations', create: 'Run trial and final migration' } },
    { k: 'rreports', n: 'Research reports', a: { view: 'See research dashboards and reports', export: 'Export research reports' } },
    { g: 'Oversight' },
    { k: 'audit', n: 'Audit log', a: { view: 'See the audit log', export: 'Export the audit log' } },
    { k: 'reports', n: 'Reports', a: { view: 'See reports', export: 'Export reports to Excel and PDF' } }];
  A.ALL_PERMS = A.RESOURCES.filter(r => r.k).flatMap(r => Object.keys(r.a).map(a => r.k + '.' + a));
  A.SCOPES = {
    all: ['All records', 'Every thesis and project in the institute'],
    department: ['Own department', 'Theses and projects of the user’s department'],
    guide: ['Own students and projects', 'Theses they guide, projects where they are PI or co-investigator'],
    committee: ['Assigned committee', 'Theses and projects assigned to the user’s committee'],
    support: ['Assigned support requests', 'Only support requests assigned to the user, and the projects they are about']
  };
  A.can = p => { const r = A.myRole(); return !!r && (r.perms.includes(p)); };
  A.canAny = (...ps) => ps.some(A.can);

  /* Which theses the signed-in user may see */
  A.myComs = name => Object.entries(A.S.m.com).filter(([, ms]) => ms.includes(name)).map(([c]) => c);
  A.visible = (u = A.me()) => {
    const r = u && A.S.roles.find(x => x.id === u.role);
    if (!r) return [];
    const T = A.S.th.filter(t => !t.deleted);
    if (r.scope === 'department') return T.filter(t => t.dept === u.dept);
    if (r.scope === 'guide') return T.filter(t => t.guide === u.name || t.coguide === u.name);
    if (r.scope === 'support') return [];
    if (r.scope === 'committee') { const cs = A.myComs(u.name); return T.filter(t => t.rv ? t.rv.n.includes(u.name) : cs.includes(t.committee)); }
    return T;
  };
  A.seesNames = () => A.can('committee.administer');
  /* Research projects the signed-in user may see */
  A.pvisible = (u = A.me()) => {
    const r = u && A.S.roles.find(x => x.id === u.role);
    if (!r || !A.S.rp) return [];
    const P = A.S.rp;
    if (r.scope === 'department') return P.filter(p => p.dept === u.dept);
    if (r.scope === 'guide') return P.filter(p => p.pi === u.name || p.cois.some(c => c.n === u.name));
    if (r.scope === 'committee') return P.filter(p => (p.rev?.m || []).includes(u.name));
    if (r.scope === 'support') { const ks = new Set(A.S.sup.filter(t => t.to === u.name).map(t => t.p)); return P.filter(p => ks.has(p.key)); }
    return P;
  };
  /* Personal work lists only make sense for real reviewers and guides */
  A.isReviewer = () => A.can('committee.review') && A.myComs(A.me()?.name).length > 0;
  A.isGuide = () => A.can('progress.verify') && A.S.th.some(t => t.guide === A.me()?.name || t.coguide === A.me()?.name);

  /* ---------- Audit and email ---------- */
  A.log = (act, th, extra) => {
    const u = A.ACTOR || A.me();
    const role = A.ACTOR ? A.ACTOR.role : (A.myRole()?.name || 'Public');
    A.S.audit.unshift({ d: A.stamp(), who: u?.name || 'System', role, act, rec: th?.id || '—', ...(extra || {}) });
  };
  A.mkMail = (o, k, to, th, x = {}, d = A.stamp()) => {
    const t = o.m.tpl.find(t => t.k === k); if (!t) return;
    const v = { student: th?.name, id: th?.id, title: th?.title, guide: th?.guide, committee: th?.committee, name: to, ...x };
    const r = s => s.replace(/\{\{(\w+)\}\}/g, (_, k) => v[k] ?? '');
    o.mail.push({ to, subj: r(t.subj), body: r(t.body), d, rec: th?.id || '', r: 0, k });
  };
  A.mail = (k, to, th, x) => { const o = { m: A.S.m, mail: [] }; A.mkMail(o, k, to, th, x); A.S.mail.unshift(...o.mail); };
  A.demoAs = (name, role, fn) => { A.ACTOR = { name, role }; try { fn(); } finally { A.ACTOR = null; } };

  /* ---------- Export ---------- */
  A.download = (name, data, type) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
    a.download = name; document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  A.csv = rows => rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  /* Excel export with SheetJS, CSV when the library could not load */
  A.toExcel = (name, sheets) => {
    if (window.XLSX) {
      const wb = XLSX.utils.book_new();
      sheets.forEach(s => { const ws = XLSX.utils.aoa_to_sheet([s.head, ...s.rows]); ws['!cols'] = s.head.map((h, i) => ({ wch: Math.min(60, Math.max(10, h.length + 2, ...s.rows.slice(0, 200).map(r => String(r[i] ?? '').length + 1))) })); XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31)); });
      XLSX.writeFile(wb, name + '.xlsx');
    } else {
      A.download(name + '.csv', '\ufeff' + A.csv([sheets[0].head, ...sheets[0].rows]), 'text/csv;charset=utf-8');
    }
    A.log('Exported to Excel: ' + name); A.save();
  };
  A.printHtml = html => {
    A.$('#printarea').innerHTML = html;
    document.documentElement.classList.add('printing');
    const off = () => document.documentElement.classList.remove('printing');
    addEventListener('afterprint', off, { once: true });
    setTimeout(() => { print(); setTimeout(off, 1500); }, 60);
  };
  A.toPdf = (title, head, rows, sub = '') => {
    const u = A.me();
    A.printHtml(`<div style="font-family:Inter,sans-serif;color:#111"><div style="display:flex;gap:12px;align-items:center;border-bottom:2px solid #a8812f;padding-bottom:10px;margin-bottom:12px"><img src="../assets/img/logo.jpg" style="width:46px;height:46px"><div><div style="font:600 16px 'Source Serif 4',serif">All India Institute of Medical Sciences, Rishikesh</div><div style="font-size:12px;color:#555">Research Cell · ${A.esc(title)}</div></div></div>${sub ? `<p style="font-size:12px;margin:0 0 10px">${A.esc(sub)}</p>` : ''}<table><thead><tr>${head.map(h => `<th>${A.esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${A.esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table><p style="font-size:10px;color:#777;margin-top:10px">Generated ${A.fmtT(A.stamp())} by ${A.esc(u?.name)} · ${rows.length} rows · Sample data</p></div>`);
    A.log('Exported to PDF: ' + title); A.save();
  };

  /* ---------- QR (qrcode-generator) ---------- */
  A.qr = t => {
    if (!window.qrcode) return '<div style="width:104px;height:104px;display:grid;place-items:center;border:1px dashed #aaa;font-size:11px">QR code</div>';
    const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); let p = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c + 2} ${r + 2}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n + 4} ${n + 4}" role="img" aria-label="QR code for verification" shape-rendering="crispEdges"><rect width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${p}" fill="#000"/></svg>`;
  };
  A.verifyUrl = c => new URL('../student/#verify/' + c, location.href).href;
  A.code = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 8; i++) s += c[Math.floor(Math.random() * c.length)]; return s.slice(0, 4) + '-' + s.slice(4); };
})(window.A);
