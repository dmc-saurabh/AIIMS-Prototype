/* Sends the emails of all portals through the local server or a Google Apps Script (both in server/).
   Each portal calls mailOut just before it saves: whatever is new in its outbox is sent.
   A recorded action that has no email of its own is reported to the administrator. */
(() => {
'use strict';
const HERE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), QUIET = /^(Signed (in|out)|Viewed|Previewed|Downloaded)/i;
/* The address and key are kept in this browser only, never in the code: the site is public */
const CONF = 'aiims-mail-setup', URL_OK = /^https:\/\/script\.google\.com\/(a\/)?macros\/([\w.-]+\/)?s\/[\w-]+\/exec$/;
function conf() { try { const c = JSON.parse(localStorage.getItem(CONF)); return c && c.key && URL_OK.test(c.url) ? c : null; } catch { return null; } }
let box, timer, told;
function say(t, bad) {
  if (!box) { box = document.createElement('div'); box.setAttribute('role', 'status'); box.style.cssText = 'position:fixed;z-index:60;right:16px;bottom:16px;max-width:min(340px,calc(100vw - 32px));padding:10px 14px;border-radius:8px;color:#fff;font:500 14px/1.45 Hind,system-ui,sans-serif;box-shadow:0 6px 22px rgb(0 20 22/.3)'; }
  (document.querySelector('dialog[open]') || document.body).append(box); box.style.background = bad ? '#a52a1a' : '#00585f'; box.textContent = t; clearTimeout(timer); timer = setTimeout(() => box.remove(), bad ? 9000 : 4500);
}
/* The outbox keeps names only: find the address from the record, then staff, then the student list */
function address(S, m) {
  const th = (S.th || []).find(t => t.id === m.rec), d = (S.dean || []).find(x => x.en === (th ? th.en : m.rec) && x.name === m.to) || null;
  const of = x => x && ((S.acc || []).find(a => a.en === x.en) || {}).mail || x && x.email;
  const same = (S.dean || []).filter(x => x.name === m.to);
  return of(d) || ((S.staff || []).find(s => s.name === m.to) || {}).email || ((S.acc || []).find(a => !a.en && a.name === m.to) || {}).mail || (th && th.regn && th.regn.guide === m.to ? th.regn.guideMail : '') || (same.length === 1 ? of(same[0]) : '') || '';
}
const added = (now, old, id) => { const had = new Set((old || []).map(id)), late = Date.now() - 6e4; return (now || []).filter(x => new Date(x.d) > late && !had.has(id(x))); };
/* A mail problem must never stop the save that follows */
window.mailOut = (key, S) => { try { send(key, S); } catch (e) { console.error('Email not sent', e); } };
function send(key, S) {
  let old; try { old = JSON.parse(localStorage.getItem(key)); } catch { }
  if (!old) return; // first visit: only sample data
  const mails = added(S.mail, old.mail, m => [m.d, m.to, m.subj].join('|')).map(m => ({ name: m.to, to: address(S, m), subj: m.subj, body: m.body }));
  if (!mails.length) added(S.audit, old.audit, a => [a.d, a.who, a.act].join('|')).filter(a => !QUIET.test(a.act)).forEach(a => mails.push({ name: '', to: '', subj: 'Portal activity: ' + a.act, body: `${a.act}\n\nBy: ${a.who}${a.role ? ` (${a.role})` : ''}\nRecord: ${a.rec || '—'}\nTime: ${new Date(a.d).toLocaleString('en-IN')}` }));
  if (!mails.length) return;
  const c = conf();
  if (!HERE && !c) { if (/\/(student-admin|research-admin|reviewer)\//.test(location.pathname)) say('Email not sent: emails are off in this browser. Turn them on in Student admin, Email setup.', true); else if (location.protocol === 'file:' && !told) { told = true; say('Email not sent. Turn emails on in Student admin, Email setup.', true); } return; }
  post(mails, c).then(() => say(`${mails.length} email${mails.length === 1 ? '' : 's'} sent`), e => say('Email not sent: ' + e.message, true));
}
/* With a saved Google Apps Script address (server/google-apps-script.gs) emails go there; otherwise to the local server */
async function post(list, c) {
  const mails = list.map(m => ({ ...m, html: mailTemplate(m.subj, m.body) }));
  const body = JSON.stringify(c ? { key: c.key, mails } : { mails }); let o;
  try { o = await (await fetch(c ? c.url : '/api/mail', { method: 'POST', headers: { 'Content-Type': c ? 'text/plain' : 'application/json' }, body, keepalive: body.length < 3e4 })).json(); }
  catch { throw new Error(c ? 'the mail script did not answer. Check the web app URL and that access is set to Anyone.' : 'the mail server is not running. Run "npm start".'); }
  if (o.failed || o.error) throw new Error(o.error || 'unknown problem');
}
window.mailSetup = { conf, local: HERE, valid: u => URL_OK.test(u), save: c => c ? localStorage.setItem(CONF, JSON.stringify(c)) : localStorage.removeItem(CONF),
  test: c => post([{ name: '', to: '', subj: 'Portal email test', body: 'Emails from the research portal are working.' }], c) };
})();
