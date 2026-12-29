// iMart web shop server: orders, collection slots, staff app and notifications.
// Customers pay in store. Prices and totals always come from here, never from the customer's browser.
import catalogue from './catalogue.json';
import { version } from './version.json';
import { SCHEMA, DEFAULTS } from './schema.js';
import { glasgow, addDays, days, slotsFor, orderNo } from './time.js';
import { priceOn } from './price.js';
import { random, hmac, same, passwordHash, cookie, setCookie, limited, sha } from './security.js';
import { email, pushAll, pushKeys, okEndpoint, due, overdue } from './notify.js';

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const fail = (code, status = 400) => json({ error: code }, status);
const OPEN = "('new','picking','ready')";
let ready; // the tables are made once per server start
const setup = db => ready ??= db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { ready = null; throw e; });
const ip = req => req.headers.get('cf-connecting-ip') || 'local';

async function settings(db) {
  const v = await db.prepare("SELECT v FROM kv WHERE k='settings'").first('v');
  return { ...DEFAULTS, ...(v ? JSON.parse(v) : {}) };
}
async function prices(db) {
  const { results } = await db.prepare('SELECT product,price,oos FROM overrides').all();
  return Object.fromEntries(results.filter(r => catalogue[r.product]).map(r => [r.product, { price: r.price, oos: !!r.oos }]));
}
const priceOf = (id, over, day) => priceOn(catalogue[id], over[id], day);
async function withLines(db, orders) {
  if (!orders.length) return [];
  const by = Object.fromEntries(orders.map(o => [o.id, []]));
  for (let i = 0; i < orders.length; i += 80) {
    const ids = orders.slice(i, i + 80).map(o => o.id);
    const { results } = await db.prepare(`SELECT * FROM lines WHERE order_id IN (${ids.map(() => '?')}) ORDER BY order_id,i`).bind(...ids).all();
    for (const l of results) by[l.order_id].push(l);
  }
  return orders.map(o => ({ ...o, lines: by[o.id] }));
}

/* ─── Customers ─── */
async function shopInfo(env) {
  const [s, over] = await Promise.all([settings(env.DB), prices(env.DB)]), today = glasgow().day;
  const D = days(s, Date.now());
  const { results } = D.length ? await env.DB.prepare(`SELECT day,slot,COUNT(*) n FROM orders WHERE day>=? AND status NOT IN ('cancelled','expired') GROUP BY day,slot`).bind(D[0].day).all() : { results: [] };
  const used = Object.fromEntries(results.map(r => [r.day + r.slot, r.n]));
  return json({ paused: s.paused, collectMin: s.collectMin, maxOrder: s.maxOrder, leadHours: s.leadHours, holdDays: s.holdDays, keepDays: s.keepDays, open: s.open,
    over: Object.fromEntries(Object.keys(catalogue).filter(id => over[id] || catalogue[id].offer).map(id => [id, priceOf(id, over, today)])),
    days: D.map(d => ({ day: d.day, slots: d.slots.filter(x => (used[d.day + x.slot] || 0) < s.slotCap).map(x => x.slot) })).filter(d => d.slots.length) });
}
const publicOrder = o => ({ no: orderNo(o), token: o.token, status: o.status, day: o.day, slot: o.slot, pay: o.pay, due: due(o.lines),
  lines: o.lines.map(l => ({ id: l.product, name: l.name, zh: l.zh, size: l.size, q: l.q, price: l.price, oos: !!l.oos })) });
const byToken = async (db, token) => (await withLines(db, [await db.prepare('SELECT * FROM orders WHERE token=?').bind(token).first()].filter(Boolean)))[0];

