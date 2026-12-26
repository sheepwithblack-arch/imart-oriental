/* iMart Red: four directions (A–D) on one small shop. Preview only: nothing is ordered or stored. */
const S={v:'',zh:false,cart:{},sub:-1,shown:0,q:'',step:0,pot:null};
const byId=Object.fromEntries(PRODUCTS.map(p=>[p.id,p]));
const $=(s,r=document)=>r.querySelector(s),t=(e,z)=>S.zh?z:e,gbp=n=>'£'+n.toFixed(2);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nm=p=>S.zh?p.zh:p.name,url=(...a)=>'#'+[S.v,...a].join('/');
const count=()=>Object.values(S.cart).reduce((a,b)=>a+b,0),sum=()=>Object.entries(S.cart).reduce((a,[i,q])=>a+byId[i].price*q,0);
const inCat=(p,d,s)=>(p.dept===d&&(s<0||p.sub===s))||(p.also&&(s<0?p.also.slice(0,-1)===d:p.also===d+s));
const photoFirst=L=>[...L.filter(p=>!p.noimg),...L.filter(p=>p.noimg)];
const im=(id,c='',alt='')=>`<img class="${c}" src="img/${id}.webp" alt="${esc(alt)}">`;
const bagIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1.2 13H3.8zM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/></svg>';
const findIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';

/* ── shared pieces ── */
const pic=p=>p.noimg?`<span class="none"><span lang="zh-Hans">${esc(p.zh.split(' ').slice(0,3).join(' '))}</span><small>${t('Photo to come','相片准备中')}</small></span>`:im(p.id,'',nm(p));
const add=(p,big)=>{const q=S.cart[p.id];return `<span class="act" data-act="${p.id}">${q?`<span class="qty"><button data-q="-1" data-id="${p.id}" aria-label="${t('One less','减一件')}">−</button><b>${q}</b><button data-q="1" data-id="${p.id}" aria-label="${t('One more','加一件')}">+</button></span>`:`<button class="add" data-q="1" data-id="${p.id}" aria-label="${esc(t('Add ','加入 ')+nm(p))}">${big||parts()[1]==='p'?t('Add to basket','加入购物篮'):S.v==='B'||S.v==='D'?'+':t('Add','加入')}</button>`}</span>`};
const card=(p,i=0)=>`<article class="card c${i%4}"><a class="ph" href="${url('p',p.id)}" tabindex="-1">${pic(p)}</a><h3><a href="${url('p',p.id)}">${esc(nm(p))}</a></h3><p class="sz">${esc(p.size)}</p><div class="buy"><strong>${gbp(p.price)}</strong>${add(p)}</div></article>`;
const shelf=['kimlan','miso-red','teriyaki-wok','hikari-organic-rice-miso','kimlan-dark-soy-sauce','miso-white','kimlan-soy-paste','hikari-nama-koji-craft-miso'].map(i=>byId[i]);
const bagLink=()=>`<a class="bag" href="${url('bag')}" aria-label="${t('Basket','购物篮')}, ${count()}">${S.v==='C'?t('Basket','购物篮'):bagIcon}<b class="n">${count()}</b></a>`;
const lang=()=>`<button class="lang" data-lang lang="${S.zh?'en':'zh-Hans'}">${S.zh?'English':'中文'}</button>`;
const logo=w=>`<a class="logo" href="${url()}"><img src="img/logo-${w}.svg" alt="iMart" width="278" height="140"></a>`;
const head=()=>({
  A:()=>`<header class="hd">${logo('white')}${lang()}${bagLink()}</header>`,
  B:()=>`<header class="hd">${logo('white')}<a class="find" href="${url('find')}" aria-label="${t('Search','搜索')}">${findIcon}</a>${lang()}${bagLink()}</header>`,
  C:()=>`<header class="hd">${logo('red')}<a href="${url('find')}">${t('Search','搜索')}</a>${lang()}${bagLink()}</header>`,
  D:()=>`<header class="hd">${logo('white')}<a class="find" href="${url('find')}" aria-label="${t('Search','搜索')}">${findIcon}</a>${lang()}${bagLink()}</header>`
})[S.v]();
const foot=()=>`<footer class="ft"><p><b>iMart Oriental</b> ${t('Collect free from 53 Crow Road, Glasgow G11 7SH.','格拉斯哥 53 Crow Road，G11 7SH，免费取货。')}</p></footer>`;
const field=()=>`<form class="sf" role="search"><input name="q" type="search" value="${esc(S.q)}" placeholder="${t('Search for miso, soy sauce, noodles','搜索味噌、酱油、面条')}" aria-label="${t('Search','搜索')}"><button>${t('Search','搜索')}</button></form>`;

