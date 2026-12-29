// Emails to customers: a plain text version (also shown in the staff app) and a simple design.
// Email apps ignore most modern CSS, so the design is tables with inline styles and the reader's own fonts.
import { orderNo } from './time.js';
const gbp = p => '£' + (p / 100).toFixed(2);
export const due = lines => lines.reduce((a, l) => a + (l.oos ? 0 : l.price * l.q), 0);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const SHOP = 'iMart Oriental West End', ADDRESS = '53 Crow Road, Glasgow G11 7SH', MAIL = 'orders@imartoriental.uk';
const MAP = 'https://www.google.com/maps/search/?api=1&query=iMart+Oriental+53+Crow+Road+Glasgow+G11+7SH';
const RED = '#d90a14', INK = '#1b1616', MUT = '#5f554f', LINE = '#e8dfd4';

// origin: address of the shop, for the order link and the pictures. Without it the logo is written as text.
export function letter(kind, o, lines, origin, holdDays) {
  const zh = o.lang === 'zh', no = orderNo(o), t = (e, z) => zh ? z : e, total = gbp(due(lines));
  const day = new Date(o.day + 'T12:00:00Z').toLocaleDateString(zh ? 'zh-CN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const here = lines.filter(l => !l.oos), gone = lines.filter(l => l.oos), when = `${day}${zh ? ' ' : ', '}${o.slot}`;
  const link = `${origin}/#order-${o.token}`, days = `${holdDays} more day${holdDays === 1 ? '' : 's'}`;
  const [subject, note] = {
    received: [t(`We’ve got your order ${no}`, `已收到订单 ${no}`), t('Please wait for our “ready” email before you come.', '请等收到“可以取货”的电邮后才前来。')],
    ready: [t(`Order ${no} is ready to collect`, `订单 ${no} 可以取货了`), t(`Show ${no} at the till. We’ll keep it for ${days} if you’re late.`, `到收银处请出示 ${no}。如果迟到，我们会多保留 ${holdDays} 天。`)],
    cancelled: [t(`Order ${no} is cancelled`, `订单 ${no} 已取消`), t('You have not been charged.', '没有收取任何费用。')],
    expired: [t(`Order ${no} was not collected`, `订单 ${no} 逾时未取`), t('It has been cancelled. You have not been charged.', '订单已取消，没有收取任何费用。')]
  }[kind];
  const pay = t('To pay in store', '到店付款'), out = t('Out of stock, not charged', '缺货，不会收费'), see = t('See or cancel your order', '查看或取消订单');
  const live = kind === 'received' || kind === 'ready', row = l => `${l.q} × ${zh ? l.zh : l.name}${l.size ? ' ' + l.size : ''}`;

  /* Plain text */
  const parts = [t(`Hi ${o.name},`, `${o.name}，你好：`), `${subject}${zh ? '。' : '. '}${note}`];
  if (live) {
    parts.push(`${when}\n${SHOP}, ${ADDRESS}`, here.map(l => `${row(l)}  ${gbp(l.price * l.q)}`).join('\n'));
    if (gone.length) parts.push(`${out}:\n${gone.map(row).join('\n')}`);
    parts.push(`${pay}: ${total}`);
    if (kind === 'received') parts.push(`${see}: ${link}`);
  }
  parts.push(`iMart Oriental\n${MAIL}`);

  /* Design */
  const whole = s => esc(s).replace(no, `<span style="white-space:nowrap">${no}</span>`); // the order number stays on one line
  const font = zh ? "'PingFang SC','Microsoft YaHei','Noto Sans SC',Arial,sans-serif" : "Arial,'Helvetica Neue',Helvetica,sans-serif";
  const table = (inner, style = '') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${style}">${inner}</table>`;
  const p = (s, style) => `<p style="margin:0;${style}">${s}</p>`;
  const items = (list, price) => table(list.map(l => `<tr><td valign="top" style="padding:5px 16px 5px 0">${esc(row({ ...l, size: l.size.replace(/ /g, "\u00a0") }))}</td>${price ? `<td valign="top" align="right" style="padding:5px 0;white-space:nowrap">${gbp(l.price * l.q)}</td>` : ''}</tr>`).join('\n'));
  const logo = origin ? `<img src="${esc(origin)}/img/email-logo.png" width="99" height="50" alt="iMart Oriental" style="display:block;border:0;color:${RED};font-size:20px;font-weight:bold">` : p('iMart Oriental', `font-size:20px;font-weight:bold;color:${RED}`);
  const body = !live ? '' : `
${p(`${day}<br>${esc(o.slot)}`, 'padding-top:28px;font-size:22px;line-height:1.35;font-weight:bold')}
${p(`${SHOP}<br>${ADDRESS}<br><a href="${esc(MAP)}" style="color:${INK};text-decoration:underline">${t('Get directions', '查看地图')}</a>`, 'padding:6px 0 28px')}
${items(here, 1)}
${gone.length ? `<div style="padding-top:18px;color:${MUT}">${p(out, 'font-weight:bold')}${items(gone)}</div>` : ''}
${table(`<tr><td style="padding-top:14px;border-top:1px solid ${LINE};font-weight:bold">${pay}</td><td align="right" style="padding-top:14px;border-top:1px solid ${LINE};font-size:26px;line-height:1.2;font-weight:bold;white-space:nowrap">${total}</td></tr>`, 'margin-top:14px')}
${kind === 'received' ? table(`<tr><td align="center" bgcolor="${RED}" style="border-radius:99px"><a href="${esc(link)}" style="display:block;padding:15px 20px;font-weight:bold;color:#ffffff;text-decoration:none">${see}</a></td></tr>`, 'margin-top:28px') : ''}`;
  const html = `<!DOCTYPE html>
<html lang="${zh ? 'zh-Hans' : 'en-GB'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="format-detection" content="telephone=no,date=no,address=no"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#ffffff">
<div style="display:none;max-height:0;overflow:hidden">${esc(live ? `${when} · ${pay} ${total}` : note)}${'&#847; &zwnj; '.repeat(40)}</div>
<!--[if mso]><table role="presentation" width="520" align="center" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
${table(`<tr><td style="padding:28px 20px 36px">${logo}
<h1 style="margin:28px 0 6px;font-size:26px;line-height:1.25;font-weight:bold">${whole(subject)}</h1>
${p(whole(note), '')}${body}
${p(`<a href="mailto:${MAIL}" style="color:${MUT}">${MAIL}</a>`, 'padding-top:32px;font-size:14px')}
</td></tr>`, `max-width:520px;margin:0 auto;font-family:${font};font-size:16px;line-height:1.5;color:${INK}`)}
<!--[if mso]></td></tr></table><![endif]-->
</body></html>`;
  return { subject, body: parts.join('\n\n'), html };
}
