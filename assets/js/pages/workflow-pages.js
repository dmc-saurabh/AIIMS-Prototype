/* Work queues for each step of the workflow */
(function (A) {
  'use strict';
  const { esc, fmt } = A;
  const V = () => A.visible().filter(t => !t.archived);
  const open = t => `<a class="btn ghost sm" href="#thesis/${t.en}">Open</a>`;
  const stu = t => `<a href="#thesis/${t.en}">${A.who(t.name, t.id)}</a>`;

  /* ---------- My reviews (committee member) ---------- */
  A.pages.myreviews = {
    title: 'My reviews', group: 'Overview', perm: 'committee.review', ok: () => A.isReviewer(),
    render() {
      const me = A.me().name, cs = A.myComs(me), R = V().filter(t => t.rv ? t.rv.n.includes(me) : cs.includes(t.committee));
      const st = t => { const c = t.coi[me]; if (c?.c) return ['Excluded (conflict)', 'plain']; if (t.step !== 2 || t.ss !== 'review') return ['Review closed', 'ok']; if (!c) return ['Declare conflict of interest', 'warn']; return t.dec[A.nv(t)]?.[me] ? ['Decision given', 'info'] : ['Waiting for you', 'gold']; };
      const todo = R.filter(t => ['Waiting for you', 'Declare conflict of interest'].includes(st(t)[0]));
      return A.ph('Committee ' + (cs.join(', ') || '—'), 'My reviews', 'Protocols assigned to your committee. Declare any conflict of interest, then review the latest version.')
        + `<div class="kpis" style="margin-bottom:18px">${A.kpi('Waiting for you', todo.length, 'Declarations and decisions')}${A.kpi('In review', R.filter(t => t.step === 2 && t.ss === 'review').length, 'Across your committee')}${A.kpi('Reviewed', R.filter(t => t.step > 2).length, 'Moved past committee review')}</div>`
        + `<section class="card">${A.table({ id: 'myrev', rows: R, empty: 'No protocols assigned to your committee', cols: [
          { l: 'Protocol', v: t => t.title, r: t => `<b class="b">${esc(t.title)}</b><br><span class="mut sm">${esc(t.id)} · ${esc(t.dept)}</span>` },
          { l: 'Version', v: t => A.nv(t), r: t => 'v' + A.nv(t) },
          { l: 'Waiting', v: t => A.lastVD(t), r: t => t.step === 2 && t.ss === 'review' ? `${A.since(A.lastVD(t))} days` : '—' },
          { l: 'Your status', v: t => st(t)[0], r: t => A.chip(...st(t)) },
          { l: '', r: t => t.coi[me]?.c ? '' : `<a class="btn ${st(t)[1] === 'gold' || st(t)[1] === 'warn' ? '' : 'ghost'} sm" href="#review/${t.en}">${st(t)[1] === 'ok' ? 'View' : 'Review'}</a>` }] })}</section>`;
    }
  };

  /* ---------- My students (guide) ---------- */
  A.pages.mystudents = {
    title: 'My students', group: 'Overview', perm: 'progress.verify', ok: () => A.isGuide(),
    render() {
      const me = A.me().name, R = V().filter(t => t.guide === me || t.coguide === me);
      const rep = R.filter(t => t.step === 7 && t.ss === 'review');
      return A.ph('Guide dashboard', 'My students', 'Every student you guide or co-guide, with their stage and what is waiting for you.')
        + `<div class="kpis" style="margin-bottom:18px">${A.kpi('Students', R.length, `${R.filter(t => t.guide === me).length} as guide, ${R.filter(t => t.coguide === me).length} as co-guide`)}${A.kpi('Reports to approve', rep.length, 'Six-monthly progress')}${A.kpi('In committee review', R.filter(t => t.step === 2).length, '')}${A.kpi('Completed', R.filter(t => t.step >= 10).length, '')}</div>`
        + (rep.length ? A.card('Progress reports waiting for you', `<ul class="rows">${rep.map(t => { const r = t.reps.find(x => x.s === 'review'); return `<li><span class="ic gold">${A.ic('chart')}</span><div class="body"><b>${esc(t.name)}: report ${r.n} of ${t.reps.length}</b><span>${esc(r.t)}</span>${r.p ? `<span class="meta">Plan: ${esc(r.p)}</span>` : ''}<span class="meta">Submitted ${fmt(r.d)} · due ${fmt(r.due)}</span></div><div class="acts">${A.btn('Approve', 'repOk', t.en, 'sm')}${A.btn('Return', 'repBack', t.en, 'danger sm')}</div></li>`; }).join('')}</ul>`, { p0: true }) + '<div style="height:18px"></div>' : '')
        + `<section class="card">${A.table({ id: 'mystu', rows: R, cols: [
          { l: 'Student', v: t => t.name, r: stu },
          { l: 'Role', r: t => A.chip(t.guide === me ? 'Guide' : 'Co-guide', 'navy plain') },
          { l: 'Title', v: t => t.title, r: t => `<span class="sm">${esc(t.title) || '<span class="mut">Not submitted</span>'}</span>` },
          { l: 'Stage', v: t => t.step, r: t => `<span class="sm b">${esc(A.stage(t))}</span><br>${A.miniTrack(t)}` },
          { l: 'Status', r: t => A.ssChip(t) }, { l: 'Health', r: t => A.hChip(t) }, { l: '', r: open }] })}</section>`;
    }
  };

  /* ---------- Committees overview ---------- */
  A.pages.committees = {
    title: 'Committee review', group: 'Thesis workflow', perm: 'committee.view',
    render() {
      const T = V(), un = T.filter(t => t.step === 1 && t.ss === 'review');
      const card = c => {
        const R = T.filter(t => t.committee === c && t.step === 2 && t.ss === 'review'), i = A.S.comInfo?.[c] || {};
        const dec = T.filter(t => t.committee === c).flatMap(t => Object.values(t.dec).flatMap(o => Object.keys(o))).length;
        return A.card('Committee ' + c, `<div class="stack sm"><p class="sm mut">${esc(i.focus || '')}</p><div class="kpis" style="grid-template-columns:repeat(3,1fr)">${A.kpi('In review', R.length)}${A.kpi('Overdue', R.filter(t => A.health(t).k === 'red').length, '', { dot: R.some(t => A.health(t).k === 'red') ? 'var(--bad)' : '' })}${A.kpi('Decisions', dec)}</div><ul class="rows" style="margin:0 -18px">${A.COM(c).map(n => { const pend = R.filter(t => A.reviewers(t).includes(n) && !t.dec[A.nv(t)]?.[n]).length; return `<li>${A.av(A.seesNames() ? n : '?')}<div class="body"><b>${esc(A.seesNames() ? n : 'Member')}</b><span class="meta">${n === i.chair ? 'Chair · ' : ''}${pend} pending</span></div></li>`; }).join('')}</ul></div>`, { acts: A.can('master.edit') ? '<a class="btn ghost sm" href="#master/committees">Edit</a>' : '' });
      };
      const R = T.filter(t => t.step === 2);
      return A.ph('Thesis workflow', 'Committee review', 'Workload and progress of Committees A, B and C. Reviewer identities are hidden from students.')
        + (un.length && A.can('committee.edit') ? A.card('Waiting for a committee', `<ul class="rows">${un.map(t => `<li><span class="ic gold">${A.ic('users')}</span><div class="body"><b>${esc(t.title)}</b><span class="meta">${esc(t.name)} · ${esc(t.dept)} · submitted ${fmt(t.docs.protocol[0]?.d)}</span></div>${A.btn('Assign', 'assignDlg', t.en, 'sm')}</li>`).join('')}</ul>`, { p0: true }) + '<div style="height:18px"></div>' : '')
        + `<div class="g3" style="margin-bottom:18px">${Object.keys(A.S.m.com).map(card).join('')}</div>`
        + `<section class="card"><div class="card-h"><h2>Protocols in committee review</h2></div>${A.table({ id: 'comrev', rows: R, cols: [
          { l: 'Student', v: t => t.name, r: stu }, { l: 'Committee', v: t => t.committee, r: t => 'Committee ' + esc(t.committee) },
          { l: 'Version', v: t => A.nv(t), r: t => 'v' + A.nv(t) },
          { l: 'Decisions', r: t => { const rs = A.reviewers(t), d = t.dec[A.nv(t)] || {}; return `${rs.filter(r => d[r]).length} of ${rs.length}`; } },
          { l: 'Waiting', v: t => A.lastVD(t), r: t => `${A.since(A.lastVD(t))} days` }, { l: 'Status', r: t => A.ssChip(t) }, { l: 'Health', r: t => A.hChip(t) }, { l: '', r: open }] })}</section>`;
    }
  };

  /* ---------- Presentations ---------- */
  A.EXPORTS.pres = () => ({ title: 'Presentation schedule', head: ['Date', 'Time', 'Venue', 'Student', 'Thesis ID', 'Committee', 'Outcome', 'Final comments'], rows: V().filter(t => t.pres).map(t => [fmt(t.pres.out ? t.pres.od : t.pres.d), t.pres.time, t.pres.venue, t.name, t.id, t.committee, t.pres.out, t.pres.fc]) });
  A.pages.presentations = {
    title: 'Presentations', group: 'Thesis workflow', perm: 'presentation.view',
    render() {
      const T = V(), toSched = T.filter(t => (t.step === 2 && t.ss === 'wait') || (t.step === 3 && t.ss === 'wait'));
      const up = T.filter(t => t.step === 3 && t.ss === 'review' && t.pres?.d).sort((a, b) => a.pres.d < b.pres.d ? -1 : 1);
      const past = T.filter(t => t.pres?.out).sort((a, b) => a.pres.od < b.pres.od ? 1 : -1);
      const byDay = {}; up.forEach(t => (byDay[t.pres.d] ||= []).push(t));
      const cal = Object.keys(byDay).length ? Object.entries(byDay).map(([d, L]) => `<div style="display:grid;grid-template-columns:86px minmax(0,1fr);gap:14px;padding:14px 18px;border-top:1px solid var(--line-2)"><div style="text-align:center;border:1px solid var(--line);border-radius:8px;padding:6px 0;background:${A.until(d) <= 0 ? 'var(--warn-bg)' : '#fff'}"><div class="xs mut" style="text-transform:uppercase;letter-spacing:.1em">${A.loc(d).toLocaleDateString('en-IN', { month: 'short' })}</div><div class="serif" style="font-size:26px;font-weight:600;line-height:1.1">${A.loc(d).getDate()}</div><div class="xs mut">${A.loc(d).toLocaleDateString('en-IN', { weekday: 'short' })}</div></div><div class="stack sm">${L.map(t => `<div class="acts" style="justify-content:space-between"><div><b>${esc(t.pres.time)} · ${esc(t.name)}</b><br><span class="mut sm">${esc(t.title)}<br>${esc(t.pres.venue)} · Committee ${esc(t.committee)}</span></div><div class="acts">${A.until(d) <= 0 && A.can('presentation.approve') ? A.btn('Record outcome', 'outDlg', t.en, 'gold sm') : ''}${A.can('presentation.edit') ? A.btn('Reschedule', 'schedDlg', t.en, 'ghost sm') : ''}</div></div>`).join('')}</div></div>`).join('') : A.empty('No presentations scheduled');
      return A.ph('Thesis workflow', 'Presentations', 'Schedule protocol presentations and record the outcome and final comments on the day.', A.exportBtns('pres|reports.export'))
        + `<div class="main-side"><div class="stack">${A.card('Upcoming', cal, { p0: true, sub: `${up.length} scheduled` })}
          ${A.card('Outcomes recorded', A.table({ id: 'prespast', rows: past, size: 8, cols: [{ l: 'Date', v: t => t.pres.od, r: t => fmt(t.pres.od) }, { l: 'Student', v: t => t.name, r: stu }, { l: 'Outcome', v: t => t.pres.out, r: t => A.chip(t.pres.out, t.pres.out === 'Present again' ? 'warn' : 'ok') }, { l: 'Final comments', r: t => `<span class="sm">${esc(t.pres.fc || '—')}</span>` }] }), { p0: true })}</div>
          <div class="stack">${A.card('Ready to schedule', toSched.length ? `<ul class="rows">${toSched.map(t => `<li><span class="ic gold">${A.ic('cal')}</span><div class="body"><b>${esc(t.name)}</b><span class="meta">${esc(t.id)} · Committee ${esc(t.committee)}${t.step === 3 ? ' · presenting again' : ''}</span></div>${A.can('presentation.edit') ? A.btn('Schedule', 'schedDlg', t.en, 'sm') : ''}</li>`).join('')}</ul>` : A.empty('Nothing to schedule'), { p0: true })}
          ${A.card('Revised protocols', (() => { const L = T.filter(t => t.step === 4); return L.length ? `<ul class="rows">${L.map(t => `<li><span class="ic ${t.ss === 'review' ? 'gold' : A.until(t.finDue) < 0 ? 'bad' : ''}">${A.ic('file')}</span><div class="body"><a href="#thesis/${t.en}"><b>${esc(t.name)}</b></a><span class="meta">${t.ss === 'review' ? 'Uploaded, waiting for check' : `Due ${fmt(t.finDue)}, ${A.dueTxt(t.finDue)}`}</span></div></li>`).join('')}</ul>` : A.empty('None'); })(), { p0: true, sub: A.S.cfg.fin + '-day countdown after the presentation' })}</div></div>`;
    }
  };

  /* ---------- Approvals ---------- */
  A.EXPORTS.appr = () => ({ title: 'RRB and IEC approvals', head: ['Student', 'Thesis ID', 'Department', 'RRB no.', 'RRB date', 'IEC no.', 'IEC date', 'IEC completion no.', 'IEC completion date'], rows: V().filter(t => t.rrb || t.iec).map(t => [t.name, t.id, t.dept, t.rrb?.no, fmt(t.rrb?.d), t.iec?.no, fmt(t.iec?.d), t.iecDone?.no, fmt(t.iecDone?.d)]) });
  A.pages.approvals = {
    title: 'RRB and IEC approvals', group: 'Thesis workflow', perm: 'approval.view',
    render() {
      const T = V(), q = (L, k, l) => L.length ? `<ul class="rows">${L.map(t => `<li><span class="ic gold">${A.ic('seal')}</span><div class="body"><a href="#thesis/${t.en}"><b>${esc(t.name)}</b></a><span class="meta">${esc(t.id)} · waiting ${A.since(t.upd)} days</span></div>${A.can('approval.approve') ? A.btn(l, 'apprDlg', t.en + '|' + k, 'sm') : ''}</li>`).join('')}</ul>` : A.empty('Nothing waiting');
      const done = T.filter(t => t.rrb);
      return A.ph('Thesis workflow', 'RRB and IEC approvals', 'Record Research Review Board approval, ethics approval and the IEC approval of completion with reference numbers and letters.', A.exportBtns('appr|reports.export'))
        + `<div class="g3" style="margin-bottom:18px">${A.card('Waiting for RRB', q(T.filter(t => t.step === 5), 'rrb', 'Record RRB'), { p0: true })}${A.card('Waiting for IEC', q(T.filter(t => t.step === 6), 'iec', 'Record IEC'), { p0: true })}${A.card('IEC approval of completion', q(T.filter(t => t.step === 9 && !t.iecDone), 'iecF', 'Record'), { p0: true })}</div>`
        + `<section class="card"><div class="card-h"><h2>Approvals on record</h2></div>${A.table({ id: 'appr', rows: done, cols: [{ l: 'Student', v: t => t.name, r: stu }, { l: 'RRB', v: t => t.rrb?.d, r: t => `<span class="mono">${esc(t.rrb?.no)}</span><br><span class="mut xs">${fmt(t.rrb?.d)}</span>` }, { l: 'IEC', v: t => t.iec?.d || '', r: t => t.iec ? `<span class="mono">${esc(t.iec.no)}</span><br><span class="mut xs">${fmt(t.iec.d)}</span>` : A.chip('Pending', 'warn') }, { l: 'IEC completion', r: t => t.iecDone ? `<span class="mono">${esc(t.iecDone.no)}</span><br><span class="mut xs">${fmt(t.iecDone.d)}</span>` : '<span class="mut">—</span>' }, { l: 'Stage', r: t => esc(A.stage(t)) }] })}</section>`;
    }
  };

  /* ---------- Progress reports ---------- */
  const reps = () => V().flatMap(t => t.reps.map(r => ({ t, r })));
  A.EXPORTS.reps = () => ({ title: 'Progress reports', head: ['Student', 'Thesis ID', 'Guide', 'Report', 'Due', 'Submitted', 'Status', 'Work done'], rows: reps().map(({ t, r }) => [t.name, t.id, t.guide, r.n, fmt(r.due), fmt(r.d), r.s === 'done' ? 'Approved' : r.s === 'review' ? 'With guide' : 'Not submitted', r.t]) });
  A.pages.progress = {
    title: 'Progress reports', group: 'Thesis workflow', perm: 'progress.view',
    render() {
      const f = A.F.reps ||= {}, L = reps().filter(({ t, r }) => (!f.s || (f.s === 'late' ? r.s === 'draft' && A.until(r.due) < 0 : r.s === f.s)) && (!f.g || t.guide === f.g));
      const all = reps();
      return A.ph('Thesis workflow', 'Progress reports', 'Six-monthly reports from IEC approval to final submission. The guide approves each one.', A.exportBtns('reps|reports.export'))
        + `<div class="kpis" style="margin-bottom:18px">${A.kpi('With guides', all.filter(x => x.r.s === 'review').length, 'Waiting for approval')}${A.kpi('Overdue', all.filter(x => x.r.s === 'draft' && A.until(x.r.due) < 0).length, 'Not submitted', { dot: 'var(--bad)' })}${A.kpi('Due in 30 days', all.filter(x => x.r.s === 'draft' && A.until(x.r.due) >= 0 && A.until(x.r.due) <= 30).length)}${A.kpi('Approved', all.filter(x => x.r.s === 'done').length)}</div>`
        + `<section class="card"><div class="filters">${A.fld('Status', `<select data-f="reps.s">${A.opt([['review', 'With guide'], ['draft', 'Not submitted'], ['late', 'Overdue'], ['done', 'Approved']], f.s, 'Any')}</select>`)}${A.fld('Guide', `<select data-f="reps.g">${A.opt(A.S.m.guides.map(g => g.n), f.g, 'Any guide')}</select>`)}</div>
        ${A.table({ id: 'reps', rows: L, cols: [{ l: 'Student', v: x => x.t.name, r: x => stu(x.t) }, { l: 'Guide', v: x => x.t.guide, r: x => esc(x.t.guide) }, { l: 'Report', v: x => x.r.n, r: x => `${x.r.n} of ${x.t.reps.length}` }, { l: 'Due', v: x => x.r.due, r: x => `${fmt(x.r.due)}${x.r.s === 'draft' ? `<br><span class="xs ${A.until(x.r.due) < 0 ? '' : 'mut'}" style="${A.until(x.r.due) < 0 ? 'color:var(--bad)' : ''}">${A.dueTxt(x.r.due)}</span>` : ''}` }, { l: 'Status', v: x => x.r.s, r: x => A.chip(x.r.s === 'done' ? 'Approved' : x.r.s === 'review' ? 'With guide' : x.r.note ? 'Returned' : 'Not submitted', x.r.s === 'done' ? 'ok' : x.r.s === 'review' ? 'info' : x.r.note ? 'bad' : 'plain') }, { l: 'Summary', r: x => `<span class="sm">${esc(x.r.t || x.r.note || '')}</span>` }, { l: '', r: x => x.r.s === 'review' && A.can('progress.verify') && (A.myRole().scope !== 'guide' || x.t.guide === A.me().name || x.t.coguide === A.me().name) ? `<div class="acts">${A.btn('Approve', 'repOk', x.t.en, 'sm')}${A.btn('Return', 'repBack', x.t.en, 'danger sm')}</div>` : '' }] })}</section>`;
    }
  };

  /* ---------- Final submission and hard copies ---------- */
  A.EXPORTS.hard = () => ({ title: 'Hard-copy register', head: ['Student', 'Thesis ID', 'Final submitted', 'Due', 'Received', 'Copies', 'Received by', 'Status'], rows: V().filter(t => t.finalSub).map(t => [t.name, t.id, fmt(t.finalSub.d), fmt(t.hardDue), fmt(t.hard?.d), t.hard?.copies, t.hard?.by, t.hard ? 'Received' : A.until(t.hardDue) < 0 ? 'Overdue' : 'Pending']) });
  A.pages.hardcopies = {
    title: 'Final submission', group: 'Thesis workflow', perm: 'hardcopy.view',
    render() {
      const T = V(), pend = T.filter(t => t.step === 8 && t.ss === 'review'), all = T.filter(t => t.finalSub), tot = +A.S.cfg.hard;
      const cnt = t => { const left = A.until(t.hardDue), pct = Math.max(0, Math.min(100, (tot - left) / tot * 100)); return `<div style="display:grid;gap:4px;min-width:160px"><span class="sm ${left < 0 ? 'b' : ''}" style="${left < 0 ? 'color:var(--bad)' : ''}">${left < 0 ? `${-left} days overdue` : `${left} of ${tot} days left`}</span><div class="meter"><i style="width:${pct}%;background:${left < 0 ? 'var(--bad)' : left <= +A.S.cfg.hardAlert ? 'var(--warn)' : 'var(--navy-700)'}"></i></div></div>`; };
      return A.ph('Thesis workflow', 'Final submission and hard copies', `The student submits the final thesis online, then hands in bound copies within ${tot} days. Record the receipt here.`, A.exportBtns('hard|reports.export'))
        + `<div class="kpis" style="margin-bottom:18px">${A.kpi('Hard copies pending', pend.length)}${A.kpi('Overdue', pend.filter(t => A.until(t.hardDue) < 0).length, '', { dot: 'var(--bad)' })}${A.kpi('Due within ' + A.S.cfg.hardAlert + ' days', pend.filter(t => A.until(t.hardDue) >= 0 && A.until(t.hardDue) <= +A.S.cfg.hardAlert).length, '', { dot: 'var(--warn)' })}${A.kpi('Received', all.filter(t => t.hard).length)}</div>`
        + A.card('Countdown', pend.length ? A.table({ id: 'hardp', rows: pend, foot: false, cols: [{ l: 'Student', v: t => t.name, r: stu }, { l: 'Submitted online', v: t => t.finalSub.d, r: t => fmt(t.finalSub.d) }, { l: 'Due', v: t => t.hardDue, r: t => fmt(t.hardDue) }, { l: 'Countdown', v: t => t.hardDue, r: cnt }, { l: '', r: t => `<div class="acts">${A.can('hardcopy.edit') ? A.btn('Record receipt', 'hardDlg', t.en, 'sm') : ''}${A.can('notification.create') ? A.btn('Send alert', 'hardAlert', t.en, 'ghost sm') : ''}</div>` }] }) : A.empty('No hard copies pending'), { p0: true })
        + '<div style="height:18px"></div>' + A.card('Register', A.table({ id: 'hardr', rows: all.filter(t => t.hard), cols: [{ l: 'Student', v: t => t.name, r: stu }, { l: 'Received', v: t => t.hard.d, r: t => fmt(t.hard.d) }, { l: 'Copies', v: t => t.hard.copies, r: t => t.hard.copies }, { l: 'Received by', r: t => esc(t.hard.by) }, { l: 'On time', r: t => t.hard.d <= t.hardDue ? A.chip('On time', 'ok') : A.chip(`${Math.round((A.loc(t.hard.d) - A.loc(t.hardDue)) / 864e5)} days late`, 'warn') }, { l: 'Next', r: t => esc(A.stage(t)) }] }), { p0: true });
    }
  };
  A.act.hardAlert = en => { const th = A.byEn(en); A.mail(A.until(th.hardDue) < 0 ? 'remHard' : 'hard', th.name, th, { date: fmt(th.hardDue) }); A.log('Hard-copy alert sent', th); A.after('Alert sent to ' + th.name); };

  /* ---------- Certificates ---------- */
  A.EXPORTS.certs = () => ({ title: 'Certificate register', head: ['Certificate no.', 'Issued', 'Student', 'Enrolment', 'Thesis ID', 'Verification code', 'Status'], rows: V().flatMap(t => [...(t.cert ? [[t.cert.no, fmt(t.cert.d), t.name, t.en, t.id, t.cert.code, 'Valid']] : []), ...(t.revoked || []).map(c => [c.no, fmt(c.d), t.name, t.en, t.id, c.code, 'Revoked ' + fmt(c.rd)])]) });
  A.pages.certificates = {
    title: 'Certificates', group: 'Thesis workflow', perm: 'certificate.view',
    render() {
      const T = V(), ready = T.filter(t => t.step === 9), issued = T.filter(t => t.cert), rev = T.flatMap(t => (t.revoked || []).map(c => ({ t, c })));
      return A.ph('Thesis workflow', 'Completion certificates', 'Issue PDF certificates with a QR code. Anyone can check a certificate on the public verification page.', `<a class="btn ghost" target="_blank" href="../student/#verify">${A.ic('shield')}Public verification page</a>` + A.exportBtns('certs|certificate.export'))
        + `<div class="kpis" style="margin-bottom:18px">${A.kpi('Issued', issued.length)}${A.kpi('Ready to issue', ready.filter(t => t.iecDone).length, 'IEC completion recorded')}${A.kpi('Waiting for IEC', ready.filter(t => !t.iecDone).length)}${A.kpi('Revoked', rev.length)}</div>`
        + (ready.length ? A.card('Issue queue', `<ul class="rows">${ready.map(t => `<li><span class="ic ${t.iecDone ? 'gold' : ''}">${A.ic('cert')}</span><div class="body"><a href="#thesis/${t.en}"><b>${esc(t.name)}</b></a><span class="meta">${esc(t.id)} · hard copies ${fmt(t.hard?.d)} · ${t.iecDone ? 'IEC ' + esc(t.iecDone.no) : 'IEC completion approval pending'}</span></div>${t.iecDone ? (A.can('certificate.approve') ? A.btn('Issue certificate', 'certIssue', t.en, 'sm gold') : '') : (A.can('approval.approve') ? A.btn('Record IEC', 'apprDlg', t.en + '|iecF', 'ghost sm') : '')}</li>`).join('')}</ul>`, { p0: true }) + '<div style="height:18px"></div>' : '')
        + A.card('Register', A.table({ id: 'certs', rows: issued, empty: 'No certificates issued yet', cols: [{ l: 'Certificate', v: t => t.cert.no, r: t => `<span class="mono">${esc(t.cert.no)}</span>` }, { l: 'Student', v: t => t.name, r: stu }, { l: 'Issued', v: t => t.cert.d, r: t => fmt(t.cert.d) }, { l: 'Verification code', r: t => `<a class="mono" target="_blank" href="${A.verifyUrl(t.cert.code)}">${esc(t.cert.code)}</a>` }, { l: 'Status', r: () => A.chip('Valid', 'ok') }, { l: '', r: t => `<div class="acts">${A.btn('View', 'certView', t.en, 'ghost sm')}${A.can('certificate.export') ? A.btn('PDF', 'certPdf', t.en, 'ghost sm') : ''}</div>` }] }), { p0: true })
        + (rev.length ? '<div style="height:18px"></div>' + A.card('Revoked', `<ul class="rows">${rev.map(({ t, c }) => `<li><span class="ic bad">${A.ic('alert')}</span><div class="body"><b>${esc(c.no)} · ${esc(t.name)}</b><span class="meta">Revoked ${fmt(c.rd)} · ${esc(c.why)}</span></div></li>`).join('')}</ul>`, { p0: true }) : '');
    }
  };
})(window.A);
