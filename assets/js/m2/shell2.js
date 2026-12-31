/* Module 2 shell: navigation by workstream, user menu and collapsible sidebar as in the student portal.
   Everything here applies only while Module 2 is open; Module 1 keeps its own shell. */
(function (A) {
  'use strict';
  const { $, esc } = A, MINI = 'aiims-m2-mini';
  A.NAV2 = [
    ['Overview', [['rdash', 'Dashboard', 'dash', 'project.view'], ['actions', 'Action required', 'alert', 'rag.view'], ['projects', 'Projects', 'book', 'project.view']]],
    ['Approval', [['newproject', 'New project', 'plus', 'project.create'], ['frc', 'Committee review', 'review', 'frc.view']]],
    ['Monitoring', [['quarterly', 'Quarterly updates', 'chart', 'quarterly.view'], ['milestones', 'Milestones', 'list', 'milestone.view']]],
    ['Compliance and funding', [['ethics', 'Ethics and registration', 'shield', 'ethics.view'], ['funding', 'Funding', 'box', 'funding.view']]],
    ['Outputs and support', [['outputs', 'Publications and IPR', 'seal', 'outputs.view'], ['closures', 'Closure and certificates', 'cert', 'closure.view'], ['support', 'Support desk', 'users', 'support.view'], ['rreports', 'Reports', 'list', 'rreports.view']]],
    ['Administration', [['rmaster', 'Research settings', 'db', 'rmaster.view'], ['migration', 'Data migration', 'upload', 'migration.view'], ['emails', 'Emails and reminders', 'mail', 'notification.view'], ['users', 'Users and access', 'users', 'users.view'], ['roles', 'Roles and permissions', 'key', 'roles.view'], ['settings', 'Settings', 'gear', 'settings.view'], ['audit', 'Audit log', 'shield', 'audit.view']]]];
  const wide = () => innerWidth > 1000;
  let ph1;
  function on() {
    const u = A.me(), r = A.route().r, inp = $('#gsearch input');
    ph1 ??= inp.placeholder; inp.placeholder = 'Search projects, investigators, pages';
    const n = A.can('rag.view') ? A.myQueue().length : 0, a = $('#side a[href="#actions"]');
    if (a) { a.querySelector('.cnt')?.remove(); if (n) a.insertAdjacentHTML('beforeend', `<span class="cnt">${n}</span>`); }
    if (r === 'project' || r === 'frcreview') $(`#side a[href="#${r === 'project' ? 'projects' : 'frc'}"]`)?.setAttribute('aria-current', 'page');
    document.querySelectorAll('#side nav a').forEach(x => x.title = x.querySelector('span')?.textContent || '');
    if (!$('#um2')) { $('#top').insertAdjacentHTML('beforeend', '<div id="um2"></div>'); }
    $('#um2').innerHTML = `<button type="button" class="umb" data-act="um2" aria-expanded="false" aria-haspopup="true">${A.av(u.name)}<span><b>${esc(u.name)}</b><small>${esc(A.myRole().name)}</small></span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="umm" hidden><a href="#profile">Profile and security</a><button type="button" data-act="signout">Sign out</button></div>`;
  }
  function off() { $('#um2')?.remove(); if (ph1 !== undefined) $('#gsearch input').placeholder = ph1; }
  const base = A.render;
  A.render = s => {
    base(s); const m2 = !!A.me() && A.mod() === 2;
    document.body.classList.toggle('m2', m2); document.body.classList.toggle('mini', m2 && localStorage.getItem(MINI) === '1');
    m2 ? on() : off();
  };
  const menu = o => { const m = $('#um2 .umm'), b = $('#um2 .umb'); if (m) { m.hidden = !o; b.setAttribute('aria-expanded', o); } };
  A.act.um2 = () => menu($('#um2 .umm').hidden);
  document.addEventListener('click', e => {
    if (!e.target.closest('#um2') || e.target.closest('.umm a')) menu(false);
    if (e.target.closest('#menu') && document.body.classList.contains('m2') && wide()) { e.stopPropagation(); e.preventDefault(); const o = document.body.classList.toggle('mini'); localStorage.setItem(MINI, o ? '1' : '0'); }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
})(window.A);
