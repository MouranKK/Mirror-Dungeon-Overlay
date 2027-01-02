'use strict';
const {ipcRenderer,contextBridge}=require('electron');
// R145：箭头朝外＝放大，朝里＝缩小
const sizeIcon=big=>`<svg viewBox="0 0 16 16" width="14" height="14" style="vertical-align:-2px" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${big?'M14 2L9.5 6.5M9.5 3v3.5H13M2 14l4.5-4.5M6.5 13V9.5H3':'M9.5 6.5L14 2M10 2h4v4M6.5 9.5L2 14M6 14H2v-4'}"/></svg>`;
function installControls(){
  if(document.getElementById('mirror-native-controls'))return;
  const css=document.createElement('style');
  css.textContent=`
  #mirror-native-controls{height:24px;position:relative;z-index:10000;display:flex;align-items:center;gap:4px;padding:2px 5px;background:#1c2c42;border-bottom:1px solid #4b6581;color:#f4e1b6;font:12px system-ui,-apple-system,sans-serif;-webkit-app-region:drag;user-select:none}
  #mirror-native-controls .native-logo{flex:1;min-width:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}
  #mirror-native-controls button,#mirror-native-controls input{color:#ecf1f8;-webkit-app-region:no-drag}
  #mirror-native-controls button{padding:1px 5px;background:#293d53;border:1px solid #54728c;border-radius:6px;cursor:pointer;font-size:12px}
  #mirror-native-controls button.on{background:#73552b;border-color:#fbd89d;color:#ffe6b0}
  #mirror-native-controls input{width:53px;height:14px;accent-color:#efd092}
  #mirror-native-controls .native-opacity{font:10px system-ui;color:#c3d1e1;min-width:26px}
  #mirror-native-warning{display:none;background:#503d20;color:#fff0cc;font-size:10px;padding:3px 7px}
  body{margin:0!important;}
  /* R23：窗口按钮并进页面工具栏，省掉一整行 */
  html.mdMerged #mirror-native-controls{display:none!important}
  #mdWinBtns{display:flex;gap:3px;flex:none;-webkit-app-region:no-drag}
  #mdWinBtns button{min-width:24px;padding:0 4px;background:#293d53;border:1px solid #54728c;border-radius:6px;color:#ecf1f8;cursor:pointer;font-size:12px;-webkit-app-region:no-drag}
  #mdWinBtns button.on{background:#73552b;border-color:#fbd89d;color:#ffe6b0}
  html.mdMerged #app .toolbar{-webkit-app-region:drag}
  html.mdMerged #app .toolbar button,html.mdMerged #app .toolbar select,html.mdMerged #app .toolbar input{-webkit-app-region:no-drag}
  html.mdStrip #mdWinBtns{display:none!important}
  #mdWinBtns #native-size{white-space:nowrap} /* R145：放大 / 缩小回到顶栏（1.16.7 起收在 ⋯ 里，玩家找不到） */
  html.mdMerged body{--r14native:0px!important}
  html.mdMerged body:has(#mirror-native-warning[style*="block"]){--r14native:20px!important}
  /* R105：transparent:true 下补充 8 方向自由缩放热区 */
  .md-rh{position:fixed;z-index:2147483500;-webkit-app-region:no-drag;user-select:none;touch-action:none;background:rgba(1,1,1,0.01)}
  .md-rh-n{top:0;left:10px;right:10px;height:6px;cursor:ns-resize}
  .md-rh-s{bottom:0;left:10px;right:10px;height:9px;cursor:ns-resize}
  .md-rh-w{left:0;top:10px;bottom:10px;width:7px;cursor:ew-resize}
  .md-rh-e{right:0;top:10px;bottom:10px;width:7px;cursor:ew-resize}
  .md-rh-nw{left:0;top:0;width:11px;height:11px;cursor:nwse-resize}
  .md-rh-ne{right:0;top:0;width:11px;height:11px;cursor:nesw-resize}
  .md-rh-sw{left:0;bottom:0;width:16px;height:16px;cursor:nesw-resize}
  .md-rh-se{right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize}
  /* R281：窗口四边画一圈看得见的线，鼠标靠近那条边会变亮 */
  html::after{content:'';position:fixed;inset:0;z-index:2147483400;pointer-events:none;border:2px solid rgba(214,182,122,.7);box-shadow:inset 0 0 0 1px rgba(0,0,0,.6)}
  html[data-md-edge="soft"]::after{border-width:1px;border-color:rgba(214,182,122,.45);box-shadow:none}
  html[data-md-edge="off"]::after{display:none}
  /* R299：靠近时只亮一条 2 像素细线，能拖的范围不变 */
  .md-rh:hover::after{content:'';position:absolute;inset:0;pointer-events:none;border:0 solid rgba(255,214,130,.85)}
  .md-rh-n:hover::after,.md-rh-nw:hover::after,.md-rh-ne:hover::after{border-top-width:2px}
  .md-rh-s:hover::after,.md-rh-sw:hover::after,.md-rh-se:hover::after{border-bottom-width:2px}
  .md-rh-w:hover::after,.md-rh-nw:hover::after,.md-rh-sw:hover::after{border-left-width:2px}
  .md-rh-e:hover::after,.md-rh-ne:hover::after,.md-rh-se:hover::after{border-right-width:2px}
  html.mdStrip .md-rh-n,html.mdStrip .md-rh-s,html.mdStrip .md-rh-nw,html.mdStrip .md-rh-ne,html.mdStrip .md-rh-sw,html.mdStrip .md-rh-se{display:none!important}
  html.mdPass .md-rh{pointer-events:none!important;display:none!important}
  `;
  document.head.appendChild(css);
  const el=document.createElement('div');el.id='mirror-native-controls';
  el.innerHTML=`<span class="native-logo" title="按住此处可拖动窗口">◈ 镜牢指挥条</span><button id="native-top" title="始终置顶">📌</button><span class="native-opacity" id="native-opacity-label">92%</span><input id="native-opacity-slider" type="range" min="35" max="100" value="92" title="窗口整体透明度"><button id="native-strip" title="缩成一条：只剩楼层和当前卡包" aria-label="缩成一条"><svg viewBox="0 0 16 16" width="14" height="14" style="vertical-align:-2px" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="5.5" width="14" height="5" rx="1.5"/></svg></button><button id="native-size" title="放大窗口，再点一次变回原来大小" aria-label="放大">${sizeIcon(false)}</button><button id="native-pass" title="穿透后按 Ctrl+Alt+F8 恢复点击">穿透</button><button id="native-hide" title="最小化到任务栏（Ctrl+Alt+F9 可以藏起 / 叫回）">–</button><button id="native-close" title="退出程序">×</button>`;
  document.body.prepend(el);
  const warning=document.createElement('div');warning.id='mirror-native-warning';warning.textContent='已开启鼠标穿透 · Ctrl+Alt+F8 恢复点击 · 托盘图标也可关闭';el.after(warning);
  const g=id=>document.getElementById(id);
  // R23：把 ▁ ▣ – × 挪到页面工具栏最右边；页面没载入时保留原来的标题栏
  const tb=document.querySelector('#app .toolbar');
  if(tb){const box=document.createElement('span');box.id='mdWinBtns';['native-strip','native-size','native-hide','native-close'].forEach(id=>box.appendChild(g(id)));tb.appendChild(box);document.documentElement.classList.add('mdMerged');}
  function sync(v){
    if(!v)return;
    const bgA=Number.isFinite(Number(v.bgOpacity))?Math.min(1,Math.max(0,Number(v.bgOpacity))):0.92;
    const cardA=bgA>=1?1:bgA*0.9; /* R117：卡片比底板深一档，字后面垫得住 */
    const textA=Number.isFinite(Number(v.textOpacity))?Math.min(1,Math.max(0.35,Number(v.textOpacity))):1;
    const root=document.documentElement;
    root.style.setProperty('--md-bg-a',String(bgA));
    root.style.setProperty('--md-card-a',String(cardA));
    root.style.setProperty('--md-text-a',String(textA));
    root.dataset.mdBgLow=(bgA<0.72||cardA<0.72)?'1':'0';
    g('native-top').classList.toggle('on',v.alwaysOnTop);
    g('native-pass').classList.toggle('on',v.clickThrough);
    g('native-opacity-slider').value=Math.round(bgA*100);
    g('native-opacity-label').textContent=Math.round(bgA*100)+'%';
    {const b=g('native-size');b.innerHTML=sizeIcon(v.expanded);b.title=v.expanded?'缩小：变回放大前的大小和位置':'放大窗口，再点一次变回原来大小';b.setAttribute('aria-label',v.expanded?'缩小':'放大');}
    warning.style.display=v.clickThrough&&!v.strip?'block':'none';root.classList.toggle('mdPass',!!v.clickThrough); /* R53：一条框开穿透时窗口加橙色边框提示 */
    el.style.display=v.strip?'none':'';
    root.classList.toggle('mdStrip',!!v.strip);
    root.classList.toggle('mdCompact',!v.expanded&&!v.strip);
    g('native-strip').classList.toggle('on',!!v.strip);
  }
  g('native-top').onclick=()=>ipcRenderer.invoke('native:get').then(v=>ipcRenderer.invoke('native:set-top',!v.alwaysOnTop)).then(sync);
  g('native-pass').onclick=()=>ipcRenderer.invoke('native:set-pass',true).then(sync);
  g('native-opacity-slider').oninput=event=>{const value=event.target.value;g('native-opacity-label').textContent=value+'%';ipcRenderer.invoke('native:set-opacity',Number(value)/100).then(sync);};
  g('native-size').onclick=()=>ipcRenderer.invoke('native:get').then(v=>ipcRenderer.invoke('native:set-expanded',!v.expanded)).then(sync);
  g('native-strip').onclick=()=>ipcRenderer.invoke('native:set-mode','strip').then(sync);
  g('native-hide').onclick=()=>ipcRenderer.invoke('native:hide');
  g('native-close').onclick=()=>ipcRenderer.invoke('native:exit');
  ipcRenderer.on('overlay:dock-hint',(_e,on)=>{let b=document.getElementById('mdDockHint');if(!on){b?.remove();return}if(b)return;b=document.createElement('div');b.id='mdDockHint';b.append(document.createElement('i'),document.createElement('b'));b.lastChild.textContent=document.documentElement.lang==='en'?'Release to shrink to a bar':'松手就缩成一条';document.body.append(b);});
  ipcRenderer.on('overlay:window-state',(_e,settings)=>sync(settings));
  ipcRenderer.invoke('native:get').then(sync);
  // R105：8 方向隐形缩放边框，解决 Windows transparent:true 下无法拖边改大小的问题
  if(!document.querySelector('.md-rh')){
    let activeEdge=null,moveRaf=0;
    const endResize=()=>{
      if(!activeEdge)return;
      activeEdge=null;
      if(moveRaf){cancelAnimationFrame(moveRaf);moveRaf=0;}
      ipcRenderer.send('native:bounds-end');
    };
    for(const edge of ['n','s','e','w','nw','ne','sw','se']){
      const rh=document.createElement('div');
      rh.className='md-rh md-rh-'+edge;
      rh.dataset.edge=edge;
      rh.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        e.preventDefault();
        if(!ipcRenderer.sendSync('native:bounds-start',{mode:'resize',edge}))return;
        activeEdge=edge;
        try{rh.setPointerCapture(e.pointerId);}catch{}
      });
      rh.addEventListener('pointermove',()=>{
        if(!activeEdge||moveRaf)return;
        moveRaf=requestAnimationFrame(()=>{moveRaf=0;if(activeEdge)ipcRenderer.send('native:bounds-move');});
      });
      rh.addEventListener('pointerup',endResize);
      rh.addEventListener('pointercancel',endResize);
      rh.addEventListener('lostpointercapture',endResize);
      document.body.appendChild(rh);
    }
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installControls,{once:true});else installControls();

