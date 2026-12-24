/* Module 2, Faculty Research (R-MID): master data, roles and sample projects */
(function (A) {
  'use strict';
  const { day, ts, addD } = A;

  A.STAGES2 = ['Project submitted', 'Administrative screening', 'Faculty Research Committee review', 'Revision and resubmission', 'Institutional approval', 'Funding and sanction', 'Ethics and regulatory approval', 'Trial or study registration', 'Recruitment and data collection', 'Data analysis', 'Manuscript, publication and IPR', 'Closure and archiving'];
  A.STAGES2S = ['Submitted', 'Screening', 'Committee review', 'Revision', 'Institutional approval', 'Funding and sanction', 'Ethics approval', 'Registration', 'Recruitment and data', 'Analysis', 'Outputs and IPR', 'Closure'];
  A.FORMS = [
    { k: 'rpsf', n: 'Research Project Submission Form', f: [['design', 'Study design', 'select', 1, ['Randomised controlled trial', 'Cohort study', 'Case-control study', 'Cross-sectional study', 'Diagnostic accuracy study', 'Systematic review', 'Laboratory study', 'Device development', 'Qualitative study']], ['objectives', 'Primary and secondary objectives', 'area', 1], ['methods', 'Methodology', 'area', 1], ['sample', 'Sample size and its justification', 'area', 1], ['setting', 'Study setting and duration', 'text', 1], ['outcomes', 'Expected outcomes and impact', 'area', 1], ['ethicsIssues', 'Ethical issues and how they are handled', 'area', 0]] },
    { k: 'ia', n: 'Investigator Agreement', f: [['roles', 'Roles and responsibilities of each investigator', 'area', 1], ['data', 'Data belong to AIIMS Rishikesh and are shared only with written approval', 'check', 1], ['pubpol', 'Authorship follows ICMJE criteria and the Institute publication policy', 'check', 1], ['sign', 'Signed by (PI, typed name)', 'text', 1], ['date', 'Date', 'date', 1]] },
    { k: 'uf', n: 'Undertaking by Faculty', f: [['nodup', 'This project is not funded twice for the same work', 'check', 1], ['gcp', 'I will follow ICMR National Ethical Guidelines and Good Clinical Practice', 'check', 1], ['coi', 'Conflict of interest declaration', 'area', 1], ['sign', 'Signed by (typed name)', 'text', 1], ['date', 'Date', 'date', 1]] },
    { k: 'upi', n: 'Undertaking for PI', f: [['funds', 'I am responsible for the proper use of project funds', 'check', 1], ['uc', 'I will submit Utilization Certificates and Statements of Expenditure on time', 'check', 1], ['qr', 'I will submit quarterly progress updates to the Research Cell', 'check', 1], ['assets', 'Equipment bought from the grant stays Institute property', 'check', 1], ['sign', 'Signed by (PI, typed name)', 'text', 1], ['date', 'Date', 'date', 1]] },
    { k: 'msp', n: 'MS Permission Performa', f: [['facilities', 'Hospital facilities needed (OPD, wards, laboratories, imaging)', 'area', 1], ['load', 'Expected patient load per month', 'number', 1], ['extra', 'Additional hospital resources or staff', 'area', 0], ['cost', 'Any cost to patients', 'select', 1, ['No cost to patients', 'Covered by the project grant', 'Standard hospital charges']], ['sign', 'Signed by (PI, typed name)', 'text', 1], ['date', 'Date', 'date', 1]] }];

  const TPL2 = [
    ['pSubmitted', 'Project submitted (to Research Cell and HOD)', 'New research project {{id}}', 'Dear {{name}},\n\n{{pi}} has submitted the research project "{{title}}" ({{id}}).\n\nResearch Cell'],
    ['pReturned', 'Project returned at screening', 'Project {{id}} returned for completion', 'Dear {{pi}},\n\nYour project {{id}} was returned at administrative screening: {{msg}}\n\nResearch Cell'],
    ['pAssigned', 'Assigned to the Faculty Review Committee', 'Project {{id}} for your review', 'Dear {{name}},\n\nProject {{id}}, "{{title}}", is ready for your review. Please declare any conflict of interest first.\n\nResearch Cell'],
    ['pDecision', 'Committee decision (to PI)', 'Committee decision on {{id}}: {{what}}', 'Dear {{pi}},\n\nThe Faculty Review Committee has reviewed version {{v}} of {{id}}. Decision: {{what}}.\n\nResearch Cell'],
    ['pStage', 'Stage changed (to PI)', '{{id}} moved to {{stage}}', 'Dear {{pi}},\n\nYour project {{id}} is now at the stage: {{stage}}.\n{{msg}}\n\nResearch Cell'],
    ['qDue', 'Quarterly update due', 'Quarterly update {{q}} due {{when}}', 'Dear {{pi}},\n\nThe quarterly update for {{q}} on project {{id}} is due {{when}}.\n\nResearch Cell'],
    ['qFlow', 'Quarterly update status', 'Quarterly update {{q}} for {{id}}: {{what}}', 'Dear {{name}},\n\nQuarterly update {{q}} for project {{id}}: {{what}}.\n\nResearch Cell'],
    ['ethicsExp', 'Ethics approval expiring', 'Ethics approval for {{id}} {{when}}', 'Dear {{pi}},\n\nThe {{what}} approval {{no}} for project {{id}} expires {{when}}. Apply for renewal.\n\nResearch Cell'],
    ['ucDue', 'UC/SE due', 'Utilization Certificate for {{id}} due {{when}}', 'Dear {{pi}},\n\nThe Utilization Certificate and Statement of Expenditure for {{per}} on project {{id}} are due {{when}}.\n\nResearch Cell'],
    ['msOverdue', 'Milestone overdue', 'Milestone overdue on {{id}}', 'Dear {{pi}},\n\nThe milestone "{{ms}}" on project {{id}} was due {{date}}. Record the reason for delay and the corrective action.\n\nResearch Cell'],
    ['intervene', 'Intervention required (escalation)', 'Intervention required on {{id}}', 'Dear {{name}},\n\nProject {{id}} ({{pi}}) needs intervention: {{msg}}\n\nResearch Cell'],
    ['closure', 'Closure and certificate', 'Project {{id}}: {{what}}', 'Dear {{name}},\n\nProject {{id}}, "{{title}}": {{what}}.\n\nResearch Cell'],
    ['support', 'Support request update', 'Support request {{no}}: {{what}}', 'Dear {{name}},\n\nYour support request {{no}} ({{subj}}) is now {{what}}.\n\nResearch support desk']].map(([k, n, subj, body]) => ({ k, n, subj, body }));

  const P = (...ks) => ks.flatMap(k => { const [r, acts] = k.split(':'); return acts.split(',').map(a => r + '.' + a); });
  const M2 = ['project', 'forms', 'frc', 'milestone', 'quarterly', 'ethics', 'funding', 'outputs', 'rag', 'support', 'closure', 'rmaster', 'migration', 'rreports'];
  const m2all = () => A.ALL_PERMS.filter(p => M2.includes(p.split('.')[0]));
  A.M2PERMS = {
    sysadmin: () => [...m2all(), 'thesis.submit'],
    'research-cell': () => [...m2all(), 'thesis.submit'],
    'rrb-admin': () => P('project:view', 'thesis:submit'),
    dean: () => P('project:view,export,approve', 'forms:view,export', 'frc:view,administer', 'milestone:view', 'quarterly:view', 'ethics:view', 'funding:view,export', 'outputs:view', 'rag:view', 'support:view', 'closure:view', 'rreports:view,export'),
    hod: () => P('project:view,export', 'forms:view', 'frc:view', 'milestone:view', 'quarterly:view,verify', 'ethics:view', 'funding:view', 'outputs:view', 'rag:view', 'support:view', 'closure:view,verify', 'rreports:view,export'),
    guide: () => P('project:view,create,edit,submit', 'forms:view,edit,submit,export', 'frc:view', 'milestone:view,edit', 'quarterly:view,submit', 'ethics:view,edit', 'funding:view,edit', 'outputs:view,edit', 'rag:view', 'support:view,create', 'closure:view,submit'),
    iec: () => P('project:view', 'ethics:view,edit'),
    reviewer: () => []
  };
  A.rolesM2 = () => [
    { id: 'coi', name: 'Co-investigator', desc: 'Works on projects led by another PI. Updates milestones and outputs.', scope: 'guide', mfa: false, system: false, perms: P('project:view', 'forms:view', 'frc:view', 'milestone:view,edit', 'quarterly:view', 'ethics:view', 'funding:view', 'outputs:view,edit', 'rag:view', 'support:view,create', 'closure:view') },
    { id: 'frc', name: 'Faculty Review Committee member', desc: 'Reviews faculty research projects assigned to them.', scope: 'committee', mfa: true, system: false, perms: P('project:view', 'forms:view', 'frc:view,review') },
    { id: 'finance', name: 'Finance and grants officer', desc: 'Records sanctions, instalments, expenditure and UC/SE.', scope: 'all', mfa: true, system: false, perms: P('project:view,export', 'funding:view,edit,approve,export', 'rag:view', 'rreports:view,export') },
    { id: 'rsupport', name: 'Research support staff', desc: 'Handles requests at the research support desk.', scope: 'all', mfa: false, system: false, perms: P('project:view', 'support:view,create,edit,administer') }];

  A.rmDefault = () => ({
    cats: ['Clinical trial', 'Observational study', 'Laboratory and basic science', 'Systematic review', 'Device and innovation', 'Community and public health'],
    agencies: ['AIIMS Rishikesh (intramural)', 'ICMR', 'DBT', 'DST-SERB', 'CSIR', 'WHO', 'Industry (CSR)'],
    heads: ['Manpower', 'Equipment', 'Consumables', 'Travel', 'Contingency', 'Overheads'],
    domains: ['Infectious diseases', 'Maternal and child health', 'Non-communicable diseases', 'Surgery and devices', 'Digital health and AI', 'Public health'],
    mcats: ['Approvals', 'Procurement', 'Recruitment', 'Data collection', 'Analysis', 'Reporting', 'Dissemination'],
    supcats: ['Biostatistics', 'Grant writing', 'Ethics submission', 'Procurement', 'Manuscript editing', 'IT and data management'],
    stages: A.STAGES2.map((n, i) => ({ n, days: [7, 14, 30, 21, 14, 60, 45, 30, 365, 90, 120, 30][i], opt: [3, 5, 6, 7].includes(i) })),
    frc: ['Prof. Vandana Dhingra', 'Prof. Sunil Saini', 'Dr. Ritu Gupta', 'Dr. Ajay Panwar'],
    frcChair: 'Prof. Vandana Dhingra',
    chk: ['The research question is clear and relevant', 'Design and methods answer the objectives', 'Sample size is justified', 'Budget matches the work proposed', 'Timeline is realistic', 'Ethical issues are addressed', 'The team has the needed expertise'],
    rag: { amberDue: 14, redOver: 30, ethicsWarn: 45, qGrace: 15, idle: 90, recruitLag: 20, ucWarn: 30 }
  });

  /* ---------- Quarter helpers ---------- */
  A.qOf = s => { const d = A.loc(s); return { y: d.getFullYear(), q: Math.floor(d.getMonth() / 3) + 1 }; };
  A.qName = ({ y, q }) => `Q${q} ${y}`;
  A.qEnd = ({ y, q }) => A.toIso(new Date(y, q * 3, 0));
  A.qDue = Q => addD(A.qEnd(Q), +(A.S?.rm?.rag?.qGrace ?? 15));
  A.qPrev = ({ y, q }) => q === 1 ? { y: y - 1, q: 4 } : { y, q: q - 1 };
  A.qNext = ({ y, q }) => q === 4 ? { y: y + 1, q: 1 } : { y, q: q + 1 };
  A.qBetween = (from, to) => { const L = []; let Q = A.qOf(from); const end = A.qOf(to); while (Q.y < end.y || (Q.y === end.y && Q.q <= end.q)) { L.push(Q); Q = A.qNext(Q); } return L; };

  /* ---------- Sample projects ---------- */
  const SEEDDUR = [3, 10, 25, 15, 10, 30, 30, 15, 300, 60, 90, 20];
  const SPECS = [
    { seq: 1, yr: 2025, title: 'Genomic markers of antimicrobial resistance in ICU sepsis', dept: 'General Medicine', pi: 'Dr. Meera Nair', cois: ['Dr. Neeraj Kumar', 'Dr. Sameer Khan'], type: 'Extramural', cat: 'Observational study', dom: 'Infectious diseases', ag: 'ICMR', amt: 4850000, eth: 'IEC', reg: 'CTRI', cur: 8, inAgo: 200, tw: 'amber' },
    { seq: 2, yr: 2024, title: 'Low-cost negative pressure wound therapy device', dept: 'General Surgery', pi: 'Dr. Rohan Das', cois: ['Dr. Anil Gupta'], type: 'Intramural', cat: 'Device and innovation', dom: 'Surgery and devices', ag: 'AIIMS Rishikesh (intramural)', amt: 900000, eth: 'IEC', reg: '', cur: 10, inAgo: 70, tw: 'ipr' },
    { seq: 3, yr: 2025, title: 'Rapid point-of-care test for neonatal sepsis', dept: 'Paediatrics', pi: 'Dr. Kavita Joshi', cois: ['Dr. Ritu Gupta'], type: 'Extramural', cat: 'Laboratory and basic science', dom: 'Maternal and child health', ag: 'DBT', amt: 6200000, eth: 'IEC', reg: 'CTRI', cur: 8, inAgo: 320, tw: 'red' },
    { seq: 4, yr: 2026, title: 'Anaemia in pregnancy: a community cohort in Dehradun district', dept: 'Obstetrics and Gynaecology', pi: 'Dr. Leela Menon', cois: ['Dr. Arjun Mehta'], type: 'Intramural', cat: 'Community and public health', dom: 'Maternal and child health', ag: 'AIIMS Rishikesh (intramural)', amt: 750000, eth: 'IEC', reg: 'CTRI', cur: 2, inAgo: 12, tw: 'frc' },
    { seq: 5, yr: 2026, title: 'mHealth support for tobacco cessation in young adults', dept: 'Community Medicine', pi: 'Dr. Arjun Mehta', cois: ['Dr. Tara Singh'], type: 'Extramural', cat: 'Clinical trial', dom: 'Public health', ag: 'WHO', amt: 3500000, eth: 'IEC', reg: 'CTRI', cur: 6, inAgo: 20 },
    { seq: 6, yr: 2026, title: 'Opioid-sparing anaesthesia and recovery after laparoscopic surgery', dept: 'Anaesthesiology', pi: 'Dr. Divya Rao', cois: [], type: 'Intramural', cat: 'Clinical trial', dom: 'Surgery and devices', ag: 'AIIMS Rishikesh (intramural)', amt: 500000, eth: 'IEC', reg: 'CTRI', cur: 1, inAgo: 3 },
    { seq: 7, yr: 2025, title: 'Machine learning triage of diabetic retinopathy images', dept: 'General Medicine', pi: 'Dr. Sameer Khan', cois: ['Dr. Meera Nair'], type: 'Extramural', cat: 'Laboratory and basic science', dom: 'Digital health and AI', ag: 'DST-SERB', amt: 2800000, eth: 'IEC', reg: '', cur: 9, inAgo: 40, tw: 'hod' },
    { seq: 8, yr: 2025, title: 'Hypertension control through community health workers in rural Uttarakhand', dept: 'General Medicine', pi: 'Prof. Rajesh Kumar', cois: ['Dr. Neeraj Kumar'], type: 'Extramural', cat: 'Community and public health', dom: 'Non-communicable diseases', ag: 'ICMR', amt: 5600000, eth: 'IEC', reg: 'CTRI', cur: 8, inAgo: 260, tw: 'rc' },
    { seq: 9, yr: 2025, title: 'Procalcitonin-guided antibiotic therapy: a systematic review', dept: 'General Medicine', pi: 'Dr. Meera Nair', cois: ['Dr. Neeraj Kumar'], type: 'Intramural', cat: 'Systematic review', dom: 'Infectious diseases', ag: 'AIIMS Rishikesh (intramural)', amt: 150000, eth: '', reg: 'PROSPERO', cur: 11, inAgo: 6, tw: 'closure' },
    { seq: 10, yr: 2024, title: 'Weekly iron supplementation in school-going adolescents', dept: 'Paediatrics', pi: 'Dr. Kavita Joshi', cois: ['Dr. Lata Mishra'], type: 'Extramural', cat: 'Clinical trial', dom: 'Maternal and child health', ag: 'ICMR', amt: 3900000, eth: 'IEC', reg: 'CTRI', cur: 12, inAgo: 40, tw: 'closed' },
    { seq: 11, yr: 2026, title: 'Biofilm formation on surgical meshes', dept: 'General Surgery', pi: 'Dr. Rohan Das', cois: [], type: 'Intramural', cat: 'Laboratory and basic science', dom: 'Surgery and devices', ag: 'AIIMS Rishikesh (intramural)', amt: 400000, eth: '', reg: '', cur: 0, inAgo: 2, tw: 'draft' },
    { seq: 12, yr: 2026, title: 'Low-dose aspirin for prevention of pre-eclampsia in high-risk women', dept: 'Obstetrics and Gynaecology', pi: 'Dr. Leela Menon', cois: ['Dr. Kavita Joshi'], type: 'Extramural', cat: 'Clinical trial', dom: 'Maternal and child health', ag: 'DBT', amt: 4100000, eth: 'IEC', reg: 'CTRI', cur: 3, inAgo: 9, tw: 'revise' },
    { seq: 13, yr: 2026, title: 'Air pollution and childhood asthma admissions', dept: 'Community Medicine', pi: 'Dr. Arjun Mehta', cois: ['Dr. Kavita Joshi'], type: 'Extramural', cat: 'Observational study', dom: 'Public health', ag: 'CSIR', amt: 2200000, eth: 'IEC', reg: '', cur: 5, inAgo: 25 },
    { seq: 14, yr: 2026, title: 'Regional nerve blocks and chronic post-surgical pain', dept: 'Anaesthesiology', pi: 'Dr. Divya Rao', cois: ['Dr. Rohan Das'], type: 'Intramural', cat: 'Observational study', dom: 'Surgery and devices', ag: 'AIIMS Rishikesh (intramural)', amt: 600000, eth: 'IEC', reg: '', cur: 4, inAgo: 5 }];

  A.blankProject = (o) => ({
    id: '', key: '', yr: A.YR, seq: 0, title: '', summary: '', dept: '', pi: '', cois: [], type: 'Intramural', cat: '', dom: '', ag: '', amt: 0, months: 24, start: '', end: '', eth: '', reg: '',
    sub: 'draft', cur: 0, closed: false, archived: false, stages: A.STAGES2.map(() => ({ s: 'pending' })), forms: {}, docs: [], rev: null, appr: null,
    fund: { applied: 0, sanctioned: 0, sNo: '', sD: '', heads: {}, inst: [], exp: [], uc: [] }, ethics: [], regn: null, recruit: { target: 0, done: 0 }, dataPct: 0,
    ms: [], qs: [], pubs: [], ipr: [], acts: [], closure: null, created: day(0), upd: day(0), ...o
  });
  A.pidOf = (yr, seq) => `AIIMS-R/RES/${yr}/${String(seq).padStart(4, '0')}`;

  function mkP(o, sp) {
    const p = A.blankProject({ yr: sp.yr, seq: sp.seq, id: A.pidOf(sp.yr, sp.seq), key: `${sp.yr}-${String(sp.seq).padStart(4, '0')}`, title: sp.title, dept: sp.dept, pi: sp.pi, cois: sp.cois.map(n => ({ n, dept: (o.m.guides.find(g => g.n === n) || {}).dept || sp.dept, role: 'Co-investigator' })), type: sp.type, cat: sp.cat, dom: sp.dom, ag: sp.ag, amt: sp.amt, eth: sp.eth, reg: sp.reg });
    p.summary = `${sp.title}. A ${sp.cat.toLowerCase()} at AIIMS Rishikesh led by ${sp.pi}, funded by ${sp.ag}.`;
    p.months = sp.cat === 'Systematic review' ? 12 : 36;
    // stage dates, walking back from the current stage
    const st = p.stages, cur = Math.min(sp.cur, 11);
    let t = sp.inAgo;
    const dates = []; dates[cur] = t;
    for (let i = cur - 1; i >= 0; i--) { t += SEEDDUR[i]; dates[i] = t; }
    p.created = day(-dates[0] - 2); p.start = '';
    const na = i => (i === 5 && false) || (i === 6 && !sp.eth) || (i === 7 && !sp.reg) || (i === 3 && !['revise'].includes(sp.tw) && sp.seq % 3 !== 0);
    const RC = 'Ms. Kavya Sharma', Au = (d, who, role, act) => o.audit.push({ d, who, role, act, rec: p.id });
    const M = (k, to, x, d) => A.mkMail(o, k, to, { id: p.id, name: sp.pi, title: sp.title }, { pi: sp.pi, ...x }, d);
    for (let i = 0; i <= Math.min(sp.cur, 11); i++) {
      const inD = day(-dates[i]), outD = i < cur ? day(-dates[i + 1]) : i < sp.cur ? day(-sp.inAgo + 10) : '';
      if (i < sp.cur && na(i)) { st[i] = { s: 'na', in: inD, out: inD, by: RC, dec: 'Not applicable', note: i === 3 ? 'Approved without revision' : 'Not applicable to this project' }; continue; }
      st[i] = i < sp.cur ? { s: 'done', in: inD, out: outD, by: [sp.pi, RC, 'Faculty Review Committee', sp.pi, 'Dean Research', 'Mr. Anil Rawat', 'Institutional Ethics Committee', sp.pi, sp.pi, sp.pi, sp.pi, RC][i], dec: ['Submitted', 'Complete', 'Recommended', 'Resubmitted', 'Approved', 'Sanctioned', 'Approved', 'Registered', 'Completed', 'Completed', 'Completed', 'Closed'][i] } : { s: 'current', in: inD };
    }
    if (sp.cur >= 12) st[11] = { s: 'done', in: day(-dates[11]), out: day(-sp.inAgo + 10), by: RC, dec: 'Closed' };
    p.cur = Math.min(sp.cur, 11); p.closed = sp.cur >= 12;
    // forms, documents
    const fd = day(-dates[0]);
    A.FORMS.forEach((F, fi) => { const done = sp.tw !== 'draft' || fi < 3; p.forms[F.k] = { s: done ? 'complete' : 'draft', d: done ? fd : '', v: Object.fromEntries(F.f.map(([k, , t, , opts]) => [k, t === 'check' ? true : t === 'date' ? fd : t === 'select' ? opts[fi === 0 && sp.cat === 'Clinical trial' ? 0 : fi === 0 && sp.cat === 'Systematic review' ? 5 : 1] || opts[0] : t === 'number' ? 40 : k === 'sign' ? sp.pi : sp.title + ': ' + F.n.toLowerCase() + ' details.'])) }; });
    const fn = sp.pi.split(' ').pop().toLowerCase();
    p.docs.push({ k: 'protocol', v: 1, n: `project-protocol-${fn}-v1.pdf`, s: '1.2 MB', d: ts(-dates[0], 11), by: sp.pi }, { k: 'budget', v: 1, n: `budget-${fn}.xlsx`, s: '48 KB', d: ts(-dates[0], 11, 5), by: sp.pi });
    if (sp.tw === 'draft') { p.sub = 'draft'; p.upd = day(-sp.inAgo); Au(ts(-sp.inAgo, 10), sp.pi, 'Faculty', 'Project registered as a draft'); return p; }
    p.sub = 'submitted'; Au(ts(-dates[0], 11, 6), sp.pi, 'Faculty', 'Project submitted with five forms'); M('pSubmitted', 'Research Cell', { name: 'Research Cell' }, ts(-dates[0], 11, 6));
    if (sp.cur >= 2) Au(ts(-dates[1] + 8, 12), RC, 'Research Cell Administrator', 'Administrative screening complete');
    // committee review
    if (sp.cur >= 2) {
      const m = o.rm.frc.slice(0, 3), v1 = ts(-dates[2] + 1, 12);
      p.rev = { m, pres: false, coi: Object.fromEntries(m.map(r => [r, { c: false, d: day(-dates[2] + 1) }])), chk: {}, com: [], dec: { 1: {} }, rounds: [{ v: 1, d: day(-dates[2]) }] };
      Au(v1, RC, 'Research Cell Administrator', 'Assigned to the Faculty Review Committee'); m.forEach(r => M('pAssigned', r, { name: r }, v1));
      if (sp.tw === 'frc') { p.rev.dec[1] = { [m[0]]: 'approve' }; p.rev.chk[m[0]] = { v: 1, a: o.rm.chk.map(() => true) }; p.rev.com.push({ r: m[0], v: 1, sec: 'Methods', t: 'Clear plan. Add the haemoglobin cut-offs you will use.', d: ts(-4, 15) }); }
      else if (sp.cur >= 3) {
        const rev = !na(3) && sp.cur >= 3;
        p.rev.com.push({ r: m[0], v: 1, sec: 'Budget', t: 'Justify the equipment line in the budget.', d: ts(-dates[2] + 12, 15) }, { r: m[1], v: 1, sec: 'Methods', t: rev ? 'Define the primary outcome and its time point.' : 'Well designed.', d: ts(-dates[2] + 14, 11) });
        p.rev.dec[1] = Object.fromEntries(m.map((r, i) => [r, rev && i === 1 ? 'revise' : 'approve']));
        m.forEach(r => p.rev.chk[r] = { v: 1, a: o.rm.chk.map((_, i) => !(rev && i === 1)) });
        if (rev && sp.cur > 3) { p.docs.push({ k: 'protocol', v: 2, n: `project-protocol-${fn}-v2.pdf`, s: '1.3 MB', d: ts(-dates[3] + 6, 10), by: sp.pi }); p.rev.resp = { 2: 'Primary outcome now defined with its time point. Equipment justified.' }; p.rev.dec[2] = Object.fromEntries(m.map(r => [r, 'approve'])); p.rev.rounds.push({ v: 2, d: day(-dates[3] + 6) }); }
        Au(ts(-dates[2] + 15, 12), RC, 'Research Cell Administrator', rev ? 'Committee asked for revisions on version 1' : 'Committee recommended the project');
      }
    }
    if (sp.cur >= 5) { p.appr = { no: `AIIMS/RC/IA/${sp.yr}/${String(sp.seq * 7).padStart(3, '0')}`, d: day(-dates[5]), by: 'Prof. Anjali Mehrotra' }; Au(ts(-dates[5], 12), 'Prof. Anjali Mehrotra', 'Dean Research', 'Institutional approval recorded: ' + p.appr.no); p.start = day(-dates[5] + 5); p.end = addD(p.start, p.months * 30); }
    if (sp.cur >= 6) {
      const sd = day(-dates[6]), f = p.fund, H = o.rm.heads, w = [0.42, 0.18, 0.22, 0.05, 0.05, 0.08];
      Object.assign(f, { applied: Math.round(sp.amt * 1.12), sanctioned: sp.amt, sNo: `${sp.ag.split(' ')[0]}/${sp.yr}/${1000 + sp.seq * 13}`, sD: sd, heads: Object.fromEntries(H.map((h, i) => [h, Math.round(sp.amt * w[i])])) });
      f.inst = [0.4, 0.35, 0.25].map((x, i) => ({ n: i + 1, amt: Math.round(sp.amt * x), due: addD(sd, i * 365), rel: '' }));
      f.inst[0].rel = addD(sd, 20);
      const age = dates[6];
      if (age > 400) f.inst[1].rel = addD(f.inst[1].due, 25);
      if (sp.tw === 'closed') f.inst.forEach(x => x.rel = x.rel || addD(x.due, 30));
      const rel = f.inst.filter(x => x.rel).reduce((s, x) => s + x.amt, 0), frac = sp.tw === 'closed' ? 0.97 : Math.min(0.85, age / 900 + 0.2);
      let left = Math.round(rel * frac), k = 0; const step = Math.max(1, Math.round(age / 8));
      while (left > 0 && k < 8) { const h = H[k % 4], a = Math.min(left, Math.round(rel * frac / 6)); f.exp.push({ head: h, amt: a, d: day(-age + 30 + k * step), note: `${h} expenditure, batch ${k + 1}`, kind: 'spent' }); left -= a; k++; }
      if (sp.tw !== 'closed') f.exp.push({ head: 'Equipment', amt: Math.round(sp.amt * 0.05), d: day(-10), note: 'Purchase order raised', kind: 'committed' });
      f.uc = [1, 2, 3].map(n => ({ per: `Year ${n}`, due: addD(sd, 365 * n + 30), sub: '', ok: false })).filter(u => u.due < addD(day(0), 400));
      f.uc.forEach(u => { if (u.due < day(0) && sp.tw !== 'red') { u.sub = addD(u.due, -8); u.ok = true; } });
      if (sp.tw === 'red') { f.uc[0].due = day(-12); f.uc[0].sub = ''; }
      Au(ts(-dates[6], 12), 'Mr. Anil Rawat', 'Finance and grants officer', 'Sanction recorded: ' + f.sNo);
    }
    if (sp.cur >= 7 && sp.eth) { const d = day(-dates[7]); p.ethics.push({ type: sp.eth, kind: 'Approval', no: `AIIMS/IEC/${sp.yr}/${300 + sp.seq}`, d, exp: addD(d, 365) }); if (sp.tw === 'red') p.ethics[0].exp = day(-5); if (sp.tw === 'amber') p.ethics[0].exp = day(30); if (A.loc(p.ethics[0].exp) < A.loc(day(0)) && sp.tw !== 'red') { p.ethics.push({ type: sp.eth, kind: 'Renewal', no: p.ethics[0].no + '/R1', d: addD(p.ethics[0].exp, -10), exp: addD(p.ethics[0].exp, 365) }); } }
    if (sp.cur >= 8 && sp.reg) p.regn = { type: sp.reg, no: sp.reg === 'CTRI' ? `CTRI/${sp.yr}/0${sp.seq}/0${51200 + sp.seq * 7}` : `CRD42${sp.yr}${600000 + sp.seq * 11}`, d: day(-dates[8]), status: 'Registered' };
    // conduct: milestones, recruitment, quarterly updates
    if (sp.cur >= 8) {
      const c = day(-dates[8]);
      const ML = sp.cat === 'Systematic review' ? [['Protocol registered on PROSPERO', 'Approvals', 0], ['Search completed', 'Data collection', 30], ['Screening and extraction complete', 'Data collection', 90], ['Meta-analysis complete', 'Analysis', 150], ['Manuscript submitted', 'Dissemination', 210]]
        : [['Equipment and consumables procured', 'Procurement', 60], ['First participant enrolled', 'Recruitment', 45], ['50% of target recruited', 'Recruitment', 180], ['Recruitment complete', 'Recruitment', 330], ['Interim analysis', 'Analysis', 240], ['Final report to the funder', 'Reporting', 450]];
      p.ms = ML.map(([t, cat, off], i) => { const due = addD(c, off); const past = A.loc(due) < A.loc(day(0)); return { id: 'm' + i, t, cat, due, done: past || sp.cur > 8 ? addD(due, (i % 3) * 4 - 3) : '', pct: past || sp.cur > 8 ? 100 : 0, reason: '', action: '', ver: past || sp.cur > 8, hist: [] }; });
      p.ms.forEach(m => { if (m.done && A.loc(m.done) > A.loc(day(0))) m.done = day(-1); });
      if (sp.tw === 'amber') { const m = p.ms.find(x => x.t.startsWith('50%')); Object.assign(m, { due: day(-10), done: '', pct: 70, ver: false, reason: 'Slower referrals from district hospitals during the monsoon.', action: 'Added a second recruitment site at the emergency department.', hist: [{ d: ts(-3, 12), by: sp.pi, txt: 'Delay reason and corrective action recorded' }] }); }
      if (sp.tw === 'red') { const m = p.ms.find(x => x.t.startsWith('50%')) || p.ms[1]; Object.assign(m, { due: day(-48), done: '', pct: 35, ver: false, reason: '', action: '' }); }
      const target = sp.cat === 'Systematic review' ? 0 : 200 + sp.seq * 10;
      const expected = Math.min(1, Math.max(0, A.since(c) / 330));
      p.recruit = { target, done: target ? Math.round(target * (sp.cur > 8 ? 1 : sp.tw === 'red' ? expected * 0.45 : sp.tw === 'rc' ? expected * 0.7 : expected * 0.95)) : 0 };
      p.dataPct = sp.cur > 8 ? 100 : Math.round(expected * 85);
      const appr = p.appr.d, lastQ = A.qPrev(A.qOf(day(0)));
      const qs = A.qBetween(addD(appr, 30), A.qEnd(lastQ)).filter(Q => A.qEnd(Q) <= day(0));
      p.qs = qs.map(Q => ({ q: A.qName(Q), qq: Q, d: addD(A.qEnd(Q), 8), by: sp.pi, stage: A.STAGES2[8], ms: 'Milestones on track.', recruit: p.recruit.done, dataPct: p.dataPct, analysis: 'Not started', util: 'As planned', reg: 'Valid', outputs: 'None this quarter', barriers: 'None', support: 'None', piRag: 'green', s: 'done', hod: { by: 'Prof. Rajesh Kumar', d: addD(A.qEnd(Q), 11), note: 'Verified' }, rc: { by: RC, d: addD(A.qEnd(Q), 14), note: 'Validated', status: 'green' } }));
      if (sp.tw === 'closed' || sp.tw === 'closure') p.qs = p.qs.slice(0, 6);
      const last = p.qs.at(-1);
      if (last && sp.tw === 'hod') Object.assign(last, { s: 'hod', hod: null, rc: null, piRag: 'green', barriers: 'GPU server time is limited.', support: 'Access to the institute computing cluster.' });
      if (last && sp.tw === 'rc') Object.assign(last, { s: 'rc', rc: null, piRag: 'green', barriers: 'Health workers diverted to a vaccination drive for six weeks.', support: 'None' });
      if (last && sp.tw === 'red') p.qs.pop();
      if (last && sp.tw === 'amber') Object.assign(last, { piRag: 'amber', barriers: 'Referral delays in the monsoon.', rc: { by: RC, d: last.rc.d, note: 'Validated. Follow up on recruitment.', status: 'amber' } });
    }
    if (sp.cur >= 10 || sp.tw === 'closed') {
      p.pubs.push({ t: sp.title + ': results', j: sp.cat === 'Device and innovation' ? 'Indian Journal of Surgery (sample)' : 'Indian Journal of Medical Research (sample)', status: sp.cur >= 11 ? 'Published' : 'Under review', doi: sp.cur >= 11 ? `10.0000/sample.${sp.seq}${sp.yr}` : '', y: String(A.YR), idx: 'PubMed, Scopus', ver: sp.cur >= 11 });
    }
    if (sp.tw === 'ipr') p.ipr.push({ t: 'Portable negative pressure wound therapy unit', type: 'Patent', status: 'Filed', no: '202611012345', d: day(-30), ver: false }, { t: 'Wound dressing seal design', type: 'Design', status: 'Registered', no: 'D-389211', d: day(-200), ver: true });
    if (sp.tw === 'closure') p.closure = { s: 'requested', d: day(-2), summary: 'All objectives met. Review published. Unspent balance nil.', hod: null, rc: null };
    if (sp.tw === 'closed') { p.closure = { s: 'closed', d: day(-55), summary: 'Trial completed. Results published. Final UC submitted.', hod: { by: 'Prof. Rajesh Kumar', d: day(-50) }, rc: { by: RC, d: day(-45) } }; p.cert = { no: `AIIMSR/RC/PC/${A.YR}/0010`, d: day(-45), code: 'R4PX-7KQM' }; p.closed = true; p.cur = 11; Au(ts(-45, 12), RC, 'Research Cell Administrator', 'Project closed, completion certificate issued: ' + p.cert.no); }
    if (sp.tw === 'revise') { p.sub = 'revision'; M('pDecision', sp.pi, { v: 1, what: 'revise and resubmit' }, ts(-9, 12)); }
    if (sp.tw === 'red') p.acts.push({ id: 'a1', issue: 'Ethics approval expired; recruitment must pause', owner: 'Dr. Kavita Joshi', reason: 'Renewal application not submitted', action: 'Submit IEC renewal and pause enrolment until approved', due: day(5), esc: true, closed: '', note: '', by: RC, d: day(-4), prio: 'red' });
    p.upd = day(-Math.min(sp.inAgo, sp.tw === 'red' ? 95 : 20));
    return p;
  }

  A.seedM2 = (o) => {
    o.rm = A.rmDefault();
    o.m.tpl.push(...TPL2.filter(t => !o.m.tpl.some(x => x.k === t.k)).map(t => ({ ...t })));
    o.rp = SPECS.map(sp => mkP(o, sp));
    o.sup = [
      { no: 'SR-0041', p: '2025-0001', cat: 'Biostatistics', subj: 'Help with the interim analysis plan', by: 'Dr. Meera Nair', d: day(-6), prio: 'Medium', to: 'Ms. Shalini Thapa', s: 'In progress', due: day(4), close: '', notes: [{ d: ts(-5, 11), by: 'Ms. Shalini Thapa', t: 'Statistician assigned. Meeting set for next week.' }] },
      { no: 'SR-0042', p: '2025-0003', cat: 'Ethics submission', subj: 'Urgent IEC renewal paperwork', by: 'Dr. Kavita Joshi', d: day(-3), prio: 'High', to: '', s: 'Open', due: day(2), close: '', notes: [] },
      { no: 'SR-0043', p: '2026-0012', cat: 'Grant writing', subj: 'Review of the revised budget justification', by: 'Dr. Leela Menon', d: day(-8), prio: 'Low', to: 'Ms. Shalini Thapa', s: 'Resolved', due: day(-1), close: day(-2), notes: [{ d: ts(-2, 16), by: 'Ms. Shalini Thapa', t: 'Comments sent by email.' }] },
      { no: 'SR-0044', p: '2025-0007', cat: 'IT and data management', subj: 'Access to the computing cluster', by: 'Dr. Sameer Khan', d: day(-15), prio: 'Medium', to: 'Ms. Shalini Thapa', s: 'Open', due: day(-3), close: '', notes: [] }];
    o.mig ||= [];
  };

  /* Bring any store, old or new, up to the Module 2 version */
  A.ensure2 = S => {
    S.rm?.stages?.forEach((x, i) => { if (x.n !== A.STAGES2[i]) { A.STAGES2[i] = x.n; A.STAGES2S[i] = x.n; } });
    if (S.m2v === 1) return S;
    A.seedM2(S);
    const add = (n, email, role, dept, desig) => { if (!S.staff.some(s => s.email === email || s.name === n)) S.staff.push({ id: A.uid('u'), name: n, email, role, dept, desig, active: true, mfa: true, pw: 'admin123', created: day(-90), last: ts(-2, 10) }); };
    A.rolesM2().forEach(r => { if (!S.roles.some(x => x.id === r.id)) S.roles.push(r); });
    S.roles.forEach(r => { const f = A.M2PERMS[r.id]; if (f) r.perms = [...new Set([...r.perms, ...f()])]; if (r.id === 'guide' && r.name === 'Guide / Co-guide') { r.name = 'Faculty (guide and PI)'; r.desc = 'Faculty who guide students and lead research projects.'; } if (r.id === 'dean') r.name = 'Dean Research / Director'; });
    add('Dr. Neeraj Kumar', 'coi@aiims.example', 'coi', 'General Medicine', 'Associate Professor, General Medicine');
    S.rm.frc.forEach((n, i) => add(n, i ? A.slug(n) + '@aiims.example' : 'frc@aiims.example', 'frc', '', 'Member, Faculty Review Committee'));
    add('Mr. Anil Rawat', 'finance@aiims.example', 'finance', '', 'Accounts Officer, Research grants');
    add('Ms. Shalini Thapa', 'support@aiims.example', 'rsupport', '', 'Research support desk');
    ['Dr. Lata Mishra'].forEach(n => { if (!S.m.guides.some(g => g.n === n)) S.m.guides.push({ n, dept: 'Paediatrics', email: A.slug(n) + '@aiims.example', type: 'Co-guide only', active: true }); });
    const byD = (x, y) => x.d < y.d ? 1 : -1; S.audit.sort(byD); S.mail.sort(byD);
    S.m2v = 1; return S;
  };
})(window.A);
