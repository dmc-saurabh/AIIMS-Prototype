/* Thesis registry: filters, drill-down, bulk assignment and export */
(function (A) {
  'use strict';
  const { esc, fmt } = A;
  A.EXPORTS = {};
  A.act.export = v => { const [k, kind] = v.split('|'), x = A.EXPORTS[k](); if (kind === 'pdf') A.toPdf(x.title, x.head, x.rows, x.sub); else A.toExcel(x.file || x.title.toLowerCase().replace(/\W+/g, '-'), [{ name: x.title, head: x.head, rows: x.rows }]); };

  const filtered = () => {
    const f = A.F.theses ||= {}, q = (f.q || '').toLowerCase();
    return A.visible().filter(t =>
      (f.arch === true ? t.archived : !t.archived) &&
      (!f.dept || t.dept === f.dept) && (!f.com || (f.com === '-' ? !t.committee : t.committee === f.com)) &&
      (f.stage === undefined || f.stage === '' || (+f.stage === 10 ? t.step >= 10 : t.step === +f.stage)) &&
      (!f.grp || A.GROUPS[f.grp][1](t)) && (!f.batch || t.batch.startsWith(f.batch)) && (!f.guide || t.guide === f.guide) &&
      (!f.hl || A.health(t).k === f.hl) && (!f.from || A.dOf(t.upd) >= f.from) && (!f.to || A.dOf(t.upd) <= f.to) &&
      (!q || [t.id, t.en, t.name, t.title, t.guide, t.coguide].join(' ').toLowerCase().includes(q)));
  };
  A.EXPORTS.theses = () => ({ title: 'Thesis register', sub: filterTxt(), head: ['Thesis ID', 'Enrolment', 'Student', 'Course', 'Batch', 'Department', 'Guide', 'Co-guide', 'Title', 'Committee', 'Stage', 'Status', 'Health', 'Protocol version', 'Last change', 'RRB no.', 'IEC no.', 'Certificate'], rows: filtered().map(t => [t.id, t.en, t.name, t.course, t.batch, t.dept, t.guide, t.coguide, t.title, t.committee, A.stage(t), t.step >= 10 ? 'Complete' : A.LAB[t.ss], A.health(t).t, A.nv(t), fmt(t.upd), t.rrb?.no, t.iec?.no, t.cert?.no]) });
  const filterTxt = () => { const f = A.F.theses || {}; const p = []; if (f.grp) p.push(A.GROUPS[f.grp][0]); if (f.dept) p.push(f.dept); if (f.com) p.push(f.com === '-' ? 'No committee' : 'Committee ' + f.com); if (f.stage !== undefined && f.stage !== '') p.push(+f.stage === 10 ? 'Completed' : A.STEPS[f.stage].name); if (f.q) p.push(`“${f.q}”`); return p.length ? 'Filters: ' + p.join(', ') : 'All theses in view'; };

  A.pages.theses = {
    title: 'All theses', group: 'Thesis workflow', perm: 'thesis.view',
    render() {
      const f = A.F.theses ||= {}, R = filtered(), V = A.visible(), sel = A.F.sel ||= new Set();
      const chips = Object.entries(A.GROUPS).filter(([k]) => ['assign', 'review', 'pres', 'appr', 'prog', 'final', 'done', 'red'].includes(k));
      const tiles = `<div class="kpis" style="margin-bottom:18px">${A.kpi('All', V.filter(t => !t.archived).length, 'In your scope', { act: 'grp', val: '', pressed: !f.grp })}${chips.map(([k, [l, fn]]) => A.kpi(l, V.filter(t => !t.archived && fn(t)).length, '', { act: 'grp', val: k, pressed: f.grp === k, dot: k === 'red' ? 'var(--bad)' : '' })).join('')}</div>`;
      const bulk = A.can('committee.edit') && sel.size ? `<div class="note gold" style="margin:14px 18px 0;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><span><b>${sel.size} selected.</b> Assign them to a committee in one step.</span><span class="acts">${Object.keys(A.S.m.com).map(c => `<button class="btn sm" data-act="bulkAssign" data-v="${c}">Committee ${c}</button>`).join('')}<button class="btn ghost sm" data-act="clearSel">Clear</button></span></div>` : '';
      const canSel = A.can('committee.edit');
      const cols = [
        ...(canSel ? [{ l: '', r: t => t.step === 1 && t.ss === 'review' ? `<input type="checkbox" data-sel="${t.en}" ${sel.has(t.en) ? 'checked' : ''} aria-label="Select ${esc(t.name)}" style="width:16px;height:16px;accent-color:var(--navy-700)">` : '', cls: 'width:36px' }] : []),
        { l: 'Student', v: t => t.name, r: t => `<a href="#thesis/${t.en}">${A.who(t.name, t.id)}</a>` },
        { l: 'Title', v: t => t.title, r: t => `<span style="display:block;max-width:340px">${esc(t.title) || '<span class="mut">Not submitted</span>'}</span><span class="mut sm">${esc(t.dept)} · Guide ${esc(t.guide || '—')}</span>` },
        { l: 'Committee', v: t => t.committee, r: t => t.committee ? A.chip('Committee ' + t.committee, 'navy plain') : '<span class="mut">—</span>' },
        { l: 'Stage', v: t => t.step, r: t => `<div style="display:grid;gap:4px"><span class="sm b">${esc(A.stage(t))}</span>${A.miniTrack(t)}</div>` },
        { l: 'Status', v: t => t.ss, r: t => A.ssChip(t) },
        { l: 'Health', v: t => ({ red: 0, amber: 1, green: 2, grey: 3 })[A.health(t).k], r: t => A.hChip(t) },
        { l: 'Last change', v: t => t.upd, r: t => `<span class="nowrap">${fmt(t.upd)}</span><br><span class="mut xs">${A.ago(t.upd)}</span>` }];
      const batches = [...new Set(A.S.th.map(t => t.batch.slice(0, 4)))].sort().reverse();
      return A.ph('Thesis workflow', 'All theses', 'Every thesis in your scope. Select a tile to filter, or a row to open the record.',
        (A.can('thesis.create') ? `<button class="btn ghost" data-act="newThesis">${A.ic('plus')}Add on behalf of a student</button>` : '') + A.exportBtns('theses|thesis.export'))
        + tiles + `<section class="card"><div class="filters">
          <div class="f search">${A.ic('search')}<input data-f="theses.q" value="${esc(f.q || '')}" placeholder="Search by name, ID, enrolment, title or guide" aria-label="Search theses"></div>
          ${A.fld('Department', `<select data-f="theses.dept">${A.opt(A.S.m.depts.map(d => d.n), f.dept, 'All departments')}</select>`)}
          ${A.fld('Committee', `<select data-f="theses.com">${A.opt([...Object.keys(A.S.m.com).map(c => [c, 'Committee ' + c]), ['-', 'Not assigned']], f.com, 'Any')}</select>`)}
          ${A.fld('Stage', `<select data-f="theses.stage">${A.opt([...A.STEPS.map((s, i) => [i, s.name]).slice(1), [10, 'Completed']], f.stage, 'Any stage')}</select>`)}
          ${A.fld('Batch', `<select data-f="theses.batch">${A.opt(batches, f.batch, 'All batches')}</select>`)}
          ${A.fld('Last change from', `<input type="date" data-f="theses.from" value="${A.esc(f.from || '')}">`)}${A.fld('Last change to', `<input type="date" data-f="theses.to" value="${A.esc(f.to || '')}">`)}
          ${A.fld('Health', `<select data-f="theses.hl">${A.opt([['red', 'Overdue'], ['amber', 'Needs attention'], ['green', 'On track'], ['grey', 'Closed']], f.hl, 'Any')}</select>`)}
          <label class="ck sm" style="padding-bottom:9px"><input type="checkbox" data-f="theses.arch" ${f.arch ? 'checked' : ''}> Archived</label>
          ${Object.keys(f).some(k => f[k]) ? '<button class="btn ghost sm" data-act="clearF" data-v="theses" style="margin-bottom:3px">Clear filters</button>' : ''}
        </div>${bulk}${A.table({ id: 'theses', cols, rows: R, size: 12, empty: 'No theses match these filters' })}</section>`;
    },
    mount() { A.$$('[data-sel]').forEach(c => c.onchange = () => { const s = A.F.sel; c.checked ? s.add(c.dataset.sel) : s.delete(c.dataset.sel); A.render(); }); }
  };
  A.act.grp = v => { A.F.theses = { ...(A.F.theses || {}), grp: v || undefined }; if (A.TS.theses) A.TS.theses.p = 1; A.render(); };
  A.act.clearF = v => { A.F[v] = {}; A.render(); };
  A.act.clearSel = () => { A.F.sel = new Set(); A.render(); };
  A.act.bulkAssign = c => {
    const L = [...A.F.sel].map(A.byEn).filter(t => t && t.step === 1 && t.ss === 'review');
    A.confirm(`Assign ${A.plural(L.length, 'thesis', 'theses')} to Committee ${c}?`, `Members of Committee ${c} (${A.COM(c).join(', ')}) and the students will get an email.`, () => { L.forEach(t => A.DO.assign(t, c)); A.F.sel = new Set(); A.after(`${A.plural(L.length, 'thesis', 'theses')} assigned to Committee ${c}`); }, { label: 'Assign' });
  };

  /* Add a thesis on behalf of a student who is on the Dean's list */
  A.act.newThesis = () => {
    const free = A.S.dean.filter(d => !A.S.th.some(t => t.en === d.en));
    if (!free.length) return A.toast('Everyone on the Dean’s list already has a thesis record. Add students to the list first.', true);
    A.modal({
      title: 'Add a thesis on behalf of a student', sub: 'Use this for paper submissions. The student can sign in later with their enrolment number.', form: 'newThesis', size: 'wide', body: `<div class="fg">
      ${A.fld('Student from the Dean’s list', A.sel('en', free.map(d => [d.en, `${d.en} · ${d.name} · ${d.dept}`]), '', 'Select a student', 'required'), '', 'w')}
      ${A.fld('Thesis title', A.area('title', '', 'rows="2"'), '', 'w')}
      ${A.fld('Short description', A.area('desc'), '', 'w')}
      ${A.fld('Guide', A.sel('guide', A.S.m.guides.filter(g => g.active).map(g => [g.n, `${g.n} · ${g.dept}`]), '', 'Select'))}
      ${A.fld('Co-guide', A.sel('coguide', A.S.m.guides.filter(g => g.active).map(g => [g.n, `${g.n} · ${g.dept}`]), '', 'None'), 'Optional')}
      ${A.fld('Protocol file name', A.inp('prot', '', 'placeholder="protocol.docx"'), 'Received on paper and scanned')}
      ${A.fld('Presentation file name', A.inp('ppt', '', 'placeholder="presentation.pptx"'))}
      </div>`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Create thesis record</button>'
    });
  };
  A.form.newThesis = (f, d) => {
    if (!A.need(f, d, ['en', 'title', 'guide', 'prot'])) return;
    if (d.coguide && d.coguide === d.guide) return A.invalid(f, { coguide: 'Choose someone other than the guide' });
    const D = A.S.dean.find(x => x.en === d.en), th = A.blank(D, A.S.m);
    Object.assign(th, { title: d.title.trim(), desc: d.desc.trim(), guide: d.guide, coguide: d.coguide || '', ss: 'review' });
    const me = A.me().name;
    th.docs.protocol.push({ v: 1, n: d.prot.trim(), s: '600 KB', d: A.stamp(), by: me + ' (on behalf)' });
    if (d.ppt.trim()) th.docs.ppt.push({ v: 1, n: d.ppt.trim(), s: '2.1 MB', d: A.stamp(), by: me + ' (on behalf)' });
    A.S.th.push(th); A.log('Thesis record created on behalf of the student, protocol version 1 uploaded', th);
    [th.guide, th.coguide].filter(Boolean).forEach(n => A.mail('submitted', n, th, { v: 1 }));
    A.after('Thesis ' + th.id + ' created'); A.go('thesis/' + th.en);
  };
})(window.A);
