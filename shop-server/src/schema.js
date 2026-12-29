// Money is in pence. Times are UTC milliseconds; collection slots are Glasgow local time.
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS orders(
    id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT UNIQUE NOT NULL, idem TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL, pay TEXT NOT NULL, day TEXT NOT NULL, slot TEXT NOT NULL, slot_end TEXT NOT NULL,
    name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, lang TEXT NOT NULL,
    total INTEGER NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL, by_staff TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS orders_status ON orders(status, day)`,
  `CREATE INDEX IF NOT EXISTS orders_slot ON orders(day, slot)`,
  `CREATE TABLE IF NOT EXISTS lines(
    order_id INTEGER NOT NULL, i INTEGER NOT NULL, product TEXT NOT NULL, name TEXT NOT NULL, zh TEXT NOT NULL, size TEXT NOT NULL,
    q INTEGER NOT NULL, price INTEGER NOT NULL, picked INTEGER NOT NULL DEFAULT 0, oos INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(order_id, i))`,
  `CREATE TABLE IF NOT EXISTS pickers(order_id INTEGER PRIMARY KEY, user TEXT NOT NULL)`, // who is packing an order now
  `CREATE TABLE IF NOT EXISTS overrides(product TEXT PRIMARY KEY, price INTEGER, oos INTEGER NOT NULL DEFAULT 0, by_staff TEXT NOT NULL, updated INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS staff(user TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, user TEXT NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS push(endpoint TEXT PRIMARY KEY, user TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER, kind TEXT NOT NULL, recipient TEXT NOT NULL,
    subject TEXT NOT NULL, body TEXT NOT NULL, state TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS hits(k TEXT NOT NULL, t INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS hits_k ON hits(k, t)`
];
export const DEFAULTS = {
  collectMin: 1500,      // pence
  maxOrder: 15000,       // largest pay-in-store order, pence
  leadHours: 2,          // earliest slot = now + this
  slotCap: 6,            // orders per collection slot
  maxOpen: 2,            // unfinished orders per phone number
  holdDays: 1,           // days we keep a ready order after its slot
  keepDays: 90,          // then the customer's name, phone and email are erased
  open: [10, 20],
  special: { '2026-12-26': [12, 18], '2026-12-31': [10, 18], '2027-01-01': [12, 18] }, // [open, close] or null when closed
  paused: false          // stop taking orders
};
