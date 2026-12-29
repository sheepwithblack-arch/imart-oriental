// Copies the shop and the staff app into public/, and makes the price list the server trusts.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const here = path.resolve(import.meta.dirname, '..'), shop = path.join(here, '../shop'), out = path.join(here, 'public');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(shop, out, { recursive: true });
fs.cpSync(path.join(here, 'staff'), path.join(out, 'staff'), { recursive: true });
fs.copyFileSync(path.join(here, '../favicon-512.png'), path.join(out, 'staff/icon-512.png'));
fs.copyFileSync(path.join(here, '../apple-touch-icon.png'), path.join(out, 'staff/icon-180.png'));

// The staff app stays open on phones for days. Its own version, sent with every answer, tells it when to load itself again
const staff = path.join(here, 'staff'), hash = createHash('sha256');
for (const f of fs.readdirSync(staff).sort()) hash.update(f).update(fs.readFileSync(path.join(staff, f)));
const version = hash.digest('hex').slice(0, 12), app = path.join(out, 'staff/staff.js');
fs.writeFileSync(app, `const VERSION = '${version}';\n` + fs.readFileSync(app, 'utf8'));
fs.writeFileSync(path.join(here, 'src/version.json'), JSON.stringify({ version }));

const html = path.join(out, 'index.html');
let page = fs.readFileSync(html, 'utf8');
if (!page.includes('<script src="products.js">')) throw new Error('shop/index.html changed: cannot switch it to the real server');
page = page.replace('<script src="products.js">', '<script src="live.js"></script>\n<script src="products.js">')
  .replace(/<title>[^<]*/, '<title>iMart Oriental').replace(/<meta name="claude:search"[^>]*>\n/, '');
fs.writeFileSync(html, page);
fs.writeFileSync(path.join(out, 'live.js'), 'window.IMART_LIVE=true;\n');

const products = new Function(fs.readFileSync(path.join(shop, 'products.js'), 'utf8') + ';return PRODUCTS')();
const offers = new Function(fs.readFileSync(path.join(shop, 'offers.js'), 'utf8') + ';return OFFERS')();
const list = {};
for (const p of products) {
  if (list[p.id] || !(p.price > 0)) throw new Error('Bad product: ' + p.id);
  list[p.id] = { name: p.name, zh: p.zh, size: p.size || '', pence: Math.round(p.price * 100), img: p.noimg ? 0 : 1, ...(p.oos ? { oos: 1 } : {}) };
}
const DAY = /^20\d\d-\d\d-\d\d$/;
for (const o of offers) {
  const p = list[o.id], pence = Math.round(o.price * 100);
  if (!p || p.offer || !(pence > 0 && pence < p.pence) || [o.from, o.to].some(d => d !== undefined && !DAY.test(d)) || o.from > o.to) throw new Error('Bad offer: ' + o.id);
  p.offer = { pence, from: o.from, to: o.to, ...(o.was ? { was: 1 } : {}) };
}
fs.writeFileSync(path.join(here, 'src/catalogue.json'), JSON.stringify(list));
console.log(`Built: ${products.length} products, ${offers.length} offers`);
