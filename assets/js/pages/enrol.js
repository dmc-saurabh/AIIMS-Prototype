/* Student enrolment: enrol one by one or from Excel, send invitations, track activation */
(function (A) {
  'use strict';
  const { esc, fmt, fmtT, day } = A;
  const studentUrl = () => new URL('../student/', location.href).href;
  const accOf = d => A.S.acc.find(a => a.en === d.en);
  const tempPw = () => 'Welcome@' + String(1000 + Math.floor(Math.random() * 9000));

  /* Status of one enrolled student */
  A.invStatus = d => {
    const a = accOf(d);
    if (a) return { k: 'active', t: 'Activated', c: 'ok', sub: a.created ? 'Profile completed ' + fmt(a.created) : 'Account active' };
    if (d.inv?.st === 'sent' && A.until(d.inv.exp) < 0) return { k: 'expired', t: 'Invitation expired', c: 'bad', sub: 'Expired ' + fmt(d.inv.exp) };
    if (d.inv?.st === 'sent') return { k: 'sent', t: 'Invited', c: 'gold', sub: `Sent ${fmt(d.inv.d)}${d.inv.n > 1 ? ` (${d.inv.n} times)` : ''} · valid to ${fmt(d.inv.exp)}` };
    if (d.inv?.st === 'cancelled') return { k: 'cancelled', t: 'Invitation cancelled', c: 'plain', sub: 'Cancelled ' + fmt(d.inv.cd) };
    if (!d.email) return { k: 'noemail', t: 'No email', c: 'plain', sub: 'Add an email to invite' };
    return { k: 'none', t: 'Not invited', c: 'info', sub: 'Ready to invite' };
  };

  /* Send (or resend) the invitation email with a temporary password */
  A.invite = (d, quiet) => {
    const resend = !!d.inv, pw = tempPw(), exp = A.addD(day(0), 14);
    d.inv = { st: 'sent', pw, d: A.stamp(), exp, by: A.me()?.name || 'System', n: (d.inv?.n || 0) + 1 };
    A.mail('invite', d.name, { id: d.en, name: d.name }, { course: d.course, en: d.en, email: d.email, pw, exp: fmt(exp), link: studentUrl() });
    if (!quiet) A.log(`Invitation ${resend ? 'resent' : 'sent'} to ${d.name} (${d.email})`, { id: d.en });
    return A.S.mail[0];
  };

  const rows = () => {
    const f = A.F.enrol ||= {}, q = (f.q || '').toLowerCase(), deps = A.myRole().scope === 'department' ? [A.me().dept] : null;
    return A.S.dean.filter(d => (!deps || deps.includes(d.dept)) && (!f.dept || d.dept === f.dept) && (!f.batch || d.batch === f.batch) && (!f.s || A.invStatus(d).k === f.s) && (!q || [d.en, d.name, d.email, d.phone].join(' ').toLowerCase().includes(q)));
  };
  A.EXPORTS.enrol = () => ({ title: 'Student enrolment and invitations', head: ['Enrolment', 'Name', 'Email', 'Mobile', 'Department', 'Course', 'Batch', 'Status', 'Invitation sent', 'Valid to', 'Times sent'], rows: rows().map(d => { const s = A.invStatus(d); return [d.en, d.name, d.email, d.phone, d.dept, d.course, d.batch, s.t, fmtT(d.inv?.d), fmt(d.inv?.exp), d.inv?.n || 0]; }) });

  A.pages.enrol = {
    title: 'Student enrolment', group: 'Thesis workflow', perm: 'enrol.view', mod: 1,
    render() {
      const f = A.F.enrol ||= {}, all = rows.call(null), L = all, C = A.can('enrol.create'), E = A.can('enrol.edit');
      const base = A.S.dean.filter(d => A.myRole().scope !== 'department' || d.dept === A.me().dept), n = k => base.filter(d => A.invStatus(d).k === k).length;
      const ready = base.filter(d => A.invStatus(d).k === 'none');
      const batches = [...new Set(A.S.dean.map(d => d.batch))].sort().reverse();
      const kp = [['', 'Enrolled', base.length, 'On the Dean’s list', ''], ['none', 'Not invited', n('none'), 'Have an email, not invited', 'var(--info)'], ['sent', 'Invited', n('sent'), 'Waiting for the student', 'var(--gold)'], ['expired', 'Expired', n('expired'), 'Resend the invitation', 'var(--bad)'], ['active', 'Activated', n('active'), 'Profile completed', 'var(--ok)']];
      return A.ph('Thesis workflow', 'Student enrolment', 'Enrol postgraduate students one by one or from an Excel file. Each student gets an email invitation, signs in with it and completes their profile.', `${A.exportBtns('enrol|enrol.export')}${C ? `<a class="btn ghost" href="#import/students">${A.ic('upload')}Import from Excel</a>${A.btn('Enrol a student', 'enrolDlg', '', '', 'plus')}` : ''}`)
        + `<div class="kpis" style="margin-bottom:18px">${kp.map(([k, l, v, d, dot]) => A.kpi(l, v, d, { act: 'enrolF', val: k, pressed: (f.s || '') === k, dot })).join('')}</div>`
        + (C && ready.length ? `<div class="note info sm" style="margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><span>${A.plural(ready.length, 'student')} ${ready.length === 1 ? 'has' : 'have'} an email but no invitation yet.</span>${A.btn(`Invite all ${ready.length}`, 'inviteAll', '', 'sm', 'send')}</div>` : '')
        + `<section class="card"><div class="filters"><div class="f search">${A.ic('search')}<input data-f="enrol.q" value="${esc(f.q || '')}" placeholder="Search enrolment, name, email or mobile"></div>
          ${A.fld('Department', `<select data-f="enrol.dept">${A.opt(A.S.m.depts.map(d => d.n), f.dept, 'All')}</select>`)}
          ${A.fld('Batch', `<select data-f="enrol.batch">${A.opt(batches, f.batch, 'All')}</select>`)}
          ${A.fld('Status', `<select data-f="enrol.s">${A.opt([['none', 'Not invited'], ['sent', 'Invited'], ['expired', 'Expired'], ['active', 'Activated'], ['noemail', 'No email'], ['cancelled', 'Cancelled']], f.s, 'Any')}</select>`)}</div>
          ${A.table({ id: 'enrol', rows: L, size: 15, cols: [
            { l: 'Enrolment', v: d => d.en, r: d => `<span class="mono">${esc(d.en)}</span>` },
            { l: 'Student', v: d => d.name, r: d => `<b class="b">${esc(d.name)}</b><br><span class="sm mut">${esc(d.email || 'No email')}${d.phone ? ' · ' + esc(d.phone) : ''}</span>` },
            { l: 'Course', v: d => d.dept, r: d => `${esc(d.course)}<br><span class="sm mut">${esc(d.dept)}</span>` },
            { l: 'Batch', v: d => d.batch, r: d => `<span class="sm">${esc(d.batch)}</span>` },
            { l: 'Status', v: d => A.invStatus(d).k, r: d => { const s = A.invStatus(d); return `${A.chip(s.t, s.c)}<br><span class="xs mut">${esc(s.sub)}</span>`; } },
            { l: '', r: d => { const s = A.invStatus(d), B = []; if (s.k === 'active') B.push(A.S.th.some(t => t.en === d.en) ? `<a class="btn ghost sm" href="#thesis/${esc(d.en)}">Thesis</a>` : '');
              else { if (C && s.k === 'none') B.push(A.btn('Invite', 'invite1', d.en, 'sm', 'send')); if (E && ['sent', 'expired', 'cancelled'].includes(s.k)) B.push(A.btn('Resend', 'invite1', d.en, 'ghost sm')); if (d.inv?.st === 'sent') B.push(A.btn('Email', 'invMail', d.en, 'ghost sm')); if (E) B.push(A.btn('Edit', 'enrolDlg', d.en, 'ghost sm')); if (E && s.k === 'sent') B.push(A.btn('Cancel', 'invCancel', d.en, 'link sm')); }
              return `<div class="acts" style="justify-content:flex-end">${B.join('')}</div>`; } }] })}</section>`;
    }
  };
  A.act.enrolF = v => { (A.F.enrol ||= {}).s = (A.F.enrol.s || '') === v ? '' : v; A.render(); };

  /* Enrol or edit one student */
  A.act.enrolDlg = en => {
    const d = A.S.dean.find(x => x.en === en), yr = A.YR, next = `PG${yr}-${String(Math.max(0, ...A.S.dean.filter(x => x.en.startsWith('PG' + yr)).map(x => +x.en.slice(-4))) + 1).padStart(4, '0')}`;
    const x = d || { en: next, batch: `${yr} to ${yr + 3}` }, act = d && accOf(d);
    A.modal({ title: d ? 'Edit enrolled student' : 'Enrol a student', sub: d ? esc(d.en) : 'The student is added to the Dean’s list and can be invited at once', form: 'enrol',
      body: `<input type="hidden" name="old" value="${esc(en || '')}"><div class="fg">
        ${A.fld('Enrolment number', A.inp('en', x.en, `autocomplete="off" ${d ? 'readonly' : ''}`), d ? 'Cannot be changed' : 'Format PG2026-0001. The next free number is filled in.')}
        ${A.fld('Full name', A.inp('name', x.name || '', 'placeholder="Dr. First Last" autocomplete="off"'))}
        ${A.fld('Email', A.inp('email', x.email || '', 'type="email" autocomplete="off"'), 'The invitation goes here. The student signs in with it.')}
        ${A.fld('Mobile', A.inp('phone', x.phone || '', 'inputmode="tel" autocomplete="off"'), 'Optional')}
        ${A.fld('Department', A.sel('dept', A.S.m.depts.filter(z => z.active !== false).map(z => [z.n, `${z.n} · ${z.course}`]), x.dept, 'Select'))}
        ${A.fld('Batch', A.inp('batch', x.batch))}
        </div>${act ? '<div class="note sm" style="margin-top:12px">This student has already activated their account. Changes here update the Dean’s list only.</div>' : `<label class="ck" style="margin-top:14px"><input type="checkbox" name="inv" ${d ? (d.inv?.st === 'sent' ? '' : 'checked') : 'checked'}> ${d?.inv?.st === 'sent' ? 'Send a fresh invitation (the old password stops working)' : 'Send the invitation email now'}</label>`}`,
      foot: `<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">${A.ic('check')}${d ? 'Save' : 'Enrol student'}</button>` });
  };
  A.form.enrol = (f, d) => {
    const en = d.en.trim().toUpperCase(), em = d.email.trim().toLowerCase(), e = {}, old = d.old && A.S.dean.find(x => x.en === d.old);
    if (!/^PG\d{4}-\d{4}$/.test(en)) e.en = 'Use the format PG2026-0001'; else if (!old && A.S.dean.some(x => x.en === en)) e.en = 'This enrolment number is already on the list';
    if (d.name.trim().length < 3) e.name = 'Enter the full name';
    if (!/^\S+@\S+\.\S+$/.test(em)) e.email = 'Enter a valid email'; else if (A.S.dean.some(x => x.email === em && x !== old) || A.S.acc.some(a => a.mail === em && a.en !== en) || A.S.staff.some(s => s.email === em)) e.email = 'This email is already used by another account';
    if (d.phone.trim() && !/^[+\d][\d\s-]{7,15}$/.test(d.phone.trim())) e.phone = 'Enter a valid mobile number';
    if (!d.dept) e.dept = 'Choose a department'; if (!d.batch.trim()) e.batch = 'Enter the batch';
    if (Object.keys(e).length) return A.invalid(f, e);
    const D = A.S.m.depts.find(z => z.n === d.dept), x = old || {};
    Object.assign(x, { en, name: d.name.trim(), email: em, phone: d.phone.trim(), dept: d.dept, course: D.course, batch: d.batch.trim() });
    if (!old) { A.S.dean.push(x); A.log(`Student enrolled: ${x.name} (${en})`, { id: en }); } else A.log(`Enrolment details changed: ${x.name} (${en})`, { id: en });
    if (d.inv) { const m = A.invite(x); A.save(); A.render(); sentDlg(x, m); }
    else A.after(old ? 'Saved' : 'Student enrolled. Invite them when ready.');
  };

  /* Confirmation that shows the email exactly as the student receives it */
  function sentDlg(d, m) {
    A.modal({ title: 'Invitation sent', sub: `${esc(d.name)} · ${esc(d.en)}`, size: 'wide',
      body: `<div class="note ok" style="margin-bottom:14px"><b>✓ Email sent to ${esc(d.email)}</b><span>The student signs in to the student portal with this email and the temporary password, then completes their profile. The invitation is valid for 14 days.</span></div>
        <div class="card" style="box-shadow:none"><div class="card-b"><div class="sm mut" style="margin-bottom:8px">To: <b style="color:var(--ink)">${esc(d.name)} &lt;${esc(d.email)}&gt;</b><br>Subject: <b style="color:var(--ink)">${esc(m.subj)}</b></div><pre class="mailb" style="margin:0">${esc(m.body)}</pre></div></div>
        <div class="note gold sm" style="margin-top:14px"><b>Prototype demo</b><span>Open the student portal and sign in with <b>${esc(d.email)}</b> and <b>${esc(d.inv.pw)}</b> to see what the student sees.</span></div>`,
      foot: `<a class="btn ghost" href="../student/" target="_blank" rel="noopener">${A.ic('home')}Open student portal</a><span class="grow"></span>${A.can('enrol.create') ? A.btn('Enrol another', 'enrolDlg', '', 'ghost', 'plus') : ''}<button class="btn" data-act="close">Done</button>` });
  }
  A.act.invite1 = en => { const d = A.S.dean.find(x => x.en === en); if (!d.email) return A.toast('Add an email first', 1); const m = A.invite(d); A.save(); A.render(); sentDlg(d, m); };
  A.act.invMail = en => { const i = A.S.mail.findIndex(m => m.k === 'invite' && m.rec === en); if (i >= 0) A.act.mailView(i); };
  A.act.invCancel = en => { const d = A.S.dean.find(x => x.en === en); A.confirm('Cancel invitation?', `${esc(d.name)} can no longer sign in with the emailed password. You can send a new invitation later.`, () => { d.inv.st = 'cancelled'; d.inv.cd = day(0); A.log(`Invitation cancelled for ${d.name}`, { id: en }); A.after('Invitation cancelled'); }, { danger: true, label: 'Cancel invitation' }); };
  A.act.inviteAll = () => { const L = rows().filter(d => A.invStatus(d).k === 'none'); A.confirm(`Send ${A.plural(L.length, 'invitation')}?`, 'Each student gets an email with a temporary password, valid for 14 days.', () => { L.forEach(d => A.invite(d, true)); A.log(`${A.plural(L.length, 'invitation')} sent in bulk`); A.after(`${A.plural(L.length, 'invitation')} sent`); }, { label: 'Send invitations' }); };
})(window.A);
