/* Dashboard: adapts to the signed-in role and its data scope */
(function (A) {
  'use strict';
  const { esc, fmt } = A;

  A.GROUPS = {
    assign: ['Awaiting committee', t => t.step === 1 && t.ss === 'review'],
    review: ['Committee review', t => t.step === 2],
    pres: ['Presentation and revision', t => t.step === 3 || t.step === 4],
    appr: ['RRB and IEC', t => t.step === 5 || t.step === 6],
    prog: ['Research in progress', t => t.step === 7],
    final: ['Final submission', t => t.step === 8 || t.step === 9],
    done: ['Completed', t => t.step >= 10],
    notsub: ['Not yet submitted', t => t.step === 1 && t.ss === 'open'],
    red: ['Overdue', t => A.health(t).k === 'red'],
    amber: ['Needs attention', t => A.health(t).k === 'amber']
  };
  A.act.goTheses = v => { A.F.theses = { grp: v }; A.TS.theses && (A.TS.theses.p = 1); A.go('theses'); };
  A.act.goStage = v => { A.F.theses = { stage: v }; A.go('theses'); };

  const QI = { assign: 'users', chase: 'clock', sched: 'cal', out: 'check', fin: 'file', rrb: 'seal', iec: 'seal', rep: 'chart', hard: 'box', iecF: 'seal', cert: 'cert' };
  A.queueList = (Q, limit = 8) => Q.length ? `<ul class="rows">${Q.slice(0, limit).map(q => `<li><span class="ic ${q.prio === 'high' ? 'bad' : 'gold'}">${A.ic(QI[q.k] || 'file')}</span><div class="body"><b>${esc(q.t)}</b><span class="meta">${esc(q.th.name)} · ${esc(q.th.id)} · ${esc(q.th.dept)}${q.due ? ' · ' + fmt(q.due) : ''}</span></div><a class="btn ghost sm" href="#thesis/${q.th.en}">Open</a></li>`).join('')}</ul>${Q.length > limit ? `<div class="tfoot"><span>${Q.length - limit} more</span><a href="#theses">See all theses</a></div>` : ''}` : A.empty('Nothing is waiting', 'Every record is with the student or another office.');

  A.pages.dashboard = {
    title: 'Dashboard', group: 'Overview', perm: 'dashboard.view',
    render() {
      const u = A.me(), r = A.myRole(), T = A.visible().filter(t => !t.archived), act = T.filter(t => t.step < 10);
      const h = new Date().getHours(), hi = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
      const Q = A.queue(T).filter(q => A.can(q.perm));
      const n = k => T.filter(A.GROUPS[k][1]).length;
      const scope = A.SCOPES[r.scope][0] + (r.scope === 'department' ? ': ' + u.dept : '');
      let h1 = A.ph(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), `${hi}, ${esc(u.name.replace(/^(Dr|Prof|Mr|Ms)\.?\s+/, ''))}`, `${esc(r.name)} · ${esc(scope)} · ${A.plural(T.length, 'thesis', 'theses')} in view`,
        (A.can('notification.administer') ? `<a class="btn ghost" href="#emails/reminders">${A.ic('bell')}Reminders${A.dueReminders().length ? ` (${A.dueReminders().length})` : ''}</a>` : '') + (A.can('reports.view') ? `<a class="btn" href="#reports">${A.ic('list')}Reports</a>` : ''));

      // Reviewer and guide panels first, they are the person's own work
      let mine = '';
      if (A.isReviewer()) {
        const R = T.filter(t => t.step === 2 && t.ss === 'review' && A.COM(t.committee).includes(u.name));
        const todo = R.filter(t => !t.coi[u.name] || (!t.coi[u.name].c && !t.dec[A.nv(t)]?.[u.name]));
        mine += A.card('Protocols waiting for your review', todo.length ? `<ul class="rows">${todo.map(t => `<li><span class="ic gold">${A.ic('review')}</span><div class="body"><b>${esc(t.title)}</b><span class="meta">${esc(t.id)} · version ${A.nv(t)} · ${t.coi[u.name] ? 'waiting ' + A.since(A.lastVD(t)) + ' days' : 'conflict of interest not declared yet'}</span></div><a class="btn sm" href="#review/${t.en}">Review</a></li>`).join('')}</ul>` : A.empty('No protocols waiting for you'), { sub: 'Committee ' + A.myComs(u.name).join(', '), p0: true, acts: '<a class="btn ghost sm" href="#myreviews">All my reviews</a>' });
      }
      if (A.isGuide()) {
        const R = T.filter(t => t.step === 7 && t.ss === 'review' && (t.guide === u.name || t.coguide === u.name));
        mine += A.card('Progress reports waiting for you', R.length ? `<ul class="rows">${R.map(t => { const rp = t.reps.find(x => x.s === 'review'); return `<li><span class="ic gold">${A.ic('chart')}</span><div class="body"><b>${esc(t.name)}: report ${rp.n} of ${t.reps.length}</b><span class="meta">${esc(t.id)} · submitted ${fmt(rp.d)}</span></div><a class="btn sm" href="#thesis/${t.en}/progress">Open</a></li>`; }).join('')}</ul>` : A.empty('No reports waiting'), { p0: true, acts: '<a class="btn ghost sm" href="#mystudents">My students</a>' });
      }

      const kpis = `<div class="kpis">${[
        ['Active theses', act.length, `${n('done')} completed`, '', ''],
        ['Awaiting committee', n('assign'), 'Submitted, not assigned', 'assign', ''],
        ['Committee review', n('review'), 'Version-linked review', 'review', ''],
        ['Presentation and revision', n('pres'), 'Scheduled or revising', 'pres', ''],
        ['RRB and IEC', n('appr'), 'Approvals pending', 'appr', ''],
        ['Research in progress', n('prog'), 'Six-monthly reports', 'prog', ''],
        ['Final submission', n('final'), 'Hard copies and certificate', 'final', ''],
        ['Overdue', n('red'), `${n('amber')} need attention`, 'red', 'var(--bad)']
      ].map(([k, v, d, g, dot]) => A.kpi(k, v, d, g ? { act: 'goTheses', val: g, dot } : { dot })).join('')}</div>`;

      const stages = A.STEPS.map((s, i) => ({ k: i, l: s.name, v: T.filter(t => t.step === i).length })).filter(x => x.k > 0).concat([{ k: 10, l: 'Completed', v: n('done') }]);
      const rag = ['red', 'amber', 'green'].map(k => [k, act.filter(t => A.health(t).k === k).length]);
      const ragHtml = `<div class="legend" style="margin-bottom:12px">${rag.map(([k, v]) => `<span><span class="badge-rag" style="background:var(--${k === 'red' ? 'bad' : k === 'amber' ? 'warn' : 'ok'})"></span>${k === 'red' ? 'Overdue' : k === 'amber' ? 'Needs attention' : 'On track'}: <b style="color:var(--ink)">${v}</b></span>`).join('')}</div>`;

      const depts = [...new Set(T.map(t => t.dept))].sort().map(d => { const D = T.filter(t => t.dept === d); return { d, n: D.length, act: D.filter(t => t.step < 10).length, risk: D.filter(t => A.health(t).k === 'red').length, done: D.filter(t => t.step >= 10).length, avg: Math.round(D.reduce((s, t) => s + Math.min(10, t.step), 0) / D.length * 10) }; });
      const deptHtml = `<div class="tw"><table class="t"><thead><tr><th>Department</th><th class="right">Theses</th><th class="right">Active</th><th class="right">Overdue</th><th class="right">Completed</th><th style="width:28%">Average progress</th></tr></thead><tbody>${depts.map(x => `<tr class="click" data-act="goDept" data-v="${esc(x.d)}"><td><b class="b">${esc(x.d)}</b></td><td class="right">${x.n}</td><td class="right">${x.act}</td><td class="right">${x.risk ? `<span style="color:var(--bad);font-weight:600">${x.risk}</span>` : 0}</td><td class="right">${x.done}</td><td><div style="display:flex;gap:8px;align-items:center"><div class="meter grow"><i style="width:${x.avg}%"></i></div><span class="sm mut">${x.avg}%</span></div></td></tr>`).join('') || '<tr><td colspan="6" class="empty">No theses in view</td></tr>'}</tbody></table></div>`;

      const up = [];
      T.forEach(t => {
        if (t.step === 3 && t.pres?.d && !t.pres.out) up.push({ d: t.pres.d, t: 'Presentation, ' + t.pres.time, th: t, ic: 'cal' });
        if (t.step === 4 && ['open', 'revise'].includes(t.ss) && t.finDue) up.push({ d: t.finDue, t: 'Revised protocol due', th: t, ic: 'file' });
        if (t.step === 8 && t.ss === 'review' && t.hardDue) up.push({ d: t.hardDue, t: 'Hard copies due', th: t, ic: 'box' });
        if (t.step === 7) { const rp = t.reps.find(x => x.s === 'draft'); if (rp && A.until(rp.due) <= 45) up.push({ d: rp.due, t: `Progress report ${rp.n} due`, th: t, ic: 'chart' }); }
      });
      up.sort((a, b) => a.d < b.d ? -1 : 1);
      const upHtml = up.length ? `<ul class="rows">${up.slice(0, 7).map(x => `<li><span class="ic ${A.until(x.d) < 0 ? 'bad' : A.until(x.d) <= 3 ? 'warn' : ''}">${A.ic(x.ic)}</span><div class="body"><a href="#thesis/${x.th.en}"><b>${esc(x.t)}</b></a><span class="meta">${esc(x.th.name)} · ${fmt(x.d)}, ${A.dueTxt(x.d)}</span></div></li>`).join('')}</ul>` : A.empty('No upcoming dates');

      const ids = new Set(T.map(t => t.id)), all = r.scope === 'all';
      const acts = A.S.audit.filter(a => all ? true : ids.has(a.rec)).filter(a => A.seesNames() || a.role !== 'Reviewer' || a.who === u.name).slice(0, 8);
      const actHtml = `<ul class="rows">${acts.map(a => `<li>${A.av(a.who)}<div class="body"><span><b class="b">${esc(a.who)}</b> <span class="mut">· ${esc(a.role)}</span></span><span>${esc(a.act)}</span><span class="meta">${A.fmtT(a.d)}${a.rec !== '—' ? ' · ' + esc(a.rec) : ''}</span></div></li>`).join('') || '<li class="mut">No activity</li>'}</ul>`;

      const showOffice = A.canAny('committee.edit', 'presentation.edit', 'approval.approve', 'hardcopy.edit', 'certificate.approve', 'thesis.edit');
      return h1 + `<div class="stack">${mine ? `<div class="g2">${mine}</div>` : ''}${kpis}
        <div class="main-side">
          <div class="stack">
            ${showOffice ? A.card('Action queue', A.queueList(Q), { sub: 'Records waiting for your office, most urgent first', p0: true, acts: `<span class="chip ${Q.filter(q => q.prio === 'high').length ? 'bad' : 'ok'}">${Q.filter(q => q.prio === 'high').length} urgent</span>` }) : ''}
            ${A.card('Theses by stage', ragHtml + A.hbars(stages, 'goStage'), { sub: 'Select a bar to open those records' })}
            ${A.card('Departments', deptHtml, { p0: true, sub: 'Select a department to filter the thesis list' })}
          </div>
          <div class="stack">${A.card('Coming up', upHtml, { p0: true })}${A.card('Recent activity', actHtml, { p0: true, acts: A.can('audit.view') ? '<a class="btn ghost sm" href="#audit">Audit log</a>' : '' })}</div>
        </div></div>`;
    }
  };
  A.act.goDept = v => { A.F.theses = { dept: v }; A.go('theses'); };
})(window.A);