export function ukPhone(v) {
  let s = String(v || '').replace(/[\s()\-.]/g, '').replace(/^00/, '+');
  s = s.replace(/^\+440?/, '0');
  return /^0\d{9,10}$/.test(s) || /^\+\d{8,15}$/.test(s) ? s : '';
}
async function placeOrder(req, env, ctx, origin) {
  const b = await req.json().catch(() => null), db = env.DB;
  if (!b || typeof b !== 'object' || !Array.isArray(b.items)) return fail('bad_request');
  const idem = String(b.idem || '');
  if (!/^[\w-]{16,64}$/.test(idem)) return fail('bad_request');
  // The same tap sent twice gives back the same order
  const again = await db.prepare('SELECT token FROM orders WHERE idem=?').bind(idem).first('token');
  if (again) return json(publicOrder(await byToken(db, again)));

  const s = await settings(db), now = Date.now();
  if (s.paused) return fail('paused', 409);
  const name = String(b.name || '').trim().slice(0, 80), phone = ukPhone(b.phone), mail = String(b.email || '').trim().slice(0, 120);
  if (!name) return fail('name');
  if (!phone) return fail('phone');
  if (!/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(mail)) return fail('email');
  if (b.agree !== true) return fail('agree');

  const over = await prices(db), seen = new Set(), items = [];
  if (!b.items.length || b.items.length > 150) return fail('basket');
  for (const x of b.items) {
    const id = String(x?.id), q = x?.q;
    if (!Object.hasOwn(catalogue, id) || seen.has(id) || !Number.isInteger(q) || q < 1 || q > 99) return fail('basket');
    seen.add(id); items.push({ id, q, ...priceOf(id, over, glasgow(now).day) });
  }
  const gone = items.filter(x => x.oos).map(x => x.id);
  if (gone.length) return json({ error: 'oos', ids: gone }, 409);
  const total = items.reduce((a, x) => a + x.pence * x.q, 0);
  if (total !== b.total) return fail('price_changed', 409);
  if (total < s.collectMin) return fail('min', 409);
  if (total > s.maxOrder) return fail('max', 409);
  const slot = slotsFor(String(b.day), s, now).find(x => x.slot === b.slot);
  if (!slot || !days(s, now).some(d => d.day === b.day)) return fail('slot', 409);
  if (await limited(db, 'order:' + await sha(ip(req)), 10, 36e5)) return fail('too_many', 429);

  // One statement checks the free places and saves, so two people cannot take the last one
  const token = random(), at = [idem, 'new', 'store', b.day, b.slot, slot.end, name, phone, mail, b.lang === 'zh' ? 'zh' : 'en', total, now, now];
  try {
    await db.batch([
      db.prepare(`INSERT INTO orders(token,idem,status,pay,day,slot,slot_end,name,phone,email,lang,total,created,updated)
        SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?
        WHERE (SELECT COUNT(*) FROM orders WHERE day=? AND slot=? AND status NOT IN ('cancelled','expired'))<?
          AND (SELECT COUNT(*) FROM orders WHERE phone=? AND status IN ${OPEN})<?`).bind(token, ...at, b.day, b.slot, s.slotCap, phone, s.maxOpen),
      db.prepare(`INSERT INTO lines(order_id,i,product,name,zh,size,q,price)
        SELECT o.id,j.key,j.value->>0,j.value->>1,j.value->>2,j.value->>3,j.value->>4,j.value->>5 FROM orders o, json_each(?) j WHERE o.token=?`)
        .bind(JSON.stringify(items.map(x => { const p = catalogue[x.id]; return [x.id, p.name, p.zh, p.size, x.q, x.pence]; })), token)
    ]);
  } catch (e) {
    const t = await db.prepare('SELECT token FROM orders WHERE idem=?').bind(idem).first('token');
    if (t) return json(publicOrder(await byToken(db, t)));
    throw e;
  }
  const o = await byToken(db, token);
  if (!o) {
    const n = await db.prepare(`SELECT COUNT(*) n FROM orders WHERE phone=? AND status IN ${OPEN}`).bind(phone).first('n');
    return fail(n >= s.maxOpen ? 'max_open' : 'slot_full', 409);
  }
  // The hourly job has no web address of its own; its emails need one for the logo
  const keep = env.DB.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('origin',?)").bind(origin).run();
  ctx.waitUntil(Promise.all([keep, email(env, 'received', o, o.lines, origin, s), pushAll(env)]));
  return json(publicOrder(o), 201);
}
// Saves who is packing, but only if the change to the order just before it went through
const picker = (db, id, me, now) => db.prepare("INSERT OR REPLACE INTO pickers(order_id,user) SELECT id,? FROM orders WHERE id=? AND status='picking' AND updated=? AND by_staff=?").bind(me.user, id, now, me.name);
// me: the colleague doing it. Once packing has started, only the colleague packing the order can move it on
async function move(env, o, from, to, by, origin, ctx, me) {
  const now = Date.now(), mine = from === 'picking' ? ' AND EXISTS(SELECT 1 FROM pickers WHERE order_id=orders.id AND user=?)' : '';
  const [r] = await env.DB.batch([
    env.DB.prepare('UPDATE orders SET status=?,updated=?,by_staff=? WHERE id=? AND status=?' + mine).bind(to, now, by, o.id, from, ...(mine ? [me.user] : [])),
    ...(to === 'picking' ? [picker(env.DB, o.id, me, now)] : [])]);
  if (!r.meta.changes) return false;
  if (['ready', 'cancelled', 'expired'].includes(to)) ctx.waitUntil((async () => email(env, to, o, o.lines, origin, await settings(env.DB)))());
  return true;
}

