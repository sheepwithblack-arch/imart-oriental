(()=>{
const F=['現時：Outfit＋资源圆体','1：Inter＋思源黑体','2：Nunito＋资源圆体','3：Source Serif＋思源宋体','4：Poppins＋思源黑体','5：Rubik＋抖音美好体','6：Bricolage Grotesque＋得意黑','7：Hanken Grotesk＋思源黑体（較幼）','8：Alegreya Sans＋霞鹜文楷','9：Rubik＋资源圆体','10：標題 Rubik＋资源圆体，內文 Inter＋思源黑体'];
const bar=document.querySelector('.tsw'),all=document.querySelector('.tall'),btn=bar.querySelector('[data-all]');
all.innerHTML='<ul>'+F.map((n,i)=>`<li data-type="${i}"><button data-f="${i}"><small>${n}</small><strong lang="en">What’s for dinner?</strong><strong lang="zh-Hans">今晚吃什么？</strong><p lang="en">Kimlan Light Soy Sauce, 590ml</p><p lang="zh-Hans">金兰 生抽，选一道料理，材料一次配齐。</p><em>£2.99</em></button></li>`).join('')+'</ul>';
const show=o=>{all.hidden=!o;btn.setAttribute('aria-expanded',o);document.documentElement.style.overflow=o?'hidden':''};
const set=n=>{document.documentElement.dataset.type=n;document.querySelectorAll('button[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===n));show(false);const b=bar.querySelector(`[data-f="${n}"]`);bar.scrollLeft=b.offsetLeft-bar.clientWidth/2+b.offsetWidth/2};
bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b===btn?show(all.hidden):set(b.dataset.f)});
all.addEventListener('click',e=>{const b=e.target.closest('button');if(b)set(b.dataset.f)});
addEventListener('keydown',e=>{if(e.key==='Escape')show(false)});
set('10')})();
