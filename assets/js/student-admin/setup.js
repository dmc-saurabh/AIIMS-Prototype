/* Shared by the student portal and the student admin pages: adds the admin
   account and the protocol submission deadlines to the common sample data. */
window.studentAdminSetup = S => {
  const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const plus = (s, n) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
  const first = !S.sadm;
  if (first) {
    // Next 1 February that is at least two weeks away
    const now = new Date(); let y = now.getFullYear();
    while (new Date(y, 1, 1) - now < 14 * 864e5) y++;
    S.sadm = { due: iso(new Date(y, 1, 1)) };
  }
  if (!S.acc.some(a => a.role === 'admin')) S.acc.push({ mail: 'admin@hospital.example', pw: 'admin123', role: 'admin', name: 'Dean Academics' });
  S.dean.forEach(d => {
    if (d.subDue) return;
    const th = S.th.find(t => t.en === d.en);
    d.subDue = th && th.docs.protocol.length ? plus(th.reg, 60) : S.sadm.due;
  });
  if (first) {
    const d = S.dean.find(x => x.en === 'PG2025-0170');
    if (d && !d.ext) d.ext = { st: 'pending', to: plus(d.subDue, 21), why: 'Waiting for the sample size calculation from the statistician.', d: new Date().toISOString() };
  }
  return S;
};

/* The 12 stages of a protocol, worked out from the thesis record.
   Returns the current stage (0 = not submitted, 13 = all complete) and the stages that were not needed. */
window.PROTOCOL_STAGES = ['Submitted', 'To Research', 'Reviewer assigned', 'Under review', 'Corrections required', 'Correction submitted', 'Approved', 'Presentation scheduled', 'Post-presentation corrections', 'Final protocol submitted', 'To IEC', 'IEC approved'];
window.protocolStage = th => {
  const v = th ? th.docs.protocol.length : 0, skip = [];
  if (!v) return { at: 0, skip };
  const asked = Object.values(th.dec).some(d => Object.values(d).includes('revise')), s = th.step, x = th.ss;
  const at = s === 1 ? (x === 'review' && th.res ? 2 : 1)
    : s === 2 ? (x === 'revise' ? 5 : x === 'wait' ? 7 : asked ? 6 : Object.values(th.coi).some(c => !c.c) || Object.keys(th.dec[v] || {}).length ? 4 : 3)
    : s === 3 ? (th.pres && th.pres.d ? 8 : 7) : s === 4 ? (x === 'review' ? 10 : 9) : s < 7 ? 11 : 13;
  if (at > 6 && !asked) skip.push(5, 6);
  if (at > 10 && th.finSkip) skip.push(9, 10);
  return { at, skip };
};
