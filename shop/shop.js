// ─── Rules. Staff can change these in 店員後台 → 設定 (test version: saved in this browser only) ───
const DEFAULTS={
  delivery:false,                 // delivery is built but hidden until this is true
  collectMin:15, deliveryMin:30, deliveryFee:3.99, freeOver:40,
  zones:['G1','G2','G3','G4','G11','G12','G13','G14','G20'],
  leadHours:2                     // earliest slot = now + this many hours
};
const OPEN=[10,20];               // normal West End hours
const SPECIAL={'2026-12-24':[10,18],'2026-12-25':[11,17],'2026-12-26':[12,18],'2026-12-31':[10,18],'2027-01-01':[12,18]};

// LIVE is set by the order server (shop-server/). Without it this page is a demo that keeps orders in this browser.
const LIVE=!!window.IMART_LIVE;
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let cfg={...DEFAULTS,...LS.get('im2_cfg',{})}, cart=LS.get('im2_cart',{}), orders=LS.get('im2_orders',[]);
const S={zh:LS.get('im2_zh',false),mode:'collect',sub:-1,country:'',brand:'',shown:0,sort:'pop',q:'',busy:false,order:undefined,days:[],day:0,slot:'',form:{},err:[],tab:'new',last:null};
const byId=Object.fromEntries(PRODUCTS.map(p=>[p.id,p]));
for(const id in cart)if(!byId[id])delete cart[id];
const $=s=>document.querySelector(s), t=(e,z)=>S.zh?z:e, gbp=n=>'£'+n.toFixed(2);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nm=p=>S.zh?p.zh:p.name, isDel=()=>cfg.delivery&&S.mode==='delivery';
const dishesOf=p=>DISHES.filter(d=>d[4].some(g=>g[2].includes(p.id)));
const zones=()=>cfg.zones.join(', ');

function totals(){
  const items=Object.entries(cart).map(([id,q])=>({p:byId[id],q}));
  const sub=items.reduce((a,x)=>a+x.p.price*x.q,0), del=isDel(), n=items.reduce((a,x)=>a+x.q,0);
  const min=del?cfg.deliveryMin:cfg.collectMin, fee=del&&sub<cfg.freeOver?cfg.deliveryFee:0;
  return {items,sub,n,del,min,fee,total:sub+fee,short:Math.max(0,min-sub),toFree:del?Math.max(0,cfg.freeOver-sub):0};
}
// "G11 7SH" → "G11". The last 3 characters are always the inward part, so G1 and G11 never get mixed up.
function outward(v){const s=String(v||'').toUpperCase().replace(/\s+/g,'');return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(s)?s.slice(0,-3):null}
function unit(p){const m=p.size.match(/^(?:(\d+) × )?([\d.]+)(kg|g|ml|L)$/);if(!m)return '';const q=(m[1]||1)*m[2]*(/kg|L/.test(m[3])?1000:1);return gbp(p.price/q*100)+(/ml|L/.test(m[3])?'/100ml':'/100g')}

