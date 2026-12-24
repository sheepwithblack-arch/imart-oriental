// Dish drawings for "What are you cooking?": flat colour with an ink outline, like our illustrated posters.
const DISH_ART=(()=>{
  const I='#211716', W='#fff', R='#d71216', Y='#ffd21f', G='#4d9a4a', O='#f08a2c', N='#24453a', P='#f7a8a0', C='#fff3d6';
  const s=b=>`<svg viewBox="0 0 160 130" aria-hidden="true" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
  const c=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const steam='<path d="M62 24c-6-7 6-10 0-18M82 22c-6-7 6-10 0-18M102 24c-6-7 6-10 0-18"/>';
  // a round bowl: soup/filling ellipse on top of the bowl body
  const bowl=(body,fill,top)=>`<path d="M20 62h120c0 34-22 54-44 54H64c-22 0-44-20-44-54z" fill="${body}"/><ellipse cx="80" cy="62" rx="60" ry="20" fill="${fill}"/>${top}`;
  const leaf=(x,y,a)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0c6-10 18-10 24 0-6 10-18 10-24 0zM4 0h14" fill="${G}"/>`;
  const egg=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="14" ry="10" fill="${W}"/><circle cx="${x}" cy="${y}" r="5" fill="${O}"/>`;
  const roll=(x,y,f)=>`<path d="M${x-24} ${y}v24c0 16 48 16 48 0V${y}" fill="${N}"/><ellipse cx="${x}" cy="${y}" rx="24" ry="14" fill="${W}"/><ellipse cx="${x}" cy="${y}" rx="9" ry="5" fill="${f}"/>`;
  const dump=(x,y)=>`<path d="M${x-30} ${y+18}c0-26 14-36 30-36s30 10 30 36c-12 8-48 8-60 0z" fill="${C}"/><path d="M${x-16} ${y-8}l5 10M${x} ${y-14}v12M${x+16} ${y-8}l-5 10"/>`;
  return {
    hotpot:s(`<path d="M22 66H8M152 66h-14"/>${bowl('#c9ced1',R,`<path d="M80 42c-18 12 18 26 0 40-34 0-60-8-60-20s26-20 60-20z" fill="${C}"/>${c(44,60,8,W)}${c(62,69,6,G)}${c(102,56,8,O)}${c(118,65,7,W)}`)}${steam}`),
    sushi:s(`<path d="M12 104h136v10H12z" fill="${O}"/>${roll(50,70,O)}${roll(106,70,G)}<path d="M54 44c0-14 50-14 50 0v8H54z" fill="${W}"/><path d="M46 38c6-20 60-22 66 0-14 8-52 8-66 0z" fill="${P}"/><path d="M66 26l-6 12M82 23l-5 17M98 26l-5 14"/>`),
    'korean-bbq':s(`<path d="M30 92l-10 26M130 92l10 26"/><path d="M14 66h132c0 22-28 32-66 32S14 88 14 66z" fill="#59514d"/><ellipse cx="80" cy="64" rx="66" ry="22" fill="#8c837d"/><path d="M30 60h100M26 70h108"/><path d="M44 52c10-8 30-4 32 4s-22 14-32 8-6-8 0-12z" fill="${P}"/><path d="M88 60c8-10 32-8 34 0s-20 14-30 10-8-6-4-10z" fill="${R}"/><path d="M52 57c6-3 12-2 16 1M96 63c6-4 12-4 18-2" stroke="${W}"/>${steam}`),
    'thai-curry':s(`${bowl(W,'#7fbf5a',`<path d="M42 62c6-8 18-8 24 0M92 68c6-8 18-8 24 0" stroke="${C}"/>${c(76,56,7,O)}${c(56,70,6,W)}${leaf(82,54,-20)}<path d="M112 54c10-12 20-14 28-26" stroke="${I}" stroke-width="13"/><path d="M112 54c10-12 20-14 28-26" stroke="${R}" stroke-width="6"/>`)}`),
    ramen:s(`<path d="M96 44L132 4M108 46l38-34"/>${bowl(R,'#f2b56b',`<path d="M34 60c8-10 14 10 22 0s14 10 22 0M38 69c8-8 14 8 22 0s14 8 22 0" stroke="${C}" stroke-width="6"/>${egg(104,64)}<path d="M112 28h20v28h-20z" fill="${N}"/>${c(84,52,7,W)}<path d="M81 52c0-4 6-4 6 0" stroke="${R}" stroke-width="3"/>`)}`),
    dumplings:s(`<path d="M12 82h136v26c0 8-136 8-136 0z" fill="#e0a75a"/><ellipse cx="80" cy="82" rx="68" ry="16" fill="#f0c98a"/><path d="M12 96c20 8 116 8 136 0"/>${dump(46,56)}${dump(114,56)}${dump(80,66)}<path d="M62 22c-6-7 6-10 0-18M82 26c-6-7 6-10 0-18M102 22c-6-7 6-10 0-18"/>`),
    'stir-fry':s(`<path d="M122 62l32-20" stroke-width="13"/><path d="M122 62l32-20" stroke="${O}" stroke-width="6"/><path d="M12 60h116c-4 32-26 50-58 50S16 92 12 60z" fill="#59514d"/><ellipse cx="70" cy="60" rx="58" ry="17" fill="#8c837d"/>${leaf(26,56,-10)}${leaf(72,66,10)}${c(64,54,8,R)}${c(94,54,8,Y)}${c(52,66,6,O)}<path d="M50 34c4-14-4-16 2-26 4 8 14 14 10 26M82 34c4-12-2-14 4-22 3 7 11 12 8 22" fill="${Y}"/>`),
    'korean-home':s(`<path d="M20 70H8M152 70h-12"/>${bowl('#59514d','#e8432e',`<path d="M40 58l22 6M58 72l24-4M88 56l20 8M84 72l22 2" stroke-width="13"/><path d="M40 58l22 6M58 72l24-4M88 56l20 8M84 72l22 2" stroke="${C}" stroke-width="6"/>${egg(120,60)}`)}${steam}`),
    'katsu-curry':s(`<ellipse cx="80" cy="82" rx="70" ry="32" fill="${W}"/><path d="M78 58c30-6 58 6 58 22s-28 26-58 22c-12-8-12-36 0-44z" fill="#a8622a"/><path d="M24 80c0-24 14-34 30-34s26 16 26 34-12 22-28 22-28-8-28-22z" fill="${C}"/><path d="M62 54l52-14c8 8 8 20 2 28L66 82c-8-8-8-20-4-28z" fill="#e3a14a"/><path d="M78 50l4 28M94 46l4 27"/>${c(114,88,6,O)}${c(98,93,5,G)}`),
    'pad-thai':s(`<ellipse cx="80" cy="84" rx="70" ry="30" fill="${W}"/><path d="M30 82c0-30 22-42 48-42s50 12 50 42c-20 18-78 18-98 0z" fill="#f2b56b"/><path d="M42 78c8-20 26-26 42-24M56 88c2-16 24-24 44-18M80 90c8-8 24-10 36-6M60 56c18-6 36 0 48 14"/><path d="M82 34c18-8 32 4 26 20l-10-4c2-8-4-12-14-8z" fill="${P}"/>${leaf(40,52,-30)}<path d="M126 62l22 12c-6 14-22 12-22-12z" fill="#b8dc6a"/>`),
    sukiyaki:s(`<path d="M26 58C30 4 130 4 134 58"/><path d="M18 60h124v32c0 16-124 16-124 0z" fill="#59514d"/><ellipse cx="80" cy="60" rx="62" ry="20" fill="#7a4a2b"/><path d="M36 54l20-5 6 12-20 6z" fill="${W}"/><path d="M70 50c12-6 26-2 26 5s-16 10-24 6-8-8-2-11z" fill="${P}"/>${leaf(98,62,0)}${c(74,71,6,'#e3a14a')}<path d="M71 71h6M74 68v6" stroke-width="2.5"/>`)
  };
})();
