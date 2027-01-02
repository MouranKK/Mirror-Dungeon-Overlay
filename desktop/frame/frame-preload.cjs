'use strict';
const {ipcRenderer,contextBridge}=require('electron');
const on=ch=>cb=>{ipcRenderer.removeAllListeners(ch);if(typeof cb==='function')ipcRenderer.on(ch,(_e,d)=>cb(d))};
contextBridge.exposeInMainWorld('FRAME',Object.freeze({
  onState:on('frame:state'),onMove:on('frame:move'),onPulse:on('frame:pulse'),
  hot:v=>ipcRenderer.send('frame:hot',!!v),
  drag:m=>{if(['start','move','end'].includes(m))ipcRenderer.send('frame:drag',m)}
}));
