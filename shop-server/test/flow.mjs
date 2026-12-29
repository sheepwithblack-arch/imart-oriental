// Starts a fresh server and walks through the situations we expect: normal, twice tapped, out of stock, cancelled, late, full slot.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { priceOn } from '../src/price.js';
import { letter } from '../src/letter.js';
const root = path.resolve(import.meta.dirname, '..'), state = fs.mkdtempSync(path.join(os.tmpdir(), 'imart-')), PORT = 8799, B = `http://localhost:${PORT}`;
const wr = path.join(root, 'node_modules/.bin/wrangler');
const srv = spawn(wr, ['dev', '--port', PORT, '--persist-to', state, '--test-scheduled', '--var', 'SITE_PASSWORD:test-site-pass', '--var', 'SETUP_CODE:test-setup-code-1'], { cwd: root, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
const sql = q => execFileSync(wr, ['d1', 'execute', 'imart-shop-test', '--local', '--persist-to', state, '--command', q], { cwd: root, stdio: 'pipe' });
const jar = () => { const c = {}; return async (p, body, h = {}) => {
  const r = await fetch(B + p, { redirect: 'manual', ...(body ? { method: 'POST', body: body instanceof URLSearchParams ? body : JSON.stringify(body) } : {}), headers: { cookie: Object.entries(c).map(x => x.join('=')).join('; '), ...(body ? { origin: B } : {}), ...h } });
  for (const s of r.headers.getSetCookie()) { const [k, v] = s.split(';')[0].split('='); c[k] = v; }
  const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; } return { s: r.status, d, h: r.headers };
}; };
let n = 0, dealInfo; const ok = (name, c) => { assert.ok(c, name); n++; console.log('✓', name); };
try {
  const deal = { pence: 465, offer: { pence: 350, from: '2026-12-22', to: '2027-01-10' } }, on = (day, over) => priceOn(deal, over, day).pence;
  ok('dated offer runs from its first to its last day only', on('2026-12-21') === 465 && on('2026-12-22') === 350 && on('2027-01-10') === 350 && on('2027-01-11') === 465);
  ok('offer without an end date keeps running', priceOn({ pence: 465, offer: { pence: 375 } }, undefined, '2030-01-01').pence === 375);
  ok('offer never raises a price, and out of stock still counts', on('2027-01-01', { price: 300, oos: false }) === 300 && priceOn(deal, { price: null, oos: true }, '2027-01-01').oos);
  const L = { name: 'Noodles <A&B>', zh: '面', size: '5 × 104g', q: 2, price: 465, oos: 0 }, O = { id: 4, token: 'tok', day: '2027-01-01', slot: '14:00–16:00', name: '<img src=x>', lang: 'en' };
  const got = letter('received', O, [L], 'https://shop.test', 1), rdy = letter('ready', O, [L, { ...L, name: 'Gone', oos: 1 }], 'https://shop.test', 1);
  ok('designed email has the order button, logo and total', got.html.includes('href="https://shop.test/#order-tok"') && got.html.includes('https://shop.test/img/email-logo.png') && got.html.includes('£9.30'));
  ok('names cannot add code to an email', !got.html.includes('<img src=x>') && !got.html.includes('<A&B>'));
  ok('out of stock items show their size and are not charged', rdy.body.includes('2 × Gone 5 × 104g') && rdy.html.includes('2 × Gone 5\u00a0×\u00a0104g') && rdy.html.includes('not charged') && rdy.html.includes('£9.30') && !rdy.html.includes('£18.60'));
  ok('without a web address the logo is text', !letter('expired', O, [L], '', 1).html.includes('<img'));
  for (let i = 0; i < 120; i++) { try { await fetch(B); break; } catch { await new Promise(r => setTimeout(r, 500)); } }
  const c = jar(), boss = jar(), emp = jar(), bob = jar(), out = jar();
  let r = await out('/'); ok('hidden: password page, not indexed', r.s === 401 && r.h.get('x-robots-tag').includes('noindex') && !r.d.includes('shop.js'));
  r = await out('/img/email-logo.png'); ok('email pictures open without the password', r.s === 200 && r.h.get('content-type') === 'image/png');
  ok('hidden: prices and API need the password', (await out('/products.js')).s === 401 && (await out('/api/shop')).s === 401);
  ok('wrong password refused', (await out('/gate', new URLSearchParams({ password: 'nope' }))).s === 403);
  await c('/gate', new URLSearchParams({ password: 'test-site-pass' })); ok('right password opens the shop', (await c('/')).d.includes('live.js'));
  const shop = (await c('/api/shop')).d, cat = JSON.parse(fs.readFileSync(path.join(root, 'src/catalogue.json')));
  ok('collection times offered', shop.days.length > 1 && shop.days[0].slots.length);
  const ids = Object.keys(cat).filter(k => !cat[k].offer), day = shop.days[1].day, slot = shop.days[1].slots[0];
  const make = (o = {}) => { const items = o.items || [{ id: ids[0], q: 3 }, { id: ids[1], q: 4 }]; return { items, total: items.reduce((a, x) => a + (cat[x.id]?.pence || 0) * x.q, 0), day, slot, name: 'Test Person', phone: '07700 900001', email: 'test@example.com', agree: true, lang: 'en', idem: crypto.randomUUID(), ...o }; };
  const bad = async (name, o, code) => { const x = await c('/api/orders', make(o)); ok(`refused: ${name}`, x.d.error === code); };
  await bad('changed total', { total: 1 }, 'price_changed'); await bad('below minimum', { items: [{ id: ids[0], q: 1 }] }, 'min');
  await bad('minus quantity', { items: [{ id: ids[0], q: -5 }] }, 'basket'); await bad('unknown item', { items: [{ id: '__proto__', q: 1 }] }, 'basket');
  await bad('past day', { day: '2026-01-01' }, 'slot'); await bad('bad email', { email: 'x' }, 'email'); await bad('terms not ticked', { agree: false }, 'agree'); await bad('too large', { items: [{ id: ids[0], q: 99 }] }, 'max');
  ok('refused: other website posting', (await c('/api/orders', make(), { origin: 'https://evil.example' })).s === 403);
  const first = make(), two = await Promise.all([c('/api/orders', first), c('/api/orders', first)]);
  ok('double tap makes one order', two.every(x => x.s < 300) && two[0].d.no === two[1].d.no); const o1 = two[0].d;
  ok('order page needs its secret link', (await c('/api/orders/' + 'a'.repeat(32))).s === 404 && (await c('/api/orders/' + o1.token)).d.status === 'new');
  // Offers: list, order, out of stock, email
  const deals = Object.keys(cat).filter(k => cat[k].offer && !cat[k].offer.to && !cat[k].offer.from), dealId = deals[0];
  if (dealId) {
    const P = cat[dealId], off = P.offer.pence, n = Math.ceil(2000 / off), items = [{ id: dealId, q: n }], ph = '07700900050';
    ok('shop shows the offer price', shop.over[dealId].pence === off && shop.over[dealId].offer);
    ok('shelf price refused while the offer runs', (await c('/api/orders', make({ items, phone: ph }))).d.error === 'price_changed');
    const x = (await c('/api/orders', make({ items, total: off * n, phone: ph }))).d;
    ok('order is charged at the offer price', x.due === off * n && x.lines[0].price === off);
    dealInfo = { dealId, off, n, ph, no: x.no };
  }
  // Staff
  ok('staff orders need sign-in', (await out('/api/staff/orders')).s === 401);
  ok('setup needs the code', (await boss('/api/staff/setup', { code: 'x', user: 'boss', name: 'Boss', password: 'long-password-1' })).s === 403);
  ok('first manager made', (await boss('/api/staff/setup', { code: 'test-setup-code-1', user: 'boss', name: 'Boss', password: 'long-password-1' })).s === 200);
  ok('setup works only once', (await out('/api/staff/setup', { code: 'test-setup-code-1', user: 'b2', name: 'B', password: 'long-password-1' })).d.error === 'done');
  await boss('/api/staff/people', { user: 'amy', name: 'Amy', password: 'long-password-2', role: 'staff' });
  await boss('/api/staff/people', { user: 'bob', name: 'Bob', password: 'long-password-3', role: 'staff' }); await bob('/api/staff/login', { user: 'bob', password: 'long-password-3' });
  ok('colleague signs in', (await emp('/api/staff/login', { user: 'amy', password: 'long-password-2' })).s === 200 && (await out('/api/staff/login', { user: 'amy', password: 'wrong-password' })).s === 403);
  ok('colleague cannot change prices, rules or people', (await emp('/api/staff/products', { id: ids[0], pence: 1 })).s === 403 && (await emp('/api/staff/settings', { collectMin: 0 })).s === 403 && (await emp('/api/staff/people')).s === 403);
  if (dealId) {
    const D = dealInfo, find = async () => (await boss('/api/staff/products')).d.find(p => p.id === dealId);
    await emp('/api/staff/products', { id: dealId, oos: true }); await emp('/api/staff/products', { id: dealId, oos: false });
    const p = await find(); ok('marking stock leaves offer and shelf price alone', p.pence === D.off && p.shelf === cat[dealId].pence && !p.oos);
    await new Promise(r => setTimeout(r, 300)); const m = (await boss('/api/staff/messages')).d.find(m => m.subject.includes(D.no));
    ok('email shows the offer total', m.body.includes('To pay in store: £' + (D.off * D.n / 100).toFixed(2)));
  }
  const no = +o1.no.split('-W')[1] - 1000, mv = (w, from, to, x = no) => w(`/api/staff/orders/${x}/move`, { from, to });
  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  ok('order number: collection day, store, running number', no === 1 && o1.no === `${DAYS[new Date(day + 'T12:00:00Z').getUTCDay()]}-W1001`);
  ok('start picking', (await mv(emp, 'new', 'picking')).s === 200); ok('two colleagues cannot start the same order', (await mv(boss, 'new', 'picking')).s === 409);
  ok('customer cannot cancel once picking starts', (await c(`/api/orders/${o1.token}/cancel`, {})).d.error === 'started');
  ok('cannot finish before all is picked', (await mv(emp, 'picking', 'ready')).d.error === 'not_picked');
  const seen = async w => (await w('/api/staff/orders')).d.find(o => o.no === no), line = (w, i, x) => w(`/api/staff/orders/${no}/line`, { i, ...x }), take = (w, updated) => w(`/api/staff/orders/${no}/take`, { updated });
  let s1 = await seen(boss); ok('everyone sees who is packing', s1.by === 'Amy' && !s1.mine && (await seen(emp)).mine && s1.ref === o1.no);
  ok('others cannot tick, finish or cancel it', (await line(boss, 0, { picked: true })).d.error === 'not_yours' && (await mv(boss, 'picking', 'ready')).d.error === 'not_yours' && (await mv(boss, 'picking', 'cancelled')).d.error === 'not_yours');
  const takes = await Promise.all([take(boss, s1.updated), take(bob, s1.updated)]); ok('two people take over at once: only one gets it', takes.filter(x => x.s === 200).length === 1 && takes.filter(x => x.d.error === 'changed').length === 1);
  const winner = takes[0].s === 200 ? boss : bob; ok('after taking over, only the new colleague can tick', (await line(winner, 0, { picked: true })).s === 200 && (await line(emp, 0, { picked: false })).d.error === 'not_yours');
  ok('taking it back keeps what was ticked', (await take(emp, (await seen(emp)).updated)).s === 200 && (await seen(emp)).mine && (await seen(emp)).lines[0].picked === 1);
  await emp(`/api/staff/orders/${no}/line`, { i: 0, picked: true }); await emp(`/api/staff/orders/${no}/line`, { i: 1, oos: true });
  ok('ready with one item missing', (await mv(emp, 'picking', 'ready')).s === 200);
  const after = (await c('/api/orders/' + o1.token)).d; ok('missing item is taken off the total', after.due === cat[ids[0]].pence * 3 && after.lines[1].oos);
  ok('collected and paid', (await mv(emp, 'ready', 'done')).s === 200);
  const o2 = (await c('/api/orders', make({ phone: '+44 7700 900002' }))).d; ok('customer cancels', (await c(`/api/orders/${o2.token}/cancel`, {})).d.status === 'cancelled');
  await c('/api/orders', make({ phone: '07700900003' })); await c('/api/orders', make({ phone: '07700900003' })); ok('third open order from one phone refused', (await c('/api/orders', make({ phone: '+447700900003' }))).d.error === 'max_open');
  await boss('/api/staff/settings', { slotCap: 3 }); const race = await Promise.all([1, 2, 3].map(i => c('/api/orders', make({ phone: '0770090001' + i })))); // 1 finished + 2 open already fill it
  ok('full time slot refused, even at the same moment', race.every(x => x.d.error === 'slot_full')); await boss('/api/staff/settings', { slotCap: 50 });
  await emp('/api/staff/products', { id: ids[1], oos: true }); const gone = (await c('/api/orders', make({ phone: '07700900020' }))).d; ok('item marked out of stock cannot be ordered', gone.error === 'oos' && gone.ids[0] === ids[1]);
  await emp('/api/staff/products', { id: ids[1], oos: false }); await boss('/api/staff/products', { id: ids[0], pence: cat[ids[0]].pence + 10 }); ok('old price refused after a price change', (await c('/api/orders', make({ phone: '07700900020' }))).d.error === 'price_changed');
  ok('push address must be a real push service', (await emp('/api/staff/push', { endpoint: 'https://evil.example/x' })).s === 400 && (await emp('/api/staff/push')).d.key.length > 80);
  await emp('/api/staff/settings', { paused: true }); ok('paused shop takes no orders', (await c('/api/orders', make({ phone: '07700900021' }))).d.error === 'paused'); await emp('/api/staff/settings', { paused: false });
  await new Promise(r => setTimeout(r, 500)); const mail = (await boss('/api/staff/messages')).d; ok('emails written for received, ready, cancelled', ['received', 'ready', 'cancelled'].every(k => mail.some(m => m.kind === k)));
  await boss('/api/staff/people', { user: 'amy', remove: true }); ok('removed colleague is signed out', (await emp('/api/staff/orders')).s === 401);
  sql("UPDATE orders SET status='ready',day='2026-01-02' WHERE id=(SELECT id FROM orders WHERE phone='07700900003' LIMIT 1); UPDATE orders SET updated=1 WHERE status='done'");
  await fetch(B + '/__scheduled?cron=7+*+*+*+*'); await new Promise(r => setTimeout(r, 1500));
  const all = (await boss('/api/staff/orders')).d; ok('uncollected order released', all.some(o => o.status === 'expired')); ok('old personal details erased', all.find(o => o.no === no).phone === '');
  console.log(`\n${n} checks passed`);
} catch (e) { console.error(e); console.error(log.slice(-2500)); process.exitCode = 1; }
finally { try { process.kill(-srv.pid); } catch {} fs.rmSync(state, { recursive: true, force: true }); }
