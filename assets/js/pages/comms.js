/* Emails, reminder engine, personal inbox and profile */
(function (A) {
  'use strict';
  const { esc, fmt, fmtT } = A;
  const tpl = k => A.S.m.tpl.find(t => t.k === k)?.n || 'Message';

  A.EXPORTS.mail = () => ({ title: 'Email outbox', head: ['Sent', 'To', 'Subject', 'Template', 'Record'], rows: outbox().map(([m]) => [fmtT(m.d), m.to, m.subj, tpl(m.k), m.rec]) });
  const outbox = () => { const f = A.F.mail ||= {}, q = (f.q || '').toLowerCase(); return A.S.mail.map((m, i) => [m, i]).filter(([m]) => (!f.k || m.k === f.k) && (!q || (m.to + m.subj + m.rec).toLowerCase().includes(q))); };

  A.pages.emails = {
    title: 'Emails and reminders', group: 'Communication', perm: 'notification.view', crumb: a => a[0] === 'reminders' ? 'Reminders' : a[0] === 'compose' ? 'Compose' : 'Outbox',
    render([tab = 'outbox']) {
      const due = A.dueReminders(), f = A.F.mail ||= {};
      const tabs = [['outbox', 'Outbox'], ...(A.can('notification.administer') ? [['reminders', `Reminder engine${due.length ? ` (${due.length})` : ''}`]] : []), ...(A.can('notification.create') ? [['compose', 'Compose']] : [])];
      let body = '';
      if (tab === 'outbox') body = `<section class="card"><div class="filters"><div class="f search">${A.ic('search')}<input data-f="mail.q" value="${esc(f.q || '')}" placeholder="Search recipient, subject or record"></div>${A.fld('Template', `<select data-f="mail.k">${A.opt(A.S.m.tpl.map(t => [t.k, t.n]), f.k, 'All templates')}</select>`)}</div>
        ${A.table({ id: 'mail', rows: outbox(), size: 15, click: { act: 'mailView', v: ([, i]) => i }, cols: [{ l: 'Sent', v: ([m]) => m.d, r: ([m]) => `<span class="nowrap">${fmtT(m.d)}</span>` }, { l: 'To', v: ([m]) => m.to, r: ([m]) => esc(m.to) }, { l: 'Subject', r: ([m]) => `<b class="b">${esc(m.subj)}</b>` }, { l: 'Template', r: ([m]) => A.chip(tpl(m.k), 'plain') }, { l: 'Record', r: ([m]) => `<span class="mono">${esc(m.rec)}</span>` }] })}</section>`;
      if (tab === 'reminders') {
        const c = A.S.cfg;
        body = `<div class="main-side"><div class="stack">${A.card('Reminders due now', due.length ? A.table({ id: 'due', rows: due, foot: false, size: 100, cols: [{ l: 'Type', r: r => A.chip(r.type, r.type === 'Reviewer' ? 'info' : r.type === 'Hard copy' ? 'warn' : r.href ? 'navy' : 'gold') }, { l: 'To', r: r => esc(A.seesNames() || r.type !== 'Reviewer' ? r.to : A.alias(r.th, r.to)) }, { l: 'Record', r: r => `<a href="${r.href || '#thesis/' + r.th.en}">${esc(r.th.id)}</a>` }, { l: 'Why', r: r => `<span class="sm">${esc(r.why)}</span>` }] }) : A.empty('No reminders due', 'Everything has been reminded at the configured intervals.'), { p0: true, acts: due.length ? A.btn(`Send all ${due.length}`, 'sendRem', '', 'gold', 'send') : '' })}
          ${A.card('Sent reminders', A.table({ id: 'sent', rows: A.S.sent, size: 10, empty: 'No reminders sent yet', cols: [{ l: 'Sent', v: s => s.d, r: s => fmtT(s.d) }, { l: 'Type', r: s => esc(s.type) }, { l: 'To', r: s => esc(s.to) }, { l: 'Record', r: s => `<span class="mono">${esc(s.rec)}</span>` }, { l: 'Reason', r: s => `<span class="sm">${esc(s.why)}</span>` }, { l: 'By', r: s => esc(s.by) }] }), { p0: true })}</div>
          <div class="stack">${A.card('Schedule', A.dl([['Reviewer reminders', `Days ${A.revDays().join(', ')} after a version reaches the committee`], ['Student reminder', `After ${c.idle} days with no change on the student’s turn`], ['Hard-copy alerts', `${c.hardAlert} days before the due date, and when overdue`], ['Progress reports', 'From 14 days before the due date'], ['Presentations', '2 days before'], ['Research projects', `Quarterly updates 10 days before due, ethics renewals ${A.S.rm?.rag.ethicsWarn} days before expiry, UC/SE ${A.S.rm?.rag.ucWarn} days before due, overdue milestones, HOD verifications waiting 7 days`], ['Automatic sending', c.auto ? A.chip('On, when an administrator signs in', 'ok') : A.chip('Off, send manually', 'plain')]]), { acts: A.can('settings.edit') ? '<a class="btn ghost sm" href="#settings/reminders">Change</a>' : '' })}
          <div class="note info sm">In the live system a scheduled job runs this check every morning. In the prototype it runs when you open this page.</div></div></div>`;
      }
      if (tab === 'compose') body = `<div class="main-side">${A.card('New message', `<form class="stack" data-form="compose" novalidate><div class="fg">${A.fld('Send to', A.sel('grp', [['one', 'One thesis record'], ['stage', 'All students at a stage'], ['dept', 'All students of a department'], ['guides', 'All guides with active students'], ['coms', 'All committee members']], 'one', null))}${A.fld('Thesis (for one record)', A.sel('en', A.visible().map(t => [t.en, `${t.name} · ${t.id}`]), '', 'Select'))}${A.fld('Stage', A.sel('stage', A.STEPS.map((s, i) => [i, s.name]).slice(1), '', 'Any'))}${A.fld('Department', A.sel('dept', A.S.m.depts.map(d => d.n), '', 'Any'))}${A.fld('Message', A.area('msg', '', 'rows="6"'), 'Sent with the “Status update” template', 'w')}</div><div class="acts"><button class="btn">${A.ic('send')}Send</button></div></form>`)}<div class="note gold sm"><b>One-way communication</b><span>Students receive these by email and cannot reply to reviewers through the portal. Reviewer names are never included.</span></div></div>`;
      return A.ph('Communication', 'Emails and reminders', 'Every email the portal sends is kept here with its record. Templates are edited in Master data.', tab === 'outbox' ? A.exportBtns('mail|reports.export') : '')
        + `<div class="tabs">${tabs.map(([k, l]) => `<a href="#emails/${k}" aria-selected="${k === tab}">${l}</a>`).join('')}</div>` + body;
    }
  };
  A.act.sendRem = () => { const d = A.dueReminders(); A.sendReminders(d); A.after(`${A.plural(d.length, 'reminder')} sent`); };
  A.form.compose = (f, d) => {
    if (!A.need(f, d, ['msg'])) return;
    let to = [];
    const T = A.visible().filter(t => !t.archived && t.step < 10);
    if (d.grp === 'one') { if (!d.en) return A.invalid(f, { en: 'Choose a thesis' }); const t = A.byEn(d.en); to = [[t.name, t]]; }
    if (d.grp === 'stage') to = T.filter(t => !d.stage || t.step === +d.stage).map(t => [t.name, t]);
    if (d.grp === 'dept') to = T.filter(t => !d.dept || t.dept === d.dept).map(t => [t.name, t]);
    if (d.grp === 'guides') to = [...new Set(T.map(t => t.guide).filter(Boolean))].map(n => [n, null]);
    if (d.grp === 'coms') to = Object.values(A.S.m.com).flat().map(n => [n, null]);
    if (!to.length) return A.toast('No recipients match', true);
    A.confirm(`Send to ${A.plural(to.length, 'recipient')}?`, esc(to.slice(0, 6).map(x => x[0]).join(', ') + (to.length > 6 ? ` and ${to.length - 6} more` : '')), () => { to.forEach(([n, t]) => A.mail('status', n, t, { msg: d.msg.trim() })); A.log(`Message sent to ${A.plural(to.length, 'recipient')}`); A.after('Message sent'); A.go('emails/outbox'); }, { label: 'Send' });
  };

  /* ---------- Personal inbox ---------- */
  A.pages.inbox = {
    title: 'My inbox', group: 'Account',
    render() {
      const me = A.me().name, L = A.S.mail.map((m, i) => [m, i]).filter(([m]) => m.to === me);
      return A.ph('Account', 'My inbox', 'Emails the portal sent to you.', L.some(([m]) => !m.r) ? A.btn('Mark all as read', 'readAll', '', 'ghost') : '')
        + A.card('', L.length ? `<ul class="rows">${L.map(([m, i]) => `<li><span class="ic ${m.r ? '' : 'gold'}">${A.ic('mail')}</span><div class="body"><span>${m.r ? '' : A.chip('New', 'gold') + ' '}<b>${esc(m.subj)}</b></span><span class="meta">${fmtT(m.d)}${m.rec ? ' · ' + esc(m.rec) : ''}</span></div><button class="btn ghost sm" data-act="mailView" data-v="${i}">Open</button></li>`).join('')}</ul>` : A.empty('No emails yet'), { p0: true });
    }
  };
  A.act.readAll = () => { A.S.mail.forEach(m => { if (m.to === A.me().name) m.r = 1; }); A.after(); };

  /* ---------- Profile and security ---------- */
  A.pages.profile = {
    title: 'Profile and security', group: 'Account',
    render() {
      const u = A.me(), r = A.myRole(), trusted = localStorage.getItem('aiims-trust-' + u.email) === '1';
      const perms = A.RESOURCES.filter(x => x.k).map(x => [x.n, Object.keys(x.a).filter(a => r.perms.includes(x.k + '.' + a))]).filter(x => x[1].length);
      return A.ph('Account', esc(u.name), esc(u.desig || r.name))
        + `<div class="g2"><div class="stack">${A.card('Account', A.dl([['Email', esc(u.email)], ['Role', esc(r.name)], ['Data scope', A.SCOPES[r.scope][0] + (r.scope === 'department' ? ': ' + esc(u.dept) : '')], ['Department', esc(u.dept)], ['Last sign-in', fmtT(u.last)], ['Two-step verification', r.mfa && A.S.cfg.mfa ? A.chip('Required for your role', 'ok') : A.chip('Not required', 'plain')]]))}
          ${A.card('What your role can do', `<ul class="rows" style="margin:-16px -18px">${perms.map(([n, a]) => `<li><span class="ic ok">${A.ic('check')}</span><div class="body"><b>${esc(n)}</b><span class="meta">${a.map(x => A.ACTIONS.find(y => y[0] === x)[1]).join(', ')}</span></div></li>`).join('')}</ul>`)}</div>
          <div class="stack">${A.card('Change password', `<form class="stack" data-form="pw" novalidate>${A.fld('Current password', '<input name="a" type="password" autocomplete="current-password">')}${A.fld('New password', '<input name="b" type="password" autocomplete="new-password">', `At least ${A.S.cfg.pwMin} characters`)}${A.fld('Repeat new password', '<input name="c" type="password" autocomplete="new-password">')}<div><button class="btn">Change password</button></div></form>`)}
          ${A.card('Trusted browser', `<p class="sm">${trusted ? 'This browser skips the one-time code for 30 days.' : 'This browser asks for a one-time code at each sign-in.'}</p>${trusted ? `<div style="margin-top:10px">${A.btn('Forget this browser', 'untrust', '', 'ghost')}</div>` : ''}`)}</div></div>`;
    }
  };
  A.form.pw = (f, d) => {
    const u = A.me(); if (d.a !== u.pw) return A.invalid(f, { a: 'The current password is wrong' });
    if ((d.b || '').length < +A.S.cfg.pwMin) return A.invalid(f, { b: `Use at least ${A.S.cfg.pwMin} characters` });
    if (d.b !== d.c) return A.invalid(f, { c: 'The passwords do not match' });
    u.pw = d.b; A.log('Password changed'); A.after('Password changed');
  };
  A.act.untrust = () => { localStorage.removeItem('aiims-trust-' + A.me().email); A.after('This browser will ask for a code next time'); };
})(window.A);
