// Emails to customers: a plain text version (also shown in the staff app) and the iMart Red design.
// Email apps ignore most modern CSS, so the design is tables with inline styles and the reader's own fonts.
const gbp = p => '£' + (p / 100).toFixed(2);
export const due = lines => lines.reduce((a, l) => a + (l.oos ? 0 : l.price * l.q), 0);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const SHOP = 'iMart Oriental West End', ADDRESS = '53 Crow Road, Glasgow G11 7SH', MAIL = 'orders@imartoriental.uk';
const MAP = 'https://www.google.com/maps/search/?api=1&query=iMart+Oriental+53+Crow+Road+Glasgow+G11+7SH';
const RED = '#d90a14', INK = '#1b1616', MUT = '#5f554f', CREAM = '#f7f2ec', LINE = '#e8dfd4';

// origin: address of the shop, for the order link and the pictures. Without it the logo is written as text.
export function letter(kind, o, lines, origin, holdDays) {
  const zh = o.lang === 'zh', no = 'W' + o.id, t = (e, z) => zh ? z : e, total = gbp(due(lines));
  const day = new Date(o.day + 'T12:00:00Z').toLocaleDateString(zh ? 'zh-CN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const here = lines.filter(l => !l.oos), gone = lines.filter(l => l.oos), name = l => zh ? l.zh : l.name;
  const link = `${origin}/#order-${o.token}`, days = `${holdDays} more day${holdDays === 1 ? '' : 's'}`;
  const [subject, title, intro] = {
    received: [t(`We’ve got your order ${no}`, `已收到订单 ${no}`), t('We’ve got your order', '已收到你的订单'),
      t('Thank you for your order. Please wait for our “ready” email before you come.', '谢谢你的订单。请等收到“可以取货”的电邮后才前来。')],
    ready: [t(`Order ${no} is ready to collect`, `订单 ${no} 可以取货了`), t('Ready to collect', '可以取货了'),
      t('Your order is packed and waiting for you.', '你的订单已备好。')],
    cancelled: [t(`Order ${no} is cancelled`, `订单 ${no} 已取消`), t('Your order is cancelled', '订单已取消'),
      t('Your order has been cancelled. You have not been charged.', '你的订单已取消，没有收取任何费用。')],
    expired: [t(`Order ${no} was not collected`, `订单 ${no} 逾时未取`), t('Your order was not collected', '订单逾时未取'),
      t('We kept your order for you, but it wasn’t collected, so it has been cancelled. You have not been charged.', '我们已为你保留订单，但未有人取货，所以订单已取消，没有收取任何费用。')]
  }[kind];
  const w = { hi: t(`Hi ${o.name},`, `${o.name}，你好：`), no: t('Order number', '订单号码'), collect: t('Collect', '取货时间'), pay: t('To pay in store', '到店付款'),
    gone: t('Sorry, these were out of stock, so you will not be charged for them:', '抱歉，以下商品缺货，不会收费：'), see: t('See or cancel your order', '查看或取消订单'),
    till: t(`Show this order number at the till: ${no}. We’ll keep it for ${days} if you’re late.`, `到收银处请出示订单号码 ${no}。如果迟到，我们会多保留 ${holdDays} 天。`),
    items: t('Your items', '商品'), free: t('Not charged', '不收费'), map: t('Get directions', '查看地图'), help: t('Questions about your order?', '对订单有疑问？') };
  const live = kind === 'received' || kind === 'ready', ready = kind === 'ready';

  /* Plain text */
  const row = l => `${l.q} × ${name(l)}${l.size ? ' ' + l.size : ''}`;
  const parts = [w.hi, intro];
  if (live) {
    parts.push(`${w.collect}: ${day}${zh ? ' ' : ', '}${o.slot}\n${SHOP}, ${ADDRESS}`, here.map(l => `${row(l)}  ${gbp(l.price * l.q)}`).join('\n'));
    if (gone.length) parts.push(w.gone + '\n' + gone.map(row).join('\n'));
    parts.push(`${w.pay}: ${total}`, ready ? w.till : `${w.see}: ${link}`);
  }
  parts.push(`iMart Oriental\n${MAIL}`);

  /* Design */
  const font = zh ? "'PingFang SC','Microsoft YaHei','Noto Sans SC',Arial,sans-serif" : "Arial,'Helvetica Neue',Helvetica,sans-serif";
  const table = (inner, style = '', attr = '') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${attr} style="${style}">${inner}</table>`;
  const p = (s, style) => `<p style="margin:0;${style}">${s}</p>`;
  const item = (l, right, dim) => `<tr><td class="q" width="34" valign="top" style="padding:11px 0;border-top:1px solid ${LINE};color:${MUT}">${l.q} ×</td><td valign="top" style="padding:11px 12px 11px 0;border-top:1px solid ${LINE}${dim ? ';color:' + MUT : ''}">${esc(name(l))}${l.size ? `<br><span style="font-size:14px;color:${MUT}">${esc(l.size)}</span>` : ''}</td><td valign="top" align="right" style="padding:11px 0;border-top:1px solid ${LINE};white-space:nowrap;${dim ? `font-size:14px;color:${MUT}` : 'font-weight:bold'}">${right}</td></tr>`;
  const img = (file, width, height, alt, style = '') => `<img src="${esc(origin)}/img/${file}" width="${width}" height="${height}" alt="${alt}" style="display:block;border:0;${style}">`;
  const logo = origin ? img('email-logo.png', 119, 60, 'iMart Oriental', 'color:#ffffff;font-size:20px;font-weight:bold') : p('iMart Oriental', 'font-size:22px;font-weight:bold;color:#ffffff');
  const body = !live ? '' : `
<tr><td class="pad" style="padding:24px 32px 0">${table(`<tr><td style="padding:20px 22px">
${p(w.collect, `font-size:14px;color:${MUT}`)}
${p(day, 'font-size:24px;line-height:1.25;font-weight:bold;padding-top:2px')}
${p(esc(o.slot), `font-size:24px;line-height:1.25;font-weight:bold;color:${RED}`)}
${p(`<b>${SHOP}</b><br>${ADDRESS}`, 'padding-top:14px')}
${p(`<a href="${MAP}" style="color:${INK};font-weight:bold;text-decoration:underline">${w.map}</a>`, 'padding-top:6px')}
</td></tr>`, 'border-radius:16px', `bgcolor="${CREAM}"`)}</td></tr>
${ready ? `<tr><td class="pad" style="padding:18px 32px 0">${esc(w.till)}</td></tr>` : ''}
<tr><td class="pad" style="padding:28px 32px 0">${p(w.items, 'font-size:18px;font-weight:bold;padding-bottom:10px')}
${table(here.map(l => item(l, gbp(l.price * l.q))).join('\n'))}</td></tr>
${gone.length ? `<tr><td class="pad" style="padding:20px 32px 0">${p(w.gone, 'font-weight:bold;padding-bottom:10px')}
${table(gone.map(l => item(l, w.free, 1)).join('\n'))}</td></tr>` : ''}
<tr><td class="pad" style="padding:12px 32px 0">${table(`<tr><td style="padding-top:16px;border-top:2px solid ${INK};font-size:18px;font-weight:bold">${w.pay}</td><td align="right" style="padding-top:16px;border-top:2px solid ${INK};font-size:32px;line-height:1.1;font-weight:bold;white-space:nowrap">${total}</td></tr>`)}</td></tr>
${ready ? '' : `<tr><td class="pad" align="center" style="padding:28px 32px 0">${table(`<tr><td align="center" bgcolor="${RED}" style="border-radius:99px"><a href="${esc(link)}" style="display:block;padding:16px 20px;font-size:17px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:99px">${w.see}</a></td></tr>`)}</td></tr>`}`;
  const html = `<!DOCTYPE html>
<html lang="${zh ? 'zh-Hans' : 'en-GB'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><meta name="format-detection" content="telephone=no,date=no,address=no"><title>${esc(subject)}</title>
<style>:root{color-scheme:light}@media(max-width:480px){.out{padding:0!important}.card{border-radius:0!important}.pad{padding-left:20px!important;padding-right:20px!important}.h1{font-size:28px!important}}</style></head>
<body style="margin:0;padding:0;background:${CREAM}">
<div style="display:none;max-height:0;overflow:hidden;color:${CREAM}">${esc(live ? `${day} ${o.slot} · ${w.pay} ${total}` : intro)}${'&#847; &zwnj; '.repeat(40)}</div>
${table(`<tr><td class="out" align="center" style="padding:24px 12px">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
${table(`<tr><td class="pad" bgcolor="${RED}" style="padding:26px 32px 28px;color:#ffffff">${table(`<tr><td valign="top">${logo}</td><td align="right" valign="top">${origin && live ? img('email-cart.png', 89, 60, '', 'margin-left:auto') : ''}</td></tr>`)}
<h1 class="h1" style="margin:24px 0 0;font-size:34px;line-height:1.15;font-weight:bold;color:#ffffff">${title}</h1>
${p(`${w.no} <b style="font-size:24px">${no}</b>`, 'padding-top:8px;font-size:17px;color:#ffffff')}</td></tr>
<tr><td class="pad" style="padding:28px 32px 0">${p(esc(w.hi), 'font-weight:bold;padding-bottom:6px')}${p(intro, '')}</td></tr>${body}
<tr><td class="pad" style="padding:32px 32px 30px;font-size:14px;color:${MUT}">${w.help}<br><a href="mailto:${MAIL}" style="color:${INK};text-decoration:underline">${MAIL}</a></td></tr>`, `max-width:600px;margin:0 auto;border-radius:20px;overflow:hidden;font-family:${font};font-size:16px;line-height:1.5;color:${INK}`, 'class="card" bgcolor="#ffffff"')}
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>`, '', `bgcolor="${CREAM}"`)}
</body></html>`;
  return { subject, body: parts.join('\n\n'), html };
}