/* ─── Staff app ─── */
const SESSION = 30 * 864e5;
async function who(req, db) {
  const c = cookie(req, 'im_staff');
  return c ? db.prepare('SELECT s.user,s.name,s.role FROM sessions x JOIN staff s ON s.user=x.user WHERE x.id=? AND x.expires>?').bind(await sha(c), Date.now()).first() : null;
}
async function signIn(db, user) {
  const id = random(32);
  await db.prepare('INSERT INTO sessions(id,user,expires) VALUES(?,?,?)').bind(await sha(id), user, Date.now() + SESSION).run();
  return json({ ok: true }, 200, { 'set-cookie': setCookie('im_staff', id, SESSION / 1000) });
}
const cleanUser = v => { const u = String(v || '').trim().toLowerCase(); return /^[a-z0-9._-]{2,30}$/.test(u) ? u : ''; };
async function saveStaff(db, { user, name, password, role }, replace) {
  const u = cleanUser(user), n = String(name || '').trim().slice(0, 40), pw = String(password || '');
  if (!u) return 'user'; if (!n) return 'name'; if (pw.length < 10 || pw.length > 200) return 'password';
  const salt = random(16), hash = await passwordHash(pw, salt);
  const r = await db.prepare(`INSERT ${replace ? 'OR REPLACE' : 'OR IGNORE'} INTO staff(user,name,role,salt,hash) VALUES(?,?,?,?,?)`).bind(u, n, role === 'manager' ? 'manager' : 'staff', salt, hash).run();
  return r.meta.changes ? '' : 'taken';
}
function cleanSettings(b, s) {
  const num = (k, lo, hi) => { if (b[k] === undefined) return; if (!Number.isInteger(b[k]) || b[k] < lo || b[k] > hi) throw k; s[k] = b[k]; };
  num('collectMin', 0, 20000); num('maxOrder', 100, 100000); num('leadHours', 0, 72); num('slotCap', 1, 200); num('maxOpen', 1, 20); num('holdDays', 0, 7);
  const hours = v => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger) && v[0] >= 0 && v[0] < v[1] && v[1] <= 24;
  if (b.open !== undefined) { if (!hours(b.open)) throw 'open'; s.open = b.open; }
  if (b.special !== undefined) {
    const e = b.special && typeof b.special === 'object' ? Object.entries(b.special) : null;
    if (!e || e.length > 60 || !e.every(([d, h]) => /^20\d\d-\d\d-\d\d$/.test(d) && (h === null || hours(h)))) throw 'special';
    s.special = Object.fromEntries(e.sort());
  }
  if (b.paused !== undefined) s.paused = !!b.paused;
  if (s.maxOrder < s.collectMin) throw 'maxOrder';
  return s;
}
async function staffApi(req, env, ctx, path, origin) {
  const db = env.DB, post = req.method === 'POST', b = post ? await req.json().catch(() => null) || {} : null;
  if (path === 'state') return json({ setup: !(await db.prepare('SELECT 1 x FROM staff LIMIT 1').first()), me: await who(req, db) });
  if (post && (path === 'login' || path === 'setup')) {
    if (await limited(db, 'login:' + await sha(ip(req)), 20, 9e5) || await limited(db, 'login-user:' + cleanUser(b.user), 10, 9e5)) return fail('too_many', 429);
    if (path === 'setup') { // the first manager needs the code only the owner has
      if (!env.SETUP_CODE || env.SETUP_CODE.length < 12 || !(await same(b.code, env.SETUP_CODE))) return fail('code', 403);
      if (await db.prepare('SELECT 1 x FROM staff LIMIT 1').first()) return fail('done', 409);
      const e = await saveStaff(db, { ...b, role: 'manager' });
      return e ? fail(e) : signIn(db, cleanUser(b.user));
    }
    const u = await db.prepare('SELECT * FROM staff WHERE user=?').bind(cleanUser(b.user)).first();
    const h = await passwordHash(String(b.password || '').slice(0, 200), u?.salt || 'none');
    return u && await same(h, u.hash) ? signIn(db, u.user) : fail('login', 403);
  }
  const me = await who(req, db);
  if (!me) return fail('signed_out', 401);
  const boss = me.role === 'manager';
  let m;

  if (path === 'logout' && post) {
    await db.prepare('DELETE FROM sessions WHERE id=?').bind(await sha(cookie(req, 'im_staff'))).run();
    if (b.endpoint) await db.prepare('DELETE FROM push WHERE endpoint=? AND user=?').bind(String(b.endpoint), me.user).run();
    return json({ ok: true }, 200, { 'set-cookie': setCookie('im_staff', '', 0) });
  }
  if (path === 'orders') {
    const { results } = await db.prepare(`SELECT o.*,p.user picker FROM (SELECT * FROM (SELECT * FROM orders WHERE status IN ${OPEN}) UNION ALL SELECT * FROM (SELECT * FROM orders WHERE status NOT IN ${OPEN} ORDER BY updated DESC LIMIT 40)) o LEFT JOIN pickers p ON p.order_id=o.id`).all();
    return json((await withLines(db, results)).map(o => ({ no: o.id, ref: orderNo(o), mine: o.picker === me.user, status: o.status, day: o.day, slot: o.slot, end: o.slot_end, late: overdue(o), name: o.name, phone: o.phone, by: o.by_staff, created: o.created, updated: o.updated, due: due(o.lines),
      lines: o.lines.map(l => ({ i: l.i, id: l.product, img: catalogue[l.product]?.img, name: l.name, zh: l.zh, size: l.size, q: l.q, price: l.price, picked: l.picked, oos: l.oos })) })));
  }
  if (post && (m = path.match(/^orders\/(\d+)\/(line|move|take)$/))) {
    const [o] = await withLines(db, [await db.prepare('SELECT o.*,p.user picker FROM orders o LEFT JOIN pickers p ON p.order_id=o.id WHERE o.id=?').bind(+m[1]).first()].filter(Boolean));
    if (!o) return fail('not_found', 404);
    if (m[2] === 'take') { // b.updated is what the colleague saw, so two people cannot both take it over
      const now = Math.max(Date.now(), o.updated + 1);
      const [r] = await db.batch([
        db.prepare("UPDATE orders SET updated=?,by_staff=? WHERE id=? AND status='picking' AND updated=?").bind(now, me.name, o.id, +b.updated || 0),
        picker(db, o.id, me, now)]);
      return r.meta.changes ? json({ ok: true }) : fail('changed', 409);
    }
    if (o.status === 'picking' && o.picker !== me.user) return fail('not_yours', 409);
    if (m[2] === 'line') {
      if (!o.lines.some(l => l.i === b.i)) return fail('bad_request');
      const picked = b.picked ? 1 : 0, oos = b.oos ? 1 : 0;
      if (picked && oos) return fail('bad_request');
      const r = await db.prepare("UPDATE lines SET picked=?,oos=? WHERE order_id=? AND i=? AND EXISTS(SELECT 1 FROM orders JOIN pickers ON order_id=id WHERE id=? AND status='picking' AND user=?)").bind(picked, oos, o.id, b.i, o.id, me.user).run();
      return r.meta.changes ? json({ ok: true }) : fail('changed', 409);
    }
    const NEXT = { new: ['picking', 'cancelled'], picking: ['ready', 'new', 'cancelled'], ready: ['done', 'cancelled'] };
    if (b.from !== o.status) return fail('changed', 409);
    if (!NEXT[o.status]?.includes(b.to)) return fail('bad_request');
    if (b.to === 'ready' && !o.lines.every(l => l.picked || l.oos)) return fail('not_picked', 409);
    if (b.to === 'ready' && o.lines.every(l => l.oos)) return fail('all_gone', 409);
    return await move(env, o, b.from, b.to, me.name, origin, ctx, me) ? json({ ok: true }) : fail('changed', 409);
  }
  if (path === 'products') {
    if (!post) { const over = await prices(db); return json(Object.entries(catalogue).map(([id, p]) => ({ id, name: p.name, zh: p.zh, size: p.size, img: p.img, base: p.pence, ...priceOf(id, over, glasgow().day), to: p.offer?.to }))); }
    if (!Object.hasOwn(catalogue, String(b.id))) return fail('bad_request');
    const cur = priceOf(b.id, await prices(db)), pence = b.pence ?? cur.shelf; // staff change the shelf price, never the offer
    if (!Number.isInteger(pence) || pence < 1 || pence > 50000) return fail('price');
    if (pence !== cur.shelf && !boss) return fail('manager', 403);
    await db.prepare('INSERT OR REPLACE INTO overrides(product,price,oos,by_staff,updated) VALUES(?,?,?,?,?)').bind(b.id, pence === catalogue[b.id].pence ? null : pence, (b.oos ?? cur.oos) ? 1 : 0, me.name, Date.now()).run();
    return json({ ok: true });
  }
  if (path === 'messages') return json((await db.prepare('SELECT id,order_id,kind,subject,body,state,created FROM messages ORDER BY id DESC LIMIT 40').all()).results);
  if (path === 'latest') { // what a notification says
    const o = await db.prepare("SELECT id,day,slot,total FROM orders WHERE status='new' ORDER BY id DESC LIMIT 1").first();
    const n = await db.prepare("SELECT COUNT(*) n FROM orders WHERE status='new'").first('n');
    return json({ n, order: o && { ...o, ref: orderNo(o) } });
  }
  if (path === 'push') {
    if (!post) return json({ key: (await pushKeys(db)).pub });
    if (!okEndpoint(String(b.endpoint))) return fail('bad_request');
    await db.prepare('INSERT OR REPLACE INTO push(endpoint,user,created) VALUES(?,?,?)').bind(b.endpoint, me.user, Date.now()).run();
    return json({ ok: true });
  }
  if (path === 'push/test' && post) return json({ sent: await pushAll(env, me.user) });
  if (path === 'settings') {
    const s = await settings(db);
    if (!post) return json({ ...s, mail: !!(env.RESEND_KEY && env.MAIL_FROM) });
    // Anyone on shift may pause orders; only a manager changes the rules
    if (!boss && Object.keys(b).some(k => k !== 'paused')) return fail('manager', 403);
    try { cleanSettings(b, s); } catch (k) { return typeof k === 'string' ? fail(k) : fail('bad_request'); }
    await db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('settings',?)").bind(JSON.stringify(s)).run();
    return json(s);
  }
  if (path === 'people') {
    if (!boss) return fail('manager', 403);
    if (!post) return json((await db.prepare('SELECT user,name,role FROM staff ORDER BY user').all()).results);
    const u = cleanUser(b.user);
    if (b.remove) {
      if (u === me.user) return fail('self');
      await db.batch(['staff', 'sessions', 'push'].map(t => db.prepare(`DELETE FROM ${t} WHERE user=?`).bind(u)));
      return json({ ok: true });
    }
    const e = await saveStaff(db, b, false);
    return e ? fail(e) : json({ ok: true });
  }
  return fail('not_found', 404);
}