/* ─── shared parts ─── */
// The house from our loyalty card: store tags, department tiles, price tags and the big red door
const house=(w,h)=>{const r=w*.285,k=w*.075,a=w*.07,m=w/2,f=n=>+n.toFixed(1);return `<svg class="hs" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M${f(k*.5)} ${f(r-k*.35)}L${f(m-a)} ${f(w*.02)}Q${m} ${f(-w*.02)} ${f(m+a)} ${f(w*.02)}L${f(w-k*.5)} ${f(r-k*.35)}Q${w} ${f(r)} ${w} ${f(r+k)}V${f(h-k)}Q${w} ${h} ${f(w-k)} ${h}H${f(k)}Q0 ${h} 0 ${f(h-k)}V${f(r+k)}Q0 ${f(r)} ${f(k*.5)} ${f(r-k*.35)}Z"/></svg>`};
const STORES=[['CC','City Centre','市中心店','217 Hope Street','10am–8pm'],['MU','Finnieston','博物馆店','1303 Argyle Street','10am–9pm'],['UG','West End','格大店','53 Crow Road','10am–8pm']];
const tagOf=c=>`<span class="tag" aria-hidden="true">${house(62,61)}<b>${c}</b></span>`;
const ICON={cart:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="20.5" r="1.3"/><circle cx="18.5" cy="20.5" r="1.3"/><path d="M1.5 2.5h3.6l2.6 13h11.6l2.2-9.6H6"/></svg>',find:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M20.5 20.5l-5-5"/></svg>',menu:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>'};
const cut=(id,alt='',cls='')=>`<img class="${cls}" src="img/${id}.webp" alt="${esc(alt)}" width="640" height="640">`;
const pic=(p,big)=>p&&!p.noimg?`<span class="im"><img src="img/${p.id}.webp" alt="${esc(nm(p))}" ${big?'':'loading="lazy"'} width="640" height="640"></span>`:`<span class="im none"><span lang="zh-Hans">${esc((p?.zh||'').split(' ').slice(0,3).join(' '))}</span><small>${t('Photo coming soon','相片准备中')}</small></span>`;
const bub=p=>p.tag==='new'?`<span class="bub">${t('NEW!','新品!')}</span>`:p.tag==='back'?`<span class="bub back">${t('IT’S BACK!','回归!')}</span>`:'';
const price=(p,u)=>`<div class="pr${p.offer?' of':''}"><b>${p.offer?`<span class="vh">${t('Offer price','优惠价')} </span>`:''}${gbp(p.price)}</b>${p.was?`<s><span class="vh">${t('Was','原价')} </span>${gbp(p.was)}</s>`:''}${u&&unit(p)?`<span class="pu">${unit(p)}</span>`:''}</div>`;
function qty(p,cls=''){
  if(p.oos)return `<button class="add no" disabled>${t('Out of stock','暂时缺货')}</button>`;
  const n=cart[p.id];
  return n?`<div class="stp ${cls}"><button data-q="${p.id}" data-d="-1" aria-label="${t('Remove one','减少')} ${esc(nm(p))}">−</button><span aria-live="polite">${n}</span><button data-q="${p.id}" data-d="1" aria-label="${t('Add one more','增加')} ${esc(nm(p))}">+</button></div>`
          :`<button class="add" data-q="${p.id}" data-d="1" aria-label="${t('Add to basket:','加入购物篮：')} ${esc(nm(p))}"><i aria-hidden="true">+</i><span>${t('Add to basket','加入购物篮')}</span></button>`;
}
const card=p=>`<article class="card"><a href="#p-${p.id}"><span class="ph">${pic(p)}${bub(p)}</span><div class="nm">${esc(nm(p))}</div><div class="sz">${[p.size,unit(p)].filter(Boolean).join(' · ')}</div></a><div class="act">${price(p)}${qty(p)}</div></article>`;
const crumb=a=>`<nav class="crumb" aria-label="Breadcrumb"><a href="#home">${t('Home','主页')}</a>${a.map(([l,h])=>`<span>›</span>${h?`<a href="${h}">${l}</a>`:`<span>${l}</span>`}`).join('')}</nav>`;
const navLinks=()=>`<a href="#dishes">${t('Shop by dish','按料理选购')}</a>`+DEPTS.map(d=>`<a href="#d-${d[0]}">${t(d[1],d[2])}</a>`).join('')+`<a href="#offers">${t('Offers','优惠')}</a>`;

function shell(main){
  const T=totals();
  return `${LIVE?'':`<div class="test"><div class="w"><span>測試版：貨品和原價來自銀豹，優惠跟店內一樣，不會收款</span><button data-act="toggleDel">送貨功能：${cfg.delivery?'已顯示（按此隱藏）':'已隱藏（按此預覽）'}</button><a href="#staff">店員後台</a></div></div>`}
  <div class="serv"><div class="w"><span>${cfg.delivery?t(`Free Click &amp; Collect in the West End, or delivery to ${zones()}`,`格大店免费自取，或送货到 ${zones()}`):t('Free Click &amp; Collect from iMart West End, 53 Crow Road, G11 7SH','到 iMart 格大店免费自取：53 Crow Road, G11 7SH')}</span></div></div>
  <header class="hdr"><div class="w"><button class="menu" data-act="menu" aria-label="${t('Menu','目录')}">${ICON.menu}</button><a class="logo" href="#home" aria-label="iMart Oriental, ${t('shop home','主页')}"><img src="img/logo-red.svg" alt="iMart Oriental" width="278" height="140"></a>
  <form class="srch" role="search"><input id="q" type="search" value="${esc(S.q)}" placeholder="${t('Search sushi, hot pot, 火锅','搜索：火锅、寿司、noodles')}" aria-label="${t('Search products','搜索商品')}" autocomplete="off"><button aria-label="${t('Search','搜索')}">${ICON.find}</button></form>
  <button class="lang" data-act="lang">${t('中文','English')}</button>${LIVE?`<a class="sto" href="#orders">${t('My orders','我的订单')}</a>`:''}<a class="sto" href="#stores">${t('Stores','分店')}</a><a class="bk" href="#basket" aria-label="${t('Basket','购物篮')}, ${T.n}">${ICON.cart}<span id="bk">${gbp(T.sub)}</span></a></div></header>
  <nav class="nav" aria-label="${t('Departments','分类')}"><div class="w">${navLinks()}</div></nav>
  <main id="main">${main}</main>
  <footer class="ft"><div class="w"><div class="fg"><div><b>iMart Oriental</b><p>${t('Authentic Asian groceries in Glasgow','格拉斯哥亚洲超市')}</p></div>
  <nav aria-label="${t('Site','网站')}"><h2>${t('Site','网站')}</h2><a href="#home">${t('Home','主页')}</a>${LIVE?`<a href="#orders">${t('My orders','我的订单')}</a>`:''}<a href="#stores">${t('Store Info','分店资讯')}</a><a href="#contact">${t('Contact Us','联络我们')}</a><a href="#terms">${t('Terms','条款与细则')}</a><a href="#privacy">${t('Privacy','隐私政策')}</a></nav>
  <nav aria-label="${t('Stores','门店')}"><h2>${t('Stores','门店')}</h2>${['City Centre','West End','Finnieston'].map(x=>`<a href="#stores">iMart Oriental ${x}</a>`).join('')}</nav>
  <div><h2>${t('Contact','联络方式')}</h2><a href="mailto:hello@imartoriental.uk">hello@imartoriental.uk</a></div></div><p class="cr">© 2026 iMart Oriental · Glasgow, Scotland</p></div></footer>`;
}

/* ─── pages ─── */
const sec=(h,body,id='',link='')=>`<section class="sec"${id?` id="${id}"`:''}><div class="w"><div class="sh"><h2>${h}</h2>${link}</div>${body}</div></section>`;
const all=(h,l)=>`<a class="see" href="${h}">${l}</a>`;
const DTOP=[['hotpot','Hot pot','火锅'],['sushi','Sushi','寿司'],['korean-bbq','Korean BBQ','韩式烧烤'],['thai-curry','Thai curry','泰国咖喱'],['ramen','Ramen','拉面'],['dumplings','Dumplings','饺子'],['stir-fry','Stir-fry','中式小炒'],['katsu-curry','Katsu curry','日式咖喱']];
const hcard=p=>`<article class="hc"><a href="#p-${p.id}">${pic(p)}</a><div><a href="#p-${p.id}"><span class="nm">${esc(nm(p))}</span><span class="sz">${p.size}</span></a><div class="act">${price(p)}${qty(p)}</div></div></article>`;
function home(){
  const sauce=['miso-red','kimlan-soy-sauce','teriyaki-wok','miso-white'].map(x=>byId[x]).filter(Boolean);
  return `<div class="w"><section class="hero"><div class="ht"><h1>${t('What’s for dinner?','今晚<wbr>吃什么？')}</h1><p>${t('Pick a dish and we’ll show you everything that goes in it.','选一道料理，材料一次配齐。')}</p><a class="btn w2" href="#dishes">${t('See all dishes','查看全部料理')}</a></div>
  <div class="dots">${DTOP.map(([k,e,z])=>`<a href="#dish-${k}">${DISH_ART[k]}<b>${t(e,z)}</b></a>`).join('')}</div></section></div>`
  +sec(t('Around the shop','逛逛店里'),`<div class="depts">${DEPTS.map(d=>`<a href="#d-${d[0]}"><span class="hx">${house(185,200)}${DEPT_ART[d[0]]}</span>${t(d[1],d[2])}</a>`).join('')}</div>`,'depts')
  +sec(t('Start with the sauce','从酱料开始'),`<div class="hcs">${sauce.map(hcard).join('')}</div>`,'',all('#d-sauces',t('See all sauces','查看全部酱料')))
  +sec(t('Shop by cuisine','按菜系选购'),`<div class="cuis">${CUISINES.map(([k,e,z,c,x])=>`<a href="#from-${k}">${t(e,z)}</a>`).join('')}</div>`)
  +`<section class="sec"><div class="w"><div class="hand"><div><h2>${t('Picked by hand, ready to collect.','亲手拣货，到店自取')}</h2><p>${t('Our West End team takes your order off the same shelves you shop in store.','格大店的同事会从店里货架上，为你逐件拣货。')}</p>
  <ol class="how">${[[t('Fill your basket','选好商品'),cfg.collectMin?t(`The minimum order is ${gbp(cfg.collectMin)}.`,`最低消费 ${gbp(cfg.collectMin)}。`):t('There’s no minimum order.','没有最低消费。')],[t('Pick a time','选择时间'),t(`Two-hour slots, from ${cfg.leadHours} hours after you order.`,`每两小时一个时段，下单 ${cfg.leadHours} 小时后可取。`)],[t('Collect for free','免费取货'),t('53 Crow Road, G11 7SH.','53 Crow Road, G11 7SH。')]].map(([h,p])=>`<li><b>${h}</b><span>${p}</span></li>`).join('')}</ol></div>
  <div class="hp" aria-hidden="true">${['light','miso','paste'].map(x=>`<img src="img/hand-${x}.webp" alt="" loading="lazy" width="720" height="1014">`).join('')}</div></div></div></section>`;
}
const dishTiles=()=>`<div class="w">${crumb([[t('Shop by dish','按料理选购')]])}<div class="lh c"><h1>${t('What are you cooking?','今天想煮什么？')}</h1><p>${t('Choose a dish to see its ingredients.','选一道料理，查看所需材料。')}</p></div><div class="dishes">${DISHES.map(d=>`<a href="#dish-${d[0]}"><span>${DISH_ART[d[0]]}</span><b>${t(d[1],d[2])}</b></a>`).join('')}</div></div>`;
// A product can sit in other categories as well (also = "department id + sub number", separated by spaces)
const places=p=>[[p.dept,p.sub],...(p.also||'').split(' ').filter(Boolean).map(x=>[x.slice(0,-1),+x.slice(-1)])];
const inCat=(p,d,s)=>places(p).some(([a,b])=>a===d&&(s==null||b===s));
// Long lists open in steps, so older phones never have to hold a whole department at once
const STEP=()=>matchMedia('(min-width:900px)').matches?48:24;
let LIST=[],HEADS=null;
// In a whole department, products stay together under their sub-department heading
const subIn=(p,d)=>places(p).find(([a])=>a===d)[1];
const cards=(from,to)=>LIST.slice(from,to).map((p,i)=>{
  if(!HEADS)return card(p);
  const k=subIn(p,HEADS[0]),b=LIST[from+i-1];
  return (b&&subIn(b,HEADS[0])===k?'':`<h2 class="gh"><button data-sub="${k}">${t(...HEADS[3][k].split('|'))}</button></h2>`)+card(p);
}).join('');
const moreBar=()=>{const n=LIST.length,k=Math.min(S.shown,n);return n>STEP()?`<p>${t(`Showing ${k} of ${n} products`,`已显示 ${k} / ${n} 款`)}</p><progress max="${n}" value="${k}" aria-hidden="true"></progress>${k<n?`<button class="btn o" data-act="more">${t(`Show ${Math.min(STEP(),n-k)} more`,`再看 ${Math.min(STEP(),n-k)} 款`)}</button>`:''}`:''};
function showMore(){
  const from=S.shown;S.shown=Math.min(from+STEP(),LIST.length);
  $('.grid').insertAdjacentHTML('beforeend',cards(from,S.shown));
  $('.more-bar').innerHTML=moreBar();document.querySelectorAll('.grid .card')[from]?.querySelector('a').focus({preventScroll:true});keep();
}
function list(title,crumbs,base,dept){
  const inSub=dept&&S.sub>=0?base.filter(p=>inCat(p,dept[0],S.sub)):base;
  if(S.brand&&!inSub.some(p=>p.br===S.brand))S.brand='';if(S.country&&!inSub.some(p=>p.cui===S.country))S.country='';
  let L=inSub.filter(p=>(!S.brand||p.br===S.brand)&&(!S.country||p.cui===S.country));
  const bc={};inSub.forEach(p=>{if(p.br&&(!S.country||p.cui===S.country))bc[p.br]=(bc[p.br]||0)+1});const brs=Object.keys(bc).sort((a,b)=>a.localeCompare(b));
  if(S.sort==='low')L=[...L].sort((a,b)=>a.price-b.price);if(S.sort==='high')L=[...L].sort((a,b)=>b.price-a.price);if(S.sort==='az')L=[...L].sort((a,b)=>a.name.localeCompare(b.name));
  L=[...L.filter(p=>!p.oos),...L.filter(p=>p.oos)];
  HEADS=dept&&S.sub<0&&S.sort==='pop'?dept:null;if(HEADS)L=[...L].sort((a,b)=>subIn(a,dept[0])-subIn(b,dept[0]));
  LIST=L;S.shown=Math.max(S.shown,STEP());
  const cs=CUISINES.filter(([k])=>inSub.some(p=>p.cui===k));
  return `<div class="w">${crumb(crumbs)}<div class="lh c"><h1>${title}</h1></div>
  ${dept?`<div class="chips"><button class="chip${S.sub<0?' on':''}" data-sub="-1">${t('All','全部')}</button>${dept[3].map((s,i)=>`<button class="chip${S.sub===i?' on':''}" data-sub="${i}">${t(...s.split('|'))}</button>`).join('')}</div>`:''}
  <div class="tools"><span class="n">${L.length} ${t(L.length===1?'product':'products','款商品')}</span>
  ${cs.length>1?`<label><span>${t('Cuisine','菜系')}</span><select id="fc" aria-label="${t('Cuisine','菜系')}"><option value="">${t('All cuisines','所有菜系')}</option>${cs.map(([k,e,z])=>`<option value="${k}"${S.country===k?' selected':''}>${t(e,z)}</option>`).join('')}</select></label>`:''}
  ${brs.length>1||S.brand?`<label><span>${t('Brand','品牌')}</span><select id="fb" aria-label="${t('Brand','品牌')}"><option value="">${t('All brands','所有品牌')}</option>${brs.map(b=>`<option value="${esc(b)}"${S.brand===b?' selected':''}>${esc(b)} (${bc[b]})</option>`).join('')}</select></label>`:''}
  <label><span>${t('Sort by','排序')}</span><select id="so" aria-label="${t('Sort by','排序')}">${[['pop',t('Featured','推荐')],['low',t('Price: low to high','价格由低至高')],['high',t('Price: high to low','价格由高至低')],['az',t('A to Z','名称')]].map(([k,l])=>`<option value="${k}"${S.sort===k?' selected':''}>${l}</option>`).join('')}</select></label></div>
  ${L.length?`<div class="grid">${cards(0,S.shown)}</div><div class="more-bar">${moreBar()}</div>`:`<div class="empty"><img src="img/cart.png" alt=""><p>${t('Nothing here yet. Try another word, or browse the departments.','没有找到商品，试试其他关键词或浏览分类。')}</p><a class="btn" href="#depts">${t('Browse departments','浏览分类')}</a></div>`}<div style="height:64px"></div></div>`;
}
function dishPage(d){
  return `<div class="w">${crumb([[t('Shop by dish','按料理选购'),'#dishes'],[t(d[1],d[2])]])}<div class="dh"><span class="art">${DISH_ART[d[0]]}</span><div><h1>${t(d[1],d[2])}</h1><p>${t('Pick what you need, ingredient by ingredient.','按材料分类，方便你逐样选购。')}</p></div></div>
  <div class="chips">${d[4].map((g,i)=>`<button class="chip" data-jump="g${i}">${t(g[0],g[1])}</button>`).join('')}</div>
  ${d[4].map((g,i)=>`<section class="grp" id="g${i}"><h2>${t(g[0],g[1])}</h2><div class="grid">${g[2].map(x=>card(byId[x])).join('')}</div></section>`).join('')}</div>`;
}
// Ingredients and allergens from the pack (labels.js). The ingredient list stays in the pack's English in both languages
function labelInfo(p){
  const l=LABELS[p.id];if(!l)return `<p>${t('We are still adding this from the pack label. Please ask us before you order if you have an allergy.','我们正在按包装标签补上资料。如有过敏，请在下单前先向我们查询。')}</p>`;
  const list=a=>a.map(x=>t(...ALLERGENS[x].split('|'))).join(S.zh?'、':', ');
  return `<p><b>${t('Contains','含有')}</b>: ${list(l.has)}</p>${l.may.length?`<p><b>${t('May contain','可能含有')}</b>: ${list(l.may)}</p>`:''}<p lang="en"><b>${t('Ingredients','成分')}</b>: ${esc(l.ing).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}</p><p class="small">${t('Recipes can change. Always read the label on the pack.','配方可能更改，食用前请务必查看包装标签。')}</p>`;
}
function product(p){
  const d=DEPTS.find(x=>x[0]===p.dept), rel=PRODUCTS.filter(x=>x.dept===p.dept&&x.id!==p.id&&!x.oos).sort((a,b)=>(b.sub===p.sub)-(a.sub===p.sub)||!!a.noimg-!!b.noimg).slice(0,4);
  const other=S.zh?p.name:p.zh, use=dishesOf(p);
  return `<div class="w">${crumb([[t(d[1],d[2]),'#d-'+d[0]],[t(...d[3][p.sub].split('|')),`#d-${d[0]}-${p.sub}`],[esc(nm(p))]])}<div class="pd"><div class="l">${house(400,420)}${pic(p,1)}${bub(p)}</div><div><h1>${esc(nm(p))}</h1><div class="zh" lang="${S.zh?'en':'zh-Hans'}">${esc(other)}</div>${p.size?`<div class="sz" style="margin-top:8px">${p.size}</div>`:''}${price(p,1)}<div class="buy">${qty(p)}</div>
  <div class="info"><b>${t('Free Click & Collect','免费到店自取')}</b>${t('iMart West End, 53 Crow Road, G11 7SH','iMart 格大店，53 Crow Road, G11 7SH')}${cfg.delivery?`<b style="margin-top:10px">${t('Local delivery','本地送货')}</b>${t(`${gbp(cfg.deliveryFee)}, free over ${gbp(cfg.freeOver)}`,`${gbp(cfg.deliveryFee)}，满 ${gbp(cfg.freeOver)} 免运费`)}`:''}</div>
  <details open><summary>${t('Ingredients and allergens','成分与过敏原')}</summary>${labelInfo(p)}</details>
  <details><summary>${t('Storage','储存方法')}</summary><p>${p.dept==='frozen'?t('Keep frozen. Do not refreeze once defrosted.','请冷冻保存，解冻后不要再次冷冻。'):p.dept==='fresh'?t('Keep refrigerated. Check the pack for use-by date.','请冷藏保存，保质期请看包装。'):t('Store in a cool, dry place. Check the pack once opened.','请存放于阴凉干燥处，开封后请参考包装说明。')}</p></details>
  ${use.length?`<div class="use"><b>${t('Use it for','适合用来做')}</b>${use.map(x=>`<a class="chip" href="#dish-${x[0]}">${t(x[1],x[2])}</a>`).join('')}</div>`:''}</div></div></div>`
  +sec(t('You might also like','你可能也喜欢'),`<div class="rail">${rel.map(card).join('')}</div>`);
}
function sumBox(T,btn){
  const need=T.short>0, pct=Math.min(100,T.sub/T.min*100);
  return `<aside class="sum"><h2>${t('Order summary','订单摘要')}</h2><div class="r"><span>${t(`${T.n} item${T.n===1?'':'s'}`,`${T.n} 件商品`)}</span><span>${gbp(T.sub)}</span></div><div class="r"><span>${T.del?t('Delivery','送货'):t('Collection','自取')}</span><span>${T.fee?gbp(T.fee):t('Free','免费')}</span></div><div class="r t"><span>${t('Total','合计')}</span><span>${gbp(T.total)}</span></div>
  <div class="bar${need?'':' ok'}"><i style="width:${pct}%"></i></div><p class="hint">${need?t(`Add ${gbp(T.short)} more to reach the ${gbp(T.min)} minimum.`,`再加 ${gbp(T.short)} 即达 ${gbp(T.min)} 最低消费。`):T.toFree>0?t(`Add ${gbp(T.toFree)} more for free delivery.`,`再加 ${gbp(T.toFree)} 可免运费。`):t('You’ve reached the minimum order.','已达最低消费。')}</p>${btn}</aside>`;
}
const modes=()=>cfg.delivery?`<div class="opt"><button data-mode="collect" class="${isDel()?'':'on2'}" aria-pressed="${!isDel()}"><b>${t('Click & Collect','到店自取')}</b><span>${t('Free','免费')} · ${t('minimum','最低')} ${gbp(cfg.collectMin)}</span></button><button data-mode="delivery" class="${isDel()?'on2':''}" aria-pressed="${isDel()}"><b>${t('Delivery','送货')}</b><span>${gbp(cfg.deliveryFee)} · ${t('minimum','最低')} ${gbp(cfg.deliveryMin)}</span></button></div>`:'';
function basket(){
  const T=totals();
  if(!T.n)return `<div class="empty"><img src="img/cart.png" alt=""><h1>${t('Your basket is empty','购物篮是空的')}</h1><a class="btn" href="#depts">${t('Start shopping','开始选购')}</a></div>`;
  return `<div class="w">${crumb([[t('Basket','购物篮')]])}<div class="lh"><h1>${t('Your basket','购物篮')}</h1></div><div class="two"><div>${modes()}${T.items.map(({p,q})=>`<div class="line"><a href="#p-${p.id}">${pic(p)}</a><div class="d"><a class="nm" href="#p-${p.id}">${esc(nm(p))}</a><div class="small">${[p.size,gbp(p.price)+t(' each',' / 件')].filter(Boolean).join(' · ')}</div></div>${qty(p,'s')}<b>${gbp(p.price*q)}</b></div>`).join('')}</div>
  ${sumBox(T,`<button class="btn wide" data-go="checkout" ${T.short>0?'disabled':''}>${t('Go to checkout','去结账')}</button>`)}</div></div>`;
}
function days(){
  if(LIVE)return S.days.map((d,i)=>({l:dayName(d.day),k:d.day,sl:d.slots}));
  const now=new Date(), out=[];
  for(let i=0;out.length<4&&i<7;i++){
    const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i), k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const [o,c]=SPECIAL[k]||OPEN, sl=[];
    for(let h=o;h+2<=c||(h<c&&h+1<=c);h+=2){const e=Math.min(h+2,c);if(i>0||h>=now.getHours()+now.getMinutes()/60+cfg.leadHours)sl.push(`${h}:00–${e}:00`)}
    if(sl.length)out.push({l:i===0?t('Today','今天'):i===1?t('Tomorrow','明天'):d.toLocaleDateString(S.zh?'zh-CN':'en-GB',{weekday:'short',day:'numeric',month:'short'}),k,sl});
  }
  return out;
}
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London'}).format(new Date());
// The order server works out offers itself; this is for the demo
if(!LIVE)for(const o of OFFERS){const p=byId[o.id],d=today();if(p&&o.price<p.price&&!(d<o.from)&&!(d>o.to)){if(o.was)p.was=p.price;p.offer=true;p.price=o.price}}
function dayName(k,long){const n=(Date.parse(k)-Date.parse(today()))/864e5;return !long&&n===0?t('Today','今天'):!long&&n===1?t('Tomorrow','明天'):new Date(k+'T12:00:00Z').toLocaleDateString(S.zh?'zh-CN':'en-GB',{weekday:long?'long':'short',day:'numeric',month:long?'long':'short',timeZone:'UTC'})}
const pcMsg=()=>{const v=S.form.pc;if(!v)return '';const o=outward(v);return !o?`<div class="bad">${t('Enter a full postcode, like G11 7SH.','请输入完整邮编，例如 G11 7SH。')}</div>`:cfg.zones.includes(o)?`<div class="ok">${t('Good news, we deliver to','可以送货到')} ${o}.</div>`:`<div class="bad">${t(`Sorry, we don’t deliver to ${o} yet. You can still collect in store.`,`抱歉，暂时未能送货到 ${o}，你可以选择到店自取。`)}</div>`};
const fld=(id,l,a)=>`<label class="lbl" for="${id}">${l}</label><input id="${id}" data-f="${id}" value="${esc(S.form[id])}" ${a}>`;
function checkout(){
  const T=totals();if(!T.n)return basket();
  const D=days();if(!D.length||S.paused)return `<div class="empty"><img src="img/cart.png" alt=""><h1>${t('Online orders are paused','网上订单暂停')}</h1><p>${t('Please try again later, or visit us in store.','请稍后再试，或到店选购。')}</p></div>`;if(S.day>=D.length)S.day=0;const d=D[S.day];if(!d.sl.includes(S.slot))S.slot=d.sl[0];
  return `<div class="w">${crumb([[t('Basket','购物篮'),'#basket'],[t('Checkout','结账')]])}<div class="lh"><h1>${t('Checkout','结账')}</h1></div><div class="two"><div>
  <section class="step f"><h2>${T.del?t('Delivery','送货'):t('Collection','自取')}</h2>${modes()}
  ${T.del?`${fld('pc',t('Postcode','邮编'),'autocomplete="postal-code" placeholder="G11 7SH" style="max-width:220px"')}<div id="pcm" aria-live="polite">${pcMsg()}</div><label class="lbl" for="ad">${t('Address','地址')}</label><textarea id="ad" data-f="ad" autocomplete="street-address">${esc(S.form.ad)}</textarea>`:`<div class="box on2"><b>iMart Oriental West End</b><span>53 Crow Road, Glasgow G11 7SH</span></div>`}
  <span class="lbl">${T.del?t('Delivery time','送货时间'):t('Collection time','取货时间')}</span><div class="chips">${D.map((x,i)=>`<button class="chip${i===S.day?' on':''}" data-day="${i}">${x.l}</button>`).join('')}</div><div class="slots">${d.sl.map(s=>`<button data-slot="${s}" class="${s===S.slot?'on2':''}" aria-pressed="${s===S.slot}">${s}</button>`).join('')}</div></section>
  <section class="step f" style="border:0"><h2>${t('Your details','你的资料')}</h2>${fld('nm',t('Full name','姓名'),'autocomplete="name"')}${fld('ph',t('Mobile number','手机号码'),'type="tel" autocomplete="tel"')}${fld('em',t('Email, for order updates','电邮（接收订单通知）'),'type="email" autocomplete="email"')}</section>
  <section class="step f" style="border:0"><h2>${t('Payment','付款')}</h2><div class="box on2"><b>${t('Pay in store when you collect','到店取货时付款')}</b><span>${t('Pay at the till. Nothing is charged online.','在收银处付款，网上不会收费。')}</span></div><p class="small" style="margin-top:14px">${t('If something is out of stock, we take it off your total and tell you by email.','如有缺货，我们会从总额中扣除，并以电邮通知你。')}</p>
  <label class="agree"><input type="checkbox" id="ag" data-f="ag" ${S.form.ag?'checked':''}><span>${t('I agree to the <a href="#terms">terms</a>. See how we use your details in our <a href="#privacy">privacy policy</a>.','我同意<a href="#terms">条款与细则</a>。<a href="#privacy">隐私政策</a>说明我们如何使用你的资料。')}</span></label></section></div>
  ${sumBox(T,`${S.err.length?`<div class="err" role="alert">${S.err.join('<br>')}</div>`:''}<button class="btn wide" data-act="pay" ${T.short>0||S.busy?'disabled':''}>${S.busy?t('Placing your order…','正在提交…'):t('Place order','提交订单')}</button><p class="small" style="margin-top:10px;text-align:center">${t('Pay in store','到店付款')} · ${gbp(T.total)}</p>`)}</div></div>`;
}
function validate(){
  const T=totals(),f=S.form,e=[];
  if(T.del){if(!cfg.zones.includes(outward(f.pc)))e.push(t('Enter a postcode in our delivery area.','请输入送货范围内的邮编。'));if(!f.ad?.trim())e.push(t('Enter your address.','请输入地址。'))}
  if(!f.nm?.trim())e.push(t('Enter your name.','请输入姓名。'));
  if(!/^\+?[\d ]{10,}$/.test(f.ph?.trim()||''))e.push(t('Enter your mobile number.','请输入手机号码。'));
  if(!/^\S+@\S+\.\S+$/.test(f.em?.trim()||''))e.push(t('Enter a valid email.','请输入有效电邮。'));
  if(!f.ag)e.push(t('Tick the box to agree to the terms.','请勾选同意条款。'));
  return e;
}
// What went wrong, in the customer's words. The server sends the code.
const WHY={paused:['Online orders are paused. Please try again later.','网上订单暂停，请稍后再试。'],name:['Enter your name.','请输入姓名。'],phone:['Check your phone number.','请检查电话号码。'],email:['Check your email address.','请检查电邮地址。'],
  oos:['Something in your basket has just gone out of stock. We’ve removed it. Please check your basket.','购物篮内有商品刚刚缺货，已为你移除，请再确认。'],price_changed:['A price has changed. Please check the new total, then place your order again.','有商品价格已更新，请确认新的总额后再提交。'],
  min:['Your basket is below the minimum order.','未达最低消费。'],max:['This order is too large to pay in store. Please split it, or email us.','订单金额超出到店付款上限，请减少商品或电邮联络我们。'],
  slot:['That collection time is no longer available. Please choose another.','该取货时间已不可选，请选择其他时间。'],slot_full:['That collection time has just filled up. Please choose another.','该取货时间刚刚满额，请选择其他时间。'],
  max_open:['You already have orders waiting. Please collect or cancel one first.','你有未取的订单，请先取货或取消。'],started:['We’ve already started packing this order. Please call in or email us to change it.','我们已开始备货，如需更改请到店或电邮联络。'],too_many:['Too many tries. Please wait a while.','尝试次数过多，请稍后再试。']};
const why=c=>t(...(WHY[c]||['Something went wrong. Your order may not have gone through. Please try again.','出现问题，订单可能未提交，请再试一次。']));
async function api(path,body){
  const r=await fetch('/api/'+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{}).catch(()=>null), d=await r?.json().catch(()=>null);
  if(!r||!r.ok||!d)throw Object.assign(new Error(d?.error||'network'),{code:d?.error||'network',ids:d?.ids});
  return d;
}
async function loadShop(){ // prices, stock, opening hours and free collection times
  const d=await api('shop');
  S.days=d.days;S.paused=d.paused;S.info=d;Object.assign(cfg,{delivery:false,collectMin:d.collectMin/100,leadHours:d.leadHours});OPEN.splice(0,2,...d.open);
  for(const p of PRODUCTS){p.shelf??=p.price;const o=d.over[p.id];p.price=o?o.pence/100:p.shelf;p.oos=!!o?.oos;p.offer=!!o?.offer;p.was=o?.was/100||0}
}
const d3=k=>new Date(k+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'}).toUpperCase(); // same order numbers as the server
async function place(){
  if(S.busy)return;S.err=validate();if(S.err.length)return render();
  const T=totals(),f=S.form,d=days()[S.day];
  if(!LIVE){
    S.last={no:d3(d.k)+'-W'+(1001+orders.length),status:'new',mode:T.del?'delivery':'collect',when:`${d.l} (${d.k.split('-').reverse().slice(0,2).join('/')}) ${S.slot}`,name:f.nm.trim(),phone:f.ph.trim(),email:f.em.trim(),pc:T.del?f.pc.trim().toUpperCase():'',addr:T.del?f.ad.trim():'',total:T.total,lines:T.items.map(({p,q})=>({id:p.id,q,price:p.price}))};
    orders=[S.last,...orders];LS.set('im2_orders',orders);S.tab='new';cart={};LS.set('im2_cart',cart);location.hash='done';return;
  }
  // The same key until the order goes through, so tapping twice or a lost connection cannot make two orders
  const body={items:T.items.map(({p,q})=>({id:p.id,q})),total:T.items.reduce((a,{p,q})=>a+Math.round(p.price*100)*q,0),day:d.k,slot:S.slot,name:f.nm,phone:f.ph,email:f.em,agree:!!f.ag,lang:S.zh?'zh':'en'};
  const print=JSON.stringify(body);let k=LS.get('im2_try',null);if(k?.print!==print)LS.set('im2_try',k={print,key:crypto.randomUUID()});
  S.busy=true;render();
  try{const o=await api('orders',{...body,idem:k.key});S.order=o;remember(o.token);cart={};LS.set('im2_cart',cart);LS.set('im2_try',null);S.busy=false;location.hash='order-'+o.token}
  catch(e){
    S.busy=false;S.err=[why(e.code)];
    if(e.code==='oos')for(const id of e.ids)delete cart[id];LS.set('im2_cart',cart);
    if(/^(oos|price_changed|slot|slot_full|paused|min)$/.test(e.code))await loadShop().catch(()=>{});
    render();$('.err')?.scrollIntoView({block:'center'});
  }
}
const STATE={new:['We’ve got your order','已收到订单'],picking:['We’re packing your order','正在备货'],ready:['Ready to collect','可以取货'],done:['Collected. Thank you!','已取货，谢谢！'],cancelled:['Order cancelled','订单已取消'],expired:['Not collected, so cancelled','逾时未取，已取消']};
function orderPage(token){ // live orders; the link in the customer's email opens this page
  const o=S.order;
  if(o===null)return `<div class="empty"><img src="img/cart.png" alt=""><h1>${t('We can’t find that order','找不到这张订单')}</h1><a class="btn" href="#home">${t('Back to shop','返回网店')}</a></div>`;
  if(!o||o.token!==token)return `<div class="empty" aria-live="polite">${t('Loading your order…','正在载入订单…')}</div>`;
  const on=/^(new|picking|ready)$/.test(o.status);
  return `<div class="w narrow">${o.status==='new'?'<img src="img/cart.png" alt="">':''}<p class="small">${t('Order','订单')} ${o.no}</p><h1>${t(...STATE[o.status])}</h1>${on?`<p>${t('Collect from iMart West End, 53 Crow Road','到 iMart 格大店取货，53 Crow Road')}<br><b>${dayName(o.day,true)} ${o.slot}</b></p><p class="small" style="margin-top:12px">${o.status==='ready'?t('Show this order number at the till.','到收银处请出示订单号码。'):t('Please wait for our “ready” email before you come.','请等收到“可以取货”的电邮后才前来。')}</p>`:''}
  ${S.err.length?`<div class="err" role="alert" style="margin-top:16px">${S.err.join('<br>')}</div>`:''}
  <div class="card2">${o.lines.map(l=>`<div class="r"${l.oos?' style="color:var(--mut)"':''}><span>${l.q} × ${esc(S.zh?l.zh:l.name)} ${esc(l.size)}${l.oos?` <b>(${t('out of stock','缺货')})</b>`:''}</span><span>${l.oos?`<s>${gbp(l.price*l.q/100)}</s>`:gbp(l.price*l.q/100)}</span></div>`).join('')}${on||o.status==='done'?`<div class="r t"><span>${o.status==='done'?t('Total','合计'):t('To pay in store','到店付款')}</span><span>${gbp(o.due/100)}</span></div>`:''}</div>
  <p style="margin-top:22px"><a class="btn" href="#home">${t('Back to shop','返回网店')}</a></p>${o.status==='new'?`<p style="margin-top:14px"><button class="lnk" data-act="cancel">${S.sure?t('Tap again to cancel this order','再按一次确认取消'):t('Cancel this order','取消订单')}</button></p>`:''}</div>`;
}
// My orders: this browser remembers the secret links of its orders (placed here, or opened from the email). No account needed
const mine=()=>LS.get('im2_mine',[]);
const remember=k=>LS.set('im2_mine',[k,...mine().filter(x=>x!==k)].slice(0,10));
function myOrders(){
  const L=S.mine,none=!mine().length;
  return `<div class="w">${crumb([[t('My orders','我的订单')]])}<div class="lh"><h1>${t('My orders','我的订单')}</h1></div>${none?`<p>${t('No orders on this device yet. To see an order from another device, use the button in your order email.','这部装置还没有订单。如用其他装置下单，请按订单电邮里的按钮查看。')}</p>`
  :!L?`<p aria-live="polite">${t('Loading your orders…','正在载入订单…')}</p>`
  :`${S.err.length?`<div class="err" role="alert">${S.err.join('<br>')}</div>`:''}<div class="mine">${L.map(o=>`<a href="#order-${o.token}"><span><b>${t(...STATE[o.status])}</b>${o.no}<br>${t('Collect','取货')} ${dayName(o.day,true)} <span style="white-space:nowrap">${o.slot}</span></span>${/^(cancelled|expired)$/.test(o.status)?'':`<b class="amt">${gbp(o.due/100)}</b>`}</a>`).join('')}</div>`}</div>`;
}
async function loadMine(){
  const got=await Promise.all(mine().map(k=>api('orders/'+k).catch(e=>e.code==='not_found'?k:null)));
  const gone=got.filter(x=>typeof x==='string');if(gone.length)LS.set('im2_mine',mine().filter(k=>!gone.includes(k)));
  S.mine=got.filter(x=>x?.token).sort((a,b)=>b.no.split('-W')[1]-a.no.split('-W')[1]);S.err=got.includes(null)?[why('network')]:[];
  if(cur==='orders')render();
}
async function loadOrder(token){try{const o=await api('orders/'+token);S.order=o;if(!mine().includes(token))remember(token)}catch(e){if(e.code==='not_found')S.order=null;else S.err=[why(e.code)]}if(cur==='order-'+token)render()}
async function cancelOrder(){if(!S.sure){S.sure=true;return render()}S.sure=false;try{S.order=await api(`orders/${S.order.token}/cancel`,{});S.err=[]}catch(e){S.err=[why(e.code)];return loadOrder(S.order.token)}render()}
function done(){const o=S.last;if(!o)return basket();return `<div class="w narrow"><img src="img/cart.png" alt=""><h1>${t(`Thank you, order ${o.no} is in`,`谢谢，已收到订单 ${o.no}`)}</h1><p>${o.mode==='delivery'?t('Delivery to','送货到')+' '+esc(o.pc):t('Collect from iMart West End, 53 Crow Road','到 iMart 格大店取货，53 Crow Road')}<br><b>${o.when}</b></p><p class="small" style="margin:14px 0 22px">${t('To pay in store','到店付款')}: ${gbp(o.total)}. ${t('We’ll email you when it’s ready.','备好货会发电邮通知你。')}</p><a class="btn" href="#home">${t('Back to shop','返回网店')}</a><p class="small" style="margin-top:18px">測試版：<a href="#staff" style="text-decoration:underline">到店員後台看這張訂單</a></p></div>`}
const contact=()=>`<div class="w">${crumb([[t('Contact Us','联络我们')]])}<div class="lh"><h1>${t('Contact Us','联络我们')}</h1></div><div class="info ct"><a href="mailto:hello@imartoriental.uk">hello@imartoriental.uk</a><a href="https://www.instagram.com/imart_glasgow/">Instagram</a><a href="https://www.facebook.com/profile.php?id=61559972515375">Facebook</a></div></div>`;
function stores(){const [o,c]=OPEN;return `<div class="w">${crumb([[t('Collection and stores','自取与分店')]])}<div class="lh"><h1>${t('Click & Collect','到店自取')}</h1></div><div class="info" style="max-width:640px;font-size:16px"><b>iMart Oriental West End</b>53 Crow Road, Glasgow G11 7SH<br>${t('Open daily','每天')} ${o}:00–${c}:00${t('. Holiday hours may differ.','，节日时间或有不同。')}</div>${cfg.delivery?`<div class="info" style="max-width:640px;font-size:16px"><b>${t('Delivery','送货')}</b>${zones()}<br>${t(`Minimum ${gbp(cfg.deliveryMin)}. ${gbp(cfg.deliveryFee)}, free over ${gbp(cfg.freeOver)}.`,`最低消费 ${gbp(cfg.deliveryMin)}，运费 ${gbp(cfg.deliveryFee)}，满 ${gbp(cfg.freeOver)} 免运费。`)}</div>`:''}<p>${t('Online orders are collected from the West End store only.','网上订单只限到格大店取货。')}</p><h2 class="gh" style="margin-top:40px">${t('Our stores','我们的分店')}</h2><div class="sts">${STORES.map(x=>`<div>${tagOf(x[0])}<p><b>${t(x[1],x[2])}</b><br>${x[3]}<br>${x[4]}</p></div>`).join('')}</div></div>`}

/* ─── staff screen (Chinese) ─── */
const ST=[['new','新訂單'],['picking','揀貨中'],['ready','待取／待送'],['done','完成']];
const refund=o=>o.lines.filter(l=>l.oos).reduce((a,l)=>a+l.price*l.q,0);
function staff(){
  const tab=S.tab, L=orders.filter(o=>o.status===tab);
  const num=(k,l,h,step=1)=>`<div class="set"><label for="c-${k}">${l}<span>${h}</span></label><input id="c-${k}" data-cfg="${k}" type="number" min="0" step="${step}" value="${cfg[k]}"></div>`;
  const body=tab==='set'?`<div class="ord"><h3>送貨</h3><div class="set"><div>在網店顯示送貨<span>關閉時，客人只會看到自取</span></div><button class="sw${cfg.delivery?' on':''}" role="switch" aria-checked="${cfg.delivery}" aria-label="在網店顯示送貨" data-act="toggleDel"></button></div>
   <div class="set full"><label for="c-zones">送貨郵區<span>用逗號分隔</span></label><input id="c-zones" data-cfg="zones" value="${esc(cfg.zones.join(', '))}"></div>
   ${num('deliveryMin','送貨最低消費 £','少於這個金額不能落單')}${num('deliveryFee','運費 £','每張送貨單',.01)}${num('freeOver','免運費門檻 £','買滿即免運費')}</div>
   <div class="ord"><h3>自取</h3>${num('collectMin','自取最低消費 £','想取消最低消費，填 0')}${num('leadHours','最早取貨時間（小時）','落單後多少小時才可以取貨')}</div><p class="small" id="saved" aria-live="polite">改動會即時用在網店。測試版只存在這部裝置。</p><button class="btn o" style="margin-top:14px" data-act="resetCfg">還原預設</button>`
  :L.map(o=>{const all=o.lines.every(l=>l.picked||l.oos);return `<article class="ord"><div class="r" style="padding:0"><h3>${o.no} · ${o.mode==='delivery'?'送貨 '+esc(o.pc):'自取'}</h3><h3>${gbp(o.total-refund(o))}</h3></div><p>${o.when}</p><p class="small">${esc(o.name)} · ${esc(o.phone)}${o.addr?'<br>'+esc(o.addr):''}</p><span class="pill">到店付款</span>${refund(o)?`<span class="pill r">缺貨扣除 ${gbp(refund(o))}</span>`:''}
   <div style="margin:8px 0 14px">${o.lines.map((l,i)=>`<div class="pick${l.oos?' gone':''}">${pic(byId[l.id])}<div class="n">${esc(byId[l.id]?.zh)}<span>${esc(byId[l.id]?.name)}${byId[l.id]?.size?' · '+byId[l.id].size:''}</span></div><b>× ${l.q}</b>${tab==='picking'?`<button class="mini" data-oos="${o.no}:${i}">${l.oos?'有貨':'缺貨'}</button><input type="checkbox" aria-label="已揀 ${esc(byId[l.id]?.zh)}" data-pick="${o.no}:${i}" ${l.picked?'checked':''} ${l.oos?'disabled':''}>`:''}</div>`).join('')}</div>
   ${tab==='done'?'':`<button class="btn wide" data-adv="${o.no}" ${tab==='picking'&&!all?'disabled':''}>${tab==='new'?'開始揀貨':tab==='picking'?(all?(o.mode==='delivery'?'揀好了，叫司機（模擬）':'揀好了，通知客人來取'):'全部剔好或標記缺貨後才可以完成'):(o.mode==='delivery'?'司機已取貨':'客人已取貨')}</button>`}</article>`}).join('')||'<div class="empty"><img src="img/cart.png" alt="">這裡沒有訂單。到網店落一張測試訂單試試。</div>';
  return `<div class="adm" lang="zh-Hant"><div class="ah"><div class="w"><div><b>網上訂單 · West End</b><span>共 ${orders.length} 張測試訂單</span></div><a class="mini" style="color:#1a1a1a;line-height:36px" href="#home">返回網店</a></div></div><div class="tabs"><div class="w">${ST.map(([k,l])=>`<button data-tab="${k}" class="${tab===k?'on':''}">${l} ${orders.filter(o=>o.status===k).length}</button>`).join('')}<button data-tab="set" class="${tab==='set'?'on':''}">設定</button></div></div><div class="w ob">${body}</div></div>`;
}

/* ─── router ─── */
const has=p=>[p.name,p.zh,...dishesOf(p).flatMap(d=>[d[1],d[2]]),...(CUISINES.find(c=>c[0]===p.cui)||[]).slice(1,3),...DEPTS.filter(d=>inCat(p,d[0])).flatMap(d=>[d[1],d[2],...d[3].filter((_,i)=>inCat(p,d[0],i))])].join(' ').toLowerCase();
// Traditional to Simplified, for the characters used in products.js
const TRAD=Object.fromEntries('乾干 亞亚 佈布 來来 個个 傢家 傳传 凍冻 剋克 匯汇 唸念 國国 圓圆 團团 場场 塊块 壽寿 婦妇 媽妈 寬宽 寶宝 將将 師师 幹干 廕荫 廚厨 張张 彙汇 後后 恆恒 慄栗 戀恋 捲卷 撈捞 時时 東东 條条 榦干 樂乐 樹树 機机 檯台 檸柠 歡欢 殻壳 殼壳 減减 湯汤 滙汇 滷卤 漿浆 濃浓 灣湾 烏乌 無无 熱热 燒烧 燙烫 營营 瓏珑 痠酸 發发 盃杯 碼码 礦矿 穀谷 箇个 節节 籠笼 糧粮 糰团 約约 紅红 納纳 紐纽 純纯 紙纸 級级 統统 絲丝 絹绢 維维 緻致 羅罗 腸肠 膚肤 臘腊 臺台 與与 華华 萬万 葉叶 葯药 蔥葱 蔭荫 薈荟 薹苔 藥药 蘆芦 蘭兰 蝦虾 螄蛳 蠔蚝 衛卫 裝装 記记 調调 護护 讚赞 豐丰 豬猪 貓猫 貨货 費费 資资 賓宾 賣卖 質质 贊赞 軟软 農农 達达 醣糖 醬酱 鈴铃 錦锦 鍋锅 鎭镇 鎮镇 長长 閤合 闆板 陽阳 雙双 雜杂 雞鸡 雲云 韆千 韓韩 響响 順顺 預预 頭头 風风 颱台 飛飞 飯饭 飲饮 餃饺 餅饼 養养 髮发 鬆松 魚鱼 魷鱿 鮮鲜 鰹鲣 鰻鳗 鵝鹅 鷄鸡 鹵卤 鹹咸 鹽盐 麗丽 麥麦 麩麸 麪面 麫面 麯曲 麴曲 麵面 黃黄 點点 鼕冬 齣出 龍龙'.split(' ').map(x=>[...x]));
const search=q=>{const w=q.toLowerCase().replace(/[^\x00-\x7f]/g,c=>TRAD[c]||c).split(/\s+/).filter(Boolean);const own=p=>{const n=(p.name+' '+p.zh).toLowerCase();return w.every(x=>n.includes(x))};
  // Names that match come before products found through their dish, cuisine or category
  return PRODUCTS.filter(p=>{const h=has(p);return w.every(x=>h.includes(x))}).sort((a,b)=>own(b)-own(a))};
let cur='';
function view(h){
  let m;
  if(!LIVE&&h==='staff')return staff();
  let main=home();
  if(m=h.match(/^d-([a-z]+)/)){const d=DEPTS.find(x=>x[0]===m[1]);if(d)main=list(t(d[1],d[2]),[[t(d[1],d[2])]],PRODUCTS.filter(p=>inCat(p,d[0])),d)}
  else if(m=h.match(/^from-(.+)/)){const c=CUISINES.find(x=>x[0]===m[1]);if(c)main=list(t(c[1],c[2]),[[t(c[1],c[2])]],PRODUCTS.filter(p=>p.cui===c[0]))}
  else if(m=h.match(/^dish-(.+)/)){const d=DISHES.find(x=>x[0]===m[1]);if(d)main=dishPage(d)}
  else if(m=h.match(/^p-(.+)/)){if(byId[m[1]])main=product(byId[m[1]])}
  else if(h==='dishes')main=dishTiles();
  else if(h==='offers')main=list(t('This week’s offers','本周优惠'),[[t('Offers','优惠')]],PRODUCTS.filter(p=>p.offer));
  else if(h==='search')main=list(t(`Results for “${esc(S.q)}”`,`“${esc(S.q)}”的搜索结果`),[[t('Search','搜索')]],search(S.q));
  else if(h==='basket')main=basket();else if(h==='checkout')main=checkout();else if(h==='done')main=done();else if(h==='stores')main=stores();else if(h==='contact')main=contact();else if(LEGAL[h])main=legal(h);
  else if(LIVE&&h==='orders')main=myOrders();
  else if(LIVE&&(m=h.match(/^order-([\w-]+)$/)))main=orderPage(m[1]);
  return shell(main);
}
const hash=()=>location.hash.slice(1)||'home';
function render(){
  const a=document.activeElement, key=a&&(a.id?'#'+a.id:a.dataset?.q?`[data-q="${a.dataset.q}"][data-d="${a.dataset.d}"]`:''), x=[...document.querySelectorAll('.rail,.chips')].map(e=>e.scrollLeft);
  document.documentElement.lang=S.zh?'zh-Hans':'en';
  $('#app').innerHTML=view(cur);
  document.querySelectorAll('.rail,.chips').forEach((e,i)=>e.scrollLeft=x[i]||0);
  document.querySelectorAll('.nav a').forEach(e=>e.classList.toggle('on',e.hash==='#'+cur.replace(/-\d$/,'')));
  if(key){const e=$(key);e?.focus({preventScroll:true})}
}
// Adding to the basket changes only that product's button and the basket total, not the whole page
function patch(id){
  if(/^(basket|checkout|done|staff)$/.test(cur))return false;
  const T=totals(),a=document.activeElement,on=a?.dataset?.q===id?a.dataset.d:'';
  document.querySelectorAll(`[data-q="${id}"]`).forEach(e=>{const w=e.closest('.stp')||e;if(w.isConnected)w.outerHTML=qty(byId[id])});
  $('#bk').textContent=gbp(T.sub);$('.bk').setAttribute('aria-label',`${t('Basket','购物篮')}, ${T.n}`);
  if(on)$(`[data-q="${id}"][data-d="${on}"]`)?.focus({preventScroll:true});
  return true;
}
// Remember filters, number of products shown and position, so Back returns to the same place
const VIEW=['sub','country','brand','sort','shown','q'];let kt;
function keep(){clearTimeout(kt);try{history.replaceState({v:{...Object.fromEntries(VIEW.map(k=>[k,S[k]])),y:scrollY}},'')}catch(e){}}
try{history.scrollRestoration='manual'}catch(e){}
addEventListener('scroll',()=>{clearTimeout(kt);kt=setTimeout(keep,150)},{passive:true});
document.addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))keep()},true);
function route(){
  clearTimeout(kt);const back=history.state?.v;
  const h=hash();
  if(h==='depts'){if(cur!=='home'){cur='home';render()}document.getElementById(h).scrollIntoView({block:'start'});history.replaceState(null,'','#home');return}
  if(h!==cur){S.sub=+(h.match(/^d-[a-z]+-(\d)/)||[])[1]||(/-0$/.test(h)?0:-1);S.country='';S.brand='';S.shown=0;S.sort='pop';S.err=[];if(h!=='search')S.q=''}
  if(back)VIEW.forEach(k=>S[k]=back[k]??S[k]);
  S.sure=false;cur=h;render();window.scrollTo(0,back?back.y:0);
  const live=LIVE&&h.match(/^order-([\w-]+)$/);if(live)loadOrder(live[1]);if(LIVE&&h==='orders')loadMine();
  if(LIVE&&h==='checkout')loadShop().then(render,()=>{});
  document.querySelectorAll('.rail,.chips').forEach(e=>{const o=e.querySelector('.on');e.scrollLeft=o?o.offsetLeft-e.offsetLeft-16:0});
}
function setCfg(k,v){cfg[k]=v;LS.set('im2_cfg',cfg)}
function saveOrders(){LS.set('im2_orders',orders);render()}
document.addEventListener('click',e=>{
  if(e.target.closest('#sheet')&&(e.target.id==='sheet'||e.target.closest('a,button')))$('#sheet').classList.remove('on');
  const b=e.target.closest('button,[data-act]');if(!b)return;const d=b.dataset;
  if(d.q){const n=(cart[d.q]||0)+ +d.d;if(n>0)cart[d.q]=Math.min(n,99);else delete cart[d.q];LS.set('im2_cart',cart);if(!patch(d.q))render();if(!document.activeElement||document.activeElement===document.body)$(`[data-q="${d.q}"][data-d="1"]`)?.focus({preventScroll:true})}
  else if(d.jump)document.getElementById(d.jump).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  else if(d.sub){S.sub=+d.sub;S.shown=0;render();if(b.closest('.gh'))scrollTo(0,0)}
  else if(d.act==='more')showMore()
  else if(d.mode){S.mode=d.mode;S.err=[];render()}
  else if(d.day){S.day=+d.day;render()}
  else if(d.slot){S.slot=d.slot;render()}
  else if(d.go)location.hash=d.go;
  else if(d.tab){S.tab=d.tab;render()}
  else if(d.adv){const o=orders.find(x=>x.no===d.adv);o.status={new:'picking',picking:'ready',ready:'done'}[o.status];S.tab=o.status;saveOrders();scrollTo(0,0)}
  else if(d.oos){const[n,i]=d.oos.split(':'),l=orders.find(x=>x.no===n).lines[i];l.oos=!l.oos;l.picked=false;saveOrders()}
  else if(d.act==='lang'){S.zh=!S.zh;LS.set('im2_zh',S.zh);S.slot='';render()}
  else if(d.act==='toggleDel'){setCfg('delivery',!cfg.delivery);S.mode='collect';render()}
  else if(d.act==='resetCfg'){cfg={...DEFAULTS};LS.set('im2_cfg',{});render()}
  else if(d.act==='menu'){$('#sheet').innerHTML=`<div><button class="x">${t('Close','关闭')}</button>${navLinks()}${LIVE?`<a class="q" href="#orders">${t('My orders','我的订单')}</a>`:''}<a class="q" href="#stores">${t('Our stores','分店资讯')}</a><button class="q" data-act="lang">${t('中文','English')}</button></div>`;$('#sheet').classList.add('on');$('#sheet .x').focus()}
  else if(d.act==='pay')place();else if(d.act==='cancel')cancelOrder();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#sheet').classList.remove('on')});
document.addEventListener('submit',e=>{e.preventDefault();S.q=$('#q').value.trim();if(!S.q)return;if(cur==='search'){S.shown=0;S.sub=-1;S.brand=S.country='';render();scrollTo(0,0)}else location.hash='search'});
document.addEventListener('input',e=>{const f=e.target.dataset.f;if(f){S.form[f]=e.target.type==='checkbox'?e.target.checked:e.target.value;if(f==='pc')$('#pcm').innerHTML=pcMsg()}});
document.addEventListener('change',e=>{const el=e.target,d=el.dataset;
  if(/^(fc|fb|so)$/.test(el.id))setTimeout(keep);
  if(el.id==='fc'){S.country=el.value;S.shown=0;render()}else if(el.id==='fb'){S.brand=el.value;S.shown=0;render()}else if(el.id==='so'){S.sort=el.value;S.shown=0;render()}
  else if(d.pick){const[n,i]=d.pick.split(':');orders.find(x=>x.no===n).lines[i].picked=el.checked;saveOrders()}
  else if(d.cfg){if(d.cfg==='zones'){const z=[...new Set(el.value.toUpperCase().split(/[\s,，、]+/).filter(x=>/^[A-Z]{1,2}\d[A-Z\d]?$/.test(x)))];if(z.length)setCfg('zones',z)}else{const v=parseFloat(el.value);if(v>=0)setCfg(d.cfg,v)}render();$('#saved').textContent='已儲存，網店已更新。'}
});
window.addEventListener('hashchange',route);
// keep typed checkout details when a new version of this page reloads it
const hot=window.claude?.hot;hot?.snapshot?.(()=>({form:S.form,mode:S.mode,day:S.day,slot:S.slot}));
const start=d=>{if(d)Object.assign(S,d);route()};
if(LIVE){loadShop().catch(()=>{S.paused=true}).then(()=>start());setInterval(()=>{const m=cur.match(/^order-([\w-]+)$/);if(document.hidden)return;if(m&&!S.sure)loadOrder(m[1]);if(cur==='orders')loadMine()},30000)}
else if(hot?.ready)hot.ready(start);else start(hot?.data);