/* ── home pages ── */
const HOME={
A:()=>`<section class="a-top"><h1>${t('What’s for dinner?','今晚吃什么？')}</h1><p>${t('Order online, collect free from our West End store.','网上下单，到 West End 分店免费取货。')}</p>${field()}</section>
<nav class="a-cats" aria-label="${t('Departments','分类')}">${DEPTS.map(d=>`<a href="${url('d',d[0])}">${t(d[1],d[2])}</a>`).join('')}</nav>
<section class="a-pop"><h2>${t('Everyday basics','厨房常备')}</h2><div class="grid">${shelf.map(card).join('')}</div></section>`,

B:()=>`<section class="b-hero"><h1>${S.zh?'<span>今晚</span><span>吃什么？</span>':'<span>What’s for</span><span>dinner?</span>'}</h1><div class="cart" aria-hidden="true">${[['kimlan-soy-paste',36,84,12.5,-5],['superq-canton',-1,74,29,-14],['kimlan',57,80,14,6],['shin-rose',18,86,26,-3],['grain18',73,72,20,14],['miso-red',43,86,27,4]].map(([i,x,y,w,r])=>`<img src="img/${i}.webp" alt="" style="left:${x}%;bottom:${y}%;width:${w}%;rotate:${r}deg">`).join('')}<img class="tr" src="img/cart-white.svg" alt=""></div></section>
<nav class="b-blocks" aria-label="${t('Departments','分类')}">${[['noodles','y',['shin-rose','superq-canton','superq-bihon']],['sauces','g',['kimlan','kimlan-soy-paste','kimlan-dark-soy-sauce','teriyaki-wok']],['soup','p',['miso-red','miso-white']],['frozen','s',['ty-millet','ty-peanut']],['chilled','r'],['veg','y'],['cupboard','g',['seaweed','grain18','seaweed-spicy']]].map(([k,c,ph])=>{const d=DEPTS.find(x=>x[0]===k);return `<a class="bk ${c} k-${k}" href="${url('d',k)}"><h2>${t(d[1],d[2])}</h2><span class="${ph?'pics':'drw'}" aria-hidden="true">${ph?ph.map(i=>im(i)).join(''):DEPT_ART[k]}</span></a>`}).join('')}</nav>
<section class="b-dish"><h2>${t('Cooking tonight?','今晚想煮')}</h2><p>${DISHES.map(d=>`<a href="${url('dish',d[0])}">${t(d[1],d[2])}</a>`).join(' ')}</p></section>
<section class="b-shelf"><div class="grid">${shelf.slice(0,4).map(card).join('')}</div></section>`,

C:()=>`<section class="c-hero"><h1>${t('What’s for dinner?','今晚吃什么？')}</h1><div class="line">${[['kimlan',1],['miso-red',.42],['teriyaki-wok',.84],['shin-rose',.74,1],['kimlan-soy-paste',1],['miso-white',.42]].map(([i,h,x])=>`${x?'<span':`<a href="${url('p',i)}"`} class="it" style="--h:${h}">${im(i,'',x?'':nm(byId[i]))}${x?'</span>':'</a>'}`).join('')}</div></section>
<nav class="c-index" aria-label="${t('Departments','分类')}">${DEPTS.map(d=>`<a href="${url('d',d[0])}"><span>${t(d[1],d[2])}</span><small>${PRODUCTS.filter(p=>inCat(p,d[0],-1)).length}</small></a>`).join('')}</nav>
<section class="c-shelf"><h2>${t('Start with these','从这些开始')}</h2><div class="grid">${shelf.map(card).join('')}</div></section>`,

D:()=>potPage()
};

