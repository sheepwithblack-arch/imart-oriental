// Everything a customer or colleague sees is in Glasgow time.
const F = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function glasgow(ms = Date.now()) {
  const p = Object.fromEntries(F.formatToParts(ms).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour + p.minute / 60, stamp: `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}` };
}
export const addDays = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const two = n => String(n).padStart(2, '0');
// Two-hour slots; the last one of the day may be shorter
export function slotsFor(day, s, now) {
  const hours = day in s.special ? s.special[day] : s.open;
  if (!hours) return [];
  const [o, c] = hours, out = [];
  const earliest = glasgow(now + s.leadHours * 36e5).stamp;
  for (let h = o; h < c; h += 2) {
    const e = Math.min(h + 2, c);
    if (`${day}T${two(h)}:00` >= earliest) out.push({ slot: `${h}:00–${e}:00`, end: `${day}T${two(e)}:00` });
  }
  return out;
}
export function days(s, now, n = 4) {
  const today = glasgow(now).day, out = [];
  for (let i = 0; out.length < n && i < 10; i++) { const day = addDays(today, i), slots = slotsFor(day, s, now); if (slots.length) out.push({ day, slots }); }
  return out;
}
// TUE-W1001: day of collection, store (W = West End), running number that never starts again
export const orderNo = o => `${['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][new Date(o.day + 'T12:00:00Z').getUTCDay()]}-W${1000 + o.id}`;
