(()=>{const set=n=>{document.documentElement.dataset.type=n;document.querySelectorAll('.tsw button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===n))};
document.querySelector('.tsw').addEventListener('click',e=>{const b=e.target.closest('button');if(b)set(b.dataset.f)});set('1')})();
