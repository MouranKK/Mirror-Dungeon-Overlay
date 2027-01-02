// R34：浏览器里打开（没有电脑版的窗口接口）时加 mdWeb。
// 手机（窄屏或触屏小屏）→ mdPhone：底部换层、大按钮；电脑浏览器（宽屏，或打开 pc.html）→ mdPC：居中一栏。
(function(){
 if(typeof window==='undefined'||window.MD_WINDOW||typeof document==='undefined'||!document.documentElement)return;
 const h=document.documentElement;h.classList.add('mdWeb');
 const forcePC=/pc\.html$/i.test(location.pathname);
 const pick=()=>{const touch=matchMedia('(pointer:coarse)').matches;const phone=!forcePC&&(innerWidth<700||(touch&&Math.min(innerWidth,innerHeight)<700));h.classList.toggle('mdPhone',phone);h.classList.toggle('mdPC',!phone)};
 pick();addEventListener('resize',pick);
 // R53：有些手机浏览器不认 100dvh，整页会滚不动——改用 JS 量出的真实可视高度
 // R54：再直接算好除过缩放的高度 --mdh（不靠 CSS 里 calc 除以变量，老浏览器不认会让高度失效、整页锁死）
 let last='';const vh=()=>{const v=Math.round((window.visualViewport&&visualViewport.height)||innerHeight);const z=parseFloat(h.style.getPropertyValue('--mdz'))||1;const pc=h.classList.contains('mdPC')?1.2:1;const s=v+'|'+z+'|'+pc;if(s===last)return;last=s;h.style.setProperty('--mdvh',v+'px');h.style.setProperty('--mdh',Math.floor(v/z/pc)+'px')};
 vh();addEventListener('resize',vh);window.visualViewport&&visualViewport.addEventListener('resize',vh);
 new MutationObserver(vh).observe(h,{attributes:true,attributeFilter:['style','class']});
})();