// Rescue indicator when app window loaded with native controls but the guide UI failed.
document.addEventListener('DOMContentLoaded',()=>{
  setTimeout(()=>{
    if(document.querySelector('#app .toolbar'))return;
    if(document.getElementById('mirror-rescue-message'))return;
    const el=document.createElement('div');el.id='mirror-rescue-message';
    el.style.cssText='padding:14px;color:#ffdcb4;font:13px Microsoft Yahei,system-ui;background:#2a2530';
    el.textContent='主攻略界面没有载入。请关闭软件，重新完整解压此ZIP，并检查 resources/app/web/overlay.html 是否存在。';
    document.body.appendChild(el);
  },700);
},{once:true});

// The catalog bridge permits only fixed, pre-registered operations; no arbitrary URL, path or code is accepted.
const FEATURES = (() => { try { return ipcRenderer.sendSync('native:features') || {}; } catch { return {}; } })();
// 窗口档位：只接受三个固定值
contextBridge.exposeInMainWorld('MD_WINDOW',Object.freeze({
 setMode:m=>['strip','compact','expanded'].includes(m)?ipcRenderer.invoke('native:set-mode',m):Promise.resolve(null),
 fitHeight:(h,resetPin)=>Number.isFinite(Number(h))?ipcRenderer.invoke('native:fit-height',Math.round(Number(h)),!!resetPin):Promise.resolve(null),
 autoSize:n=>ipcRenderer.invoke('native:auto-size',n&&typeof n==='object'?{w:Number(n.w)||0,h:Number(n.h)||0,fit:n.fit===true}:null),
 setAutoScale:s=>Number.isFinite(Number(s))?ipcRenderer.invoke('native:set-auto-scale',Number(s)):Promise.resolve(1),
 onWindowResized:cb=>{ipcRenderer.removeAllListeners('overlay:window-resized');if(typeof cb==='function')ipcRenderer.on('overlay:window-resized',(_e,info)=>cb(info));},
 get:()=>ipcRenderer.invoke('native:get').then(v=>({alwaysOnTop:!!v.alwaysOnTop,opacity:Number(v.opacity)||1,bgOpacity:v.bgOpacity===undefined?0.92:Number(v.bgOpacity),cardOpacity:v.cardOpacity===undefined?0.94:Number(v.cardOpacity),textOpacity:v.textOpacity===undefined?1:Number(v.textOpacity),clickThrough:!!v.clickThrough,expanded:!!v.expanded,strip:!!v.strip,edgeDock:!!v.edgeDock,skin:v.skin||'',skinFx:v.skinFx||'light',skinSeen:!!v.skinSeen,smallKey:v.smallKey||'',bigKey:v.bigKey||''})),
 setWinSize:(which,key)=>['small','big'].includes(which)&&['xs','s','m','l'].includes(key)?ipcRenderer.invoke('native:set-win-size',which,key):Promise.resolve(null),
 onScanBusy:cb=>{ipcRenderer.removeAllListeners('overlay:scan-busy');if(typeof cb==='function')ipcRenderer.on('overlay:scan-busy',()=>cb())},
 onFloorKey:cb=>{ipcRenderer.removeAllListeners('overlay:floor-key');if(typeof cb==='function')ipcRenderer.on('overlay:floor-key',(_e,d)=>cb(d))},
 setSkin:p=>ipcRenderer.invoke('native:set-skin',p&&typeof p==='object'?{on:p.on===undefined?undefined:!!p.on,fx:String(p.fx||''),seen:!!p.seen}:{}),
 skinTint:(fill,line)=>ipcRenderer.send('native:skin-tint',{fill:String(fill),line:String(line)}),
 skinPulse:d=>ipcRenderer.send('native:skin-pulse',Number(d)||1),
 setEdgeDock:v=>ipcRenderer.invoke('native:set-edge-dock',!!v),
 setTop:v=>ipcRenderer.invoke('native:set-top',!!v),
 setOpacity:n=>ipcRenderer.invoke('native:set-opacity',Math.min(1,Math.max(0,Number(n)||0.92))),
 setVisualAlpha:p=>ipcRenderer.invoke('native:set-visual-alpha',p&&typeof p==='object'?p:{}),
 setPass:()=>ipcRenderer.invoke('native:set-pass',true),
 shot:()=>ipcRenderer.invoke('native:shot'),
 ...(FEATURES.screenScan?{
  scanScreen:opts=>ipcRenderer.invoke('native:scan-screen',opts&&typeof opts==='object'&&typeof opts.file==='string'?{file:opts.file}:{}),
  scanGifts:opts=>ipcRenderer.invoke('native:scan-gifts',opts?.png instanceof Uint8Array&&opts.png.length<16e6?{png:opts.png}:opts&&typeof opts==='object'&&typeof opts.file==='string'?{file:opts.file}:{}),
  scanGiftsPickFile:()=>ipcRenderer.invoke('native:scan-gifts-pick-file'),
  onGiftScanTrigger:cb=>{ipcRenderer.removeAllListeners('overlay:trigger-gift-scan');if(typeof cb==='function')ipcRenderer.on('overlay:trigger-gift-scan',()=>cb())},
  heldJob:task=>{if(task&&task.tile)ipcRenderer.send('held:job',task);},
  heldReset:()=>ipcRenderer.send('held:reset'),
  onHeldResult:cb=>{ipcRenderer.removeAllListeners('held:result');if(typeof cb==='function')ipcRenderer.on('held:result',(_e,v)=>cb(v));},
  onHeldFail:cb=>{ipcRenderer.removeAllListeners('held:failed');if(typeof cb==='function')ipcRenderer.on('held:failed',()=>cb());},
  ocrRoi:(b64,opts)=>typeof b64==='string'&&b64.length<=2400000?ipcRenderer.invoke('native:ocr-roi',b64,opts&&typeof opts==='object'?{invert:opts.invert==='orange'?'orange':'none',lang:(opts.lang==='zh'||opts.lang==='en')?opts.lang:'both'}:{}):Promise.resolve({ok:false}),
  ocrCheck:fresh=>ipcRenderer.invoke('native:ocr-check',fresh===true),
  openLangSettings:()=>ipcRenderer.invoke('native:open-lang-settings'),
  ocrWarm:()=>ipcRenderer.invoke('native:ocr-warm').catch(()=>{}),
  grabFrame:()=>ipcRenderer.invoke('native:grab-frame'),
  matchTrialIcons:list=>Array.isArray(list)&&list.length<=6?ipcRenderer.invoke('native:match-trial-icons',list):Promise.resolve([]),
  scanPickFile:()=>ipcRenderer.invoke('native:scan-pick-file'),
  onScanTrigger:cb=>{ipcRenderer.removeAllListeners('overlay:trigger-scan');if(typeof cb==='function')ipcRenderer.on('overlay:trigger-scan',()=>cb())},
 }:{}),
 setZoom:z=>[1,1.2,1.4].includes(z)?ipcRenderer.invoke('native:set-zoom',z):Promise.resolve(null)
}));
// R38：一键更新（地址和文件都由主进程决定，网页只触发这些动作，不暴露完整 CDK）
contextBridge.exposeInMainWorld('MD_UPDATE',Object.freeze({
 getConfig:()=>ipcRenderer.invoke('upd:get-config'),
 setConfig:patch=>ipcRenderer.invoke('upd:set-config',patch),
 check:opts=>ipcRenderer.invoke('upd:check',opts),
 apply:opts=>ipcRenderer.invoke('upd:apply',opts),
 restart:()=>ipcRenderer.invoke('upd:restart'),
 onProgress:cb=>{ipcRenderer.removeAllListeners('upd:progress');ipcRenderer.on('upd:progress',(_e,p)=>cb({i:+p.i,n:+p.n,got:+p.got,total:+p.total,stage:p.stage||''}))}
}));
contextBridge.exposeInMainWorld('MD_CATALOG',Object.freeze({
 load:()=>ipcRenderer.invoke('catalog:load'),
 sync:()=>ipcRenderer.invoke('catalog:sync'),
 cache:()=>ipcRenderer.invoke('catalog:cache')
}));
