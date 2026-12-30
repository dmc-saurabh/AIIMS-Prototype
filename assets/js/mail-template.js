/* Turns the plain text of an email into the portal's email design.
   Email apps need tables and inline styles. Returns a fragment: the sender adds <html> around it. */
window.mailTemplate = (() => {
'use strict';
/* Both senders in server/ look for this exact address and put the logo inside the email instead */
const LOGO = 'https://dmc-saurabh.github.io/AIIMS-Prototype/assets/img/dynamic-mavens-white.png', FONT = "font-family:Hind,'Segoe UI',Roboto,Arial,sans-serif;";
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const para = t => `<p style="margin:0 0 16px;${FONT}font-size:15px;line-height:1.6;color:#0c2427">${esc(t).replace(/\n/g, '<br>')}</p>`;
const rows = L => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:#e6f4f2;border-radius:8px">${L.map(([k, v], i) => { const b = i ? 'border-top:1px solid #c3dad8;' : ''; return `<tr><td width="38%" valign="top" style="${b}padding:11px 8px 11px 16px;${FONT}font-size:14px;line-height:1.5;color:#4a6265">${esc(k)}</td><td valign="top" style="${b}padding:11px 16px 11px 8px;${FONT}font-size:14px;line-height:1.5;font-weight:600;color:#0c2427;word-break:break-word">${esc(v)}</td></tr>`; }).join('')}</table>`;
const button = (t, u) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 20px"><tr><td bgcolor="#00636a" style="border-radius:8px"><a href="${esc(u)}" style="display:inline-block;padding:12px 24px;${FONT}font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${esc(t)}</a></td></tr></table>`;
/* "Label: value" lines become a details box, a line ending in a web address becomes a button */
function content(text) {
  const out = []; let box = [], lines = [];
  const flush = () => { if (lines.length) out.push(para(lines.join('\n'))); if (box.length) out.push(rows(box)); lines = []; box = []; };
  text.split('\n').forEach(l => {
    const url = /^(.*?):?\s*(https?:\/\/\S+)$/.exec(l), kv = /^([A-Z][A-Za-z -]{1,28}): (\S.*)$/.exec(l);
    if (!l.trim()) { if (lines.length) flush(); }
    else if (url) { flush(); out.push(button(url[1].trim() || 'Open', url[2])); }
    else if (kv) { if (lines.length) flush(); box.push([kv[1], kv[2]]); }
    else { if (box.length) flush(); lines.push(l); }
  });
  flush(); return out.join('');
}
return (subject, body) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#eef6f5" style="background:#eef6f5"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:600px;background:#ffffff;border:1px solid #c3dad8;border-radius:12px;overflow:hidden">
<tr><td bgcolor="#00585f" style="background:#00585f;padding:22px 32px"><img src="${LOGO}" width="140" height="50" alt="Dynamic Mavens Consultancy" style="display:block;border:0;${FONT}font-size:16px;font-weight:600;color:#ffffff"></td></tr>
<tr><td bgcolor="#ff6b57" style="background:#ff6b57;height:4px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:30px 32px 14px"><h1 style="margin:0 0 18px;${FONT}font-size:22px;line-height:1.3;font-weight:600;color:#00585f">${esc(subject)}</h1>${content(body)}</td></tr>
<tr><td style="border-top:1px solid #c3dad8;padding:16px 32px;${FONT}font-size:13px;line-height:1.5;color:#4a6265">AIIMS Rishikesh Research Portal<br>This is an automatic email from the portal.</td></tr>
</table></td></tr></table>`;
})();