/* ─── The hidden test site ─── */
const GATE = bad => `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>iMart Oriental</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f2ec;color:#1b1616;font:17px/1.5 system-ui,sans-serif}form{width:min(340px,86vw)}h1{font-size:24px;margin:0 0 18px}label{display:block;margin-bottom:6px}input,button{box-sizing:border-box;width:100%;height:52px;border-radius:12px;font:inherit}input{border:1px solid #a9a5a0;padding:0 14px;background:#fff}button{margin-top:12px;border:0;background:#d90a14;color:#fff;font-weight:600}p{color:#b0060f}</style>
<form method="post" action="/gate"><h1>iMart test shop<br>iMart 測試網店</h1><label for="p">Password 密碼</label><input id="p" name="password" type="password" autocomplete="current-password" required autofocus>${bad ? `<p role="alert">${bad}</p>` : ''}<button>Enter 進入</button></form></html>`;
const page = (body, status) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
async function gate(req, env, url) {
  if (env.PUBLIC_SHOP === 'yes') return null;
  if (!env.SITE_PASSWORD || env.SITE_PASSWORD.length < 8) return page(GATE('Not set up yet: SITE_PASSWORD is missing or shorter than 8 characters.'), 503);
  const pass = await hmac(env.SITE_PASSWORD, 'imart-test-shop');
  if (await same(cookie(req, 'im_gate'), pass)) return null;
  if (url.pathname === '/gate' && req.method === 'POST') {
    await setup(env.DB);
    if (await limited(env.DB, 'gate:' + await sha(ip(req)), 20, 9e5)) return page(GATE('Too many tries. Please wait 15 minutes. 請十五分鐘後再試。'), 429);
    const f = await req.formData().catch(() => null);
    if (f && await same(f.get('password'), env.SITE_PASSWORD)) return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': setCookie('im_gate', pass, 30 * 86400) } });
    return page(GATE('Wrong password 密碼不正確'), 403);
  }
  return url.pathname.startsWith('/api/') ? fail('gate', 401) : page(GATE(), 401);
}
async function handle(req, env, ctx) {
  const url = new URL(req.url), p = url.pathname;
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.headers.get('origin') !== url.origin) return fail('origin', 403);
  // The staff app has its own sign-in, and needs its product photos and fonts
  if (!/^\/(staff|img|fonts)\//.test(p) && p !== '/staff' && !p.startsWith('/api/staff/')) { const g = await gate(req, env, url); if (g) return g; }
  if (p === '/gate') return Response.redirect(url.origin + '/', 303);
  if (p === '/staff') return Response.redirect(url.origin + '/staff/', 302);
  if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
  if (+req.headers.get('content-length') > 60000) return fail('too_big', 413);
  await setup(env.DB);
  if (p.startsWith('/api/staff/')) { const r = await staffApi(req, env, ctx, p.slice(11), url.origin); r.headers.set('x-app-version', version); return r; }
  if (p === '/api/shop' && req.method === 'GET') return shopInfo(env);
  if (p === '/api/orders' && req.method === 'POST') return placeOrder(req, env, ctx, url.origin);
  const m = p.match(/^\/api\/orders\/([\w-]{20,64})(\/cancel)?$/);
  if (m) {
    const o = await byToken(env.DB, m[1]);
    if (!o) return fail('not_found', 404);
    if (!m[2]) return json(publicOrder(o));
    if (req.method !== 'POST') return fail('method', 405);
    if (!await move(env, o, 'new', 'cancelled', 'customer', url.origin, ctx)) return fail('started', 409);
    return json(publicOrder({ ...o, status: 'cancelled' }));
  }
  return fail('not_found', 404);
}
export default {
  async fetch(req, env, ctx) {
    let r;
    try { r = await handle(req, env, ctx); } catch (e) { console.error(e); r = fail('server', 500); }
    r = new Response(r.body, r);
    if (env.PUBLIC_SHOP !== 'yes' || new URL(req.url).pathname.startsWith('/staff')) r.headers.set('x-robots-tag', 'noindex, nofollow');
    r.headers.set('x-content-type-options', 'nosniff');
    r.headers.set('referrer-policy', 'same-origin');
    r.headers.set('content-security-policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    return r;
  },
  // Every hour: let go of orders nobody collected, erase old personal details, tidy up
  async scheduled(event, env, ctx) {
    const db = env.DB; await setup(db);
    const s = await settings(db), now = Date.now(), cut = addDays(glasgow(now).day, -s.holdDays);
    const { results } = await db.prepare("SELECT * FROM orders WHERE status='ready' AND day<? LIMIT 8").bind(cut).all();
    const origin = env.SITE_URL || await db.prepare("SELECT v FROM kv WHERE k='origin'").first('v') || '';
    for (const o of await withLines(db, results)) await move(env, o, 'ready', 'expired', 'auto', origin, ctx);
    const old = now - s.keepDays * 864e5;
    await db.batch([
      db.prepare(`DELETE FROM messages WHERE created<?`).bind(old),
      db.prepare(`UPDATE orders SET name='',phone='',email='' WHERE updated<? AND status NOT IN ${OPEN} AND email<>''`).bind(old),
      db.prepare("DELETE FROM pickers WHERE NOT EXISTS(SELECT 1 FROM orders WHERE id=order_id AND status='picking')"),
      db.prepare('DELETE FROM sessions WHERE expires<?').bind(now),
      db.prepare('DELETE FROM hits WHERE t<?').bind(now - 864e5)]);
  }
};
