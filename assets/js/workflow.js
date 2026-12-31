/* Thesis workflow: every state change goes through here, so that
   each one is logged in the audit trail and sends its emails. */
(function (A) {
  'use strict';
  const { day, fmt, addD } = A;
  const LAB = { locked: 'Locked', open: 'Student’s turn', review: 'In review', revise: 'Changes requested', wait: 'With the office', done: 'Complete', draft: 'Not started' };
  A.LAB = LAB;

  A.nv = th => th.docs.protocol.length;
  A.COM = c => A.S.m.com[c] || [];
  /* Reviewers chosen one by one by the Research admin (th.rv), otherwise the whole committee */
  A.panel = th => th.rv ? th.rv.n : A.COM(th.committee);
  A.reviewers = th => A.panel(th).filter(r => !th.coi[r]?.c);
  A.alias = (th, r) => 'Reviewer ' + (A.panel(th).indexOf(r) + 1);
  A.rname = (th, r) => { const u = A.me(); return u && u.name === r ? r + ' (you)' : A.seesNames() ? r : A.alias(th, r); };
  A.lastVD = th => { const a = th.assigned || '', b = A.dOf(th.docs.protocol.at(-1)?.d || ''); return a > b ? a : b; };
  A.stStat = (th, i) => i < th.step ? 'done' : i > th.step ? 'locked' : th.ss;
  A.stage = th => th.step >= 10 ? 'Completed' : A.STEPS[th.step].name;
  A.byEn = en => A.S.th.find(t => t.en === en);

  /* Who holds the thesis now, in plain words */
  A.owner = th => {
    if (th.step >= 10) return { k: 'done', t: 'Complete' };
    const s = th.step, x = th.ss;
    if (x === 'open' || x === 'revise') return { k: 'student', t: 'Student' };
    if (s === 1) return { k: 'office', t: 'Academic section: assign committee' };
    if (s === 2 && x === 'review') return { k: 'committee', t: 'Committee ' + th.committee };
    if (s === 2 && x === 'wait') return { k: 'office', t: 'Academic section: schedule presentation' };
    if (s === 3) return th.pres?.d ? { k: 'committee', t: 'Presentation ' + fmt(th.pres.d) } : { k: 'office', t: 'Academic section: new date' };
    if (s === 4) return { k: 'office', t: 'Academic section: check revision' };
    if (s === 5) return { k: 'rrb', t: 'Research Review Board' };
    if (s === 6) return { k: 'iec', t: 'Ethics committee' };
    if (s === 7) return { k: 'guide', t: 'Guide: progress report' };
    if (s === 8) return { k: 'office', t: 'Academic section: hard copies' };
    if (s === 9) return th.iecDone ? { k: 'office', t: 'Academic section: certificate' } : { k: 'iec', t: 'IEC: completion approval' };
    return { k: 'office', t: 'Academic section' };
  };
  /* Overall health: overdue, attention, on track */
  A.health = th => {
    if (th.step >= 10) return { k: 'grey', t: 'Closed' };
    if (th.step === 4 && ['open', 'revise'].includes(th.ss) && th.finDue && A.until(th.finDue) < 0) return { k: 'red', t: 'Revision overdue' };
    if (th.step === 8 && th.ss === 'review' && th.hardDue && A.until(th.hardDue) < 0) return { k: 'red', t: 'Hard copies overdue' };
    if (th.step === 2 && th.ss === 'review' && A.since(A.lastVD(th)) > Math.max(...A.revDays())) return { k: 'red', t: 'Review overdue' };
    if (th.step === 7) { const r = th.reps.find(r => r.s !== 'done'); if (r && r.s === 'draft' && A.until(r.due) < 0) return { k: 'red', t: 'Report overdue' }; }
    if (['open', 'revise'].includes(th.ss) && A.since(th.upd) >= +A.S.cfg.idle) return { k: 'amber', t: `No change for ${A.since(th.upd)} days` };
    if (th.step === 8 && th.ss === 'review' && A.until(th.hardDue) <= +A.S.cfg.hardAlert) return { k: 'amber', t: 'Hard copies due soon' };
    if (th.step === 2 && th.ss === 'review' && A.since(A.lastVD(th)) >= Math.min(...A.revDays())) return { k: 'amber', t: 'Review waiting ' + A.since(A.lastVD(th)) + ' days' };
    return { k: 'green', t: 'On track' };
  };
  A.revDays = () => {
    const d = [...new Set(String(A.S.cfg.rev).split(/[^0-9]+/).filter(Boolean).map(Number))].sort((a, b) => a - b);
    return d.length ? d : [4, 6, 7];
  };

  function evalRev(th) {
    const v = A.nv(th), rs = A.reviewers(th), d = th.dec[v] || {};
    if (!rs.length || !rs.every(r => d[r])) return;
    if (th.rv) { th.ss = 'wait'; A.mail('status', th.a2?.to || 'Academic section', th, { msg: `All reviews of ${th.id} are in. Please schedule the presentation or ask the student for changes.` }); A.log(`All reviews of version ${v} are in`, th); }
    else if (rs.some(r => d[r] === 'revise')) { th.ss = 'revise'; A.mail('comments', th.name, th, { v }); A.log(`Committee asked for changes on version ${v}`, th); }
    else { th.ss = 'wait'; A.mail('status', 'Academic section', th, { msg: `All reviewers recommend ${th.id} for presentation. Please set a date.` }); A.log('All reviewers recommend presentation', th); }
  }
  const touch = th => { th.upd = day(0); };

  A.DO = {
    assign(th, c) {
      const prev = th.committee; delete th.rv; th.committee = c; th.step = 2; th.ss = 'review'; th.assigned = day(0); th.dec[A.nv(th)] = {};
      A.COM(c).forEach(r => A.mail('assigned', r, th)); A.mail('status', th.name, th, { msg: `Your protocol is now with review Committee ${c}.` });
      if (th.guide) A.mail('status', th.guide, th, { msg: `The protocol of ${th.name} (${th.id}) has been assigned to Committee ${c}.` });
      A.log(prev && prev !== c ? `Committee changed from ${prev} to ${c}` : 'Assigned to Committee ' + c, th); touch(th);
    },
    coi(th, r, conflict, why) {
      th.coi[r] = { c: conflict, why: why || '', d: day(0) };
      A.log(conflict ? 'Conflict of interest declared' : 'No conflict of interest declared', th);
      if (conflict) { A.mail('status', 'Academic section', th, { msg: `${r} declared a conflict of interest on ${th.id}: ${why}` }); const v = A.nv(th); if (th.dec[v]) delete th.dec[v][r]; evalRev(th); }
    },
    checklist(th, r, answers) { th.chk[r] = { v: A.nv(th), a: answers, d: A.stamp() }; A.log(`Checklist saved for version ${A.nv(th)}`, th); },
    comment(th, r, sec, t) { th.com.push({ r, v: A.nv(th), sec, t, d: A.stamp() }); A.log(`Comment added on version ${A.nv(th)} (${sec})`, th); },
    decide(th, r, k) {
      const v = A.nv(th); (th.dec[v] ??= {})[r] = k;
      A.log(`Decision on version ${v}: ${k === 'ok' ? 'fit for presentation' : 'revise and resubmit'}`, th); evalRev(th); touch(th);
    },
    sched(th, d, time, venue) {
      const re = !!th.pres?.d && !th.pres?.out; th.step = 3; th.ss = 'review'; th.pres = { ...(th.pres || {}), d, time, venue, out: '' };
      [th.name, th.guide].filter(Boolean).forEach(n => A.mail('pres', n, th, { date: fmt(d) + ', ' + time, venue }));
      A.panel(th).forEach(n => A.mail('pres', n, th, { date: fmt(d) + ', ' + time, venue }));
      A.log((re ? 'Presentation rescheduled to ' : 'Presentation scheduled for ') + fmt(d) + ', ' + time, th); touch(th);
    },
    out(th, out, fc) {
      Object.assign(th.pres, { out, fc, od: day(0) }); [th.name, th.guide].filter(Boolean).forEach(n => A.mail('outcome', n, th, { out, fc: fc || 'None' }));
      A.log('Presentation outcome recorded: ' + out, th);
      if (out === 'Approved') { th.step = 5; th.ss = 'wait'; th.finSkip = true; }
      else if (out === 'Approved with revisions') { th.step = 4; th.ss = 'open'; th.finDue = day(+A.S.cfg.fin); }
      else { th.ss = 'wait'; th.pres.d = ''; }
      touch(th);
    },
    fin(th, ok, note) {
      if (ok) { th.step = 5; th.ss = 'wait'; A.mail('status', th.name, th, { msg: 'Your revised protocol was accepted and forwarded to the Research Review Board.' }); A.log('Revised protocol accepted, forwarded to RRB', th); }
      else { th.ss = 'revise'; th.finNote = note; A.mail('status', th.name, th, { msg: 'Your revised protocol was returned: ' + note }); A.log('Revised protocol returned: ' + note, th); }
      touch(th);
    },
    rrb(th, no, d) { th.rrb = { no, d }; th.step = 6; th.ss = 'wait'; [th.name, th.guide].filter(Boolean).forEach(n => A.mail('approval', n, th, { what: 'RRB approval', no, date: fmt(d) })); A.log('RRB approval recorded: ' + no, th); touch(th); },
    iec(th, no, d) {
      th.iec = { no, d }; th.step = 7; th.ss = 'open';
      th.reps = Array.from({ length: +A.S.cfg.reps || 4 }, (_, k) => ({ n: k + 1, due: addD(d, 180 * (k + 1)), s: 'draft', t: '', note: '', d: '' }));
      [th.name, th.guide].filter(Boolean).forEach(n => A.mail('approval', n, th, { what: 'IEC approval', no, date: fmt(d) })); A.log('IEC approval recorded: ' + no, th); touch(th);
    },
    rep(th, ok, note) {
      const r = th.reps.find(r => r.s === 'review'); if (!r) return;
      r.s = ok ? 'done' : 'draft'; r.note = ok ? '' : note; r.by = (A.ACTOR || A.me())?.name; th.ss = 'open';
      if (th.reps.every(r => r.s === 'done')) th.step = 8;
      A.mail('report', th.name, th, { n: r.n, what: ok ? 'approved by your guide' : 'returned with a comment: ' + note }); A.log(`Progress report ${r.n} ${ok ? 'approved' : 'returned'}`, th); touch(th);
    },
    hard(th, d, copies, by) { th.hard = { d, copies, by: by || (A.ACTOR || A.me()).name }; th.step = 9; th.ss = 'wait'; A.mail('hardRecv', th.name, th, { copies, date: fmt(d) }); A.log(`Hard copies received (${copies})`, th); touch(th); },
    iecF(th, no, d) { th.iecDone = { no, d }; A.mail('approval', th.name, th, { what: 'IEC approval of completion', no, date: fmt(d) }); A.log('IEC approval of completion recorded: ' + no, th); touch(th); },
    cert(th) { th.cert = { no: `AIIMSR/TC/${A.YR}/${th.en.slice(-4)}`, d: day(0), code: A.code(), by: A.me()?.name }; th.step = 10; th.ss = 'done'; A.mail('cert', th.name, th, { no: th.cert.no, code: th.cert.code }); if (th.guide) A.mail('status', th.guide, th, { msg: `The completion certificate of ${th.name} (${th.id}) has been issued.` }); A.log('Completion certificate issued: ' + th.cert.no, th); touch(th); },
    revoke(th, why) { const c = th.cert; th.revoked = [...(th.revoked || []), { ...c, why, rd: day(0) }]; A.mail('certRevoked', th.name, th, { no: c.no, why }); th.cert = null; th.step = 9; th.ss = 'wait'; A.log('Certificate revoked: ' + c.no + '. Reason: ' + why, th); touch(th); },
    extend(th, what, days, why) {
      if (what === 'fin') th.finDue = addD(th.finDue || day(0), +days); else th.hardDue = addD(th.hardDue || day(0), +days);
      A.mail('status', th.name, th, { msg: `Your ${what === 'fin' ? 'revised protocol' : 'hard-copy'} deadline has been extended by ${days} days to ${fmt(what === 'fin' ? th.finDue : th.hardDue)}. Reason: ${why}` });
      A.log(`Deadline extended by ${days} days (${what === 'fin' ? 'revised protocol' : 'hard copies'}): ${why}`, th);
    },
    message(th, to, msg) { A.mail('status', to, th, { msg }); A.log('Message sent to ' + to, th); },
    archive(th, on) { th.archived = on; A.log(on ? 'Thesis archived' : 'Thesis restored from archive', th); }
  };

  /* Demo only: move the student's own steps so every record can reach the end */
  A.SIM = {
    can(th) { return ['open', 'revise'].includes(th.ss) && th.step < 10 && th.step !== 0; },
    label(th) {
      const s = th.step;
      if (s === 1) return 'Submit protocol version 1';
      if (s === 2) return `Submit revised version ${A.nv(th) + 1}`;
      if (s === 4) return `Upload revised protocol version ${A.nv(th) + 1}`;
      if (s === 7) { const r = th.reps.find(r => r.s !== 'done'); return `Submit progress report ${r?.n}`; }
      if (s === 8) return 'Submit final thesis online';
      return '';
    },
    run(th) {
      A.demoAs(th.name, 'Student', () => {
        const s = th.step, fn = th.name.split(' ').pop().toLowerCase(), up = (k, n, sz) => th.docs[k].push({ v: th.docs[k].length + 1, n, s: sz, d: A.stamp(), by: th.name });
        if (s === 1) {
          th.title ||= 'Sample protocol title for ' + th.name; th.desc ||= 'Prospective study at AIIMS Rishikesh.'; th.guide ||= (A.S.m.guides.find(g => g.dept === th.dept) || A.S.m.guides[0]).n;
          up('protocol', `protocol-${fn}-v1.docx`, '610 KB'); up('ppt', `protocol-${fn}-v1.pptx`, '2.2 MB'); th.ss = 'review';
          [th.guide, 'Academic section'].forEach(n => A.mail('submitted', n, th, { v: 1 })); A.log('Protocol version 1 and presentation submitted', th);
        } else if (s === 2) {
          const v = A.nv(th) + 1; up('protocol', `protocol-${fn}-v${v}.docx`, '655 KB'); th.resp[v] = 'All committee comments have been answered in this version.'; th.dec[v] = {}; th.ss = 'review';
          A.reviewers(th).forEach(r => A.mail('resubmitted', r, th, { v })); A.log(`Protocol version ${v} submitted with response to comments`, th);
        } else if (s === 4) {
          const v = A.nv(th) + 1; up('protocol', `protocol-${fn}-v${v}-final.docx`, '690 KB'); th.resp[v] = 'Final comments from the presentation addressed.'; th.ss = 'review';
          A.mail('status', 'Academic section', th, { msg: `${th.name} uploaded the revised protocol, version ${v}.` }); A.log(`Revised protocol version ${v} submitted`, th);
        } else if (s === 7) {
          const r = th.reps.find(r => r.s !== 'done'); Object.assign(r, { s: 'review', t: 'Recruitment and data collection as planned.', d: day(0), note: '' }); th.ss = 'review';
          A.mail('report', th.guide, th, { n: r.n, what: 'submitted for your review' }); A.log(`Progress report ${r.n} submitted`, th);
        } else if (s === 8) {
          up('final', `final-thesis-${fn}.pdf`, '4.6 MB'); th.finalSub = { d: day(0) }; th.hardDue = day(+A.S.cfg.hard); th.ss = 'review';
          A.mail('hard', th.name, th, { date: fmt(th.hardDue) }); A.log('Final thesis submitted online', th);
        }
        touch(th);
      });
    }
  };

  /* Office action queue: what is waiting for staff */
  A.queue = (T = A.visible()) => {
    const Q = [], add = (th, k, t, prio, perm, due) => Q.push({ th, k, t, prio, perm, due });
    T.filter(t => !t.archived).forEach(th => {
      const s = th.step, x = th.ss;
      if (s === 1 && x === 'review') add(th, 'assign', 'Assign a review committee', A.since(th.upd) > 3 ? 'high' : 'normal', 'committee.edit');
      if (s === 2 && x === 'review') { const pend = A.reviewers(th).filter(r => !th.dec[A.nv(th)]?.[r]).length, w = A.since(A.lastVD(th)); if (w >= Math.min(...A.revDays())) add(th, 'chase', `${A.plural(pend, 'review')} pending for ${w} days`, w > Math.max(...A.revDays()) ? 'high' : 'normal', 'notification.create'); }
      if (s === 2 && x === 'wait') add(th, 'sched', 'Schedule the presentation', 'normal', 'presentation.edit');
      if (s === 3 && x === 'review' && th.pres?.d && A.until(th.pres.d) <= 0) add(th, 'out', 'Record the presentation outcome', 'high', 'presentation.approve', th.pres.d);
      if (s === 3 && x === 'wait') add(th, 'sched', 'Set a new presentation date', 'normal', 'presentation.edit');
      if (s === 4 && x === 'review') add(th, 'fin', 'Check the revised protocol', 'normal', 'thesis.edit');
      if (s === 4 && ['open', 'revise'].includes(x) && A.until(th.finDue) < 0) add(th, 'chase', 'Revised protocol overdue', 'high', 'notification.create', th.finDue);
      if (s === 5) add(th, 'rrb', 'Record RRB approval', 'normal', 'approval.approve');
      if (s === 6) add(th, 'iec', 'Record IEC approval', 'normal', 'approval.approve');
      if (s === 7 && x === 'review') add(th, 'rep', 'Progress report waiting for the guide', 'normal', 'progress.verify');
      if (s === 8 && x === 'review') add(th, 'hard', A.until(th.hardDue) < 0 ? 'Hard copies overdue' : 'Hard copies due ' + A.dueTxt(th.hardDue), A.until(th.hardDue) <= +A.S.cfg.hardAlert ? 'high' : 'normal', 'hardcopy.edit', th.hardDue);
      if (s === 9 && !th.iecDone) add(th, 'iecF', 'Record IEC approval of completion', 'normal', 'approval.approve');
      if (s === 9 && th.iecDone) add(th, 'cert', 'Issue the completion certificate', 'normal', 'certificate.approve');
    });
    return Q.sort((a, b) => (a.prio === 'high' ? 0 : 1) - (b.prio === 'high' ? 0 : 1));
  };

  /* Reminder engine: lists the reminders that are due and not yet sent */
  A.dueReminders = () => {
    const R = [], cfg = A.S.cfg, sent = new Set(A.S.sent.map(s => s.key)), days = A.revDays();
    A.S.th.filter(t => !t.archived && !t.deleted).forEach(th => {
      if (th.step === 2 && th.ss === 'review') {
        const v = A.nv(th), w = A.since(A.lastVD(th));
        A.reviewers(th).filter(r => !th.dec[v]?.[r]).forEach(r => {
          const hit = days.filter(d => w >= d).pop();
          if (hit) { const key = `${th.id}|rev|${r}|v${v}|d${hit}`; if (!sent.has(key)) R.push({ key, th, type: 'Reviewer', to: r, tpl: 'remRev', x: { v, days: w }, why: `Version ${v} waiting ${w} days (day ${hit} reminder)` }); }
        });
      }
      if (['open', 'revise'].includes(th.ss) && th.step < 10 && A.since(th.upd) >= +cfg.idle) {
        const key = `${th.id}|idle|${th.upd}`; if (!sent.has(key)) R.push({ key, th, type: 'Student', to: th.name, tpl: 'remStu', x: { days: A.since(th.upd), step: A.STEPS[th.step].name }, why: `No change for ${A.since(th.upd)} days` });
      }
      if (th.step === 8 && th.ss === 'review' && th.hardDue) {
        const n = A.until(th.hardDue);
        if (n < 0) { const key = `${th.id}|hardover|${th.hardDue}`; if (!sent.has(key)) R.push({ key, th, type: 'Hard copy', to: th.name, tpl: 'remHard', x: { date: fmt(th.hardDue) }, why: `${-n} days overdue` }); }
        else if (n <= +cfg.hardAlert) { const key = `${th.id}|hard|${th.hardDue}`; if (!sent.has(key)) R.push({ key, th, type: 'Hard copy', to: th.name, tpl: 'hard', x: { date: fmt(th.hardDue) }, why: `Due ${A.dueTxt(th.hardDue)}` }); }
      }
      if (th.step === 7) {
        const r = th.reps.find(r => r.s === 'draft');
        if (r && A.until(r.due) <= 14) { const key = `${th.id}|rep|${r.n}|${A.until(r.due) < 0 ? 'late' : 'soon'}`; if (!sent.has(key)) R.push({ key, th, type: 'Progress report', to: th.name, tpl: 'remRep', x: { n: r.n, when: A.dueTxt(r.due) }, why: `Report ${r.n} ${A.dueTxt(r.due)}` }); }
      }
      if (th.step === 3 && th.pres?.d && !th.pres.out && A.until(th.pres.d) >= 0 && A.until(th.pres.d) <= 2) {
        const key = `${th.id}|pres|${th.pres.d}`; if (!sent.has(key)) R.push({ key, th, type: 'Presentation', to: th.name, tpl: 'pres', x: { date: fmt(th.pres.d) + ', ' + th.pres.time, venue: th.pres.venue }, why: `Presentation ${A.dueTxt(th.pres.d)}` });
      }
    });
    return A.dueReminders2 ? R.concat(A.dueReminders2(sent)) : R;
  };
  A.sendReminders = (list, auto) => {
    list.forEach(r => { A.mail(r.tpl, r.to, r.th, r.x); A.S.sent.unshift({ key: r.key, d: A.stamp(), to: r.to, type: r.type, rec: r.th.id, why: r.why, by: auto ? 'Automatic' : A.me()?.name }); });
    if (list.length) A.log(`${A.plural(list.length, 'reminder')} sent${auto ? ' automatically' : ''}`);
  };
})(window.A);
