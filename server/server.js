/* Serves the portals on this computer and sends their emails over SMTP.
   Run: npm start, then open http://localhost:3000
   It listens on this computer only and has no sign-in of its own: do not put it on the internet as it is. */
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), nodemailer = require('nodemailer');
const ROOT = path.join(__dirname, '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* checked below */ }
const { EMAIL_USER, EMAIL_PASS, ADMIN_EMAIL, SMTP_HOST = 'smtp.gmail.com' } = process.env, SMTP_PORT = +process.env.SMTP_PORT || 587, PORT = +process.env.PORT || 3000;
const missing = ['EMAIL_USER', 'EMAIL_PASS', 'ADMIN_EMAIL'].filter(k => !process.env[k]);
if (missing.length) { console.error(`Missing in .env: ${missing.join(', ')}. Copy .env.example to .env and fill it in.`); process.exit(1); }

const smtp = nodemailer.createTransport({ host: SMTP_HOST, port: SMTP_PORT, secure: SMTP_PORT === 465, requireTLS: SMTP_PORT !== 465, auth: { user: EMAIL_USER, pass: EMAIL_PASS }, pool: true, maxConnections: 2, connectionTimeout: 15000, socketTimeout: 30000 });

/* ---------- Emails ---------- */
const LIMIT = 100, WINDOW = 10 * 60e3; let sentAt = [];
const isMail = a => typeof a === 'string' && a.length < 200 && /^[^\s@<>,;:"()]+@[^\s@<>,;:"()]+\.[^\s@<>,;:"()]+$/.test(a);
const isDemo = a => /(^|\.)(example|test|invalid|localhost)$|(^|\.)example\.(com|org|net)$/i.test(a.split('@')[1]);
const text = (v, n) => String(v ?? '').slice(0, n);
const esc = v => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const page = h => h ? '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#eef6f5">' + h + '</body></html>' : undefined;
const who = x => x.name ? `For: ${x.name}${x.to ? ` <${text(x.to, 200)}>` : ''}` : '';
const note = x => who(x) && `<p style="margin:0;padding:16px 12px 0;text-align:center;font:14px Arial,sans-serif;color:#4a6265">${esc(who(x))}</p>`;
/* The logo travels inside the email, because email apps often block pictures from the web */
const LOGO_URL = 'https://dmc-saurabh.github.io/AIIMS-Prototype/assets/img/dynamic-mavens-white.png', LOGO = { filename: 'logo.png', path: path.join(ROOT, 'assets/img/email-logo.png'), cid: 'logo', contentDisposition: 'inline' };
async function deliver(to, subject, body, html) {
  sentAt = sentAt.filter(t => t > Date.now() - WINDOW);
  if (sentAt.length >= LIMIT) throw new Error(`Limit of ${LIMIT} emails in 10 minutes reached`);
  sentAt.push(Date.now());
  await smtp.sendMail({ from: { name: 'AIIMS Rishikesh Research Portal', address: EMAIL_USER }, to, subject: subject.replace(/\s+/g, ' '), text: body, html: page(html.replaceAll(LOGO_URL, 'cid:logo')), attachments: html.includes(LOGO_URL) ? [LOGO] : [] });
}
/* Real addresses get their own mail. Sample addresses cannot receive mail, so theirs go to ADMIN_EMAIL, together in one mail. */
async function handle(list) {
  const out = { sent: 0, admin: 0, failed: 0, error: '' }, demo = [], jobs = [];
  const run = (n, key, ...a) => jobs.push(deliver(...a).then(() => { out[key] += n; }, e => { out.failed += n; out.error = e.message; console.error('Not sent:', e.message); }));
  for (const m of list) {
    const x = { name: text(m.name, 120), to: m.to, subj: text(m.subj, 200) || 'Update', body: text(m.body, 8000), html: text(m.html, 40000) };
    isMail(x.to) && !isDemo(x.to) ? run(1, 'sent', x.to, x.subj, x.body, x.html) : demo.push(x);
  }
  if (demo.length) {
    const one = demo.length === 1;
    run(demo.length, 'admin', ADMIN_EMAIL, one ? demo[0].subj : `${demo[0].subj} (+${demo.length - 1} more)`,
      demo.map(x => (who(x) && who(x) + '\n') + (one ? '' : `Subject: ${x.subj}\n`) + `\n${x.body}`).join('\n\n----------------------------------------\n\n'),
      demo.every(x => x.html) ? demo.map(x => note(x) + x.html).join('') : '');
  }
  await Promise.all(jobs); console.log(new Date().toLocaleTimeString(), JSON.stringify(out)); return out;
}

/* ---------- Web server ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.json': 'application/json' };
const PUBLIC = /^\/(index\.html|(admin|assets|student|student-admin|research-admin|reviewer|verify)(\/.*)?)?$/, HOSTS = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
const json = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
function files(req, res) {
  let p; try { p = path.posix.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); } catch { return json(res, 400, { error: 'Bad address' }); }
  if (!PUBLIC.test(p) || /[\\\0]|\/\./.test(p)) return json(res, 404, { error: 'Not found' });
  let f = path.join(ROOT, p), st = fs.statSync(f, { throwIfNoEntry: false });
  if (st?.isDirectory()) { if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' }); return res.end(); } f = path.join(f, 'index.html'); st = fs.statSync(f, { throwIfNoEntry: false }); }
  if (!st?.isFile()) return json(res, 404, { error: 'Not found' });
  const h = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' };
  const r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); let a = 0, b = st.size - 1;
  if (r && +r[1] < st.size) { a = +r[1]; if (r[2]) b = Math.min(b, +r[2]); if (b >= a) { h['Content-Range'] = `bytes ${a}-${b}/${st.size}`; } }
  h['Content-Length'] = Math.max(0, b - a + 1); res.writeHead(h['Content-Range'] ? 206 : 200, h);
  if (req.method === 'HEAD' || !st.size) return res.end();
  fs.createReadStream(f, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
}
http.createServer((req, res) => {
  if (!HOSTS.includes(req.headers.host)) return json(res, 403, { error: 'Open http://localhost:' + PORT });
  if (req.url !== '/api/mail') return ['GET', 'HEAD'].includes(req.method) ? files(req, res) : json(res, 405, { error: 'Not allowed' });
  /* Only the portal pages themselves may send, never another website open in the browser */
  if (req.method !== 'POST' || !HOSTS.some(h => req.headers.origin === 'http://' + h)) return json(res, 403, { error: 'Not allowed' });
  let s = '', big = false; req.setEncoding('utf8');
  req.on('data', d => { if (!big && (s += d).length > 5e6) { big = true; json(res, 413, { error: 'Too large' }); } });
  req.on('end', () => {
    if (big) return; let L; try { L = JSON.parse(s).mails; } catch { }
    if (!Array.isArray(L) || !L.length || L.length > 500 || L.some(m => !m || typeof m !== 'object')) return json(res, 400, { error: 'No emails given' });
    handle(L).then(o => json(res, o.failed ? 502 : 200, o));
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Portals: http://localhost:${PORT}\nDemo and activity emails go to ${ADMIN_EMAIL}`);
  smtp.verify().then(() => console.log('Email account is ready'), e => console.error('Email account problem:', e.message));
});
