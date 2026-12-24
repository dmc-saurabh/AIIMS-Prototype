/* Sample data. The thesis part matches the student portal exactly,
   so either app can create the shared store. ensure() adds the staff side. */
(function (A) {
  'use strict';
  const { day, ts, addD, fmt } = A;

  A.STEPS = [
    { id: 'reg', name: 'Registration', by: 'Academic section' },
    { id: 'sub', name: 'Thesis submission', by: 'Student' },
    { id: 'rev', name: 'Committee review', by: 'Thesis committee' },
    { id: 'pres', name: 'Presentation', by: 'Thesis committee' },
    { id: 'fin', name: 'Revised protocol', by: 'Student, Academic section' },
    { id: 'rrb', name: 'RRB approval', by: 'Research Review Board' },
    { id: 'iec', name: 'IEC approval', by: 'Ethics committee' },
    { id: 'prog', name: 'Progress reports', by: 'Guide' },
    { id: 'hard', name: 'Final submission', by: 'Academic section' },
    { id: 'cert', name: 'Completion certificate', by: 'Academic section' }];

  const TPL = [
    ['welcome', 'Account created (to student)', 'Your thesis account is ready', 'Dear {{student}},\n\nYour account is active. Your thesis ID is {{id}}. Start by submitting your protocol.\n\nAcademic section'],
    ['submitted', 'Protocol submitted (to guide and office)', '{{student}} submitted a thesis protocol', 'Dear {{name}},\n\n{{student}} has submitted the protocol "{{title}}" ({{id}}), version {{v}}.\n\nAcademic section'],
    ['assigned', 'Protocol assigned (to reviewers)', 'New protocol for Committee {{committee}}', 'Dear {{name}},\n\nProtocol {{id}} is ready for your review. Please declare any conflict of interest before you open it.\n\nAcademic section'],
    ['comments', 'Committee comments (to student)', 'Committee comments on your protocol', 'Dear {{student}},\n\nThe committee has reviewed version {{v}} of your protocol {{id}}. Please read the comments and upload a revised version.\n\nAcademic section'],
    ['resubmitted', 'Revised version (to reviewers)', 'Revised protocol {{id}}, version {{v}}', 'Dear {{name}},\n\nA revised version of protocol {{id}} is ready for your review.\n\nAcademic section'],
    ['remRev', 'Reviewer reminder', 'Reminder: review pending for {{days}} days', 'Dear {{name}},\n\nProtocol {{id}}, version {{v}}, has waited {{days}} days for your review.\n\nAcademic section'],
    ['remStu', 'Student reminder', 'Reminder: no change on your thesis for {{days}} days', 'Dear {{student}},\n\nThere has been no change on your thesis {{id}} for {{days}} days. Your next step is: {{step}}.\n\nAcademic section'],
    ['pres', 'Presentation scheduled', 'Presentation on {{date}}', 'Dear {{name}},\n\nThe presentation of protocol {{id}} is on {{date}} in {{venue}}.\n\nAcademic section'],
    ['outcome', 'Presentation outcome', 'Presentation outcome: {{out}}', 'Dear {{name}},\n\nOutcome of the presentation of {{id}}: {{out}}.\nFinal comments: {{fc}}\n\nAcademic section'],
    ['approval', 'Approval recorded', '{{what}} recorded for {{id}}', 'Dear {{name}},\n\n{{what}} has been recorded for {{id}}. Reference {{no}}, dated {{date}}.\n\nAcademic section'],
    ['report', 'Progress report', 'Progress report {{n}}: {{what}}', 'Dear {{name}},\n\nProgress report {{n}} for {{id}}: {{what}}.\n\nAcademic section'],
    ['hard', 'Hard-copy alert', 'Hard copies due by {{date}}', 'Dear {{name}},\n\nPlease hand in the hard copies of thesis {{id}} at the Academic section by {{date}}.\n\nAcademic section'],
    ['hardRecv', 'Hard copies received', 'Hard copies received for {{id}}', 'Dear {{student}},\n\nThe Academic section received {{copies}} hard copies of your thesis on {{date}}.\n\nAcademic section'],
    ['cert', 'Certificate issued', 'Your completion certificate is ready', 'Dear {{student}},\n\nYour thesis completion certificate {{no}} has been issued. It can be verified online with code {{code}}.\n\nAcademic section'],
    ['status', 'Status update', 'Update on thesis {{id}}', 'Dear {{name}},\n\n{{msg}}\n\nAcademic section']].map(([k, n, subj, body]) => ({ k, n, subj, body }));
  const STAFF_TPL = [
    ['staffWelcome', 'Staff account created', 'Your Research Cell account', 'Dear {{name}},\n\nAn account has been created for you on the AIIMS Rishikesh research portal with the role {{role}}.\nSign in with {{email}}. You will be asked to set a password and, if required, set up a one-time code.\n\nResearch Cell'],
    ['pwReset', 'Password reset by administrator', 'Your password was reset', 'Dear {{name}},\n\nAn administrator reset your password. Use the link in this email to choose a new one.\n\nResearch Cell'],
    ['remHard', 'Hard copies overdue (to student)', 'Hard copies overdue for {{id}}', 'Dear {{student}},\n\nThe hard copies of thesis {{id}} were due on {{date}}. Please hand them in at the Academic section immediately.\n\nAcademic section'],
    ['remRep', 'Progress report due', 'Progress report {{n}} is due {{when}}', 'Dear {{student}},\n\nProgress report {{n}} for {{id}} is due {{when}}. Please submit it to your guide.\n\nAcademic section'],
    ['invite', 'Student invitation', 'Activate your AIIMS Rishikesh thesis portal account', 'Dear {{student}},\n\nYou have been enrolled for {{course}} ({{en}}) at AIIMS Rishikesh.\n\nSign in to the student thesis portal to complete your profile:\n{{link}}\n\nEmail: {{email}}\nTemporary password: {{pw}}\n\nThis invitation is valid until {{exp}}. You will choose your own password when you sign in.\n\nAcademic section'],
    ['certRevoked', 'Certificate revoked', 'Certificate {{no}} has been revoked', 'Dear {{student}},\n\nCertificate {{no}} for thesis {{id}} has been revoked. Reason: {{why}}.\n\nAcademic section']].map(([k, n, subj, body]) => ({ k, n, subj, body }));

  const ROWS = [
    ['PG2025-0142', 'Dr. Ananya Rao', 'General Medicine', 'Dr. Meera Nair', 'Dr. Sameer Khan', 'B', 2, 'review', 'Early lactate clearance as a predictor of 28-day mortality in adults with sepsis', 40],
    ['PG2025-0118', 'Dr. Karan Malhotra', 'General Medicine', 'Dr. Meera Nair', '', 'A', 7, 'review', 'Prevalence of vitamin B12 deficiency in adults on long-term metformin', 330],
    ['PG2025-0127', 'Dr. Fatima Sheikh', 'Paediatrics', 'Dr. Kavita Joshi', '', '', 1, 'review', 'Kangaroo mother care and weight gain in preterm infants', 5],
    ['PG2025-0133', 'Dr. Nikhil Bansal', 'General Surgery', 'Dr. Rohan Das', '', 'C', 2, 'revise', 'Negative pressure wound therapy versus standard dressing in diabetic foot ulcers', 20],
    ['PG2025-0151', 'Dr. Ishita Kulkarni', 'Obstetrics and Gynaecology', 'Dr. Leela Menon', '', 'A', 3, 'review', 'Serum uric acid as a marker of severity in pre-eclampsia', 50],
    ['PG2025-0109', 'Dr. Arvind Nair', 'Community Medicine', 'Dr. Arjun Mehta', '', 'C', 4, 'open', 'Tobacco use among adolescents in rural schools of the district', 60],
    ['PG2025-0162', 'Dr. Pooja Reddy', 'Anaesthesiology', 'Dr. Divya Rao', '', 'B', 5, 'wait', 'Ultrasound-guided versus landmark technique for internal jugular cannulation', 90],
    ['PG2025-0139', 'Dr. Aditya Kumar', 'Obstetrics and Gynaecology', 'Dr. Leela Menon', '', 'A', 6, 'wait', 'Outcome of induction of labour with oral misoprostol at term', 110],
    ['PG2024-0088', 'Dr. Siddharth Jain', 'General Medicine', 'Dr. Meera Nair', '', 'B', 8, 'review', 'Thyroid dysfunction in patients with type 2 diabetes', 820],
    ['PG2024-0095', 'Dr. Rahul Saxena', 'General Surgery', 'Dr. Rohan Das', '', 'C', 9, 'wait', 'Early oral feeding after bowel anastomosis', 830],
    ['PG2024-0071', 'Dr. Neha Agarwal', 'Paediatrics', 'Dr. Kavita Joshi', '', 'A', 10, 'done', 'Iron deficiency in children with febrile seizures', 860],
    ['PG2025-0170', 'Dr. Meghna Das', 'General Medicine', 'Dr. Sameer Khan', '', '', 1, 'open', '', 0],
    ['PG2025-0144', 'Dr. Tanvi Shah', 'General Medicine', 'Dr. Sameer Khan', '', 'B', 2, 'review', 'Frailty index and readmission in elderly medical inpatients', 9]];

  A.blank = (d, m) => {
    const D = m.depts.find(x => x.n === d.dept) || { c: 'GEN' }, yr = d.en.slice(2, 6);
    return { id: `THS/${yr}/${D.c}/${d.en.slice(-4)}`, en: d.en, name: d.name, dept: d.dept, course: d.course, batch: d.batch, title: '', desc: '', guide: '', coguide: '', committee: '', step: 1, ss: 'open', reg: day(0), upd: day(0), assigned: '', docs: { protocol: [], ppt: [], final: [] }, com: [], chk: {}, dec: {}, coi: {}, resp: {}, pres: null, finDue: '', rrb: null, iec: null, reps: [], finalSub: null, hardDue: '', hard: null, iecDone: null, cert: null, pubs: [] };
  };

  function mkTh(o, [en, name, dept, guide, co, com, step, ss, title, dd]) {
    const D = o.m.depts.find(d => d.n === dept), yr = en.slice(2, 6), d0 = { en, name, dept, course: D.course, batch: `${yr} to ${+yr + 3}` }; o.dean.push(d0);
    const th = Object.assign(A.blank(d0, o.m), { title, guide, coguide: co, step, ss, reg: day(-dd - 25), upd: day(-dd) });
    th.desc = title ? `${title}. Single-centre study at AIIMS Rishikesh over 18 months, with written informed consent from every participant.` : '';
    const Au = (d, who, role, act) => o.audit.push({ d, who, role, act, rec: th.id }), M = (k, to, x, d) => A.mkMail(o, k, to, th, x, d), fn = name.split(' ').pop().toLowerCase(), t0 = -dd, AS = 'Academic section', AD = 'Administrator';
    const up = (k, v, n, d) => th.docs[k].push({ v, n, s: k === 'ppt' ? '2.4 MB' : k === 'final' ? '4.8 MB' : '640 KB', d, by: name });
    if (step === 1 && ss === 'open') { th.reg = th.upd = day(-18); Au(ts(-18, 9), name, 'Student', 'Account created, enrolment verified against the Dean’s list'); return th; }
    Au(ts(t0 - 25, 9), name, 'Student', 'Account created, enrolment verified against the Dean’s list');
    up('protocol', 1, `protocol-${fn}-v1.docx`, ts(t0, 11)); up('ppt', 1, `protocol-${fn}-v1.pptx`, ts(t0, 11, 5)); Au(ts(t0, 11, 6), name, 'Student', 'Protocol version 1 and presentation submitted'); M('submitted', guide, { v: 1 }, ts(t0, 11, 6));
    if (step < 2) return th;
    const rs = o.m.com[com]; th.committee = com; th.assigned = day(t0 + 3); Au(ts(t0 + 3, 15), AS, AD, 'Assigned to Committee ' + com); rs.forEach(r => { th.coi[r] = { c: false, d: day(t0 + 4) }; M('assigned', r, {}, ts(t0 + 3, 15)); });
    if (step === 2 && ss === 'review') { th.dec[1] = {}; th.upd = day(t0 + 3); return th; }
    th.com.push({ r: rs[0], v: 1, sec: 'Methods', t: 'State the inclusion and exclusion criteria in full.', d: ts(t0 + 12, 16) }, { r: rs[1], v: 1, sec: 'Sample size', t: 'Give the reference for the sample size calculation.', d: ts(t0 + 12, 17) }); th.dec[1] = Object.fromEntries(rs.map(r => [r, 'revise'])); Au(ts(t0 + 12, 17), AS, AD, 'Committee asked for changes on version 1'); M('comments', name, { v: 1 }, ts(t0 + 13, 9)); th.upd = day(t0 + 13);
    if (step === 2) return th;
    up('protocol', 2, `protocol-${fn}-v2.docx`, ts(t0 + 25, 10)); th.resp[2] = 'All comments addressed. Criteria and sample size reference added.'; th.dec[2] = Object.fromEntries(rs.map(r => [r, 'ok'])); Au(ts(t0 + 25, 10), name, 'Student', 'Protocol version 2 submitted with response to comments'); Au(ts(t0 + 30, 12), AS, AD, 'All reviewers recommend presentation');
    th.pres = { d: day(t0 + 45), time: '10:00', venue: 'Seminar room 2, Academic block', out: '', fc: '' }; Au(ts(t0 + 31, 11), AS, AD, 'Presentation scheduled'); M('pres', name, { date: fmt(th.pres.d) + ', 10:00', venue: th.pres.venue }, ts(t0 + 31, 11));
    if (step === 3) { th.pres.d = day(6); th.upd = day(-4); return th; }
    Object.assign(th.pres, { out: 'Approved with revisions', fc: 'Add a data safety plan and say how missing data will be handled.', od: day(t0 + 45) }); Au(ts(t0 + 45, 13), AS, AD, 'Presentation outcome recorded: Approved with revisions'); M('outcome', name, { out: th.pres.out, fc: th.pres.fc }, ts(t0 + 45, 14)); th.finDue = addD(th.pres.od, 15);
    if (step === 4) { th.pres.od = day(-6); th.finDue = day(9); th.upd = day(-6); return th; }
    up('protocol', 3, `protocol-${fn}-v3-final.docx`, ts(t0 + 56, 10)); th.resp[3] = 'Data safety plan and missing data handling added.'; Au(ts(t0 + 56, 10), name, 'Student', 'Revised protocol version 3 submitted'); Au(ts(t0 + 58, 12), AS, AD, 'Revised protocol accepted, forwarded to RRB'); th.upd = day(t0 + 58);
    if (step === 5) return th;
    th.rrb = { no: `RRB/${yr}/${en.slice(-3)}`, d: day(t0 + 75) }; Au(ts(t0 + 75, 12), AS, AD, 'RRB approval recorded: ' + th.rrb.no); M('approval', name, { what: 'RRB approval', no: th.rrb.no, date: fmt(th.rrb.d) }, ts(t0 + 75, 12)); th.upd = th.rrb.d;
    if (step === 6) return th;
    th.iec = { no: `IEC/${yr}/${en.slice(-3)}`, d: day(t0 + 100) }; Au(ts(t0 + 100, 12), AS, AD, 'IEC approval recorded: ' + th.iec.no); M('approval', name, { what: 'IEC approval', no: th.iec.no, date: fmt(th.iec.d) }, ts(t0 + 100, 12));
    th.reps = Array.from({ length: o.cfg.reps }, (_, i) => ({ n: i + 1, due: addD(th.iec.d, 180 * (i + 1)), s: 'draft', t: '', note: '', d: '' }));
    if (step === 7) { Object.assign(th.reps[0], { s: 'done', t: 'Enrolment started. 40 participants so far.', d: addD(th.reps[0].due, -3) }); Object.assign(th.reps[1], { s: 'review', t: 'Enrolment at 96 of 150. No adverse events.', d: day(-2) }); Au(ts(-2, 10), name, 'Student', 'Progress report 2 submitted'); M('report', guide, { n: 2, what: 'submitted for your review' }, ts(-2, 10)); th.upd = day(-2); return th; }
    th.reps.forEach(r => Object.assign(r, { s: 'done', t: 'Work as planned.', d: addD(r.due, -5) }));
    const fs = step === 8 ? -12 : step === 9 ? -30 : -60; th.finalSub = { d: day(fs) }; up('final', 1, `final-thesis-${fn}.pdf`, ts(fs, 11)); th.hardDue = addD(day(fs), 15); Au(ts(fs, 11), name, 'Student', 'Final thesis submitted online'); M('hard', name, { date: fmt(th.hardDue) }, ts(fs, 11, 5)); th.upd = day(fs);
    if (step === 8) { th.hardDue = day(3); return th; }
    th.hard = { d: day(fs + 12), copies: 3, by: AS }; Au(ts(fs + 12, 12), AS, AD, 'Hard copies received (3)'); M('hardRecv', name, { copies: 3, date: fmt(th.hard.d) }, ts(fs + 12, 12)); th.upd = th.hard.d;
    if (step === 9) return th;
    th.iecDone = { no: `IEC/${yr}/${en.slice(-3)}/C`, d: day(fs + 20) }; Au(ts(fs + 20, 12), AS, AD, 'IEC approval of completion recorded: ' + th.iecDone.no);
    th.cert = { no: `AIIMSR/TC/${A.YR}/${en.slice(-4)}`, d: day(fs + 25), code: 'K7Q2-M9XD' }; Au(ts(fs + 25, 12), AS, AD, 'Completion certificate issued: ' + th.cert.no); M('cert', name, { no: th.cert.no, code: th.cert.code }, ts(fs + 25, 12));
    th.pubs = [{ t: 'Iron deficiency and febrile seizures in children: a hospital-based study', j: 'Journal of Child Health (sample)', y: String(A.YR), doi: '10.0000/sample.014', pub: true }]; th.upd = th.cert.d; return th;
  }

  /* Same seed as the student portal */
  A.seed = () => {
    const m = {
      depts: [{ n: 'General Medicine', c: 'MED', course: 'MD General Medicine' }, { n: 'General Surgery', c: 'SUR', course: 'MS General Surgery' }, { n: 'Paediatrics', c: 'PED', course: 'MD Paediatrics' }, { n: 'Obstetrics and Gynaecology', c: 'OBG', course: 'MS Obstetrics and Gynaecology' }, { n: 'Community Medicine', c: 'CMD', course: 'MD Community Medicine' }, { n: 'Anaesthesiology', c: 'ANS', course: 'MD Anaesthesiology' }],
      guides: [['Dr. Meera Nair', 'General Medicine'], ['Dr. Sameer Khan', 'General Medicine'], ['Dr. Rohan Das', 'General Surgery'], ['Dr. Kavita Joshi', 'Paediatrics'], ['Dr. Leela Menon', 'Obstetrics and Gynaecology'], ['Dr. Arjun Mehta', 'Community Medicine'], ['Dr. Divya Rao', 'Anaesthesiology']].map(([n, dept]) => ({ n, dept })),
      com: { A: ['Dr. Priya Sethi', 'Dr. Vikram Rao', 'Dr. Nisha Kapoor'], B: ['Dr. Farhan Ali', 'Dr. Sunita Iyer', 'Dr. Manoj Pillai'], C: ['Dr. Rekha Bose', 'Dr. Anil Gupta', 'Dr. Tara Singh'] },
      chk: ['Title names the population, exposure and outcome', 'Objectives are clear and measurable', 'Sample size is justified with a reference', 'Methods match the objectives', 'Consent and confidentiality are addressed', 'Timeline and budget are realistic'],
      tpl: TPL.map(t => ({ ...t }))
    };
    const o = { v: 2, u: null, m, cfg: { rev: '4, 6, 7', idle: 15, fin: 15, hard: 15, reps: 4 }, acc: [{ mail: 'student@hospital.example', pw: 'thesis123', role: 'student', name: 'Dr. Ananya Rao', en: 'PG2025-0142', phone: '555 0142' }], dean: [], th: [], audit: [], mail: [], sent: [], f: {} };
    ROWS.forEach(r => o.th.push(mkTh(o, r)));
    o.dean.push({ en: 'PG2026-0201', name: 'Dr. Rahul Verma', dept: 'General Surgery', course: 'MS General Surgery', batch: '2026 to 2029' }, { en: 'PG2026-0207', name: 'Dr. Sneha Patil', dept: 'Paediatrics', course: 'MD Paediatrics', batch: '2026 to 2029' });
    const a = o.th[0], [F, Su, Ma] = m.com.B, Au = (d, who, role, act) => o.audit.push({ d, who, role, act, rec: a.id });
    a.desc = 'Prospective observational study of 120 adults with sepsis admitted through the emergency department. Lactate is measured at admission and at 6 hours. Clearance is compared between 28-day survivors and non-survivors.';
    a.coi = { [F]: { c: false, d: day(-36) }, [Su]: { c: false, d: day(-35) }, [Ma]: { c: true, why: 'Co-author with the guide on a recent paper', d: day(-37) } };
    a.com = [{ r: F, v: 1, sec: 'Methods', t: 'Define sepsis using the Sepsis-3 criteria and say how you will confirm it.', d: ts(-28, 16) }, { r: Su, v: 1, sec: 'Sample size', t: 'Give the reference and assumptions behind the sample size of 120.', d: ts(-27, 11) }, { r: Su, v: 1, sec: 'Title', t: 'Name the outcome and its time point in the title.', d: ts(-27, 11, 5) }, { r: F, v: 2, sec: 'General', t: 'The changes answer my comments.', d: ts(-2, 12) }];
    a.dec = { 1: { [F]: 'revise', [Su]: 'revise' }, 2: { [F]: 'ok' } }; a.chk = { [F]: { v: 2, a: m.chk.map(() => true) } };
    a.docs.protocol.push({ v: 2, n: 'protocol-rao-v2.docx', s: '702 KB', d: ts(-4, 18, 20), by: a.name }); a.docs.ppt.push({ v: 2, n: 'protocol-rao-v2.pptx', s: '2.6 MB', d: ts(-4, 18, 22), by: a.name });
    a.resp = { 2: 'Sepsis is now defined by the Sepsis-3 criteria in Methods. Sample size reference added with its assumptions. Title now names 28-day mortality.' }; a.upd = day(-4);
    Au(ts(-37, 10), Ma, 'Reviewer', 'Conflict of interest declared'); Au(ts(-36, 10), F, 'Reviewer', 'No conflict of interest declared'); Au(ts(-35, 10), Su, 'Reviewer', 'No conflict of interest declared'); Au(ts(-27, 11, 6), 'Academic section', 'Administrator', 'Committee asked for changes on version 1'); Au(ts(-4, 18, 23), a.name, 'Student', 'Protocol version 2 submitted with response to comments'); Au(ts(-2, 12), F, 'Reviewer', 'Decision on version 2: fit for presentation');
    A.mkMail(o, 'comments', a.name, a, { v: 1 }, ts(-27, 12)); A.mkMail(o, 'resubmitted', F, a, { v: 2 }, ts(-4, 18, 23)); A.mkMail(o, 'resubmitted', Su, a, { v: 2 }, ts(-4, 18, 23)); A.mkMail(o, 'welcome', a.name, a, {}, ts(-65, 9));
    A.mkMail(o, 'status', 'Academic section', a, { msg: `${Ma} declared a conflict of interest on ${a.id}: co-author with the guide on a recent paper.` }, ts(-37, 10));
    delete o.th[12].coi[Su];
    const byD = (x, y) => x.d < y.d ? 1 : -1; o.audit.sort(byD); o.mail.sort(byD); o.mail.forEach(x => x.r = x.d < ts(-6) ? 1 : 0); return o;
  };

  /* ---------- Staff side: roles, users and settings ---------- */
  const P = (...ks) => ks.flatMap(k => { const [r, acts] = k.split(':'); return acts.split(',').map(a => r + '.' + a); });
  A.defaultRoles = () => [
    { id: 'sysadmin', name: 'System Administrator', desc: 'Full control of the application, users, roles and settings.', scope: 'all', mfa: true, system: true, perms: [...A.ALL_PERMS] },
    { id: 'research-cell', name: 'Research Cell Administrator', desc: 'Runs the thesis workflow, master data, imports and users.', scope: 'all', mfa: true, system: false, perms: A.ALL_PERMS.filter(p => !['roles.archive', 'settings.administer'].includes(p)) },
    { id: 'rrb-admin', name: 'RRB Administrator', desc: 'Assigns committees, schedules presentations and records outcomes and approvals.', scope: 'all', mfa: true, system: false, perms: P('dashboard:view', 'thesis:view,edit,export', 'committee:view,edit,administer', 'presentation:view,edit,approve', 'approval:view,approve', 'progress:view', 'hardcopy:view,edit', 'certificate:view,approve,export', 'notification:view,create,administer', 'master:view', 'audit:view', 'reports:view,export') },
    { id: 'dean', name: 'Dean Research', desc: 'Institution-wide oversight. Read only, with exports.', scope: 'all', mfa: true, system: false, perms: P('dashboard:view', 'thesis:view,export', 'committee:view,administer', 'presentation:view', 'approval:view', 'progress:view', 'hardcopy:view', 'certificate:view,export', 'notification:view', 'master:view', 'audit:view,export', 'reports:view,export') },
    { id: 'hod', name: 'Head of Department', desc: 'Sees the theses of their own department.', scope: 'department', mfa: false, system: false, perms: P('dashboard:view', 'thesis:view,export', 'committee:view', 'presentation:view', 'approval:view', 'progress:view', 'hardcopy:view', 'certificate:view', 'reports:view,export') },
    { id: 'guide', name: 'Guide / Co-guide', desc: 'Follows assigned students and approves their progress reports.', scope: 'guide', mfa: false, system: false, perms: P('dashboard:view', 'thesis:view', 'committee:view', 'presentation:view', 'approval:view', 'progress:view,verify', 'hardcopy:view', 'certificate:view') },
    { id: 'reviewer', name: 'Committee Reviewer', desc: 'Reviews protocols assigned to their committee.', scope: 'committee', mfa: true, system: false, perms: P('dashboard:view', 'thesis:view', 'committee:view,review') },
    { id: 'iec', name: 'IEC Coordinator', desc: 'Records ethics approvals and completion approvals.', scope: 'all', mfa: true, system: false, perms: P('dashboard:view', 'thesis:view', 'committee:view', 'approval:view,approve', 'hardcopy:view', 'certificate:view') }];

  A.defaultStaff = m => {
    const S = [], add = (name, email, role, dept = '', desig = '', last) => S.push({ id: A.uid('u'), name, email, role, dept, desig, active: true, mfa: true, pw: 'admin123', created: day(-120), last: last ?? ts(-1, 9, 30) });
    add('Mr. Rohit Negi', 'sysadmin@aiims.example', 'sysadmin', '', 'System Administrator, IT cell');
    add('Ms. Kavya Sharma', 'researchcell@aiims.example', 'research-cell', '', 'Section Officer, Research Cell', ts(0, 9, 10));
    add('Dr. Alok Verma', 'rrb@aiims.example', 'rrb-admin', '', 'Member Secretary, RRB');
    add('Prof. Anjali Mehrotra', 'dean.research@aiims.example', 'dean', '', 'Dean Research');
    add('Prof. Rajesh Kumar', 'hod.medicine@aiims.example', 'hod', 'General Medicine', 'Professor and Head, General Medicine');
    add('Dr. Pooja Bhatt', 'iec@aiims.example', 'iec', '', 'Member Secretary, IEC');
    m.guides.forEach(g => add(g.n, A.slug(g.n) + '@aiims.example', 'guide', g.dept, 'Faculty, ' + g.dept, ts(-3, 11)));
    Object.entries(m.com).forEach(([, ms]) => ms.forEach(n => add(n, A.slug(n) + '@aiims.example', 'reviewer', '', 'Committee member', ts(-5, 15))));
    S.find(s => s.name === 'Dr. Meera Nair').email = 'guide@aiims.example';
    S.find(s => s.name === 'Dr. Farhan Ali').email = 'reviewer@aiims.example';
    return S;
  };

  /* Add whatever the staff console needs to a store made by either app */
  A.ensure = S => {
    S.roles ||= A.defaultRoles();
    S.staff ||= A.defaultStaff(S.m);
    S.sent ||= []; S.imports ||= []; S.dean ||= [];
    S.cfg = Object.assign({ rev: '4, 6, 7', idle: 15, fin: 15, hard: 15, reps: 4, hardAlert: 3, auto: false, mfa: true, timeout: 30, pwMin: 8 }, S.cfg);
    S.inst ||= { name: 'All India Institute of Medical Sciences, Rishikesh', short: 'AIIMS Rishikesh', office: 'Research Cell and Academic section', sign1: 'Prof. Anjali Mehrotra, Dean Research', sign2: 'Dr. Alok Verma, Member Secretary, RRB' };
    S.lists ||= { outcomes: ['Approved', 'Approved with revisions', 'Present again'], venues: ['Seminar room 2, Academic block', 'Lecture theatre 1, Medical college', 'Board room, Administrative block'], sections: ['General', 'Title', 'Background', 'Objectives', 'Methods', 'Sample size', 'Ethics', 'References'] };
    const extra = STAFF_TPL.filter(t => !S.m.tpl.some(x => x.k === t.k)); S.m.tpl.push(...extra.map(t => ({ ...t })));
    S.m.guides.forEach(g => { g.email ||= A.slug(g.n) + '@aiims.example'; g.type ||= 'Guide and co-guide'; if (g.active === undefined) g.active = true; });
    S.m.depts.forEach(d => { if (d.hod === undefined) d.hod = d.n === 'General Medicine' ? 'Prof. Rajesh Kumar' : ''; if (d.active === undefined) d.active = true; });
    if (!S.enrv) {
      S.roles.forEach(r => { const add = { sysadmin: ['view', 'create', 'edit', 'export'], 'research-cell': ['view', 'create', 'edit', 'export'], 'rrb-admin': ['view'], dean: ['view', 'export'], hod: ['view'] }[r.id]; if (add) r.perms = [...new Set([...r.perms, ...add.map(a => 'enrol.' + a)])]; });
      const D = n => S.m.depts.find(d => d.n === n);
      [['PG2026-0221', 'Dr. Ishita Rawat', 'General Medicine', 'ishita.rawat@student.example', '98370 10221', 'Welcome@4821', -2], ['PG2026-0222', 'Dr. Kabir Malhotra', 'General Surgery', 'kabir.malhotra@student.example', '98370 10222', 'Welcome@7310', -20]].forEach(([en, name, dept, email, phone, pw, ago]) => {
        if (S.dean.some(d => d.en === en) || !D(dept)) return;
        S.dean.push({ en, name, dept, course: D(dept).course, batch: '2026 to 2029', email, phone, inv: { st: 'sent', pw, d: A.ts(ago, 11), exp: A.day(ago + 14), by: 'Ms. Kavya Sharma', n: 1 } });
        A.mkMail(S, 'invite', name, { id: en, name }, { course: D(dept).course, en, email, pw, exp: A.fmt(A.day(ago + 14)), link: 'student portal' }, A.ts(ago, 11));
      });
      S.mail.sort((x, y) => x.d < y.d ? 1 : -1); S.enrv = 1;
    }
    A.ensure2?.(S);
    S.comInfo ||= { A: { chair: 'Dr. Priya Sethi', focus: 'Clinical and surgical specialities' }, B: { chair: 'Dr. Farhan Ali', focus: 'Medicine and allied' }, C: { chair: 'Dr. Rekha Bose', focus: 'Surgery and community health' } };
    return S;
  };
})(window.A);
