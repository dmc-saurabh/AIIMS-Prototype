/* Module 2 engine: statuses, monitoring rules, action queue, funding and transitions */
(function (A) {
  'use strict';
  const { day, fmt, addD } = A;
  A.byKey = k => A.S.rp.find(p => p.key === k);
  A.pmail = (k, to, p, x = {}) => A.mail(k, to, { id: p.id, name: p.pi, title: p.title }, { pi: p.pi, stage: A.STAGES2[p.rs], ...x });
  A.pv = p => p.docs.filter(d => d.k === 'protocol').length;
  A.inr = n => '₹' + Math.round(+n || 0).toLocaleString('en-IN');
  A.lakh = n => '₹' + ((+n || 0) / 1e5).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' L';
  A.team = p => [p.pi, ...p.cois.map(c => c.n)];
  A.hodOf = p => A.S.m.depts.find(d => d.n === p.dept)?.hod || '';
  A.frcNames = () => A.can('frc.administer');
  A.frcAlias = (p, r) => 'Reviewer ' + ((p.rev?.m || []).indexOf(r) + 1);
  A.frcName = (p, r) => A.me()?.name === r ? r + ' (you)' : A.frcNames() ? r : A.frcAlias(p, r);
  A.hodOn = () => +A.S.rm.rag.hod !== 0;

  /* What the signed-in person may do on one project. Faculty act on projects they lead;
     a co-investigator only views, completes own forms, and adds updates when the PI delegates. */
  const DELEG = ['quarterly.submit', 'milestone.edit', 'outputs.edit'];
  A.pcan = (p, perm) => {
    if (!A.can(perm)) return false;
    if (A.myRole().scope !== 'guide' || /\.(view|export|create)$/.test(perm)) return true;
    const u = A.me().name;
    return p.pi === u || (p.delegate === u && DELEG.includes(perm));
  };

  /* ---------- Status 1 of 3: workflow, worked out from the actions taken ---------- */
  A.active = p => !p.closed && !p.archived && p.sub !== 'draft';
  const liveRev = p => p.rev.m.filter(r => !p.rev.coi[r]?.c);
  A.frcPend = p => p.rev ? liveRev(p).filter(r => !p.rev.dec[A.pv(p)]?.[r]) : [];
  A.revIn = p => p.rev?.rounds?.at(-1)?.d || p.screened || p.created;
  A.inPres = p => !!p.rev?.presNeed && !p.rev.presOut && (!!p.rev.presD || !A.frcPend(p).length);
  /* The exact step inside the workflow: drives the next action, the queue and the reminders */
  A.step = p => {
    if (p.archived) return 'archived';
    if (p.closed) return 'closed';
    if (p.sub === 'draft' || p.sub === 'returned') return p.sub;
    if (!p.appr) return !p.screened ? 'screen' : p.sub === 'revision' ? 'revise' : p.rec ? 'approve' : !p.rev ? 'assign' : A.inPres(p) ? 'pres' : 'review';
    if (p.closure && p.closure.s !== 'returned') return p.closure.s === 'verified' ? 'closeRc' : 'closeHod';
    if (p.rs < 5) return ['', '', 'ethics', 'funding', 'reg'][p.rs];
    return 'study';
  };
  const FUND = p => p.fund.sanctioned || p.stages[3].s === 'na';
  A.wf = p => p.closed ? 5 : p.appr ? (FUND(p) ? 4 : 3) : !p.screened || ['draft', 'returned'].includes(p.sub) ? 0 : p.rev && A.inPres(p) ? 2 : 1;
  A.wfDates = p => [p.stages[0].out || p.created, p.screened, p.rev?.presD || '', p.appr?.d, p.fund.sD || p.stages[3].out, p.cert?.d || p.stages[10].out];

  /* ---------- Funding maths ---------- */
  A.fundCalc = p => {
    const f = p.fund, released = f.inst.filter(i => i.rel).reduce((s, i) => s + i.amt, 0), spent = f.exp.filter(e => e.kind !== 'committed').reduce((s, e) => s + e.amt, 0), committed = f.exp.filter(e => e.kind === 'committed').reduce((s, e) => s + e.amt, 0);
    const byHead = Object.fromEntries(Object.keys(f.heads).map(h => [h, { alloc: f.heads[h], spent: f.exp.filter(e => e.head === h && e.kind !== 'committed').reduce((s, e) => s + e.amt, 0), committed: f.exp.filter(e => e.head === h && e.kind === 'committed').reduce((s, e) => s + e.amt, 0) }]));
    return { applied: f.applied, sanctioned: f.sanctioned, released, ytr: f.sanctioned - released, spent, committed, unspent: released - spent, util: released ? Math.round(spent / released * 100) : 0, byHead };
  };
  A.headUse = h => h.alloc ? Math.round((h.spent + h.committed) / h.alloc * 100) : h.spent + h.committed ? 999 : 0;

  /* ---------- Quarterly status: reporting starts once the project is Ongoing ---------- */
  A.qApplies = p => A.active(p) && A.wf(p) === 4;
  const qFrom = p => p.fund.sD || p.stages[3].out || p.appr.d;
  A.qState = p => {
    if (!A.qApplies(p)) return null;
    const last = A.qPrev(A.qOf(day(0))), at = (Q, next) => ({ Q, q: A.qName(Q), due: A.qDue(Q), have: p.qs.find(x => x.q === A.qName(Q)), next });
    return A.qEnd(last) < qFrom(p) ? at(A.qOf(day(0)), true) : at(last, false);
  };
  /* The update the PI can send now: the last quarter if it is still open, otherwise the current one */
  A.qOpen = p => {
    const q = A.qState(p); if (!q) return null;
    if (!q.have || q.have.s === 'returned') return q;
    if (q.next || ['hod', 'rc'].includes(q.have.s)) return null;
    const Q = A.qOf(day(0)), have = p.qs.find(x => x.q === A.qName(Q));
    return have && have.s !== 'returned' ? null : { Q, q: A.qName(Q), due: A.qDue(Q), have, next: true };
  };

  /* ---------- Status 3 of 3: RAG set by the Research Cell, plus the automatic At-Risk flag ---------- */
  A.atRisk = p => {
    if (!A.active(p)) return [];
    const W = p.ms.filter(m => !m.done && A.since(m.due) > 0).map(m => `Milestone “${m.t}” is ${A.plural(A.since(m.due), 'day')} overdue`), idle = A.since(p.upd);
    if (idle > +A.S.rm.rag.idle) W.push(`No update for ${idle} days`);
    return W;
  };
  /* Deadlines and limits that need attention but do not change RAG by themselves */
  A.alerts = p => {
    if (!A.active(p)) return [];
    const R = A.S.rm.rag, W = [], e = A.ethicsNow(p), q = A.qState(p);
    if (e) { const n = A.until(e.exp); if (n < 0) W.push(`${e.type} approval expired ${-n} days ago`); else if (n <= +R.ethicsWarn) W.push(`${e.type} renewal due ${A.dueTxt(e.exp)}`); }
    if (q && !q.next && !q.have && A.until(q.due) < 0) W.push(`Quarterly update ${q.q} is overdue`);
    p.fund.uc.filter(u => !u.sub && A.until(u.due) <= +R.ucWarn).forEach(u => W.push(`UC/SE ${u.per} ${A.dueTxt(u.due)}`));
    Object.entries(A.fundCalc(p).byHead).forEach(([h, x]) => { const n = A.headUse(x); if (n > 100) W.push(`${h} is over-spent`); else if (n >= +R.headWarn) W.push(`${h} is ${n}% used`); });
    if (A.recruitLag(p) > +R.recruitLag) W.push(`Recruitment is ${A.recruitLag(p)}% behind plan`);
    return W;
  };
  A.rag = p => {
    if (p.closed) return { k: 'grey', why: ['Completed'] };
    if (p.sub === 'draft') return { k: 'grey', why: ['Draft, not yet submitted'] };
    const s = p.ragSet, why = [...A.atRisk(p), ...A.alerts(p)];
    return { k: s?.k || 'green', set: s, why: why.length ? why : [s?.note || (s ? 'On track' : 'Green until the first validation')] };
  };
  A.RAGL = { red: 'Red', amber: 'Amber', green: 'Green', grey: 'Grey' };
  A.RAGT = { red: 'Serious delay or issue', amber: 'Needs attention', green: 'On track', grey: 'Completed or closed' };
  A.ragChip = (k, short) => A.chip((short ? '' : 'RAG: ') + A.RAGL[k], { red: 'bad', amber: 'warn', green: 'ok', grey: 'plain' }[k]);
  A.riskChip = p => A.atRisk(p).length ? `<span class="chip risk" title="${A.esc(A.atRisk(p).join('\n'))}">At risk</span>` : '';
  A.piRag = p => [...p.qs].reverse().find(q => q.piRag)?.piRag;
  A.ethicsNow = p => [...p.ethics].sort((a, b) => a.exp < b.exp ? 1 : -1)[0];
  A.recruitLag = p => {
    const c = p.stages[5]?.in; if (!p.recruit.target || p.rs !== 5 || !c) return 0;
    return Math.max(0, Math.min(100, Math.round(A.since(c) / 330 * 100)) - Math.round(p.recruit.done / p.recruit.target * 100));
  };

  /* ---------- Institutional action queue ---------- */
  A.pqueue = (P = A.pvisible()) => {
    const Q = [], RC = 'Research Cell', R = A.S.rm.rag;
    P.filter(A.active).forEach(p => {
      const add = (k, issue, prio, resp, due, act, perm) => Q.push({ p, k, issue, prio, resp, due, act, perm, st: 'Open' }), s = A.step(p), late = (d, n) => A.since(d) > n;
      const hod = A.hodOf(p) || 'Head of Department';
      if (s === 'returned') add('resub', 'Returned at screening', 'Medium', p.pi, '', 'Complete and submit again', 'project.submit');
      if (s === 'screen') { const d = p.stages[0].out || p.created; add('screen', 'Screening pending', late(d, 7) ? 'High' : 'Medium', RC, addD(d, 7), 'Check completeness', 'project.verify'); }
      if (s === 'assign') add('assign', 'Assign the review committee', 'Medium', RC, '', 'Assign members', 'frc.edit');
      if (s === 'review') { const d = A.revIn(p), n = A.frcPend(p).length; add('frc', `${A.plural(n, 'committee decision')} pending`, late(d, +R.revDays) ? 'High' : 'Medium', 'Faculty Review Committee', addD(d, +R.revDays), 'Review', 'frc.review'); }
      if (s === 'pres') add('pres', p.rev.presD ? `Presentation on ${fmt(p.rev.presD)}` : 'Presentation to schedule', 'Medium', RC, p.rev.presD || '', p.rev.presD ? 'Record outcome' : 'Schedule', 'frc.approve');
      if (s === 'revise') add('resub', 'Revision requested by the committee', late(p.revAsk, +R.revIdle) ? 'High' : 'Medium', p.pi, addD(p.revAsk, +R.revIdle), 'Upload revised version', 'project.submit');
      if (s === 'approve') add('appr', 'Approval to record', 'Medium', RC, addD(p.rec, 7), 'Record approval', 'project.approve');
      if (p.appr && p.rs >= 2 && p.rs < 5) {
        const d = p.stages[p.rs].in, o = +A.S.rm.stages[p.rs].days;
        if (p.eth && !p.ethics.length) add('ethics', `${p.eth} approval pending`, late(d, o) ? 'High' : 'Medium', p.pi, addD(d, o), 'Record approval', 'ethics.edit');
        if (!FUND(p)) add('sanction', 'Grant sanction to record', late(d, 60) ? 'High' : 'Medium', RC, addD(d, 60), 'Record sanction', 'funding.approve');
        if (p.rs === 4 && p.reg && !p.regn) add('reg', `${p.reg} registration pending`, 'Medium', p.pi, addD(d, 30), 'Record registration', 'ethics.edit');
      }
      const e = A.ethicsNow(p); if (e && A.until(e.exp) <= +R.ethicsWarn) { const x = A.until(e.exp) < 0; add('renew', `${e.type} ${x ? 'approval expired' : 'renewal due'}`, x ? 'High' : 'Medium', p.pi, e.exp, 'Record renewal', 'ethics.edit'); }
      const q = A.qState(p); if (q && !q.next && !q.have && A.until(q.due) < 0) add('qover', `Quarterly update ${q.q} overdue`, late(q.due, 30) ? 'High' : 'Medium', p.pi, q.due, 'Submit update', 'quarterly.submit');
      p.qs.forEach(x => {
        if (x.s === 'hod') add('qhod', `Verify quarterly update ${x.q}`, late(x.d, 10) ? 'High' : 'Medium', hod, addD(x.d, 7), 'Verify', 'quarterly.verify');
        if (x.s === 'rc') add('qrc', `Validate quarterly update ${x.q}`, 'Medium', RC, addD(x.hod?.d || x.d, 7), 'Validate and set RAG', 'quarterly.approve');
        if (x.s === 'returned') add('qback', `Quarterly update ${x.q} returned`, 'Medium', p.pi, '', 'Correct and resubmit', 'quarterly.submit');
      });
      p.ms.filter(m => !m.done).forEach(m => { const n = A.until(m.due); if (n < 0) add('ms', `Milestone overdue: ${m.t}`, n < -30 ? 'High' : 'Medium', m.who || p.pi, m.due, m.reason ? 'Corrective action recorded' : 'Record reason and action', 'milestone.edit'); else if (n <= +R.msDue) add('msdue', `Milestone due: ${m.t}`, 'Low', m.who || p.pi, m.due, 'Complete or update', 'milestone.edit'); });
      p.fund.uc.forEach(u => { const n = A.until(u.due); if (!u.sub && n <= +R.ucWarn) add('uc', `UC/SE ${u.per} ${n < 0 ? 'overdue' : 'due'}`, n < 0 ? 'High' : 'Medium', p.pi, u.due, 'Submit UC/SE', 'funding.edit'); else if (u.sub && !u.ok) add('ucok', `UC/SE ${u.per} to accept`, 'Low', RC, '', 'Accept', 'funding.approve'); });
      Object.entries(A.fundCalc(p).byHead).forEach(([h, x]) => { const n = A.headUse(x); if (n >= +R.headWarn) add('head', n > 100 ? `${h} over-spent` : `${h} ${n}% used`, n > 100 ? 'High' : 'Low', p.pi, '', n > 100 ? 'Explain or re-appropriate' : 'Plan remaining spend', 'funding.edit'); });
      if (A.recruitLag(p) > +R.recruitLag) add('recruit', `Recruitment ${A.recruitLag(p)}% behind plan`, 'Medium', p.pi, '', 'Recovery plan', 'ethics.edit');
      if (A.since(p.upd) > +R.idle) add('idle', `Not updated for ${A.since(p.upd)} days`, 'Medium', p.pi, '', 'Add an update', 'quarterly.submit');
      [...p.pubs, ...p.ipr].filter(o => !o.ver && /Published|Granted|Licensed/.test(o.status)).forEach(o => add('out', `Output to verify: ${o.t.slice(0, 50)}`, 'Low', RC, '', 'Verify', 'outputs.verify'));
      if (s === 'closeHod') add('chod', 'Verify closure request', 'Medium', hod, addD(p.closure.d, 7), 'Verify closure', 'closure.verify');
      if (s === 'closeRc') add('crc', 'Closure ready to certify', 'Medium', RC, addD(p.closure.hod?.d || p.closure.d, 7), 'Issue certificate', 'closure.approve');
      p.acts.filter(a => !a.closed).forEach(a => Q.push({ p, k: 'act', issue: a.issue, prio: a.prio === 'red' ? 'High' : 'Medium', resp: a.owner, due: a.due, act: a.action, perm: 'rag.edit', st: a.esc ? 'Escalated' : 'In progress', a }));
    });
    const o = { High: 0, Medium: 1, Low: 2 };
    return Q.sort((a, b) => o[a.prio] - o[b.prio] || ((a.due || '9') < (b.due || '9') ? -1 : 1));
  };
  /* Only what the signed-in person is responsible for, not everything their role could do */
  A.myQueue = (P = A.pvisible()) => {
    const u = A.me().name, sc = A.myRole().scope, RC = A.can('project.administer');
    return A.pqueue(P).filter(x => A.pcan(x.p, x.perm) && (x.k === 'frc' ? A.frcPend(x.p).includes(u) : x.resp === u || x.resp === 'Research Cell' || (sc === 'guide' && x.k !== 'act') || (sc === 'department' && ['qhod', 'chod'].includes(x.k)) || (RC && x.k === 'act') || (!RC && sc === 'all' && ['ethics', 'renew', 'reg'].includes(x.k))));
  };

  /* ---------- Status 2 of 3: research stage ---------- */
  const who = () => (A.ACTOR || A.me())?.name || 'System';
  const touch = p => { p.upd = day(0); };
  A.goStage = (p, to, dec, note, delay) => {
    const i = p.rs; Object.assign(p.stages[i], { s: 'done', in: p.stages[i].in || day(0), out: day(0), by: who(), dec, note: note || p.stages[i].note || '', delay: delay || p.stages[i].delay || '' });
    for (let j = i + 1; j < to; j++) if (p.stages[j].s === 'pending') p.stages[j] = { s: 'na', in: day(0), out: day(0), by: who(), dec: 'Not applicable', note: 'Passed over' };
    p.rs = to; p.stages[to] = { ...p.stages[to], s: 'current', in: day(0), out: '' };
    A.log(`Research stage: ${A.STAGES2[i]} → ${A.STAGES2[to]}`, p); touch(p);
  };
  A.stageLate = (p, i) => { const s = p.stages[i]; if (!s.in || s.s === 'na') return 0; return Math.max(0, Math.round((A.loc(s.out || day(0)) - A.loc(s.in)) / 864e5) - A.S.rm.stages[i].days); };
  /* Ethics, Funding and Registration move on when their approval is on record, in any order */
  const DONE = [, , p => p.ethics.length > 0, p => p.fund.sanctioned > 0, p => !!p.regn], NEED = [, , p => p.eth, () => true, p => p.reg];
  A.syncStage = p => {
    while (p.appr && p.rs >= 2 && p.rs < 5) {
      const i = p.rs, na = !NEED[i](p) || p.stages[i].s === 'na'; if (!na && !DONE[i](p)) break;
      A.goStage(p, i + 1, na ? 'Not applicable' : ['Approved', 'Sanctioned', 'Registered'][i - 2]); if (na) p.stages[i].s = 'na';
    }
    touch(p);
  };

  A.DO2 = {
    create(o) {
      const yr = A.YR, seq = Math.max(0, ...A.S.rp.filter(p => p.yr === yr).map(p => p.seq)) + 1;
      const p = A.blankProject({ ...o, yr, seq, id: A.pidOf(yr, seq), key: A.pkeyOf(yr, seq) });
      p.stages[0] = { s: 'current', in: day(0) };
      A.S.rp.push(p); A.log('Project registered: ' + p.id, p); return p;
    },
    submit(p) {
      p.sub = 'submitted'; if (p.rs === 0) A.goStage(p, 1, 'Submitted', 'Five forms and documents submitted'); else touch(p);
      A.log('Project submitted', p); ['Research Cell', A.hodOf(p)].filter(Boolean).forEach(n => A.pmail('pSubmitted', n, p, { name: n }));
    },
    screen(p, ok, note) {
      if (ok) { p.screened = day(0); A.log('Screening complete', p); }
      else { p.sub = 'returned'; p.back = note; A.pmail('pReturned', p.pi, p, { msg: note }); A.log('Returned at screening: ' + note, p); }
      touch(p);
    },
    assign(p, m, pres) {
      const v = A.pv(p); if (!p.screened) p.screened = day(0); p.rev ||= { m: [], coi: {}, chk: {}, com: [], dec: {}, rounds: [] };
      Object.assign(p.rev, { m, presNeed: !!pres }); p.rev.dec[v] ||= {}; p.rev.rounds.push({ v, d: day(0) });
      m.forEach(r => A.pmail('pAssigned', r, p, { name: r })); A.log(`Assigned to the Faculty Review Committee: ${m.length} members${pres ? ', presentation required' : ''}`, p); touch(p);
    },
    coi(p, r, c, why) { p.rev.coi[r] = { c, why, d: day(0) }; A.log(c ? 'Conflict of interest declared (committee member)' : 'No conflict of interest declared', p); if (c) A.DO2.evalFrc(p); },
    chk(p, r, a, quiet) { p.rev.chk[r] = { v: A.pv(p), a, d: A.stamp() }; if (!quiet) A.log(`Committee checklist saved for version ${A.pv(p)}`, p); },
    comment(p, r, sec, t) { p.rev.com.push({ r, v: A.pv(p), sec, t, d: A.stamp() }); A.log(`Committee comment on version ${A.pv(p)} (${sec})`, p); },
    decide(p, r, k) { const v = A.pv(p); (p.rev.dec[v] ||= {})[r] = k; A.log(`Committee decision on version ${v}: ${{ approve: 'recommend', revise: 'request revision', present: 'presentation needed' }[k]}`, p); A.DO2.evalFrc(p); touch(p); },
    evalFrc(p) {
      const v = A.pv(p), rs = liveRev(p), d = p.rev.dec[v] || {};
      if (!rs.length || !rs.every(r => d[r])) return;
      if (rs.some(r => d[r] === 'revise')) { p.sub = 'revision'; p.revAsk = day(0); A.pmail('pDecision', p.pi, p, { v, what: 'revise and resubmit' }); A.log(`Committee asked for changes on version ${v}`, p); return; }
      if (rs.some(r => d[r] === 'present') && !p.rev.presNeed) { p.rev.presNeed = true; A.log('Committee asked for a presentation', p); }
      if (p.rev.presNeed && !p.rev.presOut) { if (!p.rev.presD) A.mail('status', 'Research Cell', { id: p.id, name: p.pi }, { msg: `The committee wants ${p.pi} to present ${p.id}. Please set a date.` }); return; }
      p.rec = day(0); A.pmail('pDecision', p.pi, p, { v, what: 'recommended for approval' }); A.log('Recommended by the Faculty Review Committee', p);
    },
    presSched(p, d, time, venue) { Object.assign(p.rev, { presNeed: true, presD: d, presT: time, presV: venue, presOut: '' }); [p.pi, ...p.rev.m].forEach(n => A.mail('pres', n, { id: p.id, name: p.pi }, { date: fmt(d) + ', ' + time, venue })); A.log('Committee presentation scheduled for ' + fmt(d), p); touch(p); },
    presOut(p, out, fc) { Object.assign(p.rev, { presOut: out, presFc: fc, presOd: day(0) }); A.log('Presentation outcome: ' + out, p); const v = A.pv(p), k = out === 'Approved' ? 'approve' : 'revise'; liveRev(p).forEach(r => { const d = (p.rev.dec[v] ||= {}); if (k === 'revise' || !d[r] || d[r] === 'present') d[r] = k; }); A.DO2.evalFrc(p); touch(p); },
    resubmit(p, fname, resp) {
      const v = A.pv(p) + 1; p.docs.push({ k: 'protocol', v, n: fname, s: '1.3 MB', d: A.stamp(), by: who() }); (p.rev.resp ||= {})[v] = resp; p.rev.dec[v] = {}; p.rev.rounds.push({ v, d: day(0) }); p.sub = 'submitted'; p.revAsk = '';
      Object.assign(p.rev, { presNeed: false, presD: '', presOut: '' });
      p.rev.m.forEach(r => A.mail('resubmitted', r, { id: p.id, name: p.pi }, { v })); A.log(`Revised version ${v} submitted to the committee`, p); touch(p);
    },
    approve(p, no, d) { p.appr = { no, d, by: who() }; p.start ||= d; p.end ||= addD(p.start, p.months * 30); A.pmail('pStage', p.pi, p, { stage: 'Approved', msg: 'Approval number ' + no }); A.log('Approval recorded: ' + no, p); A.goStage(p, 2, 'Approved', 'Approval ' + no); A.syncStage(p); },
    sanction(p, o) {
      Object.assign(p.fund, { applied: +o.applied || p.amt, sanctioned: +o.amt, sNo: o.no, sD: o.d, heads: o.heads, inst: o.inst });
      p.fund.uc = [1, 2, 3, 4, 5].slice(0, Math.max(1, Math.ceil(p.months / 12))).map(n => ({ per: `Year ${n}`, due: addD(o.d, 365 * n + 30), sub: '', ok: false }));
      A.log(`Sanction recorded: ${o.no}, ${A.inr(o.amt)}`, p); A.pmail('pStage', p.pi, p, { stage: 'Ongoing', msg: 'Sanction ' + o.no + ' recorded. Expenditure and quarterly updates can start.' }); A.syncStage(p);
    },
    ethics(p, o) { p.ethics.push(o); A.log(`${o.type} ${o.kind.toLowerCase()} recorded: ${o.no}, valid to ${fmt(o.exp)}`, p); A.syncStage(p); },
    register(p, o) { p.regn = o; A.log(`Registered: ${o.type} ${o.no}`, p); A.syncStage(p); },
    skip(p, i, why) { p.stages[i] = { s: 'na', in: day(0), out: day(0), by: who(), dec: 'Not applicable', note: why }; A.log(`Stage ${A.STAGES2[i]} marked not applicable: ${why}`, p); if (p.rs === i && i > 4) { A.goStage(p, i + 1, 'Not applicable', why); p.stages[i].s = 'na'; } A.syncStage(p); },
    restore(p, i) { p.stages[i] = { s: 'pending' }; A.log(`Stage ${A.STAGES2[i]} made applicable again`, p); touch(p); },
    ragSet(p, k, note) { const was = p.ragSet?.k; p.ragSet = { k, note, by: who(), d: day(0) }; A.log(`RAG status ${was && was !== k ? A.RAGL[was] + ' → ' : 'set to '}${A.RAGL[k]}${note ? ': ' + note : ''}`, p); },
    msSave(p, o) {
      let m = p.ms.find(x => x.id === o.id); const isNew = !m;
      if (!m) { m = { id: A.uid('m'), hist: [], ver: false }; p.ms.push(m); }
      const was = { ...m }; Object.assign(m, { t: o.t, cat: o.cat, due: o.due, who: o.who || p.pi, pct: o.done ? 100 : +o.pct || 0, reason: o.reason || '', action: o.action || '', done: o.done || '' });
      const ch = isNew ? 'Milestone added' : [was.due !== m.due && `due ${fmt(was.due)} → ${fmt(m.due)}`, was.pct !== m.pct && `progress ${was.pct}% → ${m.pct}%`, !was.done && m.done && 'marked complete', was.reason !== m.reason && 'delay reason updated', was.action !== m.action && 'corrective action updated'].filter(Boolean).join(', ') || 'No change';
      m.hist.unshift({ d: A.stamp(), by: who(), txt: ch }); A.log(`Milestone “${m.t}”: ${ch}`, p); touch(p);
    },
    msVerify(p, id) { const m = p.ms.find(x => x.id === id); m.ver = true; m.hist.unshift({ d: A.stamp(), by: who(), txt: 'Completion verified' }); A.log(`Milestone verified: ${m.t}`, p); },
    qSubmit(p, o) {
      const q = A.qOpen(p), on = A.hodOn(), rec = { ...o, q: q.q, qq: q.Q, d: day(0), by: who(), s: on ? 'hod' : 'rc', hod: null, rc: null };
      const ix = p.qs.findIndex(x => x.q === q.q); if (ix >= 0) p.qs[ix] = rec; else p.qs.push(rec);
      if (o.recruit !== undefined && o.recruit !== '') p.recruit.done = +o.recruit; if (o.dataPct !== undefined && o.dataPct !== '') p.dataPct = +o.dataPct;
      const to = on ? A.hodOf(p) || 'Research Cell' : 'Research Cell'; A.pmail('qFlow', to, p, { name: to, q: q.q, what: on ? 'submitted for your verification' : 'submitted, ready for validation' });
      A.log(`Quarterly update ${q.q} submitted`, p); touch(p);
    },
    qHod(p, q, ok, note) { const x = p.qs.find(y => y.q === q); x.hod = { by: who(), d: day(0), note }; x.s = ok ? 'rc' : 'returned'; A.pmail('qFlow', ok ? 'Research Cell' : p.pi, p, { name: ok ? 'Research Cell' : p.pi, q, what: ok ? 'verified by the HOD, ready for validation' : 'returned by the HOD for clarification: ' + note }); A.log(`Quarterly update ${q} ${ok ? 'verified' : 'returned'} by HOD${note ? ': ' + note : ''}`, p); touch(p); },
    qRc(p, q, ok, note, status) {
      const x = p.qs.find(y => y.q === q); x.rc = { by: who(), d: day(0), note, status }; x.s = ok ? 'done' : 'returned';
      A.pmail('qFlow', p.pi, p, { name: p.pi, q, what: ok ? 'validated by the Research Cell' : 'returned by the Research Cell: ' + note }); A.log(`Quarterly update ${q} ${ok ? 'validated' : 'returned'}${note ? ': ' + note : ''}`, p);
      if (ok) { A.DO2.ragSet(p, status, note); const to = A.STAGES2.indexOf(x.stage); if (to > p.rs && to < 10) A.goStage(p, to, 'Validated', `Quarterly update ${q}`); }
      touch(p);
    },
    inst(p, n, d) { const i = p.fund.inst.find(x => x.n === +n); i.rel = d; A.log(`Instalment ${n} released: ${A.inr(i.amt)}`, p); touch(p); },
    exp(p, o) { p.fund.exp.push({ ...o, amt: +o.amt }); A.log(`${o.kind === 'committed' ? 'Commitment' : 'Expenditure'} recorded: ${A.inr(o.amt)} under ${o.head}`, p); touch(p); },
    uc(p, per, d) { const u = p.fund.uc.find(x => x.per === per); u.sub = d; A.log(`UC/SE submitted for ${per}`, p); touch(p); },
    ucOk(p, per) { const u = p.fund.uc.find(x => x.per === per); u.ok = true; A.log(`UC/SE accepted for ${per}`, p); },
    out(p, kind, o, i) { const L = kind === 'pub' ? p.pubs : p.ipr, was = L[i]; if (was) { L[i] = { ...was, ...o, ver: was.ver && was.status === o.status && (was.doi || was.no) === (o.doi || o.no) }; A.log(`${o.t}: ${was.status === o.status ? 'details updated' : was.status + ' → ' + o.status}`, p); } else { L.push({ ...o, ver: false }); A.log(`${kind === 'pub' ? 'Publication' : o.type} added: ${o.t}`, p); } touch(p); },
    outVer(p, kind, i) { const o = (kind === 'pub' ? p.pubs : p.ipr)[i]; o.ver = true; A.log(`Output verified: ${o.t}`, p); },
    act(p, o) { if (o.id) Object.assign(p.acts.find(a => a.id === o.id), o); else p.acts.push({ id: A.uid('a'), by: who(), d: day(0), closed: '', ...o }); if (o.esc) [A.hodOf(p), 'Prof. Anjali Mehrotra'].filter(Boolean).forEach(n => A.pmail('intervene', n, p, { name: n, msg: o.issue + '. Action: ' + o.action })); A.log(`Intervention ${o.id ? 'updated' : 'recorded'}: ${o.issue}${o.esc ? ' (escalated)' : ''}`, p); },
    actClose(p, id, note) { const a = p.acts.find(x => x.id === id); a.closed = day(0); a.note = note; A.log(`Intervention closed: ${a.issue}. ${note}`, p); },
    closeReq(p, summary) { const on = A.hodOn(); p.closure = { s: on ? 'requested' : 'verified', d: day(0), summary, hod: null, rc: null }; const h = on ? A.hodOf(p) : 'Research Cell'; if (h) A.pmail('closure', h, p, { name: h, what: 'closure requested, please verify' }); A.log('Closure requested', p); touch(p); },
    closeHod(p, ok, note) { if (ok) { p.closure.s = 'verified'; p.closure.hod = { by: who(), d: day(0), note }; A.pmail('closure', 'Research Cell', p, { name: 'Research Cell', what: 'closure verified by the HOD' }); } else { p.closure.s = 'returned'; p.closure.hod = { by: who(), d: day(0), note }; A.pmail('closure', p.pi, p, { name: p.pi, what: 'closure request returned: ' + note }); } A.log(`Closure ${ok ? 'verified' : 'returned'} by HOD${note ? ': ' + note : ''}`, p); touch(p); },
    closeRc(p) {
      p.closure.s = 'closed'; p.closure.rc = { by: who(), d: day(0) };
      const n = Math.max(10, ...A.S.rp.map(x => +(x.cert?.no || '').split('/').pop() || 0)) + 1; p.cert = { no: `AIIMSR/RC/PC/${A.YR}/${String(n).padStart(4, '0')}`, d: day(0), code: A.code() };
      A.goStage(p, 10, 'Completed', 'Closure verified'); Object.assign(p.stages[10], { s: 'done', out: day(0), by: who(), dec: 'Certificate issued' }); p.closed = true;
      A.team(p).forEach(t => A.pmail('closure', t, p, { name: t, what: 'completed. Certificate ' + p.cert.no + ' issued' })); A.log('Project completed, certificate issued: ' + p.cert.no, p);
    },
    archive(p) {
      p.archived = !p.archived; p.rs = p.archived ? 11 : 10; p.stages[11] = p.archived ? { s: 'done', in: day(0), out: day(0), by: who(), dec: 'Record archived' } : { s: 'pending' };
      A.log(p.archived ? 'Research stage: Completed → Closed. Record archived' : 'Record restored from the archive', p);
    }
  };

  /* ---------- Reminders for Module 2, merged into the reminder engine ---------- */
  A.dueReminders2 = sent => {
    const R = [], rg = A.S.rm.rag;
    A.S.rp.filter(A.active).forEach(p => {
      const th = { id: p.id, name: p.pi, title: p.title, en: null }, href = '#project/' + p.key;
      const add = (key, type, to, tpl, x, why) => { key = p.id + '|' + key; if (to && !sent.has(key)) R.push({ key, th, href, type, to, tpl, x: { pi: p.pi, name: to, ...x }, why }); };
      const s = A.step(p), soon = d => A.until(d) < 0 ? 'late' : 'soon';
      if (s === 'review') { const v = A.pv(p), w = A.since(A.revIn(p)), hit = A.revDays().filter(d => w >= d).pop(); if (hit) A.frcPend(p).forEach(r => add(`rev|${r}|v${v}|d${hit}`, 'Reviewer', r, 'pRemRev', { v, days: w }, `Version ${v} waiting ${w} days (day ${hit} reminder)`)); }
      if (s === 'revise' && A.since(p.revAsk) >= +rg.revIdle) add(`revise|${p.revAsk}`, 'Revision', p.pi, 'pRemPi', { days: A.since(p.revAsk) }, `Revision pending ${A.since(p.revAsk)} days`);
      const q = A.qOpen(p); if (q && !q.have && A.until(q.due) <= rg.qGrace) add(`q|${q.q}|${soon(q.due)}`, 'Quarterly update', p.pi, 'qDue', { q: q.q, when: A.dueTxt(q.due) }, `${q.q} ${A.dueTxt(q.due)}`);
      const e = A.ethicsNow(p); if (e && A.until(e.exp) <= +rg.ethicsWarn) [p.pi, 'Research Cell'].forEach(to => add(`eth|${e.no}|${soon(e.exp)}|${to}`, 'Ethics renewal', to, 'ethicsExp', { what: e.type, no: e.no, when: A.dueTxt(e.exp) }, `${e.type} ${e.no} expires ${A.dueTxt(e.exp)}`));
      p.fund.uc.filter(u => !u.sub && A.until(u.due) <= +rg.ucWarn).forEach(u => add(`uc|${u.per}|${soon(u.due)}`, 'UC/SE', p.pi, 'ucDue', { per: u.per, when: A.dueTxt(u.due) }, `${u.per} ${A.dueTxt(u.due)}`));
      p.ms.filter(m => !m.done && A.until(m.due) < 0).forEach(m => add(`ms|${m.id}|${m.due}`, 'Milestone', p.pi, 'msOverdue', { ms: m.t, date: fmt(m.due) }, `“${m.t}” ${A.dueTxt(m.due)}`));
      p.qs.filter(y => y.s === 'hod' && A.since(y.d) >= 7).forEach(y => add(`qhod|${y.q}`, 'HOD verification', A.hodOf(p), 'qFlow', { q: y.q, what: `waiting for your verification for ${A.since(y.d)} days` }, `${y.q} waiting ${A.since(y.d)} days`));
    });
    return R;
  };
})(window.A);
