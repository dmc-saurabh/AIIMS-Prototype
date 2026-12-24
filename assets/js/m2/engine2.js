/* Module 2 engine: lifecycle, RAG rules, action queue, funding and transitions */
(function (A) {
  'use strict';
  const { day, fmt, addD } = A;
  A.byKey = k => A.S.rp.find(p => p.key === k);
  A.pmail = (k, to, p, x = {}) => A.mail(k, to, { id: p.id, name: p.pi, title: p.title }, { pi: p.pi, stage: A.STAGES2[p.cur], ...x });
  A.pv = p => p.docs.filter(d => d.k === 'protocol').length;
  A.inr = n => '₹' + Math.round(+n || 0).toLocaleString('en-IN');
  A.lakh = n => '₹' + ((+n || 0) / 1e5).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' L';
  A.team = p => [p.pi, ...p.cois.map(c => c.n)];
  A.hodOf = p => A.S.m.depts.find(d => d.n === p.dept)?.hod || '';
  A.frcNames = () => A.can('frc.administer');
  A.frcAlias = (p, r) => 'Reviewer ' + ((p.rev?.m || []).indexOf(r) + 1);
  A.frcName = (p, r) => A.me()?.name === r ? r + ' (you)' : A.frcNames() ? r : A.frcAlias(p, r);

  /* ---------- Funding maths ---------- */
  A.fundCalc = p => {
    const f = p.fund, released = f.inst.filter(i => i.rel).reduce((s, i) => s + i.amt, 0), spent = f.exp.filter(e => e.kind !== 'committed').reduce((s, e) => s + e.amt, 0), committed = f.exp.filter(e => e.kind === 'committed').reduce((s, e) => s + e.amt, 0);
    const byHead = Object.fromEntries(Object.keys(f.heads).map(h => [h, { alloc: f.heads[h], spent: f.exp.filter(e => e.head === h && e.kind !== 'committed').reduce((s, e) => s + e.amt, 0), committed: f.exp.filter(e => e.head === h && e.kind === 'committed').reduce((s, e) => s + e.amt, 0) }]));
    return { applied: f.applied, sanctioned: f.sanctioned, released, ytr: f.sanctioned - released, spent, committed, unspent: released - spent, util: released ? Math.round(spent / released * 100) : 0, byHead };
  };

  /* ---------- Quarterly status ---------- */
  A.qApplies = p => !p.closed && p.cur >= 5 && p.cur < 11 && p.appr && p.sub !== 'draft';
  A.qState = p => {
    if (!A.qApplies(p)) return null;
    const lastQ = A.qPrev(A.qOf(day(0))), name = A.qName(lastQ), due = A.qDue(lastQ), have = p.qs.find(q => q.q === name);
    if (A.qEnd(lastQ) < p.appr.d) { const nq = A.qOf(day(0)); return { q: A.qName(nq), due: A.qDue(nq), have: null, next: true }; }
    return { q: name, due, have, next: false };
  };

  /* ---------- RAG: system-calculated, with its basis ---------- */
  A.rag = p => {
    if (p.closed) return { k: 'grey', why: ['Project closed'] };
    if (p.sub === 'draft') return { k: 'grey', why: ['Draft, not yet submitted'] };
    const R = A.S.rm.rag, red = [], amb = [];
    p.ms.filter(m => !m.done).forEach(m => { const o = A.since(m.due); if (o > +R.redOver) red.push(`Milestone “${m.t}” ${o} days overdue`); else if (o > 0) amb.push(`Milestone “${m.t}” ${o} days overdue`); else if (-o <= +R.amberDue) amb.push(`Milestone “${m.t}” due ${A.dueTxt(m.due)}`); });
    const eth = A.ethicsNow(p);
    if (eth) { const n = A.until(eth.exp); if (n < 0) red.push(`${eth.type} approval expired ${-n} days ago`); else if (n <= +R.ethicsWarn) amb.push(`${eth.type} approval expires ${A.dueTxt(eth.exp)}`); }
    const q = A.qState(p);
    if (q && !q.next && !q.have) { const o = A.since(q.due); if (o > +R.redOver) red.push(`Quarterly update ${q.q} ${o} days overdue`); else if (o > 0) amb.push(`Quarterly update ${q.q} overdue`); }
    p.fund.uc.filter(u => !u.sub).forEach(u => { const n = A.until(u.due); if (n < -R.redOver) red.push(`UC/SE ${u.per} ${-n} days overdue`); else if (n < 0) amb.push(`UC/SE ${u.per} overdue`); else if (n <= +R.ucWarn) amb.push(`UC/SE ${u.per} due ${A.dueTxt(u.due)}`); });
    if (p.cur === 8 && p.recruit.target) { const lag = A.recruitLag(p); if (lag > +R.recruitLag * 2) red.push(`Recruitment ${lag}% behind plan`); else if (lag > +R.recruitLag) amb.push(`Recruitment ${lag}% behind plan`); }
    const idle = A.since(p.upd); if (idle > 2 * R.idle) red.push(`No update for ${idle} days`); else if (idle > +R.idle) amb.push(`No update for ${idle} days`);
    p.acts.filter(a => !a.closed).forEach(a => (a.prio === 'red' ? red : amb).push('Open intervention: ' + a.issue));
    if (red.length) return { k: 'red', why: [...red, ...amb] };
    if (amb.length) return { k: 'amber', why: amb };
    return { k: 'green', why: ['Milestones within approved timelines, no overdue compliance item'] };
  };
  A.RAGL = { red: 'Red · intervention', amber: 'Amber · attention', green: 'Green · on track', grey: 'Grey · closed' };
  A.ragChip = (k, short) => A.chip(short ? { red: 'Red', amber: 'Amber', green: 'Green', grey: 'Grey' }[k] : A.RAGL[k], { red: 'bad', amber: 'warn', green: 'ok', grey: 'plain' }[k]);
  A.piRag = p => [...p.qs].reverse().find(q => q.piRag)?.piRag;
  A.ethicsNow = p => [...p.ethics].sort((a, b) => a.exp < b.exp ? 1 : -1)[0];
  A.recruitLag = p => {
    if (!p.recruit.target || p.cur !== 8) return 0;
    const c = p.stages[8]?.in; if (!c) return 0;
    const planned = Math.min(100, Math.round(A.since(c) / 330 * 100)), actual = Math.round(p.recruit.done / p.recruit.target * 100);
    return Math.max(0, planned - actual);
  };

  /* ---------- Institutional action-required queue ---------- */
  A.pqueue = (P = A.pvisible()) => {
    const Q = [], add = (p, k, issue, prio, resp, due, act, perm) => Q.push({ p, k, issue, prio, resp, due, act, perm, st: 'Open' });
    const RC = 'Research Cell', R = A.S.rm.rag;
    P.filter(p => !p.closed && !p.archived).forEach(p => {
      const c = p.cur;
      if (p.sub === 'draft') return;
      if (c === 1 && p.sub === 'submitted') add(p, 'screen', 'Administrative screening pending', A.since(p.stages[1].in) > 7 ? 'High' : 'Medium', RC, addD(p.stages[1].in, 7), 'Check completeness', 'project.verify');
      if (c === 2 && !p.rev) add(p, 'assign', 'Assign the Faculty Review Committee', 'Medium', RC, '', 'Assign members', 'frc.edit');
      if (c === 2 && p.rev) { const v = A.pv(p), pend = p.rev.m.filter(r => !p.rev.coi[r]?.c && !p.rev.dec[v]?.[r]); if (pend.length) add(p, 'frc', `${A.plural(pend.length, 'committee decision')} pending`, A.since(p.stages[2].in) > 30 ? 'High' : 'Low', 'Faculty Review Committee', addD(p.stages[2].in, 30), 'Review', 'frc.review'); if (p.rev.presNeed && !p.rev.presOut) add(p, 'pres', 'Presentation before the committee required', 'Medium', RC, p.rev.presD || '', p.rev.presD ? 'Record outcome' : 'Schedule', 'frc.approve'); }
      if (c === 3) add(p, 'resub', 'Revision requested by the committee', A.since(p.stages[3].in) > 21 ? 'High' : 'Low', p.pi, addD(p.stages[3].in, 21), 'PI to resubmit', 'project.submit');
      if (c === 4) add(p, 'appr', 'Institutional approval pending', 'Medium', 'Dean Research', addD(p.stages[4].in, 14), 'Record approval', 'project.approve');
      if (c === 5) add(p, 'sanction', 'Funding sanction pending', A.since(p.stages[5].in) > 60 ? 'High' : 'Medium', 'Finance and grants', addD(p.stages[5].in, 60), 'Record sanction', 'funding.approve');
      if (c === 6) add(p, 'ethics', 'Ethics approval pending', A.since(p.stages[6].in) > 45 ? 'High' : 'Medium', p.pi, addD(p.stages[6].in, 45), 'Record approval', 'ethics.edit');
      if (c === 7) add(p, 'reg', 'Trial or study registration pending', 'Medium', p.pi, addD(p.stages[7].in, 30), 'Record registration', 'ethics.edit');
      const eth = A.ethicsNow(p); if (eth && c >= 7) { const n = A.until(eth.exp); if (n <= +R.ethicsWarn) add(p, 'renew', n < 0 ? `${eth.type} approval expired` : `${eth.type} renewal due`, n < 0 ? 'High' : 'Medium', p.pi, eth.exp, 'Record renewal', 'ethics.edit'); }
      const q = A.qState(p);
      if (q && !q.next && !q.have && A.until(q.due) < 0) add(p, 'qover', `Quarterly update ${q.q} overdue`, A.since(q.due) > +R.redOver ? 'High' : 'Medium', p.pi, q.due, 'PI to submit', 'quarterly.submit');
      p.qs.filter(x => x.s === 'hod').forEach(x => add(p, 'qhod', `HOD verification pending (${x.q})`, A.since(x.d) > 10 ? 'High' : 'Medium', A.hodOf(p) || 'Head of Department', addD(x.d, 7), 'Verify', 'quarterly.verify'));
      p.qs.filter(x => x.s === 'rc').forEach(x => add(p, 'qrc', `Research Cell validation pending (${x.q})`, 'Medium', RC, addD(x.hod?.d || x.d, 7), 'Validate', 'quarterly.approve'));
      p.ms.filter(m => !m.done && A.until(m.due) < 0).forEach(m => add(p, 'ms', `Milestone overdue: ${m.t}`, A.since(m.due) > +R.redOver ? 'High' : 'Medium', p.pi, m.due, m.reason ? 'Corrective action recorded' : 'Record reason and action', 'milestone.edit'));
      if (A.recruitLag(p) > +R.recruitLag) add(p, 'recruit', `Recruitment ${A.recruitLag(p)}% behind plan`, 'Medium', p.pi, '', 'Recovery plan', 'ethics.edit');
      p.fund.uc.filter(u => !u.sub && A.until(u.due) <= +R.ucWarn).forEach(u => add(p, 'uc', `UC/SE ${u.per} ${A.until(u.due) < 0 ? 'overdue' : 'due'}`, A.until(u.due) < 0 ? 'High' : 'Low', p.pi, u.due, 'Submit UC/SE', 'funding.edit'));
      p.fund.inst.filter(i => !i.rel && A.until(i.due) < 0).forEach(i => add(p, 'inst', `Instalment ${i.n} release follow-up`, A.since(i.due) > 60 ? 'High' : 'Low', 'Finance and grants', i.due, 'Follow up with the agency', 'funding.edit'));
      if (A.since(p.upd) > +R.idle) add(p, 'idle', `Not updated for ${A.since(p.upd)} days`, 'Low', p.pi, '', 'Remind PI', 'rag.edit');
      [...p.pubs, ...p.ipr].filter(o => !o.ver).forEach(o => add(p, 'out', `Output to verify: ${o.t.slice(0, 50)}`, 'Low', RC, '', 'Verify', 'outputs.verify'));
      if (p.closure?.s === 'requested') add(p, 'chod', 'Closure request awaiting HOD verification', 'Medium', A.hodOf(p) || 'Head of Department', addD(p.closure.d, 7), 'Verify closure', 'closure.verify');
      if (p.closure?.s === 'verified') add(p, 'crc', 'Closure awaiting Research Cell', 'Medium', RC, addD(p.closure.hod.d, 7), 'Close and certify', 'closure.approve');
      p.acts.filter(a => !a.closed).forEach(a => Q.push({ p, k: 'act', issue: a.issue, prio: a.prio === 'red' ? 'High' : 'Medium', resp: a.owner, due: a.due, act: a.action, perm: 'rag.edit', st: a.esc ? 'Escalated' : 'In progress', a }));
    });
    const o = { High: 0, Medium: 1, Low: 2 };
    return Q.sort((a, b) => o[a.prio] - o[b.prio] || (a.due || '9') < (b.due || '9') ? -1 : 1);
  };

  /* ---------- Lifecycle ---------- */
  const who = () => (A.ACTOR || A.me())?.name || 'System';
  const touch = p => { p.upd = day(0); };
  A.nextStage = (p, from) => { for (let i = from + 1; i < 12; i++) if (p.stages[i].s !== 'na') return i; return 11; };
  A.goStage = (p, dec, note, delay, to) => {
    const i = p.cur, s = p.stages[i], exp = A.S.rm.stages[i].days, took = A.since(s.in || day(0));
    Object.assign(s, { s: 'done', out: day(0), by: who(), dec, note: note || s.note || '', delay: delay || (took > exp ? s.delay || '' : '') });
    const n = to ?? A.nextStage(p, i);
    for (let j = i + 1; j < n; j++) if (p.stages[j].s === 'pending') Object.assign(p.stages[j], { s: 'na', in: day(0), out: day(0), by: who(), dec: 'Skipped', note: 'Not applicable' });
    p.cur = n; p.stages[n] = { ...p.stages[n], s: 'current', in: day(0) };
    A.pmail('pStage', p.pi, p, { msg: note || '' }); A.log(`Stage ${i + 1} (${A.STAGES2[i]}) closed: ${dec}. Now at stage ${n + 1}, ${A.STAGES2[n]}`, p); touch(p);
  };
  A.stageLate = (p, i) => { const s = p.stages[i]; if (!s.in) return 0; const end = s.out || day(0); return Math.max(0, Math.round((A.loc(end) - A.loc(s.in)) / 864e5) - A.S.rm.stages[i].days); };

  A.DO2 = {
    create(o) {
      const yr = A.YR, seq = Math.max(0, ...A.S.rp.filter(p => p.yr === yr).map(p => p.seq)) + 1;
      const p = A.blankProject({ ...o, yr, seq, id: A.pidOf(yr, seq), key: `${yr}-${String(seq).padStart(4, '0')}` });
      p.stages[0] = { s: 'current', in: day(0) };
      A.S.rp.push(p); A.log('Project registered: ' + p.id, p); return p;
    },
    submit(p) {
      p.sub = 'submitted'; if (p.cur !== 0) return;
      A.goStage(p, 'Submitted', 'Five forms and protocol submitted');
      ['Research Cell', A.hodOf(p)].filter(Boolean).forEach(n => A.pmail('pSubmitted', n, p, { name: n }));
    },
    screen(p, ok, note) {
      if (ok) { A.goStage(p, 'Complete', note || 'All forms and documents complete'); }
      else { p.sub = 'returned'; p.stages[1] = { s: 'pending' }; p.stages[0] = { s: 'current', in: day(0), note }; p.cur = 0; A.pmail('pReturned', p.pi, p, { msg: note }); A.log('Returned at screening: ' + note, p); touch(p); }
    },
    assign(p, m, pres) {
      const v = A.pv(p); p.rev ||= { m: [], coi: {}, chk: {}, com: [], dec: {}, rounds: [] };
      Object.assign(p.rev, { m, presNeed: !!pres }); p.rev.dec[v] ||= {}; p.rev.rounds.push({ v, d: day(0) });
      m.forEach(r => A.pmail('pAssigned', r, p, { name: r })); A.log(`Assigned to the Faculty Review Committee: ${m.length} members${pres ? ', presentation required' : ''}`, p); touch(p);
    },
    coi(p, r, c, why) { p.rev.coi[r] = { c, why, d: day(0) }; A.log(c ? 'Conflict of interest declared (committee member)' : 'No conflict of interest declared', p); if (c) A.DO2.evalFrc(p); },
    chk(p, r, a) { p.rev.chk[r] = { v: A.pv(p), a, d: A.stamp() }; A.log(`Committee checklist saved for version ${A.pv(p)}`, p); },
    comment(p, r, sec, t) { p.rev.com.push({ r, v: A.pv(p), sec, t, d: A.stamp() }); A.log(`Committee comment on version ${A.pv(p)} (${sec})`, p); },
    decide(p, r, k) { const v = A.pv(p); (p.rev.dec[v] ||= {})[r] = k; A.log(`Committee decision on version ${v}: ${{ approve: 'approve', revise: 'revise and resubmit', present: 'presentation needed' }[k]}`, p); A.DO2.evalFrc(p); touch(p); },
    evalFrc(p) {
      const v = A.pv(p), rs = p.rev.m.filter(r => !p.rev.coi[r]?.c), d = p.rev.dec[v] || {};
      if (!rs.length || !rs.every(r => d[r])) return;
      if (rs.some(r => d[r] === 'present') && !p.rev.presOut) { p.rev.presNeed = true; A.mail('status', 'Research Cell', { id: p.id, name: p.pi }, { msg: `The committee wants ${p.pi} to present ${p.id}. Please set a date.` }); A.log('Committee asked for a presentation', p); return; }
      if (p.rev.presNeed && !p.rev.presOut) return;
      if (rs.some(r => d[r] === 'revise')) { p.sub = 'revision'; A.pmail('pDecision', p.pi, p, { v, what: 'revise and resubmit' }); A.goStage(p, 'Revision requested', 'The committee asked for changes'); p.stages[2].by = 'Faculty Review Committee'; }
      else { A.pmail('pDecision', p.pi, p, { v, what: 'recommended for approval' }); p.stages[3] = p.stages[3].s === 'pending' ? { s: 'na', in: day(0), out: day(0), by: who(), dec: 'Not needed', note: 'Approved without revision' } : p.stages[3]; A.goStage(p, 'Recommended', 'Recommended by the Faculty Review Committee', '', A.nextStage(p, 3)); p.stages[2].by = 'Faculty Review Committee'; }
    },
    presSched(p, d, time, venue) { Object.assign(p.rev, { presNeed: true, presD: d, presT: time, presV: venue, presOut: '' }); [p.pi, ...p.rev.m].forEach(n => A.mail('pres', n, { id: p.id, name: p.pi }, { date: fmt(d) + ', ' + time, venue })); A.log('Committee presentation scheduled for ' + fmt(d), p); touch(p); },
    presOut(p, out, fc) { Object.assign(p.rev, { presOut: out, presFc: fc, presOd: day(0) }); A.log('Presentation outcome: ' + out, p); const v = A.pv(p); p.rev.m.filter(r => !p.rev.coi[r]?.c).forEach(r => { if (!p.rev.dec[v]?.[r] || p.rev.dec[v][r] === 'present') (p.rev.dec[v] ||= {})[r] = out === 'Approved' ? 'approve' : 'revise'; }); A.DO2.evalFrc(p); },
    resubmit(p, fname, resp) {
      const v = A.pv(p) + 1; p.docs.push({ k: 'protocol', v, n: fname, s: '1.3 MB', d: A.stamp(), by: who() }); (p.rev.resp ||= {})[v] = resp; p.rev.dec[v] = {}; p.rev.rounds.push({ v, d: day(0) }); p.sub = 'submitted';
      p.rev.presOut = ''; p.rev.presNeed = false;
      p.stages[3] = { ...p.stages[3], s: 'done', out: day(0), by: who(), dec: 'Resubmitted', note: resp }; p.cur = 2; p.stages[2] = { ...p.stages[2], s: 'current', in: day(0) };
      p.rev.m.forEach(r => A.mail('resubmitted', r, { id: p.id, name: p.pi }, { v })); A.log(`Revised version ${v} submitted to the committee`, p); touch(p);
    },
    approve(p, no, d) { p.appr = { no, d, by: who() }; p.start ||= d; p.end ||= addD(p.start, p.months * 30); A.goStage(p, 'Approved', 'Institutional approval ' + no); },
    sanction(p, o) {
      Object.assign(p.fund, { applied: +o.applied || p.amt, sanctioned: +o.amt, sNo: o.no, sD: o.d, heads: o.heads });
      p.fund.inst = o.inst; p.fund.uc = [1, 2, 3].slice(0, Math.max(1, Math.ceil(p.months / 12))).map(n => ({ per: `Year ${n}`, due: addD(o.d, 365 * n + 30), sub: '', ok: false }));
      A.log(`Sanction recorded: ${o.no}, ${A.inr(o.amt)}`, p); if (p.cur === 5) A.goStage(p, 'Sanctioned', 'Sanction ' + o.no);
    },
    ethics(p, o) { p.ethics.push(o); A.log(`${o.type} ${o.kind.toLowerCase()} recorded: ${o.no}, valid to ${fmt(o.exp)}`, p); if (p.cur === 6 && o.kind === 'Approval') A.goStage(p, 'Approved', `${o.type} ${o.no}`); else touch(p); },
    register(p, o) { p.regn = o; A.log(`Registered: ${o.type} ${o.no}`, p); if (p.cur === 7) A.goStage(p, 'Registered', `${o.type} ${o.no}`); else touch(p); },
    skip(p, i, why) { p.stages[i] = { s: 'na', in: day(0), out: day(0), by: who(), dec: 'Not applicable', note: why }; if (p.cur === i) { p.cur = A.nextStage(p, i); p.stages[p.cur] = { ...p.stages[p.cur], s: 'current', in: day(0) }; } A.log(`Stage ${i + 1} (${A.STAGES2[i]}) marked not applicable: ${why}`, p); touch(p); },
    restore(p, i) { p.stages[i] = { s: 'pending' }; A.log(`Stage ${i + 1} (${A.STAGES2[i]}) made applicable again`, p); touch(p); },
    msSave(p, o) {
      let m = p.ms.find(x => x.id === o.id); const isNew = !m;
      if (!m) { m = { id: A.uid('m'), hist: [], ver: false }; p.ms.push(m); }
      const was = { ...m }; Object.assign(m, { t: o.t, cat: o.cat, due: o.due, pct: +o.pct || 0, reason: o.reason || '', action: o.action || '', done: o.done || '' });
      if (m.done) m.pct = 100;
      const ch = isNew ? 'Milestone added' : [was.due !== m.due && `due ${fmt(was.due)} → ${fmt(m.due)}`, was.pct !== m.pct && `progress ${was.pct}% → ${m.pct}%`, !was.done && m.done && 'marked complete', was.reason !== m.reason && 'delay reason updated', was.action !== m.action && 'corrective action updated'].filter(Boolean).join(', ') || 'No change';
      m.hist.unshift({ d: A.stamp(), by: who(), txt: ch }); A.log(`Milestone “${m.t}”: ${ch}`, p); touch(p);
    },
    msVerify(p, id) { const m = p.ms.find(x => x.id === id); m.ver = true; m.hist.unshift({ d: A.stamp(), by: who(), txt: 'Completion verified' }); A.log(`Milestone verified: ${m.t}`, p); },
    qSubmit(p, o) {
      const q = A.qState(p), rec = { q: q.q, qq: A.qOf(addD(q.due, -20)), d: day(0), by: who(), ...o, s: 'hod', hod: null, rc: null };
      const ix = p.qs.findIndex(x => x.q === q.q); if (ix >= 0) p.qs[ix] = rec; else p.qs.push(rec);
      if (o.recruit !== undefined && o.recruit !== '') p.recruit.done = +o.recruit; if (o.dataPct !== undefined && o.dataPct !== '') p.dataPct = +o.dataPct;
      const h = A.hodOf(p); if (h) A.pmail('qFlow', h, p, { name: h, q: q.q, what: 'submitted for your verification' });
      A.log(`Quarterly update ${q.q} submitted`, p); touch(p);
    },
    qHod(p, q, ok, note) { const x = p.qs.find(y => y.q === q); x.hod = { by: who(), d: day(0), note }; x.s = ok ? 'rc' : 'returned'; A.pmail('qFlow', ok ? 'Research Cell' : p.pi, p, { name: ok ? 'Research Cell' : p.pi, q, what: ok ? 'verified by the HOD, ready for validation' : 'returned by the HOD for clarification: ' + note }); A.log(`Quarterly update ${q} ${ok ? 'verified' : 'returned'} by HOD${note ? ': ' + note : ''}`, p); touch(p); },
    qRc(p, q, ok, note, status) { const x = p.qs.find(y => y.q === q); x.rc = { by: who(), d: day(0), note, status }; x.s = ok ? 'done' : 'returned'; A.pmail('qFlow', p.pi, p, { name: p.pi, q, what: ok ? 'validated by the Research Cell' : 'returned by the Research Cell: ' + note }); A.log(`Quarterly update ${q} ${ok ? 'validated, monitoring status ' + status : 'returned'}${note ? ': ' + note : ''}`, p); touch(p); },
    inst(p, n, d) { const i = p.fund.inst.find(x => x.n === +n); i.rel = d; A.log(`Instalment ${n} released: ${A.inr(i.amt)}`, p); touch(p); },
    exp(p, o) { p.fund.exp.push({ ...o, amt: +o.amt }); A.log(`${o.kind === 'committed' ? 'Commitment' : 'Expenditure'} recorded: ${A.inr(o.amt)} under ${o.head}`, p); touch(p); },
    uc(p, per, d) { const u = p.fund.uc.find(x => x.per === per); u.sub = d; A.log(`UC/SE submitted for ${per}`, p); touch(p); },
    ucOk(p, per) { const u = p.fund.uc.find(x => x.per === per); u.ok = true; A.log(`UC/SE accepted for ${per}`, p); },
    out(p, kind, o) { (kind === 'pub' ? p.pubs : p.ipr).push({ ...o, ver: false }); A.log(`${kind === 'pub' ? 'Publication' : o.type} added: ${o.t}`, p); touch(p); },
    outVer(p, kind, i) { const o = (kind === 'pub' ? p.pubs : p.ipr)[i]; o.ver = true; A.log(`Output verified: ${o.t}`, p); },
    act(p, o) { if (o.id) Object.assign(p.acts.find(a => a.id === o.id), o); else p.acts.push({ id: A.uid('a'), by: who(), d: day(0), closed: '', ...o }); if (o.esc) [A.hodOf(p), 'Prof. Anjali Mehrotra'].filter(Boolean).forEach(n => A.pmail('intervene', n, p, { name: n, msg: o.issue + '. Action: ' + o.action })); A.log(`Intervention ${o.id ? 'updated' : 'recorded'}: ${o.issue}${o.esc ? ' (escalated)' : ''}`, p); },
    actClose(p, id, note) { const a = p.acts.find(x => x.id === id); a.closed = day(0); a.note = note; A.log(`Intervention closed: ${a.issue}. ${note}`, p); },
    closeReq(p, summary) { p.closure = { s: 'requested', d: day(0), summary, hod: null, rc: null }; const h = A.hodOf(p); if (h) A.pmail('closure', h, p, { name: h, what: 'closure requested, please verify' }); A.log('Closure requested', p); touch(p); },
    closeHod(p, ok, note) { if (ok) { p.closure.s = 'verified'; p.closure.hod = { by: who(), d: day(0), note }; A.pmail('closure', 'Research Cell', p, { name: 'Research Cell', what: 'closure verified by the HOD' }); } else { p.closure.s = 'returned'; p.closure.hod = { by: who(), d: day(0), note }; A.pmail('closure', p.pi, p, { name: p.pi, what: 'closure request returned: ' + note }); } A.log(`Closure ${ok ? 'verified' : 'returned'} by HOD${note ? ': ' + note : ''}`, p); touch(p); },
    closeRc(p) {
      p.closure.s = 'closed'; p.closure.rc = { by: who(), d: day(0) };
      const n = A.S.rp.filter(x => x.cert).length + 1; p.cert = { no: `AIIMSR/RC/PC/${A.YR}/${String(n + 10).padStart(4, '0')}`, d: day(0), code: A.code() };
      for (let i = p.cur; i < 11; i++) if (p.stages[i].s !== 'na') Object.assign(p.stages[i], { s: 'done', in: p.stages[i].in || day(0), out: day(0), by: who(), dec: 'Completed' });
      p.cur = 11; p.stages[11] = { s: 'done', in: p.stages[11].in || day(0), out: day(0), by: who(), dec: 'Closed and archived' }; p.closed = true;
      A.team(p).forEach(t => A.pmail('closure', t, p, { name: t, what: 'closed. Completion certificate ' + p.cert.no + ' issued' })); A.log('Project closed, completion certificate issued: ' + p.cert.no, p); touch(p);
    }
  };

  /* ---------- Reminders for Module 2, merged into the reminder engine ---------- */
  A.dueReminders2 = sent => {
    const R = [], rg = A.S.rm.rag, th = p => ({ id: p.id, name: p.pi, title: p.title, en: null });
    A.S.rp.filter(p => !p.closed && p.sub !== 'draft').forEach(p => {
      const href = '#project/' + p.key, x = { pi: p.pi };
      const q = A.qState(p);
      if (q && !q.have && A.until(q.due) <= 10) { const key = `${p.id}|q|${q.q}|${A.until(q.due) < 0 ? 'late' : 'soon'}`; if (!sent.has(key)) R.push({ key, th: th(p), href, type: 'Quarterly update', to: p.pi, tpl: 'qDue', x: { ...x, q: q.q, when: A.dueTxt(q.due) }, why: `${q.q} ${A.dueTxt(q.due)}` }); }
      const e = A.ethicsNow(p); if (e && A.until(e.exp) <= +rg.ethicsWarn) { const key = `${p.id}|eth|${e.no}|${A.until(e.exp) < 0 ? 'late' : 'soon'}`; if (!sent.has(key)) R.push({ key, th: th(p), href, type: 'Ethics renewal', to: p.pi, tpl: 'ethicsExp', x: { ...x, what: e.type, no: e.no, when: A.dueTxt(e.exp) }, why: `${e.type} ${e.no} expires ${A.dueTxt(e.exp)}` }); }
      p.fund.uc.filter(u => !u.sub && A.until(u.due) <= +rg.ucWarn).forEach(u => { const key = `${p.id}|uc|${u.per}|${A.until(u.due) < 0 ? 'late' : 'soon'}`; if (!sent.has(key)) R.push({ key, th: th(p), href, type: 'UC/SE', to: p.pi, tpl: 'ucDue', x: { ...x, per: u.per, when: A.dueTxt(u.due) }, why: `${u.per} ${A.dueTxt(u.due)}` }); });
      p.ms.filter(m => !m.done && A.until(m.due) < 0).forEach(m => { const key = `${p.id}|ms|${m.id}|${m.due}`; if (!sent.has(key)) R.push({ key, th: th(p), href, type: 'Milestone', to: p.pi, tpl: 'msOverdue', x: { ...x, ms: m.t, date: fmt(m.due) }, why: `“${m.t}” ${A.dueTxt(m.due)}` }); });
      p.qs.filter(y => y.s === 'hod' && A.since(y.d) >= 7).forEach(y => { const h = A.hodOf(p); const key = `${p.id}|qhod|${y.q}`; if (h && !sent.has(key)) R.push({ key, th: th(p), href, type: 'HOD verification', to: h, tpl: 'qFlow', x: { ...x, name: h, q: y.q, what: `waiting for your verification for ${A.since(y.d)} days` }, why: `${y.q} waiting ${A.since(y.d)} days` }); });
    });
    return R;
  };
})(window.A);
