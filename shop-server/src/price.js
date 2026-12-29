// Today's price: the shelf price (or a manager's change), or the in-store offer while it runs and is cheaper.
// p: product from catalogue.json. over: its row from the staff app, if any. day: Glasgow date.
export function priceOn(p, over, day) {
  const shelf = over?.price ?? p.pence, oos = over ? over.oos : !!p.oos, o = p.offer;
  if (!o || o.pence >= shelf || day < o.from || day > o.to) return { pence: shelf, shelf, oos };
  return { pence: o.pence, shelf, oos, offer: true, ...(o.was ? { was: shelf } : {}) };
}
