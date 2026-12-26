// Shows the notification when a new order arrives, even when the app is closed
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let body = '打開 iMart 訂單查看';
  try {
    const r = await fetch('/api/staff/latest', { credentials: 'same-origin' });
    if (r.ok) { const d = await r.json(); body = d.order ? `W${d.order.id} · 取貨 ${d.order.day.slice(8)}/${d.order.day.slice(5, 7)} ${d.order.slot} · £${(d.order.total / 100).toFixed(2)}${d.n > 1 ? `\n共 ${d.n} 張新訂單` : ''}` : '測試通知：這部手機可以收到新訂單'; }
  } catch { /* offline: show the general text */ }
  await self.registration.showNotification('iMart 新訂單', { body, icon: '/staff/icon-180.png', tag: 'order', renotify: true });
  for (const c of await clients.matchAll({ type: 'window' })) c.postMessage('refresh');
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => { const [c] = await clients.matchAll({ type: 'window' }); return c ? c.focus() : clients.openWindow('/staff/'); })()); });
