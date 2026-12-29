import { b64u } from './security.js';
import { glasgow } from './time.js';
const gbp = p => '£' + (p / 100).toFixed(2);
export const due = lines => lines.reduce((a, l) => a + (l.oos ? 0 : l.price * l.q), 0);

/* ─── Emails to customers ─── */
const STORE = 'iMart Oriental West End, 53 Crow Road, Glasgow G11 7SH';
const nice = (o, zh) => new Date(o.day + 'T12:00:00Z').toLocaleDateString(zh ? 'zh-CN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) + (zh ? ' ' : ', ') + o.slot;
export function letter(kind, o, lines, link, holdDays) {
  const zh = o.lang === 'zh', no = 'W' + o.id, gone = lines.filter(l => l.oos), t = (e, z) => zh ? z : e;
  const list = lines.filter(l => !l.oos).map(l => `${l.q} × ${zh ? l.zh : l.name}${l.size ? ' ' + l.size : ''}  ${gbp(l.price * l.q)}`).join('\n');
  const missing = gone.length ? '\n\n' + t('Sorry, these were out of stock, so you will not be charged for them:', '抱歉，以下商品缺货，不会收费：') + '\n' + gone.map(l => `${l.q} × ${zh ? l.zh : l.name}`).join('\n') : '';
  const pay = t(`To pay in store: ${gbp(due(lines))}`, `到店付款：${gbp(due(lines))}`), see = t(`See or cancel your order: ${link}`, `查看或取消订单：${link}`), hi = t(`Hi ${o.name},`, `${o.name}，你好：`);
  const end = '\n\niMart Oriental\norders@imartoriental.uk';
  const M = {
    received: [t(`We’ve got your order ${no}`, `已收到订单 ${no}`),
      `${t('Thank you for your order. Please wait for our “ready” email before you come.', '谢谢你的订单。请等收到“可以取货”的电邮后才前来。')}\n\n${t('Collect', '取货时间')}: ${nice(o, zh)}\n${STORE}\n\n${list}\n\n${pay}\n\n${see}`],
    ready: [t(`Order ${no} is ready to collect`, `订单 ${no} 可以取货了`),
      `${t('Your order is packed and waiting for you.', '你的订单已备好。')}\n\n${t('Collect', '取货时间')}: ${nice(o, zh)}\n${STORE}\n\n${list}${missing}\n\n${pay}\n\n${t(`Show this order number at the till: ${no}. We’ll keep it for ${holdDays} more day${holdDays === 1 ? '' : 's'} if you’re late.`, `到收银处请出示订单号码 ${no}。如果迟到，我们会多保留 ${holdDays} 天。`)}`],
    cancelled: [t(`Order ${no} is cancelled`, `订单 ${no} 已取消`), t('Your order has been cancelled. You have not been charged.', '你的订单已取消，没有收取任何费用。')],
    expired: [t(`Order ${no} was not collected`, `订单 ${no} 逾时未取`), t('We kept your order for you, but it wasn’t collected, so it has been cancelled. You have not been charged.', '我们已为你保留订单，但未有人取货，所以订单已取消，没有收取任何费用。')]
  };
  const [subject, body] = M[kind];
  return { subject, body: `${hi}\n\n${body}${end}` };
}
// Without RESEND_KEY nothing is sent: the text is only kept, so colleagues can read it in the staff app
export async function email(env, kind, o, lines, origin, settings) {
  const { subject, body } = letter(kind, o, lines, `${origin}/#order-${o.token}`, settings.holdDays);
  let state = 'preview';
  if (env.RESEND_KEY && env.MAIL_FROM) {
    try {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST',
        headers: { authorization: `Bearer ${env.RESEND_KEY}`, 'content-type': 'application/json', 'idempotency-key': `${o.token}-${kind}` },
        body: JSON.stringify({ from: env.MAIL_FROM, to: [o.email], reply_to: 'orders@imartoriental.uk', subject, text: body }) });
      state = r.ok ? 'sent' : 'failed ' + r.status;
    } catch { state = 'failed'; }
  }
  await env.DB.prepare('INSERT INTO messages(order_id,kind,recipient,subject,body,state,created) VALUES(?,?,?,?,?,?,?)').bind(o.id, kind, o.email, subject, body, state, Date.now()).run();
}

/* ─── Notifications on colleagues' phones ───
   The push itself carries no text; the staff app wakes up and asks the server what is new. */
const PUSH_HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
export const okEndpoint = u => { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && PUSH_HOSTS.test(x.hostname) && u.length < 1000; } catch { return false; } };
export async function pushKeys(db) {
  const get = () => db.prepare("SELECT v FROM kv WHERE k='push_keys'").first('v');
  let v = await get();
  if (!v) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const made = JSON.stringify({ priv: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)) });
    await db.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES('push_keys',?)").bind(made).run();
    v = await get();
  }
  return JSON.parse(v);
}
export async function pushAll(env, user) {
  const { results } = await (user ? env.DB.prepare('SELECT endpoint FROM push WHERE user=?').bind(user) : env.DB.prepare('SELECT endpoint FROM push')).all();
  if (!results.length) return 0;
  const { priv, pub } = await pushKeys(env.DB), enc = s => b64u(new TextEncoder().encode(s));
  const key = await crypto.subtle.importKey('jwk', priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  let sent = 0;
  await Promise.all(results.map(async ({ endpoint }) => {
    if (!okEndpoint(endpoint)) return;
    const head = enc('{"typ":"JWT","alg":"ES256"}') + '.' + enc(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'mailto:hello@imartoriental.uk' }));
    const sig = b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head)));
    try {
      const r = await fetch(endpoint, { method: 'POST', redirect: 'manual', headers: { authorization: `vapid t=${head}.${sig}, k=${pub}`, ttl: '3600', urgency: 'high' } });
      if (r.ok) sent++;
      if (r.status === 404 || r.status === 410) await env.DB.prepare('DELETE FROM push WHERE endpoint=?').bind(endpoint).run();
    } catch { /* the phone will still see the order when the app is opened */ }
  }));
  return sent;
}
export const overdue = o => ['new', 'picking', 'ready'].includes(o.status) && o.slot_end < glasgow().stamp;
