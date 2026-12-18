'use strict';
const { app, BrowserWindow, ipcMain, globalShortcut, Menu, Tray, nativeImage, shell, screen, protocol, net, safeStorage, desktopCapturer, dialog } = require('electron');
const updaterZip = require('./updater-zip.cjs');
const updaterMirror = require('./updater-mirror.cjs');
const fs = require('node:fs');
const path = require('node:path');
const SCREEN_SCAN_ENABLED = Boolean(JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).screenScanEnabled);
const ocrScan = SCREEN_SCAN_ENABLED ? require('./ocr-scan.cjs') : null;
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
const defaults = { alwaysOnTop: true, opacity: 1, bgOpacity: 0.92, cardOpacity: 0.94, textOpacity: 1, clickThrough: false, expanded: false, strip: false, width: 560, height: 250, expandedHeight: null, compactLayoutVersion:15, x: null, y: null };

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
    const migratedBg=a.bgOpacity===undefined?clampNum(a.opacity,0,1,0.92):clampNum(a.bgOpacity,0,1,0.92);
    const migratedCard=a.bgOpacity===undefined?clampNum(Math.min(1,migratedBg+0.04),0.15,1,0.94):clampNum(a.cardOpacity,0.15,1,0.94);
    const migratedText=clampNum(a.textOpacity,0.35,1,1);
    return {...defaults,...a,...(a.compactLayoutVersion===15?{}:{width:560,height:250,expanded:false}),compactLayoutVersion:15,opacity:1,bgOpacity:migratedBg,cardOpacity:migratedCard,textOpacity:migratedText,clickThrough:false};
  } catch {return {...defaults};}
}
function persist() {
  if (!saved) return;
  try {fs.mkdirSync(path.dirname(settingsFile()), {recursive:true}); fs.writeFileSync(settingsFile(),JSON.stringify({...saved,clickThrough:false},null,2),'utf8');}catch(e){console.warn('Setting save failed:',e.message);}
}
function notify() {if (win && !win.isDestroyed()) win.webContents.send('overlay:window-state', {...saved});}
function setTop(v) {
  saved.alwaysOnTop=!!v;
  win.setAlwaysOnTop(saved.alwaysOnTop, 'screen-saver'); /* R53：置顶层级统一用最高一档（2.5K / 全屏游戏时不被盖住） */
  persist();notify();return {...saved};
}
function setAlpha(v) {
  const n=Number(v);if(!Number.isFinite(n))throw Error('Invalid opacity');
  saved.bgOpacity=clampNum(n,0,1,0.92);
  saved.cardOpacity=clampNum(Math.max(n,0.45),0.15,1,0.94);
  saved.textOpacity=1;
  saved.opacity=1;
  if(win&&!win.isDestroyed())win.setOpacity(1);
  persist();notify();return {...saved};
}
function setVisualAlpha(patch) {
  const p=patch&&typeof patch==='object'?patch:{};
  if(p.bgOpacity!==undefined)saved.bgOpacity=clampNum(p.bgOpacity,0,1,saved.bgOpacity??0.92);
  if(p.cardOpacity!==undefined)saved.cardOpacity=clampNum(p.cardOpacity,0.15,1,saved.cardOpacity??0.94);
  if(p.textOpacity!==undefined)saved.textOpacity=clampNum(p.textOpacity,0.35,1,saved.textOpacity??1);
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
function modeHeight(){const d=currentWorkArea().height;return saved.strip?STRIP_H:Math.min(d,saved.expanded?Math.max(300,Number(saved.expandedHeight)||Math.round(600*zf())):Math.max(220,Number(saved.height)||250))}
function setZoom(z){z=Number(z);if(![1,1.2,1.4].includes(z))throw Error('Invalid zoom');if(z===zf()&&saved.zoom!==undefined)return {...saved};saved.zoom=z;pinH(false);saved.expandedHeight=null;
  if(!saved.strip&&win){if(win.isMaximized())win.unmaximize();const dw=currentWorkArea().width;
    if(!saved.expanded){saved.width=Math.round(560*z);saved.height=Math.round(320*z);saved.compactW=saved.width;saved.compactH=saved.height;} /* R107f：改字号时给一个合适的默认大小，之后玩家可再拖 */
    const mh=modeHeight();
    autoResizing=true;lastAutoFitH=mh;lastAutoResizeAt=Date.now();clearTimeout(autoResizeTimer);
    win.setSize(Math.min(dw,saved.expanded?Math.max(Math.round(560*z),win.getSize()[0]):saved.width),mh,true);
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
function setMode(m) {
  if(!['strip','compact','expanded'].includes(m))throw Error('Invalid mode');
  saved.strip=m==='strip';saved.expanded=m==='expanded';pinH(false);
  // R23：切回迷你条 / 一条框时恢复标准尺寸，拖拽过的大小不再带过来
  if(win.isMaximized())win.unmaximize();
  // R107f：切回迷你条时恢复玩家上次拖的大小（没拖过就用 560×320 × 字号倍数）
  if(!saved.expanded){saved.width=Number(saved.compactW)||Math.round(560*zf());saved.height=Number(saved.compactH)||Math.round(320*zf());}
  const w=saved.expanded?Math.max(Math.round(560*zf()),win.getSize()[0]):saved.strip?560:saved.width;
  const mh=modeHeight();
  win.setMinimumSize(310, saved.strip?STRIP_H:220);
  autoResizing=true;lastAutoFitH=mh;lastAutoResizeAt=Date.now();clearTimeout(autoResizeTimer);
  win.setSize(w, mh, true);
  autoResizeTimer=setTimeout(()=>{autoResizing=false},420);
  applyZoom();persist();notify();return {...saved};
}
function setExpanded(v) {return setMode(v?'expanded':'compact')}
// R53：把窗口叫回来——最小化的先还原，看不见的再显示
function reveal(focus){if(!win||win.isDestroyed())return;if(win.isMinimized())win.restore();if(!win.isVisible()){if(focus)win.show();else win.showInactive()}if(focus)win.focus();notify()}
function setVisibility() {if(win.isVisible()&&!win.isMinimized())win.hide();else reveal(false);}
// R53：保存的位置不在任何屏幕里（最小化时 Windows 会给 -32000，或拔掉了副屏）就放回主屏
function onScreen(x,y,w,h){return screen.getAllDisplays().some(d=>{const a=d.workArea;return x+w-80>a.x&&x+80<a.x+a.width&&y+20>a.y&&y+30<a.y+a.height})}
function createWindow(){
  saved=readSettings();userPinnedHeight=!!saved.pinnedH;
  const primary=screen.getPrimaryDisplay().workArea;
  const initW=Math.max(310,Math.min(primary.width,Number(saved.width)||560));
  const okPos=Number.isFinite(saved.x)&&Number.isFinite(saved.y)&&onScreen(saved.x,saved.y,initW,250);
  const display=okPos?currentWorkArea():primary;
  const width=Math.max(310,Math.min(display.width,Number(saved.width)||560));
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
  // 反馈：只允许打开写给作者邮箱的 mailto 链接
  const FEEDBACK_MAIL=/^mailto:3296233462bzr@gmail\.com(\?|$)/;
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https:\/\//.test(url)||FEEDBACK_MAIL.test(url))shell.openExternal(url);return {action:'deny'};});
  win.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('file://')){event.preventDefault();if(/^https:\/\//.test(url)||FEEDBACK_MAIL.test(url))shell.openExternal(url)}});
  win.on('closed',()=>{win=null;app.quit();});
  let timer;
  win.on('resize',()=>{if(!win||!saved||autoResizing)return;clearTimeout(timer);timer=setTimeout(()=>{if(!win||win.isMinimized()||win.isMaximized()||autoResizing)return;const [w,h]=win.getSize();saved.width=w;if(!saved.strip&&!saved.expanded){if((Date.now()-lastAutoResizeAt)<=700||Math.abs(h-lastAutoFitH)<=4)return;if(Math.abs(h-(Number(saved.height)||250))>6)pinH(true);saved.height=h;saved.compactW=w;saved.compactH=h;}persist();},350);});
  win.on('move',()=>{if(!win||!saved||win.isMinimized()||win.isMaximized())return;const [x,y]=win.getPosition();if(x<=-10000||y<=-10000)return;saved.x=x;saved.y=y;persist();}); /* R53：最小化时不存位置 */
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
    {label:'透明度 60%',click:()=>setAlpha(.6)},
    {label:'透明度 90%',click:()=>setAlpha(.9)},
    {label:'恢复迷你条 / 退出一条框',click:()=>{if(saved.strip)setMode('compact');reveal(true)}},
    {label:'恢复完整可点击模式',click:()=>{setPass(false);setVisualAlpha({bgOpacity:0.92,cardOpacity:0.94,textOpacity:1});if(saved.strip)setMode('compact');reveal(true)}},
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
    win.webContents.send('overlay:trigger-scan');
  }):true;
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

  createWindow();setupTray();register();
  ipcMain.on('native:features',event=>{onlyThisWindow(event);event.returnValue={screenScan:SCREEN_SCAN_ENABLED};});
  ipcMain.handle('native:get',event=>{onlyThisWindow(event);return {...saved}});
  ipcMain.handle('native:set-top',(event,v)=>{onlyThisWindow(event);return setTop(v)});
  ipcMain.handle('native:set-opacity',(event,v)=>{onlyThisWindow(event);return setAlpha(v)});
  ipcMain.handle('native:set-visual-alpha',(event,patch)=>{onlyThisWindow(event);return setVisualAlpha(patch)});
  ipcMain.handle('native:set-pass',(event,v)=>{onlyThisWindow(event);return setPass(v)});
  ipcMain.handle('native:set-expanded',(event,v)=>{onlyThisWindow(event);return setExpanded(v)});
  ipcMain.handle('native:set-mode',(event,m)=>{onlyThisWindow(event);return setMode(m)});
  ipcMain.handle('native:fit-height',(event,h,resetPin)=>{onlyThisWindow(event);return fitCompactHeight(h,!!resetPin)});
  ipcMain.handle('native:set-auto-scale',(event,s)=>{
    onlyThisWindow(event);
    if(!win||win.isDestroyed())return 1;
    if(!saved||saved.strip||saved.expanded){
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
        saved.expandedHeight=endB.height;
      }
      persist();
    }
    if(endB&&win&&!win.isDestroyed()){
      win.webContents.send('overlay:window-resized',{width:endB.width,height:endB.height,edge:draggedEdge,pinned:userPinnedHeight,narrow:endB.width<Math.round(560*zf())-10});
    }
    autoResizeTimer=setTimeout(()=>{autoResizing=false;},120);
  });
  if(SCREEN_SCAN_ENABLED){
  ipcMain.handle('native:scan-screen',async(event,opts)=>{
    onlyThisWindow(event);
    const f=opts&&typeof opts.file==='string'?opts.file:'';
    if(f&&process.env.MD_OVERLAY_PROFILE&&fs.existsSync(f))return ocrScan.scanFile(f);
    const bounds=win&&!win.isDestroyed()?win.getBounds():null;
    const disp=bounds?screen.getDisplayMatching(bounds):screen.getPrimaryDisplay();
    const scale=Number(disp.scaleFactor)||1;
    const tw=Math.max(1280,Math.round(disp.bounds.width*scale));
    const th=Math.max(720,Math.round(disp.bounds.height*scale));
    const phys=typeof screen.dipToScreenRect==='function'?screen.dipToScreenRect(win&&!win.isDestroyed()?win:null,disp.bounds):disp.bounds;
    const wasVis=win&&!win.isDestroyed()&&win.isVisible();
    const prevOp=saved.opacity;
    const restoreOp=()=>{if(wasVis&&win&&!win.isDestroyed())win.setOpacity(prevOp);};
    if(wasVis){win.setOpacity(0);await new Promise(r=>setTimeout(r,50));}
    let png=null;
    try{
      const sources=await Promise.race([
        desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:tw,height:th}}),
        new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout')),2500))
      ]);
      const hit=sources.find(s=>String(s.display_id)===String(disp.id))||sources[0];
      const buf=hit?.thumbnail?.toPNG?.();
      if(buf&&buf.length>=100)png=buf;
    }catch{}
    restoreOp();
    if(png)return ocrScan.scanPngBuffer(png);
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
    return ocrScan.scanFile(res.filePaths[0]);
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
  try{updManifest=await Promise.any(tries);
    // 先到的可能是旧缓存：再等其余地址最多 1.5 秒，有更新的版本就换成它
    const more=await Promise.race([Promise.allSettled(tries),new Promise(r=>setTimeout(()=>r(null),1500))]);
    for(const s of more||[])if(s.status==='fulfilled'&&updNewer(s.value.version,updManifest.version))updManifest=s.value;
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
app.on('will-quit',()=>{globalShortcut.unregisterAll();if(ocrScan)ocrScan.dispose();});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
