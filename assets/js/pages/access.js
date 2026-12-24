/* Users and access, roles and permissions (fully dynamic) */
(function (A) {
  'use strict';
  const { esc, fmt, fmtT } = A;
  const roleN = id => A.S.roles.find(r => r.id === id)?.name || id;

  /* ---------- Users ---------- */
  A.EXPORTS.users = () => ({ title: 'Staff users', head: ['Name', 'Email', 'Role', 'Department', 'Designation', 'Status', 'Last sign-in'], rows: staff().map(s => [s.name, s.email, roleN(s.role), s.dept, s.desig, s.active ? 'Active' : 'Deactivated', fmtT(s.last)]) });
  const staff = () => { const f = A.F.users ||= {}, q = (f.q || '').toLowerCase(); return A.S.staff.filter(s => (!f.r || s.role === f.r) && (!f.s || (f.s === 'on') === s.active) && (!q || (s.name + s.email + s.desig).toLowerCase().includes(q))); };
  A.pages.users = {
    title: 'Users and access', group: 'Administration', perm: 'users.view', crumb: a => a[0] === 'students' ? 'Student accounts' : 'Staff users',
    render([tab = 'staff']) {
      const f = A.F.users ||= {}, E = A.can('users.edit');
      const tabs = `<div class="tabs"><a href="#users/staff" aria-selected="${tab !== 'students'}">Staff users (${A.S.staff.length})</a><a href="#users/students" aria-selected="${tab === 'students'}">Student accounts (${A.S.acc.filter(a => a.role === 'student').length})</a></div>`;
      if (tab === 'students') {
        const L = A.S.acc.filter(a => a.role === 'student');
        return A.ph('Administration', 'Users and access', 'Students create their own accounts with an enrolment number from the Dean’s list.') + tabs + A.card('', A.table({ id: 'stuacc', rows: L, cols: [{ l: 'Student', v: a => a.name, r: a => A.who(a.name, a.mail) }, { l: 'Enrolment', r: a => `<span class="mono">${esc(a.en)}</span>` }, { l: 'Thesis', r: a => { const t = A.byEn(a.en); return t ? `<a href="#thesis/${t.en}">${esc(t.id)}</a>` : '—'; } }, { l: 'Status', r: a => A.chip(a.off ? 'Deactivated' : 'Active', a.off ? 'plain' : 'ok') }, { l: '', r: a => E ? `<div class="acts">${A.btn('Reset password', 'stuPw', a.en, 'ghost sm')}${A.btn(a.off ? 'Reactivate' : 'Deactivate', 'stuOff', a.en, a.off ? 'ghost sm' : 'danger sm')}</div>` : '' }] }), { p0: true });
      }
      const L = staff();
      return A.ph('Administration', 'Users and access', 'Staff accounts and their roles. Access changes take effect at the next page load and are recorded in the audit log.',
        A.exportBtns('users|reports.export') + (A.can('import.create') ? `<a class="btn ghost" href="#import/staff">${A.ic('upload')}Import</a>` : '') + (A.can('users.create') ? A.btn('Add user', 'userDlg', '', '', 'plus') : ''))
        + tabs + `<div class="kpis" style="margin-bottom:18px">${A.kpi('Active users', A.S.staff.filter(s => s.active).length)}${A.kpi('Deactivated', A.S.staff.filter(s => !s.active).length)}${A.kpi('Roles in use', new Set(A.S.staff.map(s => s.role)).size, `of ${A.S.roles.length} roles`)}${A.kpi('Need two-step sign-in', A.S.staff.filter(s => A.S.roles.find(r => r.id === s.role)?.mfa).length)}</div>`
        + `<section class="card"><div class="filters"><div class="f search">${A.ic('search')}<input data-f="users.q" value="${esc(f.q || '')}" placeholder="Search name, email or designation"></div>${A.fld('Role', `<select data-f="users.r">${A.opt(A.S.roles.map(r => [r.id, r.name]), f.r, 'All roles')}</select>`)}${A.fld('Status', `<select data-f="users.s">${A.opt([['on', 'Active'], ['off', 'Deactivated']], f.s, 'Any')}</select>`)}</div>
        ${A.table({ id: 'users', rows: L, click: { act: 'userDlg', v: s => s.id }, cols: [{ l: 'User', v: s => s.name, r: s => A.who(s.name, s.email) }, { l: 'Role', v: s => roleN(s.role), r: s => A.chip(roleN(s.role), 'navy plain') }, { l: 'Department', r: s => esc(s.dept) || '<span class="mut">—</span>' }, { l: 'Two-step', r: s => A.S.roles.find(r => r.id === s.role)?.mfa ? A.chip('Required', 'ok plain') : '<span class="mut sm">No</span>' }, { l: 'Status', v: s => s.active, r: s => A.chip(s.active ? 'Active' : 'Deactivated', s.active ? 'ok' : 'plain') }, { l: 'Last sign-in', v: s => s.last, r: s => s.last ? `<span class="sm">${A.ago(s.last)}</span>` : '<span class="mut sm">Never</span>' }] })}</section>`;
    },
    mount([id]) { if (id && id !== 'staff' && id !== 'students' && A.S.staff.some(s => s.id === id)) A.act.userDlg(id); }
  };
  A.act.userDlg = id => {
    const s = A.S.staff.find(x => x.id === id) || { id: '', name: '', email: '', role: '', dept: '', desig: '', active: true };
    const E = id ? A.can('users.edit') : A.can('users.create'), me = A.me(), ro = E ? '' : 'disabled';
    const log = id ? A.S.audit.filter(a => a.who === s.name).slice(0, 5) : [];
    A.modal({
      title: id ? esc(s.name) : 'Add a staff user', sub: id ? `${esc(s.email)} · created ${fmt(s.created)}` : 'They get an email to set a password.', form: 'user', size: 'wide',
      body: `<input type="hidden" name="id" value="${s.id}"><div class="fg">${A.fld('Full name', A.inp('name', s.name, ro))}${A.fld('Official email', A.inp('email', s.email, 'type="email" ' + ro))}${A.fld('Role', A.sel('role', A.S.roles.map(r => [r.id, r.name]), s.role, 'Select', ro), 'Permissions come from the role')}${A.fld('Department', A.sel('dept', A.S.m.depts.map(d => d.n), s.dept, 'None', ro), 'Needed for department scope')}${A.fld('Designation', A.inp('desig', s.desig, ro), '', 'w')}</div>
        <div id="rolehint"></div>
        ${id ? `<div class="g2">${A.card('Account', A.dl([['Status', A.chip(s.active ? 'Active' : 'Deactivated', s.active ? 'ok' : 'plain')], ['Last sign-in', fmtT(s.last) || 'Never'], ['Committees', A.myComs(s.name).map(c => 'Committee ' + c).join(', ')], ['Guides', A.plural(A.S.th.filter(t => t.guide === s.name || t.coguide === s.name).length, 'student')]]))}${A.card('Recent activity', log.length ? `<ul class="rows" style="margin:-16px -18px">${log.map(a => `<li><div class="body"><span class="sm">${esc(a.act)}</span><span class="meta">${fmtT(a.d)}</span></div></li>`).join('')}</ul>` : '<p class="mut sm">No activity</p>')}</div>` : ''}`,
      foot: (id && E && s.id !== me.id ? `<div class="acts grow">${A.btn('Reset password', 'userPw', s.id, 'ghost sm')}${A.btn('Reset two-step', 'userMfa', s.id, 'ghost sm')}${A.can('users.archive') ? A.btn(s.active ? 'Deactivate' : 'Reactivate', 'userOff', s.id, s.active ? 'danger sm' : 'ghost sm') : ''}${A.can('roles.edit') && s.active ? A.btn('View as this user', 'viewAs', s.id, 'ghost sm', 'eye') : ''}</div>` : '<span class="grow"></span>') + `<button type="button" class="btn ghost" data-act="close">Close</button>${E ? '<button class="btn">Save</button>' : ''}`
    });
    const sel = A.$('#dlg [name=role]'), hint = () => { const r = A.S.roles.find(x => x.id === sel.value); A.$('#rolehint').innerHTML = r ? `<div class="note info sm"><b>${esc(r.name)}</b><span>${esc(r.desc)} Scope: ${A.SCOPES[r.scope][0].toLowerCase()}. ${r.perms.length} permissions.${r.mfa ? ' Two-step sign-in required.' : ''}</span></div>` : ''; };
    sel.onchange = hint; hint();
  };
  A.form.user = (f, d) => {
    if (!A.need(f, d, ['name', 'email', 'role'])) return;
    const m = d.email.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(m)) return A.invalid(f, { email: 'Enter a valid email' });
    if (A.S.staff.some(s => s.email === m && s.id !== d.id)) return A.invalid(f, { email: 'Another user has this email' });
    const r = A.S.roles.find(x => x.id === d.role); if (r.scope === 'department' && !d.dept) return A.invalid(f, { dept: 'This role sees one department. Choose it.' });
    let s = A.S.staff.find(x => x.id === d.id);
    if (s) { const ch = []; if (s.role !== d.role) ch.push(`role ${roleN(s.role)} → ${r.name}`); if (s.dept !== d.dept) ch.push('department'); if (s.name !== d.name.trim()) ch.push('name'); Object.assign(s, { name: d.name.trim(), email: m, role: d.role, dept: d.dept, desig: d.desig.trim() }); A.log(`User updated: ${s.name}${ch.length ? ' (' + ch.join(', ') + ')' : ''}`); }
    else { s = { id: A.uid('u'), name: d.name.trim(), email: m, role: d.role, dept: d.dept, desig: d.desig.trim(), active: true, mfa: true, pw: 'admin123', created: A.day(0), last: '' }; A.S.staff.push(s); A.mail('staffWelcome', s.name, null, { role: r.name, email: m }); A.log('User created: ' + s.name + ' as ' + r.name); }
    A.after('User saved');
  };
  A.act.userPw = id => { const s = A.S.staff.find(x => x.id === id); A.mail('pwReset', s.name, null, {}); A.log('Password reset sent to ' + s.name); A.after('Reset email sent to ' + s.name, true); };
  A.act.userMfa = id => { const s = A.S.staff.find(x => x.id === id); localStorage.removeItem('aiims-trust-' + s.email); A.log('Two-step verification reset for ' + s.name); A.after('Two-step verification reset', true); };
  A.act.userOff = id => { const s = A.S.staff.find(x => x.id === id); A.confirm(`${s.active ? 'Deactivate' : 'Reactivate'} ${esc(s.name)}?`, s.active ? 'They will not be able to sign in. Their records and history stay.' : 'They will be able to sign in again.', why => { s.active = !s.active; A.log(`User ${s.active ? 'reactivated' : 'deactivated'}: ${s.name}${why ? '. Reason: ' + why : ''}`); A.after('Saved'); }, { danger: s.active, reason: s.active, label: s.active ? 'Deactivate' : 'Reactivate' }); };
  A.act.viewAs = id => { const s = A.S.staff.find(x => x.id === id), me = A.me(); A.log('Started viewing as ' + s.name); A.save(); sessionStorage.setItem('aiims-viewas', me.email); sessionStorage.setItem(A.SESSION, s.email); A.close(); location.hash = 'dashboard'; A.render(1); A.toast('You are now seeing the portal as ' + s.name); };
  A.act.viewBack = () => { const m = sessionStorage.getItem('aiims-viewas'); sessionStorage.removeItem('aiims-viewas'); sessionStorage.setItem(A.SESSION, m); A.log('Returned from view-as'); A.save(); location.hash = 'users'; A.render(1); };
  A.banner = () => { const m = sessionStorage.getItem('aiims-viewas'); return m ? `<div class="note gold" style="margin-bottom:18px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><span><b>Viewing as ${esc(A.me().name)}</b> (${esc(A.myRole().name)}). Every action is recorded under their name.</span>${A.btn('Return to my account', 'viewBack', '', 'sm')}</div>` : ''; };
  A.act.stuPw = en => { const a = A.S.acc.find(x => x.en === en); A.mail('status', a.name, A.byEn(en), { msg: 'An administrator reset your password. Use the reset code sent to you to choose a new one.' }); A.log('Student password reset: ' + a.name); A.after('Reset email sent'); };
  A.act.stuOff = en => { const a = A.S.acc.find(x => x.en === en); a.off = !a.off; if (a.off) { a._pw = a.pw; a.pw = '\u0000locked'; } else { a.pw = a._pw || a.pw; delete a._pw; } A.log(`Student account ${a.off ? 'deactivated' : 'reactivated'}: ${a.name}`, A.byEn(en)); A.after('Saved'); };

  /* ---------- Roles and permissions ---------- */
  let draft = null;
  A.pages.roles = {
    title: 'Roles and permissions', group: 'Administration', perm: 'roles.view', crumb: a => A.S.roles.find(r => r.id === a[0])?.name || 'Roles and permissions',
    render([id]) {
      const R = A.S.roles, cur = R.find(r => r.id === id) || R[0];
      if (!draft || draft.id !== cur.id) draft = JSON.parse(JSON.stringify(cur));
      const E = A.can('roles.edit') && !cur.system, dirty = JSON.stringify(draft) !== JSON.stringify(cur);
      const list = R.map(r => `<a class="role-card" href="#roles/${r.id}" ${r.id === cur.id ? 'aria-current="true"' : ''} style="text-decoration:none;color:inherit"><span class="acts" style="justify-content:space-between"><b>${esc(r.name)}</b>${r.system ? A.chip('Locked', 'gold plain') : ''}</span><span class="xs mut">${A.plural(A.S.staff.filter(s => s.role === r.id).length, 'user')} · ${r.perms.length} permissions · ${A.SCOPES[r.scope][0]}${r.mfa ? ' · two-step' : ''}</span></a>`).join('');
      let rows = '';
      A.RESOURCES.forEach(x => {
        if (x.g) { rows += `<tr class="grp"><td colspan="${A.ACTIONS.length + 2}">${esc(x.g)}</td></tr>`; return; }
        const all = Object.keys(x.a).every(a => draft.perms.includes(x.k + '.' + a));
        rows += `<tr><td><b class="b">${esc(x.n)}</b></td>${A.ACTIONS.map(([a]) => x.a[a] ? `<td title="${esc(x.a[a])}"><input type="checkbox" data-perm="${x.k}.${a}" ${draft.perms.includes(x.k + '.' + a) ? 'checked' : ''} ${E ? '' : 'disabled'} aria-label="${esc(x.n)}: ${esc(x.a[a])}"></td>` : '<td class="na">·</td>').join('')}<td>${E ? `<button class="link xs" data-act="permRow" data-v="${x.k}">${all ? 'None' : 'All'}</button>` : ''}</td></tr>`;
      });
      const users = A.S.staff.filter(s => s.role === cur.id);
      const editor = `<form class="stack" data-form="role" novalidate>
        <div class="fg">${A.fld('Role name', `<input name="name" value="${esc(draft.name)}" data-rd="name" ${E ? '' : 'readonly'}>`)}${A.fld('Data scope', `<select name="scope" data-rd="scope" ${E ? '' : 'disabled'}>${A.opt(Object.entries(A.SCOPES).map(([k, v]) => [k, v[0] + ' · ' + v[1]]), draft.scope, null)}</select>`, 'Which thesis records this role can see')}${A.fld('Description', `<input name="desc" value="${esc(draft.desc)}" data-rd="desc" ${E ? '' : 'readonly'}>`, '', 'w')}${A.fld('Dashboard view', `<select name="dash" data-rd="dash" ${E ? '' : 'disabled'}>${A.opt(A.DASHES || [['auto', 'Automatic']], draft.dash || 'auto', null)}</select>`, 'What this role sees on its home dashboard')}<label class="switch"><input type="checkbox" data-rd="mfa" ${draft.mfa ? 'checked' : ''} ${E ? '' : 'disabled'}><span><b class="sm">Require two-step sign-in</b><br><span class="xs mut">Recommended for administrators and reviewers</span></span></label></div>
        <div class="tw" style="border:1px solid var(--line);border-radius:10px"><table class="t pm"><thead><tr><th>Area</th>${A.ACTIONS.map(([a, l]) => `<th>${E ? `<button type="button" class="link xs" data-act="permCol" data-v="${a}" style="text-transform:uppercase;letter-spacing:.04em">${l}</button>` : l}</th>`).join('')}<th></th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="xs mut">Hover a box to see what it allows. A dot means the action does not apply to that area.</p>
        ${cur.system ? '<div class="note gold sm">The System Administrator role always has every permission, so that nobody can be locked out.</div>' : ''}
        ${E ? `<div class="acts" style="justify-content:space-between"><div class="acts">${A.can('roles.create') ? A.btn('Duplicate', 'roleDup', cur.id, 'ghost sm') : ''}${A.can('roles.archive') ? A.btn('Delete role', 'roleDel', cur.id, 'danger sm') : ''}</div><div class="acts">${dirty ? `<span class="chip warn">Unsaved changes</span>${A.btn('Discard', 'roleDiscard', '', 'ghost')}` : ''}<button class="btn" id="roleSave" ${dirty ? '' : 'disabled'}>Save role</button></div></div>` : (A.can('roles.create') ? `<div>${A.btn('Duplicate this role', 'roleDup', cur.id, 'ghost sm')}</div>` : '')}
      </form>`;
      return A.ph('Administration', 'Roles and permissions', 'Create roles and decide, action by action, what each one can do. Users get their permissions from their role.', A.can('roles.create') ? A.btn('New role', 'roleNew', '', '', 'plus') : '')
        + `<div style="display:grid;grid-template-columns:290px minmax(0,1fr);gap:18px;align-items:start" class="role-grid"><div class="stack sm">${list}</div><div class="stack">${A.card(esc(draft.name), editor, { sub: `${draft.perms.length} of ${A.ALL_PERMS.length} permissions` })}${A.card('Users with this role', users.length ? `<ul class="rows" style="margin:-16px -18px">${users.map(s => `<li>${A.av(s.name)}<div class="body"><b>${esc(s.name)}</b><span class="meta">${esc(s.email)}${s.dept ? ' · ' + esc(s.dept) : ''}</span></div>${A.can('users.view') ? `<a class="btn ghost sm" href="#users/${s.id}">Open</a>` : ''}</li>`).join('')}</ul>` : '<p class="mut sm">Nobody has this role yet.</p>')}</div></div>`;
    },
    mount() {
      A.$$('[data-perm]').forEach(c => c.onchange = () => { const p = c.dataset.perm; draft.perms = c.checked ? [...new Set([...draft.perms, p])] : draft.perms.filter(x => x !== p); if (c.checked && !p.endsWith('.view')) { const v = p.split('.')[0] + '.view'; if (A.ALL_PERMS.includes(v) && !draft.perms.includes(v)) draft.perms.push(v); } A.render(); });
      A.$$('[data-rd]').forEach(c => {
        const set = () => { draft[c.dataset.rd] = c.type === 'checkbox' ? c.checked : c.value; };
        c.addEventListener('input', () => { set(); const b = A.$('#roleSave'); if (b) b.disabled = false; });
        if (c.type === 'checkbox' || c.tagName === 'SELECT') c.addEventListener('change', () => { set(); A.render(); });
      });
    }
  };
  A.act.permRow = k => { const ps = A.ALL_PERMS.filter(p => p.startsWith(k + '.')), all = ps.every(p => draft.perms.includes(p)); draft.perms = all ? draft.perms.filter(p => !ps.includes(p)) : [...new Set([...draft.perms, ...ps])]; A.render(); };
  A.act.permCol = a => { const ps = A.ALL_PERMS.filter(p => p.endsWith('.' + a)), all = ps.every(p => draft.perms.includes(p)); draft.perms = all ? draft.perms.filter(p => !ps.includes(p)) : [...new Set([...draft.perms, ...ps])]; A.render(); };
  A.act.roleDiscard = () => { draft = null; A.render(); };
  A.form.role = (f) => {
    const cur = A.S.roles.find(r => r.id === draft.id); if (!draft.name.trim()) return A.invalid(f, { name: 'Give the role a name' });
    if (A.S.roles.some(r => r.id !== draft.id && r.name.toLowerCase() === draft.name.trim().toLowerCase())) return A.invalid(f, { name: 'Another role has this name' });
    const me = A.me();
    if (me.role === cur.id && !draft.perms.includes('roles.edit')) return A.toast('You cannot remove your own permission to edit roles', true);
    const add = draft.perms.filter(p => !cur.perms.includes(p)), rem = cur.perms.filter(p => !draft.perms.includes(p));
    Object.assign(cur, JSON.parse(JSON.stringify(draft)), { name: draft.name.trim() });
    A.log(`Role changed: ${cur.name}${add.length ? `; added ${add.join(', ')}` : ''}${rem.length ? `; removed ${rem.join(', ')}` : ''}`);
    draft = null; A.after('Role saved');
  };
  A.act.roleNew = () => A.modal({ title: 'New role', form: 'roleNew', body: `${A.fld('Role name', A.inp('name', '', 'placeholder="For example: Statistician"'))}${A.fld('Start from', A.sel('from', A.S.roles.map(r => [r.id, r.name]), '', 'No permissions'))}`, foot: '<button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn">Create role</button>' });
  A.form.roleNew = (f, d) => {
    if (!A.need(f, d, ['name'])) return; if (A.S.roles.some(r => r.name.toLowerCase() === d.name.trim().toLowerCase())) return A.invalid(f, { name: 'A role with this name exists' });
    const src = A.S.roles.find(r => r.id === d.from), r = { id: A.slug(d.name) + '-' + Math.random().toString(36).slice(2, 5), name: d.name.trim(), desc: src ? 'Based on ' + src.name + '.' : 'Custom role.', scope: src?.scope || 'all', mfa: src?.mfa ?? true, system: false, perms: src ? [...src.perms] : ['dashboard.view'] };
    A.S.roles.push(r); A.log('Role created: ' + r.name); A.after('Role created'); A.go('roles/' + r.id);
  };
  A.act.roleDup = id => { const s = A.S.roles.find(r => r.id === id), r = { ...JSON.parse(JSON.stringify(s)), id: A.slug(s.name) + '-' + Math.random().toString(36).slice(2, 5), name: s.name + ' (copy)', system: false }; A.S.roles.push(r); A.log('Role created: ' + r.name); A.after('Role duplicated'); A.go('roles/' + r.id); };
  A.act.roleDel = id => { const r = A.S.roles.find(x => x.id === id), n = A.S.staff.filter(s => s.role === id).length; if (n) return A.toast(`${A.plural(n, 'user')} still ${n === 1 ? 'has' : 'have'} this role. Move them to another role first.`, true); A.confirm(`Delete the role ${esc(r.name)}?`, 'This cannot be undone.', () => { A.S.roles = A.S.roles.filter(x => x.id !== id); A.log('Role deleted: ' + r.name); draft = null; A.after('Role deleted'); A.go('roles'); }, { danger: true, label: 'Delete' }); };
})(window.A);
