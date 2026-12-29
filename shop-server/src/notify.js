import { b64u } from './security.js';
import { glasgow } from './time.js';
import { due, letter } from './letter.js';
export { due };

/* ─── Emails to customers ─── */
// Without RESEND_KEY nothing is sent: the text is only kept, so colleagues can read it in the staff app
export async function email(env, kind, o, lines, origin, settings) {
  const { subject, body, html } = letter(kind, o, lines, origin, settings.holdDays);
  let state = 'preview';
  if (env.RESEND_KEY && env.MAIL_FROM) {
    try {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST',
        headers: { authorization: `Bearer ${env.RESEND_KEY}`, 'content-type': 'application/json', 'idempotency-key': `${o.token}-${kind}` },
        body: JSON.stringify({ from: env.MAIL_FROM, to: [o.email], reply_to: 'orders@imartoriental.uk', subject, text: body, html }) });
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
