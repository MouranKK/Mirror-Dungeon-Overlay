'use strict';
const { app, BrowserWindow, ipcMain, globalShortcut, Menu, Tray, nativeImage, shell, screen, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {spawn} = require('node:child_process');
const companion = require('./steam-companion.cjs');
const GUIDE_WEB = 'https://github.com/MouranKK/Mirror-Dungeon-Overlay';
const ALLOWED_EXTERNAL_HOSTS = new Set([
  'limbuscompany.wiki.gg','limbuscompany.huijiwiki.com','limcogito.com',
  'www.reddit.com','reddit.com','www.youtube.com','youtu.be','note.com',
  'forum.gamer.com.tw','github.com'
]);
function openReviewedLink(raw) {
  try {
    const url = new URL(raw);
    if(url.protocol !== 'https:' || url.username || url.password || !ALLOWED_EXTERNAL_HOSTS.has(url.hostname)) return false;
    shell.openExternal(url.href).catch(err=>console.warn('External link failed:',err.message));
    return true;
  } catch { return false; }
}

let win;
let tray;
let saved;
let exitReady = false;
const defaults = { alwaysOnTop: true, opacity: 0.92, clickThrough: false, expanded: false, width: 390, height: 206, exitWithGame: true, x: null, y: null };
const settingsFile = () => path.join(app.getPath('userData'), 'overlay-window.json');
function readSettings() {
  try { const a=JSON.parse(fs.readFileSync(settingsFile(),'utf8')); return {...defaults,...a,clickThrough:false}; } catch {return {...defaults};}
}
function persist() {
  if (!saved) return;
  try {fs.mkdirSync(path.dirname(settingsFile()), {recursive:true}); fs.writeFileSync(settingsFile(),JSON.stringify({...saved,clickThrough:false},null,2),'utf8');}catch(e){console.warn('Setting save failed:',e.message);}
}
function notify() {if (win && !win.isDestroyed()) win.webContents.send('overlay:window-state', {...saved});}
function setTop(v) {
  saved.alwaysOnTop=!!v;
  win.setAlwaysOnTop(saved.alwaysOnTop, 'floating');
  persist();notify();return {...saved};
}
function setAlpha(v) {
  const n=Number(v);if(!Number.isFinite(n))throw Error('Invalid opacity');
  saved.opacity=Math.min(1, Math.max(.35,n));
  win.setOpacity(saved.opacity);persist();notify();return {...saved};
}
function setPass(v) {
  saved.clickThrough=!!v;
  // Once enabled, all clicks pass to the game. Restore with Ctrl+Alt+F8 or tray icon.
  win.setIgnoreMouseEvents(saved.clickThrough,{forward:true});notify();return {...saved};
}
function setExpanded(v) {
  saved.expanded=!!v;
  const [w,h]=win.getSize();
  win.setSize(w, saved.expanded?600:206, true);
  persist();notify();return {...saved};
}
function setVisibility() {if(win.isVisible())win.hide();else{win.showInactive();notify();}}
function createWindow(){
  saved=readSettings();
  const display=screen.getPrimaryDisplay().workArea;
  const width=Math.max(310,Math.min(700,Number(saved.width)||390));
  const height=saved.expanded?600:206;
  const xx=Number.isFinite(saved.x)?saved.x:display.x+display.width-width-20;
  const yy=Number.isFinite(saved.y)?saved.y:display.y+90;
  win=new BrowserWindow({
    width, height, x:xx, y:yy, frame:false, show:false,
    resizable:true, minimizable:true, skipTaskbar:false,
    alwaysOnTop:saved.alwaysOnTop, opacity:saved.opacity,
    backgroundColor:'#101b2b', autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'), contextIsolation:true, sandbox:true, nodeIntegration:false, webviewTag:false, webSecurity:true, devTools:false}
  });
  win.setMenuBarVisibility(false);
  win.setOpacity(saved.opacity);
  win.loadFile(path.join(__dirname,'web','overlay.html'));
  // Renderer remains offline: links are opened by the OS only after hostname review.
  win.webContents.session.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
  win.webContents.session.setPermissionCheckHandler(()=>false);
  win.webContents.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_details,callback)=>callback({cancel:true}));
  win.webContents.on('did-finish-load',()=>notify());
  win.webContents.setWindowOpenHandler(({url})=>{openReviewedLink(url);return {action:'deny'};});
  win.webContents.on('will-navigate',(event,url)=>{event.preventDefault();openReviewedLink(url)});
  win.on('closed',()=>{win=null;app.quit();});
  let timer;
  win.on('resize',()=>{if(!win||!saved)return;clearTimeout(timer);timer=setTimeout(()=>{saved.width=win.getSize()[0];saved.height=win.getSize()[1];persist();},350);});
  win.on('move',()=>{if(!win||!saved)return;const [x,y]=win.getPosition();saved.x=x;saved.y=y;persist();});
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
    {label:'恢复完整可点击模式',click:()=>{setPass(false);setAlpha(1);win.show();win.focus()}},
    {type:'separator'},
    {label:'打开完整攻略网站',click:()=>openReviewedLink(GUIDE_WEB)},
    {label:'退出',click:()=>{exitReady=true;app.quit()}}
  ]);
  tray.on('right-click',()=>tray.popUpContextMenu(getMenu()));
  tray.on('click',()=>{if(saved.clickThrough)setPass(false);else win.show();});
  tray.setContextMenu(getMenu());
}
function register(){
  // Extra safety: click-through can't trap the user. Restore input without interacting with the window.
  const passOK=globalShortcut.register('Control+Alt+F8',()=>setPass(!saved.clickThrough));
  const visOK=globalShortcut.register('Control+Alt+F9',setVisibility);
  if(!passOK) console.warn('Ctrl+Alt+F8 already in use; tray menu remains available');
  if(!visOK) console.warn('Ctrl+Alt+F9 already in use; tray menu remains available');
}
const onlyThisWindow=(event)=>{
  const frame = event.senderFrame;
  if(!win || event.sender!==win.webContents || !frame || frame!==win.webContents.mainFrame || !frame.url.startsWith('file://') || !frame.url.endsWith('/web/overlay.html'))throw Error('Unauthorized frame');
};
// ===== Steam 伴随启动：一键导入/移除启动选项（写前备份、需关 Steam、保留用户已有选项）=====
const steamVbsPath=__dirname.endsWith('app.asar')?path.join(process.resourcesPath,'app.unpacked',companion.VBS_NAME):path.join(__dirname,companion.VBS_NAME);
async function steamApply(mode){
  const steamPath=await companion.findSteamPath();
  if(!steamPath)return {ok:false,error:'找不到 Steam 安装位置（注册表 HKCU\\Software\\Valve\\Steam 没有 SteamPath）'};
  const configs=companion.listUserConfigs(steamPath);
  if(!configs.length)return {ok:false,error:'找不到 Steam 账号配置，请先登录过一次 Steam'};
  const plan=[];
  for(const p of configs){
    const cur=companion.readLaunchOptions(fs.readFileSync(p,'utf8'),companion.STEAM_APP_ID);
    const next=mode==='install'?companion.buildLaunchOptions(process.execPath,steamVbsPath,cur):companion.buildUninstall(cur);
    if(next!==cur)plan.push({p,next});
  }
  if(!plan.length)return {ok:true,already:true,count:0};
  const preview=plan[0].next==null?'（删除启动选项，恢复 Steam 默认启动）':plan[0].next;
  const steamRunning=await companion.isProcessRunning('steam.exe');
  const detail=(steamRunning?'写入前需要关闭 Steam，完成后会自动帮你重启。\n\n':'')
    +(mode==='install'?'将为边狱巴士写入启动选项：\n':'将把启动选项还原为：\n')+preview
    +'\n\n修改前会自动备份原配置（localconfig.vdf.bak-mirrordungeon）。不修改任何游戏文件。';
  const r=await dialog.showMessageBox(win,{type:'question',title:'Steam 伴随启动',message:mode==='install'?'导入 Steam 启动选项？':'移除 Steam 启动选项？',detail,buttons:['取消','确认'],defaultId:0,cancelId:0});
  if(r.response!==1)return {ok:false,cancelled:true};
  if(steamRunning&&!(await companion.closeSteamGracefully(20000,steamPath)))return {ok:false,error:'Steam 未在 20 秒内退出，请手动关闭 Steam 后重试'};
  for(const {p,next} of plan)companion.applyToConfigs([p],companion.STEAM_APP_ID,next);
  if(steamRunning){try{spawn(path.join(steamPath,'steam.exe'),[],{detached:true,stdio:'ignore'}).unref()}catch(e){console.warn('Steam restart failed:',e.message)}}
  return {ok:true,count:plan.length};
}
function startGameWatcher(){
  if(process.platform!=='win32')return;
  let gameSeen=false,gameMiss=0;
  setInterval(async()=>{
    const r=await companion.processCheck(companion.GAME_PROCESS);
    if(!r.ok)return; // tasklist 本身失败时不做判断，避免误退出
    if(r.running){gameSeen=true;gameMiss=0;return;}
    if(gameSeen&&saved.exitWithGame!==false&&++gameMiss>=2){exitReady=true;app.quit();}
  },5000);
}
app.whenReady().then(()=>{
  if(!app.requestSingleInstanceLock()){app.quit();return;}
  createWindow();setupTray();register();
  ipcMain.handle('native:get',event=>{onlyThisWindow(event);return {...saved}});
  ipcMain.handle('native:set-top',(event,v)=>{onlyThisWindow(event);return setTop(v)});
  ipcMain.handle('native:set-opacity',(event,v)=>{onlyThisWindow(event);return setAlpha(v)});
  ipcMain.handle('native:set-pass',(event,v)=>{onlyThisWindow(event);return setPass(v)});
  ipcMain.handle('native:set-expanded',(event,v)=>{onlyThisWindow(event);return setExpanded(v)});
  ipcMain.handle('native:hide',event=>{onlyThisWindow(event);win.hide();return true});
  ipcMain.handle('native:exit',event=>{onlyThisWindow(event);exitReady=true;app.quit();return true});
  // Steam 伴随启动 + 随游戏退出
  ipcMain.handle('native:set-exit-with-game',(event,v)=>{onlyThisWindow(event);saved.exitWithGame=!!v;persist();notify();return {...saved}});
  ipcMain.handle('steam:status',async event=>{
    onlyThisWindow(event);
    const base={exitWithGame:saved.exitWithGame!==false};
    const steamPath=await companion.findSteamPath();
    if(!steamPath)return {...base,found:false};
    let installed=false,existing='';
    for(const p of companion.listUserConfigs(steamPath)){
      const v=companion.readLaunchOptions(fs.readFileSync(p,'utf8'),companion.STEAM_APP_ID);
      if(v&&!existing)existing=v;
      if(companion.isInstalled(v,process.execPath,steamVbsPath)||v.includes(`cmd /c start "" "${process.execPath}" & `))installed=true;
    }
    return {...base,found:true,installed,existing};
  });
  ipcMain.handle('steam:install',async event=>{onlyThisWindow(event);try{return await steamApply('install')}catch(e){return {ok:false,error:String(e.message||e)}}});
  ipcMain.handle('steam:uninstall',async event=>{onlyThisWindow(event);try{return await steamApply('uninstall')}catch(e){return {ok:false,error:String(e.message||e)}}});
  startGameWatcher();
});
app.on('second-instance',()=>{if(win){setPass(false);win.show();win.focus();}});
app.on('will-quit',()=>globalShortcut.unregisterAll());
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
