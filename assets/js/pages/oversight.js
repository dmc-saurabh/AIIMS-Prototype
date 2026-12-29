/* Settings, audit log and reports */
(function (A) {
  'use strict';
  const { esc, fmt, fmtT } = A;

  /* ---------- Settings ---------- */
  const STABS = [['workflow', 'Workflow'], ['reminders', 'Reminders'], ['security', 'Security'], ['institution', 'Institution and certificate'], ['data', 'Data and backup']];
  A.pages.settings = {
    title: 'Settings', group: 'Administration', perm: 'settings.view', crumb: a => (STABS.find(t => t[0] === a[0]) || STABS[0])[1],
    render([tab = 'workflow']) {
      const c = A.S.cfg, I = A.S.inst, E = A.can('settings.edit'), ro = E ? '' : 'disabled', num = (n, v, min, max) => `<input type="number" name="${n}" value="${esc(v)}" min="${min}" max="${max}" ${ro}>`;
      const save = E ? '<div><button class="btn">Save settings</button></div>' : '<div class="note info sm">Your role can see settings but not change them.</div>';
      let body = '';
      if (tab === 'workflow') body = A.card('Workflow timings', `<form class="stack" data-form="cfg" novalidate><div class="fg">${A.fld('Revised protocol countdown (days)', num('fin', c.fin, 1, 90), 'Starts on the presentation day when the outcome is “Approved with revisions”')}${A.fld('Hard-copy deadline (days)', num('hard', c.hard, 1, 90), 'Starts when the final thesis is submitted online')}${A.fld('Number of progress reports', num('reps', c.reps, 1, 12), 'Six-monthly, from IEC approval. Applies to new IEC approvals')}</div>${save}</form>`);
      if (tab === 'reminders') body = A.card('Reminder schedule', `<form class="stack" data-form="cfg" novalidate><div class="fg">${A.fld('Reviewer reminders on days', `<input name="rev" value="${esc(c.rev)}" ${ro}>`, 'Days after a version reaches the committee, separated by commas')}${A.fld('Student reminder after (days without change)', num('idle', c.idle, 3, 90))}${A.fld('Hard-copy alert (days before due)', num('hardAlert', c.hardAlert, 0, 30))}<div></div><label class="switch w"><input type="checkbox" name="auto" ${c.auto ? 'checked' : ''} ${ro}><span><b class="sm">Send due reminders automatically</b><br><span class="xs mut">In the prototype this runs when someone allowed to run the reminder engine signs in. In the live system it is a daily scheduled job.</span></span></label></div>${save}</form>`);
      if (tab === 'security') body = A.card('Security', `<form class="stack" data-form="cfg" novalidate><div class="fg"><label class="switch w"><input type="checkbox" name="mfa" ${c.mfa ? 'checked' : ''} ${ro}><span><b class="sm">Enforce two-step sign-in</b><br><span class="xs mut">For every role marked “require two-step sign-in”. Turn off only for testing.</span></span></label><label class="switch w" ><input type="checkbox" data-act="skipOtp" ${A.skipOtp() ? 'checked' : ''}><span><b class="sm">Testing mode: skip one-time codes</b><br><span class="xs mut">Sign-in, password reset and student email codes are not asked, in the staff console and the student portal.</span></span></label>${A.fld('Sign out after inactivity (minutes)', num('timeout', c.timeout, 5, 240))}${A.fld('Minimum password length', num('pwMin', c.pwMin, 8, 32))}</div>${save}</form>
        <div class="note info sm" style="margin-top:14px"><b>Live system controls</b><span>HTTPS only, secure session cookies, CSRF tokens, rate-limited sign-in, encryption at rest, malware scanning of uploads, security headers and OWASP Top 10 hardening. These are server features and are described, not simulated, in this prototype.</span></div>`);
      if (tab === 'institution') body = A.card('Institution and certificate', `<form class="stack" data-form="inst" novalidate><div class="fg">${A.fld('Institution name', `<input name="name" value="${esc(I.name)}" ${ro}>`, '', 'w')}${A.fld('Office', `<input name="office" value="${esc(I.office)}" ${ro}>`, '', 'w')}${A.fld('Certificate signatory, left', `<input name="sign1" value="${esc(I.sign1)}" ${ro}>`)}${A.fld('Certificate signatory, right', `<input name="sign2" value="${esc(I.sign2)}" ${ro}>`)}</div>${save}</form>`);
      if (tab === 'data') body = A.card('Data and backup', `<div class="stack"><p class="sm">The Institute owns all data and can export it at any time in a standard format. In the live system backups run every night with tested restores.</p><div class="acts">${A.can('settings.administer') || A.can('audit.export') ? A.btn('Export full backup (JSON)', 'backup', '', 'ghost', 'dl') : ''}${A.can('settings.administer') ? `<label class="btn ghost" style="cursor:pointer">${A.ic('upload')}Restore from backup<input type="file" id="restore" accept=".json" hidden></label>${A.btn('Reset demo data', 'resetDemo', '', 'danger')}` : ''}</div>${A.can('settings.administer') ? '' : '<p class="sm mut">Restore and reset need the “Settings: Administer” permission.</p>'}${A.dl([['Theses', A.S.th.length], ['Staff users', A.S.staff.length], ['Student accounts', A.S.acc.length], ['Emails', A.S.mail.length], ['Audit entries', A.S.audit.length], ['Storage used', (JSON.stringify(A.S).length / 1024).toFixed(0) + ' KB in this browser']])}</div>`);
      return A.ph('Administration', 'Settings', 'Workflow, reminder and security settings. Every change is recorded in the audit log.')
        + `<div class="tabs">${STABS.map(([k, l]) => `<a href="#settings/${k}" aria-selected="${k === tab}">${l}</a>`).join('')}</div><div style="max-width:860px">${body}</div>`;
    },
    mount() { const r = A.$('#restore'); if (r) r.onchange = () => { const f = r.files[0]; if (!f) return; f.text().then(t => { try { const o = JSON.parse(t); if (!o.th || o.v !== 2) throw 0; A.confirm('Restore this backup?', `It replaces all current data with ${A.plural(o.th.length, 'thesis', 'theses')} from ${esc(f.name)}.`, () => { A.S = A.ensure(o); A.log('Data restored from backup ' + f.name); A.after('Backup restored'); }, { danger: true, label: 'Restore' }); } catch { A.toast('This is not a valid backup file', true); } }); }; }
  };
  A.form.cfg = (f, d) => {
    if (!A.can('settings.edit')) return;
    const c = A.S.cfg, ch = [];
    ['fin', 'hard', 'reps', 'idle', 'hardAlert', 'timeout', 'pwMin'].forEach(k => { if (d[k] !== undefined && +d[k] !== +c[k]) { ch.push(`${k} ${c[k]} → ${d[k]}`); c[k] = +d[k]; } });
    if (d.rev !== undefined) { const v = d.rev.split(/[^0-9]+/).filter(Boolean).map(Number).sort((a, b) => a - b).join(', '); if (!v) return A.invalid(f, { rev: 'Enter at least one day' }); if (v !== c.rev) { ch.push(`reviewer days ${c.rev} → ${v}`); c.rev = v; } }
    if (f.auto) { if (!!d.auto !== !!c.auto) ch.push('automatic reminders ' + (d.auto ? 'on' : 'off')); c.auto = !!d.auto; }
    if (f.mfa) { if (!!d.mfa !== !!c.mfa) ch.push('two-step sign-in ' + (d.mfa ? 'enforced' : 'not enforced')); c.mfa = !!d.mfa; }
    A.log('Settings changed: ' + (ch.join('; ') || 'no change')); A.after('Settings saved');
  };
  A.form.inst = (f, d) => { if (!A.need(f, d, ['name', 'office', 'sign1', 'sign2'])) return; Object.assign(A.S.inst, { name: d.name.trim(), office: d.office.trim(), sign1: d.sign1.trim(), sign2: d.sign2.trim() }); A.log('Institution details changed'); A.after('Saved'); };
  A.act.backup = () => { A.log('Full backup exported'); A.save(); A.download(`aiims-thesis-backup-${A.day(0)}.json`, JSON.stringify(A.S, null, 1), 'application/json'); };
  A.act.resetDemo = () => A.confirm('Reset all demo data?', 'Every change made in the staff console and the student portal is lost. You will stay signed in if your account still exists.', () => { const me = A.me()?.email; localStorage.removeItem(A.KEY); A.load(); if (!A.S.staff.some(s => s.email === me)) sessionStorage.removeItem(A.SESSION); A.after('Demo data reset'); }, { danger: true, label: 'Reset' });

  /* ---------- Audit log ---------- */
  const audit = () => {
    const f = A.F.audit ||= {}, q = (f.q || '').toLowerCase(), ids = new Set([...A.visible().map(t => t.id), ...(A.pvisible?.() || []).map(p => p.id)]), all = A.myRole().scope === 'all';
    return A.S.audit.filter(a => (all || ids.has(a.rec)) && (!f.role || a.role === f.role) && (!f.from || A.dOf(a.d) >= f.from) && (!f.to || A.dOf(a.d) <= f.to) && (!q || (a.who + a.act + a.rec).toLowerCase().includes(q)) && (!f.kind || kind(a) === f.kind));
  };
  const kind = a => /sign|password|two-step|session|view-as/i.test(a.act) ? 'Access' : /export|backup|pdf/i.test(a.act) ? 'Export' : /role|user|settings|template|department|faculty|committee .* (created|details)|added to|removed from|list|checklist|import|dean/i.test(a.act) ? 'Administration' : /viewed/i.test(a.act) ? 'View' : 'Workflow';
  A.EXPORTS.audit = () => ({ title: 'Audit log', head: ['Date and time', 'User', 'Role', 'Category', 'Action', 'Record'], rows: audit().map(a => [fmtT(a.d), a.who, a.role, kind(a), a.act, a.rec]) });
  A.pages.audit = {
    title: 'Audit log', group: 'Oversight', perm: 'audit.view',
    render() {
      const f = A.F.audit ||= {}, L = audit(), roles = [...new Set(A.S.audit.map(a => a.role))].sort();
      return A.ph('Oversight', 'Audit log', 'Every sign-in, view, change, approval and export, with the user and time. Entries cannot be edited or deleted.', A.exportBtns('audit|audit.export'))
        + `<section class="card"><div class="filters"><div class="f search">${A.ic('search')}<input data-f="audit.q" value="${esc(f.q || '')}" placeholder="Search user, action or record ID"></div>${A.fld('Category', `<select data-f="audit.kind">${A.opt(['Workflow', 'Administration', 'Access', 'Export', 'View'], f.kind, 'All')}</select>`)}${A.fld('Role', `<select data-f="audit.role">${A.opt(roles, f.role, 'All roles')}</select>`)}${A.fld('From', `<input type="date" data-f="audit.from" value="${esc(f.from || '')}">`)}${A.fld('To', `<input type="date" data-f="audit.to" value="${esc(f.to || '')}">`)}</div>
        ${A.table({ id: 'audit', rows: L, size: 20, cols: [{ l: 'When', v: a => a.d, r: a => `<span class="nowrap sm">${fmtT(a.d)}</span>` }, { l: 'User', v: a => a.who, r: a => A.who(a.who, a.role) }, { l: 'Category', v: kind, r: a => A.chip(kind(a), kind(a) === 'Access' ? 'info' : kind(a) === 'Administration' ? 'gold' : kind(a) === 'Export' ? 'warn' : 'plain') }, { l: 'Action', r: a => esc(a.act) }, { l: 'Record', v: a => a.rec, r: a => { const t = A.S.th.find(x => x.id === a.rec), pr = A.S.rp?.find(x => x.id === a.rec); if (pr) return `<a class="mono" href="#project/${pr.key}">${esc(a.rec)}</a>`; return t ? `<a class="mono" href="#thesis/${t.en}">${esc(a.rec)}</a>` : `<span class="mono mut">${esc(a.rec)}</span>`; } }] })}</section>`;
    }
  };

  /* ---------- Reports ---------- */
  const RP = [['status', 'Status by department'], ['committee', 'Committee workload and turnaround'], ['compliance', 'Overdue and compliance'], ['completion', 'Completion by batch'], ['guides', 'Guide load']];
  const T = () => { const f = A.F.rep ||= {}; return A.visible().filter(t => (!f.d || t.dept === f.d) && (!f.b || t.batch.startsWith(f.b))); };
  const days = (a, b) => Math.round((A.loc(A.dOf(b)) - A.loc(A.dOf(a))) / 864e5);
  const REPORTS = {
    status() { const L = T(), D = [...new Set(L.map(t => t.dept))].sort(), cols = [...A.STEPS.slice(1).map(s => s.name), 'Completed']; return { head: ['Department', ...cols, 'Total'], rows: D.map(d => { const x = L.filter(t => t.dept === d); return [d, ...A.STEPS.slice(1).map((s, i) => x.filter(t => t.step === i + 1).length), x.filter(t => t.step >= 10).length, x.length]; }).concat([['Total', ...A.STEPS.slice(1).map((s, i) => L.filter(t => t.step === i + 1).length), L.filter(t => t.step >= 10).length, L.length]]) }; },
    committee() {
      const L = T(); return {
        head: ['Committee', 'Members', 'Assigned (all time)', 'In review now', 'Decisions given', 'Average days from version to decision', 'Changes requested', 'Recommended for presentation'], rows: Object.keys(A.S.m.com).map(c => {
          const x = L.filter(t => t.committee === c), turn = []; let rev = 0, ok = 0;
          x.forEach(t => Object.entries(t.dec).forEach(([v, o]) => { const doc = t.docs.protocol[v - 1]; Object.entries(o).forEach(([r, k]) => { k === 'ok' ? ok++ : rev++; const cm = t.com.filter(cc => cc.r === r && cc.v === +v).map(cc => cc.d).sort().pop(); if (doc && cm) turn.push(Math.max(0, days(doc.d, cm))); }); }));
          return [c, A.COM(c).length, x.length, x.filter(t => t.step === 2 && t.ss === 'review').length, ok + rev, turn.length ? (turn.reduce((a, b) => a + b, 0) / turn.length).toFixed(1) : '—', rev, ok];
        })
      };
    },
    compliance() {
      const R = [];
      T().forEach(t => {
        if (t.step === 2 && t.ss === 'review' && A.since(A.lastVD(t)) > Math.max(...A.revDays())) R.push([t.id, t.name, t.dept, 'Committee review overdue', A.fmt(A.lastVD(t)), A.since(A.lastVD(t)) + ' days waiting', 'Committee ' + t.committee]);
        if (t.step === 4 && ['open', 'revise'].includes(t.ss) && A.until(t.finDue) < 0) R.push([t.id, t.name, t.dept, 'Revised protocol overdue', fmt(t.finDue), -A.until(t.finDue) + ' days late', 'Student']);
        if (t.step === 8 && t.ss === 'review' && A.until(t.hardDue) < 0) R.push([t.id, t.name, t.dept, 'Hard copies overdue', fmt(t.hardDue), -A.until(t.hardDue) + ' days late', 'Student']);
        if (t.step === 7) t.reps.filter(r => r.s === 'draft' && A.until(r.due) < 0).forEach(r => R.push([t.id, t.name, t.dept, `Progress report ${r.n} overdue`, fmt(r.due), -A.until(r.due) + ' days late', 'Student']));
        if (['open', 'revise'].includes(t.ss) && t.step < 10 && A.since(t.upd) >= +A.S.cfg.idle) R.push([t.id, t.name, t.dept, 'No change on the student’s turn', fmt(t.upd), A.since(t.upd) + ' days', 'Student']);
      });
      return { head: ['Thesis ID', 'Student', 'Department', 'Issue', 'Since or due', 'Delay', 'With'], rows: R };
    },
    completion() { const L = T(), B = [...new Set(L.map(t => t.batch))].sort(); return { head: ['Batch', 'Theses', 'Protocol approved (RRB)', 'IEC approved', 'Final submitted', 'Certificates issued', 'Completion rate'], rows: B.map(b => { const x = L.filter(t => t.batch === b); return [b, x.length, x.filter(t => t.rrb).length, x.filter(t => t.iec).length, x.filter(t => t.finalSub).length, x.filter(t => t.cert).length, Math.round(x.filter(t => t.cert).length / x.length * 100) + '%']; }) }; },
    guides() { const L = T(); return { head: ['Guide', 'Department', 'Students as guide', 'As co-guide', 'Active', 'Reports waiting', 'Completed'], rows: A.S.m.guides.map(g => { const x = L.filter(t => t.guide === g.n); return [g.n, g.dept, x.length, L.filter(t => t.coguide === g.n).length, x.filter(t => t.step < 10).length, x.filter(t => t.step === 7 && t.ss === 'review').length, x.filter(t => t.step >= 10).length]; }).filter(r => r[2] + r[3]) }; }
  };
  Object.keys(REPORTS).forEach(k => { A.EXPORTS['rep-' + k] = () => { const r = REPORTS[k](), f = A.F.rep || {}; return { title: RP.find(x => x[0] === k)[1], sub: [f.d, f.b && 'Batch ' + f.b].filter(Boolean).join(' · ') || 'All departments and batches', ...r }; }; });
  A.pages.reports = {
    title: 'Reports', group: 'Oversight', perm: 'reports.view', crumb: a => (RP.find(x => x[0] === a[0]) || RP[0])[1],
    render([k = 'status']) {
      const f = A.F.rep ||= {}, r = REPORTS[k](), batches = [...new Set(A.S.th.map(t => t.batch.slice(0, 4)))].sort().reverse();
      const L = T(), done = L.filter(t => t.cert), avg = done.length ? Math.round(done.reduce((s, t) => s + days(t.reg, t.cert.d), 0) / done.length) : 0;
      return A.ph('Oversight', 'Reports', 'Standard reports for the Research Cell, RRB and Dean Research. Filter, then export to Excel or PDF.', A.exportBtns('rep-' + k + '|reports.export'))
        + `<div class="kpis" style="margin-bottom:18px">${A.kpi('Theses in report', L.length)}${A.kpi('Completed', done.length, done.length ? `Average ${avg} days from registration` : '')}${A.kpi('Overdue items', REPORTS.compliance().rows.length, '', { dot: 'var(--bad)' })}${A.kpi('In committee review', L.filter(t => t.step === 2).length)}</div>`
        + `<div class="tabs">${RP.map(([x, l]) => `<a href="#reports/${x}" aria-selected="${x === k}">${l}</a>`).join('')}</div>`
        + `<section class="card"><div class="filters">${A.fld('Department', `<select data-f="rep.d">${A.opt(A.S.m.depts.map(d => d.n), f.d, 'All departments')}</select>`)}${A.fld('Batch starting', `<select data-f="rep.b">${A.opt(batches, f.b, 'All batches')}</select>`)}</div><div class="tw"><table class="t"><thead><tr>${r.head.map((h, i) => `<th${i ? ' class="right"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${r.rows.map((row, ri) => `<tr${k === 'status' && ri === r.rows.length - 1 ? ' style="font-weight:600;background:#faf8f3"' : ''}>${row.map((c, i) => `<td${i && typeof c === 'number' ? ' class="right"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('') || `<tr><td class="empty" colspan="${r.head.length}">Nothing to report</td></tr>`}</tbody></table></div></section>`;
    }
  };
})(window.A);
