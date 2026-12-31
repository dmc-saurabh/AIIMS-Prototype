/* Shared by the student portal, the student admin pages, the Research admin and the reviewer pages:
   adds their accounts and the protocol submission deadlines to the common sample data. */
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
  if (!S.acc.some(a => a.role === 'research')) S.acc.push({ mail: 'researcher@hospital.example', pw: 'admin123', role: 'research', name: 'Research Section' });
  // Every committee member can sign in as a reviewer
  Object.values(S.m.com).flat().forEach(n => { if (!S.acc.some(a => a.role === 'reviewer' && a.name === n)) S.acc.push({ mail: n.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '.') + '@hospital.example', pw: 'review123', role: 'reviewer', name: n }); });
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

/* The reviewers of a protocol: chosen one by one by the Research admin (th.rv), or a whole committee on older records.
   reviewersOf leaves out anyone with a conflict of interest. */
window.panelOf = (th, S) => th.rv ? th.rv.n : S.m.com[th.committee] || [];
window.reviewersOf = (th, S) => panelOf(th, S).filter(r => !(th.coi[r] && th.coi[r].c));
/* True once the student admin has passed the protocol on to the Research admin */
window.withResearch = th => !!th && (!!th.a2 || th.step > 1);

/* True while an invited student has signed in but not yet filled in the registration page */
window.registrationDue = (d, th) => !!(d && d.inv && d.inv.st === 'accepted' && th && !th.regn && !th.docs.protocol.length);
/* The passport photo and Aadhaar photo of a student, kept apart from the main record because they are large */
const REG_FILES = 'thesis-reg-files-';
window.regFiles = {
  get: en => { try { return JSON.parse(localStorage.getItem(REG_FILES + en)) || {}; } catch { return {}; } },
  set: (en, o) => { try { localStorage.setItem(REG_FILES + en, JSON.stringify(o)); return true; } catch { return false; } },
  del: en => localStorage.removeItem(REG_FILES + en),
  clear: () => Object.keys(localStorage).filter(k => k.startsWith(REG_FILES)).forEach(k => localStorage.removeItem(k))
};

/* The 12 stages of a protocol, worked out from the thesis record.
   Returns the current stage (0 = not submitted, 13 = all complete) and the stages that were not needed. */
window.PROTOCOL_STAGES = ['Submitted', 'To Research', 'Reviewer assigned', 'Under review', 'Corrections required', 'Correction submitted', 'Approved', 'Presentation scheduled', 'Post-presentation corrections', 'Final protocol submitted', 'To IEC', 'IEC approved'];
window.protocolStage = th => {
  const v = th ? th.docs.protocol.length : 0, skip = [];
  if (!v) return { at: 0, skip };
  const s = th.step, x = th.ss, no = d => Object.values(d || {}).includes('revise');
  // Corrections were asked for: the student is making them now, or a later version went back to the reviewers
  const asked = Object.entries(th.dec).some(([n, d]) => no(d) && (th.dec[+n + 1] || s === 2 && x === 'revise'));
  const at = s === 1 ? (x === 'review' && th.res ? 2 : 1)
    : s === 2 ? (x === 'revise' ? 5 : x === 'wait' ? (no(th.dec[v]) ? 4 : 7) : asked ? 6 : Object.values(th.coi).some(c => !c.c) || th.rv && Object.keys(th.rv.seen || {}).length || Object.keys(th.dec[v] || {}).length ? 4 : 3)
    : s === 3 ? (th.pres && th.pres.d ? 8 : 7) : s === 4 ? (x === 'review' ? 10 : 9) : s < 7 ? 11 : 13;
  if (at > 6 && !asked) skip.push(5, 6);
  if (at > 10 && th.finSkip) skip.push(9, 10);
  return { at, skip };
};
