'use strict';
// R236 食指外框：单独一个透明窗口，跟着主窗口走。主窗口的大小、位置、存档都不受影响；皮肤关掉时这个窗口不存在，不占性能。
const path=require('path');
const PAD={big:{l:70,t:60,r:74,b:101},strip:{l:24,t:28,r:43,b:18}},STRIP_K=.5; // “一条”的边框是原画的一半粗（用户 2026-12-28 选乙）；四边＝47/56.5/85.5/36.5 × STRIP_K
// 外框比攻略窗口四周多出来的宽度（第八版的比例）
module.exports=function createFrame({BrowserWindow,ipcMain,screen,getWin,getSaved,onDrag}){
  let fw=null,ready=false,shown=false,drag=null,hot=false,last=null,keep=null,tint=null;
  const alive=w=>w&&!w.isDestroyed();
  const fx=()=>['still','light','full'].includes(getSaved().skinFx)?getSaved().skinFx:'light';
  const send=(ch,d)=>{if(alive(fw)&&ready)fw.webContents.send(ch,d)};
  const wanted=()=>{const w=getWin(),s=getSaved();return alive(w)&&s?.skin==='index'&&w.isVisible()&&!w.isMinimized()&&!w.isMaximized()};
  const kind=()=>getSaved().strip?'strip':'big';
  function place(){
    const w=getWin();if(!alive(fw)||!alive(w))return;
    const b=w.getBounds(),p=PAD[kind()];
    fw.setBounds({x:b.x-p.l,y:b.y-p.t,width:b.width+p.l+p.r,height:b.height+p.t+p.b},false);
  }
  function ignore(v){if(alive(fw)){hot=!v;fw.setIgnoreMouseEvents(v,{forward:true})}}
  function make(){
    const w=getWin();ready=false;shown=false;
    fw=new BrowserWindow({parent:w,width:690,height:720,show:false,frame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,
      resizable:false,movable:false,minimizable:false,maximizable:false,focusable:false,skipTaskbar:true,
      webPreferences:{preload:path.join(__dirname,'frame-preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,webviewTag:false}});
    fw.setMenuBarVisibility(false);ignore(true);
    fw.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    fw.webContents.on('will-navigate',e=>e.preventDefault());
    fw.webContents.on('did-finish-load',()=>{ready=true;sync()});
    fw.webContents.on('render-process-gone',()=>{const x=fw;fw=null;try{x.destroy()}catch{}});
    fw.on('closed',()=>{fw=null;ready=false;shown=false;hot=false;drag=null});
    fw.loadFile(path.join(__dirname,'frame.html')).catch(e=>console.error('frame',e));
  }
  function sync(){
    const s=getSaved();
    if(s?.skin!=='index'){if(alive(fw))fw.destroy();fw=null;return}
    if(!wanted()){if(alive(fw)&&shown){shown=false;drag=null;ignore(true);fw.hide()}send('frame:state',{on:false});return}
    if(!alive(fw)){make();return}
    if(!ready)return;
    place();
    send('frame:state',{on:true,kind:kind(),pad:PAD[kind()],k:STRIP_K,tint,fx:fx()});
    fw.setAlwaysOnTop(!!s.alwaysOnTop,'screen-saver');
    if(s.clickThrough)ignore(true);
    if(!shown){shown=true;fw.showInactive()}
  }
  const mine=e=>alive(fw)&&e.sender===fw.webContents;
  ipcMain.on('frame:hot',(e,v)=>{if(mine(e)&&!drag)ignore(!v||!!getSaved().clickThrough)});
  ipcMain.on('frame:drag',(e,m)=>{
    if(!mine(e))return;const w=getWin();if(!alive(w))return;
    if(m==='start'){onDrag?.('start');const b=w.getBounds();/* 175% 缩放时读回来的大小会差一两像素：沿用上次的，免得越拖越大 */if(!keep||Math.abs(keep.width-b.width)>3||Math.abs(keep.height-b.height)>3)keep={width:b.width,height:b.height};drag={c:screen.getCursorScreenPoint(),b:{x:b.x,y:b.y,...keep}};return}
    if(!drag)return;const c=screen.getCursorScreenPoint(); // 大小始终用按下时的，屏幕缩放时不会越拖越大
    w.setBounds({x:drag.b.x+c.x-drag.c.x,y:drag.b.y+c.y-drag.c.y,width:drag.b.width,height:drag.b.height},false);
    if(m==='end'){drag=null;onDrag?.('end');}
  });
  function attach(w){
    last=w.getBounds();
    w.on('move',()=>{if(!alive(w))return;const b=w.getBounds(),dx=b.x-last.x,dy=b.y-last.y,moved=Math.abs(b.width-last.width)<3&&Math.abs(b.height-last.height)<3 /* 屏幕缩放 125%、175% 时大小会有 1 像素误差 */;last=b;if(shown){place();if(moved&&(dx||dy))send('frame:move',[dx,dy])}});
    w.on('resize',()=>{if(shown)place()});
    for(const n of ['show','hide','minimize','restore','maximize','unmaximize'])w.on(n,()=>sync());
  }
  const okc=c=>typeof c==='string'&&c.length<80&&/^(#|rgb|color)[\w\s.,()%#/-]+$/.test(c);
  // 外框内侧那圈底色：跟着当前队伍的皮肤
  function setTint(p){if(p&&okc(p.fill)&&okc(p.line)){tint={fill:p.fill,line:p.line};if(shown)sync()}}
  return {attach,sync,setTint,pulse:d=>send('frame:pulse',d<0?-1:1),hot:()=>!!(shown&&(hot||drag)),setOpacity:n=>{if(alive(fw))fw.setOpacity(n)}};
};
