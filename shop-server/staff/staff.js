// iMart staff app (Traditional Chinese). Opened in a phone browser and added to the Home Screen.
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const gbp = p => '£' + (p / 100).toFixed(2), dm = d => `${+d.slice(8, 10)}/${+d.slice(5, 7)}`;
const A = { me: null, setup: false, page: 'orders', tab: 'new', open: null, orders: null, products: null, q: '', settings: null, people: null, messages: null, err: '', busy: false, sure: '', push: '' };
const WHY = { login: '用戶名稱或密碼不正確', code: '設定碼不正確', too_many: '嘗試太多次，請十五分鐘後再試', password: '密碼最少 10 個字', user: '用戶名稱用 2–30 個英文字母或數字', name: '請輸入姓名', taken: '這個用戶名稱已有人使用', done: '已經設定過，請直接登入', not_yours: '這張訂單由其他同事負責，請先按「由我接手」', changed: '這張訂單剛由其他同事更新，已重新載入', not_picked: '仍有貨品未剔選', all_gone: '全部貨品都缺貨，請取消訂單', manager: '只有經理可以更改', price: '價錢不正確', maxOrder: '訂單上限不能低於最低消費', special: '特別日子的格式不正確', open: '營業時間不正確', network: '未能連線，請檢查網絡後再試', self: '不能刪除自己' };
// After an update, phones that still have the old app open load it again by themselves (VERSION is added by scripts/build.mjs)
let newest = VERSION, sending = 0;
function renew() {
  if (newest === VERSION || A.busy || A.sure || sending) return false;
  try {
    const t = JSON.parse(sessionStorage.getItem('renew') || '{}');
    if (t.v === newest && Date.now() - t.at < 6e4) return false; // just tried: the update is still on its way
    sessionStorage.setItem('renew', JSON.stringify({ v: newest, at: Date.now(), tab: A.tab, open: A.open }));
  } catch { return false; }
  location.reload(); return true;
}
async function api(path, body) {
  if (body) sending++;
  const r = await fetch('/api/staff/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}).catch(() => null).finally(() => { if (body) sending--; });
  const d = await r?.json().catch(() => null), v = r?.headers.get('x-app-version');
  if (v) newest = v;
  if (r?.status === 401 && d?.error === 'signed_out') { A.me = null; draw(); }
  if (!r?.ok || !d) throw new Error(d?.error || 'network');
  return d;
}
let timer;
const toast = m => { $('#toast').textContent = m; $('#toast').classList.add('on'); clearTimeout(timer); timer = setTimeout(() => $('#toast').classList.remove('on'), 3200); };
const why = e => WHY[e.message] || '出現問題，請再試一次';
const oops = e => toast(why(e));

/* ─── Orders ─── */
const TABS = [['new', '新訂單'], ['picking', '揀貨中'], ['ready', '待取'], ['old', '紀錄']];
const inTab = (o, t) => t === 'old' ? /done|cancelled|expired/.test(o.status) : o.status === t;
const STATE = { done: '已取貨', cancelled: '已取消', expired: '逾時未取' };
const count = o => o.lines.reduce((a, l) => a + l.q, 0);
const who = o => o.mine ? '由你揀貨中' : `${esc(o.by)} 揀貨中`;
const when = o => `${dm(o.day)} ${o.slot}`;
function orders() {
  if (!A.orders) return '<div class="empty">載入中…</div>';
  const o = A.open && A.orders.find(x => x.no === A.open);
  if (o) return order(o);
  const L = A.orders.filter(x => inTab(x, A.tab));
  if (A.tab !== 'old') L.sort((a, b) => a.end < b.end ? -1 : a.end > b.end ? 1 : a.no - b.no);
  return L.map(x => `<button class="card" data-open="${x.no}"><div class="row"><h2>${x.ref}</h2><span class="amt">${gbp(x.due)}</span></div><div>取貨 ${when(x)}</div><div class="mut">${esc(x.name) || '（資料已刪除）'} · ${count(x)} 件</div>${x.late ? '<span class="pill r">已過取貨時間</span>' : ''}${STATE[x.status] ? `<span class="pill">${STATE[x.status]}</span>` : ''}${x.status === 'picking' ? `<span class="pill${x.mine ? ' me' : ' r'}">${who(x)}</span><span class="pill">已揀 ${x.lines.filter(l => l.picked || l.oos).length}/${x.lines.length}</span>` : ''}</button>`).join('')
    || `<div class="empty"><img src="/img/cart.png" alt="">${{ new: '暫時沒有新訂單', picking: '沒有揀貨中的訂單', ready: '沒有等待取貨的訂單', old: '未有紀錄' }[A.tab]}</div>`;
}
function order(o) {
  const n = o.lines.filter(l => l.picked || l.oos).length, all = n === o.lines.length, allGone = o.lines.every(l => l.oos), picking = o.status === 'picking', pick = picking && o.mine;
  const line = l => `<div class="line${l.picked ? ' ok' : ''}${l.oos ? ' gone' : ''}">${l.img ? `<img src="/img/${esc(l.id)}.webp" alt="">` : '<span class="no">未有相</span>'}<div class="t"><b>${esc(l.zh)}</b><span>${esc(l.name)}<br>${esc(l.size)} · ${gbp(l.price)}</span>${pick ? `<br><button class="oos in${l.oos ? ' on' : ''}" data-oos="${l.i}" aria-pressed="${!!l.oos}">${l.oos ? '已標記缺貨' : '缺貨'}</button>` : ''}</div><span class="q">×${l.q}</span>${pick ? `<button class="tick${l.picked ? ' on' : ''}" data-pick="${l.i}" aria-pressed="${!!l.picked}" aria-label="已揀 ${esc(l.zh)}">${l.picked ? '✓' : ''}</button>` : l.oos ? '<span class="pill r">缺貨</span>' : picking && l.picked ? '<span class="pill">已揀</span>' : ''}</div>`;
  const cancel = `<button class="btn o" data-move="cancelled">${A.sure === 'cancelled' ? '再按一次確認取消，客人會收到電郵' : '取消訂單'}</button>`;
  return `<div class="card"><div class="row"><h2>${o.ref}</h2><span class="amt">${gbp(o.due)}</span></div><div>取貨 ${when(o)}</div>${o.phone ? `<div>${esc(o.name)} · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a></div>` : ''}<span class="pill">到店付款</span>${o.late ? '<span class="pill r">已過取貨時間</span>' : ''}${STATE[o.status] ? `<span class="pill">${STATE[o.status]}</span>` : ''}${picking ? `<span class="pill${o.mine ? ' me' : ' r'}">${who(o)}</span>` : o.by && o.by !== 'customer' && o.by !== 'auto' ? `<span class="pill">${esc(o.by)}</span>` : ''}
    ${picking ? `<div class="bar"><i style="width:${n / o.lines.length * 100}%"></i></div><div class="mut">已處理 ${n} / ${o.lines.length} 款</div>` : ''}</div>
    <div class="card">${o.lines.map(line).join('')}</div>
    ${o.status === 'new' ? `<button class="btn" data-move="picking">開始揀貨</button>${cancel}` : pick ? `<button class="btn" data-move="ready" ${all && !allGone ? '' : 'disabled'}>${allGone ? '全部缺貨，請取消訂單' : all ? '揀好了，通知客人' : '全部剔好後才可以完成'}</button>${cancel}` : picking ? `<button class="btn" data-act="take">${A.sure === 'take' ? `再按一次確認，由你接替 ${esc(o.by)}` : '由我接手'}</button><p class="mut" style="text-align:center;margin:10px 0">接手後，由你剔選貨品，${esc(o.by)} 不能再更改這張訂單</p>` : o.status === 'ready' ? `<button class="btn" data-move="done">${A.sure === 'done' ? `再按一次確認已收 ${gbp(o.due)}` : `客人已付款取貨 ${gbp(o.due)}`}</button><p class="mut" style="text-align:center;margin:10px 0">先在銀豹照常收銀，再按這裡</p>${cancel}` : ''}`;
}

/* ─── Products ─── */
function products() {
  if (!A.products) return '<div class="empty">載入中…</div>';
  const q = A.q.trim().toLowerCase(), words = q.split(/\s+/), L = A.products.filter(p => q ? words.every(w => (p.name + ' ' + p.zh + ' ' + p.size).toLowerCase().includes(w)) : p.oos || p.offer || p.shelf !== p.base);
  return `<input id="q" type="search" placeholder="搜尋貨品，例如 miso、年糕" aria-label="搜尋貨品" value="${esc(A.q)}"><p class="mut" style="margin:12px 2px">${q ? `找到 ${L.length} 款` : `優惠中、缺貨或已改價的貨品：${L.length} 款`}</p>
    ${L.length ? `<div class="card">${L.slice(0, 40).map(p => `<div class="line${p.oos ? ' gone' : ''}">${p.img ? `<img src="/img/${esc(p.id)}.webp" alt="" loading="lazy">` : '<span class="no">未有相</span>'}<div class="t"><b>${esc(p.zh)}</b><span>${esc(p.name)} · ${esc(p.size)}</span><br>${A.me.role === 'manager' ? `<button class="lk" data-price="${esc(p.id)}">${gbp(p.shelf)} 改${p.offer ? '原' : ''}價</button>` : gbp(p.shelf)}${p.offer ? ` <span class="pill r">優惠 ${gbp(p.pence)}${p.to ? ' 至 ' + dm(p.to) : ''}</span>` : ''}</div><button class="oos${p.oos ? ' on' : ''}" data-stock="${esc(p.id)}">${p.oos ? '恢復有貨' : '標記缺貨'}</button></div>`).join('')}</div>${L.length > 40 ? '<p class="mut">只顯示首 40 款，請輸入更多字。</p>' : ''}` : ''}`;
}

/* ─── Settings ─── */
const standalone = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const ios = /iPhone|iPad/.test(navigator.userAgent);
function settings() {
  const s = A.settings, boss = A.me.role === 'manager';
  if (!s) return '<div class="empty">載入中…</div>';
  const f = (k, l, h, v) => `<label for="s-${k}">${l}<span>${h}</span></label><input id="s-${k}" name="${k}" inputmode="decimal" value="${v}">`;
  const sp = Object.entries(s.special).map(([d, h]) => `${d} ${h ? h.join('-') : '休息'}`).join('\n');
  return `<div class="card"><h2>通知</h2><p class="mut" style="margin:6px 0 12px">${A.push === 'on' ? '這部手機會收到新訂單通知。' : ios && !standalone() ? '先在 Safari 按「分享」→「加入主畫面」，再從主畫面打開，才可以開啟通知。' : A.push === 'denied' ? '通知已被封鎖，請到手機設定內允許。' : A.push === 'none' ? '這個瀏覽器不支援通知。' : '開啟後，有新訂單時手機會響。'}</p>${A.push === 'on' ? '<button class="btn o" data-act="pushtest">發送測試通知</button>' : A.push === 'off' ? '<button class="btn" data-act="push">開啟通知</button>' : ''}</div>
  <div class="card"><h2>${s.paused ? '網店已暫停接單' : '網店正在接單'}</h2><p class="mut" style="margin:6px 0 12px">太忙或臨時休息時可以暫停，已有的訂單不受影響。</p><button class="btn ${s.paused ? '' : 'o'}" data-act="pause">${s.paused ? '恢復接單' : '暫停接單'}</button></div>
  ${boss ? `<form class="card" id="rules"><h2>取貨規則</h2><div class="g2"><div>${f('collectMin', '最低消費 £', '不設就填 0', s.collectMin / 100)}</div><div>${f('maxOrder', '訂單上限 £', '到店付款', s.maxOrder / 100)}</div><div>${f('leadHours', '備貨時間', '小時', s.leadHours)}</div><div>${f('slotCap', '每段訂單數', '每兩小時', s.slotCap)}</div><div>${f('maxOpen', '每人未取訂單', '同一電話', s.maxOpen)}</div><div>${f('holdDays', '保留日數', '取貨日之後', s.holdDays)}</div><div>${f('o', '開門', '24 小時制', s.open[0])}</div><div>${f('c', '關門', '24 小時制', s.open[1])}</div></div>
    <label for="s-special">特別日子<span>每行一天，例如 2027-01-01 12-18，或 2027-02-06 休息</span></label><textarea id="s-special" name="special" rows="4" style="width:100%;font:inherit;padding:10px 14px;border-radius:12px;border:1px solid #a9a5a0">${esc(sp)}</textarea><button class="btn" style="margin-top:14px">儲存</button></form>
  <div class="card"><h2>同事</h2>${(A.people || []).map(p => `<div class="line"><div class="t"><b>${esc(p.name)}</b><span>${esc(p.user)} · ${p.role === 'manager' ? '經理' : '員工'}</span></div>${p.user === A.me.user ? '' : `<button class="oos" data-del="${esc(p.user)}">${A.sure === 'del-' + p.user ? '再按確認' : '移除'}</button>`}</div>`).join('')}
    <form id="add"><label for="a-name">新增同事<span>姓名</span></label><input id="a-name" name="name" required><label for="a-user">用戶名稱<span>英文字母或數字</span></label><input id="a-user" name="user" autocapitalize="none" autocomplete="off" required><label for="a-pw">密碼<span>最少 10 個字，由同事自己輸入更好</span></label><input id="a-pw" name="password" type="password" autocomplete="new-password" required><label for="a-role">權限</label><select id="a-role" name="role"><option value="staff">員工：揀貨、標記缺貨</option><option value="manager">經理：另可改價和設定</option></select><button class="btn" style="margin-top:14px">新增</button></form></div>` : ''}
  <div class="card"><h2>電郵紀錄</h2><p class="mut" style="margin:6px 0">${s.mail ? '電郵會自動寄給客人。' : '電郵服務未接上，以下電郵只供預覽，沒有寄出。'}</p>${(A.messages || []).slice(0, 15).map(m => `<details><summary class="line"><span class="t"><b>${esc(m.subject)}</b><span>${new Date(m.created).toLocaleString('zh-HK', { timeZone: 'Europe/London', dateStyle: 'short', timeStyle: 'short' })} · ${m.state === 'sent' ? '已寄出' : m.state === 'preview' ? '預覽' : '寄出失敗'}</span></span></summary><div class="msg">${esc(m.body)}</div></details>`).join('')}</div>
  <button class="btn o" data-act="logout">登出 ${esc(A.me.name)}</button>`;
}

/* ─── Screen ─── */
function login() {
  const s = A.setup;
  return `<form class="login" id="login"><img src="/img/logo-red.svg" alt="iMart Oriental"><h1>${s ? '建立第一個經理帳戶' : '員工登入'}</h1>${s ? '<label for="l-code">設定碼<span>在 Cloudflare 設定的 SETUP_CODE</span></label><input id="l-code" name="code" type="password" autocomplete="off" required><label for="l-name">姓名</label><input id="l-name" name="name" required>' : ''}<label for="l-user">用戶名稱</label><input id="l-user" name="user" autocapitalize="none" autocomplete="username" required><label for="l-pw">密碼${s ? '<span>最少 10 個字</span>' : ''}</label><input id="l-pw" name="password" type="password" autocomplete="${s ? 'new-password' : 'current-password'}" required>${A.err ? `<div class="err" role="alert">${A.err}</div>` : ''}<button class="btn" ${A.busy ? 'disabled' : ''}>${s ? '建立' : '登入'}</button></form>`;
}
function draw() {
  if (!A.me) { $('#app').innerHTML = login(); return; }
  const n = t => (A.orders || []).filter(o => inTab(o, t)).length;
  const title = A.page === 'orders' && A.open ? '<button data-act="back">‹ 返回</button>' : `<h1>${{ orders: '訂單', products: '貨品', settings: '設定' }[A.page]}</h1>`;
  $('#app').innerHTML = `<header class="top"><div class="w">${title}<button data-act="reload">更新</button></div></header>${A.page === 'orders' && !A.open ? `<div class="seg" role="tablist">${TABS.map(([k, l]) => `<button role="tab" aria-selected="${A.tab === k}" class="${A.tab === k ? 'on' : ''}" data-tab="${k}">${l}${k !== 'old' && n(k) ? ' ' + n(k) : ''}</button>`).join('')}</div>` : ''}<main class="w">${{ orders, products, settings }[A.page]()}</main>
    <nav class="dock"><div class="w">${[['orders', '訂單' + (n('new') ? ` (${n('new')})` : '')], ['products', '貨品'], ['settings', '設定']].map(([k, l]) => `<button data-page="${k}" class="${A.page === k ? 'on' : ''}" ${A.page === k ? 'aria-current="page"' : ''}>${l}</button>`).join('')}</div></nav>`;
}
async function load(quiet) {
  if (!A.me) return;
  try {
    if (A.page === 'orders' || !A.orders) A.orders = await api('orders');
    if (!quiet && A.page === 'products') A.products = await api('products');
    if (!quiet && A.page === 'settings') [A.settings, A.messages, A.people] = await Promise.all([api('settings'), api('messages'), A.me.role === 'manager' ? api('people') : null]);
    if (A.page === 'orders' && renew()) return;
    if (!quiet || A.page === 'orders') draw();
  } catch (e) { if (!quiet) oops(e); }
}

/* ─── Notifications ─── */
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function pushState() {
  if (!('serviceWorker' in navigator)) { A.push = 'none'; return; }
  const reg = await navigator.serviceWorker.register('sw.js');
  if (!reg.pushManager || !('Notification' in window)) { A.push = 'none'; return; }
  A.push = Notification.permission === 'denied' ? 'denied' : await reg.pushManager.getSubscription() ? 'on' : 'off';
}
async function pushOn() {
  if (await Notification.requestPermission() !== 'granted') { A.push = 'denied'; return draw(); }
  const reg = await navigator.serviceWorker.ready, { key } = await api('push');
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  await api('push', { endpoint: sub.endpoint }); A.push = 'on'; draw(); toast('已開啟通知');
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.type === 'submit' && b.form) return; const d = b.dataset, o = A.orders?.find(x => x.no === A.open);
  try {
    if (d.page) { A.page = d.page; A.open = null; A.sure = ''; draw(); scrollTo(0, 0); await load(); }
    else if (d.tab) { A.tab = d.tab; draw(); }
    else if (d.open) { A.open = +d.open; A.sure = ''; draw(); scrollTo(0, 0); }
    else if (d.act === 'back') { A.open = null; A.sure = ''; draw(); }
    else if (d.act === 'reload') { await load(); toast('已更新'); }
    else if (d.pick || d.oos) {
      const l = o.lines.find(x => x.i === +(d.pick || d.oos)), was = { ...l };
      if (d.pick) { l.picked = l.picked ? 0 : 1; l.oos = 0; } else { l.oos = l.oos ? 0 : 1; l.picked = 0; }
      o.due = o.lines.reduce((a, x) => a + (x.oos ? 0 : x.price * x.q), 0); draw();
      try { await api(`orders/${o.no}/line`, { i: l.i, picked: !!l.picked, oos: !!l.oos }); } catch (x) { Object.assign(l, was); await load(true); throw x; }
    }
    else if (d.act === 'take') {
      if (A.sure !== 'take') { A.sure = 'take'; return draw(); }
      if (A.busy) return; A.busy = true; A.sure = '';
      try { await api(`orders/${o.no}/take`, { updated: o.updated }); } finally { A.busy = false; await load(true); }
      toast('已由你接手');
    }
    else if (d.move) {
      if ((d.move === 'cancelled' || d.move === 'done') && A.sure !== d.move) { A.sure = d.move; return draw(); }
      if (A.busy) return; A.busy = true; A.sure = '';
      try { await api(`orders/${o.no}/move`, { from: o.status, to: d.move }); } finally { A.busy = false; await load(true); }
      if (d.move !== 'picking') { A.open = null; A.tab = { ready: 'ready', done: 'ready', cancelled: 'new' }[d.move]; } else A.tab = 'picking';
      draw(); scrollTo(0, 0); toast({ picking: '開始揀貨', ready: '已備好，已建立取貨通知', done: '完成', cancelled: '訂單已取消' }[d.move]);
    }
    else if (d.stock) { const p = A.products.find(x => x.id === d.stock); await api('products', { id: p.id, oos: !p.oos }); p.oos = !p.oos; draw(); toast(p.oos ? '已標記缺貨，網店已更新' : '已恢復有貨'); }
    else if (d.price) { const p = A.products.find(x => x.id === d.price); b.outerHTML = `<form class="pf" data-id="${esc(p.id)}" style="display:flex;gap:8px;margin-top:6px"><input name="v" inputmode="decimal" aria-label="新價錢" value="${(p.shelf / 100).toFixed(2)}" style="width:96px"><button class="btn" style="width:auto;min-height:50px;white-space:nowrap;padding:0 16px;flex:none">儲存</button></form>`; $('.pf input').select(); }
    else if (d.del) { if (A.sure !== 'del-' + d.del) { A.sure = 'del-' + d.del; return draw(); } A.sure = ''; await api('people', { user: d.del, remove: true }); await load(); }
    else if (d.act === 'push') await pushOn();
    else if (d.act === 'pushtest') { const r = await api('push/test', {}); toast(r.sent ? '已發送，請留意手機' : '未能發送，請關閉通知後再開啟'); }
    else if (d.act === 'pause') { A.settings = { ...A.settings, ...await api('settings', { paused: !A.settings.paused }) }; draw(); }
    else if (d.act === 'logout') {
      const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
      await api('logout', { endpoint: sub?.endpoint }); await sub?.unsubscribe(); location.reload();
    }
  } catch (x) { oops(x); }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f));
  try {
    if (f.id === 'login') {
      A.busy = true;
      try { await api(A.setup ? 'setup' : 'login', v); A.err = ''; await start(); }
      catch (x) { A.err = why(x); A.busy = false; $('.err')?.remove(); f.querySelector('.btn').insertAdjacentHTML('beforebegin', `<div class="err" role="alert">${A.err}</div>`); }
      A.busy = false;
    } else if (f.id === 'add') { await api('people', v); toast('已新增'); await load(); }
    else if (f.className === 'pf') { const p = A.products.find(x => x.id === f.dataset.id), pence = Math.round(parseFloat(v.v) * 100); await api('products', { id: p.id, pence }); await load(); toast('已改價，網店已更新'); }
    else if (f.id === 'rules') {
      const n = k => { const x = Number(v[k]); if (v[k].trim() === '' || !Number.isFinite(x)) throw new Error('open'); return x; }, special = {};
      for (const l of v.special.split('\n').map(x => x.trim()).filter(Boolean)) { const m = l.match(/^(\d{4}-\d\d-\d\d)\s+(?:(\d{1,2})\s*-\s*(\d{1,2})|休息)$/); if (!m) throw new Error('special'); special[m[1]] = m[2] ? [+m[2], +m[3]] : null; }
      A.settings = { ...A.settings, ...await api('settings', { collectMin: Math.round(n('collectMin') * 100), maxOrder: Math.round(n('maxOrder') * 100), leadHours: n('leadHours'), slotCap: n('slotCap'), maxOpen: n('maxOpen'), holdDays: n('holdDays'), open: [n('o'), n('c')], special }) }; draw(); toast('已儲存，網店已更新');
    }
  } catch (x) { oops(x); }
});
document.addEventListener('input', e => { if (e.target.id !== 'q') return; A.q = e.target.value; const at = e.target.selectionStart; draw(); $('#q').focus(); $('#q').setSelectionRange(at, at); });
navigator.serviceWorker?.addEventListener('message', () => load(true));
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(true); });
setInterval(() => { if (!document.hidden && !A.busy && !A.sure) load(true); }, 20000);
async function start() {
  try { const s = await api('state'); A.me = s.me; A.setup = s.setup; } catch (e) { A.err = why(e); }
  try { const t = JSON.parse(sessionStorage.getItem('renew') || '{}'); if (Date.now() - t.at < 15e3 && t.tab) { A.tab = t.tab; A.open = t.open; } } catch { /* start at the list */ }
  draw(); if (!A.me) return; await load(); await pushState().catch(() => { A.push = 'none'; });
}
start();
