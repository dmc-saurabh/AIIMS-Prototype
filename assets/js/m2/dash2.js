/* Module 2 dashboards: one per role. The Research Cell view is in pages-insight.js */
(function (A) {
  'use strict';
  const { esc, fmt } = A;
  const short = n => n.replace(/^(Dr|Prof|Mr|Ms)\.?\s+/, '');
  const hello = () => { const h = new Date().getHours(); return `${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, ${esc(short(A.me().name))}`; };
  const head = (sub, acts = '') => A.ph('Faculty research', hello(), sub, acts);
  const K = L => `<div class="kpis gapb">${L.filter(Boolean).map(([k, v, d, o]) => A.kpi(k, v, d || '', o || {})).join('')}</div>`;
  const list = (L, empty, sub) => L.length ? `<ul class="rows line">${L.join('')}</ul>` : A.empty(empty, sub || '');
  const li = (ic, cls, title, meta, btn = '') => `<li><span class="ic ${cls}">${A.ic(ic)}</span><div class="body"><b>${title}</b><span class="meta">${meta}</span></div>${btn}</li>`;
  const go = (href, l = 'Open', cls = 'ghost') => `<a class="btn ${cls} sm" href="${href}">${l}</a>`;
  const cols = (m, s) => `<div class="main-side"><div class="stack">${m}</div><div class="stack">${s}</div></div>`;
  const when = d => `<span class="${A.until(d) < 0 ? 'late' : ''}">${A.dueTxt(d)}</span>`;
  const RED = 'var(--bad)', AMB = 'var(--amb)', OK = 'var(--ok)';
  const plink = p => `<a href="#project/${p.key}">${esc(p.title)}</a>`;
  const report = () => A.can('rreports.export') ? A.btn('Quarterly report', 'qReport', '', '', 'pdf') : '';

  const M = {
    leadership() {
      const P = A.dashF(A.pvisible()), act = P.filter(A.active), F = act.filter(p => p.fund.sanctioned).map(A.fundCalc), s = k => F.reduce((a, x) => a + x[k], 0), up = act.flatMap(p => p.acts.filter(a => a.esc && !a.closed).map(a => [p, a]));
      return head('Research across the institute.', report()) + A.dashFilters() + A.dashTiles(P)
        + cols(A.stageCard(act) + A.deptCard(P) + A.card('Escalated to you', list(up.map(([p, a]) => li('alert', 'bad', esc(a.issue), `${esc(p.title)}<br>${esc(a.action)}. ${esc(a.owner)}, due ${fmt(a.due)}`, go(`#project/${p.key}/actions`))), 'No open escalations')),
          A.card('RAG status', A.ragDonut(act)) + A.card('Key actions', A.keyQueue(P, A.pqueue(P))) + A.card('Funding', A.dl([['Sanctioned', A.lakh(s('sanctioned'))], ['Received', A.lakh(s('released'))], ['Utilised', `${A.lakh(s('spent'))}${s('released') ? `, ${Math.round(s('spent') / s('released') * 100)}%` : ''}`]])) + A.card('Outputs', A.dl([['Publications', P.flatMap(p => p.pubs).filter(o => o.status === 'Published').length + ' published'], ['IPR records', P.flatMap(p => p.ipr).length]])));
    },
    hod() {
      const u = A.me(), P = A.pvisible(), act = P.filter(A.active), qv = act.flatMap(p => p.qs.filter(q => q.s === 'hod').map(q => [p, q])), cv = act.filter(p => p.closure?.s === 'requested'), n = qv.length + cv.length;
      return head(`${esc(u.dept || 'Your department')}. ${n ? A.plural(n, 'item') + ' waiting for your verification.' : 'Nothing is waiting for your verification.'}`) + A.dashTiles(P)
        + cols(A.card('Waiting for your verification', list([...qv.map(([p, q]) => li('chart', 'gold', `Quarterly update ${esc(q.q)}`, `${esc(p.pi)} · ${esc(p.title)}<br>Submitted ${fmt(q.d)}`, `<button class="btn sm" data-act="pQView" data-v="${p.key}|${esc(q.q)}">Verify</button>`)), ...cv.map(p => li('cert', 'gold', 'Closure request', `${esc(p.pi)} · ${esc(p.title)}`, `<button class="btn sm" data-act="pCloseHod" data-v="${p.key}">Verify</button>`))], 'Nothing to verify'))
          + A.card('Projects in the department', list(act.map(p => li('book', '', plink(p), `${esc(p.pi)} · ${esc(A.WF[A.wf(p)])} · ${esc(A.pStage(p))}`, `<div class="acts tight">${A.ragChip(A.rag(p).k, 1)}${A.riskChip(p)}</div>`)), 'No active projects')),
          A.card('RAG status', A.ragDonut(act)) + A.card('Key actions', A.keyQueue(P, A.pqueue(P))));
    },
    faculty() {
      const u = A.me().name, P = A.pvisible().filter(p => !p.archived), act = P.filter(p => !p.closed), Q = A.myQueue(P), sup = A.S.sup.filter(t => t.by === u && t.s !== 'Closed');
      const T = Q.map(x => ({ t: x.issue, p: x.p, d: x.due, h: A.qHref(x), b: x.act, bad: x.prio === 'High' }));
      act.filter(p => p.sub === 'draft' && A.pcan(p, 'project.submit')).forEach(p => T.push({ t: 'Finish the submission', p, d: '', h: '#newproject/' + p.key, b: 'Continue' }));
      act.filter(p => p.cois.some(c => c.n === u && !c.signed)).forEach(p => T.unshift({ t: 'Sign the Investigator Agreement', p, d: '', h: '#project/' + p.key, b: 'Sign' }));
      act.forEach(p => { const q = A.qOpen(p); if (q && !q.have && A.until(q.due) >= 0 && A.pcan(p, 'quarterly.submit')) T.push({ t: `Quarterly update ${q.q}`, p, d: q.due, h: `#project/${p.key}/quarterly`, b: 'Fill in' }); });
      const n = T[0], f = n?.p || act[0];
      const band = `<header class="phero"><div class="ph-t"><div><span class="eyebrow">${n ? 'Next for you' : 'Faculty research'}</span><h1>${n ? esc(n.t) : hello()}</h1><p>${f ? `${esc(f.title)}${n?.d ? `, ${A.dueTxt(n.d)}` : ''}` : 'Register your first project to begin.'}</p></div><div class="acts">${n ? `<a class="btn" href="${n.h}">Open this task</a>` : ''}${A.can('project.create') ? `<a class="btn ${n ? 'ghost' : ''}" href="#newproject">${A.ic('plus')}New project</a>` : ''}</div></div>${f ? A.wfRoute(f) : ''}</header>`;
      return band + cols(A.card('Your to-do list', list(T.slice(0, 8).map(x => li(x.bad ? 'alert' : 'clock', x.bad ? 'bad' : '', esc(x.t), `${esc(x.p.title)}${x.d ? `<br>${when(x.d)}` : ''}`, go(x.h))), 'You are up to date', 'Updates, milestones, certificates and renewals appear here when they are due'), { sub: T.length ? A.plural(T.length, 'item') : '', acts: T.length > 8 ? '<a class="link sm" href="#actions">See all</a>' : '' })
        + A.card('My projects', act.length ? `<div class="pcards">${act.map(p => `<a class="pcard" href="#project/${p.key}"><span class="xs mut">${esc(p.id)} · ${p.pi === u ? 'Principal investigator' : 'Co-investigator'}</span><b>${esc(p.title)}</b><span class="acts tight">${A.pStatus(p)}${p.appr ? A.ragChip(A.rag(p).k) : ''}${A.riskChip(p)}</span><span class="sm mut">${esc(A.pStage(p))}, stage ${p.rs + 1} of 12</span>${A.pMini(p)}</a>`).join('')}</div>` : A.empty('No active projects'), { acts: '<a class="link sm" href="#projects">See all</a>' }),
        A.card('Support requests', list(sup.map(t => li('inbox', '', esc(t.subj), `${esc(t.s)}${t.to ? ', with ' + esc(t.to) : ', not assigned yet'}`, `<button class="btn ghost sm" data-act="supOpen" data-v="${esc(t.no)}">Open</button>`)), 'No open requests', 'Ask for help with statistics, grants, ethics or data'), { acts: A.can('support.create') ? A.btn('New request', 'supNew', '', 'ghost sm') : '' })
        + A.card('How your project is tracked', '<ul class="keys"><li><b>Workflow status</b>Where the project is, from Initiated to Completed. The portal sets it.</li><li><b>Research stage</b>What the team is working on. You report it in each quarterly update.</li><li><b>RAG status</b>Green, Amber or Red. The Research Cell sets it when it validates your update.</li></ul>'));
    },
    reviewer() {
      const u = A.me().name, P = A.pvisible().filter(p => p.rev?.m.includes(u)), wait = P.filter(p => A.step(p) === 'review' && A.frcPend(p).includes(u)), dec = P.flatMap(p => Object.entries(p.rev.dec).filter(([, o]) => o[u]).map(([v, o]) => [p, +v, o[u]])).reverse(), pres = P.filter(p => A.step(p) === 'pres' && p.rev.presD);
      return head(wait.length ? `${A.plural(wait.length, 'project')} waiting for your review.` : 'No project is waiting for your review.')
        + cols(A.card('Waiting for your review', list(wait.map(p => li('review', 'gold', esc(p.title), `${esc(p.id)} · version ${A.pv(p)} · waiting ${A.plural(A.since(A.revIn(p)), 'day')}`, go('#frcreview/' + p.key, 'Review', ''))), 'Nothing is waiting for you'))
          + A.card('Your decisions', list(dec.slice(0, 8).map(([p, v, k]) => li(k === 'approve' ? 'check' : 'file', k === 'approve' ? 'ok' : 'warn', esc(p.title), `Version ${v}: ${{ approve: 'recommended', revise: 'revision requested', present: 'presentation requested' }[k]}`, go(`#frcreview/${p.key}/${v}`, 'View'))), 'No decisions yet')),
          (pres.length ? A.card('Presentations', list(pres.map(p => li('cal', '', `${fmt(p.rev.presD)}, ${esc(p.rev.presT)}`, `${esc(p.title)}<br>${esc(p.rev.presV)}`)), '')) : '') + A.card('How a review works', `<ul class="keys"><li><b>1. Declare any conflict</b>You see the documents after this.</li><li><b>2. Read and comment</b>Comments stay with the version you read.</li><li><b>3. Decide</b>Recommend, ask for a revision, or ask for a presentation.</li></ul><p class="sm mut gapt">Other members appear as Reviewer 1, 2 and 3. Reminders go out on days ${A.revDays().join(', ')}.</p>`));
    },
    finance() {
      const P = A.pvisible().filter(A.active), F = P.filter(p => p.fund.sanctioned).map(p => [p, A.fundCalc(p)]), s = k => F.reduce((a, [, x]) => a + x[k], 0), toS = P.filter(p => p.appr && !p.fund.sanctioned && p.stages[3].s !== 'na'), inst = P.flatMap(p => p.fund.inst.filter(i => !i.rel && A.until(i.due) <= 30).map(i => [p, i])), uc = P.flatMap(p => p.fund.uc.filter(x => (!x.sub && A.until(x.due) <= 30) || (x.sub && !x.ok)).map(x => [p, x]));
      return head('Grants, instalments and utilisation certificates.', A.exportBtns('fund|funding.export'))
        + K([['Sanctioned', A.lakh(s('sanctioned')), A.plural(F.length, 'project')], ['Received', A.lakh(s('released')), `${A.lakh(s('ytr'))} yet to be released`], ['Utilised', A.lakh(s('spent')), `${s('released') ? Math.round(s('spent') / s('released') * 100) : 0}% of received`], ['UC/SE overdue', uc.filter(([, x]) => !x.sub && A.until(x.due) < 0).length, '', { dot: RED }]])
        + cols(A.card('Sanctions to record', list(toS.map(p => li('box', 'gold', plink(p), `${esc(p.ag)} · ${A.inr(p.amt)} requested`, A.btn('Record', 'pSanction', p.key, 'sm'))), 'No sanction waiting')) + A.card('Utilisation certificates (UC/SE)', list(uc.map(([p, x]) => li('file', !x.sub && A.until(x.due) < 0 ? 'bad' : '', plink(p), `${esc(x.per)} · ${x.sub ? 'submitted ' + fmt(x.sub) : when(x.due)}`, x.sub ? A.btn('Accept', 'pUcOk', p.key + '|' + x.per, 'sm') : go(`#project/${p.key}/funding`))), 'Nothing due in 30 days')),
          A.card('Instalments due', list(inst.map(([p, i]) => li('clock', '', `Instalment ${i.n}, ${A.inr(i.amt)}`, `${plink(p)}<br>${when(i.due)}`, A.btn('Received', 'pInst', p.key + '|' + i.n, 'ghost sm'))), 'No instalment due')));
    },
    support() {
      const u = A.me().name, T = A.mySup(), open = T.filter(t => t.s !== 'Closed');
      return head(open.length ? `${A.plural(open.length, 'open request')} assigned to you.` : 'You have no open requests.', '<a class="btn" href="#support">Open the board</a>')
        + K([['Open', open.filter(t => t.s === 'Open').length], ['In progress', open.filter(t => t.s === 'In progress').length], ['Overdue', open.filter(t => A.until(t.due) < 0).length, '', { dot: RED }], ['Closed', T.length - open.length, '', { dot: OK }]])
        + A.card('Your requests', list(open.sort((a, b) => a.due < b.due ? -1 : 1).map(t => li('inbox', A.until(t.due) < 0 ? 'bad' : '', esc(t.subj), `${esc(t.cat)} · ${esc(t.by)}<br>${when(t.due)}`, `<button class="btn sm" data-act="supOpen" data-v="${esc(t.no)}">Work on it</button>`)), 'Nothing assigned to you', 'The Research Cell assigns requests'));
    },
    ethics() {
      const P = A.pvisible().filter(A.active), W = +A.S.rm.rag.ethicsWarn, pend = P.filter(p => p.appr && p.eth && !p.ethics.length), exp = P.filter(p => A.ethicsNow(p) && A.until(A.ethicsNow(p).exp) <= W);
      return head('Ethics approvals for research projects.', '<a class="btn" href="#ethics">Ethics register</a>')
        + K([['Approval pending', pend.length], ['Expired', exp.filter(p => A.until(A.ethicsNow(p).exp) < 0).length, 'Recruitment must pause', { dot: RED }], [`Expiring in ${W} days`, exp.filter(p => A.until(A.ethicsNow(p).exp) >= 0).length, '', { dot: AMB }], ['Registration pending', P.filter(p => p.appr && p.reg && !p.regn).length]])
        + `<div class="g2">${A.card('Waiting for approval', list(pend.map(p => li('shield', 'gold', plink(p), `${esc(p.pi)} · ${esc(p.eth)}`, A.btn('Record', 'pEthics', p.key, 'sm'))), 'Nothing waiting'))}${A.card('Renewals', list(exp.map(p => { const e = A.ethicsNow(p); return li('alert', A.until(e.exp) < 0 ? 'bad' : 'warn', plink(p), `${esc(e.no)}<br>${when(e.exp)}`, A.btn('Record renewal', 'pEthics', p.key, 'ghost sm')); }), 'No renewal due'))}</div>`;
    }
  };
  M.rrb = M.leadership;
  A.act.goSupport = () => A.go('support');
  const office = A.pages.rdash.render;
  A.pages.rdash.render = function (args) { return (M[A.dashOf()] || office).call(this, args); };
})(window.A);
