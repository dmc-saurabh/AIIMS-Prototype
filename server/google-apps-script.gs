/* Sends the portal emails from your own Google account, for the site on GitHub Pages.
   1. script.google.com > New project: replace everything with this file and save.
   2. Choose the function "setup", press Run and allow access. The log shows your key.
   3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy.
   4. Paste the web app URL and the key in Student admin > Email setup.
   The key is not stored in the code: do not commit it. Run "newKey" to replace it. */
var LIMIT = 100; // emails in 10 minutes

function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KEY')) p.setProperty('KEY', Utilities.getUuid().replace(/-/g, ''));
  p.setProperty('ADMIN', Session.getEffectiveUser().getEmail());
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
  Logger.log('Key: ' + p.getProperty('KEY'));
}
function newKey() { PropertiesService.getScriptProperties().deleteProperty('KEY'); setup(); }

function doPost(e) {
  var out = { sent: 0, admin: 0, failed: 0, error: '' };
  try {
    var p = PropertiesService.getScriptProperties(), q = JSON.parse(e.postData.contents), key = p.getProperty('KEY');
    if (!key || q.key !== key) return reply({ error: 'The key is wrong' });
    if (!Array.isArray(q.mails) || !q.mails.length || q.mails.length > 500) return reply({ error: 'No emails given' });
    var demo = [], admin = p.getProperty('ADMIN');
    q.mails.forEach(function (m) {
      var x = { name: text(m.name, 120), to: text(m.to, 200), subj: text(m.subj, 200).replace(/\s+/g, ' ') || 'Update', body: text(m.body, 8000) };
      if (real(x.to)) deliver(out, 'sent', 1, x.to, x.subj, x.body); else demo.push(x);
    });
    /* Sample addresses cannot receive mail: theirs go to the owner, together in one mail */
    if (demo.length) {
      var one = demo.length === 1;
      deliver(out, 'admin', demo.length, admin, demo[0].subj + (one ? '' : ' (+' + (demo.length - 1) + ' more)'), demo.map(function (x) {
        return (x.name ? 'For: ' + x.name + (x.to ? ' <' + x.to + '>' : '') + '\n' : '') + (one ? '' : 'Subject: ' + x.subj + '\n') + '\n' + x.body;
      }).join('\n\n----------------------------------------\n\n'));
    }
  } catch (err) { out.error = String(err.message || err); }
  return reply(out);
}
function deliver(out, kind, n, to, subj, body) {
  try { count(); MailApp.sendEmail(to, subj, body, { name: 'AIIMS Rishikesh Research Portal' }); out[kind] += n; }
  catch (err) { out.failed += n; out.error = String(err.message || err); }
}
function count() {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var c = CacheService.getScriptCache(), k = 'n' + Math.floor(Date.now() / 600000), n = +(c.get(k) || 0);
    if (n >= LIMIT) throw new Error('Limit of ' + LIMIT + ' emails in 10 minutes reached');
    c.put(k, String(n + 1), 1200);
  } finally { lock.releaseLock(); }
}
function real(a) { return /^[^\s@<>,;:"()]+@[^\s@<>,;:"()]+\.[^\s@<>,;:"()]+$/.test(a) && !/[@.](example|test|invalid|localhost)$|[@.]example\.(com|org|net)$/i.test(a); }
function text(v, n) { return String(v == null ? '' : v).slice(0, n); }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