/* ── D: build your hot pot ── */
const BROTH={'haidilao-hot-pot-base-tomato':['#e2472c','#f07a4b'],'haidilao-hot-pot-base-mala':['#b3170f','#e0452a'],'haidilao-hot-pot-base-mushroom':['#c98a3c','#e5b469'],'haidilao-hot-pot-base-clear-broth':['#f0dca6','#fbf0cd'],'haidilao-hot-pot-base-tom-yum':['#ee8a2b','#f9b75c']};
const POT=[
 ['Broth','汤底',Object.keys(BROTH)],
 ['Meat','肉卷',['freshasia-sliced-beef-rolls','freshasia-sliced-lamb-rolls','kinda-sliced-pork-rolls']],
 ['Balls','丸滑',['fc-mixed-fish-balls','beef-balls','mushroom-pork-balls','freshpier-hot-pot-prawn-paste']],
 ['Tofu','豆制品',['tofu-king-fried-tofu','haidilao-fried-bean-curd-rolls','haidilao-hot-pot-tofu-skin','pan-asia-fish-tofu']],
 ['Greens','蔬菜',['enoki-mushrooms','chinese-leaf','white-shimeji-mushrooms','spinach','white-mooli','coriander']],
 ['Noodles','粉面',['haidilao-wide-potato-noodles','potato-noodles-for-hot-pot','lungkow-mung-bean-vermicelli']],
 ['Dips','蘸料',['haidilao-hot-pot-dipping-sauce-original','haidilao-hot-pot-dipping-sauce-spicy','wang-zhi-he-sesame-paste','bull-head-shacha-sauce']]
];
const START=['haidilao-hot-pot-base-tomato','haidilao-hot-pot-base-clear-broth','freshasia-sliced-beef-rolls','fc-mixed-fish-balls','enoki-mushrooms','chinese-leaf','tofu-king-fried-tofu','haidilao-wide-potato-noodles','spinach','white-mooli','freshpier-hot-pot-prawn-paste','haidilao-hot-pot-dipping-sauce-spicy'];
const ART=(()=>{
  const c=(x,y,r,f,e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`,pa=(d,f,s,w=0)=>`<path d="${d}" fill="${f}"${w?` stroke="${s}" stroke-width="${w}"`:''}/>`;
  const at=(x,y,r,b)=>`<g transform="translate(${x} ${y}) rotate(${r})">${b}</g>`;
  const roll=(m,f)=>{const o=pa('M-40-22C-20-34 24-32 42-18c8 12 6 30-4 38-22 12-60 10-78 0-10-12-10-30 0-42z',m)+pa('M-38-8C-16-20 18-18 42-6M-42 8C-18-4 20-2 42 8','none',f,7)+pa('M-28 20C-8 12 14 12 32 18','none',f,5);return at(-22,-26,-18,o)+at(24,-4,14,o)+at(-14,32,-6,o)};
  const ball=(x,y,r,a,b)=>c(x,y,r,a)+`<ellipse cx="${x-r*.3}" cy="${y-r*.35}" rx="${r*.38}" ry="${r*.24}" fill="${b}" transform="rotate(-25 ${x-r*.3} ${y-r*.35})"/>`;
  const balls=(a,b,x='')=>ball(-32,-26,31,a,b)+ball(34,-18,33,a,b)+ball(0,34,32,a,b)+x;
  const cube=(x,y,r)=>at(x,y,r,'<rect x="-30" y="-28" width="60" height="56" rx="13" fill="#d98a2b"/><rect x="-24" y="-24" width="46" height="42" rx="10" fill="#f0b254"/><path d="M-12-8h2M6 4h2M-6 10h2M10-12h2" stroke="#d98a2b" stroke-width="5" stroke-linecap="round"/>');
  const mush=(x,y,s,f,g)=>at(x,y,0,`<path d="M-6 0h12l3 ${s*2}h-18z" fill="${g}"/><path d="M-${s} 2C-${s}-${s*1.3} ${s}-${s*1.3} ${s} 2C${s*.4} 9-${s*.4} 9-${s} 2z" fill="${f}"/>`);
  const strands=(f,w,n)=>Array.from({length:n},(_,i)=>{const y=-46+i*92/(n-1);return `<path d="M-66 ${y}C-36 ${y-26} -20 ${y+28} 8 ${y}S48 ${y-22} 66 ${y+8}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round"/>`}).join('');
  const lf=(r,a,b)=>`<g transform="rotate(${r})"><path d="M0 4C-26-14-26-54 0-76 26-54 26-14 0 4z" fill="${a}"/><path d="M0 26V-58M0-20l-12-12M0-20l12-12M0-38l-9-9M0-38l9-9" stroke="${b}" stroke-width="5" stroke-linecap="round" fill="none"/></g>`;
  const dish=f=>c(0,0,78,'#fff8ec')+c(0,0,62,'#f0dfc4')+c(0,0,57,f);
  return {
  'freshasia-sliced-beef-rolls':roll('#c93f3a','#f6cfc4'),'freshasia-sliced-lamb-rolls':roll('#dc6b62','#fbe3da'),'kinda-sliced-pork-rolls':roll('#ee9d94','#fdeee6'),
  'fc-mixed-fish-balls':balls('#f3e6d0','#fffaf0'),'beef-balls':balls('#8f5638','#b57a57'),'mushroom-pork-balls':balls('#dcae8c','#f2d2b6','<path d="M-40-20h4M26-8h5M42-22h4M4 40h5M-10 30h4M-24-32h4" stroke="#6b4632" stroke-width="7" stroke-linecap="round"/>'),
  'freshpier-hot-pot-prawn-paste':at(-24,-20,-20,'<ellipse rx="42" ry="29" fill="#f5987c"/><path d="M-26-6C-10-18 12-18 26-8M-24 8C-8 0 12 0 26 8" stroke="#fcd2c0" stroke-width="7" fill="none" stroke-linecap="round"/>')+at(26,20,16,'<ellipse rx="42" ry="29" fill="#f5987c"/><path d="M-26-6C-10-18 12-18 26-8M-24 8C-8 0 12 0 26 8" stroke="#fcd2c0" stroke-width="7" fill="none" stroke-linecap="round"/>'),
  'tofu-king-fried-tofu':cube(-32,-26,-12)+cube(34,-14,16)+cube(-6,36,4),
  'haidilao-fried-bean-curd-rolls':[[-30,-26],[34,-14],[-4,38]].map(([x,y])=>c(x,y,32,'#d99a3e')+`<path d="M${x-18} ${y}a18 18 0 1 1 18 18 11 11 0 0 1 0-22 6 6 0 0 1 4 9" fill="none" stroke="#fbe0a2" stroke-width="7" stroke-linecap="round"/>`).join(''),
  'haidilao-hot-pot-tofu-skin':at(-10,-14,-16,'<path d="M-52-28C-20-40 26-34 54-26c4 20 2 36-4 52-34 8-70 8-100-2-6-16-6-34-2-52z" fill="#f2cf7c"/><path d="M-44-10C-14-22 18-14 48-10M-46 8C-14-4 18 4 46 8" stroke="#dcae4e" stroke-width="5" fill="none"/>')+at(18,30,10,'<path d="M-46-18C-14-28 20-26 46-18c4 14 2 26-4 36-28 6-58 6-84 0-4-12-6-24-4-36z" fill="#f8dd98"/><path d="M-36 0C-10-8 16-6 38 0" stroke="#dcae4e" stroke-width="5" fill="none"/>'),
  'pan-asia-fish-tofu':[[-30,-28,-8],[36,-16,12],[-2,36,-4]].map(([x,y,r])=>at(x,y,r,'<rect x="-29" y="-29" width="58" height="58" rx="7" fill="#e2a24a"/><rect x="-21" y="-21" width="42" height="42" rx="4" fill="#fff0cf"/>')).join(''),
  'enoki-mushrooms':at(0,8,-14,Array.from({length:9},(_,i)=>{const x=-40+i*10,h=-44-[0,14,6,18,8,20,4,15,2][i];return `<path d="M${x*.55} 54Q${x*.7} 0 ${x*1.25} ${h}" stroke="${i%2?'#fff6df':'#f3e4bf'}" stroke-width="8" fill="none"/><ellipse cx="${x*1.25}" cy="${h}" rx="11" ry="9" fill="#fffaf0"/><ellipse cx="${x*1.25}" cy="${h-2}" rx="5" ry="3" fill="#ecd9ac"/>`}).join('')+'<path d="M-26 44h52l-4 20h-44z" fill="#e9d6a8"/>'),
  'white-shimeji-mushrooms':at(-36,-8,0,mush(0,0,25,'#fffaf0','#efe1c2'))+at(36,-14,0,mush(0,0,27,'#fff6e4','#e9d9b4'))+at(0,-32,0,mush(0,0,25,'#fffdf6','#f0e2c4'))+mush(-6,14,30,'#fffaf0','#efe1c2'),
  'chinese-leaf':at(0,14,-16,'<path d="M0 60C-56 52-76-10-50-54c14-12 24 2 32-8 10-12 26-12 36 0 8 10 18-4 32 8C76-10 56 52 0 60z" fill="#8fc24a"/><path d="M0 60C-30 48-34 6-22-28c8-8 36-8 44 0C34 6 30 48 0 60z" fill="#f7f4da"/><path d="M0 46V-26M-10 20l-22-22M10 20l22-22M-12-8l-22-20M12-8l22-20" stroke="#d9dfa8" stroke-width="5" fill="none" stroke-linecap="round"/>'),
  spinach:at(0,20,0,lf(-52,'#2f8a3e','#8fcf7a')+lf(50,'#3a9a48','#a5db8c')+lf(-2,'#247a36','#8fcf7a')),
  'white-mooli':[[-30,-24],[36,-12],[-4,38]].map(([x,y])=>c(x,y,35,'#f7f5ea')+c(x,y,28,'#fffef8')+`<path d="M${x} ${y-20}v40M${x-20} ${y}h40M${x-14} ${y-14}l28 28M${x+14} ${y-14}l-28 28" stroke="#ebe7d2" stroke-width="3"/>`).join(''),
  coriander:`<path d="M0 66C-2 30-26 10-36-16M0 66C2 30 24 8 36-14M0 66V-24" stroke="#5aa845" stroke-width="7" fill="none" stroke-linecap="round"/>`+[[-38,-26],[38,-24],[0,-42]].map(([x,y],i)=>`<path transform="translate(${x} ${y})" d="M0 22C-14 22-30 14-28 0c-10-10 2-24 12-20 4-14 28-14 32 0 10-4 22 10 12 20C30 14 14 22 0 22z" fill="${['#3f9b42','#4fae4d','#358a3a'][i]}"/><path transform="translate(${x} ${y})" d="M0 18V-8M0 6l-12-8M0 6l12-8" stroke="#a5db8c" stroke-width="4" fill="none" stroke-linecap="round"/>`).join(''),
  'haidilao-wide-potato-noodles':strands('#b79a86',22,4)+strands('#d9c4b2',10,4),'potato-noodles-for-hot-pot':strands('#f7ecd2',13,5),'lungkow-mung-bean-vermicelli':strands('#fffbf0',6,9),
  'haidilao-hot-pot-dipping-sauce-original':dish('#c98440')+c(-14,-8,5,'#fff0cf')+c(16,12,5,'#fff0cf')+c(10,-20,4,'#6cae4c'),
  'haidilao-hot-pot-dipping-sauce-spicy':dish('#c3271a')+c(-16,-12,7,'#ee6a3c')+c(14,14,9,'#ee6a3c')+c(18,-18,4,'#ffd58a')+c(-10,20,4,'#ffd58a'),
  'wang-zhi-he-sesame-paste':dish('#c59a62')+'<path d="M-26 6a26 20 0 1 1 30 16 14 11 0 1 1 6-22" fill="none" stroke="#e3c08d" stroke-width="8" stroke-linecap="round"/>',
  'bull-head-shacha-sauce':dish('#7d4522')+c(-12,-10,6,'#b8793f')+c(14,6,8,'#b8793f')+c(-4,20,5,'#d8a263')
  };
})();
// Left and right of the S-shaped divider, taking turns
const SLOT=[[285,335],[715,665],[455,300],[545,705],[225,510],[780,495],[395,480],[610,520],[255,675],[745,325],[480,165],[560,850],[680,200],[330,800]];
const DIPSLOT=[[90,150],[910,850],[80,860],[920,140]];
const isDip=i=>POT[6][2].includes(i);
function potSVG(fresh){
  const b=S.pot.filter(i=>BROTH[i]),[l,r]=[BROTH[b[0]]||['#d8d3cc','#e8e4de'],BROTH[b[1]||b[0]]||['#d8d3cc','#e8e4de']];
  const wave='M500 92C735 235 640 420 500 500S265 765 500 908',food=S.pot.filter(i=>!BROTH[i]&&!isDip(i)),dips=S.pot.filter(isDip);
  const it=(i,k,P,s)=>`<g transform="translate(${P[k%P.length].join(' ')}) rotate(${[-8,12,20,-16,6,-22,14,-4][k%8]}) scale(${s})"><g class="fd${i===fresh?' new':''}" style="--d:${-k*.7}s"><g transform="translate(5 9)" opacity=".18" style="filter:brightness(0)">${ART[i]}</g>${ART[i]}</g></g>`;
  return `<svg viewBox="0 0 1000 1000" role="img" aria-label="${t('Your hot pot, seen from above','从上方看到的火锅')}">
  <ellipse cx="500" cy="530" rx="462" ry="455" fill="#000" opacity=".16"/>
  <path d="M30 420h-6c-34 0-34 160 0 160h6M970 420h6c34 0 34 160 0 160h-6" fill="none" stroke="#b9bdc1" stroke-width="34"/>
  <circle cx="500" cy="500" r="462" fill="#d9dde0"/><circle cx="500" cy="500" r="462" fill="none" stroke="#f6f8f9" stroke-width="12"/><circle cx="500" cy="500" r="424" fill="#9ba1a6"/>
  <g class="soup"><path d="${wave}A408 408 0 0 1 500 92z" fill="${l[0]}"/><path d="${wave}A408 408 0 0 0 500 92z" fill="${r[0]}"/>
  <g fill="${l[1]}">${[[180,420,26],[340,230,18],[520,400,13],[300,590,20],[400,720,14],[170,600,12],[560,230,15]].map(([x,y,q])=>`<circle cx="${x}" cy="${y}" r="${q}"/>`).join('')}</g><g fill="${r[1]}">${[[820,580,26],[660,790,18],[500,620,13],[700,430,20],[850,400,14],[640,340,12],[450,850,15]].map(([x,y,q])=>`<circle cx="${x}" cy="${y}" r="${q}"/>`).join('')}</g></g>
  <path d="${wave}" fill="none" stroke="#9ba1a6" stroke-width="30"/><path d="${wave}" fill="none" stroke="#eef1f3" stroke-width="17"/>
  ${food.slice(0,14).map((i,k)=>it(i,k,SLOT,1.32)).join('')}${dips.map((i,k)=>it(i,k,DIPSLOT,1.12)).join('')}</svg>`;
}
const swatch=i=>BROTH[i]?`<svg viewBox="-90 -90 180 180" aria-hidden="true"><circle r="82" fill="#d9dde0"/><circle r="68" fill="${BROTH[i][0]}"/><circle cx="-22" cy="-18" r="14" fill="${BROTH[i][1]}"/><circle cx="24" cy="20" r="9" fill="${BROTH[i][1]}"/></svg>`:`<svg viewBox="-90 -90 180 180" aria-hidden="true">${ART[i]}</svg>`;
const short=p=>t(p.name.replace(/^(Haidilao|Freshasia|Kinda|FC|Freshpier|Tofu King|Pan Asia|Lungkow|Bull Head|Wang Zhi He)\s+/,'').replace(/^Hot Pot (Base, |)/,'').replace('Dipping Sauce, ','Dip, ').replace(/ for Hot Pot$/,''),p.zh.replace(/^\S+\s+/,'').replace(/^火锅(?=.{2})/,'').replace(/火锅底料$/,'锅'));
const potSum=()=>S.pot.reduce((a,i)=>a+byId[i].price,0);
const picks=()=>`<div class="steps" role="tablist">${POT.map((g,k)=>`<button role="tab" aria-selected="${S.step===k}" data-step="${k}">${t(g[0],g[1])}</button>`).join('')}</div>
<div class="opts">${POT[S.step][2].map(i=>`<button class="opt" aria-pressed="${S.pot.includes(i)}" data-pot="${i}">${swatch(i)}<b>${esc(short(byId[i]))}</b><small>${esc(byId[i].size)}, ${gbp(byId[i].price)}</small></button>`).join('')}</div>
${S.step===0?`<p class="hint">${t('Pick one broth, or two for a split pot.','选一种汤底，或选两种做鸳鸯锅。')}</p>`:''}`;
const potBar=()=>`<p><b>${gbp(potSum())}</b> <span>${t(`${S.pot.length} item${S.pot.length===1?'':'s'}`,`${S.pot.length} 款材料`)}</span></p><button data-potadd ${S.pot.length?'':'disabled'}>${t('Add it all to basket','全部加入购物篮')}</button>`;
function potPage(){S.pot=S.pot||[...START];return `<section class="d-pot"><h1>${S.zh?'自己配火锅':'Build your hot pot'}</h1><div class="pot">${potSVG()}</div><div class="panel"><div class="picks">${picks()}</div><div class="bar">${potBar()}</div></div></section>
<section class="d-more"><h2>${t('Not hot pot tonight?','今晚不吃火锅？')}</h2><div class="d-dishes">${DISHES.slice(1,9).map(d=>`<a href="${url('dish',d[0])}">${DISH_ART[d[0]]}<b>${t(d[1],d[2])}</b></a>`).join('')}</div></section>
<nav class="d-cats" aria-label="${t('Departments','分类')}"><h2>${t('Or fill the cupboard','也可以慢慢逛')}</h2><p>${DEPTS.map(d=>`<a href="${url('d',d[0])}">${t(d[1],d[2])}</a>`).join('')}</p></nav>`}

/* ── inner pages, shared by all four ── */
const STEP=()=>innerWidth>=900?48:24;
function listPage(id){const d=DEPTS.find(x=>x[0]===id);if(!d)return HOME[S.v]();const L=photoFirst(PRODUCTS.filter(p=>inCat(p,id,S.sub)));S.shown=Math.max(S.shown,STEP());
 return `<section class="pg"><h1>${t(d[1],d[2])}</h1><div class="subs">${[t('All','全部'),...d[3].map(s=>t(...s.split('|')))].map((s,i)=>`<button data-sub="${i-1}" aria-pressed="${S.sub===i-1}">${s}</button>`).join('')}</div><div class="grid">${L.slice(0,S.shown).map(card).join('')}</div>${L.length>S.shown?`<button class="more" data-more>${t('Show more','再看更多')}</button>`:''}</section>`}
const dishPage=id=>{const d=DISHES.find(x=>x[0]===id);return d?`<section class="pg"><h1>${t(d[1],d[2])}</h1>${d[4].map(g=>`<h2>${t(g[0],g[1])}</h2><div class="grid">${photoFirst(g[2].map(i=>byId[i]).filter(Boolean)).slice(0,4).map(card).join('')}</div>`).join('')}</section>`:HOME[S.v]()};
const prodPage=id=>{const p=byId[id];if(!p)return HOME[S.v]();const d=DEPTS.find(x=>x[0]===p.dept);return `<section class="pg prod"><div class="big">${pic(p)}</div><div><p class="up"><a href="${url('d',d[0])}">${t(d[1],d[2])}</a></p><h1>${esc(nm(p))}</h1><p class="sz">${esc(p.size)}</p><p class="pr">${gbp(p.price)}</p>${add(p,true)}<p class="note">${t('Ingredients and allergens will appear here before the shop opens.','网店开张前，这里会列出成分和过敏原。')}</p></div></section>`};
const findPage=()=>{const q=S.q.trim().toLowerCase(),L=q?photoFirst(PRODUCTS.filter(p=>q.split(/\s+/).every(w=>(p.name+' '+p.zh).toLowerCase().includes(w)))):[];return `<section class="pg"><h1>${t('Search','搜索')}</h1>${field()}${q?(L.length?`<div class="grid">${L.slice(0,48).map(card).join('')}</div>`:`<p class="empty">${t('Nothing found. Try a shorter word, such as “miso”.','没有找到商品，请试试较短的词，例如“味噌”。')}</p>`):''}</section>`};
const bagPage=()=>{const E=Object.entries(S.cart);return `<section class="pg bagpg"><h1>${t('Basket','购物篮')}</h1>${E.length?`<ul>${E.map(([i])=>{const p=byId[i];return `<li><span class="th">${p.noimg?(ART[i]||BROTH[i]?swatch(i):''):im(p.id)}</span><span><b>${esc(nm(p))}</b><small>${esc(p.size)}, ${gbp(p.price)}</small></span>${add(p)}</li>`}).join('')}</ul><p class="tot"><span>${t('Total','总计')}</span><b>${gbp(sum())}</b></p><p class="note">${t('This preview stops here. Checkout works in the test shop.','预览到此为止，结账流程请看测试版。')}</p>`:`<p class="empty">${t('Your basket is empty.','购物篮是空的。')} <a href="${url()}">${t('Start shopping','开始选购')}</a></p>`}</section>`};

/* ── comparison page (in Traditional Chinese, for the owner) ── */
const NOTE={
 A:['減到最少','用 imartoriental.uk 現有的字體和紅、白、灰、黑。首頁只剩搜尋、分類和推介貨品。','Segoe UI / San Francisco（裝置內置），中文用蘋方或微軟雅黑',['#d71216','#ffffff','#f0f0f0','#1a1a1a']],
 B:['大色塊','每個分類是一整塊顏色，配上放大的產品照和粗厚標題，像走進熱鬧的店舖。','標題 Dela Gothic One 和抖音美好体，內文 Figtree 和思源黑体',['#ee1c1c','#ffc81f','#0b7a45','#ffb5c9','#a9dcf5']],
 C:['留白','純白底，紅色只留給 Logo 和購物籃數字。貨品排在一條幼線上，像整齊的貨架。','Instrument Sans 和思源黑体，只用兩種粗幼',['#ffffff','#111111','#d9d9d9','#d71216']],
 D:['自己配火鍋','客人點材料，材料就跌進鍋裡，價錢即時計算，最後一按全部放入購物籃。','標題 Bagel Fat One 和资源圆体，內文 Figtree 和思源黑体',['#d90f18','#fff3df','#2a1512','#ffc81f']]};
function overview(){return `<section class="ov" lang="zh-Hant"><h1>iMart Red 四個改善方案</h1><p class="lead">點進任何一個，都可以真正瀏覽、搜尋和加入購物籃。頁頂的 A、B、C、D 可以隨時切換。</p>${['A','B','C','D'].map(v=>{const n=NOTE[v];return `<article><a class="mini" href="#${v}" aria-label="打開 iMart Red ${v}"><span class="in" inert data-mini="${v}"></span></a><div><h2><a href="#${v}">iMart Red ${v}</a></h2><h3>${n[0]}</h3><p>${n[1]}</p><p class="fo">字體：${n[2]}</p><p class="sw">${n[3].map(c=>`<i style="background:${c}"></i>`).join('')}</p></div></article>`}).join('')}</section>`}

/* ── routing and actions ── */
function parts(){return decodeURIComponent(location.hash.slice(1)).split('/')}
function render(keep){
  const [v,k,id]=parts();S.v=HOME[v]?v:'';document.documentElement.lang=S.v?(S.zh?'zh-Hans':'en'):'zh-Hant';
  document.querySelectorAll('.pv a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+S.v));
  const app=$('#app');
  if(!S.v){app.className='';app.innerHTML=overview();const z=S.zh;S.zh=false;app.querySelectorAll('[data-mini]').forEach(e=>{S.v=e.dataset.mini;e.className='in v'+S.v+' home';e.innerHTML=head()+HOME[S.v]()});S.zh=z;S.v='';fit()}
  else{app.className='v'+S.v+(k?' inner':' home');app.innerHTML=head()+'<main>'+(k==='d'?listPage(id):k==='p'?prodPage(id):k==='dish'?dishPage(id):k==='find'?findPage():k==='bag'?bagPage():HOME[S.v]())+'</main>'+foot()}
  if(!keep)scrollTo(0,0);
}
function fit(){document.querySelectorAll('.mini').forEach(m=>{const i=m.firstElementChild,w=document.documentElement.clientWidth;i.style.width=w+'px';i.style.transform=`scale(${m.clientWidth/w})`})}
addEventListener('resize',fit);addEventListener('hashchange',()=>{S.sub=-1;S.shown=0;if(parts()[1]!=='find')S.q='';render()});
document.addEventListener('submit',e=>{e.preventDefault();S.q=e.target.q.value;if(parts()[1]==='find')render(true);else location.hash=url('find')});
function drawPot(fresh){$('.pot').innerHTML=potSVG(fresh);const f=document.activeElement?.dataset||{},a=f.pot?`[data-pot="${f.pot}"]`:f.step?`[data-step="${f.step}"]`:'';$('.picks').innerHTML=picks();if(a)$(a)?.focus({preventScroll:true});$('.bar').innerHTML=potBar()}
const bump=()=>{const b=$('.bag');if(b)b.outerHTML=bagLink()};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('lang' in d){S.zh=!S.zh;render(true)}
  else if(d.q){const q=(S.cart[d.id]||0)+ +d.q;if(q>0)S.cart[d.id]=q;else delete S.cart[d.id];if(parts()[1]==='bag')render(true);else{document.querySelectorAll(`[data-act="${d.id}"]`).forEach(x=>x.outerHTML=add(byId[d.id]));bump()}$(`[data-act="${d.id}"] button:last-child`)?.focus({preventScroll:true})}
  else if(d.sub){S.sub=+d.sub;S.shown=0;render(true)}
  else if('more' in d){S.shown+=STEP();render(true)}
  else if(d.step){S.step=+d.step;drawPot()}
  else if(d.pot){const i=d.pot;if(S.pot.includes(i))S.pot=S.pot.filter(x=>x!==i);else{if(BROTH[i]){const o=S.pot.filter(x=>BROTH[x]);if(o.length>1)S.pot=S.pot.filter(x=>x!==o[0])}S.pot.push(i)}drawPot(i)}
  else if('potadd' in d){S.pot.forEach(i=>S.cart[i]=(S.cart[i]||0)+1);location.hash=url('bag')}
});
render();
