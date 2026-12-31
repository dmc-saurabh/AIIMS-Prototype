/* Module 2, Faculty Research (R-MID): master data, roles and sample projects.
   A project carries three separate statuses:
   workflow status (A.WF, set by the platform), research stage (A.STAGES2, R-MID) and RAG (set by the Research Cell). */
(function (A) {
  'use strict';
  const { day, ts, addD } = A;

  A.WF = ['Initiated', 'Under Review', 'Presentation', 'Approved', 'Ongoing', 'Completed'];
  A.STAGES2 = ['Idea', 'Synopsis / Protocol', 'Ethics', 'Funding', 'Registration', 'Recruitment / Data collection', 'Analysis', 'Manuscript', 'Publication', 'Translation / IPR', 'Completed', 'Closed'];
  A.PHASES = [['Proposal', [0, 1], 'Five forms and committee review'], ['Approvals and funding', [2, 3, 4], 'IEC / IAEC, grant, CTRI / PROSPERO'], ['Execution', [5, 6], 'Recruitment against target, data collection'], ['Dissemination', [7, 8, 9], 'Journals, DOI, patents, transfer'], ['Closure', [10, 11], 'Certificate issued, record archived']];
  A.FORMS = [
    { k: 'rpsf', n: 'Research Project Submission Form', f: [['design', 'Study design', 'select', 1, ['Randomised controlled trial', 'Cohort study', 'Case-control study', 'Cross-sectional study', 'Diagnostic accuracy study', 'Systematic review', 'Laboratory study', 'Device development', 'Qualitative study']], ['objectives', 'Primary and secondary objectives', 'area', 1], ['methods', 'Methodology', 'area', 1], ['sample', 'Sample size and its justification', 'area', 1], ['setting', 'Study setting and duration', 'text', 1], ['outcomes', 'Expected outcomes and impact', 'area', 1], ['ethicsIssues', 'Ethical issues and how they are handled', 'area', 0]] },
    { k: 'ia', n: 'Investigator Agreement', f: [['roles', 'Roles and responsibilities of each investigator', 'area', 1], ['data', 'Data belong to AIIMS Rishikesh and are shared only with written approval', 'check', 1], ['pubpol', 'Authorship follows ICMJE criteria and the Institute publication policy', 'check', 1], ['sign', 'Signed by (PI, typed name)', 'text', 1], ['date', 'Date', 'date', 1]] },
    { k: 'uf', n: 'Undertaking by Faculty', f: [['nodup', 'This project is not funded twice for the same work', 'check', 1], ['gcp', 'I will follow ICMR National Ethical Guidelines and Good Clinical Practice', 'check', 1], ['coi', 'Conflict of interest declaration', 'area', 1], ['sign', 'Signed by (typed name)', 'text', 1], ['date', 'Date', 'date', 1]] },
    { k: 'upi', n: 'Undertaking for PI', f: [['funds', 'I am responsible for the proper use of project funds', 'check', 1], ['uc', 'I will submit Utilization Certificates and Statements of Expenditure on time', 'check', 1], ['qr', 'I will submit quarterly progress updates to the Research Cell', 'check', 1], ['assets', 'Equipment bought from the grant stays Institute property', 'check', 1], ['sign', 'Signed by (PI, typed name)', 'text', 1], ['date', 'Date', 'date', 1]] },
    { k: 'msp', n: 'MS Permission Performa', f: [['facilities', 'Hospital facilities needed (OPD, wards, laboratories, imaging)', 'area', 1], ['load', 'Expected patient load per month', 'number', 1], ['extra', 'Additional hospital resources or staff', 'area', 0], ['cost', 'Any cost to patients', 'select', 1, ['No cost to patients', 'Covered by the project grant', 'Standard hospital charges']], ['sign', 'Signed by (PI, typed name)', 'text', 1], ['date', 'Date', 'date', 1]] }];

  const TPL2 = [
    ['pRemRev', 'Project review reminder (to committee member)', 'Reminder: project {{id}} has waited {{days}} days', 'Dear {{name}},\n\nResearch project {{id}}, "{{title}}", version {{v}}, has waited {{days}} days for your review.\n\nResearch Cell'],
    ['pRemPi', 'Revision reminder (to PI)', 'Reminder: revision pending on {{id}}', 'Dear {{pi}},\n\nThe committee asked for changes on project {{id}} {{days}} days ago. Please upload the revised version with your response.\n\nResearch Cell'],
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
  const isM2 = p => M2.includes(p.split('.')[0]);
  const viewAll = 'project:view,export|forms:view|frc:view|milestone:view|quarterly:view|ethics:view|funding:view|outputs:view|rag:view|closure:view|rreports:view,export'.split('|');
  A.M2PERMS = {
    sysadmin: () => A.ALL_PERMS.filter(isM2),
    'research-cell': () => A.ALL_PERMS.filter(isM2),
    'rrb-admin': () => P('project:view'),
    dean: () => P(...viewAll, 'frc:administer', 'funding:export', 'support:view'),
    hod: () => P(...viewAll, 'quarterly:verify', 'closure:verify'),
    guide: () => P('project:view,create,edit,submit', 'forms:view,edit,submit,export', 'frc:view', 'milestone:view,edit', 'quarterly:view,submit', 'ethics:view,edit', 'funding:view,edit', 'outputs:view,edit', 'rag:view', 'support:view,create', 'closure:view,submit'),
    iec: () => P('project:view', 'ethics:view,edit'),
    coi: () => P('project:view', 'forms:view,edit', 'frc:view', 'milestone:view,edit', 'quarterly:view,submit', 'ethics:view', 'funding:view', 'outputs:view,edit', 'rag:view', 'support:view,create', 'closure:view'),
    frc: () => P('project:view', 'forms:view', 'frc:view,review'),
    finance: () => P('project:view,export', 'funding:view,edit,approve,export', 'rag:view', 'rreports:view,export'),
    rsupport: () => P('project:view', 'support:view,edit')
  };
  A.rolesM2 = () => [
    { id: 'coi', name: 'Co-investigator', desc: 'Views the project and completes own forms. Adds updates only when the PI delegates.', scope: 'guide', mfa: false },
    { id: 'frc', name: 'Faculty Review Committee member', desc: 'Reviews assigned projects, comments, fills the checklist and decides on a presentation.', scope: 'committee', mfa: true },
    { id: 'finance', name: 'Finance and grants officer', desc: 'Optional role. Records sanctions, instalments and UC/SE for the Research Cell.', scope: 'all', mfa: true },
    { id: 'rsupport', name: 'Research support staff', desc: 'Works on support requests assigned to them.', scope: 'support', mfa: false }].map(r => ({ ...r, system: false, perms: A.M2PERMS[r.id]() }));

  A.rmDefault = () => ({
    cats: ['Clinical trial', 'Observational study', 'Laboratory and basic science', 'Systematic review', 'Device and innovation', 'Community and public health'],
    agencies: ['AIIMS Rishikesh (intramural)', 'ICMR', 'DBT', 'DST', 'DHR', 'SERB / ANRF', 'CSIR', 'WHO', 'Industry'],
    heads: ['Manpower', 'Equipment', 'Consumables', 'Travel', 'Contingency', 'Overheads'],
    domains: ['Infectious diseases', 'Maternal and child health', 'Non-communicable diseases', 'Surgery and devices', 'Digital health and AI', 'Public health'],
    mcats: ['Approvals', 'Procurement', 'Recruitment', 'Data collection', 'Analysis', 'Reporting', 'Dissemination'],
    supcats: ['Biostatistics', 'Study design', 'Grant writing', 'Ethics', 'Data management', 'Procurement', 'Manuscript editing'],
    stages: A.STAGES2.map((n, i) => ({ n, days: [14, 60, 45, 60, 30, 365, 90, 60, 120, 90, 30, 30][i], opt: [2, 3, 4, 7, 8, 9].includes(i) })),
    frc: ['Prof. Vandana Dhingra', 'Prof. Sunil Saini', 'Dr. Ritu Gupta', 'Dr. Ajay Panwar'],
    frcChair: 'Prof. Vandana Dhingra',
    chk: ['Objectives clearly stated', 'Design and methods answer the objectives', 'Sample size justified', 'Budget matches the work proposed', 'Timeline is realistic', 'Ethics plan attached', 'The team has the needed expertise'],
    rag: { idle: 60, msDue: 30, ethicsWarn: 45, ucWarn: 30, headWarn: 80, recruitLag: 20, qGrace: 15, revDays: 7, revIdle: 15, hod: 1 }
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
  const IN = 'AIIMS Rishikesh (intramural)';
  const DUR = [3, 60, 30, 30, 15, 300, 60, 60, 90, 40];
  const SPECS = [
    { seq: 1, yr: 2025, title: 'Genomic markers of antimicrobial resistance in ICU sepsis', dept: 'General Medicine', pi: 'Dr. Meera Nair', cois: ['Dr. Neeraj Kumar', 'Dr. Sameer Khan'], cat: 'Observational study', dom: 'Infectious diseases', ag: 'ICMR', amt: 4850000, eth: 'IEC', reg: 'CTRI', cur: 5, inAgo: 245, tw: 'amber' },
    { seq: 2, yr: 2024, title: 'Low-cost negative pressure wound therapy device', dept: 'General Surgery', pi: 'Dr. Rohan Das', cois: ['Dr. Anil Gupta'], cat: 'Device and innovation', dom: 'Surgery and devices', ag: IN, amt: 900000, eth: 'IEC', reg: '', cur: 9, inAgo: 100, tw: 'ipr' },
    { seq: 3, yr: 2025, title: 'Rapid point-of-care test for neonatal sepsis', dept: 'Paediatrics', pi: 'Dr. Kavita Joshi', cois: ['Dr. Ritu Gupta'], cat: 'Laboratory and basic science', dom: 'Maternal and child health', ag: 'DBT', amt: 6200000, eth: 'IEC', reg: 'CTRI', cur: 5, inAgo: 320, tw: 'red' },
    { seq: 4, yr: 2026, title: 'Anaemia in pregnancy: a community cohort in Dehradun district', dept: 'Obstetrics and Gynaecology', pi: 'Dr. Leela Menon', cois: ['Dr. Arjun Mehta'], cat: 'Community and public health', dom: 'Maternal and child health', ag: IN, amt: 750000, eth: 'IEC', reg: 'CTRI', cur: 1, inAgo: 9, st: 'frc' },
    { seq: 5, yr: 2026, title: 'mHealth support for tobacco cessation in young adults', dept: 'Community Medicine', pi: 'Dr. Arjun Mehta', cois: ['Dr. Tara Singh'], cat: 'Clinical trial', dom: 'Public health', ag: 'WHO', amt: 3500000, eth: 'IEC', reg: 'CTRI', cur: 2, inAgo: 20 },
    { seq: 6, yr: 2026, title: 'Opioid-sparing anaesthesia and recovery after laparoscopic surgery', dept: 'Anaesthesiology', pi: 'Dr. Divya Rao', cois: [], cat: 'Clinical trial', dom: 'Surgery and devices', ag: IN, amt: 500000, eth: 'IEC', reg: 'CTRI', cur: 1, inAgo: 3, st: 'screen' },
    { seq: 7, yr: 2025, title: 'Machine learning triage of diabetic retinopathy images', dept: 'General Medicine', pi: 'Dr. Sameer Khan', cois: ['Dr. Meera Nair'], cat: 'Laboratory and basic science', dom: 'Digital health and AI', ag: 'SERB / ANRF', amt: 2800000, eth: 'IEC', reg: '', cur: 6, inAgo: 40, tw: 'hod' },
    { seq: 8, yr: 2025, title: 'Hypertension control through community health workers in rural Uttarakhand', dept: 'General Medicine', pi: 'Prof. Rajesh Kumar', cois: ['Dr. Neeraj Kumar'], cat: 'Community and public health', dom: 'Non-communicable diseases', ag: 'ICMR', amt: 5600000, eth: 'IEC', reg: 'CTRI', cur: 5, inAgo: 260, tw: 'rc' },
    { seq: 9, yr: 2025, title: 'Procalcitonin-guided antibiotic therapy: a systematic review', dept: 'General Medicine', pi: 'Dr. Meera Nair', cois: ['Dr. Neeraj Kumar'], cat: 'Systematic review', dom: 'Infectious diseases', ag: IN, amt: 150000, eth: '', reg: 'PROSPERO', cur: 8, inAgo: 30, tw: 'closure' },
    { seq: 10, yr: 2024, title: 'Weekly iron supplementation in school-going adolescents', dept: 'Paediatrics', pi: 'Dr. Kavita Joshi', cois: ['Dr. Lata Mishra'], cat: 'Clinical trial', dom: 'Maternal and child health', ag: 'ICMR', amt: 3900000, eth: 'IEC', reg: 'CTRI', cur: 10, inAgo: 45 },
    { seq: 11, yr: 2026, title: 'Biofilm formation on surgical meshes', dept: 'General Surgery', pi: 'Dr. Rohan Das', cois: [], cat: 'Laboratory and basic science', dom: 'Surgery and devices', ag: IN, amt: 400000, eth: '', reg: '', cur: 0, inAgo: 2 },
    { seq: 12, yr: 2026, title: 'Low-dose aspirin for prevention of pre-eclampsia in high-risk women', dept: 'Obstetrics and Gynaecology', pi: 'Dr. Leela Menon', cois: ['Dr. Kavita Joshi'], cat: 'Clinical trial', dom: 'Maternal and child health', ag: 'DBT', amt: 4100000, eth: 'IEC', reg: 'CTRI', cur: 1, inAgo: 40, st: 'revise' },
    { seq: 13, yr: 2026, title: 'Air pollution and childhood asthma admissions', dept: 'Community Medicine', pi: 'Dr. Arjun Mehta', cois: ['Dr. Kavita Joshi'], cat: 'Observational study', dom: 'Public health', ag: 'DHR', amt: 2200000, eth: 'IEC', reg: '', cur: 3, inAgo: 25 },
    { seq: 14, yr: 2026, title: 'Regional nerve blocks and chronic post-surgical pain', dept: 'Anaesthesiology', pi: 'Dr. Divya Rao', cois: ['Dr. Rohan Das'], cat: 'Observational study', dom: 'Surgery and devices', ag: IN, amt: 600000, eth: 'IEC', reg: '', cur: 1, inAgo: 32, st: 'approve' },
    { seq: 15, yr: 2026, title: 'Early mobilisation after sepsis: a ward-based rehabilitation trial', dept: 'General Medicine', pi: 'Dr. Meera Nair', cois: ['Dr. Sameer Khan'], cat: 'Clinical trial', dom: 'Infectious diseases', ag: 'ICMR', amt: 3200000, eth: 'IEC', reg: 'CTRI', cur: 1, inAgo: 21, st: 'pres' },
    { seq: 16, yr: 2023, title: 'Hand hygiene compliance in intensive care units', dept: 'Community Medicine', pi: 'Dr. Arjun Mehta', cois: ['Dr. Tara Singh'], cat: 'Observational study', dom: 'Public health', ag: IN, amt: 300000, eth: 'IEC', reg: '', cur: 11, inAgo: 435 }];

  /* The two old stage numbers that the shared shell and the Module 1 dashboards read: 2 with the committee, 6 ethics pending */
  const legacy = p => { delete p.cur; return Object.defineProperty(p, 'cur', { configurable: true, get: () => p.closed ? 11 : ['review', 'pres'].includes(A.step(p)) ? 2 : p.appr && p.eth && !p.ethics.length ? 6 : -1 }); };
  A.blankProject = o => legacy({
    id: '', key: '', yr: A.YR, seq: 0, title: '', summary: '', dept: '', pi: '', cois: [], delegate: '', type: 'Intramural', cat: '', dom: '', ag: '', amt: 0, months: 24, start: '', end: '', eth: '', reg: '',
    sub: 'draft', screened: '', rec: '', rs: 0, closed: false, archived: false, stages: A.STAGES2.map(() => ({ s: 'pending' })), forms: {}, docs: [], rev: null, appr: null, ragSet: null,
    fund: { applied: 0, sanctioned: 0, sNo: '', sD: '', heads: {}, inst: [], exp: [], uc: [] }, ethics: [], regn: null, recruit: { target: 0, done: 0 }, dataPct: 0,
    ms: [], qs: [], pubs: [], ipr: [], acts: [], closure: null, created: day(0), upd: day(0), ...o
  });
  A.pidOf = (yr, seq) => `AIIMS-R/RES/${yr}/${String(seq).padStart(4, '0')}`;
  A.pkeyOf = (yr, seq) => `${yr}-${String(seq).padStart(4, '0')}`;

  const RC = 'Ms. Kavya Sharma';
  function mkP(o, sp) {
    const p = A.blankProject({ yr: sp.yr, seq: sp.seq, id: A.pidOf(sp.yr, sp.seq), key: A.pkeyOf(sp.yr, sp.seq), title: sp.title, dept: sp.dept, pi: sp.pi, type: sp.ag === IN ? 'Intramural' : 'Extramural', cat: sp.cat, dom: sp.dom, ag: sp.ag, amt: sp.amt, eth: sp.eth, reg: sp.reg, rs: sp.cur, closed: sp.cur >= 10, archived: sp.cur === 11 });
    p.cois = sp.cois.map(n => ({ n, dept: (o.m.guides.find(g => g.n === n) || {}).dept || sp.dept, role: 'Co-investigator', signed: day(-sp.inAgo - 1) }));
    p.summary = `${/^[AEIOU]/.test(sp.cat) ? 'An' : 'A'} ${sp.cat.toLowerCase()} led by ${sp.pi}, ${sp.dept}, with funding from ${sp.ag}.`;
    p.months = sp.cat === 'Systematic review' ? 12 : 36;
    const na = i => (i === 2 && !sp.eth) || (i === 4 && !sp.reg), end = Math.min(sp.cur, 10);
    const at = []; at[end] = sp.inAgo; for (let i = end - 1; i >= 0; i--) at[i] = at[i + 1] + (na(i) ? 0 : DUR[i]);
    const Au = (d, who, role, act) => o.audit.push({ d, who, role, act, rec: p.id });
    const M = (k, to, x, d) => A.mkMail(o, k, to, { id: p.id, name: sp.pi, title: sp.title }, { pi: sp.pi, ...x }, d);
    for (let i = 0; i <= end; i++) p.stages[i] = i < end ? na(i) ? { s: 'na', in: day(-at[i]), out: day(-at[i]), by: RC, dec: 'Not applicable', note: 'Not needed for this project' } : { s: 'done', in: day(-at[i]), out: day(-at[i + 1]), by: i < 2 ? RC : sp.pi, dec: ['Submitted', 'Approved', 'Approved', 'Sanctioned', 'Registered'][i] || 'Completed' } : { s: 'current', in: day(-at[i]) };
    if (sp.cur >= 10) Object.assign(p.stages[10], { s: 'done', out: day(-at[10]), by: RC, dec: 'Certificate issued' });
    if (sp.cur === 11) p.stages[11] = { s: 'done', in: day(-at[10] + 30), out: day(-at[10] + 30), by: RC, dec: 'Record archived' };
    p.created = day(-at[0] - 1); p.upd = day(-Math.min(sp.inAgo, sp.tw === 'red' ? 95 : 18));

    /* forms and documents */
    const fd = day(-at[0]), fn = sp.pi.split(' ').pop().toLowerCase(), draft = sp.cur === 0;
    A.FORMS.forEach((F, fi) => { const done = !draft || fi < 3; if (draft && fi === 4) return; p.forms[F.k] = { s: done ? 'complete' : 'draft', d: fd, v: Object.fromEntries(F.f.map(([k, , t, , opts]) => [k, t === 'check' ? done : t === 'date' ? fd : t === 'select' ? opts[fi === 0 && sp.cat === 'Clinical trial' ? 0 : fi === 0 && sp.cat === 'Systematic review' ? 5 : 1] || opts[0] : t === 'number' ? 40 : k === 'sign' ? sp.pi : 'As described in the project protocol.'])) }; });
    p.docs.push({ k: 'protocol', v: 1, n: `project-protocol-${fn}-v1.pdf`, s: '1.2 MB', d: ts(-at[0], 11), by: sp.pi });
    Au(ts(-at[0] - 1, 10), sp.pi, 'Faculty', 'Project registered: ' + p.id);
    if (draft) return p;
    p.docs.push({ k: 'budget', v: 1, n: `budget-${fn}.xlsx`, s: '48 KB', d: ts(-at[0], 11, 5), by: sp.pi });
    p.sub = 'submitted'; Au(ts(-at[1], 11, 6), sp.pi, 'Faculty', 'Project submitted with five forms'); M('pSubmitted', 'Research Cell', { name: 'Research Cell' }, ts(-at[1], 11, 6));

    /* approval workflow: screening, committee, presentation, approval */
    const s1 = at[1], revised = sp.cur > 1 ? sp.seq % 3 === 0 : sp.st === 'revise';
    const T = sp.cur > 1 ? { scr: s1 - 7, dec: s1 - 18, v2: s1 - 28, rec: s1 - (revised ? 36 : 18), ap: at[2] } : { screen: {}, frc: { scr: 4 }, pres: { scr: 15, dec: 7 }, revise: { scr: 32, dec: 16 }, approve: { scr: 25, dec: 12, rec: 5 } }[sp.st];
    if (T.scr === undefined) return p;
    const m = o.rm.frc.slice(0, 3), all = k => Object.fromEntries(m.map(r => [r, k]));
    p.screened = day(-T.scr); Au(ts(-T.scr, 12), RC, 'Research Cell Administrator', 'Screening complete, assigned to the Faculty Review Committee');
    p.rev = { m, coi: Object.fromEntries(m.map(r => [r, { c: false, d: p.screened }])), chk: {}, com: [], dec: { 1: {} }, rounds: [{ v: 1, d: p.screened }] };
    m.forEach(r => M('pAssigned', r, { name: r }, ts(-T.scr, 12)));
    if (sp.st === 'frc') { p.rev.dec[1] = { [m[0]]: 'approve' }; p.rev.chk[m[0]] = { v: 1, a: o.rm.chk.map(() => true) }; p.rev.com.push({ r: m[0], v: 1, sec: 'Methods', t: 'Clear plan. Add the haemoglobin cut-offs you will use.', d: ts(-2, 15) }); return p; }
    p.rev.com.push({ r: m[0], v: 1, sec: 'Budget', t: 'Budget for consumables looks reasonable.', d: ts(-T.dec - 3, 15) }, { r: m[1], v: 1, sec: 'Sample size', t: revised ? 'Clarify the sample size calculation in section 4.' : 'Well designed.', d: ts(-T.dec - 1, 11) });
    m.forEach((r, i) => p.rev.chk[r] = { v: 1, a: o.rm.chk.map((_, j) => !(revised && i === 1 && j === 2)) });
    p.rev.dec[1] = { ...all('approve'), ...(revised ? { [m[1]]: 'revise' } : {}), ...(sp.st === 'pres' ? { [m[2]]: 'present' } : {}) };
    if (sp.st === 'pres') { Object.assign(p.rev, { presNeed: true, presD: day(5), presT: '15:00', presV: o.lists?.venues?.[0] || 'Conference Hall, Research Block' }); Au(ts(-T.dec, 12), 'Faculty Review Committee', 'Committee', 'Committee asked for a presentation'); return p; }
    if (sp.st === 'revise') { p.sub = 'revision'; p.revAsk = day(-T.dec); Au(ts(-T.dec, 12), 'Faculty Review Committee', 'Committee', 'Committee asked for revisions on version 1'); M('pDecision', sp.pi, { v: 1, what: 'revise and resubmit' }, ts(-T.dec, 12)); return p; }
    if (revised) { p.docs.push({ k: 'protocol', v: 2, n: `project-protocol-${fn}-v2.pdf`, s: '1.3 MB', d: ts(-T.v2, 10), by: sp.pi }); p.rev.resp = { 2: 'Sample size calculation rewritten in section 4, with the source of each assumption.' }; p.rev.dec[2] = all('approve'); p.rev.rounds.push({ v: 2, d: day(-T.v2) }); }
    p.rec = day(-T.rec); Au(ts(-T.rec, 12), 'Faculty Review Committee', 'Committee', 'Committee recommended the project');
    if (sp.st === 'approve') return p;
    p.appr = { no: `AIIMS/RC/IA/${sp.yr}/${String(sp.seq * 7).padStart(3, '0')}`, d: day(-T.ap), by: RC }; p.start = addD(p.appr.d, 5); p.end = addD(p.start, p.months * 30);
    Au(ts(-T.ap, 12), RC, 'Research Cell Administrator', 'Approval recorded: ' + p.appr.no);
    p.ragSet = { k: { amber: 'amber', red: 'red' }[sp.tw] || 'green', by: RC, d: day(-Math.min(sp.inAgo, 75)), note: { amber: 'Validated. Follow up on slow recruitment.', red: 'Ethics approval has lapsed and recruitment is far behind.' }[sp.tw] || 'On track' };

    /* ethics, sanction, registration */
    const no = `AIIMS/IEC/${sp.yr}/${300 + sp.seq}`;
    if (sp.cur > 2 && sp.eth) { const d = day(-at[3]); p.ethics.push({ type: sp.eth, kind: 'Approval', no, d, exp: sp.tw === 'red' ? day(-5) : sp.tw === 'amber' ? day(21) : addD(d, 365) }); if (p.ethics[0].exp < day(0) && !p.closed && sp.tw !== 'red') p.ethics.push({ type: sp.eth, kind: 'Renewal', no: no + '/R1', d: addD(p.ethics[0].exp, -10), exp: addD(p.ethics[0].exp, 365) }); Au(ts(-at[3], 12), sp.pi, 'Faculty', 'IEC approval recorded: ' + no); }
    if (sp.cur > 4 && sp.reg) p.regn = { type: sp.reg, no: sp.reg === 'CTRI' ? `CTRI/${sp.yr}/0${sp.seq % 9 + 1}/0${51200 + sp.seq * 7}` : `CRD42${sp.yr}${600000 + sp.seq * 11}`, d: day(-at[5]), status: 'Registered' };
    if (sp.cur <= 3) return p;
    const f = p.fund, H = o.rm.heads, w = [0.42, 0.18, 0.22, 0.05, 0.05, 0.08], age = at[4], sd = day(-age);
    Object.assign(f, { applied: Math.round(sp.amt * 1.12), sanctioned: sp.amt, sNo: `${sp.ag.split(' ')[0]}/${sp.yr}/${1000 + sp.seq * 13}`, sD: sd, heads: Object.fromEntries(H.map((h, i) => [h, Math.round(sp.amt * w[i])])) });
    f.inst = [0.6, 0.4].map((x, i) => ({ n: i + 1, amt: Math.round(sp.amt * x), due: addD(sd, i * 365), rel: i && !(p.closed || age > 400) ? '' : addD(sd, i * 365 + 20) }));
    const rel = f.inst.reduce((s, x) => s + (x.rel ? x.amt : 0), 0), frac = p.closed ? 0.97 : Math.min(0.85, age / 900 + 0.3), used = Object.fromEntries(H.map((h, i) => [h, [0.62, 0.82, 0.45, 0.2, 0.3, 0.25][i]]));
    const tot = H.reduce((s, h) => s + f.heads[h] * used[h], 0), k = p.closed ? 1 : Math.min(1, rel * frac / tot);
    H.forEach((h, i) => { const amt = Math.round(f.heads[h] * (p.closed ? 0.97 : used[h] * k)); [0.55, 0.45].forEach((x, j) => f.exp.push({ head: h, amt: Math.round(amt * x), d: day(-Math.max(4, age - 40 - (i * 7 + j * 60) - (j ? age / 3 | 0 : 0))), note: `${h}, ${j ? 'second' : 'first'} batch`, bill: `${h[0]}-${1100 + sp.seq * 9 + i * 13 + j}`, kind: 'spent' })); });
    f.exp.sort((a, b) => a.d < b.d ? -1 : 1);
    if (!p.closed) f.exp.push({ head: 'Consumables', amt: Math.round(sp.amt * 0.03), d: day(-10), note: 'Purchase order raised', bill: `PO-${400 + sp.seq}`, kind: 'committed' });
    f.uc = [1, 2, 3].map(n => ({ per: `Year ${n}`, due: addD(sd, 365 * n + 30), sub: '', ok: false })).filter(u => u.due < addD(day(0), 400));
    f.uc.forEach(u => { if (u.due < day(0) || p.closed) { u.sub = addD(u.due, -8) < day(0) ? addD(u.due, -8) : day(-at[10]); u.ok = true; } });
    if (sp.tw === 'red') Object.assign(f.uc[0], { due: day(-12), sub: '', ok: false });
    if (sp.tw === 'amber') f.uc[0].due = day(18);
    Au(ts(-age, 12), RC, 'Research Cell Administrator', 'Sanction recorded: ' + f.sNo);
    if (sp.cur <= 4) return p;

    /* milestones, recruitment, quarterly updates */
    const c = day(-at[5]), past5 = sp.cur > 5;
    const ML = sp.cat === 'Systematic review' ? [['Search completed', 'Data collection', 30], ['Screening and extraction complete', 'Data collection', 90], ['Meta-analysis complete', 'Analysis', 150], ['Manuscript submitted', 'Dissemination', 210]]
      : [['First participant enrolled', 'Recruitment', 45], ['Equipment and consumables procured', 'Procurement', 60], ['50% of target recruited', 'Recruitment', 180], ['Interim analysis', 'Analysis', 270], ['Recruitment complete', 'Recruitment', 340], ['Final report to the funder', 'Reporting', 450]];
    p.ms = ML.map(([t, cat, off], i) => { const due = addD(c, off), done = due < day(0) || past5 && i < ML.length - 1; let dn = done ? addD(due, (i % 3) * 4 - 3) : ''; if (dn && dn >= day(0)) dn = day(-2); return { id: 'm' + i, t, cat, due, done: dn, pct: done ? 100 : 0, reason: dn > due ? 'Short delay in internal clearance.' : '', action: dn > due ? 'Completed soon after the target date.' : '', who: i % 3 === 1 && sp.cois[0] || sp.pi, ver: done, hist: [] }; });
    const half = p.ms.find(x => x.t.startsWith('50%'));
    if (sp.tw === 'amber') Object.assign(half, { due: day(-12), done: '', pct: 70, ver: false, reason: 'Slower recruitment in the outpatient department.', action: 'Second recruitment site added from November.', hist: [{ d: ts(-3, 12), by: sp.pi, txt: 'Delay reason and corrective action recorded' }] });
    if (sp.tw === 'red') Object.assign(half, { due: day(-48), done: '', pct: 35, ver: false, reason: '', action: '' });
    const target = sp.cat === 'Systematic review' ? 0 : 200 + sp.seq * 10, exp = Math.min(1, sp.inAgo / 330);
    p.recruit = { target, done: target ? Math.round(target * (past5 ? 1 : exp * ({ red: 0.45, rc: 0.75, amber: 0.65 }[sp.tw] || 0.95))) : 0 }; p.dataPct = past5 ? 100 : Math.round(exp * 70);
    const lastQ = A.qPrev(A.qOf(day(0))), stop = p.closed ? day(-at[10]) : A.qEnd(lastQ);
    p.qs = A.qBetween(addD(sd, 30), stop).filter(Q => A.qEnd(Q) <= day(0)).map(Q => ({ q: A.qName(Q), qq: Q, d: addD(A.qEnd(Q), 8), by: sp.pi, stage: A.STAGES2[Math.min(sp.cur, 9)], ms: 'Milestones on track.', recruit: p.recruit.done, dataPct: p.dataPct, util: 'As planned', outputs: 'None this quarter', barriers: 'None', support: 'None', piRag: 'green', s: 'done', hod: { by: 'Prof. Rajesh Kumar', d: addD(A.qEnd(Q), 11), note: 'Verified' }, rc: { by: RC, d: addD(A.qEnd(Q), 14), note: 'Validated', status: 'green' } }));
    const last = p.qs.at(-1);
    if (last && sp.tw === 'hod') Object.assign(last, { s: 'hod', hod: null, rc: null, d: day(-5), barriers: 'GPU server time is limited.', support: 'Access to the institute computing cluster.' });
    if (last && sp.tw === 'rc') Object.assign(last, { s: 'rc', rc: null, d: day(-7), hod: { by: 'Prof. Rajesh Kumar', d: day(-3), note: 'Verified' }, barriers: 'Health workers were diverted to a vaccination drive for six weeks.' });
    if (last && sp.tw === 'red') p.qs.pop();
    if (last && sp.tw === 'amber') Object.assign(last, { piRag: 'amber', barriers: 'Slow referrals in the monsoon.', rc: { ...last.rc, note: p.ragSet.note, status: 'amber' } });

    /* outputs, interventions, closure */
    const jr = sp.cat === 'Device and innovation' ? 'Journal of Surgical Devices (sample)' : 'Journal of Medical Research (sample)';
    if (sp.cur >= 7) p.pubs.push({ t: sp.title + ': results', j: jr, status: sp.cur >= 8 ? 'Published' : 'Submitted', doi: sp.cur >= 8 ? `10.0000/sample.${sp.seq}${sp.yr}` : '', y: String(A.YR), idx: 'PubMed', ver: sp.cur >= 10 });
    if (sp.tw === 'amber') p.pubs.push({ t: 'Resistance patterns in ICU sepsis: baseline findings', j: jr, status: 'Revision', doi: '', y: String(A.YR), idx: 'Scopus', ver: false });
    if (sp.tw === 'ipr') p.ipr.push({ t: 'Portable negative pressure wound therapy unit', type: 'Patent', status: 'Under examination', no: '2026XXXXXXXX', d: day(-140), partner: '', ver: false }, { t: 'Wound dressing seal design', type: 'Design', status: 'Granted', no: 'D-389XXX', d: day(-200), partner: '', ver: true });
    if (sp.tw === 'red') p.acts.push({ id: 'a1', issue: 'Ethics approval expired; recruitment must pause', owner: sp.pi, reason: 'Renewal application not submitted', action: 'Submit IEC renewal and pause enrolment until approved', due: day(5), esc: true, closed: '', note: '', by: RC, d: day(-4), prio: 'red' });
    if (sp.tw === 'closure') p.closure = { s: 'requested', d: day(-2), summary: 'All objectives met. Review published. Unspent balance returned.', hod: null, rc: null };
    if (p.closed) { const d = day(-at[10]); p.closure = { s: 'closed', d: addD(d, -12), summary: 'Study completed. Results published. Final UC submitted.', hod: { by: 'Prof. Rajesh Kumar', d: addD(d, -6) }, rc: { by: RC, d } }; p.cert = { no: `AIIMSR/RC/PC/${sp.cur === 10 ? A.YR : A.YR - 1}/00${sp.seq}`, d, code: sp.seq === 10 ? 'R4PX-7KQM' : 'H3WT-6MCD' }; Au(ts(-at[10], 12), RC, 'Research Cell Administrator', 'Project completed, certificate issued: ' + p.cert.no); }
    return p;
  }

  const addTpl = S => S.m.tpl.push(...TPL2.filter(t => !S.m.tpl.some(x => x.k === t.k)).map(t => ({ ...t })));
  A.seedM2 = o => {
    o.rm = A.rmDefault(); addTpl(o);
    o.rp = SPECS.map(sp => mkP(o, sp));
    const T = 'Ms. Shalini Thapa';
    o.sup = [
      { no: 'SR-0041', p: '2025-0001', cat: 'Biostatistics', subj: 'Help with the interim analysis plan', by: 'Dr. Meera Nair', d: day(-6), prio: 'Medium', to: T, s: 'In progress', due: day(4), close: '', notes: [{ d: ts(-5, 11), by: T, t: 'Statistician assigned. Meeting set for next week.' }] },
      { no: 'SR-0042', p: '2025-0003', cat: 'Ethics', subj: 'Urgent IEC renewal paperwork', by: 'Dr. Kavita Joshi', d: day(-3), prio: 'High', to: '', s: 'Open', due: day(2), close: '', notes: [] },
      { no: 'SR-0043', p: '2026-0012', cat: 'Grant writing', subj: 'Review of the revised budget justification', by: 'Dr. Leela Menon', d: day(-8), prio: 'Low', to: T, s: 'Closed', due: day(-1), close: day(-2), notes: [{ d: ts(-2, 16), by: T, t: 'Comments sent by email.' }] },
      { no: 'SR-0044', p: '2025-0007', cat: 'Data management', subj: 'Access to the computing cluster', by: 'Dr. Sameer Khan', d: day(-15), prio: 'Medium', to: T, s: 'Open', due: day(-3), close: '', notes: [] }];
    o.mig ||= [];
  };

  /* Projects saved by the first version kept approval steps and research stages in one list */
  function upgrade(S) {
    const D = A.rmDefault(), old = S.rm;
    S.rm = { ...D, ...old, stages: D.stages, rag: D.rag, agencies: [...new Set([...D.agencies, ...old.agencies])], supcats: [...new Set([...D.supcats, ...old.supcats])] };
    S.sup.forEach(t => { if (t.s === 'Resolved') t.s = 'Closed'; });
    S.rp.forEach(p => {
      const c = p.cur, o = p.stages, n = i => ({ ...(o[i] || { s: 'pending' }) });
      p.delegate ||= ''; p.rs = p.archived ? 11 : p.closed ? 10 : [0, 1, 1, 1, 1, p.eth ? 2 : 3, 2, 4, 5, 6, 8, 8][c];
      p.stages = [n(0), { s: 'pending', in: o[1].in, out: o[4].out, by: o[4].by }, n(6), n(5), n(7), n(8), n(9), n(10), n(10), { s: 'pending' }, n(11), { s: 'pending' }].map((s, i) => i < p.rs ? { ...s, s: s.s === 'na' ? 'na' : 'done' } : i === p.rs ? { in: s.in || day(0), s: p.closed ? 'done' : 'current' } : { s: 'pending' });
      if (c > 1) p.screened = o[1].out || o[1].in || p.created;
      if (p.rev && !p.rev.rounds?.length) p.rev.rounds = [{ v: 1, d: p.screened }];
      if (c > 3) p.rec = o[2].out || p.appr?.d || p.created;
      if (p.sub === 'revision') p.revAsk = o[3].in || day(0);
      const st = [...p.qs].reverse().find(q => q.rc?.status)?.rc; p.ragSet = st ? { k: p.acts.some(x => !x.closed && x.prio === 'red') ? 'red' : st.status, by: st.by, d: st.d, note: st.note } : null;
      p.pubs.forEach(x => { if (x.status === 'Under review') x.status = 'Submitted'; });
    });
  }

  /* Bring any store, old or new, up to the current Module 2 version */
  A.ensure2 = S => {
    if (S.m2v !== 2) {
      if (S.m2v === 1) { upgrade(S); addTpl(S); } else A.seedM2(S);
      const add = (n, email, role, dept, desig) => { if (!S.staff.some(s => s.email === email || s.name === n)) S.staff.push({ id: A.uid('u'), name: n, email, role, dept, desig, active: true, mfa: true, pw: 'admin123', created: day(-90), last: ts(-2, 10) }); };
      A.rolesM2().forEach(r => { const i = S.roles.findIndex(x => x.id === r.id); if (i < 0) S.roles.push(r); else Object.assign(S.roles[i], { desc: r.desc, scope: r.scope }); });
      S.roles.forEach(r => {
        const f = A.M2PERMS[r.id]; if (f) r.perms = [...new Set([...r.perms.filter(p => !isM2(p)), ...f()])];
        if (r.id === 'research-cell' || r.id === 'sysadmin' || r.id === 'rrb-admin') r.perms = [...new Set([...r.perms, 'thesis.submit'])];
        if (r.id === 'guide' && r.name === 'Guide / Co-guide') { r.name = 'Faculty (guide and PI)'; r.desc = 'Faculty who guide students and lead research projects.'; }
        if (r.id === 'dean') r.name = 'Dean Research / Director';
      });
      add('Dr. Neeraj Kumar', 'coi@aiims.example', 'coi', 'General Medicine', 'Associate Professor, General Medicine');
      S.rm.frc.forEach((n, i) => add(n, i ? A.slug(n) + '@aiims.example' : 'frc@aiims.example', 'frc', '', 'Member, Faculty Review Committee'));
      add('Mr. Anil Rawat', 'finance@aiims.example', 'finance', '', 'Accounts Officer, Research grants');
      add('Ms. Shalini Thapa', 'support@aiims.example', 'rsupport', '', 'Research support desk');
      ['Dr. Lata Mishra'].forEach(n => { if (!S.m.guides.some(g => g.n === n)) S.m.guides.push({ n, dept: 'Paediatrics', email: A.slug(n) + '@aiims.example', type: 'Co-guide only', active: true }); });
      const byD = (x, y) => x.d < y.d ? 1 : -1; S.audit.sort(byD); S.mail.sort(byD);
      S.m2v = 2;
    }
    S.rp.forEach(legacy);
    S.rm.stages.forEach((x, i) => { A.STAGES2[i] = x.n; });
    return S;
  };
})(window.A);
