/* One thesis record: tabs, workflow action panel and the reviewer workspace */
(function (A) {
  'use strict';
  const { esc, fmt, fmtT, day } = A;
  const KIND = { protocol: 'Thesis protocol', ppt: 'Presentation', final: 'Final thesis' };
  A.KIND = KIND;
  const get = en => { const t = A.byEn(en); return t && A.visible().includes(t) ? t : null; };
  const nf = () => A.empty('Record not found', 'It may be outside your access scope.');

  /* ---------- Document viewer (PDF copy of Word and PowerPoint files) ---------- */
  A.docPages = (th, k, d) => {
    const L = n => Array.from({ length: n }, (_, i) => `<div class="ln" style="width:${88 - ((i * 37) % 30)}%"></div>`).join('');
    if (k === 'ppt') return [th.title, 'Background and aims', 'Methods', 'Expected outcome'].map((t, i) => `<div class="pg sl"><h4>${esc(t)}</h4>${i ? L(4) : `<p>${esc(th.name)} · Guide ${esc(th.guide)}</p><p>${esc(th.id)} · version ${d.v}</p>`}</div>`).join('');
    const head = `<p class="ft" style="margin:0">AIIMS Rishikesh · ${esc(KIND[k])} · ${esc(th.id)} · version ${d.v}</p>`;
    return `<div class="pg">${head}<h4>${esc(th.title || 'Untitled')}</h4><p>Candidate: ${esc(th.name)} · ${esc(th.course)}<br>Guide: ${esc(th.guide)}${th.coguide ? ' · Co-guide: ' + esc(th.coguide) : ''}</p><p><b>Summary.</b> ${esc(th.desc)}</p>${L(10)}<p class="ft">Page 1</p></div><div class="pg">${head}<p><b>Methods</b></p>${L(8)}<p><b>Ethics</b></p>${L(5)}<p class="ft">Page 2</p></div>`;
  };
  A.act.viewDoc = v => {
    const [en, k, n] = v.split('|'), th = A.byEn(en), d = th.docs[k][n - 1];
    A.log(`Viewed ${KIND[k].toLowerCase()} version ${n}`, th); A.save();
    A.modal({ title: `${KIND[k]}, version ${d.v}`, sub: `${esc(d.n)} · ${d.s} · uploaded ${fmtT(d.d)} by ${esc(d.by)} · ${/\.pdf$/i.test(d.n) ? 'Original PDF' : 'Shown as a PDF copy, original kept'}`, size: 'wide', body: `<div class="pdfv">${A.docPages(th, k, d)}</div>`, foot: `<span class="mut sm grow">✓ Virus scan clean · Private storage · Access logged</span><button class="btn ghost" data-act="origDl">${A.ic('dl')}Download original</button><button class="btn" data-act="close">Close</button>` });
  };
  A.act.origDl = () => A.toast('The prototype keeps file names only, so there is nothing to download');
  A.docList = (th, ks) => {
    const L = ks.flatMap(k => [...th.docs[k]].reverse().map(d => `<li><span class="ic">${A.ic(k === 'ppt' ? 'chart' : 'file')}</span><div class="body"><span><b>${KIND[k]}, version ${d.v}</b> ${d.v === th.docs[k].length ? A.chip('Latest', 'ok plain') : ''}</span><span class="meta">${esc(d.n)} · ${esc(d.s)} · ${fmtT(d.d)} · by ${esc(d.by)}</span><span class="meta">✓ Virus scan clean · ${/\.pdf$/i.test(d.n) ? 'PDF original' : 'PDF copy for viewing, original kept'}</span></div><button class="btn ghost sm" data-act="viewDoc" data-v="${th.en}|${k}|${d.v}">${A.ic('eye')}View</button></li>`));
    return L.length ? `<ul class="rows">${L.join('')}</ul>` : A.empty('No documents yet');
  };

  /* ---------- Committee review blocks ---------- */
  A.reviewBlock = th => {
    const N = A.nv(th), ms = A.COM(th.committee); if (!th.committee) return A.empty('No committee assigned yet');
    const coi = `<div class="tw"><table class="t"><thead><tr><th>Member</th><th>Conflict of interest</th><th>Checklist</th><th>Decision on v${N}</th></tr></thead><tbody>${ms.map(r => { const c = th.coi[r], ck = th.chk[r], dd = th.dec[N]?.[r]; return `<tr><td>${A.who(A.rname(th, r))}</td><td>${!c ? A.chip('Not declared', 'warn') : c.c ? A.chip('Conflict: excluded', 'bad') + `<br><span class="mut xs">${esc(A.seesNames() ? c.why : 'Reason visible to administrators')}</span>` : A.chip('None declared', 'ok')}${c ? `<br><span class="mut xs">${fmt(c.d)}</span>` : ''}</td><td>${ck ? `${ck.a.filter(Boolean).length} of ${ck.a.length} met <span class="mut xs">· v${ck.v}</span>` : '<span class="mut">—</span>'}</td><td>${c?.c ? '<span class="mut">Excluded</span>' : dd ? A.chip(dd === 'ok' ? 'Fit for presentation' : 'Revise and resubmit', dd === 'ok' ? 'ok' : 'bad') : A.chip('Pending', 'plain')}</td></tr>`; }).join('')}</tbody></table></div>`;
    let vers = '';
    for (let v = N; v >= 1; v--) {
      const cs = th.com.filter(c => c.v === v), d = th.dec[v] || {}, doc = th.docs.protocol[v - 1];
      vers += `<div class="ver"><div class="acts" style="justify-content:space-between"><h3>Version ${v} <span class="mut sm" style="font-weight:400">· uploaded ${doc ? fmtT(doc.d) : ''}</span></h3>${doc ? `<button class="btn ghost sm" data-act="viewDoc" data-v="${th.en}|protocol|${v}">${A.ic('eye')}View v${v}</button>` : ''}</div>
        ${th.resp[v] ? `<div class="cmt gold"><span class="sm b">Student’s response to comments</span><span>${esc(th.resp[v])}</span></div>` : ''}
        ${cs.map(c => `<div class="cmt"><span class="sm"><b>${esc(A.rname(th, c.r))}</b> <span class="mut">· ${esc(c.sec)} · ${fmtT(c.d)}</span></span><span>${esc(c.t)}</span></div>`).join('') || '<p class="mut sm">No comments on this version.</p>'}
        ${Object.keys(d).length ? `<p class="sm mut">${Object.entries(d).map(([r, k]) => `${esc(A.rname(th, r))}: <b style="color:var(--ink)">${k === 'ok' ? 'fit for presentation' : 'revise and resubmit'}</b>`).join(' · ')}</p>` : ''}</div>`;
    }
    return `<div class="stack">${A.seesNames() ? '<div class="note info sm">Reviewer names are shown because your role can see reviewer identities. Students only ever see “Reviewer 1, 2, 3”.</div>' : ''}${coi}<h3 class="serif" style="font-size:16px">Comments and decisions by version</h3>${vers}</div>`;
  };

  /* ---------- Workflow action panel ---------- */
  function actions(th) {
    const s = th.step, x = th.ss, B = [], add = (perm, html) => { if (!perm || A.can(perm)) B.push(html); };
    const en = th.en;
    let head = A.owner(th).t;
    if (th.archived) return `<div class="ap"><div class="ap-h">${A.ic('box')}<b>Archived</b></div><div class="ap-b"><p class="sm">This record is archived. It stays searchable with its documents and audit history.</p>${A.can('thesis.archive') ? A.btn('Restore from archive', 'archive', en + '|0', 'ghost') : ''}</div></div>`;
    if (s === 1 && x === 'review') add('committee.edit', `<p class="sm">Submitted ${fmt(th.docs.protocol[0]?.d)}. Choose the review committee.</p>${A.btn('Assign committee', 'assignDlg', en, 'gold', 'users')}`);
    if (s === 2 && x === 'review') {
      const pend = A.reviewers(th).filter(r => !th.dec[A.nv(th)]?.[r]);
      B.push(`<p class="sm">Version ${A.nv(th)} with Committee ${esc(th.committee)} for ${A.since(A.lastVD(th))} days. ${pend.length} of ${A.reviewers(th).length} decisions pending.</p>`);
      if (A.reviewers(th).includes(A.me().name) || (A.COM(th.committee).includes(A.me().name) && !th.coi[A.me().name])) add('committee.review', A.btn('Open my review', 'goReview', en, 'gold', 'review'));
      if (pend.length) add('notification.create', A.btn('Remind pending reviewers', 'remindRev', en, 'ghost', 'bell'));
      add('committee.edit', A.btn('Change committee', 'assignDlg', en, 'ghost'));
    }
    if (s === 2 && x === 'wait') add('presentation.edit', `<p class="sm">All reviewers recommend presentation.</p>${A.btn('Schedule presentation', 'schedDlg', en, 'gold', 'cal')}`);
    if (s === 3 && x === 'review') { add('', `<p class="sm">Presentation on <b>${fmt(th.pres.d)}, ${esc(th.pres.time)}</b><br>${esc(th.pres.venue)}</p>`); add('presentation.approve', A.btn('Record outcome', 'outDlg', en, 'gold', 'check')); add('presentation.edit', A.btn('Reschedule', 'schedDlg', en, 'ghost')); }
    if (s === 3 && x === 'wait') add('presentation.edit', `<p class="sm">The student will present again.</p>${A.btn('Set new date', 'schedDlg', en, 'gold', 'cal')}`);
    if (s === 4 && ['open', 'revise'].includes(x)) { B.push(`<p class="sm">Revised protocol due <b>${fmt(th.finDue)}</b>, ${A.dueTxt(th.finDue)}.</p>`); add('thesis.edit', A.btn('Extend deadline', 'extendDlg', en + '|fin', 'ghost', 'clock')); }
    if (s === 4 && x === 'review') add('thesis.edit', `<p class="sm">Version ${A.nv(th)} uploaded ${fmtT(th.docs.protocol.at(-1).d)}.</p><div class="acts">${A.btn('View', 'viewDoc', `${en}|protocol|${A.nv(th)}`, 'ghost', 'eye')}${A.btn('Accept and forward to RRB', 'finOk', en, 'gold')}${A.btn('Return', 'finBack', en, 'danger')}</div>`);
    if (s === 5) add('approval.approve', `<p class="sm">Forwarded to the Research Review Board.</p>${A.btn('Record RRB approval', 'apprDlg', en + '|rrb', 'gold', 'seal')}`);
    if (s === 6) add('approval.approve', `<p class="sm">RRB ${esc(th.rrb?.no)}. Waiting for ethics approval.</p>${A.btn('Record IEC approval', 'apprDlg', en + '|iec', 'gold', 'seal')}`);
    if (s === 7) { const r = th.reps.find(r => r.s !== 'done'); B.push(`<p class="sm">Report ${r?.n} of ${th.reps.length} ${r?.s === 'review' ? 'is with the guide' : A.dueTxt(r?.due)}.</p>`); if (r?.s === 'review') add('progress.verify', `<div class="acts">${A.btn('Approve report', 'repOk', en, 'gold')}${A.btn('Return', 'repBack', en, 'danger')}</div>`); }
    if (s === 8 && x === 'open') B.push('<p class="sm">All progress reports approved. Waiting for the final thesis.</p>');
    if (s === 8 && x === 'review') { B.push(`<p class="sm">Final thesis submitted ${fmt(th.finalSub?.d)}. Hard copies due <b>${fmt(th.hardDue)}</b>, ${A.dueTxt(th.hardDue)}.</p>`); add('hardcopy.edit', A.btn('Record hard-copy receipt', 'hardDlg', en, 'gold', 'box')); add('thesis.edit', A.btn('Extend deadline', 'extendDlg', en + '|hard', 'ghost', 'clock')); }
    if (s === 9 && !th.iecDone) add('approval.approve', `<p class="sm">Hard copies received ${fmt(th.hard?.d)}. Record the IEC approval of completion.</p>${A.btn('Record IEC approval', 'apprDlg', en + '|iecF', 'gold', 'seal')}`);
    if (s === 9 && th.iecDone) add('certificate.approve', `<p class="sm">IEC ${esc(th.iecDone.no)} recorded. Ready for the certificate.</p>${A.btn('Issue certificate', 'certIssue', en, 'gold', 'cert')}`);
    if (s >= 10) { add('certificate.view', `<p class="sm">Certificate ${esc(th.cert.no)} issued ${fmt(th.cert.d)}.</p><div class="acts">${A.btn('View certificate', 'certView', en, 'ghost', 'cert')}${A.can('certificate.export') ? A.btn('PDF', 'certPdf', en, 'ghost', 'pdf') : ''}</div>`); add('certificate.archive', A.btn('Revoke certificate', 'certRevoke', en, 'danger')); add('thesis.archive', A.btn('Archive record', 'archive', en + '|1', 'ghost', 'box')); }
    const msg = A.can('notification.create') && s < 10 ? `<hr class="sep">${A.btn('Message the student', 'msgDlg', en, 'ghost', 'send')}` : '';
    const sim = A.SIM.can(th) ? `<div class="note gold sm"><b>Demo only: the student’s step</b><span>In the live system the student does this in the student portal.</span><div>${A.btn(A.SIM.label(th), 'sim', en, 'sm')}</div></div>` : '';
    const body = B.join('') || '<p class="sm mut">Nothing for your role to do on this step.</p>';
    return `<div class="ap"><div class="ap-h">${A.ic('clock')}<div><b>Next action</b><div class="xs mut">${esc(head)}</div></div></div><div class="ap-b">${body}${msg}${sim}</div></div>`;
  }

  const TABS = [['overview', 'Overview'], ['documents', 'Documents'], ['review', 'Committee review'], ['presentation', 'Presentation and approvals'], ['progress', 'Progress reports'], ['final', 'Final and certificate'], ['activity', 'Activity log'], ['emails', 'Emails']];
  A.pages.thesis = {
    title: 'Thesis record', group: 'Thesis workflow', perm: 'thesis.view', crumb: a => A.byEn(a[0])?.id || 'Thesis',
    render([en, tab = 'overview']) {
      const th = get(en); if (!th) return nf();
      const acc = A.S.acc.find(a => a.en === th.en);
      const tabs = TABS.filter(([k]) => k !== 'emails' || A.can('notification.view')).filter(([k]) => k !== 'activity' || A.can('audit.view') || A.myRole().scope !== 'all');
      let body = '';
      if (tab === 'overview') {
        const ev = (t, d, sub, cls = 'ok') => `<li class="${d ? cls : ''}"><i></i><div><b class="b">${esc(t)}</b><br><span class="mut sm">${d ? fmt(d) : 'Not yet'}${sub ? ' · ' + esc(sub) : ''}</span></div></li>`;
        body = `<div class="stack">${A.card('', `<div class="stack"><div>${A.track(th)}</div><div class="acts">${A.ssChip(th)} ${A.hChip(th)} <span class="mut sm">Holder: ${esc(A.owner(th).t)} · last change ${fmt(th.upd)}, ${A.ago(th.upd)}</span></div></div>`)}
          ${A.card('Protocol', A.dl([['Title', esc(th.title)], ['Description', esc(th.desc)], ['Department', esc(th.dept)], ['Guide', esc(th.guide)], ['Co-guide', esc(th.coguide)], ['Committee', th.committee ? 'Committee ' + esc(th.committee) : ''], ['Current version', A.nv(th) ? 'Version ' + A.nv(th) : '']]))}
          ${A.card('Milestones', `<ul class="tl">${ev('Registered', th.reg)}${ev('Protocol submitted', A.dOf(th.docs.protocol[0]?.d || ''))}${ev('Committee assigned', th.assigned, th.committee && 'Committee ' + th.committee)}${ev('Presentation', th.pres?.od || '', th.pres?.out)}${ev('RRB approval', th.rrb?.d, th.rrb?.no)}${ev('IEC approval', th.iec?.d, th.iec?.no)}${ev('Final thesis submitted', th.finalSub?.d)}${ev('Hard copies received', th.hard?.d, th.hard ? th.hard.copies + ' copies' : '')}${ev('IEC approval of completion', th.iecDone?.d, th.iecDone?.no)}${ev('Certificate issued', th.cert?.d, th.cert?.no, 'gold')}</ul>`, { sub: 'Final submission, IEC approval and the certificate are recorded as separate events' })}</div>`;
      }
      if (tab === 'documents') body = A.card('Documents and versions', A.docList(th, ['protocol', 'ppt', 'final']), { p0: true, sub: 'Every upload is kept as a new version. Nothing is overwritten.' });
      if (tab === 'review') body = A.can('committee.view') ? A.card('Committee review', A.reviewBlock(th), { sub: th.committee ? `Committee ${th.committee} · comments and checklists are linked to the version reviewed` : '' }) : A.empty('Your role cannot see committee review');
      if (tab === 'presentation') {
        const p = th.pres || {};
        body = `<div class="stack">${A.card('Presentation', p.d || p.out ? A.dl([['Date', p.out ? fmt(p.od) : fmt(p.d) + ' (scheduled)'], ['Time', esc(p.time)], ['Venue', esc(p.venue)], ['Outcome', p.out ? A.chip(p.out, p.out === 'Present again' ? 'warn' : 'ok') : 'Not recorded yet'], ['Final comments', esc(p.fc)], ['Revised protocol due', th.finDue && !th.finSkip ? `${fmt(th.finDue)} (${A.S.cfg.fin}-day countdown)` : '']]) : A.empty('Not scheduled yet'))}
          ${A.card('Approvals', A.dl([['RRB approval', th.rrb ? `${esc(th.rrb.no)}, ${fmt(th.rrb.d)}` : 'Pending'], ['IEC approval', th.iec ? `${esc(th.iec.no)}, ${fmt(th.iec.d)}` : 'Pending'], ['IEC approval of completion', th.iecDone ? `${esc(th.iecDone.no)}, ${fmt(th.iecDone.d)}` : 'Pending']]))}</div>`;
      }
      if (tab === 'progress') body = A.card('Six-monthly progress reports', th.reps.length ? `<div class="tw"><table class="t"><thead><tr><th>Report</th><th>Due</th><th>Submitted</th><th>Status</th><th>Work done</th></tr></thead><tbody>${th.reps.map(r => `<tr><td><b class="b">Report ${r.n}</b></td><td>${fmt(r.due)}</td><td>${fmt(r.d) || '—'}</td><td>${A.chip(r.s === 'done' ? 'Approved' : r.s === 'review' ? 'With guide' : r.note ? 'Returned' : 'Not submitted', r.s === 'done' ? 'ok' : r.s === 'review' ? 'info' : r.note ? 'bad' : 'plain')}</td><td class="sm">${esc(r.t || r.note || '')}</td></tr>`).join('')}</tbody></table></div>` : A.empty('Reports start after IEC approval'), { p0: true });
      if (tab === 'final') {
        body = `<div class="stack">${A.card('Final thesis', A.dl([['Submitted online', fmt(th.finalSub?.d)], ['Hard copies due', th.hardDue ? `${fmt(th.hardDue)}${!th.hard ? ', ' + A.dueTxt(th.hardDue) : ''}` : ''], ['Hard copies received', th.hard ? `${th.hard.copies} copies on ${fmt(th.hard.d)}, received by ${esc(th.hard.by)}` : '']]) + (th.docs.final.length ? A.docList(th, ['final']) : ''))}
          ${th.cert ? A.card('Completion certificate', A.certHtml(th), { acts: (A.can('certificate.export') ? A.btn('Download PDF', 'certPdf', th.en, 'ghost sm', 'pdf') : '') + `<a class="btn ghost sm" target="_blank" href="${A.verifyUrl(th.cert.code)}">Verification page</a>` }) : ''}
          ${(th.revoked || []).length ? A.card('Revoked certificates', `<ul class="rows">${th.revoked.map(c => `<li><span class="ic bad">${A.ic('alert')}</span><div class="body"><b>${esc(c.no)}</b><span class="meta">Issued ${fmt(c.d)} · revoked ${fmt(c.rd)} · ${esc(c.why)}</span></div></li>`).join('')}</ul>`, { p0: true }) : ''}
          ${A.card('Linked publications', th.pubs.length ? `<ul class="rows">${th.pubs.map(p => `<li><span class="ic">${A.ic('book')}</span><div class="body"><b>${esc(p.t)}</b><span class="meta">${esc(p.j)}, ${esc(p.y)}${p.doi ? ' · DOI ' + esc(p.doi) : ''} · ${p.pub ? 'shown on verification page' : 'private'}</span></div></li>`).join('')}</ul>` : A.empty('No publications linked', 'Students link publications from the student portal'), { p0: true })}</div>`;
      }
      if (tab === 'activity') {
        const L = A.S.audit.filter(a => a.rec === th.id).filter(a => A.seesNames() || a.role !== 'Reviewer' || a.who === A.me().name);
        body = A.card('Activity log for this record', `<ul class="rows">${L.map(a => `<li>${A.av(a.who)}<div class="body"><span><b class="b">${esc(a.who)}</b> <span class="mut">· ${esc(a.role)}</span></span><span>${esc(a.act)}</span><span class="meta">${fmtT(a.d)}</span></div></li>`).join('') || '<li class="mut">No activity</li>'}</ul>`, { p0: true, sub: L.length + ' entries, newest first' });
      }
      if (tab === 'emails') {
        const L = A.S.mail.map((m, i) => [m, i]).filter(([m]) => m.rec === th.id);
        body = A.card('Emails about this record', `<ul class="rows">${L.map(([m, i]) => `<li><span class="ic">${A.ic('mail')}</span><div class="body"><b>${esc(m.subj)}</b><span class="meta">To ${esc(A.seesNames() || !A.COM(th.committee).includes(m.to) ? m.to : A.alias(th, m.to))} · ${fmtT(m.d)}</span></div><button class="btn ghost sm" data-act="mailView" data-v="${i}">Open</button></li>`).join('') || '<li class="mut">No emails</li>'}</ul>`, { p0: true });
      }
      const side = `${actions(th)}${A.card('Student', A.dl([['Name', esc(th.name)], ['Enrolment', esc(th.en)], ['Thesis ID', `<span class="mono">${esc(th.id)}</span>`], ['Course', esc(th.course)], ['Batch', esc(th.batch)], ['Email', acc ? esc(acc.mail) + ' ✓' : '<span class="mut">Not registered online</span>']]))}`;
      return `<div class="ph"><div><div class="eyebrow">${esc(th.id)} · ${esc(th.dept)}</div><h1>${esc(th.name)}</h1><p>${esc(th.title || 'Protocol not submitted yet')}</p></div><div class="acts"><a class="btn ghost" href="#theses">All theses</a></div></div>
        <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<a href="#thesis/${th.en}/${k}" role="tab" aria-selected="${k === tab}">${l}</a>`).join('')}</div>
        <div class="main-side"><div>${body}</div><div class="stack">${side}</div></div>`;
    }
  };

  /* ---------- Certificate ---------- */
  A.certHtml = th => {
    const c = th.cert, I = A.S.inst;
    return `<div class="cert"><img src="../assets/img/logo.jpg" alt=""><div class="inst">${esc(I.name)}</div><div class="xs" style="letter-spacing:.14em;text-transform:uppercase;color:#6b7488">${esc(I.office)}</div><h2>Certificate of Thesis Completion</h2><p>This is to certify that</p><div class="name">${esc(th.name)}</div><p>${esc(th.course)}, batch ${esc(th.batch)}, enrolment ${esc(th.en)}</p><p style="max-width:560px">has completed the thesis titled<br><b>${esc(th.title)}</b><br>under the guidance of ${esc(th.guide)}${th.coguide ? ' and ' + esc(th.coguide) : ''}.</p><p class="sm">Thesis ID ${esc(th.id)} · IEC approval ${esc(th.iecDone?.no)}</p>
      <div class="cert-ft"><div class="sig"><b>&nbsp;</b><span>${esc(I.sign1)}</span></div><div style="display:grid;justify-items:center;gap:4px"><div class="qr">${A.qr(A.verifyUrl(c.code))}</div><span class="xs">Verify: <b>${esc(c.code)}</b></span></div><div class="sig"><b>&nbsp;</b><span>${esc(I.sign2)}</span></div></div>
      <p class="xs" style="color:#6b7488">Certificate ${esc(c.no)} · issued ${fmt(c.d)} · Sample certificate, not valid</p></div>`;
  };

  /* ---------- Workflow actions (dialogs) ---------- */
  const T = en => A.byEn(en);
  A.act.goReview = en => A.go('review/' + en);
  A.act.sim = en => { const th = T(en), l = A.SIM.label(th); A.SIM.run(th); A.after('Student step done: ' + l); };
  A.act.assignDlg = en => {
    const th = T(en), load = c => A.S.th.filter(t => t.committee === c && t.step === 2 && t.ss === 'review').length;
    A.modal({ title: th.committee ? 'Change review committee' : 'Assign review committee', sub: `${esc(th.name)} · ${esc(th.id)} · ${esc(th.dept)}`, form: 'assign', size: 'wide', body: `<input type="hidden" name="en" value="${en}">
      <div class="g3">${Object.keys(A.S.m.com).map(c => { const i = A.S.comInfo?.[c] || {}; return `<label class="role-card" style="cursor:pointer"><span class="acts" style="justify-content:space-between"><b class="serif" style="font-size:17px">Committee ${c}</b><input type="radio" name="c" value="${c}" ${th.committee === c ? 'checked' : ''} style="accent-color:var(--navy-700);width:16px;height:16px"></span><span class="sm mut">${esc(i.focus || '')}</span><span class="sm">${A.COM(c).map(n => `${esc(n)}${n === i.chair ? ' <span class="chip gold plain">Chair</span>' : ''}${n === th.guide || n === th.coguide ? ' <span class="chip bad plain">Guide</span>' : ''}`).join('<br>')}</span><span class="xs mut">${load(c)} protocols in review now</span></label>`; }).join('')}</div>
      <div class="note info sm">Members get an email and must declare any conflict of interest before they open the protocol. The student is told the committee letter but never the reviewer names.</div>`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Assign</button>'
    });
  };
  A.form.assign = (f, d) => { if (!d.c) return A.toast('Choose a committee', true); const th = T(d.en); A.DO.assign(th, d.c); A.after('Assigned to Committee ' + d.c); };
  A.act.remindRev = en => { const th = T(en), v = A.nv(th), P = A.reviewers(th).filter(r => !th.dec[v]?.[r]); P.forEach(r => A.mail('remRev', r, th, { v, days: A.since(A.lastVD(th)) })); A.log(`Reminder sent to ${A.plural(P.length, 'pending reviewer')}`, th); A.after(`Reminder sent to ${A.plural(P.length, 'reviewer')}`); };
  A.act.schedDlg = en => {
    const th = T(en), p = th.pres || {};
    A.modal({ title: p.d && !p.out ? 'Reschedule presentation' : 'Schedule presentation', sub: `${esc(th.name)} · Committee ${esc(th.committee)}`, form: 'sched', body: `<input type="hidden" name="en" value="${en}"><div class="fg">${A.fld('Date', `<input type="date" name="d" value="${p.d && !p.out ? p.d : day(7)}" min="${day(0)}">`)}${A.fld('Time', `<input type="time" name="time" value="${p.time || '10:00'}">`)}${A.fld('Venue', A.sel('venue', A.S.lists.venues, p.venue || A.S.lists.venues[0], null), 'Venues are set in Master data', 'w')}</div><div class="note info sm">The student, guide and committee members get an email with the date and venue.</div>`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Schedule</button>' });
  };
  A.form.sched = (f, d) => { if (!A.need(f, d, ['d', 'time', 'venue'])) return; A.DO.sched(T(d.en), d.d, d.time, d.venue); A.after('Presentation scheduled for ' + fmt(d.d)); };
  A.act.outDlg = en => {
    const th = T(en);
    A.modal({ title: 'Record presentation outcome', sub: `${esc(th.name)} · presented ${fmt(th.pres.d)}`, form: 'out', body: `<input type="hidden" name="en" value="${en}"><div class="stack sm">${A.S.lists.outcomes.map((o, i) => `<label class="ck"><input type="radio" name="out" value="${esc(o)}" ${i === 1 ? 'checked' : ''}><span><b>${esc(o)}</b><br><span class="mut">${o === 'Approved' ? 'Goes straight to RRB.' : o === 'Approved with revisions' ? `Student gets a ${A.S.cfg.fin}-day countdown to upload the revised protocol.` : 'A new presentation date will be needed.'}</span></span></label>`).join('')}</div>${A.fld('Final comments', A.area('fc', ''), 'Sent to the student and guide')}`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Record outcome</button>' });
  };
  A.form.out = (f, d) => { if (d.out !== 'Approved' && !d.fc.trim()) return A.invalid(f, { fc: 'Add the final comments for the student' }); A.DO.out(T(d.en), d.out, d.fc.trim()); A.after('Outcome recorded: ' + d.out); };
  A.act.finOk = en => A.confirm('Accept the revised protocol?', 'It will be forwarded to the Research Review Board and the student will be told.', () => { A.DO.fin(T(en), true); A.after('Accepted and forwarded to RRB'); }, { label: 'Accept and forward' });
  A.act.finBack = en => A.confirm('Return the revised protocol', 'Tell the student what still needs to change.', why => { A.DO.fin(T(en), false, why); A.after('Returned to the student'); }, { reason: true, danger: true, label: 'Return' });
  A.act.apprDlg = v => {
    const [en, k] = v.split('|'), th = T(en), yr = A.YR, n = th.en.slice(-3);
    const L = { rrb: ['Record RRB approval', `RRB/${yr}/${n}`], iec: ['Record IEC approval', `IEC/${yr}/${n}`], iecF: ['Record IEC approval of completion', `IEC/${yr}/${n}/C`] }[k];
    A.modal({ title: L[0], sub: `${esc(th.name)} · ${esc(th.id)}`, form: 'appr', body: `<input type="hidden" name="en" value="${en}"><input type="hidden" name="k" value="${k}"><div class="fg">${A.fld('Reference number', A.inp('no', L[1]))}${A.fld('Approval date', `<input type="date" name="d" value="${day(0)}" max="${day(0)}">`)}${A.fld('Approval letter', '<input type="file" name="file" accept=".pdf">', 'PDF, kept as a document of the record', 'w')}</div>${k === 'iec' ? `<div class="note info sm">Recording IEC approval opens ${A.S.cfg.reps} six-monthly progress reports for the student.</div>` : ''}`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Record approval</button>' });
  };
  A.form.appr = (f, d) => { if (!A.need(f, d, ['no', 'd'])) return; const th = T(d.en); A.DO[d.k](th, d.no.trim(), d.d); if (f.file.files[0]) A.log('Approval letter attached: ' + f.file.files[0].name, th); A.after('Approval recorded: ' + d.no); };
  A.act.repOk = en => A.demoAs(A.me().name, A.myRole().name, () => { A.DO.rep(T(en), true); A.after('Report approved'); });
  A.act.repBack = en => A.confirm('Return the progress report', 'Say what the student must add.', why => { A.DO.rep(T(en), false, why); A.after('Report returned'); }, { reason: true, danger: true, label: 'Return report' });
  A.act.hardDlg = en => {
    const th = T(en);
    A.modal({ title: 'Record hard-copy receipt', sub: `${esc(th.name)} · due ${fmt(th.hardDue)}`, form: 'hard', body: `<input type="hidden" name="en" value="${en}"><div class="fg">${A.fld('Date received', `<input type="date" name="d" value="${day(0)}" max="${day(0)}">`)}${A.fld('Number of bound copies', `<input type="number" name="copies" min="1" value="3">`)}${A.fld('Received by', A.inp('by', A.me().name), '', 'w')}</div><label class="ck sm"><input type="checkbox" name="ok" checked> Copies match the final thesis submitted online</label>`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Record receipt</button>' });
  };
  A.form.hard = (f, d) => { if (!A.need(f, d, ['d', 'copies', 'by'])) return; if (!d.ok) return A.invalid(f, { ok: 'Confirm the copies match' }); A.DO.hard(T(d.en), d.d, +d.copies, d.by.trim()); A.after('Hard-copy receipt recorded'); };
  A.act.extendDlg = v => {
    const [en, w] = v.split('|'), th = T(en);
    A.modal({ title: 'Extend deadline', sub: `${w === 'fin' ? 'Revised protocol' : 'Hard copies'} · now due ${fmt(w === 'fin' ? th.finDue : th.hardDue)}`, form: 'extend', body: `<input type="hidden" name="en" value="${en}"><input type="hidden" name="w" value="${w}"><div class="fg">${A.fld('Extra days', '<input type="number" name="days" min="1" max="60" value="7">')}<div></div>${A.fld('Reason', A.area('why'), 'Recorded in the audit log and sent to the student', 'w')}</div>`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Extend</button>' });
  };
  A.form.extend = (f, d) => { if (!A.need(f, d, ['days', 'why'])) return; A.DO.extend(T(d.en), d.w, +d.days, d.why.trim()); A.after('Deadline extended'); };
  A.act.msgDlg = en => {
    const th = T(en);
    A.modal({ title: 'Message the student', sub: 'One-way message by email. Students cannot reply to reviewers through the portal.', form: 'msg', body: `<input type="hidden" name="en" value="${en}"><div class="fg">${A.fld('To', A.sel('to', [th.name, th.guide, th.coguide].filter(Boolean), th.name, null))}<div></div>${A.fld('Message', A.area('msg'), '', 'w')}</div>`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">' + A.ic('send') + 'Send</button>' });
  };
  A.form.msg = (f, d) => { if (!A.need(f, d, ['msg'])) return; A.DO.message(T(d.en), d.to, d.msg.trim()); A.after('Message sent to ' + d.to); };
  A.act.certIssue = en => { const th = T(en); A.confirm('Issue the completion certificate?', `A certificate with a QR verification code will be issued to ${esc(th.name)} and emailed to them.`, () => { A.DO.cert(th); A.after('Certificate ' + th.cert.no + ' issued'); A.act.certView(en); }, { label: 'Issue certificate' }); };
  A.act.certView = en => { const th = T(en); A.modal({ title: 'Completion certificate', sub: esc(th.cert.no), size: 'wide', body: A.certHtml(th), foot: `<a class="btn ghost" target="_blank" href="${A.verifyUrl(th.cert.code)}">Verification page</a>${A.can('certificate.export') ? `<button class="btn" data-act="certPdf" data-v="${en}">${A.ic('pdf')}Download PDF</button>` : ''}` }); };
  A.act.certPdf = en => { const th = T(en); A.log('Certificate PDF downloaded', th); A.save(); A.printHtml(A.certHtml(th)); };
  A.act.certRevoke = en => A.confirm('Revoke this certificate?', 'The verification page will show it as not found. The student is told by email.', why => { A.DO.revoke(T(en), why); A.after('Certificate revoked'); }, { reason: true, danger: true, label: 'Revoke' });
  A.act.archive = v => { const [en, on] = v.split('|'); A.DO.archive(T(en), on === '1'); A.after(on === '1' ? 'Record archived' : 'Record restored'); };
  A.act.mailView = i => { const m = A.S.mail[i]; A.modal({ title: esc(m.subj), sub: `To ${esc(m.to)} · ${fmtT(m.d)}${m.rec ? ' · ' + esc(m.rec) : ''}`, body: `<pre class="mailb">${esc(m.body)}</pre>`, foot: '<button class="btn" data-act="close">Close</button>' }); if (m.to === A.me().name && !m.r) { m.r = 1; A.save(); A.render(); } };

  /* ---------- Reviewer workspace ---------- */
  A.pages.review = {
    title: 'Review', group: 'Committee review', perm: 'committee.review', crumb: a => 'Review ' + (A.byEn(a[0])?.id || ''),
    render([en]) {
      const th = get(en), me = A.me().name; if (!th) return nf();
      if (!A.COM(th.committee).includes(me)) return A.empty('You are not a member of this committee');
      const v = A.nv(th), c = th.coi[me], mine = th.com.filter(x => x.r === me), ck = th.chk[me], dec = th.dec[v]?.[me];
      const top = `<div class="ph"><div><div class="eyebrow">Committee ${esc(th.committee)} · ${esc(th.id)}</div><h1>${esc(th.title)}</h1><p>${esc(th.dept)} · version ${v} · uploaded ${fmtT(th.docs.protocol.at(-1)?.d)}. The student will see you as <b>${A.alias(th, me)}</b>.</p></div><div class="acts"><a class="btn ghost" href="#myreviews">My reviews</a></div></div>`;
      if (!c) return top + A.card('Declare any conflict of interest first', `<form class="stack" data-form="coi" novalidate><input type="hidden" name="en" value="${en}"><p>Before you can open the protocol, say whether you have a conflict of interest, for example a family or financial relation, or co-authorship with the student or guide (${esc(th.guide)}).</p><label class="ck"><input type="radio" name="c" value="0" checked><span><b>I have no conflict of interest</b></span></label><label class="ck"><input type="radio" name="c" value="1"><span><b>I have a conflict of interest</b><br><span class="mut sm">You will be excluded from this review and the office is told.</span></span></label>${A.fld('Details of the conflict', A.area('why', '', 'rows="2"'), 'Only needed if you have a conflict')}<div><button class="btn">Submit declaration</button></div></form>`);
      if (c.c) return top + `<div class="note bad"><h3>You declared a conflict of interest on ${fmt(c.d)}</h3><p>You are excluded from this review. Reason: ${esc(c.why)}</p></div>`;
      const doc = th.docs.protocol.at(-1), done = th.step !== 2 || th.ss !== 'review';
      const chk = `<form class="stack sm" data-form="chk" novalidate><input type="hidden" name="en" value="${en}">${A.S.m.chk.map((q, i) => `<label class="ck"><input type="checkbox" name="a${i}" ${ck && ck.v === v && ck.a[i] ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${esc(q)}</span></label>`).join('')}${done ? '' : `<div><button class="btn ghost sm">Save checklist for v${v}</button></div>`}${ck ? `<span class="xs mut">Last saved for version ${ck.v}${ck.d ? ', ' + fmtT(ck.d) : ''}</span>` : ''}</form>`;
      const cform = done ? '' : `<form class="stack sm" data-form="cmt" novalidate><input type="hidden" name="en" value="${en}"><div class="fg">${A.fld('Section', A.sel('sec', A.S.lists.sections, 'Methods', null))}<div></div>${A.fld('Comment for the student', A.area('t', '', 'rows="3"'), '', 'w')}</div><div><button class="btn ghost sm">${A.ic('plus')}Add comment</button></div></form>`;
      const decide = done ? `<div class="note info sm">Review of this version is closed. Stage: ${esc(A.stage(th))}.</div>` : dec ? `<div class="note ${dec === 'ok' ? 'ok' : 'warn'} sm"><b>Your decision on version ${v}: ${dec === 'ok' ? 'fit for presentation' : 'revise and resubmit'}</b><span>Waiting for the other members.</span></div>` : `<div class="stack sm"><p class="sm">Save the checklist and add your comments, then decide.</p><div class="acts">${A.btn('Fit for presentation', 'decide', en + '|ok', 'ok')}${A.btn('Revise and resubmit', 'decide', en + '|revise', 'danger')}</div></div>`;
      return top + `<div class="main-side"><div class="stack">${A.card('Protocol version ' + v, `<div class="pdfv" style="max-height:70vh">${A.docPages(th, 'protocol', doc)}</div>`, { acts: A.btn('Open presentation', 'viewDoc', `${en}|ppt|${th.docs.ppt.length}`, 'ghost sm', 'eye') })}
        ${A.card('All comments so far', A.reviewBlock(th))}</div>
        <div class="stack">${A.card('Your decision', decide)}${A.card('Review checklist', chk, { sub: 'Linked to version ' + v })}${cform ? A.card('Add a comment', cform, { sub: `${mine.filter(x => x.v === v).length} of your comments on this version` }) : ''}<div class="note gold sm">Communication is one-way. The student reads your comments under an alias and answers them in the next version.</div></div></div>`;
    }
  };
  A.form.coi = (f, d) => { const th = T(d.en); if (d.c === '1' && !d.why.trim()) return A.invalid(f, { why: 'Describe the conflict' }); A.DO.coi(th, A.me().name, d.c === '1', d.why.trim()); A.after(d.c === '1' ? 'Conflict declared. You are excluded from this review.' : 'Declaration saved. You can now review.'); };
  A.form.chk = (f, d) => { const th = T(d.en); A.DO.checklist(th, A.me().name, A.S.m.chk.map((_, i) => !!d['a' + i])); A.after('Checklist saved'); };
  A.form.cmt = (f, d) => { if (!A.need(f, d, ['t'])) return; A.DO.comment(T(d.en), A.me().name, d.sec, d.t.trim()); A.after('Comment added'); };
  A.act.decide = v => {
    const [en, k] = v.split('|'), th = T(en), me = A.me().name;
    if (!th.chk[me] || th.chk[me].v !== A.nv(th)) return A.toast('Save the checklist for this version first', true);
    if (k === 'revise' && !th.com.some(c => c.r === me && c.v === A.nv(th))) return A.toast('Add at least one comment that says what to change', true);
    A.confirm(k === 'ok' ? 'Recommend for presentation?' : 'Ask for changes?', 'Your decision is recorded against version ' + A.nv(th) + ' and cannot be changed afterwards.', () => { A.DO.decide(th, me, k); A.after('Decision recorded'); }, { label: 'Record decision' });
  };
})(window.A);
