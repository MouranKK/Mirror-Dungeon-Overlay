'use strict';
const { app, BrowserWindow, ipcMain, globalShortcut, Menu, Tray, nativeImage, shell, screen, protocol, net, safeStorage, desktopCapturer, dialog, session } = require('electron');
const updaterZip = require('./updater-zip.cjs');
const updaterMirror = require('./updater-mirror.cjs');
const fs = require('node:fs');
const path = require('node:path');
const SCREEN_SCAN_ENABLED = Boolean(JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).screenScanEnabled);
const ocrScan = SCREEN_SCAN_ENABLED ? require('./ocr-scan.cjs') : null;
const giftScan = SCREEN_SCAN_ENABLED ? require('./gift-scan.cjs') : null;
const heldScan = SCREEN_SCAN_ENABLED ? require('./held-scan.cjs') : null;
const packBonus = SCREEN_SCAN_ENABLED ? require('./pack-bonus.cjs') : null;
const crypto=require('node:crypto');
protocol.registerSchemesAsPrivileged([{scheme:'mirrorimg',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
// 开发/测试时用独立的用户数据目录，避免覆盖玩家自己的进度和窗口设置
if (process.env.MD_OVERLAY_PROFILE) app.setPath('userData', process.env.MD_OVERLAY_PROFILE);
let win;
let tray;
let saved;
let exitReady = false;
let autoResizing = false;
let autoResizeTimer = null;
let userPinnedHeight = false;
// R107：玩家拖过的高度要一直保留（换层不再弹回），也存进设置，重开程序还记得；切模式 / 改字号才清掉
const R107_FIXED_SIZE=true;
function pinH(v){userPinnedHeight=!!v;if(saved)saved.pinnedH=!!v}
let lastAutoFitH = 0;
let lastAutoResizeAt = 0;
let boundsDrag = null;
let currentAutoScale = 1;
const defaults = { alwaysOnTop: true, opacity: 1, bgOpacity: 0.4, bgVer: 2, cardOpacity: 1, textOpacity: 1, clickThrough: false, expanded: false, strip: false, width: 560, height: 250, expandedHeight: null, compactLayoutVersion:15, x: null, y: null };

const CATALOG_URL='https://limcogito.com/md-gifts';
function catalogFile(){return path.join(app.getPath('userData'),'mirror-gifts-catalog.json')}
function catalogIconDir(){return path.join(app.getPath('userData'),'mirror-gifts-icons')}
function photoKey(url){return crypto.createHash('sha256').update(url).digest('hex').slice(0,24)}
function legalImageURL(url){
 try{const u=new URL(url);return u.protocol==='https:'&&['img.limcogito.com','s3.limcogito.com'].includes(u.hostname)}catch{return false}
}
function readCatalog(){try{const c=JSON.parse(fs.readFileSync(catalogFile(),'utf8'));return Array.isArray(c.items)?c:null}catch{return null}}
async function syncCatalog(){
 const inspector=new BrowserWindow({show:false,width:860,height:600,webPreferences:{sandbox:true,nodeIntegration:false,contextIsolation:true,webviewTag:false}});
 try{
  await Promise.race([inspector.loadURL(CATALOG_URL),new Promise((_,rej)=>setTimeout(()=>rej(Error('连接超时，原有图鉴仍可使用')),25000))]);
  let records=[];
  for(let attempt=0;attempt<12;attempt++){
   records=await inspector.webContents.executeJavaScript(`(() => {
    const rows=Array.from(document.querySelectorAll('tbody tr'));
    return rows.map(tr=>{
      const t=Array.from(tr.querySelectorAll('td'));
      if(t.length<5)return null;
      const txt=i=>(t[i]?.innerText||t[i]?.textContent||'').replace(/\\s+/g,' ').trim();
      const img=t[0]?.querySelector('img');
      const imageUrl=img?.getAttribute('data-src')||img?.getAttribute('src')||'';
      return {english:txt(0),tier:txt(1),cost:txt(2),keyword:txt(3),obtain:txt(4),imageUrl:imageUrl?new URL(imageUrl,location.href).href:''};
    }).filter(x=>x&&x.english);
   })()`);
   if(records.length>=450)break;
   await new Promise(res=>setTimeout(res,600));
  }
  records=records.filter(x=>x.english.length<130).map(x=>({...x,imageUrl:legalImageURL(x.imageUrl)?x.imageUrl:'',photoId:legalImageURL(x.imageUrl)?photoKey(x.imageUrl):''}));
  const unique=new Map(records.map(x=>[x.english.toLowerCase(),x]));
  records=[...unique.values()];
  if(records.length<450||records.length>550)throw Error('页面返回 '+records.length+' 条，未达到完整性校验标准；已保留旧版本');
  const output={version:2,syncedAt:new Date().toISOString(),expected:466,actual:records.length,items:records};
  fs.mkdirSync(path.dirname(catalogFile()),{recursive:true});
  const temp=catalogFile()+'.tmp';fs.writeFileSync(temp,JSON.stringify(output),'utf8');fs.renameSync(temp,catalogFile());
  return output;
 }finally{if(!inspector.isDestroyed())inspector.destroy()}
}
async function cacheCatalogIcons(){
 const cat=readCatalog();if(!cat)throw Error('请先同步完整图鉴');
 fs.mkdirSync(catalogIconDir(),{recursive:true});
 const items=cat.items.filter(x=>legalImageURL(x.imageUrl));
 let ok=0,failed=0,already=0;
 let cursor=0;
 const worker=async()=>{while(cursor<items.length){
   const rec=items[cursor++];const dest=path.join(catalogIconDir(),photoKey(rec.imageUrl)+'.img');
   if(fs.existsSync(dest)&&fs.statSync(dest).size>128){already++;continue;}
   try{
     const res=await net.fetch(rec.imageUrl,{signal:AbortSignal.timeout(12000)});
     if(!res.ok)throw Error('HTTP '+res.status);
     const mime=(res.headers.get('content-type')||'').toLowerCase();if(!mime.startsWith('image/'))throw Error('非图片响应');
     const b=Buffer.from(await res.arrayBuffer());if(b.length<128||b.length>2_000_000)throw Error('图片大小异常');
     fs.writeFileSync(dest,b);ok++;
   }catch(e){failed++}
 }};
 await Promise.all(Array.from({length:6},worker));
 return {total:items.length,newlyCached:ok,already,failed};
}

const settingsFile = () => path.join(app.getPath('userData'), 'overlay-window.json');
const clampNum=(v,lo,hi,fb)=>{const n=Number(v);return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):fb};
function readSettings() {
  try {
    const a=JSON.parse(fs.readFileSync(settingsFile(),'utf8'));
    // R117：只剩一个“背景深浅”（15%–100%，默认 40%，能透出后面的游戏）；bgVer 2 以前存的数值不再适用，重置一次
    const migratedBg=a.bgVer===2?clampNum(a.bgOpacity,0.15,1,0.4):0.4;
    return {...defaults,...a,...(a.compactLayoutVersion===15?{}:{width:560,height:250,expanded:false}),compactLayoutVersion:15,opacity:1,bgOpacity:migratedBg,bgVer:2,cardOpacity:1,textOpacity:1,clearBg:undefined,clickThrough:false};
  } catch {return {...defaults,bigVer:2};}
}
function persist() {
  if (!saved) return;
  try {fs.mkdirSync(path.dirname(settingsFile()), {recursive:true}); fs.writeFileSync(settingsFile(),JSON.stringify({...saved,stripFrom:saved.strip&&stripFrom||undefined,clickThrough:false},null,2),'utf8');}catch(e){console.warn('Setting save failed:',e.message);}
}
function notify() {if (win && !win.isDestroyed()) win.webContents.send('overlay:window-state', {...saved});skinFrame?.sync();}
// R236 食指外框（frame/）：单独一个透明窗口跟着主窗口，默认关
let skinFrame=null;
function setSkin(p){
  const q=p&&typeof p==='object'?p:{};
  if(q.on!==undefined)saved.skin=q.on?'index':'';
  if(['still','light','full'].includes(q.fx))saved.skinFx=q.fx;
  if(q.seen)saved.skinSeen=true;
  persist();notify();return winInfo();
}
function setTop(v) {
  saved.alwaysOnTop=!!v;
  win.setAlwaysOnTop(saved.alwaysOnTop, 'screen-saver'); /* R53：置顶层级统一用最高一档（2.5K / 全屏游戏时不被盖住） */
  persist();notify();return {...saved};
}
function setAlpha(v) {
  const n=Number(v);if(!Number.isFinite(n))throw Error('Invalid opacity');
  saved.bgOpacity=clampNum(n,0.15,1,0.4);
  saved.opacity=1;
  if(win&&!win.isDestroyed())win.setOpacity(1);
  persist();notify();return {...saved};
}
function setVisualAlpha(patch) {
  const p=patch&&typeof patch==='object'?patch:{};
  if(p.bgOpacity!==undefined)saved.bgOpacity=clampNum(p.bgOpacity,0.15,1,saved.bgOpacity??0.4);
  saved.opacity=1;
  if(win&&!win.isDestroyed())win.setOpacity(1);
  persist();notify();return {...saved};
}
function setPass(v) {
  saved.clickThrough=!!v;
  // Once enabled, all clicks pass to the game. Restore with Ctrl+Alt+F8 or tray icon.
  win.setIgnoreMouseEvents(saved.clickThrough,{forward:true});notify();return {...saved};
}
// R22：三档窗口：一条框（只有一行）/ 迷你条 / 展开
const STRIP_H=64;
// R37j：字号（小 1 / 中 1.2 / 大 1.4）——迷你条和展开的窗口跟着按比例变大，一条框不变
const zf=()=>[1,1.2,1.4].includes(Number(saved.zoom))?Number(saved.zoom):1;
function currentWorkArea(){
  if(win&&!win.isDestroyed()){
    try{return screen.getDisplayMatching(win.getBounds()).workArea;}catch{}
  }
  if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){
    try{return screen.getDisplayMatching({x:Math.round(saved.x),y:Math.round(saved.y),width:Math.max(310,Math.round(Number(saved.width)||560)),height:Math.max(64,Math.round(Number(saved.height)||250))}).workArea;}catch{}
  }
  return screen.getPrimaryDisplay().workArea;
}
function modeHeight(){const d=currentWorkArea().height;return saved.strip?STRIP_H:Math.min(d,saved.expanded?Math.max(300,Number(saved.expandedHeight)||bigSize()[1]):Math.max(220,Number(saved.height)||250))}
// R147（用户）：小窗口看卡包（放屏幕一角），大窗口看开局、商店和其他页；两种大小各有几档，拖窗口边也各记各的
const SIZES={small:{xs:[300,200],s:[342,230],m:[400,270],l:[560,320]},big:{s:[480,420],m:[560,540],l:[660,680]}};
// R203（用户 2026-12-25）：大窗口三档按屏幕高度定上限，小屏幕上中和大也分得开
const BIG_H={s:.76,m:.88,l:1};
const rawSize=(w,k)=>(SIZES[w][k]||SIZES[w].s).map((n,i)=>Math.max(i?220:310,Math.round(n*zf())));
const presetSize=(w,k)=>{const [a,b]=rawSize(w,k);return w==='big'?[a,Math.min(b,Math.max(300,Math.round(currentWorkArea().height*(BIG_H[k]||BIG_H.s))))]:[a,b]};
const smallSize=()=>[Number(saved.compactW)||presetSize('small')[0],Number(saved.compactH)||presetSize('small')[1]];
// R204：1.17.3 及以前就在用、又没选过大窗口大小的，默认高度照旧，更新后窗口不会突然变矮
const bigDef=()=>saved.bigVer===2?presetSize('big'):rawSize('big','s');
const bigSize=()=>[Number(saved.expandedWidth)||bigDef()[0],Number(saved.expandedHeight)||bigDef()[1]];
function sizeKey(w){const [a,b]=w==='small'?smallSize():bigSize();return Object.keys(SIZES[w]).find(k=>[presetSize(w,k),rawSize(w,k)].some(p=>Math.abs(p[0]-a)<5&&Math.abs(p[1]-b)<5))||''}
function setWinSize(which,key){
  if(!Object.hasOwn(SIZES,which)||!Object.hasOwn(SIZES[which],key))throw Error('Invalid size');
  autoSize(null);
  const [w,h]=presetSize(which,key);dockHold();pinH(false);lastSmall=null;
  if(which==='small'){saved.compactW=w;saved.compactH=h;if(beforeBig){beforeBig.b={...beforeBig.b,width:w,height:h};beforeBig.pin=false;}}
  else{saved.expandedWidth=w;saved.expandedHeight=h;}
  if(!saved.strip&&!!saved.expanded===(which==='big')&&win&&!win.isDestroyed()){
    if(win.isMaximized())win.unmaximize();
    saved.width=w;if(which==='small')saved.height=h;
    const a=currentWorkArea(),W=Math.min(w,a.width),H=modeHeight(),[x,y]=win.getPosition();
    autoResizing=true;lastAutoFitH=H;lastAutoResizeAt=Date.now();clearTimeout(autoResizeTimer);
    win.setBounds({x:Math.max(a.x,Math.min(x,a.x+a.width-W-4)),y:Math.max(a.y,Math.min(y,a.y+a.height-H)),width:W,height:H});
    autoResizeTimer=setTimeout(()=>{autoResizing=false},420);
    win.webContents.send('overlay:window-resized',{width:W,height:H,edge:'',pinned:true,narrow:false}); // 让页面重新算缩放
  }
  persist();notify();return winInfo();
}
const winInfo=()=>({...saved,smallKey:sizeKey('small'),bigKey:sizeKey('big')});
function setZoom(z){z=Number(z);if(![1,1.2,1.4].includes(z))throw Error('Invalid zoom');if(z===zf()&&saved.zoom!==undefined)return {...saved};
  autoSize(null);
  // R148：换字号时保留玩家选的档；自己拖出来的大小按字号等比例变。没选过没拖过的继续用默认档
  const oldZ=zf(),keep=[['small','compactW','compactH'],['big','expandedWidth','expandedHeight']].map(([w,a,b])=>[a,b,saved[a]&&saved[b]?[sizeKey(w),w,Number(saved[a]),Number(saved[b])]:null]);
  saved.zoom=z;pinH(false);
  for(const [a,b,k] of keep)[saved[a],saved[b]]=!k?[null,null]:k[0]?presetSize(k[1],k[0]):[Math.max(310,Math.round(k[2]*z/oldZ)),Math.max(220,Math.round(k[3]*z/oldZ))];
  if(!saved.strip&&win){if(win.isMaximized())win.unmaximize();const dw=currentWorkArea().width;
    if(!saved.expanded)[saved.width,saved.height]=smallSize(); /* R107f：改字号时给一个合适的默认大小，之后玩家可再拖 */
    const mh=modeHeight();
    autoResizing=true;lastAutoFitH=mh;lastAutoResizeAt=Date.now();clearTimeout(autoResizeTimer);
    win.setMinimumSize(310,220); // R148：先解除旧的最小尺寸，不然改成小字号时窗口缩不回去
    {const a=currentWorkArea(),W=Math.min(dw,saved.expanded?bigSize()[0]:saved.width),[x,y]=win.getPosition();
     win.setBounds({x:Math.max(a.x,Math.min(x,a.x+a.width-W-4)),y:Math.max(a.y,Math.min(y,a.y+a.height-mh)),width:W,height:mh});
     win.webContents.send('overlay:window-resized',{width:W,height:mh,edge:'',pinned:true,narrow:false});}
    autoResizeTimer=setTimeout(()=>{autoResizing=false},420);}
  applyZoom();persist();notify();return {...saved}}
// R58：Electron 页面保持 1:1 渲染，小/中/大只放大正文与卡包封面，顶栏不再跟着膨胀
function applyZoom(){currentAutoScale=1;if(win&&!win.isDestroyed())win.webContents.setZoomFactor(1)}
function fitCompactHeight(contentH,resetPin){
  // R107f（用户 2026-12-17）：窗口大小只听玩家的，换层 / 翻页 / 内容变化都不再自动调高调矮，放不下就滚动
  if(R107_FIXED_SIZE)return null;
  if(resetPin)pinH(false);
  if(!win||win.isDestroyed()||!saved||saved.strip||saved.expanded||win.isMinimized()||win.isMaximized()||userPinnedHeight||boundsDrag)return null;
  const d=currentWorkArea();
  const minH=220,maxH=Math.min(Math.round(d.height*0.86),Math.round(580*zf()));
  const targetH=Math.max(minH,Math.min(maxH,Math.ceil(Number(contentH)||250)));
  const b=win.getBounds();
  if(Math.abs(b.height-targetH)<=4){lastAutoFitH=b.height;return b.height;}
  autoResizing=true;lastAutoFitH=targetH;lastAutoResizeAt=Date.now();clearTimeout(autoResizeTimer);
  win.setBounds({x:b.x,y:b.y,width:b.width,height:targetH});
  autoResizeTimer=setTimeout(()=>{autoResizing=false},300);
  return targetH;
}
// ===== R274（用户 2026-12-31）：识别结果弹出时窗口调到放得下，收起后变回原来的大小和位置。玩家自己拖过大小就按玩家的，不再还原 =====
// R303（用户 2027-01-01）：刚好放下就行，最高半个屏幕；原来更高的会先缩矮，少挡游戏
let grown=null; // {base:调整前, now:调整后}
const sameB=(a,b)=>['x','y','width','height'].every(k=>Math.abs(a[k]-b[k])<4);
function growTo(b){
  autoResizing=true;lastAutoFitH=b.height;lastAutoResizeAt=Date.now();clearTimeout(autoResizeTimer);
  win.setBounds(b);autoResizeTimer=setTimeout(()=>{autoResizing=false},420);
}
function autoSize(need){
  if(!win||win.isDestroyed()||!saved||boundsDrag)return null;
  const cur=win.getBounds();
  if(!need){
    const g=grown;grown=null;
    if(!g||saved.strip||win.isMinimized()||win.isMaximized()||Math.abs(cur.width-g.now.width)>3||Math.abs(cur.height-g.now.height)>3)return null;
    const a=currentWorkArea(),moved=Math.abs(cur.x-g.now.x)>3||Math.abs(cur.y-g.now.y)>3,W=g.base.width,H=g.base.height;
    growTo(moved?{x:Math.max(a.x,Math.min(cur.x,a.x+a.width-W)),y:Math.max(a.y,Math.min(cur.y,a.y+a.height-H)),width:W,height:H}:g.base);
    return {width:W,height:H};
  }
  if(saved.strip||win.isMinimized()||win.isMaximized())return null;
  if(grown&&(Math.abs(cur.width-grown.now.width)>3||Math.abs(cur.height-grown.now.height)>3))return null; // 看结果时玩家自己拖过
  const a=currentWorkArea(),nh=Math.round(Number(need.h)||0),cap=Math.max(220,Math.round(a.height/2)),W=Math.min(a.width,Math.max(cur.width,Math.round(Number(need.w)||0)));
  const H=!nh?cur.height:need.fit?Math.max(220,Math.min(cap,nh)):Math.max(cur.height,Math.min(cap,nh));
  if(W-cur.width<4&&Math.abs(H-cur.height)<4)return null;
  const r=cur.x+cur.width>=a.x+a.width-8; // 靠右的继续靠右；放不下就往里挪
  const b={x:Math.max(a.x,Math.min(r?cur.x+cur.width-W:cur.x,a.x+a.width-W)),y:Math.max(a.y,Math.min(cur.y,a.y+a.height-H)),width:W,height:H};
  const base=grown?(sameB(cur,grown.now)?grown.base:{...grown.base,x:cur.x,y:cur.y}):cur;
  growTo(b);grown={base,now:b};return {width:W,height:H};
}
// ===== R118/R252：智能贴边自动收起（不烦人版） =====
// 仅在贴紧边缘（<=6px）且鼠标离开 3.5 秒后收起；正在展示识屏/问号事件/商店推荐/跟层结果时保持展开不打扰
let dockTimer=null,dockSince=0,dockInside=false,dockHoldUntil=0,dockAsking=false;
const DOCK_NEAR=6,DOCK_OUT_MS=3500;
// 贴着哪几条边（l / r / t）；两个屏幕相连的那条边不算
function dockEdges(b){
  const d=screen.getDisplayMatching(b),a=d.workArea,D=d.bounds;
  const o=screen.getAllDisplays().filter(x=>x.id!==d.id).map(x=>x.bounds);
  const row=r=>r.y<b.y+b.height&&r.y+r.height>b.y,col=r=>r.x<b.x+b.width&&r.x+r.width>b.x;
  return (b.x<=a.x+DOCK_NEAR&&!o.some(r=>row(r)&&Math.abs(r.x+r.width-D.x)<3)?'l':'')
    +(b.x+b.width>=a.x+a.width-DOCK_NEAR&&!o.some(r=>row(r)&&Math.abs(r.x-D.x-D.width)<3)?'r':'')
    +(b.y<=a.y+DOCK_NEAR&&!o.some(r=>col(r)&&Math.abs(r.y+r.height-D.y)<3)?'t':'');
}
const dockNear=b=>!!dockEdges(b);
// R313（用户 2027-01-01）：玩家自己把窗口拖到边上，拖的时候先给预览，松手马上收起，不等 3.5 秒。
// 本来就贴着那条边、只是沿着边挪的不算；拖离开再拖回来算
let dockDrag=null;
function dockHint(on){if(!dockDrag||dockDrag.on===on)return;dockDrag.on=on;if(win&&!win.isDestroyed())win.webContents.send('overlay:dock-hint',on)}
function dockDragStart(){if(dockDrag||!win||!saved?.edgeDock||saved.strip||saved.clickThrough||win.isMaximized())return;dockDrag={from:dockEdges(win.getBounds()),on:false}}
function dockDragMove(){if(!dockDrag||!win||win.isDestroyed())return;const now=dockEdges(win.getBounds());dockDrag.from=[...dockDrag.from].filter(k=>now.includes(k)).join('');dockHint([...now].some(k=>!dockDrag.from.includes(k)))}
function dockDragEnd(){
  if(!dockDrag)return;dockDragMove();const go=dockDrag.on;dockHint(false);dockDrag=null;if(!go)return;
  setImmediate(()=>{
    if(!win||win.isDestroyed()||!saved.edgeDock||saved.strip)return;
    const a=currentWorkArea(),b=win.getBounds(); // 拖出屏幕的先拉回来，点 ▾ 恢复时才看得全
    win.setBounds({x:Math.max(a.x,Math.min(b.x,a.x+a.width-b.width)),y:Math.max(a.y,Math.min(b.y,a.y+a.height-Math.min(b.height,a.height))),width:b.width,height:b.height});
    win.webContents.executeJavaScript("document.getElementById('native-strip')?.click()").catch(()=>{});
  });
}
// 快捷键 / 识屏 / 托盘叫出来的，或刚点 ▾ 恢复的：等玩家来看，先别收
function dockHold(){dockHoldUntil=Date.now()+15000}
function dockTick(){
  if(!win||win.isDestroyed()||!saved||saved.clickThrough||!win.isVisible()||win.isMinimized()||win.isMaximized()||boundsDrag||dockAsking)return;
  const c=screen.getCursorScreenPoint(),b=win.getBounds(),now=Date.now();
  const inside=(c.x>=b.x&&c.x<b.x+b.width&&c.y>=b.y&&c.y<b.y+b.height)||!!skinFrame?.hot();
  if(inside!==dockInside){dockInside=inside;dockSince=now;}
  if(saved.strip||inside||now-dockSince<DOCK_OUT_MS||now<dockHoldUntil||!win.isEnabled()||!dockNear(b))return;
  // 正在打字、选下拉框、拉滑块，或正在看识屏推荐/问号事件/商店推荐/已持有扫描时，绝不乱缩起
  dockAsking=true;
  win.webContents.executeJavaScript(`(()=>{const rk=document.body?.dataset?.mdRefKind||'';if(['screenScan','giftScan','eventCoPilot','trialCoPilot','heldScan','floorFollow'].includes(rk))return true;const a=document.activeElement;return !!document.querySelector('input:active')||(document.hasFocus()&&!!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!/^(range|checkbox|radio|button)$/.test(a.type))})()`)
    .then(busy=>{dockAsking=false;if(!busy&&win&&!win.isDestroyed()&&saved.edgeDock&&!saved.strip&&!dockInside&&Date.now()>=dockHoldUntil)win.webContents.executeJavaScript(`document.getElementById('native-strip')?.click()`).catch(()=>{});},()=>{dockAsking=false;});
}
function setEdgeDock(v){
  saved.edgeDock=!!v;clearInterval(dockTimer);dockTimer=null;dockSince=Date.now();
  if(saved.edgeDock)dockTimer=setInterval(dockTick,100);
  persist();notify();return {...saved};
}
// R145：记住放大前的大小和位置，点“缩小”原样变回去
let beforeBig=null,lastSmall=null,stripFrom=null; // stripFrom：缩成一条之前的位置，点 ▾ 时放回去（R204：存盘，重开程序后也能放回去）
function setMode(m) {
  if(!['strip','compact','expanded'].includes(m))throw Error('Invalid mode');
  autoSize(null);
  const from=saved.strip?stripFrom:null,cur=win.getBounds();
  if(m==='strip'){if(!saved.strip)stripFrom={b:cur,at:null};}else{if(saved.strip){dockHold();dockInside=false;}stripFrom=null;}
  const was=m==='expanded'&&!saved.expanded&&!saved.strip&&!win.isMaximized()?{b:win.getBounds(),pin:userPinnedHeight,z:zf()}:null;
  const back=m==='compact'&&saved.expanded&&beforeBig?.z===zf()?beforeBig:null;
  if(was&&lastSmall&&['x','y','width','height'].every(k=>Math.abs(was.b[k]-lastSmall[k])<3))was.b=lastSmall; // 屏幕缩放的取整误差不累加
  if(back)lastSmall=back.b;
  if(m!=='expanded'||was)beforeBig=was;
  saved.strip=m==='strip';saved.expanded=m==='expanded';pinH(!!back?.pin);
  // R23：切回迷你条 / 一条框时恢复标准尺寸，拖拽过的大小不再带过来
  if(win.isMaximized())win.unmaximize();
  // R107f：切回迷你条时恢复玩家上次拖的大小（没拖过就用“小”档）
  if(!saved.expanded)[saved.width,saved.height]=smallSize();
  if(back){saved.width=back.b.width;saved.height=back.b.height;}
  const w=saved.expanded?Math.min(currentWorkArea().width,bigSize()[0]):saved.strip?560:saved.width;
  const mh=modeHeight();
  win.setMinimumSize(310, saved.strip?STRIP_H:220);
  autoResizing=true;lastAutoFitH=mh;lastAutoResizeAt=Date.now();clearTimeout(autoResizeTimer);
  let [x,y]=win.getPosition();
  if(saved.expanded){const a=currentWorkArea();x=Math.max(a.x,Math.min(x,a.x+a.width-w-4));y=Math.max(a.y,Math.min(y,a.y+a.height-mh));} // 放大后超出屏幕就往里挪
  else if(back?.at&&Math.abs(x-back.at[0])<6&&Math.abs(y-back.at[1])<6){x=back.b.x;y=back.b.y;} // 放大期间拖走过就留在新位置
  else if(saved.strip){const a=currentWorkArea();x=Math.max(a.x,Math.min(x,a.x+a.width-w));y=Math.max(a.y,Math.min(y,a.y+a.height-mh));} // 靠右边时一条不伸出屏幕
  else if(from?.at&&Math.abs(x-from.at[0])<6&&Math.abs(y-from.at[1])<6){const a=currentWorkArea(),r=from.b.x+from.b.width;x=r>=a.x+a.width-DOCK_NEAR?r-w:from.b.x;y=from.b.y;} // 一条没拖走过就回原位（靠右的继续靠右）
  win.setBounds({x,y,width:w,height:mh});
  if(was)beforeBig.at=[x,y];
  if(saved.strip&&stripFrom)stripFrom.at=[x,y];
  autoResizeTimer=setTimeout(()=>{autoResizing=false},420);
  applyZoom();persist();notify();return {...saved};
}
function setExpanded(v) {return setMode(v?'expanded':'compact')}
// R53：把窗口叫回来——最小化的先还原，看不见的再显示
function reveal(focus){if(!win||win.isDestroyed())return;dockHold();if(win.isMinimized())win.restore();if(!win.isVisible()){if(focus)win.show();else win.showInactive()}if(focus)win.focus();notify()}
function setVisibility() {if(win.isVisible()&&!win.isMinimized())win.hide();else reveal(false);}
// R53：保存的位置不在任何屏幕里（最小化时 Windows 会给 -32000，或拔掉了副屏）就放回主屏
function onScreen(x,y,w,h){return screen.getAllDisplays().some(d=>{const a=d.workArea;return x+w-80>a.x&&x+80<a.x+a.width&&y+20>a.y&&y+30<a.y+a.height})}
function createWindow(){
  saved=readSettings();
  {const f=saved.stripFrom;delete saved.stripFrom;if(saved.strip&&Array.isArray(f?.at)&&[...f.at,f.b?.x,f.b?.y,f.b?.width].every(Number.isFinite))stripFrom=f;}
  // R148（用户 2026-12-22）：默认小窗口“小”、大窗口“小”。旧版本升上来第一次打开也用新默认（先开小窗口）；玩家自己拖过的大小保留
  if(saved.sizeVer!==2){
    if(Number(saved.compactW)===Math.round(560*zf())&&Number(saved.compactH)===Math.round(320*zf()))saved.compactW=saved.compactH=null; // 旧版自动给的大小，不是玩家拖的
    if(!saved.compactW)saved.pinnedH=false;
    saved.expanded=false;if(!saved.strip)[saved.width,saved.height]=smallSize();
    saved.sizeVer=2;
  }
  userPinnedHeight=!!saved.pinnedH;
  const primary=screen.getPrimaryDisplay().workArea;
  const initW=Math.max(310,Math.min(primary.width,saved.strip?560:Number(saved.width)||560));
  const okPos=Number.isFinite(saved.x)&&Number.isFinite(saved.y)&&onScreen(saved.x,saved.y,initW,250);
  const display=okPos?currentWorkArea():primary;
  const width=Math.max(310,Math.min(display.width,saved.strip?560:Number(saved.width)||560));
  const height=Math.min(display.height,modeHeight());
  const xx=okPos?saved.x:display.x+display.width-width-20;
  const yy=okPos?saved.y:display.y+90;
  win=new BrowserWindow({
    width, height, minWidth:310, minHeight:saved.strip?STRIP_H:220, x:xx, y:yy, frame:false, transparent:true, show:false,
    icon:path.join(__dirname,'app.ico'),
    resizable:true, minimizable:true, skipTaskbar:false,
    alwaysOnTop:saved.alwaysOnTop, opacity:1,
    backgroundColor:'#00000000', autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'), contextIsolation:true, sandbox:true, nodeIntegration:false, webviewTag:false}
  });
  win.setMenuBarVisibility(false);
  skinFrame=require('./frame/frame.cjs')({BrowserWindow,ipcMain,screen,getWin:()=>win,getSaved:()=>saved,onDrag:m=>m==='start'?dockDragStart():dockDragEnd()});skinFrame.attach(win);
  if(saved.alwaysOnTop)win.setAlwaysOnTop(true,'screen-saver');
  // R53：游戏抢走焦点后重新置顶一次
  win.on('blur',()=>{setTimeout(()=>{if(win&&!win.isDestroyed()&&saved.alwaysOnTop)win.setAlwaysOnTop(true,'screen-saver')},60)});
  win.setOpacity(1);
  const logPath=path.join(app.getPath('userData'),'overlay-startup-errors.log');
  const logError=(where,error)=>{
    try {fs.appendFileSync(logPath,new Date().toISOString()+' ['+where+'] '+String(error).slice(0,2000)+'\n','utf8');}catch(_){}
    console.error(where,error);
  };
  const displayError=(message)=>{
    if(!win||win.isDestroyed())return;
    const safe=String(message).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const page='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><body style="background:#101b2b;color:#f5e7d4;font:14px Microsoft Yahei,system-ui;padding:20px"><h3>镜牢攻略界面加载失败</h3><p>已记录错误，不能继续使用空白窗口。</p><pre style="white-space:pre-wrap;color:#e9b5ab">'+safe+'</pre><p>请重新完整解压ZIP，并打开 resources/app 文件夹核对 overlay.html。</p><p>日志：overlay-startup-errors.log（位于程序用户数据目录）</p></body></html>';
    win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(page)).catch(e=>logError('fallback',e));
  };
  win.webContents.on('did-fail-load',(_ev,errorCode,errorDescription,validatedURL,isMainFrame)=>{
    logError('did-fail-load',errorCode+' '+errorDescription+' '+validatedURL);
    if(isMainFrame!==false && !validatedURL.startsWith('data:'))displayError(errorDescription);
  });
  win.webContents.on('render-process-gone',(_ev,details)=>logError('render-process-gone',JSON.stringify(details)));
  win.webContents.on('console-message',(_ev,level,message,_,sourceId)=>{
    if(level>=2)logError('renderer-console',message+' '+sourceId);
  });
  win.loadFile(path.join(__dirname,'web','overlay.html')).catch(error=>{
    logError('loadFile',error.stack||error.message||error);
    displayError(error.message||error);
  });
  win.webContents.on('did-finish-load',()=>{
    if(currentAutoScale===1)applyZoom();notify();
    win.webContents.executeJavaScript(`Boolean(document.querySelector('#app .toolbar') && document.querySelector('#team'))`)
      .then(loaded=>{if(!loaded && !win.webContents.getURL().startsWith('data:')){
        logError('renderer-dom','Main guide toolbar absent after document load');
        displayError('主攻略页面未正确载入（HTML 内容缺失）');
      }}).catch(error=>logError('renderer-check',error.message||error));
  });
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https:\/\//.test(url))shell.openExternal(url);return {action:'deny'};});
  win.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('file://')){event.preventDefault();if(/^https:\/\//.test(url))shell.openExternal(url)}});
  win.on('closed',()=>{win=null;app.quit();});
  let timer,videoFull=false,beforeFull=win.getBounds(); /* R239：视频全屏时窗口会临时铺满，不存这个大小和位置；退出后原样放回 */
  const coversScreen=()=>{const b=win.getBounds(),d=screen.getDisplayMatching(b).bounds;return b.width>=d.width&&b.height>=d.height};
  const keepBounds=()=>{if(!win||videoFull||win.isMinimized()||win.isMaximized())return;if(coversScreen())return;beforeFull=win.getBounds()};
  win.on('resize',keepBounds);win.on('move',keepBounds);
  win.on('will-move',dockDragStart);win.on('move',dockDragMove);win.on('moved',dockDragEnd); // R313：will-move 只有玩家手动拖才会来
  win.webContents.on('enter-html-full-screen',()=>{videoFull=true});
  win.webContents.on('leave-html-full-screen',()=>{setTimeout(()=>{if(win)win.setBounds(beforeFull)},120);setTimeout(()=>{videoFull=false},700)});
  win.on('resize',()=>{if(!win||!saved||autoResizing)return;clearTimeout(timer);timer=setTimeout(()=>{if(!win||videoFull||win.isMinimized()||win.isMaximized()||autoResizing)return;const [w,h]=win.getSize();saved.width=w;if(!saved.strip&&!saved.expanded){if((Date.now()-lastAutoResizeAt)<=700||Math.abs(h-lastAutoFitH)<=4)return;if(Math.abs(h-(Number(saved.height)||250))>6)pinH(true);saved.height=h;saved.compactW=w;saved.compactH=h;}persist();},350);});
  win.on('move',()=>{if(!win||!saved||videoFull||coversScreen()||win.isMinimized()||win.isMaximized())return;const [x,y]=win.getPosition();if(x<=-10000||y<=-10000)return;if(grown&&Math.abs(x-grown.now.x)<4&&Math.abs(y-grown.now.y)<4)return;if(autoResizing&&!grown)return;saved.x=x;saved.y=y;persist();}); /* R53：最小化时不存位置 */
  win.once('ready-to-show',()=>win.show());
}
function setupTray(){
  const ico=nativeImage.createFromPath(path.join(__dirname,'web','overlay-icon-192.png')).resize({width:16,height:16});
  tray=new Tray(ico);
  tray.setToolTip('镜牢指挥条 · Ctrl+Alt+F8 关闭/开启鼠标穿透');
  const getMenu=()=>Menu.buildFromTemplate([
    {label:'显示 / 隐藏悬浮栏 (Ctrl+Alt+F9)',click:setVisibility},
    {label:'鼠标穿透 (Ctrl+Alt+F8)',type:'checkbox',checked:!!saved.clickThrough,click:()=>setPass(!saved.clickThrough)},
    {label:'始终置顶',type:'checkbox',checked:!!saved.alwaysOnTop,click:()=>setTop(!saved.alwaysOnTop)},
    {label:'背景深浅 60%',click:()=>setAlpha(.6)},
    {label:'背景深浅 90%',click:()=>setAlpha(.9)},
    {label:'恢复迷你条 / 退出一条框',click:()=>{if(saved.strip)setMode('compact');reveal(true)}},
    {label:'恢复完整可点击模式',click:()=>{setPass(false);setVisualAlpha({bgOpacity:0.4});if(saved.strip)setMode('compact');reveal(true)}},
    {type:'separator'},
    {label:'退出',click:()=>{exitReady=true;app.quit()}}
  ]);
  tray.on('right-click',()=>tray.popUpContextMenu(getMenu()));
  tray.on('click',()=>{if(saved.clickThrough)setPass(false);reveal(true);}); /* R53：右键菜单每次现做，勾选状态不会过时 */
}
function register(){
  // Extra safety: click-through can't trap the user. Restore input without interacting with the window.
  const passOK=globalShortcut.register('Control+Alt+F8',()=>setPass(!saved.clickThrough));
  const visOK=globalShortcut.register('Control+Alt+F9',setVisibility);
  const scanOK=SCREEN_SCAN_ENABLED?globalShortcut.register('Control+Alt+Q',()=>{
    if(!win||win.isDestroyed())return;
    if(!win.isVisible()||win.isMinimized())reveal(false);
    dockHold();win.webContents.send('overlay:trigger-scan');
  }):true;
  // R115：识商店饰品单独一个快捷键（Ctrl+Alt+W 是微信的，避开）
  if(SCREEN_SCAN_ENABLED&&!globalShortcut.register('Control+Alt+E',()=>{
    if(!win||win.isDestroyed())return;
    if(!win.isVisible()||win.isMinimized())reveal(false);
    dockHold();win.webContents.send('overlay:trigger-gift-scan');
  })) console.warn('Ctrl+Alt+E already in use; toolbar button remains available');
  // R173：换层快捷键（Ctrl+Alt+方向键在部分显卡驱动里是旋转屏幕，避开）
  for(const [key,step] of [['1',-1],['2',1]])if(!globalShortcut.register('Control+Alt+'+key,()=>{
    if(!win||win.isDestroyed())return;
    if(!win.isVisible()||win.isMinimized())reveal(false);
    dockHold();win.webContents.send('overlay:floor-key',step);
  })) console.warn('Ctrl+Alt+'+key+' already in use; floor buttons remain available');
  if(!passOK) console.warn('Ctrl+Alt+F8 already in use; tray menu remains available');
  if(!visOK) console.warn('Ctrl+Alt+F9 already in use; tray menu remains available');
  if(SCREEN_SCAN_ENABLED&&!scanOK) console.warn('Ctrl+Alt+Q already in use; toolbar button remains available');
}
const onlyThisWindow=(event)=>{if(!win||event.sender!==win.webContents)throw Error('Unauthorized window');};
const gotLock=app.requestSingleInstanceLock(); /* R54：启动最开始就检查，第二份直接退出，把已有窗口叫回来 */
if(!gotLock)app.quit();
app.whenReady().then(()=>{
  if(!gotLock)return;
  protocol.handle('mirrorimg',req=>{
    const match=new URL(req.url).pathname.match(/^\/([a-f0-9]{24})$/);
    if(!match)return new Response('bad image',{status:400});
    const p=path.join(catalogIconDir(),match[1]+'.img');
    try{
      const b=fs.readFileSync(p);
      const mime=b[0]===0x89&&b[1]===0x50?'image/png':b.toString('ascii',0,4)==='RIFF'?'image/webp':b[0]===0xff&&b[1]===0xd8?'image/jpeg':'image/avif';
      return new Response(b,{headers:{'content-type':mime,'cache-control':'public,max-age=86400'}});
    }catch{return new Response('not found',{status:404})}
  });
  ipcMain.handle('catalog:load',event=>{onlyThisWindow(event);return readCatalog()});
  ipcMain.handle('catalog:sync',async event=>{onlyThisWindow(event);return syncCatalog()});
  ipcMain.handle('catalog:cache',async event=>{onlyThisWindow(event);return cacheCatalogIcons()});

  createWindow();setupTray();register();if(saved.edgeDock)setEdgeDock(true);
  ipcMain.handle('native:set-skin',(event,p)=>{onlyThisWindow(event);return setSkin(p)});
  ipcMain.on('native:skin-tint',(event,p)=>{onlyThisWindow(event);skinFrame?.setTint(p)});
  ipcMain.on('native:skin-pulse',(event,d)=>{onlyThisWindow(event);skinFrame?.pulse(Number(d))});
  ipcMain.handle('native:set-edge-dock',(event,v)=>{onlyThisWindow(event);return setEdgeDock(v)});
  ipcMain.on('native:features',event=>{onlyThisWindow(event);event.returnValue={screenScan:SCREEN_SCAN_ENABLED};});
  ipcMain.handle('native:get',event=>{onlyThisWindow(event);return winInfo()});
  ipcMain.handle('native:set-win-size',(event,which,key)=>{onlyThisWindow(event);return setWinSize(which,key)});
  ipcMain.handle('native:set-top',(event,v)=>{onlyThisWindow(event);return setTop(v)});
  ipcMain.handle('native:set-opacity',(event,v)=>{onlyThisWindow(event);return setAlpha(v)});
  ipcMain.handle('native:set-visual-alpha',(event,patch)=>{onlyThisWindow(event);return setVisualAlpha(patch)});
  ipcMain.handle('native:set-pass',(event,v)=>{onlyThisWindow(event);return setPass(v)});
  ipcMain.handle('native:set-expanded',(event,v)=>{onlyThisWindow(event);return setExpanded(v)});
  ipcMain.handle('native:set-mode',(event,m)=>{onlyThisWindow(event);return setMode(m)});
  ipcMain.handle('native:fit-height',(event,h,resetPin)=>{onlyThisWindow(event);return fitCompactHeight(h,!!resetPin)});
  ipcMain.handle('native:auto-size',(event,n)=>{onlyThisWindow(event);return autoSize(n&&typeof n==='object'?{w:clampNum(n.w,0,4000,0),h:clampNum(n.h,0,4000,0),fit:n.fit===true}:null)});
  ipcMain.handle('native:set-auto-scale',(event,s)=>{
    onlyThisWindow(event);
    if(!win||win.isDestroyed())return 1;
    if(!saved||saved.strip){ /* R140：放大模式也能自动缩放 */
      if(currentAutoScale!==1){currentAutoScale=1;win.webContents.setZoomFactor(1);}
      return 1;
    }
    const clamped=Math.round(Math.min(1,Math.max(0.85,Number(s)||1))*100)/100; // R107b：只有楼层页在封面缩到最小后还会请求缩小，最多到 85%
    if(Math.abs(clamped-currentAutoScale)>=0.005){
      currentAutoScale=clamped;
      win.webContents.setZoomFactor(clamped);
    }
    return currentAutoScale;
  });
  const VALID_EDGES=new Set(['n','s','e','w','ne','nw','se','sw']);
  ipcMain.on('native:bounds-start',(event,opts)=>{
    onlyThisWindow(event);
    const edge=opts&&typeof opts.edge==='string'?opts.edge:'';
    if(!opts||opts.mode!=='resize'||!VALID_EDGES.has(edge)||!win||win.isDestroyed()||win.isMinimized()||win.isMaximized()||saved?.clickThrough){
      event.returnValue=false;return;
    }
    boundsDrag={mode:'resize',edge,startCursor:screen.getCursorScreenPoint(),startBounds:win.getBounds(),strip:!!saved.strip};
    autoResizing=true;clearTimeout(autoResizeTimer);
    event.returnValue=true;
  });
  ipcMain.on('native:bounds-move',event=>{
    onlyThisWindow(event);
    if(!boundsDrag||!win||win.isDestroyed())return;
    const cur=screen.getCursorScreenPoint();
    const dx=cur.x-boundsDrag.startCursor.x;
    const dy=cur.y-boundsDrag.startCursor.y;
    const sb=boundsDrag.startBounds;
    const edge=boundsDrag.edge;
    const minW=310;
    const minH=boundsDrag.strip?STRIP_H:220;
    const maxH=boundsDrag.strip?STRIP_H:Math.max(minH,currentWorkArea().height);
    let nx=sb.x,ny=sb.y,nw=sb.width,nh=sb.height;
    if(edge.includes('e'))nw=Math.max(minW,sb.width+dx);
    if(edge.includes('w')){nw=Math.max(minW,sb.width-dx);nx=sb.x+(sb.width-nw);}
    if(!boundsDrag.strip){
      if(edge.includes('s'))nh=Math.max(minH,Math.min(maxH,sb.height+dy));
      if(edge.includes('n')){nh=Math.max(minH,Math.min(maxH,sb.height-dy));ny=sb.y+(sb.height-nh);}
    }
    win.setBounds({x:Math.round(nx),y:Math.round(ny),width:Math.round(nw),height:Math.round(nh)},false);
  });
  ipcMain.on('native:bounds-end',event=>{
    onlyThisWindow(event);
    if(!boundsDrag)return;
    const endB=(win&&!win.isDestroyed())?win.getBounds():null;
    const startB=boundsDrag.startBounds;
    const draggedEdge=boundsDrag.edge;
    boundsDrag=null;
    if(endB&&(Math.abs(endB.width-startB.width)>2||Math.abs(endB.height-startB.height)>2))grown=null; // 玩家自己拖过大小
    if(endB&&saved){
      saved.x=endB.x;saved.y=endB.y;saved.width=endB.width;
      if(!saved.strip&&!saved.expanded){
        if(draggedEdge==='e'||draggedEdge==='w'){
          pinH(false);
        }else if(Math.abs(endB.height-startB.height)>2){
          pinH(true);
        }
        saved.height=endB.height;saved.compactW=endB.width;saved.compactH=endB.height;
      }else if(saved.expanded){
        saved.expandedHeight=endB.height;saved.expandedWidth=endB.width;
      }
      persist();
    }
    if(endB&&win&&!win.isDestroyed()){
      win.webContents.send('overlay:window-resized',{width:endB.width,height:endB.height,edge:draggedEdge,pinned:userPinnedHeight,narrow:endB.width<Math.round(560*zf())-10});
    }
    autoResizeTimer=setTimeout(()=>{autoResizing=false;},120);
  });
  if(SCREEN_SCAN_ENABLED){
  // R247/R257：只允许主窗口读取 Limbus Company 游戏窗口画面（不读音频、不控鼠标；容错同名文件夹/辅助空窗口）
  session.defaultSession.setDisplayMediaRequestHandler(async(req,cb)=>{
    try{
      if(!win||win.isDestroyed()||req.frame!==win.webContents.mainFrame||req.audioRequested)return cb({});
      const windows=await desktopCapturer.getSources({types:['window'],thumbnailSize:{width:0,height:0}});
      const game=windows.filter(s=>/^limbus\s*company$/i.test(String(s.name||'').trim()));
      if(game.length===1)return cb({video:game[0]});
      if(game.length>1){
        // 电脑同时开了同名文件夹/空窗口时，取缩略图挑非空且最接近 16:9 的主游戏窗口
        const rich=await desktopCapturer.getSources({types:['window'],thumbnailSize:{width:160,height:90}});
        const cands=rich.filter(s=>/^limbus\s*company$/i.test(String(s.name||'').trim())&&!s.thumbnail.isEmpty())
          .map(s=>{const sz=s.thumbnail.getSize();const r=sz.height?sz.width/sz.height:0;return {s,score:(sz.width*sz.height)-(Math.abs(r-16/9)*5000)};})
          .sort((a,b)=>b.score-a.score);
        if(cands.length)return cb({video:cands[0].s});
      }
      cb({});
    }catch{cb({});}
  });
  heldScan?.bind({
    onResult:v=>{if(win&&!win.isDestroyed())win.webContents.send('held:result',v);},
    onFail:()=>{if(win&&!win.isDestroyed())win.webContents.send('held:failed');}
  });
  ipcMain.on('held:job',(event,task)=>{onlyThisWindow(event);if(task&&task.tile)heldScan?.submit(task);});
  ipcMain.on('held:reset',event=>{onlyThisWindow(event);heldScan?.reset();});
  // R250：轻量局部区域 OCR（供英文/自定义字体自动跟层标题 & 问号事件选项自动识别复用，不截全屏）
  ipcMain.handle('native:ocr-roi',async(event,b64,opts)=>{
    onlyThisWindow(event);
    if(typeof b64!=='string'||b64.length<32||b64.length>2400000)return {ok:false};
    const o=opts&&typeof opts==='object'?{invert:opts.invert==='orange'?'orange':'none',lang:(opts.lang==='zh'||opts.lang==='en')?opts.lang:'both'}:{};
    try{return await ocrScan.readRoi(Buffer.from(b64,'base64'),o);}catch{return {ok:false};}
  });
  // R261：单次截帧给「算当前苦难」等手动识屏功能使用（未开启自动识别也能一键截当前游戏画面）
  ipcMain.handle('native:grab-frame',async(event)=>{
    onlyThisWindow(event);
    const {img,tw,th}=await grabScreen();
    let target=img;
    try{
      const ws=await Promise.race([desktopCapturer.getSources({types:['window'],thumbnailSize:{width:tw,height:th}}),new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout')),1500))]);
      const g=ws.find(s=>/^limbus\s*company$/i.test(String(s.name||'').trim())&&!s.thumbnail.isEmpty());
      if(g){
        const gs=g.thumbnail.getSize();
        const scr=img?.getSize?.()||{width:tw,height:th};
        if(gs.width>=480&&gs.height>=270&&(gs.width<scr.width*0.95||gs.height<scr.height*0.95))target=g.thumbnail;
      }
    }catch{}
    if(!target||target.isEmpty?.())return {ok:false,error:'没有截到画面（游戏请用无边框或窗口模式）'};
    const sz=target.getSize();
    const jpg=target.toJPEG(90);
    return {ok:true,b64:jpg.toString('base64'),width:sz.width,height:sz.height};
  });
  // R288：自动识别开着时提前把读字和图标资料准备好，到苦难页不用再等启动；新启动的先空读一次，第一次才不慢
  ipcMain.handle('native:ocr-warm',async event=>{
    onlyThisWindow(event);
    try{
      const fresh=await ocrScan.warm();
      await new Promise(r=>setTimeout(r,2500)); // 正在认东西就让路，别抢时间
      if(ocrScan.busy())return;
      packBonus?.load?.();
      if(fresh){
        const w=240,h=80,px=Buffer.alloc(w*h*4,255);
        await ocrScan.readRoi(nativeImage.createFromBitmap(px,{width:w,height:h}).toPNG(),{lang:'both'});
      }
    }catch{}
  });
  ipcMain.handle('native:ocr-check',(event,fresh)=>{onlyThisWindow(event);return ocrScan.check(fresh===true)}); // R322
  ipcMain.handle('native:open-lang-settings',async event=>{onlyThisWindow(event);try{await shell.openExternal('ms-settings:regionlanguage');return true}catch{return false}});
  // R262：关底苦难 3~4 张卡中央饰品大图标官方视觉匹配（复用 packBonus 490 件特征库）
  ipcMain.handle('native:match-trial-icons',async(event,b64List)=>{
    onlyThisWindow(event);
    if(!packBonus?.matchTrialPatches||!Array.isArray(b64List)||!b64List.length||b64List.length>6)return [];
    try{
      const patches=b64List.map(b64=>{
        if(typeof b64!=='string'||b64.length<32||b64.length>400000)return null;
        const ni=nativeImage.createFromBuffer(Buffer.from(b64,'base64'));
        if(!ni||ni.isEmpty?.())return null;
        const sz=ni.getSize();
        return {bgra:ni.toBitmap(),width:sz.width,height:sz.height};
      });
      return await packBonus.matchTrialPatches(patches);
    }catch{return [];}
  });
  // R301：16:10、21:9 屏幕上游戏四周有黑边时，只留中间 16:9 的游戏画面（黑边不够黑就不裁）
  const cropBars=img=>{
    try{
      if(!img||img.isEmpty?.())return img;
      const {width:w,height:h}=img.getSize(),r=w/h;
      if(Math.abs(r-16/9)<.05)return img;
      const wide=r>16/9,cw=wide?Math.round(h*16/9):w,ch=wide?h:Math.round(w*9/16),x=Math.round((w-cw)/2),y=Math.round((h-ch)/2),px=img.toBitmap();
      if(px.length!==w*h*4)return img;
      let n=0,dark=0;
      const at=(a,b)=>{const k=(b*w+a)*4;n++;if(Math.max(px[k],px[k+1],px[k+2])<=14)dark++;};
      if(wide)for(let b=2;b<h;b+=7)for(let a=2;a<x-3;a+=7){at(a,b);at(w-1-a,b);}
      else for(let a=2;a<w;a+=7)for(let b=2;b<y-3;b+=7){at(a,b);at(a,h-1-b);}
      return n&&dark/n>=.93?img.crop({x,y,width:cw,height:ch}):img;
    }catch{return img;}
  };
  // R301：游戏调得太暗 / 发灰（HDR）时，读字前先还原亮度；正常画面原样返回
  const fixLight=img=>{
    try{
      if(!img||img.isEmpty?.())return img;
      const {width,height}=img.getSize(),px=img.toBitmap(),lo=new Uint32Array(256),hi=new Uint32Array(256);
      if(px.length!==width*height*4)return img;
      let n=0;
      for(let y=4;y<height;y+=9)for(let x=4;x<width;x+=9){const k=(y*width+x)*4,b=px[k],g=px[k+1],r=px[k+2];lo[(299*r+587*g+114*b)/1000|0]++;hi[Math.max(r,g,b)]++;n++;}
      let a=0,c=0;while(a<255&&(c+=lo[a])<n*.02)a++;
      let w=255;c=0;while(w>0&&(c+=hi[w])<n*.0017)w--;
      const lift=a>7?a:0,gain=w-lift<195&&w>=70?Math.min(2.2,240/Math.max(1,w-lift)):1;
      if(!lift&&gain===1)return img;
      const m=Uint8ClampedArray.from({length:256},(_,i)=>(i-lift)*gain);
      for(let k=0;k<px.length;k+=4){px[k]=m[px[k]];px[k+1]=m[px[k+1]];px[k+2]=m[px[k+2]];}
      return nativeImage.createFromBitmap(px,{width,height});
    }catch{return img;}
  };
  // 截一次屏（卡包识屏和饰品识屏共用）：先把本窗口变透明，截完恢复
  // R119：画面拿到了、开始认 → 页面显示进度条
  const scanBusy=()=>{if(win&&!win.isDestroyed())win.webContents.send('overlay:scan-busy');};
  const grabScreen=async()=>{
    dockHold(); /* R118：贴边时等玩家来看结果，先别收起 */
    const bounds=win&&!win.isDestroyed()?win.getBounds():null;
    const disp=bounds?screen.getDisplayMatching(bounds):screen.getPrimaryDisplay();
    const scale=Number(disp.scaleFactor)||1;
    const tw=Math.max(1280,Math.round(disp.bounds.width*scale));
    const th=Math.max(720,Math.round(disp.bounds.height*scale));
    const wasVis=win&&!win.isDestroyed()&&win.isVisible();
    const prevOp=saved.opacity;
    if(wasVis){win.setOpacity(0);skinFrame?.setOpacity(0);await new Promise(r=>setTimeout(r,50));}
    let img=null;
    try{
      const sources=await Promise.race([
        desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:tw,height:th}}),
        new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout')),2500))
      ]);
      img=(sources.find(s=>String(s.display_id)===String(disp.id))||sources[0])?.thumbnail||null;
      if(img?.isEmpty?.())img=null;
    }catch{}
    if(wasVis&&win&&!win.isDestroyed()){win.setOpacity(prevOp);skinFrame?.setOpacity(1);}
    scanBusy();
    return {img:fixLight(cropBars(img)),disp,tw,th};
  };
  // R115：识商店饰品
  ipcMain.handle('native:scan-gifts',async(event,opts)=>{
    onlyThisWindow(event);
    // R311：自动识别手上已有的一帧，直接认，不藏窗口、不再截屏
    if(opts?.png instanceof Uint8Array){const im=nativeImage.createFromBuffer(Buffer.from(opts.png));return im.isEmpty()?{ok:false}:giftScan.scan(fixLight(im),ocrScan,nativeImage);}
    const f=opts&&typeof opts.file==='string'?opts.file:'';
    if(f&&process.env.MD_OVERLAY_PROFILE&&fs.existsSync(f)){scanBusy();return giftScan.scan(fixLight(cropBars(nativeImage.createFromPath(f))),ocrScan,nativeImage);}
    ocrScan.warm();
    const {img,tw,th}=await grabScreen();
    const r=img?await giftScan.scan(img,ocrScan,nativeImage):null;
    if(r?.shop)return r;
    // 游戏开成小窗口时，整个屏幕里对不上位置：单独看游戏窗口
    try{
      const ws=await Promise.race([desktopCapturer.getSources({types:['window'],thumbnailSize:{width:tw,height:th}}),new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout')),2500))]);
      const g=ws.find(s=>/^limbus\s*company$/i.test(String(s.name).trim())&&!s.thumbnail.isEmpty());
      if(g){const q=await giftScan.scan(fixLight(cropBars(g.thumbnail)),ocrScan,nativeImage);if(q.shop)return q;}
    }catch{}
    return r||{ok:false,error:'没有截到画面（游戏请用无边框或窗口模式）'};
  });
  ipcMain.handle('native:scan-gifts-pick-file',async(event)=>{
    onlyThisWindow(event);
    const res=await dialog.showOpenDialog(win&&!win.isDestroyed()?win:undefined,{
      title:'选择商店截图',filters:[{name:'图片文件',extensions:['png','jpg','jpeg']}],properties:['openFile']
    });
    if(res.canceled||!res.filePaths?.length)return {ok:false,cancelled:true};
    scanBusy();
    const img=nativeImage.createFromPath(res.filePaths[0]);
    return img.isEmpty()?{ok:false,error:'这张图片打不开'}:giftScan.scan(fixLight(cropBars(img)),ocrScan,nativeImage);
  });
  const attachPackBonus=(res,nativeImg)=>{
    if(!res?.ok||!packBonus||!nativeImg||nativeImg.isEmpty?.())return res;
    if(!(res.visualSlots?.length>=1)&&!(res.lines||[]).some(l=>/主题卡包|THEME\s*PACK|CLEAR\s*BONUS/i.test(String(l?.text||''))))return res;
    try{
      const sz=nativeImg.getSize();
      const bonus=packBonus.scanClearBonus(nativeImg.toBitmap(),sz.width,sz.height,res.visualSlots);
      if(Array.isArray(bonus)&&bonus.some(s=>s.gifts?.length))res.bonusBySlot=bonus;
    }catch{}
    return res;
  };
  ipcMain.handle('native:scan-screen',async(event,opts)=>{
    onlyThisWindow(event);
    const f=opts&&typeof opts.file==='string'?opts.file:'';
    if(f&&process.env.MD_OVERLAY_PROFILE&&fs.existsSync(f)){scanBusy();const im=nativeImage.createFromPath(f),fx=fixLight(cropBars(im));const r=fx===im?await ocrScan.scanFile(f):await ocrScan.scanPngBuffer(fx.toPNG());return attachPackBonus(r,fx);}
    const {img,disp,tw,th}=await grabScreen();
    // 窗口模式兼容：若 Limbus Company 窗口尺寸明显小于整屏（非全屏/非无边框铺满），优先直接抓游戏窗口防错位
    try{
      const ws=await Promise.race([desktopCapturer.getSources({types:['window'],thumbnailSize:{width:tw,height:th}}),new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout')),1500))]);
      const g=ws.find(s=>/^limbus\s*company$/i.test(String(s.name||'').trim())&&!s.thumbnail.isEmpty());
      if(g){
        const gs=g.thumbnail.getSize();
        const scr=img?.getSize?.()||{width:tw,height:th};
        if(gs.width>=480&&gs.height>=270&&(gs.width<scr.width*0.95||gs.height<scr.height*0.95)){
          const fx=fixLight(cropBars(g.thumbnail)),wPng=fx.toPNG();
          if(wPng&&wPng.length>=100){const r=await ocrScan.scanPngBuffer(wPng);return attachPackBonus(r,fx);}
        }
      }
    }catch{}
    const phys=typeof screen.dipToScreenRect==='function'?screen.dipToScreenRect(win&&!win.isDestroyed()?win:null,disp.bounds):disp.bounds;
    let png=null;
    try{const buf=img?.toPNG?.();if(buf&&buf.length>=100)png=buf;}catch{}
    if(png){const r=await ocrScan.scanPngBuffer(png);return attachPackBonus(r,img);}
    try{
      const r=await ocrScan.scanScreen(phys);
      if(r&&r.ok)return r;
    }catch{}
    return {ok:false,error:'未能抓取屏幕画面（请确认游戏为无边框窗口且未锁屏；也可点右上角「选截图测试」用本地图片试用）'};
  });
  ipcMain.handle('native:scan-pick-file',async(event)=>{
    onlyThisWindow(event);
    const res=await dialog.showOpenDialog(win&&!win.isDestroyed()?win:undefined,{
      title:'选择游戏截图测试一键识屏',
      filters:[{name:'图片文件',extensions:['png','jpg','jpeg','bmp','webp']}],
      properties:['openFile']
    });
    if(res.canceled||!res.filePaths?.length)return {ok:false,cancelled:true};
    scanBusy();const im=nativeImage.createFromPath(res.filePaths[0]),fx=fixLight(cropBars(im));const r=fx===im||fx.isEmpty()?await ocrScan.scanFile(res.filePaths[0]):await ocrScan.scanPngBuffer(fx.toPNG());return attachPackBonus(r,fx);
  });
  }
  ipcMain.handle('native:set-zoom',(event,z)=>{onlyThisWindow(event);return setZoom(z)});
  ipcMain.handle('native:hide',event=>{onlyThisWindow(event);if(saved.strip)win.hide();else win.minimize();return true}); /* R53：「–」＝最小化到任务栏（用户要求）；Ctrl+Alt+F9 仍是藏进托盘 */
  // 反馈截图：存到桌面，打开所在文件夹
  ipcMain.handle('native:shot',async event=>{onlyThisWindow(event);const img=await win.webContents.capturePage();const d=new Date(),p=n=>String(n).padStart(2,'0');const f=path.join(app.getPath('desktop'),`镜牢指挥条反馈截图_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png`);fs.writeFileSync(f,img.toPNG());shell.showItemInFolder(f);return path.basename(f)});
  ipcMain.handle('native:exit',event=>{onlyThisWindow(event);app.quit();return true});
  // R38：一键更新 + Mirror 酱可选加速通道
  ipcMain.handle('upd:get-config',event=>{onlyThisWindow(event);return updGetConfig()});
  ipcMain.handle('upd:set-config',async(event,patch)=>{onlyThisWindow(event);return updSetConfig(patch)});
  ipcMain.handle('upd:check',async(event,opts)=>{onlyThisWindow(event);return updCheckRouter(opts)});
  ipcMain.handle('upd:apply',async(event,opts)=>{onlyThisWindow(event);try{return {ok:true,...await updApplyRouter(p=>{if(win&&!win.isDestroyed())win.webContents.send('upd:progress',p)},opts)}}catch(e){return {ok:false,error:updCleanError(e)}}});
  ipcMain.handle('upd:restart',event=>{onlyThisWindow(event);try{tray?.destroy();tray=null}catch{}if(pendingExternalUpdate&&pendingExternalUpdate.scriptFile){const {spawn}=require('child_process');spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',pendingExternalUpdate.scriptFile],{detached:true,stdio:'ignore',windowsHide:true}).unref();pendingExternalUpdate=null;app.exit(0);return true}app.relaunch();app.exit(0);return true});
});

// ===== R38：一键更新——只下载 resources/app 里变了的文件（逐个核对 SHA256），全部下好再替换，然后重启 =====
// 检查地址固定：网页版服务器 + jsDelivr 镜像（国内比 GitHub 好连）；Electron 运行环境变了就提示下载完整包
const UPD_REPO='MouranKK/Mirror-Dungeon-Overlay';
const UPD_TEST=process.env.MD_UPDATE_BASE||''; // 只给开发测试用：指向本地服务器
// R78：一键更新提速——CNB（国内）排第一；更新清单几个地址同时问，谁先回用谁；文件 6 个一起下，超时缩短，记住最快的地址下次先用
const UPD_CNB='https://cnb.cool/MouranKK/Mirror-Dungeon-Overlay/-/git/raw/';
const UPD_MANIFEST=UPD_TEST?[UPD_TEST+'desktop/manifest.json']:[UPD_CNB+'gh-pages/desktop/manifest.json','https://mourankk.github.io/Mirror-Dungeon-Overlay/desktop/manifest.json',`https://cdn.jsdelivr.net/gh/${UPD_REPO}@gh-pages/desktop/manifest.json`,`https://fastly.jsdelivr.net/gh/${UPD_REPO}@gh-pages/desktop/manifest.json`];
const UPD_BASE=v=>UPD_TEST?[UPD_TEST]:[`${UPD_CNB}desktop-${v}/`,`https://cdn.jsdelivr.net/gh/${UPD_REPO}@desktop-${v}/`,`https://fastly.jsdelivr.net/gh/${UPD_REPO}@desktop-${v}/`,'https://mourankk.github.io/Mirror-Dungeon-Overlay/',`https://raw.githubusercontent.com/${UPD_REPO}/desktop-${v}/`];
const UPD_PREF=()=>path.join(app.getPath('userData'),'update-source.json'); // 上次最快的下载地址（只记是第几个来源的网址前缀）
const updPrefGet=()=>{try{return String(JSON.parse(fs.readFileSync(UPD_PREF(),'utf8')).host||'')}catch{return ''}};
const updPrefSet=u=>{try{fs.writeFileSync(UPD_PREF(),JSON.stringify({host:new URL(u).host}))}catch{}};
const updNewer=(a,b)=>updaterMirror.compareVersions(a,b)>0;
async function updGet(url,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await net.fetch(url,{signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);return Buffer.from(await r.arrayBuffer())}finally{clearTimeout(t)}}
let updManifest=null;
let lastMirrorCheck=null;
let pendingExternalUpdate=null;
const updCurVer=()=>JSON.parse(fs.readFileSync(path.join(app.getAppPath(),'package.json'),'utf8')).publicVersion;
function updCleanError(e){
  const cfg=updaterMirror.readConfig(app.getPath('userData'),safeStorage);
  return updaterMirror.redactSecret(String(e&&e.message?e.message:e),[cfg.cdk]);
}
function updGetConfig(){
  const cfg=updaterMirror.readConfig(app.getPath('userData'),safeStorage);
  return {ok:true,...updaterMirror.publicConfigView(cfg)};
}
async function updSetConfig(patch){
  const p=patch&&typeof patch==='object'?patch:{};
  const ud=app.getPath('userData');
  const prev=updaterMirror.readConfig(ud,safeStorage);
  // 若本次传入新 CDK，先向 Mirror 酱校验有效性，避免覆盖可用 CDK
  if(p.cdk!==undefined&&!p.clearCdk){
    const rawCdk=String(p.cdk||'').trim();
    if(!rawCdk)return {ok:false,cdkError:true,error:'请输入 CDK 后再保存。',config:updaterMirror.publicConfigView(prev)};
    if(!p.skipVerify){
      const checkRes=await updaterMirror.checkMirror({currentVersion:updCurVer(),cdk:rawCdk});
      if(!checkRes.ok&&checkRes.cdkError){
        return {ok:false,cdkError:true,errorCode:checkRes.errorCode,error:checkRes.error,config:updaterMirror.publicConfigView(prev)};
      }
      const saved=updaterMirror.writeConfig(ud,{
        channel:p.channel||'mirror',
        cdk:rawCdk,
        cdkExpiredTime:checkRes.ok?(checkRes.cdkExpiredTime||0):0,
        cdkValidatedAt:checkRes.ok?Date.now():0
      },safeStorage);
      if(checkRes.ok)lastMirrorCheck=checkRes;
      return {
        ok:true,
        verified:Boolean(checkRes.ok),
        warn:checkRes.ok?'':checkRes.error,
        config:updaterMirror.publicConfigView(saved)
      };
    }
  }
  const saved=updaterMirror.writeConfig(ud,p,safeStorage);
  if(p.clearCdk)lastMirrorCheck=null;
  return {ok:true,config:updaterMirror.publicConfigView(saved)};
}
async function updCheckGithub(){
  const cur=updCurVer();updManifest=null;
  const urls=UPD_TEST?[UPD_TEST+'desktop/manifest.json']:[`https://mourankk.github.io/Mirror-Dungeon-Overlay/desktop/manifest.json`,`https://raw.githubusercontent.com/${UPD_REPO}/gh-pages/desktop/manifest.json`];
  const tries=urls.map(u=>updGet(u+'?t='+Date.now(),10000).then(b=>{const m=JSON.parse(b.toString('utf8'));if(!(m&&m.version&&m.files&&typeof m.files==='object'))throw Error('bad');return m}));
  try{
    updManifest=await Promise.any(tries);
    const more=await Promise.race([Promise.allSettled(tries),new Promise(r=>setTimeout(()=>r(null),1500))]);
    for(const s of more||[])if(s.status==='fulfilled'&&updNewer(s.value.version,updManifest.version))updManifest=s.value;
  }catch{updManifest=null}
  if(!updManifest)return {ok:false,channel:'github',retryCnb:true,current:cur,error:'连不上 GitHub 更新源，可改用 CNB 免费更新。'};
  return {ok:true,channel:'github',current:cur,latest:updManifest.version,hasUpdate:updNewer(updManifest.version,cur),fullNeeded:updManifest.electron!==process.versions.electron,notes:Array.isArray(updManifest.notes)?updManifest.notes.slice(0,20):[]};
}
async function updApplyGithub(send){
  if(!updManifest)throw Error('请先检查更新');
  const v=updManifest.version;
  const bases=UPD_TEST?[UPD_TEST]:[`https://raw.githubusercontent.com/${UPD_REPO}/desktop-${v}/`,'https://mourankk.github.io/Mirror-Dungeon-Overlay/',`https://cdn.jsdelivr.net/gh/${UPD_REPO}@desktop-${v}/`];
  const res=await updApply(send,bases);
  return {...res,channel:'github'};
}
async function updCheckRouter(opts){
  const ud=app.getPath('userData');
  const cfg=updaterMirror.readConfig(ud,safeStorage);
  const channel=(opts&&updaterMirror.VALID_CHANNELS.has(opts.channel))?opts.channel:cfg.channel;
  if(channel==='mirror'){
    const res=await updaterMirror.checkMirror({currentVersion:updCurVer(),cdk:cfg.cdk});
    if(res.ok){
      lastMirrorCheck=res;
      if(cfg.cdk&&res.cdkExpiredTime)updaterMirror.writeConfig(ud,{cdkExpiredTime:res.cdkExpiredTime,cdkValidatedAt:Date.now()},safeStorage);
    }
    return {...res,hasCdk:Boolean(cfg.cdk),cdkMasked:updaterMirror.maskCdk(cfg.cdk)};
  }
  if(channel==='github')return updCheckGithub();
  const r=await updCheck();
  return {...r,channel:'cnb'};
}
async function updApplyMirror(send){
  const ud=app.getPath('userData');
  const cfg=updaterMirror.readConfig(ud,safeStorage);
  if(!cfg.cdk)throw Error('请先在设置中填写有效 CDK，或改用 CNB 免费更新。');
  let info=lastMirrorCheck;
  if(!info||!info.ok||!info.hasDownloadUrl){
    info=await updaterMirror.checkMirror({currentVersion:updCurVer(),cdk:cfg.cdk});
  }
  if(!info.ok)throw Error(info.error||'Mirror 酱获取更新失败');
  if(!info.hasUpdate)throw Error('当前已经是最新版本');
  if(!info.downloadUrl)throw Error('未能获取下载直链，请检查 CDK 状态或改用 CNB 免费更新。');
  const os=require('os');
  const workDir=path.join(os.tmpdir(),'mdo-mc-'+Date.now());
  const zipPath=path.join(workDir,'update.zip');
  const extractDir=path.join(workDir,'extracted');
  const backupDir=path.join(workDir,'rollback');
  fs.mkdirSync(workDir,{recursive:true});
  pendingExternalUpdate=null;
  send({i:0,n:1,got:0,total:info.filesize||0,stage:'downloading'});
  const dl=await updaterMirror.downloadAndVerify({
    url:info.downloadUrl,
    destPath:zipPath,
    expectedSha256:info.sha256,
    secrets:[cfg.cdk],
    onProgress:p=>send({i:1,n:1,got:p.got,total:p.total||info.filesize||0,stage:'downloading'})
  });
  send({i:1,n:1,got:dl.bytes,total:dl.bytes,stage:'extracting'});
  updaterZip.extractZipSafe(zipPath,extractDir);
  const plan=updaterZip.prepareInstallPlan(extractDir,{
    execDir:path.dirname(process.execPath),
    appDir:app.getAppPath(),
    allowDirectRuntimeWrite:!app.isPackaged
  });
  if(plan.needsExternalHelper){
    const helper=updaterZip.writeExternalUpdateHelper({
      workDir,
      plan,
      pid:process.pid,
      relaunchExe:process.execPath
    });
    pendingExternalUpdate={scriptFile:helper.scriptFile,workDir};
    return {channel:'mirror',mode:'external',needsExternalHelper:true,count:plan.copies.length+plan.deletes.length,bytes:dl.bytes};
  }
  const applied=updaterZip.applyPlanInPlace(plan,backupDir);
  try{fs.rmSync(workDir,{recursive:true,force:true})}catch{}
  return {channel:'mirror',mode:'in_place',needsExternalHelper:false,count:applied.copied+applied.deleted,bytes:dl.bytes};
}
async function updApplyRouter(send,opts){
  const cfg=updaterMirror.readConfig(app.getPath('userData'),safeStorage);
  const channel=(opts&&updaterMirror.VALID_CHANNELS.has(opts.channel))?opts.channel:cfg.channel;
  pendingExternalUpdate=null;
  if(channel==='mirror')return updApplyMirror(send);
  if(channel==='github')return updApplyGithub(send);
  const res=await updApply(send);
  return {...res,channel:'cnb'};
}
async function updCheck(){
  const cur=JSON.parse(fs.readFileSync(path.join(app.getAppPath(),'package.json'),'utf8')).publicVersion;updManifest=null;
  // 几个地址同时问，第一个拿到有效清单的就用；版本号不同时取最新的那份（CDN 可能还是旧缓存）
  const tries=UPD_MANIFEST.map(u=>updGet(u+'?t='+Date.now(),8000).then(b=>{const m=JSON.parse(b.toString('utf8'));if(!(m&&m.version&&m.files&&typeof m.files==='object'))throw Error('bad');return m}));
  // 先到的可能是旧缓存：再等其余地址最多 1.5 秒，在已经回来的那几份里取版本最新的（有一个地址很慢也不影响比较）
  const got=[];for(const t of tries)t.then(m=>got.push(m),()=>{});
  try{await Promise.any(tries);
    await Promise.race([Promise.allSettled(tries),new Promise(r=>setTimeout(r,1500))]);
    updManifest=got.reduce((a,m)=>a&&!updNewer(m.version,a.version)?a:m,null);
  }catch{updManifest=null}
  if(!updManifest)return {ok:false,current:cur};
  return {ok:true,current:cur,latest:updManifest.version,hasUpdate:updNewer(updManifest.version,cur),fullNeeded:updManifest.electron!==process.versions.electron,notes:Array.isArray(updManifest.notes)?updManifest.notes.slice(0,20):[]};
}
async function updApply(send,customBases){
  const m=updManifest;if(!m)throw Error('还没有检查更新');if(m.electron!==process.versions.electron)throw Error('这次要下载完整包');
  const dir=app.getAppPath(),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),need=[];
  for(const [p,v] of Object.entries(m.files)){
    if(!Array.isArray(v)||!/^[0-9a-f]{64}$/.test(v[0])||/(^|[\\/])\.\.([\\/]|$)/.test(p)||path.isAbsolute(p))continue;
    const f=path.resolve(dir,p);if(!f.startsWith(path.resolve(dir)+path.sep))continue;
    let h='';try{h=sha(fs.readFileSync(f))}catch{}if(h!==v[0])need.push([p,f,v[0],Number(v[1])||0]);
  }
  const total=need.reduce((a,x)=>a+x[3],0),staged=[];let got=0,done=0;
  // 上次最快的地址排最前；某个地址这次连续失败 3 次就挪到最后
  const pref=updPrefGet(),bases=(customBases&&customBases.length?[...customBases]:UPD_BASE(m.version)).sort((a,b)=>(new URL(b).host===pref)-(new URL(a).host===pref)),fails=new Map();let firstWin='';
  const order=()=>[...bases].sort((a,b)=>((fails.get(a)||0)>=3)-((fails.get(b)||0)>=3));
  const one=async([p,f,h,size])=>{
    const rel=(p.startsWith('web/')?p.slice(4):'desktop/'+p).split('/').map(encodeURIComponent).join('/');let buf=null;
    const ms=Math.max(15000,Math.round(size/20)); // 至少 15 秒；大文件按约 20KB/s 给够时间
    for(const b of order()){try{const x=await updGet(b+rel,ms);if(sha(x)===h){buf=x;if(!firstWin)firstWin=b;fails.set(b,0);break}fails.set(b,(fails.get(b)||0)+1)}catch{fails.set(b,(fails.get(b)||0)+1)}}
    if(!buf)throw Error('下载失败：'+p);
    fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f+'.mdnew',buf);staged.push(f);got+=buf.length;done++;send({i:done,n:need.length,got,total});
  };
  try{
    const queue=[...need];let err=null;
    await Promise.all(Array.from({length:Math.min(6,queue.length)},async()=>{while(queue.length&&!err){const x=queue.shift();try{await one(x)}catch(e){err=err||e}}}));
    if(err)throw err;
  }catch(e){for(const f of staged)fs.rmSync(f+'.mdnew',{force:true});throw e}
  if(firstWin)updPrefSet(firstWin);
  // 先备份将被替换的文件再落盘；任一文件失败立即按逆序回滚并清理临时文件
  const applied=[];
  try{
    for(const f of staged){
      const bak=f+'.mdbak';
      let existed=false;
      if(fs.existsSync(f)){
        existed=true;
        fs.rmSync(bak,{force:true});
        fs.renameSync(f,bak);
      }
      applied.push({target:f,bak,existed});
      fs.renameSync(f+'.mdnew',f);
    }
    for(const r of applied)if(r.existed)fs.rmSync(r.bak,{force:true});
  }catch(err){
    for(let i=applied.length-1;i>=0;i--){
      const r=applied[i];
      try{
        if(fs.existsSync(r.target))fs.rmSync(r.target,{force:true});
        if(r.existed&&fs.existsSync(r.bak))fs.renameSync(r.bak,r.target);
      }catch{}
    }
    for(const f of staged){
      try{fs.rmSync(f+'.mdnew',{force:true});}catch{}
      try{fs.rmSync(f+'.mdbak',{force:true});}catch{}
    }
    throw err;
  }
  return {count:need.length,bytes:got};
}
app.on('second-instance',()=>{if(win){setPass(false);reveal(true);}});
app.on('will-quit',()=>{globalShortcut.unregisterAll();if(ocrScan)ocrScan.dispose();if(giftScan)giftScan.dispose();if(heldScan)heldScan.dispose();});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
