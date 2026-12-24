/* Bulk Excel import: upload, map columns, validate, import */
(function (A) {
  'use strict';
  const { esc } = A;
  const deptOk = v => A.S.m.depts.some(d => d.n.toLowerCase() === String(v).trim().toLowerCase());
  const deptName = v => A.S.m.depts.find(d => d.n.toLowerCase() === String(v).trim().toLowerCase())?.n;
  const email = v => /^\S+@\S+\.\S+$/.test(String(v).trim());
  const roleOf = v => A.S.roles.find(r => r.name.toLowerCase() === String(v).trim().toLowerCase() || r.id === String(v).trim().toLowerCase());

  A.TARGETS = {
    dean: {
      n: 'Dean’s list (student enrolment)', key: 'en', fields: [
        ['en', 'Enrolment number', true, v => /^PG\d{4}-\d{4}$/i.test(String(v).trim()) || 'Use the format PG2026-0001'],
        ['name', 'Student name', true], ['dept', 'Department', true, v => deptOk(v) || 'Unknown department'], ['batch', 'Batch', false]],
      exists: r => A.S.dean.some(d => d.en === String(r.en).trim().toUpperCase()),
      put(r, upd) { const en = String(r.en).trim().toUpperCase(), dept = deptName(r.dept), x = A.S.dean.find(d => d.en === en) || (A.S.dean.push({}), A.S.dean.at(-1)); if (A.S.acc.some(a => a.en === en) && upd) return 'skip'; Object.assign(x, { en, name: String(r.name).trim(), dept, course: A.S.m.depts.find(d => d.n === dept).course, batch: String(r.batch || `${en.slice(2, 6)} to ${+en.slice(2, 6) + 3}`).trim() }); },
      sample: [['Enrolment number', 'Student name', 'Department', 'Batch'], ['PG2026-0211', 'Dr. Aman Gupta', 'General Medicine', '2026 to 2029'], ['PG2026-0212', 'Dr. Riya Sen', 'Paediatrics', '2026 to 2029'], ['PG2026-0213', 'Dr. Vivek Joshi', 'General Surgery', '2026 to 2029'], ['PG2026-0214', 'Dr. Kriti Arora', 'Obstetrics and Gynaecology', '2026 to 2029'], ['PG2026-0215', 'Dr. Manav Shah', 'Cardiology', '2026 to 2029'], ['PG26-0216', 'Dr. Sara Khan', 'Anaesthesiology', '2026 to 2029'], ['PG2026-0212', 'Dr. Riya Sen', 'Paediatrics', '2026 to 2029'], ['PG2026-0201', 'Dr. Rahul Verma', 'General Surgery', '2026 to 2029'], ['PG2026-0217', '', 'Community Medicine', '2026 to 2029']]
    },
    students: {
      n: 'Student enrolment with invitations', key: 'en', perm: 'enrol.create', fields: [
        ['en', 'Enrolment number', true, v => /^PG\d{4}-\d{4}$/i.test(String(v).trim()) || 'Use the format PG2026-0001'],
        ['name', 'Student name', true], ['email', 'Email', true, v => email(v) || 'Not a valid email'], ['phone', 'Mobile', false, v => !v || /^[+\d][\d\s-]{7,15}$/.test(String(v).trim()) || 'Not a valid mobile number'],
        ['dept', 'Department', true, v => deptOk(v) || 'Unknown department'], ['batch', 'Batch', false]],
      exists: r => A.S.dean.some(d => d.en === String(r.en).trim().toUpperCase()),
      check: (r, seenEmail) => { const m = String(r.email).trim().toLowerCase(), en = String(r.en).trim().toUpperCase(); if (A.S.dean.some(d => d.email === m && d.en !== en) || A.S.acc.some(a => a.mail === m && a.en !== en) || A.S.staff.some(s => s.email === m)) return 'Email already used by another account'; if (seenEmail.has(m)) return `Same email as row ${seenEmail.get(m)}`; return ''; },
      runOpt: '<label class="ck"><input type="checkbox" name="inv" checked> Send invitation emails to the students imported</label>',
      put(r, upd, o) { const en = String(r.en).trim().toUpperCase(), dept = deptName(r.dept), x = A.S.dean.find(d => d.en === en) || (A.S.dean.push({}), A.S.dean.at(-1)); if (A.S.acc.some(a => a.en === en) && upd) return 'skip'; Object.assign(x, { en, name: String(r.name).trim(), email: String(r.email).trim().toLowerCase(), phone: String(r.phone || '').trim(), dept, course: A.S.m.depts.find(d => d.n === dept).course, batch: String(r.batch || `${en.slice(2, 6)} to ${+en.slice(2, 6) + 3}`).trim() }); if (o?.inv && !A.S.acc.some(a => a.en === en)) { A.invite(x, true); IM.inv = (IM.inv || 0) + 1; } },
      sample: [['Enrolment number', 'Student name', 'Email', 'Mobile', 'Department', 'Batch'], ['PG2026-0231', 'Dr. Aarav Bisht', 'aarav.bisht@student.example', '98370 10231', 'General Medicine', '2026 to 2029'], ['PG2026-0232', 'Dr. Naina Kapoor', 'naina.kapoor@student.example', '98370 10232', 'Paediatrics', '2026 to 2029'], ['PG2026-0233', 'Dr. Rohit Chauhan', 'rohit.chauhan@student.example', '', 'General Surgery', '2026 to 2029'], ['PG2026-0234', 'Dr. Meghna Iyer', 'meghna.iyer@student', '98370 10234', 'Obstetrics and Gynaecology', '2026 to 2029'], ['PG2026-0235', 'Dr. Yash Thakur', 'yash.thakur@student.example', '98370', 'Community Medicine', '2026 to 2029'], ['PG26-0236', 'Dr. Tanvi Joshi', 'tanvi.joshi@student.example', '', 'Anaesthesiology', '2026 to 2029'], ['PG2026-0237', 'Dr. Kunal Negi', 'aarav.bisht@student.example', '', 'Radiology', '2026 to 2029'], ['PG2026-0221', 'Dr. Ishita Rawat', 'ishita.rawat@student.example', '98370 10221', 'General Medicine', '2026 to 2029']]
    },
    faculty: {
      n: 'Faculty, guides and co-guides', key: 'n', fields: [
        ['n', 'Full name', true], ['dept', 'Department', true, v => deptOk(v) || 'Unknown department'], ['email', 'Email', true, v => email(v) || 'Not a valid email'], ['type', 'Can be', false, v => !v || ['guide and co-guide', 'guide only', 'co-guide only'].includes(String(v).trim().toLowerCase()) || 'Use Guide and co-guide, Guide only or Co-guide only']],
      exists: r => A.S.m.guides.some(g => g.n.toLowerCase() === String(r.n).trim().toLowerCase()),
      put(r) { const n = String(r.n).trim(), x = A.S.m.guides.find(g => g.n.toLowerCase() === n.toLowerCase()) || (A.S.m.guides.push({}), A.S.m.guides.at(-1)); const t = String(r.type || 'Guide and co-guide').trim(); Object.assign(x, { n, dept: deptName(r.dept), email: String(r.email).trim().toLowerCase(), type: t[0].toUpperCase() + t.slice(1).toLowerCase(), active: true }); },
      sample: [['Full name', 'Department', 'Email', 'Can be'], ['Dr. Harish Chandra', 'General Medicine', 'harish.chandra@aiims.example', 'Guide and co-guide'], ['Dr. Lata Mishra', 'Paediatrics', 'lata.mishra@aiims.example', 'Co-guide only'], ['Dr. Nitin Rawat', 'Orthopaedics', 'nitin.rawat@aiims.example', 'Guide only'], ['Dr. Sunil Bisht', 'General Surgery', 'sunil.bisht@', 'Guide only'], ['Dr. Meera Nair', 'General Medicine', 'guide@aiims.example', 'Guide and co-guide']]
    },
    staff: {
      n: 'Staff user accounts', key: 'email', fields: [
        ['name', 'Full name', true], ['email', 'Email', true, v => email(v) || 'Not a valid email'], ['role', 'Role', true, v => !!roleOf(v) || 'Unknown role. Use a role name from Roles and permissions'], ['dept', 'Department', false, v => !v || deptOk(v) || 'Unknown department'], ['desig', 'Designation', false]],
      exists: r => A.S.staff.some(s => s.email === String(r.email).trim().toLowerCase()),
      put(r) { const m = String(r.email).trim().toLowerCase(), x = A.S.staff.find(s => s.email === m); const o = { name: String(r.name).trim(), email: m, role: roleOf(r.role).id, dept: r.dept ? deptName(r.dept) : '', desig: String(r.desig || '').trim() }; if (x) Object.assign(x, o); else { A.S.staff.push({ id: A.uid('u'), ...o, active: true, mfa: true, pw: 'admin123', created: A.day(0), last: '' }); A.mail('staffWelcome', o.name, null, { role: roleOf(r.role).name, email: m }); } },
      sample: [['Full name', 'Email', 'Role', 'Department', 'Designation'], ['Ms. Neelam Rawat', 'neelam.rawat@aiims.example', 'Research Cell Administrator', '', 'Assistant, Research Cell'], ['Prof. Sanjay Arora', 'hod.surgery@aiims.example', 'Head of Department', 'General Surgery', 'Professor and Head'], ['Dr. Ira Kaul', 'ira.kaul@aiims.example', 'Statistician', '', 'Biostatistician'], ['Mr. Deepak Singh', 'deepak.singh@aiims', 'Research Cell Administrator', '', 'Data entry operator']]
    }
  };
  let IM = { t: 'dean', step: 1 };
  const norm = s => String(s).toLowerCase().replace(/[^a-z]/g, '');

  A.pages.import = {
    title: 'Bulk import', group: 'Administration', perm: 'import.view',
    render([t]) {
      if (t && A.TARGETS[t] && IM.t !== t && IM.step === 1) IM.t = t;
      const T = A.TARGETS[IM.t], C = A.can('import.create');
      const steps = ['Upload', 'Map columns', 'Validate', 'Done'];
      let body = '';
      if (IM.step === 1) body = A.card('1. Choose what to import and the file', `<div class="stack"><div class="g3">${Object.entries(A.TARGETS).map(([k, x]) => `<button class="role-card" data-act="imT" data-v="${k}" ${IM.t === k ? 'aria-current="true"' : ''}><b class="serif" style="font-size:16px">${esc(x.n)}</b><span class="sm mut">Columns: ${x.fields.map(f => f[1] + (f[2] ? '' : ' (optional)')).join(', ')}</span></button>`).join('')}</div>
        ${C ? `<label class="drop" id="drop" for="imfile">${A.ic('upload', 'width="32" height="32"')}<b>Drop an Excel or CSV file here, or choose a file</b><span class="sm mut">.xlsx, .xls or .csv · first sheet, first row as headers</span><input type="file" id="imfile" accept=".xlsx,.xls,.csv" hidden></label>
        <div class="acts">${A.btn('Download the Excel template', 'imTpl', '', 'ghost', 'dl')}${A.btn('Try with a sample file', 'imSample', '', 'ghost', 'file')}<span class="sm mut">The sample includes some rows with errors so you can see the validation report.</span></div>` : '<div class="note info">Your role can see import history but cannot run imports.</div>'}</div>`);
      if (IM.step === 2) body = A.card('2. Match the columns in your file', `<form class="stack" data-form="imMap" novalidate><p class="sm">File <b>${esc(IM.file)}</b> · ${A.plural(IM.rows.length, 'row')} · ${IM.headers.length} columns. We matched the columns we could recognise.</p><div class="tw"><table class="t"><thead><tr><th>Portal field</th><th>Column in your file</th><th>First value</th></tr></thead><tbody>${T.fields.map(([k, l, req]) => `<tr><td><b class="b">${esc(l)}</b>${req ? ' <span class="chip bad plain">Required</span>' : ''}</td><td><select class="in" name="${k}" data-pv="${k}">${A.opt(IM.headers.map((h, i) => [i, h]), IM.map[k], '— Not in file —')}</select></td><td class="sm mut" id="pv-${k}">${esc(IM.map[k] !== '' && IM.map[k] != null ? IM.rows[0]?.[IM.map[k]] : '')}</td></tr>`).join('')}</tbody></table></div><div class="acts">${A.btn('Back', 'imBack', '', 'ghost')}<button class="btn">Validate rows</button></div></form>`);
      if (IM.step === 3) {
        const R = IM.report, ok = R.filter(r => !r.err.length), bad = R.filter(r => r.err.length), dup = ok.filter(r => r.dup);
        body = `<div class="kpis" style="margin-bottom:18px">${A.kpi('Rows in file', R.length)}${A.kpi('Ready', ok.length - dup.length, 'New records', { dot: 'var(--ok)' })}${A.kpi('Already exist', dup.length, 'Update or skip', { dot: 'var(--warn)' })}${A.kpi('Errors', bad.length, 'Will not be imported', { dot: 'var(--bad)' })}</div>`
          + A.card('3. Validation report', A.table({ id: 'imrep', rows: R, size: 25, cols: [{ l: 'Row', v: r => r.i, r: r => r.i }, ...A.TARGETS[IM.t].fields.map(([k, l]) => ({ l, r: r => esc(r.v[k]) })), { l: 'Result', v: r => r.err.length ? 2 : r.dup ? 1 : 0, r: r => r.err.length ? `<span class="chip bad">Error</span><br><span class="xs" style="color:var(--bad)">${esc(r.err.join('; '))}</span>` : r.dup ? `<span class="chip warn">${esc(r.dup)}</span>` : A.chip('Ready', 'ok') }] }), { p0: true, acts: bad.length ? A.btn('Download error report', 'imErr', '', 'ghost sm', 'dl') : '' })
          + `<form class="card" data-form="imRun" novalidate style="margin-top:18px"><div class="card-b acts" style="justify-content:space-between"><span class="stack" style="gap:6px"><label class="ck"><input type="checkbox" name="upd"> Update records that already exist (otherwise they are skipped)</label>${A.TARGETS[IM.t].runOpt || ''}</span><div class="acts">${A.btn('Back', 'imBack', '', 'ghost')}<button class="btn gold" ${ok.length ? '' : 'disabled'}>Import ${ok.length} valid rows</button></div></div></form>`;
      }
      if (IM.step === 4) body = A.card('4. Import complete', `<div class="stack"><div class="note ok"><h3>${A.plural(IM.done.added, 'record')} added, ${IM.done.updated} updated, ${IM.done.skipped} skipped, ${IM.done.errors} rows with errors not imported.</h3>${IM.done.inv ? `<span>${A.plural(IM.done.inv, 'invitation email')} sent. Track them on the Student enrolment page.</span>` : ''}</div><div class="acts">${A.btn('Import another file', 'imReset', '', 'ghost')}<a class="btn" href="${IM.t === 'dean' ? '#master/dean' : IM.t === 'students' ? '#enrol' : IM.t === 'faculty' ? '#master/faculty' : '#users'}">See the records</a></div></div>`);
      const hist = A.table({ id: 'imhist', rows: A.S.imports, size: 8, empty: 'No imports yet', cols: [{ l: 'When', v: h => h.d, r: h => A.fmtT(h.d) }, { l: 'Type', r: h => esc(A.TARGETS[h.t]?.n) }, { l: 'File', r: h => esc(h.file) }, { l: 'Added', r: h => h.added }, { l: 'Updated', r: h => h.updated }, { l: 'Skipped', r: h => h.skipped }, { l: 'Errors', r: h => h.errors ? `<span style="color:var(--bad)">${h.errors}</span>` : 0 }, { l: 'By', r: h => esc(h.by) }] });
      return A.ph('Administration', 'Bulk Excel import', 'Import the Dean’s list, faculty or staff accounts from Excel. Every row is validated and duplicates are detected before anything is saved.')
        + `<ol class="steps">${steps.map((s, i) => `<li class="${i + 1 === IM.step ? 'on' : i + 1 < IM.step ? 'done' : ''}">${i + 1 < IM.step ? '✓' : i + 1}. ${s}</li>`).join('')}</ol>` + body + '<div style="height:18px"></div>' + A.card('Import history', hist, { p0: true });
    },
    mount() {
      const inp = A.$('#imfile'), dz = A.$('#drop');
      if (inp) { inp.onchange = () => inp.files[0] && readFile(inp.files[0]); ['dragover', 'dragenter'].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.add('on'); })); ['dragleave', 'drop'].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.remove('on'); })); dz.addEventListener('drop', ev => ev.dataTransfer.files[0] && readFile(ev.dataTransfer.files[0])); }
      A.$$('[data-pv]').forEach(s => s.onchange = () => { A.$('#pv-' + s.dataset.pv).textContent = s.value === '' ? '' : IM.rows[0]?.[s.value] ?? ''; });
    }
  };
  function load(name, aoa) {
    aoa = aoa.filter(r => r.some(c => String(c ?? '').trim() !== ''));
    if (aoa.length < 2) return A.toast('The file has no data rows', true);
    const T = A.TARGETS[IM.t]; IM.file = name; IM.headers = aoa[0].map(String); IM.rows = aoa.slice(1); IM.map = {};
    T.fields.forEach(([k, l]) => { const i = IM.headers.findIndex(h => norm(h) === norm(l) || norm(h).includes(norm(l)) || norm(l).includes(norm(h)) && norm(h).length > 3); IM.map[k] = i < 0 ? '' : i; });
    IM.step = 2; A.render();
  }
  function parseCsv(t) { const rows = []; let r = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; } else if (ch === '"') q = true; else if (ch === ',') { r.push(c); c = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; r.push(c); rows.push(r); r = []; c = ''; } else c += ch; } if (c || r.length) { r.push(c); rows.push(r); } return rows; }
  function readFile(f) {
    if (f.size > 5e6) return A.toast('The file is larger than 5 MB', true);
    const rd = new FileReader();
    if (/\.csv$/i.test(f.name)) { rd.onload = () => load(f.name, parseCsv(String(rd.result).replace(/^\ufeff/, ''))); rd.readAsText(f); }
    else { if (!window.XLSX) return A.toast('The Excel reader could not load. Save the file as CSV and try again.', true); rd.onload = () => { const wb = XLSX.read(rd.result, { type: 'array' }); load(f.name, XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' })); }; rd.readAsArrayBuffer(f); }
  }
  A.readSheet = (f, cb) => { if (f.size > 5e6) return A.toast('The file is larger than 5 MB', true); const rd = new FileReader(); if (/\.csv$/i.test(f.name)) { rd.onload = () => cb(f.name, parseCsv(String(rd.result).replace(/^\ufeff/, ''))); rd.readAsText(f); } else { if (!window.XLSX) return A.toast('The Excel reader could not load. Save the file as CSV and try again.', true); rd.onload = () => { const wb = XLSX.read(rd.result, { type: 'array' }); cb(f.name, XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' })); }; rd.readAsArrayBuffer(f); } };
  A.act.imT = t => { IM = { t, step: 1 }; A.render(); };
  A.act.imSample = () => load(`sample-${IM.t}.xlsx`, A.TARGETS[IM.t].sample);
  A.act.imTpl = () => { const T = A.TARGETS[IM.t]; A.toExcel(`template-${IM.t}`, [{ name: 'Data', head: T.fields.map(f => f[1]), rows: [T.sample[1]] }, { name: 'Instructions', head: ['Column', 'Required', 'Rule'], rows: T.fields.map(([, l, r]) => [l, r ? 'Yes' : 'No', l === 'Department' ? 'One of: ' + A.S.m.depts.map(d => d.n).join(', ') : l === 'Role' ? 'One of: ' + A.S.roles.map(x => x.name).join(', ') : l === 'Enrolment number' ? 'Format PG2026-0001' : '']) }]); };
  A.act.imBack = () => { IM.step = Math.max(1, IM.step - 1); A.render(); };
  A.act.imReset = () => { IM = { t: IM.t, step: 1 }; A.render(); };
  A.form.imMap = (f, d) => {
    const T = A.TARGETS[IM.t], miss = T.fields.filter(([k, , req]) => req && d[k] === '');
    if (miss.length) return A.invalid(f, Object.fromEntries(miss.map(([k]) => [k, 'Choose a column for this required field'])));
    IM.map = Object.fromEntries(T.fields.map(([k]) => [k, d[k]]));
    const seen = new Map(), seenE = new Map();
    IM.report = IM.rows.map((row, i) => {
      const v = Object.fromEntries(T.fields.map(([k]) => [k, IM.map[k] === '' ? '' : String(row[IM.map[k]] ?? '').trim()])), err = [];
      T.fields.forEach(([k, l, req, fn]) => { if (req && !v[k]) err.push(l + ' is missing'); else if (v[k] && fn) { const r = fn(v[k]); if (r !== true) err.push(r); } });
      const key = String(v[T.key]).toLowerCase(); let dup = '';
      if (key && seen.has(key)) err.push(`Duplicate of row ${seen.get(key)} in this file`); else if (key) seen.set(key, i + 2);
      if (!err.length && T.check) { const c = T.check(v, seenE); if (c) err.push(c); else seenE.set(String(v.email).trim().toLowerCase(), i + 2); }
      if (!err.length && T.exists(v)) dup = 'Already exists';
      return { i: i + 2, v, err, dup };
    });
    IM.step = 3; A.render();
  };
  A.act.imErr = () => A.toExcel('import-errors', [{ name: 'Errors', head: ['Row', ...A.TARGETS[IM.t].fields.map(f => f[1]), 'Errors'], rows: IM.report.filter(r => r.err.length).map(r => [r.i, ...A.TARGETS[IM.t].fields.map(([k]) => r.v[k]), r.err.join('; ')]) }]);
  A.form.imRun = (f, d) => {
    if (!A.can('import.create')) return;
    const T = A.TARGETS[IM.t], ok = IM.report.filter(r => !r.err.length); let added = 0, updated = 0, skipped = 0; IM.inv = 0;
    ok.forEach(r => { if (r.dup && !d.upd) { skipped++; return; } const res = T.put(r.v, !!r.dup, d); if (res === 'skip') skipped++; else r.dup ? updated++ : added++; });
    IM.done = { added, updated, skipped, errors: IM.report.length - ok.length, inv: IM.inv };
    A.S.imports.unshift({ d: A.stamp(), t: IM.t, file: IM.file, ...IM.done, by: A.me().name });
    A.log(`Bulk import of ${T.n}: ${added} added, ${updated} updated, ${skipped} skipped, ${IM.done.errors} errors${IM.inv ? `, ${IM.inv} invitations sent` : ''} (${IM.file})`);
    IM.step = 4; A.after('Import complete');
  };
})(window.A);
