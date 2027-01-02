(()=>{'use strict';
// Standalone mini companion. Intentionally NOT synchronized to the legacy guide's floor key:
// previously a failed gift render left the old floor body visible after the header advanced.
const $=id=>document.getElementById(id);
const KEY='md-gamebar-overlay-r12';
const STAGES=['packs','map','gifts','shop','trial','track','tips'];
const names={packs:'卡包',map:'地图',gifts:'饰品',shop:'商店',trial:'制约',track:'本局',tips:'攻略补充'};
const STORE=window.MD_OVERLAY_STORE||{};
const VIDEO=window.VIDEO_GUIDES||{};
const AUDIT=window.GIFT_AUDIT||{};
const KNOW=window.MD_OVERLAY_KNOWLEDGE||{gifts:[],packs:{},sources:{}};
const IMAGE_CATALOG=window.MD_IMAGE_CATALOG||{gifts:{},packs:{}};
const BOSSES=window.MD_OVERLAY_BOSSES||{hidden:[],extreme:[],intro:{}};
const SMART=window.MD_SMART_SHOP||[];
const SMART_MAP=new Map(SMART.map(g=>[g.name,g]));
const R6=window.MD_R6;
const R7=window.MD_R7;
const R7DATA=window.MD_R7_DATA;
const R8=window.MD_R8;
const R9=window.MD_R9_GUIDES||{sources:{},cards:[]};
const EXTERNAL_RAW=window.MD_EXTERNAL_GIFTS||[];
let CATALOG_LOADED=null;let CATALOG_STATUS='';let CATALOG_BUSY=false;
const EXT_KEYWORDS={'burn':'烧伤','bleed':'流血','tremor':'震颤','rupture':'破裂','sinking':'沉沦','poise':'呼吸法','charge':'充能','slash':'斩击','blunt':'打击','pierce':'突刺','—':'通用'};
const EXT_ZH={
 'Darkflame Smoking Pipe':'黑焰烟斗','CQC Manual':'近身格斗术教材',
 'Shadow Bamboo Hat':'影织斗笠','Blood-red Mane':'血红鬃毛',
 'Searing Brass':'灼热的铜管','Jolly Plushie':'快乐的毛绒玩偶',
 'Shadow Monster':'影子怪物','Special Contract':'特别合约',
 'Barbed Lasso':'荆棘套索','Crushed Memory':'粉碎的记忆',
 'Mid-range K Corp. Ampule':'量产型K公司安瓿',
 'The Unchosen':'未被选中之人',
 "Kkomi\'s Mini-Gift":"可米的小小礼物",
 'Carefully-selected Medicinal Herbs':'精心分类的药材'
};
// R18：资料库（零协会汉化 + wiki.gg）提供中文名和效果，查不到时才用上面的手写表
const KB_LOOKUP=window.MD_KB_LOOKUP||(()=>null);
const zhOf=en=>KB_LOOKUP(en)?.cn||EXT_ZH[en]||AUDIT.zh?.[en]||'';
const NO_EFFECT='已整理名称、稀有度、关键词与获取来源；详细游戏效果仍需逐条核实，请以游戏内说明为准。';
let EXTERNAL_GIFTS=EXTERNAL_RAW.map(g=>({
  ...g,zh:zhOf(g.english),category:EXT_KEYWORDS[g.keyword]||'通用', grade:'未评级',
  tierVerified:g.tier!=='0'&&g.tier!=='—', external:true, kbEffect:Boolean(KB_LOOKUP(g.english)?.effect),
  description:KB_LOOKUP(g.english)?.effect||NO_EFFECT,
  source:'Limcogito：'+(g.obtain==='None'?'未列出专属卡包':g.obtain)
}));
let ALL_GIFTS=[...(KNOW.gifts||[]),...EXTERNAL_GIFTS];
const imageKey=url=>{
 // SHA-256 image IDs come from the bridge via verified catalog. Prefer browser remote icons unless cached key exists.
 return ''; // replaced by the sync image map below when cached files have been created
};
function catalogMerge(data){
 if(!Array.isArray(data?.items)||data.items.length<450)return false;
 const previous=new Map(EXTERNAL_RAW.map(x=>[x.english.toLowerCase(),x]));
 EXTERNAL_GIFTS=data.items.map(g=>{
  const old=previous.get(g.english.toLowerCase())||{};
  const keyword=({Burn:'burn',Bleed:'bleed',Tremor:'tremor',Rupture:'rupture',Sinking:'sinking',Poise:'poise',Charge:'charge',Slash:'slash',Pierce:'pierce',Blunt:'blunt'})[g.keyword]||g.keyword?.toLowerCase()||'—';
  const kb=KB_LOOKUP(g.english);
  return {...old,english:g.english,name:g.english,zh:zhOf(g.english)||old.zh||'',description:kb?.effect||old.description||NO_EFFECT,kbEffect:Boolean(kb?.effect),tier:g.tier||old.tier,cost:(Number(g.cost)||old.cost||null),keyword,category:EXT_KEYWORDS[keyword]||'通用',obtain:g.obtain||old.obtain||'',source:'https://limcogito.com/md-gifts',imageUrl:g.imageUrl||'',photoId:g.photoId||'',external:true,tierVerified:g.tier!=='0',grade:'未评级'};
 });
 ALL_GIFTS=[...(KNOW.gifts||[]),...EXTERNAL_GIFTS];CATALOG_LOADED=data;
 return true;
}
async function syncCatalogUI(kind){
 if(!window.MD_CATALOG||CATALOG_BUSY)return;
 CATALOG_BUSY=true;
 CATALOG_STATUS=kind==='cache'?'正在缓存图片…':'正在核对完整图鉴…';
 if(currentRef?.kind==='rank')renderReference();
 try{
  if(kind==='cache'){
   const result=await window.MD_CATALOG.cache();
   CATALOG_STATUS=`图片缓存：新保存 ${result.newlyCached}，已存在 ${result.already}，失败 ${result.failed} / ${result.total}`;
  }else{
   const data=await window.MD_CATALOG.sync();
   if(!catalogMerge(data))throw Error('同步结果不足 450 件，未覆盖原有数据');
   CATALOG_STATUS=`已核对 ${data.actual} 件，更新时间：${data.syncedAt.slice(0,10)}`;
  }
 }catch(err){CATALOG_STATUS='无法完成：'+String(err?.message||err)+'。现有图鉴保持可用';}
 finally{CATALOG_BUSY=false;if(currentRef?.kind==='rank')renderReference();}
}
window.addEventListener('DOMContentLoaded',()=>{
 if(!window.MD_CATALOG)return;
 window.MD_CATALOG.load().then(data=>{
  if(catalogMerge(data)){CATALOG_STATUS=`已加载 ${data.actual} 件已保存图鉴（${data.syncedAt.slice(0,10)}）`;if(currentRef?.kind==='rank')renderReference();}
 }).catch(()=>{});
});
const META=Object.fromEntries(ALL_GIFTS.map(x=>[x.name,x]));
const PACKAGE_INFO=KNOW.packs||{};
// 游戏界面名称。数据键、旧路线和分享码继续使用资料库原名。
const gamePackName=window.MD_GAME_PACK_NAME=s=>String(s??'').replaceAll('无法去爱','无慈悲者');
const packLabels=html=>html.includes('无法去爱')?html.replace(/>[^<]*无法去爱[^<]*/g,gamePackName):html;
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LINEUPS=window.MD_BURN_LINEUPS;
// R19：三支队伍。pinkyVideo = 小指良（蜘蛛巢之刃 良秀）伪单通
const TEAM_IDS=['burnVideo','wedgeVideo','pinkyVideo',...Object.keys(window.MD_SOLO_TEAMS||{})];
const TEAM_SHORT={burnVideo:'烧震',wedgeVideo:'楔子呼震',pinkyVideo:'小指良单通',...Object.fromEntries(Object.entries(window.MD_SOLO_TEAMS||{}).map(([k,v])=>[k,v.short]))};
const isPinky=()=>state.team==='pinkyVideo';
// R24：五个单通队伍（solo-teams.js）。SOLO() 返回当前队伍的资料，不是这五队时为 null
const SOLO=()=>(window.MD_SOLO_TEAMS||{})[state.team]||null;
const teamScore=g=>state.team==='burnVideo'?g.burn:state.team==='pinkyVideo'?(g.pinky??g.burn):SOLO()?({S:95,A:80}[(window.MD_TEAM_PICKS?.[state.team]?.S||[]).includes(g.name)?'S':(window.MD_TEAM_PICKS?.[state.team]?.A||[]).includes(g.name)?'A':'']||g.burn||50):g.wedge;
const BURN_SKILLS=window.MD_BURN_SKILLS;
let state={burnLineup:'dawn',burnLead:'',burnObservedCandle:false,burnOpening:'normal',burnLetter:false,team:'burnVideo',floor:0,stage:'packs',expanded:true,full:false,opacity:94,packChoice:{},ownedGifts:{burnVideo:[],wedgeVideo:[],pinkyVideo:[]},completedPacks:{burnVideo:[],wedgeVideo:[],pinkyVideo:[]}};
let filterCategory='全部',filterSearch='',filterOrigin='全部';
let shopSearch='';let shopCategory='all';
try{let saved=JSON.parse(localStorage.getItem(KEY)||'{}');if(window.MD_MIGRATE_SAVED)saved=window.MD_MIGRATE_SAVED(saved);state={...state,...saved};}catch{}
if(!TEAM_IDS.includes(state.team))state.team='burnVideo';
if(!Number.isInteger(state.floor)||state.floor<0||state.floor>15)state.floor=0;
if(!STAGES.includes(state.stage))state.stage='packs';
if(!state.packChoice||typeof state.packChoice!=='object')state.packChoice={};
for(const k of TEAM_IDS){if(!Array.isArray(state.ownedGifts?.[k])){state.ownedGifts=state.ownedGifts||{};state.ownedGifts[k]=[];}if(!Array.isArray(state.completedPacks?.[k])){state.completedPacks=state.completedPacks||{};state.completedPacks[k]=[];}}
if(!state.shopOffers||typeof state.shopOffers!=='object')state.shopOffers={};
for(const t of TEAM_IDS){
 if(!state.shopOffers[t]||typeof state.shopOffers[t]!=='object'||Array.isArray(state.shopOffers[t]))state.shopOffers[t]={};
}
if(!state.packOffers||typeof state.packOffers!=='object')state.packOffers={};
for(const t of TEAM_IDS)if(!state.packOffers[t]||typeof state.packOffers[t]!=='object'||Array.isArray(state.packOffers[t]))state.packOffers[t]={};
if(!state.shopPrices||typeof state.shopPrices!=='object')state.shopPrices={};
if(!state.shopWallet||typeof state.shopWallet!=='object')state.shopWallet={};
if(!state.shopReserve||typeof state.shopReserve!=='object')state.shopReserve={};
if(!['safe','gifts'].includes(state.packPriority))state.packPriority='safe';
if(!state.shopFlags||typeof state.shopFlags!=='object')state.shopFlags={};
state.shopFlags={fast:false,wide:false,crit:false,cross:false,poise:false,...state.shopFlags};
function offers(){const a=state.shopOffers[state.team];return Array.isArray(a[state.floor])?a[state.floor]:(a[state.floor]=[])}
function setOffers(v){state.shopOffers[state.team][state.floor]=v}
function packOffers(){const a=state.packOffers[state.team];return Array.isArray(a[state.floor])?a[state.floor]:(a[state.floor]=[])}
function setPackOffers(v){state.packOffers[state.team][state.floor]=v}
function numOrNull(v){if(v==null||String(v).trim()==='')return null;const x=Number(v);return Number.isFinite(x)&&x>=0?x:null}
function priceKey(n){return state.team+':'+state.floor+':'+n}
function walletKey(){return state.team+':'+state.floor}
function wallet(){return numOrNull(state.shopWallet[walletKey()])}
function reserve(){return numOrNull(state.shopReserve[walletKey()])||0}
function priceOf(n){return numOrNull(state.shopPrices[priceKey(n)])}

if(!state.r7Flags||typeof state.r7Flags!=='object')state.r7Flags={};
state.r7Flags={hp:false,sp:false,ego:false,shop:false,stagger:false,burst:false,clash:false,...state.r7Flags};
if(!state.r7History||typeof state.r7History!=='object')state.r7History={};
for(const t of TEAM_IDS)if(!state.r7History[t]||typeof state.r7History[t]!=='object')state.r7History[t]={};
if(!state.r9Pinned||typeof state.r9Pinned!=='object')state.r9Pinned={};
if(!state.r9Expanded||typeof state.r9Expanded!=='object')state.r9Expanded={};
if(!state.r9Filter||!['relevant','team','shop','fusion','extreme','packs','achievement','star'].includes(state.r9Filter))state.r9Filter='relevant';
if(!state.r8BossChecks||typeof state.r8BossChecks!=='object')state.r8BossChecks={};
for(const t of TEAM_IDS)if(!state.r8BossChecks[t]||typeof state.r8BossChecks[t]!=='object')state.r8BossChecks[t]={};
if(!['safe','balanced','all'].includes(state.r7Goal))state.r7Goal=state.full?'all':'safe';
function r7Chosen(f){const obj=state.r7History[state.team];const k=String(f);if(!Array.isArray(obj[k]))obj[k]=[];return obj[k]}
function riskMode(){return state.r7Goal}
if(!['balanced','clash','survival','damage','economy','material'].includes(state.shopFocus))state.shopFocus='balanced';

if(!Object.hasOwn(LINEUPS,state.burnLineup))state.burnLineup='dawn';
function lineup(){return LINEUPS[state.burnLineup];}
function burnLead(){return lineup().leads.includes(state.burnLead)?state.burnLead:lineup().leads[0];}
function needsCandle(){return lineup().candle&&!state.burnObservedCandle&&!(state.ownedGifts?.burnVideo||[]).includes('翼形蜡烛');}
// 本局手动打勾的结果，仅改变本地显示和推荐，不自动读取游戏内存。
const CORE_GOALS={
 burnVideo:['探戈鸡酱料','奉纳的雪茄','翼形蜡烛','怀表：Type E','怀表：Type Y','山茶花枝','破碎的眼镜','未寄出的信','红领带','贵宾卡','血红鬃毛','未孵化的火种','灰色大衣'],
 wedgeVideo:['探戈鸡酱料','白色领巾','黑色三角帽','精心分类的药材','折断的枪尖','拍手啪啪！','影织斗笠','怀表：Type E','怀表：Type Y','贵宾卡','未孵化的火种','福袋'],
 pinkyVideo:['赤红纠缠的蜘蛛巢','火热多汁琵琶腿','探戈鸡酱料','灰色星座的加护','枷锁','影织斗笠','骑士的自尊','紧急授予型搜查官徽章','量产型K公司安瓿','燃烧的命运','为了指挥官','贵宾卡']
};
const PACK_TARGETS={
 burnVideo:{'信仰与侵蚀':['血红鬃毛'],'地狱鸡':['探戈鸡酱料'],'落花':['山茶花枝'],'由子弹画下的句点':['黑焰烟斗','齿轮碎片'],'憎恶与绝望':['可用之处已尽，郁积的憎恶','灰色星座的加护'],'无改变者':['破碎的眼镜'],'1号线':['虚假的光相','蛇蜕'],'2号线':['枷锁','节拍器'],'教材':['奉纳的雪茄'],'LCB定期体检复刻':['试验提取：红艳煞','点火手套','重燃火花塞','余火'],'盛火时节':['翼形蜡烛'],'解放的暴怒':['翼形蜡烛'],'深夜清扫复刻':['影织斗笠','镌刻的异文','异文符咒'],'经验记忆':['白瓷砚滴','无纹的刀镡','菖蒲剑','粉碎的木制刑具'],'肉斩骨断复刻':['红色流苏','木质酒杯'],'黎明后贯穿而来之楔':['黑色三角帽','精心分类的药材','榜样','空洞的自尊'],'20区的奇迹复刻':['快乐的毛绒玩偶'],'琥珀色的黄昏':['亡命之徒'],'时间杀人时间复刻':['怀表：Type E','怀表：Type Y'],'3号线':['未孵化的火种'],'紫色编码':['量产型K公司安瓿'],'身负重担者们':['燃烧的命运'],'插翅虎':['为了指挥官'],'仲春夜之梦2':['可米的小小礼物'],'血腥味':['拍手啪啪！']},
 wedgeVideo:{'信仰与侵蚀':['血红鬃毛'],'地狱鸡':['探戈鸡酱料'],'落花':['山茶花枝'],'由子弹画下的句点':['齿轮碎片'],'憎恶与绝望':['可用之处已尽，郁积的憎恶','灰色星座的加护'],'伏行深渊':['鲸心','守镇鱼叉'],'无改变者':['破碎的眼镜'],'1号线':['虚假的光相','蛇蜕'],'2号线':['枷锁','节拍器'],'黎明后贯穿而来之楔':['白色领巾','黑色三角帽','精心分类的药材'],'深夜清扫复刻':['影织斗笠'],'不思观望':['水中月','镜中花'],'20区的奇迹复刻':['快乐的毛绒玩偶'],'时间杀人时间复刻':['怀表：Type E','怀表：Type Y','紧急授予型搜查官徽章'],'3号线':['未孵化的火种'],'紫色编码':['量产型K公司安瓿'],'仲春夜之梦2':['可米的小小礼物'],'精灵童话':['再来一杯！'],'插翅虎':['为了指挥官'],'血腥味':['拍手啪啪！']},
 pinkyVideo:{'信仰与侵蚀':['血红鬃毛'],'地狱鸡':['火热多汁琵琶腿','探戈鸡酱料'],'落花':['山茶花枝'],'由子弹画下的句点':['黑焰烟斗','齿轮碎片'],'憎恶与绝望':['灰色星座的加护'],'2号线':['枷锁'],'教材':['赤红纠缠的蜘蛛巢','红领带'],'无改变者':['破碎的眼镜'],'LCB定期体检复刻':['试验提取：红艳煞','点火手套','重燃火花塞','余火'],'深夜清扫复刻':['影织斗笠'],'黎明后贯穿而来之楔':['黑色三角帽','精心分类的药材','空洞的自尊'],'经验记忆':['白瓷砚滴','菖蒲剑','粉碎的木制刑具','无纹的刀镡'],'时间杀人时间复刻':['紧急授予型搜查官徽章'],'紫色编码':['量产型K公司安瓿'],'3号线':['未孵化的火种'],'身负重担者们':['燃烧的命运'],'拉·曼却领之主':['家人的怨恨'],'插翅虎':['为了指挥官'],'仲春夜之梦2':['可米的小小礼物']}
};
function got(n){return (state.ownedGifts[state.team]||[]).includes(canonical(n));}
function finished(n){return (state.completedPacks[state.team]||[]).includes(n);}
function toggleGift(n){n=canonical(n);const arr=state.ownedGifts[state.team];const i=arr.indexOf(n);if(i<0)arr.push(n);else arr.splice(i,1);if(currentRef)renderReference();update();}
function togglePack(n){if(state.team==='burnVideo'&&!state.packChoice['route-v2:'+packKey()])state.packChoice['route-v2:'+packKey()]=n;else if(state.team!=='burnVideo'&&!state.packChoice[packKey()])state.packChoice[packKey()]=n;const arr=state.completedPacks[state.team];const i=arr.indexOf(n);if(i<0)arr.push(n);else arr.splice(i,1);update();}
function floorAllowed(n){return r60Can(n,state.floor)}
function candidateNames(){return [...new Set([...Object.keys(PACKAGE_INFO),...Object.keys(video().packs||{})])].sort((a,b)=>a.localeCompare(b,'zh'))}
function packTargets(n){let a=(PACK_TARGETS[state.team]||{})[n]||[];
 if(trueSolo()&&n==='教材')return a.filter(x=>x!=='赤红纠缠的蜘蛛巢');if(isPinky()&&n==='教材'&&(state.r12Prediction||[]).includes('赤红纠缠的蜘蛛巢'))return a.filter(x=>x!=='赤红纠缠的蜘蛛巢');
 if(state.team==='burnVideo'){
  if((n==='盛火时节'||n==='解放的暴怒')&&!lineup().candle)return [];
  if(n==='教材'&&!lineup().cigar)return [];
  if(n==='落花'&&!state.burnLetter)return [];
  if(n==='无改变者'&&!state.burnLetter)return [];
  if(n==='琥珀色的黄昏'&&state.burnLineup!=='thumb')return [];
 }
 if(state.team==='wedgeVideo'&&(n==='落花'||n==='无改变者')&&!state.burnLetter)return [];
 return a;
}
function packPreviewTargets(n){
 let targets=packTargets(n);
 if(!targets.length&&!(SOLO()?.packGiftsOf&&n in SOLO().packGiftsOf)){const r1=r17Targets(n).filter(([,g])=>g!=='B').map(x=>x[0]);const r2=r1.length?r1:r17Targets(n).map(x=>x[0]);targets=r2.length?r2:SOLO()?[]:(PACKAGE_INFO[n]?.gifts||[]).filter(g=>!(state.team==='wedgeVideo'&&g==='翼形蜡烛'));}
 const sk=new Set((SOLO()?.skip||[]).map(x=>canonical(x[0])));
 return [...new Set(targets.map(canonical).filter(x=>x&&!sk.has(x)))];
}
function packStatus(n){if(finished(n))return {code:'done',label:'✓ 已打过（可改选）'};
 const targets=packPreviewTargets(n);
 if(n==='2号线'&&!got('枷锁'))return {code:'need',label:'看下方有无枷锁',title:'下方可选有枷锁时建议去；节拍器顺手拿'};
 if(n==='20区的奇迹复刻'&&!got('快乐的毛绒玩偶')&&targets.length<=2)return {code:'need',label:'看下方有无毛绒玩偶',title:'快乐的毛绒玩偶从下方可选拿，不赌商店'};
 if(n==='时间杀人时间复刻'&&!got('紧急授予型搜查官徽章')&&targets.length<=1)return {code:'need',label:'看下方有无徽章',title:'下方可选有紧急授予型搜查官徽章时去'};
 if(targets.length&&targets.every(got))return {code:'down',label:'核心饰品已获得'};
 if(targets.length){const RK={red:0,blue:1,green:2};const need=targets.filter(x=>!got(x)).map((x,i)=>[x,i]).sort((a,b)=>((RK[r28Rate(a[0])]??3)-(RK[r28Rate(b[0])]??3))||a[1]-b[1]).map(x=>x[0]);const full='缺：'+need.join(' / ');return {code:'need',label:'缺：'+(need.length>2?need.slice(0,2).join(' / ')+'…':need.join(' / ')),title:full};}
 const soft=[...(SOLO()?.soft||[]),...(window.MD_SOLO_SOFT||[])];
 if(soft.includes(n))return {code:'neutral',label:'低难度卡包 · 好打收尾'};
 const atk={'当斩之物':'通用斩击饰品','当贯之物':'通用突刺饰品','当碎之物':'通用打击饰品'}[n];
 return {code:'neutral',label:atk||'看实际奖励'};
}
function packScore(n,index){
 if(floorAllowed(n)===false)return -9999;
 const t=packTargets(n),missing=t.filter(x=>!got(x)),p=PACKAGE_INFO[n]||{};
 const base=R6.judgePack({name:n,floor:state.floor,team:state.team,missing,finished:finished(n),already:!!t.length&&!missing.length,kind:p.audit?.kind||'',safe:state.packPriority==='safe',battle:p.audit?.battle||'',known:!!p.audit}).points;
 const danger=R8.judge(n,{floor:state.floor,flags:state.r7Flags,history:state.r7History[state.team],team:state.team,safe:state.packPriority==='safe'});
 return base-danger.penalty-index*.1;
}
function trackButtons(names){return `<div class="trackGrid">${names.map(n=>`<button type="button" class="trackBtn" data-owned-gift="${escapeHTML(n)}" aria-pressed="${got(n)}"><span class="glyph">${got(n)?'✓':'□'}</span><span>${escapeHTML(n)}</span></button>`).join('')}</div>`;}
function targetSummary(n){const t=packTargets(n);if(!t.length)return '<p class="minor">本包暂无确认的专属目标清单；按实际奖励决定。</p>';
 const remaining=t.filter(x=>!got(x));return `<p class="statusBar">${remaining.length?'本局仍缺：'+escapeHTML(remaining.join('、')):'已记录取得本包的主要目标；可考虑其他路线。'}</p>${trackButtons(t)}`;
}
function fusionProgress(){const want=state.team==='burnVideo'?['制式服装-六协会','镇魂','怀表：Type E','怀表：Type Y']:isPinky()?['本国剑谱','制式服装-六协会','山茶花、眼镜和送达的信']:SOLO()?[...SOLO().fusion]:['福袋','怀表：Type E','怀表：Type Y'];
 let blocks=[];
 for(const target of want){const recipes=getRecipes(target);if(!recipes.length)continue;const arr=recipes[0],missing=arr.filter(n=>!got(n));blocks.push(`<div class="panelCard"><b>${escapeHTML(target)}</b><p>${arr.map(n=>got(n)?'✓ '+escapeHTML(n):'□ '+escapeHTML(n)).join(' ＋ ')}</p><p class="${missing.length?'minor':'statusBar'}">${missing.length?'还缺：'+escapeHTML(missing.join('、')):'材料已记录齐全；请在游戏内核实后固定合成。'}</p>${trackButtons(arr)}</div>`);}
 return blocks.join('')||'<div class="panelCard">没有已核实材料表，建议打开固定合成核对。</div>';
}

const SHOP_TYPES={all:'全部',core:'本队核心',clash:'拼点',survival:'回复保命',damage:'伤害',economy:'经济',cross:'跨体系',material:'合成材料'};
const SHOP_FOCUS={balanced:'综合',clash:'缺拼点',survival:'缺续航',damage:'补输出',economy:'攒经费',material:'合成规划'};
function shopName(n){return SMART_MAP.get(n)?.name||n}
function fusionPurchaseHint(name){
 const targets=state.team==='burnVideo'?['镇魂','制式服装-六协会','怀表：Type E','怀表：Type Y']:isPinky()?['本国剑谱','制式服装-六协会','山茶花、眼镜和送达的信']:SOLO()?[...SOLO().fusion]:['福袋','怀表：Type E','怀表：Type Y','震颤耦合'];
 const notes=[];
 for(const result of targets){if(got(result))continue;
  for(const recipe of getRecipes(result)){
   if(recipe.includes(name)){
    const missing=recipe.filter(n=>!got(n));
    if(missing.length===1&&missing[0]===name)notes.push(result+'仅缺此材料');
    else notes.push(result+'尚缺 '+missing.length+' 种材料');
    break;
   }
  }
 }
 return notes.slice(0,2);
}
function shopScore(g){
 const burn=state.team==='burnVideo';let x=teamScore(g);
 const f=state.floor||1;const focus=state.shopFocus;
 if(g.clearOnly)return {score:-9999,status:'卡包通关奖励',note:g.why};
 if(got(g.name))return {score:-999,status:'已拥有',note:'本局已记录获得，不应重复购买。'};
 if(g.group===focus)x+=24;
 if(f<=5&&g.group==='economy')x+=18;
 if(f>=11&&g.group==='economy')x-=43;
 if(f>=11&&g.group==='survival')x+=14;
 if(f>=11&&g.group==='clash')x+=9;
 const warnings=[];
 if(g.trigger==='wide'&&!state.shopFlags.wide){x-=42;warnings.push('尚未确认有多攻击容量/忧郁技能触发');}
 if(g.trigger==='fast'&&!state.shopFlags.fast){x-=28;warnings.push('只有速度领先才能发挥主要拼点收益');}
 if(g.trigger==='crit'&&!state.shopFlags.crit){x-=29;warnings.push('当前未确认稳定暴击');}
 if(g.trigger==='poise'&&!state.shopFlags.poise){x-=26;warnings.push('未确认稳定呼吸法来源');}
 if(g.trigger==='burn'&&!burn){x-=45;warnings.push('当前不是烧伤主体系');}
 if(g.trigger==='dawn'&&(!burn||!lineup().candle)){x-=80;warnings.push('需三黎明上场');}
 if(g.trigger==='thumb'&&(!burn||!lineup().cigar)){x-=80;warnings.push('需三拇指上场');}
 if(g.trigger==='wedge'&&burn){x-=80;warnings.push('不是楔子主轴');}
 if(g.group==='cross'&&!state.shopFlags.cross&&['黑檀胸针','荆棘套索','破碎罗盘'].includes(g.name))warnings.push('属于状态启动件，须配合后续利用饰品');
 if(g.group==='material'&&focus!=='material')x-=15;
 const recipeHints=fusionPurchaseHint(g.name);
 if(recipeHints.length){warnings.push('合成进度：'+recipeHints.join('；'));if(recipeHints.some(x=>x.includes('仅缺此材料')))x+=16;}
 if(g.group==='material'&&!recipeHints.length&&!getRecipes(g.name).length)warnings.push('尚无与当前合成目标匹配的已核对配方');
 if(g.special)warnings.push('通常涉及指定卡包/合成，不能假定普通商店必定出售');
 const pc=R6.priceDecision(x,priceOf(g.name),wallet(),reserve());
 if(pc.flag==='当前经费不够')warnings.push('现有经费不足，不建议刷新购买');
 else if(pc.flag==='购买后低于预留经费')warnings.push('购买后低于预留经费，优先核对合成目标');
 else if(pc.flag==='需输入实际售价与经费')warnings.push('尚未比较售价与预算');
 return {score:pc.score,status:pc.score<=-400?'买不起':pc.score>=85?'高优先':pc.score>=60?'推荐':pc.score>=37?'按需':pc.score>=18?'低优先':'跳过',note:warnings.join('；'),balance:pc.balance};
}
function shopSorted(){return SMART.map(g=>({...g,decision:shopScore(g)})).sort((a,b)=>b.decision.score-a.decision.score)}
function shopQuickPick(){let q=shopSearch.trim().toLowerCase();return shopSorted().filter(g=>!g.clearOnly&&!offers().includes(g.name)&&((q&&[g.name,g.en,g.why].some(v=>String(v).toLowerCase().includes(q)))||(!q&&!g.special))).slice(0,12)}
function shopPickHtml(){const a=shopQuickPick();return a.length?a.map(g=>`<button type="button" class="shopPick" data-shop-add="${escapeHTML(g.name)}">＋ ${escapeHTML(g.name)} <span>${escapeHTML(g.decision.status)}</span></button>`).join(''):'<p class="minor">暂无匹配；可尝试英文名。这份是精选清单，不代表全部饰品。</p>'}
function shopFlagsHtml(){const opts=[['fast','有速度优势'],['wide','能触发大衣／大容量'],['crit','能够稳定暴击'],['poise','稳定呼吸法'],['cross','有跨体系启动条件']];return `<div class="shopFlags">${opts.map(([id,label])=>`<label><input type="checkbox" data-shop-flag="${id}" ${state.shopFlags[id]?'checked':''}>${label}</label>`).join('')}</div>`}
function shopFocusHtml(){return `<div class="shopTabs">${Object.entries(SHOP_FOCUS).map(([id,label])=>`<button type="button" data-shop-focus="${id}" class="${state.shopFocus===id?'chosen':''}">${label}</button>`).join('')}</div>`}
function shopOfferCards(){const picked=offers();if(!picked.length)return '<p class="minor">还没选商品。可在下方搜索，把游戏里实际出现的饰品加入对比。</p>';
 const arr=picked.map(n=>SMART_MAP.get(n)).filter(Boolean).map(g=>({...g,decision:shopScore(g)})).sort((a,b)=>b.decision.score-a.decision.score);
 return arr.map((g,i)=>`<div class="shopOffer"><div class="shopOfferHead"><span class="shopOrder">${i+1}</span>${icon(g.name)?`<span class="shopThumb">${giftImage(g.name)}</span>`:""}<b>${escapeHTML(g.name)}</b><span class="shopStatus">${g.decision.status}</span></div><small>${escapeHTML(SHOP_TYPES[g.group]||g.group)} · ${escapeHTML(g.en)}${g.clearOnly?' · 通关奖励（不可购买）':g.special?' · 特殊来源':''}</small><p>${escapeHTML(g.why)}</p>${g.decision.note?`<p class="shopWarn">${escapeHTML(g.decision.note)}</p>`:''}<div class="r6Price"><label>实际售价 <input type="number" min="0" step="1" data-shop-price="${escapeHTML(g.name)}" value="${escapeHTML(state.shopPrices[priceKey(g.name)]??'')}" placeholder="填价格"></label>${g.decision.balance!==null?`<span>购买后余 ${g.decision.balance}经费</span>`:'<span>录入价格后算预算</span>'}</div><div class="shopActions"><button type="button" data-shop-bought="${escapeHTML(g.name)}">${got(g.name)?'✓ 已获得（撤销）':'✓ 买了／拿到了'}</button><button type="button" data-item="${escapeHTML(g.name)}">详情</button><button type="button" data-shop-remove="${escapeHTML(g.name)}">移除候选</button></div></div>`).join('');
}
// R10: opinionated, compact glanceable list. No form, pricing table or giant gift encyclopedia.
const R10_PICK={
 general:['贵宾卡','金瓮','归途','贪婪之锤','特别合约','灰色大衣','锐利的针与线'],
 burn:['翼形蜡烛','奉纳的雪茄','探戈鸡酱料','枷锁','镇魂'],
 wedge:['白色领巾','黑色三角帽','探戈鸡酱料','枷锁','福袋'],
 pinky:['赤红纠缠的蜘蛛巢','探戈鸡酱料','影织斗笠','枷锁','紧急授予型搜查官徽章']
};
function r10Tag(g){
 if(got(g.name))return {kind:'owned',label:'✓ 已有'};
 if(g.clearOnly)return {kind:'notshop',label:'通关奖励'};
 if(g.special||g.group==='material'||g.name==='枷锁')return {kind:'special',label:'卡包／合成'};
 if(g.trigger==='wide'&&!state.shopFlags.wide)return {kind:'conditional',label:'需要触发'};
 if(g.trigger==='crit'&&!state.shopFlags.crit)return {kind:'conditional',label:'稳定暴击'};
 if(g.trigger==='poise'&&!state.shopFlags.poise&&state.team==='burnVideo')return {kind:'conditional',label:'需要呼吸'};
 if(g.trigger==='fast'&&!state.shopFlags.fast)return {kind:'conditional',label:'速度优势'};
 return {kind:'buy',label:'留意购买'};
}
function r10ShopCards(names,max){return names.filter(n=>SMART_MAP.has(n)).slice(0,max).map(n=>{
 const g=SMART_MAP.get(n),tag=r10Tag(g);const hint=tag.kind==='special'||tag.kind==='notshop'?'不是普通商店必售 · 按卡包／合成取得':tag.kind==='conditional'?'满足条件再考虑，不必强求':'实际刷出且价格合适时考虑';
 return `<div class="r10GiftRow"><span class="r10GiftIcon">${giftImage(n)}</span><div class="r10GiftInfo"><div class="r10GiftHead"><b>${escapeHTML(n)}</b><small class="r10Tag ${tag.kind}">${escapeHTML(tag.label)}</small></div><p>${escapeHTML(g.why)}</p><small class="r10GiftHint">${escapeHTML(hint)}</small></div><button type="button" class="r10Got" data-owned-gift="${escapeHTML(n)}" title="${got(n)?'取消已拥有':'记为已拿到'}" aria-pressed="${got(n)}">${got(n)?'✓':'○'}</button></div>`;
 }).join('');}
// R11 image-first reference: the user's three MD8 ranking charts, with original positions retained.
const R11_CATEGORIES={general:'通用体系（General）',keywordless:'无关键词（Keywordless）',optional:'条件适用（Optional）'};
const R11_RANKS={recommend:'优先争取',good:'有就不错',low:'低优先级'};
let r11Category='general',r11Rank='recommend',r11Tier='3';
function r11TierList(){return `<div class="r11Filters">${Object.entries(R11_CATEGORIES).map(([k,v])=>`<button type="button" data-r11-category="${k}" class="${r11Category===k?'chosen':''}">${escapeHTML(v)}</button>`).join('')}</div><div class="r11Filters">${Object.entries(R11_RANKS).map(([k,v])=>`<button type="button" data-r11-rank="${k}" class="${r11Rank===k?'chosen':''}">${escapeHTML(v)}</button>`).join('')}</div><div class="r11Filters r11Tiers">${[['1','I'],['2','II'],['3','III'],['4','IV'],['extra','EX']].map(([k,v])=>`<button type="button" data-r11-tier="${k}" class="${r11Tier===k?'chosen':''}">${v}</button>`).join('')}</div>`;}
function r11Chart(){const src=`./assets/tier-guide/${r11Category}-${r11Rank}-${r11Tier}.webp`;
 return `<div class="panelCard r11Panel"><b>★ 饰品优先级 · 图示速查</b><p>按你提供的 MD8 图表：<b>Recommend ＞ Good to have ＞ Low Priority</b>。按分类、稀有度快速定位图标。</p>${r11TierList()}<div class="r11Image"><img src="${src}" alt="${escapeHTML(R11_CATEGORIES[r11Category])} · ${escapeHTML(R11_RANKS[r11Rank])} · ${r11Tier}级饰品图标"></div><small class="minor">${escapeHTML(R11_CATEGORIES[r11Category])} · ${escapeHTML(R11_RANKS[r11Rank])} · ${r11Tier==='extra'?'EX':r11Tier+'级'}。原图按位置裁切，不重新猜测图标名称；不代表这些饰品一定会在普通商店出售。</small><p class="r11Attribution">制表：ActualAubrey（Steam，2026-10-19 更新） · <a class="sourceLink" href="https://steamcommunity.com/sharedfiles/filedetails/?id=3616067063" target="_blank" rel="noopener">原攻略与说明 ↗</a></p></div>`;
}
function r11Summary(){return `<div class="panelCard r11Summary"><b>★ 图示榜单 · 快速判断</b><p><strong>优先争取</strong> ＞ <strong>有就拿</strong> ＞ 低优先级；先判断是否可触发，再决定是否花钱。</p><div class="r11Tips"><p><b>高层保命：</b>枷锁（Bridle）；<b>通用成长：</b>缘分碎片（Piece of Relationship）。</p><p><b>有速度优势：</b>探戈鸡酱料；<b>有强群攻 E.G.O：</b>锐利的针与线。</p><p><b>有忧郁／多攻击容量技能：</b>灰色大衣可考虑；不满足触发条件就不要硬买。</p></div><button type="button" data-r11-open="1">查看三类饰品图示排行 ›</button><small class="minor">图表评的是饰品价值，不是普通商店货架。限定包奖励与合成品不能靠盲刷商店获取。</small></div>`;}
function r10QuickShop(){
 const early=state.floor<=5, late=state.floor>=11,burn=state.team==='burnVideo';
 const first=early?['贵宾卡','金瓮','归途','贪婪之锤']:late?['归途','特别合约','灰色大衣','锐利的针与线']:['贵宾卡','金瓮','归途','贪婪之锤'];
 const secondary=late?['锐利的针与线','特别合约','明镜止水']:['灰色大衣','锐利的针与线','特别合约'];
 const targets=burn?R10_PICK.burn:isPinky()?R10_PICK.pinky:SOLO()?(window.MD_TEAM_PICKS[state.team].S||[]).slice(0,5):R10_PICK.wedge;
 const conditional=burn?secondary:late?['锐利的针与线','灰色大衣','明镜止水']:secondary;
 return `<div class="panelCard r10ShopIntro"><div class="r10ShopTitle"><b>🛒 商店速看 · ${TEAM_SHORT[state.team]||''} · 第 ${state.floor||'开局'} 层</b></div><p>不用填价格和挑商品：优先看列表，游戏里刷到再决定。✓ 可记本局已有。<b>列表并不保证普通商店会出售。</b></p></div>
 ${r11Summary()}
 <div class="panelCard r10ShopGroup"><b>① 实用优先 · 见到再买</b><div>${r10ShopCards(first,3)}</div></div>
 <div class="panelCard r10ShopGroup"><b>② 满足条件再拿</b><div>${r10ShopCards(conditional,2)}</div></div>
 <div class="panelCard r10ShopGroup"><b>③ 本队核心 · 卡包／合成</b><p class="minor">这里是本队目标，不等于普通商店商品。</p><div>${r10ShopCards(targets,2)}</div></div>
 <div class="r10More"><button type="button" data-r10-advanced="1">查看高级商店对比（可选）</button><button type="button" data-open-shop-guide="1">查看更多推荐饰品</button></div>`;
}
function advancedShopWidget(){return `<div class="panelCard"><b>🛒 商店：只比较眼前出现的饰品</b><p>选出商店中实际看见的商品，再根据当前阵容、楼层及需求排序。手动勾选，不读取游戏画面。<b>不是固定 T0 排行榜。</b></p><div class="shopFocusTitle">你现在最缺什么？</div>${shopFocusHtml()}${shopFlagsHtml()}<div class="r6Wallet"><label>当前经费<input type="number" id="shopWallet" inputmode="numeric" min="0" placeholder="手动输入" value="${escapeHTML(state.shopWallet[walletKey()]??'')}"></label><label>预留经费<input type="number" id="shopReserve" inputmode="numeric" min="0" placeholder="0" value="${escapeHTML(state.shopReserve[walletKey()]??'')}"></label></div><div class="shopCompare"><div class="r6Row"><b>第 ${state.floor||'开局'} 层实际商店（${offers().length}）</b><button type="button" data-shop-clear="1">清空本层</button></div>${shopOfferCards()}</div><div class="shopSearch"><label>添加商店里实际出现的商品</label><input id="shopGiftSearch" type="search" value="${escapeHTML(shopSearch)}" placeholder="输入中文或英文名，例如 金瓮"><div id="shopSuggestions">${shopPickHtml()}</div></div><p class="minor">售价与经费均由你按游戏内实际数值填写；未填时只按实用性排序。切换楼层会自动切换本层候选，不再把上一层商品当成现货。</p><button type="button" data-open-shop-guide="1" class="chipButton">查看通用／跨体系实用清单 ›</button></div>`}
function shopWidget(){return r10QuickShop();}
function shopGuideList(){const all=shopSorted().filter(g=>(shopCategory==='all'||g.group===shopCategory||(shopCategory==='core'&&g.group==='core')));return all.map(g=>`<div class="shopGuideRow">${icon(g.name)?`<span class="shopThumb">${giftImage(g.name)}</span>`:""}<b>${escapeHTML(g.name)}</b><span class="shopStatus">${g.decision.status}</span><small>${escapeHTML(g.en)} · ${escapeHTML(SHOP_TYPES[g.group])}${g.clearOnly?' · 通关自动奖励（不可购买）':g.special?' · 限定/合成':''}</small><p>${escapeHTML(g.why)}</p>${g.decision.note?`<p class="shopWarn">${escapeHTML(g.decision.note)}</p>`:''}<div class="shopActions">${g.clearOnly?'<span class="minor">仅可打包获得</span>':`<button type="button" data-shop-add="${escapeHTML(g.name)}">＋ 加入商店对比</button>`}<button type="button" data-shop-bought="${escapeHTML(g.name)}">${got(g.name)?'✓ 已有':'记为已得'}</button><button type="button" data-item="${escapeHTML(g.name)}">详情</button></div></div>`).join('');}
function shopGuidePanel(){return `<div class="panelCard"><b>★ 全体系实用饰品 · 精选 ${SMART.length} 件</b><p>根据烧震／楔子呼震的触发条件、楼层及当前需求调整优先级。通用收益和跨体系配合也参与判断，只有能利用的效果才值得买。</p>${shopFocusHtml()}${shopFlagsHtml()}<div class="shopTabs">${Object.entries(SHOP_TYPES).map(([k,v])=>`<button type="button" data-shop-category="${k}" class="${shopCategory===k?'chosen':''}">${v}</button>`).join('')}</div><p class="minor">名单同时包含少数卡包奖励／合成目标，它们不属于普通商店购买对象。评分是规则性建议，游戏内效果优先。</p></div><div id="shopGuideRows">${shopGuideList()}</div><div class="panelCard"><b>推荐依据</b><p>参考攻略、通用饰品联动与游戏内触发说明；按队伍状态计算而非盲目使用固定 T0。</p><p><a class="sourceLink" href="https://limbus.eldritchtools.com/universal" target="_blank" rel="noopener">通用／跨体系参考 ↗</a></p><p><a class="sourceLink" href="https://steamcommunity.com/sharedfiles/filedetails/?id=3616067063" target="_blank" rel="noopener">MD8 实用礼物建议 ↗</a></p></div>`}
function shopRepaint(){if(currentRef?.kind==='shopGuide')renderReference();update()}
function runTracker(){const core=CORE_GOALS[state.team]||[];
 const done=core.filter(got).length;
 const selected=activePack();
 const hist=state.completedPacks[state.team]||[];
 return `<div class="panelCard"><div class="trackSummary"><b>本局进度 · ${done}/${core.length} 项核心饰品</b><span class="minor">${escapeHTML(TEAM_SHORT[state.team]||'')} · 第${state.floor||0}层</span></div><p>自己勾选已经拿到的饰品；关闭软件后会保存在这台电脑上。游戏里不一定能获得全部目标。</p></div>
 <div class="panelCard"><b>本趟重要饰品</b>${trackButtons(core)}</div>
 <div class="panelCard"><b>当前卡包：${escapeHTML(selected||'尚未选择')}</b><p>${selected?escapeHTML(packStatus(selected).label):'先在「卡包」选择实际出现的卡包'}</p>${selected?`<button type="button" data-finish-pack="${escapeHTML(selected)}" class="chipButton ${finished(selected)?'done':''}">${finished(selected)?'✓ 已记为通关（再点撤销）':'✓ 本包打完了'}</button>`:''}<p class="minor">已完成卡包：${hist.length?escapeHTML(hist.join('、')):'暂无'}</p></div>
 <div class="panelCard"><b>常用固定合成缺口</b><p>仅依据你手动标记的材料；不代表实际已拥有。</p></div>${fusionProgress()}
 <div class="panelCard"><b>新的一趟</b><p>只清空本队已拿饰品和已打卡包，不删除攻略与另一队记录。</p><button type="button" data-reset-run="1" class="resetRun">清空本队本局记录…</button></div>`;
}

let refStack=[];let currentRef=null;
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}}
const A2ZH={
 'Emergency Investigator Badge':'紧急授予型搜查官徽章',
 'Hot ‘n Juicy Drumstick':'火热多汁琵琶腿',
 'Pocket Watch - Type L':'怀表：Type L',
 'Pocket Watch - Type E':'怀表：Type E',
 'Pocket Watch - Type Y':'怀表：Type Y',
 'Pocket Watch - Type P':'怀表：Type P',
 'Haunted Shoes':'鬼附鞋','Frozen Cries':'冰封的哀嚎','Hoarfrost Footprint':'霜冻足迹',
 'Spicebush Branch':'山茶花枝','Ragged Umbrella':'破损的雨伞','Broken Glasses':'破碎的眼镜',
 'Unmailed Letter':'未寄出的信','Spicebush, Glasses, and Mailed Letter':'山茶花、眼镜和送达的信'
};
const ALIAS={
 '鸡腿肉':'火热多汁琵琶腿','火热多汁琵琶腿（俗称鸡腿肉）':'火热多汁琵琶腿',
 '震颤怀表':'怀表：Type L','时间杀人时间专属怀表':'怀表：Type L','怀表':'怀表：Type L',
 '紧急授予型搜查官徽章':'紧急授予型搜查官徽章','影织斗笠':'影织斗笠','迎击斗笠':'影织斗笠',
 '白领巾':'白色领巾','黑帽':'黑色三角帽','鸡酱':'探戈鸡酱料',
 '金瓮':'金瓮','贵宾卡':'贵宾卡'
};
const EXTRAS={
 '鬼附鞋':['Haunted Shoes',''],
 '冰封的哀嚎':['Frozen Cries',''],
 '霜冻足迹':['Hoarfrost Footprint',''],
 '归途':['Homeward',''],
 '灰色大衣':['Grey Coat',''],
 '未孵化的火种':['Unhatched Embers',''],
 '锐利的针与线':['Sharp Needle & Thread',''],
 '山茶花枝':['Spicebush Branch',''],
 '破损的雨伞':['Ragged Umbrella',''],
 '破碎的眼镜':['Broken Glasses',''],
 '未寄出的信':['Unmailed Letter',''],
 '山茶花、眼镜和送达的信':['Spicebush, Glasses, and Mailed Letter','']
};
const DESCR={
 '翼形蜡烛':['三黎明编队的重点饰品，强化黎明相关机制。','解放的暴怒'],
 '奉纳的雪茄':['拇指队阵营饰品，强调至少三名拇指实际上场。','教材'],
 '白色领巾':['楔子奥提斯连携启动所需的胜机支持。','黎明后贯穿而来之楔'],
 '黑色三角帽':['楔子呼震专属，配合震颤引爆与拍手啪啪。','黎明后贯穿而来之楔'],
 '怀表：Type L':['震颤队关键怀表，改善特定技能的威力与伤害。','时间杀人时间复刻／固定合成'],
 '怀表：Type P':['震颤关键词怀表，拼点及特殊触发效果。','时间杀人时间复刻／固定合成'],
 '震颤耦合':['震颤合成饰品，要求相应关键词人数才能完整发挥。','固定合成'],
 '探戈鸡酱料':['第2层地狱鸡优先争取的泛用高性价比饰品。','地狱鸡'],
 '火热多汁琵琶腿':['早期伤害补强，出自地狱鸡相关内容。','地狱鸡'],
 '贵宾卡':['购买E.G.O饰品时降低经费消耗，越早入手越有经济收益。','起始饰品观测／商店'],
 '归途':['进战时为出战单位回复生命，提高高层容错。','泛用商店／对应掉落'],
 '灰色大衣':['符合攻击重量／属性条件时提供回血及输出加成。','泛用收益'],
 '霜冻足迹':['沉沦辅助饰品，有利于降低敌方拼点压力；非烧震必备。','固定合成'],
 '齿轮碎片':['是可能获取的E.G.O饰品，不能把它当固定合成的成品。','由子弹画下的句点'],
 '镇魂':['烧伤高阶合成目标，凑齐材料后才建议投入。','固定合成'],
 '福袋':['呼吸法拼点强化，生效条件与出战关键词人数有关。','固定合成'],
 '山茶花枝':['花信两阶段合成的前置材料。','落花'],
 '破碎的眼镜':['特殊拼点效果及花信材料。','无改变者'],
 '未寄出的信':['山茶花后续组合的中间产物。','固定合成'],
 '紧急授予型搜查官徽章':['救命效果依赖指定出战顺位；请核实出战次序。','时间杀人时间复刻'],
 '拍手啪啪！':['与黑色三角帽的震颤联动可强化高层伤害。','血腥味'],
 '精心分类的药材':['楔子连携追击补强，效果依赖具体身份与技能。','黎明后贯穿而来之楔'],
 '银色的表壳':['怀表固定配方素材，先保留。','时间杀人时间复刻'],
 '褪色的表壳':['怀表固定配方素材，先保留。','时间杀人时间复刻'],
 '蚀刻的指针':['怀表固定配方素材，先保留。','时间杀人时间复刻'],
 '锈蚀的指针':['怀表固定配方素材，先保留。','时间杀人时间复刻']
};
const RANK={
 burnVideo:[['翼形蜡烛','核心'],['奉纳的雪茄','核心'],['怀表：Type E','核心'],['怀表：Type Y','核心'],['震颤耦合','合成'],['探戈鸡酱料','早期'],['贵宾卡','经济'],['归途','恢复'],['紧急授予型搜查官徽章','保命'],['灰色大衣','条件回复'],['火热多汁琵琶腿','早期'],['镇魂','烧伤'],['霜冻足迹','可选']],
 pinkyVideo:[['赤红纠缠的蜘蛛巢','核心'],['影织斗笠','核心'],['骑士的自尊','核心'],['量产型K公司安瓿','高层'],['燃烧的命运','高层'],['探戈鸡酱料','早期'],['火热多汁琵琶腿','早期'],['灰色星座的加护','生存'],['枷锁','生存'],['紧急授予型搜查官徽章','保命'],['贵宾卡','经济'],['为了指挥官','高层']],
 wedgeVideo:[['白色领巾','核心'],['黑色三角帽','核心'],['怀表：Type E','核心'],['怀表：Type Y','核心'],['拍手啪啪！','连携'],['福袋','合成'],['震颤耦合','合成'],['探戈鸡酱料','早期'],['归途','恢复'],['紧急授予型搜查官徽章','保命'],['贵宾卡','经济'],['精心分类的药材','配套'],['霜冻足迹','可选']]
};
const EXTRA_RECIPES={
 '怀表：Type E':[['银色的表壳','锈蚀的指针']],
 '怀表：Type Y':[['褪色的表壳','蚀刻的指针']],
 '霜冻足迹':[['鬼附鞋','冰封的哀嚎']],
 '未寄出的信':[['破损的雨伞','破碎的眼镜']],
 '山茶花、眼镜和送达的信':[['山茶花枝','未寄出的信']],
 '壮观':[['锈蚀的刀柄','破碎的刀刃']], // limbus-kb 合成配方（卡包“肉斩骨断”）
 '不动':[['锈蚀的刀柄','损坏的刀刃']]
};
// R112 提速：饰品资料加载后不再变，查过的名字记下来（以前换一层要把 101 件饰品从头找约 2 万次）
function canonical(n){const m=canonical.m||(canonical.m=new Map());let v=m.get(n);if(v===undefined){v=canonicalRaw(n);m.set(n,v)}return v}
function english(n){const m=english.m||(english.m=new Map());let v=m.get(n);if(v===undefined){v=englishRaw(n);m.set(n,v)}return v}
function canonicalRaw(n){const a=({'怀表：Type E':'怀表：Type E','怀表：Type Y':'怀表：Type Y','地狱蝶之梦':'地狱蝶之梦','破碎罗盘':'破碎罗盘'})[n]||ALIAS[n]||n;const local=(KNOW.gifts||[]).find(g=>g.english&&g.english.toLowerCase()===String(a).toLowerCase());return local?.name||({'科米的小小礼物':'可米的小小礼物'})[a]||a}
function englishRaw(n){n=canonical(n);if(META[n]?.english)return META[n].english;return Object.entries(A2ZH).find(([,v])=>v===n)?.[0]||Object.entries(AUDIT.zh||{}).find(([,v])=>v===n)?.[0]||EXTRAS[n]?.[0]||window.MD_KB_EN?.[n]||''}
function originIcon(n){n=canonical(n);const en=english(n);return META[n]?.image||EXTRAS[n]?.[1]||(AUDIT.img||{})[en]||META[n]?.wikiImage||IMAGE_CATALOG.gifts?.[n]?.remote||''}
function imageLocalFor(n){const m=META[canonical(n)];const zh=m?.external?m.zh:'';const path=IMAGE_CATALOG.gifts?.[zh]?.cache||'';return path.startsWith('./assets/gifts/')?path:''}
// R18：资料库里有 wiki.gg 核实过的图片地址，优先于旧的猜测地址
function kbImg(n){const en=english(n);return (en&&KB_LOOKUP(en)?.img)||''}
const packKeyNorm=s=>String(s||'').replace(/[\s·]/g,'');const KB_PACK_IMG=Object.fromEntries(Object.entries(window.MD_KB_PACKS||{}).map(([k,v])=>[packKeyNorm(k),v]));
function kbPackImg(n){return KB_PACK_IMG[packKeyNorm(n)]||''}
function wikiGiftImg(n){return window.MD_WIKI_IMG?.gifts?.[n]||''}
function icon(n){n=canonical(n);const c=IMAGE_CATALOG.gifts?.[n];return wikiGiftImg(n)||kbImg(n)||(c?.cache?.startsWith('./assets/')?c.cache:'')||imageLocalFor(n)||originIcon(n)||c?.remote||(english(n)?'https://limbuscompany.wiki.gg/wiki/Special:FilePath/'+encodeURIComponent(english(n).replaceAll(' ','_')+'_Gift.png'):'')}
function packOrigin(n){return (window.MD_WIKI_PACK_IMG?.(n))||kbPackImg(n)||video().packs?.[n]||IMAGE_CATALOG.packs?.[n]?.original||IMAGE_CATALOG.packs?.[n]?.remote||''}
function packIcon(n){return (window.MD_WIKI_PACK_IMG?.(n))||IMAGE_CATALOG.packs?.[n]?.cache||packOrigin(n)}
window.MD_IMAGE_RETRY=(el)=>{const backup=el.dataset.backup||'';if(!el.dataset.retried&&backup&&backup!==el.src){el.dataset.retried='1';el.src=backup;return}el.onerror=null;const span=document.createElement('span');span.className='r13Missing';span.textContent='缺图';span.title=(el.alt||'')+'：原图未缓存或网址不可访问';el.replaceWith(span)};
function link(n){return `<button type="button" class="textLink" data-item="${escapeHTML(canonical(n))}">${escapeHTML(n)}</button>`}
function info(n){return META[canonical(n)]||{};}
function smallMeta(n){const x=info(n);return `${x.category||'属性待核对'} · ${x.tierVerified?x.tier+'级':'未匹配'}`;}
function giftImage(n){const url=icon(n),fallback=kbImg(n)||originIcon(n);return url?`<img src="${escapeHTML(url)}" data-backup="${escapeHTML(fallback)}" alt="${escapeHTML(n)}游戏饰品图片" loading="lazy" onerror="window.MD_IMAGE_RETRY(this)">`:'<span class="r13Missing" title="未确认独立游戏饰品图片">缺图</span>'}
function getRecipes(n){n=canonical(n);const en=english(n);const found=[];for(const arr of (AUDIT.recipes?.[en]||[]))if(Array.isArray(arr))found.push(arr.map(z=>A2ZH[z]||AUDIT.zh?.[z]||z));return [...found,...(EXTRA_RECIPES[n]||[])];}
function source(){return STORE[state.team]?.[state.floor]||null}
function packKey(){
 return (state.team==='burnVideo'?[state.team,state.burnLineup,state.burnOpening,state.burnObservedCandle,state.burnLetter].join(':'):state.team)+':'+state.floor;
}
const CANDLE_PACKS=['解放的暴怒','盛火时节'];
const BURN_ROUTES=window.MD_BURN_ROUTES;
function burnPlan(){
 const flower=state.burnLetter&&state.burnOpening!=='branch'&&!(state.r12Prediction||[]).includes('山茶花枝');
 const first={shoes:'无法去爱',cries:'自动工厂'}[state.burnOpening]||'信仰与侵蚀';
 const early=[first,'地狱鸡',flower?'落花':'由子弹画下的句点',flower?'由子弹画下的句点':'憎恶与绝望'];
 const middle=[
   '2号线',
   ...(needsCandle()?['盛火时节']:[]),
   '教材','LCB定期体检复刻',
   ...(state.burnLineup==='thumb'?['琥珀色的黄昏']:[]),
   ...(state.burnLetter&&!(state.r12Prediction||[]).includes('破碎的眼镜')?['无改变者']:[]), /* R54：观测了破碎的眼镜就不用去无改变者（证据 01-003 / 06-042） */
   ...(state.burnLineup==='fallback'?['黎明后贯穿而来之楔']:[]),
   '深夜清扫复刻','经验记忆','20区的奇迹复刻'
 ];
 // R156：作者“观测红色流苏，只要去经验记忆就能合本国剑谱”——观测了就保证经验记忆排得进去，被挤掉的是同一批里靠后的包
 let mid=middle.slice(0,5);
 if((state.r12Prediction||[]).includes('红色流苏')&&!mid.includes('经验记忆')){const drop=['20区的奇迹复刻','深夜清扫复刻','黎明后贯穿而来之楔','2号线'].find(x=>mid.includes(x));/* R158：山茶花枝也观测时无改变者占了一格：2号线提前到第4层（作者：卡包紧张，可第四层直接开始后续核心包），空出来的一格给经验记忆 */if(drop==='2号线')early[3]=drop;if(drop)mid=mid.map(x=>x===drop?'经验记忆':x)}
 return [...early,...mid,'时间杀人时间复刻',
   '插翅虎','身负重担者们','仲春夜之梦2','血腥味','永劫的枷锁'];
}
function burnRecommendation(){
 const pack=burnPlan()[state.floor-1];
 const reasons={
   '信仰与侵蚀':'拿血红鬃毛；若看到优质经济礼物，也可换经济包。',
   '2号线':'优先枷锁。',
   '盛火时节':'三黎明缺翼形蜡烛；也可换解放的暴怒。',
   '教材':'三拇指优先雪茄；不足三拇指时按通用收益和红领带选。',
   'LCB定期体检复刻':'拿四件烧伤礼物。',
   '琥珀色的黄昏':'亡命之徒 8 人档路线，先确认子弹技能条件。',
   '时间杀人时间复刻':'优先完成E型和Y型双表。'
 };
 return [pack,reasons[pack]||BURN_ROUTES[pack]?.goal||'按本包目标补强。'];
}
function burnRecommendationText(){
 const [pack,detail]=burnRecommendation();
 return pack?pack+' · '+detail:detail;
}
function packCandidates(){
 const featured=state.team==='burnVideo'?burnRecommendation()[0]:'';
 const packs=[...new Set([...(featured?[featured]:[]),...(source()?.packs||[])])];
 const allowed=packs.filter(name=>floorAllowed(name)!==false);
 // Never let the old fixed video floor order silently override the current opening's route.
 // Only demote a planned pack if all team-specific goals have already been recorded as obtained.
 const plannedComplete=featured&&packTargets(featured).length>0&&packTargets(featured).every(got);
 const ranked=allowed.map((name,index)=>({name,index})).sort((a,b)=>packScore(b.name,b.index)-packScore(a.name,a.index)).map(x=>x.name);
 if(featured&&allowed.includes(featured)&&!plannedComplete&&!finished(featured))return [featured,...ranked.filter(n=>n!==featured)];
 return ranked;
}
function activePack(){
 if(state.team==='burnVideo'){const chosen=state.packChoice['route-v2:'+packKey()];return chosen&&floorAllowed(chosen)!==false?chosen:packCandidates()[0]||'';}
 return state.packChoice[packKey()]||(state.team==='burnVideo'&&state.burnLineup==='dawn'?state.packChoice['burnVideo:'+state.floor]:'')||(state.team==='burnVideo'?'':packCandidates()[0]||'');
}
function packGuide(){
 const pack=activePack(), guide=PACKAGE_INFO[pack];
 if(state.team!=='burnVideo')return guide||null;
 if(pack==='琥珀色的黄昏')return {goal:lineup().amber,shop:'先检查阵容能触发的子弹相关礼物，再分配经费。'};
 if(CANDLE_PACKS.includes(pack)&&!needsCandle())return {
   ...guide, goal:lineup().candle?'已观测翼形蜡烛，可省这个包位。':'两黎明阵容可省这个包位。',
   priorityNode:'已进入时按地图选择安全路线。', event:'按当前可见奖励选择。',
   combat:'选择能稳打的战斗。', shop:'优先当前可用的回复、烧伤或震颤饰品。', gifts:[],warning:''
 };
 if(pack==='教材'&&!lineup().cigar)return {
   ...guide, goal:'优先检查红领带、灼热之锤；雪茄仅有通用收益。',
   priorityNode:'优先适用的本包专属奖励。',shop:'按当前阵容的触发条件购买。',gifts:guide.gifts.filter(x=>x!=='奉纳的雪茄'),
   warning:'当前补位阵容达不到三拇指条件。'
 };
 if(pack==='憎恶与绝望')return {
   ...guide,goal:'为攻略里的「翅膀」考虑此包。已观测到翅膀时可考虑换包。',
   shop:'从当前可见礼物中选能生效的增益。',gifts:[]
 };
 const route=BURN_ROUTES[pack];
 if(!route)return guide||null;
 return {...guide,...route, ...(pack==='插翅虎'?{goal:route.goal+' 当前一号位：'+burnLead()+'。'}:{})};
}
function packComparison(){
 const picked=packOffers(),pool=candidateNames().filter(n=>floorAllowed(n)!==false);
 const ordered=picked.map(n=>({name:n,score:packScore(n,0)})).sort((a,b)=>b.score-a.score);
 return `<div class="panelCard r6Hero"><b>◈ 本层实际出现的卡包 · 最多 5 个</b><p>先录入游戏里实际刷出的候选，才会给出本层优先顺序；没有录入时，下方仅是攻略路线参考。</p><div class="r6Choices">${picked.map(n=>`<button type="button" data-remove-pack-offer="${escapeHTML(n)}">${escapeHTML(n)} ×</button>`).join('')||'<small>未记录实际候选</small>'}</div><label class="r6Field">添加候选卡包 <select id="packCandidateAdd"><option value="">选择实际看见的卡包…</option>${pool.filter(n=>!picked.includes(n)).map(n=>`<option value="${escapeHTML(n)}">${escapeHTML(n)}${floorAllowed(n)===null?'（楼层待核）':''}</option>`).join('')}</select></label><div class="r6Toggle"><button data-pack-priority="safe" class="${state.packPriority==='safe'?'chosen':''}">稳妥通关</button><button data-pack-priority="gifts" class="${state.packPriority==='gifts'?'chosen':''}">补齐目标饰品</button></div>${state.floor>=11?`<p class="r8Context">高层比较参考你在「制约」页记录的风险选项；风险提示来自可核实的敌人机制，尚未核实的包将标记「机制待核」，绝不视作低风险。</p>`:''}${ordered.length?`<div class="r6Compare">${ordered.map((c,i)=>{const a=PACKAGE_INFO[c.name]?.audit||{},t=packTargets(c.name),missing=t.filter(g=>!got(g)),r=R6.judgePack({name:c.name,floor:state.floor,team:state.team,missing,finished:finished(c.name),already:!!t.length&&!missing.length,kind:a.kind,safe:state.packPriority==='safe',battle:a.battle,known:!!a.kind});return `<div class="r6Result"><b>${i+1}. ${escapeHTML(c.name)}</b><span>${Math.round(c.score)} 参考分</span><p>${escapeHTML(r.reason)}</p>${state.floor>=11?(()=>{const x=R8.judge(c.name,{floor:state.floor,flags:state.r7Flags,history:state.r7History[state.team],team:state.team,safe:state.packPriority==='safe'});return `<p class="r8Danger ${x.known?'':'r8Unknown'}"><b>战斗风险：${escapeHTML(x.label)}</b> · ${escapeHTML(x.reason)}</p>`})():''}<button type="button" data-pack="${escapeHTML(c.name)}">选择此包 ›</button></div>`}).join('')}</div><p class="minor">参考分是透明的取舍规则，并非游戏强度或 BOSS 官方危险评分；敌方技能与制约仍需现场确认。</p>`:''}</div>`;
}
function verifiedPackPanel(){
 const a=PACKAGE_INFO[activePack()]?.audit;if(!a)return '';
 const source=escapeHTML(a.source||'');
 const label=a.kind==='通关必得'?'通关自动获得':a.kind==='无已确认固定礼物'?'未列出固定通关饰品':a.kind==='待核实'?'奖励未充分核实':'卡包限定池（并非全部保底）';
 return `<div class="panelCard"><b>✓ 卡包资料核对 · ${escapeHTML(label)}</b><p>${escapeHTML(a.floors)}${a.battle?' · '+escapeHTML(a.battle):''}</p><p>${escapeHTML(a.notes)}</p><details><summary>查看该包完整限定饰品／通关奖励（${a.pool?.length||0}）</summary><p>${escapeHTML((a.pool||[]).join('、')||'未确认具体固定饰品')}</p><p class="minor">英文名称用于避免未经确认的中文译名；限定池不代表每一件在本趟必得。</p></details><p><a class="sourceLink" href="${source}" target="_blank" rel="noopener">查看卡包数据与获取规则 ↗</a></p></div>`;
}
function activeGifts(){
 const guide=packGuide();
 return state.team==='burnVideo'?(guide?.gifts||[]):(guide?.audit?(guide.gifts||[]):guide?.gifts?.length?guide.gifts:source()?.gifts||[]);
}
function routeText(field,fallback){
 if(state.team==='burnVideo'&&!activePack())return field==='goal'?source()?.goal:'先选本层实际卡包';
 const guide=packGuide();
 if(guide?.[field])return guide[field];
 if(state.team!=='burnVideo')return fallback;
 return field==='shop'?'检查当前商店，先补能触发的体系礼物或回复。':'按游戏内当前卡包的节点和奖励选择。';
}
function selectPack(n){if(!n||floorAllowed(n)===false)return;state.packChoice[(state.team==='burnVideo'?'route-v2:':'')+packKey()]=n;state.stage='map';state.expanded=true;update();}
function video(){return VIDEO[state.team]||{packs:{},floors:[]}}
function setAlpha(x){state.opacity=Math.max(65,Math.min(100,Number(x)||94));document.documentElement.style.setProperty('--alpha',String(state.opacity/100));$('opacity').value=String(state.opacity);}
function summary(){
 const d=source(),v=video(),i=state.floor,stage=state.stage;
 if(i===0){
   if(stage==='shop')return {label:'开局 · 商店助手',cmd:'筛选值得买的通用与体系饰品',sub:'手动添加眼前商品；可以提前规划',image:icon('贵宾卡')};
   const burn=state.team==='burnVideo';
   if(burn)return {label:'开局 · 选择阵容',cmd:lineup().label,sub:'一号位 '+burnLead()+' · 展开查看配队与观测',image:icon(needsCandle()?'翼形蜡烛':'奉纳的雪茄')};
   return {label:'开局 · 直接照做',cmd:'三楔子＋黎明／呼震补位',sub:'起手呼吸／震颤；优先白色领巾',image:icon('白色领巾')};
 }
 if(!d)return {label:'数据缺失',cmd:'本层没有可靠资料',sub:'请切换回完整攻略查看',image:''};
 if(stage==='packs')return {label:`第 ${i} 层 · 选卡包`,cmd:activePack()?('当前：'+activePack()):'选择实际刷出的卡包',sub:packOffers().length?'已录入 '+packOffers().length+' 个实际候选 · 点击比较':'尚未录入实际候选；当前仅是预设路线',image:packIcon(activePack())||''};
 if(stage==='tips')return {label:`第 ${i} 层 · 实战攻略补充`,cmd:'已整理 '+R9.cards.length+' 条可执行要点',sub:'按队伍、楼层及需求筛选，点击查看依据',image:icon('枷锁')};
 if(stage==='track')return {label:`第 ${i} 层 · 本局记录`,cmd:`已记 ${CORE_GOALS[state.team].filter(got).length} 件重点饰品`,sub:'勾选自己实际获得的饰品；手动记录卡包是否打过',image:icon(CORE_GOALS[state.team].find(x=>!got(x))||CORE_GOALS[state.team][0])};
 if(stage==='map')return {label:`第 ${i} 层 · 走地图`,cmd:routeText('priorityNode',d.map||d.goal),sub:activePack()+' · '+routeText('goal',d.goal),image:packIcon(activePack())||''};
 if(stage==='gifts')return {label:`第 ${i} 层 · 找饰品`,cmd:`优先：${activeGifts()[0]||'按实际卡包查找'}`,sub:activePack()+' · '+(activeGifts()||[]).slice(1,3).join(' · '),image:icon(activeGifts()[0])};
 if(stage==='shop')return {label:`第 ${i} 层 · 商店`,cmd:routeText('shop',d.shop?.[0]||'先找核心饰品'),sub:activePack()+' · 需要时展开买卖与合成',image:icon(activeGifts()[0])};
 if(stage==='trial')return {label:`第 ${i} 层 · 制约`,cmd:i===15?'最终层：通关结算':i===10?'先选择 11–15 层制约目标':state.floor>=11?'已记录制约 '+R7.total(state.r7History?.[state.team]||{})+' 分':'层末试炼：谨慎选择',sub:state.floor>=11?'点击查看本层实际可选词条及风险':'优先避免直接提高敌方拼点强度',image:''};
 return {label:'指令',cmd:d.goal,sub:'',image:''};
}
function update(){
 r295Tick++;
 const s=summary();
 $('team').value=state.team;$('floor').value=String(state.floor);
 $('prev').disabled=state.floor===0;$('next').disabled=state.floor===15;
 $('smallLabel').textContent=s.label;$('command').textContent=gamePackName(s.cmd);$('subline').textContent=gamePackName(s.sub);
 $('heroImg').onerror=()=>{const el=$('heroImg');const entry=[...Object.values(IMAGE_CATALOG.gifts||{}),...Object.values(IMAGE_CATALOG.packs||{})].find(x=>x.cache===s.image);const a=entry?.remote||(state.stage==='packs'||state.stage==='map'?packOrigin(activePack()):originIcon(activeGifts()?.[0]||'')); if(a&&el.src!==a&&!el.dataset.retried){el.dataset.retried='1';el.src=a}else{el.onerror=null;el.src='./overlay-icon-192.png'}}; $('heroImg').dataset.retried=''; $('heroImg').src=s.image||'./overlay-icon-192.png';$('heroImg').alt=s.image?`${s.cmd}图片`:'镜牢指挥条标志';
 document.querySelectorAll('[data-stage]').forEach(x=>x.classList.toggle('active',x.dataset.stage===state.stage));
 $('sheet').hidden=!state.expanded||!!currentRef;
 $('expand').textContent=state.expanded?'▴':'▾';
 $('expand').setAttribute('aria-expanded',String(state.expanded));
 if(state.expanded&&!currentRef)renderSheet();
 $('reference').hidden=!currentRef;
 setAlpha(state.opacity);persist();
 document.title=(window.MD_WINDOW?'镜牢指挥条（测试版 1.18）':'镜牢指挥条')+' · '+(state.floor?'第'+state.floor+'层':'开局');
}
function packCard(n,idx){const src=packIcon(n),fallback=packOrigin(n),chosen=activePack()===n,st=packStatus(n);return `<button type="button" data-pack="${escapeHTML(n)}" class="visual packChoice${chosen?' chosen':''}${src?'':' noimg'}">${src?`<img src="${escapeHTML(src)}" data-backup="${escapeHTML(fallback)}" alt="${escapeHTML(gamePackName(n))}卡包封面" loading="lazy" onerror="window.MD_IMAGE_RETRY(this)">`:''}<b>${escapeHTML(n)}</b><em>${chosen?'✓ 当前计划':`候选 ${idx+1}`}</em><small class="packTag ${st.code}" title="${escapeHTML(st.title||st.label)}">${escapeHTML(st.label)}</small></button>`}
function giftCard(n){return `<button type="button" class="visual${icon(n)?'':' noimg'}" data-item="${escapeHTML(canonical(n))}">${giftImage(n)}<b>${escapeHTML(n)}${got(n)?' ✓':''}</b><em>${escapeHTML(smallMeta(n))}</em><small>查看图标/效果/配方</small></button>`}
function burnSetup(){
 const current=lineup();
 const choices=Object.entries(LINEUPS).map(([id,x])=>`<button type="button" data-lineup="${id}" class="${state.burnLineup===id?'chosen':''}" aria-pressed="${state.burnLineup===id}">${x.label}</button>`).join('');
 const leads=current.leads.map(name=>`<option${name===burnLead()?' selected':''}>${name}</option>`).join('');
 const route=burnPlan().map((pack,i)=>`<li><button type="button" data-route-floor="${i+1}" class="r10RouteLink" title="跳转到第 ${i+1} 层">${escapeHTML(pack)}${state.floor===i+1?' · 当前层':''}</button></li>`).join('');
 const skills=current.skills.map(name=>`<li><b>${name}</b> ${BURN_SKILLS[name][state.burnLetter?1:0]}</li>`).join('');
 return `<div class="panelCard"><b>选择出战阵容</b><div class="modeBtns">${choices}</div><p>${current.members}</p><label>一号位 <select id="burnLead">${leads}</select></label><p class="minor">六人编队可让一号位吃双槽。补位阵容的一号位按实际人格调整。</p></div>
 <div class="panelCard"><b>本趟饰品路线</b><p>${current.plan}</p><p>${current.amber}</p></div>
 <div class="panelCard"><b>起手和观测</b><p>15 牢前建议点满星光。烧伤或震颤都可起手。</p><p><label>开局观测 <select id="burnOpening">${[['normal','常规／经济'],['branch','已观测山茶花枝'],['shoes','鬼附鞋 · 计划做霜冻足迹'],['cries','冰封的哀嚎 · 计划做霜冻足迹']].map(([id,label])=>`<option value="${id}" ${state.burnOpening===id?'selected':''}>${label}</option>`).join('')}</select></label></p><p>优先考虑观测黑卡。也可以观测针线、花信材料或翅膀。霜冻足迹在无沉沦时优先级较低。</p>${current.candle?`<label><input id="burnObservedCandle" type="checkbox" ${state.burnObservedCandle?'checked':''}> 已观测翼形蜡烛</label>`:''}</div>
 <div class="panelCard r10Route"><b>第 1–15 层 · 当前开局对应路线</b><p class="r10RouteNotice">✓ 更改开局观测、编队、蜡烛和花信规划后自动更新整张表。此表是推荐目标，不代表必定刷新；已手选的本层卡包不被强制覆盖。</p><ol>${route}</ol></div>
 <div class="panelCard"><b>换技能</b><p><label><input id="burnLetter" type="checkbox" ${state.burnLetter?'checked':''}> 规划合成花信</label></p><p>花信只覆盖出战前三位。以下花信方案只给计划受益的人格使用，其他人格按常规方案调整。</p><ul>${skills}</ul><p class="minor">数字依次为一、二、三技能保留张数。雷横默和拇指辛的决意判定待核对游戏技能说明。</p></div>`;
}
function burnFloorPlan(){
 const current=lineup();
 if(state.floor>=11)return `<div class="panelCard"><b>高层选包</b><p>${source().goal}</p><p>11–15 层按实际刷包选择。13–15 层可用软包收尾。</p></div>`;
 const goals=[needsCandle()?'缺蜡烛时考虑解放的暴怒或盛火时节':current.candle?'已观测蜡烛，可省包位':'两黎明可跳过蜡烛'];
 if(current.cigar)goals.push('教材留意奉纳的雪茄');
 if(state.burnLetter)goals.push('落花留意花枝，无改变者留意眼镜；花信只给出战前三位');
 return `<div class="panelCard"><b>${current.label} · 本趟目标</b><p>${goals.join('。')}。</p><p>${current.amber}</p><p class="minor">楼层候选供查阅，请按本趟实际刷出的卡包选择。</p></div>`;
}
function r8BossKey(name){return state.floor+'|'+name;}
function r8BossChecked(name){const k=r8BossKey(name);const a=state.r8BossChecks[state.team];if(!Array.isArray(a[k]))a[k]=[];return a[k]}
function bossWaveAssistant(name){
 const d=R7.getBoss(name), b=R8.boss(name);
 if(!d&&!b)return `<div class="panelCard r7Boss"><b>⚔ ${escapeHTML(name||'当前卡包')}：战斗资料待核</b><p>此包尚无足够可靠的敌人机制资料，不能据此认定为简单包。</p>${verifiedPackPanel()}</div>`;
 const waveHtml=d?`<p><strong>奖励：</strong>${escapeHTML(d.reward)} · ${escapeHTML(d.rewardKind)}</p><div class="r7Waves">${d.waves.map((w,i)=>`<div><b>${d.waves.length===1?'首领':`第 ${i+1} 波`}</b><span>${escapeHTML(w)}</span></div>`).join('')}</div>`:'';
 const risk=R8.judge(name,{floor:state.floor,flags:state.r7Flags,history:state.r7History[state.team],team:state.team,safe:state.packPriority==='safe'});
 const mechanics=b?.moments?.length?`<h4>危险技能与应对</h4>${b.moments.map(m=>`<div class="r8Mechanic"><b>${escapeHTML(m.wave)} · ${escapeHTML(m.name)}</b><p><strong>看到：</strong>${escapeHTML(m.see)}</p><p><strong>操作：</strong>${escapeHTML(m.do)}</p><small>${escapeHTML(m.basis)} · <a href="${escapeHTML(m.source)}" target="_blank" rel="noopener">查证技能 ↗</a></small></div>`).join('')}`:'<p>缺少可核实的技能级机制；请查看当前首领的技能说明。</p>';
 const checks=(b?.checklist||[]),done=r8BossChecked(name);
 const track=checks.length?`<h4>本波作战检查（手动记录）</h4><div class="r8BossChecks">${checks.map((x,i)=>`<label><input type="checkbox" data-r8-boss-check="${i}" data-r8-boss-name="${escapeHTML(name)}" ${done.includes(i)?'checked':''}> ${escapeHTML(x)}</label>`).join('')}</div><button type="button" data-r8-boss-clear="${escapeHTML(name)}">重置本包检查</button>`:'';
 return `<div class="panelCard r7Boss r8Boss"><b>⚔ ${escapeHTML(name)} · 战斗处理</b>${waveHtml}<p class="r8Danger ${risk.known?'':'r8Unknown'}">${escapeHTML(risk.label)} · ${escapeHTML(risk.reason)}</p>${mechanics}${track}<p class="r7Caveat">资料范围：${escapeHTML(b?.confidence||d?.confirmed||'资料不完整')}。这里只列有出处的机制，无法保证该镜牢变体完全一致；不提供虚构的固定回合指令。</p>${d?.source?`<a href="${escapeHTML(d.source)}" target="_blank" rel="noopener" class="sourceLink">卡包与奖励来源 ↗</a>`:''}</div>`;
}
function r7Board(){
 const f=state.floor;
 if(f<11){return `<div class="panelCard"><b>◈ 11–15 层制约助手</b><p>第 10 层通关后选择继续极限模式。进入第 11 层起，可逐层记录游戏实际选择的制约。</p><p>不要求为打满15层选择全部额外制约；挑战高分成就时再结合队伍状况决定。</p><a class="sourceLink" href="${escapeHTML(R7DATA.source)}" target="_blank" rel="noopener">核对 MD8 逐层词条 ↗</a></div>`}
 const flags=state.r7Flags,history=state.r7History[state.team],chosen=r7Chosen(f);
 const items=R7.byFloor(f).map(x=>({...x,r:R7.assess(x,flags,state.team)})).sort((a,b)=>a.r.value-b.r.value||a.points-b.points);
 const total=R7.total(history),fpoints=items.filter(x=>chosen.includes(x.id)).reduce((a,x)=>a+x.points,0);
 const ordered=items.filter(x=>!chosen.includes(x.id));
 const flagsMap=[['hp','缺少可靠回血'],['sp','依赖高理智／理智恢复'],['ego','依赖频繁使用 E.G.O'],['shop','还需要合成／强化／刷新商店'],['stagger','依赖震颤混乱窗口'],['burst','缺少持续输出'],['clash','当前拼点或速度吃紧']];
 return `<div class="panelCard r7Hero"><b>◈ 第 ${f} 层 · 进入本层时选择的制约</b><p>这里显示的是现行 MD8 词条数值。勾选代表你<b>已在游戏中实际选择</b>，不会自动选取；风险顺序是辅助判断，并非官方难度排名。</p><div class="r7Modes">${[['safe','保通关'],['balanced','兼顾分数'],['all','全制约']].map(([id,n])=>`<button type="button" data-r7-mode="${id}" class="${riskMode()===id?'chosen':''}">${n}</button>`).join('')}</div><p class="r7Score">本层已记录：<strong>${fpoints} 分</strong>　·　11–15 层累计已记录：<strong>${total} 分</strong></p>${riskMode()==='safe'?'<p>保通关：不必为了分数硬选额外制约。优先保证能通关。</p>':riskMode()==='all'?'<p>全制约：需要在游戏中逐个核对并选择；此页仅记录和提示叠加风险。</p>':'<p>兼顾分数：先比较相对可控的词条；不能只按点数忽略后续累计的负面效果。</p>'}<div class="r7Flags"><b>本局真实状态（手动确认）</b>${flagsMap.map(([id,label])=>`<label><input type="checkbox" data-r7-flag="${id}" ${flags[id]?'checked':''}> ${label}</label>`).join('')}</div><div class="r7Top"><b>本层可选制约 · 按风险提示排序</b><small>共 ${items.length} 条，含两项重复出现的通用制约</small></div>${items.map(x=>`<div class="r7Item ${chosen.includes(x.id)?'r7Selected':''}"><label><input type="checkbox" data-r7-choice="${x.id}" ${chosen.includes(x.id)?'checked':''}><span><b>${escapeHTML(x.name)}</b> <small>${escapeHTML(x.original)}</small></span></label><div class="r7Meta"><span>+${x.points} 分</span><em class="${x.r.value>=6?'r7High':x.r.value>=4?'r7Mid':'r7Low'}">${x.r.band}</em>${chosen.includes(x.id)?'<strong>已记录</strong>':''}</div><p>${escapeHTML(x.rule)}</p><p class="r7Tip">${escapeHTML(x.tip)}</p></div>`).join('')}<p class="r7Caveat">已选项是按楼层保存的；I/II 词条有覆盖规则，记分是已选点数总和，不代表多个版本会同时叠加。最终数值以游戏当层面板为准。</p><a class="sourceLink" href="${escapeHTML(R7DATA.source)}" target="_blank" rel="noopener">日文 MD8 制约详细表 ↗</a></div>`;
}

// R9 sources stay independent from the creator's fixed route text.
const R9_FILTERS=[['relevant','当前适用'],['team','配队连携'],['shop','商店通用'],['fusion','固定合成'],['extreme','高层通关'],['packs','卡包获取'],['achievement','成就'],['star','★ 收藏']];
function r9TeamOK(g){return g.team==='all'||(state.team==='burnVideo'?g.team==='burn':isPinky()?g.team==='pinky':SOLO()?false:g.team==='wedge');}
function r9FloorOK(g){return state.floor===0?g.floors[0]<=2:state.floor>=g.floors[0]&&state.floor<=g.floors[1];}
function r9Matches(g){return r9TeamOK(g)&&r9FloorOK(g);}
function r9Source(g){return R9.sources[g.source]||null;}
function r9Listed(){
 const list=R9.cards.filter(g=>{
   if(state.r9Filter==='star')return state.r9Pinned[g.id]===true;
   if(state.r9Filter==='relevant')return r9Matches(g);
   return g.kind===state.r9Filter;
 });
 return list.sort((a,b)=>(Number(!!state.r9Pinned[b.id])-Number(!!state.r9Pinned[a.id]))||(Number(r9Matches(b))-Number(r9Matches(a)))||a.title.localeCompare(b.title,'zh-CN'));
}
function r9Card(g,small=false){
 const on=state.r9Expanded[g.id]===true,src=r9Source(g),suit=r9Matches(g);
 return `<div class="r9Guide ${suit?'r9Relevant':'r9NotRelevant'}" data-r9-card="${escapeHTML(g.id)}"><div class="r9Head"><div><span class="r9Kind">${escapeHTML(({team:'配队/连携',shop:'商店',fusion:'合成',extreme:'高层',packs:'选包',achievement:'成就'})[g.kind]||g.kind)}</span><small>${escapeHTML(g.basis)}${suit?' · 适合当前设置':' · 非当前场景'}</small></div><button type="button" data-r9-pin="${escapeHTML(g.id)}" title="收藏攻略" aria-label="收藏攻略">${state.r9Pinned[g.id]?'★':'☆'}</button></div><b>${escapeHTML(g.title)}</b><p class="r9Action">${escapeHTML(g.action)}</p>${!small?`<p class="r9When">使用场景：${escapeHTML(g.when)}</p>`:''}<div class="r9Foot"><a class="sourceLink" href="${escapeHTML(src?.url||'https://limbuscompany.wiki.gg/wiki/Mirror_of_Sisyphe')}" target="_blank" rel="noopener">核对出处：${escapeHTML((src?.title||g.source).slice(0,48))} ↗</a>${small?'':`<button type="button" data-r9-expand="${escapeHTML(g.id)}">${on?'收起说明':'查看更多'}</button>`}</div>${on&&!small?`<div class="r9Expand"><b>注意边界：</b>${escapeHTML(g.limits)}<br><b>参考时间：</b>${escapeHTML(src?.date||'')}</div>`:''}</div>`;
}
function r9Board(){
 const filtered=r9Listed();
 return `<div class="panelCard r9Intro"><b>📖 实战攻略补充 · ${R9.cards.length} 条</b><p>新增作者实战、通用商店、固定合成、高层制约与成就路线。只给你需要做的动作，原有路线不被覆盖。</p><p class="minor">「作者实战」不是官方机制；「本工具推论」也不会冒充原作者结论。资料不适合当前队伍／楼层时会标注。</p><div class="r9Filters">${R9_FILTERS.map(([k,n])=>`<button type="button" data-r9-filter="${k}" class="${state.r9Filter===k?'chosen':''}">${n}</button>`).join('')}</div><p class="minor">当前 ${TEAM_SHORT[state.team]||''} · ${state.floor||'开局'}层 · 显示 ${filtered.length} 条（完整收录 ${R9.cards.length} 条）</p></div>${filtered.length?filtered.map(x=>r9Card(x)).join(''):'<div class="panelCard">当前没有匹配条目。可以切换分类，或收藏常看的攻略。</div>'}<div class="panelCard"><b>原文索引</b><p>每条卡片都附有可打开的原始资料页面；本页不是整篇攻略的复制，也不替代游戏实际技能面板。</p>${Object.values(R9.sources).map(s=>`<p><a class="sourceLink" href="${escapeHTML(s.url)}" target="_blank" rel="noopener">${escapeHTML(s.title)} ↗</a></p>`).join('')}</div>`;
}
function r9Context(stage){
 const kind=stage==='shop'?'shop':stage==='trial'?'extreme':'packs';
 const matched=R9.cards.filter(g=>g.kind===kind&&r9Matches(g));
 if(!matched.length)return '';
 const card=matched.sort((a,b)=>Number(!!state.r9Pinned[b.id])-Number(!!state.r9Pinned[a.id]))[0];
 return `<div class="r9Compact"><b>📖 同类攻略提醒：</b> ${escapeHTML(card.title)}<p>${escapeHTML(card.action)}</p><button type="button" data-r9-jump="${kind}">阅读更多同类攻略 ›</button></div>`;
}
function renderSheet(){
 const d=source(),floor=state.floor,stage=state.stage;
 const burn=state.team==='burnVideo';
 $('sheetTitle').textContent=stage==='tips'?'实战攻略补充':floor===0?'开局准备':`${floor} 层 · ${names[stage]}`;
 let html='';
 if(stage==='tips'){html=r9Board();}
 else if(stage==='track'){html=runTracker();}
 else if(floor===0&&stage==='shop'){html=shopWidget();}
 else if(floor===0&&burn){
   html=burnSetup();
 }else if(floor===0){
   const team=burn?'黎明格里高尔、浮士德、辛克莱＋拇指罗佳、希斯克利夫、默尔索':'楔子奥提斯、唐吉诃德、辛克莱＋两黎明及呼吸／震颤补位';
   html=`<div class="panelCard"><b>① 编队</b><p>${escapeHTML(team)}</p></div><div class="panelCard"><b>② 起始饰品</b><p>${burn?'优先震颤起手（也可选烧伤）；重点关注贵宾卡、翼形蜡烛。':'优先呼吸法起手（缺震颤则选震颤），找白色领巾与黑色三角帽。'}</p><div class="visualList">${(burn?['贵宾卡','翼形蜡烛']:['贵宾卡','四叶草']).map(giftCard).join('')}</div></div><div class="panelCard"><b>③ 进入镜牢</b><p>进入困难模式，按楼层顺序查看攻略。星光加护清单已从此小窗移除。</p></div>`;
 }else if(!d)html='<div class="panelCard">当前楼层数据缺失，避免显示上一层错误攻略。</div>';
 else if(burn&&!activePack()&&stage!=='packs'&&stage!=='trial')html='<div class="panelCard"><b>先在「卡包」选择本层实际进入的包</b></div>';
 else if(stage==='packs')html=`${packComparison()}${burn?`<div class="panelCard"><b>${lineup().label} · 原稿预设路线</b><p>${escapeHTML(burnRecommendationText())}</p><p class="minor">下方按本局已拿饰品、已打卡包重新排序；最终以实际候选为准。</p></div>`:''}<div class="panelCard"><b>点击你在游戏中实际选中的卡包</b><div class="visualList">${packCandidates().map(packCard).join('')}</div><p>按已勾选的饰品和已打过的卡包调整顺序；只列可能候选，不代表游戏一定刷新。高层危险机制仍需现场确认，已核对的奖励与条件参与推荐。</p><p><button type="button" data-go-track="1" class="chipButton">✓ 去「本局」记录已拿饰品</button></p><p>其他卡包：<select id="packOther"><option value="">从其他卡包中挑选</option>${candidateNames().filter(n=>floorAllowed(n)!==false).map(x=>`<option value="${escapeHTML(x)}" ${x===activePack()?'selected':''}>${escapeHTML(x)}${floorAllowed(x)===null?'（楼层待核）':''}</option>`).join('')}</select></p></div><div class="panelCard"><b>当前：${escapeHTML(activePack()||'请选择')}</b><p>${escapeHTML(activePack()?routeText('goal',d.goal):d.goal)}</p>${activePack()?targetSummary(activePack()):''}</div>${verifiedPackPanel()}${floor>=11&&activePack()?bossWaveAssistant(activePack()):''}`;
 else if(stage==='map'){const pg=packGuide();html=`<div class="panelCard"><b>当前路线：${escapeHTML(activePack())}</b><p>${escapeHTML(pg?.layout||'具体节点按实际地图判断')}</p><p class="recommend">优先路线：${escapeHTML(routeText('priorityNode',d.map))}</p></div><div class="panelCard"><b>① 事件（?）怎么走</b><p>${escapeHTML(pg?.event||'事件目标和选项尚未核实，请以游戏实物为准。')}</p></div><div class="panelCard"><b>② 战斗走不走</b><p>${escapeHTML(pg?.combat||'有确定的目标战斗时再走，优先保证队伍健康。')}</p></div><div class="panelCard"><b>③ 为什么走这里</b><p>${escapeHTML(routeText('goal',d.goal))}</p></div><div class="panelCard"><b>不要误选</b><p>${escapeHTML(pg?.warning||d.avoid||'不保证随机饰品必出。')}</p></div>${pg?.reference?`<div class="panelCard"><a class="sourceLink" href="${escapeHTML(pg.reference)}" target="_blank" rel="noopener">Wiki：查看此卡包详细节点 ↗</a></div>`:''}${verifiedPackPanel()}${floor>=11?bossWaveAssistant(activePack()):''}${floor>=11?`<div class="panelCard"><b>高层首领注意事项</b><p>神秘？可能变成独立隐藏BOSS，并非普通探索事件。优先保通关。</p><button type="button" data-open="bosses">☠ 查看隐藏首领／困难卡包打法</button></div>`:''}`;}
 else if(stage==='gifts')html=`<div class="panelCard"><b>${escapeHTML(activePack())}：优先找这些饰品</b><div class="visualList">${activeGifts().map(giftCard).join('')||'<p>请查看当前卡包的实际奖励。</p>'}</div><p>点击卡片查看效果；拿到饰品后在下方打勾，下次选包时会记住。</p>${targetSummary(activePack())}</div>${verifiedPackPanel()}<div class="panelCard"><b>掉落怎么判断</b><p>${escapeHTML(packGuide()?.event||d.avoid||'可能来自事件／商店／层末奖励；并非指定节点必出。')}</p><p>${escapeHTML(packGuide()?.warning||'')}</p></div>`;
 else if(stage==='shop')html=shopWidget();
 else if(stage==='trial'){
   html=r7Board();
   if(floor>=11)html+=`<div class="panelCard"><b>隐藏首领：需自行决定是否进入</b><p>极限模式非商店、非关底节点有机会出现可选隐藏 BOSS。风险很高；不应把它当作必打关底战。</p><button type="button" data-open="bosses">☠ 查看已收录的隐藏 BOSS 应对</button></div>`;
   if(floor>=11&&activePack())html+=bossWaveAssistant(activePack());
 }

 if(floor>0&&['packs','trial'].includes(stage))html+=r9Context(stage);
 if(burn&&floor>0&&stage==='packs')html+=burnFloorPlan();
 $('sheetBody').innerHTML=html;
}
function linkify(s){const words=['翼形蜡烛','奉纳的雪茄','白色领巾','黑色三角帽','震颤耦合','霜冻足迹','红领带','镇魂','福袋','归途','灰色大衣','贵宾卡','探戈鸡酱料','银色的表壳','褪色的表壳','蚀刻的指针','锈蚀的指针','齿轮碎片','怀表：Type L','怀表：Type P','破碎的眼镜','山茶花枝','拍手啪啪！'];for(const n of words.sort((a,b)=>b.length-a.length))s=s.split(n).join(`@@${n}@@`);return s.replace(/@@(.+?)@@/g,(_,n)=>link(n));}
function reference(title,kind,item){if(!currentRef)r295Keep();refStack.push(currentRef);currentRef={title,kind,item};state.expanded=false;$('extras').hidden=true;renderReference();update();}
function backReference(){currentRef=refStack.pop()||null;if(!currentRef)state.expanded=true;renderReference();update();if(!currentRef)r295Settle()}
function rankResults(){
 const q=filterSearch.trim().toLowerCase();
 const arr=ALL_GIFTS.filter(x=>(filterCategory==='全部'||x.category===filterCategory)
   &&(filterOrigin==='全部'||(filterOrigin==='原攻略'&&!x.external)||(filterOrigin==='完整图鉴'&&x.external)
      ||(filterOrigin==='缺本地图'&&!icon(x.name)?.startsWith('./assets/gifts/')))
   &&(!q||[x.name,x.english,x.zh,x.category,x.keyword,x.source,x.obtain].some(v=>(v||'').toLowerCase().includes(q))))
   .sort((a,b)=>{if(a.external!==b.external)return a.external?1:-1;return ({S:0,A:1,B:2}[a.grade]??3)-({S:0,A:1,B:2}[b.grade]??3)||a.name.localeCompare(b.name)});
 return arr.map((x,i)=>`<button type="button" data-item="${escapeHTML(x.name)}" class="listRow">${x.external?(x.imageUrl&&/^https:\/\/img\.limcogito\.com\//.test(x.imageUrl)?`<img class="giftIcon" loading="lazy" src="${escapeHTML(x.photoId?'mirrorimg://gift/'+x.photoId:x.imageUrl)}" data-remote="${escapeHTML(x.imageUrl)}" onerror="if(this.dataset.remote&&this.src!==this.dataset.remote){this.src=this.dataset.remote}else{this.onerror=null;this.style.display='none'}" alt="">`:(imageLocalFor(x.name)?giftImage(x.name):'<span class="rankNoImg">无图</span>')):giftImage(x.name)}<span class="copy"><b>${escapeHTML(x.external&&x.zh?x.zh:x.name)} <span class="rank">${x.external?'资料条目':x.grade}</span></b>${x.external&&x.zh?`<small>${escapeHTML(x.english)}</small>`:''}<small>${escapeHTML(x.category)} · ${x.tierVerified?escapeHTML(x.tier)+'级':'待核实'} ${x.external?'· 数据库参考价格 '+(x.cost??'?'):''}</small><small>${escapeHTML(x.external?'获取：'+x.obtain:x.source)}</small></span><span class="arrow">›</span></button>`).join('')||'<p class="minor">没有匹配条目，请换个英文名称、中文名或筛选条件。</p>';
}
function renderReference(){if(!currentRef)return;const r=currentRef;$('refTitle').textContent=gamePackName(r.title);let html='';
 if(r.kind==='identityAtlas'){
   const identity=Object.values(window.MD_TEAM_LINEUPS?.[state.team]?.ids||{}).find(id=>id.wiki===r.item);
   const tips=window.MD_TEAM_LINEUPS?.[state.team]?.skills?.find(([name])=>name===identity?.nick||name===identity?.cn)?.[1];
   html=window.MD_ATLAS_VIEW?.render(r.item,identity,tips,escapeHTML)||'<p class="minor">该人格暂未收录。</p>';
 }
 else if(r.kind==='packGiftPreview')html='<div class="panelCard"><p>'+(r.item==='经济卡包'?'可选的经济饰品':'这局仍缺的目标饰品')+'</p><div class="r28gifts">'+r58GiftTargets(r.item).map(n=>r40Gift(n)).join('')+'</div></div>';
 else if(r.kind==='mdBoss')html=window.MD_BOSS_VIEW?.page(r.item)||'<p class="minor">Boss 资料没有加载。</p>';
 else if(r.kind==='searchPack'||r.kind==='searchIdentity'){
   html=r54SearchDetail(r.kind,r.item);
 }
 else if(r.kind==='credits'){
   html=`<div class="panelCard creditDetail">
     <div class="creditsHeading"><span class="creditsSymbol" aria-hidden="true">✦</span><span><b>攻略来源与制作署名</b><small>镜牢指挥条 · 免费玩家辅助工具</small></span></div>
     <strong>攻略作者</strong>${r161Cred()}<p>部分补充信息参考游戏内描述与公开资料。</p>

     <p>锈町Rusty 粉丝交流群：<b>1104632860</b></p>
   </div>
   <div class="panelCard creditDetail">
     <strong>软件制作与维护</strong>
     <p>镜牢指挥条：<b>MouranKK</b>（AI 辅助开发）</p>
     ${window.MD_WINDOW?.setSkin?'<p>食指外框原画：<b>锈町Rusty</b></p>':''}
     <p>问题反馈 / 改进建议：</p>
     <p>在锈町Rusty 的 B 站视频评论区或 UP 主粉丝交流群里留言即可（请注明“镜牢指挥条”）。</p>
     <p class="creditMuted">欢迎反馈攻略错误、使用问题和功能建议。分享本工具时请保留原攻略来源及软件署名。</p>
   </div>
   <div class="panelCard creditDetail">
     <strong>特别感谢</strong>
     <p><b>厌倦&amp;怠惰 Abel</b>（B 站：不起名的）：先做出了手机悬浮的试用版，给了安卓版很大启发，谢谢！ <a href="https://space.bilibili.com/1270130612" target="_blank" rel="noopener noreferrer">↗ B 站主页</a></p>
   </div>
   <div class="panelCard creditDetail">
     <strong>资料来源与许可</strong>
     <p>部分饰品、卡包、Boss、事件和人格资料整理自 <a href="https://limbuscompany.wiki.gg" target="_blank" rel="noopener noreferrer">Limbus Company Wiki</a>，按 <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hans" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> 许可使用，内容经过翻译和整理；来自 Wiki 的这部分资料整理后同样按 CC BY-SA 4.0 提供。</p>
     <p>中文名称、技能与效果文字大多来自 <a href="https://github.com/LocalizeLimbusCompany/LocalizeLimbusCompany" target="_blank" rel="noopener noreferrer">零协会汉化（LocalizeLimbusCompany）</a>，按 <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a> 许可使用，经过摘录、整理和少量改动；这部分内容同样按 CC BY-NC-SA 4.0 提供，不得用于商业用途。标“暂译”的内容和部分事件选项结果，零协会还没有收录，是本工具按 Wiki 英文翻译的，不是零协会的译文。</p>
     <p>游戏图片和游戏原文版权归 Project Moon。本工具与 Wiki、零协会、Project Moon 均无隶属关系。</p>
   </div>
   <div class="panelCard creditDetail">
     <strong>使用说明</strong>
     <p>本工具免费提供，仅作镜牢攻略查阅参考，不隶属于《Limbus Company》游戏官方或视频作者本人。</p>
     <p class="creditMuted">本程序通过手动选择队伍、楼层显示提示；不读取游戏内存；只有你点“认卡包”（Ctrl+Alt+Q）或“认商店饰品”（Ctrl+Alt+E）时才截一次屏在本机识别；自己打开“自动识别”后才会持续看游戏窗口。都不上传。攻略可能随版本更新而变化，请以游戏实际内容为准。</p>
   </div>`;
 }
 if(r.kind==='rank'){
   const categories=['全部','通用','烧伤','震颤','呼吸法','流血','破裂','沉沦','充能','斩击','打击','突刺'];
   const origins=['全部','原攻略','完整图鉴','缺本地图'];
   html=`<div class="panelCard"><b>镜牢饰品图鉴：${CATALOG_LOADED?.actual||EXTERNAL_GIFTS.length} 件资料条目 · ${KNOW.gifts.length} 件攻略精选</b><p>${CATALOG_LOADED?'已保存核对后的名称、等级、关键词、获取来源与图片链接。':'当前为内置资料快照；点击下方按钮核对完整清单。'} 中文名称和完整效果仍需逐件与游戏文本校对，不以猜测内容代替。</p><p><button type="button" data-catalog-action="sync" ${CATALOG_BUSY?'disabled':''}>↻ 更新完整图鉴</button> <button type="button" data-catalog-action="cache" ${CATALOG_BUSY?'disabled':''}>⬇ 保存图片到本机</button></p><p class="minor">${escapeHTML(CATALOG_STATUS)}</p><div class="catChoices">${origins.map(c=>`<button type="button" data-origin="${c}" class="${filterOrigin===c?'chosen':''}">${c}</button>`).join('')}</div><div class="catChoices">${categories.map(c=>`<button type="button" data-cat="${c}" class="${filterCategory===c?'chosen':''}">${c}</button>`).join('')}</div><input type="search" id="giftSearch" value="${escapeHTML(filterSearch)}" placeholder="搜中文、英文、卡包名"><p class="minor">攻略精选的 S/A/B 是实战评价，不代表稀有度；完整图鉴条目不擅自评级。图片只会采用真实的已核对链接。<b>加载失败不会替换为错误图片。</b></p></div><div id="rankResults">${rankResults()}</div><div class="panelCard"><a class="sourceLink" href="https://limcogito.com/md-gifts" target="_blank" rel="noopener noreferrer">↗ 查看 466 件资料目录</a><p class="minor">资料核验：Limcogito、Limbus Company Wiki。不同版本可能增删饰品，游戏内描述优先。</p></div>`;
 }
 if(r.kind==='shopGuide'){html=shopGuidePanel();}
 if(r.kind==='shopAdvanced'){html=advancedShopWidget();}
 if(r.kind==='r11Chart'){html=r11Chart();}
 if(r.kind==='recipes'){
   const recipes={...EXTRA_RECIPES};for(const [en,rs] of Object.entries(AUDIT.recipes||{})){
    const n=A2ZH[en]||AUDIT.zh?.[en]||en;
    if(!recipes[n])recipes[n]=rs.map(x=>x.map(y=>A2ZH[y]||AUDIT.zh?.[y]||y));
   }
   html='<div class="panelCard"><p>下列是固定合成材料。点成品进入大图，再逐个查看材料。</p></div>'+Object.entries(recipes).map(([n,rs])=>`<button type="button" data-item="${escapeHTML(n)}" class="listRow">${giftImage(n)||'<span>⚗</span>'}<span class="copy"><b>${escapeHTML(n)}</b><small>${escapeHTML(rs[0]?.join(' + ')||'')}</small></span><span class="arrow">›</span></button>`).join('');
 }
 if(r.kind==='bosses'){
  const meta=BOSSES.intro||{};
  html=`<div class="panelCard"><b>${escapeHTML(meta.title||'隐藏BOSS')}</b><p class="warning">${escapeHTML(meta.important||'高层优先保通关')}</p><p>${escapeHTML(meta.spawn||'')}</p><p>${escapeHTML(meta.reward||'')}</p><p>${escapeHTML(meta.rule||'')}</p><p class="minor">${escapeHTML(meta.affinity||'')}</p></div>`;
  html+='<div class="panelCard"><b>四位隐藏首领（点开查看）</b></div>'+(BOSSES.hidden||[]).map(b=>`<button type="button" data-boss="${escapeHTML(b.id)}" class="listRow bossRow"><span class="rankNoImg">☠</span><span class="copy"><b>${escapeHTML(b.name)} · ${escapeHTML(b.rating)}</b><small>${escapeHTML(b.danger)}</small><small>${escapeHTML(b.gift)}</small></span><span class="arrow">›</span></button>`).join('');
  html+='<div class="panelCard"><b>高难主题包（11–15层）</b></div>'+(BOSSES.extreme||[]).map((b,i)=>`<button type="button" data-hardboss="${i}" class="listRow"><span class="rankNoImg">⚔</span><span class="copy"><b>${escapeHTML(b.name)}</b><small>${escapeHTML(b.risk)} · ${escapeHTML(b.why)}</small></span><span class="arrow">›</span></button>`).join('');
  html+=`<div class="panelCard"><p class="minor">${escapeHTML(BOSSES.disclaimer||'')}</p><a class="sourceLink" href="${escapeHTML(KNOW.sources?.bossWiki||'https://limbuscompany.wiki.gg/wiki/Mirror_Dungeon')}" target="_blank" rel="noopener">Wiki：隐藏BOSS系统总览 ↗</a></div>`;
 }
 if(r.kind==='boss'||r.kind==='hardboss'){
  const b=r.kind==='boss'? (BOSSES.hidden||[]).find(x=>x.id===r.item) :(BOSSES.extreme||[])[Number(r.item)];
  if(!b){html='<div class="panelCard">缺少对应首领资料</div>';}else{
   html=`<div class="panelCard"><b>${escapeHTML(b.name)} ${b.rating?'· '+escapeHTML(b.rating):''}</b>${b.en?`<p>${escapeHTML(b.en)}</p>`:""}${b.gift?`<p>击败专属饰品：${escapeHTML(b.gift)}</p>`:''}<p class="warning">${escapeHTML(b.danger||b.why||'')}</p></div><div class="panelCard"><b>实战行动</b><ol>${(b.actions||b.tactics||[]).map(a=>`<li>${escapeHTML(a)}</li>`).join('')}</ol></div><div class="panelCard"><a class="sourceLink" href="${escapeHTML(b.source)}" target="_blank" rel="noopener">Wiki 敌人／卡包机制 ↗</a>${b.source2?`<br><a class="sourceLink" href="${escapeHTML(b.source2)}" target="_blank" rel="noopener">${/wiki\.gg/.test(b.source2)?'Wiki 第二阶段机制':'社区实战讨论'} ↗</a>`:''}<p class="minor">不同制约和队伍可能改变打法，先看游戏内本回合技能。</p></div>`;
  }
 }
 if(r.kind==='gift'){
  const name=canonical(r.item),url=icon(name),desc=DESCR[name]||[],recs=getRecipes(name),md=info(name);
  const remote=Boolean(md.external);
  html=(((remote&&md.imageUrl&&/^https:\/\/img\.limcogito\.com\//.test(md.imageUrl))||url&&(!remote||imageLocalFor(name)))?`<img class="refImg" src="${escapeHTML(remote&&md.photoId?'mirrorimg://gift/'+md.photoId:remote&&md.imageUrl?md.imageUrl:url)}" data-backup="${escapeHTML(remote&&md.imageUrl?md.imageUrl:originIcon(name))}" alt="${escapeHTML(name)}饰品图片" onerror="window.MD_IMAGE_RETRY(this)">`:'')+
     `<div class="panelCard"><b>${escapeHTML(remote&&md.zh?md.zh:name)}</b>${remote&&md.zh?`<p>${escapeHTML(md.english)}</p>`:''}<p>类型：<b>${escapeHTML(md.category||(r21Kb(name)?(r21Kb(name).keyword||'无体系')+' · '+r21Kb(name).type:'属性待核对'))}</b> · Wiki等级：<b>${md.tierVerified?escapeHTML(md.tier)+'级':r21Kb(name)?.tier?escapeHTML(r21Kb(name).tier)+'级':'未匹配到可靠条目'}</b> · ${r129()?`我的攻略：<b>${escapeHTML(r129().grade(name))}`:`本队攻略：<b>${escapeHTML(({S:'推荐',A:'实用',B:'普通'})[teamGrade(name)]||'本队攻略未单独评价')}`}</b></p>${r159Short(name)?`<div class="refText">${r159Html(name,{note:true})}</div>`:`<p class="refText">${escapeHTML(md.description||desc[0]||r21Kb(name)?.effect?.split(' / ').join('；')||'当前效果以游戏内说明为准。')}</p>`}<p class="refSub">获取：${escapeHTML(md.source||desc[1]||(r21Kb(name)?r21Src(name):'')||'按当前路线对应卡包或商店查找')}</p>${remote?`<p><b>资料库信息</b> · 参考价格：${md.cost??'未记录'}经费· 原文关键词：${escapeHTML(md.keyword)}${md.kbEffect?' · 效果来自零协会汉化 / wiki 资料库':' · 仅已核对基础元数据，未核对具体效果与图片'}</p>`:''}${md.condition?`<p>生效条件：${escapeHTML(md.condition)}</p>`:''}${md.gameKeyword?`<p>游戏内关键词：${escapeHTML(md.gameKeyword)}</p>`:''}${md.verificationNote?`<p class="warning">校验提醒：${escapeHTML(md.verificationNote)}</p>`:''}<a class="sourceLink" target="_blank" rel="noopener" href="${remote?'https://limcogito.com/md-gifts':'https://limbuscompany.wiki.gg/wiki/List_of_E.G.O_Gifts'}">${remote?'查看饰品资料 ↗':'对照 Wiki 礼物表 ↗'}</a></div>`;
  html+=r21ObtainCard(name);html+=`<div class="panelCard"><b>本局记录</b><p>仅勾选真实拿到的饰品，不自动读取游戏。</p>${trackButtons([name])}</div>`;
  if(recs.length)html+=recs.map(parts=>`<div class="panelCard"><b>固定合成公式</b><div class="visualList">${parts.map(giftCard).join('<span>＋</span>')}<span>→</span>${giftCard(name)}</div><p>${escapeHTML(parts.join(' ＋ '))} → ${escapeHTML(name)}</p><p class="minor">到商店 → 合成 → 放入这些材料。材料未齐时不要盲合。</p></div>`).join('');
  const partOf=[];
  for(const [target,rs] of Object.entries({...EXTRA_RECIPES,...Object.fromEntries(Object.entries(AUDIT.recipes||{}).map(([en,ps])=>[A2ZH[en]||AUDIT.zh?.[en]||en,ps.map(row=>row.map(z=>A2ZH[z]||AUDIT.zh?.[z]||z))]))}))if(rs.some(row=>row.includes(name)))partOf.push(target);
  if(partOf.length)html+=`<div class="panelCard"><b>可以作为以下配方的材料</b><p>${partOf.map(link).join('、')}</p></div>`;
 }
 $('refBody').innerHTML=html;
}
function jump(f){setAtlasSupportMode(false);state.floor=Math.max(0,Math.min(15,f));/* Preserve user-selected expanded/collapsed state on floor navigation. */currentRef=null;refStack=[];$('extras').hidden=true;update();}
function changeTeam(t){if(!STORE[t])return;setAtlasSupportMode(false);state.team=t;state.floor=0;/* Keep the user's expanded/collapsed preference. */currentRef=null;refStack=[];update();}
$('floor').innerHTML=Array.from({length:16},(_,i)=>`<option value="${i}">${i===0?'开局':i+' 层'}</option>`).join('');
$('prev').onclick=()=>jump(state.floor-1);$('next').onclick=()=>jump(state.floor+1);
$('floor').onchange=()=>jump(Number($('floor').value));$('team').onchange=()=>changeTeam($('team').value);
$('expand').onclick=()=>{state.expanded=!state.expanded;$('extras').hidden=true;update();};
$('summary').addEventListener('click',e=>{if(e.target.closest('button'))return;state.expanded=!state.expanded;update()});
$('closeSheet').onclick=()=>{state.expanded=false;update()};
document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{state.stage=b.dataset.stage;state.expanded=true;currentRef=null;refStack=[];update()});
$('settings').onclick=()=>{$('extras').hidden=!$('extras').hidden;state.expanded=false;update()};
$('openRank').onclick=()=>{filterOrigin='原攻略';reference('★ 饰品优先表','rank');};
$('openR9Guides').onclick=()=>{state.stage='tips';state.expanded=true;$('extras').hidden=true;currentRef=null;refStack=[];update();};
$('openSmartShop').onclick=()=>{shopCategory='all';reference('🛒 全体系实用推荐','shopGuide');};
$('openLibrary').onclick=()=>{filterOrigin='全部';filterCategory='全部';filterSearch='';reference('▦ 扩充饰品图鉴','rank');};
$('openRecipes').onclick=()=>reference('⚗ 固定合成配方','recipes');
$('openBoss').onclick=()=>reference('☠ BOSS 与特殊？节点攻略','bosses');

$('openCredits').onclick=()=>reference('✦ 署名 / 来源 / 反馈','credits');
$('openCreditsFooter').onclick=()=>reference('✦ 署名 / 来源 / 反馈','credits');
$('opacity').oninput=e=>{setAlpha(e.target.value);persist()};
$('backRef').onclick=backReference;$('closeRef').onclick=()=>{currentRef=null;refStack=[];state.expanded=true;r295Close()};
// R295：关面板先让画面马上回来，下一帧再整页更新；中间别处已经更新过就不再重复
// R296：出错只说人话，不露程序的英文报错
function r296Err(e){const m=String(e?.message||e||'').replace(/^Error invoking remote method '[^']*':\s*/,'').replace(/^\w*Error:\s*/,'');return /[一-龥]/.test(m)?m:document.documentElement.lang==='en'?'Could not read the game screen. Try again.':'没截到游戏画面，再试一次'}
window.MD_ERR_TEXT=r296Err;
let r295Tick=0,r295Pos=null;
// 开面板前记住看到哪，关掉后停回原处（以前每开关一次，页面会自己往下溜一截）
function r295Keep(){r295Pos=null;if($('sheet').hidden)return;r295Pos={k:state.team+'|'+state.floor,tops:[...document.querySelectorAll('.r14page')].map(p=>p.scrollTop)}}
function r295Back(){const s=r295Pos;if(!s||currentRef)return;if(s.k!==state.team+'|'+state.floor){r295Pos=null;return}document.querySelectorAll('.r14page').forEach((p,i)=>{if(s.tops[i]!=null&&p.scrollTop!==s.tops[i])p.scrollTop=s.tops[i]})}
function r295Settle(){r295Back();requestAnimationFrame(r295Back);const s=r295Pos;setTimeout(()=>{if(s===r295Pos){r295Back();r295Pos=null}},150)}
function r295Close(){if(!$('reference')||$('reference').hidden)return update();const n=r295Tick;$('reference').hidden=true;$('sheet').hidden=false;r295Back();requestAnimationFrame(()=>setTimeout(()=>{if(r295Tick===n)update();r295Settle()},0))}
function delegated(e){
 const goto9=e.target.closest('[data-r9-jump]');if(goto9){state.stage='tips';state.r9Filter=goto9.dataset.r9Jump;state.expanded=true;update();return;}
 const filter9=e.target.closest('[data-r9-filter]');if(filter9){state.r9Filter=filter9.dataset.r9Filter;update();return;}
 const pin9=e.target.closest('[data-r9-pin]');if(pin9){const k=pin9.dataset.r9Pin;state.r9Pinned[k]=!state.r9Pinned[k];update();return;}
 const expand9=e.target.closest('[data-r9-expand]');if(expand9){const k=expand9.dataset.r9Expand;state.r9Expanded[k]=!state.r9Expanded[k];update();return;}
 const reset8=e.target.closest('[data-r8-boss-clear]');if(reset8){state.r8BossChecks[state.team][r8BossKey(reset8.dataset.r8BossClear)]=[];update();return;}
 const mode7=e.target.closest('[data-r7-mode]');if(mode7){state.r7Goal=mode7.dataset.r7Mode;state.full=state.r7Goal==='all';update();return;}
 const delPack=e.target.closest('[data-remove-pack-offer]');if(delPack){setPackOffers(packOffers().filter(x=>x!==delPack.dataset.removePackOffer));update();return;}
 const priority=e.target.closest('[data-pack-priority]');if(priority){state.packPriority=priority.dataset.packPriority;update();return;}
 const clearShop=e.target.closest('[data-shop-clear]');if(clearShop){setOffers([]);update();return;}
 const add=e.target.closest('[data-shop-add]');if(add){let a=offers();if(!SMART_MAP.get(add.dataset.shopAdd)?.clearOnly&&!a.includes(add.dataset.shopAdd)&&a.length<10)a.push(add.dataset.shopAdd);shopRepaint();return;}
 const remove=e.target.closest('[data-shop-remove]');if(remove){setOffers(offers().filter(x=>x!==remove.dataset.shopRemove));shopRepaint();return;}
 const bought=e.target.closest('[data-shop-bought]');if(bought){toggleGift(bought.dataset.shopBought);shopRepaint();return;}
 const focus=e.target.closest('[data-shop-focus]');if(focus){state.shopFocus=focus.dataset.shopFocus;shopRepaint();return;}
 const catSmart=e.target.closest('[data-shop-category]');if(catSmart){shopCategory=catSmart.dataset.shopCategory;renderReference();return;}
 const chartOpen=e.target.closest('[data-r11-open]');if(chartOpen){reference('★ 饰品图示排行榜','r11Chart');return;}
 const chartCat=e.target.closest('[data-r11-category]');if(chartCat){r11Category=chartCat.dataset.r11Category;renderReference();return;}
 const chartRank=e.target.closest('[data-r11-rank]');if(chartRank){r11Rank=chartRank.dataset.r11Rank;renderReference();return;}
 const chartTier=e.target.closest('[data-r11-tier]');if(chartTier){r11Tier=chartTier.dataset.r11Tier;renderReference();return;}
 const adv=e.target.closest('[data-r10-advanced]');if(adv){reference('高级商店对比（可选）','shopAdvanced');return;}
 const shopOpen=e.target.closest('[data-open-shop-guide]');if(shopOpen){shopCategory='all';reference('🛒 全体系实用推荐','shopGuide');return;}
 const act=e.target.closest('[data-catalog-action]');if(act){syncCatalogUI(act.dataset.catalogAction);return;}const own=e.target.closest('[data-owned-gift]');if(own){r112Tap(own.dataset.ownedGift);return;}const finish=e.target.closest('[data-finish-pack]');if(finish){togglePack(finish.dataset.finishPack);return;}const goTrack=e.target.closest('[data-go-track]');if(goTrack){state.stage='track';update();return;}const reset=e.target.closest('[data-reset-run]');if(reset){if(confirm('清空当前队伍本局的饰品和卡包记录？')){state.ownedGifts[state.team]=[];state.completedPacks[state.team]=[];state.shopOffers[state.team]={};state.packOffers[state.team]={};state.r7History[state.team]={};state.r8BossChecks[state.team]={};update();}return;}const floor=e.target.closest('[data-route-floor]');if(floor){state.stage='packs';jump(Number(floor.dataset.routeFloor));state.expanded=true;update();return;}const choice=e.target.closest('[data-lineup]');if(choice){state.burnLineup=choice.dataset.lineup;update();return;}const boss=e.target.closest('[data-boss]');if(boss){reference('☠ 隐藏首领','boss',boss.dataset.boss);return;}const hard=e.target.closest('[data-hardboss]');if(hard){reference('⚔ 高难主题包','hardboss',hard.dataset.hardboss);return;}const pk=e.target.closest('[data-pack]');if(pk){selectPack(pk.dataset.pack);return;}const cat=e.target.closest('[data-cat]');if(cat){filterCategory=cat.dataset.cat;renderReference();return;}const org=e.target.closest('[data-origin]');if(org){filterOrigin=org.dataset.origin;renderReference();return;}const el=e.target.closest('[data-item]');if(el){reference(canonical(el.dataset.item),'gift',el.dataset.item);return;}const open=e.target.closest('[data-open]');if(open?.dataset.open==='recipes'){reference('⚗ 固定合成配方','recipes');return;}if(open?.dataset.open==='bosses'){reference('☠ BOSS 与特殊？节点攻略','bosses');return;}const mode=e.target.closest('[data-mode]');if(mode){state.full=mode.dataset.mode==='all';update();}}
$('sheetBody').addEventListener('click',delegated);$('refBody').addEventListener('click',delegated);
$('sheetBody').addEventListener('input',e=>{if(e.target.id==='shopGiftSearch'){shopSearch=e.target.value;const list=$('shopSuggestions');if(list)list.innerHTML=shopPickHtml();}});
$('sheetBody').addEventListener('change',e=>{
 if(e.target.matches('[data-r8-boss-check]')){const name=e.target.dataset.r8BossName,idx=Number(e.target.dataset.r8BossCheck),a=r8BossChecked(name),i=a.indexOf(idx);if(e.target.checked&&i<0)a.push(idx);if(!e.target.checked&&i>=0)a.splice(i,1);update();return;}
 if(e.target.matches('[data-r7-flag]')){state.r7Flags[e.target.dataset.r7Flag]=e.target.checked;update();return;}
 if(e.target.matches('[data-r7-choice]')){const a=r7Chosen(state.floor),k=e.target.dataset.r7Choice,i=a.indexOf(k);if(e.target.checked&&i<0)a.push(k);if(!e.target.checked&&i>=0)a.splice(i,1);update();return;}
 if(e.target.id==='packCandidateAdd'){
  const n=e.target.value;if(n&&floorAllowed(n)!==false&&!packOffers().includes(n)&&packOffers().length<5){packOffers().push(n);}update();return;
 }
 if(e.target.id==='shopWallet'){state.shopWallet[walletKey()]=e.target.value;update();return;}
 if(e.target.id==='shopReserve'){state.shopReserve[walletKey()]=e.target.value;update();return;}
 if(e.target.matches('[data-shop-price]')){state.shopPrices[priceKey(e.target.dataset.shopPrice)]=e.target.value;update();return;}
 if(e.target.matches('[data-shop-flag]')){state.shopFlags[e.target.dataset.shopFlag]=e.target.checked;shopRepaint();return;}const {id,value,checked}=e.target;
 if(id==='packOther'&&value)selectPack(value);
 if(id==='burnOpening'){state.burnOpening=value;if(value==='branch')state.burnLetter=true;update();}
 if(id==='burnLead'){state.burnLead=value;update();}
 if(id==='burnObservedCandle'){state.burnObservedCandle=checked;update();}
 if(id==='burnLetter'){state.burnLetter=checked;update();}});
$('refBody').addEventListener('change',e=>{if(e.target.matches('[data-shop-flag]')){state.shopFlags[e.target.dataset.shopFlag]=e.target.checked;shopRepaint();}});
$('refBody').addEventListener('input',e=>{if(e.target?.id==='giftSearch'){filterSearch=e.target.value;const el=$('rankResults');if(el)el.innerHTML=rankResults();}});
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(currentRef)backReference();else if(state.expanded){state.expanded=false;update()}}if(e.altKey&&e.key==='ArrowRight'){e.preventDefault();jump(state.floor+1)}if(e.altKey&&e.key==='ArrowLeft'){e.preventDefault();jump(state.floor-1)}});
// R12: two-page workflow. R11 reference data remains available in context.
const r12GiftOptions=['可用之处已尽，郁积的憎恶','赤红纠缠的蜘蛛巢','紧急授予型搜查官徽章','精神屏蔽力场','红领带','贵宾卡','锐利的针与线','翼形蜡烛','鬼附鞋','冰封的哀嚎','山茶花枝','破碎的眼镜','灰色星座的加护','探戈鸡酱料','翻新的商品','红色流苏'];
const R37_OLD_OPTS={burnVideo:['贵宾卡','锐利的针与线','翼形蜡烛','可用之处已尽，郁积的憎恶','鬼附鞋','冰封的哀嚎','山茶花枝','破碎的眼镜','红色流苏'],wedgeVideo:['贵宾卡','锐利的针与线','可用之处已尽，郁积的憎恶','鬼附鞋','冰封的哀嚎','山茶花枝','破碎的眼镜'],pinkyVideo:['赤红纠缠的蜘蛛巢','贵宾卡','紧急授予型搜查官徽章','灰色星座的加护','山茶花枝','破碎的眼镜','锐利的针与线','红领带','红色流苏','血红鬃毛','冰封的哀嚎','金瓮','翻新的商品','预约优惠券']}; /* R37：老三队只列作者视频里说到的观测 */
function r12OptsFor(team){return window.MD_SOLO_TEAMS?.[team]?window.MD_SOLO_TEAMS[team].predict.options:R37_OLD_OPTS[team]||r12GiftOptions}
const trueSolo=()=>isPinky()&&state.r20Pinky==='few';
const r12Defaults=()=>SOLO()?[...SOLO().predict.defaults]:isPinky()?[trueSolo()?'':'赤红纠缠的蜘蛛巢','贵宾卡','紧急授予型搜查官徽章']:state.team==='burnVideo'&&lineup().candle?['贵宾卡','翼形蜡烛','锐利的针与线']:['贵宾卡','锐利的针与线','可用之处已尽，郁积的憎恶']; /* R36t：默认＝作者推荐的最佳三件观测 */
if(!Array.isArray(state.r12Prediction))state.r12Prediction=r12Defaults();
state.r12Prediction=state.r12Prediction.filter(n=>n!=='未寄出的信'); /* R40b：IV 级饰品不能开局观测 */
state.r12Initial=state.r12Initial||({burnVideo:'烧伤',wedgeVideo:'呼吸法'}[state.team]||'震颤');state.r12Grace=state.r12Grace||'max';const r12Stars=[['起始之星',10,'起始经费与刷新'],['层积星云',10,'经费运营'],['星际旅行',20,'卡包刷新与等级'],['倾落的流星雨',20,'起始经费与饰品'],['双星商店',30,'商店与战斗经费'],['卫星商店',30,'关键词刷新'],['星云的宠爱',40,'等级成长'],['星芒的引导',40,'速度与拼点'],['偶然的彗星',50,'合成与饰品'],['全面的可能性',60,'初始饰品与残影']];if(!Array.isArray(state.r12StarLevels))state.r12StarLevels=r12Stars.map(()=>3);state.r12Wedge=state.r12Wedge||'seven';state.r12Goal='stable';
function r12Sync(){const a=state.r12Prediction;state.burnObservedCandle=a.includes('翼形蜡烛');state.burnOpening=a.includes('鬼附鞋')&&!a.includes('冰封的哀嚎')?'shoes':a.includes('冰封的哀嚎')&&!a.includes('鬼附鞋')?'cries':a.includes('山茶花枝')?'branch':'normal';state.burnLetter=a.includes('山茶花枝')||a.includes('破碎的眼镜')||a.includes('未寄出的信');state.packPriority=state.r12Goal==='stable'?'safe':'gifts';}
r12Sync();
const oldGot=got;got=n=>state.r12Prediction.includes(canonical(n))||oldGot(n);
const oldKey=packKey;packKey=()=>[oldKey(),state.r12Wedge,state.r12Initial,state.r12Grace,...state.r12StarLevels,state.r12Goal,...state.r12Prediction].join('|');
const oldBurnPlan=burnPlan;
// 小指良伪单通的预设路线（按视频总结的分层推荐 + 开局观测调整）
function pinkyPlan(){const a=state.r12Prediction||[],letter=a.includes('山茶花枝')||a.includes('破碎的眼镜'),needFlower=letter&&!a.includes('山茶花枝');
 // R23：5–10层只有6个位置，按作者优先级挑：先保证还没预测的 S 级饰品的包，再走信 / 剑谱路线，最后是 A 级包；挑完按楼层顺序排，时杀复刻放最后
 const want=[...(a.includes('紧急授予型搜查官徽章')?[]:['时间杀人时间复刻']),'2号线','黎明后贯穿而来之楔','LCB定期体检复刻',/* R60：省流图 5–10 层个人建议必去 = 2号线、LCB、黎明后（时杀看徽章）；先保这几个 */...(letter&&!a.includes('破碎的眼镜')?['无改变者']:[]),/* R54：观测了眼镜就不用去无改变者；只观测山茶花枝才要去（证据 09-067） */...(a.includes('红色流苏')?['经验记忆']:[]),...(a.includes('赤红纠缠的蜘蛛巢')&&a.includes('红领带')?[]:['教材']),/* 证据 09-061：只观测蜘蛛巢，教材里还有红领带 */'深夜清扫复刻','经验记忆','20区的奇迹复刻','肉斩骨断复刻'];
 const chosen=[...new Set(want)].slice(0,6),order=['教材','2号线','无改变者','LCB定期体检复刻','深夜清扫复刻','黎明后贯穿而来之楔','经验记忆','20区的奇迹复刻','肉斩骨断复刻','时间杀人时间复刻'];
 const middle=order.filter(n=>chosen.includes(n));
 return ['信仰与侵蚀','地狱鸡',needFlower?'落花':'由子弹画下的句点','憎恶与绝望',...middle,'紫色编码','身负重担者们','拉·曼却领之主','插翅虎','仲春夜之梦2'];}
// R20：路线目标。稳定通关＝难包往后、11层起少打高危包、13层起走低难度卡包；优先饰品成型＝必去专属饰品多的包、11–12层打紫色编码
const R20_HARD_MID=['WARP快车谋杀案复刻','20区的奇迹复刻'];
const R20_SOFT=['插翅虎','仲春夜之梦2','血腥味','精灵童话','永劫的枷锁','去·海·边·激·蟹'];
function r20Goal(plan){plan=[...plan];const stable=state.r12Goal!=='gifts';
 let mid=plan.slice(4,10),late=plan.slice(10,15);
 const tk=mid.indexOf('时间杀人时间复刻');const pinTk=tk===5;
 let core=pinTk?mid.slice(0,5):mid;
 if(SOLO()?.lateFixed)return plan; /* R69：按作者省流图排的队（呼破体系队：紫色编码“队伍战不必须”，不强行顶到11层），不套这条通用规则 */
 if(stable){core=[...core.filter(n=>!R20_HARD_MID.includes(n)),...core.filter(n=>R20_HARD_MID.includes(n))];
  const keep=late.filter(n=>n!=='紫色编码'&&!R20_SOFT.includes(n)).slice(0,2);
  const soft=[...late.filter(n=>R20_SOFT.includes(n)),...R20_SOFT.filter(n=>!late.includes(n))];
  late=[...new Set([...keep,...soft])].slice(0,5);if(SOLO()&&plan.slice(10).includes('紫色编码'))late=['紫色编码',...late.filter(n=>n!=='紫色编码')].slice(0,5);}
 else{if(!core.includes('黎明后贯穿而来之楔')&&!(pinTk?[...core,'时间杀人时间复刻']:core).includes('黎明后贯穿而来之楔')){const i=core.findIndex(n=>R20_HARD_MID.includes(n)||n==='1号线');core[i>=0?i:core.length-1]='黎明后贯穿而来之楔';}
  const burnLike=state.team==='burnVideo'||isPinky();late=[...new Set(['紫色编码',...(burnLike?['身负重担者们']:[]),...late])].slice(0,5);}
 mid=pinTk?[...core,'时间杀人时间复刻']:core;
 return [...plan.slice(0,4),...mid,...late];}
function r12Plan(){const b=state.team==='burnVideo',a=state.r12Prediction;
 const first=state.burnOpening==='shoes'?'无法去爱':state.burnOpening==='cries'?'自动工厂':'信仰与侵蚀';
 const flower=state.burnLetter&&!a.includes('山茶花枝'),glasses=state.burnLetter&&!a.includes('破碎的眼镜');
 let preferred=b?oldBurnPlan():isPinky()?pinkyPlan():SOLO()?soloPlan():[first,'地狱鸡',flower?'落花':'由子弹画下的句点',flower?'由子弹画下的句点':'憎恶与绝望','黎明后贯穿而来之楔','2号线','深夜清扫复刻',glasses?'3号线':'20区的奇迹复刻',glasses?'无改变者':'3号线','时间杀人时间复刻','紫色编码','仲春夜之梦2','血腥味','精灵童话','永劫的枷锁'];
 if(!b&&!isPinky()&&!SOLO()&&state.r12Wedge==='six'&&!glasses){preferred[7]='3号线';preferred[8]='20区的奇迹复刻';}if(!isPinky()&&!SOLO()){if(!b&&preferred[3]==='2号线')preferred[5]='深夜清扫复刻';if(!b&&preferred[5]===preferred[6])preferred[6]='1号线';if(state.r12Goal==='gifts'&&state.r12StarLevels[8]>=2){if(b)preferred[7]='黎明后贯穿而来之楔';else if(glasses)preferred[7]='无改变者';}}if(b&&glasses&&!preferred.includes('无改变者'))preferred[8]='无改变者';
 preferred=r23Reroute(r20Goal(preferred));
 const used=new Set(),out=[],carry=[];
 for(let f=1;f<=15;f++){const base=STORE[state.team][f]?.packs||[], pool=[...new Set([...carry,preferred[f-1],...(f>=5&&f<=10?preferred.slice(f,10):[]),...base].filter(Boolean))].filter(n=>r60Can(n,f)!==false).filter(n=>n===preferred[f-1]||!(window.MD_R50_EXCL?.()||[]).includes(n)); /* R50：本层计划包已走过就先补后面楼层的计划包；别的后台选项才去的包不补进来 */const actual=state.packChoice[(b?'route-v2:':'')+(()=>{const sf=state.floor;state.floor=f;const k=packKey();state.floor=sf;return k})()];
 const nc=n=>(window.MD_R48_NOCARRY||[]).includes(n)&&n!==preferred[f-1]?1:0;const r53Exp=n=>(n===preferred[f-1]||carry.includes(n))&&f<15&&r60Can(n,f+1)===false?(n===preferred[f-1]?0:1):2;const valid=pool.filter(n=>!used.has(n)&&!finished(n)&&!r23Wasted(n)&&(n!=='时间杀人时间复刻'||f>=10)).sort((x,y)=>r53Exp(x)-r53Exp(y)||nc(x)-nc(y)); /* R53：本层是最后能刷到的计划包排前面（例：第3层没走句点，第4层仍保憎恶与绝望）。R48：看下方可选再去的包，不在自己那层时排到后面 */const pick=actual&&r60Can(actual,f)!==false?actual:valid[0]||pool.find(n=>!used.has(n)&&(n!=='时间杀人时间复刻'||f>=10))||''; /* R53：兜底也不选已走过的包 */out.push(pick);if(pick){used.add(pick);const pr=r54Pair(pick);if(pr)used.add(pr)} /* R54：普通版和复刻版算同一个包（饰品池基本相同），走过一个另一个不再排 */
  // 这一层没走预设包（被手动替换或暂时不能出现）→ 预设包顺延到后面的楼层
  const want=preferred[f-1];if(want&&want!==pick&&!used.has(want)&&!carry.includes(want)&&!(window.MD_R48_NOCARRY||[]).includes(want))carry.push(want); /* R48：看下方可选再去的包（2号线、时杀等）不顺延 */
  const ci=carry.indexOf(pick);if(ci>=0)carry.splice(ci,1);}
 return out;
}
const oldCandidates=packCandidates;packCandidates=()=>{if(!state.floor)return [];const first=r12Plan()[state.floor-1];return [...new Set([first,...oldCandidates()].filter(Boolean))].filter(n=>floorAllowed(n)!==false)};
const oldActive=activePack;activePack=()=>{if(!state.floor)return '';const chosen=state.packChoice[(state.team==='burnVideo'?'route-v2:':'')+packKey()];return chosen&&floorAllowed(chosen)!==false?chosen:packCandidates()[0]||''};
const oldGuide=packGuide;packGuide=()=>{const p=activePack();if(isPinky()){const d=source();if(d&&d.packs?.[0]===p)return {...(PACKAGE_INFO[p]||{}),...(BURN_ROUTES[p]||{}),goal:d.goal,warning:d.avoid};}if(p==='时间杀人时间复刻'&&r161Now()!=='gy'){return {...PACKAGE_INFO[p],...BURN_ROUTES[p],goal:'作者省流图：时杀复刻建议放在5–10层最后、发育完全时再去，一次买齐更多震颤专属；怀表推荐 Type E 与 Type Y（反着合）；Type P＋Type L（同色合）也能用，只是要求敌人比我方快，牢内加速后触发不稳，作者本次不优先。紧急授予型搜查官徽章看到必拿。'}}if(p==='无法去爱'||p==='自动工厂'){const g=PACKAGE_INFO[p]||{},r=BURN_ROUTES[p]||{};return {...g,...r};}return oldGuide()};
function r12Select(id,items,value){return `<select id="${id}">${items.map(([k,n])=>`<option value="${escapeHTML(k)}" ${k===value?'selected':''}>${escapeHTML(n)}</option>`).join('')}</select>`}
function r12Gift(n,rank,why=''){return `<div class="r12row"><button class="r12gift" data-item="${escapeHTML(n)}">${giftImage(n)}<span><b>${escapeHTML(n)}</b><small>${escapeHTML(why)}</small></span></button><span class="r12rank">${rank}</span><button data-owned-gift="${escapeHTML(n)}" ${state.r12Prediction.includes(n)?'disabled':''} aria-pressed="${got(n)}">${got(n)?'✓':'＋'}</button></div>`}
function r12Route(){return `<div class="r12floors">${r12Plan().map((n,i)=>`<button data-route-floor="${i+1}" class="${state.floor===i+1?'chosen':''}">${i+1}F <span>${escapeHTML(n||'待核实')}</span></button>`).join('')}</div>`}
function r20InitHint(){return r161Now()==='xd'?r20InitHint0():''}
function r20InitHint0(){const k=state.r12Initial;const t={'呼吸法':'选呼吸开局：开局送的烟斗先别急着用，等拿到雾化吸入器这类能叠呼吸的饰品再拿烟斗。','烧伤':'选烧伤开局：商店“本队推荐”里烧伤饰品会排在前面。','流血':'选流血开局：商店“本队推荐”里流血饰品会排在前面；地狱鸡可定向刷流血找脏污的针与线。','破裂':'选破裂开局：单通通用的选择，商店里破裂饰品排在前面。','震颤':'选震颤开局：商店里震颤饰品排在前面。','充能':'选充能开局：商店里充能饰品排在前面。','沉沦':'选沉沦开局：商店里沉沦饰品排在前面。','斩击':'选斩击开局：商店里斩击饰品排在前面。','打击':'选打击开局：商店里打击饰品排在前面。','突刺':'选突刺开局：商店里突刺饰品排在前面。'}[k];return t?`<span class="r20hint">${escapeHTML(t)}</span><br>`:''}
// R20：小指良开局页的机制、技能替换和 EGO（锈町Rusty 视频字幕）
function r20PinkyNotes(){return `<details class="r20notes"><summary>小指良机制（点开）</summary><p><b>地慧星刀：</b>每个在场的蜘蛛巢队友在第一场战斗给5层，但每回合最多拿25层，所以第一回合放不出大招；第二回合靠三技能叠层，回合结束一定能到50层。</p><p><b>50层：</b>回合结束追击“空间斩·原”（算三技能，攻击容量5，能吃大衣回血），并移除她唯一的混乱线；下一回合出现强化大招“空间斩·残”。</p></details>`}
function r21VarKey(){return state.team==='burnVideo'?state.burnLineup:state.team==='wedgeVideo'?(state.r12Wedge==='six'?'six':'seven'):(state.r20Pinky==='few'?'few':'full')}
function r21VariantSelect(){if(state.team==='burnVideo')return r12Select('r12Lineup',Object.entries(LINEUPS).map(([k,v])=>[k,v.label]),state.burnLineup);if(state.team==='wedgeVideo')return r12Select('r12Wedge',[['seven','7人 · 3楔子+2黎明+2呼吸'],['six','6人 · 3楔子+LCCB良秀+呼吸+震颤']],state.r12Wedge==='six'?'six':'seven');return r12Select('r20Pinky',[['full','蜘蛛巢人格充足 · 牺牲队友'],['few','蜘蛛巢人格不足 · 真单通']],state.r20Pinky==='few'?'few':'full')}

const WEDGE_POISE=[['The Lord of Hongyuan Hong Lu','君主鸿璐'],['Heishou Pack - Si Branch Rodion','蛇罗'],['Full-Stop Office Rep Hong Lu','句点鸿璐'],['Full-Stop Office Fixer Heathcliff','句点希斯克利夫']];
const WEDGE_TREMOR=[['The House of Spiders: The Thumb Nursefather Rodion','拇指罗佳'],['The Thumb East Capo IIII Meursault','拇指默尔索'],['Haute Couture::Le Noir B3F Drying Room Yi Sang','黑派箱']];
function wedgeFillIds(key,choice=state.wedgeFills||{}){
 if(key==='seven')return choice.seven==='leader'?WEDGE_POISE.slice(0,2):choice.seven==='fullstop'?WEDGE_POISE.slice(2):[];
 return [WEDGE_POISE.find(([id])=>id===choice.poise),WEDGE_TREMOR.find(([id])=>id===choice.tremor)].filter(Boolean);
}
function wedgeCounts(key,rows=wedgeFillIds(key)){
 const choice=state.wedgeFills||{};
 const poise=key==='seven'?3+rows.length:4+Number(rows.some(([id])=>id===choice.poise));
 const tremor=key==='seven'?5:4+Number(rows.some(([id])=>id===choice.tremor));
 return {呼吸:poise,震颤:tremor};
}
function wedgeFillPanel(key){
 const choice=state.wedgeFills||{}, rows=wedgeFillIds(key);
 const select=(slot,label,list)=>'<label>'+label+r12Select('wedgeFill-'+slot,[['','请选择'],...list],choice[slot]||'')+'</label>';
 const controls=key==='seven'?select('seven','呼吸组合',[['leader','君主鸿璐＋蛇罗'],['fullstop','双句点']]):select('poise','呼吸位',WEDGE_POISE)+select('tremor','震颤位',WEDGE_TREMOR);
 const missing=rows.filter(([id])=>!state.r39Own?.includes(id)).map(([,name])=>name);
 const {呼吸:poise,震颤:tremor}=wedgeCounts(key,rows);
 const msg=rows.length<2?'请选择补位':missing.length?'未登记：'+missing.join('、'):'补位人格已登记';
 return '<section class="wedge-fills"><b>出战补位</b><div>'+controls+'</div><p class="minor">呼吸 '+poise+'/5 · 震颤 '+tremor+'/5 · '+escapeHTML(msg)+'</p></section>';
}
$('sheetBody').addEventListener('change',e=>{
 const id=e.target.id;
 if(state.team!=='wedgeVideo'||!/^wedgeFill-(seven|poise|tremor)$/.test(id))return;
 const slot=id.slice(10), key=r21VarKey(), next={...state.wedgeFills,[slot]:e.target.value};
 const lineup=window.MD_TEAM_LINEUPS.wedgeVideo;
 const sinners=[...lineup.variants[key].members.map(([k])=>lineup.ids[k].wiki),...wedgeFillIds(key,next).map(([wiki])=>wiki)].map(r53Sinner);
 if(new Set(sinners).size<sinners.length){e.target.value=state.wedgeFills?.[slot]||'';r54Toast('同一罪人只能上一人，请换一个补位。',0,0);return}
 const page=e.target.closest('.r14page'), beforeY=e.target.getBoundingClientRect().top;
 state.wedgeFills=next;persist();update();
 const fixScroll=()=>{const p=$('sheetBody')?.querySelector('.r14page'),curEl=document.getElementById(id);if(!p||!curEl)return;const z=parseFloat(document.documentElement.style.zoom)||1;const d=(curEl.getBoundingClientRect().top-beforeY)/z;if(Math.abs(d)>0.5)p.scrollTop=Math.max(0,p.scrollTop+d);};
 fixScroll();requestAnimationFrame(fixScroll);setTimeout(fixScroll,60);
 document.getElementById(id)?.focus({preventScroll:true});
});
function r20Lineup(){const L=(window.MD_TEAM_LINEUPS||{})[state.team];if(!L)return '';const V=L.variants[r21VarKey()]||Object.values(L.variants)[0];const img=w=>(window.MD_IDENTITY_IMG||{})[w]||'';
 const card=([k,tag,own])=>{const m=own||L.ids[k];if(!m)return '';
  const atlas=window.MD_ATLAS_VIEW?.byWiki(m.wiki)?`<button class="atlas-trigger" type="button" data-identity-atlas="${escapeHTML(m.wiki)}" aria-label="查看${escapeHTML(m.nick||m.cn)}图鉴">图鉴</button>`:'';
  return `<div class="r20id" title="${escapeHTML(m.cn)}">${img(m.wiki)?`<img src="${escapeHTML(img(m.wiki))}" alt="${escapeHTML(m.cn)}">`:'<span class="r13Missing">缺图</span>'}<b>${escapeHTML(m.nick||m.cn.split(' ').pop())}</b>${tag?`<small${tag[0]==='⚠'?' class="r198warn"':''}>${escapeHTML(tag)}</small>`:''}${atlas}</div>`};
 const leadKeys={'黎明浮士德':'dawnFaust','黎明辛克莱':'dawnSinclair','拇指罗佳':'thumbRodion'};
 const lead=state.team==='burnVideo'?leadKeys[burnLead()]:'';
 const front=lead&&V.members.some(([id])=>id===lead)
  ? [V.members.find(([id])=>id===lead),...V.members.filter(([id])=>id!==lead)].map(([id,tag])=>[id,id===lead?'1号位':tag==='1号位候选'?'':tag])
  : V.members;
 const poiseNotes=state.team==='poiseRuptureTeam'&&V.extra?.length
  ? '<details class="r39lineup-notes"><summary>补位与阵容限制</summary>'+V.extra.map(note=>'<p>'+escapeHTML(note)+'</p>').join('')+'</details>':'';
 const fills=state.team==='wedgeVideo'?wedgeFillPanel(r21VarKey()):'';
 const fillCards=state.team==='wedgeVideo'?wedgeFillIds(r21VarKey()).map(([wiki,nick])=>{
  const tag=WEDGE_POISE.some(([w])=>w===wiki)?'补位·呼吸':'补位·震颤';
  const atlas=window.MD_ATLAS_VIEW?.byWiki(wiki)?`<button class="atlas-trigger" type="button" data-identity-atlas="${escapeHTML(wiki)}" aria-label="查看${escapeHTML(nick)}图鉴">图鉴</button>`:'';
  return `<div class="r20id r20fill" title="${escapeHTML(nick)}">${img(wiki)?`<img src="${escapeHTML(img(wiki))}" alt="${escapeHTML(nick)}">`:'<span class="r13Missing">缺图</span>'}<b>${escapeHTML(nick)}</b><small>${tag}</small>${atlas}</div>`;
 }).join(''):'';
 const placeholders=(state.team==='burnVideo'&&state.burnLineup==='fallback')||(state.team==='noirCharge'&&V===L.variants.four11);
 const extra=(state.team==='wedgeVideo'?[]:V.extra||[]).map(t=>placeholders?'':`<div class="r20id r21extra"><span class="r21q">＋</span><b>${escapeHTML(t)}</b></div>`).join('');
 return `<div class="r20lineup"><b>推荐人格 <small>按顺位；缺核心人格不建议玩</small></b><div class="r20ids">${front.map((m,i)=>r163Top(card(m),i,m[1])).join('')}${fillCards}${extra}</div>${placeholders?`<div class="todoSlots"><b>还需补 2 人 · 游戏内选择</b>${V.extra.map(t=>'<span>'+escapeHTML(t)+'</span>').join('')}</div>`:''}${fills}${poiseNotes}<p class="minor">${escapeHTML(V.order)}</p>${r161Bridge(card)}<details><summary>技能替换 / EGO（作者推荐）</summary>${L.skills.map(([w,t])=>`<p><b>${escapeHTML(w)}：</b>${escapeHTML(t)}</p>`).join('')}<p><b>EGO</b></p>${L.ego.map(e=>`<p>· ${escapeHTML(e)}</p>`).join('')}</details></div>`}
// 玩法页签：这队怎么玩（来自攻略）
const PLAY_QUICK={/*R227<*/
 gyCharge:{steps:["核心：五位黑派，黑唐、黑玛、黑箱、黑良、黑宝。凑齐就能组，新人也合适。","黑唐放1号位；2号位推荐黑玛，清小怪快，黑箱、黑良、黑宝也行。其余随意。","5人队有两人能行动两次；6人队再加改衣罗，人多，打高难更稳。","只有4位充能震颤人格：再补1个充能、1个震颤，凑满各5人。凑齐五位黑派就换下补位。","充能补位：环指浮、AEDD虫、红神辛、裁缝之王夫。震颤补位：黎明虫、尤娜浮、楔子奥、拇指默、拇指父辈罗。","黑唐的三技能不能转强化三，反击才能转；想看大数字要手动操作。","后备都是泛用的，没有必须带的，可以自己换。","开局增益全部点到 ++，倾落的流星雨、全面的可能性可以不强化。层积星云：每层卖1件没用的饰品换经费；偶然的彗星：每层尽量手动合成1件四级。","选苦难只看敌人点数涨多少：1 等级＝1 攻击等级，1 点拼点 / 基础 / 最终威力＝3 攻击等级，选总数最低的两个。","苦难总数一样时，先选拼点威力，再选攻击等级。1–2 层影响小，可以按层底奖励选。硬币威力提升在 1–10 层选一两次就好。","不管苦难也要拿：枷锁；要合送达的信，还有山茶花枝、破碎的眼镜。白瓷砚滴只要没绑“硬币威力 +2”也可以拿。","11–15层制约全选。隐藏关11–12层随便打，13层打不过用金枝，14–15层不推荐。"],ego:["视频没有讲 E.G.O，配队码里都是初始的。"]},/*>R227*/
 gyWedge:{steps:['核心：楔子三人＋黎明虫。7人队再加尤娜浮和2个呼吸，6人队加lccb良和1个呼吸。两种都行。','楔子奥放1号位；2号位放楔子唐、楔子辛或黎明虫，7人队还能放尤娜浮。其余随意。','6人队楔子奥能行动两次，但上不了尤娜浮，还必须带lccb良。','输出高、回血少：石版字符、采血包、偏见、灰色大衣、便携式急救包，拿到别扔。','拿到榜样，就把想强化的收尾人放到编队最后。','选苦难只看敌人点数涨多少：1 等级＝1 攻击等级，1 点拼点 / 基础 / 最终威力＝3 攻击等级，选总数最低的两个。','苦难总数一样时，先选拼点威力，再选攻击等级。1–2 层影响小，可以按层底奖励选。硬币威力提升在 1–10 层选一两次就好。','不管苦难也要拿：枷锁；要合送达的信，还有山茶花枝、破碎的眼镜。','11–15层制约全选。隐藏关11–12层随便打，13–14层打不过用金枝，15层不推荐。','2个呼吸的搭配：句点宝＋句点夫；句点宝＋lccb良，句点夫待命；君主宝＋蛇罗；里恩箱＋小蓝良。','嫌动画多，给楔子三人换外观投影。'],ego:['视频没有讲 E.G.O，配队码里都是初始的。']},
 gyPoise:{steps:['核心 5 人：君主宝、酒辛、惜春玛、蛇罗、蛇默。6 人队先补马箱，7 人队再补兔浮或蛇虫。','君主宝放 1 号位，能吃满逆鳞：葬花楔；惜春玛放 6 号位，能吃满切磋琢磨。不想吃满就随意放。','1–10 层蛇罗排在蛇默前面，君主宝三技能会优先连携蛇罗清小怪；11–15 层谁先都行。两人都要排在其他黑兽前面。','7 人队：后备塞满黑兽并编入待命，君主宝能吃满红布，也凑够 12 个破裂或呼吸人格。','呼破人格不够：4呼破＋1呼吸＋1破裂。呼吸可用食指李箱、楔子奥、食指堂、小指良，凑够人再换下。','黛玉良会抢君主宝的重投，尽量不带。','选苦难只看敌人点数涨多少：1 等级＝1 攻击等级，1 点拼点 / 基础 / 最终威力＝3 攻击等级，选总数最低的两个。','苦难总数一样时，先选拼点威力，再选攻击等级。1–2 层影响小，可以按层底奖励选。硬币威力提升在 1–10 层选一两次就好。','不管苦难也要拿：枷锁；要合送达的信，还有山茶花枝、破碎的眼镜。','11–15 层制约全选。隐藏关 11–12 层可以打，13–14 层打不过用金枝，15 层不推荐。'],ego:['连携：污血泣泪（鸿璐、以实玛利、辛克莱）带 2 个以上，需要四破。带着就有效果，不用手动放；没有也能玩。','释放：鸿璐的长按，用侵蚀释放；以实玛利、辛克莱的正常释放。','强化：合成欲望残片、洞穿的记忆；以实玛利的再加骄慢残片。']},
 burnVideo:{steps:['3 拇指＋3 黎明：拿到翼形蜡烛，黎明辛也算烧震人格，6 人全是烧震。带拇指辛凑 8 亡命徒就是 4＋2，不用蜡烛，直接让拇指罗当 1 号位。','3＋3 时黎明浮、黎明辛、拇指罗都能当 1 号位。黎明辛三技能是单币，怕不稳就多留二技能。','体系饰品只看前场：烧伤、震颤各要 5 人。没有拇指母子：3 黎明＋雷横默，再补一个烧伤、一个震颤（如楔子奥）。','只有 5 亡命徒又没有沉沦，不用去琥珀色的黄昏。','2 层地狱鸡优先拿鸡腿和鸡酱。中段优先 2 号线、教材、LCB 定期体检；时杀靠后。','全队没有强回复：终末日历这类磨血战尽快结束。星光点满。'],ego:['输出：空洞（浮士德 / 默尔索）、拘束（希斯克利夫）、和声（辛克莱）、未照耀的荣光（格里高尔）。','生存：指令：熔毁（浮士德，拼点和生存都好）；没有就带液囊（浮士德）。一生炖菜（辛克莱）也行。','加伤被动：镜反射触觉、步入晚霞（都是罗佳）。没有 E.G.O 也能通关。']},
 wedgeVideo:{steps:['3 位楔子都是呼吸震颤，再补 2 呼吸＋2 震颤就能开体系（322）；带 LCCB 良秀只要再补 1 呼吸＋1 震颤（411），6 人首位有双槽。','想看楔子＋黎明连携就带 2 位黎明（要上 7 人）；连携不是必须，震颤换黑派、拇指、裁缝罗也行。','呼吸两人组：双句点（都是闪避，好处理单容量技能）或君主宝＋蛇罗（总伤更高）。','三位楔子都上就拿白色领巾：返还一半胜机，强化三技能追击能循环起来。','楔子奥三技能是单币，高层理智制约下容易失手，要手动留意；道中多留二技能打得快。','呼吸开局先处理掉烟斗，拿到雾化吸入器再拿。去不思观望就在后台多编呼吸 / 破裂人格。','拿到黑色三角帽，再去血腥味拿拍手啪啪。'],ego:['续航：一生炖菜（辛克莱）、指令：熔毁（浮士德）或液囊（浮士德）。','输出：黑檀枝干（奥提斯）、拘束（希斯克利夫 / 奥提斯）、和声（辛克莱）、以爱与憎之名（堂吉诃德）、污血泣泪（鸿璐）。有啥用啥，没有也能通关。']},
 pinkyVideo:{steps:['开局观测赤红纠缠的蜘蛛巢（教材里拿不稳；没有它，牺牲的队友会复活）。','蜘蛛巢人格够就把后台全部牺牲，吃撕裂而出之蝶（加威力、自解混乱、护盾）。','蜘蛛巢人格很少：当真单通玩，可凑 12 名呼破吃水中月，这时不用拿蜘蛛巢。','第 1 回合地彗星刀最多 25 层；第 2 回合末攒到 50 层，回合结束放强化三技能（移除混乱条），下一回合还会再出一个强化大招。','多换三技能没问题；二技能傲慢，单通建议留一个（打马蒂亚斯这类反击怪也好用）。','2 层地狱鸡争取火热多汁琵琶腿、探戈鸡酱料；盾牌和影织斗笠优先。','拿到空洞的自尊后赢 6 场可转化；高压包按路线的截止层走。星光点满。'],ego:['输出：三千大世界（良秀，能吃三种体系）。','第四根火柴之焰（良秀）是多容量，可配灰色大衣回血。轻蔑，敬畏（良秀）基础攻击容量是 1，吃不到大衣回血。不带 E.G.O 也能通关。']},
 crimsonSinclair:{steps:['开局观测宅邸模型八音盒：第 2 回合拿到狂暴才免疫混乱，第 1 回合被打混乱就会卡住。','回合结束时无止境的饥饿满 100 层，下回合用最左行动槽下排转换出的三技能变身（若被 EGO 或闪避替换而没用出，就不会变身），一般在第 4 回合；变身后拔除混乱条。','充能偏少，长线多槽时充能会归零，迫切的饥饿就会扣血：建议拿再来一杯！和电击斧。','呼吸更推荐去不思观望：凑 10 名呼破，顺手凑 8 名充破；凑不齐就去血魔包（重新开园的拉·曼却领）。','第 1 层打不过（尤其信仰与侵蚀）就大方伪单通，之后基本没有难点。','不是震颤人格，不用去时间杀人时间复刻，徽章直接观测。星光点满。'],ego:['续航：和声（辛克莱）最推荐，多容量能吃大衣回血，还是流血本家；也可带提灯（辛克莱）。','污血泣泪（辛克莱）会自爆，不太推荐。没有 E.G.O 也能玩，要多注意流血和血量。']},
 jeongIshmael:{steps:['最左行动槽的技能颜色决定组札颜色；打出对应颜色得花札，三技能 / E.G.O 和同色连续再各加一层，满 5 层放光斩。','全换三技能最省事，两回合就能攒满 5 层；留一、二技能会打乱组札。','开局观测八音盒（没有自解混乱）和霜冻足迹小件：1 层合霜冻足迹，5–10 层去沉溺的忧郁拿乌云。','队里含主位凑 10 名沉沦满额触发乌云；硬币多会断气：再凑 6 名呼破去不思观望，或去血魔包拿自由通行证。','送达的信相性一般（组札看发牌），山茶花枝和眼镜只能观测一个；打不过就伪单通。','星光点满。'],ego:['E.G.O 颜色对也能组札，还额外加一层花札。','忧郁色：捕鲸叉、涌潮悲歌（都是以实玛利，被动也好），往昔、蝍蛆杀（以实玛利）也行。','群攻：盲目（以实玛利）。不全换三技能时，可以带怠惰、暴怒色的 E.G.O。']},
 noirHonglu:{steps:['开局观测宅邸模型八音盒（没有自解混乱，单混乱线）。','攻略示例：前两回合各完成一次三技能攻击，回合结束攒满 2 层准备后，第三回合进入倾听时刻。此时二技能第 2 枚、三技能第 3 枚硬币各可重投一次（每技能限一次），一技能不重投。护盾精纺大衣最多 75，基本都能满额触发。','商店换技时建议保留忧郁一技能（吃简历、大衣）；常规换 105，满额触发送达的信换 114。','三技能直接消耗 15 充能、自己不回充能，充能总是不够；不要因为“充能”标签去 W 列车。','还是会断气：不思观望（10 名呼破）和血魔包选一个；不去不思观望，可以观测自由通行证省掉血魔包。','守备获得援护防御，白瓷砚滴有收益，可以观测。星光点满。'],ego:['保命：次元撕裂者（鸿璐）。输出：宁作吾（鸿璐）。两个选一个带就行。','拒绝宣告（鸿璐）给充能三技能加伤，还是打多。污血泣泪（鸿璐）会自爆，不太推荐。不带 E.G.O 也能通关。']},
 noirYisang:{steps:['开局观测宅邸模型八音盒（没有自解混乱；楔子卡包的骑士的自尊不一定拿得到）。','只要有再来一杯！就能完全自循环充能，不用充能斧、W 浮。打击人格，拿到幼·兄登场基本无限补弹。','推荐凑 8 名子弹人格合亡命之徒（8 弹药走琥珀色的黄昏）；凑不出也能玩。','断气就在不思观望（最好 10 名呼破，6 名勉强）和血魔包里选一个；一般靠子弹书和通用呼吸饰品不会断气。','二技能忧郁，建议保留（吃简历、大衣）。追击要三层处罚，牢内表现一般，随缘就好。','贾母战打后方，避开摇篮。星光点满。'],ego:['三千大世界（李箱，能吃三种体系，输出和拼点都强）或狐雨（李箱，给敌人更多负面、给自己增益）。','HE：庄严哀悼（李箱，输出更好）；次元撕裂者（李箱）给体系加成。第四根火柴之焰（李箱）作者没试过。没有 E.G.O 也能通关。']},
 noirIshmael:{steps:['开局必定观测宅邸模型八音盒：没有自解混乱，也不免疫混乱、不锁血。','三技能或守备得高光媒介剂：打带束缚或染色丝的敌人，伤害 +20%，震颤多加 1 层；回合结束还换 1 层迅捷。','迅捷会攒加速针，满 12 层三技能变强化大招。一回合最多 4 层，基本都能吃满，不用管。','三技能耗 5 层保存（超亚光双倍 10 层），第一枚硬币回 4 层。带 W 浮支援理论上无限充能，再来一杯！返 5 层。电击斧不用拿。','硬币多，容易断气：凑 10 名呼破去不思观望，凑不够去血魔包拿自由通行券。','三个攻击技能都是打击，拿到幼·兄登场能吃回血；三技能是多容量，能吃灰色大衣回血。','星光点满。'],ego:['推荐：污血泣泪、盲目、涌潮悲歌、捕鲸叉（都是以实玛利）。','往昔、圣诞梦魇（以实玛利）也能吃大衣回血。']},
 wildHeathcliff:{steps:['核心合成：宅邸模型八音盒＋心意相悖的折射玻璃管＝狂风呼啸的山丘（永续上马、加威力加伤、额外得棺），每回合都能放强化三技能。','永续上马后不再靠上马解混乱，但八音盒的解混乱还在，所以开局观测八音盒。','编入 10 名沉沦满额触发乌云：观测霜冻足迹小件，1 层合霜冻足迹，5–10 层去沉溺的忧郁。','二技能嫉妒能吃鞘翅，强化三只有 2 币，一般不断气，可以不去不思观望和血魔包。','11 层前多留 3–4 个二技能清杂，高层再多换三技能；全换三会被判成负硬币人格吃麻痹。','三技能是忧郁打击，能吃即时回血；有破布时强化三拼点和理智更稳。星光点满。'],ego:['首选拘束（希斯克利夫），清杂、拼点都好。','需要回血：空即是色、迁居申请、失衡惯性（都是希斯克利夫）是多容量，配灰色大衣回血。不带 E.G.O 也能通关。']},
 wedgeOutis:{steps:['有胜机就在回合开始自解混乱（不消耗胜机）；闪避、E.G.O 也算使用技能，第 1 回合入混第 2 回合也能解。','突刺、没有忧郁技能，缺强回复；三技能单币，高层理智制约下拼点不稳。','编入 12 名呼吸破裂人格再去不思观望（镜中花＋水中月）；凑不齐就不用去。','优先观测白瓷砚滴（闪避时获得援护防御就能触发）。有自解混乱，不用观测八音盒。','道中多留二技能（币多、动画短），高层拼点再多换三技能。走时杀，四级怀表别合。','单通跳过白色领巾、折断的枪尖。星光点满。'],ego:['输出：拘束（奥提斯，她唯一的 WAW）。','回血：我出剪刀，你呢？（奥提斯）或黑檀枝干（奥提斯），多容量，配灰色大衣回血。没有 E.G.O 也能通关。']},
 crimsonRing:{steps:['6 人：红神辛、红衣玛、红夫、红虫＋环指父辈、环指子辈，1 号位有双槽。红派四人一起上，红神才能爽吸血。','1 号位：环指父辈零帧起手批发群攻；红神辛要两回合才变身，但变身后上限更高、长线更好。路线随 1 号位变化。','红虫守备时和 1 号位链接，前两回合用守备把线变成黄线，加伤更多。','没有环指父女：单挂充能选裁缝罗、经理堂（护盾缓解红神吸血）；流血可挂黄蜂默。兔子夫不建议上。','组队不用拿电击斧。2 号线优先，W 列车放到 9–10 层；环指当 1 号位再走杰作路线。','黑色三角帽可以配真理之钟这类通用震颤饰品。有心可以试试血香降临：全队（含后台）10 名流血人格吃满，不是必须。','影织斗笠优先；只有很缺呼吸法才走血魔包。星光点满。'],ego:['和声（辛克莱，流血本家、还能拐队友）、盲目（以实玛利，充能本家）、空洞（浮士德 / 默尔索，吃呼沉充）。','拘束（希斯克利夫）、未照耀的荣光（格里高尔）、污血泣泪（鸿璐）也不错。这队不太需要 E.G.O。']},
 noirCharge:{steps:['五位新时代充震（黑派堂、黑派良、黑派宝、黑派箱、裁缝罗）就能开体系饰品：前场基础攻击技能里充能、震颤各 5 人。','只上 5 人时裁缝罗当辅助，开局槽位多的战斗（雷叔叔、紫色编码）有压力；怕的话再加 1 人（玫瑰默），不加也能玩。','黑派堂免疫混乱，还给全体黑派套盾。除了裁缝罗都是打击，拿到幼·兄登场能吃强回复。','缺人时：充能挂环指父女、W 夫、蜈蚣虫或红神辛；震颤挂黎明虫、黎明浮或拇指人格。','中段优先 2 号线；W 列车和时杀留到 9–10 层。有山茶花枝再考虑无改变者。','高压包按路线的截止层走。星光点满。'],ego:['群攻：以爱与憎之名（堂吉诃德，充能本家）、三千大世界（良秀 / 李箱，能吃三种体系）。','带了默尔索或浮士德，有空洞（默尔索 / 浮士德）就带上。污血泣泪这类多容量高伤害也行。']},
 middleTeam:{steps:['5 位三灯中指（中指奥、夫、玛、辛、堂）就能凑够流血体系人数；作者偏好只上这 5 人，让主 C 吃双槽。','中指默是二灯，没有“嫉妒共鸣够了反击变大招”的机制，三技能还是暴怒，主要用来凑共鸣；5 人齐了上场意义不大。','7 人烧血：再加六协箱＋目灯虫（目灯虫稳定最后行动，不会打断嫉妒共鸣）；出不出烧伤区别不大。','还是要进店换技能：敌人混乱或全用非攻击技能时，我方打不出反击；能拼赢就直接打攻击技能。中指奥靠三技能也能暖机。','送达的信、血红鬃毛和中指相性不好，不用专门拿。','中段走 2 号线、深夜清扫复刻；后段去即刻处刑时间拿中指规矩。星光点满。'],ego:['输出：拘束（希斯克利夫，被动还能辅助；奥提斯的也行）、盲目（以实玛利）。','续航：一生炖菜（辛克莱）、我出剪刀，你呢？（堂吉诃德）；上目灯虫时可带荆棘花园（格里高尔）。不带 E.G.O 也能通关，有时反而拖慢攒共鸣。']},
 despairRodion:{steps:['全程保持常态正位：两层守护、减伤、加防，下限稳；逆位（负理智）高层拼点不稳，还容易被打进侵蚀。','常态正位不需要守备叠泪锋。拿到信念后才可以守备两次叠泪锋（理智保持满）；这时要处理掉朱红蛾群，它在回合开始打死敌人就不会触发信念，会掉理智。','开局观测八音盒（没有自解混乱）和霜冻足迹小件，1 层自动工厂合霜冻足迹。','全队含主位凑 10 名沉沦满额触发乌云。三技能傲慢能吃雾化吸入器，一般不断气，不用去不思观望。','一技能忧郁建议保留（强回复），常规换 105 或 204；二技能嫉妒可以全换掉。','落花、沉沦泛滥等难包打不过可改伪单通。星光点满。'],ego:['辅助：冰结之爪（罗佳），被动可以开。拼点：血欲（罗佳），高层也能用。','回血：执行（罗佳）这类多容量 E.G.O 配灰色大衣。']},
 drunkenSinclair:{steps:['启动：最左槽弃掉三技能得 6 层小酌（真）；满 8 层且没有精神觉醒时，下回合开始换 1 层精神觉醒。有清酒酒壶，开场就有 1 层精神觉醒。','第 1 回合别打出三技能，用闪避或一、二技能把它弃掉。第 2 回合最左槽继续弃三技能，别的槽位打出三技能（会变成真-真镇终斩），用完得浪浪。第 3 回合三技能变成醉睡浪浪。','有醉睡浪浪的回合先打它。先用别的三技能会耗掉精神觉醒，醉睡浪浪就变回普通三技能。浪浪每场战斗只能得 1 次。','真-真镇终斩和醉睡浪浪不弃牌，用它们的槽位拿不到小酌（真）。','没有自解混乱，也吃不到污血泣泪连携的解混乱：开局必定观测宅邸模型八音盒。','后台：Dieci李箱、Dieci默尔索的弃牌被动能提高生存。12 名呼吸／破裂吃满水中月，凑不齐也行。','呼吸开局先把烟斗卖掉或合成掉，拿到雾化吸入器以后再拿。星光点满。'],ego:['不带 E.G.O 也能通关，带了回复更多。','推荐和声（辛克莱）：伤害高，还加伤、加攻击等级，被动能回理智和体力。','推荐污血泣泪（鸿璐、以实玛利、辛克莱三张）：用之前能得“孑然一身-君”，体力降到 1 以下时本回合不会阵亡，之后回 60% 体力（每场战斗 1 次）。编入就行，不用上场。','低泣（辛克莱）：套盾，盾量不少；用多了掉理智，有信念更好用。','迫近之日（辛克莱）：补强壮，可带可不带。一生炖菜（辛克莱）：单通吃不到回血，可以试侵蚀，不带也行。']},
 poiseRuptureTeam:{steps:['建议上场：蛇罗、君主宝、醉辛、惜春（都有专属饰品）；剩下的位置在蛇默、蛇虫、黛玉、五默里挑。蛇默和五默同罪人，不能一起上。','6 人：惜春放第 6 位吃专属。带五默＋黛玉＝全队只有蛇罗一只黑兽，君主宝每次连携都拉蛇罗，蛇罗一回合能放三个大招。','带蛇默＋蛇虫＝君主宝吃到更多黑兽加成，也没有黛玉抢红币，可以把君主宝放 1 号位吃双槽。5 人就四选一，道理一样；惜春吃不到专属也能玩。','黛玉会在惜春打完后马上追击，常抢掉君主宝的红币。','1 号位：蛇罗数值最高，君主宝机制最全，醉辛上限稍低，三个都行。','送达的信给蛇罗、君主宝、醉辛；呼吸合成的桶装烈酒会弃牌，花信启动会变慢。','呼吸开局先处理掉烟斗，拿到雾化吸入器这类开局给呼吸的饰品后再拿。星光点满。','去不思观望就上 12 名呼破：加伤拉满，还能在命中并暴击时触发水中月解负面。单挂空间不大；硬要挂，破裂挂兔浮、马箱、鸡夫，呼吸挂楔子奥、句点夫。'],ego:['连携：污血泣泪（鸿璐、以实玛利、辛克莱三人的，有就三个都带）。出伤：和声（辛克莱）、宁作吾（鸿璐）。','续航：一生炖菜（辛克莱）、执行（罗佳）；镜反射触觉（罗佳）补一点加伤。没有 E.G.O 也能玩。']}
};
const BURN_SKILL_QUICK=[
 ['黎明浮','常规 105／006；吃山茶花枝 015／114。'],
 ['黎明辛','常规 105／114／123／132／141；吃送达的信时去掉 105。缺续航留一技能，首位怕三技单币可多留二技。'],
 ['黎明虫','吃山茶花枝 015；常规 015／006。'],
 ['拇指罗','常规 105／006；吃山茶花枝＋送达的信 015／114。'],
 ['拇指夫','追击用 015；不吃决意或山茶花枝可 006。'],
 ['雷横默','吃决意或送达的信用 114；否则 006。'],
 ['拇指辛','吃送达的信用 114；否则 006。']
];
function r21Play(){
 const guide=PLAY_QUICK[state.team];
 return '<div class="panelCard r21play"><b>玩法 · '+escapeHTML(TEAM_SHORT[state.team]||'')+'</b>'+
  (guide?'<ul class="r21quick">'+(trueSolo()?['真单通无需牺牲队友，也不用观测蜘蛛巢。',...guide.steps.slice(2)]:guide.steps).map(t=>'<li>'+escapeHTML(t)+'</li>').join('')+'</ul>':'')+'</div>';
}
function r12Setup(){const b=state.team==='burnVideo';return `<div class="panelCard"><b>① 阵容</b><p>${r21VariantSelect()}</p>${r20Lineup()}${b?`<label>一号位 ${r12Select('burnLead',lineup().leads.map(x=>[x,x]),burnLead())}</label>`:''}</div><div class="panelCard"><b>星光 / 初始关键词</b><p>${r12Select('r12Grace',[['max','全部点满（作者推荐）'],['partial','星光不够，自己挑']],state.r12Grace)}</p><p>已选 ${r12Stars.reduce((sum,x,i)=>sum+x[1]*state.r12StarLevels[i],0)} / 930 星光（观测另算）</p><details ${state.r12Grace==='partial'?'open':''}><summary>逐项设置</summary>${r12Stars.map(([n,c,d],i)=>`<div class="r12row"><span style="flex:1">${n}<small> · ${d}</small></span>${r12Select('r12Star'+i,[[0,'不选'],[1,'基础 '+c],[2,'+ '+2*c],[3,'++ '+3*c]].map(([k,v])=>[String(k),v]),String(state.r12StarLevels[i]))}</div>`).join('')}</details><label>初始关键词 ${r12Select('r12Initial',(SOLO()?SOLO().initial:isPinky()?['烧伤','流血','呼吸法','破裂','震颤']:b?['烧伤','震颤']:['呼吸法','震颤']).map(x=>[x,x]),state.r12Initial)}</label><p class="minor">${r20InitHint()}${b?'作者说烧伤或震颤都行':SOLO()?(SOLO().initialNote||'按本队体系：'+SOLO().initial.join('、')).replace(/。$/,''):isPinky()?'作者说按人格选烧伤、流血、呼吸法都行，也可以选单通常用的破裂、震颤':'作者说呼吸法或震颤都行'}。<a href="https://limbuscompany.wiki.gg/wiki/Mirror_of_Sisyphe" target="_blank">星光详细说明 ↗</a></p></div><div class="panelCard"><b>开局观测 · 最多三件</b>${r36PredHint()}${[0,1,2].map(i=>`<div class="r12row">${state.r12Prediction[i]?giftImage(state.r12Prediction[i]):''}${r12Select('r12Pred'+i,[['','不选'],...[...new Set([...r12OptsFor(state.team),...(state.r12Prediction[i]?[state.r12Prediction[i]]:[])])].filter(n=>n===state.r12Prediction[i]||!state.r12Prediction.includes(n)).map(n=>[n,r37Tag(n)])],state.r12Prediction[i]||'')}</div>`).join('')}<button data-r12-default="1">恢复推荐</button>${state.r12Prediction.includes('翼形蜡烛')&&(!b||!lineup().candle)?'<p class="minor">注意：当前阵容未确认满足三黎明条件，蜡烛不是推荐默认项。</p>':''}</div><div class="panelCard"><b>完整 15 层预设</b><p class="minor">原视频整理路线 + 条件推导；随机刷包不保证。切换配置会重新规划。星光与初始关键词主要影响运营，非每项变化都必然改变选包。</p>${r12Route()}</div><button class="r12start" data-r12-start="1">开始镜牢 → 第 1 层</button>`}
function r12Trials(){const f=state.floor;if(f<=10){return `<p class="minor">层末普通强化：以下为按机制推导的相对风险排序，并非确认每层出现的词条。以实际数值和组合为准。</p>${['防御等级 / 防护','生命值 / 伤害减免','攻击伤害提升','攻击等级提升','拼点 / 基础 / 最终威力提升','硬币威力提升'].map((n,i)=>`<div class="r12trial"><b>${i+1}. ${n}</b><small>${i<2?'优先比较':i<4?'谨慎': '尽量避免'}${i===5?' · 多硬币敌人尤其危险':''}</small></div>`).join('')}`};return R7.byFloor(f).map(x=>({...x,r:R7.assess(x,{stagger:true,sp:state.team==='wedgeVideo'},state.team)})).sort((a,b)=>a.r.value-b.r.value||a.points-b.points).map((x,i)=>`<div class="r12trial"><b>${i+1}. ${escapeHTML(x.name)} · ${x.points}分</b><small>${escapeHTML(x.r.band+' · '+x.rule)}</small></div>`).join('')+'<p class="minor">不必为稳定通关强行全制约；排序为建议。</p>'}
function r12Shop(){const b=state.team==='burnVideo',f=state.floor;const list=SMART.filter(g=>!g.clearOnly&&!g.special&&!got(g.name)).map(g=>({g,v:teamScore(g)+(g.group==='economy'?(f<=5?18:f>=11?-45:0):0)+(g.group==='survival'&&f>=11?14:0)})).sort((a,b)=>b.v-a.v).filter(x=>x.v>=45).slice(0,8);return list.map(({g,v},i)=>r12Gift(g.name,i<3?'S':i<6?'A':'B',g.why)).join('')+`<details><summary>原攻略商店图示排名</summary>${['general-recommend-1','general-recommend-2','general-recommend-3','general-recommend-4'].map(x=>`<img class="r12chart" src="./assets/tier-guide/${x}.webp" alt="攻略排行图">`).join('')}</details>`}
renderSheet=()=>{const f=state.floor; $('sheetTitle').textContent=f?'第 '+f+' 层 · 实战指挥':'开局准备';if(!f){$('sheetBody').innerHTML=r12Setup();return;}const d=source(),p=activePack(),pg=packGuide()||{},targets=[...new Set([...packTargets(p),...activeGifts()])];$('sheetBody').innerHTML=`<div class="panelCard"><b>01 · 卡包首选 / 备选</b><div class="visualList">${packCandidates().slice(0,3).map(packCard).join('')}</div><p>${escapeHTML(pg.goal||d?.goal||'按实际候选选择')}</p><details><summary>其他实际卡包 / 全15层路线</summary>${r12Select('packOther',[['','选择实际出现的其他卡包'],...candidateNames().filter(n=>floorAllowed(n)!==false).map(n=>[n,n])],'')}${r12Route()}</details></div><div class="panelCard"><b>02 · 本层目标饰品</b>${targets.length?targets.map((n,i)=>r12Gift(n,got(n)?'✓':i===0?'S':'A',got(n)?'已获得': '点击查看效果、来源与配方')).join(''):'<p>暂无核实的固定目标。</p>'}<p class="minor">限定池非保底；以实际事件或商店为准。</p></div><div class="panelCard"><b>03 · 商店购买排名</b>${pg.shop?`<p>${escapeHTML(pg.shop)}</p>`:''}${r12Shop()}</div><div class="panelCard"><b>04 · ${f<=10?'敌方强化':'高层制约'}</b>${r12Trials()}</div><div class="panelCard"><b>05 · 事件 / 战斗</b>${[pg.priorityNode,pg.event,pg.combat,pg.warning].filter(Boolean).map(x=>`<p>${escapeHTML(x)}</p>`).join('')||'<p>按实际地图与技能判断。</p>'}<details><summary>更多实战依据</summary>${verifiedPackPanel()}${r9Context('packs')}<button data-open="bosses">BOSS 攻略</button></details></div><button class="r12start" data-r12-next="1" ${f===15?'disabled':''}>${f===15?'已到最终层':'下一层 →'}</button>`};
const oldUpdate=update;update=()=>{state.stage='packs';oldUpdate();$('phases').hidden=true;};
const oldChange=changeTeam;const r120Init=()=>SOLO()?SOLO().initial[0]:state.team==='burnVideo'?'烧伤':state.team==='wedgeVideo'?'呼吸法':'震颤'; /* 玩家改过的初始流派和观测按队伍各自记住，换队再回来不重置；没改过的跟随推荐 */changeTeam=t=>{if(t!==state.team){const by={...(state.r120Setup||{})},was=state.r12Prediction||[],own=state.r12Initial!==r120Init()||JSON.stringify(was)!==JSON.stringify(r12Defaults());if(own)by[state.team]={i:state.r12Initial,p:[...was],a:!!state.pinkyPredAuto};else delete by[state.team];state.r120Setup=by;state.team=t;state.pinkyPredAuto=isPinky();state.r12Prediction=r12Defaults();state.r12Initial=r120Init();const keep=by[t];if(keep){if(Array.isArray(keep.p))state.r12Prediction=[...keep.p];if(keep.i&&(!SOLO()||SOLO().initial.includes(keep.i)))state.r12Initial=keep.i;state.pinkyPredAuto=!!keep.a}r12Sync();}oldChange(t);state.expanded=true;update()};$('team').onchange=()=>changeTeam($('team').value);
const r12Replan=(keepChoices=false)=>{if(!keepChoices)r185Drop();r12Sync();state.expanded=true;update()};
$('sheetBody').addEventListener('change',e=>{const id=e.target.id,v=e.target.value;if(id==='r12Team'){changeTeam(v);return;}if(id==='r12Lineup'){state.burnLineup=v;state.r12Prediction=r12Defaults();}else if(id==='r12Wedge')state.r12Wedge=v;else if(id==='r20Pinky'){
 const prior=Array.from({length:15},(_,i)=>r53Choice(i+1));
 const prev=r12Defaults(),auto=state.pinkyPredAuto===true&&prev.every((x,i)=>x===state.r12Prediction[i]);
 state.r20Pinky=v;
 if(auto){
  state.r12Prediction=r12Defaults();
  const floor=state.floor;
  try{prior.forEach((pack,i)=>{if(pack){state.floor=i+1;state.packChoice[packKey()]??=pack}})}finally{state.floor=floor}
 }
 return r12Replan(true);
}else if(id==='r12Goal')state.r12Goal=v;else if(id==='r12Initial')state.r12Initial=v;else if(id==='r12Grace'){state.r12Grace=v;state.r12StarLevels=r12Stars.map((x,i)=>v==='max'?3:([2,6,7,8].includes(i)?3:1));}else if(/^r12Star[0-9]$/.test(id)){state.r12StarLevels[+id.slice(7)]=Number(v);state.r12Grace=state.r12StarLevels.every(x=>x===3)?'max':'partial';}else if(/^r12Pred[0-2]$/.test(id)){if(isPinky())state.pinkyPredAuto=false;state.r12Prediction[+id.slice(-1)]=v;}else return;r12Replan()});
$('sheetBody').addEventListener('click',e=>{if(e.target.closest('[data-r12-default]')){state.pinkyPredAuto=isPinky();state.r12Prediction=r12Defaults();r12Replan()}if(e.target.closest('[data-r12-start]')){state.ownedGifts[state.team]=[];state.completedPacks[state.team]=[];state.packChoice={};jump(1)}if(e.target.closest('[data-r12-next]'))jump(state.floor+1)});
$('extras').querySelectorAll('button').forEach(b=>{if(!['openCredits'].includes(b.id))b.hidden=true});$('extras').querySelectorAll('label,.caption').forEach(x=>x.hidden=true);
$('phases').style.display='none';document.querySelector('.foot').innerHTML='非实时读取游戏 · <button id="r12credits">攻略来源与署名</button>'; $('r12credits').onclick=()=>reference('署名 / 来源 / 反馈','credits');


const r13Cats=['','本队推荐','通用','呼吸法','烧伤','震颤','流血','破裂','沉沦','充能','斩击','突刺','打击'];
let r13Cat='',r13Page='floor';
const r13Grade={S:'推荐',A:'实用',B:'普通'};
// R19：分档来自各队视频作者的原话（team-picks.js），不再用 Steam 社区通用榜
const TEAM_PICKS=window.MD_TEAM_PICKS||{};
const r13KbCat=k=>({'呼吸':'呼吸法'})[k]||k||'通用';
const r13Pool=(()=>{const m=new Map((KNOW.gifts||[]).filter(g=>!g.isStatusNotGift).map(g=>[g.name,g]));
 for(const t of Object.values(TEAM_PICKS))for(const n of [...t.S,...t.A])if(!m.has(n)){const en=window.MD_KB_EN?.[n],kb=en&&KB_LOOKUP(en);if(kb)m.set(n,{name:n,english:en,category:r13KbCat(kb.keyword),tier:kb.tier,source:kb.recipe?'固定合成：'+kb.recipe:kb.packs?'卡包：'+kb.packs.replace(/；/g,'、'):'通用饰品：战斗奖励、商店、随机合成都可能出现'})}
 return [...m.values()]})();
function teamGrade(n){const p=TEAM_PICKS[state.team];if(!p)return '';if(p.S.includes(n))return 'S';if(p.A.includes(n))return 'A';const g=r13Pool.find(x=>x.name===n);return g&&p.keywords.includes(g.category)?'B':''}
function r13Tier(g){const en=g.english||window.MD_KB_EN?.[g.name];const t=(en&&KB_LOOKUP(en)?.tier)||g.tier||'';return t?t+'级':''}
// Separate purchase recommendations from theme-pack and fusion targets. Existing editorial grades, not official tiers.
function r13Availability(g){const src=g.source||'';if(/通关后|固定合成|稀有获取/.test(src)&&!/池|商店/.test(src))return '合成/限定';if(/商店|普通|泛用池|呼吸池|烧伤池|震颤池|流血池|破裂池|沉沦池|充能池/.test(src))return /固定合成|事件|合成|掉落/.test(src)?'商店/其他':'商店/池';return '限定/待核实'}
function r13Tile(n,extra=''){n=canonical(n);const name=escapeHTML(n),pred=state.r12Prediction.includes(n);return `<div class="r16tile"><button class="r13tile" data-owned-gift="${name}" ${pred?'disabled':''} aria-pressed="${got(n)}" title="${name} · 点击记录">${giftImage(n)}<span>${name}${got(n)?' ✓':''}</span>${extra?`<small>${escapeHTML(extra)}</small>`:''}</button><button class="r16info" data-item="${name}" title="效果、来源、配方">详情</button></div>`}
function r20KwFirst(list){const k=state.r12Initial;return [...list].sort((a,b)=>Number(b.category===k)-Number(a.category===k))}
function r20PackGifts(p){const m=window.MD_KB_PACK_GIFTS||{};if(m[p])return m[p];const k=Object.keys(m).find(x=>packKeyNorm(x)===packKeyNorm(p));return k?m[k]:[]}
function r20FloorShop(){if(!state.floor)return '';const p=activePack();const rank=n=>({S:0,A:1,B:2})[teamGrade(n)]??3;const tag=n=>({S:'推荐',A:'实用',B:'普通'})[teamGrade(n)]||'';
 const ex=r20PackGifts(p).filter(n=>teamGrade(n)&&!got(n)).sort((a,b)=>rank(a)-rank(b)).slice(0,6);
 const general=r13List('本队推荐').filter(g=>g.grade!=='B'&&r13Availability(g).startsWith('商店')&&!got(g.name)&&!ex.includes(g.name)).sort((a,b)=>rank(a.name)-rank(b.name)).map(g=>g.name).slice(0,4);
 return `<section class="r20floorshop"><h3>本层卡包专属 <small>${escapeHTML(p||'')}</small></h3>${ex.length?`<div class="r13tiles">${ex.map(n=>r21Tile(n,tag(n),p,true)).join('')}</div>`:'<p class="minor">这个卡包没有本队用得上的专属饰品</p>'}${general.length?`<h3>通用推荐 <small>不限卡包，任何一层的商店都可能刷到</small></h3><div class="r13tiles">${general.map(n=>r21Tile(n,tag(n),p,true)).join('')}</div>`:''}</section>`}
// R21：饰品的等级 / 属性 / 获取方式（资料库：wiki 卡包页面的问号事件 + 通用规则）
function r21Kb(n){const en=english(n);return (en&&KB_LOOKUP(en))||null}
function r21Meta(n){const k=r21Kb(n);if(!k)return '';return [k.tier?k.tier+'级':'',k.keyword||'无体系'].filter(Boolean).join(' · ')}
// R107b：楼层页饰品图片加角标（左上等级、下方体系，用户选 A）；开局准备页只有饰品卡片加（R139，always）
function r107Img(n,noKw,always){const img=giftImage(n);if(!state.floor&&!always)return img;const k=r21Kb(canonical(n));if(!k)return img;
 const kw=String(k.keyword||'').replace(/法$/,'');const tier=k.tier?`<b class="r107tier">${escapeHTML(String(k.tier))}</b>`:'';const kwB=!noKw&&kw&&kw!=='无体系'?`<b class="r107kw" data-k="${escapeHTML(kw)}">${escapeHTML(kw.slice(0,2))}</b>`:'';
 return tier||kwB?`<span class="r107img">${img}${tier}${kwB}</span>`:img}
function r21Src(n,p){const k=r21Kb(n);if(!k)return '';const ev=(k.obtain||[]).filter(o=>!p||packKeyNorm(o.pack)===packKeyNorm(p));
 if(ev.length){const o=ev.find(o=>o.when!=='fail')||ev[0];return '问号事件'+(o.check?' · '+o.check+'检定':'')}
 if(k.recipe)return '固定合成';if(p&&r20PackGifts(p).includes(n))return '商店 / 通关奖励';if(k.type==='通用')return '战斗奖励 / 商店';
 return k.packs?'限定：'+k.packs.split('；')[0]:''}
function r21Tile(n,extra,p,short){n=canonical(n);const name=escapeHTML(n),pred=state.r12Prediction.includes(n),meta=r21Meta(n),src=short?r21Src(n,p).split(' · ')[0]:r21Src(n,p);return `<div class="r16tile"><button class="r13tile" data-owned-gift="${name}" ${pred?'disabled':''} aria-pressed="${got(n)}" title="${name} · 点击记录">${giftImage(n)}<span>${name}${got(n)?' ✓':''}</span>${extra?`<small>${escapeHTML(extra)}</small>`:''}${meta?`<small class="r21meta">${escapeHTML(meta)}</small>`:''}${src?`<small class="r21src">${escapeHTML(src)}</small>`:''}</button><button class="r16info" data-item="${name}" title="效果、来源、配方">详情</button></div>`}
// R159：极限层奖励不进商店、不能合成（wiki：11–15 层极限卡包打完自动获得；隐藏首领的 4 件要打败首领）
function r159Extreme(k){return /^击败隐藏首领/.test(k.packs)?'打败隐藏首领「'+k.packs.replace(/^击败隐藏首领 /,'')+'」才能拿到':'打完第 11–15 层的极限卡包「'+k.packs+'」自动获得，商店买不到，也不能合成'}
function r21ObtainCard(n){const k=r21Kb(n);if(!k)return '';
 const rows=(k.obtain||[]).map(o=>`<p>· <b>${escapeHTML(o.pack)}</b> 问号事件「${escapeHTML(o.event)}」选项${escapeHTML(o.option)}：${o.check?escapeHTML(o.check)+'检定'+(o.when==='fail'?'失败也能拿到':'成功获得'):'直接获得'}${o.deadly?'（⚠ 检定失败会让检定的人格阵亡）':''}</p>`);
 const extra=[];if(k.recipe)extra.push('固定合成：'+k.recipe);
 if(k.type==='通用')extra.push('通用饰品：战斗后的奖励卡、任意商店、随机合成都可能出现');
 else if(k.type==='极限层奖励')extra.push(r159Extreme(k));
 else if(k.packs)extra.push('卡包专属（'+k.packs.replace(/；/g,'、')+'）：走到这个卡包的楼层时，商店可能刷到；也可能在卡包下方可选（通关奖励）里；随机合成可能出本层卡包专属');
 return `<div class="panelCard"><b>获取方式</b>${rows.join('')}${extra.map(t=>`<p>· ${escapeHTML(t)}</p>`).join('')}<p class="minor">问号事件来自 wiki 卡包页面；其余为 wiki 通用规则和视频作者的说法。</p></div>`}
// 商店：关键词按钮（先选关键词再列推荐，页面更薄）
function r21Chips(){const ks=[...(TEAM_PICKS[state.team]?.keywords||[]),'通用','本队推荐'];return `<div class="r21chips">${ks.map(c=>`<button data-r21-cat="${escapeHTML(c)}" class="${r13Cat===c?'on':''}">${c==='本队推荐'?'全部推荐':escapeHTML(c)}</button>`).join('')}</div>`}
function r13List(cat){const pool=r13Pool.map(g=>({...g,grade:teamGrade(g.name)}));return cat==='本队推荐'?pool.filter(g=>g.grade):pool.filter(g=>g.category===cat)}
function r13Shop(){if(!r13Cat)return `<div class="r13shophead"><b>商店 · ${escapeHTML(TEAM_SHORT[state.team]||'')}</b></div>${r21Chips()}${r20FloorShop()}<p class="minor">点上面的关键词，只看这个体系里本队用得上的饰品；再点一次回到本层。</p>`;const list=r13List(r13Cat);const buyable=g=>r13Availability(g).startsWith('商店');return `<div class="r13shophead"><button data-r13-page="floor">‹ 本层</button><b>商店 · ${escapeHTML(TEAM_SHORT[state.team]||'')}</b>${r12Select('r13Cat',r13Cats.map(x=>[x,x||'选择关键词']),r13Cat)}</div>${r21Chips()}<div class="r13rankgrid">${['S','A','B'].map(grade=>{const a=r20KwFirst(list.filter(g=>g.grade===grade)).sort((x,y)=>(buyable(x)?0:1)-(buyable(y)?0:1));return `<section class="r13rankcol"><h3>${r13Grade[grade]} <small>${a.length}</small></h3><div class="r13tiles">${a.map(g=>r13Tile(g.name,[r13Tier(g),buyable(g)?'':'限定'].filter(Boolean).join(' · '))).join('')||'<small>无</small>'}</div></section>`}).join('')}</div><small class="minor">AI 根据视频总结</small>`}
function r13Short(s,max=80){return escapeHTML(String(s||'').slice(0,max))+(String(s||'').length>max?'…':'')}
function r13Trials(){const f=state.floor;if(f<=10)return `<div class="r13line good">优先：防御等级 / 防护 / 减伤</div><div class="r13line caution">谨慎：伤害 / 攻击等级</div><div class="r13line bad">避免：拼点 / 最终 / 硬币威力</div>`;const a=R7.byFloor(f).map(x=>({...x,r:R7.assess(x,{stagger:true,sp:state.team==='wedgeVideo'},state.team)})).sort((a,b)=>a.r.value-b.r.value||a.points-b.points);return `<div class="r13line good">优先：${r13Short(a.slice(0,2).map(x=>x.name).join('、'),48)||'待核实'}</div><div class="r13line bad">谨慎：${r13Short(a.slice(-2).map(x=>x.name).join('、'),48)||'待核实'}</div>`}
const r13OldSheet=renderSheet;
renderSheet=()=>{const f=state.floor;document.body.classList.toggle('r13run',!!f);document.body.classList.toggle('r13shop',!!f&&r13Page==='shop');if(!f){r13OldSheet();return} $('sheetTitle').textContent='第 '+f+' 层 · 实战指挥';if(r13Page==='shop'){$('sheetBody').innerHTML=r13Shop();return;}const d=source(),p=activePack(),pg=packGuide()||{},targets=[...new Set([...packTargets(p),...activeGifts()].map(canonical))];const shopCats=SOLO()?[...SOLO().keywords,'通用']:state.team==='wedgeVideo'?['呼吸法','震颤','通用']:['烧伤','震颤','通用'];const shop=shopCats.flatMap(c=>r13List(c).filter(g=>g.grade==='S'&&r13Availability(g).startsWith('商店')&&!got(g.name)).slice(0,c==='通用'?2:1)).slice(0,4);const notes=[pg.priorityNode,pg.event,pg.combat,pg.warning,pg.goal||d?.goal].filter(Boolean);$('sheetBody').innerHTML=`<div class="r13grid"><section class="r13cell"><header>卡包 <button data-r13-detail="route">全路线 ›</button></header><div class="r13packs">${packCandidates().slice(0,3).map(packCard).join('')}</div></section><section class="r13cell"><header>目标饰品 <button data-r13-detail="gifts">全部 ${targets.length} ›</button></header><div class="r13tiles">${targets.slice(0,4).map(n=>r13Tile(n)).join('')||'<small>暂无固定目标</small>'}</div></section><section class="r13cell"><header>商店 <button data-r13-page="shop">三档排行 ›</button></header><div class="r13tiles">${shop.map(g=>r13Tile(g.name)).join('')||'<small>查看体系排行榜</small>'}</div></section><section class="r13cell"><header>${f<=10?'敌方强化':'高层制约'} <button data-r13-detail="trials">完整 ›</button></header>${r13Trials()}</section></div><section class="r13note"><b>本层提醒：</b><span>${r13Short(notes[0]||'按实际地图及技能判断',100)}</span><button data-r13-detail="notes">详情 ›</button></section>`};
const r13RenderRef=renderReference;renderReference=()=>{if(currentRef?.kind!=='r13detail'){r13RenderRef();return}const k=currentRef.item,p=activePack(),pg=packGuide()||{},d=source();$('refTitle').textContent=gamePackName(currentRef.title);const targets=[...new Set([...packTargets(p),...activeGifts()].map(canonical))];$('refBody').innerHTML=k==='settings'?'<div class="panelCard"><button id="r13source">攻略来源与署名</button></div>':k==='route'?`${r12Select('packOther',[['','选择实际出现的其他卡包'],...candidateNames().filter(n=>floorAllowed(n)!==false).map(n=>[n,n])],'')}${r12Route()}`:k==='gifts'?targets.map((n,i)=>r12Gift(n,i===0?'S':'A','点击查看来源与配方')).join('')||'暂无固定目标':k==='trials'?r12Trials():`<div class="panelCard">${[pg.priorityNode,pg.event,pg.combat,pg.warning,pg.goal||d?.goal,pg.shop].filter(Boolean).map(x=>`<p>${escapeHTML(x)}</p>`).join('')}${verifiedPackPanel()}${r9Context('packs')}<button data-open="bosses">BOSS 攻略</button></div>`};
$('refBody').addEventListener('click',e=>{if(e.target.id==='r13source')reference('署名 / 来源 / 反馈','credits')});
$('refBody').addEventListener('change',e=>{if(e.target.id==='packOther'&&e.target.value){currentRef=null;refStack=[];selectPack(e.target.value)}});
$('sheetBody').addEventListener('click',e=>{const c=e.target.closest('[data-r21-cat]');if(c){r13Cat=r13Cat===c.dataset.r21Cat?'':c.dataset.r21Cat;update();return}});
$('sheetBody').addEventListener('click',e=>{const b=e.target.closest('[data-r13-page]');if(b){r13Page=b.dataset.r13Page;if(r13Page==='shop')r13Cat='';update();return}const d=e.target.closest('[data-r13-detail]');if(d){const k=d.dataset.r13Detail;reference(({route:'全部15层路线',gifts:'本层全部目标饰品',trials:'强化 / 制约完整排名',notes:'本层详细攻略'})[k],'r13detail',k)}});
$('sheetBody').addEventListener('change',e=>{if(e.target.id==='r13Cat'){r13Cat=e.target.value;update()}});
$('settings').onclick=()=>{reference('设置 / 开局','r13detail','settings')};
const r13Jump=jump;jump=f=>{r13Page='floor';state.expanded=true;r13Jump(f)};
const r13Update=update;update=()=>{r13Update();document.body.classList.toggle('r13run',!!state.floor);document.body.classList.toggle('r13compact',!!state.floor&&!currentRef&&state.expanded);if(state.floor&&!currentRef&&state.expanded)$('sheet').hidden=false;};


// R14: one full-width stage at a time, with native horizontal scrolling.
const r14Names=['卡包','饰品 / 路线','商店','饰品合成'];
let r14Index=0,r14LastFloor=-1,r14LastTeam='',r14Pending=null,r14PendingTimer=0;
function r14Nav(i,smooth=true){const rail=$('r14Rail');if(!rail)return;r14Index=Math.max(0,Math.min(rail.children.length-1,i));/* R23：滑动动画途中不要把页签改回中间值，滑到目标页（或 1.2 秒后）才恢复跟随 */r14Pending=smooth?r14Index:null;clearTimeout(r14PendingTimer);if(smooth)r14PendingTimer=setTimeout(()=>{r14Pending=null},1200);rail.scrollTo({left:r14Index*rail.clientWidth,behavior:smooth?'smooth':'instant'});r14SyncNav();}
function r14SyncNav(){document.querySelectorAll('[data-r14-tab]').forEach(b=>{const on=Number(b.dataset.r14Tab)===r14Index;b.classList.toggle('chosen',on);b.setAttribute('aria-current',on?'page':'false')});const l=$('r14Left'),r=$('r14Right');if(l)l.disabled=r14Index===0;if(r)r.disabled=r14Index===($('r14Rail')?.children.length||1)-1;}

const r16Key=()=>[state.team,state.team==='burnVideo'?state.burnLineup:state.r12Wedge,state.r12Initial,state.r12Goal,...state.r12Prediction,...state.r12StarLevels].join('|');
state.r16Plans=state.r16Plans||{};state.r16Visited=state.r16Visited||{};if(!state.r17Migrated){state.r16Plans={};state.r17Migrated=true;}
function r16Baseline(){const plan=r12Plan(), dates={};plan.forEach((p,i)=>packTargets(p).forEach(n=>{n=canonical(n);if(!(n in dates))dates[n]=i+1}));state.r12Prediction.filter(Boolean).forEach(n=>dates[canonical(n)]=0);return {plan,dates};}
function r16Ensure(){if(!state.r16Plans[r16Key()])state.r16Plans[r16Key()]=r16Baseline();if(!state.r16Visited[r16Key()])state.r16Visited[r16Key()]={};}
// R17: explicitly graded targets; do not count every random pack reward as mandatory.
const r17Common={
 '地狱鸡':[['探戈鸡酱料','S'],['锐利的针与线','A'],['脏污的针与线','A']],
 '由子弹画下的句点':[['黑焰烟斗','A'],['齿轮碎片','A'],['默示契约更新','B']],
 '2号线':[['枷锁','A'],['节拍器','A']],
 '憎恶与绝望':[['灰色星座的加护','A']],
 '时间杀人时间复刻':[['怀表：Type E','S'],['怀表：Type Y','S'],['紧急授予型搜查官徽章','S'],['怀表：Type L','A'],['怀表：Type P','A']],
 '深夜清扫复刻':[['影织斗笠','S'],['镌刻的异文','A'],['异文符咒','A']],
 '20区的奇迹复刻':[['快乐的毛绒玩偶','A'],['礼物','B'],['影子怪物','B']],
 '3号线':[['未孵化的火种','A']], '紫色编码':[['量产型K公司安瓿','B']], '仲春夜之梦2':[['可米的小小礼物','B']], '1号线':[['虚假的光相','A'],['蛇蜕','A']]
};
function r17Targets(p){const b=state.team==='burnVideo';let rows=[...(r17Common[p]||[])];const add=(n,g)=>rows.push([n,g]);
 if(p==='地狱鸡')add('火热多汁琵琶腿',b?'S':'B');
 if(p==='由子弹画下的句点'&&b)add('近身格斗术教材','A');
 if(p==='黎明后贯穿而来之楔'&&b)add('空洞的自尊','A');
 if(p==='黎明后贯穿而来之楔'&&isPinky()){add('黑色三角帽','A');add('精心分类的药材','A');add('空洞的自尊','S');}
 else if(p==='黎明后贯穿而来之楔'){if(b){add('榜样','A');add('黑色三角帽','A');add('精心分类的药材','A');add('骑士的自尊','B')}else{add('白色领巾','S');add('黑色三角帽','S');add('精心分类的药材','S');add('折断的枪尖','A');add('身体适应用装置','A');add('榜样','B')}}
 if(b&&p==='教材'){add('奉纳的雪茄',lineup().cigar?'S':'B');add('制式服装-六协会','A');add('灼热之锤','A')}
 if(b&&['盛火时节','解放的暴怒'].includes(p)){if(lineup().candle)add('翼形蜡烛','S');add('灼热的铜管','B')}
 if((b||isPinky())&&p==='LCB定期体检复刻')for(const n of ['试验提取：红艳煞','点火手套','重燃火花塞','余火'])add(n,'A');
 if((b||isPinky())&&p==='身负重担者们')add('燃烧的命运',isPinky()?'S':'A');if((b||isPinky())&&p==='插翅虎')add('为了指挥官','S');if(isPinky()&&p==='紫色编码')add('量产型K公司安瓿','S');if(isPinky()&&p==='拉·曼却领之主')add('家人的怨恨','A');if(isPinky()&&p==='深夜清扫复刻')add('影织斗笠','S');if(isPinky()&&p==='地狱鸡'){add('探戈鸡酱料','S');add('火热多汁琵琶腿','S')}if(isPinky()&&p==='憎恶与绝望')add('灰色星座的加护','S');
 if(p==='血腥味')add('拍手啪啪！',!b?'A':'B');
 if(p==='经验记忆'&&(b||isPinky())){for(const n of ['白瓷砚滴','菖蒲剑','粉碎的木制刑具','无纹的刀镡'])add(n,'A');if(state.r12Prediction.includes('红色流苏'))add('本国剑谱','B')}
 if(p==='肉斩骨断复刻'&&(b||isPinky())){add('木质酒杯','A');add('红色流苏','A');add('陈旧的刀柄',b?'B':'A');add('锈蚀的刀柄',b?'B':'A')} /* R156：作者看到就拿 / 可拿 */
 if(p==='琥珀色的黄昏'&&b&&state.burnLineup==='thumb')add('亡命之徒','B');
 if(p==='信仰与侵蚀')add('血红鬃毛','B');
 if(['无法去爱','自动工厂'].includes(p)&&['shoes','cries'].includes(state.burnOpening))add('霜冻足迹','B');
 if(state.burnLetter&&['落花','无改变者'].includes(p))add('山茶花、眼镜和送达的信','B');
 return rows.map(([n,g])=>[canonical(n),g]);}
function r17Goals(){r16Ensure();const plan=r109Plan(); /* R184：用卡包页的实时路线 */ const m=new Map();const add=(n,g,f)=>{n=canonical(n);const old=m.get(n);if(old){if(g<old.g)old.g=g;old.f=Math.min(old.f,f)}else m.set(n,{n,g,f})};plan.forEach((p,i)=>r17Targets(p).forEach(([n,g])=>add(n,g,i+1)));
 const b=state.team==='burnVideo';const fixed=SOLO()?soloChecklist():isPinky()?[['火热多汁琵琶腿',2],['探戈鸡酱料',2],['灰色星座的加护',4],['影织斗笠',7],['骑士的自尊',8],['紧急授予型搜查官徽章',10],['量产型K公司安瓿',11],['燃烧的命运',12]]:b?[['火热多汁琵琶腿',2],['探戈鸡酱料',2],['怀表：Type E',7],['怀表：Type Y',7],['紧急授予型搜查官徽章',7],...(lineup().candle?[['翼形蜡烛',7]]:[]),...(lineup().cigar?[['奉纳的雪茄',7]]:[])]:[['探戈鸡酱料',2],['白色领巾',7],['黑色三角帽',7],['精心分类的药材',7],['怀表：Type E',10],['怀表：Type Y',10],['紧急授予型搜查官徽章',10],['福袋',10],['震颤耦合',10]];
 for(const [n,f] of fixed){const k=canonical(n);if(m.has(k))m.get(k).g='S';else add(k,'S',f)}
 if(!b&&!isPinky()&&!SOLO()&&plan.includes('血腥味'))add('拍手啪啪！','A',plan.indexOf('血腥味')+1);
 if(!b&&!isPinky()&&!SOLO()){add('雾化吸入器','A',5);add('水中月','B',10)}
 state.r12Prediction.filter(Boolean).forEach(n=>{const k=canonical(n);if(m.has(k))m.get(k).f=0;else add(k,'B',0)});return [...m.values()];}
function r17Met(n,seen=new Set()){n=canonical(n);if(got(n))return true;if(seen.has(n))return false;seen.add(n);const products=['怀表：Type E','怀表：Type Y','怀表：Type L','怀表：Type P','制式服装-六协会','霜冻足迹','未寄出的信','山茶花、眼镜和送达的信','福袋','震颤耦合'];return products.some(p=>p!==n&&got(p)&&getRecipes(p).some(r=>r.map(canonical).includes(n)));}
function r16Checklist(){const goals=r17Goals(),core=goals.filter(x=>x.g==='S'),due=core.filter(x=>x.f<=state.floor),missing=due.filter(x=>!r17Met(x.n));return `<div class="r16checkhead"><b>核心饰品已获 ${core.filter(x=>r17Met(x.n)).length}/${core.length}${missing.length?` · 本层前还缺 ${missing.length} 件`:due.length?' · 本层前的都拿到了':''}</b><button data-r12-next="1" ${state.floor===15?'disabled':''}>${state.floor===15?'最终层':'下一层 →'}</button></div>${r17TrialLine()}${['S','A','B'].map((g,i)=>{const rows=goals.filter(x=>x.g===g).sort((a,b)=>Number(r17Met(a.n))-Number(r17Met(b.n))||a.f-b.f);return `<details ${g==='S'?'open':''}><summary>${['核心饰品','推荐饰品','可选饰品'][i]} ${rows.filter(x=>r17Met(x.n)).length}/${rows.length}</summary><div class="r16checkgrid">${rows.map(x=>r13Tile(x.n,got(x.n)?'已获得':r17Met(x.n)?'已用于合成':x.f<=state.floor?'待补 · '+x.f+'F':'计划 '+x.f+'F')).join('')}</div></details>`}).join('')}<p class="minor">${isPinky()||SOLO()?'AI 根据 '+r161Name()+' 视频截图与字幕总结':'锈町Rusty 视频字幕整理'}；计划楼层为工具推导。点击成品即可满足已核实的配方材料，不自动读取游戏。</p>`}
function r17TrialLine(){return `<div class="r17trialline" title="越靠前越好打">苦难先选：①防御 ②生命 ③伤害 ④攻等 ⑤拼点/基础/最终 ⑥硬币</div>${state.floor>=11?`<details><summary>高层制约排名</summary>${r12Trials()}</details>`:''}`}
function r16RouteAdvice(p,pg,targets){const gy=r161Now()==='gy';if(gy)pg={...pg,combat:'',priorityNode:''}; /* R162：旧的战斗提示、“原攻略”选项不是光翼展开怪说的，这位作者的队不显示 */const audit=PACKAGE_INFO[p]?.audit||{},missing=targets.filter(n=>!got(n));let advice='按可见地图选择；专属池不等于问号奖励。',reason='尚未核实本包具体问号优先级。',events=[];if(audit.kind==='通关必得'){advice='战斗 / 通关优先';reason='本包固定通关奖励，不必专门寻找问号。'}else if(p==='地狱鸡'){advice=missing.includes('探戈鸡酱料')?'问号优先':'核心鸡酱已取得，战斗与其他目标优先';reason='Wiki：该包问号有75%概率生成两种专属事件之一。';events=[state.team==='burnVideo'?'炸鸡对决：原攻略选1，目标火热多汁琵琶腿；按游戏实际选项核对。':'炸鸡对决：鸡肉可作合成材料，不是楔子必拿。','鸡群的激情探戈：原攻略选2，目标探戈鸡酱料。'];if(gy)events=[];}else if(p==='无法去爱'||p==='自动工厂'){advice='先核对目标饰品的获取方式';reason='目标为'+(p==='无法去爱'?'冰封的哀嚎':'鬼附鞋')+'，未核实具体事件选项，不保证问号掉落。';}else if(pg.priorityNode&&!/从本局实际候选|按地图|实际卡包/.test(pg.priorityNode)){advice=pg.priorityNode;reason='原攻略建议；以实际节点为准。';}else if(missing.length){advice='先走能拿到下面饰品的路';reason='缺：'+missing.join('、')+'。限定奖励可能来自战斗、事件或结算，勿盲走问号。';}else if(targets.length){advice='核心饰品已齐：优先安全战斗 / 经费';reason='推导建议，按实际地图调整。';}if(pg.event&&p!=='地狱鸡')events.push(pg.event);return `<details class="r16route"><summary><b>${escapeHTML(advice)}</b></summary><p>${escapeHTML(reason)}</p>${events.map(n=>`<p>${escapeHTML(n)}</p>`).join('')}<details><summary>事件 / 奖励来源与战斗提示</summary>${[pg.combat,pg.warning,pg.shop].filter(Boolean).map(n=>`<p>${escapeHTML(n)}</p>`).join('')}${verifiedPackPanel()}<a href="https://www.limbuscompany.tools/mirror-dungeon" target="_blank">卡包事件目录 ↗</a> <button data-open="bosses">BOSS攻略</button></details></details>`}
const r16Toggle=toggleGift;toggleGift=n=>{if(!state.r12Prediction.includes(canonical(n)))r16Toggle(n)};
const r16SelectPack=selectPack;selectPack=n=>{r16Ensure();if(n&&floorAllowed(n)!==false)state.r16Visited[r16Key()][state.floor]=n;r16SelectPack(n)};
$('sheetBody').addEventListener('click',e=>{if(e.target.closest('[data-r12-start]')){state.r16Plans[r16Key()]=r16Baseline();state.r16Visited[r16Key()]={};update()}});

const r14PreviousSheet=renderSheet;
renderSheet=()=>{const f=state.floor;if(!f){if(r14LastFloor!==0)r14Index=0;r14LastFloor=0;r14LastTeam=state.team;const tmp=document.createElement('div');tmp.innerHTML=r12Setup();const cards=[...tmp.querySelectorAll(':scope > .panelCard')];cards[3].append(tmp.querySelector('[data-r12-start]'));r15Rail(['阵容','玩法','星光 / 初始','预测','饰品','完整路线'],[cards[0].outerHTML,r21Play(),cards[1].outerHTML,cards[2].outerHTML,r27GiftsPage(),cards[3].outerHTML]);return;}
 if(f!==r14LastFloor||state.team!==r14LastTeam){r14Index=0;r13Cat='';}r14LastFloor=f;r14LastTeam=state.team;
 document.body.classList.add('r14run');document.body.classList.remove('r13shop');
 const d=source(),p=activePack(),pg=packGuide()||{},targets=[...new Set([...r17Targets(p).map(x=>x[0]),...packTargets(p),...activeGifts()].map(canonical))].filter(n=>!(state.team==='wedgeVideo'&&n==='翼形蜡烛')),r109=r109Floor(p,targets);
 const notes=[pg.priorityNode,pg.event,pg.combat,pg.warning,pg.goal||d?.goal].filter(Boolean);
 const r244Rows=SOLO()?.packGifts?.(p)||r17Targets(p);
 const r244S=new Set(r244Rows.filter(x=>x[1]==='S').map(x=>canonical(x[0])));
 const r244B=new Set(r244Rows.filter(x=>x[1]==='B').map(x=>canonical(x[0])));
 const r244Lab=(x,i)=>{const c=canonical(x.n);if(got(x.n))return '已获得';if(x.m)return x.m;if(r244S.has(c))return '优先拿';if(r244B.has(c)&&!r28Rate(x.n))return '顺手拿';return r244S.size?'推荐':i===0?'优先拿':'推荐'};
 const panels=[`<div class="r14packrow">${packCandidates().slice(0,3).map(packCard).join('')}</div><p class="r14note">${escapeHTML(pg.goal||d?.goal||'按实际候选选择')}</p><button data-r13-detail="route">换包 / 全路线 ›</button>`,
 r16RouteAdvice(p,pg,targets)+`<div class="r14giftgrid">${r109.map((x,i)=>r21Tile(x.n,r244Lab(x,i),p)).join('')||'<p>暂无已核实的固定目标</p>'}</div>`,
 r13Shop().replace('<button data-r13-page="floor">‹ 本层</button>',''),r16Checklist()];
 r15Rail(r14Names,panels);
};
function r15Rail(names,panels){
 document.body.classList.add('r14run');
 $('sheetBody').innerHTML=`<nav class="r14nav" aria-label="攻略阶段"><button id="r14Left" aria-label="上一页">‹</button>${names.map((n,i)=>`<button data-r14-tab="${i}">${n}</button>`).join('')}<button id="r14Right" aria-label="下一页">›</button></nav><div id="r14Rail" class="r14rail" tabindex="0" aria-label="左右滚动查看各阶段">${panels.map((html,i)=>`<section class="r14page" aria-label="${names[i]}">${packLabels(html)}</section>`).join('')}</div>`;
 const rail=$('r14Rail');
 // 新建的滚动容器本就在第一页，不必为滚动到 0 强制读取布局。
 if(r14Index)r14Nav(r14Index,false);
 else{r14Pending=null;clearTimeout(r14PendingTimer);r14SyncNav()}
 rail.addEventListener('scroll',()=>{if(!rail.clientWidth)return;if(r14Pending!==null){if(Math.abs(rail.scrollLeft-r14Pending*rail.clientWidth)<2){r14Pending=null;clearTimeout(r14PendingTimer)}return}r14Index=Math.max(0,Math.min(rail.children.length-1,Math.round(rail.scrollLeft/rail.clientWidth)));r14SyncNav()},{passive:true});
 rail.addEventListener('keydown',e=>{if(e.target!==rail)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();r14Nav(r14Index+(e.key==='ArrowRight'?1:-1))}});
};
$('sheetBody').addEventListener('click',e=>{const t=e.target.closest('[data-r14-tab]');if(t)r14Nav(+t.dataset.r14Tab);else if(e.target.closest('[data-go-opening]'))r14Nav(2);else if(e.target.closest('#r14Left'))r14Nav(r14Index-1);else if(e.target.closest('#r14Right'))r14Nav(r14Index+1);});
const r14Update=update;update=()=>{if(!currentRef)state.expanded=true;r14Update();document.body.classList.toggle('r14run',!currentRef);document.body.classList.remove('r13compact','r13shop');};
window.addEventListener('resize',()=>{const rail=$('r14Rail');if(rail)rail.scrollTo({left:r14Index*rail.clientWidth,behavior:'instant'});});
// ===== R22：新开一局、三档窗口（一条框）、合成材料、制约页签、商店“实用”、收集核对不跳走、卡片变矮 =====
state.r22Adv=state.r22Adv||{};
const ADV=window.MD_ADVERSITIES||{floors:{}},USEFUL=window.MD_USEFUL_GIFTS||[];
const r22Latin=s=>/[A-Za-z]{3}/.test(String(s||''));
// 资料库里少数来源还是英文：显示时换成中文
const R22_SRC_ZH={'T Corp. Time Prepayment Apparatus':'T公司时间预付装置（隐藏头目）','Audio Logs of That Day':'那一日的录音（隐藏头目）','Defeat a Hidden Boss during Mirror of Names and Spiders':'击败隐藏头目','The Knight of Despair':'绝望骑士（头目）','Have You Become Strong':'你变强了吗'};
const r22KbRaw=r21Kb;r21Kb=n=>{const k=r22KbRaw(n);if(!k||!k.packs||!r22Latin(k.packs))return k;return {...k,packs:k.packs.split('；').map(x=>R22_SRC_ZH[x]||x).join('；')}};
// 饰品卡片：横排（左图标，右边两行字），高度约为原来一半
function r22Tile(n,o={}){n=canonical(n);const name=escapeHTML(n),pred=state.r12Prediction.includes(n),meta=r21Meta(n),src=o.note||(o.short?r21Src(n,o.p).split(' · ')[0].split('：')[0]:r21Src(n,o.p));const line1=[o.tag,meta].filter(Boolean).join(' · ');
 // R107：图为主——卡片只显示图、名字和一个短标签（楼层 / 状态）；等级、体系、获取方式放到悬停提示和「详情」。作者写的理由（o.note）照常显示一行
 const tag=String(o.tag||'').replace(/^计划\s*/,'').replace(/^待补\s*·\s*/,'待补 ').trim(),tip=[n,line1,o.note?'':src].filter(Boolean).join(' · ');
 return `<div class="r16tile r22tile${o.note?' r107note':''}"><button class="r13tile" data-owned-gift="${name}" ${pred?'disabled':''} aria-pressed="${got(n)}" title="${escapeHTML(tip)} · 点击记录已获得">${r107Img(n,false,true)}<span class="r22txt"><b>${name}${got(n)?' ✓':''}</b>${tag?`<small class="r21meta">${escapeHTML(tag)}</small>`:''}${o.note?`<small class="r21src">${escapeHTML(o.note)}</small>`:''}</span></button><button class="r16info" data-item="${name}" title="效果、获取方式、合成材料">详情</button></div>`}
r13Tile=(n,extra='')=>r22Tile(n,{tag:String(extra||'').split(' · ').filter(t=>t&&!/级$/.test(t)).join(' · ')});
r21Tile=(n,extra,p,short)=>r22Tile(n,{tag:extra,p,short});
// 合成：写出材料
function r22Parts(n){const k=r21Kb(n);if(k&&k.recipe)return [k.recipe.split(/[＋+]/).map(s=>s.trim()).filter(Boolean)];return getRecipes(n).map(r=>r.map(canonical))}
const r22OldSrc=r21Src;r21Src=(n,p)=>{const s=r22OldSrc(n,p);if(s==='固定合成'){const r=r22Parts(n)[0];return r&&r.length?'合成：'+r.join('＋'):s}return s};
function r22HowLine(n){const k=r21Kb(n);if(!k)return '获取方式未收录';const ev=(k.obtain||[]).find(o=>o.when!=='fail')||(k.obtain||[])[0];
 if(ev){const ps=[...new Set((k.obtain||[]).filter(o=>o.when!=='fail').map(o=>o.pack.replace(/ 复刻$/,'')))];return `${ps.slice(0,2).join('、')}（含复刻）的问号事件${ev.check?'（'+ev.check+'检定）':''}`.replace(/（含复刻）/,(k.obtain||[]).some(o=>/复刻$/.test(o.pack))?'（含复刻）':'')}if(k.recipe)return '也要合成：'+k.recipe;if(k.type==='通用')return '通用：战斗奖励 / 任意商店 / 随机合成';if(k.packs)return '卡包专属：'+k.packs.split('；')[0]+'（商店、通关奖励）';return '获取方式未收录'}
function r22PartRows(n,depth,seen){const rs=r22Parts(n);if(!rs.length||depth>2)return '';return rs.map((r,i)=>`<div class="r22recipe" style="margin-left:${(depth-1)*14}px">${rs.length>1?`<small>配方 ${i+1}</small>`:''}${r.map(m=>{const meta=r21Meta(m);const sub=!seen.has(m)&&depth<2?r22PartRows(m,depth+1,new Set([...seen,m])):'';return `<button class="r22ing" data-item="${escapeHTML(m)}">${giftImage(m)}<span><b>${escapeHTML(m)}${got(m)?' ✓':''}</b><small>${escapeHTML(meta||'等级未收录')}</small><small class="r21src">${escapeHTML(r22HowLine(m))}</small></span></button>${sub}`}).join('')}</div>`).join('')}
r21ObtainCard=n=>{n=canonical(n);const k=r21Kb(n);const rs=r22Parts(n);if(!k&&!rs.length)return '';
 const rows=((k&&k.obtain)||[]).map(o=>`<p>· <b>${escapeHTML(o.pack)}</b> ${r22Latin(o.event)?'的问号事件':'问号事件「'+escapeHTML(o.event)+'」'}，选项${escapeHTML(o.option)}：${o.check?escapeHTML(o.check)+'检定'+(o.when==='fail'?'失败也能拿到':'成功获得'):'直接获得'}${o.deadly?'（⚠ 检定失败会让检定的人格阵亡）':''}</p>`);
 const extra=[];if(k&&k.type==='通用')extra.push('通用饰品：战斗后的奖励卡、任意商店、随机合成都可能出现');
 else if(k?.type==='极限层奖励')extra.push(r159Extreme(k));
 else if(k&&k.packs)extra.push('卡包专属（'+k.packs.replace(/；/g,'、')+'）：走到这个卡包的楼层时，商店可能刷到；也可能在通关可选奖励里');
 const recipe=rs.length?`<p><b>合成材料</b>（在商店的“合成”里放入下面的饰品）</p>${r22PartRows(n,1,new Set([n]))}`:'';
 return `<div class="panelCard"><b>获取方式</b>${rows.join('')}${extra.map(t=>`<p>· ${escapeHTML(t)}</p>`).join('')}${recipe}<p class="minor">问号事件来自 wiki 卡包页面；其余为 wiki 通用规则和视频作者的说法。</p></div>`};
// 商店：“实用”——不在核对表里，但新手买了也有用的通用饰品
function r22Useful(){const rows=USEFUL.filter(([n,,,teams])=>(!teams||teams.includes(state.team))&&!['S','A'].includes(teamGrade(canonical(n))));
 return ['回血','理智','增伤','经济'].map(c=>{const a=rows.filter(r=>r[1]===c);if(!a.length)return '';return `<h3>${c}${c==='经济'&&state.floor>=8?' <small>后期再买不太划算</small>':''}</h3><div class="r13tiles">${a.map(([n,,why])=>r22Tile(n,{tag:got(canonical(n))?'已获得':'',note:why})).join('')}</div>`}).join('')}
r21Chips=()=>{const ks=[...(TEAM_PICKS[state.team]?.keywords||[]),'通用','实用','本队推荐'];return `<div class="r21chips">${ks.map(c=>`<button data-r21-cat="${escapeHTML(c)}" class="${r13Cat===c?'on':''}" ${c==='实用'?'title="不在核对表里，但回血、回理智、增伤、省钱的通用饰品"':''}>${c==='本队推荐'?'全部推荐':escapeHTML(c)}</button>`).join('')}</div>`};
const r22OldShop=r13Shop;r13Shop=()=>{if(r13Cat==='实用')return `<div class="r13shophead"><b>商店 · ${escapeHTML(TEAM_SHORT[state.team]||'')} · 实用</b></div>${r21Chips()}<section class="r20floorshop">${r22Useful()}</section><small class="minor">AI 总结（依据 wiki 效果）</small>`;return r22OldShop().split('AI 根据视频总结').join('AI 总结')};
// 制约（第 11–15 层）
function r22AdvList(f){return (ADV.floors[f]||[]).map(x=>{const t=r161Now()==='gy'?['ok','']:x.team&&x.team[state.team];return {...x,adv:t?t[0]:x.advice,why:t?t[1]:x.why}})}
function r22AdvTotal(){const s=state.r22Adv[state.team]||{};let n=0;for(const f of [11,12,13,14,15])for(const x of ADV.floors[f]||[])if(s[f+':'+x.id])n+=x.points;return n}
function r22AdvPanel(){const f=state.floor,list=r22AdvList(f),s=state.r22Adv[state.team]||{};const order={ok:0,maybe:1,avoid:2},label={ok:'建议选',maybe:'看情况',avoid:'尽量避开'};
 const okPts=list.filter(x=>x.adv==='ok').reduce((a,x)=>a+x.points,0);
 return `<div class="r22adv"><div class="r22advhead"><b>第${f}层制约</b><small>第${f-1}层打完、进入本层时选 · 绿色合计 ${okPts} 分 · 手动记录 ${r22AdvTotal()} 分（11–15 层可选共 ${Object.values(ADV.floors).flat().reduce((n,x)=>n+x.points,0)} 分）· 50 分是成就门槛，勾选不影响游戏</small></div>${[...list].sort((a,b)=>order[a.adv]-order[b.adv]).map(x=>`<label class="r22advrow adv-${x.adv}" title="${escapeHTML(x.rule)}"><input type="checkbox" data-r22-adv="${f}:${x.id}" ${s[f+':'+x.id]?'checked':''}><span><b>${escapeHTML(x.name)} <i>+${x.points}分 · ${label[x.adv]}</i></b><small>${escapeHTML(x.rule)}</small><small class="why">${escapeHTML(x.why)}</small></span></label>`).join('')}<p class="minor" title="勾选只是帮你记分。AI 总结（依据 wiki 规则，视频作者没有逐项讲）">${r161Now()==='gy'?'光翼展开怪：11–15 层制约全选。':state.r12Goal==='gifts'?'':'只选绿色最稳；'}成就要全程 50 分。</p></div>`}
r17TrialLine=()=>`<div class="r17trialline" title="越靠前越好打">苦难先选：①防御 ②生命 ③伤害 ④攻等 ⑤拼点/基础/最终 ⑥硬币</div>${state.floor>=11?'<p class="minor">高层制约：看「制约」页签</p>':''}`;
// 页签：11–15 层加“制约”；重画时保留每页的滚动位置和展开状态（收集核对里点饰品不再跳回顶部）
// R240：“换人”面板里的折叠块自己记展开状态，不按第几个来对（会挪位置）
function r240Keep(p){return [...p.querySelectorAll('details:not(.r181g)')].filter(d=>!d.closest('.support-picker,[data-fold="lineup"]'))}
const r22Rail=r15Rail;let r22RailKey='';
r15Rail=(names,panels)=>{if(state.floor>=11&&names===r14Names){names=[...names,'制约'];panels=[...panels,r22AdvPanel()]}
 const key=state.team+'|'+state.floor+'|'+names.join(),old=$('r14Rail');let keep=null;
 if(old&&key===r22RailKey)keep=[...old.children].map(p=>({top:p.scrollTop,open:r240Keep(p).map(d=>d.open)})); /* .r181g 自己记（R181） */
 r22RailKey=key;r22Rail(names,panels);
 if(keep)[...$('r14Rail').children].forEach((p,i)=>{const k=keep[i];if(!k)return;r240Keep(p).forEach((d,j)=>{if(j<k.open.length&&!d.matches('[data-support-picker],.r55-all,.r161bridge,.r164list'))d.open=k.open[j]});if(k.top)p.scrollTop=k.top})};
$('sheetBody').addEventListener('change',e=>{const a=e.target.closest('[data-r22-adv]');if(!a)return;const s=state.r22Adv[state.team]=state.r22Adv[state.team]||{};if(a.checked)s[a.dataset.r22Adv]=1;else delete s[a.dataset.r22Adv];persist();update()});
// 新开一局
function r22NewRun(){if(r129()){if(r129().newRun())jump(0);return}if(!confirm('新开局：清空「'+(TEAM_SHORT[state.team]||'')+'」的已获得饰品、卡包记录、商店记录、手动换过的路线、制约勾选和后台人格？\n队伍、配队方案、路线目标和窗口设置会保留。'))return;
 const t=state.team;state.r26Box=[]; /* 后台人格也清（用户 2026-12-24）；要在算路线之前清 */state.ownedGifts[t]=[];if(state.ownedLevels)state.ownedLevels[t]={};state.completedPacks[t]=[];if(state.shopOffers)state.shopOffers[t]={};if(state.packOffers)state.packOffers[t]={};if(state.r7History)state.r7History[t]={};if(state.r8BossChecks)state.r8BossChecks[t]={};
 r185Drop();state.r22Adv[t]={};state.r16Plans[r16Key()]=r16Baseline();state.r16Visited[r16Key()]={};r13Cat='';window.MD_FLOOR_FOLLOW?.reset?.();persist();jump(0)}
document.addEventListener('click',e=>{if(e.target.closest('[data-r22-newrun]')){e.preventDefault();r22NewRun()}});
const r22OldSetup=r12Setup;r12Setup=()=>r22OldSetup().replace('<div class="panelCard"><b>① 阵容</b>','<div class="panelCard"><b>① 阵容</b> <button class="r22newrun" data-r22-newrun="1" title="清空本队的饰品、卡包、商店、路线记录和后台人格">↻ 新开局</button>');
// 工具栏：一条框信息、队伍选择框收成小标签
(()=>{if(!document.querySelector('.toolbar'))return;
 $('team').insertAdjacentHTML('afterend','<button type="button" id="r22team" title="切换队伍"></button>');
 $('next').insertAdjacentHTML('afterend','<span id="r22strip" title="按住拖动窗口"></span><button type="button" id="r22unstrip" title="恢复迷你条">▾</button>');
 $('r22team').onclick=()=>{document.body.classList.add('r22teamOpen');$('team').focus()};
 $('team').addEventListener('change',()=>document.body.classList.remove('r22teamOpen'));
 $('team').addEventListener('blur',()=>setTimeout(()=>document.body.classList.remove('r22teamOpen'),150));
 $('r22unstrip').onclick=()=>window.MD_WINDOW?.setMode('compact');})();
function r22StripPaint(){const el=$('r22strip');if(!el)return;if(!state.floor){el.innerHTML='<b>开局准备 · 点 ▾ 展开</b>';return}
 const p=activePack(),src=p&&packIcon(p),goal=p?r17Targets(p).map(x=>x[0]).find(n=>!got(n)):'';
 el.innerHTML=`${src?`<img src="${escapeHTML(src)}" alt="">`:''}<b>${escapeHTML(p||'未选卡包')}</b>${goal?`<span class="r22stripgift" title="本层目标：${escapeHTML(goal)}">${giftImage(goal)}<span><small>${escapeHTML(goal)}</small><small class="r22stripsrc">${escapeHTML(r21Src(goal,p)||'')}</small></span></span>`:''}`}
const r22Update=update;update=()=>{r22Update();document.body.classList.toggle('r22run',state.floor>0);const tc=$('r22team');if(tc)tc.textContent=(TEAM_SHORT[state.team]||'队伍')+' ▾';r22StripPaint()};
// ===== R23：精简模式、窗口设置收进 ⋯ =====
// 小指良某些楼层借用了烧震的卡包说明，换成本队说明
const r23OldGuide=packGuide;packGuide=()=>{const g=r23OldGuide();if(isPinky()&&g&&/烧震|呼震|楔子/.test(g.goal||'')){const d=source();return {...g,goal:d?.goal||'按实际候选选择'}}return g};
// 精简：隐藏“缺：”、说明句、路线说明、饰品获取方式
function r23Lean(){document.body.classList.toggle('r23lean',!!state.r23Lean);const b=$('r23lean');if(b){b.classList.toggle('on',!!state.r23Lean);b.title=state.r23Lean?'精简已开：点一下显示缺什么、说明和获取方式':'精简：隐藏缺什么、说明句和获取方式'}try{r101ScheduleFit()}catch{}}
(()=>{if(!$('settings'))return;
 $('settings').insertAdjacentHTML('beforebegin','<button type="button" id="r23lean">简</button>');
 // R107：一次性把精简说明重置为关——老玩家以前点过顶栏「简」（现在已隐藏），R104b 后它会藏掉大量说明，玩家不知道怎么关
 if(state.r23Lean){state.r23Lean=false;persist();} /* R107h（用户）：每次打开程序都是关，玩家点了才开，只在这次使用中有效 */
 $('r23lean').onclick=()=>{state.r23Lean=!state.r23Lean;persist();r23Lean()};r23Lean();})();
// ⋯ 里的窗口设置（置顶、透明度、穿透）
const R147_SIZES={small:['小窗口','用来看卡包。顶栏双箭头切换大、小窗口；直接拖窗口边也行，两种大小各记各的',[['xs','最小'],['s','小'],['m','中'],['l','大']]],big:['大窗口','用来看开局准备和商店。顶栏双箭头切换大、小窗口；直接拖窗口边也行，两种大小各记各的',[['s','小'],['m','中'],['l','大']]]};
function r147Rows(v){return Object.entries(R147_SIZES).map(([w,[t,tip,list]])=>`<div class="r148row" title="${tip}"><span>${t}</span><span class="r148seg">${list.map(([k,n])=>`<button type="button" data-r147="${w}" data-k="${k}" class="${v[w+'Key']===k?'on':''}" aria-pressed="${v[w+'Key']===k}">${n}</button>`).join('')}</span></div>`).join('')}
const r148Sw=(attr,name,on,tip)=>`<button type="button" ${attr} role="switch" aria-checked="${!!on}" class="r148sw${on?' on':''}" title="${tip}">${name}</button>`;
const r148Set=(b,on)=>{if(!b)return;b.classList.toggle('on',!!on);b.setAttribute('aria-checked',!!on)};
function r23WinCard(v){if(!v)return '';const bgPct=Math.round((v.bgOpacity===undefined?0.4:Number(v.bgOpacity))*100);
 return `<div class="panelCard r23win">${window.MD_WINDOW?.setWinSize?r147Rows(v):''}<label class="r148row r23alpha"><span>背景深浅</span><span class="r148rng"><input type="range" min="15" max="100" value="${bgPct}" data-r23-v="bgOpacity"><span>${bgPct}%</span></span></label>`
  +r148Sw('data-r23-top="1"','始终置顶',v.alwaysOnTop,'窗口一直在游戏上面')
  +r148Sw('data-r116="edge"','贴边自动收起',v.edgeDock,'把窗口拖到屏幕左、右或上边，松手就缩成一条；点 ▾ 恢复')
  +`<button type="button" class="r148act" data-r23-pass="1" title="打开后鼠标点不到窗口，直接点到游戏；按 Ctrl+Alt+F8 恢复">鼠标穿透<small>Ctrl+Alt+F8 恢复</small></button><div class="r148row"><span>藏起 / 叫回窗口</span><small>Ctrl+Alt+F9</small></div><div class="r148row"><span>上一层 / 下一层</span><small>Ctrl+Alt+1 / 2</small></div></div>`}
const r23OldRef=renderReference;renderReference=()=>{r23OldRef();if(currentRef?.kind==='r13detail'&&currentRef.item==='settings'&&window.MD_WINDOW?.get){window.MD_WINDOW.get().then(v=>{const body=$('refBody');if(!body||body.querySelector('.r23win'))return;const c=body.querySelector('.panelCard');const h=r23WinCard(v);if(c)c.insertAdjacentHTML('beforebegin',h);else body.insertAdjacentHTML('afterbegin',h)})}};
document.addEventListener('click',e=>{const W=window.MD_WINDOW;if(!W?.get)return;
 if(e.target.closest('[data-r23-top]')){W.get().then(v=>W.setTop(!v.alwaysOnTop)).then(v=>{const b=document.querySelector('[data-r23-top]');if(v)r148Set(b,v.alwaysOnTop)})}
 else if(e.target.closest('[data-r23-pass]'))W.setPass();});
document.addEventListener('input',e=>{const r=e.target.closest?.('[data-r23-v]');if(!r)return;const val=Number(r.value)/100;r.nextElementSibling.textContent=r.value+'%';document.documentElement.style.setProperty('--md-bg-a',String(val));document.documentElement.style.setProperty('--md-card-a',String(val*.9+(val>=1?.1:0)));document.documentElement.dataset.mdBgLow=val<0.72?'1':'0';window.MD_WINDOW?.setVisualAlpha?.({bgOpacity:val})}); /* R117：只剩背景深浅 */
// 换层条（方案 B 细版）：‹ 上一层 | 第 N 层 / 15 | 下一层 ›；一条框里仍用工具栏的 ‹ 楼层 ›
(()=>{const tb=document.querySelector('#app .toolbar');if(!tb||$('r23floors'))return;
 let opts='';for(let n=0;n<=15;n++)opts+='<option value="'+n+'">'+(n?'第 '+n+' 层 / 15':'开局准备')+'</option>';
 tb.insertAdjacentHTML('afterend','<nav id="r23floors" aria-label="换层"><button type="button" id="r23prev">‹ 上一层</button><select id="r23floor" aria-label="跳到楼层">'+opts+'</select><button type="button" id="r23next">下一层 ›</button></nav>');
 $('r23prev').onclick=()=>jump(state.floor-1);$('r23next').onclick=()=>jump(state.floor+1);$('r23floor').onchange=e=>jump(Number(e.target.value));})();
function r23FloorsPaint(){if(!$('r23floors'))return;$('r23floor').value=String(state.floor);$('r23prev').disabled=state.floor<=0;$('r23next').disabled=state.floor>=15}
const r23Update=update;update=()=>{r23Update();r23FloorsPaint()};
// R23：小指良的“不用特意找”、开局经济备选、阵营 / 顺位提醒（数据在 team-picks.js 的 skip / economy / notes）
function r23Skip(){const p=TEAM_PICKS[state.team];if(!p?.skip?.length)return '';return `<details class="r23skip"><summary>不用特意找（作者原话 / 随缘）</summary><div class="r13tiles">${p.skip.map(([n,why])=>r22Tile(n,{tag:'不用特意找',note:why})).join('')}</div></details>`}
const r23OldShop=r13Shop;r13Shop=()=>{const h=r23OldShop();const s=r23Skip();if(!s)return h;const i=h.lastIndexOf('<small class="minor">');return i>0?h.slice(0,i)+s+h.slice(i):h+s};
const r23OldObtain=r21ObtainCard;r21ObtainCard=n=>{const h=r23OldObtain(n);if(r129())return h;const c=canonical(n),p=TEAM_PICKS[state.team]||{};const note=p.notes?.[c],skip=(p.skip||[]).find(x=>x[0]===c);if(!note&&!skip)return h;
 return h+`<div class="panelCard r23note"><b>${escapeHTML(TEAM_SHORT[state.team]||'本队')}提醒</b>${skip?`<p>· 不用特意找：${escapeHTML(skip[1])}</p>`:''}${note?`<p>· ${escapeHTML(note)}</p>`:''}<p class="minor">按 wiki 效果和作者截图整理。</p></div>`};
const r23OldSetup=r12Setup;r12Setup=()=>{const h=r23OldSetup();const p=TEAM_PICKS[state.team];if(!p?.economy?.length)return h;
 return h+`<div class="panelCard r23econ"><b>开局观测 · 经济备选</b><div class="r13tiles">${p.economy.map(([n,why])=>r22Tile(n,{tag:got(canonical(n))?'已获得':'',note:why})).join('')}</div></div>`};
// 小指良：卡包页在说明句下面再显示本层的路线提示（map 字段，例如无改变者、低难度卡包列表）
function r23PinkyMap(){if(!(isPinky()||SOLO())||!state.floor)return;const d=source();const n=document.querySelector('.r14page .r14note');if(!d?.map||!n||n.parentElement.querySelector('.r23map'))return;const risk=/阵亡|100%体力/.test(d.avoid||'')?`<p class="r23risk">⚠ ${escapeHTML(d.avoid)}</p>`:'';n.insertAdjacentHTML('afterend',`<p class="r14note r23map">${escapeHTML(d.map)}</p>${risk}`)}
const r23Update2=update;update=()=>{r23Update2();r23PinkyMap()};
// 修正：经济备选放进“预测”页里，不再多出一个没有页签的第 6 页
r12Setup=(()=>{const prev=r23OldSetup;return ()=>{const h=prev();const p=TEAM_PICKS[state.team];if(!p?.economy?.length)return h;const t=document.createElement('div');t.innerHTML=h;const card=[...t.querySelectorAll(':scope > .panelCard')].find(c=>c.querySelector('b')?.textContent.includes('预测'));if(!card)return h;
 card.insertAdjacentHTML('beforeend',`<div class="r23econ"><b>开局观测 · 经济备选</b><div class="r13tiles">${p.economy.map(([n,why])=>r22Tile(n,{tag:got(canonical(n))?'已获得':'',note:why})).join('')}</div></div>`);return t.innerHTML}})();
// 修正：点队伍标签后标签自己藏起来，直接弹出队伍选择框，不会同时出现两个
(()=>{const chip=$('r22team'),sel=$('team');if(!chip||!sel)return;chip.onclick=()=>{document.body.classList.add('r22teamOpen');sel.focus();try{sel.showPicker()}catch{}};})();
// R23：预测（开局观测）通用规则——一个卡包里本队要的关键饰品如果都已经预测了，这个包就不再占路线位置，换成这一层的备选包。
// 关键饰品 = 作者 S/A 推荐 + 各层目标饰品 + 合成饰品的材料（最多三层），减去“不用特意找”。卡包归属来自 wiki 资料库。
var r23KeyCache={};
function r23Keys(team){if(r23KeyCache[team])return r23KeyCache[team];const K=window.MD_KB_GIFTS||{},EN=window.MD_KB_EN||{},p=TEAM_PICKS[team]||{};
 const skip=new Set((p.skip||[]).map(x=>x[0]));const keys=new Set([...(p.S||[]),...(p.A||[])]);(STORE[team]||[]).forEach(f=>f&&(f.gifts||[]).forEach(g=>keys.add(canonical(g))));
 const kb=n=>K[EN[n]];const add=(n,d)=>{if(d>3)return;const r=kb(n)?.recipe;if(r)r.split('＋').forEach(x=>{x=x.trim();if(x&&!keys.has(x)){keys.add(x);add(x,d+1)}})};[...keys].forEach(n=>add(n,1));
 const map={};for(const g of keys){if(skip.has(g))continue;const ps=kb(g)?.packs;if(!ps)continue;ps.split('；').map(x=>x.replace(/\s/g,'')).filter(Boolean).forEach(x=>(map[x]=map[x]||new Set()).add(g))}
 // 只能在某个卡包里合成的饰品（wiki 卡包页的合成栏）：未寄出的信 = 破损的雨伞＋破碎的眼镜，在无改变者合成
 for(const [g,pk] of [['未寄出的信','无改变者']])if(keys.has(g)&&!skip.has(g))(map[pk]=map[pk]||new Set()).add(g);
 return r23KeyCache[team]=map}
function r23Wasted(n,pred){const m=r23Keys(state.team)[n];if(!m||!m.size)return false;const a=pred||state.r12Prediction||[];return [...m].every(g=>a.includes(g))}
function r23Reroute(plan){const out=[...plan];for(let i=0;i<out.length;i++){const n=out[i],f=i+1;if(!n||!r23Wasted(n))continue;
  const near=[f,f+1,f-1,f+2,f+3].flatMap(x=>STORE[state.team]?.[x]?.packs||[]);
  const alt=near.find(x=>x!==n&&!out.includes(x)&&!r23Wasted(x)&&r60Can(x,f)!==false&&(x!=='时间杀人时间复刻'||f>=10));if(alt)out[i]=alt}
 return out}
// 给自动测试用：算某队在某组预测下的路线（不改动实际存档）
window.MD_ROUTE_CHECK=Object.freeze({plan:(team,pred)=>{const keep={team:state.team,pred:state.r12Prediction,choice:state.packChoice,floor:state.floor};try{state.team=team;state.r12Prediction=[...pred];state.packChoice={};return r12Plan()}finally{state.team=keep.team;state.r12Prediction=keep.pred;state.packChoice=keep.choice;state.floor=keep.floor}},
 keys:team=>Object.fromEntries(Object.entries(r23Keys(team)).map(([k,v])=>[k,[...v]])),tier:team=>({S:[...(TEAM_PICKS[team]?.S||[])],A:[...(TEAM_PICKS[team]?.A||[])]}),options:team=>[...r12OptsFor(team||state.team)]});
// ===== R24：五个单通队伍（数据：solo-teams.js）=====
// 路线：前4层按作者省流图（被预测“用不着”的包换成同层备选）；5–10层从“必去 → 可选”里按优先级挑6个，再按楼层顺序排（时杀复刻放最后）；11–15层先值得去的包，再低难度卡包
function soloPlan(){const t=SOLO(),a=state.r12Prediction||[],waste=n=>r23Wasted(n,a);
 const first=t.first.map((p,i)=>waste(p)?(t.alts[i+1]||[]).find(x=>!waste(x))||p:p);
 const cand=[...new Set([...t.mid.must,...t.mid.optional])].filter(n=>!waste(n)&&!t.avoid.includes(n)&&!first.includes(n));
 // 呼吸法二选一（作者：不思观望要有呼破支援，否则去重新开园的拉·曼却领）：只留排在前面的那个
 const pair=['不思观望','重新开园的拉·曼却领'],firstOf=cand.find(n=>pair.includes(n));for(const n of pair)if(n!==firstOf){const i=cand.indexOf(n);if(i>=0)cand.splice(i,1)}
 const six=cand.slice(0,6),mid=t.mid.order.filter(n=>six.includes(n));
 const late=[...t.late,...t.soft].filter(n=>!waste(n)&&!t.avoid.includes(n)&&!mid.includes(n));
 return [...first,...mid,...[...new Set(late)]].slice(0,15)}
// 收集核对：本队 S 级饰品按路线里所在的楼层；合成成品放在材料都到手的那一层
function soloChecklist(){const t=SOLO(),plan=r12Plan(),S=window.MD_TEAM_PICKS[state.team]?.S||[],out=[],at=n=>{for(let i=0;i<plan.length;i++)if(t.packGifts(plan[i]).some(x=>x[0]===n))return i+1;return 0};
 for(const n of S){const f=at(n);if(f)out.push([n,f])}
 for(const n of t.fusion){const r=r22Parts(n)[0]||[];const fs=r.map(x=>(state.r12Prediction||[]).includes(canonical(x))||r21Kb(canonical(x))?.type==='通用'?1:at(canonical(x)));if(r.length&&fs.every(Boolean))out.push([n,Math.max(...fs)])}
 return out}
// 卡包里的本队目标（详情、缺什么、商店“本层卡包专属”都用这个）
const r24OldTargets=r17Targets;r17Targets=p=>{const t=SOLO();if(!t)return r24OldTargets(p);return t.packGifts(p).map(([n,g])=>[n,g])};
// 阵容方案：单通队只有一种
const r24OldVarKey=r21VarKey;r21VarKey=()=>SOLO()?'full':r24OldVarKey();
const r24OldVarSel=r21VariantSelect;r21VariantSelect=()=>SOLO()?(SOLO().kind==='组队'?'<small class="minor">组队：按下面的阵容编入</small>':''):r24OldVarSel(); /* R107：去掉“单通：核心人格1号位单独上场”（用户要求） */
// 卡包说明跟着实际走的包变：本队对这个包的说明、风险
const r24OldGuide=packGuide;packGuide=()=>{const t=SOLO();if(!t)return r24OldGuide();const p=activePack();const base=PACKAGE_INFO[p]||{};return {...base,name:p,goal:t.packNoteOf(p)||'按实际候选选择',warning:t.packs[p]?.risk||'',gifts:t.packGifts(p).filter(x=>x[1]!=='B').map(x=>x[0]),audit:base.audit}};
// 卡包页：说明句下面显示本层路线提示和风险（跟着实际卡包）
const r24OldPinkyMap=r23PinkyMap;r23PinkyMap=()=>{const t=SOLO();if(!t)return r24OldPinkyMap();if(!state.floor)return;const d=source(),n=document.querySelector('.r14page .r14note');if(!n||n.parentElement.querySelector('.r23map'))return;const p=activePack(),risk=t.packs[p]?.risk||'';
 n.insertAdjacentHTML('afterend',`${d?.map?`<p class="r14note r23map">${escapeHTML(d.map)}</p>`:''}${risk?`<p class="r23risk">⚠ ${escapeHTML(risk)}</p>`:''}`)};
// 表格类数据补上五队
for(const [id,t] of Object.entries(window.MD_SOLO_TEAMS||{})){const pk=window.MD_TEAM_PICKS[id]||{S:[],A:[]};
 if(!CORE_GOALS[id])CORE_GOALS[id]=[...pk.S];
 if(!PACK_TARGETS[id])PACK_TARGETS[id]=Object.fromEntries([...t.used].map(p=>[p,t.packGifts(p).filter(x=>x[1]!=='B').map(x=>x[0])]).filter(x=>x[1].length));
 if(!RANK[id])RANK[id]=pk.S.map(n=>[n,'核心'])}
// 开局页：8 支队伍的头像卡片（之后各层用顶栏小标签切换）
function r24TeamImgs(id){const L=window.MD_TEAM_LINEUPS?.[id],IMG=window.MD_IDENTITY_IMG||{};const pick={burnVideo:['dawnFaust','thumbRodion'],wedgeVideo:['wedgeOutis','dawnGregor'],pinkyVideo:['blade']}[id]||window.MD_SOLO_TEAMS?.[id]?.cardIds||['core'];return pick.map(k=>L?.ids?.[k]).filter(Boolean).map(m=>({src:IMG[m.wiki],alt:m.cn}))}
function r24TeamCards(){const kind=id=>window.MD_SOLO_TEAMS?.[id]?(window.MD_SOLO_TEAMS[id].kind||'单通'):id==='pinkyVideo'?(state.r20Pinky==='few'?'真单通':'伪单通'):'组队';const name=id=>window.MD_SOLO_TEAMS?.[id]?.card||{burnVideo:'烧震',wedgeVideo:'呼震',pinkyVideo:'小指良'}[id]||TEAM_SHORT[id];
 const D=window.MD_SOLO_TEAMS||{},order=[...TEAM_IDS].sort((a,b)=>(kind(a)==='组队'?0:1)-(kind(b)==='组队'?0:1));return `<div class="r24teams" role="radiogroup" aria-label="选择队伍">${order.map(id=>{const imgs=r24TeamImgs(id);return `<button type="button" class="r24team${id===state.team?' on':''}" data-r24-team="${id}" role="radio" aria-checked="${id===state.team}" title="${escapeHTML(TEAM_SHORT[id]||id)}"><span class="r24imgs n${imgs.length}">${imgs.map(m=>m.src?`<img src="${escapeHTML(m.src)}" alt="${escapeHTML(m.alt)}">`:'').join('')}</span><span class="r24txt"><b>${escapeHTML(name(id))}</b><small>${kind(id)}</small></span></button>`}).join('')}</div>`}
const r24OldSetup=r12Setup;r12Setup=()=>{const h=r24OldSetup();const i=h.indexOf('<div class="panelCard"><b>① 阵容</b>');if(i<0)return h;const j=h.indexOf('</b>',i)+4;return h.slice(0,j)+r24TeamCards()+h.slice(j)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-r24-team]');if(!b)return;const id=b.dataset.r24Team;if(!TEAM_IDS.includes(id))return;const key=b.dataset.r39Variant;const sel=$('team');if(sel&&id!==state.team){sel.value=id;sel.dispatchEvent(new Event('change',{bubbles:true}))}if(key)r39ApplyVariant(key)});
// 顶栏队伍下拉框补上五队（按组队 / 单通分组）
(()=>{const sel=$('team');if(!sel||sel.querySelector('optgroup'))return;const cur=sel.value;const g=(label,ids)=>`<optgroup label="${label}">${ids.map(id=>`<option value="${id}">${escapeHTML({burnVideo:'拇指×黎明·烧震',wedgeVideo:'楔子×黎明·呼震',pinkyVideo:'小指良·单通变阵'}[id]||TEAM_SHORT[id])}</option>`).join('')}</optgroup>`;
 const D=window.MD_SOLO_TEAMS||{},dk=Object.keys(D);sel.innerHTML=g('组队',['burnVideo','wedgeVideo',...dk.filter(k=>D[k].kind==='组队')])+g('单通 / 伪单通',['pinkyVideo',...dk.filter(k=>D[k].kind!=='组队')]);sel.value=TEAM_IDS.includes(state.team)?state.team:cur})();
// 自动测试：八支队伍、各队自己的预测列表
if(window.MD_ROUTE_CHECK){const R=window.MD_ROUTE_CHECK;window.MD_ROUTE_CHECK=Object.freeze({...R,teams:()=>[...TEAM_IDS],options:team=>team&&window.MD_SOLO_TEAMS?.[team]?[...window.MD_SOLO_TEAMS[team].predict.options]:R.options(team)})}
// ===== R25：烧震 / 呼震按作者路线省流图补充的卡包说明（同一部视频的截图核对）=====
const R25_NOTES={
 burnVideo:{'憎恶与绝望':'作者：3–4层限定包都不好跳过；翅膀（可用之处已尽，郁积的憎恶）到包建议拿，已观测翅膀则整包收益降低、可以不去。','盛火时节':'三黎明拿翼形蜡烛：盛火时节或解放的暴怒都行，可开局观测省位；灼热的铜管不重要。','解放的暴怒':'三黎明拿翼形蜡烛：盛火时节或解放的暴怒都行，可开局观测省位；灼热的铜管不重要。','琥珀色的黄昏':'八枪才去：没有五子弹建议直接不去；有五子弹实际也可以不去；专门组八枪要去。','肉斩骨断复刻':'可以开局观测饰品省下这个包（不拿花信的情况下）。','深夜清扫复刻':'作者：群体加减伤。','时间杀人时间复刻':'作者：建议最后走（发育到第10层再去）。','2号线':'作者：5（4）–10层个人建议必去。'},
 wedgeVideo:{'憎恶与绝望':'作者：可观测饰品省下位置；3–4层限定包都有收益。','伏行深渊':'作者：收益比较神秘，斟酌前往。鲸心＋守镇鱼叉可合万恶之终结（后台编入三位裴廓德号才激活）。','时间杀人时间复刻':'作者：建议晚点走（第10层发育较全再去），双表 Type E / Type Y。','黎明后贯穿而来之楔':'作者：个人建议必去（白色领巾、精心分类的药材、黑色三角帽）。','2号线':'作者：个人建议必去。','精灵童话':'风险：有强制回合结束，主C不一定每回合都能开满防御。','不思观望':'作者：这个体系实在没什么卡包好去，镜中花 / 水中月可以补暴击增伤（十二人效果达不到不算）。'}
};
const r25OldGuide=packGuide;packGuide=()=>{const g=r25OldGuide();const n=R25_NOTES[state.team]?.[activePack()];if(!n||!g)return g;return {...g,goal:[g.goal,n].filter(Boolean).join(' ')}};
// R26：阵容标题加来源
// ===== R26：关键支援（阵容页）——符合条件的人格带头像，点一下标记“我有”，数量够了才推荐对应卡包 =====
// R61c：支援 / 后台被动人格改成每支队伍分开记（state.r26BoxBy[队伍]）。state.r26Box 保留成“当前队伍那一份”的快捷入口（不存盘），
// 旧版只有一份共用的 r26Box：按各队后台被动表分给出现过这个人格的队伍
{const old=Array.isArray(state.r26Box)?state.r26Box:[];delete state.r26Box;
 if(!state.r26BoxBy||typeof state.r26BoxBy!=='object'){state.r26BoxBy={};
  if(old.length)for(const [team,rows] of Object.entries(window.MD_BACKUP_PASSIVES||{})){const ids=new Set(rows.flatMap(r=>(r[1]||[]).map(x=>x[0])));const sn=w=>{const p=String(w).normalize('NFD').replace(/[̀-ͯ]/g,'');return ['Yi Sang','Faust','Don Quixote','Ryoshu','Meursault','Hong Lu','Heathcliff','Ishmael','Rodion','Sinclair','Outis','Gregor'].find(n=>p.endsWith(n))||p},got=new Set();
   const mine=old.filter(w=>ids.has(w)&&!got.has(sn(w))&&got.add(sn(w)));if(mine.length)state.r26BoxBy[team]=mine}}
 Object.defineProperty(state,'r26Box',{configurable:true,enumerable:false,
  get(){const t=state.team;if(!Array.isArray(state.r26BoxBy[t]))state.r26BoxBy[t]=[];return state.r26BoxBy[t]},
  set(v){state.r26BoxBy[state.team]=Array.isArray(v)?v:[]}})}
function r41NsAlt(p){const t=SOLO(),s=t?.support?.find(x=>x.key==='poiseRupture');if(s&&s.alt==='')return (t.mid?.order||[]).find(x=>x!=='不思观望'&&!p.slice(0,10).includes(x))||''; /* R69：只看 1–10 层（11–15 层的候选会在后面重排，不算已经走过） */return '重新开园的拉·曼却领'}
const R26_LABEL={ammo:'弹药人格',sinking:'沉沦人格',poiseRupture:'呼吸 / 破裂人格'};
function r26Count(key){const L=window.MD_SUPPORT_IDS?.[key]||[];return L.filter(([w])=>state.r26Box.includes(w)).length}
function r26Card(){const t=SOLO();if(!t?.support?.length)return '';const IMG=window.MD_IDENTITY_IMG||{};
 return `<div class="r26sup"><button class="atlas-back-lineup" type="button" data-atlas-back-lineup>返回推荐人格</button><b>关键支援</b><small class="minor"> 点头像标记“我有”，各队分开记录</small>${t.support.map(s=>{const L=window.MD_SUPPORT_IDS?.[s.key]||[],have=r26Count(s.key),ok=have>=s.need;
  return `<p class="r26need ${ok?'ok':''}">${escapeHTML(R26_LABEL[s.key])}：已标记 <b>${have}</b> / 建议 ${s.need}　<small>${escapeHTML(s.why)}</small></p><details${state.r26Open===s.key?' open':''} data-r26-det="${s.key}"><summary>符合条件的人格（${L.length}）</summary><div class="r26grid">${L.map(([w,cn])=>{const on=state.r26Box.includes(w);return `<button type="button" class="r26id${on?' on':''}" data-r26-id="${escapeHTML(w)}" title="${escapeHTML(cn)}">${IMG[w]?`<img src="${escapeHTML(IMG[w])}" alt="">`:'<span class="r26noimg">?</span>'}<small>${escapeHTML(cn)}</small>${on?'<i>✓</i>':''}</button>`}).join('')}</div></details>`}).join('')}<p class="minor">名单按 wiki 人格分类；条件按饰品效果（乌云 / 镜中花 / 水中月）。</p></div>`}
const r26SupSetup=r12Setup;r12Setup=()=>{const h=r26SupSetup();const c=r26Card();if(!c)return h;const i=h.indexOf('<div class="panelCard"><b>② '),j=i>0?h.lastIndexOf('</div>',i-1):-1;return j>0?h.slice(0,j)+c+h.slice(j):h};
document.addEventListener('click',e=>{const b=e.target.closest('[data-r26-id]');if(!b)return;
 const w=b.dataset.r26Id,pane=b.closest('.r14page');
 const group=b.closest('.r55-all')?'.r55-all':b.closest('.r55-ammo')?'.r55-ammo':b.closest('.r55bp')?'.r55bp':b.closest('.r26grid')?'.r26grid':'';
 const wasPicking=!!b.closest('[data-support-picker][open]');
 const oldTop=pane?.scrollTop, oldY=b.getBoundingClientRect().top;
 const offsets=Array.from(pane?.querySelectorAll('.r55ids')||[],row=>row.scrollLeft);
 let msg='';
 const i=state.r26Box.indexOf(w);
 if(i>=0){state.r26Box.splice(i,1)}
 else{
  const sn=r53Sinner(w),main=r53Main();
  if(main.has(sn)){r54Toast('该罪人已在主力上场，不能重复选后台',e.clientX,e.clientY);return}
  const B=(window.MD_BACKUP_PASSIVES||{})[state.team]||[];
  const rowIds=new Set(B.flatMap(r=>r[1]).map(x=>x[0]).filter(Boolean));
  const supIds=new Set((SOLO()?.support||[]).flatMap(s=>(window.MD_SUPPORT_IDS?.[s.key]||[]).map(x=>x[0])));
  const conflict=state.r26Box.filter(o=>o!==w&&r53Sinner(o)===sn&&(rowIds.has(o)||supIds.has(o)));
  if(conflict.length){state.r26Box=state.r26Box.filter(o=>!conflict.includes(o));msg='已自动取消同罪人原选人格'}
  state.r26Box.push(w);
 }
 state.r26Open=b.closest('[data-r26-det]')?.dataset.r26Det||'';persist();update();
 const np=document.querySelectorAll('#r14Rail .r14page')[r14Index];
 // 队首支援栏增减会改变名单高度。按原头像锚定，保留各行横向位置。
 if(np&&oldTop!=null){
  if(wasPicking)setAtlasSupportMode(true);
  if(group==='.r55-all'&&np.querySelector(group))np.querySelector(group).open=true;
  np.scrollTop=oldTop;
  np.querySelectorAll('.r55ids').forEach((row,j)=>{row.scrollLeft=offsets[j]||0});
  const nb=group&&Array.from(np.querySelectorAll(group+' [data-r26-id]')).find(el=>el.dataset.r26Id===w);
  if(nb&&np.offsetHeight){
   const scale=np.getBoundingClientRect().height/np.offsetHeight;
   // 主题横幅在下一帧插入。仅在本次更新后对齐，用户自行滚动即停止。
   const align=()=>{if(scale)np.scrollTop+=(nb.getBoundingClientRect().top-oldY)/scale};
   align();
   const y=np.scrollTop;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(nb.isConnected&&Math.abs(np.scrollTop-y)<2)align();
   }));
  }
 }
 if(msg)r54Toast(msg,e.clientX,e.clientY);
});
// 呼破按当前阵容估算。血魔包可替代时二选一，其余队在最终补位时跳过。
const r26OldSolo=soloPlan;soloPlan=()=>{const p=r26OldSolo(),t=SOLO();const s=t?.support?.find(x=>x.key==='poiseRupture');if(!s||s.alt===''||r26NSMode()!=='auto')return p;const ok=r26Count('poiseRupture')>=s.need;const i=p.indexOf(ok?'重新开园的拉·曼却领':'不思观望');if(i>=4&&i<10){const alt=ok?'不思观望':r41NsAlt(p);if(alt&&!p.slice(0,10).includes(alt))p[i]=alt}return p};
// 玩法页附原视频链接（B站，点击用系统浏览器打开）
const R26_VIDEO={burnVideo:['BV1VRsx6ZEnX','15牢最新拇指黎明烧伤震颤体系队'],wedgeVideo:['BV1duWk6zE5M','15牢最新瓦夜楔子事务所呼吸震颤体系队'],pinkyVideo:['BV1Mty9zfEXo','15牢最新小指良（蜘蛛巢之刃良秀）单通配队']};
// 延迟到本轮初始化完成，不改变教程、楼层或存档。
queueMicrotask(() => window.installGuideVideo?.(() => [
  state.team, state.floor, !!r129(), SOLO()?.video || R26_VIDEO[state.team]?.[0]
]));
function r26Video(){const t=SOLO();const v=t?[t.video,TEAM_SHORT[state.team]]:R26_VIDEO[state.team];if(!v||!/^BV[0-9A-Za-z]{10}$/.test(v[0]))return '';return `<p class="r26video"><a href="https://www.bilibili.com/video/${v[0]}" target="_blank" rel="noopener">视频攻略 ↗</a></p>`}
const r26OldPlay=r21Play;r21Play=()=>{const h=r26OldPlay();const v=r26Video();if(!v)return h;const i=h.lastIndexOf('</div>');return i>0?h.slice(0,i)+v+h.slice(i):h+v};
// ===== R26b：标记的支援人格显示在 1 号位旁边；完整路线里选“有 / 无不思观望配队” =====
if(!state.r26NS||typeof state.r26NS!=='object')state.r26NS={};
const R26_TAG={ammo:'支援 · 弹药',sinking:'支援 · 沉沦',poiseRupture:'支援 · 呼破'};
const r26OldLineup=r20Lineup;r20Lineup=()=>{const h=r26OldLineup(),t=SOLO();if(!t?.support?.length||!state.r26Box.length)return h;const IMG=window.MD_IDENTITY_IMG||{},seen=new Set(),cards=[];
 for(const s of t.support)for(const [w,cn] of (window.MD_SUPPORT_IDS?.[s.key]||[]))if(state.r26Box.includes(w)&&!seen.has(w)){seen.add(w);cards.push(`<div class="r20id r26pick" data-r26-id="${escapeHTML(w)}" role="button" tabindex="0" title="${escapeHTML(cn)}（点一下取消）">${IMG[w]?`<img src="${escapeHTML(IMG[w])}" alt="${escapeHTML(cn)}">`:''}<b>${escapeHTML(cn.split(' ').slice(-1)[0])}</b><small>${R26_TAG[s.key]}</small></div>`)}
 if(!cards.length)return h;const k=h.indexOf('<div class="r20id r21extra">');const html=cards.slice(0,11).join('');return k>0?h.slice(0,k)+html+h.slice(k):h};
// 完整路线：只有需要呼破支援的队伍显示
function nsSkip(){
 const rule=SOLO()?.support?.find(s=>s.key==='poiseRupture');
 return rule&&(r26NSMode()==='no'||(r26NSMode()==='auto'&&r26Count(rule.key)<rule.need))
}
function supportCount(s){
 const members=supportMembers(s.key),n=members.length;
 const uncertain=s.key==='poiseRupture'&&members.includes('The Pequod Captain Ishmael');
 return `${n}/${s.need}（含主位） · ${n<s.need?'还差 '+(s.need-n)+' 人':uncertain&&n===s.need?'临界，需确认':'人数达标'}${uncertain?'（含船长以实玛利，若不计则为 '+(n-1)+' 人）':''}`
}
function r26NSMode(){return state.r26NS[state.team]||'auto'}
function r26NSBox(){const t=SOLO(),s=t?.support?.find(x=>x.key==='poiseRupture');if(!s)return '';const m=r26NSMode(),have=r26Count('poiseRupture');
 const b=(v,l)=>`<button type="button" data-r26-ns="${v}" class="${m===v?'on':''}">${l}</button>`;
 return `<div class="r26ns"><b>5–10层呼吸法卡包</b><div class="r26nsrow">${b('yes','去不思观望（呼破够 '+s.need+' 人）')}${b('no',s.alt===''?'不去（呼破不够 '+s.need+' 人）':'去血魔包（重新开园的拉·曼却领）')}${b('auto','自动（看我在阵容页标的支援，现在 '+have+' 人）')}</div></div>`}
const r26NSSetup=r12Setup;r12Setup=()=>{const h=r26NSSetup(),x=r26NSBox();if(!x)return h;const a='<b>完整 15 层预设</b>';const i=h.indexOf(a);return i>0?h.slice(0,i+a.length)+x+h.slice(i+a.length):h};
document.addEventListener('click',e=>{const b=e.target.closest('[data-r26-ns]');if(!b)return;state.r26NS[state.team]=b.dataset.r26Ns;persist();update()});
const r26NSOldSolo=soloPlan;soloPlan=()=>{const m=SOLO()?.support?.some(x=>x.key==='poiseRupture')?r26NSMode():'auto';if(m==='auto')return r26NSOldSolo();
 const keep=state.r26Box;state.r26Box=[];let p;try{p=r26NSOldSolo()}finally{state.r26Box=keep}
 const want=m==='yes'?'不思观望':r41NsAlt(p),other=m==='yes'?'重新开园的拉·曼却领':'不思观望';const i=p.indexOf(other);if(i>=4&&i<10&&want&&!p.slice(0,10).includes(want))p[i]=want;return p}; /* R69：只看 1–10 层 */
// R27b：“符合条件的人格”默认展开（玩家自己收起才记住）；点推荐人格里的“＋”跳到名单
if(!state.r26Fold||typeof state.r26Fold!=='object')state.r26Fold={};
const r27FoldCard=r26Card;r26Card=()=>r27FoldCard().replace(/<details(?: open)? data-r26-det="(\w+)">/g,(m,k)=>`<details${state.r26Fold[k]?'':' open'} data-r26-det="${k}">`);
document.addEventListener('toggle',e=>{const d=e.target;if(!d?.matches?.('[data-r26-det]'))return;state.r26Fold[d.dataset.r26Det]=!d.open;persist()},true);
const r27PlusLineup=r20Lineup;r20Lineup=()=>{const h=r27PlusLineup();if(!SOLO()?.support?.length)return h;return h.replace('<div class="r20id r21extra">','<div class="r20id r21extra r27plus" data-r27-plus="1" role="button" tabindex="0" title="点一下，到下面选你有的支援人格">').replace('其余位置：支援人格（不上场，只给后台被动）','其余位置：支援人格（点这里选）')};
function setAtlasSupportMode(active){
 document.body.classList.toggle('atlas-picking-support',active);
 const fold=document.querySelector('[data-support-picker]');
 if(fold&&fold.open!==active)fold.open=active;
}
document.addEventListener('toggle',e=>{
 const fold=e.target;
 if(fold?.isConnected&&fold.matches('[data-support-picker]'))setAtlasSupportMode(fold.open);
},true);
document.addEventListener('click',e=>{
 if(e.target.closest('[data-atlas-back-lineup]')){
  setAtlasSupportMode(false);
  document.querySelector('.r20lineup')?.scrollIntoView({behavior:'smooth',block:'start'});
  return;
 }
 if(e.target.closest('[data-r14-tab]'))setAtlasSupportMode(false);
 if(!e.target.closest('[data-r27-plus]'))return;
 const support=document.querySelector('.r14page .r26sup');
 if(!support)return;
 setAtlasSupportMode(true);
 const first=support.querySelector('[data-r26-det]');
 if(first && 'open' in first)first.open=true;
 support.scrollIntoView({behavior:'smooth',block:'start'});
});
// R27c：开局准备的“饰品”页签——这局要收集的饰品（同收集核对），核心 / 推荐 / 条件全部展开
function r27GiftsPage(){return '<div class="panelCard r27gifts"><b>这局要收集的饰品</b><p class="minor">按你的队伍和预测算出来的；进牢后在“收集核对”页签记录拿到的饰品。</p>'+r16Checklist().replace(/<details(?![^>]*open)/g,'<details open')+'</div>'}
// ===== R28：饰品颜色评级、计时器、卡包问号事件 =====
// 颜色：红 = 必须有（没有可以考虑重开）；蓝 = 最好有（作者 S 级）；绿 = 一般（作者 A 级）
const R28_RED={_all:['探戈鸡酱料'],burnVideo:['火热多汁琵琶腿'],pinkyVideo:['火热多汁琵琶腿'],middleTeam:['火热多汁琵琶腿']};
function r28Rate(n){n=canonical(n);const p=TEAM_PICKS[state.team]||{};if([...R28_RED._all,...(R28_RED[state.team]||[])].includes(n))return 'red';if((p.S||[]).includes(n))return 'blue';if((p.A||[]).includes(n))return 'green';return ''}
const R28_LABEL={red:'必须有',blue:'最好有',green:'一般'};
const r28OldTile=r22Tile;r22Tile=(n,o={})=>{const h=r28OldTile(n,o),r=r28Rate(n);if(!r)return h;return h.replace('class="r16tile r22tile','class="r16tile r22tile r28-'+r)};
function r28Legend(){return '<p class="r28legend"><i class="r28dot r28-red">必须有</i>没有可以考虑重开 <i class="r28dot r28-blue">最好有</i> <i class="r28dot r28-green">一般</i></p>'}

// 卡包问号事件：每个选项要过什么检定、给什么饰品（数据：pack-events.js，来自 wiki 卡包页面）
const R28_EV=window.MD_PACK_EVENTS||{};
function r28EvOf(p){const k=String(p||'').replace(/\s/g,'');return R28_EV[p]||Object.entries(R28_EV).find(([n])=>n.replace(/\s/g,'')===k)?.[1]||null}
function r28EvHTML(p){const ev=r28EvOf(p);if(!ev?.length)return '';const pc161=window.MD_PACK_COPY?.[p],picks=pc161?.team?.[state.team]?.ev||(r161Now()==='xd'&&pc161?.ev)||[];
 const gift=n=>{const r=r28Rate(n);return `<button type="button" class="r28gift${r?' r28-'+r:''}" data-item="${escapeHTML(n)}" title="点开看效果">${giftImage(n)}<span><b>${escapeHTML(n)}</b><small>${escapeHTML(r21Meta(n)||'')}</small></span></button>`};
 return `<details class="r28ev"${state.r28EvOpen?' open':''}><summary>事件选项（${ev.length}）</summary>${ev.map((e,i)=>{const opts=e.opts||e;const head=e.title?escapeHTML(e.title):'事件（选项：'+opts.filter(o=>o.zh).map(o=>'「'+escapeHTML(o.zh)+'」').join(' ')+'）';return `<div class="r28evone"><b>${head}</b>${opts.map(o=>`<div class="r28opt${o.deadly?' r28deadly':''}"><span class="r28n">${o.zh?'「'+escapeHTML(o.zh)+'」':'选项'+o.n}${picks.some(([t,n,g])=>n===o.n&&(g?o.gifts.includes(g):String(e.title).includes(t)))?' <b class="r28pick">✓ 选这个</b>':''}</span><span class="r28what">${o.sins.length?escapeHTML(o.sins.join('+'))+'检定 → ':''}${escapeHTML(o.what)}${o.deadly?' <em>⚠ 失败会失去全部体力</em>':''}${o.combat?' <em>失败进入战斗</em>':''}</span>${o.gifts.length?`<span class="r28gifts">${o.gifts.map(gift).join('')}</span>`:''}</div>`).join('')}</div>`}).join('')}<p class="minor">来源：wiki 卡包页面，事件和选项文字是游戏里的中文（零协会汉化）；“随机 1 件某关键词饰品”是从该关键词的饰品里随机给。</p></details>`}
function r28EvPaint(){if(!state.floor)return;const pg=document.querySelectorAll('.r14page')[1];if(!pg||pg.querySelector('.r28ev'))return;const h=r28EvHTML(activePack());const lg='';
 const grid=pg.querySelector('.r14giftgrid');if(grid)grid.insertAdjacentHTML('beforebegin',lg);else pg.insertAdjacentHTML('afterbegin',lg);if(h)pg.insertAdjacentHTML('beforeend',h)}
document.addEventListener('toggle',e=>{if(e.target?.matches?.('.r28ev')){state.r28EvOpen=e.target.open;persist()}},true);

// 计时器：⋯ 里打开后显示在顶栏空白处；点数字开始 / 暂停，↺ 清零；关掉程序再打开会接着算
if(!state.r28Timer||typeof state.r28Timer!=='object')state.r28Timer={show:false,base:0,start:null};
const r28T=state.r28Timer;
function r28Elapsed(){return r28T.base+(r28T.start?Date.now()-r28T.start:0)}
function r28Fmt(ms){const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):String(m).padStart(2,'0'))+':'+String(x).padStart(2,'0')}
function r28TPaint(){const el=$('r28timer');if(!el)return;el.hidden=!r28T.show;el.classList.toggle('run',!!r28T.start);el.querySelector('b').textContent=r28Fmt(r28Elapsed());el.querySelector('[data-r28t="go"]').textContent=r28T.start?'⏸':'▶'}
(()=>{const l=$('r23lean');if(l&&!$('r28timer'))l.insertAdjacentHTML('beforebegin','<span id="r28timer" hidden title="计时器：点 ▶ 开始，⏸ 暂停，↺ 清零"><button type="button" data-r28t="go">▶</button><b>00:00</b><button type="button" data-r28t="reset" title="清零">↺</button></span>');r28TPaint();setInterval(r28TPaint,1000)})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-r28t]');if(!b)return;const a=b.dataset.r28t;
 if(a==='go'){if(r28T.start){r28T.base+=Date.now()-r28T.start;r28T.start=null}else r28T.start=Date.now()}
 else if(a==='reset'){r28T.base=0;r28T.start=null}
 else if(a==='show'){r28T.show=!r28T.show;r148Set(b,r28T.show)}
 persist();r28TPaint()});
const r28OldRef=renderReference;renderReference=()=>{r28OldRef();if(currentRef?.kind==='r13detail'&&currentRef.item==='settings'){const body=$('refBody');if(body&&!body.querySelector('.r28tcard'))body.insertAdjacentHTML('afterbegin',`<div class="panelCard r28tcard">${r148Sw('data-r28t="show"','顶栏计时器',r28T.show,'显示后在顶栏：点 ▶ 开始、⏸ 暂停、↺ 清零')}</div>`)}};
const r28Update=update;update=()=>{r28Update();r28EvPaint();r28TPaint()};
// ===== R29：商店重做——只放这一层商店真正买得到的；按全部关键词分；组合、四级合成、换技能、通用思路 =====
const R29=window.MD_SHOP_GUIDE||{picks:{},combos:{},tips:[],keywords:[],sources:{}};
const R29_KB=window.MD_KB_GIFTS||{},R29_EN=window.MD_KB_EN||{};
const r29G=n=>R29_KB[R29_EN[canonical(n)]]||R29_KB[R29_EN[n]];
const r29Kw=g=>g?.keyword?(g.keyword==='呼吸'?'呼吸':g.keyword):'无体系';
const r29NoSp=s=>String(s||'').replace(/\s/g,'');
// 能不能在商店买：通用、不用合成 → 任何商店；卡包限定、不用合成 → 只有那个卡包这一层的商店
function r29Buy(n,pack){const g=r29G(n);if(!g||g.recipe)return '';if(g.type==='通用')return 'any';if(g.type==='卡包限定'&&pack&&String(g.packs||'').split('；').some(p=>r29NoSp(p)===r29NoSp(pack)))return 'pack';return ''}
function r29TeamKw(){const k=(TEAM_PICKS[state.team]?.keywords||[]).map(x=>x==='呼吸法'?'呼吸':x).filter(x=>R29.keywords.includes(x));return k.length?k:['无体系']}
if(!state.r29Cat||typeof state.r29Cat!=='object')state.r29Cat={};
function r29Cat(){const c=state.r29Cat[state.team];return c||r29TeamKw()[0]}
function r29Rank(n){const r=r28Rate(n);return {red:0,blue:1,green:2}[r]??3}
function r29Tiles(list,note){return `<div class="r13tiles">${list.map(([n,why])=>r22Tile(n,{note:why||note})).join('')}</div>`}
function r29PackOnly(p){const all=Object.values(R29_KB).filter(g=>g.type==='卡包限定'&&!g.recipe&&String(g.packs||'').split('；').some(x=>r29NoSp(x)===r29NoSp(p)));return all.map(g=>g.cn).sort((a,b)=>r29Rank(a)-r29Rank(b))}
function r29Fusions(cat){const rows=Object.values(R29_KB).filter(g=>g.recipe&&(g.tier==='IV'||g.tier==='V')&&r29Kw(g)===cat&&(g.type==='通用'||[...(TEAM_PICKS[state.team]?.S||[]),...(TEAM_PICKS[state.team]?.A||[])].includes(g.cn)));
 return rows.map(g=>{const mats=g.recipe.split('＋').map(m=>m.trim());const lab=m=>{const x=r29G(m);if(!x)return '？';if(x.type==='通用'&&!x.recipe)return '商店';if(x.recipe)return '合成';return x.packs?'卡包：'+x.packs.split('；')[0]:'其他'};const allShop=mats.every(m=>lab(m)==='商店');
  return `<div class="r29fu${allShop?' shop':''}"><div class="r29fuhead">${giftImage(g.cn)}<b>${escapeHTML(g.cn)}</b><small>${escapeHTML(g.tier+'级 · '+r29Kw(g))}${allShop?' · 材料商店都能买':''}</small><button type="button" class="r16info" data-item="${escapeHTML(g.cn)}">详情</button></div><div class="r29mats">${mats.map(m=>`<span class="r29mat" data-item="${escapeHTML(m)}">${giftImage(m)}<span>${escapeHTML(m)}<small>${escapeHTML(lab(m))}</small></span></span>`).join('<i>＋</i>')}</div></div>`}).join('')}
function r29Skills(){const L=window.MD_TEAM_LINEUPS?.[state.team];if(!L?.skills?.length)return '<p class="minor">这队作者没有单独讲换技能。</p>';
 return `<div class="r29sk">${L.skills.map(([w,t])=>`<p><b>${escapeHTML(w)}</b>${escapeHTML(t)}</p>`).join('')}</div><p class="minor">商店里可以花经费换技能；三位数字是一、二、三技能在 6 个技能位里各放几个（例如 105 = 一技能1个、二技能0个、三技能5个）。来源：作者视频。</p>`}
function r29Tips(){return `<ul class="r29tips">${R29.tips.map(t=>`<li>${escapeHTML(t)}</li>`).join('')}</ul><p class="minor">信息来自贴吧。</p>`}
r13Shop=()=>{const p=activePack(),cat=r29Cat(),teamKw=r29TeamKw();
 const chips=[...teamKw,...R29.keywords.filter(k=>!teamKw.includes(k)),'换技能'];
 const head=`<div class="r13shophead"><b>商店 · ${escapeHTML(TEAM_SHORT[state.team]||'')} · 第 ${state.floor} 层</b></div><div class="r21chips r29chips">${chips.map(c=>`<button type="button" data-r29-cat="${escapeHTML(c)}" class="${c===cat?'on':''}${teamKw.includes(c)?' team':''}">${escapeHTML(c)}</button>`).join('')}</div>`;
 const own=r29PackOnly(p);
 const ownTop=own.filter(n=>r28Rate(n)),ownRest=own.filter(n=>!r28Rate(n));
 const packSec=own.length?`<section class="r29sec"><b>本层卡包专属 <small>${escapeHTML(p)}：只有这一层的商店会刷</small></b>${ownTop.length?r29Tiles(ownTop.map(n=>[n,'本层商店'])):'<p class="minor">本包没有本队推荐的饰品。</p>'}${ownRest.length?`<details><summary><small>其他本包饰品（${ownRest.length}）</small></summary>${r29Tiles(ownRest.map(n=>[n,'本层商店']))}</details>`:''}</section>`:'';
 if(cat==='换技能')return head+`<section class="r29sec"><b>换技能 <small>作者推荐</small></b>${r29Skills()}</section>`+packSec;
 const pk=TEAM_PICKS[state.team]||{S:[],A:[]};
 const author=[...pk.S,...pk.A].filter(n=>r29Buy(n,p)==='any'&&r29Kw(r29G(n))===cat).map(n=>[n,r161Name()+' 本队推荐']);
 const JPL=(window.MD_SHOP_JP||{})[cat]||[],jpOf=n=>JPL.find(x=>x[0]===n),R29_BO={'最优先':0,'优先':1,'有更好':2,'没有也行':3};
 const tb=Object.fromEntries((R29.picks[cat]||[]).map(([n,why])=>[n,why]));
 const commNames=[...new Set([...JPL.filter(x=>x[1]!=='没有也行'&&r29Buy(x[0],p)==='any').map(x=>x[0]),...Object.keys(tb)])].filter(n=>!author.some(a=>a[0]===n));
 const comm=commNames.map(n=>{const j=jpOf(n);return [n,[j?j[1]+(j[2]?' · 建议强化到'+j[2]:''):'',tb[n]||''].filter(Boolean).join(' · '),j?R29_BO[j[1]]:1]});
 const useful=cat==='无体系'?(window.MD_USEFUL_GIFTS||[]).filter(([n])=>r29Buy(n,p)==='any'&&!author.some(a=>a[0]===n)&&!comm.some(a=>a[0]===n)).map(([n,c,why])=>[n,c+'：'+why]):[];
 const rec=[...author.map(x=>[...x,-1]),...comm,...useful.map(x=>[...x,2])].sort((a,b)=>((got(a[0])?1:0)-(got(b[0])?1:0))||(a[2]-b[2])||(r29Rank(a[0])-r29Rank(b[0]))); /* 已拿到的放最后（用户 2026-11-28） */
 const shown=new Set(rec.map(x=>canonical(x[0])));
 const rest=Object.values(R29_KB).filter(g=>g.type==='通用'&&!g.recipe&&r29Kw(g)===cat&&!shown.has(g.cn)).sort((a,b)=>(b.tier||'').length-(a.tier||'').length||String(b.tier).localeCompare(String(a.tier)));
 const combos=(R29.combos[cat]||[]);const fus=r29Fusions(cat);
 return head+packSec
  +`<section class="r29sec"><b>${escapeHTML(cat)} · 推荐 <small>任何商店都可能刷到</small></b>${rec.length?r29Tiles(rec):'<p class="minor">暂时没有推荐，见下面“其他能买的”。</p>'}</section>`
  +(combos.length?`<section class="r29sec"><b>组合</b>${combos.map(c=>`<p class="r29combo">${escapeHTML(c)}</p>`).join('')}</section>`:'')
  +(fus?`<details class="r29sec r29fus"${state.r29FusOpen?' open':''}><summary><b>四级合成（${escapeHTML(cat)}）</b> <small>商店里“合成”放入材料</small></summary>${fus}</details>`:'')
  +(rest.length?`<details class="r29sec"><summary><b>其他能买的${escapeHTML(cat)}饰品（${rest.length}）</b></summary>${r29Tiles(rest.map(g=>[g.cn,'']))}</details>`:'')
  +`<p class="minor">只列商店买得到的：要合成的、别的卡包专属、事件 / 通关奖励在“饰品 / 路线”和“饰品合成”里。信息来自作者视频、贴吧和日服攻略 wiki。</p>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-r29-cat]');if(!b)return;state.r29Cat[state.team]=b.dataset.r29Cat;persist();update()});
document.addEventListener('click',e=>{const m=e.target.closest('.r29mat[data-item]');if(m&&!e.target.closest('button')){const b=document.createElement('button');b.dataset.item=m.dataset.item;b.hidden=true;m.appendChild(b);b.click();b.remove()}});
document.addEventListener('toggle',e=>{if(e.target?.matches?.('.r29fus')){state.r29FusOpen=e.target.open;persist()}},true);
// ===== R32：通用问号事件搜索（很多卡包的问号是从通用事件池随机出的）=====
const R32_EV=window.MD_EVENTS||[];
function r32Box(hasOwn){return `<div class="r32ev"><b>${hasOwn?'遇到其他问号事件？':'这个包的问号是从通用事件里随机出的'}</b><input type="search" class="r32q" placeholder="输入游戏里选项的几个字，例如：环形垫圈" aria-label="搜索问号事件"><div class="r32res"></div></div>`}
function r32Find(q){q=String(q||'').replace(/\s/g,'');if(q.length<2)return [];return R32_EV.filter(e=>e.o.some(([m,d])=>(m+d).replace(/\s/g,'').includes(q))).slice(0,6)}
function r32Res(q){const r=r32Find(q);if(String(q||'').trim().length<2)return '';if(!r.length)return '<p class="minor">没找到，换几个字试试。</p>';
 return r.map(e=>`<div class="r32one">${e.o.map(([m,d])=>`<p><span class="r32m">「${escapeHTML(m)}」</span>${d?' → '+escapeHTML(d):' → 没有特别效果'}</p>`).join('')}</div>`).join('')+(r.length===6?'<p class="minor">只显示前 6 个，多输入几个字缩小范围。</p>':'')}
document.addEventListener('input',e=>{const i=e.target.closest?.('.r32q');if(!i)return;state.r32Q=i.value;i.parentElement.querySelector('.r32res').innerHTML=i.closest('#r54search')?r54SearchResults(i.value):r32Res(i.value)});
function r32Paint(){}
const r32Update=update;update=()=>{r32Update();r32Paint()};
// ===== R36：队伍自带的“预测改路线”规则（solo-teams.js 的 routeRules，按作者原话）=====
// when 里的饰品都预测了、unless 里的一个都没预测 → 规则生效。
// skip：这个卡包算“不用去”（换成同层备选）；mid：5–10层一定排进这个卡包；first：直接改前4层某一层的卡包；keep4：第3层被占用时，原来第3、4层的两个包里留在第4层的那个
let r36Hit=(r,a)=>(r.when||[]).every(g=>a.includes(g))&&!(r.unless||[]).some(g=>a.includes(g));
const r36OldWasted=r23Wasted;r23Wasted=(n,pred)=>{const t=SOLO(),a=pred||state.r12Prediction||[];if(t?.routeRules?.some(r=>r.skip===n&&r36Hit(r,a)))return true;return r36OldWasted(n,pred)};
const r36OldSolo=soloPlan;soloPlan=()=>{const t=SOLO(),a=state.r12Prediction||[],rules=(t?.routeRules||[]).filter(r=>r36Hit(r,a)&&(r.first||r.mid));if(!rules.length)return r36OldSolo();
 const keep={first:t.first,mid:t.mid};try{
  const first=[...t.first];for(const r of rules)if(!r.keep4)for(const [f,p] of Object.entries(r.first||{}))first[f-1]=p;
  /* R158：keep4——第3层让给落花，原来第3、4层的两个包只留一个在第4层：先留 keep4，它不用去了就留另一个 */
  for(const r of rules)if(r.keep4){const two=[first[2],first[3]].filter(p=>p!==r.first[3]&&!r23Wasted(p,a));first[2]=r.first[3];first[3]=two.includes(r.keep4)?r.keep4:two.at(-1)||first[3]}
  const add=rules.map(r=>r.mid).filter(n=>n&&!t.mid.must.includes(n));
  t.first=first;t.mid={...t.mid,must:[...t.mid.must,...add]};
  return r36OldSolo()}finally{t.first=keep.first;t.mid=keep.mid}};
// ===== R36b：队伍自带的选择——阵容版本（阵容页下拉）＋完整路线页的“本队选择”（solo-teams.js 的 variants / choices）=====
if(!state.r36||typeof state.r36!=='object')state.r36={};
const R193_BK=10;
const r36Get=k=>{const t=SOLO(),c=state.r36[state.team]||{};if(k==='bk'&&!(k in c)&&t?.choices?.some(x=>x.key==='bk')&&r26Count('ammo')<8&&r26Count('poiseRupture')>=R193_BK)return 'rp'; /* R193：没手动选过时，8子弹没凑齐、10呼破齐了就走不思观望（作者原话的先后） */if(k==='lineup')return t?.variants&&(k in c)&&(c[k]==='full'||t.variants[c[k]])?c[k]:'full';const ch=t?.choices?.find(x=>x.key===k);if(!ch)return null;return ch.opts.some(o=>o[0]===c[k])?c[k]:ch.opts[0][0]};
const r36Set=(k,v)=>{(state.r36[state.team]=state.r36[state.team]||{})[k]=v;delete r23KeyCache[state.team];persist()};
// 送达的信：“按预测”＝选了山茶花枝或眼镜就算吃
const r36Letter=()=>{const v=r36Get('letter');if(v!=='auto')return v;const a=state.r12Prediction||[];if(SOLO()?.letterHalf&&a.includes('破碎的眼镜')&&!a.includes('山茶花枝'))return 'half'; /* R216 */return a.includes('山茶花枝')||a.includes('破碎的眼镜')?'yes':'no'};
// 阵容版本
const r36OldVarKey=r21VarKey;r21VarKey=()=>SOLO()?.variants?r36Get('lineup'):r36OldVarKey();
const r36OldVarSel=r21VariantSelect;r21VariantSelect=()=>{const t=SOLO();if(!t?.variants)return r36OldVarSel();return r12Select('r36lineup',[['full',t.variantLabel||'作者推荐'],...Object.entries(t.variants).map(([k,v])=>[k,v.label])],r36Get('lineup'))};
/* R59：阵容和“配队流派”联动（solo-teams 的 variantChoice：选7人烧血阵容 → 路线切到7人烧血；反过来也一样） */
function r59FromLineup(v){const m=SOLO()?.variantChoice?.[v];if(!m)return false;let ch=false;for(const [k,x] of Object.entries(m))if(r36Get(k)!==x){r36Set(k,x);ch=true}return ch}
function r59FromChoice(k,v){const M=SOLO()?.variantChoice;if(!M)return;const cur=r36Get('lineup');if(!M[cur]||!(k in M[cur])||M[cur][k]===v)return;const nv=Object.keys(M).find(x=>M[x][k]===v);if(nv)r36Set('lineup',nv)}
document.addEventListener('change',e=>{if(e.target.id!=='r36lineup')return;r36Set('lineup',e.target.value);if(r59FromLineup(e.target.value))r12Replan();else update()});
// 完整路线页的选择按钮
function r36Box(){const t=SOLO();if(!t?.choices)return '';const a=state.r12Prediction||[];
 const ammoHint=state.team==='noirYisang'?'<p class="minor">弹药 '+r26Count('ammo')+'/8 · 呼破 '+r26Count('poiseRupture')+'/10</p><ul class="minor r107pts"><li>8 弹药 → 琥珀色的黄昏</li><li>走呼破：10 人推荐，6 人可考虑不思观望</li></ul>':'';
 const rows=t.choices.map(ch=>{const cur=r36Get(ch.key);return `<div class="r26nsrow"><small>${escapeHTML(ch.label)}</small>${ch.opts.map(([v,l])=>`<button type="button" data-r36="${ch.key}:${v}" class="${cur===v?'on':''}">${escapeHTML(l)}</button>`).join('')}</div>${ch.effect?(ch.effect.includes('\n')?`<ul class="minor r36eff r107pts">${ch.effect.split('\n').map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul>`:`<p class="minor r36eff">${escapeHTML(ch.effect)}</p>`):''}`}).join(''); /* R107：分点 */
 const hint=r36Get('letter')==='yes'&&!a.includes('山茶花枝')&&!a.includes('破碎的眼镜')&&t.choiceText?.letterHint?`<ul class="minor r107pts">${t.choiceText.letterHint.split('\n').map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul>`:''; /* R107：分点显示 */
 return `<div class="r26ns r36box">${ammoHint}${rows}${hint}</div>`}
const r36OldSetup=r12Setup;r12Setup=()=>{let h=r36OldSetup();const x=r36Box();if(!x)return h;const a='<b>完整 15 层预设</b>';const i=h.indexOf(a);if(i>0)h=h.slice(0,i+a.length)+x+h.slice(i+a.length);
 if(r36Get('f1')==='econ')h=h.replace(/(data-route-floor="1"[^>]*>1F <span>)[^<]*(<\/span>)/,'$1经济饰品卡包（看下方可选）$2');return h};
document.addEventListener('click',e=>{const b=e.target.closest('[data-r36]');if(!b)return;const [k,v]=b.dataset.r36.split(':');r36Set(k,v);r59FromChoice(k,v);r12Replan()});
// 送达的信“不吃”：和花信有关的改路线规则不生效（规则里写了 letter:true）
// 送达的信：选“不吃”→花信规则都不生效；选“满额触发”→不看 when，只要还缺山茶花枝就去落花、缺眼镜就去无改变者
const r36LetterYes=()=>!!SOLO()?.choices?.some(c=>c.key==='letter')&&r36Letter()==='yes'&&r36Get('letter')==='yes';
const r36OldHit=r36Hit;r36Hit=(r,a)=>{if(!r.letter||!SOLO()?.choices?.some(c=>c.key==='letter'))return r36OldHit(r,a);const L=r36Letter();if(L==='no'||r.only&&r36Get('letter')!==r.only)return false;if(r36Get('letter')==='yes')return !(r.unless||[]).some(g=>a.includes(g));return r36OldHit(r,a)};
// 第1层选“经济饰品卡包”：第1层的卡包说明换成作者的经济方案
for(const t of Object.values(window.MD_SOLO_TEAMS||{})){if(!t.choices)continue;
 const oldNote=t.packNoteOf;t.packNoteOf=p=>t===SOLO()&&r36Get('f1')==='econ'&&(t.alts[1]||[]).concat(t.first[0]).includes(p)?t.choiceText.econ:oldNote(p);
 // 合成目标、S 级、技能说明跟着选择变
 const base=[...t.fusion],all=new Set(Object.values(t.fusionBy||{}).flatMap(o=>Object.values(o).flat()));
 Object.defineProperty(t,'fusion',{configurable:true,get(){if(t!==SOLO())return base;const pick=Object.entries(t.fusionBy||{}).flatMap(([k,o])=>o[k==='letter'?r36Letter():r36Get(k)]||[]);return [...base.filter(n=>!all.has(n)),...pick]}});
 const id=Object.keys(window.MD_SOLO_TEAMS).find(k=>window.MD_SOLO_TEAMS[k]===t),P=window.MD_TEAM_PICKS[id],baseS=[...P.S],watches=Object.values(t.fusionBy?.watch||{}).flat();
 if(watches.length)Object.defineProperty(P,'S',{configurable:true,enumerable:true,get(){if(t!==SOLO())return baseS;const w=t.fusionBy.watch[r36Get('watch')]||[];return [...baseS.filter(n=>!watches.includes(n)),...w]}});
 const L=window.MD_TEAM_LINEUPS[id],baseSk=L.skills;if(t.skillsBy)Object.defineProperty(L,'skills',{configurable:true,enumerable:true,get(){return t===SOLO()?(t.skillsBy[r36Letter()]||baseSk):baseSk}})}
// ===== R36c：路线检查也要先按预测同步“花信 / 第1层 / 蜡烛”等状态（实际界面在 r12Replan 里会做），否则烧震、呼震测不出预测的影响 =====
if(window.MD_ROUTE_CHECK){const R=window.MD_ROUTE_CHECK;window.MD_ROUTE_CHECK=Object.freeze({...R,plan:(team,pred)=>{const keys=['burnLetter','burnOpening','burnObservedCandle','packPriority','team','r12Prediction'],keep=Object.fromEntries(keys.map(k=>[k,state[k]]));try{state.team=team;state.r12Prediction=[...pred];r12Sync();return R.plan(team,pred)}finally{for(const k of keys)state[k]=keep[k]}},keep:team=>[...(window.MD_SOLO_TEAMS?.[team]?.keepPacks||[])]})}
// ===== R36d：旧写法的三队（烧震 / 呼震 / 小指良）也按作者原话加“观测了就跳包”规则 =====
// 呼震 00:13:37：观测翅膀“可以省下三四层的卡包”
// alt：跳过后这一层改走的包（作者在3–4层列的）；fill：alt 原来所在楼层补上的包
const R36_OLD_RULES={wedgeVideo:[{skip:'憎恶与绝望',when:['可用之处已尽，郁积的憎恶'],alt:'2号线',fill:['1号线','3号线']}]};
const r36OldReroute=r23Reroute;r23Reroute=plan=>{const a=state.r12Prediction||[];let p=[...plan];for(const r of (R36_OLD_RULES[state.team]||[])){if(!r.alt||!r36Hit(r,a))continue;const i=p.indexOf(r.skip);if(i<0||i>3)continue;const j=p.indexOf(r.alt);p[i]=r.alt;if(j>i){const fill=[].concat(r.fill).find(x=>!p.includes(x)&&!r23Wasted(x,a));if(fill)p[j]=fill}}return r36OldReroute(p)};
const r36OldWasted2=r23Wasted;r23Wasted=(n,pred)=>{const a=pred||state.r12Prediction||[];if((R36_OLD_RULES[state.team]||[]).some(r=>r.skip===n&&r36Hit(r,a)))return true;return r36OldWasted2(n,pred)};
// ===== R36e：前4层出现重复卡包（同层备选都用过或不用去）时，第4层改走2号线，5–10层空出的位置按本队顺序补下一个包 =====
const r36OldSolo2=soloPlan;soloPlan=()=>{const t=SOLO(),a=state.r12Prediction||[],p=r36OldSolo2();if(!t)return p;const waste=n=>r23Wasted(n,a);
 for(let i=0;i<4;i++){if(p.indexOf(p[i])===i)continue;const alt=(t.alts[i+1]||[]).find(x=>!p.includes(x)&&!waste(x)&&(i>=3||x!=='2号线'));
  if(alt){p[i]=alt;continue}if(i<3)continue;const j=p.indexOf('2号线');p[i]='2号线';
  if(j>i){const next=t.mid.order.find(x=>!p.includes(x)&&!waste(x)&&!t.avoid.includes(x)&&x!=='时间杀人时间复刻');if(next)p[j]=next}}
 return p};
// 烧震（视频 00:11:20、00:15:29、省流图 28:00）：观测翅膀“整包收益降低，可不前往”憎恶包；观测翼形蜡烛就不用去盛火时节
R36_OLD_RULES.burnVideo=[{skip:'憎恶与绝望',when:['可用之处已尽，郁积的憎恶'],alt:'2号线',fill:['深夜清扫复刻','经验记忆','20区的奇迹复刻']},{skip:'盛火时节',when:['翼形蜡烛']}];
// ===== R36f：keepPacks——作者说观测后仍推荐去的卡包，预测不会把它算成“不用去”（证据包 2026-11-27）=====
const r36OldWasted3=r23Wasted;r23Wasted=(n,pred)=>SOLO()?.keepPacks?.includes(n)?false:r36OldWasted3(n,pred);
// 小指良（证据 09-061，视频 00:21:35）：只观测蜘蛛巢时教材里还有红领带要拿；观测了红领带才可以省教材
const R36_OLD_KEEP={pinkyVideo:[{pack:'教材',unless:['红领带']}]};
const r36OldWasted4=r23Wasted;r23Wasted=(n,pred)=>{const a=pred||state.r12Prediction||[];if((R36_OLD_KEEP[state.team]||[]).some(k=>k.pack===n&&!k.unless.some(g=>a.includes(g))))return false;return r36OldWasted4(n,pred)};
// ===== R36g：存档里的十项恩惠等级缺项时补齐（缺项会显示“已选 NaN / 930 星光”）=====
if(!Array.isArray(state.r12StarLevels)||state.r12StarLevels.length!==r12Stars.length||state.r12StarLevels.some(x=>typeof x!=='number'))state.r12StarLevels=r12Stars.map((x,i)=>state.r12Grace==='partial'?([2,6,7,8].includes(i)?3:1):3);
// ===== R36j：choiceMid——某个选择决定5–10层候选（第1队“主轴：环指 / 红派”，字幕 88–102、456–520）=====
const r36OldSolo3=soloPlan;soloPlan=()=>{const t=SOLO();if(!t?.choiceMid)return r36OldSolo3();let mid=null;for(const [k,o] of Object.entries(t.choiceMid)){const v=r36Get(k);if(o[v])mid=o[v]}if(!mid)return r36OldSolo3();const keep=t.mid;try{t.mid={...t.mid,...mid};return r36OldSolo3()}finally{t.mid=keep}};
// ===== R36l：预测页下面直接显示按预测算出的15层路线，因为预测改变的楼层标蓝；去掉“开局观测 · 经济备选”（用户选方案 A）=====
const r36OldSetup2=r12Setup;r12Setup=()=>{const h=r36OldSetup2(),t=document.createElement('div');t.innerHTML=h;t.querySelectorAll('.r23econ').forEach(e=>e.remove());
 const card=[...t.querySelectorAll(':scope > .panelCard')].find(c=>c.querySelector('b')?.textContent.includes('开局观测'));
 if(card){const plan=r12Plan();let base=plan;
  // 对照：作者推荐方案＝推荐的三件观测＋本队选择都用默认
  if(window.MD_ROUTE_CHECK){const keepCh=state.r36[state.team],keepBox=state.r26Box,keepNS=state.r26NS?.[state.team];state.r36[state.team]={};state.r26Box=[];if(state.r26NS)delete state.r26NS[state.team];try{base=window.MD_ROUTE_CHECK.plan(state.team,r12Defaults());if(SOLO()?.choices?.some(c=>c.key==='f1')&&r36Get('f1')==='econ')base=['经济卡包',...base.slice(1)]}finally{state.r26Box=keepBox;if(state.r26NS&&keepNS)state.r26NS[state.team]=keepNS;if(keepCh)state.r36[state.team]=keepCh;else delete state.r36[state.team]}}
  // 第1层选了经济方案：格子里直接写“经济卡包”（具体哪个包要进牢看）
  const show=plan.slice();if(SOLO()?.choices?.some(c=>c.key==='f1')&&r36Get('f1')==='econ')show[0]='经济卡包';
  const n=show.filter((p,i)=>p!==base[i]).length;
  card.insertAdjacentHTML('beforeend',`<div class="r36predroute"><b>15 层路线</b>${n?'<small>蓝色是和作者推荐方案相比变了的楼层</small>':''}${r158Tip()}<div class="r12floors">${show.map((p,i)=>`<button type="button" data-route-floor="${i+1}" class="${p!==base[i]?'r36chg':''}">${i+1}F <span>${escapeHTML(p||'待核实')}</span></button>`).join('')}</div></div>`)}
 return t.innerHTML};
// ===== R36m：可选项默认收起（用户选方案 A）：完整路线页“本队选择 / 呼吸法卡包”收成一行，阵容页的阵容版本收成一行，点“改 / 换”展开 =====
let r36FoldOpen={route:false,lineup:false,star:false};
document.addEventListener('toggle',e=>{const d=e.target;if(d?.classList?.contains('r36fold'))r36FoldOpen[d.dataset.fold]=d.open},true);
const r36ShortLabel=t=>t.replace(/（.*?）/g,'').replace(/\(.*?\)/g,'').replace(/[：:].*$/,'').trim();
const r36OldSetup3=r12Setup;r12Setup=()=>{const h=r36OldSetup3(),t=document.createElement('div');t.innerHTML=h;
 const boxes=[...t.querySelectorAll('.r36box, .r26ns')];
 if(boxes.length){const picks=boxes.flatMap(b=>[...b.querySelectorAll('button.on')].map(x=>(b.classList.contains('r36box')?'':'呼吸法卡包')+r36ShortLabel(x.textContent)));const d=document.createElement('details');d.className='r36fold';d.dataset.fold='route';if(r36FoldOpen.route)d.open=true;
  d.innerHTML=`<summary><span>本队选择：${escapeHTML(picks.join(' · ')||'作者推荐')}</span><u>改</u></summary>`;boxes[0].before(d);boxes.forEach(b=>d.append(b))}
 const sel=t.querySelector('#r36lineup, #r12Lineup, #r12Wedge, #r20Pinky');
 if(sel){const p=sel.closest('p')||sel;const cur=sel.querySelector('option[selected]')||sel.options[0];const d=document.createElement('details');d.className='r36fold';d.dataset.fold='lineup';if(r36FoldOpen.lineup)d.open=true;
  d.innerHTML=`<summary><span>阵容：${escapeHTML(cur?.textContent||'')}</span><u>换</u></summary>`;p.before(d);d.append(p)}
 return t.innerHTML};
// ===== R36o：“预测”和“完整路线”合成一页“预测 / 路线”（用户要求）：预测 → 本队选择（收起一行）→ 15层路线（变化标蓝）→ 开始镜牢；去掉第6个页签 =====
const r36OldRender=renderSheet;renderSheet=()=>{if(state.floor)return r36OldRender();
 if(r14LastFloor!==0)r14Index=0;r14LastFloor=0;r14LastTeam=state.team;
 const tmp=document.createElement('div');tmp.innerHTML=r12Setup();const cards=[...tmp.querySelectorAll(':scope > .panelCard')];
 const pred=cards.find(c=>c.querySelector('b')?.textContent.includes('开局观测'))||cards[2],route=cards.find(c=>c.textContent.includes('完整 15 层预设'))||cards[3];
 const fold=route?.querySelector('details.r36fold'),pr=pred.querySelector('.r36predroute');
 if(fold){pr?pr.before(fold):pred.append(fold)}
 const start=tmp.querySelector('[data-r12-start]');if(start)start.textContent='开始攻略 →';
 const reset=cards[0].querySelector('[data-r22-newrun]');
 if(reset){
  const actions=document.createElement('div');actions.className='r39run-actions';
  reset.before(actions);actions.append(reset);
  actions.insertAdjacentHTML('beforeend','<button type="button" class="r39opening" data-go-opening>开局设置 ›</button>');
 }
 const star=cards[1];if(star){const head=star.querySelector(':scope > b');if(head)head.remove();const grace=star.querySelector('#r12Grace'),init=star.querySelector('#r12Initial');
  const gtxt=r36ShortLabel(grace?.querySelector('option[selected]')?.textContent||grace?.options[0]?.textContent||'全部点满'),itxt=init?.querySelector('option[selected]')?.textContent||init?.options[0]?.textContent||'';
  const d=document.createElement('details');d.className='r36fold';d.dataset.fold='star';if(r36FoldOpen.star)d.open=true;d.innerHTML='<summary><span>星光：'+escapeHTML(gtxt)+' · 初始关键词：'+escapeHTML(itxt)+'</span><u>改</u></summary>';
  const box=document.createElement('div');box.className='r36starbox';box.innerHTML=star.innerHTML;d.append(box);pred.prepend(d)}
 r15Rail(['阵容','玩法','开局 / 路线','饰品'],[cards[0].outerHTML,r21Play(),(start?.outerHTML||'')+pred.outerHTML,r27GiftsPage()])};

// ===== R36r：开局观测的提示句（按本队作者推荐的观测生成）=====
function r36PredHint(){const d=(typeof r12Defaults==='function'?r12Defaults():[]).filter(Boolean);const extra=d.filter(n=>n!=='贵宾卡');
 return '<p class="minor">'+escapeHTML('已预填推荐观测，可按实际修改：'+d.join('、')+'。照着观测就行；换了别的，下面的路线会跟着变。')+'</p>'}
// ===== R36t：玩法 / 阵容说明里的 **重点** 加粗 =====
const r36Hl=h=>String(h).replace(/\*\*(.+?)\*\*/g,'<b class="r36hl">$1</b>');
{const oldPlay=r21Play;r21Play=()=>r36Hl(oldPlay());const oldLu=r20Lineup;r20Lineup=()=>r36Hl(oldLu())}
// ===== R37：开局观测下拉加短标注（改路线 / 省钱 / 记为已拿）=====
const R37_ECON=new Set(['贵宾卡','金瓮','翻新的商品','预约优惠券','返利礼券','贪婪之锤','生存的里程标','新品小册']);let r37Cache={k:'',m:{}};
function r37Tags(){const C=window.MD_ROUTE_CHECK,team=state.team;if(!C)return {};const def=r12Defaults(),k=team+'|'+def.join()+'|'+JSON.stringify(state.r36?.[team]||{});if(r37Cache.k===k)return r37Cache.m;const m={};
 for(const o of r12OptsFor(team)){let ch=false;for(let i=0;i<3&&!ch;i++){const b=def.filter((_,j)=>j!==i).filter(x=>x!==o),p0=C.plan(team,b),p1=C.plan(team,[...b,o]);ch=p1.some((x,j)=>x!==p0[j])}
  m[o]=ch?'改路线':R37_ECON.has(o)?'省钱':o==='宅邸模型八音盒'?'解混乱':'记为已拿'}
 r37Cache={k,m};return m}
function r37Tag(n){const t=r37Tags()[n];return t?`${n} · ${t}`:n}
// ===== R37b：routeRules 里带 fusion 的规则生效时，这件变成合成目标、从“不用拿”里去掉（霜冻足迹）=====
for(const t of Object.values(window.MD_SOLO_TEAMS||{})){const fr=(t.routeRules||[]).filter(r=>r.fusion);if(!fr.length)continue;
 const hit=()=>t===SOLO()?fr.filter(r=>r36Hit(r,state.r12Prediction||[])).map(r=>r.fusion):[];
 const d=Object.getOwnPropertyDescriptor(t,'fusion'),getF=d.get?()=>d.get.call(t):()=>d.value;
 Object.defineProperty(t,'fusion',{configurable:true,enumerable:true,get(){const f=getF(),h=hit();return [...f,...h.filter(n=>!f.includes(n))]}});
 const sk=t.skip||[];Object.defineProperty(t,'skip',{configurable:true,enumerable:true,get(){const h=hit();return sk.filter(([n])=>!h.includes(n))}})}
// ===== R37c：choices 里的 skipOff——选了某个选项时，这些饰品不再算“不用拿”（红神血充环指：主环指时心动力宝石另论）=====
for(const t of Object.values(window.MD_SOLO_TEAMS||{})){const cs=(t.choices||[]).filter(c=>c.skipOff);if(!cs.length)continue;
 const d=Object.getOwnPropertyDescriptor(t,'skip'),getS=d?.get?()=>d.get.call(t):()=>d?.value||[];
 Object.defineProperty(t,'skip',{configurable:true,enumerable:true,get(){const s=getS();if(t!==SOLO())return s;const off=cs.flatMap(c=>c.skipOff[r36Get(c.key)]||[]);return s.filter(([n])=>!off.includes(n))}})}
// ===== R37d：“⋯”里加字号（小 / 中 / 大，默认中）和反馈问题（只留 QQ；用户 2026-12-20 要求去掉邮箱）=====
const R37_FONT={s:['小',1],m:['中',1.2],l:['大',1.4]},R37_QQ='371294431',R37_GROUP='1104632860'; // QQ：用户 2026-12-13 要求加进反馈面板；QQ 群：2026-12-20 要求
const r37FontDef=()=>window.MD_WINDOW?'m':'s'; /* 网页 / 手机版默认小（手机样式本来就放大了） */
function r37FontApply(){const k=R37_FONT[state.r37Font]?state.r37Font:r37FontDef(),z=R37_FONT[k][1],h=document.documentElement;
 h.dataset.mdFont=k;r107NeedScale=true;h.style.zoom='';h.style.removeProperty('--mdz');
 if(window.MD_WINDOW?.setZoom)window.MD_WINDOW.setZoom(z)?.catch?.(()=>{})}
r37FontApply();
function r37Copy(t){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();if(!ok&&navigator.clipboard)navigator.clipboard.writeText(t).catch(()=>{});return true}
const r37OldRef=renderReference;renderReference=()=>{r37OldRef();if(currentRef?.kind==='r13detail'&&currentRef.item==='settings'){const body=$('refBody');if(body&&!body.querySelector('.r37font')){const cur=state.r37Font||r37FontDef();
 const h=`<div class="panelCard r37font"><div class="r148row"><span>字号</span><span class="r148seg">${Object.entries(R37_FONT).map(([k,[l]])=>`<button type="button" data-r37font="${k}" class="${cur===k?'on':''}">${l}</button>`).join('')}</span></div></div>`+
  `<div class="panelCard r37fb"><div class="r148row"><span>反馈 QQ 群</span><b class="r148val">${R37_GROUP}</b></div><div class="r148row"><span>作者 QQ</span><b class="r148val">${R37_QQ}</b></div></div>`;
 const tc=body.querySelector('.r28tcard');if(tc)tc.insertAdjacentHTML('afterend',h);else body.insertAdjacentHTML('afterbegin',h)}}};
document.addEventListener('click',async e=>{const f=e.target.closest('[data-r37font]');if(f){state.r37Font=f.dataset.r37font;r37FontApply();persist();f.parentElement.querySelectorAll('[data-r37font]').forEach(b=>b.classList.toggle('on',b===f));return}
 const b=e.target.closest('[data-r37fb]');if(!b)return;const msg=b.closest('.r37fb')?.querySelector('.r37fbmsg'),say=t=>{if(msg){msg.hidden=false;msg.textContent=t}};
 if(b.dataset.r37fb==='qq'){r37Copy(R37_QQ);say('已复制 QQ 号：'+R37_QQ)}
 else if(b.dataset.r37fb==='shot'){backReference();await new Promise(r=>setTimeout(r,400));try{const n=await window.MD_WINDOW.shot();alert('截图已保存到桌面：'+n)}catch(err){alert('截图没保存成功，可以用 Win+Shift+S 自己截。')}}});
// ===== R37h：11–15 层卡包排序表（方案 C）——计划包 → 有缺的饰品 → 作者说值得去 → 低难度卡包 → 其他；打过的划掉；可选“点我刷出来的 3 个” =====
function r37LateRank(){const f=state.floor,t=SOLO(),plan=r12Plan(),soft=(t?.soft||window.MD_SOLO_SOFT||[]),late=t?.late||[],avoid=t?.avoid||[];
 const done=new Set([...plan.slice(0,f-1),...(state.completedPacks[state.team]||[])]);
 const pool=candidateNames().filter(n=>floorAllowed(n)!==false);
 const rows=pool.map(n=>{if(done.has(n)&&n!==plan[f-1])return {n,done:true,tier:99,why:'打过了'};
  const miss=packTargets(n).filter(x=>!got(x)),later=plan.indexOf(n,f);
  if(n===plan[f-1])return {n,tier:0,why:'作者路线'+(miss.length?' · 拿'+miss.slice(0,2).join('、'):'')};
  if(avoid.includes(n))return {n,tier:9,why:'作者说别去'};
  if(miss.length)return {n,tier:1,why:'拿'+miss.slice(0,2).join('、')+(later>=0?(t?.author?`（路线里排在第 ${later+1} 层）`:`（作者原本放在第 ${later+1} 层）`):'')};
  if(later>=0)return {n,tier:1.5,why:(t?.author?'路线里排在第':'作者原本放在第')+` ${later+1} 层`};
  if(late.includes(n))return {n,tier:2,why:'作者说值得去'};
  if(soft.includes(n))return {n,tier:3,why:'低难度卡包，好打'};
  return {n,tier:5,why:''}});
 const si=n=>{const i=soft.indexOf(n);return i<0?99:i};return rows.sort((a,b)=>a.tier-b.tier||si(a.n)-si(b.n))}
const r37Row=(r,i,mark)=>`<button type="button" class="r37late${r.done?' r37done':''}" ${r.done?'disabled':`data-pack="${escapeHTML(r.n)}"`}><span class="r37no">${mark||(r.done?'':i+1)}</span><span><b>${escapeHTML(r.n)}</b>${r.why?`<small>${escapeHTML(r.why)}</small>`:''}</span></button>`;
function r37LateBox(){if(!state.floor||state.floor<11)return '';const all=r37LateRank(),open=all.filter(r=>!r.done),live=SOLO()?.author?open.filter(r=>r.tier<5||r210Said(r.n)):open, /* R230 */done=all.filter(r=>r.done),seen=packOffers();
 const pick=seen.length?`<div class="r37seen"><p class="minor">你点的 ${seen.length} 个包，按这个顺序选：</p>${open.filter(r=>seen.includes(r.n)).map((r,i)=>r37Row(r,i,'①②③④⑤'[i])).join('')}</div>`:'';
 const chips=state.r37SeenOpen?`<div class="r37chips">${open.map(r=>`<button type="button" data-r37seen="${escapeHTML(r.n)}" class="${seen.includes(r.n)?'on':''}">${escapeHTML(r.n)}</button>`).join('')}${seen.length?'<button type="button" data-r37seen="">清空</button>':''}</div>`:'';
 return `<div class="r37lateBox"><b>第 ${state.floor} 层：没刷到计划的包时，看这里</b><small>游戏刷出的包里，选这张表里最靠上的那个</small>${live.slice(0,3).map((r,i)=>r37Row(r,i)).join('')}${live.length>3?`<details><summary>展开其余 ${live.length-3} 个包${done.length?`（前面已打过的 ${done.length} 个不再列出）`:''}</summary>${live.slice(3).map((r,i)=>r37Row(r,i+3)).join('')}</details>`:''}<button type="button" class="r37seenbtn" data-r37seenopen="1">${state.r37SeenOpen?'收起':'帮我挑：点选游戏刷出的 3 个包 ›'}</button>${chips}${pick}</div>`}
const r37OldSheet=renderSheet;renderSheet=()=>{r37OldSheet();const box=r37LateBox();if(!box)return;const note=document.querySelector('#sheetBody .r14note');if(note&&!document.querySelector('.r37lateBox'))note.insertAdjacentHTML('afterend',box)};
document.addEventListener('click',e=>{const o=e.target.closest('[data-r37seenopen]');if(o){state.r37SeenOpen=!state.r37SeenOpen;persist();update();return}
 const s=e.target.closest('[data-r37seen]');if(!s)return;const a=packOffers(),n=s.dataset.r37seen;if(!n)a.length=0;else{const i=a.indexOf(n);if(i>=0)a.splice(i,1);else{a.push(n);if(a.length>3)a.shift()}}persist();update()});
// ===== R37i：卡包资料没写楼层（或写“所有楼层”，如 2号线）时，用资料库卡包表的 15 牢楼层（pack-floors.js）判断能不能出现——信仰与侵蚀只在第 1 层 =====
{const old=R6.canAppear.bind(R6);R6.canAppear=(pack,f)=>{const v=old(pack,f);if(!Number.isInteger(f)||(v!==null&&!/所有楼层/.test(String(pack?.audit?.floors||''))))return v;
 const F=window.MD_PACK_FLOORS?.[String(pack?.name||'').replace(/\s+/g,'')];if(!F)return v;return F.length?f>=F[0]&&f<=F[1]:false}}
// ===== R37k：卡包说明等文字里的 **重点** 显示成加粗（页面渲染后统一处理；下拉选项里只去掉星号）=====
function r37Bold(root){if(!root)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.includes('**')&&!n.parentElement?.closest('script,style,textarea')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});const list=[];while(w.nextNode())list.push(w.currentNode);
 for(const n of list){const p=n.parentElement;if(p?.closest('option,select')){n.nodeValue=n.nodeValue.replace(/\*\*/g,'');continue}
  const parts=n.nodeValue.split('**');if(parts.length<3){n.nodeValue=n.nodeValue.replace(/\*\*/g,'');continue}
  const f=document.createDocumentFragment();parts.forEach((t,i)=>{if(!t)return;if(i%2){const b=document.createElement('b');b.className='r36hl';b.textContent=t;f.appendChild(b)}else f.appendChild(document.createTextNode(t))});n.replaceWith(f)}
 root.querySelectorAll?.('[title*="**"]').forEach(e=>e.title=e.title.replace(/\*\*/g,''))}
{const oldU=update;update=(...a)=>{const r=oldU(...a);r37Bold(document.body);return r};const oldR=renderReference;renderReference=(...a)=>{const r=oldR(...a);r37Bold($('refBody'));return r}}
// ===== R37m：烧震 / 呼震 / 小指良的卡包说明也改成短句、重点加粗（只换说法，不改内容）=====
const R37_OLD_PLAIN={
 burnVideo:{
  '信仰与侵蚀':'拿**血红鬃毛**（留至少一种色欲或暴怒攻击技能）。',
  '当斩之物':'用**通用斩击**饰品过渡，看实际可选奖励拿。',
  '无法去爱':'**只在要合霜冻足迹、已有鬼附鞋时**来补冰封的哀嚎。',
  '自动工厂':'**只在要合霜冻足迹、已有冰封的哀嚎时**来补鬼附鞋。',
  '地狱鸡':'离开前要有**鸡腿＋鸡酱**。事件：**炸鸡对决选第一个**（留鸡腿），**激情探戈选第二个**（鸡酱）。没遇到炸鸡对决，商店定向刷烧伤找鸡腿；没遇到探戈，普通刷新找鸡酱 / 锐利针线；脏污针线定向刷流血。两种针线有了更好，不强求。',
  '落花':'想做花信才来，**山茶花枝从下方可选拿**；拿了山茶花枝，后面**基本必去无改变者**。组队打落花没问题。',
  '由子弹画下的句点':'事件**一定选黑焰烟斗**，锯齿讲台**选第一个**，**事件不选契约**。争取烟斗、**齿轮碎片**和近身格斗术教材。',
  '无改变者':'想拿花信可以来，**拿了山茶花枝就必去**；下方可选里一定有**眼镜**。',
  '憎恶与绝望':'**翅膀建议必拿**（可用之处已尽，郁积的憎恶）；**观测了翅膀就不太值得来**。绝望骑士事件**灰色星座更好**（泪锋之剑也行）；未被选中之人、魔法少女的爱之礼物看到就拿；泪锋之剑当合成素材。',
  '2号线':'作者：**建议必去**。**下方可选有枷锁时**去，节拍器顺手。卡包安排紧的话，烧震队第4层就能去。',
  '教材':'拿**红领带**（合六协会大衣）、**灼热之锤**、**奉纳的雪茄**（前场三位拇指才有完整效果，没拇指只有通用加成）。',
  'LCB定期体检复刻':'四件目标饰品都拿。充能饰品多再拿变形提取：AEDD。注意霍恩海姆反伤。',
  '盛火时节':'三黎明**缺翼形蜡烛**才来，和解放的暴怒二选一（观测了能省）。灼热的铜管不重要。',
  '解放的暴怒':'三黎明**缺翼形蜡烛**才来，和盛火时节二选一（观测了能省）。第4层不刷。',
  '琥珀色的黄昏':'**只建议凑齐 8 名弹药人格再去**；没有五子弹就别来。',
  '肉斩骨断复刻':'主要为了合**本国剑谱**，**去经验记忆才考虑**。刀柄饰品好用，刀刃不拿；木质酒杯看到就拿。**观测了红色流苏可以不去**。',
  '时间杀人时间复刻':'**震颤队必去**，建议留到第10层。**最好拿完全部震颤饰品，至少双表**（Type E＋Type Y，反着合），可以扔掉通用饰品换专属；**徽章看到必拿**。',
  '深夜清扫复刻':'**影织斗笠必拿**；镌刻的异文、异文符咒留作散件，不要把这两件合掉。另建议合**幼·兄登场**（安息之地＋血香降临＋登场专用音响）。',
  '经验记忆':'拿三件斩击饰品（**无纹的刀镡**合本国剑谱要用）、捕绳、**白瓷砚滴**，尽量从下方可选拿；金笠的过去事件**选第二个**（检定）。不用为它专门换一号位。关底**林庆业上大量流血**，队伍扛得住。',
  '黎明后贯穿而来之楔':'拿**黑色三角帽**和**精心分类的药材**；榜样随意。白色领巾、折断的枪尖、身体适应用装置这队用不上。空洞的自尊只能靠绝望骑士事件（两个问号约 2/5），不值得专门为它来。',
  '20区的奇迹复刻':'觉得不值可以不去。**毛绒玩偶从下方可选拿**，不赌商店；礼物、影子怪物随缘。',
  '1号线':'虚假的光相、蛇蜕，**通用饰品**，自己安排。',
  '3号线':'**未孵化的火种**，**别拖到13层以后**；火种也能合成。',
  '紫色编码':'**怕翻车再拿**，不拿也行；**只在11–12层**打。通关送量产型K公司安瓿。',
  '身负重担者们':'通关送**燃烧的命运**（烧伤最大威力+30）。**最晚13层**打完；打终末日历要速战速决。',
  '插翅虎':'**烧震队完全适配**，看到基本必去；头目好打。通关送为了指挥官（只有一号位受益）。',
  '仲春夜之梦2':'通关送**可米的小小礼物**；备用糖果不吃会叠饥饿，介意就不去。',
  '永劫的枷锁':'**低难度卡包**，可以收尾。',
  '血腥味':'**低难度卡包**：通关送拍手啪啪！（黑色三角帽能联动）。',
  '精灵童话':'**低难度卡包**，但敌人血厚、打得久。',
  '去·海·边·激·蟹':'怪多，**有大容量群攻 EGO 才稳**；没有就选别的低难度卡包。',
  '进入某座图书馆的某本藏书':'**低难度卡包**：看开局小怪动作再决定打法。'
 },
 wedgeVideo:{
  '信仰与侵蚀':'拿**血红鬃毛**（记得留色欲或暴怒技能）。也可以走下方可选有经济饰品的包。',
  '当斩之物':'补一件**通用斩击**饰品。',
  '无法去爱':'只在想合**霜冻足迹**时来（拿冰封的哀嚎），作者**这次不合**。',
  '自动工厂':'只在想合**霜冻足迹**时来（拿鬼附鞋），作者**这次不合**。',
  '地狱鸡':'离开前（算上下方可选）**建议必定有探戈鸡酱料**，没有可以考虑重开；针线随缘。事件：**炸鸡对决选第一个**；**激情探戈选鸡酱**。',
  '落花':'走花信、**缺山茶花枝**才来（3–4层位置紧张，自己决定）；山茶花枝**建议从下方可选拿**。拿了山茶花枝，后面**基本必去无改变者**。',
  '无改变者':'走花信、**缺眼镜**才来（包里只有眼镜是专属）；开局观测了能省掉。',
  '由子弹画下的句点':'事件**一定要选黑焰烟斗**（首位无条件两层强壮），**齿轮碎片**也拿；锯齿讲台事件**选第一个**；**事件不选契约**。开局观测了能省掉。',
  '憎恶与绝望':'**翅膀建议必拿**（可用之处已尽，郁积的憎恶）；**观测了可以考虑不来**。灰色星座看到顺手拿；未被选中之人、魔法少女的爱之礼物也很优质；泪锋之剑当合成素材。',
  '伏行深渊':'作者：**收益比较神秘，斟酌前往**。**鲸心**是概率触发，组队槽位少不好满额触发（楔子奥配白色领巾多动问题不大）；鲸心＋守镇鱼叉合**万恶之终结**，要后台三位裴廓德号，守镇鱼叉可能要靠下方可选。',
  '2号线':'作者：**个人建议必去**，但不一定第4层去（2号线第4层起才刷，第3层刷不到；3–4层图里放2号线只是说明可以走）。**下方可选有枷锁时**去；节拍器顺手拿。',
  '黎明后贯穿而来之楔':'作者：**建议必去**。**白色领巾**（楔子奥开局胜机，三楔子必拿）、**精心分类的药材**（连携加伤）、**黑色三角帽**都值得专门拿；折断的枪尖、身体适应用装置尽量拿齐；**榜样**要调整编队顺序，嫌麻烦可以不管。',
  '1号线':'两件限定，**看阵容能不能触发**再拿。',
  '深夜清扫复刻':'**影织斗笠建议必拿**（发育几层就满额触发加减伤）；镌刻的异文、异文符咒也拿，**不要合成**（有人数条件）。',
  '3号线':'**未孵化的火种**，5–10层遇到可以提前打。',
  '20区的奇迹复刻':'不知道去啥就去，不去也无所谓；作者**不推荐前置20区**。**毛绒玩偶**从下方可选拿，不赌商店；礼物、影子怪物随缘。',
  '不思观望':'这体系没什么包好去，可以来：**水中月**的暴击加伤吃得到（12人效果达不到），**镜中花**补破裂伤害。记得编入足够的呼吸 / 破裂人格。',
  '时间杀人时间复刻':'**震颤队必去**，建议留到第10层。**最好拿完全部震颤饰品，至少双表**（Type E＋Type Y），可以扔掉通用饰品换专属；**徽章看到必拿**。',
  '仲春夜之梦2':'通关送**可米的小小礼物**。',
  '血腥味':'拿了黑色三角帽就来拿**拍手啪啪！**（配合满额触发 35% 增伤）；难度很低，14、15层都行。',
  '精灵童话':'通关送**再来一杯！**。注意**强制回合结束**，主C不一定每回合开满防御。',
  '永劫的枷锁':'**低难度卡包**。',
  '插翅虎':'通关送**为了指挥官**：只有一号位受益。'
 }
};
// 小指良：说明是按楼层写的（含同层其他包），按楼层换
const R37_PINKY_PLAIN={
 1:{goal:'**信仰与侵蚀拿血红鬃毛**（小指良三技能是暴怒）；小怪难缠，但伪单通不在乎第1层难度。也能去当斩之物补斩击，或走下方可选有经济饰品的包。',map:'**无法去爱**好打，可以考虑单拿**冰封的哀嚎**（闪避型发挥受限）；**不要合霜冻足迹**。'},
 2:{goal:'离开前要有**鸡腿＋鸡酱**（没鸡酱可以重开）；两种针线有了更好，不强求。',map:'事件：**炸鸡对决选第一个**（留鸡腿），**激情探戈选第二个**（鸡酱）；没遇到就去商店刷（鸡腿定向刷烧伤，鸡酱 / 针线普通刷新）。'},
 3:{goal:'落花只在第3层刷新，**观测山茶花枝**能省掉它。想做花信就走**落花**拿山茶花枝（之后基本必走无改变者）；否则走**由子弹画下的句点**拿黑焰烟斗和齿轮碎片。',map:'**黑焰烟斗**无条件给首位两层强壮，事件**一定选烟斗**；**事件不选契约**。⚠ 锯齿讲台第一个选项**检定失败检定人格直接死亡**，谨慎选。落花小指良能打（守备是闪避）。这次作者**不建议跳过3–4层限定包**。'},
 4:{goal:'作者**建议去憎恶与绝望**：绝望骑士事件**一定选灰色星座**（“盾牌”，别处很难拿）；**翅膀**推荐拿；**未被选中之人**上限很高，看到就拿；魔法少女的爱之礼物看到就拿；泪锋之剑当合成素材。',map:'第4层能刷的包都能按观测省下的位置选，目标是**拿够专属饰品**。整包质量高，不建议跳过。'},
 5:{goal:'三拇指队先奉纳**雪茄**；**红领带**可以拿去合成。',map:'走了落花就安排**无改变者**拿眼镜和未寄出的信（合花信）；无改变者、教材都能**开局观测**省掉。1号线（虚假的光相、蛇蜕）通用可选。'},
 6:{goal:'先看**枷锁**适不适合，节拍器备选。',map:'**霍恩海姆反伤很强**，生存够了再去。'},
 7:{goal:'**深夜清扫复刻必拿影织斗笠**（小指良速度快，加伤减伤基本满额触发）；镌刻的异文、异文符咒也拿，**不要合成**。作者省流图里它是“可去”。',map:'**不要合幼·兄登场**，血香降临、安息之地分开拿（音响可以应急）。'},
 8:{goal:'**影织斗笠**要看人格 / 速度条件，不是谁都必拿。',map:'**空洞的自尊**只扣攻击技能的理智，小指良靠闪避和守备也能撑过 6 场。'},
 9:{goal:'**经验记忆**：三件斩击饰品（菖蒲剑、粉碎的木制刑具、无纹的刀镡）和**白瓷砚滴**都拿；观测了红色流苏就能在这合**本国剑谱**。肉斩骨断复刻可以靠观测红色流苏省掉。20区：**毛绒玩偶从下方可选拿**，礼物袋也值得拿。',map:'白瓷砚滴也拿（迅捷和速度伤害照样吃）。关底**林庆业是流血系**，比较可怕：手动闪避，速战速决。'},
 10:{goal:'6 件限定，**按主力技能属性和阵营条件**选。',map:'W列车可拿生物发电电池、心脏反应模块，血液结晶随意；**别合四级充能饰品**。W列车**不是必去**，怪偏难，可能要靠 EGO。'},
 11:{goal:'通关送**燃烧的命运**（烧伤最大威力+30）。',map:'3号线的火种也能这时拿，**别拖到13层以后**。'},
 12:{goal:'**家人的怨恨**：流血攻击后回血、强壮。',map:'后面的蒸汽运输机和凤老爹没什么要注意的。'},
 13:{goal:'通关送**为了指挥官**：只有一号位受益。',map:'求稳的话**13–14层就能开始打低难度卡包**（列表见第15层）。'},
 14:{goal:'通关送**可米的小小礼物**。',map:'按实际候选选**熟悉的低风险包**。'},
 15:{goal:'**低难度卡包**：血腥味很好打。',map:'作者列的**低难度卡包**：血腥味（很好打）、永劫的枷锁（难度很低）、去·海·边·激·蟹（有群攻 EGO 简单很多）、精灵童话（打得久）、进入某座图书馆的某本藏书（凹开局让小怪挂机）；插翅虎、仲春夜之梦2 也能最后打。'}
};
// 小指良 5、6、8、10–15 层的说明跟着所选卡包走
const R37_PINKY_PACK={...R37_OLD_PLAIN.burnVideo,
 '信仰与侵蚀':'拿**血红鬃毛**（小指良三技能是暴怒）；小怪难缠，但伪单通不在乎第1层难度。',
 '当斩之物':'补**通用斩击**饰品，掉什么拿什么。',
 '无法去爱':'好打，可以考虑**单拿冰封的哀嚎**（闪避型发挥受限）；**不要合霜冻足迹**。',
 '地狱鸡':'离开前要有**鸡腿＋鸡酱**。事件：**炸鸡对决选第一个**，**激情探戈选第二个**；没遇到就去商店刷。',
 '落花':'想做花信来拿**山茶花枝**；小指良能打（守备是闪避）。拿了之后基本必去无改变者。',
 '由子弹画下的句点':'事件**一定选黑焰烟斗**（首位两层强壮），**不选契约**；齿轮碎片也拿。⚠ 锯齿讲台第一个选项**检定失败检定人格直接死亡**。',
 '憎恶与绝望':'绝望骑士事件**一定选灰色星座**（“盾牌”，别处很难拿）；**翅膀**推荐拿；**未被选中之人**看到就拿；魔法少女的爱之礼物看到就拿。',
 '不思观望':'**蜘蛛巢人格不够时**可以来。',
 '2号线':'作者：**建议必去**。**下方可选有枷锁时**去，节拍器备选。',
 '1号线':'虚假的光相、蛇蜕，通用饰品；小指良三技能只有一枚硬币、起手慢，自己斟酌。',
 '教材':'开局观测了蜘蛛巢的话，包里**只有红领带**有用；**观测红领带**就能省掉这个包。',
 '无改变者':'走花信来拿**眼镜**；⚠ 拿了山茶花枝但**没抽到扭曲东朗**，伪单通大概率打不过。',
 'LCB定期体检复刻':'**霍恩海姆反伤**，单通不好处理：**先拿够生存饰品**再来（可以靠炎鳞 / 快感炸闪避全程）。',
 '时间杀人时间复刻':'主要为了**徽章**：没开局观测时优先级很高，只在复刻包出，可以在包里商店普通刷新找。**开局观测了徽章就不用来**。通用震颤饰品看到再拿。',
 '黎明后贯穿而来之楔':'拿**黑色三角帽**（配融化的眼球、真理之钟）和**精心分类的药材**（追击的二技能也能触发）。白色领巾、榜样、身体适应用装置、折断的枪尖小指良用不上。光**空洞的自尊**就值得来。',
 '深夜清扫复刻':'**影织斗笠必拿**；异文、异文符咒也拿，**不要合成**。**不要合幼·兄登场**。',
 '经验记忆':'拿三件斩击饰品和**白瓷砚滴**（迅捷和速度伤害照样吃）；观测了红色流苏就能在这合本国剑谱。关底**林庆业**手动闪避、速战速决。',
 '肉斩骨断复刻':'去了就尽量合**本国剑谱**，只拿小件也行。**观测了红色流苏可以不去**。',
 '20区的奇迹复刻':'**毛绒玩偶从下方可选拿**；**巨大的礼物袋**不合成也拿（2层守护）；礼物、影子怪物随缘。⚠ 诺姆 / 床事件检定失败检定人格会死，作者建议不检定。',
 'WARP快车谋杀案复刻':'拿生物发电电池、心脏反应模块，血液结晶随意；**别合四级充能饰品**。不是必去，怪偏难，可能要靠 EGO。',
 '3号线':'**未孵化的火种**，**别拖到13层以后**。',
 '紫色编码':'通关送**量产型K公司安瓿**：单通顶级保命。**只在11–12层**打，13层后单通难打。',
 '身负重担者们':'通关送**燃烧的命运**。**最晚13层**打完；打终末日历速战速决（烧伤和制约磨血）。',
 '仲春夜之梦2':'通关送**可米的小小礼物**；小指良自己清混乱条，代价影响小但仍然有。',
 '拉·曼却领之主':'**家人的怨恨**：流血攻击后回血、强壮。闪避人格好打，推荐。',
 '插翅虎':'通关送**为了指挥官**：小指良三技能是暴怒，**四暴怒共鸣好凑**，推荐。头目好打，14层也能打。',
 '即刻处刑时间':'**中指规矩**：打击基础技能硬币威力+1。',
 '血腥味':'**低难度卡包**，很好打。'};
{const oldG=packGuide;packGuide=()=>{const g=oldG();if(!g)return g;const t=state.team;
 if(isPinky()){
 if(trueSolo()&&activePack()==='信仰与侵蚀')return {...g,goal:'拿血红鬃毛（小指良三技能是暴怒）。小怪难缠，也可去当斩之物补斩击。'};
 if(activePack()==='教材'&&trueSolo())return {...g,goal:(state.r12Prediction.includes('赤红纠缠的蜘蛛巢')?'已观测蜘蛛巢，保留你的记录。':'真单通无需观测蜘蛛巢。')+(got('红领带')?'红领带也已记录，可考虑备选。':'本包留意红领带。')};
 if([1,2,3,4,7,9].includes(state.floor)){const d=source(),pk=d?.packs?.[0];const v=R37_PINKY_PLAIN[state.floor];if(v&&(!pk||pk===activePack()||!R37_PINKY_PACK[activePack()]))return {...g,goal:v.goal}} /* R52：第1–4、7、9层点到计划外的卡包时，显示那个卡包自己的说明 */const v=R37_PINKY_PACK[activePack()];return v?{...g,goal:v}:g}
 const v=R37_OLD_PLAIN[t]?.[activePack()];return v?{...g,goal:v}:g};
 const oldS=source;source=()=>{const d=oldS();if(!d||!isPinky())return d;if(trueSolo()&&state.floor===1)return {...d,avoid:'真单通不需要观测赤红纠缠的蜘蛛巢。'};const v=R37_PINKY_PLAIN[state.floor];return v?{...d,goal:[1,2,3,4,7,9].includes(state.floor)?v.goal:d.goal,map:v.map}:d}}
// ===== R38：一键更新——支持 CNB（默认免费）、Mirror 酱（可选付费加速）、GitHub（备用）；只读本地配置，不暴露完整 CDK =====
const R38_PAN='https://cnb.cool/MouranKK/Mirror-Dungeon-Overlay/-/releases'; /* 下载页用 CNB 国内镜像 */
// 更新公告与局内存档分开记，旧存档和更新渠道的 v 前缀都能兼容。
const r38Version=v=>String(v??'').trim().replace(/^v(?=\d)/i,'');
const r38SeenKey=v=>'md-update-read:'+r38Version(v);
function r38Seen(v){
 const ver=r38Version(v);
 if(!ver)return false;
 if(r38Version(state.r38SeenVer)===ver)return true;
 try{return localStorage.getItem(r38SeenKey(ver))==='1'}catch{return false}
}
function r38Remember(v){
 const ver=r38Version(v);if(!ver)return;
 state.r38SeenVer=ver;
 try{localStorage.setItem(r38SeenKey(ver),'1')}catch{}
}
if(state.r38SeenVer)r38Remember(state.r38SeenVer);
let r38Now=null; /* R115：“已更新到”只在这次打开时显示；一显示就记为看过（state.r38SeenVer），不用点“知道了” */
let r38State={phase:'idle',info:null,msg:'',pct:0},r38Hide=false,r38Open=false,r38JOpen=false; /* R43b：“已更新到”也能收起 / 展开。R53：默认收起 */
let r38Cfg={channel:'cnb',hasCdk:false,cdkMasked:'',cdkExpiredTime:0,buyUrl:'https://mirrorchyan.com/zh/projects?rid=MirrorDungeonOverlay'},r38CdkEdit=false,r38CdkShow=false,r38CdkDraft='',r38CdkMsg='',r38CdkErr=false,r38Checking=false;
const r38Clean=n=>String(n).replace(/[。；;，,\s]+$/,'');
const r38List=notes=>(notes||[]).length?`<ol class="r38notes">${notes.map(n=>`<li>${escapeHTML(r38Clean(n))}</li>`).join('')}</ol>`:'';
const r38Date=ts=>{if(!ts)return '';const ms=ts>1e12?ts:ts*1000;const d=new Date(ms);return Number.isNaN(d.getTime())?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function r38StatusText(i){
 if(!i)return r38Cfg.channel==='mirror'?'可选 Mirror 酱高速线路（也可随时切换回 CNB 免费更新）。':r38Cfg.channel==='github'?'GitHub 备用线路（国内访问可能较慢）。':'当前默认使用 CNB 免费更新。';
 if(!i.ok)return i.error||'连不上更新服务器，稍后再试。';
 if(i.hasUpdate){
  if(i.needCdkToDownload)return `检测到新版本 ${i.latest}，请先填有效 CDK 或改用 CNB 免费更新。`;
  return `有新版本 ${i.latest}，看顶上那一条。`;
 }
 return `已经是最新版（${i.current}）。`;
}
function r38Bar(){let el=document.getElementById('r38upd');const tb=document.querySelector('header.toolbar');
 const s=r38State,i=s.info,J=r38Now;let h='';
 if(J&&!s.info?.hasUpdate)h=`<b>已更新到 ${escapeHTML(J.to)} ✓</b>${J.notes?.length?`<button type="button" data-r38="jnotes">${r38JOpen?'收起 ▴':'看更新了什么 ▾'}</button>`:''}<button type="button" data-r38="ok">知道了</button>${J.notes?.length&&r38JOpen?`<span class="r38sub">这次更新了：</span>${r38List(J.notes)}`:''}`;
 else if(!r38Hide&&s.phase==='busy'&&i)h=`<b>正在更新到 ${escapeHTML(i.latest)}…</b> ${escapeHTML(s.msg)}<span class="r38pg"><i style="width:${Math.round(s.pct*100)}%"></i></span>`;
 else if(!r38Hide&&s.phase==='done')h=`<b>更新好了</b>，正在重启…`;
 else if(!r38Hide&&s.phase==='fail'&&i)h=`<b>更新没成功</b>：${escapeHTML(s.msg)} ${i.cdkError?`<button type="button" data-r38="open-settings">更换 CDK</button>`:`<button type="button" data-r38="go">再试一次</button>`}${i.channel!=='cnb'?`<button type="button" data-r38="use-cnb">改用 CNB 免费更新</button>`:''}<button type="button" data-r38="pan">去下载页下载</button><button type="button" data-r38="later">关掉</button>`;
 else if(!r38Hide&&i&&!i.ok&&i.channel==='mirror'&&(i.cdkError||i.manualCheck))h=`<b>Mirror 酱检查失败</b>：${escapeHTML(i.error||'网络或 CDK 异常')}${i.cdkError?`<button type="button" data-r38="open-settings">处理 CDK</button>`:''}<button type="button" data-r38="use-cnb">改用 CNB 免费更新</button><button type="button" data-r38="later">关掉</button>`;
 else if(!r38Hide&&i?.hasUpdate){
  if(i.fullNeeded)h=`<b>有新版本 ${escapeHTML(i.latest)}</b> 这次要下载完整包：<button type="button" data-r38="pan">打开下载页</button><button type="button" data-r38="notes">${r38Open?'收起 ▴':'看更新了什么 ▾'}</button><button type="button" data-r38="later">以后再说</button>${r38Open?r38List(i.notes):''}`;
  else if(i.needCdkToDownload)h=`<b>有新版本 ${escapeHTML(i.latest)}</b>（Mirror 酱）需填写有效 CDK：<button type="button" data-r38="open-settings">去填 CDK</button><button type="button" data-r38="use-cnb">改用 CNB 免费更新</button>${i.notes?.length?`<button type="button" data-r38="notes">${r38Open?'收起 ▴':'看更新了什么 ▾'}</button>`:''}<button type="button" data-r38="later">以后再说</button>${r38Open?r38List(i.notes):''}`;
  else{const tag=i.channel==='mirror'?(i.updateType==='incremental'?' · Mirror 酱增量':' · Mirror 酱'):i.channel==='github'?' · GitHub':'';h=`<b>有新版本 ${escapeHTML(i.latest)}</b>（现在 ${escapeHTML(i.current)}${escapeHTML(tag)}）<button type="button" data-r38="go">一键更新</button>${i.channel!=='cnb'?`<button type="button" data-r38="use-cnb">改用 CNB</button>`:''}${i.notes?.length?`<button type="button" data-r38="notes">${r38Open?'收起 ▴':'看更新了什么 ▾'}</button>`:''}<button type="button" data-r38="later">以后再说</button>${r38Open?r38List(i.notes):''}`}}
 if(!h){el?.remove();try{r57Compact();requestAnimationFrame(r57Compact)}catch{}return}
 if(!el){el=document.createElement('div');el.id='r38upd';(tb||document.body.firstElementChild).insertAdjacentElement('afterend',el)}
 el.innerHTML=h;try{r57Compact();requestAnimationFrame(r57Compact)}catch{}}
function r38RenderCard(){const card=document.querySelector('.r38card');if(!card)return;
 const v=(document.title.match(/测试版 ([0-9.]+)/)||[])[1]||'1.18';
 const ch=r38Cfg.channel||'cnb';
 const seg=[['cnb','CNB 免费'],['mirror','Mirror 酱加速'],['github','GitHub 备用']].map(([id,label])=>`<button type="button" class="${ch===id?'on':''}" data-r38-ch="${id}">${label}</button>`).join('');
 let cdkHtml='';
 if(ch==='mirror'){
  const showInput=!r38Cfg.hasCdk||r38CdkEdit;
  const exp=r38Date(r38Cfg.cdkExpiredTime);
  cdkHtml=`<div class="r38cdkBox">${!showInput
   ?`<div class="r38cdkSaved"><span>已绑定 CDK：<code>${escapeHTML(r38Cfg.cdkMasked)}</code>${exp?` <em class="r38exp">有效期至 ${escapeHTML(exp)}</em>`:''}</span><span><button type="button" data-r38="cdk-edit">更换</button> <button type="button" data-r38="cdk-clear">清除</button></span></div>`
   :`<div class="r38cdkRow"><input type="${r38CdkShow?'text':'password'}" id="r38CdkInput" placeholder="输入 Mirror 酱 CDK" autocomplete="off" spellcheck="false" value="${escapeHTML(r38CdkDraft)}"><button type="button" data-r38="cdk-eye">${r38CdkShow?'隐藏':'显示'}</button><button type="button" data-r38="cdk-save" class="r38primary">保存</button>${r38Cfg.hasCdk?`<button type="button" data-r38="cdk-cancel">取消</button>`:''}</div>`}
   ${r38CdkMsg?`<div class="r38cdkMsg ${r38CdkErr?'err':'ok'}">${escapeHTML(r38CdkMsg)}</div>`:''}
   <div class="r38cdkHint">Mirror 酱为可选付费加速通道（<a href="#" data-r38="buy">获取 / 续费 CDK ↗</a>），不填也可点上方「CNB 免费」更新。</div>
  </div>`;
 }
 card.innerHTML=`<div class="r38head"><span><b>更新</b> 现在是 ${escapeHTML(v)}</span><button type="button" data-r38="check" ${r38Checking?'disabled':''}>${r38Checking?'检查中…':'检查更新'}</button></div><div class="r38row"><span class="r38lbl">更新线路</span><div class="r38seg">${seg}</div></div>${cdkHtml}<small class="minor r38status">${escapeHTML(r38StatusText(r38State.info))}</small>`}
async function r38LoadConfig(){if(!window.MD_UPDATE?.getConfig)return;try{const c=await window.MD_UPDATE.getConfig();if(c&&c.ok)r38Cfg=c}catch{}r38RenderCard()}
async function r38Check(manual,opts){if(!window.MD_UPDATE)return null;r38Hide=false;r38Checking=true;r38RenderCard();
 try{const info=await window.MD_UPDATE.check(opts);r38State.info=info?{...info,manualCheck:Boolean(manual)}:null;if(info&&info.hasCdk!==undefined){r38Cfg.hasCdk=info.hasCdk;r38Cfg.cdkMasked=info.cdkMasked||r38Cfg.cdkMasked;if(info.cdkExpiredTime)r38Cfg.cdkExpiredTime=info.cdkExpiredTime}}
 catch{r38State.info=null}
 r38Checking=false;
 if(r38State.phase==='fail')r38State.phase='idle';
 const J=r38Now,cur=r38State.info?.current;if(J&&cur&&r38Version(cur)!==r38Version(J.to))r38Now=null; /* 版本对不上（比如没更新成功）就不显示“已更新” */
 r38Bar();r38RenderCard();return r38State.info}
async function r38Go(){r38State.phase='busy';r38State.msg='正在准备下载…';r38State.pct=0;r38Bar();
 window.MD_UPDATE.onProgress(p=>{r38State.pct=p.total?Math.min(1,p.got/p.total):(p.n?p.i/p.n:0);
  if(p.stage==='extracting')r38State.msg='校验 SHA256 与安全解压中…';
  else if(r38State.info?.channel==='mirror')r38State.msg=p.total?`${(p.got/1048576).toFixed(1)}/${(p.total/1048576).toFixed(1)} MB`:`${(p.got/1048576).toFixed(1)} MB`;
  else r38State.msg=`下载 ${p.i}/${p.n} 个文件 · ${(p.got/1048576).toFixed(1)}/${(Math.max(p.total,p.got)/1048576).toFixed(1)} MB`;
  r38Bar()});
 const r=await window.MD_UPDATE.apply();
 if(r?.ok){r38State.phase='done';const i=r38State.info;state.r38Just={to:i.latest,notes:i.notes||[]};persist();r38Bar();setTimeout(()=>window.MD_UPDATE.restart(),1200)}
 else{const errMsg=String(r?.error||'未知原因');r38State.phase='fail';if(r38State.info&&/CDK/.test(errMsg))r38State.info.cdkError=true;r38State.msg=/EPERM|EACCES|EBUSY/.test(errMsg)?'程序文件夹不能写入（请勿放在受保护的系统目录）':errMsg;r38Bar();r38RenderCard()}}
document.addEventListener('click',async e=>{
 const chBtn=e.target.closest('[data-r38-ch]');
 if(chBtn&&window.MD_UPDATE?.setConfig){const nextCh=chBtn.dataset.r38Ch;r38CdkMsg='';r38CdkErr=false;const res=await window.MD_UPDATE.setConfig({channel:nextCh});if(res?.config)r38Cfg=res.config;r38State.info=null;r38State.phase='idle';r38RenderCard();r38Check(true,{channel:nextCh});return}
 const b=e.target.closest('[data-r38]');if(!b)return;const a=b.dataset.r38;
 if(a==='go')r38Go();
 else if(a==='later'){r38Hide=true;r38Bar()}
 else if(a==='notes'){r38Open=!r38Open;r38Bar()}
 else if(a==='jnotes'){r38JOpen=!r38JOpen;r38Bar()}
 else if(a==='ok'){
  if(r38Now){r38Remember(r38Now.to);persist()}
  r38Now=null;r38JOpen=false;r38Bar()
 }
 else if(a==='pan')window.open(R38_PAN);
 else if(a==='buy'){e.preventDefault();window.open(r38Cfg.buyUrl||'https://mirrorchyan.com/zh/projects?rid=MirrorDungeonOverlay')}
 else if(a==='open-settings'){reference('设置 / 开局','r13detail','settings');r38LoadConfig()}
 else if(a==='use-cnb'){if(window.MD_UPDATE?.setConfig){const res=await window.MD_UPDATE.setConfig({channel:'cnb'});if(res?.config)r38Cfg=res.config}r38State.phase='idle';r38Hide=false;await r38Check(true,{channel:'cnb'})}
 else if(a==='cdk-edit'){r38CdkEdit=true;r38CdkDraft='';r38CdkMsg='';r38CdkErr=false;r38RenderCard()}
 else if(a==='cdk-cancel'){r38CdkEdit=false;r38CdkDraft='';r38CdkMsg='';r38CdkErr=false;r38RenderCard()}
 else if(a==='cdk-eye'){r38CdkDraft=$('r38CdkInput')?.value||'';r38CdkShow=!r38CdkShow;r38RenderCard()}
 else if(a==='cdk-save'){const val=($('r38CdkInput')?.value||'').trim();if(!val){r38CdkMsg='请输入有效 CDK';r38CdkErr=true;r38RenderCard();return}
  b.disabled=true;b.textContent='校验中…';const res=await window.MD_UPDATE.setConfig({channel:'mirror',cdk:val});
  if(res?.ok){r38Cfg=res.config;r38CdkEdit=false;r38CdkDraft='';r38CdkErr=false;r38CdkMsg=res.verified?'CDK 已保存并验证通过。':`CDK 已保存（${res.warn||'暂未联网验证'}）。`;r38RenderCard();r38Check(true,{channel:'mirror'})}
  else{r38CdkErr=true;r38CdkDraft=val;r38CdkMsg=res?.error||'CDK 无效或已过期';r38RenderCard()}}
 else if(a==='cdk-clear'){const res=await window.MD_UPDATE.setConfig({clearCdk:true});if(res?.config)r38Cfg=res.config;r38CdkEdit=false;r38CdkDraft='';r38CdkShow=false;r38CdkErr=false;r38CdkMsg='已清除本地保存的 CDK。';r38RenderCard()}
 else if(a==='code'){r37Copy('1234');b.textContent='已复制'}
 else if(a==='check'){r38Check(true)}
});
if(state.r38Just){
 const to=r38Version(state.r38Just.to);
 if(to&&!r38Seen(to)){r38Now={...state.r38Just,to};r38Remember(to)}
 state.r38Just=null;persist();
 if(r38Now)setTimeout(r38Bar,800)
} /* 重启后马上显示“已更新到 X” */
{const oldR=renderReference;renderReference=(...a)=>{const r=oldR(...a);if(window.MD_UPDATE&&currentRef?.kind==='r13detail'&&currentRef.item==='settings'){const body=$('refBody');if(body&&!body.querySelector('.r38card')){body.insertAdjacentHTML('beforeend','<div class="panelCard r38card"></div>');r38RenderCard();r38LoadConfig()}}return r}}
if(window.MD_UPDATE){r38LoadConfig();setTimeout(()=>r38Check(false),6000)}
// ===== R38c：每层的候选卡包去掉前面几层已经走过的包（作者锈町在群里提的），空位按排序表补上；“其他卡包”里走过的灰掉 =====
function r38Done(){const f=state.floor;if(!f)return new Set();const plan=r12Plan();const s=new Set([...plan.slice(0,f-1),...(state.completedPacks[state.team]||[])]);s.delete(plan[f-1]);return s}
{const old=packCandidates;packCandidates=()=>{const list=old();if(!state.floor)return list;const done=r38Done();const keep=list.filter(n=>!done.has(n));
 if(keep.length<3){for(const r of (state.floor>=5&&state.floor<=10?r47MidRank().filter(r=>r.tier!==9):r37LateRank())){if(keep.length>=3)break;if(!r.done&&!done.has(r.n)&&!keep.includes(r.n)&&floorAllowed(r.n)!==false)keep.push(r.n)}}
 return keep}}
{const old=renderReference;renderReference=(...a)=>{const r=old(...a);if(state.floor&&currentRef?.kind==='r13detail'&&currentRef.item==='route'){const done=r38Done();
 for(const o of document.querySelectorAll('#refBody select option'))if(done.has(o.value)&&!o.disabled){o.disabled=true;o.textContent+='（走过了）'}}return r}}
// ===== R38e：技能替换 / EGO 从阵容页移到玩法页（直接展开，EGO 配图）；关键支援放回阵容页“+”下面（R36s 删了“②”标题后它插不进来了）=====
function r281Rows(lineup){return state.team==='burnVideo'?BURN_SKILL_QUICK:(state.team==='poiseRuptureTeam'&&SOLO()?.skills)||lineup?.skills||[]} /* R71：呼破用完整版（含吃送达的信 / 决意的换法） */
const r281Clean=raw=>raw.replaceAll('**','').replace(/作者(?:个人)?(?:建议|推荐|偏好)[：:]?/g,'建议').replace(/（作者[^）]*）/g,'');
function r38SkillEgo(){
 const guide=PLAY_QUICK[state.team], lineup=window.MD_TEAM_LINEUPS?.[state.team];
 if(!guide||!lineup)return '';
 const rows=r281Rows(lineup);
 const skills=rows.map(([name,raw])=>{
  return r202Skill(name,r281Clean(raw));
 }).join('');
 const notes=guide.ego.join(' ');
 const pics=window.MD_EGO_PICS?.[state.team]||[], images=window.MD_EGO_IMG||{};
 const icons=pics.filter(([key,,id],i)=>notes.includes(key)&&images[id]&&pics.findIndex(p=>p[2]===id)===i)
  .map(([,name,id])=>'<figure class="r38egoimg"><img src="'+escapeHTML(images[id])+'" alt="" loading="lazy"><figcaption>'+escapeHTML(name)+'</figcaption></figure>').join('');
 return '<div class="r38se">'+(skills?'<details class="r21play-detail"><summary>换技能 <small>例：105 ＝ 一技能留 1 个，二技能 0 个，三技能 5 个</small></summary><div class="r202">'+skills+'</div></details>':'')+
  '<details class="r21play-detail"><summary>推荐 E.G.O</summary>'+(r201Ego()||guide.ego.map(t=>'<p>'+escapeHTML(t)+'</p>').join('')+
  (icons?'<div class="r38egopics">'+icons+'</div>':''))+'</details></div>';
}
{const oldL=r20Lineup;r20Lineup=(...a)=>String(oldL(...a)).replace(/<details[^>]*><summary>技能替换 \/ EGO（作者推荐）<\/summary>[\s\S]*?<\/details>/,'')}
{const oldP=r21Play;r21Play=(...a)=>{const h=String(oldP(...a)),se=r38SkillEgo();if(!se)return h;const k='<p class="minor">攻略来源：';const i=h.indexOf(k);return i>0?h.slice(0,i)+se+h.slice(i):h.replace(/<\/div>\s*$/,se+'</div>')}}
{const oldS=r12Setup;r12Setup=(...a)=>{const h=oldS(...a);if(h.includes('class="r26sup"'))return h;const c=r26Card();if(!c)return h;const t=document.createElement('div');t.innerHTML=h;
 const lu=t.querySelector('.r20lineup');if(lu){lu.insertAdjacentHTML('afterend',c);return t.innerHTML}const card=t.querySelector('.panelCard');if(card){card.insertAdjacentHTML('beforeend',c);return t.innerHTML}return h}}
// ===== R39b：11–15 层排序表空白行补说明；呼吸开局的烟斗提示；“我有哪些人格”→ 队伍卡片标能不能打；名词解释 =====
// 11–15 层：没有理由的行，用卡包说明的第一句；都没有就写“没有作者评价”
function r39PackLine(n){const t=SOLO();let s=t?.packNoteOf?.(n)||(isPinky()?R37_PINKY_PACK[n]:null)||R37_OLD_PLAIN[state.team]?.[n]||PACKAGE_INFO[n]?.goal||'';s=String(s).replace(/\*\*/g,'').split(/[。；]/)[0];return s?(s.length>34?s.slice(0,33)+'…':s):'没有作者评价'}
{const old=r37LateRank;r37LateRank=(...a)=>old(...a).map(r=>r.done||r.why?r:{...r,why:r39PackLine(r.n)})}
// 呼吸开局：作者（呼震、楔子奥、小指良视频）说先把开局给的烟斗处理掉，等有雾化吸入器这类饰品再拿
const R39_BREATH_TIP=['wedgeVideo','wedgeOutis','pinkyVideo','drunkenSinclair'];
function r39BreathTip(){if(state.floor||!R39_BREATH_TIP.includes(state.team))return;const sum=document.querySelector('.r36fold[data-fold="star"] > summary');if(!sum||document.querySelector('.r39tip'))return;
 if(!/呼吸/.test(sum.textContent))return;sum.parentElement.insertAdjacentHTML('afterend','<p class="minor r39tip">💡 选呼吸开局：先把开局给的<b class="r36hl">烟斗</b>处理掉，等拿到<b class="r36hl">雾化吸入器</b>这类开局就能叠呼吸的饰品再拿烟斗（作者原话）。<br>顺序　① 先处理开局烟斗　② 拿雾化吸入器等开局给呼吸的饰品　③ 再拿烟斗。</p>')}
// “我有哪些人格”：R57 起单独存在 state.r39Own（原来和支援 / 后台被动共用 state.r26Box，选了支援就误显示“缺 N 个”），队伍卡片显示 ✓ 能打 / 缺 N 个
if(!Array.isArray(state.r39Own))state.r39Own=[];
function r97Rows(team){
 return window.MD_MATCH(team,state.r39Own,{seven:wedgeFillIds('seven'),six:wedgeFillIds('six')});
}
function r39Rank(team){return r97Rows(team)[0]}
function r39AllIds(){
 const seen=new Map();
 for(const team of TEAM_IDS){
  const lineup=window.MD_TEAM_LINEUPS?.[team];
  for(const variant of Object.values(lineup?.variants||{}))for(const [key] of variant.members){
   const id=lineup.ids[key];if(id?.wiki)seen.set(id.wiki,id);
  }
 }
 for(const [wiki,nick] of [...WEDGE_POISE,...WEDGE_TREMOR])if(!seen.has(wiki))seen.set(wiki,{wiki,nick,cn:nick});
 return [...seen.values()];
}
function r39Label(team,key){
 const t=window.MD_SOLO_TEAMS?.[team];
 if(team==='burnVideo')return LINEUPS[key]?.label||'烧震阵容';
 if(team==='wedgeVideo')return key==='six'?'6 人首位双槽':'7 人完整连携';
 if(team==='pinkyVideo')return key==='few'?'真单通':'蜘蛛巢伪单通';
 return (key==='full'?t?.variantLabel:t?.variants?.[key]?.label)||'推荐阵容';
}
function r39ApplyVariant(key){
 const select=document.querySelector('.r14page #r36lineup,.r14page #r12Lineup,.r14page #r12Wedge,.r14page #r20Pinky');
 if(select&&select.value!==key&&[...select.options].some(option=>option.value===key)){
  select.value=key;select.dispatchEvent(new Event('change',{bubbles:true}));
 }
}
function r39Teams(){const box=document.querySelector('.r24teams');if(!box||state.floor)return;const own=state.r39Own||[],any=r39AllIds().some(m=>own.includes(m.wiki));
 if(!document.querySelector('.r39ownbtn'))box.insertAdjacentHTML('beforebegin',`<button type="button" class="r39ownbtn" data-r39own="toggle">${state.r39OwnOpen?'收起名单':'登记已有人格'}</button>${state.r39OwnOpen?`<div class="r39own"><p class="minor">仅核对阵容名单。后台及饰品条件另选。</p><div class="r39grid">${r39AllIds().map(m=>{const src=(window.MD_IDENTITY_IMG||{})[m.wiki];return `<button type="button" class="r39id${own.includes(m.wiki)?' on':''}" data-r39id="${escapeHTML(m.wiki)}" title="${escapeHTML(m.cn)}">${src?`<img src="${escapeHTML(src)}" alt="">`:''}<small>${escapeHTML(m.nick||m.cn)}</small></button>`}).join('')}</div></div>`:''}`);
 for(const card of box.querySelectorAll('[data-r24-team]')){
  card.querySelector('.r39badge')?.remove();
  const team=card.dataset.r24Team, best=any?r39Rank(team):null;
  if(!best){card.style.order='';delete card.dataset.r39Variant;delete card.dataset.r85;continue}
  const {key,missing,pending}=best;
  const teamInfo=window.MD_SOLO_TEAMS?.[team];
  const solo=!!teamInfo?.id && teamInfo.kind!=='组队';
  card.style.order=String(missing.length?missing.length+1:Number(pending));
  if(!missing.length)card.dataset.r39Variant=key;else delete card.dataset.r39Variant;
  const label=best.label;
  // R85：直白说法——✓ 能玩 · 阵容名 / 单通；缺 1 人直接写名字；缺 2 人以上写人数，鼠标停留看名字
  const names=missing.map(m=>m.nick||m.cn);
  const text=missing.length===1?'缺：'+names[0]:missing.length?'缺 '+missing.length+' 人':pending?'待补位':best.alternative?'可换阵 · '+label:solo?'前场齐全':'齐全 · '+label;
  card.dataset.r85=missing.length?(missing.length===1?'one':'more'):pending?'pending':'ok';
  const title=missing.length?label+'缺：'+names.join('、'):label;
  card.querySelector('.r24txt')?.insertAdjacentHTML('beforeend','<i class="r39badge '+(missing.length||pending?'no':'ok')+'" title="'+escapeHTML(title)+'">'+escapeHTML(text)+'</i>');
 }
 const selected=box.querySelector('.r24team.on');
 const best=selected&&any?r39Rank(selected.dataset.r24Team):null;
 document.querySelector('.r39miss')?.remove();
 if(best){
  const rows=r97Rows(selected.dataset.r24Team);
  const row=x=>escapeHTML(x.label+' · '+(x.missing.length?'缺 '+x.missing.map(m=>m.nick||m.cn).join('、'):x.need||'名单齐全'));
  const core=best.coreMissing.map(m=>m.nick||m.cn);
  box.insertAdjacentHTML('afterend','<div class="minor r39miss r97note">'+(core.length?'缺核心：'+escapeHTML(core.join('、'))+'<br>':'')+row(best)+(rows.length>1?'<details><summary>其他阵容</summary>'+rows.slice(1).map(x=>'<div>'+row(x)+'</div>').join('')+'</details>':'')+'</div>');
 }
 // R85：没登记过 → 提示去登记；登记过 → 全部 / 能玩 / 缺 1 人 / 单通 筛选
 document.querySelector('.r85hint')?.remove();document.querySelector('.r85filter')?.remove();
 

 const f=any?(state.r85Filter||'all'):'all';
 if(any)box.insertAdjacentHTML('beforebegin','<div class="r85filter" role="group" aria-label="筛选队伍">'+[['all','全部'],['ok','前场齐全'],['pending','待补位'],['one','缺 1 人'],['solo','单通']].map(([k,t])=>`<button type="button" data-r85f="${k}" aria-pressed="${f===k}">${t}</button>`).join('')+'</div>');
 for(const card of box.querySelectorAll('[data-r24-team]')){const info=window.MD_SOLO_TEAMS?.[card.dataset.r24Team],solo=(!!info?.id&&info.kind!=='组队')||card.dataset.r24Team==='pinkyVideo';
  const show=f==='all'||(f==='ok'&&card.dataset.r85==='ok')||(f==='pending'&&card.dataset.r85==='pending')||(f==='one'&&card.dataset.r85==='one')||(f==='solo'&&solo);card.hidden=!show}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-r85f]');if(!b)return;state.r85Filter=b.dataset.r85f;persist();update()});
document.addEventListener('click',e=>{const t=e.target.closest('[data-r39own]');if(t){state.r39OwnOpen=!state.r39OwnOpen;persist();update();return}
 const b=e.target.closest('[data-r39id]');if(b){const w=b.dataset.r39id;if(!Array.isArray(state.r39Own))state.r39Own=[];const i=state.r39Own.indexOf(w);if(i<0)state.r39Own.push(w);else state.r39Own.splice(i,1);persist();update()}});
// 名词解释：页面里第一次出现的专有名词加虚线，点一下弹出说明；“⋯”里有完整名词表
const R39_TERMS=[
 ['伪单通','以一个人格为主力打，但也让别的人格上场帮忙或先上场再“牺牲”，比纯单通稳。作者常说“打不过就伪单通”。'],
 ['单通','只让一个人格上场，靠他一个人打完镜牢。'],
 ['双槽','作者说：上场人数够时（比如 6 人上场），1号位每回合能出两个技能。'],
 ['观测','进镜牢前选好的饰品（最多三件），一开局就直接拿到。'],
 ['低难度卡包','好打的卡包。11–15 层后面几层求稳时打。'],
 ['送达的信','饰品“山茶花、眼镜和送达的信”的简称，用山茶花枝＋破碎的眼镜合成，给前三位人格用。'],
 ['花信','就是“送达的信”（山茶花、眼镜和送达的信）。'],
 ['主轴','这支队以谁为核心（谁放1号位），会影响后面去哪些卡包。'],
 ['追击','满足条件时自动追加的一次攻击。'],
 ['下方可选','选卡包时，卡包下面显示的几件饰品；选这个包，打完能从里面挑一件。'],
 ['复刻','以前卡包的重新上架版本，比如“深夜清扫复刻”。'],
 ['制约','11–15 层可以加的难度条件，加了更难、奖励更多。'],
 ['四破','人格同步（突破）到第 4 级。作者说 15 牢一般要 60 级、四破。'],
 ['经费','镜牢里买饰品、刷新、强化用的钱。'],
 ['体系','烧伤、流血、震颤、破裂、沉沦、呼吸、充能这几种效果；队伍按体系拿对应的饰品。'],
 ['星光','进镜牢前点的加成，作者都建议点满。']];
function r39Glossary(){const roots=document.querySelectorAll('.r21play, .r14note, .r54card, .r23map, .r20lineup .minor, .r20hint, .r36eff, .r37lateBox small, .r39tip');const used=new Set();
 for(const root of roots){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement?.closest('.r39term,button,select,option,a,script,style')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});const list=[];while(w.nextNode())list.push(w.currentNode);
  for(const node of list){for(const [term] of R39_TERMS){if(used.has(term))continue;const i=node.nodeValue.indexOf(term);if(i<0)continue;if(term==='单通'&&node.nodeValue.slice(Math.max(0,i-1),i)==='伪')continue;
   used.add(term);const after=node.splitText(i);after.nodeValue=after.nodeValue.slice(term.length);const sp=document.createElement('span');sp.className='r39term';sp.dataset.r39term=term;sp.textContent=term;after.before(sp);break}}}}
document.addEventListener('click',e=>{document.querySelector('.r39pop')?.remove();const t=e.target.closest('[data-r39term]');if(!t)return;const d=R39_TERMS.find(x=>x[0]===t.dataset.r39term);if(!d)return;
 const p=document.createElement('div');p.className='r39pop';p.innerHTML=`<b>${escapeHTML(d[0])}</b>：${escapeHTML(d[1])}`;document.body.appendChild(p);const r=t.getBoundingClientRect(),z=parseFloat(document.documentElement.style.zoom)||1;
 p.style.left=Math.max(4,Math.min(innerWidth/z-p.offsetWidth-4,r.left))+'px';p.style.top=(r.bottom+4)+'px';e.stopPropagation()},true);
{const oldR=renderReference;renderReference=(...a)=>{const r=oldR(...a);if(currentRef?.kind==='r13detail'&&currentRef.item==='settings'){const body=$('refBody');if(body&&!body.querySelector('.r39glossary'))body.insertAdjacentHTML('beforeend',`<details class="panelCard r39glossary"><summary><b>名词表</b></summary>${R39_TERMS.map(([t,d])=>`<p><b>${escapeHTML(t)}</b>：${escapeHTML(d)}</p>`).join('')}</details>`)}return r}}
{const oldU=update;update=(...a)=>{const r=oldU(...a);try{r39BreathTip();r39Teams();r39Glossary()}catch(err){console.error(err)}return r}}
// ===== R40：搜事件 / 饰品（全部卡包 + 通用问号事件；按选项、事件名、饰品名都能搜；打错一两个字也能找到；饰品配图，随机的写明随机） =====
const R40_EV=window.MD_EVENT_SEARCH||[];
const r40N=s=>String(s||'').normalize('NFKC').replace(/[\s。．.，,！!？?“”"「」『』…—\-：:、；;（）()【】\[\]·•・~～'’]/g,'');
const r40Text=e=>r40N([e.t,...e.p,...e.o.flatMap(o=>[o.m,o.c,o.od,o.d,...(o.g||[])])].join('|'));
const r40Sub=(q,t)=>{let i=0,hit=0;for(const ch of q){const j=t.indexOf(ch,i);if(j<0)continue;hit++;i=j+1}return hit/q.length};
function r40Find(q){q=r40N(q);if(q.length<2)return {list:[],fuzzy:false};const here=activePack?.()||'';
 let list=R40_EV.map(e=>{const t=r40Text(e);if(!t.includes(q))return null;let s=1;if(e.o.some(o=>(o.g||[]).some(g=>r40N(g)===q)))s+=3;if(r40N(e.t)===q)s+=2;if(here&&e.p.includes(here))s+=1;return {e,s}}).filter(Boolean);
 let fuzzy=false;if(!list.length&&q.length>=3){fuzzy=true;list=R40_EV.map(e=>{let best=0;for(const o of e.o)for(const f of [o.m,o.od,o.d,e.t,...(o.g||[])]){const t=r40N(f);if(t)best=Math.max(best,r40Sub(q,t))}return best>=0.75?{e,s:best}:null}).filter(Boolean)}
 list.sort((a,b)=>b.s-a.s);return {list:list.map(x=>x.e),fuzzy}}
function r40Gift(n,q){const r=r28Rate(n);return `<button type="button" class="r28gift${r?' r28-'+r:''}${q&&r40N(n)===q?' r40hit':''}" data-item="${escapeHTML(n)}" title="点开看效果">${giftImage(n)}<span><b>${escapeHTML(n)}</b><small>${escapeHTML(r21Meta(n)||'')}</small></span></button>`}
function r40Opt(o,q){const eff=o.od||o.d||'没有特别效果';const chk=o.s?.length&&!o.od?escapeHTML(o.s.join('+'))+'检定 → ':'';
 const fix=!o.r&&o.g?.length&&o.od&&!o.od.includes(o.g[0]);let gift='';if(o.g?.length){gift=`<span class="r40lab">${o.r?'固定给的：':'具体给：'}</span><span class="r28gifts">${o.g.map(n=>r40Gift(n,q)).join('')}</span>`}
 let rnd='';if(o.r)rnd=`<span class="r40rnd">🎲 ${o.d&&/随机/.test(o.d)&&/；|失败/.test(o.d)?'有随机：'+escapeHTML(o.d)+'（随机的那件不是固定的）':o.r!=='随机'?'随机：'+escapeHTML(o.r)+'，不是固定的某一件':'随机：不是固定的某一件，从符合条件的饰品里随机给 1 件'}</span>`;
 const hi=t=>q&&String(t).includes(q)?String(t).split(q).map(escapeHTML).join('<mark>'+escapeHTML(q)+'</mark>'):escapeHTML(t);
 const past=eff.match(/^第5区段 罗生蝶::蝶的被动“过去”的第([123])个效果/);
 if(past)return `<div class="r28opt butterfly"><b>${hi(o.m)}</b><span>→ 禁用第 5 区段罗生蝶::蝶被动「过去」的第 ${past[1]} 项</span><details><summary>查看效果原文</summary>${hi(eff)}</details></div>`;
 return `<div class="r28opt${o.x?' r28deadly':''}"><span class="r32m">「${hi(o.m)}」</span>${o.c?`<small class="r40cond">${escapeHTML(o.c)}</small>`:''}<span class="r28what">${chk}${hi(eff)}${o.x?' <em>⚠ 失败会失去全部体力</em>':''}${o.f?' <em>失败进入战斗</em>':''}</span>${rnd}${gift}</div>`}
r32Res=function(q){if(String(q||'').trim().length<2)return '';const {list,fuzzy}=r40Find(q);if(!list.length)return '<p class="minor">没找到，换几个字试试（选项、事件名、饰品名都能搜）。</p>';const nq=r40N(q),show=list.slice(0,8);
 return (fuzzy?'<p class="minor">没有一字不差的，下面是字差不多对得上的：</p>':'')+show.map(e=>`<div class="r32one r40one"><b class="r40t">${escapeHTML(e.t||'问号事件')}</b><small class="r40p">${e.p.length?'卡包：'+escapeHTML(e.p.join('、')):'资料没记录是哪个卡包（多数是通用问号事件）'}</small>${e.o.map(o=>r40Opt(o,nq)).join('')}</div>`).join('')+(list.length>8?`<p class="minor">共 ${list.length} 个，只显示前 8 个，多输入几个字缩小范围。</p>`:'')+'<p class="minor">事件文字：零协会汉化官方文本；具体给哪件：wiki 卡包页面。</p>'};
r32Box=function(){return `<div class="r32ev"><b>🔍 搜事件 / 饰品（全部卡包）</b><input type="search" class="r32q" placeholder="输入选项、事件名或饰品名的几个字，例如：洞察工作、喙形项链" aria-label="搜索问号事件和饰品"><div class="r32res"></div></div>`};
// ===== R42：第2层固定是地狱鸡（间章主题，wiki 只在第2层出现；作者路线第二层固定地狱鸡），候选只留它，不补别的包 =====
{const old=packCandidates;packCandidates=()=>{const list=old();return state.floor===2?['地狱鸡']:list}}
// ===== R43：每个新版本第一次打开都显示一次“已更新到 X · 这次更新了”（从 1.05 / 1.06 一键更新上来的，旧版更新代码不会记，所以在这里补）=====
{const oldC=r38Check;r38Check=async(...a)=>{const i=await oldC(...a);try{
 /* R61e：网上清单的说明只属于清单那个版本。本机比网上新（还没发布 / 镜像没刷新）时，不能把旧版说明当成“这次更新了”；之前误存的也撤掉 */
 if(i?.ok&&i.latest&&i.current&&r38Version(i.latest)!==r38Version(i.current)&&!i.hasUpdate){if(r38Now&&r38Version(r38Now.to)!==r38Version(i.latest)){r38Now=null;r38Bar()}return i}
 if(i?.ok&&i.current&&!i.hasUpdate&&!r38Seen(i.current)&&!r38Now&&(i.notes||[]).length){r38Now={to:r38Version(i.current),notes:i.notes};r38Remember(i.current);persist();r38Bar()}}catch(err){console.error(err)}return i}}
// ===== R44：第14、15层只排“低难度卡包”（作者：最后几层打熟悉的低难度卡包）；值得去的包放在11–13层，排不下的不放 =====
function r44Soft(){return SOLO()?.soft||window.MD_SOLO_SOFT||[]}
{const old=r12Plan;r12Plan=(...a)=>{const p=old(...a);if(!Array.isArray(p)||p.length<15)return p;if(SOLO()?.lateKeep)return p; /* R227 */const soft=r44Soft(),avoid=SOLO()?.avoid||[],head=p.slice(0,10),late=p.slice(10,15);
 const worth=late.filter(n=>!soft.includes(n)).slice(0,3),out=[...worth];
 for(const n of [...late.filter(n=>soft.includes(n)),...soft])if(out.length<5&&!out.includes(n)&&!head.includes(n)&&!avoid.includes(n))out.push(n);
 return [...head,...out,...p.slice(15)]}}
{const old=r37LateRank;r37LateRank=(...a)=>{const rows=old(...a);if((state.floor||0)<14)return rows;const soft=r44Soft();return rows.filter(r=>r.done||soft.includes(r.n))}}
// ===== R44b：按作者省流图修小指良、呼震的 11–15 层（老三队以前用“稳定通关”通用规则，会拿掉紫色编码）=====
// 小指良：紫色编码（单通夯级，11–12层）、身负重担者们（13层前）、3号线（别拖到13层以后），14–15 低难度卡包
// 呼震：紫色编码（担心翻车时拿）、仲春夜之梦2，然后低难度卡包；精灵童话作者提醒强制回合结束有风险，不排进路线
const R44B={pinkyVideo:{worth:['紫色编码','身负重担者们','3号线','拉·曼却领之主'],soft:['插翅虎','血腥味','仲春夜之梦2','永劫的枷锁','去·海·边·激·蟹','进入某座图书馆的某本藏书','精灵童话']},
 wedgeVideo:{worth:['紫色编码','仲春夜之梦2'],soft:['血腥味','永劫的枷锁','插翅虎','进入某座图书馆的某本藏书','去·海·边·激·蟹']}};
{const old=r12Plan;r12Plan=(...a)=>{const p=old(...a),c=R44B[state.team];if(!c||!Array.isArray(p)||p.length<15)return p;const head=p.slice(0,10);
 const out=c.worth.filter(n=>!head.includes(n)).slice(0,3);for(const n of c.soft)if(out.length<5&&!head.includes(n)&&!out.includes(n))out.push(n);return [...head,...out,...p.slice(15)]}}
{const old=r37LateRank;r37LateRank=(...a)=>{const rows=old(...a);if(state.team!=='wedgeVideo')return rows;const i=rows.findIndex(r=>r.n==='精灵童话'&&!r.done);if(i<0)return rows;const [r]=rows.splice(i,1);rows.push({...r,tier:8,why:'作者提醒：强制回合结束，主C不一定每回合开满防御，有风险'});return rows}}
// ===== R47：5–10 层也加“没刷到计划的包时，看这里”表——列出作者讲过的全部 5–10 层卡包（以前每层只取前 6 个包，后面的看不到）=====
function r47MidPool(){const t=SOLO(),m=new Map(),add=(a,k)=>(a||[]).forEach(n=>{if(n&&!m.has(n))m.set(n,k)});
 if(t){add(t.mid.must,'must');add(t.mid.optional,'opt');for(const o of Object.values(t.choiceMid||{}))for(const v of Object.values(o)){add(v.must,'branch');add(v.optional,'opt')}(t.routeRules||[]).forEach(r=>r.mid&&add([r.mid],'opt'));add(t.avoid,'avoid')}
 else for(let f=5;f<=10;f++)add(window.MD_OVERLAY_STORE?.[state.team]?.[f]?.packs,'opt');
 return m}
function r47MidRank(){const f=state.floor,plan=r12Plan(),done=r38Done();
 return [...r47MidPool()].filter(([n])=>floorAllowed(n)!==false).map(([n,k])=>{if(done.has(n)&&n!==plan[f-1])return {n,done:true,tier:99,why:'打过了'};
  const miss=packTargets(n).filter(x=>!got(x)),later=plan.indexOf(n,f),line=r39PackLine(n),why=line&&line!=='没有作者评价'?line:'';
  if(n===plan[f-1])return {n,tier:0,why:'作者路线'+(miss.length?' · 拿'+miss.slice(0,2).join('、'):'')};
  if(k==='avoid')return {n,tier:9,why:why||'作者：不推荐'};
  if(later>=0)return {n,tier:1,why:`路线里排在第 ${later+1} 层`+(why?' · '+why:'')};
  return {n,tier:k==='must'?2:k==='opt'?3:4,why:why||(miss.length?'拿'+miss.slice(0,2).join('、'):'')}}).sort((a,b)=>a.tier-b.tier)}
function r47MidBox(){const f=state.floor;if(!f||f<5||f>10)return '';const all=r47MidRank(),live=all.filter(r=>!r.done),done=all.filter(r=>r.done);if(live.length<2)return '';
 return `<div class="r37lateBox"><b>第 ${f} 层：没刷到计划的包时，看这里</b><small>游戏刷出的包里，选这张表里最靠上的那个</small>${live.slice(0,3).map((r,i)=>r37Row(r,i)).join('')}${live.length>3?`<details><summary>展开其余 ${live.length-3} 个包${done.length?`（前面已打过的 ${done.length} 个不再列出）`:''}</summary>${live.slice(3).map((r,i)=>r37Row(r,i+3)).join('')}</details>`:''}</div>`}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);const box=r47MidBox();if(box&&!document.querySelector('.r37lateBox')){const note=document.querySelector('#sheetBody .r14note');if(note)note.insertAdjacentHTML('afterend',box)}return r}}
// ===== R48：下方可选出现作者点名的饰品时，这个包排到这一层第一（用户选方案 A）；这类“看下方可选再去”的包不再顺延到下一层第一 =====
// 只收作者原话里点名的：2号线“下方可选有枷锁时再去”、时杀复刻“看到徽章可选无脑前往，没有就最后去”、20区“毛绒玩偶从下方可选拿”
const R48_OFFER=new Proxy({'2号线':['枷锁','下方可选有枷锁：作者建议这时去'],'时间杀人时间复刻':['紧急授予型搜查官徽章','下方可选有徽章：作者说直接去，不要犹豫'],'20区的奇迹复刻':['快乐的毛绒玩偶','下方可选有毛绒玩偶：作者建议从下方可选拿']},{get:(o,k)=>r161Now()==='gy'&&k!=='2号线'?undefined:o[k]}); /* R162：徽章、毛绒玩偶是锈町Rusty 的说法，光翼展开怪只说了枷锁 */
window.MD_R48_NOCARRY=['2号线','时间杀人时间复刻'];
if(!state.r48Offer||typeof state.r48Offer!=='object')state.r48Offer={};
const r48Key=()=>packKey();
const r48Has=n=>(state.r48Offer[r48Key()]||[]).includes(n);
const r48Gift=n=>{const o=R48_OFFER[n];if(!o)return '';const g=o[0];if(got(g))return '';return g};
{const wrap=f=>(...a)=>{const rows=f(...a);if(!state.floor)return rows;const top=rows.filter(r=>!r.done&&r48Has(r.n)).map(r=>({...r,tier:-1,why:R48_OFFER[r.n][1],r48:true}));return top.length?[...top,...rows.filter(r=>!top.some(t=>t.n===r.n))]:rows};r37LateRank=wrap(r37LateRank);r47MidRank=wrap(r47MidRank)}
{const old=packCandidates;packCandidates=()=>{const list=old();if(!state.floor)return list;const top=(state.r48Offer[r48Key()]||[]).filter(n=>floorAllowed(n)!==false&&!r38Done().has(n));return top.length?[...new Set([...top,...list])]:list}}
function r48Chips(){for(const b of document.querySelectorAll('.r37lateBox .r37late[data-pack]')){if(b.querySelector('.r48chip'))continue;const n=b.dataset.pack,g=r48Gift(n);if(!g)continue;const on=r48Has(n);if(on)b.classList.add('r48on');
 b.insertAdjacentHTML('beforeend',`<span class="r48chip${on?' on':''}" data-r48="${escapeHTML(n)}" role="button" title="游戏里这个包的下方可选有${escapeHTML(g)}就点一下">${on?'下方有'+escapeHTML(g)+' ✓':'下方有'+escapeHTML(g)+'？'}</span>`)}}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r48Chips()}catch(err){console.error(err)}return r}}
window.addEventListener('click',e=>{const c=e.target.closest('[data-r48]');if(!c)return; /* window 捕获：比卡片自己的点击先处理 */e.preventDefault();e.stopPropagation();const k=r48Key(),n=c.dataset.r48,a=state.r48Offer[k]=state.r48Offer[k]||[];const i=a.indexOf(n);if(i<0)a.push(n);else a.splice(i,1);if(!a.length)delete state.r48Offer[k];persist();update()},true);
// ===== R49：方案 1——“没刷到计划的包”表不再列当前计划的包；2号线 / 时杀这类“看下方可选再去”的包当计划时，卡片写“下方有X才去”，旁边那张标绿“下方没有X就走这个” =====
const R49_COND=new Proxy({'2号线':'枷锁','时间杀人时间复刻':'紧急授予型搜查官徽章'},{get:(o,k)=>r161Now()==='gy'&&k!=='2号线'?undefined:o[k]});
let r49In=false;
{const wrap=f=>(...a)=>{const rows=f(...a);if(r49In||!state.floor)return rows;r49In=true;let cur='';try{cur=packCandidates()[0]||''}finally{r49In=false}return cur?rows.filter(r=>r.n!==cur):rows};r37LateRank=wrap(r37LateRank);r47MidRank=wrap(r47MidRank)}
function r49Decorate(){const row=document.querySelector('#sheetBody .r14packrow')||document.querySelector('.r14packrow');if(!row)return;const cards=[...row.querySelectorAll('[data-pack]')];if(!cards.length)return;const cur=cards[0].dataset.pack;
 const box=document.querySelector('.r37lateBox');if(box){const t=box.querySelector(':scope>b');if(t)t.textContent=`没刷到「${cur}」时，按这个顺序选`}
 const g=R49_COND[cur];if(!g||got(g)||cards[0].querySelector('.r49cond')||(cur==='时间杀人时间复刻'&&state.floor>=10))return;
 if(r48Has(cur)){cards[0].insertAdjacentHTML('beforeend',`<small class="r49cond on">下方有${escapeHTML(g)}：这时去</small><span class="r48chip on" data-r48="${escapeHTML(cur)}">取消</span>`);return}
 cards[0].classList.add('r49if');cards[0].insertAdjacentHTML('beforeend',`<small class="r49cond">下方有${escapeHTML(g)}才去</small>`);
 const alt=cards[1];if(alt){alt.classList.add('r49go');const em=alt.querySelector('em');if(em)em.textContent=`下方没有${g}就走这个`}}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r49Decorate()}catch(err){console.error(err)}return r}}
// ===== R50：“本队选择”里没选的分支才去的包（比如没有8子弹时的琥珀色的黄昏），不会被当成空位的替补；卡片候选里也不出现 =====
window.MD_R50_EXCL=()=>{const t=SOLO();if(!t?.choiceMid)return [];const out=new Set();for(const [k,o] of Object.entries(t.choiceMid)){const v=r36Get(k);const cur=o[v];if(!cur)continue;const mine=new Set([...(cur.must||[]),...(cur.optional||[])]);for(const [ok,ov] of Object.entries(o))if(ok!==v)for(const n of [...(ov.must||[]),...(ov.optional||[])])if(!mine.has(n))out.add(n)}return [...out]};
{const old=packCandidates;packCandidates=()=>{const list=old();const ex=window.MD_R50_EXCL();return ex.length?list.filter((n,i)=>i===0||!ex.includes(n)):list}}
// ===== R53：11–15层手动选的卡包算已走，后面楼层不再推荐；没走的计划包顺延；危险包有楼层上限 =====
// 作者（全部视频截图）：紫色编码、3号线不建议13层及以后才打；身负重担者们最晚13层。第14、15层只排低难度卡包（R44）
const R53_CAP=new Proxy({'紫色编码':12,'3号线':12,'身负重担者们':13},{get:(o,k)=>{const c=SOLO()?.caps;return c?c[k]:o[k]}}); /* R161：楼层上限是作者意见，每位作者用自己的 */
function r53Choice(f){const b=state.team==='burnVideo',sf=state.floor;let k;state.floor=f;try{k=packKey()}finally{state.floor=sf}const n=state.packChoice[(b?'route-v2:':'')+k];return n&&r60Can(n,f)!==false?n:''}
{const old=r12Plan;r12Plan=(...a)=>{const p=old(...a);if(!Array.isArray(p)||p.length<15)return p;
 const fixed={};for(let f=11;f<=15;f++){const n=r53Choice(f);if(n)fixed[f]=n}
 const c=R44B[state.team],head=p.slice(0,10),soft=c?.soft||r44Soft(),avoid=SOLO()?.avoid||[];
 const used=new Set([...head,...Object.values(fixed),...(state.completedPacks[state.team]||[])]);
 const queue=[...p.slice(10,15).filter(Boolean)];for(const n of [...(c?[...c.worth,...c.soft]:[]),...soft])if(!queue.includes(n)&&!avoid.includes(n))queue.push(n);
 const out=[];
 for(let f=11;f<=15;f++){if(fixed[f]){out.push(fixed[f]);continue}
  const ok=n=>!used.has(n)&&r60Can(n,f)!==false&&!(R53_CAP[n]<f)&&(f<14||soft.includes(n));
  const cand=queue.filter(ok),capped=cand.filter(n=>R53_CAP[n]).sort((x,y)=>R53_CAP[x]-R53_CAP[y]);
  const n=capped[0]||cand[0]||'';out.push(n);if(n)used.add(n)}
 return [...head,...out,...p.slice(15)]}}
{const old=r37LateRank;r37LateRank=(...a)=>{const rows=old(...a),f=state.floor||0;const late=rows.filter(r=>!r.done&&R53_CAP[r.n]<f).map(r=>({...r,tier:98,why:'作者：不建议'+(R53_CAP[r.n]+1)+'层及以后才打'}));return late.length?[...rows.filter(r=>!late.some(x=>x.n===r.n)),...late]:rows}}
{const old=packCandidates;packCandidates=()=>{const list=old(),f=state.floor||0;return list.filter((n,i)=>!(R53_CAP[n]<f)||n===state.packChoice[(state.team==='burnVideo'?'route-v2:':'')+packKey()])}}
// ===== R53c：同一个罪人只能上场一个人格——支援人格按罪人去重，人数也按罪人算；1号位等主力占用的罪人不再当支援 =====
const R53_SINNERS=['Yi Sang','Faust','Don Quixote','Ryoshu','Meursault','Hong Lu','Heathcliff','Ishmael','Rodion','Sinclair','Outis','Gregor'];
const r53Plain=w=>String(w||'').normalize('NFD').replace(/[̀-ͯ]/g,'');
function r53Sinner(w){const p=r53Plain(w);return R53_SINNERS.find(n=>p.endsWith(n))||p}
function r53Main(){const L=(window.MD_TEAM_LINEUPS||{})[state.team];if(!L)return new Map();const V=L.variants?.[r21VarKey()]||Object.values(L.variants||{})[0];const m=new Map();for(const [k] of (V?.members||[])){const w=L.ids?.[k]?.wiki;if(w)m.set(r53Sinner(w),w)}if(state.team==='wedgeVideo')for(const [w] of wedgeFillIds(r21VarKey()))m.set(r53Sinner(w),w);return m}
function supportMembers(key){
 const main=r53Main(), selected=new Map();
 for(const [w] of window.MD_SUPPORT_IDS?.[key]||[]){
  const sn=r53Sinner(w);
  if(selected.has(sn))continue;
  if(main.has(sn)?main.get(sn)===w:state.r26Box.includes(w))selected.set(sn,w);
 }
 return [...selected.values()];
}
r26Count=key=>supportMembers(key).length;
{const old=r20Lineup;r20Lineup=()=>{const keep=state.r26Box;const main=r53Main(),seen=new Set(main.keys()),box=[];
 for(const w of keep){const sn=r53Sinner(w);if(seen.has(sn))continue;seen.add(sn);box.push(w)}
 state.r26Box=box;try{return old()}finally{state.r26Box=keep}}}
{const old=r26Card;r26Card=()=>{const h=old();return h?h.replace('<p class="minor">名单按 wiki','<p class="minor">同一个罪人只能上场一个人格：人数按罪人算，1号位的罪人不再算支援。名单按 wiki'):h}}
// ===== R53f：“⋯”里加“手机版 / 下载”：手机网页版链接、电脑版下载页；网页版可以添加到手机桌面 =====
const R53_WEB='https://jinglaozh.cn/',R53_DL='https://cnb.cool/MouranKK/Mirror-Dungeon-Overlay/-/releases';
let r53Install=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();r53Install=e});
function r53DlCard(){const web=!window.MD_WINDOW;return `<div class="panelCard r53dl"><b>手机版 / 下载</b><p><a href="${R53_WEB}" target="_blank" rel="noopener">手机 / 网页版 ↗</a>　<a href="${R53_DL}" target="_blank" rel="noopener">下载电脑版 ↗</a></p>${web?'<p><button type="button" data-r53-install="1">添加到手机桌面</button> <small class="minor">像 App 一样从桌面打开</small></p>':''}</div>`}
{const old=renderReference;renderReference=(...a)=>{const r=old(...a);if(currentRef?.kind==='r13detail'&&currentRef.item==='settings'){const b=$('refBody');if(b&&!b.querySelector('.r53dl')){const c=b.querySelector('.panelCard');if(c)c.insertAdjacentHTML('afterend',r53DlCard());else b.insertAdjacentHTML('afterbegin',r53DlCard())}}return r}}
document.addEventListener('click',async e=>{if(!e.target.closest('[data-r53-install]'))return;if(r53Install){r53Install.prompt();try{await r53Install.userChoice}catch{}r53Install=null;return}
 alert(/iPhone|iPad|iPod/i.test(navigator.userAgent)?'iPhone / iPad：用 Safari 打开本页 → 点底部“分享”按钮 → “添加到主屏幕”。':'安卓：点浏览器右上角或底部的菜单 → “添加到主屏幕 / 添加到桌面”（不同浏览器叫法不一样）。微信里打不开这个功能，请先用浏览器打开。')});
// ===== R54h：普通版 / 复刻版（如 20区的奇迹 / 20区的奇迹复刻）互斥：走过一个，另一个也当走过 =====
function r54Pair(n){n=String(n||'');if(n.endsWith('复刻')){const b=n.slice(0,-2);return PACKAGE_INFO[b]?b:''}return PACKAGE_INFO[n+'复刻']?n+'复刻':''}
{const old=r38Done;r38Done=()=>{const s=old();for(const n of [...s]){const p=r54Pair(n);if(p)s.add(p)}const cur=r12Plan()[state.floor-1];if(cur&&!state.completedPacks[state.team]?.includes(cur))s.delete(cur);return s}}
// R54i：给路线检查用的“场景”接口：在某几层手选卡包后，看路线和某层候选；罪人去重计数
if(window.MD_ROUTE_CHECK){const R=window.MD_ROUTE_CHECK;window.MD_ROUTE_CHECK=Object.freeze({...R,
 scenario:(team,picks,at,pred=[])=>{const keep={team:state.team,pred:state.r12Prediction,choice:state.packChoice,floor:state.floor,done:state.completedPacks[team]};try{state.team=team;state.r12Prediction=[...pred];state.packChoice={};state.completedPacks[team]=[];for(const [f,n] of Object.entries(picks)){state.floor=+f;state.packChoice[(team==='burnVideo'?'route-v2:':'')+packKey()]=n}state.floor=at;return {plan:r12Plan(),cand:packCandidates().slice(0,3)}}finally{state.team=keep.team;state.r12Prediction=keep.pred;state.packChoice=keep.choice;state.floor=keep.floor;state.completedPacks[team]=keep.done}},
 sinners:(team,box,key)=>{const keep={team:state.team,had:Object.prototype.hasOwnProperty.call(state.r26BoxBy,team),box:state.r26BoxBy[team]};try{state.team=team;state.r26Box=[...box];return r26Count(key)}finally{if(keep.had)state.r26BoxBy[team]=keep.box;else delete state.r26BoxBy[team];state.team=keep.team}}})}
// ===== R54j：顺位专属饰品（零协会原文 +0 / + / ++ 各自的顺位）。单通只有 1 号位：永远轮不到 1 号位的不进“本队推荐”，要强化才轮到的写明 =====
const R54_POS=window.MD_GIFT_POS||{};
function r54Single(){if(r129())return r129().onField()===1;return isPinky()||!!(SOLO()&&!SOLO().kind)}
function r54Pos(n){const v=R54_POS[canonical(n)]||R54_POS[n];if(!v)return null;const lv=v.findIndex(x=>(x||[]).includes(1));return {v,lv}}
function r54PosNote(n){const p=r54Pos(n);if(!p||!r54Single())return '';if(p.lv<0)return `单通吃不到（第${p.v[2].join('、')}顺位专属）`;return p.lv>0?`强化到${'+'.repeat(p.lv)}后1号位才生效`:''}
// 烧震：撕裂的弹带 / 亡命之徒的条件（作者原话，mirror\烧震.txt：4+2 拇指辛凑8枪才满额触发亡命之徒；3+3 带菲辛只能吃5档，琥珀色的黄昏实际没什么必要）
function r54AmmoNote(n){if(state.team!=='burnVideo'||!/^(撕裂的弹带|亡命之徒)$/.test(n))return '';return state.burnLineup==='thumb'?'4+2凑满8枪：可去琥珀色的黄昏合亡命之徒':state.burnLineup==='dawn'?'3+3只能吃5档亡命之徒，作者说没什么必要':'按实际弹药人数：8名才满额触发亡命之徒'}
{const old=r22Tile;r22Tile=(n,o={})=>{const t=r54AmmoNote(n);return t?old(n,{...o,note:[t,o.note].filter(Boolean).join(' · ')}):old(n,o)}}
{const old=r22Tile;r22Tile=(n,o={})=>{const t=r54PosNote(n);return t?old(n,{...o,note:[t,o.note].filter(Boolean).join(' · ')}):old(n,o)}}
{const old=renderReference;renderReference=(...a)=>{const r=old(...a);const b=$('refBody'),name=$('refTitle')?.textContent?.trim();const p=name&&r54Pos(name);if(b&&p&&!b.querySelector('.r54pos')){const L=['+0','+','++'].map((s,i)=>`${s} 第${p.v[i].join('、')}`).join(' · ');const tail=r54Single()?(p.lv<0?' → 单通 1 号位吃不到':p.lv>0?` → 单通要强化到${'+'.repeat(p.lv)}`:' → 单通 1 号位能吃到'):'';b.querySelector('.refText')?.insertAdjacentHTML('afterend',`<p class="r54pos">顺位专属：${escapeHTML(L)}${tail}<small class="minor">（零协会原文）</small></p>`)}return r}}
// ===== R54a：支援头像点一下取消 =====
function r54Toast(msg,x,y){document.querySelectorAll('.r54toast').forEach(n=>n.remove());const t=document.createElement('div');t.className='r54toast';t.textContent=msg;document.body.appendChild(t);
 const z=parseFloat(document.documentElement.style.zoom)||1;t.style.left=Math.max(4,Math.min(innerWidth/z-t.offsetWidth-4,(x/z)-t.offsetWidth/2))+'px';t.style.top=Math.max(4,(y/z)-t.offsetHeight-10)+'px';setTimeout(()=>t.remove(),2000)}
// ===== R54f：卡包页三行卡——拿什么 / 怎么选 / ⚠ 红线；其余收进“展开详细说明”。
// 文字全部来自已核对过的作者说明（逐句分到三行，不改写），会死的事件选项来自卡包事件资料 =====
const R54_WARN=/注意|小心|会死|阵亡|失去全部|反伤|速战|风险|翻车|叠饥饿|检定失败|扛得住|别贪/;
const R54_PICK=/事件|选第|选「|检定|刷新|定向刷|商店|下方可选/;
function r54Split(t){return String(t||'').split(/(?<=[。；])/).map(s=>s.trim()).filter(Boolean)}
function r54Card(){const f=state.floor,p=activePack();if(!f||!p)return '';const pg=packGuide()||{},d=source();
 const goal=r57Clean(pg.goal||d?.goal||'');const take=[],pick=[],warn=[];
 for(const s of r54Split(goal)){if(R54_WARN.test(s))warn.push(s);else if(R54_PICK.test(s))pick.push(s);else take.push(s)}
 /* R54b：作者写的风险（单通队 packs[].risk）原样放进红线；老三队的 warning 里混着资料说明套话（限定池、普通商店…），只滤掉这些 */
 if(pg.warning&&!goal.includes(pg.warning)&&(SOLO()||!R54_JUNK.test(pg.warning)))warn.push(pg.warning);
 const ev=r28EvOf(p)||[];for(let i=0;i<warn.length;i++)warn[i]=warn[i].replace(/^⚠\s*/,'');if(!/阵亡|死亡|失去全部|失去100%|会死/.test(warn.join('')))for(const e of ev){const o=(e.opts||[]).find(o=>o.deadly);if(o){warn.push(`${e.title?'「'+e.title+'」':'事件'}${o.zh?'选「'+o.zh+'」':'选项'+o.n}检定失败会失去全部体力`);break}}
 /* R54e：迷你窗口下卡包说明卡只留精简要点/选法/⚠红线，不再铺重复的带图饰品胶囊 */
 const det=[];const short=(arr,max,trim)=>{if(!arr.length)return '';const all=arr.join('');if(all.length<=max)return all;if(arr[0].length<=max){det.push(arr.slice(1).join(''));return arr[0]}if(trim){det.push(all);return arr[0].slice(0,max-4)+'…'}det.push(all);return ''};
 if(d?.avoid&&/阵亡|100%体力|死亡/.test(d.avoid)&&!warn.join('').includes(d.avoid))warn.unshift(d.avoid.replace(/^⚠\s*/,'')); /* 原来 r23PinkyMap 放在说明句下面的楼层提示，三行卡替换说明句后挪到这里 */
 const tk=short(take,52,true),pk=short(pick,48),wn=short(warn,60);if((isPinky()||SOLO())&&d?.map&&!goal.includes(d.map))det.push(d.map);
 return `<div class="r54card">`
  +(tk?`<p class="r54l"><b>要点</b><span class="r54t">${escapeHTML(tk)}</span></p>`:(!pk&&!wn?'<p class="r54l"><b>要点</b><span class="minor">按实际候选选</span></p>':''))
  +(pk?`<p class="r54l"><b>选</b><span>${escapeHTML(pk)}</span></p>`:'')
  +(wn?`<p class="r54l r54w"><b>⚠</b><span>${escapeHTML(wn)}</span></p>`:'')
  +(det.filter(Boolean).length?`<details class="r54det"${state.r54DetOpen?' open':''}><summary>展开详细说明</summary>${det.filter(Boolean).map(x=>`<p>${escapeHTML(x)}</p>`).join('')}</details>`:'')+`</div>`}
const R54_JUNK=/限定池|专属池|件专属|件限定|件属于|官方译名|普通商店|随机事件|固定掉落|保底|核实|不同于极限|固定4节点|不属于11–15极限|极限自动奖励|暂不承诺|现有列表|不能直接写|并非每件|购买列表/;
/* R54d（用户 2026-12-05）：卡包页一屏看完——三行卡 → 收起的替补表（标题预告前 3 个替补，不加卡包小图、不重复标题）→ 手动选别的包 */
function r54Restructure(){const pg=document.querySelector('#sheetBody .r14page');if(!pg)return;
 const box=pg.querySelector('div.r37lateBox');if(!box)return;const names=[...box.querySelectorAll('.r37late:not(.r37done) b')].slice(0,3).map(x=>x.textContent);const cur=activePack();
 const d=document.createElement('details');d.className='r37lateBox r54alt';if(state.r54AltOpen)d.open=true;d.innerHTML=`<summary>没刷到「${escapeHTML(cur)}」？替补：${escapeHTML(names[0]||'')}${names.length>1?' …':''}</summary>`;
 [...box.childNodes].forEach(c=>{if(c.nodeType===1&&(c.tagName==='B'||c.tagName==='SMALL'))return;d.appendChild(c)});box.replaceWith(d)}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);if(state.floor){const n=document.querySelector('#sheetBody .r14page .r14note');const h=r54Card();if(n&&h)n.outerHTML=h;try{r54Restructure()}catch(err){console.error(err)}}return r}}
document.addEventListener('toggle',e=>{const d=e.target;if(d?.matches?.('.r54alt')){state.r54AltOpen=d.open;persist()}if(d?.matches?.('.r54det')){state.r54DetOpen=d.open;persist()}},true);
function r54SearchIndex(){
 const nicknames=new Map();
 for(const team of Object.values(window.MD_TEAM_LINEUPS||{})){
  for(const id of Object.values(team.ids||{})){
   if(!id.wiki||!id.nick)continue;
   if(!nicknames.has(id.wiki))nicknames.set(id.wiki,new Set());
   nicknames.get(id.wiki).add(id.nick);
  }
 }
 const catalog=window.MD_SEARCH_CATALOG;
 const identities=(catalog?.identities||[]).map(([id,name,wiki])=>({id,name,wiki,aliases:[...nicknames.get(wiki)||[]]}));
 // 保留资料库与队伍配置中名称略有出入的人格别名。
 for(const team of Object.values(window.MD_TEAM_LINEUPS||{})){
  for(const id of Object.values(team.ids||{})){
   if(id.wiki && !identities.some(row=>row.wiki===id.wiki)){
    identities.push({name:id.cn,wiki:id.wiki,aliases:[...nicknames.get(id.wiki)||[]]});
   }
  }
 }
 const packs=(catalog?.packs||[]).map(([name,en,floors])=>({name,en,floors}));
 const gifts=Object.entries(window.MD_KB_GIFTS||{}).map(([en,data])=>({name:data.cn||en,en}));
 return {identities,packs,gifts};
}
let r54Catalog;
const r54Norm=s=>r40N(s).toLowerCase();
function r54Matches(rows,q){
 return rows.map(row=>{
  const keys=[row.name,row.id,row.wiki,row.en,...row.aliases||[]].map(r54Norm);
  const rank=keys.includes(q)?0:keys.some(key=>key.startsWith(q))?1:keys.some(key=>key.includes(q))?2:3;
  return {row,rank};
 }).filter(hit=>hit.rank<3).sort((a,b)=>a.rank-b.rank).map(hit=>hit.row);
}
function r54SearchResults(raw){
 const query=r54Norm(raw);
 if(query.length<2)return '';
 const {identities,packs,gifts}=r54Catalog??=r54SearchIndex();
 const group=(title,rows,render)=>{
  const found=r54Matches(rows,query);
  return found.length?'<section><b>'+title+'</b><div class="r54result-list">'+found.slice(0,5).map(render).join('')+'</div>'+(found.length>5?'<small class="minor">显示前 5 项，可补充关键词缩小范围</small>':'')+'</section>':'';
 };
 const row=(kind,key,name,sub,src)=>'<button type="button" class="r54result" data-search-kind="'+kind+'" data-search-key="'+escapeHTML(key)+'">'+(src?'<img src="'+escapeHTML(src)+'" alt="" loading="lazy">':'')+'<span><b>'+escapeHTML(name)+'</b><small>'+escapeHTML(sub||'')+'</small></span></button>';
 const direct=group('饰品',gifts,g=>row('gift',g.name,g.name,g.en,icon(g.name)))+
  group('卡包',packs,p=>row('searchPack',p.name,p.name,p.floors,packIcon(p.name)))+
  group('人格',identities,id=>row('searchIdentity',id.wiki,id.name,(id.aliases||[]).filter(a=>a&&/[^\x00-\x7f]/.test(a)).join(' · '),window.MD_IDENTITY_IMG?.[id.wiki])); // R77j：小字只留中文简称（原来带 manual-noir-ryoshu 这类英文编号）
 const events=r40Find(raw);
 return direct+(events.list.length&&(!events.fuzzy||!direct)?'<section><b>事件</b>'+r32Res(raw)+'</section>':'')||
  '<p class="minor">没有找到匹配的名称或事件选项。</p>';
}
function r54SearchDetail(kind,key){
 if(kind==='searchIdentity'){
  const id=r54Catalog.identities.find(row=>row.wiki===key);
  const img=window.MD_IDENTITY_IMG?.[key],v=r92Sup(key);
  const passive=v?'<h3>后台被动 · '+escapeHTML(v[0])+'</h3>'+[...new Set([v[3],v[2],v[1]].filter(Boolean))].map(x=>'<p>'+escapeHTML(String(x))+'</p>').join(''):'';
  return '<div class="panelCard identity-atlas"><header>'+(img?'<img src="'+escapeHTML(img)+'" alt="">':'')+
   '<div><b>'+escapeHTML(id.name)+'</b><p>'+escapeHTML(id.wiki)+'</p>'+(id.id?'<p>人格编号 '+escapeHTML(id.id)+'</p>':'')+
   '</div></header>'+passive+(/Moonlit Farewell/.test(id.wiki)?'<p class="minor">这只是外观，没有自己的技能。</p></div>':'<p class="minor">攻击及防御技能资料暂未收录。</p></div>');
 }
 r54Catalog??=r54SearchIndex();
 const V=window.MD_BOSS_VIEW,nk=V?V.nk:(s=>s);
 const pack=r54Catalog.packs.find(row=>row.name===key)||r54Catalog.packs.find(row=>nk(row.name)===nk(key))||{name:key,en:'',floors:''};
 const pf=Object.entries(window.MD_PACK_FLOORS||{}).find(([n])=>nk(n)===nk(key))?.[1]||[];
 const src=packIcon(pack.name)||packIcon(key), names=[...new Set([...(window.MD_KB_PACK_GIFTS?.[pack.name]||window.MD_KB_PACK_GIFTS?.[key]||[]),...(PACKAGE_INFO[pack.name]?.gifts||[])])];
 // R93：卡包详情加 Boss（点开 Boss 页）和这个卡包的问号事件（零协会文本）
 const bosses=V?V.packBosses(key):[],ev=V?V.packEvents(key):{list:[],noEv:false};
 const evHTML=ev.list.map(e=>`<div class="r32one r40one"><b class="r40t">${escapeHTML(e.t||'问号事件')}</b>${e.o.map(o=>r40Opt(o,'')).join('')}</div>`).join('');
 return '<div class="r243pack"><header class="r243hero">'+(src?'<img class="r243cover" src="'+escapeHTML(src)+'" alt="">':'')+
  '<div class="r243info">'+(pack.name==='无法去爱'?'':'<h3 class="r243title">'+escapeHTML(gamePackName(pack.name))+'</h3>')+(pack.en&&pack.name!=='无法去爱'?'<p class="r243en">'+escapeHTML(pack.en)+'</p>':'')+(pf.length===2?'<span class="r243fl">出现楼层：'+(pf[0]===pf[1]?'第 '+pf[0]+' 层':'第 '+pf[0]+'–'+pf[1]+' 层')+'</span>':pack.floors?'<span class="r243fl">困难 / 极限楼层 · '+escapeHTML(pack.floors)+'</span>':'')+
  '<div class="r243boss"><div class="r243secHead"><b>Boss</b>'+(bosses.length?'<small class="minor">点一下看抗性、被动和技能</small>':'<span class="minor">资料还没有收录</span>')+'</div>'+(bosses.length?V.packRow(key,99):'')+(window.MD_PACK_COPY?.[pack.name]?.combat?'<p class="minor">'+escapeHTML(window.MD_PACK_COPY[pack.name].combat)+'包名暂译。</p>':'')+'</div></div></header>'+
  '<div class="r243sec"><div class="r243secHead"><b>已收录饰品</b>'+(names.length?'<small class="minor">'+names.length+' 件</small>':'<span class="minor">资料库暂无该包的饰品记录</span>')+'</div>'+(names.length?'<div class="r28gifts">'+names.map(n=>r40Gift(n)).join('')+'</div>':'')+'</div>'+
  '<div class="r243sec"><div class="r243secHead"><b>问号事件</b>'+(ev.list.length?'<small class="minor">'+ev.list.length+' 个</small>':'<span class="minor">'+(ev.noEv?'无专属问号事件，走通用事件池（🔍“事件”页签可查）':'该卡包的事件资料还没有收录')+'</span>')+'</div>'+evHTML+'</div></div>';
}
// ===== R54g：换层条上加“🔍”，随时搜事件 / 饰品，不用翻到页面底部 =====
(()=>{const nav=$('r23floors');if(!nav||$('r54sbtn'))return;$('r23floor').insertAdjacentHTML('afterend','<button type="button" id="r54sbtn" title="搜饰品、卡包、人格或事件" aria-label="搜饰品、卡包、人格或事件">🔍</button>');
 nav.insertAdjacentHTML('afterend','<div id="r54search" hidden><button type="button" class="r54sclose" aria-label="关闭">×</button>'+'<div class="r32ev"><b>搜索</b><input type="search" class="r32q" placeholder="饰品、卡包、人格或事件" aria-label="搜索饰品、卡包、人格或事件"><div class="r32res" aria-live="polite"></div></div></div>');
 $('r54sbtn').onclick=()=>{const s=$('r54search');s.hidden=!s.hidden;if(!s.hidden)setTimeout(()=>s.querySelector('.r32q')?.focus(),30)};
 document.addEventListener('click',e=>{if(e.target.closest('.r54sclose'))$('r54search').hidden=true;
 const hit=e.target.closest('#r54search [data-search-kind], #r54search [data-item]');
 if(!hit)return;
 const key=hit.dataset.searchKey||hit.dataset.item;
 let kind=hit.dataset.searchKind||'gift';
 const name=kind==='searchIdentity'?r54Catalog.identities.find(row=>row.wiki===key)?.name:key;
 if(kind==='searchIdentity'&&window.MD_ATLAS_VIEW?.byWiki(key))kind='identityAtlas';
 $('r54search').hidden=true;
 reference(name||key,kind,key);
 $('closeRef').focus({preventScroll:true})});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('r54search').hidden)$('r54search').hidden=true})})();
// ===== R54d：技能配比胶囊——文字里的 105 / 015 等显示成「一×1 二×0 三×5」=====
function r54Cap(c){return `<span class="r54cap" title="${c}：一技能${c[0]}个、二技能${c[1]}个、三技能${c[2]}个"><b>${c}</b><i>一×${c[0]}</i><i>二×${c[1]}</i><i>三×${c[2]}</i></span>`}
function r54Caps(html){return String(html).replace(/(^|[^\d.%])([0-6])([0-6])([0-6])(?![\d%])/g,(m,a,x,y,z)=>(+x+ +y+ +z===6?a+r54Cap(x+y+z):m))}
/* 用户 2026-12-05 选 3B：每种情况一行，只写数字（加粗），顶上一句说明 */
{const old=r29Skills;r29Skills=()=>{const L=window.MD_TEAM_LINEUPS?.[state.team];if(!L?.skills?.length)return old();
 const code=s=>escapeHTML(s).replace(/(^|[^\d.%])([0-6]{3})(?![\d%])/g,(m,a,c)=>[...c].reduce((x,d)=>x+ +d,0)===6?`${a}<b class="r54code">${c}</b>`:m);
 const item=s=>{const i=s.indexOf('：');const has=/(^|[^\d.%])[0-6]{3}(?![\d%])/.test(s);const t=i>0&&has?code(s.slice(0,i))+' → '+code(s.slice(i+1)):code(s);return `<li${has?'':' class="minor"'}>${t}</li>`};
 return `<p class="minor">三位数 = 一、二、三技能各放几个（例：105 = 一技能1个、二技能0个、三技能5个）</p>`+L.skills.map(([w,t])=>`<b class="r54skw">${escapeHTML(w)}</b><ul class="r54sk">${String(t).split(/[；。]/).map(x=>x.trim()).filter(Boolean).map(item).join('')}</ul>`).join('')}}
// ===== R54e：事件检定的罪孽属性显示成七色小标（只标属性，不评强弱）=====
const R54_SIN={'暴怒':'wrath','色欲':'lust','怠惰':'sloth','暴食':'glut','忧郁':'gloom','傲慢':'pride','嫉妒':'envy'};
function r54Sins(list){return list.map(s=>R54_SIN[s]?`<span class="r54sin r54-${R54_SIN[s]}">${s}</span>`:escapeHTML(s)).join('')}
{const old=r28EvHTML;r28EvHTML=p=>old(p).replace(/<span class="r28what">((?:(?:暴怒|色欲|怠惰|暴食|忧郁|傲慢|嫉妒)\+?)+)检定 → /g,(m,s)=>`<span class="r28what">${r54Sins(s.split('+').filter(Boolean))}检定 → `)}
{const old=r40Opt;r40Opt=(o,q)=>old(o,q).replace(/<span class="r28what">((?:(?:暴怒|色欲|怠惰|暴食|忧郁|傲慢|嫉妒)\+?)+)检定 → /,(m,s)=>`<span class="r28what">${r54Sins(s.split('+').filter(Boolean))}检定 → `)}
// ===== R54c：商店方案 B——一页从上往下：本层卡包专属 → 本队推荐 → 换技能（收起）→ 通用实用 → 更多饰品与体系筛选（收起）=====
const R54_USEFUL=['归途','采血包','便携式急救包','信念','金瓮','预约优惠券'];
{const old=r13Shop;r13Shop=()=>{const p=activePack(),teamKw=r29TeamKw(),pk=TEAM_PICKS[state.team]||{S:[],A:[]};
 if(state.r29Cat[state.team]==='换技能'||state.r29Cat[state.team]==='通用思路')delete state.r29Cat[state.team];
 const cat=r29Cat(),full=old();
 const own=r29PackOnly(p),ownTop=own.filter(n=>r28Rate(n)),ownRest=own.filter(n=>!r28Rate(n));
 const packSec=own.length?`<section class="r29sec"><b>本层卡包专属 <small>${escapeHTML(p)}：只有这一层的商店会刷</small></b>${ownTop.length?r29Tiles(ownTop.map(n=>[n,'本层商店'])):'<p class="minor">本包没有本队推荐的饰品。</p>'}${ownRest.length?`<details><summary><small>其他本包饰品（${ownRest.length}）</small></summary>${r29Tiles(ownRest.map(n=>[n,'本层商店']))}</details>`:''}</section>`:'';
 const seen=new Set(),rec=[];const add=(n,why,o)=>{const c=canonical(n);if(seen.has(c)||r29Buy(n,p)!=='any')return;if(o>=0&&r54Single()&&r54Pos(n)?.lv<0)return;/* R54j：单通吃不到的顺位专属不进本队推荐 */seen.add(c);rec.push([n,why,o])};
 for(const n of [...pk.S,...pk.A])add(n,r161Name()+' 本队推荐',-1);
 for(const k of teamKw)for(const x of ((window.MD_SHOP_JP||{})[k]||[]))if(x[1]==='最优先'||x[1]==='优先')add(x[0],x[1]+(x[2]?' · 建议强化到'+x[2]:''),x[1]==='最优先'?0:1);
 rec.sort((a,b)=>((got(a[0])?1:0)-(got(b[0])?1:0))||(a[2]-b[2]));
 const L=window.MD_TEAM_LINEUPS?.[state.team],codes=[...new Set((L?.skills||[]).flatMap(([,t])=>(String(t).match(/(?<![\d.%])[0-6]{3}(?![\d%])/g)||[]).filter(c=>[...c].reduce((s,d)=>s+ +d,0)===6)))].slice(0,3);
 const skill=L?.skills?.length?`<details class="r29sec r54skill"${state.r54SkillOpen?' open':''}><summary><b>换技能</b> ${codes.map(c=>`<b class="r54code">${c}</b>`).join(' / ')}</summary>${r29Skills()}</details>`:'';
 const useful=R54_USEFUL.map(n=>(window.MD_USEFUL_GIFTS||[]).find(x=>x[0]===n)).filter(x=>x&&r29Buy(x[0],p)==='any'&&!seen.has(canonical(x[0]))&&(!x[3]||x[3].includes(state.team))).map(([n,c,why])=>[n,c+'：'+why]);
 let more=full.replace(/^<div class="r13shophead">[\s\S]*?<\/div>/,'');if(packSec)more=more.replace(packSec,'');more=more.replace(/<button type="button" data-r29-cat="换技能"[^>]*>换技能<\/button>/,'');
 const off=!teamKw.includes(cat)?`<p class="r54off">「${escapeHTML(cat)}」不是本队体系，按实际技能和阵容取舍。</p>`:'';
 more=more.replace(/(<div class="r21chips r29chips">[\s\S]*?<\/div>)/,'$1'+off);
 return `<div class="r13shophead"><b>商店 · 第 ${state.floor} 层</b></div>`+packSec
  +`<section class="r29sec"><b>本队推荐 <small>${escapeHTML(teamKw.join(' / '))} · 任何商店都可能刷到</small></b>${rec.length?(()=>{const top=rec.slice(0,6),rest=rec.slice(6);return r29Tiles(top)+(rest.length?`<details><summary><small>再看更多（${rest.length}）</small></summary>${r29Tiles(rest)}</details>`:'')})() /* 用户 2026-12-05：默认最多露 6 个 */:'<p class="minor">这队没有单独推荐的商店饰品，见下面“更多饰品”。</p>'}</section>`
  +skill
  +(useful.length?`<details class="r29sec r54useful"${state.r54UsefulOpen?' open':''}><summary><b>通用实用</b> <small>${escapeHTML(useful.map(x=>x[0]).join(' / '))}</small></summary>${r29Tiles(useful)}</details>`:'')
  +`<details class="r29sec r54more"${state.r54MoreOpen?' open':''}><summary><b>更多饰品与体系筛选</b></summary>${more}</details>`}}
document.addEventListener('toggle',e=>{const d=e.target;if(d?.matches?.('.r54more')){state.r54MoreOpen=d.open;persist()}if(d?.matches?.('.r54skill')){state.r54SkillOpen=d.open;persist()}if(d?.matches?.('.r54useful')){state.r54UsefulOpen=d.open;persist()}},true);
// ===== R55b：商店只留作者推荐（用户 2026-12-05 选 A）：本层卡包专属（作者评过的）→ 本队推荐（作者本队 S/A ＋ 作者通用分档里本队体系的，
// 每件标档位）→ 换技能 → 其他体系（作者分档）。去掉日服榜、贴吧通用实用、未评价的本包饰品 =====
const R55_AG=new Proxy(window.MD_AUTHOR_GIFTS||{},{get:(o,k)=>r161Now()==='gy'?(window.MD_AUTHOR_GIFTS_BY?.[state.team]||window.MD_AUTHOR_GIFTS_GY)?.[k]:o[k]}); /* R161：每位作者用自己的饰品清单 */
function r55Ok(n,p){const g=r29G(n);if(!g)return false;return r29Buy(n,p)==='any'||!!g.recipe}
function r55Tier(k,p,seen){const A=R55_AG[k];if(!A)return [];const out=[];A.tiers.forEach(([t,l],i)=>l.forEach(n=>{const c=canonical(n);if(seen&&seen.has(c))return;if(!r55Ok(n,p))return;if(r54Single()&&r54Pos(n)?.lv<0)return;seen?.add(c);out.push([n,`${t}${r29G(n)?.recipe?'（合成）':''}`,i])}));return out}
function r58SkillSummary(L){const rows=(L?.skills||[]).map(([w,t])=>{
 const raw=String(w||'').replace(/（[^）]*）/g,'').replace(/\([^)]*\)/g,'').trim();
 const parts=raw.split(/\s*\/\s*/).filter(Boolean);
 const name=parts.length>1?parts[0]+parts.slice(1).map(x=>'·'+x.replace(/^(楔子|黑派|中指|黎明|拇指|环指)/,'')).join(''):raw;
 const cs=[...new Set((String(t).match(/(?<![\d.%])[0-6]{3}(?![\d%])/g)||[]).filter(c=>[...c].reduce((s,d)=>s+ +d,0)===6))];
 return cs.length?{name,cs}:null}).filter(Boolean);
 if(!rows.length)return '<span class="minor">展开查看</span>';
 if((L?.skills||[]).length===1)return `${escapeHTML(rows[0].name)} ${rows[0].cs.slice(0,2).map(c=>`<b class="r54code">${c}</b>`).join(' / ')}`;
 return rows.slice(0,3).map(r=>`${escapeHTML(r.name)}<b class="r54code">${r.cs[0]}</b>`).join(' / ')}
r13Shop=()=>{const p=activePack(),teamKw=r29TeamKw(),pk=TEAM_PICKS[state.team]||{S:[],A:[]};
 const kws=Object.keys(R55_AG);let cat=state.r29Cat[state.team];if(!kws.includes(cat)||teamKw.includes(cat))cat='';
 const skip243=new Set((SOLO()?.skip||[]).map(x=>canonical(x[0])));
 const said243=new Set([...packTargets(p),...r125Said(p),...r294Want(p)].map(canonical));
 const ownTop=r29PackOnly(p).filter(n=>r28Rate(n)||(said243.has(canonical(n))&&!skip243.has(canonical(n))));
 const packSec=ownTop.length?`<section class="r29sec"><b>本层卡包专属 <small>${escapeHTML(p)}：本包限定，离开本层后商店不再刷</small></b>${r29Tiles(ownTop.map(n=>[n,r164Tag(n)]))}</section>`:'';
 const seen=new Set(ownTop.map(canonical)),rec=[];
 for(const n of [...pk.S,...pk.A]){const c=canonical(n);if(seen.has(c)||r29Buy(n,p)!=='any')continue;if(r54Single()&&r54Pos(n)?.lv<0)continue;seen.add(c);rec.push([n,r164Tag(n),-1])}
 for(const k of teamKw)rec.push(...r55Tier(k,p,seen));
 rec.sort((a,b)=>((got(a[0])?1:0)-(got(b[0])?1:0))||(a[2]-b[2]));
 // 几个体系共用的同一句只写一次，前面不带体系名
 const notes=[...new Set(teamKw.map(k=>R55_AG[k]?.note).filter(Boolean))].map(t=>{const ks=Object.keys(R55_AG).filter(k=>R55_AG[k]?.note===t);return `<p class="minor r55gn">${ks.length>1?'':escapeHTML(ks[0])+'：'}${escapeHTML(t)}</p>`}).join('');
 const L=window.MD_TEAM_LINEUPS?.[state.team];
 const skill=L?.skills?.length?`<details class="r29sec r54skill"${state.r54SkillOpen?' open':''}><summary><b>换技能</b> ${r58SkillSummary(L)}</summary>${r29Skills()}</details>`:'';
 const others=kws.filter(k=>!teamKw.includes(k));
 const otherBody=cat?(()=>{const l=r55Tier(cat,p);return `<p class="r54off">${/^合套装/.test(R55_AG[cat].tiers[0]?.[0]||"")?"凑七体系套装用，本家的做完再拿。":`「${escapeHTML(cat)}」不是本队体系，按实际技能和阵容取舍。`}</p>`+(l.length?r29Tiles(l):'<p class="minor">这个体系没有能在商店买到的推荐饰品。</p>')+(R55_AG[cat].note?`<p class="minor r55gn">${escapeHTML(R55_AG[cat].note)}</p>`:'')})():'';
 return `<div class="r13shophead"><b>商店 · 第 ${state.floor} 层</b></div>`+packSec
  +skill
  +`<section class="r29sec"><b>本队推荐 <small>${escapeHTML(teamKw.join(' / '))}</small></b>${rec.length?r181Shop(rec):'<p class="minor">这队没有单独推荐的商店饰品。</p>'}${notes}</section>`
  +(others.length?`<details class="r29sec r54more r228one"${state.r54MoreOpen?' open':''}><summary><b>其他体系</b></summary><div class="r21chips r29chips">${others.map(k=>`<button type="button" data-r29-cat="${escapeHTML(k)}" class="${k===cat?'on':''}">${escapeHTML(k)}</button>`).join('')}</div>${otherBody}</details>`:'')+'<p class="minor r57src">'+(r161Now()==='xd'?'分档':'清单')+'来自 B站UP主 '+r161Name()+'</p>'};
// ===== R55a：阵容页“后台被动”——作者每队的待命人格图（用户 2026-12-05 选 A：一个罪人一行、头像小图；
// 替换原来按 wiki 列一大串让玩家自己挑的“关键支援”）。点头像 = 选这个当待命（和原来同一份 r26Box，呼破 / 沉沦人数照旧算）=====
function wedgeHeathOptions(){
 if(state.team!=='wedgeOutis')return [];
 const ids=window.MD_SUPPORT_IDS?.poiseRupture||[];
 const current=window.MD_BACKUP_PASSIVES?.wedgeOutis?.find(([sn])=>sn==='希斯克利夫')?.[1]||[];
 const options=ids.filter(([w])=>r53Sinner(w)==='Heathcliff');
 return current.some(([id])=>options.some(([w])=>w===id))?[]:options;
}
function r55Backup(){const B=(window.MD_BACKUP_PASSIVES||{})[state.team];if(!B)return '';const IMG=window.MD_IDENTITY_IMG||{},t=SOLO(),main=r53Main();
 const need=(t?.support||[]).map(s=>{const have=r26Count(s.key),ok=have>=s.need;return `<p class="r26need ${ok?'ok':''}" title="${escapeHTML(s.why)}">${escapeHTML(R26_LABEL[s.key])}：<b>${supportCount(s)}</b></p>`}).join(''); /* R107：说明句移到悬停提示（用户要求精简） */
 const portrait=(w,cn)=>{
  const active=main.get(r53Sinner(w)), blocked=!!active;
  const on=!!w&&!blocked&&state.r26Box.includes(w), img=IMG[w];
  const hint=blocked?'<small class="r55-front">'+(active===w?'已出战':'同罪人已出战')+'</small>':'';
  return '<button type="button" class="r55id'+(on?' on':'')+'"'+(w?' data-r26-id="'+escapeHTML(w)+'"':'')+' aria-pressed="'+on+'" title="'+escapeHTML(cn)+'">'+(img?'<img src="'+escapeHTML(img)+'" alt="">':'<span class="r26noimg">?</span>')+'<small>'+escapeHTML(cn)+'</small>'+hint+(on?'<i>✓</i>':'')+'</button>';
 };
 const extra=wedgeHeathOptions();
 const extraRow=extra.length?`<div class="r55row r55-extra"><b>希斯克利夫</b><div class="r55ids">${extra.map(([w,cn])=>portrait(w,cn)).join('')}</div><small class="r55note">补足呼吸或破裂人数用 · 来自技能名单，选 1 人替换同罪人后台</small></div>`:'';
 const rows=B.map(([sn,list,note])=>'<div class="r55row"><b>'+escapeHTML(sn)+'</b><div class="r55ids">'+list.map(([w,cn])=>portrait(w,cn)).join('')+'</div>'+(note?'<small class="r55note">'+escapeHTML(note)+'</small>':'')+'</div>').join('');
 const detail=state.team==='noirYisang'?'<section class="r55-ammo"><b>弹药候选</b><div class="r55ids">'+(window.MD_SUPPORT_IDS?.ammo||[]).map(([w,cn])=>portrait(w,cn)).join('')+'</div></section><details class="r55-all"'+(r55AllOpen?' open':'')+'><summary>查看完整后台名单</summary>'+rows+'</details>':rows;
 return '<div class="r26sup r55bp"><button class="atlas-back-lineup" type="button" data-atlas-back-lineup>返回推荐人格</button><b>后台被动</b><small class="minor">；点头像编入本局</small>'+need+detail+'<p class="minor">来源：B站UP主 锈町Rusty 的人格后台被动图。</p>'+extraRow+'</div>';
}
let r55AllOpen=false;
document.addEventListener('toggle',e=>{if(e.target.isConnected&&e.target.matches?.('.r55-all'))r55AllOpen=e.target.open},true);
r26Card=r55Backup;
// R56：含作者后台被动的队伍，选中的待命人格全部显示到顶部“推荐人格”一排，且“＋ 支援人格”可跳转到下方选择区
{const oldLineup=r20Lineup;r20Lineup=()=>{
 const B=(window.MD_BACKUP_PASSIVES||{})[state.team];
 if(!B)return oldLineup();
 const box=state.r26Box||[];
 const keep=state.r26Box;state.r26Box=[];let h;try{h=oldLineup()}finally{state.r26Box=keep}
 if(!h)return h;
 h=h.replace('<div class="r20id r21extra">','<div class="r20id r21extra r27plus" data-r27-plus="1" role="button" tabindex="0" title="点一下，到下面选你有的支援人格">').replace('其余位置：支援人格（不上场，只给后台被动）','其余位置：支援人格（点这里选）');
 if(!box.length)return h;
 const IMG=window.MD_IDENTITY_IMG||{},main=r53Main(),sup=SOLO()?.support||[],cards=[],seen=new Set(),seenSn=new Set(main.keys());
 const supMap=new Map();for(const s of sup)for(const [w] of (window.MD_SUPPORT_IDS?.[s.key]||[]))if(!supMap.has(w))supMap.set(w,R26_TAG[s.key]||'支援');
 const addCard=(w,cn,tag)=>{if(!w||seen.has(w))return;const sn=r53Sinner(w);if(seenSn.has(sn))return;seen.add(w);seenSn.add(sn);cards.push(`<div class="r20id r26pick" data-r26-id="${escapeHTML(w)}" role="button" tabindex="0" title="${escapeHTML(cn)}（点一下取消）">${IMG[w]?`<img src="${escapeHTML(IMG[w])}" alt="${escapeHTML(cn)}">`:''}<b>${escapeHTML(cn.split(' ').slice(-1)[0])}</b><small>${escapeHTML(tag)}</small></div>`)};
 for(const [sn,list] of B){
  const w0=list.find(x=>x[0])?.[0];if(w0&&main.has(r53Sinner(w0)))continue;
  const picked=list.filter(([w])=>w&&box.includes(w)).sort((a,b)=>box.lastIndexOf(b[0])-box.lastIndexOf(a[0]))[0];
  if(picked)addCard(picked[0],picked[1],supMap.get(picked[0])||('后台 · '+sn));
 }
 for(const s of sup)for(const [w,cn] of (window.MD_SUPPORT_IDS?.[s.key]||[]))if(box.includes(w))addCard(w,cn,R26_TAG[s.key]||'支援');
 if(!cards.length)return h;
 const k=h.indexOf('<div class="r20id r21extra');
 return k>0?h.slice(0,k)+cards.slice(0,11).join('')+h.slice(k):h;
}}
// ===== R55c：卡包页上方“盯下方可选”（用户选 B）。只列这一层就刷得到、路线里还要去、而且作者条件是“下方可选有某饰品才去”的卡包
// （条件沿用卡包卡片的“看下方有无 X”：2号线·枷锁、20区复刻·毛绒玩偶、时杀复刻·徽章），不提前改路线 =====
const R55_SHORT={'时间杀人时间复刻':'时杀复刻','20区的奇迹复刻':'20区复刻'};
function r55Watch(){const f=state.floor;if(!f)return '';let plan=[];try{plan=r12Plan()||[]}catch{}
 const shown=[...document.querySelectorAll('#sheetBody .r14packrow [data-pack]')].map(b=>b.dataset.pack);
 const out=[];for(const n of new Set(plan.slice(f-1))){if(!n||shown.includes(n)||finished(n)||floorAllowed(n)===false)continue;const st=packStatus(n);if(!/^看下方有无/.test(st.label||''))continue;const gift=st.label.replace(/^看下方有无/,''),sp=R55_SHORT[n]||n;out.push(`<span class="r58witem">下方有<b>${escapeHTML(gift)}</b> → <button type="button" class="r58wbtn" data-pack="${escapeHTML(n)}" title="游戏里下方可选有${escapeHTML(gift)}时，点这里直接改选${escapeHTML(n)}">手选${escapeHTML(sp)}</button></span>`)}
 return out.length?`<div class="r55watch" title="游戏里选卡包时，卡包下方会显示可选饰品；看到对应饰品点右侧按钮直接改选">${out.join('<span class="r58wsep"> / </span>')}</div>`:''}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);if(state.floor){const row=document.querySelector('#sheetBody .r14page .r14packrow');const h=r55Watch();if(row&&h&&!row.previousElementSibling?.classList?.contains('r55watch'))row.insertAdjacentHTML('beforebegin',h)}return r}}
// ===== R57（2026-12-05，用户“你来改”）=====
// ① 后台被动：头像角标标出哪些算呼破 / 沉沦人数；作者图里凑不满时写“最多 N 人”（例：楔子奥要 12 呼破，作者图里希斯克利夫只有狂猎，最多 11）
const R57_KTAG={ammo:'弹药',sinking:'沉沦',poiseRupture:'呼破'};
function r57SupSets(){const o={};for(const s of SOLO()?.support||[])o[s.key]=new Set((window.MD_SUPPORT_IDS?.[s.key]||[]).map(x=>x[0]));return o}
function r57Max(key){const B=(window.MD_BACKUP_PASSIVES||{})[state.team],set=r57SupSets()[key];if(!B||!set)return 99;const main=r53Main(),seen=new Set();
 for(const [sn,w] of main)if(set.has(w))seen.add(sn);
 if(key==='poiseRupture'&&!main.has('Heathcliff')&&wedgeHeathOptions().length)seen.add('Heathcliff');
 for(const [,list] of B){const hit=list.find(([w])=>w&&set.has(w));if(!hit)continue;const sn=r53Sinner(hit[0]);if(!main.has(sn))seen.add(sn)}
 return seen.size}
window.MD_R57_MAX=k=>r57Max(k);
{const old=r26Card;r26Card=()=>{
 let h=old();
 if(!h||!h.includes('r55bp'))return h;
 const sets=r57SupSets(), sup=SOLO()?.support||[];
 if(state.team==='noirYisang')sets.poiseRupture=new Set((window.MD_SUPPORT_IDS?.poiseRupture||[]).map(([w])=>w));
 const keys=Object.keys(sets);
 if(!keys.length)return h;
 for(const condition of sup){
  const max=r57Max(condition.key);
  if(max<condition.need)h=h.replace(new RegExp('(class="r26need[^"]*" title=")([^"]*)("[^>]*>'+R26_LABEL[condition.key]+'：)'),'$1当前名单最多 '+max+' 人。$2$3'); /* R107：“最多 N”只放悬停提示 */
 }
 const rows=window.MD_BACKUP_PASSIVES[state.team];
 const candidates=rows.flatMap(([,list])=>list.map(([w])=>w)).filter(Boolean);
 const allQualify=keys.length===1&&candidates.length>0&&candidates.every(w=>sets[keys[0]].has(w));
 const tags=new Map();
 for(const key of keys)for(const w of sets[key]){
  const id=escapeHTML(w);
  tags.set(id,[...(tags.get(id)||[]),R57_KTAG[key]]);
 }
 h=h.replace(/(<button type="button" class="r55id[^"]*" data-r26-id="([^"]+)"[^>]*>)([\s\S]*?)(<\/button>)/g,(m,a,id,inner,end)=>{
  const tag=tags.get(id);return tag?a+inner+'<em class="r57k">'+tag.join('·')+'</em>'+end:m;
 });
 const names=keys.map(key=>R57_KTAG[key]).join('／');
 const countHint='计数包含符合条件的前排和已选后台，同一罪人只算一次。';
 const prefix=allQualify?'本表只列符合「'+names+'」饰品条件的候选。':'角标表示符合对应饰品的人数条件。';
 void prefix,countHint; return h; /* R107：去掉角标说明段（用户要求精简） */
}}
// ② 卡包去重：后面楼层手动选过的包，前面楼层不再排（换成那一层原计划的包）；作者 5–10 层必去的包被顺延挤掉时补回去
function r57Must(){const t=SOLO();if(!t)return [];let m=t.mid?.must||[];for(const [k,o] of Object.entries(t.choiceMid||{})){const c=o[r36Get(k)];if(c?.must)m=c.must}return m}
{const old=r12Plan;r12Plan=(...a)=>{const p=old(...a);if(!Array.isArray(p)||p.length<10)return p;
 const M={};for(let f=1;f<=15;f++){const n=r53Choice(f);if(n)M[f]=n}
 const at=n=>Object.keys(M).filter(f=>M[f]===n).map(Number),nc=window.MD_R48_NOCARRY||[];
 const dups=[];for(let f=1;f<=15;f++){const n=p[f-1];if(n&&!M[f]&&at(n).some(h=>h!==f))dups.push(f)}
 const lost=r57Must().filter(n=>!nc.includes(n)&&!p.includes(n)&&!finished(n)&&!at(n).length);
 if(!dups.length&&!lost.length)return p;
 let base;const keep=state.packChoice;state.packChoice={};try{base=old(...a)}finally{state.packChoice=keep}
 const soft=R44B[state.team]?.soft||r44Soft(),used=new Set([...p.filter(Boolean),...Object.values(M)]);
 const ok=(x,f)=>x&&!used.has(x)&&!finished(x)&&!(r54Pair(x)&&used.has(r54Pair(x)))&&r60Can(x,f)!==false&&!(R53_CAP[x]<f)&&(x!=='时间杀人时间复刻'||f>=10)&&(f<14||soft.includes(x));
 for(const f of dups){const hs=at(p[f-1]).filter(h=>h!==f);const alt=[...hs.map(h=>base[h-1]),...base.slice(f-1),...(STORE[state.team][f]?.packs||[])].find(x=>ok(x,f))||'';p[f-1]=alt;if(alt)used.add(alt)}
 const must=r57Must();
 for(const n of lost){if(!base.includes(n)||used.has(n))continue;for(let g=10;g>=Math.max(5,state.floor||0);g--){if(M[g]||must.includes(p[g-1])||!ok(n,g))continue;p[g-1]=n;used.add(n);break}}
 return p}}
{const old=packCandidates;packCandidates=()=>{const list=old(),f=state.floor||0;if(!f)return list;const other=new Set();for(let g=1;g<=15;g++){if(g===f)continue;const n=r53Choice(g);if(n)other.add(n)}return other.size?list.filter(n=>!other.has(n)):list}}
// ③ 卡包卡：要点 / 选 / ⚠ 各一行，按整句或逗号切，不在「」（）和饰品名中间截断；去掉“展开详细说明”和“作者：”
const R57_COMMA=[...new Set([...Object.values(PACKAGE_INFO||{}).flatMap(p=>p?.gifts||[]),'可用之处已尽，郁积的憎恶','我出剪刀，你呢？'].filter(n=>/，/.test(n)))];
function r57Clauses(t){let x=t;R57_COMMA.forEach((n,i)=>{x=x.split(n).join('\u0001'+i+'\u0002')});const out=[];let cur='',dep=0;
 for(const ch of x){cur+=ch;if('（(「『【'.includes(ch))dep++;else if('）)」』】'.includes(ch))dep=Math.max(0,dep-1);else if(!dep&&'，,：'.includes(ch)){out.push(cur);cur=''}}
 if(cur)out.push(cur);return out.map(c=>c.replace(/\u0001(\d+)\u0002/g,(m,i)=>R57_COMMA[+i]))}
function r57Clean(t){return String(t||'').replace(/\*+/g,'').replace(/作者[：:]\s*/g,'').replace(/作者(?=个人|非常|比较|强烈|更|建议|认为|标注|推荐|偏好|说|求稳|喜欢)/g,'').trim()}
function r57Trim(arr,max){const ss=arr.map(r57Clean).filter(Boolean);if(!ss.length)return '';let out=ss[0];
 if(out.length>max){const cl=r57Clauses(out);out='';for(const c of cl){if(out&&(out+c).length>max)break;out+=c}}
 else for(const t of ss.slice(1)){if((out+t).length>max)break;out+=t}
 return out.replace(/[，,、；：]$/,'。')}

// 统一短说明（pack-copy.js）：同一个卡包各队说法一致，只写效果和为什么重要；事件选项看“饰品 / 路线”页
// R271：“要点”开头那件饰品，本队作者没提过就不显示（例：折射玻璃管只有狼夫队要）
function r271Fits(p,text){if(r161Now()==='gy')return true;const head=String(text||'').split('：')[0].split('、').map(x=>x.trim()).filter(x=>r29G(x));if(!head.length)return true;
 const t=SOLO();if(t)return head.some(x=>t.saysGift(x));
 const own=new Set([...(TEAM_PICKS[state.team]?.S||[]),...(TEAM_PICKS[state.team]?.A||[]),...r17Targets(p).map(x=>x[0]),...packTargets(p)].map(canonical));return head.some(x=>own.has(canonical(x)))}
function packCopy(p){const c=window.MD_PACK_COPY?.[p];if(!c)return null;const t=c.team?.[state.team]||(r161Now()==='xd'?{}:{text:r161Name()+'没有讲这个卡包。',warn:''});if(!c.text&&!t.text)return null; /* R153：只给某一队写的说明，别的队照旧 */
 let {text,warn=''}={...c,...t};
 if(!t.text&&!r271Fits(p,text)){const s=SOLO()?r39PackLine(p):'';text=s||(document.documentElement.lang==='en'?'Not covered in this team\'s video.':'这队的视频没有讲这个卡包。')} /* R271 */
 if(p==='时间杀人时间复刻'&&text===c.text){
  if(got('紧急授予型搜查官徽章')||state.r12Prediction.includes('紧急授予型搜查官徽章')){text='徽章已拿到，来这里只为补震颤饰品。';warn=''}
  else if(state.floor===10)warn='本层是最后机会。'+warn;
 }
 if(p==='不思观望'){const s=SOLO()?.support?.find(x=>x.key==='poiseRupture');if(s&&r26Count(s.key)<s.need)warn='呼吸或破裂人数不够，现在约 '+r26Count(s.key)+' 人。'+warn}
 return {text,warn}}
r54Card=function(){const f=state.floor,p=activePack();if(!f||!p)return '';const pg=packGuide()||{},d=source();
 const copy=packCopy(p);
 if(copy)return `<div class="r54card"><p class="r54l"><b>要点</b><span class="r54t">${escapeHTML(copy.text)}</span></p>${copy.warn?`<p class="r54l r54w"><b>⚠</b><span>${escapeHTML(copy.warn)}</span></p>`:''}</div>`;
 const onFloorSrc=!d?.packs?.length||d.packs.includes(p);
 const goal=pg.goal||(onFloorSrc?d?.goal:'')||'';const take=[],pick=[],warn=[];
 for(const s of r54Split(goal)){if(R54_WARN.test(s))warn.push(s);else if(R54_PICK.test(s))pick.push(s);else take.push(s)}
 if(pg.warning&&!goal.includes(pg.warning)&&(SOLO()||!R54_JUNK.test(pg.warning)))warn.push(pg.warning);
 for(let i=0;i<warn.length;i++)warn[i]=warn[i].replace(/^⚠\s*/,'');
 const ev=r28EvOf(p)||[];if(!/阵亡|死亡|失去全部|失去100%|会死/.test(warn.join('')))for(const e of ev){const o=(e.opts||[]).find(o=>o.deadly);if(o){warn.push(`${e.title?'「'+e.title+'」':'事件'}${o.zh?'选「'+o.zh+'」':'选项'+o.n}检定失败会失去全部体力`);break}}
 // 诺姆属于 20 区卡包。楼层换包后不沿用旧卡包警告。
 if(d?.avoid&&(onFloorSrc||p==='20区的奇迹复刻')&&(p==='20区的奇迹复刻'||!/诺姆/.test(d.avoid))&&/阵亡|100%体力|死亡/.test(d.avoid)&&!warn.join('').includes(d.avoid))warn.unshift(d.avoid.replace(/^⚠\s*/,''));
 // 没有统一短说明的卡包（玩家手动改选到的）：只取要拿什么和风险，去掉意见和来源用语
 const plain=s=>s.filter(x=>!/建议|推荐|可以考虑|也行|随缘|口播|省流图/.test(x)),tk=r57Trim(plain(take),46),wn=r57Trim(warn,40);
 return `<div class="r54card">`
  +(tk?`<p class="r54l"><b>要点</b><span class="r54t">${escapeHTML(tk)}</span></p>`:(!wn?'<p class="r54l"><b>要点</b><span class="minor">本队在这个卡包没有必拿的饰品。</span></p>':''))
  +(wn?`<p class="r54l r54w"><b>⚠</b><span>${escapeHTML(wn)}</span></p>` :'')+`</div>`};
const ECONOMY_CARD_TARGETS=['贵宾卡','金瓮','翻新的商品','返利礼券','生存的里程标','贪婪之锤','新品小册','预约优惠券','试用计划指南'];
// ④ 小窗口（默认迷你窗）：换层和页签并成一行（箭头＋两字标签），按钮加高，卡包封面缩小
const R57_TAB={'饰品 / 路线':'饰品','饰品合成':'合成','收集核对':'合成','开局 / 路线':'开局'};
let r57TopFrame=0;
function r57PlaceTabs(){
 r57TopFrame=0;
 const h=document.documentElement,fl=$('r23floors');
 if(!fl||!h.classList.contains('mdCompact'))return;
 const top=fl.offsetTop+'px';
 if(h.style.getPropertyValue('--r57top')!==top)h.style.setProperty('--r57top',top);
}
function r57Compact(){const h=document.documentElement,c=h.classList.contains('mdCompact');const P=$('r23prev'),N=$('r23next');
 const nar=c||innerWidth<280,prev=nar?'‹':'‹ 上一层',next=nar?'›':'下一层 ›';
 if(P&&P.textContent!==prev)P.textContent=prev;
 if(N&&N.textContent!==next)N.textContent=next;
 document.querySelectorAll('[data-r14-tab]').forEach(b=>{if(!b.dataset.r57full)b.dataset.r57full=b.textContent;const t=b.dataset.r57full;const v=c?(R57_TAB[t]||t):t;if(b.textContent!==v)b.textContent=v});
 const sel=$('r23floor');if(sel)for(const o of sel.options){if(!o.dataset.r57full)o.dataset.r57full=o.textContent;const v=c?o.dataset.r57full.replace(/\s+/g,'').replace(/\/15$/,'').replace(/^第(\d+层)$/,'$1'):o.dataset.r57full;if(o.textContent!==v)o.textContent=v}
 if(c&&!r57TopFrame)r57TopFrame=requestAnimationFrame(r57PlaceTabs)}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r57Compact()}catch{}return r}}
addEventListener('resize',()=>{try{r57Compact()}catch{}});
{const old=r23FloorsPaint;r23FloorsPaint=(...a)=>{const r=old(...a);try{r57Compact()}catch{}return r}}
new MutationObserver(()=>{try{r57Compact()}catch{}}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
addEventListener('resize',()=>{try{r57Compact()}catch{}});
// ⑤ 开局摘要：原来除烧震外都显示旧版呼震的“开局 · 直接照做 / 三楔子＋黎明”，改成本队名＋开局观测
{const old=summary;summary=()=>{const r=old();if(state.floor||state.stage==='shop'||state.team==='burnVideo')return r;const d=r12Defaults();return {label:'开局 · 准备',cmd:TEAM_SHORT[state.team]||$('team')?.selectedOptions?.[0]?.textContent||'选择队伍',sub:'开局观测：'+d.join('、'),image:icon(d[0])}}}
// ===== R58：卡包页“横排大图主卡 + 2 候选简卡”与手动改选顺延反馈 =====
function r58ShiftBar(){const f=state.floor;if(!f)return '';
 const pkKey=(state.team==='burnVideo'?'route-v2:':'')+packKey(),picked=state.packChoice[pkKey];
 if(!picked||floorAllowed(picked)===false)return '';
 let curPlan=[],basePlan=[];try{curPlan=r12Plan()||[]}catch{}
 delete state.packChoice[pkKey];
 try{basePlan=r12Plan()||[]}finally{state.packChoice[pkKey]=picked}
 const orig=basePlan[f-1];if(!orig||orig===picked)return '';
 const sh=x=>R55_SHORT[x]||x,movedIdx=curPlan.findIndex((x,i)=>i>=f&&x===orig);
 const msg=movedIdx>=0?`已改选「${sh(picked)}」· 原第${f}层「${sh(orig)}」顺延至第${movedIdx+1}层`:`已改选「${sh(picked)}」· 原计划「${sh(orig)}」已顺延或跳过（后续路线已自动重排）`;
 return `<div class="r58shift"><span>${escapeHTML(msg)}</span><button type="button" class="r58unpick" data-r58-unpick="1">恢复默认</button></div>`}
document.addEventListener('click',e=>{const u=e.target.closest('[data-r58-unpick]');if(!u)return;delete state.packChoice[(state.team==='burnVideo'?'route-v2:':'')+packKey()];persist();update()});
// R125：说明（pack-copy.js）里提到的饰品，卡片上一定有图；只管显示，不算进选包逻辑
const R125_ALIAS={'爱之礼物':'魔法少女的爱之礼物','C型套组':'C型清扫人员装备套组','Type E':'怀表：Type E','／Y 两块怀表':'怀表：Type Y'};
function r125Own(pack,n){const c=x=>String(x||'').replace(/\s+/g,'');return (PACKAGE_INFO[pack]?.gifts||[]).map(canonical).includes(canonical(n))||(r125Kb(n)?.packs||'').split('；').some(x=>c(x)===c(pack))}
function r125Kb(n){const m=r125Kb.m||(r125Kb.m=new Map(Object.values(window.MD_KB_GIFTS||{}).filter(g=>g&&g.cn).map(g=>[g.cn,g])));return m.get(n)}
function r125Said(pack){let t=packCopy(pack)?.text||'';if(!t)return [];r125Kb('');const names=r125Said.n||(r125Said.n=[...r125Kb.m.keys(),...Object.keys(R125_ALIAS)].sort((a,b)=>b.length-a.length)),hit=[];
 for(const n of names){const i=t.indexOf(n);if(i<0)continue;hit.push([i,R125_ALIAS[n]||n]);t=t.split(n).join('\u0001'.repeat(n.length))}
 return [...new Set(hit.sort((a,b)=>a[0]-b[0]).map(x=>canonical(x[1])))]}
function r125Parts(pack,said){return said.flatMap(n=>(r125Kb(n)?.recipe||'').split('＋').map(x=>canonical(x.trim()))).filter(n=>n&&r125Own(pack,n))}
function r58GiftTargets(pack){if(pack==='经济卡包')return ECONOMY_CARD_TARGETS;const t=packPreviewTargets(pack);return (t.length?t:r125Said(pack)).filter(n=>!got(n)&&!r109Drop(n))}
function r58GiftMore(pack){
 return '<button type="button" class="r58giftmore" data-pack-gifts="'+escapeHTML(pack)+'" aria-label="查看'+escapeHTML(pack)+'的全部目标饰品">…</button>';
}
function r58GiftPreview(pack,limit,more){
 const targets=r58GiftTargets(pack);
 if(!targets.length)return '';
 return '<span class="r58giftpreview" role="group" aria-label="目标饰品：'+escapeHTML(targets.join('、'))+'">'+targets.slice(0,limit).map(n=>'<span class="r58gifticon" title="'+escapeHTML(n)+'">'+giftImage(n)+'</span>').join('')+(more&&targets.length>limit?r58GiftMore(pack):'')+'</span>';
}
$('sheetBody').addEventListener('click',e=>{
 const button=e.target.closest('[data-pack-gifts]');
 if(!button)return;
 e.stopImmediatePropagation();
 const pack=button.dataset.packGifts;
 reference(pack+' · 目标饰品','packGiftPreview',pack);
 $('closeRef').focus({preventScroll:true});
},true);
function r58PackLayout(){if(!state.floor)return;
 const pg=document.querySelector('#sheetBody .r14page'),row=pg?.querySelector('.r14packrow'),r54=pg?.querySelector('.r54card');
 if(!row||row.classList.contains('r58layout'))return;
 const cards=[...row.querySelectorAll(':scope > [data-pack]')];if(!cards.length)return;
 const main=cards.find(c=>c.classList.contains('chosen'))||cards[0],alts=cards.filter(c=>c!==main);
 const mainDiv=document.createElement('div');
 mainDiv.className=['visual','packChoice','chosen','r58main',...['r49if','r49go','noimg'].filter(k=>main.classList.contains(k))].join(' ');
 mainDiv.dataset.pack=main.dataset.pack;
 const cov=document.createElement('div');cov.className='r58cover';
 const mImg=main.querySelector(':scope > img');if(mImg)cov.appendChild(mImg);else cov.innerHTML='<span class="r58no">◈</span>';
 const body=document.createElement('div');body.className='r58body';
 const head=document.createElement('div');head.className='r58head';
 for(const sel of [':scope > b',':scope > em','.r49cond','.r48chip']){const el=main.querySelector(sel);if(el)head.appendChild(el)}
 body.appendChild(head);
 const mTag=main.querySelector('.packTag');if(mTag&&!mTag.textContent.trim().startsWith('缺：'))body.appendChild(mTag);
 body.insertAdjacentHTML('beforeend',r58GiftPreview(main.dataset.pack,4,true));
 if(r54){
  body.appendChild(r54);
 }
 mainDiv.append(cov,body);
 row.innerHTML='';row.classList.add('r58layout');row.appendChild(mainDiv);
 if(alts.length){const cands=document.createElement('div');cands.className='r58cands';
  for(const [index,alt] of alts.entries()){alt.classList.add('r58cand');
   const name=alt.dataset.pack, badge=alt.querySelector(':scope > em'), status=alt.querySelector('.packTag');
   if(badge&&!alt.classList.contains('r49go')){
    const cue=status?.textContent.trim()||'';
    badge.textContent=cue.startsWith('看下方有无')?cue.replace('看下方有无','下方有')+'才考虑':index===0?'先看这个替补':'替补';
    if(cue.startsWith('看下方有无'))status.remove();
   }
   const cImg=alt.querySelector(':scope > img'),ci=document.createElement('span');ci.className='r58cimg';
   if(cImg)ci.appendChild(cImg);else ci.innerHTML='<span class="r58no">◈</span>';
   const cb=document.createElement('span');cb.className='r58cbody';
   for(const sel of [':scope > b',':scope > em','.packTag']){const el=alt.querySelector(sel);if(el&&!el.textContent.trim().startsWith('缺：'))cb.appendChild(el)}
   cb.insertAdjacentHTML('beforeend',r58GiftPreview(alt.dataset.pack,2));
   alt.innerHTML='';alt.append(ci,cb);
   const wrap=document.createElement('div');wrap.className='r58cand-wrap';wrap.appendChild(alt);
   if(r58GiftTargets(name).length>2)wrap.insertAdjacentHTML('beforeend',r58GiftMore(name));
   cands.appendChild(wrap)}
  row.appendChild(cands)}
 const sb=r58ShiftBar();
 if(sb&&!row.nextElementSibling?.classList?.contains('r58shift')){
  row.insertAdjacentHTML('afterend',sb);
  const shiftEl=row.nextElementSibling,routeBtn=pg.querySelector(':scope > [data-r13-detail="route"]'),unpickBtn=shiftEl?.querySelector('.r58unpick');
  if(shiftEl?.classList.contains('r58shift')&&routeBtn){
   routeBtn.classList.add('r58route');
   const acts=document.createElement('span');acts.className='r58shift-acts';
   if(unpickBtn)acts.appendChild(unpickBtn);
   acts.appendChild(routeBtn);
   shiftEl.appendChild(acts);
  }
 }
}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r58PackLayout()}catch(err){console.error(err)}return r}}
// R59：主卡已有“下方有X才去”条件标签时，不再重复显示“看下方有无X”
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{const m=document.querySelector('#sheetBody .r58main');const t=m?.querySelector('.r58body > .packTag');if(t&&m.querySelector('.r49cond')&&/^看下方有无/.test(t.textContent.trim()))t.remove()}catch{}return r}}
// ===== R60（2026-12-05）：换包压力测试修复（两位 AI 各测一遍 13 队，结论一致）=====
// ① 楼层判断按包名查 pack-floors（无尽的游行、梦之终焉等没有卡包资料，原来被当成哪层都能刷，会排到 12–13 层）
function r60Can(n,f){if(n==='经济卡包')return f===1; /* R190：它只是第 1 层的选法，玩家换掉第 1 层后不能顺延到第 3、4 层 */const p=PACKAGE_INFO[n];return R6.canAppear(p?.name?p:Object.assign({name:n},p||{}),f)}
const R60_BLOOD=['重新开园的拉·曼却领','梦之终焉','无尽的游行'],R60_NS='不思观望';
// 老三队（烧震 / 呼震 / 小指良）作者省流图 5–10 层个人建议必去（盛火时节 / 解放的暴怒二选一：只补路线原本有的那个）
const R60_EITHER={burnVideo:[['盛火时节','解放的暴怒']],gyPoise:[['破竹之势','漫溢的暴食']]}; /* 光翼 28:13：两个包都是为了七协徽章，二选一即可 */
const R60_OLD={burnVideo:['2号线','时间杀人时间复刻','教材','LCB定期体检复刻'],wedgeVideo:['2号线','时间杀人时间复刻','黎明后贯穿而来之楔'],pinkyVideo:['2号线','LCB定期体检复刻','黎明后贯穿而来之楔','时间杀人时间复刻']};
// 11 层后必去（超级中指：即刻处刑时间 = 中指规矩，作者排在 11 层后第一位）
const R60_LATE={middleTeam:['即刻处刑时间']};
// R210：这位作者给这队讲过的包（普通 / 复刻算同一个）。补空位只能从这里挑，不再用各队共用的名单
const r210Fam=n=>String(n||'').replace(/\s+/g,'').replace(/复刻$/,''),r210Memo={};
function r210Set(){const id=state.team;if(r210Memo[id])return r210Memo[id];const t=SOLO(),K=new Set(),add=x=>(x||[]).forEach(n=>n&&K.add(r210Fam(n)));
 for(let f=1;f<=15;f++)add(STORE[id]?.[f]?.packs);add(R60_OLD[id]);add(R60_LATE[id]);add((R60_EITHER[id]||[]).flat());add(R44B[id]?.soft||r44Soft());
 if(t){add(t.first);add(Object.values(t.alts||{}).flat());add([...(t.mid?.must||[]),...(t.mid?.optional||[]),...(t.mid?.order||[])]);add(t.late);add(t.softList);
  for(const r of t.routeRules||[]){add([r.mid]);add(Object.values(r.first||{}))}
  for(const c of Object.values(t.choiceMid||{}))for(const x of Object.values(c))add([...(x.must||[]),...(x.optional||[]),...(x.order||[])]);
  if(t.author)add(Object.keys(t.packNote||{}));for(const n of t.avoid||[])K.delete(r210Fam(n))}
 return r210Memo[id]=K}
// 作者说“满足条件才去”的包：不思观望看人数，落花 / 无改变者看走不走送达的信。默认路线里没有，就最后才拿来补
const R210_IF=[R60_NS,'落花','无改变者'];
const r210Said=n=>r210Set().has(r210Fam(n));
function r60Order(){const t=SOLO();if(!t)return [];let o=t.mid?.order||[];for(const [k,c] of Object.entries(t.choiceMid||{})){const x=c[r36Get(k)];if(x?.order)o=x.order}return o}
{const old=r12Plan;r12Plan=(...a)=>{const p=old(...a);if(!Array.isArray(p)||p.length<15)return p;
 const M={};for(let f=1;f<=15;f++){const n=r53Choice(f);if(n)M[f]=n}
 const manual=new Set(Object.values(M)),t=SOLO(),avoid=t?.avoid||[],excl50=window.MD_R50_EXCL?.()||[],team=state.team;
 const soft=R44B[team]?.soft||r44Soft();
 let base=null;const getBase=()=>{if(!base){const keep=state.packChoice;state.packChoice={};try{base=old(...a)}finally{state.packChoice=keep}}return base};
 const fam=n=>String(n||'').replace(/\s+/g,'').replace(/复刻$/,''),twin=n=>n.endsWith('复刻')?n.slice(0,-2).trim():(window.MD_PACK_NAME?.(n+"复刻")||n+"复刻"),has=n=>p.some(x=>x&&fam(x)===fam(n)); /* R71d：普通 / 复刻同名包按去掉空格后比较（切磋琢春 / 切磋琢春 复刻） */
 // 开局观测已经拿到这个包的关键饰品（作者没说仍要去）→ 补位时不再排它
 const K=r23Keys(team),pred=state.r12Prediction||[],keepP=t?.keepPacks||[],gotKey=x=>{const k=K?.[x]?[...K[x]]:[];return k.length>0&&!keepP.includes(x)&&k.every(g=>pred.includes(g))};
 const must=[...new Set([...r57Must(),...(R60_OLD[team]||[]),'2号线'])],late=R60_LATE[team]||[],guard=new Set([...must,...late]);
 // ② 血魔包（三个都行）只留一个，而且和不思观望二选一：手选了其中一边，路线就不再排另一边
 const manBlood=R60_BLOOD.some(n=>manual.has(n)),manNs=manual.has(R60_NS),banned=new Set();
 // 二选一的包（烧震：盛火时节 / 解放的暴怒）：只留一个，留下的那个当必去
 for(const g of (R60_EITHER[team]||[])){const B=getBase();const pick=g.find(n=>manual.has(n))||g.find(n=>B.includes(n))||g.find(n=>p.includes(n));if(!pick)continue;
  for(let f=1;f<=15;f++)if(g.includes(p[f-1])&&p[f-1]!==pick&&!M[f])p[f-1]='';g.forEach(n=>{if(n!==pick)banned.add(n)});if(!manual.has(pick)&&B.includes(pick)){must.push(pick);guard.add(pick)}}
 const blood=[];for(let f=5;f<=10;f++)if(R60_BLOOD.includes(p[f-1])&&!M[f])blood.push(f);
 if(manBlood||manNs){for(const f of blood){banned.add(p[f-1]);p[f-1]=''}}
 else if(blood.length>1){const keepF=blood.find(f=>must.includes(p[f-1]))||blood[0];for(const f of blood)if(f!==keepF){banned.add(p[f-1]);p[f-1]=''}}
 if(manBlood)for(let f=5;f<=10;f++)if(p[f-1]===R60_NS&&!M[f]){banned.add(R60_NS);p[f-1]=''}
 {const fn=p.indexOf(R60_NS)+1,fb=p.findIndex(n=>R60_BLOOD.includes(n))+1;if(fn&&fb&&!M[fn]&&!M[fb]){const dropNs=must.includes(p[fb-1])&&!must.includes(R60_NS)||(!must.includes(R60_NS)&&fb<fn);const f=dropNs?fn:fb;banned.add(p[f-1]);p[f-1]=''}}
 if(manNs||R60_BLOOD.some(n=>p.includes(n)))R60_BLOOD.forEach(n=>{if(!p.includes(n))banned.add(n)});
 if(manBlood)banned.add(R60_NS);
 // 在最终补位阶段排除未达标的可选包。手选、已走楼层和强制安排优先。
 if(nsSkip()&&!manNs){
  banned.add(R60_NS);
  for(let f=5;f<=10;f++)if(!M[f]&&p[f-1]===R60_NS&&!finished(R60_NS))p[f-1]='';
 }
 if(p.includes(R60_NS))R60_BLOOD.forEach(n=>{if(!p.includes(n))banned.add(n)});
 if(R60_BLOOD.some(n=>p.includes(n))&&!p.includes(R60_NS))banned.add(R60_NS);
 // 排到刷不出的楼层 → 清掉重排
 for(let f=1;f<=15;f++){const n=p[f-1];if(n&&!M[f]&&n!=='经济卡包'&&r60Can(n,f)===false)p[f-1]=''}
 // R71d：别的楼层已经手选了同一个包（含普通 / 复刻同名）→ 这层原来排的清掉重排，免得同一个包走两遍
 for(let f=1;f<=15;f++){const n=p[f-1];if(n&&!M[f]&&Object.entries(M).some(([g,m])=>+g!==f&&fam(m)===fam(n)))p[f-1]=''}
 const skip153=x=>!!t?.routeRules?.some(r=>r.skip===x&&r36Hit(r,state.r12Prediction||[])); /* R153：补空层时也不能补进“观测了就不用去”的包 */
 const ok=(x,f)=>x&&!has(x)&&!manual.has(x)&&![...manual].some(m=>fam(m)===fam(x))&&!gotKey(x)&&!skip153(x)&&!banned.has(x)&&!finished(x)&&!avoid.includes(x)&&!excl50.includes(x)&&r60Can(x,f)!==false&&!(R53_CAP[x]<f)&&(x!=='时间杀人时间复刻'||f>=10)&&(f<14||soft.includes(x));
 const place=x=>{if(R60_BLOOD.includes(x)){R60_BLOOD.forEach(n=>n!==x&&banned.add(n));banned.add(R60_NS)}if(x===R60_NS)R60_BLOOD.forEach(n=>banned.add(n))};
 // ③ 必去包被挤掉（含 2号线：省流图写“个人建议必去”，在自己那层跳过了，也补到后面还没走的楼层再看一次）
 const lost=must.filter(n=>!has(n)&&!banned.has(n)&&!manual.has(n)&&!finished(n));
 if(lost.length){const B=getBase(),bMid=new Set(B.slice(4,10));for(const n of lost){if(!B.includes(n)&&!(r54Pair(n)&&B.includes(r54Pair(n))))continue;
  let best=0,bestSc=99;
  const nsSoft=n!==R60_NS&&!(SOLO()?.support?.some(x=>x.key==='poiseRupture')&&r26NSMode()==='yes'); /* R71d：放不下时先让出不思观望（要凑够呼破才值得去）；选了“去不思观望”就不让 */
  for(let g=10;g>=Math.max(5,state.floor||0);g--){const c=p[g-1];if(M[g]||(guard.has(c)&&!(nsSoft&&c===R60_NS))||!ok(n,g))continue;const sc=!c?0:c===R60_NS?4:!bMid.has(c)?1:c!=='时间杀人时间复刻'?2:3;if(sc<bestSc){bestSc=sc;best=g}}
  if(best){p[best-1]=n;place(n)}}}
 // ④ 11 层后必去：排不下时优先换掉低难度卡包，其次换掉身负重担者们
 for(const n of late){if(has(n)||manual.has(n)||finished(n)||avoid.includes(n))continue;let best=0,score=99;
  for(let g=13;g>=Math.max(11,state.floor||0);g--){if(M[g]||r60Can(n,g)===false)continue;const c=p[g-1];const sc=!c?0:!R53_CAP[c]?1:2+(13-R53_CAP[c]);if(sc<score){score=sc;best=g}}
  if(best)p[best-1]=n}
 // ⑤ 空层：从本队“同样可去”的包、原路线、本层能刷的包里补
 for(let f=1;f<=15;f++){if(p[f-1])continue;const B=getBase();
  const src=f<=10?[...r60Order(),...B.slice(4,10),...(STORE[team][f]?.packs||[])]:[...B.slice(10),...(t?.late||[]),...soft,...(STORE[team][f]?.packs||[])];
  const x=src.find(y=>r210Said(y)&&ok(y,f)&&(!R210_IF.includes(y)||B.includes(y)))||'';p[f-1]=x;if(x)place(x)}
 return p}}
// ===== R60b：“⋯ → 设置 / 开局”盖住楼层选择、页签和当前目标摘要（只留最顶部工具栏）；字号放最上面；关掉后回到原来的位置 =====
let r60Snap=null;
function r60IsSet(){return (currentRef?.kind==='r13detail'&&currentRef.item==='settings')||['screenScan','giftScan','scanMenu','heldScan','floorFollow','eventCoPilot','trialCoPilot','runCard'].includes(currentRef?.kind)}
function r60Top(){const tb=document.querySelector('#app .toolbar'),ap=$('app')?.getBoundingClientRect(),st=document.documentElement.style;st.setProperty('--r60top',(tb?Math.max(0,Math.round(tb.getBoundingClientRect().bottom)):36)+'px');
 if(ap&&ap.width){st.setProperty('--r60l',Math.round(ap.left)+'px');st.setProperty('--r60w',Math.round(ap.width)+'px')}} /* 电脑浏览器里工具是居中的一栏：面板和这一栏一样宽 */
function r60Take(){const R=$('r14Rail');r60Snap={exp:state.expanded,x:scrollX,y:scrollY,rail:R?R.scrollLeft:0,pages:[...document.querySelectorAll('.r14page')].map(p=>p.scrollTop)}}
function r60Give(){const s=r60Snap;r60Snap=null;if(!s)return;state.expanded=s.exp;update();
 const go=()=>{scrollTo(s.x,s.y);const R=$('r14Rail');if(R)R.scrollLeft=s.rail;document.querySelectorAll('.r14page').forEach((p,i)=>{if(s.pages[i]!=null)p.scrollTop=s.pages[i]})};requestAnimationFrame(go);setTimeout(go,150)}
{const old=renderReference;renderReference=(...a)=>{const was=document.documentElement.classList.contains('r60set');old(...a);const on=r60IsSet();document.documentElement.classList.toggle('r60set',on);
 if(on){r60Top();const body=$('refBody'),f=body?.querySelector('.r37font');if(f&&body.firstElementChild!==f)body.prepend(f);if(!was&&body)body.scrollTop=0}}}
document.addEventListener('click',e=>{if(e.target.closest('#settings')&&!r60IsSet()&&!r60Snap)r60Take();
 if(e.target.closest('#closeRef,#backRef')&&r60IsSet())setTimeout(()=>{if(r60IsSet())return;document.documentElement.classList.remove('r60set');if(!currentRef)r60Give();else r60Snap=null},0)},true);
addEventListener('resize',()=>{if(document.documentElement.classList.contains('r60set'))r60Top()});
{const tb=document.querySelector('#app .toolbar');if(tb&&window.ResizeObserver)new ResizeObserver(()=>{if(document.documentElement.classList.contains('r60set'))r60Top()}).observe(tb)}
{const old=update;update=(...a)=>{const r=old(...a);if(document.documentElement.classList.contains('r60set')){if($('reference')?.hidden||!r60IsSet()){document.documentElement.classList.remove('r60set');r60Snap=null}else r60Top()}return r}}
new MutationObserver(()=>{if($('reference')?.hidden&&document.documentElement.classList.contains('r60set')){document.documentElement.classList.remove('r60set');r60Snap=null}}).observe($('reference'),{attributes:true,attributeFilter:['hidden']});
// ===== R62z（用户 2026-12-08 选 C）：后台被动 / 支援人格头像下面写一行被动简短说明，右上角“?”点开看全文和要几个罪孽 =====
// 数据 support-passives.js（tools/gen-support-passives.cjs：零协会汉化的被动中文 ＋ wiki 的罪孽要求）
{const P=window.MD_SUPPORT_PASSIVES||{},key=s=>String(s).normalize('NFC').replace(/::\s+/g,'::').replace(/\s*【\s*/g,'【').replace(/\s*】\s*/g,'】').replace(/:\s*【/g,':【').replace(/\s+/g,' ').trim();
 const M=new Map(Object.entries(P).map(([k,v])=>[key(k),v]));
 const get=w=>M.get(key(w));
 // 简短说明：零协会有就用它；没有就取效果第一句（太长截断）
 const brief=v=>{let s=(v[2]||'').replace(/\s+/g,' ').trim();if(!s){s=v[1].replace(/^该效果适用于[^\s]*\s*/,'').split(/[。；\n]/)[0]}return s.length>22?s.slice(0,21)+'…':s};
 const mark=h=>h.replace(/(<button type="button" class="(?:r55id|r26id)[^"]*" data-r26-id="([^"]+)"[^>]*>)([\s\S]*?)(<\/button>)/g,(m,a,id,inner,end)=>{const v=get(id.replace(/&amp;/g,'&'));if(!v)return m;return a+inner+`<span class="r63q" data-r63q="${id}" role="button" tabindex="0" title="看后台被动全文" aria-label="看后台被动全文">?</span>`+end});
 const old=r12Setup;r12Setup=(...a)=>mark(old(...a));
 let open='';
 const det=(w,cn)=>{const v=get(w);if(!v)return '';return `<div class="r63det" data-r63det="${escapeHTML(w)}"><b>${escapeHTML(cn)}</b>：<b class="r63pn">${escapeHTML(v[0])}</b>${v[3]?` <span class="r63req">生效要求：${escapeHTML(v[3])}</span>`:''}<p>${escapeHTML(v[1])}</p><small class="minor">来源：零协会汉化（效果）、wiki（生效要求）。</small> <button type="button" class="r63x" data-r63x>收起</button></div>`};
 // 用捕获阶段拦下来：点“?”不触发外层“选这个当待命”
 document.addEventListener('click',e=>{const q=e.target.closest('[data-r63q]'),x=e.target.closest('[data-r63x]');if(!q&&!x)return;e.preventDefault();e.stopPropagation();
  document.querySelectorAll('.r63det').forEach(d=>d.remove());document.querySelectorAll('.r63q.on').forEach(b=>b.classList.remove('on'));
  if(x){open='';return}const w=q.dataset.r63q;if(open===w){open='';return}open=w;q.classList.add('on');
  const btn=q.closest('button'),cn=btn?.getAttribute('title')||'',box=q.closest('.r55row')||q.closest('.r55-ammo')||q.closest('.r26grid');if(box)box.insertAdjacentHTML('afterend',det(w,cn))},true);
 document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-r63q]')){e.preventDefault();e.target.click()}},true);
}
// R66: sync per-team visual theme + tactical HUD after every render.
{const old=update;update=(...a)=>{const r=old(...a);try{window.MD_TEAM_THEME_SYNC?.(state)}catch(e){}return r}}
$('sheetBody').addEventListener('click',event=>{
 const button=event.target.closest('.r20lineup [data-identity-atlas]');
 if(!button)return;
 const wiki=button.dataset.identityAtlas;
 const identity=Object.values(window.MD_TEAM_LINEUPS?.[state.team]?.ids||{}).find(id=>id.wiki===wiki);
 reference('人格图鉴 · '+(identity?.nick||identity?.cn||wiki),'identityAtlas',wiki);
 $('closeRef').focus({preventScroll:true});
});
const renderSupportCard=r26Card;
r26Card=(...args)=>{
 const content=renderSupportCard(...args);
 if(!content)return '';
 const open=document.body.classList.contains('atlas-picking-support');
 if(r164Mine())return `<details class="support-picker r164list"${r164Show[state.team]?' open':''}><summary>后备人格</summary>${content}</details>`;
 return `<details class="support-picker" data-support-picker${open?' open':''}><summary>后台被动人格</summary>${content}</details>`;
};
// ===== R69（2026-12-12）：呼破体系队省流图——6号线 - 染污、刁蛮的顾客、2号线 - 终点站数值很夸张，作者：13层之前打完 =====
Object.assign(R53_CAP,{'6号线 - 染污':12,'刁蛮的顾客':12,'2号线 - 终点站':12});
// 新的 11–15 层极限包（6号线 - 染污、刁蛮的顾客、2号线 - 终点站）不在通用卡包表里：本队作者列了就算进“没刷到时的替补”候选
{const old=candidateNames;candidateNames=()=>{const a=old(),t=SOLO();if(!t)return a;const add=(t.late||[]).filter(n=>!a.includes(n));return add.length?[...a,...add]:a}}
// 11–15层“没刷到时的替补”：同一档里先按作者省流图列的顺序（值得去的包在低难度卡包前面）
{const old=r37LateRank;r37LateRank=(...a)=>{const rows=old(...a),t=SOLO();if(!t?.lateFixed)return rows;const L=t.lateRank||t.late||[],k=r=>{const i=L.indexOf(r.n);return i<0?99:i};
 return rows.map((r,i)=>[r,i]).sort((x,y)=>x[0].tier-y[0].tier||k(x[0])-k(y[0])||x[1]-y[1]).map(x=>x[0])}}
// ===== R72：商店页底部“通用好饰品”（用户 2026-12-12 按示意图定：默认收起，不标评级；2026-12-18 用户说明：清单是用户按游戏经验、和作者聊过后整理的）=====
// R157（2026-12-24）：按用户给的“泛用饰品”清单补 17 件，合成四类；月之记忆只能合成、买不到，不列
const R72_GEN=[
 ['赚钱 / 省钱',[['金瓮','胜利经费 +20%'],['贪婪之锤','每死一个敌人 +3 经费'],['生存的里程标','过层头目多给经费'],['贵宾卡','买饰品便宜 30%'],['翻新的商品','强化饰品便宜 30%'],['预约优惠券','一般刷新便宜 30%'],['试用计划指南','换技能便宜 30%'],['返利礼券','强化时 20% 概率返还经费'],['新品小册','刷新时 20% 概率返还经费'],['明日的运势','遭遇战奖励第一张变成最高等级'],['特别目录','遭遇战奖励卡多 1 张'],['小凤玩偶','过层时经费变成 1.5 倍']]],
 ['回血 / 保命',[['归途','每关全队回 12% 体力'],['采血包','造成伤害时回已失去体力的 12.5%'],['石版字符','敌人混乱时给体力最低的人回血'],['便携式急救包','给残血的人回 25% 体力，每场战斗 1 次'],['止痛药','混乱的人回 12.5% 体力，并得 3 层守护'],['偏见','每关开头给体力最低的人回 15%'],['灰色大衣','群攻伤害 +20%；群攻或忧郁技能打出伤害后回血'],['信念','用加算硬币技能后理智回满'],['保密协议','随机给 1 人上护盾并加伤害']]],
 ['加伤害 / 加威力',[['幻痛','单体技能伤害 +15%'],['狐雨','群攻或怠惰共鸣时全队威力 +2'],['锈蚀的纪念币','首个单硬币攻击没打死就再打一次'],['异想狩猎','打异想体时全队伤害强化'],['卡蜜拉','普通战斗开始敌人掉 20% 体力'],['巫毒娃娃','每回合全体 3 点伤害，残血敌人威力降低'],['特别合约','把敌人打进混乱时，追加体力上限 33% 的伤害，每场战斗 1 次'],['朱红蛾群','回合开始随机打 1 个敌人，伤害是首次攻击的 50%'],['鲜血装饰','每回合随机 1 人得 2 层伤害强化'],['刺青：大器晚成','傲慢或单硬币技能打出伤害后，加攻防等级'],['古代雕像','每回合给最快的人迅捷'],['缘分残片','全队人格升 5 级'],['强压的重担','只剩一人时，每回合掉血换强壮'],['首席管家的秘籍','每波开始时针对最慢的敌人'],['纠缠的缘分','完全共鸣 ≥7 时全队最终威力 +5']]],
 ['E.G.O 资源',[['瓶中婴孩','开局和胜利时给 E.G.O 资源'],['蓝色芝宝牌打火机','每回合给 E.G.O 资源'],['咖啡与纸鹤','每回合给 E.G.O 资源'],['盛情款待','开局和击杀时给 E.G.O 资源'],['神谕','每回合把最多的资源换 1 个成最少的'],['倒错症','击杀敌人后，下回合给对应资源'],['星象盘碎片','上回合用过 E.G.O，这回合返还资源']]]];
{const old=r13Shop;r13Shop=()=>{const h=String(old()),k='<p class="minor r57src">';
 const box=`<details class="r29sec r72gen"${state.r72GenOpen?' open':''}><summary><b>通用好饰品</b> <small class="minor">任何队都能用 · 赚钱 / 加伤 / 回血</small></summary>`
  +r157Shop()+'<p class="minor">点一下看说明。按游戏经验整理；简短说明由 AI 整理，以完整说明为准。</p></details>';
 const i=h.lastIndexOf(k);return i>=0?h.slice(0,i)+box+h.slice(i):h+box}}
document.addEventListener('toggle',e=>{if(e.target?.matches?.('.r72gen')){state.r72GenOpen=e.target.open;persist()}},true);
// ===== R73：新手引导按 1.13 界面重写（R65–R70 改界面时旧 R27 引导被整段删掉）。用户 2026-12-12 定：
// R132（用户 2026-12-21）：只有一套完整引导，只给新玩家弹；老玩家不再弹，想看可在 ⋯ 里重看 =====
const r73Settings=open=>{const on=!!document.getElementById('refBody')?.offsetParent&&currentRef?.item==='settings';if(open&&!on)document.getElementById('settings')?.click();else if(!open&&document.getElementById('refBody')?.offsetParent){try{backReference()}catch{}}};
const r73Floor=n=>{r73Settings(false);if(state.floor!==n)jump(n)};
const r73Tab=i=>{const b=document.querySelector(`[data-r14-tab="${i}"]`);if(b&&!b.classList.contains('chosen'))b.click()};
// 2026-12-24 重排：开局前 → 进镜牢后 → 其他；g 是分段名，text 可以是函数（跟着当前作者变）
const R73_TOUR=[
 {sel:'#r73-none',title:'欢迎',text:()=>'攻略由 AI 根据视频整理，可能有错，请以原视频为准。先用几步看看怎么用。',go:()=>{r73Floor(0);r73Tab(0)}},
 {g:'开局前',sel:'.r161tabs',title:'选作者和队伍',text:'两位作者的攻略分开放，点这里换作者；左上角换队伍。',go:()=>{r73Floor(0);r73Tab(0)}},
 {g:'开局前',sel:'.r20lineup',title:'阵容',text:()=>'推荐的人格和站位。点头像看技能'+(document.querySelector('.r36fold[data-fold="lineup"]')?'，人不够就点“换人”':'')+'。',go:()=>{r73Floor(0);r73Tab(0)}},
 {g:'开局前',sel:'[data-r14-tab="1"]',title:'玩法',text:'这队怎么打：配队思路、技能怎么换、带哪些 E.G.O。',go:()=>{r73Floor(0);r73Tab(1)}},
 {g:'开局前',sel:'[data-r14-tab="2"]',title:'开局 / 路线',text:'开局观测了什么饰品，在这一页选好，15 层路线会跟着变。',go:()=>{r73Floor(0);r73Tab(2)}},
 {g:'开局前',sel:'[data-r14-tab="3"]',title:'饰品',text:'这一局要收集哪些饰品，每件写了在第几层、怎么拿。',go:()=>{r73Floor(0);r73Tab(3)}},
 {g:'进镜牢后',sel:'#r23floors',title:'换层',text:()=>'每打完一层点“'+($('r23next')?.textContent.trim()||'›')+'”。点中间可以跳到任意一层。',go:()=>{r73Floor(1);r73Tab(0)}},
 {g:'进镜牢后',sel:['.r14page .packChoice.chosen','.r77page .r77main'],title:'这一层走哪个卡包',text:'最上面的是推荐卡包。游戏里没刷到它，就点你刷到的那个，后面的路线会跟着变。',go:()=>{r73Floor(1);r73Tab(0)}},
 {g:'进镜牢后',sel:['.r14page[aria-label="卡包"] .r77infoBtn:not([hidden])','.r77page .r77infoBtn'],title:'卡包详情',text:'点“详情”看 Boss、专属饰品和问号事件。',go:()=>{r73Floor(1);r73Tab(0)}},
 {g:'进镜牢后',sel:'.r14nav',title:'另外几页',text:'“饰品”看这层拿什么，“商店”看买什么，“合成”看合成表。11 层以后多一个“制约”。',go:()=>{r73Floor(1)}},
 {g:'进镜牢后',sel:'#r102ScanBtn',need:'#r102ScanBtn',title:'识屏',text:'点这里打开自动识别：换层、卡包、事件、商店、苦难都会自己认。不想一直开着，就点“认一次”。只看画面，不动鼠标。',go:()=>{r73Settings(false)}},
 {g:'其他',sel:'.r77row',title:'自己做攻略',text:'点“+ 新建”自己选人格、排 15 层卡包，做好能生成分享码。别人的分享码也从这里导入。',go:()=>{r73Floor(0);r73Tab(0)}},
 {g:'其他',sel:'#settings',title:'设置和反馈',text:()=>'点「⋯」调字号、换皮肤、反馈错误，也能重看这份引导。'+(window.MD_WINDOW?'旁边的双箭头是放大窗口。':''),go:()=>{r73Settings(false);r73Floor(0);r73Tab(0)}}
];
let r73I=-1,r73Back=null,r73Steps=R73_TOUR;
function r73Close(){r73I=-1;document.getElementById('r27tour')?.remove();try{r57Compact();requestAnimationFrame(r57Compact)}catch{}state.r27TourDone=true;state.r73NewSeen=true;state.r78NewSeen=true;persist();r73Settings(false);if(r73Back!=null){const f=r73Back;r73Back=null;if(state.floor!==f)jump(f)}if(!state.floor)r73Tab(0)}
function r73Show(i){const s=r73Steps[i];if(!s)return r73Close();r73I=i;s.go();
 setTimeout(()=>{if(r73I!==i)return;const els=(Array.isArray(s.sel)?s.sel:[s.sel]).map(q=>document.querySelector(q)).filter(e=>e&&e.getClientRects().length);els[0]?.scrollIntoView?.({block:'nearest'});
  let box=document.getElementById('r27tour');if(!box){box=document.createElement('div');box.id='r27tour';document.body.appendChild(box)}try{r57Compact()}catch{}
  const z=parseFloat(document.documentElement.style.zoom)||1;box.style.zoom=z!==1?String(1/z):'';
  const rs=els.map(e=>e.getBoundingClientRect()),r=rs.length?(()=>{const l=Math.min(...rs.map(x=>x.left)),t=Math.min(...rs.map(x=>x.top)),R=Math.max(...rs.map(x=>x.right)),B=Math.max(...rs.map(x=>x.bottom));return {left:l,top:t,width:R-l,height:B-t}})():{left:innerWidth/2,top:innerHeight/3,width:0,height:0},pad=rs.length?3:0;
  const spot=`left:${Math.max(0,r.left-pad)}px;top:${Math.max(0,r.top-pad)}px;width:${Math.min(innerWidth,r.width+pad*2)}px;height:${Math.min(innerHeight,r.height+pad*2)}px`;
  const n=r73Steps.length,last=i===n-1;
  box.innerHTML=`<div class="r27spot${rs.length?'':' none'}" style="${spot}"></div><div class="r27tip"><b>${i+1} / ${n} · ${s.g?escapeHTML(s.g)+' · ':''}${escapeHTML(s.title)}</b><p>${escapeHTML(typeof s.text==='function'?s.text():s.text)}</p><div class="r27row"><button type="button" data-r73="skip">跳过引导</button>${i?'<button type="button" data-r73="prev">上一步</button>':''}<button type="button" class="r27next" data-r73="next">${last&&!(r320New&&r320On())?'完成':'下一步'}</button></div></div>`;
  const tip=box.querySelector('.r27tip'),w=Math.min(280,innerWidth-8);tip.style.width=w+'px';const h=tip.offsetHeight;
  const below=r.top+r.height+8,above=r.top-h-8,side=r.left+r.width+w+14<innerWidth;
  let top=below+h<innerHeight?below:above>4?above:side?Math.min(innerHeight-h-4,Math.max(4,r.top)):innerHeight-h-4;
  let left=side&&!(below+h<innerHeight)&&!(above>4)?r.left+r.width+10:r.left+r.width/2-w/2;
  tip.style.top=Math.max(4,Math.min(innerHeight-h-4,top))+'px';tip.style.left=Math.max(4,Math.min(innerWidth-w-4,left))+'px'},380)}
function r73Start(steps){if(document.documentElement.classList.contains('mdStrip'))return;r73Steps=(steps||R73_TOUR).filter(s=>!s.need||document.querySelector(s.need));r73Back=state.floor;r73Show(0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-r73]');if(!b)return;e.stopPropagation();e.preventDefault();const a=b.dataset.r73;if(a==='skip')r73Close();else if(a==='prev')r73Show(r73I-1);else r73Show(r73I+1)},true);
document.addEventListener('keydown',e=>{if(r73I<0)return;if(e.key==='Escape')r73Close();else if(e.key==='ArrowRight'||e.key==='Enter')r73Show(r73I+1);else if(e.key==='ArrowLeft'&&r73I>0)r73Show(r73I-1)});
window.addEventListener('resize',()=>{if(r73I>=0)r73Show(r73I)});
new MutationObserver(()=>{if(r73I>=0&&document.documentElement.classList.contains('mdStrip'))r73Close()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
{const old=renderReference;renderReference=(...a)=>{const r=old(...a);if(currentRef?.item==='settings'){const b=$('refBody');if(b&&!b.querySelector('[data-r73-start]')){b.insertAdjacentHTML('beforeend','<div class="panelCard r148more"><button type="button" class="r148act" data-r73-start="tour">重看新手引导</button></div>')}}return r}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-r73-start]');if(!b)return;e.preventDefault();r73Settings(false);setTimeout(()=>r73Start(),150)});
// ===== R82：卡包主卡合并重复提醒（用户 2026-12-13 按示意图右边定）=====
// ① 目标饰品一行：图标＋名字＋“✓ 已获得 / 还缺”（已获得也列出来，不再只列没拿的）
// ② “选”里写成“××选第N个”的事件拆成一行一个“××　→ 第 N 个”；写法不规则的保留原句
// ③ 要点里有“没××可重开”→ 卡包名旁小标签；“✓ 当前计划”→“推荐路线”
const R82_NUM={'一':1,'二':2,'三':3,'四':4,'1':1,'2':2,'3':3,'4':4};
const R82_EV=/(?:事件[：:]\s*)?([^\s，,。；;：:（）()「」]{2,10}?)(?:事件)?(?:一定|直接|建议)?选第([一二三四1-4])个(?:选项)?(（[^（）]{1,12}）)?/g;
function r82Events(text){const rows=[];const rest=String(text||'').replace(R82_EV,(m,t,n,note)=>{rows.push([t.replace(/^(事件|在)/,''),R82_NUM[n],note?note.slice(1,-1):''])
 ;return '\u0001'});const left=rest.replace(/\u0001/g,'').replace(/([，,；;。])\s*[，,；;]+/g,'$1').replace(/^[\s，,。；;：:、]+|[\s，,；;：:、]+$/g,'').replace(/[，,；;]\s*(?=[。]?$)/,'');return {rows,left:/[一-龥A-Za-z0-9]/.test(left)?left.replace(/[，,；;]$/,'。'):''}}
const R82_ALIAS={'鸡腿':'火热多汁琵琶腿','鸡酱':'探戈鸡酱料'};
// 要点里明说“要有 / 要拿 / 必拿 / 都拿”的本包饰品也放进目标行（例：烧震 2F“离开前要有鸡腿＋鸡酱”）
function r82Said(pack,text){const gifts=(PACKAGE_INFO[pack]?.gifts||[]).map(canonical),out=[];
 for(const s of String(text||'').split(/[。；;]/)){if(!/要有|要拿|必拿|都拿/.test(s)||/不是刚需|不强求|随缘/.test(s))continue;
  for(const g of gifts)if(s.includes(g))out.push(g);for(const [a,g] of Object.entries(R82_ALIAS))if(s.includes(a)&&gifts.includes(g))out.push(g)}
 return out}
function r82GoalRow(pack,said){const targets=[...new Set([...(said||[]),...packPreviewTargets(pack).filter(n=>!r109Drop(n))])],told=r125Said(pack),parts=r125Parts(pack,told).filter(n=>!r109Drop(n));
 const all=[...new Set([...told,...parts,...targets])];if(!all.length)return '';const eco=pack==='经济卡包',max=eco?3:Math.max(4,new Set([...told,...parts]).size);if(eco)all.sort((a,b)=>got(a)-got(b)); /* 用户 2026-12-24：经济卡包只列 3 件（没拿的在前），其余点“…”看 */
 return '<div class="r82goal"><div class="r82gifts">'+all.slice(0,max).map(n=>{const g=got(n);const obs=state.r12Prediction.includes(canonical(n));return `<span class="r82g${g?' got':''}" title="${escapeHTML(n)}"${obs?'':` data-owned-gift="${escapeHTML(n)}" role="button" tabindex="0" aria-pressed="${g}"`}><span class="r82gi">${giftImage(n)}</span><span class="r82gt"><b>${escapeHTML(n)}</b></span></span>`}).join('')+(all.length>max?r58GiftMore(pack):'')+'</div></div>'}
{const old=r58PackLayout;r58PackLayout=function(...a){const r=old.apply(this,a);try{
 const m=document.querySelector('#sheetBody .r58main');if(!m||m.dataset.r82)return r;m.dataset.r82='1';const pack=m.dataset.pack;
 const em=m.querySelector('.r58head > em');if(em&&em.textContent.trim()==='✓ 当前计划'){const sw=Boolean(document.querySelector('#sheetBody .r58shift'));em.textContent=sw?'已改选':'推荐';if(!sw)em.classList.add('r82plan')}
 const card=m.querySelector('.r54card'),cardText=card?.textContent||'',said=r82Said(pack,cardText);
 const prev=m.querySelector('.r58giftpreview'),goal=r82GoalRow(pack,pack==='经济卡包'?ECONOMY_CARD_TARGETS:['burnVideo','middleTeam'].includes(state.team)&&pack==='地狱鸡'?Object.values(R82_ALIAS):said);
 if(goal){if(prev)prev.outerHTML=goal;else m.querySelector('.r58head')?.insertAdjacentHTML('afterend',goal)}
 const inRow=new Set([...m.querySelectorAll('.r82g')].map(x=>x.title));let redo='';
 if(card){for(const p of [...card.querySelectorAll('.r54l')]){const b=p.querySelector(':scope > b'),s=p.querySelector(':scope > span');if(!b||!s||b.textContent==='⚠')continue;
   let t=s.textContent;const rm=t.match(/[（(]?没[^，,。；;（）()]{0,8}?(?:就|可以|可)(?:考虑)?重开[）)]?/);
   if(rm&&!redo){redo=rm[0].replace(/^[（(]|[）)]$/g,'').replace(/可以考虑|考虑|可以/,'可').replace(/^没有?(?=可|就)/,()=>/鸡酱/.test(t)?'没鸡酱':'没拿到');
    t=t.replace(rm[0],'').replace(/（\s*）|\(\s*\)/g,'').replace(/[，,]\s*([；;。])/g,'$1').replace(/[，,；;]\s*([。]?)$/,'$1');}
   // “离开前要有A＋B”——A、B 都已在目标行里就删掉这一句
   t=t.replace(/离开前要有([^。；;，,]+)[。；;，,]?/,(all,g)=>g.split(/[＋+、和]/).every(x=>inRow.has(R82_ALIAS[x.trim()]||canonical(x.trim())))?'':all).trim();
   t=t.replace(/(?:[一二三四两\d]件)?都拿[：:]([^。；;]+)[。；;]?/,(all,g)=>g.split(/[、＋+和]/).every(x=>inRow.has(canonical(x.trim())))?'':all).trim();
   if(!t){p.remove();continue}if(t!==s.textContent)s.textContent=t;
   const ev=r82Events(t);if(!ev.rows.length)continue;
   const rows=ev.rows.map(([title,n,note])=>`<p class="r82ev"><span>${escapeHTML(title)}</span><b>→ 第 ${n} 个</b>${note?`<small>${escapeHTML(note)}</small>`:''}</p>`).join('');
   if(ev.left){s.textContent=ev.left;p.insertAdjacentHTML('afterend',rows)}else p.outerHTML=rows}}
 if(pack==='不思观望'){
  const s=SOLO()?.support?.find(x=>x.key==='poiseRupture');
  if(s&&r26Count(s.key)<s.need&&em)em.textContent=(r53Choice(state.floor)||r26NSMode()==='yes')?'手选 · 未达建议人数':'未达建议人数';
 }
 if(!redo&&state.team==='burnVideo'&&state.floor===2&&pack==='地狱鸡')redo='没鸡酱可重开';
 if(redo)m.querySelector('.r58head > em')?.insertAdjacentHTML('afterend',`<span class="r82redo">${escapeHTML(redo)}</span>`);
 }catch(err){console.error(err)}return r}}
// ===== R84：玩法页“速读”三行（用户 2026-12-13 选方案 A）：三行都从作者原文里挑、缩短，不新编；原文全部收进“▸ 详细说明”=====
const R84_QUICK={/*R227<*/
 gyCharge:[["核心","黑唐、黑玛、黑箱、黑良、黑宝；6人再加改衣罗"],["站位","黑唐 1 号位，2 号位推荐黑玛"],["注意","黑宝至少留 1 个二技能，全换会丢充能"]],/*>R227*/
 gyWedge:[["核心","楔子三人、黎明虫；7人加尤娜浮，6人加lccb良"],["站位","楔子奥 1 号位"],["后台","凑满 10 个以上破裂或呼吸人格，走不思观望"]],
 gyPoise:[["核心","君主宝、酒辛、惜春玛、蛇罗、蛇默；补位先马箱"],["站位","君主宝 1 号位，惜春玛 6 号位"],["后台","编满 10–12 个破裂或呼吸人格，走不思观望"]],
 burnVideo:[["核心","三黎明拿翼形蜡烛，三拇指触发雪茄"],["路线","2 层地狱鸡争取火热多汁琵琶腿、探戈鸡酱料；中段走 2 号线、教材、LCB 体检"],["注意","时杀靠后，磨血战速决"]],
 wedgeVideo:[["核心","3 楔子＋2 呼吸＋2 震颤；LCCB 良可兼两项"],["饰品","三楔子拿白色领巾；有黑色三角帽再去血腥味"],["注意","楔子奥三技能单币，高层多留二技能"]],
 crimsonRing:[["核心","红派四人齐上，配环指父辈、子辈"],["1号位","速攻用环指父辈；红神辛需两回合变身"],["路线","优先 2 号线、影织斗笠；9–10 层走 W 列车"]],
 noirCharge:[["核心","前场充能、震颤各凑 5 人"],["补位","充能补环指父女或 W 夫；震颤补黎明或拇指"],["路线","中段优先 2 号线；9–10 层走 W 列车和时杀"]],
 middleTeam:[["核心","中指奥、夫、玛、辛、堂凑 5 流血，主力拿双槽"],["路线","中段走 2 号线、深夜清扫复刻；后段拿中指规矩"],["注意","敌人混乱或全用非攻击技能时，我方打不出反击。能拼赢就用攻击技能"]],
 poiseRuptureTeam:[["核心","蛇罗、君主宝、醉辛、惜春；六人队惜春放第 6 位"],["后台","走不思观望时凑 12 呼破，满加伤并解负面"],["注意","惜春后黛玉追击，可能抢君主宝红币"]],
 pinkyVideo:[["开局","先观测赤红纠缠的蜘蛛巢，防止队友复活"],["核心","蜘蛛巢成员够时，后排退场后拿撕裂而出之蝶"],["打法","第 2 回合末攒到 50 层地彗星刀，放强化三技能"]],
 crimsonSinclair:[["开局","观测宅邸模型八音盒，防首回合混乱"],["核心","饥饿满 100 后用转换出的三技能变身，别用 EGO 或闪避替掉它"],["注意","缺充能拿再来一杯！和电击斧；首层困难改伪单通"]],
 jeongIshmael:[["核心","最左槽定组札颜色；满 5 层用光斩，可全换三技能"],["开局","观测八音盒和霜冻足迹材料，首层合霜冻足迹"],["后台","含主位凑 10 沉沦，吃满乌云"]],
 noirHonglu:[["开局","观测宅邸模型八音盒"],["核心","前两回合各打完三技能 → 第三回合倾听时刻，二、三技能各重投指定硬币。商店换技时留一技能"],["注意","缺充能时，不思观望和血魔包二选一"]],
 noirYisang:[["开局","观测宅邸模型八音盒"],["核心","再来一杯！维持充能；8 名子弹人格合亡命之徒"],["注意","充能不足时，不思观望和血魔包二选一"]],
 noirIshmael:[["开局","必定观测宅邸模型八音盒，防混乱"],["核心","迅捷攒满 12 层加速针，三技能变强化大招"],["注意","容易断气：凑 10 呼破，凑不够拿自由通行券"]],
 wildHeathcliff:[["核心","八音盒＋折射玻璃管合狂风呼啸的山丘，每回合放强化三技能"],["后台","10 沉沦吃满乌云；首层合霜冻足迹"],["注意","11 层前留二技能清杂，全换三技能怕麻痹"]],
 wedgeOutis:[["核心","有胜机可在回合开始解除混乱，省下八音盒"],["开局","优先观测白瓷砚滴"],["注意","回复弱，三技能单币；留二技能，走时杀"]],
 drunkenSinclair:[["开局","必定观测宅邸模型八音盒，防混乱"],["核心","第 1 回合弃掉三技能攒小酌（真），第 3 回合放醉睡浪浪"],["注意","有醉睡浪浪就先打它，别先用别的三技能耗掉精神觉醒"]],
 despairRodion:[["核心","保持常态正位"],["后台","含主位凑 10 沉沦；观测八音盒和霜冻足迹材料"],["注意","留忧郁一技能回复；难包打不过改伪单通"]]
};
function r84Quick(){const ul=document.querySelector('#sheetBody .r14page .r21quick');if(!ul||ul.closest('.r84more'))return;const q=R84_QUICK[state.team]?.map(x=>x.slice());if(!q)return;
 if(state.team==='burnVideo'&&state.burnLineup!=='dawn')q[0][1]=state.burnLineup==='thumb'?'拇指辛换黎明辛，拇指罗站首位；不用蜡烛，核对 8 弹药':'补烧伤和震颤各 1 人；拿蜡烛后核对前场各 5 人';
 if(state.team==='pinkyVideo'&&state.r20Pinky==='few'){q[0][1]='真单通不用观测赤红纠缠的蜘蛛巢';q[1][1]='无牺牲位，不按全灭拿蝶的路线走';q[2][1]='地慧星刀叠层较慢，可考虑水中月'};
 const card=ul.closest('.panelCard')||ul.parentElement,title=card.querySelector(':scope > b');
 const dl=document.createElement('dl');dl.className='r84quick';dl.innerHTML=q.map(([k,v])=>`<dt>${escapeHTML(k)}</dt><dd>${escapeHTML(v)}</dd>`).join('');
 const det=document.createElement('details');det.className='r84more';det.open=!!window.__r84open;det.addEventListener('toggle',()=>{window.__r84open=det.open});det.innerHTML=`<summary>展开玩法细节</summary>`;
 if(title){title.firstChild&&title.childNodes.length===1&&/^玩法 · /.test(title.textContent)&&(title.textContent=title.textContent.replace(/^玩法 · (.+)$/,'$1 · 速读'))}
 ul.replaceWith(det);det.appendChild(ul);det.before(dl);
 const vid=card.querySelector(':scope > .r26video');if(vid)card.appendChild(vid);
 // 方案 A：“换技能”“推荐 E.G.O”也默认收起，点开后记住
 window.__r84se=window.__r84se||{};card.querySelectorAll('.r38se details').forEach((d,i)=>{d.open=!!window.__r84se[i];d.addEventListener('toggle',()=>{window.__r84se[i]=d.open})})}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r84Quick()}catch(err){console.error(err)}return r}}
window.MD_TOUR=Object.freeze({start:()=>r73Start(),close:()=>r73Close(),done:()=>!!state.r27TourDone});
/* R132（用户 2026-12-21）：只有新玩家弹引导；以前看过、跳过或用过旧版本的都不再弹。新玩家没看完就关掉的，下次接着弹。网址加 ?tour=new 可直接看（演示用） */
{const seen=state.r27TourDone||state.r73NewSeen||state.r78NewSeen,q=location.search;if(!seen&&!state.r38SeenVer)state.r132New=true;
 if(/[?&]tour=new(?![a-z])/.test(q))setTimeout(()=>{if(r73I<0)(window.MD_TOUR_FIRST||r73Start)()},900);
 else if(!seen&&state.r132New){persist();if(!/[?&](library|team|resume|cg)=/.test(q)){const go=()=>{if(document.getElementById('r75'))return setTimeout(go,400);if(r73I<0&&!state.r27TourDone)(window.MD_TOUR_FIRST||r73Start)()};setTimeout(go,900)}}}
// ===== R92（1.15，用户选 A＋C）：整窗搜索——页签（全部 / 饰品 / 合成 / 卡包 / 事件 / 人格，带数量）、体系 / 等级筛选、结果写全（图标 等级 体系 价格 效果 升级）、合成页签（按体系，本队排第一，卡包主题分组，已有素材打勾） =====
// 数据：search-data.js（tools/gen-search-data.cjs：价格、升级 + / ++、合成配方、支援被动补全）。代码副本 tools/migrations/r92-search.js.txt
const R92D=window.MD_SEARCH_DATA||{gifts:{},fusion:[]};
const R92_KWS=['烧伤','流血','震颤','破裂','沉沦','呼吸','充能'],R92_TIERS=['I','II','III','IV'];
const R92_TABS=[['all','全部'],['gift','饰品'],['fusion','合成'],['pack','卡包'],['boss','Boss'],['event','事件'],['id','人格']];
const r92S={tab:'all',kw:'',tier:'',q:'',more:{},risk:'',fl:''};
// R93：Boss 页签（风险等级 / 楼层筛选，不输入也列全部）
const R93_FLS=[['1-5','1–5 层'],['6-10','6–10 层'],['11-15','11–15 层']];
function r93FindBoss(q){const V=window.MD_BOSS_VIEW;if(!V)return [];const [a,b]=(r92S.fl||'0-99').split('-').map(Number);
 return V.index().list.filter(g=>(!r92S.risk||(r92S.risk==='人类'?!g.risk:g.risk===r92S.risk))&&(!r92S.fl||g.hi&&g.lo<=b&&g.hi>=a)&&(!q||g.search.includes(V.nk(q))))}
function r93Boss(g){const V=window.MD_BOSS_VIEW;return `<button type="button" class="r92row r93brow" data-mdboss="${escapeHTML(g.id)}">${g.img?`<img src="${escapeHTML(g.img)}" alt="" loading="lazy">`:''}<span><b>${escapeHTML(V.cleanName(g.cn))}${g.risk?` <i class="r75riskTag">${escapeHTML(g.risk)}</i>`:''}</b><small>${escapeHTML([V.floorText(g),V.weak(g.id,true),g.packs.length?'卡包 '+g.packs.length+' 个':''].filter(Boolean).join(' · '))}</small></span></button>`}
const r92Kb=n=>{const en=window.MD_KB_EN?.[n];return (en&&window.MD_KB_GIFTS?.[en])||null};
const r92Hi=s=>escapeHTML(s).replace(/⟦/g,'<mark>').replace(/⟧/g,'</mark>');
const r92N=s=>r54Norm(s).replace(/[【】\[\]]/g,'');
let r92Gifts=null;
function r92GiftRows(){if(r92Gifts)return r92Gifts;
 r92Gifts=Object.entries(window.MD_KB_GIFTS||{}).map(([en,k])=>{const x=R92D.gifts[k.cn]||{};return {name:k.cn,en,tier:k.tier||'',kw:k.keyword||'',type:k.type||'',packs:k.packs||'',eff:k.effect||'',cost:x.c||0,sin:x.s||'',up:x.u||null,ud:!!x.ud,n:r92N(k.cn),ne:r92N(en),nf:r92N(k.effect||'')}});
 const seen=new Set();r92Gifts=r92Gifts.filter(g=>!seen.has(g.name)&&seen.add(g.name));return r92Gifts}
function r92TeamKw(){try{return r29TeamKw().filter(k=>R92_KWS.includes(k))}catch{return []}}
// 合成：k = 体系配方（要同体系人格）；t = 卡包主题配方（不受体系限制）
const r92FuKw=f=>f.k||r92Kb(f.o)?.keyword||'';
function r92FuNote(f){if(f.t)return '<span class="r92ok">卡包限定合成，不受体系限制</span>';const t=r92TeamKw();
 return t.includes(f.k)?`<span class="r92ok">本队是${escapeHTML(f.k)}，可以合</span>`:`<span class="r92warn">需要 5 个同体系人格，本队${t.length?'是'+escapeHTML(t.join('、'))+'，':''}一般不合</span>`}
const r92Pass=(kw,tier)=>(!r92S.kw||kw===r92S.kw)&&(!r92S.tier||tier===r92S.tier);
function r92FindGifts(q){const list=r92GiftRows().filter(g=>r92Pass(g.kw,g.tier));if(!q)return list;
 return list.map(g=>{const r=g.n===q||g.ne===q?0:g.n.startsWith(q)||g.ne.startsWith(q)?1:g.n.includes(q)||g.ne.includes(q)?2:g.kw&&r92N(g.kw)===q?2.5:g.nf.includes(q)?3:9;return {g,r}}).filter(x=>x.r<9).sort((a,b)=>a.r-b.r).map(x=>x.g)}
function r92FindFusion(q){return R92D.fusion.filter(f=>(!q||[...f.i,f.o,f.k||f.t].some(n=>r54Norm(n).includes(q))))}
function r92FindPacks(q){const rows=(r54Catalog??=r54SearchIndex()).packs;return q?r54Matches(rows,q):rows}
function r92FindIds(q){const rows=(r54Catalog??=r54SearchIndex()).identities;if(!q)return rows;
 const hit=r54Matches(rows,q);const extra=rows.filter(r=>!hit.includes(r)&&r54Norm((r92Sup(r.wiki)||[])[0]||'').includes(q));return [...hit,...extra]}
let r92SupM=null;function r92Sup(w){if(!r92SupM){const key=s=>String(s).normalize('NFC').replace(/::\s+/g,'::').replace(/\s*【\s*/g,'【').replace(/\s*】\s*/g,'】').replace(/:\s*【/g,':【').replace(/\s+/g,' ').trim();r92SupM={key,m:new Map(Object.entries(window.MD_SUPPORT_PASSIVES||{}).map(([k,v])=>[key(k),v]))}}return r92SupM.m.get(r92SupM.key(w))}
// ---- 一行行渲染 ----
const r92Chip=(n,cls='')=>`<button type="button" class="r92chip${got(n)?' r92have':' r92no'}${cls}" data-r92jump="${escapeHTML(n)}" title="${got(n)?'已登记拥有 · ':''}点一下跳到这件饰品">${giftImage(n)}<span>${got(n)?'✓ ':''}${escapeHTML(n)}</span></button>`;
function r92UpLine(t){if(!t)return '';const parts=[...t.matchAll(/⟦([^⟧]*)⟧/g)].map(m=>m[1]);return parts.length&&!/^数值变化/.test(t)&&parts.join('').length<70?parts.map(p=>'<mark>'+escapeHTML(p)+'</mark>').join('、'):r92Hi(t)}
function r92GiftFus(n){const out=[];for(const f of R92D.fusion){if(f.o===n)out.push(`<span class="r92fl">由 ${f.i.map(x=>`<a data-r92jump="${escapeHTML(x)}">${escapeHTML(x)}</a>`).join('＋')} 合成 ${r92FuNote(f)}</span>`);
  else if(f.i.includes(n))out.push(`<span class="r92fl">＋${f.i.filter(x=>x!==n).map(x=>`<a data-r92jump="${escapeHTML(x)}">${escapeHTML(x)}</a>`).join('＋')} → <a data-r92jump="${escapeHTML(f.o)}">${escapeHTML(f.o)}</a> ${r92FuNote(f)}</span>`)}
 return out.length?'<div class="r92fu"><i>合成</i>'+out.join('')+'</div>':''}
function r92Gift(g){const meta=[g.tier?g.tier+'级':'',g.kw?'':'无体系',g.cost?'价格 '+g.cost:'',g.type==='卡包限定'&&g.packs?'卡包限定：'+g.packs:''].filter(Boolean);
 return `<div class="r92g${got(g.name)?' r92have':''}" data-r92g="${escapeHTML(g.name)}">${giftImage(g.name)}<div class="r92gb"><div class="r92gh"><b>${escapeHTML(g.name)}</b>${got(g.name)?'<span class="r92got">✓ 已有</span>':''}${g.kw?`<span class="r92kw r92k-${R92_KWS.indexOf(g.kw)}">${escapeHTML(g.kw)}</span>`:''}<small>${escapeHTML(meta.join(' · '))}</small><button type="button" class="r92det" data-r92det="${escapeHTML(g.name)}">详情 ›</button></div>
 ${r159Short(g.name)?'<div class="r92eff zb">'+r159Html(g.name,{up:g})+'</div>':'<p class="r92eff">'+escapeHTML(g.eff)+'</p>'}${g.up&&!r159Short(g.name)?`<p class="r92up"><i>+</i>${r92UpLine(g.up[0])}${g.up[1]?`<i>++</i>${r92UpLine(g.up[1])}`:''}${g.ud?'<small>（零协会没有，按 wiki 数值）</small>':''}</p>`:''}${r92GiftFus(g.name)}</div></div>`}
function r92FuRow(f){return `<div class="r92f">${f.i.map(n=>r92Chip(n)).join('<span class="r92plus">＋</span>')}<span class="r92arrow">→</span>${r92Chip(f.o,' r92out')}<div class="r92fn">${f.t?'':`<span class="r92kw r92k-${R92_KWS.indexOf(f.k)}">${escapeHTML(f.k)}</span>`}${r92FuNote(f)}<small>${f.i.filter(got).length}/${f.i.length} 件素材已有</small></div></div>`}
function r92Pack(p){const gifts=window.MD_KB_PACK_GIFTS?.[p.name]||[],src=packIcon(p.name);return `<button type="button" class="r92row" data-r92open="searchPack" data-key="${escapeHTML(p.name)}">${src?`<img src="${escapeHTML(src)}" alt="" loading="lazy">`:''}<span><b>${escapeHTML(p.name)}</b><small>${p.floors?'困难 / 极限楼层 '+escapeHTML(p.floors)+' · ':''}专属饰品 ${gifts.length} 件${gifts.length?'：'+escapeHTML(gifts.slice(0,4).join('、'))+(gifts.length>4?'…':''):''}</small></span></button>`}
function r92Id(r){const v=r92Sup(r.wiki),img=window.MD_IDENTITY_IMG?.[r.wiki],t=v?String(v[2]||v[1]):'';return `<button type="button" class="r92row" data-r92open="searchIdentity" data-key="${escapeHTML(r.wiki)}">${img?`<img src="${escapeHTML(img)}" alt="" loading="lazy">`:''}<span><b>${escapeHTML(r.name)}</b><small>${v?'后台被动「'+escapeHTML(v[0])+'」'+(v[3]?'（'+escapeHTML(v[3])+'）':'')+'：'+escapeHTML(t.slice(0,60))+(t.length>60?'…':''):'后台被动：资料暂缺'}</small></span></button>`}
// ---- 合成页签（方案 C） ----
function r92FusionTab(list,q){const team=r92TeamKw(),open=new Set(q||r92S.kw||r92S.tier?R92_KWS:team);
 const kws=[...team,...R92_KWS.filter(k=>!team.includes(k))];let h='';
 for(const k of kws){const rows=list.filter(f=>f.k===k);if(!rows.length)continue;
  h+=`<details class="r92grp"${open.has(k)?' open':''}><summary><span class="r92kw r92k-${R92_KWS.indexOf(k)}">${k}</span> ${rows.length} 条${team.includes(k)?' · <b>本队体系</b>':''}</summary>${rows.map(r92FuRow).join('')}</details>`}
 const themes=[...new Set(list.filter(f=>f.t).map(f=>f.t))];
 if(themes.length)h+=`<h4 class="r92th">卡包主题（卡包限定合成，不受体系限制）</h4>`+themes.map(t=>{const rows=list.filter(f=>f.t===t),src=packIcon(t);return `<details class="r92grp"${q?' open':''}><summary>${src?`<img class="r92pi" src="${escapeHTML(src)}" alt="">`:''}${escapeHTML(t)} ${rows.length} 条</summary>${rows.map(r92FuRow).join('')}</details>`}).join('');
 return h||'<p class="minor">没有符合的合成配方。</p>'}
// ---- 整体 ----
function r92Render(){if(r92S.tab!=="gift")r92S.kw=r92S.tier="";if(r92S.tab!=="boss")r92S.risk="";if(r92S.tab!=="boss"&&r92S.tab!=="pack")r92S.fl="";const box=$('r92s');if(!box||box.hidden)return;const q=r92N(r92S.q).replaceAll('无慈悲者','无法去爱');
 const filt=!!(r92S.kw||r92S.tier); // 体系 / 等级筛选只对饰品、合成
 const res={gift:r92FindGifts(q),fusion:r92FindFusion(q),pack:filt?[]:r92FindPacks(q),boss:filt?[]:r93FindBoss(q),event:!filt&&q.length>=2?r40Find(r92S.q).list:[],id:filt?[]:r92FindIds(q)};
 const cnt={gift:res.gift.length,fusion:res.fusion.length,pack:res.pack.length,boss:res.boss.length,event:res.event.length,id:res.id.length};cnt.all=q||filt?Object.values(cnt).reduce((a,b)=>a+b,0)-(q?0:cnt.boss):0;
 const isB=r92S.tab==='boss';box.querySelector('.r92fil').hidden=r92S.tab!=='gift';box.querySelector('.r93bfil').hidden=!isB;box.querySelector('.r92team').style.display=r92S.tab!=='gift'?'none':'';
 box.querySelectorAll('[data-r93risk]').forEach(b=>b.classList.toggle('on',b.dataset.r93risk===r92S.risk));box.querySelectorAll('[data-r93fl]').forEach(b=>b.classList.toggle('on',b.dataset.r93fl===r92S.fl));
 box.querySelector('.r92tabs').innerHTML=R92_TABS.map(([k,t])=>`<button type="button" role="tab" aria-selected="${r92S.tab===k}" class="${r92S.tab===k?'on':''}" data-r92tab="${k}">${t}<small>${k==='all'&&!cnt.all||k==='event'&&q.length<2?'':cnt[k]}</small></button>`).join('');
 box.querySelectorAll('[data-r92kw]').forEach(b=>b.classList.toggle('on',b.dataset.r92kw===r92S.kw));box.querySelectorAll('[data-r92tier]').forEach(b=>b.classList.toggle('on',b.dataset.r92tier===r92S.tier));
 const team=r92TeamKw(),cg=r129();box.querySelector('.r92team').innerHTML=(team.length?`本队体系：<b>${escapeHTML(cg?cg.kws().map(x=>`${x.k} ${x.n} 名`).join('、'):team.join('、'))}</b>`:'本队没有固定体系')+(filt?' · 仅筛选饰品 <button type="button" data-r92clear>清除筛选</button>':'');
 const cap=(k,n)=>r92S.more[k]?n*20:n;
 const more=(k,list,n)=>list.length>cap(k,n)?`<button type="button" class="r92more" data-r92more="${k}">显示全部（共 ${list.length}）</button>`:'';
 const evHTML=list=>list.map(e=>`<div class="r32one r40one"><b class="r40t">${escapeHTML(e.t||'问号事件')}</b><small class="r40p">${e.p.length?'卡包：'+escapeHTML(e.p.join('、')):'通用问号事件'}</small>${e.o.map(o=>r40Opt(o,q)).join('')}</div>`).join('');
 let h='';const T=r92S.tab;
 const r245CurPack=()=>state.floor>0?activePack():'';
 const r245RecKey='md-r92-recent';
 const r245GetRec=()=>{try{const a=JSON.parse(localStorage.getItem(r245RecKey)||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.trim()).slice(0,5):[]}catch{return []}};
 const r245AddRec=s=>{s=String(s||'').trim().slice(0,30);if(s.length<2)return;const a=[s,...r245GetRec().filter(x=>x!==s)].slice(0,5);try{localStorage.setItem(r245RecKey,JSON.stringify(a))}catch{}};
 const r245PackEv=p=>{const ev=window.MD_BOSS_VIEW?.packEvents?.(p);if(!ev)return '';
  if(ev.list?.length)return `<div class="r245bar"><b>📍 本层「${escapeHTML(p)}」问号事件</b><small>共 ${ev.list.length} 个 · 输入 2 字可搜全库</small></div>`+ev.list.map(e=>`<div class="r32one r40one"><b class="r40t">${escapeHTML(e.t||'问号事件')}</b>${e.o.map(o=>r40Opt(o,'')).join('')}</div>`).join('');
  if(ev.noEv)return `<p class="r92hint">本层「${escapeHTML(p)}」没有专属问号事件，问号事件来自通用事件池。输入至少 2 个字可搜通用事件。</p>`;
  return ''};
 const r245Clr=box.querySelector('.r92clr');if(r245Clr)r245Clr.hidden=!r92S.q;
 if(T==='all'){if(!q&&!filt)h='<p class="r92hint">输入几个字搜饰品、合成、卡包、Boss、事件、人格（名字、效果、选项都能搜），或点上面的体系 / 等级按钮直接看饰品。<br>“合成”“Boss”页签不用输入，直接看全部。</p>';
  else{const sec=(k,t,list,render,n)=>list.length?`<section class="r92sec"><h4>${t} <small>${list.length}</small>${list.length>n?` <button type="button" data-r92tab="${k}">看全部 ›</button>`:''}</h4>${list.slice(0,n).map(render).join('')}</section>`:'';
   h=sec('gift','饰品',res.gift,r92Gift,4)+sec('fusion','合成',res.fusion,r92FuRow,3)+sec('pack','卡包',res.pack,r92Pack,4)+(q?sec('boss','Boss',res.boss,r93Boss,4):'')+(res.event.length?`<section class="r92sec"><h4>事件 <small>${res.event.length}</small>${res.event.length>3?' <button type="button" data-r92tab="event">看全部 ›</button>':''}</h4>${evHTML(res.event.slice(0,3))}</section>`:'')+sec('id','人格',res.id,r92Id,4)||'<p class="minor">没找到，换几个字试试。</p>'}}
 else if(T==='gift')h=(res.gift.length?'<div class="r245grid">'+res.gift.slice(0,cap('gift',40)).map(r92Gift).join('')+'</div>':'')+more('gift',res.gift,40)||'<p class="minor">没有符合的饰品。</p>';
 else if(T==='fusion')h=r92FusionTab(res.fusion,q);
 else if(T==='pack')h=filt?'<p class="minor">卡包不按体系 / 等级筛选，先清除筛选。</p>':(res.pack.length?'<div class="r245grid">'+res.pack.slice(0,cap('pack',60)).map(r92Pack).join('')+'</div>':'')+more('pack',res.pack,60)||'<p class="minor">没有符合的卡包。</p>';
 else if(T==='boss')h=filt?'<p class="minor">Boss 不按体系 / 等级筛选，先清除筛选。</p>':(res.boss.slice(0,cap('boss',60)).map(r93Boss).join('')+more('boss',res.boss,60))||'<p class="minor">没有符合的 Boss。</p>';
 else if(T==='event')h=filt?'<p class="minor">事件不按体系 / 等级筛选，先清除筛选。</p>':q.length<2?(r245CurPack()?r245PackEv(r245CurPack()):'')||'<p class="r92hint">输入至少 2 个字（选项、事件名、饰品名都能搜）。</p><div class="r245chips"><span>热门事件词</span>'+['探戈','魔弹','绝望','锯齿'].map(w=>`<button type="button" data-r245q="${w}">${w}</button>`).join('')+'</div>':evHTML(res.event.slice(0,cap('event',10)))+more('event',res.event,10)||'<p class="minor">没找到事件。</p>';
 else if(T==='id')h=filt?'<p class="minor">人格不按体系 / 等级筛选，先清除筛选。</p>':(res.id.length?'<div class="r245grid">'+res.id.slice(0,cap('id',40)).map(r92Id).join('')+'</div>':'')+more('id',res.id,40)||'<p class="minor">没有符合的人格。</p>';
 if(T==='all'&&!q){const cp=r245CurPack(),rec=r245GetRec();
  h=(cp?`<div class="r245cur"><span>📍 当前第 ${state.floor} 层：<b>${escapeHTML(cp)}</b></span><div class="r245curb"><button type="button" data-r92tab="event">本包事件</button><button type="button" data-r92open="searchPack" data-key="${escapeHTML(cp)}">本包详情</button></div></div>`:'')
   +(rec.length?`<div class="r245chips"><span>最近搜过</span>${rec.map(w=>`<button type="button" data-r245q="${escapeHTML(w)}">🕒 ${escapeHTML(w)}</button>`).join('')}<button type="button" class="r245clear" data-r245clrrec="1">清空</button></div>`:'')
   +'<div id="quick95"><b>快速查阅</b>'+[
   ['gift','饰品','效果与来源','gifts/9414'],['fusion','合成','材料与配方','gifts/9283'],['pack','卡包','楼层与事件','packs/Faith_Erosion'],['boss','Boss','风险与弱点','bosses/1042'],['event','事件','选项与奖励','packs/Hell_s_Chicken'],['id','人格','技能与被动','ids/dawnofficefixersinclair']
   ].map(([k,n,t,i])=>'<button type="button" data-r92tab="'+k+'"><img alt="" src="./assets/wiki/'+i+'.png"><b>'+n+'</b><small>'+t+'</small></button>').join('')+'</div>';}
 box.querySelector('.r92res').innerHTML=packLabels(h)}
function r92Open(q){if(q==null)Object.assign(r92S,{tab:'all',q:'',kw:'',tier:'',risk:'',fl:'',more:{}});let box=$('r92s');
 if(!box){document.body.insertAdjacentHTML('beforeend',`<div id="r92s" role="dialog" aria-label="搜索" hidden><div class="r135drag" title="按住这里拖动窗口" aria-hidden="true"><i></i></div><div class="r92top"><div class="r92qwrap"><input type="search" class="r92q" placeholder="搜名称、效果或事件选项（按 / 快捷呼出）" aria-label="搜索"><button type="button" class="r92clr" aria-label="清空搜索" hidden>×</button></div><button type="button" class="r92share" title="复制当前页直达链接，可直接发群里">🔗 复制链接</button><button type="button" class="r92x" aria-label="关闭搜索">关闭</button></div>
  <div class="r92tabs" role="tablist"></div><div class="r92fil"><span>体系</span>${R92_KWS.map((k,i)=>`<button type="button" class="r92k-${i}" data-r92kw="${k}">${k}</button>`).join('')}<span>等级</span>${R92_TIERS.map(t=>`<button type="button" data-r92tier="${t}">${t}</button>`).join('')}</div><div class="r92fil r93bfil" hidden><span>风险</span>${[...(window.MD_BOSS_VIEW?.RISKS||[]),'人类'].map(r=>`<button type="button" data-r93risk="${r}">${r==='人类'?'人类 / 其他':r}</button>`).join('')}<span>楼层</span>${R93_FLS.map(([k,t])=>`<button type="button" data-r93fl="${k}">${t}</button>`).join('')}</div><div class="r92team"></div><div class="r92res" aria-live="polite"></div></div>`);
  box=$('r92s');box.querySelector('.r92q').addEventListener('input',e=>{r92S.q=e.target.value;r92S.more={};r92Render()});
  box.querySelector('.r92q').addEventListener('keydown',e=>{if(e.key==='Enter'&&r92S.q.trim().length>=2){const a=[r92S.q.trim().slice(0,30),...(JSON.parse(localStorage.getItem('md-r92-recent')||'[]')||[]).filter(x=>x!==r92S.q.trim().slice(0,30))].slice(0,5);try{localStorage.setItem('md-r92-recent',JSON.stringify(a))}catch{}}});
  box.addEventListener('click',e=>{const t=e.target;let b;
   if(t.closest('.r92clr')){r92S.q='';r92S.more={};box.querySelector('.r92q').value='';r92Render();box.querySelector('.r92q').focus();return}
   if(b=t.closest('[data-r245q]')){r92S.q=b.dataset.r245q;r92S.more={};box.querySelector('.r92q').value=r92S.q;r92Render();return}
   if(t.closest('[data-r245clrrec]')){try{localStorage.removeItem('md-r92-recent')}catch{};r92Render();return}
   if(t.closest('.r92x')){r92Close();return}
   if(r92S.q.trim().length>=2&&t.closest('[data-r92det],[data-r92open],[data-item],[data-r92jump]')){const s=r92S.q.trim().slice(0,30);try{const old=JSON.parse(localStorage.getItem('md-r92-recent')||'[]');localStorage.setItem('md-r92-recent',JSON.stringify([s,...(Array.isArray(old)?old.filter(x=>x!==s):[])].slice(0,5)))}catch{}}
   if(b=t.closest('[data-r92tab]')){r92S.tab=b.dataset.r92tab;r92S.more={};r92Render();box.querySelector('.r92res').scrollTop=0;return}
   if(b=t.closest('[data-r92kw]')){r92S.kw=r92S.kw===b.dataset.r92kw?'':b.dataset.r92kw;if(r92S.tab==='all'&&!r92S.q&&r92S.kw)r92S.tab='gift';r92S.more={};r92Render();return}
   if(b=t.closest('[data-r92tier]')){r92S.tier=r92S.tier===b.dataset.r92tier?'':b.dataset.r92tier;if(r92S.tab==='all'&&!r92S.q&&r92S.tier)r92S.tab='gift';r92S.more={};r92Render();return}
   if(b=t.closest('[data-r93risk]')){r92S.risk=r92S.risk===b.dataset.r93risk?'':b.dataset.r93risk;r92S.more={};r92Render();return}
   if(b=t.closest('[data-r93fl]')){r92S.fl=r92S.fl===b.dataset.r93fl?'':b.dataset.r93fl;r92S.more={};r92Render();return}
   if(t.closest('[data-r92clear]')){r92S.kw=r92S.tier='';r92Render();return}
   if(b=t.closest('[data-r92more]')){r92S.more[b.dataset.r92more]=1;r92Render();return}
   if(b=t.closest('[data-r92jump]')){r92Jump(b.dataset.r92jump);return}
   if(b=t.closest('[data-r92det]')){r92Close();reference(b.dataset.r92det,'gift',b.dataset.r92det);$('closeRef')?.focus({preventScroll:true});return}
   if(b=t.closest('[data-r92open]')){let kind=b.dataset.r92open;const key=b.dataset.key;r54Catalog??=r54SearchIndex();const name=kind==='searchIdentity'?r54Catalog.identities.find(r=>r.wiki===key)?.name:key;if(kind==='searchIdentity'&&window.MD_ATLAS_VIEW?.byWiki(key))kind='identityAtlas';r92Close();reference(name||key,kind,key);$('closeRef')?.focus({preventScroll:true});return}
   if(t.closest('.r92eff'))return
   if(b=t.closest('[data-item]')){const n=b.dataset.item;r92Close();reference(n,'gift',n);return}});}
 box.hidden=false;document.documentElement.classList.add('r92on');if(q!=null)r92S.q=q;box.querySelector('.r92q').value=r92S.q;r92Render();setTimeout(()=>box.querySelector('.r92q').focus(),30)}
function r92Close(){const b=$('r92s');if(b)b.hidden=true;document.documentElement.classList.remove('r92on')}
// 合成里点名字：切到“饰品”页签、搜这件、滚到它并闪一下
function r92Jump(n){r92S.tab='gift';r92S.q=n;r92S.kw=r92S.tier='';r92S.more={};const box=$('r92s');box.querySelector('.r92q').value=n;r92Render();
 const el=[...box.querySelectorAll('[data-r92g]')].find(x=>x.dataset.r92g===n);if(el){el.scrollIntoView({block:'start'});el.classList.add('r92flash');setTimeout(()=>el.classList.remove('r92flash'),1400)}}
window.MD_SEARCH_OPEN=r92Open;
(()=>{const b=$('r54sbtn');if(b){b.onclick=()=>{if($('r54search'))$('r54search').hidden=true;$('r92s')&&!$('r92s').hidden?r92Close():r92Open()};b.title='搜索：饰品、合成、卡包、事件、人格'}
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('r92s')&&!$('r92s').hidden){r92Close();e.stopPropagation();return}
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.closest?.('input,textarea,select,[contenteditable]')&&(!$('r92s')||$('r92s').hidden)){e.preventDefault();r92Open()}
 },true)})();
// ===== R104：常驻饰品合成页签 ＋ 按来源分组的可折叠核对（去评级） ＋ 换层未拿饰品提醒（默认关闭） =====
if(typeof state.r104NextWarn!=='boolean')state.r104NextWarn=false;
function r104GiftChip(n,cls=''){n=canonical(n);const own=got(n),pred=state.r12Prediction.includes(n);
 return `<button type="button" class="r104chip${own?' have':''}${cls}" data-owned-gift="${escapeHTML(n)}" ${pred?'disabled':''} aria-pressed="${own}" title="${escapeHTML(n)}${pred?'（已开局观测）':own?'（已获得，点击取消）':'（点击记录已获得）'}">${r107Img(n,true)}<span>${own?'✓ ':''}${escapeHTML(n)}</span></button>`}
function r104FuCard(f){
 return `<div class="r104fu">${f.i.map(n=>r104GiftChip(n)).join('<span class="r104op">＋</span>')}<span class="r104op">→</span>${r104GiftChip(f.o,' out')}${f.o==='虔诚'?r92FuNote(f):''}<button type="button" class="r104det" data-item="${escapeHTML(f.o)}" title="查看${escapeHTML(f.o)}详情">详情</button><div class="r104meta">${f.t?`<span class="r92kw">卡包限定：${escapeHTML(f.t)}</span>`:`<span class="r92kw r92k-${R92_KWS.indexOf(f.k)}">${escapeHTML(f.k)}</span>`}${r92FuNote(f)}<small>${f.i.filter(got).length}/${f.i.length} 素材已有</small></div></div>`}
// ===== R126：饰品页两种看法（整张列表 / 按楼层）＋筛选（还缺、合成、各等级）；内置队伍和自定义队伍共用 =====
const R126={v:(()=>{try{return localStorage.getItem('md-gift-view')==='floor'?'floor':'all'}catch{return 'all'}})(),f:'all'};
function r126View(items,tile,cls,packOf){
 const show=r182Show('all',items,x=>x.n,x=>x.have),tiles=new Map(show.map(x=>[x,tile(x)])),row=[...tiles.values()].some(h=>h.includes('r107note')),one=r228(r182Cur('all',items,x=>x.n).k),grid=a=>'<div class="'+cls+one+'">'+a.map(x=>tiles.get(x)).join('')+(row?'<i class="r107note" hidden></i>':'')+'</div>'; /* 有备注时整页都用横条，各层样式一致 */
 const bar=r182Bar('all',items,x=>x.n,x=>x.have);
 let body;if(!show.length)body='<p class="minor">'+(R182.all.need?'都拿到了。':'没有这类饰品。')+'</p>';
 else if(R126.v!=='floor')body=grid(show);
 else{const m=new Map();for(const x of show){const k=x.fl.join('、');if(!m.has(k))m.set(k,{fl:x.fl,a:[]});m.get(k).a.push(x)}
  body=[...m.values()].sort((a,b)=>(a.fl[0]||0)-(b.fl[0]||0)).map(g=>{const o=!g.fl[0],pk=o?'':packOf(g.fl[0]);return '<div class="r126floor"><b>'+(o?'开局观测':R163_AT[g.fl[0]]||'第 '+g.fl.join('、')+' 层')+'</b>'+(pk?' <small>'+escapeHTML(pk)+'</small>':'')+grid(g.a)+'</div>'}).join('')}
 return bar+body}
window.MD_GIFT_VIEW=r126View;
function r104SourceChecklist(openAll,flat){
 const skipSet=new Set((TEAM_PICKS[state.team]?.skip||[]).map(x=>canonical(x[0])));
 const rows=r17Goals().filter(x=>!skipSet.has(canonical(x.n))&&!r109Drop(x.n)).map(x=>({...x,f:r163At(x)})).filter(x=>x.f!==94).sort((a,b)=>Number(r17Met(a.n))-Number(r17Met(b.n))||a.f-b.f);
 const doneCnt=rows.filter(x=>r17Met(x.n)).length;
 const r126Tile=x=>r13Tile(x.n,got(x.n)?'已获得':r17Met(x.n)?'已用于合成':x.f===0?'开局观测':R163_AT[x.f]?R163_AT[x.f]:(state.floor&&x.f<=state.floor?'待补 · '+x.f+'F':'计划 '+x.f+'F'));
 const grid=rows.length?r126View(rows.map(x=>({...x,fl:[x.f],have:r17Met(x.n)})),r126Tile,'r16checkgrid',f=>r109Plan()[f-1]||''):'<p class="minor">当前队伍暂无整局目标饰品。</p>';
 if(flat)return `<div class="r296gh"><b>这局要收集的饰品</b><small>已获 ${doneCnt}/${rows.length}</small></div>${grid}<p class="minor">点饰品记下已拿到，点“详情”看效果和怎么拿。</p>`;
 return `<details class="r29sec r104chk"${openAll?' open':''}><summary><b>整局饰品清单</b> <small>已获 ${doneCnt}/${rows.length}</small></summary>${grid}<p class="minor">点饰品记录已获得，点「详情」看效果和获取方式。</p></details>`;
}
function r104FusionPage(){
 const teamKws=r92TeamKw();
 const fus=R92D.fusion||[];
 const cur=activePack();
 const curTheme=cur?fus.filter(f=>f.t&&r29NoSp(f.t)===r29NoSp(cur)):[];
 const allThemes=[...new Set(fus.filter(f=>f.t).map(f=>f.t))];
 const otherKws=R92_KWS.filter(k=>!teamKws.includes(k));
 const teamHtml=teamKws.map(k=>{
  const rows=fus.filter(f=>f.k===k);if(!rows.length)return '';
  return `<details class="r29sec r104grp" open><summary><b>${escapeHTML(k)} · 体系合成</b> <small>${rows.length} 条 · 本队适配</small></summary>${rows.map(r104FuCard).join('')}</details>`;
 }).join('')||'<p class="minor">当前队伍暂无固定体系合成表，可查看下方全部体系或使用顶栏 🔍 搜索。</p>';
 const curThemeHtml=curTheme.length?`<section class="r29sec r104here"><b>本层卡包限定合成 · ${escapeHTML(cur)}</b> <small>不受体系限制</small>${curTheme.map(r104FuCard).join('')}</section>`:'';
 const themeHtml=allThemes.length?`<details class="r29sec r104grp"><summary><b>卡包主题合成（全部）</b> <small>${allThemes.length} 个卡包 · 不受体系限制</small></summary>${allThemes.map(t=>{const rows=fus.filter(f=>f.t===t);return `<p class="r72g"><b>${escapeHTML(t)}</b> <small class="minor">${rows.length} 条</small></p>${rows.map(r104FuCard).join('')}`}).join('')}</details>`:'';
 const otherHtml=`<details class="r29sec r104grp"><summary><b>其他体系合成</b> <small>${otherKws.join(' / ')}</small></summary>${otherKws.map(k=>{const rows=fus.filter(f=>f.k===k);if(!rows.length)return '';return `<p class="r72g"><b>${escapeHTML(k)}</b> <small class="minor">${rows.length} 条</small></p>${rows.map(r104FuCard).join('')}`}).join('')}</details>`;
 return `<div class="r16checkhead"><b>饰品合成 · ${escapeHTML(TEAM_SHORT[state.team]||'')}</b><button data-r12-next="1" ${state.floor===15?'disabled':''}>${state.floor===15?'最终层':'下一层 →'}</button></div>${r17TrialLine()}${teamHtml}${curThemeHtml}${themeHtml}${otherHtml}${r104SourceChecklist(false)}`;
}
r16Checklist=r104FusionPage;
r27GiftsPage=()=>'<div class="panelCard r27gifts r296g">'+r104SourceChecklist(true,true)+'</div>';
function r104FloorMissing(){
 if(!state.floor||state.floor>=15)return null;
 if(document.body.classList.contains('r77on')&&window.MD_CUSTOM_GUIDE?.floorMissing){
  return window.MD_CUSTOM_GUIDE.floorMissing(state.floor);
 }
 const p=activePack();if(!p)return null;
 const skipSet=new Set((TEAM_PICKS[state.team]?.skip||[]).map(x=>canonical(x[0])));
 const extra=(state.team==='burnVideo'&&p==='地狱鸡')?['火热多汁琵琶腿','探戈鸡酱料']:[];
 const raw=[...new Set([...extra,...packPreviewTargets(p),...r17Targets(p).filter(x=>x[1]!=='B').map(x=>x[0])].map(canonical))].filter(n=>!r109Drop(n));
 const missing=raw.filter(n=>!skipSet.has(n)&&!got(n)&&!r17Met(n));
 return {pack:p,missing};
}
function r104CloseNextModal(){$('r104NextModal')?.remove()}
function r104PaintModal(){
 const m=$('r104NextModal');if(!m)return;
 const info=r104FloorMissing();
 if(!info){r104CloseNextModal();return}
 const box=m.querySelector('.r104box');if(!box)return;
 const list=info.missing;
 box.innerHTML=`<b>第 ${state.floor} 层「${escapeHTML(info.pack)}」饰品确认</b>`
  +(list.length?`<p class="minor">前往第 ${state.floor+1} 层前，以下本层需求饰品还没记录获得（点一下可直接勾上）：</p><div class="r104list">${list.map(n=>`<button type="button" class="r104chip" data-r104-tog="${escapeHTML(n)}">${giftImage(n)}<span>${escapeHTML(n)}</span></button>`).join('')}</div>`:`<p class="minor" style="color:#9be39b">本层需求饰品已全部记录 ✓</p>`)
  +`<p class="minor">可在「⋯ 设置」里随时关闭此提醒。</p><div class="r104acts"><button type="button" class="r104mute" data-r104-act="mute">关闭提醒并前进</button><button type="button" data-r104-act="stay">留在本层</button><button type="button" class="r104go" data-r104-act="go">确定，前往第 ${state.floor+1} 层</button></div>`;
}
function r104OpenNextModal(){
 r104CloseNextModal();
 document.body.insertAdjacentHTML('beforeend','<div id="r104NextModal" role="dialog" aria-modal="true" aria-label="换层饰品确认"><div class="r104box"></div></div>');
 r104PaintModal();
}
document.addEventListener('click',e=>{
 const m=$('r104NextModal');
 if(m){
  const tog=e.target.closest('#r104NextModal [data-r104-tog]');
  if(tog){
   e.preventDefault();e.stopPropagation();
   const n=tog.dataset.r104Tog;
   if(document.body.classList.contains('r77on')&&window.MD_CUSTOM_GUIDE?.toggleGot)window.MD_CUSTOM_GUIDE.toggleGot(n);
   else toggleGift(n);
   r104PaintModal();return;
  }
  const act=e.target.closest('#r104NextModal [data-r104-act]');
  if(act){
   e.preventDefault();e.stopPropagation();
   const a=act.dataset.r104Act;
   r104CloseNextModal();
   if(a==='mute'){state.r104NextWarn=false;persist();r104NextWarnPref();jump(state.floor+1)}
   else if(a==='go'){jump(state.floor+1)}
   return;
  }
  if(e.target===m){r104CloseNextModal();return}
 }
 const nb=e.target.closest('#r23next, #next, [data-r12-next]');
 if(nb&&!nb.disabled&&state.floor>=1&&state.floor<15&&state.r104NextWarn===true&&!document.documentElement.classList.contains('mdStrip')){
  const info=r104FloorMissing();
  if(info&&info.missing.length){
   e.preventDefault();e.stopImmediatePropagation();
   r104OpenNextModal();
  }
 }
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('r104NextModal')){e.stopPropagation();r104CloseNextModal()}},true);
function r104NextWarnPref(){
 const grid=document.querySelector('#refBody .r67prefsGrid');if(!grid)return;
 const on=state.r104NextWarn===true,html=`<span>换层饰品提醒</span><em>${on?'开':'关'}</em>`;
 let b=grid.querySelector('[data-r104-nextwarn]');
 if(!b){b=document.createElement('button');b.type='button';b.dataset.r104Nextwarn='1';b.title='开启后，点下一层前会提醒本层还没记录的饰品（默认关闭）';grid.appendChild(b)}
 if(b.innerHTML!==html)b.innerHTML=html;
 b.classList.toggle('on',on);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-r104-nextwarn]');if(!b)return;
 e.preventDefault();state.r104NextWarn=!(state.r104NextWarn===true);persist();r104NextWarnPref();
});
{const rb=$('refBody');if(rb&&typeof MutationObserver!=='undefined')new MutationObserver(()=>r104NextWarnPref()).observe(rb,{childList:true,subtree:true})}
const r104OldRef=renderReference;renderReference=(...a)=>{const r=r104OldRef(...a);r104NextWarnPref();return r};
// ===== R93（1.15）：Boss 单独页（boss-view.js）、路线页卡包加 Boss 一行、卡包详情加 Boss 和问号事件、搜索加 Boss 页签 =====
// 代码副本 tools/migrations/r93-boss.js.txt
function r93OpenBoss(id){const V=window.MD_BOSS_VIEW;if(!V)return;r151Return();r92Close();reference(V.cleanName(V.nameOf(id))||'Boss','mdBoss',id);$('refBody')&&($('refBody').scrollTop=0);$('closeRef')?.focus({preventScroll:true})}
// R151：从搜索点进 Boss / 卡包，返回时回到搜索结果（要在打开详情之前记下位置）
function r151Return(){const b=$('r92s');if(b&&!b.hidden)searchReturn={y:b.querySelector('.r92res').scrollTop,depth:refStack.length}}
function r93OpenPack(n){r151Return();r92Close();reference(n,'searchPack',n);$('refBody')&&($('refBody').scrollTop=0);$('closeRef')?.focus({preventScroll:true})}
// 捕获阶段处理，避免点到卡包卡片本身（选卡包）
document.addEventListener('click',e=>{const t=e.target;if(!(t instanceof Element)||t.closest('#r75'))return;let b;
 if(b=t.closest('[data-mdboss]')){e.preventDefault();e.stopPropagation();r93OpenBoss(b.dataset.mdboss);return}
 if(b=t.closest('[data-mdpack]')){e.preventDefault();e.stopPropagation();r93OpenPack(b.dataset.mdpack)}},true);
// 卡包详情由 custom-guide.js 的右上角按钮统一提供。
// ===== R94（1.15）：人格图鉴 / Boss 资料按需下载（lazy-data.js），下载完把正在看的地方重新显示 =====
// 代码副本 tools/migrations/r94-lazy.js.txt
window.addEventListener('md-lazy',()=>{try{
 if(currentRef&&['identityAtlas','mdBoss','searchPack'].includes(currentRef.kind)){const b=$('refBody'),top=b?b.scrollTop:0;renderReference();if(b)b.scrollTop=top}
 if($('r92s')&&!$('r92s').hidden)r92Render();

}catch(err){console.warn('R94',err)}});
window.addEventListener('md-lazy-fail',()=>{document.querySelectorAll('.atlas-loading,.r93loading').forEach(x=>{x.textContent='资料下载失败，请检查网络，关掉再打开一次。'})});
// ===== R95–99：导航和资料库返回 =====
if(!window.MD_WINDOW&&document.querySelector('script[src*="overlay.js"]')){
 $('r23lean').insertAdjacentHTML('afterend','<button type="button" id="home99" title="返回首页" aria-label="返回首页"><svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-width="1.85" fill="none"><path d="M2 11 12 2 22 11M5 9v12h5v-7h4v7h5V9"/></svg><span>首页</span></button>');
 $('home99').onclick=()=>{state.expanded=true;persist();location.href=location.protocol==='file:'||location.pathname.includes('/Mirror-Dungeon-Overlay/')?'./home.html':'./index.html'};
}
document.addEventListener('click',e=>{
 const b=e.target.closest('#leanPref');if(!b)return;
 $('r23lean').click();b.querySelector('em').textContent=state.r23Lean?'开':'关';b.classList.toggle('on',!!state.r23Lean);
});
let searchReturn=null;
document.addEventListener('click',e=>{
 if(e.target.closest('#r92s')&&e.target.closest('[data-r92open],[data-r92det],[data-item]')){
  searchReturn={y:$('r92s').querySelector('.r92res').scrollTop,depth:refStack.length};
 }
 if(e.target.closest('#closeRef,.r92x,#r54sbtn'))searchReturn=null;
 if(e.target.closest('#backRef')&&searchReturn&&refStack.length===searchReturn.depth+1){
  e.stopImmediatePropagation();const y=searchReturn.y;searchReturn=null;backReference();r92Open(r92S.q);$('r92s').querySelector('.r92res').scrollTop=y;
 }
},true);
const startup=new URLSearchParams(location.search);
if(startup.has('resume')||startup.has('library'))state.expanded=true;
window.addEventListener('DOMContentLoaded',()=>{
 if(startup.has('library'))r92Open('');
 const variant=startup.get('variant');
 if(variant&&startup.get('team')===state.team&&r97Rows(state.team).some(r=>r.key===variant&&!r.missing.length))r39ApplyVariant(variant);
 if(startup.has('variant')||startup.has('resume')||startup.has('library')){
  const url=new URL(location.href);for(const k of ['variant','resume','library'])url.searchParams.delete(k);
  try{history.replaceState(null,'',url.href)}catch{}
 }
});


// Opening layout only: reuse the original controls and their route handlers.
function refineOpeningLayout(){
 const page=$('sheetBody').querySelector('section[aria-label="开局 / 路线"]');
 const observation=page?.querySelector('#r12Pred0')?.closest('.panelCard');
 if(!observation||observation.classList.contains('opening-observation'))return;
 observation.classList.add('opening-observation');
 const hint=observation.querySelector(':scope > p.minor');
 if(hint)hint.textContent=trueSolo()?(state.r12Prediction.includes('赤红纠缠的蜘蛛巢')?'真单通无需蜘蛛巢。已保留原观测，请按实际情况修改。':'真单通无需蜘蛛巢。按实际观测填写空位。'):'默认已填入推荐观测。按本局实际观测填写，路线会随之更新。';
 const reset=observation.querySelector('[data-r12-default]');
 if(reset)reset.textContent='恢复推荐观测';
 const fold=page.querySelector('[data-fold="route"]'),route=page.querySelector('.r36predroute');
 fold?.classList.add('opening-route-settings');
 const lineupBar=Object.assign(document.createElement('div'),{className:'opening-lineup-summary'});
 if(fold)fold.before(lineupBar);else observation.append(lineupBar);
 const title=document.createElement('b');
 const six=fold?.querySelector('[data-r36="six:yes"]');
 const variant=document.querySelector('#r36lineup,#r12Lineup,#r12Wedge,#r20Pinky')?.selectedOptions[0]?.textContent;
 title.textContent='推荐阵容 · '+(TEAM_SHORT[state.team]||'未选队伍')+(variant?' · '+variant:'')+(six?(six.classList.contains('on')?' · 6 人 · 惜春在 6 号位':' · 5 人'):'');
 lineupBar.append(title);
 const edit=document.createElement('button');
 edit.type='button';edit.textContent='改阵容';
 edit.onclick=()=>$('sheetBody').querySelector('[data-r14-tab="0"]')?.click();
 lineupBar.append(edit);
 if(!fold)return;
 if(six){
  const row=six.closest('.r26nsrow');
  if(row.nextElementSibling?.classList.contains('r36eff'))row.nextElementSibling.remove();
  row.remove();
 }
 function relabel(selector,heading,labels){
  const buttons=[...fold.querySelectorAll(selector)];
  if(!buttons.length)return null;
  const row=buttons[0].parentElement;
  row.classList.add('opening-option-row');
  const label=row.querySelector(':scope > small')||row.previousElementSibling;
  if(label)label.textContent=heading;
  for(const btn of buttons){
   const value=btn.dataset.r26Ns||btn.dataset.r36.split(':')[1];
   btn.title=btn.textContent;
   if(labels[value])btn.textContent=labels[value];
   btn.setAttribute('aria-pressed',String(btn.classList.contains('on')));
  }
  return row;
 }
 const letter=relabel('[data-r36^="letter:"]','送达的信',{auto:'按观测',yes:'安排',no:'跳过'});
 if(letter){
  const note=document.createElement('p');
  note.className='opening-route-note';
  note.textContent=SOLO()?.letterHalf?'按观测时，有山茶花枝才安排；只有破碎的眼镜，就合未寄出的信。':SOLO()?.author==='gy'?'按观测时，有山茶花枝才安排。':'按观测时，有山茶花枝或破碎的眼镜才安排。'; /* R216、R227 */
  letter.after(note);
 }
 const ns=relabel('[data-r26-ns]','不思观望',SOLO()?.support?.some(s=>s.alt==='')?{auto:'自动判断',yes:'安排',no:'跳过'}:{auto:'自动判断',yes:'安排',no:'血魔包'});
 if(ns){
  const support=SOLO()?.support?.find(s=>s.key==='poiseRupture');
  const target=[...route?.querySelectorAll('[data-route-floor]')||[]].find(b=>b.textContent.includes('不思观望'));
  const note=document.createElement('p');
  note.className='opening-route-note';
  if(support){
 const short=r26Count(support.key)<support.need;
 note.textContent='呼吸或破裂估计 '+supportCount(support)+'。呼吸和破裂可混编，含待命，同一罪人只算一次。按攻击技能施加破裂或获得呼吸法估算，EGO 不计。'+(target?'第 '+target.dataset.routeFloor+' 层已安排。'+(short?'低于攻略建议，补人或改选本层备选。':''):(nsSkip()?'已跳过，按下方路线走。':'当前路线未安排。'));
 }
  if(state.team==='crimsonSinclair')note.textContent+=' 攻略建议 10 人，6 人可尝试。自动按 10 人判断，不足时优先血魔包（重新开园的拉·曼却领）。';
 ns.after(note);
 }
 const selected=[...fold.querySelectorAll('button.on')].map(b=>b.dataset.r26Ns?'不思观望 '+b.textContent:b.dataset.r36?.startsWith('letter:')?'送达的信 '+b.textContent:r36ShortLabel(b.textContent));
 const summary=fold.querySelector('summary span');
 summary.textContent='路线设置';
 if(selected.length){
  const meta=document.createElement('small');meta.textContent=selected.join(' · ');summary.append(meta);
 }
}
const OP_MANUAL_TEAMS=new Set(['crimsonSinclair','wildHeathcliff','wedgeOutis','drunkenSinclair']);
let opInfoTeam='',opInfoOpen=false;
function attachOperationInfo(){
 const sheet=$('sheetBody');
 if(!sheet||state.floor)return;
 if(!TEAM_IDS.includes(state.team))return;
 const lineup=sheet.querySelector('.r20lineup');
 if(!lineup||lineup.previousElementSibling?.classList.contains('operation-info'))return;
 if(state.team!==opInfoTeam){opInfoTeam=state.team;opInfoOpen=false;}
 if(r161Now()!=='xd'||SOLO()?.wip)return; /* 这条是按锈町Rusty 的打法写的；半成品队伍作者还没讲 */
 const manual=OP_MANUAL_TEAMS.has(state.team);
 const info=document.createElement('details');
 info.className='operation-info';
 info.open=opInfoOpen;
 info.innerHTML='<summary>ⓘ 操作参考</summary><div class="operation-copy"><strong>'+(manual?'偶尔手操':'操作较少')+'</strong>'+(manual?'部分战斗手动选技能或用闪避会更稳，具体看当层提示。':'成型后，多数战斗可以按 P。遇到特殊机制请看当层提示。')+'<small>按推荐打法成型后的体感，仅供参考。</small></div>';
 info.addEventListener('toggle',()=>{if(info.isConnected)opInfoOpen=info.open;});
 lineup.before(info);
}
{const render=renderSheet;renderSheet=(...args)=>{const result=render(...args);if(!state.floor){refineOpeningLayout();attachOperationInfo();}return result;};}

let r101FitTimer=0;
let r101FitMode='fit';
const R101_MODE_RANK={scale:1,narrow:2,fit:3,reset:4};
let r101Pending=false;
let r101Scale=1;
let r101Busy=false;
let r101LastOuterW=window.outerWidth||0;
let r101LastOuterH=window.outerHeight||0;
const r101NextFrame=()=>new Promise(res=>requestAnimationFrame(()=>setTimeout(res,40)));
function r107SetK(k){document.documentElement.style.setProperty('--r107k',String(k))}
async function r101ResetScale(){
 if(r101Scale===1)return 1;
 if(window.MD_WINDOW?.setAutoScale){r101Scale=await window.MD_WINDOW.setAutoScale(1);}
 else r101Scale=1;
 return r101Scale;
}
function r101MeasureNeededCss(){
 const rail=$('r14Rail');
 const pages=rail?rail.querySelectorAll('.r14page'):[];
 const pg=pages[r14Index]||pages[0];
 if(!pg)return null;
 const pr=pg.getBoundingClientRect();
 let bottom=0;
 for(const ch of pg.children){
  if(ch.offsetParent===null)continue;
  const b=ch.getBoundingClientRect().bottom-pr.top+pg.scrollTop;
  if(b>bottom)bottom=b;
 }
 const padB=parseFloat(getComputedStyle(pg).paddingBottom)||4;
 const overflowPx=pg.scrollHeight-pg.clientHeight;
 const contentBottom=overflowPx>2?Math.max(bottom,pg.scrollHeight-padB):(bottom||pg.scrollHeight-padB);
 const sheet=$('sheet'),sPadB=sheet?parseFloat(getComputedStyle(sheet).paddingBottom)||2:2;
 const neededCssH=Math.ceil(pr.top+contentBottom+padB+sPadB+10);
 const availCssH=window.innerHeight||pg.clientHeight||250;
 const chromeCssH=Math.max(0,availCssH-pg.clientHeight);
 const scrollNeedCssH=overflowPx>2?(chromeCssH+pg.scrollHeight+8):0;
 return {pg,neededCssH:Math.max(neededCssH,scrollNeedCssH),availCssH,overflowPx};
}
var r107NeedScale=!(Number(state.r107Scale)>0); /* 还没算过比例：第一次到卡包页时算 */
var r107LastMode='';
/* R148：设置 / 详情开着时后面的页面是藏起来的，量不到高度；量的一瞬间放出来再藏回去（同一帧里做完，画面上看不到） */
function r148Shown(fn){const R=$('reference'),b=$('refBody'),y=b?b.scrollTop:0,off=[];
 if(R&&!R.hidden){R.hidden=true;off.push([R,false])}
 for(let n=$('r14Rail');n&&n!==document.body;n=n.parentElement)if(n.hidden){n.hidden=false;off.push([n,true])}
 const add=off.length?['r14run','r13run'].filter(c=>!document.body.classList.contains(c)):[];document.body.classList.add(...add);
 try{return fn()}finally{document.body.classList.remove(...add);for(const [n,h] of off)n.hidden=h;if(b&&b.scrollTop!==y)b.scrollTop=y}}
async function r101FitCompactHeight(){
 {const hm=document.documentElement,md=hm.classList.contains('mdStrip')?'strip':hm.classList.contains('mdCompact')?'compact':'exp';if(md!==r107LastMode){if(r107LastMode)r107NeedScale=true;r107LastMode=md;}} /* 切模式窗口大小会变，也重新算 */
 if(!window.MD_WINDOW?.fitHeight)return;
 if(r101Busy){r101Pending=true;return;}
 if(window.outerHeight>0&&window.innerHeight>0){
  r101Scale=Math.round(Math.min(1,Math.max(0.55,window.outerHeight/window.innerHeight))*100)/100;
 }
 const h=document.documentElement;
 const exp=!h.classList.contains('mdCompact');const inCompact=!h.classList.contains('mdStrip');
 if(!inCompact){ /* R148：设置、详情、搜索打开时也用同一个比例，进出不再忽大忽小 */
  r101FitMode='scale';
  r101Busy=true;
  try{r107SetK(1);await r101ResetScale();}finally{r101Busy=false;}
  return;
 }
 const mode=r101FitMode;r101FitMode='scale';
 r101Busy=true;
 try{
  // R107：不再自动缩小整页（玩家反馈从一条框切回后开局准备页字变小）。窗口先变高，到上限后出滚动条。
  // R107e：只有楼层的「卡包」页允许整页缩小（最多到 85%），其余页面（商店、合成等）固定 100%、放不下就滚动。
  // 卡包页按当前比例直接算目标比例，不再“先恢复 100% 再缩”，避免来回抖（用户反馈商店 / 合成页抽搐）
  r107SetK(1);
  const packPage=!!state.floor&&r14Index===0;
  // R107g（用户：翻页时不要看到画面在窗口里缩放）：整页比例只在玩家改了窗口大小之后算一次（在楼层卡包页量），
  // 之后所有页面都用同一个比例，换层 / 翻页什么都不动，放不下就滚动。
  // R146（用户）：小窗口按卡包页算比例；大窗口是看开局、商店和其他页的，按最长的那一页算。两个比例分开记
  {const key=exp?'r146Big':'r107Scale';if(!(Number(state[key])>0))r107NeedScale=true;
   if(exp){r107NeedScale=true;if(Math.abs(1-r101Scale)>=0.01&&window.MD_WINDOW.setAutoScale)r101Scale=await window.MD_WINDOW.setAutoScale(1);return} /* R203（用户 2026-12-25）：大窗口不缩字，放不下就滚动 */
   const want=Math.max(.92,Number(state[key])||1); /* R148：还没重新量之前先用上次的比例，不跳回 100% */
   if(r107NeedScale&&(exp||packPage)&&window.MD_WINDOW.setAutoScale){
    r107NeedScale=false;
    if(r101Scale<0.999){r101Scale=await window.MD_WINDOW.setAutoScale(1);await r101NextFrame();}
    await new Promise(r=>setTimeout(r,160));
    let need=0,avail=0;
    r148Shown(()=>{if(exp){for(const p of document.querySelectorAll('#r14Rail .r14page'))if(p.clientHeight>40)need=Math.max(need,p.scrollHeight+window.innerHeight-p.clientHeight);avail=window.innerHeight}
    else{const mf=r101MeasureNeededCss();if(mf&&document.querySelectorAll('#r14Rail .r14page')[r14Index]?.clientHeight>40){need=mf.neededCssH+4;avail=mf.availCssH}}});
    if(!need){r107NeedScale=true;if(Math.abs(want-r101Scale)>=0.01)r101Scale=await window.MD_WINDOW.setAutoScale(want);return}
    const s=need?Math.max(.92,Math.min(1,Math.floor(avail/need*100)/100)):1; /* R203：小窗口最多缩到 92%（以前 85%，字太小） */
    state[key]=s;persist();
    if(s<0.999){r101Scale=await window.MD_WINDOW.setAutoScale(s);}
   }else if(Math.abs(want-r101Scale)>=0.01&&window.MD_WINDOW.setAutoScale){r101Scale=await window.MD_WINDOW.setAutoScale(want);}
   return;}
  let m0=r101MeasureNeededCss();
  if(!m0)return;
  // 切页签 / 重画的一瞬间页面可能还是空的：隔 160ms 再量一次取较大值，避免窗口先缩到最小再弹回（用户：商店 / 合成页抽搐）
  await new Promise(r=>setTimeout(r,160));{const m1=r101MeasureNeededCss();if(m1&&m1.neededCssH>m0.neededCssH)m0=m1;}
  // 楼层的饰品 / 商店 / 合成页：窗口只变高不变矮（内容在图片加载、展开时会变，来回缩就是抽搐）；卡包页才按内容贴合
  const needCss=(state.floor&&!packPage)?Math.max(m0.neededCssH,window.innerHeight):m0.neededCssH;
  await window.MD_WINDOW.fitHeight(Math.ceil(needCss*r101Scale),false) /* R107：换层 / 翻页不再清掉玩家拖过的高度 */;
  await r101NextFrame();
  if(!packPage||!window.MD_WINDOW.setAutoScale)return;
  const mf=r101MeasureNeededCss();if(!mf)return;
  const target=Math.max(0.85,Math.min(1,Math.floor(mf.availCssH*r101Scale/(mf.neededCssH+4)*100)/100));
  if(Math.abs(target-r101Scale)>=0.03){r101Scale=await window.MD_WINDOW.setAutoScale(target);await r101NextFrame();}
  return; // 下面是旧的自动缩小逻辑（最小 55%），R107 起不再执行
  let m=r101MeasureNeededCss();
  if(!m||!window.MD_WINDOW.setAutoScale)return;
  const winDipH=m.availCssH*r101Scale;
  if(m.overflowPx>4){
   const nextS=Math.round(Math.min(1,Math.max(0.55,winDipH/(m.neededCssH+3)))*100)/100;
   if(nextS<r101Scale-0.01){
    r101Scale=await window.MD_WINDOW.setAutoScale(nextS);
    await r101NextFrame();
    m=r101MeasureNeededCss();
    if(m&&m.overflowPx>4&&r101Scale>0.55){
     const nudgeS=Math.round(Math.min(1,Math.max(0.55,(m.availCssH*r101Scale)/(m.neededCssH+5)))*100)/100;
     if(nudgeS<r101Scale-0.005){
      r101Scale=await window.MD_WINDOW.setAutoScale(nudgeS);
      await r101NextFrame();
     }
    }else if(m&&r101Scale<0.99&&m.neededCssH<m.availCssH*0.94){
     const tightS=Math.round(Math.min(1,Math.max(0.55,(m.availCssH*r101Scale)/(m.neededCssH+4)))*100)/100;
     if(tightS>r101Scale+0.01){
      r101Scale=await window.MD_WINDOW.setAutoScale(tightS);
      await r101NextFrame();
      m=r101MeasureNeededCss();
      if(m&&m.overflowPx>4&&r101Scale>0.55){
       const guardS=Math.round(Math.min(1,Math.max(0.55,(m.availCssH*r101Scale)/(m.neededCssH+5)))*100)/100;
       if(guardS<r101Scale-0.005){
        r101Scale=await window.MD_WINDOW.setAutoScale(guardS);
        await r101NextFrame();
       }
      }
     }
    }
   }
  }else if(mode==='scale'&&r101Scale<0.99&&m.neededCssH<m.availCssH*0.95){
   const targetUp=Math.round(Math.min(1,Math.max(0.55,winDipH/(m.neededCssH+4)))*100)/100;
   if(targetUp>r101Scale+0.01){
    r101Scale=await window.MD_WINDOW.setAutoScale(targetUp);
    await r101NextFrame();
    m=r101MeasureNeededCss();
    if(m&&m.overflowPx>4&&r101Scale>0.55){
     const backS=Math.round(Math.min(1,Math.max(0.55,(m.availCssH*r101Scale)/(m.neededCssH+5)))*100)/100;
     if(backS<r101Scale-0.005){
      r101Scale=await window.MD_WINDOW.setAutoScale(backS);
      await r101NextFrame();
     }
    }
   }
  }
 }finally{
  r101LastOuterW=window.outerWidth||0;
  r101LastOuterH=window.outerHeight||0;
  r101Busy=false;
  if(r101Pending){r101Pending=false;r101ScheduleFit(r101FitMode);}
 }
}
function r101ScheduleFit(mode='fit',delay=60){
 if(!window.MD_WINDOW?.fitHeight)return;
 const m=mode===true?'reset':mode===false?'fit':mode;
 if((R101_MODE_RANK[m]||1)>(R101_MODE_RANK[r101FitMode]||1))r101FitMode=m;
 if(r101Busy){r101Pending=true;return;}
 clearTimeout(r101FitTimer);
 r101FitTimer=setTimeout(()=>requestAnimationFrame(r101FitCompactHeight),delay);
}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);r101ScheduleFit('reset');return r}}
{const old=r14SyncNav;r14SyncNav=(...a)=>{const r=old(...a);r101ScheduleFit('reset');return r}}
$('sheetBody')?.addEventListener('toggle',()=>r101ScheduleFit('reset'),true);
$('sheetBody')?.addEventListener('load',e=>{if(e.target?.tagName==='IMG')r101ScheduleFit('fit')},true);
new MutationObserver(()=>r101ScheduleFit('fit')).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
window.addEventListener('load',()=>r101ScheduleFit('fit'));
[$('reference'),$('r92s')].forEach(el=>{if(el)new MutationObserver(()=>r101ScheduleFit('fit')).observe(el,{attributes:true,attributeFilter:['hidden']});});
window.MD_WINDOW?.onWindowResized?.(info=>{
 r107NeedScale=true; /* R107g：玩家拖了窗口大小，下次在卡包页重新算一次比例 */
 if(info&&info.pinned===false)r101ScheduleFit(info.narrow?'narrow':'reset');
 else{r101FitMode='scale';r101ScheduleFit('scale');}
});
window.addEventListener('resize',()=>{
 if(r101Busy)return;
 const ow=window.outerWidth||0,oh=window.outerHeight||0;
 const dw=Math.abs(ow-r101LastOuterW)>=2,dh=Math.abs(oh-r101LastOuterH)>=2;
 if(dh){
  r101LastOuterW=ow;r101LastOuterH=oh;
  if(r101FitMode==='fit')r101FitMode='scale';
  r101ScheduleFit('scale',120);
 }else if(dw){
  r101LastOuterW=ow;r101LastOuterH=oh;
  if(r101FitMode!=='scale')r101ScheduleFit('fit',120);
 }
});

// R280（用户 2026-12-31）：⋯ 不挨着识屏，放到最小化（–）旁边
{const put=()=>{const s=$('settings'),h=$('native-hide');if(s&&h&&s.nextElementSibling!==h)h.before(s);return !!h};
 if(window.MD_WINDOW){document.addEventListener('DOMContentLoaded',()=>setTimeout(put,0));let n=0;const t=setInterval(()=>{if((document.readyState!=='loading'&&put())||++n>40)clearInterval(t)},50)}}
if(window.MD_WINDOW?.scanScreen&&window.MD_SCREEN_SCAN){
 const sb=$('settings');
 if(window.MD_WINDOW?.scanScreen&&sb&&!$('r102ScanBtn')){
  sb.insertAdjacentHTML('beforebegin','<button type="button" id="r102ScanBtn" title="一键识屏（Ctrl+Alt+Q）：识别卡包或问号事件" aria-label="一键识屏"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3.2"/></svg></button>');
 }
 let r102EditIdx=null;
 function r102PackSelectHtml(evalFloor,currentName,skipSet){
  const allNames=Object.keys(window.MD_PACK_FLOORS||{}).map(n=>window.MD_PACK_NAME?.(n)||n),PF=Object.fromEntries(Object.entries(window.MD_PACK_FLOORS||{}).map(([n,v])=>[window.MD_PACK_NAME?.(n)||n,v]));
  const avail=(evalFloor>=1&&evalFloor<=15)?allNames.filter(n=>{
   const rg=PF[n];
   return Array.isArray(rg)&&rg.length===2&&evalFloor>=rg[0]&&evalFloor<=rg[1]&&(!skipSet||!skipSet.has(n)||n===currentName);
  }):[];
  const availSet=new Set(avail);
  const rest=allNames.filter(n=>!availSet.has(n)&&(!skipSet||!skipSet.has(n)||n===currentName));
  const opt=n=>`<option value="${escapeHTML(n)}"${n===currentName?' selected':''}>${escapeHTML(n)}</option>`;
  return `<select class="r102-fixsel" aria-label="选择卡包">${avail.length?`<optgroup label="本层可能出现（第 ${evalFloor} 层）">${avail.map(opt).join('')}</optgroup>`:''}<optgroup label="全部卡包">${rest.map(opt).join('')}</optgroup></select>`;
 }
 const r102OldRef=renderReference;
 let r253PackView=(()=>{try{return localStorage.getItem('md-r256-pack-view')||'auto'}catch{return 'auto'}})();
 let r253SelIdx=-1;
 renderReference=(...a)=>{
  r102OldRef(...a);
  if(currentRef?.kind!=='screenScan')return;
  const res=currentRef.item||{};
  if(!res.ok&&res.error){
   $('refBody').innerHTML=`<div class="r102-head"><b>识屏失败</b><span class="r102-hbtns"><button type="button" data-r102-rescan="1">重试</button><button type="button" data-r102-pickfile="1">选图测试</button></span></div><p class="minor">${escapeHTML(res.error)}</p>`;
   return;
  }
  const evalFloor=(res.detectedFloor>=1&&res.detectedFloor<=15)?res.detectedFloor:state.floor;
  const origFloor=state.floor;
  let plan=[],cands=[];
  try{
   if(evalFloor>0)state.floor=evalFloor;
   plan=r12Plan()||[];
   cands=packCandidates()||[];
  }catch{}finally{state.floor=origFloor;}
  const solo=SOLO();
  const avoidSet=new Set([...(solo?.avoidPacks||[]),...(solo?.lateAvoid||[])]);
  const fIdx=evalFloor>0?evalFloor-1:-1;
  const floorBtn=(res.detectedFloor>=1&&res.detectedFloor<=15&&res.detectedFloor!==state.floor)?`<button type="button" data-r102-floor="${res.detectedFloor}" style="border-color:var(--tt-accent,#e5bd76);color:var(--tt-gold,#f4cf8b)">切第 ${res.detectedFloor} 层</button>`:'';
  const useSlim=r253PackView==='slim'; /* R265：默认照游戏里的左右位置排 */
  const viewBtn=(res.packs?.length)?`<button type="button" data-r253-view="1">${useSlim?'横排视图':'列表视图'}</button>`:'';
  const moreMenu=(res.ok&&res.kind!=='event')?`<details class="r256more"><summary>更多</summary><div class="r256mmenu">${viewBtn}<button type="button" data-r102-add="1">补录卡包</button><button type="button" data-r102-pickfile="1">选图测试</button></div></details>`:`<button type="button" data-r102-pickfile="1">选图</button>`;
  const pkNow=TEAM_PICKS[state.team]||{S:[],A:[],B:[]};
  const tgNow=window.MD_HELD_BRIDGE?.teamGoals?.()||{};
  const setS259=new Set([...(pkNow.S||[]),...(tgNow.core||[])].map(canonical));
  const setA259=new Set([...(pkNow.A||[]),...(tgNow.recommended||[])].map(canonical));
  const evalBonusGifts=(p,packName)=>{
   const rawList=Array.isArray(p.bonusGifts)?p.bonusGifts:[];
   const items=[];
   const packGoalS=new Set([...r17Targets(packName).filter(x=>x[1]==='S').map(x=>canonical(x[0])),...packTargets(packName).map(canonical)]);
   for(const g of rawList){
    const cn=canonical(g?.name||'');
    if(!cn)continue;
    const isOwned=!!g.owned||got(cn)||state.r12Prediction.includes(cn);
    if(isOwned){items.push({cn,owned:true,pri:0,label:'',cls:'muted'});continue;}
    // R271：只有本队要拿的、本队体系作者推荐的、本队合成要用的才提示；别队的好东西一律不提
    const kb=r29G(cn),why=r158Why(cn);
    const isGod5=!!why&&(kb?.tier===5||kb?.tier==='V');
    const fuseOut=typeof r250ShopFuse==='function'?r250ShopFuse(cn):'';
    const isCoreS=setS259.has(cn)||packGoalS.has(cn);
    const isGoalA=setA259.has(cn);
    const isUseful=!!why;
    let pri=0,label='',cls='';
    if(isGod5){pri=60;label=`下方出神品：${cn}`;cls='god';}
    else if(fuseOut){pri=50;label=`下方可即合「${fuseOut}」`;cls='fuse';}
    else if(isCoreS){pri=42;label=`下方必出：${cn}`;cls='pri';}
    else if(isGoalA){pri=25;label=`下方有：${cn}`;cls='goal';}
    else if(isUseful){pri=18;label=`下方有：${cn}`;cls='use';}
    items.push({cn,owned:false,pri,label,cls});
   }
   items.sort((a,b)=>b.pri-a.pri);
   const topHit=items.find(x=>!x.owned&&x.pri>0)||null;
   // 2号线等依赖通关奖励出核心的包：若下方扫出 >=2 个图标但没见到未持有的核心 S 目标，明确提醒「下方未见 XXX」
   const missingKeyS=rawList.length>=2?[...packGoalS].find(t=>!got(t)&&!state.r12Prediction.includes(t)&&!items.some(x=>x.cn===t)): '';
   return {items,topHit,missingKeyS};
  };
  let evaluated=[];
  if(res.packs?.length){
   evaluated=res.packs.map((p,origIdx)=>{
    const bonus=evalBonusGifts(p,p.name);
    const cg=r129();if(cg){const r=cg.role(p.name,evalFloor);if(/^第 \d+ 层计划$/.test(r.tag))r.cls='';const off=fIdx>=0&&r60Can(p.name,evalFloor)===false;
     return {p,origIdx,slotNo:origIdx+1,...r,bonus,rank:p.score*10+r.rank-(off?20:0)+(bonus.topHit?.pri>=42?35:0),tag:off&&!r.cls?'不常刷':r.tag,warn:'',img:packIcon(p.name)}}
    const ci=cands.indexOf(p.name),li=plan.findIndex((x,i)=>x===p.name&&(fIdx<0||i>fIdx));
    const isTop=fIdx>=0&&plan[fIdx]===p.name,pkg=PACKAGE_INFO[p.name]||{},sp=solo?.packs?.[p.name]||{};
    const isAvoid=avoidSet.has(p.name)||/避开|不要去|翻车|不建议/.test(pkg.warning||sp.risk||'');
    const allowed=fIdx>=0?r60Can(p.name,evalFloor):true;
    let rank=p.score*10,tag='可用',cls='';
    if(isTop){rank+=120;tag='首选';cls='top';}
    else if(ci>=0&&!isAvoid){rank+=90-ci*3;tag='替补';cls='plan';}
    else if(li>=0&&!isAvoid){rank+=55;tag=`第 ${li+1} 层去`;}
    if(isAvoid){rank-=40;tag='避坑';cls='avoid';}
    else if(allowed===false){rank-=20;tag='不常刷';}
    if(bonus.topHit&&!isAvoid){
     if(bonus.topHit.pri>=50)rank+=48;
     else if(bonus.topHit.pri>=42)rank+=32;
     else if(bonus.topHit.pri>=18)rank+=10;
    }
    if(bonus.missingKeyS&&(isTop||ci>=0))rank-=18;
    const missing=[...new Set([...r17Targets(p.name).map(x=>x[0]),...packTargets(p.name)])].filter(n=>!got(n));
    const wants=r17Targets(p.name).length||packTargets(p.name).length;
    return {p,origIdx,slotNo:origIdx+1,rank,tag,cls,bonus,missing,wants,note:String(solo?solo.packNoteOf(p.name):r17Targets(p.name).length||packTargets(p.name).length?pkg.goal||'':'').replace(/作者(?:简介|说)?：/g,''),warn:sp.risk||pkg.warning||'',img:packIcon(p.name)};
   });
  }
  const ranked=[...evaluated].sort((a,b)=>b.rank-a.rank);
  // R275（用户 2026-12-31）：只有本层要去的、替补里的卡包（都来自作者视频）才推荐；奖励再好也不推荐别的包
  // 要去的在画面上就选它；要去的没刷到（或下方没有它要的那件）才轮到替补，替补单独标出来，不写“推荐”
  const mainRec=ranked.find(x=>x.cls==='top'),subRec=ranked.find(x=>x.cls==='plan'),topRec=mainRec&&!(mainRec.bonus?.missingKeyS&&subRec)?mainRec:subRec;
  // R258/R259：严格按作者本层计划/备选推荐；仅当无计划包但某包下方爆出高价值未持有奖励（5级神品/S核心/拿完即合）时才特别标出提醒
  const hasRealRec=!!topRec;
  if(r253SelIdx>=evaluated.length)r253SelIdx=-1;
  if(r102EditIdx!==null&&r102EditIdx!=='add'&&evaluated[r102EditIdx])r253SelIdx=r102EditIdx;
  const origMain=fIdx>=0?(plan[fIdx]||''):'';
  const origAlts=cands.filter(n=>n&&n!==origMain).slice(0,3);
  const origPlanBar=(res.kind==='packs'||evaluated.length)&&(origMain||origAlts.length)
   ? `<div class="r258plan"><span>本层原计划：<b>${escapeHTML(origMain||origAlts[0])}</b>${origAlts.length&&origMain?` <small>· 替补：${origAlts.map(escapeHTML).join('、')}</small>`:''}</span>${!hasRealRec&&evaluated.length?`<em>没有要去的卡包</em>`:''}</div>`
   : '';
  const headTitle=res.kind==='packs'
   ?(hasRealRec?`${topRec.cls==='top'?'推荐':'替补'} #${topRec.slotNo} ${topRec.p.name}`:'没有要去的卡包')
   :(res.kind==='event'?'识别到问号事件':'未匹配到卡包或事件');
  let body=`<div class="r102-head r256head"><div><b>${escapeHTML(headTitle)}</b> <small>${evalFloor?'第 '+evalFloor+' 层':''}${res.ms?' · '+res.ms+'ms':''}</small></div><span class="r102-hbtns">${floorBtn}<button type="button" data-r102-rescan="1">重扫</button>${moreMenu}</span></div>${origPlanBar}`;
  if(r102EditIdx==='add'){
   const curSet=new Set((res.packs||[]).map(p=>p.name));
   body+=`<div class="r102-fixbox"><div class="r102-fixrow">${r102PackSelectHtml(evalFloor,'',curSet)}<button type="button" data-r102-apply-add="1">确认添加</button><button type="button" data-r102-cancel-fix="1">取消</button></div></div>`;
  }
  const evHtml=list=>list.map(ev=>`<div class="r102-ev"><b>${escapeHTML(ev.pack?`${ev.pack} · ${ev.title||ev.source}`:(ev.title||ev.source))}</b>${ev.options.map(o=>`<div class="r102-opt${o.matched?' hit':''}"><b>「${escapeHTML(o.text)}」</b><small>${escapeHTML(o.effect||'无特殊效果')}${o.deadly?' · 留意阵亡风险':''}${o.combat?' · 触发战斗':''}</small></div>`).join('')}</div>`).join('');
  if(res.kind==='event'&&res.events?.length){
   body+=evHtml(res.events);
  }
  const detailHtml=x=>{
   if(!x)return '';
   const alts=(x.p.altCandidates||[]).filter(n=>n&&n!==x.p.name);
   const inlineChips=(x.p.lowConf&&alts.length&&r102EditIdx!==x.origIdx)?`<div class="r102-fixchips" style="margin-top:4px"><small>可能是：</small>${alts.map(a=>`<button type="button" data-r102-quick="${x.origIdx}" data-pack-name="${escapeHTML(a)}">${escapeHTML(a)}</button>`).join('')}</div>`:'';
   const fixBox=r102EditIdx===x.origIdx?`<div class="r102-fixbox">${alts.length?`<div class="r102-fixchips"><small>相近候选：</small>${alts.map(a=>`<button type="button" data-r102-quick="${x.origIdx}" data-pack-name="${escapeHTML(a)}">${escapeHTML(a)}</button>`).join('')}</div>`:''}<div class="r102-fixrow">${r102PackSelectHtml(evalFloor,x.p.name)}<button type="button" data-r102-apply-fix="${x.origIdx}">确认替换</button><button type="button" data-r102-cancel-fix="1">取消</button></div></div>`:'';
   const bonusChips=x.bonus?.items?.length?`<div class="r259bdet"><small>下方通关奖励：</small>${x.bonus.items.map(b=>`<span class="r259bchip ${b.cls}${b.owned?' owned':''}">${giftImage(b.cn)}<span>${escapeHTML(b.cn)}${b.owned?'（已有）':''}</span></span>`).join('')}</div>`:'';
   return `<div class="r253det ${x.cls}"><div class="r253det-top">${x.img?`<img class="r253det-img" src="${escapeHTML(x.img)}" alt="">`:''}<div class="r253det-main"><div class="r102-title"><b>#${x.slotNo} ${escapeHTML(x.p.name)}</b><span class="r102-tag ${x.cls}">${escapeHTML(x.tag)}</span></div>${bonusChips}${x.missing.some(g=>!x.bonus?.items?.some(b=>b.cn===canonical(g)))?`<div class="r102-gifts">${x.missing.filter(g=>!x.bonus?.items?.some(b=>b.cn===canonical(g))).slice(0,4).map(g=>`<span class="r102-gift">${giftImage(g)}<span>缺：${escapeHTML(g)}</span></span>`).join('')}</div>`:''}${x.note?`<p class="r102-note">${escapeHTML(x.note)}</p>`:''}${x.warn?`<p class="r102-note" style="color:#fca5a5">${escapeHTML(x.warn)}</p>`:''}<div class="r102-acts">${state.floor>0?`<button type="button" class="r253pick" data-r102-pick="${escapeHTML(x.p.name)}" data-r102-pick-floor="${evalFloor||state.floor||0}">选这个包</button>`:''}<button type="button" data-mdpack="${escapeHTML(x.p.name)}">详情</button><button type="button" data-r102-fix="${x.origIdx}">纠错</button><button type="button" data-r102-del="${x.origIdx}">移除</button></div>${inlineChips}${fixBox}</div></div></div>`;
  };
  if(evaluated.length){
   const bestSlot=hasRealRec?topRec.origIdx:-1;
   const bonusPillOf=x=>{
    if(x.bonus?.topHit)return `<span class="r259pill ${x.bonus.topHit.cls}">${escapeHTML(x.bonus.topHit.label)}</span>`;
    if(x.bonus?.missingKeyS&&(x.cls==='top'||x.cls==='plan'))return `<span class="r259pill warn">下方未见「${escapeHTML(x.bonus.missingKeyS)}」</span>`;
    return '';
   };
   if(!useSlim){
    // 宽窗 1~5 单行横排紧凑条
    const byPos=[...evaluated].sort((a,b)=>(a.p.x||0)-(b.p.x||0)||a.origIdx-b.origIdx);
    body+=`<div class="r253strip">${byPos.map((x,posIdx)=>{
     const isBest=x.origIdx===bestSlot;
     const isSel=r253SelIdx===x.origIdx;
     const sub=x.bonus?.topHit?x.bonus.topHit.label:(x.bonus?.missingKeyS&&(x.cls==='top'||x.cls==='plan')?`下方未见 ${x.bonus.missingKeyS}`:(x.missing.length?`缺 ${x.missing[0]}${x.missing.length>1?' + '+(x.missing.length-1):''}`:(x.warn?'注意避坑':(x.cls==='top'?'推荐路线':(x.wants?'本队要的已齐':'没有本队要的')))));
     return `<button type="button" class="r253slot ${x.cls}${isBest?' best':''}${isSel?' sel':''}" data-r253-sel="${x.origIdx}"><span class="r253shead"><i>#${posIdx+1}</i><em class="r102-tag ${x.cls}">${escapeHTML(x.tag)}</em></span>${x.img?`<img src="${escapeHTML(x.img)}" alt="">`:""}<b>${escapeHTML(x.p.name)}</b><small>${escapeHTML(sub)}</small></button>`;
    }).join('')}</div>`;
    if(r253SelIdx>=0&&evaluated[r253SelIdx]){
     body+=detailHtml(evaluated[r253SelIdx]);
    }else if(hasRealRec){
     body+=detailHtml(topRec); /* R265：推荐的那包直接展开 */
    }
   }else{
    // R256/R258/R259：窄窗默认超紧凑 5 行列表（同时突出下方高价值通关奖励与 2号线缺核心提醒）
    body+=`<div class="r253slim">${ranked.map(x=>{
     const isBest=x.origIdx===bestSlot;
     const isSel=r253SelIdx===x.origIdx;
     const bPill=bonusPillOf(x);
     const sub=x.missing.length?`缺 ${x.missing.slice(0,2).join('、')}`:(x.warn?x.warn:(x.note||'已齐 / 常规'));
     return `<div class="r253row ${x.cls}${isBest?' best':''}${isSel?' sel':''}"><button type="button" class="r253rmain" data-r253-sel="${x.origIdx}"><span class="r256slotno">#${x.slotNo}</span><span class="r256rtext"><b>${escapeHTML(x.p.name)}</b>${bPill||`<small>${escapeHTML(sub)}</small>`}</span><span class="r102-tag ${x.cls}">${escapeHTML(x.tag)}</span></button>${state.floor>0&&x.cls!=='avoid'?`<button type="button" class="r253rpick${isBest?' pri':''}" data-r102-pick="${escapeHTML(x.p.name)}" data-r102-pick-floor="${evalFloor||state.floor||0}">${isBest?'选这个':'选'}</button>`:''}</div>${isSel?detailHtml(x):''}`;
    }).join('')}</div>`;
   }
   if(res.kind==='packs'&&res.events?.length){
    body+=`<details class="r102-ev-hint"><summary>可能还识别到问号事件（${res.events.length} 条）</summary>${evHtml(res.events)}</details>`;
   }
  }
  if(res.kind==='none'){
   body+='<p class="minor">未从当前画面认出卡包名或问号事件选项。请确认游戏画面在选包页 / 问号事件页且未被遮挡（也可点上方「+ 补录」手动添加）。</p>';
  }
  body+=`<details class="r102-raw"><summary>查看识屏原始文字（${res.lineCount||0} 行）</summary><pre>${escapeHTML((res.rawLines||[]).join('\n')||'（无识别文字）')}</pre></details>`;
  $('refBody').innerHTML=body;
 };
 let r102Busy=false;
 const r277Bonus=window.__r277=new Map();
 const r277Keep=packs=>{for(const p of packs||[]){const a=['','','',''];for(const g of p.bonusGifts||[])if(g.pos>=0&&g.pos<4)a[g.pos]=canonical(g.name);if(a.filter(Boolean).length<2)continue;r277Bonus.delete(p.name);r277Bonus.set(p.name,a);if(r277Bonus.size>30)r277Bonus.delete(r277Bonus.keys().next().value)}};
 let r297Last=null;
 async function showScanResult(raw,opts){
  if(raw?.cancelled)return;
  r102EditIdx=null;
  const matched=raw?.ok?window.MD_SCREEN_SCAN.matchOcrLines(raw.lines||[],{visualSlots:raw.visualSlots||[],bonusBySlot:raw.bonusBySlot||[],currentFloor:state.floor||0,floorHint:opts?.floor||0,imgWidth:raw.width||0,imgHeight:raw.height||0}):{kind:'none',packs:[],events:[],lineCount:0,rawLines:[]};
  r277Keep(matched.packs);
  // R254：自动触发的卡包识别若当前画面没认出任何卡包（如刚好切进战斗/过场），静默放弃，绝不弹「未匹配到卡包或事件」打扰玩家
  if(opts?.auto&&(!raw?.ok||matched.kind!=='packs'||!matched.packs?.length||window.MD_FLOOR_FOLLOW?.isPaused?.()))return;
  // R297：怀疑刷新才重认的，结果和刚才那批一样就不再弹（同位置至少三张同名，少于三张时全部同名）
  const now297=(matched.packs||[]).map(p=>p.name),old297=r297Last;
  if(opts?.refresh&&old297){const hit=now297.filter((n,i)=>old297.includes(n)).length;if(hit>=Math.min(3,now297.length))return}
  // R257：若原本在「缩成一条」模式，自动识包命中后自动临时展开展示推荐，离开选包后再自动缩回一条
  if(opts?.auto)await window.MD_FLOOR_BRIDGE?.expandFromStrip?.();
  if(!r60Snap)r60Take();
  if(matched.kind==='packs')r297Last=now297;
  reference('认卡包','screenScan',{...matched,ok:!!raw?.ok,error:raw?.error||'',ms:raw?.ms||0,lang:raw?.lang||''});
  if(opts?.refresh)window.MD_FLOOR_FOLLOW?.onPackShown?.();
 }
 async function runScreenScan(opts){
  if(r102Busy)return;
  r102Busy=true;
  const btn=$('r102ScanBtn');
  if(btn)btn.classList.add('busy');
  try{
   if(!opts?.auto&&document.documentElement.classList.contains('mdStrip'))await window.MD_WINDOW.setMode?.('compact');
   const nav=opts?.auto?null:r301Mark(),res=await r119Scan('pack',()=>window.MD_WINDOW.scanScreen(opts));
   if(nav?.())return;
   await showScanResult(res,opts);
   // R266：自动识别时卡包可能还在晃，没认全就再认两次；认得更全才换上，玩家点过就不动
   for(let k=0;opts?.auto&&k<2;k++){
    const it=currentRef?.kind==='screenScan'?currentRef.item:null,bad=x=>(x.missing||0)+(x.packs||[]).filter(p=>p.lowConf).length;
    if(!it||!bad(it))break;
    await new Promise(r=>setTimeout(r,1100));
    if(currentRef?.item!==it||r102EditIdx!==null||r253SelIdx>=0||window.MD_FLOOR_FOLLOW?.isPaused?.())break;
    const raw=await window.MD_WINDOW.scanScreen(opts);
    if(currentRef?.item!==it||r102EditIdx!==null||r253SelIdx>=0||!raw?.ok)break;
    const m=window.MD_SCREEN_SCAN.matchOcrLines(raw.lines||[],{visualSlots:raw.visualSlots||[],bonusBySlot:raw.bonusBySlot||[],currentFloor:state.floor||0,floorHint:opts.floor||0,imgWidth:raw.width||0,imgHeight:raw.height||0});
    if(m.kind==='packs'&&bad(m)<bad(it)){currentRef.item={...m,ok:true,error:'',ms:raw.ms||0,lang:raw.lang||''};renderReference()}
   }
  }catch(err){
   if(opts?.auto)return;
   if(!r60Snap)r60Take();
   reference('认卡包','screenScan',{ok:false,error:r296Err(err),kind:'none',packs:[],events:[],lineCount:0,rawLines:[]});
  }finally{
   r102Busy=false;
   if(btn)btn.classList.remove('busy');
  }
 }
 async function pickFileAndScan(){
  if(r102Busy||!window.MD_WINDOW?.scanPickFile)return;
  r102Busy=true;
  const btn=$('r102ScanBtn');
  if(btn)btn.classList.add('busy');
  try{
   await showScanResult(await r119Scan('pack',()=>window.MD_WINDOW.scanPickFile()));
  }catch(err){
   if(!r60Snap)r60Take();
   reference('认卡包','screenScan',{ok:false,error:r296Err(err),kind:'none',packs:[],events:[],lineCount:0,rawLines:[]});
  }finally{
   r102Busy=false;
   if(btn)btn.classList.remove('busy');
  }
 }
 $('r102ScanBtn')?.addEventListener('click',()=>window.MD_FLOOR_FOLLOW?.reopen?.()?0:window.MD_SCAN_MENU?window.MD_SCAN_MENU():runScreenScan());
 window.MD_WINDOW?.onScanTrigger?.(()=>runScreenScan());
 window.MD_TRIGGER_SCREEN_SCAN=runScreenScan;
 $('refBody')?.addEventListener('click',e=>{
  if(e.target.closest('[data-r253-view]')){const curSlim=r253PackView==='slim';r253PackView=curSlim?'strip':'slim';try{localStorage.setItem('md-r256-pack-view',r253PackView)}catch{}renderReference();return;}
  const selBtn=e.target.closest('[data-r253-sel]');
  if(selBtn){const idx=Number(selBtn.dataset.r253Sel);r253SelIdx=(r253SelIdx===idx?-1:idx);r102EditIdx=null;renderReference();return;}
  const flBtn=e.target.closest('[data-r102-floor]');
  if(flBtn){state.floor=Number(flBtn.dataset.r102Floor)||state.floor;persist();update();renderReference();return;}
  const pick=e.target.closest('[data-r102-pick]');
  if(pick){const pf=Number(pick.dataset.r102PickFloor)||state.floor;if(pf>0&&pf!==state.floor)state.floor=pf;if(state.floor>0){const cg=r129();if(cg){cg.setRun(state.floor,pick.dataset.r102Pick);persist();update()}else selectPack(pick.dataset.r102Pick);$('closeRef')?.click();}return;}
  const fixBtn=e.target.closest('[data-r102-fix]');
  if(fixBtn){const idx=Number(fixBtn.dataset.r102Fix);r102EditIdx=(r102EditIdx===idx?null:idx);renderReference();return;}
  if(e.target.closest('[data-r102-add]')){r102EditIdx=(r102EditIdx==='add'?null:'add');renderReference();return;}
  if(e.target.closest('[data-r102-cancel-fix]')){r102EditIdx=null;renderReference();return;}
  const delBtn=e.target.closest('[data-r102-del]');
  if(delBtn&&currentRef?.kind==='screenScan'&&Array.isArray(currentRef.item?.packs)){
   const idx=Number(delBtn.dataset.r102Del);
   currentRef.item.packs.splice(idx,1);
   if(!currentRef.item.packs.length)currentRef.item.kind='none';
   r102EditIdx=null;
   renderReference();
   return;
  }
  const quickBtn=e.target.closest('[data-r102-quick]');
  if(quickBtn&&currentRef?.kind==='screenScan'&&Array.isArray(currentRef.item?.packs)){
   const idx=Number(quickBtn.dataset.r102Quick),newName=quickBtn.dataset.packName;
   const arr=currentRef.item.packs,prev=arr[idx];
   if(prev&&newName){
    arr[idx]={...prev,name:newName,score:1,matchedText:'手动校对',matchedEn:'',viaVisual:false,lowConf:false,manual:true};
    for(let i=arr.length-1;i>=0;i--)if(i!==idx&&arr[i].name===newName)arr.splice(i,1);
    r102EditIdx=null;renderReference();
   }
   return;
  }
  const applyFix=e.target.closest('[data-r102-apply-fix]');
  if(applyFix&&currentRef?.kind==='screenScan'&&Array.isArray(currentRef.item?.packs)){
   const idx=Number(applyFix.dataset.r102ApplyFix);
   const sel=applyFix.closest('.r102-fixbox')?.querySelector('.r102-fixsel');
   const newName=sel?.value;
   const arr=currentRef.item.packs,prev=arr[idx];
   if(prev&&newName){
    arr[idx]={...prev,name:newName,score:1,matchedText:'手动校对',matchedEn:'',viaVisual:false,lowConf:false,manual:true};
    for(let i=arr.length-1;i>=0;i--)if(i!==idx&&arr[i].name===newName)arr.splice(i,1);
    r102EditIdx=null;renderReference();
   }
   return;
  }
  const applyAdd=e.target.closest('[data-r102-apply-add]');
  if(applyAdd&&currentRef?.kind==='screenScan'&&currentRef.item){
   const sel=applyAdd.closest('.r102-fixbox')?.querySelector('.r102-fixsel');
   const newName=sel?.value;
   const arr=currentRef.item.packs||(currentRef.item.packs=[]);
   if(newName&&!arr.some(p=>p.name===newName)){
    arr.push({name:newName,score:1,x:9999,y:0,matchedText:'手动补录',matchedEn:'',viaVisual:false,manual:true});
    currentRef.item.kind='packs';
   }
   r102EditIdx=null;renderReference();
   return;
  }
  if(e.target.closest('[data-r102-rescan]'))runScreenScan();
  if(e.target.closest('[data-r102-pickfile]'))pickFileAndScan();
 });
}

// ===== R107（2026-12-17，用户要求“图为主、说明其次”）=====
// ① 长说明只显示第一句，点一下展开全文（作者原文不删）
const R107_CUT_SEL='.r14page :is(p.minor,.r54l,.r54t,.r14note,.r58cbody em,.r37lateBox p,.r22advrow .why,.r16route p,.r20hint)';
function r107CutOne(el){
 if(el.closest('.r54card'))return; /* 卡包短说明本来就只有一句，不再截断 */

 if(el.dataset.r107||el.closest('.r107cut,[data-r107-full]'))return;
 if(el.querySelector('button,input,select,img,a,details,textarea'))return;
 const txt=el.textContent.replace(/\s+/g,' ').trim();
 if(txt.length<42)return;
 let k=-1;const re=/[。；;！？]/g;let m;while((m=re.exec(txt))){if(m.index>=8){k=m.index;break}}
 if(k<0||txt.length-k<12){if(txt.length<70)return;k=Math.min(txt.length,38);const c=txt.lastIndexOf('，',k);if(c>=12)k=c}
 el.dataset.r107='1';el.dataset.r107Full=el.innerHTML;
 // 开头是小标题（<b>要点</b> 这种）时保留标题，只缩后面的正文，否则 flex 排版会被打乱
 const fe=el.firstElementChild,lab=fe&&fe.tagName==='B'&&el.firstChild===fe?fe:null;
 const labTxt=lab?lab.textContent.replace(/\s+/g,' ').trim():'';
 let short=txt.slice(0,k+1).replace(/[，；;]$/,'');
 if(labTxt&&short.startsWith(labTxt))short=short.slice(labTxt.length).trim();
 el.innerHTML=(lab?lab.outerHTML+'<span class="r54t">':'')+escapeHTML(short)+'<span class="r107more" title="展开全文">…▸</span>'+(lab?'</span>':'');
 el.classList.add('r107cut');el.title=txt;
}
function r107Cut(){if(!state.floor)return; /* 用户：开局准备页的说明（阵容、玩法细节等）全部显示，不省略；只在楼层页缩 */try{document.querySelectorAll(R107_CUT_SEL).forEach(r107CutOne)}catch{}}
document.addEventListener('click',e=>{const el=e.target.closest('.r107cut');if(!el||e.target.closest('button,a,select,input'))return;
 e.stopPropagation();el.innerHTML=el.dataset.r107Full;el.classList.remove('r107cut');el.removeAttribute('title');delete el.dataset.r107Full;try{r101ScheduleFit('fit')}catch{}},true);
// ② 开局页顶部三张图：开局观测 / 推荐 E.G.O / 换技能（点 E.G.O、换技能跳到「玩法」页并展开）
function r107Hero(){
 if(state.floor)return;
 const pages=document.querySelectorAll('#r14Rail .r14page');const op=pages[2]?.querySelector('.opening-observation');
 if(!op||op.querySelector('.r107hero'))return;
 const tiles=[];
 for(const n of (state.r12Prediction||[]).slice(0,3))tiles.push(`<div class="r107h" title="${escapeHTML(n)}">${giftImage(n)}<small>观测 · ${escapeHTML(n)}</small></div>`);
 const play=pages[1];
 const ego=play?.querySelector('.r38egoimg');
 if(ego){const img=ego.querySelector('img'),cap=ego.querySelector('figcaption')?.textContent||'';if(img)tiles.push(`<div class="r107h r107go" data-r107-go="ego" role="button" tabindex="0" title="推荐 E.G.O：${escapeHTML(cap)}"><img src="${escapeHTML(img.getAttribute('src')||'')}" alt=""><small>E.G.O · ${escapeHTML(cap.replace(/（.*$/,''))}</small></div>`)}
 const sk=[...(play?.querySelectorAll('.r21play-detail')||[])].find(d=>/换技能/.test(d.querySelector('summary')?.textContent||''));
 const code=sk&&((sk.dataset.r107Full||sk.textContent).match(/\b[0-6]{3}\b/)||[])[0];
 if(code)tiles.push(`<div class="r107h r107go r107code" data-r107-go="skill" role="button" tabindex="0" title="换技能：三位数是一、二、三技能各放几个"><b>${code}</b><small>换技能</small></div>`);
 if(tiles.length)op.insertAdjacentHTML('afterbegin',`<div class="r107hero">${tiles.join('')}</div>`);
}
document.addEventListener('click',e=>{const g=e.target.closest('[data-r107-go]');if(!g)return;const want=g.dataset.r107Go==='ego'?/E\.G\.O/:/换技能/;
 try{r14Nav(1)}catch{}setTimeout(()=>{const d=[...document.querySelectorAll('#r14Rail .r14page')][1]?.querySelectorAll('.r21play-detail');const t=[...(d||[])].find(x=>want.test(x.querySelector('summary')?.textContent||''));if(t){t.open=true;t.scrollIntoView({block:'nearest'})}},250)});
function r107Pass(){r107Cut()} /* 开局页顶部图行（r107Hero）用户看过后要求去掉，不再调用 */
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);r107Pass();return r}}
{let q=0;const sb=$('sheetBody');if(sb)new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;r107Pass()})}).observe(sb,{childList:true,subtree:true});}

// ===== R108（2026-12-18）：详情页不再冒出旧蓝条；选队页只留关键；合成标明人数条件 =====
// ① 详情页：占满换层条下面的空间（样式见 overlay.css R108）
// 手机上换层条平时在底部、开详情时移到顶部：取上半屏里最靠下的一条；画完再量一次
function r108RefTopNow(){const z=parseFloat(document.documentElement.style.zoom)||1,h=innerHeight/2;const bs=[document.querySelector('#app .toolbar'),$('r23floors'),$('r67prog')].filter(x=>x&&x.offsetHeight).map(x=>x.getBoundingClientRect().bottom).filter(b=>b<h);document.documentElement.style.setProperty('--r108top',Math.max(0,Math.round((bs.length?Math.max(...bs):36)/z))+'px')}
function r108RefTop(){r108RefTopNow();requestAnimationFrame(r108RefTopNow);setTimeout(r108RefTopNow,120)}
// ② 合成产物的人数条件（按饰品效果原文；第三项为 1 表示后台也算）。体系合成全部要 5 名同体系人格上场
const R108_NEED={'制式服装-六协会':[5,'烧伤'],'怀表：Type L':[5,'震颤'],'怀表：Type E':[5,'震颤'],'怀表：Type Y':[5,'震颤'],'怀表：Type P':[5,'震颤'],'自动式关节':[5,'充能'],'过度充能电池':[5,'充能'],'永动伺服电机':[5,'充能'],'心动力宝石':[5,'充能'],'漆字琉璃钿':[5,'破裂'],
 '壮观':[3,'黑云会'],'绝景':[3,'黑云会'],'不动':[3,'剑契组'],'琢磨':[3,'剑契组'],'本国剑谱':[3,'剑契组'],'永恒的缘分锁链':[2,'中指'],'杰作：正在进化的跃动':[2,'环指'],'杰作：制成标本的野性':[2,'环指'],'万恶之终结':[3,'裴廓德号',1]};
const r108Need=f=>f.k?[5,f.k]:R108_NEED[f.o]||null;
function r108Solo(){const t=window.MD_SOLO_TEAMS?.[state.team];return t?t.kind!=='组队':state.team==='pinkyVideo'} /* 小指良：队友都会阵亡，人数条件撑不住，和单通一样（用户 2026-12-18） */
const r108Short=f=>{if(f.o==='本国剑谱')return false; /* R154：主要加伤不看人数 */const n=r108Need(f);return !!n&&!n[2]&&r108Solo()};
r92FuNote=f=>{const n=r108Need(f);if(!n)return '<span class="r92ok">没有人数要求</span>';
 const t=n[2]?`需编入${n[0]}名${n[1]}（后台也算）`:`需${n[0]}名${n[1]}上场`;
 if(r108Short(f))return `<span class="r92warn">人数不够，无法使用 · ${escapeHTML(t)}</span>`;
 const kws=r92TeamKw();return `<span class="${f.k&&!kws.includes(f.k)?'r92warn':'r92ok'}">${escapeHTML(t)}</span>`};
{const old=r104FusionPage;r104FusionPage=()=>{const all=R92D.fusion||[];
 if(!r108Solo())return old().replaceAll('不受体系限制','注意人数要求');
 const kws=r92TeamKw(),cur=activePack(),isCur=f=>f.t&&cur&&r29NoSp(f.t)===r29NoSp(cur);
 const ok=all.filter(f=>!r108Short(f)),no=all.filter(r108Short),rank=f=>isCur(f)?0:kws.includes(r108Need(f)?.[1])?1:2;no.sort((a,b)=>rank(a)-rank(b));
 const here=ok.filter(isCur),rest=ok.filter(f=>!isCur(f)),themes=[...new Set(rest.map(f=>f.t))];
 return `<div class="r16checkhead"><b>饰品合成 · ${escapeHTML(TEAM_SHORT[state.team]||'')}</b><button data-r12-next="1" ${state.floor===15?'disabled':''}>${state.floor===15?'最终层':'下一层 →'}</button></div><p class="r108warn">人数不够，部分体系饰品合了也没效果</p>${r17TrialLine()}`
  +(here.length?`<section class="r29sec r104here"><b>本层找材料 · ${escapeHTML(cur)}</b>${here.map(r104FuCard).join('')}</section>`:'')
  +`<details class="r29sec r104grp"><summary><b>其他合成</b> <small>${rest.length} 条</small></summary>${themes.map(t=>`<p class="r72g"><b>${escapeHTML(t)}</b></p>${rest.filter(f=>f.t===t).map(r104FuCard).join('')}`).join('')}</details>`
  +`<details class="r29sec r104grp r108no"><summary><b>人数不够，无法使用</b> <small>${no.length} 条</small></summary>${no.map(r104FuCard).join('').replaceAll('人数不够，无法使用 · ','')}</details>${r104SourceChecklist(false)}`};
 r16Checklist=r104FusionPage}
{const old=r92FusionTab;r92FusionTab=(...a)=>old(...a).replace('（卡包限定合成，不受体系限制）','（注意人数要求）')}
// 饰品详情里也写人数条件
{const old=renderReference;renderReference=(...a)=>{const r=old(...a);r108RefTop();const b=$('refBody');
 if(currentRef?.kind==='gift'&&b&&!b.querySelector('.r108need')){const n=canonical(currentRef.item),cg=r129();if(cg){const k=(R92D.fusion||[]).find(x=>x.k&&canonical(x.o)===n)?.k,x=cg.need(n,k);if(x)b.insertAdjacentHTML('afterbegin',`<p class="r108need">${r129Need(x)}</p>`);return r}const f=(R92D.fusion||[]).find(x=>canonical(x.o)===n);if(f&&r108Need(f))b.insertAdjacentHTML('afterbegin',`<p class="r108need">${r92FuNote(f)}</p>`)}return r}}
addEventListener('resize',r108RefTop);
// ③ 选队页（R108b）：横幅 → 阵容切换（写明换了影响什么）→ 头像 → 一句话 → 按钮；操作参考在“玩法”页
// 每队每套阵容头像下只留一句（由作者原来的“阵容说明＋补位”合并；没列的用原句）
const R108_LINE={ /* R197：头像下已写“1号位 / 6号位”的，这里不再重复；空的就不显示 */ /* R178（用户 2026-12-24：说明太长）：只留一句，能选的做成按钮，其余放“玩法”页 */
// R227<
 gyCharge:{full:'',six:'人多更稳，但少一人能行动两次。',four11:'补位人选不限，凑齐五位黑派就换下。'},
// >R227
 gyWedge:{full:'',six:''},
 gyPoise:{full:'后备编满黑兽。',six:'第6人也能换蛇虫或兔浮。',five:'人少，容错比6、7人队低。'},
 burnVideo:{dawn:'送达的信只对前三位生效。',thumb:'拇指辛用来凑8名弹药人格。',fallback:'再补一名烧伤、一名震颤（如楔子奥、黑派）。'},
 wedgeVideo:{seven:'7人能打出连携。',six:'有双槽、总伤更高，但没有连携。'},
 crimsonRing:{full:'6人上场，1号位有双槽。'},
 noirCharge:{ishmael:'只上五位黑派、不带裁缝罗也可以。',full:'5人就能玩。怕槽位不够，再加1人：玫瑰默，或任意充能 / 震颤。',rose:'没有黑派箱，用玫瑰默补位。',four11:'再各补一名充能、震颤，凑满各5人。'},
 middleTeam:{full:'',six:'中指默用来凑6嫉妒共鸣；三灯中指齐了5人更好。',burn:'六协箱、目灯虫只凑烧伤，放后顺位。'},
 poiseRuptureTeam:{full:'',snakeShot:'',five:'第5位在蛇默 / 蛇虫 / 黛玉 / 五默里选1个；选黛玉的话，常会抢君主宝的红币。'},
 pinkyVideo:{full:'其余位置编蜘蛛巢人格，战斗中让他们全部阵亡。',few:'当真单通玩，叠层、减伤和输出会打折。'},
 crimsonSinclair:{full:'1号位单上，其他位置放支援人格。'},jeongIshmael:{full:'1号位单上，全队含主位凑10名沉沦。'},wildHeathcliff:{full:'1号位单上，全队含主位凑10名沉沦。'},
 drunkenSinclair:{full:'1号位单上，其他位置放支援人格。'},
 despairRodion:{full:'1号位单上；全队含主位凑10名沉沦，不用凑呼破。'},
 noirHonglu:{full:'1号位单上，其他位置放支援人格。'},noirYisang:{full:'1号位单上；推荐凑8名子弹人格合亡命之徒。'},noirIshmael:{full:'1号位单上；作者建议凑10名呼破，凑不够也能玩。'},wedgeOutis:{full:'1号位单上；凑满12名呼吸或破裂再去不思观望。'}};
const R108_PLAY={poiseRuptureTeam:{full:'必上蛇罗、君主宝、醉辛、惜春；蛇默也能尝鲜放1号位。单挂可选黑兽魁首（兔浮、马箱、鸡夫）或楔子奥、句点夫。',snakeShot:'全队只上蛇罗1只黑兽，君主宝连携必拉蛇罗。',five:'1号位推荐蛇罗、君主宝或醉辛。'},
 crimsonRing:{full:'也可以只上5人。要求5名上场的体系饰品，就得5个人都符合；流血、充能分开算。'},
 burnVideo:{dawn:'黎明浮、黎明辛、拇指罗都能放1号位。',thumb:'拇指辛替换的是黎明辛。',fallback:'没有拇指母子时，用三黎明＋雷横默。'},
 noirCharge:{full:'裁缝罗看情况放前或放后。',rose:'玫瑰默的 E.G.O 优质，能缓解槽位压力。不建议玫瑰罗、玫瑰虫。'},
 middleTeam:{full:'中指奥是主C，中指夫能给全队减伤。',six:'中指奥是主C；中指默有优质 E.G.O 可用。',burn:'中指奥是主C。目灯虫稳定最低速，不会打断嫉妒共鸣。'},
 pinkyVideo:{few:'可以改吃水中月等常规单通加成，不用拿赤红纠缠的蜘蛛巢。'},
 jeongIshmael:{full:'乌云还要求回合开始时，敌方沉沦强度与层数合计至少30。'},wildHeathcliff:{full:'乌云还要求回合开始时，敌方沉沦强度与层数合计至少30。'},
 noirYisang:{full:'凑不出8名子弹人格也能玩。'},wedgeOutis:{full:'12名含主位，呼吸、破裂可以混编；凑不齐就不去不思观望。'},
 drunkenSinclair:{full:'Dieci李箱、Dieci默尔索的弃牌被动能提高生存。'}};
function r108Team(){if(state.floor||!TEAM_IDS.includes(state.team))return;const pg=document.querySelector('#r14Rail .r14page'),lu=pg?.querySelector('.r20lineup'),ids=lu?.querySelector('.r20ids');if(!ids)return;
 pg.classList.add('r108team');const hud=pg.querySelector('.r66hud');
 if(hud&&!pg.querySelector('.r108sep'))hud.insertAdjacentHTML('beforebegin','<div class="r108sep" aria-hidden="true"><span>◆ 当前攻略 ◆</span></div>');
 // 每个头像下都一样的标签不重复写
 if(!ids.dataset.r108){ids.dataset.r108='1';const sm=[...ids.querySelectorAll('.r20id:not(.r21extra)>small')],cards=ids.querySelectorAll('.r20id:not(.r21extra)').length,sets=sm.map(s=>s.textContent.split(' · '));
  if(cards>=3&&sm.length>=cards-1){const same=sets.flat().filter((t,i,a)=>a.indexOf(t)===i&&sets.filter(s=>s.includes(t)).length>=cards-1);sm.forEach((s,i)=>{s.textContent=sets[i].filter(t=>!same.includes(t)).join(' · ')})}}
 const fold=pg.querySelector('.r36fold[data-fold="lineup"]');if(fold&&fold.parentElement!==lu)lu.prepend(fold);
 const V=fold?.querySelector('select')?.value||r21VarKey();
 if(state.team==='wedgeVideo'&&!lu.querySelector('.fillStatus')){
 const n=wedgeFillIds(r21VarKey()).length;
 ids.insertAdjacentHTML('beforebegin',`<b class="fillStatus">固定 ${r21VarKey()==='six'?4:5} 人＋${n===2?'已补齐 2 人':'下方待选 '+(2-n)+' 人'}</b>`);
 }
 const u=fold?.querySelector('summary u');if(u&&u.textContent!=='换人')u.textContent='换人'; /* 用户：不写“换了会影响什么”的提示句 */
 if(!lu.querySelector('.r108line')){const t=R108_LINE[state.team]?.[V],old=lu.querySelector(':scope>p.minor');const h=t!=null?escapeHTML(t):old?.innerHTML;if(h)(lu.querySelector('.wedge-fills')||ids).insertAdjacentHTML('afterend',`<p class="r108line">${h}</p>`)}
 const act=pg.querySelector('.r39run-actions');if(act&&act.parentElement!==lu)lu.append(act);
 // 横幅里和下面那句重复的部分去掉（绝望罗留下面的完整原句；超级中指、烧震的阵容名上面已经写了）
 const sub=hud?.querySelector('.r66sub');if(sub&&!sub.dataset.r108){sub.dataset.r108='1';const t=sub.textContent.trim();
  if(state.team==='despairRodion')sub.remove();
  else if(state.team==='middleTeam')sub.textContent=t.slice(t.lastIndexOf('；')+1);
  else if(state.team==='burnVideo')sub.textContent=V==='fallback'?'奉纳的雪茄只吃通用效果。':t.replace(/^[^：]*：/,'')}
 // 操作参考缩成一行，放到“玩法”页
 const play=document.querySelectorAll('#r14Rail .r14page')[1]?.querySelector('.r21play');
 if(play&&r161Now()==='xd'&&!SOLO()?.wip&&!play.querySelector('.r108op')){const x=R108_PLAY[state.team]?.[V];(play.querySelector(':scope>b')||play.firstElementChild)?.insertAdjacentHTML('afterend',`<p class="r108op"><b>操作：</b>${OP_MANUAL_TEAMS.has(state.team)?'部分战斗手动选技能或闪避更稳，看当层提示。':'成型后多数战斗可按 P，高层和特殊机制按当层提示手动打。'}</p>${x?`<p class="r108op">${escapeHTML(x)}</p>`:''}`)}}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r108Team()}catch(err){console.error(err)}return r}}
{let q=0;const sb=$('sheetBody');if(sb)new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;try{r108Team()}catch(err){console.error(err)}})}).observe(sb,{childList:true,subtree:true})}

// ===== R109（2026-12-18）：本队要合的排在合成页最前面；楼层饰品页把合成材料一起列出来 =====
const r109In=(n,p)=>!!p&&String(r29G(n)?.packs||'').split('；').some(x=>x&&r29NoSp(x)===r29NoSp(p));
const r109Has=n=>got(n)||state.r12Prediction.includes(canonical(n));
// 同一成品有几种配方时，取还缺材料最少的那条
const r109By=new Map();for(const f of R92D.fusion||[]){const k=canonical(f.o);r109By.set(k,[...(r109By.get(k)||[]),f])}
const r109Lack=f=>f.i.reduce((s,n)=>s+(r109Has(n)?0:r29G(n)?.recipe?5:1),0);
function r109Rec(o){const rs=r109By.get(canonical(o));return rs?rs.length>1?[...rs].sort((a,b)=>r109Lack(a)-r109Lack(b))[0]:rs[0]:null}
// 按作者原话核对（2026-12-18）：礼物、影子怪物“随缘”，都不算要合的；红神辛 / 楔子奥吃不到幼·兄登场（红神辛单拿登场专用音响就行）
const R110_ANY=new Set(['礼物','影子怪物']);
const R110_NO={crimsonSinclair:{'幼·兄登场':'登场专用音响'},wedgeOutis:{'幼·兄登场':''}};
// 作者说“从下方可选拿，不赌商店”，或作者没有单独提到的：标“可选”
const R110_OPT=new Set(['快乐的毛绒玩偶','震颤耦合']);
const r109Plain=n=>{const g=r29G(n);return !g||g.type==='通用'||!!g.recipe};
// “不用拿”里的不合；但观测 / 选项把它变成合成目标时（SOLO().fusion，如霜冻足迹），以合成目标为准
const r109Skip=()=>{const s=new Set((TEAM_PICKS[state.team]?.skip||[]).map(x=>canonical(x[0])));for(const n of SOLO()?.fusion||[])s.delete(canonical(n));return s};
// 同一次刷新里只算一次（刷新是同步的，微任务一到就作废）
let r109Memo=null;
function r109Need(){const key=state.team+'|'+state.floor;if(r109Memo?.key===key)return r109Memo.v;const v=r109NeedNow();r109Memo={key,v};queueMicrotask(()=>{r109Memo=null});return v}
function r109NeedNow(){const skip=r109Skip(),want=new Map();
 const goals=r17Goals().sort((a,b)=>(a.g==='S'?0:1)-(b.g==='S'?0:1));
 for(const n of SOLO()?.fusion||[])want.set(canonical(n),1);for(const x of goals)if(!want.has(canonical(x.n)))want.set(canonical(x.n),1);
 if(isPinky()&&['山茶花枝','破损的雨伞','破碎的眼镜','未寄出的信'].some(r109Has))want.set('山茶花、眼镜和送达的信',1);
 const out=[],used=new Set();
 const no=R110_NO[state.team]||{},plan=r109Plan();r155Cond(want,plan);
 for(const n of want.keys()){if(skip.has(n)||n in no||R110_ANY.has(n))continue;const f=r109Rec(n);if(!f||r108Short(f))continue;
  /* 卡包材料一件都没有、路线又不经过那个卡包：不列 */
  if(f.t&&!got(n)&&!f.i.some(r109Has)&&f.i.some(x=>!r109Plain(x)&&!plan.some(p=>r109In(x,p))))continue;
  if(f.t&&f.i.every(x=>used.has(x)))continue; /* 材料已全部留给更要紧的成品（如表壳、指针先合 Type E / Y） */
  f.i.forEach(x=>used.add(x));out.push(f)}
 return out}
// 本层：full = 材料在这一层能凑齐；some = 这一层有其中一部分
function r109Here(f,p){if(!f.t||!p||got(f.o))return '';const own=f.i.some(n=>!r109Has(n)&&r109In(n,p));if(!own)return '';return f.i.every(n=>r109Has(n)||r109In(n,p)||r29G(n)?.type==='通用')?'full':'some'}
function r109Floor(p,targets){const out=[],seen=new Set(),add=(n,m)=>{n=canonical(n);if(!seen.has(n)){seen.add(n);out.push({n,m})}};
 let need=[];try{need=r109Need()}catch(e){console.error(e)}
 const T=new Set(targets.map(canonical));
 /* 本层有材料、或作者把成品列在本层的：先放成品，后面跟着它的材料 */
 for(const f of need){if(got(f.o)||!(r109Here(f,p)||f.t&&T.has(canonical(f.o))))continue;add(f.o,'合成');for(const i of f.i)if(!r109Has(i)&&(r109In(i,p)||r29G(i)?.type==='通用'||T.has(canonical(i))))add(i,'合成材料')}
 for(const n of targets){const alt=R110_NO[state.team]?.[canonical(n)];if(!r109Drop(n))add(n,r109Rec(n)&&!got(n)?'合成':'');else if(alt)add(alt,'')}
 return out}
// 合成成品但本队不需要（人数不够、作者不要、材料已留给更要紧的成品）：不当目标显示
function r109Drop(n){if(got(n)||!r109Rec(n)||state.r12Prediction.includes(canonical(n)))return false;try{return !r109Need().some(f=>canonical(f.o)===canonical(n))}catch{return false}}
// R184：和卡包页同一条实时路线（换过卡包后，后面的层会重排；以前用开局存的旧路线，饰品会挂到别的卡包下面）
let r184Memo=null;
function r109Plan(){const key=[state.team,state.floor,JSON.stringify(state.packChoice),JSON.stringify(state.r12Prediction),JSON.stringify(state.completedPacks?.[state.team]||[])].join('|');
 if(r184Memo?.key!==key){let v=[];try{v=[...r12Plan()];if(state.floor)v[state.floor-1]=activePack()||v[state.floor-1]}catch{}r184Memo={key,v};queueMicrotask(()=>{r184Memo=null})}return [...r184Memo.v]}
// R110：这件成品在哪一层能合齐（-1 = 随时；0 = 已错过；99 = 已合成）
function r110At(f){if(got(f.o))return 99;if(f.i.length&&f.i.every(r109Has))return -2;const plan=r109Plan(),now=state.floor||1;let at=-1;
 for(const n of f.i){if(r109Has(n)||r109Plain(n))continue;const i=plan.findIndex((p,k)=>k+1>=now&&r109In(n,p));if(i<0)return 0;at=Math.max(at,i+1)}return at}
function r110Item(n,cls,note){n=canonical(n);const own=got(n),pred=state.r12Prediction.includes(n);
 return `<button type="button" class="r110i${own||pred?' have':''}${cls}" data-owned-gift="${escapeHTML(n)}" ${pred?'disabled':''} aria-pressed="${own}" title="${escapeHTML(n)}${pred?'（已开局观测）':own?'（已获得，点击取消）':'（点击记录已获得）'}">${giftImage(n)}<span>${own||pred?'✓ ':''}${escapeHTML(n)}</span>${r211Tags(n)}${note?`<small>${escapeHTML(note)}</small>`:''}</button>`}
function r110Row(f,at){const plan=r109Plan(),pack=at>0&&at<99?plan[at-1]:'',need=r108Need(f);
 const note=n=>{if(at===99||r109Has(n))return '';const g=r29G(n);if(g?.recipe)return r109Rec(n)?.i.join('＋')||g.recipe;if(g?.type==='通用')return '战斗 / 商店';if(pack&&r109In(n,pack))return '';
  const i=plan.findIndex(p=>r109In(n,p));return i>=0?`第${i+1}层 ${plan[i]}`:String(g?.packs||'').split('；')[0]};
 return `<div class="r110f">${r110Item(f.o,' out')}<b class="r110eq">＝</b><div class="r110m">${f.i.map(n=>r110Item(n,'',note(n))).join('')}</div><div class="r110t"><span class="r173n" title="已有材料（含开局观测）">${f.i.filter(r109Has).length}/${f.i.length}</span>${r155Opt(f)?'<span class="r110opt">可选</span>':''}${need?r92FuNote(f):''}<button type="button" class="r104det" data-item="${escapeHTML(f.o)}" title="查看${escapeHTML(f.o)}详情">详情</button></div></div>`}
function r110Need(need){const plan=r109Plan(),g=new Map();for(const f of need){const a=r110At(f);g.set(a,[...(g.get(a)||[]),f])}
 const rank=a=>a===99?1e4:a===0?1e3:a===-1?500:a===-3?400:a,keys=[...g.keys()].sort((a,b)=>rank(a)-rank(b));
 return keys.map(a=>{const o=f=>r155Opt(f)?2:f.o==='C型清扫人员装备套组'?0:1; /* 作者：W列车先合 C 型套组 */
  const rows=g.get(a).sort((x,y)=>o(x)-o(y)).map(f=>r110Row(f,a)).join('').replace(/^[^]*$/,h=>`<div class="r110rows">${h}</div>`);
  if(a===-2)return `<section class="r110g"><div class="r110h">材料已记齐 · 请核对游戏内库存</div>${rows}</section>`;
  if(a===-3)return `<section class="r110g"><div class="r110h"><span>材料在前面的层</span><small>拿到了就点一下记录</small></div>${rows}</section>`;
  if(a===99||a===0)return `<details class="r110g r110old"><summary class="r110h">${a?'已记录成品':'剩余路线未匹配到材料包'} <small>${g.get(a).length} 件</small></summary>${rows}</details>`;
  const now=a===state.floor,ic=a>0?packIcon(plan[a-1]):'';
  return `<section class="r110g${now?' now':''}"><div class="r110h">${ic?`<img src="${escapeHTML(ic)}" alt="">`:''}<span>${a>0?`第${a}层 ${escapeHTML(plan[a-1])}`:'不限楼层'}</span>${now?'<b class="r109now">本层找材料</b>':a>0?'':'<small>材料在战斗 / 商店拿</small>'}</div>${rows}</section>`}).join('')}
// R111：各队各阵容上场的同体系人数（按人格技能和作者原话数；阵容里写明要补的人也算）。合成效果大多要 5 名同体系上场
const R111_CNT={/*R227<*/gyCharge:{full:{充能:5,震颤:5},six:{充能:6,震颤:6},four11:{充能:5,震颤:5}},/*>R227*/gyWedge:{full:{呼吸:5,震颤:5},six:{呼吸:5,震颤:5}},gyPoise:{full:{呼吸:5,破裂:7},six:{呼吸:5,破裂:6},five:{呼吸:5,破裂:5}},burnVideo:{dawn:{烧伤:6,震颤:5},thumb:{烧伤:6,震颤:6},fallback:{烧伤:5,震颤:4}},wedgeVideo:{seven:{呼吸:5,震颤:5},six:{呼吸:5,震颤:5}},
 crimsonRing:{full:{流血:6,充能:6,环指:2}}, /* 作者：红派是充能＋流血双体系；环指技能视作获得充能 */
 noirCharge:{ishmael:{充能:5,震颤:5},full:{充能:5,震颤:5},rose:{充能:5,震颤:5},four11:{充能:5,震颤:5}},
 middleTeam:{full:{流血:5,烧伤:4,中指:5},six:{流血:6,烧伤:4,中指:6},burn:{流血:5,烧伤:5,中指:5}},
 poiseRuptureTeam:{full:{呼吸:6,破裂:6},snakeShot:{呼吸:6,破裂:6},five:{呼吸:5,破裂:5}}};
function r111Cnt(k){if(r108Solo())return 0;const t=R111_CNT[state.team];return (t?.[r21VarKey()]||t?.full||{})[k]||0}
const r111Ok=f=>{const n=r108Need(f);return !!n&&!n[2]&&r111Cnt(n[1])>=n[0]};
{const old=r92FuNote;r92FuNote=f=>{if(f.o==='虔诚')return '<span>回合开始时，至少 5 名上场人格有增加流血强度、施加流血层数或特殊流血的攻击技能。待命和 EGO 不计。</span>';const n=r108Need(f);if(!n||n[2]||r108Solo())return old(f);const c=(state.team==='wedgeVideo'?wedgeCounts(r21VarKey())[n[1]]:null)??r111Cnt(n[1]);return c>=n[0]?old(f):`<span class="r92warn">需${n[0]}名${escapeHTML(n[1])}上场，当前估算${c}名</span>`}}
// 本队人数够、能触发效果的其他合成：作者说不用的、会抢“本队可合”材料的、卡包不在路线上的不列；呼破的桶装烈酒作者说会弃牌、拖慢送达的信
function r111More(need){const ns=new Set(need),skip=r109Skip(),busy=new Set(need.filter(f=>!got(f.o)).flatMap(f=>f.i)),plan=r109Plan(),now=state.floor||1;
 return (R92D.fusion||[]).filter(f=>!ns.has(f)&&r111Ok(f)&&!skip.has(canonical(f.o))&&!f.i.some(x=>busy.has(x))&&!(state.team==='poiseRuptureTeam'&&f.o==='桶装烈酒')
  &&(!f.t||got(f.o)||f.i.every(x=>r109Has(x)||r109Plain(x)||plan.some((p,k)=>k+1>=now&&r109In(x,p)))))}
function r111Sec(list){if(!list.length)return '';const by=new Map();for(const f of list){const k=r108Need(f)[1];by.set(k,[...(by.get(k)||[]),f])}
 return `<section class="r110g r111"><div class="r110h">其他配方 · 人数按完整预设估算</div>${[...by].map(([k,fs])=>`<p><b>${escapeHTML(k)}</b> <small>预设${r111Cnt(k)}名${state.team==='wedgeVideo'?` · 当前已选约${wedgeCounts(r21VarKey())[k]??0}名`:''} · 生效需${r108Need(fs[0])[0]}名</small></p>${fs.map(f=>`<div class="r111f"><small class="r173n" title="已有材料（含开局观测）">${f.i.filter(r109Has).length}/${f.i.length}</small>${f.i.map(n=>r104GiftChip(n)).join('<span class="r104op">＋</span>')}<span class="r104op">→</span>${r104GiftChip(f.o,' out')}${f.o==='虔诚'?r92FuNote(f):''}<button type="button" class="r104det" data-item="${escapeHTML(f.o)}" title="查看${escapeHTML(f.o)}详情">详情</button></div>`).join('')}`).join('')}</section>`}
r104FusionPage=()=>{const all=R92D.fusion||[],kws=r92TeamKw(),solo=r108Solo(),need=r109Need(),more=r111More(need),nset=new Set([...need,...more]);
 const rest=all.filter(f=>!r108Short(f)&&!nset.has(f)),no=all.filter(r108Short).sort((a,b)=>Number(kws.includes(r108Need(b)?.[1]))-Number(kws.includes(r108Need(a)?.[1]))),themes=[...new Set(rest.filter(f=>f.t).map(f=>f.t))];
 const byT=themes.map(t=>`<p class="r72g"><b>${escapeHTML(t)}</b></p>${rest.filter(f=>f.t===t).map(r104FuCard).join('')}`).join('');
 const byK=R92_KWS.filter(k=>rest.some(f=>f.k===k)).sort((a,b)=>kws.includes(b)-kws.includes(a)).map(k=>`<p class="r72g"><b>${escapeHTML(k)}</b>${kws.includes(k)?' <small class="minor">本队体系</small>':''}</p>${rest.filter(f=>f.k===k).map(r104FuCard).join('')}`).join('');
 const sec=(t,s,h,cls='')=>h?`<details class="r29sec r104grp${cls}"><summary><b>${t}</b> <small>${s}</small></summary>${h}</details>`:'';
 return r17TrialLine()+`<div class="r16checkhead"><b>本队要合的 · 已合 ${need.filter(f=>got(f.o)).length}/${need.length}</b><button data-r12-next="1" ${state.floor===15?'disabled':''}>${state.floor===15?'最终层':'下一层 →'}</button></div>${solo?'<p class="r108warn">人数不够，部分体系饰品合了也没效果</p>':''}`
  +(need.length?`<div class="r110">${r110Need(need)}</div>`:'<p class="minor">这队没有作者要求合的饰品。</p>')
  +r111Sec(more)+sec('其他合成',rest.length+' 条',byK+byT)+(solo?sec('人数不够，无法使用',no.length+' 条',no.map(r104FuCard).join('').replaceAll('人数不够，无法使用 · ',''),' r108no'):'')
  +r104SourceChecklist(false)};
r16Checklist=r104FusionPage;

// ===== R112（2026-12-18）：点“已获得”先在画面上打勾，下一帧再记录和更新其余内容 =====
const r112Q=[];let r112Busy=false;
function r112Flush(){while(r112Q.length)toggleGift(r112Q.shift())}
function r112Mark(n){const c=canonical(n),q=r112Q.filter(x=>canonical(x)===c).length,on=got(c)!==(q%2===1); /* 排队里还没记下的也算 */
 for(const b of document.querySelectorAll('[data-owned-gift]')){if(canonical(b.dataset.ownedGift)!==c)continue;b.setAttribute('aria-pressed',on);
  if(b.matches('.r82g')){b.classList.toggle('got',on);continue} /* R173：卡包页直接记（用户 2026-12-24） */
  const chip=b.matches('.r104chip,.r110i');if(chip)b.classList.toggle('have',on);
  const t=b.querySelector('.r22txt>b,.glyph')||b.querySelector(':scope>span:not(.r107img)')||(b.childElementCount?null:b);if(!t)continue;
  if(t.matches('.glyph')||t===b)t.textContent=on?'✓':t.matches('.glyph')?'□':b.matches('.r10Got')?'○':'＋';
  else{const s=t.textContent.replace(/^✓ | ✓$/g,'');t.textContent=on?(chip?'✓ '+s:s+' ✓'):s}}}
function r112Tap(n){if(state.r12Prediction.includes(canonical(n)))return;r112Q.push(n);r112Mark(n);if(r112Busy)return;r112Busy=true;
 let done=false;const run=()=>{if(done)return;done=true;r112Busy=false;r112Flush()};requestAnimationFrame(()=>setTimeout(run,0));setTimeout(run,40)} /* 窗口在后台时不等画面 */
// 紧接着点别的、换层、关窗口前，先把刚点的记好
for(const t of ['click','change','keydown'])document.addEventListener(t,e=>{if(r112Q.length&&!e.target?.closest?.('[data-owned-gift]')){const x=t==='change'&&e.target.matches?.('#floor,#team')?e.target:null,v=x?.value;r112Flush();if(x)x.value=v}},true); /* R189：刚点完饰品就用下拉换层，选的层不会被重画改回去 */
addEventListener('pagehide',r112Flush);addEventListener('beforeunload',r112Flush);

// ===== R115（2026-12-18，用户要求）：识商店饰品——和“认卡包”分开的按钮、快捷键（Ctrl+Alt+E）、结果面板 =====
// 画面识别在主程序 gift-scan.cjs；这里列认出的饰品、说明和“详情”。R120（2026-12-19）曾要求不给购买推荐；R158（2026-12-24）用户改为：标“本队推荐”和“只有本层有”，推荐的说明排前面（方案 3）
// R250：结合已持有饰品（R247），货架直接标“⚡ 买完即合：XX”
// 商店推荐、合成提示和排序共用同一条件。已购、已有和待核实的格子不参与。
function shopActionable(o){return !!(o.x.name && o.x.kind==='gift' && !o.st && !o.x.low && !o.x.clipped)}
function r250ShopFuse(n){
 if(!n||got(n))return '';
 const c=canonical(n);
 let fs=[];try{const need=r109Need()||[];fs=need}catch{} /* R271：只提示本队要合的，“其他配方”不算 */
 for(const f of fs){
  if(!f?.o||got(f.o)||!Array.isArray(f.i))continue;
  const ins=f.i.map(canonical);if(!ins.includes(c))continue;
  const miss=ins.filter(x=>!r109Has(x));
  if(miss.length===1&&miss[0]===c)return canonical(f.o);
 }
 return '';
}
// st 空 = 货架上还能买的饰品
function r115Rows(items){return items.map((x,i)=>({x,i,st:x.kind==='skill'?'换技能':x.bought?'已购买':x.kind!=='gift'?'没认出':x.done?'买了 ✓':got(x.name)||(r129()?r129().starts(x.name):state.r12Prediction.includes(canonical(x.name)))?'已有':''}))}
if(window.MD_WINDOW?.scanGifts){
 const pack=$('r102ScanBtn');
 if(pack)pack.title='一键识屏：自动识别、认卡包（Ctrl+Alt+Q）、认商店（Ctrl+Alt+E）、算苦难';
 let sel=-1,fix=false,busy=false;const more=new Set(); /* more：说明展开了的格子（R157） */
 // R261：顶部识屏页签与入口菜单统一由 R261 渲染（「自动识别」排首位，紧跟 认卡包 / 认商店 / 算苦难 / 扫已持有）
 const tabs=()=>{};
 $('refBody')?.addEventListener('click',async e=>{const b=e.target.closest('[data-r115-tab]');if(!b||b.getAttribute('aria-pressed')==='true'||b.classList.contains('busy'))return;
  const s=b.textContent;b.classList.add('busy');b.textContent='识别中…';try{await(b.dataset.r115Tab==='giftScan'?window.MD_TRIGGER_GIFT_SCAN():window.MD_TRIGGER_SCREEN_SCAN())}finally{b.classList.remove('busy');b.textContent=s}});
 const old=renderReference;
 renderReference=(...a)=>{old(...a);if(currentRef?.kind!=='giftScan')return;
  const R=currentRef.item||{},btns='<span class="r102-hbtns"><button type="button" data-r115="scan">重扫</button><details class="r256more"><summary>更多</summary><div class="r256mmenu"><button type="button" data-r115="file">选图测试</button></div></details></span>';
  const head=t=>`<div class="r102-head r256head"><div><b>${t}</b> <small>${escapeHTML(r129()?.name()||TEAM_SHORT[state.team]||'')}${state.floor?' · 第 '+state.floor+' 层':''}</small></div>${btns}</div>`;
  if(!R.ok||!R.shop){$('refBody').innerHTML=head(R.ok?'未识别到商店货架':'识别失败')+`<p class="minor">${escapeHTML(R.ok?'打开商店的购买页，再按 Ctrl+Alt+E。用截图的话，要拍到完整的 4 列饰品。':R.error||'')}</p>`;return}
  const rows=r115Rows(R.items);const r265first=!rows[sel];if(r265first)sel=(rows.find(o=>!o.st)||rows.find(o=>o.x.name)||rows[0]).i;
  const top=Math.min(...R.items.map(x=>x.row));
  // R254/R256：统一 5 色语义标签（翠绿=买完即合 / 鎏金=优先S / 琥珀=仅本层 / 浅蓝=目标A / 灰=随缘B）
  const pk=TEAM_PICKS[state.team]||{S:[],A:[],B:[]};
  const tg=window.MD_HELD_BRIDGE?.teamGoals?.()||{};
  const setS=new Set([...(pk.S||[]),...(tg.core||[])].map(canonical));
  const setA=new Set([...(pk.A||[]),...(tg.recommended||[])].map(canonical));
  const setB=new Set([...(pk.B||[]),...(tg.optional||[])].map(canonical));
  const recItems=rows.filter(shopActionable).map(o=>{
   const nm=canonical(o.x.name),fuseOut=r250ShopFuse(nm),why=r158Why(nm),only=r158Only(nm);
   const isS=setS.has(nm),isA=setA.has(nm),isB=setB.has(nm);
   let pri=0,badge='',cls='';
   if(fuseOut){pri=50;badge=`买完即合「${fuseOut}」`;cls='fuse';}
   else if(isS){pri=40;badge=document.documentElement.lang==='en'?'Core':'本队核心';cls='pri';}
   else if(isA||why==='本队要拿'){pri=only?35:30;badge=document.documentElement.lang==='en'?'Wanted':'本队要用';cls='goal';}
   else if(why){pri=22;badge=why;cls='goal';}
   else if(isB){pri=15;badge=document.documentElement.lang==='en'?'Optional':'顺手买';cls='opt';}
   const rIdx=o.x.row-top;
   const pos=(rIdx===0?'上':'下')+(o.x.col+1);
   return {o,nm,pri,badge,cls,pos,fuseOut,only,why};
  }).filter(x=>x.pri>0).sort((a,b)=>b.pri-a.pri||a.o.i-b.o.i);
  if(r265first&&recItems[0])sel=recItems[0].o.i;
  const recHtml=recItems.length
   ? `<div class="r254shoprec"><div class="r254shead"><b>推荐购买（${recItems.length} 件）</b><small>刷新货架后点重扫</small></div><div class="r254slist">${recItems.map(x=>`<div class="r254srow ${x.cls}"><button type="button" class="r254smain" data-r115-sel="${x.o.i}"><span class="r254pos">${x.pos}</span>${r107Img(x.nm,true,true)}<span class="r254sinfo"><b>${escapeHTML(x.nm)}</b> <span class="r254stag ${x.cls}">${escapeHTML(x.badge)}</span>${x.only&&x.cls!=='only'?' <span class="r254stag only">仅本层</span>':''}${r157Cost(x.nm)}</span></button><button type="button" class="r254buy" data-r254-buy="${x.o.i}">买了</button></div>`).join('')}</div></div>`
   : `<div class="r254shoprec empty"><b>本轮货架暂无本队优先饰品</b><small>点游戏内「刷新」换货后自动重新识别</small></div>`;
  const cell=o=>{const nm=o.x.name||'',fuseOut=shopActionable(o)?r250ShopFuse(nm):'';const isPri=shopActionable(o)&&(!!fuseOut||setS.has(canonical(nm))||!!r158Why(nm));return `<div class="r115w" style="grid-column:${o.x.col+1};grid-row:${o.x.row-top+1}">${nm?`<button type="button" class="r115i" data-item="${escapeHTML(nm)}" title="效果、来源、配方">详情</button>`:''}<button type="button" class="r115c${o.st?' off':''}${isPri?' r254hot':''}" data-r115-sel="${o.i}" aria-pressed="${o.i===sel}">${nm?r107Img(nm,true):'<span class="r115q">?</span>'}<b>${escapeHTML(nm||(o.st==='没认出'?'?':o.st))}</b>${o.st&&(nm||o.st==='没认出')?`<small>${o.st}</small>`:''}${shopActionable(o)?(fuseOut?`<small class="r158t r250fuse">即合 ${escapeHTML(fuseOut)}</small>`:'')+(r158Why(nm)?'<small class="r158t">推荐</small>':'')+(r158Only(nm)?'<small class="r158t r158o">仅本层</small>':''):''}</button></div>`};
  const s=rows[sel],nm=s.x.name,edit=s.x.kind!=='skill'&&!s.x.bought,selFuse=shopActionable(s)?r250ShopFuse(nm):'';
  const alts=(s.x.alts||[]).filter(a=>a!==nm).slice(0,4);
  const box=`<section class="r115d"><div class="r256drow"><div><b>${escapeHTML(nm||(s.st==='没认出'?'这格没认出':s.st))}</b>${nm&&s.st?` <span class="r102-tag">${s.st}</span>`:''}${s.x.low?' <small class="minor">待核对</small>':''}${selFuse?`<div class="r250fusepill">买完即合「${escapeHTML(selFuse)}」</div>`:''}${nm&&r129()?.need(nm)?`<p class="r108need">${r129Need(r129().need(nm))}</p>`:''}</div><div class="r102-acts">${nm&&(!s.st||s.x.done)?`<button type="button" data-r115="buy">${s.x.done?'撤销':'买了'}</button>`:''}${edit?`<button type="button" data-r115="fix">${nm?'纠错':'自选'}</button>`:''}</div></div>
   ${fix&&edit?`<div class="r102-fixbox">${alts.length?`<div class="r102-fixchips"><small>可能是：</small>${alts.map(a=>`<button type="button" data-r115-set="${escapeHTML(a)}">${escapeHTML(a)}</button>`).join('')}</div>`:''}<div class="r102-fixrow"><input class="r102-fixsel" id="r115in" list="r115all" placeholder="输入饰品名" aria-label="饰品名"><datalist id="r115all">${Object.values(R29_KB).map(x=>`<option value="${escapeHTML(x.cn)}">`).join('')}</datalist><button type="button" data-r115="set">确定</button></div></div>`:''}</section>`;
  const namedRows=rows.filter(o=>o.x.name).sort((a,b)=>(shopActionable(b)&&!!r250ShopFuse(b.x.name))-(shopActionable(a)&&!!r250ShopFuse(a.x.name))||(shopActionable(b)&&!!r158Why(b.x.name))-(shopActionable(a)&&!!r158Why(a.x.name)));
  $('refBody').innerHTML=head('商店货架')+recHtml+`<div class="r115g">${rows.map(cell).join('')}</div>${box}${namedRows.length?`<details class="r256fold"><summary>展开全部货架说明（${namedRows.length} 件）</summary><p class="minor zhint">简短说明由 AI 整理，以完整说明为准。</p><div class="r157list">${namedRows.map(o=>r157Row(o,o.i===sel,more.has(o.i))).join('')}</div></details>`:''}${R.cut?'<p class="minor">有一行只露出一半，滚动后再识一次。</p>':''}`};
 {const all=renderReference;renderReference=(...a)=>{all(...a);tabs()}}
 $('refBody')?.addEventListener('toggle',e=>{const i=e.target?.dataset?.r157d;if(i!=null)more[e.target.open?'add':'delete'](+i)},true);
 const show=async (r,opts)=>{if(r?.cancelled)return;if(opts?.auto&&(!r?.ok||!r?.shop||window.MD_FLOOR_FOLLOW?.isPaused?.()))return;sel=-1;fix=false;more.clear();if(opts?.auto)await window.MD_FLOOR_BRIDGE?.expandFromStrip?.();if(!r60Snap)r60Take();const item=r||{ok:false,error:'识别失败'};
  if(currentRef?.kind==='giftScan'){currentRef.item=item;renderReference()}else reference('认商店饰品','giftScan',item)};
 const run=async (fn,opts)=>{if(busy)return;busy=true;pack?.classList.add('busy');
  try{if(!opts?.auto&&document.documentElement.classList.contains('mdStrip'))await window.MD_WINDOW.setMode?.('compact');const nav=opts?.auto?null:r301Mark(),res=await r119Scan('gift',fn);if(!nav?.())await show(res,opts)}catch(e){if(!opts?.auto)await show({ok:false,error:e?.message||'识别失败'})}finally{busy=false;pack?.classList.remove('busy')}};
 const scan=o=>run(()=>window.MD_WINDOW.scanGifts(o),o);
 // R311：刷新货架后用现成的画面重认；结果和现在一样就不重画，窗口不闪。返回认没认成
 window.MD_REFRESH_SHOP=async png=>{if(busy)return false;busy=true;let r;try{r=await window.MD_WINDOW.scanGifts({png})}catch{}finally{busy=false}
  if(!r?.ok||!r.shop||!(r.items||[]).some(x=>x.name))return false;
  const key=it=>(it?.items||[]).map(x=>[x.row,x.col,x.kind,x.name||''].join()).join('|');
  if(currentRef?.kind==='giftScan'&&key(currentRef.item)===key(r)){r313Done(currentRef.item);return true}
  if(currentRef&&currentRef.kind!=='giftScan')return false;
  await show(r,{auto:true});if(currentRef?.item===r)r313Done(r);return true};
 // 点识屏按钮：先选认哪一种，不自动截屏（用户 2026-12-18）
 window.MD_SCAN_MENU=()=>{if(currentRef?.kind==='scanMenu')return;if(!r60Snap)r60Take();reference('识屏','scanMenu',{})};
 window.MD_WINDOW?.onGiftScanTrigger?.(()=>scan());window.MD_TRIGGER_GIFT_SCAN=scan;
 const set=n=>{const x=currentRef.item.items[sel],c=r29G(n)?.cn;if(!x||!c)return false;Object.assign(x,{kind:'gift',name:c,low:false,clipped:false,done:false});fix=false;renderReference();return true};
 $('refBody')?.addEventListener('click',e=>{if(currentRef?.kind!=='giftScan')return;
  const qb=e.target.closest('[data-r254-buy]');
  if(qb){const idx=+qb.dataset.r254Buy,x=currentRef.item?.items?.[idx];if(x?.name){x.done=!x.done;if(got(x.name)!==x.done)toggleGift(x.name);else renderReference()}return}
  const c=e.target.closest('[data-r115-sel]'),q=e.target.closest('[data-r115-set]'),b=e.target.closest('[data-r115]');
  if(c){sel=+c.dataset.r115Sel;fix=false;renderReference();return}
  if(q){set(q.dataset.r115Set);return}if(!b)return;const k=b.dataset.r115;
  if(k==='scan')scan();else if(k==='file')run(()=>window.MD_WINDOW.scanGiftsPickFile());
  else if(k==='fix'){fix=!fix;renderReference()}
  else if(k==='set'){const i=$('r115in');if(i&&!set(i.value.trim())){i.value='';i.placeholder='没有这个名字，请从列表里选'}}
  else if(k==='buy'){const x=currentRef.item.items[sel];x.done=!x.done;if(got(x.name)!==x.done)toggleGift(x.name);else renderReference()}});
}

// ===== R117：顶栏留识屏 / 缩成一条 / 放大（R145 放回来）/ ⋯（R280 挪到这）/ – / × =====
document.addEventListener('click',e=>{if(e.target.closest?.('#native-strip')&&!$('reference')?.hidden)$('closeRef')?.click()},true); /* 缩成一条前先关掉打开着的面板 */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-r147]');if(!b||!window.MD_WINDOW?.setWinSize)return; /* R147：大、小窗口各选大小 */
 const v=await window.MD_WINDOW.setWinSize(b.dataset.r147,b.dataset.k);if(v)document.querySelectorAll('[data-r147]').forEach(x=>{const on=v[x.dataset.r147+'Key']===x.dataset.k;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)})});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-r116]'),W=window.MD_WINDOW;if(!b||!W?.get)return;const a=b.dataset.r116;
 const v=await W.get();
 if(a==='edge'){const n=await W.setEdgeDock(!v.edgeDock);r148Set(b,n?.edgeDock)}});
if(window.MD_WINDOW?.setEdgeDock)document.addEventListener('change',e=>{if(e.target.tagName==='SELECT')e.target.blur()}); /* R118：选完下拉框就放开，不然贴边时不会收起 */
// ===== R119：识屏进度条 =====
// 主程序截完屏（或选好截图）才开始走；快慢照上一次实际用时估，认完才到头
let r119Kind='',r119Raf=0;const r119Ms={pack:1500,gift:3000,trial:5000,event:1500};
function r119Bar(){let b=$('r119bar');if(!b){document.body.insertAdjacentHTML('beforeend','<div id="r119bar" role="progressbar" aria-label="识别进度" aria-valuemin="0" aria-valuemax="100" hidden><b></b><span><i></i></span></div>');b=$('r119bar')}return b}
function r119Start(){if(!r119Kind)return;const b=r119Bar(),i=b.querySelector('i'),t0=performance.now(),T=r119Ms[r119Kind];
 b.querySelector('b').textContent={gift:'正在认商店饰品…',trial:'正在认苦难…',event:'正在认事件…'}[r119Kind]||'正在认卡包…';b.hidden=false;b.dataset.t0=t0;cancelAnimationFrame(r119Raf);
 const step=()=>{const p=95*(1-Math.exp(-2*(performance.now()-t0)/T));i.style.width=p+'%';b.setAttribute('aria-valuenow',Math.round(p));r119Raf=requestAnimationFrame(step)};step()}
// R301：点了“认一次”，结果还没出来就去看别的了 → 结果不再弹出来盖住。r301Mark() 返回一个函数，问“玩家走开了没”
var r301N=0;
function r301Mark(){let ref,n,team;setTimeout(()=>{ref=currentRef;n=r301N;team=state.team},50);return()=>ref!==undefined&&(n!==r301N||team!==state.team||(currentRef!==ref&&!!currentRef))}
document.addEventListener('click',e=>{if(e.target.closest?.('[data-r14-tab],#r14Left,#r14Right'))r301N++},true);
async function r119Scan(kind,fn){r119Kind=kind;try{return await fn()}finally{r119End(kind)}}
function r119End(kind){{r119Kind='';const b=$('r119bar');
 if(b&&!b.hidden){cancelAnimationFrame(r119Raf);const ms=performance.now()-Number(b.dataset.t0);if(ms>150)r119Ms[kind]=Math.min(8000,ms);b.querySelector('i').style.width='100%';b.setAttribute('aria-valuenow',100);setTimeout(()=>{if(!r119Kind)b.hidden=true},220)}}}
window.MD_WINDOW?.onScanBusy?.(r119Start);
// R286（用户 2026-12-31）：苦难、事件识别也用这个进度条
window.MD_SCAN_BAR={start(kind){if(r119Kind)return;r119Kind=kind;r119Start()},end(kind){if(r119Kind===kind)r119End(kind)}};
// ===== R129（2026-12-21）：用“我的攻略”时，识屏、搜索、饰品详情、已获得都按那份攻略，不碰背后的内置队伍 =====
function r129(){const c=window.MD_CUSTOM_GUIDE;return c?.on?.()?c:null}
function r129Need(x){return `<span class="${x.ok?'r92ok':'r92warn'}">${escapeHTML(x.text+(x.ok?'':'，不生效'))}</span>`}
window.MD_GIFT_CANON=canonical;window.MD_CG_GOT=n=>r112Mark(n);window.MD_TOAST=r54Toast;
window.MD_CG_SWITCH=()=>{if(currentRef)renderReference();update();r92Render()}; /* 换攻略、停用攻略后整页重画，“已获得”跟着换 */
{const old=got;got=n=>{const c=r129();return c?c.isGot(n):old(n)}}
{const old=toggleGift;toggleGift=n=>{const c=r129();if(!c)return old(n);c.toggleGot(canonical(n));if(currentRef)renderReference()}}
{const old=r112Tap;r112Tap=n=>{r129()?toggleGift(n):old(n)}}
{const old=r92TeamKw;r92TeamKw=()=>{const c=r129();return c?c.kws().map(x=>x.k).filter(k=>R92_KWS.includes(k)):old()}}
{const old=r92FuNote;r92FuNote=f=>{const c=r129();if(!c)return old(f);const x=c.need(f.o,f.k);return x?r129Need(x):'<span class="r92ok">没有人数要求</span>'}}
// ===== R122：14–15 层的备选也只放低难度卡包（玩家手选的不动），不够时用低难度名单补上 =====
{const old=packCandidates;packCandidates=()=>{const list=old(),f=state.floor||0;if(f<14)return list;
 const soft=[...new Set([...(R44B[state.team]?.soft||r44Soft()),...(window.MD_SOLO_SOFT||[])])],own=r53Choice(f),cur=r12Plan()[f-1],done=r38Done(),avoid=SOLO()?.avoid||[];
 const keep=list.filter(n=>n===own||n===cur||soft.includes(n));
 for(const n of soft)if(keep.length<3&&!keep.includes(n)&&!done.has(n)&&!avoid.includes(n)&&floorAllowed(n)!==false)keep.push(n);
 return keep}}
{const plan=r12Plan;r12Plan=(...b)=>{const p=plan(...b);return Array.isArray(p)&&window.MD_PACK_NAME?p.map(n=>n&&window.MD_PACK_NAME(n)):p}} /* R310：同一个包只用一种写法，要排在 R121 前面 */
// ===== R121：路线铁律——第 1–15 层同一个卡包只出现一次（普通版 / 复刻版算同一个）=====
// 原来的补位只看“现在在第几层”，玩家没点确认就往下走时，必去包会跟着一层层往后挪（超级中指 13、14、15 层全是即刻处刑时间）。
// 现在从第 1 层按顺序重走一遍：每层是“玩家手选的包”，没手选就是当时显示的包；走过的层固定不动，只有玩家换了包才重排后面。
// 结果和当前停在哪层无关。新加的路线规则要写在这一段前面，这一段必须是最后一层。
const R121_FAM=n=>String(n||'').replace(/\s+/g,'').replace(/复刻$/,'');
{const inner=r12Plan;let memoKey='',memo=null,cleaning=false;
 const choiceKey=f=>{const sf=state.floor;state.floor=f;try{return (state.team==='burnVideo'?'route-v2:':'')+packKey()}finally{state.floor=sf}};
 const replay=()=>{
  const M={};for(let f=1;f<=15;f++){const n=r53Choice(f);if(n)M[f]=n}
  const keys=Array.from({length:16},(_,f)=>f?choiceKey(f):''),rest={...state.packChoice};for(let f=1;f<=15;f++)delete rest[keys[f]];
  const run=(floor,picks)=>{const sf=state.floor,sc=state.packChoice,c={...rest};for(const [f,n] of Object.entries(picks))if(n)c[keys[f]]=n;
   state.floor=floor;state.packChoice=c;try{return inner()}finally{state.floor=sf;state.packChoice=sc}};
  let p=run(0,{});if(!Array.isArray(p)||p.length<15)return p;
  const walked={},seen=new Set(),passed={},soft=R44B[state.team]?.soft||r44Soft(),avoid=SOLO()?.avoid||[],excl=window.MD_R50_EXCL?.()||[];
  const bad=n=>!n||passed[R121_FAM(n)]>=2||seen.has(R121_FAM(n)),all=Object.keys(PACKAGE_INFO),t=SOLO(),base=p;
  // R210：只从这位作者给这队讲过的包里找；第 5–10 层不够时，把他排在 11–13 层、这层也能出现的包提前；还是没有就留空
  const own=[...(t?.fillOrder?.({get:r36Get})||[]),...r60Order(),...(t?.mid?.optional||[]),...Array.from({length:6},(_,i)=>STORE[state.team][i+5]?.packs||[]).flat(),];
  const got2=n=>r23Wasted(n)&&!(t?.keepPacks||[]).includes(n); /* 本队要的饰品开局都观测到了 */
  const taken=(n,f)=>Object.entries(M).some(([g,m])=>+g!==f&&R121_FAM(m)===R121_FAM(n));
  // 找替补：later=false 时不看后面楼层的手选，这样后面换包不会倒过来改前面走过的层
  const spare=(f,later)=>{const q=run(f,later?{...walked,...M}:walked),free=n=>!bad(n)&&!(later&&taken(n,f))&&r60Can(n,f)!==false;
   const fits=n=>free(n)&&!finished(n)&&!avoid.includes(n)&&!got2(n)&&!(R53_CAP[n]<f)&&(n!=='时间杀人时间复刻'||f>=10)&&(f<14||soft.includes(n));
   const twin=n=>(R60_EITHER[state.team]||[]).some(g=>g.includes(n)&&g.some(x=>x!==n&&seen.has(R121_FAM(x)))); /* 二选一已经走了一个 */
   const said=n=>r210Said(n)&&(n!==R60_NS||base.includes(n)),first=n=>said(n)&&!twin(n)&&(!R210_IF.includes(n)||base.includes(n));
   const list=[q[f-1],...q.slice(f,f<=10?10:15),...(f>=14?soft:[]),...(STORE[state.team][f]?.packs||[]),...(f>=5&&f<=10?own:[]),...(f>=11?[...(t?.late||[]),...soft]:[])],good=n=>fits(n)&&!excl.includes(n);
   // R213：作者没说死不能走的包（fillIf：[包, 要先走过的配套包]）排在 11–13 层的包前面
   const more=f>=5&&f<=10?(t?.fillIf?.({get:r36Get})||[]).find(([n,w])=>said(n)&&fits(n)&&(!w||seen.has(R121_FAM(w))))?.[0]:'',
    /* 被换掉过两次的包平时不再推，但缺包时先拿它补，不留空层（用户：第 1–15 层每层都要有一个，且不重复） */
    left=n=>!!n&&!seen.has(R121_FAM(n))&&first(n)&&!(later&&taken(n,f))&&r60Can(n,f)!==false&&!finished(n)&&!avoid.includes(n)&&!got2(n)&&!(R53_CAP[n]<f)&&(n!=='时间杀人时间复刻'||f>=10)&&(f<14||soft.includes(n))&&!excl.includes(n),
    rest=[...(f>=5&&f<=10?q.slice(10,13):[]),...all];
   return list.find(n=>first(n)&&good(n))||more||list.find(left)||rest.find(n=>first(n)&&good(n))||rest.find(left)||[...list,...rest].find(n=>said(n)&&good(n))
    ||all.find(n=>said(n)&&free(n)&&r60Can(n,f)===true&&!excl.includes(n))||(t?.notNow?'':all.find(n=>said(n)&&free(n)&&r60Can(n,f)===true))||''};
  // R214（用户 2026-12-25：重要的包换掉后还要能再出现）：默认路线里的必走包没走过、这层还能刷到，第 10 层前剩下的楼层又只够走必走包时，先给必走包；同一个包换掉满 3 次就当玩家不想走，不再催
  const same=(a,b)=>R121_FAM(a)===R121_FAM(b),mustL=(t?t.lastCall||t.mid.must:R60_OLD[state.team]||[]).filter(n=>base.slice(0,10).some(b=>same(b,n)));
  const breath=[...R60_BLOOD,R60_NS]; /* 呼吸 / 充血二选一的包，走了一个就不催另一个 */
  const lastCall=(f,n)=>{if(f<5||f>10)return n;const L=mustL.filter(m=>!seen.has(R121_FAM(m))&&!(passed[R121_FAM(m)]>=3)&&!finished(m)&&!excl.includes(m)&&!(breath.includes(m)&&breath.some(x=>!same(x,m)&&seen.has(R121_FAM(x))))&&Array.from({length:11-f},(_,i)=>f+i).some(g=>r60Can(m,g)!==false));
   if(!L.length||L.length<11-f)return n;const T=L.slice(0,11-f);if(n&&T.some(m=>same(m,n)))return n;
   const ok=T.filter(m=>r60Can(m,f)!==false&&(m!=='时间杀人时间复刻'||f>=10));return ok.find(m=>!p.slice(f,10).some(x=>same(x,m)))||ok[0]||n};
  for(let f=1;f<=15;f++){
   let n=p[f-1];if(bad(n)||(got2(n)&&!base.includes(n)))n=spare(f,false)||(n&&!seen.has(R121_FAM(n))?n:'');n=lastCall(f,n);
   if(M[f]){const was=R121_FAM(n);if(was&&was!==R121_FAM(M[f]))passed[was]=(passed[was]||0)+1; /* 推荐过但玩家走了别的：最多再推一次，之后只留在备选里 */
    n=M[f]}
   else if(taken(n,f))n=spare(f,true); /* 玩家在别的楼层手选了同一个包：以手选为准 */
   walked[f]=n;if(n)seen.add(R121_FAM(n));if(n!==p[f-1]&&f<15)p=run(f,walked)}
  return Array.from({length:15},(_,i)=>walked[i+1]||'').concat(p.slice(15))};
 r12Plan=()=>{if(SOLO()?.wip)return Array(15).fill(''); /* R150：半成品队伍还没有路线，不能拿别的包来凑 */
  if(!cleaning&&!r129()){cleaning=true;try{r185Clean()}catch{}finally{cleaning=false}} /* R191：先去掉重复的手选（以最后一次选的为准），旧存档、识屏进来的也一样 */
  const sf=state.floor;let key;state.floor=0;try{key=JSON.stringify(state)}finally{state.floor=sf}
  if(key!==memoKey||!memo){memo=replay();memoKey=key}
  return [...memo]}}
// ===== R148（用户 2026-12-22，方案 A）：设置分“窗口 / 外观 / 其他”三页；每块归哪页由 overlay.css 按类名决定 =====
let r148Tab='';
function r148Paint(){const b=$('refBody');if(!b)return;const on=currentRef?.kind==='r13detail'&&currentRef.item==='settings';
 if(!on){b.removeAttribute('data-r148');return}
 const tabs=[...(window.MD_WINDOW?.get?[['win','窗口']]:[]),['look','外观'],['more','其他']];if(!tabs.some(t=>t[0]===r148Tab))r148Tab=tabs[0][0];
 b.dataset.r148=r148Tab;$('refTitle').textContent='设置';
 if(!b.querySelector('.r148tabs'))b.insertAdjacentHTML('afterbegin','<div class="r148tabs" role="tablist">'+tabs.map(([k,n])=>'<button type="button" role="tab" data-r148tab="'+k+'">'+n+'</button>').join('')+'</div>');
 b.querySelectorAll('[data-r148tab]').forEach(x=>{const c=x.dataset.r148tab===r148Tab;x.classList.toggle('on',c);x.setAttribute('aria-selected',c)})}
{const old=renderReference;renderReference=(...a)=>{const r=old(...a);r148Paint();return r}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-r148tab]');if(t){r148Tab=t.dataset.r148tab;r148Paint();$('refBody').scrollTop=0;return}
 if(e.target.closest('#settings'))r148Tab='';else if(e.target.closest('[data-r38="open-settings"]'))r148Tab='more'},true);
// ===== R150（2026-12-22）：半成品队伍（solo-teams.js 里 wip = true，目前是醉辛单通）——没有路线时每层只写“等待更新” =====
const r150Wait=()=>{const t=SOLO()||{},pk=t.wipPacks?.(x=>(state.r12Prediction||[]).includes(x),t.support?.[0]?r26Count(t.support[0].key):0)||[];return `<div class="panelCard r150wait"><b>路线等待更新</b><p>${escapeHTML(t.wipWhy||'这队的 1–15 层卡包路线还没有整理好，这里先不排，免得带错路。')}</p>`+(pk.length?`<b>作者已经说到的卡包</b><dl class="r84quick r150obs">${pk.map(([a,b,c])=>`<dt>${escapeHTML(a)}</dt><dd${c?' class="r205chg"':''}>${escapeHTML(b).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}</dd>`).join('')}</dl>`:'')+'<p>现在能看：阵容、后台被动、玩法、换技能、E.G.O、开局观测。</p>'}; /* R205 */
// 迷你条、搜索等别处也不能拿通用卡包当成这队的路线
{const old=activePack;activePack=(...a)=>SOLO()?.wip?'':old(...a)}
{const old=packCandidates;packCandidates=(...a)=>SOLO()?.wip?[]:old(...a)}
{const old=r22StripPaint;r22StripPaint=(...a)=>{const el=$('r22strip');if(el&&state.floor&&SOLO()?.wip){el.innerHTML='<b>路线等待更新</b>';return}return old(...a)}}
{const old=r15Rail;r15Rail=(names,panels)=>{if(!SOLO()?.wip||!state.floor)return old(names,panels);
 r14Index=0;return old(['路线'],[r150Wait()+'<button type="button" data-r150-home>回到开局准备</button></div>'])}}
document.addEventListener('click',e=>{if(e.target.closest('[data-r150-home]'))jump(0)});
// 开局准备里：路线列表换成等待说明＋观测怎么选；不思观望是路线选项，先不放；饰品页先列作者提到的饰品
function r150Setup(){const t=SOLO();if(!t?.wip||state.floor)return;const root=$('sheetBody'),pk=TEAM_PICKS[state.team]||{};
 const hint=[...root.querySelectorAll('.opening-observation p.minor')].find(p=>p.textContent.includes('路线会随之更新'));if(hint)hint.textContent='按本局实际观测填写，最多三件。';
 const r=root.querySelector('.r36predroute');if(r&&!r.querySelector('.r150wait'))r.innerHTML='<b>观测怎么选</b><dl class="r84quick r150obs">'+t.predict.options.filter(n=>t.notes[n]).map(n=>`<dt>${escapeHTML(n)}</dt><dd>${escapeHTML(t.notes[n])}</dd>`).join('')+'<dt>经济饰品</dt><dd>上面的都不想要时再选，在框里标“省钱”的里挑。具体几件等视频确认。</dd></dl>'+r150Wait()+'</div>';
 let set=root.querySelector('.opening-route-settings');if(set&&!t.choices?.some(c=>c.key==='letter')){set.remove();set=null} /* R205：没有路线、也没有换技能选项时，这块点了没变化 */
 if(set){for(const b of set.querySelectorAll('.r26ns'))if(b.querySelector(':scope>b')?.textContent==='不思观望')b.remove();const s=set.querySelector('summary span');if(s)s.innerHTML='换技能设置 <small>'+escapeHTML(s.textContent.replace('路线设置','').replace(/\s*·\s*不思观望.*$/,''))+'</small>';
  const note=set.querySelector('.opening-route-note'),eff=set.querySelector('.r36eff');if(note)note.textContent='按观测：观测了山茶花枝或破碎的眼镜，就按吃满送达的信换技能。';if(eff)eff.textContent='安排＝换 114，跳过＝换 105。结果看“玩法”页的换技能。';}
 const g=root.querySelector('.r27gifts');if(g&&!g.dataset.r150){g.dataset.r150='1';g.innerHTML='<b>作者提到的饰品</b><p class="minor">路线整理好以后，会改成按楼层列。</p><div class="r16checkgrid">'+[...(pk.S||[]),...(pk.A||[])].map(n=>r22Tile(n)).join('')+'</div>'}}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r150Setup()}catch(err){console.error(err)}return r}}
// ===== R151（2026-12-23）：🔍 卡包 / Boss / 饰品互相能搜到（Boss 名→卡包、卡包名→Boss 和饰品、第几层、简称、打错字），饰品写明来源卡包，卡包能按楼层筛选 =====
// 代码副本 tools/migrations/r151-search.js.txt；简称只收 CLAUDE.md 里用户确认过的，其余按“首字相同、字序一致”认
const R151_NICK={黑云会副会长:'黑云会 副组长',盾牌:'灰色星座的加护',翅膀:'可用之处已尽，郁积的憎恶',马恩那:'未照耀的荣光',怀表E:'怀表：Type E',怀表L:'怀表：Type L',怀表P:'怀表：Type P',怀表Y:'怀表：Type Y'};
const R151_SAME=[[/^(加血|回血|回体力|恢复体力)$/,/恢复.{0,14}体力/,'恢复体力'],[/^(钱|加钱|金币)$/,/经费/,'经费']];
const r151Floor=q=>{const m=/^第?(\d{1,2}|十[一二三四五]?|[一二三四五六七八九])层$/.exec(q);if(!m)return 0;const n=/\d/.test(m[1])?+m[1]:m[1][0]==='十'?10+'一二三四五'.indexOf(m[1][1]||'x')+1:'一二三四五六七八九'.indexOf(m[1])+1;return n>=1&&n<=15?n:0};
let r151PF=null;function r151Fl(n){r151PF??=new Map(Object.entries(window.MD_PACK_FLOORS||{}).map(([k,v])=>[r92N(k),v]));const f=r151PF.get(r92N(n));return f&&f.length===2?f:null}
const r151FlText=f=>f?(f[0]===f[1]?`第 ${f[0]} 层`:`第 ${f[0]}–${f[1]} 层`):'';
const r151In=f=>{if(!r92S.fl)return true;const [a,b]=r92S.fl.split('-').map(Number);return !!f&&f[0]<=b&&f[1]>=a};
const r151Abbr=(q,n)=>q.length>=2&&q.length<n.length&&n[0]===q[0]&&r40Sub(q,n)===1;
const r151Typo=(q,n)=>q.length>=3&&Math.abs(q.length-n.length)<=2&&(q.length===3&&n.length===3?[...q].filter((c,i)=>c===n[i]).length===2:Math.max(r40Sub(q,n),r40Sub(n,q))>=.7);
let r151PM=null;function r151Packs(){return r151PM??=(r54Catalog??=r54SearchIndex()).packs.map(p=>{const n=r92N(p.name),gifts=new Map();
  for(const g of window.MD_KB_PACK_GIFTS?.[p.name]||[])gifts.set(g,'专属饰品');
  for(const k of Object.values(window.MD_KB_GIFTS||{}))for(const o of k.obtain||[])if(r92N(o.pack)===n&&!gifts.has(k.cn))gifts.set(k.cn,'事件饰品');
  return {p,n,ne:r92N(p.en||''),fl:r151Fl(p.name),gifts:[...gifts]}})}
const r151Boss=n=>(window.MD_BOSS_VIEW?.packBosses(n)||[]).map(b=>window.MD_BOSS_VIEW.cleanName(b.cn));
const r151Why={pack:new Map(),boss:new Map(),gift:new Map()};
// 名字对得上的卡包（含简称），给 Boss、饰品反查用
function r151ByName(q){if(q.length<2)return [];const all=r151Packs(),hit=all.filter(x=>x.n.includes(q)||x.ne.includes(q));return hit.length?hit:all.filter(x=>r151Abbr(q,x.n))}
r92FindPacks=q=>{const why=r151Why.pack;why.clear();const all=r151Packs().filter(x=>r151In(x.fl));if(!q)return all.map(x=>x.p);
 const fl=r151Floor(q);if(fl)return all.filter(x=>x.fl&&x.fl[0]<=fl&&x.fl[1]>=fl).map(x=>x.p);
 const rows=all.map(x=>{const r=x.n===q||x.ne===q?0:x.n.startsWith(q)||x.ne.startsWith(q)?1:x.n.includes(q)||x.ne.includes(q)?2:9;if(r<9)return {x,r};
  if(r151Abbr(q,x.n))return {x,r:3};if(q.length<2)return {x,r};
  const b=r151Boss(x.p.name).filter(n=>r92N(n).includes(q));if(b.length){why.set(x.p.name,'Boss：'+b.slice(0,3).join('、'));return {x,r:4}}
  const g=x.gifts.filter(([n])=>r92N(n).includes(r92N(R151_NICK[q]||q)));if(g.length){why.set(x.p.name,g[0][1]+'：'+g.slice(0,3).map(y=>y[0]).join('、'));return {x,r:5}}
  return {x,r}}).filter(y=>y.r<9);
 if(!rows.length)for(const x of all)if(r151Typo(q,x.n)){rows.push({x,r:8});why.set(x.p.name,'名字相近')}
 return rows.sort((a,b)=>a.r-b.r).map(y=>y.x.p)};
{const old=r93FindBoss;r93FindBoss=q=>{const why=r151Why.boss;why.clear();const V=window.MD_BOSS_VIEW;if(!V||!q)return old(q);const base=old('');
 const fl=r151Floor(q);if(fl)return base.filter(g=>g.packs.some(p=>{const f=r151Fl(p);return f&&f[0]<=fl&&f[1]>=fl}));
 const w=/^(?:弱|怕)(.{2})$|^(.{2})弱点$/.exec(q),t=w&&(w[1]||w[2]);if(t&&/^(斩击|突刺|打击|暴怒|色欲|怠惰|暴食|忧郁|傲慢|嫉妒)$/.test(t))return base.filter(g=>V.weak(g.id).includes(t));
 const nm=g=>r92N(V.cleanName(g.cn)),hit=old(q).sort((a,b)=>(nm(b).includes(q)-nm(a).includes(q))),out=new Set(hit);
 for(const x of r151ByName(q))for(const g of base)if(!out.has(g)&&g.packs.some(p=>r92N(p)===x.n)){out.add(g);why.set(g.id,'卡包：'+x.p.name)}
 if(!out.size)for(const g of base)if(r151Abbr(q,nm(g))||r151Typo(q,nm(g))){out.add(g);why.set(g.id,'名字相近')}
 return [...out]}}
{const old=r92FindGifts;r92FindGifts=q=>{const why=r151Why.gift;why.clear();if(!q)return old(q);const base=old('');
 const from=(xs,tag)=>{const m=new Map();for(const x of xs)for(const [n,t] of x.gifts)if(!m.has(n))m.set(n,t+'：'+x.p.name);return base.filter(g=>m.has(g.name)&&(why.set(g.name,m.get(g.name)),true))};
 const fl=r151Floor(q);if(fl)return from(r151Packs().filter(x=>x.fl&&x.fl[0]<=fl&&x.fl[1]>=fl));
 const nick=R151_NICK[q];if(nick){const g=base.filter(g=>g.name===canonical(nick)||g.name===nick);if(g.length){g.forEach(x=>why.set(x.name,'玩家常叫“'+q+'”'));return [...g,...old(q).filter(x=>!g.includes(x))]}}
 const same=R151_SAME.find(([re])=>re.test(q));if(same)return base.filter(g=>same[1].test(g.eff));
 const hit=old(q),keep=new Map(hit.map(g=>[g.name,g]));for(const g of from(r151ByName(q)))if(!keep.has(g.name))keep.set(g.name,g);for(const g of hit)why.delete(g.name);
 if(!keep.size)for(const g of base)if(r151Abbr(q,g.n)||r151Typo(q,g.n)){keep.set(g.name,g);why.set(g.name,'名字相近')}
 return [...keep.values()]}}
const r151Tag=t=>t?`<i class="r151why">${escapeHTML(t)}</i>`:'';
r92Pack=p=>{const x=r151Packs().find(y=>y.p===p),src=packIcon(p.name),b=r151Boss(p.name),g=window.MD_KB_PACK_GIFTS?.[p.name]||[],cut=(a,n)=>a.slice(0,n).join('、')+(a.length>n?` 等 ${a.length} 个`:'');
 return `<button type="button" class="r92row" data-r92open="searchPack" data-key="${escapeHTML(p.name)}">${src?`<img src="${escapeHTML(src)}" alt="" loading="lazy">`:''}<span><b>${escapeHTML(p.name)}</b>${r151Tag(r151Why.pack.get(p.name))}<small>${x?.fl?'困难 / 极限 '+r151FlText(x.fl):''}</small>${b.length?`<small>Boss：${escapeHTML(cut(b,3))}</small>`:''}<small>专属饰品：${g.length?escapeHTML(cut(g,3)):'无'}</small></span></button>`};
{const old=r93Boss;r93Boss=g=>old(g).replace(/(<\/b>)(<small>)/,(_,a,b)=>a+r151Tag(r151Why.boss.get(g.id))+b).replace(/卡包 \d+ 个/,()=>escapeHTML('卡包：'+g.packs.slice(0,2).join('、')+(g.packs.length>2?` 等 ${g.packs.length} 个`:'')))}
{const old=r92Gift;r92Gift=g=>{const k=window.MD_KB_GIFTS?.[g.en]||{},src=new Map();for(const p of String(g.packs||'').split('；').filter(Boolean))src.set(p,g.type==='卡包限定'?'限定':'');for(const o of k.obtain||[])if(o.pack&&!src.has(o.pack))src.set(o.pack,'问号事件');
 for(const p of [...src.keys()])if(!r151Packs().some(x=>x.n===r92N(p)))src.delete(p); /* 资料里有些来源不是卡包（英文事件名），不当按钮显示 */
 const line=src.size?`<p class="r151src"><i>来源卡包</i>${[...src].map(([p,t])=>`<button type="button" data-mdpack="${escapeHTML(p)}" title="打开这个卡包的详情">${escapeHTML(p)}${t==='问号事件'?'（问号事件）':''} ›</button>`).join('')}</p>`:'';
 return old({...g,packs:''}).replace('<button type="button" class="r92det"',m=>r151Tag(r151Why.gift.get(g.name))+m).replace(/(<(?:p|div) class="r92eff)/,(_,a)=>line+a)}}
{const old=r92Render;r92Render=(...a)=>{const r=old(...a),box=$('r92s');if(!box||box.hidden)return r;const f=box.querySelector('.r93bfil'),pk=r92S.tab==='pack';if(pk)f.hidden=false;f.classList.toggle('r151pk',pk);
 box.querySelector('.r92q').placeholder='搜饰品、卡包、Boss、事件、人格，或“5层”';
 const res=box.querySelector('.r92res'),q=r92N(r92S.q).replaceAll('无慈悲者','无法去爱');
 if(r92S.tab==='all'&&q){const sec=t=>[...res.querySelectorAll('.r92sec')].find(s=>s.querySelector('h4').textContent.startsWith(t)),V=window.MD_BOSS_VIEW; /* 搜的就是卡包 / 楼层 / Boss 时，把它排到最上面 */
  const first=r151Floor(q)||r151Packs().some(x=>x.n===q||r151Abbr(q,x.n)&&!r92GiftRows().some(g=>g.n.includes(q)))?'卡包':V&&V.index().list.some(g=>r92N(V.cleanName(g.cn))===q)?'Boss':'';const el=first&&sec(first);if(el)res.prepend(el)}
 if(r92S.tab==='all'&&r92S.q&&/没找到，换几个字试试/.test(res.textContent))res.innerHTML='<p class="minor">没找到，换几个字试试。可以搜：饰品名或效果、卡包名、Boss 名、第几层（“5层”“11-15层”）、弱点（“弱突刺”）、等级加体系（“4级烧伤”），也可以用空格隔开几个词，或输入拼音首字母。</p>';return r}}
// ===== R152（2026-12-23）：🔍 再补强——旧译名 / 俗称、“4级烧伤”“15层 Boss”“时间 怀表”这类组合、楼层范围、Boss 风险等级、拼音首字母 =====
// 代码副本 tools/migrations/r152-search.js.txt
let r152Tok=null; // 正在按空格拆开、逐个词查
const R152_CAT={boss:'boss',卡包:'pack',饰品:'gift',事件:'event',人格:'id'};
const R152_KW={火:'烧伤',燃烧:'烧伤',血:'流血',震:'震颤',破:'破裂',沉:'沉沦',呼:'呼吸',充:'充能',...Object.fromEntries(R92_KWS.map(k=>[k,k]))};
const r152Raw=q=>r152Tok??(r92N(r92S.q)===q||r92N(r92S.q).replaceAll('无慈悲者','无法去爱')===q?r92S.q.trim():q);
// 第几层 → [起, 止]；“11-15层”也认
function r152Range(q){const m=/^第?\s*(\d{1,2})\s*[-–—~～到至]\s*(\d{1,2})\s*层$/.exec(String(r152Raw(q)).normalize('NFKC'));if(m){const a=Math.min(+m[1],+m[2]),b=Math.max(+m[1],+m[2]);return a>=1&&b<=15?[a,b]:null}const f=r151Floor(q);return f?[f,f]:null}
const r152Hit=(f,r)=>!!f&&f[0]<=r[1]&&f[1]>=r[0];
// 等级 / 体系 / “饰品”拼在一起：4级烧伤、烧伤IV、流血饰品
function r152Meta(q){const T='iv|iii|ii|i|[1-4一二三四]',K=Object.keys(R152_KW).join('|');let m;
 const tier=t=>t&&(({i:'I',ii:'II',iii:'III',iv:'IV'})[t]||R92_TIERS['1234'.indexOf(t)]||R92_TIERS['一二三四'.indexOf(t)]);
 if(m=new RegExp(`^(${T})(级)?(${K})?(饰品)?$`).exec(q)){if(m[2]||m[3]||m[4]||r152Tok)return {tier:tier(m[1]),kw:R152_KW[m[3]]||''}}
 if(m=new RegExp(`^(${K})(${T})级?(饰品)?$`).exec(q))return {tier:tier(m[2]),kw:R152_KW[m[1]]};
 if(m=new RegExp(`^(${K})饰品$`).exec(q))return {tier:'',kw:R152_KW[m[1]]};return null}
// 旧译名、俗称 → 现在的名字
let r152Al=null;function r152Alias(q){if(!r152Al)r152Al=Object.entries({...window.MD_NAME_MIGRATIONS,...ALIAS,...R82_ALIAS,...R151_NICK}).filter(([a,b])=>a!==b).map(([a,b])=>[a,r92N(a),r92N(b)]);
 const out=new Map();if(q.length>=2)for(const [a,n,b] of r152Al)if((n.startsWith(q)||q.length===3&&/^怀表[elpy]$/.test(q)&&n===q)&&!out.has(b))out.set(b,a);return out}
// 拼音首字母：用系统自带的拼音排序推出来，不用另外下载资料
let r152Col=null;const r152PyM=new Map();
function r152Py(s){if(r152Col===null){try{r152Col=new Intl.Collator('zh-Hans-CN-u-co-pinyin');if(r152Col.compare('啊','吧')>=0||r152Col.compare('中','安')<=0)r152Col=false}catch{r152Col=false}}if(!r152Col)return '';
 let v=r152PyM.get(s);if(v===undefined){v='';for(const ch of s){if(!/[\u4e00-\u9fff]/.test(ch)){v+=ch;continue}let r='';const B='阿八嚓哒妸发旮哈讥咔垃痳拏噢妑七呥扨它穵夕丫帀';for(let i=0;i<B.length&&r152Col.compare(ch,B[i])>=0;i++)r='abcdefghjklmnopqrstwxyz'[i];v+=r}r152PyM.set(s,v)}return v}
const r152PyHit=(q,n)=>/^[a-z]{2,}$/.test(q)&&/[\u4e00-\u9fff]/.test(n)&&(r152Py(n).startsWith(q)||q.length>=3&&r152Py(n).includes(q));
function r152Wrap(kind,old,o){const one=q=>{if(!q)return old(q);const sp=o.special?.(q,old);if(sp)return sp;const hit=old(q),seen=new Set(hit),why=o.why;
   const al=r152Alias(q),front=[],back=[],why0=new Map(why||[]),near=x=>why0.get(o.key(x))==='名字相近';if(q.length>=2)for(const x of old('')){const n=o.n(x);
    if(n===q){if(!seen.has(x)||near(x))front.unshift([x,'']);seen.add(x);continue} // 名字一字不差（带逗号的也算）
    if(seen.has(x)&&(!al.has(n)||n.includes(q)&&!near(x)))continue; // 本来就含这几个字的，不用再写“也叫”
    if(al.has(n)){front.push([x,'也叫“'+al.get(n)+'”']);seen.add(x)}else if(r152PyHit(q,n)){back.push([x,'拼音首字母']);seen.add(x)}}
   if(!front.length&&!back.length){if(why){why.clear();for(const [a,b] of why0)why.set(a,b)}return hit}const real=front.length?hit.filter(x=>!near(x)):hit;
   if(why){why.clear();for(const [a,b] of why0)why.set(a,b);for(const [x,t] of [...front,...back])t?why.set(o.key(x),t):why.delete(o.key(x))}
   return [...front.map(x=>x[0]),...real.filter(x=>!front.some(y=>y[0]===x)),...back.map(x=>x[0])]};
 return q=>{if(!q||r152Tok!=null)return one(q);const all=r152Raw(q).split(/\s+/).filter(Boolean);if(all.length<2)return one(q);
  const cats=all.map(t=>R152_CAT[t.toLowerCase()]).filter(Boolean),toks=all.filter(t=>!R152_CAT[t.toLowerCase()]);if(cats.length&&toks.length&&!cats.includes(kind))return [];if(!toks.length)return one(q);
  let res=null,tag=new Map();for(const t of toks){r152Tok=t;let r;try{r=one(r92N(t).replaceAll('无慈悲者','无法去爱'))}finally{r152Tok=null}for(const [a,b] of o.why||[])if(!tag.has(a))tag.set(a,b);res=res?res.filter(x=>r.includes(x)):r}
  const whole=cats.length?[]:one(q).filter(x=>o.why?.get(o.key(x))!=='名字相近');for(const [a,b] of o.why||[])tag.set(a,b);if(o.why){o.why.clear();for(const [a,b] of tag)o.why.set(a,b)}
  return [...new Set([...whole,...res])]}}
r92FindGifts=r152Wrap('gift',r92FindGifts,{why:r151Why.gift,key:g=>g.name,n:g=>g.n,special:(q,old)=>{const r=r152Range(q);if(r&&r[0]!==r[1]){const m=new Map();for(const x of r151Packs())if(r152Hit(x.fl,r))for(const [n,t] of x.gifts)if(!m.has(n))m.set(n,t+'：'+x.p.name);const l=old('').filter(g=>m.has(g.name));for(const g of l)r151Why.gift.set(g.name,m.get(g.name));return l}
  const m=r152Meta(q);if(m){const l=old('').filter(g=>(!m.tier||g.tier===m.tier)&&(!m.kw||g.kw===m.kw));return l}return null}});
r92FindPacks=r152Wrap('pack',r92FindPacks,{why:r151Why.pack,key:p=>p.name,n:p=>r92N(p.name),special:(q,old)=>{const r=r152Range(q);if(r&&r[0]!==r[1])return old('').filter(p=>r152Hit(r151Fl(p.name),r));
  if(q.length===1){const V=window.MD_BOSS_VIEW,b=V?.index().list.filter(g=>r92N(V.cleanName(g.cn))===q)||[];if(b.length){const ks=new Set(b.flatMap(g=>g.packs.map(r92N))),l=old(q),more=old('').filter(p=>ks.has(r92N(p.name))&&!l.includes(p)),res=old(q);for(const p of more)r151Why.pack.set(p.name,'Boss：'+V.cleanName(b[0].cn));return [...more,...res]}}return null}});
r93FindBoss=r152Wrap('boss',r93FindBoss,{why:r151Why.boss,key:g=>g.id,n:g=>r92N(window.MD_BOSS_VIEW.cleanName(g.cn)),special:(q,old)=>{const r=r152Range(q);if(r&&r[0]!==r[1])return old('').filter(g=>g.packs.some(p=>r152Hit(r151Fl(p),r)));
  const k=(window.MD_BOSS_VIEW?.RISKS||[]).find(x=>x.toLowerCase()===q||x==='高危头目'&&q==='高危');return k?old('').filter(g=>g.risk===k):null}});
r92FindIds=r152Wrap('id',r92FindIds,{n:r=>r92N(r.name),key:r=>r.wiki});
{const old=r40Find;r40Find=q=>{const raw=String(q||'').trim(),n=r92N(raw),r=n&&r92N(r92S.q)===n?r152Range(n):null;
 if(r)return {list:R40_EV.filter(e=>e.p.some(p=>r152Hit(r151Fl(p),r))),fuzzy:false};
 const all=raw.split(/\s+/).filter(Boolean);if(all.length<2)return old(q);const cats=all.map(t=>R152_CAT[t.toLowerCase()]).filter(Boolean),toks=all.filter(t=>!R152_CAT[t.toLowerCase()]);
 if(!toks.length)return old(q);if(cats.length&&!cats.includes('event'))return {list:[],fuzzy:false};
 return {list:R40_EV.filter(e=>{const t=r40Text(e);return toks.every(k=>{const f=r151Floor(r92N(k));return f?e.p.some(p=>r152Hit(r151Fl(p),[f,f])):t.includes(r40N(k))})}),fuzzy:false}}}
// ===== R153：醉辛单通路线（2026-12-22）=====
// 1) 还没开打（开局页、没手动记过卡包）或存着空路线时，饰品清单按最新路线重算；开打后不动玩家这局的清单
{const old=r16Ensure;r16Ensure=()=>{const k=r16Key(),s=state.r16Plans[k],v=state.r16Visited[k];if(s&&((!state.floor&&!Object.keys(v||{}).length)||!s.plan?.length||s.plan.some(x=>!x)))delete state.r16Plans[k];return old()}}
// 2) support 写了 strict 的队（醉辛：作者只建议 12 呼破才去）：人数不够时，不思观望排到替补最后
// 3) 开局观测后“不用去”的包（routeRules 的 skip、关键饰品已全部观测）：主路线早就绕开了，替补里也排到最后，不再写“没刷到主包时优先”
const r153Skip=n=>{const t=SOLO();if(!t)return false;const a=state.r12Prediction||[];return !!t.routeRules?.some(r=>r.skip===n&&r36Hit(r,a))||r23Wasted(n,a)};
const r153Late=n=>{if(r153Skip(n))return true;const s=SOLO()?.support?.find(x=>x.key==='poiseRupture'&&x.strict);return !!s&&n==='不思观望'&&r26NSMode()!=='yes'&&r26Count(s.key)<s.need};
let r153In=false;
{const old=packCandidates;packCandidates=()=>{const a=old();if(!state.floor||a.length<2||!a.slice(1).some(r153Late))return a;const rest=a.slice(1),good=rest.filter(n=>!r153Late(n));
 // 候选卡不够两张时，5–10 层用本队“没刷到时看这里”表里还没排进路线的包补上
 if(good.length<2&&!r153In&&state.floor>=5&&state.floor<=10){r153In=true;try{for(const r of r47MidRank())if(good.length<2&&!r.done&&r.tier>=2&&r.tier<9&&r.n!==a[0]&&!good.includes(r.n)&&!r153Late(r.n))good.push(r.n)}finally{r153In=false}}
 return [a[0],...good,...rest.filter(r153Late)]}}
{const old=r47MidRank;r47MidRank=(...a)=>{const r=old(...a);return r.some(x=>r153Late(x.n))?[...r.filter(x=>!r153Late(x.n)),...r.filter(x=>r153Late(x.n))]:r}}
// ===== R154（2026-12-22，玩家反馈）：本国剑谱只有最后一条要 3 名剑契组；斩击抗性、攻击等级、斩击加伤都不要人数，单通也有效（多队作者都说值得合），不再归进“人数不够，无法使用” =====
const R154_PART={'本国剑谱':'加伤不看人数；只有剑契组那条要 3 名'};
{const old=r92FuNote;r92FuNote=f=>R154_PART[f.o]?`<span class="r92ok">${escapeHTML(R154_PART[f.o])}</span>`:old(f)}
// 到了能合的那一层却没点“已拿到”前面层的材料时，不再折叠成“剩余路线未匹配到材料包”：本层还有材料 → 归到本层；材料都在前面的层 → 单独一组（-3），提醒点一下记录
{const old=r110At;r110At=f=>{const a=old(f);if(a!==0)return a;const plan=r109Plan(),now=state.floor||1,miss=f.i.filter(n=>!r109Has(n)&&!r109Plain(n));
 if(!miss.every(n=>plan.some(p=>r109In(n,p))))return 0;
 const later=miss.map(n=>plan.findIndex((p,k)=>k+1>=now&&r109In(n,p))+1).filter(Boolean);return later.length?Math.max(...later):-3}}
// ===== R155（2026-12-22）：作者说“走了那个包 / 有了材料就合”的成品，合成页也列出来。只有卡包限定材料全部已有、已观测或在本局路线上才列 =====
// 来源：烧震 38 / 61、小指良 R37 说明、花札玛 35 / 36、狼夫 32、经理宝 11、黑派箱 19（各队“截图攻略整理”的条目号）。值为 1 = 标“可选”
const R155_COND={burnVideo:{'幼·兄登场':1,'本国剑谱':0},pinkyVideo:{'本国剑谱':0},
 jeongIshmael:{'粉红花束':1,'山茶花、眼镜和送达的信':0},wildHeathcliff:{'粉红花束':1,'山茶花、眼镜和送达的信':0},
 noirHonglu:{'山茶花、眼镜和送达的信':0},noirYisang:{'山茶花、眼镜和送达的信':0}};
function r155Cond(want,plan){for(const o of Object.keys(R155_COND[state.team]||{})){const n=canonical(o);if(want.has(n))continue;const f=r109Rec(n);if(!f)continue;
 const base=f.i.flatMap(x=>r109Has(x)||!r29G(x)?.recipe?[x]:(r109Rec(x)?.i||[x])); /* 未寄出的信要拆开看眼镜 */
 if(got(f.o)||base.every(x=>r109Has(x)||r109Plain(x)||plan.some(p=>r109In(x,p))))want.set(n,1)}}
const r155Opt=f=>R110_OPT.has(canonical(f.o))||!!R155_COND[state.team]?.[f.o];
// ===== R156：作者每队都说“都看不上就观测左图的经济饰品”，15 队的左图都是同样 8 件；以前多数队下拉里只有一部分 =====
{const old=r12OptsFor;r12OptsFor=team=>{const l=old(team);return TEAM_IDS.includes(team)?[...new Set([...l,...R37_ECON])]:l}}
if(window.MD_ROUTE_CHECK)window.MD_ROUTE_CHECK=Object.freeze({...window.MD_ROUTE_CHECK,options:team=>[...r12OptsFor(team||state.team)]});
// ===== R157（2026-12-24，用户按示意图定）：饰品说明。认商店饰品＝每件直接列说明（长的点“展开”）；商店页“通用好饰品”＝分四类、先看短句、点一下看原文 ===== （R159 起改为先看简短版）
const R157_EV=new Set(['归途','便携式急救包','止痛药','偏见','生存的里程标','明日的运势']); /* 用户给的清单写“获得方式：事件”；商店卖不卖没有资料，只标“事件可得” */
const r157Open=new Set();
// R159：有简短版的先列要点，点“完整说明”看零协会原文（一字不改）；80 字以内的直接显示原文。原文里没填数字的“当前+{0}%”去掉
function r159Short(n){return window.MD_GIFT_SHORT?.[canonical(n)]||null}
function r159Full(n){return String(r29G(n)?.effect||'').replace(/当前[^，()（）]*\{\d\}[^，()（）]*，/g,'').split(' / ').map(x=>x.trim()).filter(x=>x&&!/^\{\d\}$/.test(x)).map(escapeHTML).join('<br>')}
function r159Html(n,{note,id,open,up}={}){const s=r159Short(n),full=r159Full(n),u=R92D.gifts?.[canonical(n)]?.u?.[1];
 const lv=up?.up?`<p class="r92up"><i>+</i>${r92UpLine(up.up[0])}${up.up[1]?`<i>++</i>${r92UpLine(up.up[1])}`:''}${up.ud?'<small>（零协会没有，按 wiki 数值）</small>':''}</p>`:u?`<p class="r157u"><b>升到 ++</b> ${r92Hi(u).replace(/ \/ /g,'<br>')}</p>`:'';
 const more=(s?`<p>${full}</p>`:'')+lv;
 return (s?`<ul class="zs">${s.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul>`:`<p>${full}</p>`)+(more?`<details class="zd"${id!=null?` data-r157d="${id}"`:''}${open?' open':''}><summary><span class="zm">${s?'完整说明':'升级效果'}</span>${note&&s?'<small class="zn">AI 简化，以完整说明为准</small>':''}</summary><div class="zf">${more}</div></details>`:'')}
window.MD_GIFT_HTML=n=>r159Html(n);
const r157Cost=()=>''; /* R272（用户 2026-12-31）：认商店里不写价格 */
function r157Row(o,on,open){const n=o.x.name;
 return `<div class="r157t r157r${on?' on':''}${o.st?' off':''}">${r107Img(n,true,true)}<div><b>${escapeHTML(n)}</b> ${r157Cost(n)}${o.st?` <span class="r102-tag">${o.st}</span>`:!shopActionable(o)?'':(w=>w?` <span class="r158t">本队推荐 · ${escapeHTML(w)}</span>`:'')(r158Why(n))+(r158Only(n)?' <span class="r158t r158o">只有本层有</span>':'')}${r159Html(n,{id:o.i,open})}</div></div>`}
function r157Tile(n,why){const e=escapeHTML(n),open=r157Open.has(n),g=r29G(n),tag=R157_EV.has(n)?'事件可得':g?.type==='卡包限定'?'卡包限定':'';
 return `<div class="r157t${open?' open':''}"><button type="button" class="r157h" data-r157="${e}" aria-expanded="${open}" title="点一下看说明">${r107Img(n,true,true)}<span><b>${e}</b> ${tag?`<small class="r157g">${tag}</small>`:r157Cost(n)}<em>${escapeHTML(why)}</em></span></button><div class="r157x"${open?'':' hidden'}>${r159Html(n)}${tag==='卡包限定'?`<p class="r157u">出自：${escapeHTML(g.packs)}</p>`:''}<div class="r102-acts"><button type="button" data-owned-gift="${e}" aria-pressed="${got(n)}"${state.r12Prediction.includes(canonical(n))?' disabled':''}><span class="glyph">${got(n)?'✓':'□'}</span> 已有</button><button type="button" data-item="${e}">详情</button></div></div></div>`}
function r157Shop(){const c=R72_GEN[state.r157Cat]?state.r157Cat:0;
 return `<div class="r21chips r157c">${R72_GEN.map(([g],i)=>`<button type="button" data-r157c="${i}" class="${i===c?'on':''}">${escapeHTML(g)}</button>`).join('')}</div>`+R72_GEN.map(([,l],i)=>`<div class="r157grid"${i===c?'':' hidden'}>${l.map(x=>r157Tile(...x)).join('')}</div>`).join('')}
document.addEventListener('click',e=>{const c=e.target.closest?.('[data-r157c]'),t=e.target.closest?.('[data-r157]');
 if(c){state.r157Cat=+c.dataset.r157c;persist();const b=c.closest('.r72gen');b.querySelectorAll('[data-r157c]').forEach(x=>x.classList.toggle('on',x===c));b.querySelectorAll('.r157grid').forEach((x,i)=>{x.hidden=i!==state.r157Cat})}
 else if(t){const n=t.dataset.r157,on=!r157Open.has(n);r157Open[on?'add':'delete'](n);t.setAttribute('aria-expanded',on);t.parentElement.classList.toggle('open',on);t.nextElementSibling.hidden=!on}});

// ===== R158：只观测了破碎的眼镜，路线表上方说明第3层为什么变、让出了哪个包 =====
function r158Tip(){const t=SOLO(),a=state.r12Prediction||[],r=(t?.routeRules||[]).find(r=>r.keep4&&r36Hit(r,a));if(!r||!a.includes('破碎的眼镜'))return '';
 const p=r12Plan();if(p[2]!=='落花')return '';const own4=(t.routeRules||[]).some(x=>!x.keep4&&x.first?.[4]&&r36Hit(x,a)); /* 别的观测已经换掉第4层的包，不算让出 */
 const out=[t.first[2],own4?'':t.first[3]].filter(n=>n&&!p.includes(n)&&!r23Wasted(n,a));
 return '<small class="r158tip">第3层改去落花，拿缺的山茶花枝'+(out.length?'；让出'+out.map(escapeHTML).join('、')+'，山茶花枝也观测就不用让':'')+'</small>'}
// ===== R158（2026-12-24，用户选方案 3）：认商店饰品标“本队推荐”（和商店页同一份清单，另加合成要用的材料）和“只有本层有” =====
// R294（用户 2026-12-31）：商店和卡包页用同一份“这个包该拿什么”。卡包限定的饰品按它自己的卡包查，玩家没点“选这个包”也认得
function r294Want(p){const skip=new Set((SOLO()?.skip||[]).map(x=>canonical(x[0])));return new Set([...r17Targets(p).filter(x=>x[1]!=='B').map(x=>x[0]),...packTargets(p)].map(canonical).filter(n=>!skip.has(n)))}
function r294Need(n){const g=r29G(n);if(g?.type!=='卡包限定')return false;const at=String(g.packs||'').split('；').map(r29NoSp);return [...new Set([...candidateNames(),...Object.keys(SOLO()?.packGiftsOf||{})])].some(p=>at.includes(r29NoSp(p))&&r294Want(p).has(n))}
window.MD_SHOP_CHECK={why:n=>r158Why(n),want:p=>[...r294Want(p)],card:p=>packPreviewTargets(p),buy:(n,p)=>r29Buy(n,p),packs:()=>[...new Set([...candidateNames(),...Object.keys(SOLO()?.packGiftsOf||{})])],gift:n=>r29G(n),only:p=>r29PackOnly(p),single:n=>r54Single()&&r54Pos(n)?.lv<0};
function r158Why(n){n=canonical(n);const cg=r129();
 if(cg){const g=cg.grade(n),m=/^商店推荐（(.+)）$/.exec(g);return m?m[1]:/^第 \d+ 层卡包专属$/.test(g)?'你的攻略要拿':''}
 if(r54Single()&&r54Pos(n)?.lv<0)return ''; // 单通吃不到的顺位专属不推荐，和商店页一致
 const pk=TEAM_PICKS[state.team]||{S:[],A:[]},team=[...pk.S,...pk.A].map(canonical);if(team.includes(n)||r294Need(n))return '本队要拿';
 const tiers=r29TeamKw().flatMap(k=>(R55_AG[k]?.tiers||[]).flatMap(([t,l])=>l.map(x=>[canonical(x),k+' · '+t]))),hit=tiers.find(([x])=>x===n);if(hit)return hit[1];
 const out=[...team,...tiers.map(x=>x[0])].find(x=>!got(x)&&!state.r12Prediction.includes(x)&&String(r29G(x)?.recipe||'').split('＋').some(m=>canonical(m.trim())===n));
 return out?'合成「'+out+'」要用':''}
function r158Only(n){const cg=r129();return cg?cg.grade(n)==='第 '+state.floor+' 层卡包专属'&&r29G(n)?.type==='卡包限定':r29Buy(canonical(n),activePack())==='pack'}
// ===== R161（2026-12-24）：两位作者。第一次打开先选作者（两张一样大的卡），以后在“阵容”页的作者页签换；两边的队伍、进度、选择分开 =====
const R161_A={xd:{n:'锈町Rusty',s:'锈',u:'163533494'},gy:{n:'光翼展开怪',s:'翼',u:'203327043'}};
const R161_PAIR={/*R227<*/noirCharge:'gyCharge',gyCharge:'noirCharge',/*>R227*/poiseRuptureTeam:'gyPoise',gyPoise:'poiseRuptureTeam',wedgeVideo:'gyWedge',gyWedge:'wedgeVideo'}; // 两位作者都做了的同一种队
function r161Of(team){return window.MD_SOLO_TEAMS?.[team]?.author||(team?'xd':'')}
function r161Now(){return r161Of(state.team)}
function r161Name(){return R161_A[r161Now()].n}
function r161Teams(a){return TEAM_IDS.filter(t=>r161Of(t)===a)}
{const old=soloPlan;soloPlan=()=>{const t=SOLO();return t?.planOf?t.planOf({pred:state.r12Prediction||[],get:r36Get,at4:r53Choice(4)}):old()}}
// R162：作者说“不满足条件就不走”的包（solo-teams 的 notNow），不当替补推荐；玩家仍能在完整列表里手选
{const old=window.MD_R50_EXCL;window.MD_R50_EXCL=()=>{const t=SOLO();return t?.notNow?[...new Set([...old(),...t.notNow({pred:state.r12Prediction||[],get:r36Get})])]:old()}}
{const wrap=f=>(...a)=>{const rows=f(...a);if(!SOLO()?.notNow)return rows;const ex=window.MD_R50_EXCL();return rows.filter(r=>r.done||!ex.includes(r.n))};r37LateRank=wrap(r37LateRank);r47MidRank=wrap(r47MidRank)}
// 11–15 层没刷到时：按这位作者自己列的先后（11–13 层先走值得去的，14–15 层先走好打的）
{const old=candidateNames;candidateNames=()=>{const a=old(),t=SOLO();return t?.author?[...new Set([...a,...t.soft])]:a}}
// R215：“换包”下拉列表以前漏了一部分本队讲过的包（如呼破的破竹之势、肉斩骨断复刻），这里全部补上
{const old=candidateNames,k=n=>String(n).replace(/\s+/g,'');candidateNames=()=>{const a=old(),t=SOLO(),has=new Set(a.map(k)),add=[...Array.from({length:15},(_,i)=>STORE[state.team]?.[i+1]?.packs||[]).flat(),...(t?.first||[]),...Object.values(t?.alts||{}).flat(),...(t?.mid?.must||[]),...(t?.mid?.optional||[]),...(t?.mid?.order||[]),...(t?.late||[]),...(t?.softList||[])].filter(n=>n&&!has.has(k(n))&&has.add(k(n)));
 return add.length?[...a,...add].sort((x,y)=>x.localeCompare(y,'zh')):a}}
{const old=packCandidates;packCandidates=()=>{const list=old(),t=SOLO(),f=state.floor||0;if(!t?.author||f<11||!list.length)return list;const done=r38Done(),cur=list[0],ok=n=>n!==cur&&!done.has(n)&&floorAllowed(n)!==false&&!(R53_CAP[n]<f)&&!r23Wasted(n);
 const late=t.late.filter(ok),soft=t.soft.filter(ok);return [...new Set([cur,...(f<14?[...late,...soft]:[...soft,...late]),...list.slice(1)])]}}
// 折叠的人格列表：呼破是过渡人格，呼震是呼吸位能换的人（目前只有光翼展开怪的队有）
// 用户 2026-12-24：这一栏不要了，只留“后备人格”；上面的人也不再能点着换。代码和数据留着，改成 true 就能恢复
const R163_ON=false;
function r161Bridge(card){const T=SOLO();if(!R163_ON||!T?.bridge?.length)return '';
 const c1=([cn,nick,wiki,tag],pick)=>{const h=card(['',tag||'',{cn,nick,wiki}]);if(!pick)return h;const on=r163Front().some(m=>m.wiki===wiki);return h.replace('<div class="r20id"','<div class="r20id r163b'+(on?' on':'')+'" data-r163="'+escapeHTML(wiki)+'" role="button" tabindex="0" aria-pressed="'+on+'"')};
 // 补位和过渡合成一栏，默认收起；已经在上面的不再列，过渡人格标“临时”
 const up=new Set(r163Front().map(m=>m.wiki)),tmp=!!T.subs,list=[...(T.subs&&r163Slots().length?T.subs:[]),...T.bridge.map(x=>tmp?[x[0],x[1],x[2],'临时 · '+x[3]]:x)].filter(x=>!up.has(x[2])),k=state.team+'|bridge',on=r164Open.has(k);
 const more=T.bridgeNote||'先补马箱，再补兔浮或蛇虫。只有4个呼破人格时：4呼破＋1呼吸＋1破裂。';
 return (Object.keys(r163Swap()).length?'<button type="button" class="r163reset" data-r163reset>恢复默认阵容</button>':'')
  +(list.length?'<details class="r161bridge" data-k="Swap"'+(state.r161Swap?' open':'')+'><summary>可替换人格 '+list.length+' 个</summary><p>'+(T.swapAny?'先点上面要换下的人，再点这里。':'点头像换到上面。')+(tmp?'“临时”的，人凑齐了就换下。':'')+' <button type="button" class="r164q" data-r164q="'+escapeHTML(k)+'" aria-label="看说明" aria-expanded="'+on+'">?</button></p><div class="r164tip"'+(on?'':' hidden')+'>'+more+'</div><div class="r20ids">'+list.map(x=>c1(x,true)).join('')+'</div></details>':'')}
document.addEventListener('toggle',e=>{if(e.target?.matches?.('.r161bridge')){state['r161'+(e.target.dataset.k||'Bridge')]=e.target.open;persist()}},true);
// 换作者：只在“阵容”页的两个作者按钮上换（用户 2026-12-24：顶栏不放作者名）
function r161Go(a){const from=r161Now(),was=state.team;state.r161Author=a;
 if(a!==from){const S=state.r161Last=state.r161Last||{};S[from]={team:was,floor:state.floor,pc:state.packChoice||{}};const keep=S[a],mate=r161Of(R161_PAIR[was]||'')===a?R161_PAIR[was]:'';
  state.packChoice=keep?.pc||{};changeTeam(keep?.team||mate||r161Teams(a)[0])}
 persist();update()}
// 首页或链接 ?team= 指定的队：不是当前作者的也能直接打开（用户 2026-12-24：不要“看谁的攻略？”选择页，换作者只在“阵容”页）
window.MD_OPEN_TEAM=t=>{if(!TEAM_IDS.includes(t))return;r161Go(r161Of(t));if(state.team!==t)changeTeam(t)};
// 队伍下拉只列当前作者的队
function r161Select(){const sel=$('team');if(!sel)return;const a=r161Now();if(sel.dataset.r161===a)return;sel.dataset.r161=a;
 if(!r161Select.all)r161Select.all=[...sel.querySelectorAll('optgroup')].map(g=>({l:g.label,o:[...g.querySelectorAll('option')].map(o=>[o.value,o.textContent])}));
 sel.innerHTML=r161Select.all.map(g=>({l:g.l,o:g.o.filter(([v])=>!TEAM_IDS.includes(v)||r161Of(v)===a)})).filter(g=>g.o.length).map(g=>'<optgroup label="'+escapeHTML(g.l)+'">'+g.o.map(([v,t])=>'<option value="'+escapeHTML(v)+'">'+escapeHTML(t)+'</option>').join('')+'</optgroup>').join('');sel.value=state.team}
function r161Page(){const a=r161Now(),root=$('sheetBody');
 for(const grid of root?.querySelectorAll('.r24teams')||[]){grid.querySelectorAll('[data-r24-team]').forEach(x=>{if(TEAM_IDS.includes(x.dataset.r24Team)&&r161Of(x.dataset.r24Team)!==a)x.remove()});
  if(a==='xd'){
    let notice=grid.querySelector('.pinkyPreview');
    if(!notice){
      notice=document.createElement('div');
      notice.className='pinkyPreview';
      notice.innerHTML='<div><b>小指良 · 重制版 Vol.3 制作中</b><small></small></div><a target="_blank" rel="noopener" href="https://www.bilibili.com/video/BV16x2czTEZb/">▶ 锈町<span>Rusty </span>新视频</a>';
      grid.append(notice);
    }
    const current=state.team==='pinkyVideo'&&!window.MD_CUSTOM_GUIDE?.on();
    notice.querySelector('small').textContent=current?'当前使用旧版攻略':'小指良旧版攻略可用';
  }else{
    grid.querySelector('.pinkyPreview')?.remove();
  }
  const card=grid.closest('.panelCard')||grid.parentElement;card.querySelectorAll('.r161tabs').forEach(x=>x.remove());const own=card.querySelector('.r39ownbtn'),at=own&&own.compareDocumentPosition(grid)&4?own:grid;
  at.insertAdjacentHTML('beforebegin','<div class="r161tabs" role="tablist" aria-label="攻略作者">'+Object.entries(R161_A).map(([k,x])=>'<button type="button" role="tab" aria-selected="'+(k===a)+'" class="'+(k===a?'on':'')+'" data-r161="'+k+'"><i>'+x.s+'</i>'+x.n+'</button>').join('')+'</div>')}
 const f=$('openCreditsFooter');if(f)f.textContent='攻略来源：'+R161_A[a].n+' · 工具：MouranKK　·　查看署名 ›'}
function r161All(){r161Select();r161Page()}
{const old=update;update=(...a)=>{const r=old(...a);r161All();return r}}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);r161Page();return r}}
function r161Cred(){return Object.entries(R161_A).map(([k,x])=>'<p><b>'+x.n+'</b>：'+r161Teams(k).length+' 队的路线和打法，依据这位作者的 B 站视频整理。 <a href="https://space.bilibili.com/'+x.u+'" target="_blank" rel="noopener noreferrer">↗ B 站主页</a></p>').join('')+'<p>两位作者的攻略分开显示，互不混用。</p>'}
document.addEventListener('click',e=>{
 const c=e.target.closest('[data-r161]');if(c)r161Go(c.dataset.r161)});
// ===== R163（2026-12-24）：点下面的人格就换到上面；饰品核对的层数 =====
// 换人只记在 state.r163[队][阵容]={第几位:人格}；原攻略数据不动
function r163Base(){const L=window.MD_TEAM_LINEUPS?.[state.team];return (L?.variants?.[r21VarKey()]||{}).r163||[]}
function r163Swap(){return !R163_ON?{}:state.r163?.[state.team]?.[r21VarKey()]||{}}
function r163Front(){const L=window.MD_TEAM_LINEUPS?.[state.team];return (L?.variants?.[r21VarKey()]?.members||[]).map(([k])=>L.ids[k]).filter(Boolean)}
function r163Slots(){return r163Base().map((m,i)=>/呼吸位|补位/.test(m[1])?i:-1).filter(i=>i>=0)}
let r163Sel=-1,r163Last=-1;
{const T=window.MD_SOLO_TEAMS||{};for(const [id,t] of Object.entries(T)){const L=window.MD_TEAM_LINEUPS?.[id];if(!t.bridge?.length||!L)continue;
 const all=[...(t.subs||[]),...t.bridge],four=x=>String(x||'').split(' · ').find(p=>p.includes('四破'))||'';for(const [cn,nick,wiki] of all)if(!Object.values(L.ids).some(m=>m.wiki===wiki))L.ids['r163:'+wiki]={cn,nick,wiki};
 for(const [v,V] of Object.entries(L.variants)){const base=V.members;V.r163=base;Object.defineProperty(V,'members',{configurable:true,enumerable:true,get(){const sw=state.r163?.[id]?.[v];if(!sw||!Object.keys(sw).length)return base;
  return base.map((m,i)=>{const w=sw[i],k=w&&Object.keys(L.ids).find(k=>L.ids[k].wiki===w);if(!k)return m;const f=four(all.find(x=>x[2]===w)?.[3]||base.find(b=>L.ids[b[0]].wiki===w)?.[1]);return [k,[...String(m[1]||'').split(' · ').filter(p=>p&&!p.includes('四破')),f].filter(Boolean).join(' · ')]})}})}}}
function r163Can(i){return R163_ON&&!!SOLO()?.bridge?.length&&(SOLO().swapAny||r163Slots().includes(i))}
function r163Top(h,i){if(!r163Can(i))return h;return h.replace('<div class="r20id"','<div class="r20id r163t'+(r163Sel===i?' sel':'')+(r163Swap()[i]?' new':'')+'" data-r163s="'+i+'" role="button" tabindex="0" aria-pressed="'+(r163Sel===i)+'"')}
function r163Pick(w){const L=window.MD_TEAM_LINEUPS[state.team],base=r163Base(),def=base.map(m=>L.ids[m[0]].wiki),front=r163Front(),sw={...r163Swap()},slots=r163Slots(),nick=x=>Object.values(L.ids).find(m=>m.wiki===x)?.nick||'';
 const sub=(SOLO().subs||[]).some(x=>x[2]===w),say=t=>r54Toast(t,0,0),at=front.findIndex(m=>m.wiki===w);
 if(at>=0){if(!sw[at])return say(nick(w)+'已经在上面了');delete sw[at];r163Last=-1}
 else{const same=front.findIndex(m=>r53Sinner(m.wiki)===r53Sinner(w)),home=def.findIndex((d,i)=>d===w&&sw[i]);let i;
  const ok=k=>sub?slots.includes(k):r163Can(k);
  if(same>=0){if(!ok(same))return say(nick(w)+'和'+front[same].nick+'是同一个罪人，不能一起上');i=same}
  else if(r163Sel>=0&&ok(r163Sel))i=r163Sel;else if(home>=0)i=home;
  else i=slots.find(k=>!sw[k]&&k!==r163Last)??slots.find(k=>k!==r163Last)??slots[0];
  if(i===undefined)return say('先点上面要换下的人');
  const out=front[i].nick;if(def[i]===w)delete sw[i];else sw[i]=w;r163Last=i;say(nick(w)+' 换下 '+out)}
 const now=def.map((d,i)=>r53Sinner(sw[i]||d));if(new Set(now).size<now.length)for(const k of Object.keys(sw))delete sw[k]; /* 换回后撞罪人：全部恢复默认 */
 r163Sel=-1;const v=r21VarKey(),was=r164Full();state.r163={...state.r163,[state.team]:{...state.r163?.[state.team],[v]:sw}};persist();r164Redo(was)}
function r163Click(e){const t=e.target;if(t.closest('.atlas-trigger'))return false;
 const b=t.closest('[data-r163]'),s=t.closest('[data-r163s]'),r=t.closest('[data-r163reset]');if(!b&&!s&&!r)return false;
 const pg=$('sheetBody')?.querySelector('.r14page'),y=pg?.scrollTop||0;
 if(b)r163Pick(b.dataset.r163);else if(s){const i=+s.dataset.r163s;r163Sel=r163Sel===i?-1:i;update()}
 else{const was=r164Full();state.r163={...state.r163,[state.team]:{...state.r163?.[state.team],[r21VarKey()]:{}}};r163Sel=r163Last=-1;persist();r164Redo(was)}
 const fix=()=>{const p=$('sheetBody')?.querySelector('.r14page');if(p)p.scrollTop=y};fix();requestAnimationFrame(fix);
 const q=b?'[data-r163="'+CSS.escape(b.dataset.r163)+'"]':s?'[data-r163s="'+s.dataset.r163s+'"]':'';if(q)document.querySelector(q)?.focus({preventScroll:true});return true}
document.addEventListener('click',r163Click);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-r163],[data-r163s]')&&r163Click(e))e.preventDefault()});
// 过渡人格只有呼吸：换掉几个，破裂人数就少几个（合成效果要 5 名同体系上场）
{const old=r111Cnt;r111Cnt=k=>{const n=old(k);if(!n||k!=='破裂'||!SOLO()?.bridge)return n;const b=new Set(SOLO().bridge.map(x=>x[2]));return n-Object.values(r163Swap()).filter(w=>b.has(w)).length}}
// 饰品核对写哪一层：合成的看材料什么时候凑齐；战斗 / 商店随时能出的写“不限楼层”，不再一律写 1F
const R163_AT={90:'不限楼层',91:'材料已齐',92:'材料在前面的层',93:'材料不在剩余路线',94:'本路线没有',95:'已拿到'};
// R185：事件里拿的饰品（如空洞的自尊，资料里出处写的是首领名），按事件所在的卡包算
const r185Packs=n=>{const k=canonical(n),g=r29G(k)||{},e=(r29G(k==='骑士的自尊'?'空洞的自尊':k)?.obtain||[]).map(o=>o.pack).filter(Boolean);return [...new Set([...String(g.packs||'').split('；').filter(Boolean),...(g.packs?e:[])])]};
const r185In=(n,p)=>!!p&&r185Packs(n).some(x=>r29NoSp(x)===r29NoSp(p));
function r163At(x){const n=canonical(x.n),kp=r185Packs(n);if(state.r12Prediction.includes(n))return 0;const f=r109Rec(n);
 if(f){const a=r110At(f);return a===99?x.f||90:a===-1?90:a===-2?91:a===-3?92:a>0?a:93}
 if(r29G(n)?.recipe||r29G(n)?.type==='通用')return 90;
 if(kp.length){const pl=r109Plan(),now=state.floor||1,a=pl.findIndex((p,i)=>i+1>=now&&r185In(n,p)),i=a>=0?a:pl.findIndex(p=>r185In(n,p));return i>=0?i+1:got(n)?95:94} /* R184：楼层按路线里真正出这件饰品的卡包，不用写死的数字 */
 return x.f||90}
// ===== R164（2026-12-24）：后备人格名单（点头像编入、自动数人数、自动决定走不走不思观望）；路线设置收短 =====
const r164Norm=w=>r53Plain(w).replace(/\s+/g,'').replace(/:/g,'');
let r164Set=null;function r164Is(w){r164Set??=new Set((window.MD_SUPPORT_IDS?.poiseRupture||[]).map(([x])=>r164Norm(x)));return r164Set.has(r164Norm(w))}
const r164Bench=()=>SOLO()?.bench||null;
function r164Count(){const sn=new Set(),main=r53Main();for(const [n,w] of main)if(r164Is(w))sn.add(n);for(const w of state.r26Box||[]){const n=r53Sinner(w);if(!main.has(n)&&r164Is(w))sn.add(n)}return sn.size}
// 后备名单默认收起（用户 2026-12-24）；点标题或“选后台”打开，打开后点头像不会自己收起
const r164Show={},r164Mine=()=>!!r164Bench()||state.team==='poiseRuptureTeam';
document.addEventListener('click',e=>{const m=e.target.closest('.r164list>summary');if(m)r164Show[state.team]=!m.parentElement.open;
 else if(e.target.closest('[data-r27-plus]')&&r164Mine()){r164Show[state.team]=true;const d=document.querySelector('.r164list');if(d)d.open=true}},true);
function r164Say(){const b=r164Bench(),n=r164Count(),ok=n>=b.need,m=r36Get('backup');return m==='yes'&&r12Plan().includes('不思观望')?'已设为走不思观望':m==='no'?'已设为不走不思观望':r12Plan().includes('不思观望')?'走不思观望':ok?(state.r12Prediction.includes('水中月')?'观测了水中月，不用走不思观望':'人数够了，5–10层已排满，想走就在“路线设置”选“走”'):'还差 '+(b.need-n)+' 人，不走不思观望'}
// 阵容页横幅用同一套数字（team-themes.js）：前场＋后台里的破裂 / 呼吸人格，同一罪人只算一次
window.MD_BENCH_INFO=()=>{if(!r164Bench())return null;const n=r164Count(),front=[...r53Main()].filter(([,w])=>r164Is(w)).length;return {n,front,back:n-front,need:r164Bench().need,say:r164Say()}};
function r164Full(){const b=r164Bench();return !!b&&r164Count()>=b.need}
window.MD_BENCH_FULL=r164Full;
// 作者的默认后备跟着人数走（b.alt：和 7 人队不同的人）；换人数时，没改过后备就一起换
const r164Def=(b,v=r21VarKey())=>b.rows.map(r=>(r[1].find(x=>b.alt?.[v]?.includes(x[0]))||r[1][0])[0]);
document.addEventListener('change',e=>{if(e.target.id!=='r36lineup')return;const b=r164Bench();if(b?.alt&&[...state.r26Box].sort().join()===r164Def(b).sort().join())state.r26Box=r164Def(b,e.target.value)},true);
// 名单只列没上阵的罪人；锈町的呼破体系队原来要凑 12 人却没有地方点，这里按技能补上名单
{const P=window.MD_BACKUP_PASSIVES,T=window.MD_SOLO_TEAMS||{},CN={'Yi Sang':'李箱','Faust':'浮士德','Don Quixote':'堂吉诃德','Ryoshu':'良秀','Meursault':'默尔索','Hong Lu':'鸿璐','Heathcliff':'希斯克利夫','Ishmael':'以实玛利','Rodion':'罗佳','Sinclair':'辛克莱','Outis':'奥提斯','Gregor':'格里高尔'};
 const left=rows=>{const m=r53Main();return rows.filter(r=>!m.has(r53Sinner(r[1][0][0])))};
 for(const [id,t] of Object.entries(T))if(t.bench){Object.defineProperty(P,id,{configurable:true,enumerable:false,get:()=>state.team===id?left(t.bench.rows):t.bench.rows});
  state.r164Init=state.r164Init||{};const auto=state.r164Init[id];if(auto!==2){state.r164Init[id]=2;const box=!auto?'':[...(state.r26BoxBy[id]||[])].sort().join();if(box&&['full',...Object.keys(t.variants||{})].some(v=>r164Def(t.bench,v).sort().join()===box))state.r26BoxBy[id]=[]}} /* R193：不再默认塞满；测试版自动塞的、没改过的清掉；没用过测试版的（没有 r164Init）一律不动（R204） */
 if(!P.poiseRuptureTeam){const by=new Map();for(const [w,cn] of window.MD_SUPPORT_IDS?.poiseRupture||[]){const n=CN[r53Sinner(w)];if(!n)continue;const c=String(cn||w).endsWith(n)?cn:cn+' '+n;by.set(n,[...(by.get(n)||[]),[w,c]])}
  const rows=Object.values(CN).filter(n=>by.has(n)).map(n=>[n,by.get(n)]);Object.defineProperty(P,'poiseRuptureTeam',{configurable:true,enumerable:false,get:()=>state.team==='poiseRuptureTeam'?left(rows):rows})}}
// 商店标签：先用作者清单里的分类（见到就拿、合套装……），没有分类的写“优先拿 / 推荐”，不再只写“本队”
function r164Tag(n){const c=canonical(n);for(const k of r29TeamKw())for(const [t,l] of R55_AG[k]?.tiers||[])if(l.some(x=>canonical(x)===c))return t;return (TEAM_PICKS[state.team]?.S||[]).some(x=>canonical(x)===c)?'优先拿':'推荐'}
function r164Redo(was){if(r164Bench()&&was!==r164Full()){const pg=$('sheetBody')?.querySelector('.r14page'),y=pg?.scrollTop||0;r12Replan(true);const p=$('sheetBody')?.querySelector('.r14page');if(p)p.scrollTop=y;
  if(r36Get('backup')==='auto')r54Toast(r164Full()?r193Ns().say:'不够 '+r164Bench().need+' 人，不去不思观望',0,0)}else update()}
{const old=r26Card;r26Card=()=>{let h=old();if(!h)return h;const b=r164Bench();
 if(state.team==='poiseRuptureTeam')return h.replace('<b>后台被动</b>','<b>后备人格</b>').replace(/<p class="minor">来源：B站UP主 锈町Rusty 的人格后台被动图。<\/p>/,'<p class="minor">名单按技能算出，不是作者点名。</p>');
 if(!b)return h;const n=r164Count(),ok=n>=b.need;
 return h.replace('<b>后台被动</b>','<b>后备人格</b>').replace('；点头像编入本局','；点头像编入')
  .replace('</small>','</small><p class="r26need r164need '+(ok?'ok':'')+'">破裂 / 呼吸：<b>'+n+'/'+b.need+'</b> · '+r164Say()+'</p>'+(b.note&&r21VarKey()==='full'?'<p class="minor">'+b.note+'</p>':'')+'<p class="r164act"><button type="button" data-r164="def">作者的后备</button><button type="button" data-r164="none">清空</button></p>')
  .replace(/<p class="minor">来源：B站UP主 锈町Rusty 的人格后台被动图。<\/p>/,'<p class="minor">来源：'+r161Name()+' 的视频和配队码。</p>')}}
let r164Was=null;
document.addEventListener('click',e=>{r164Was=e.target.closest?.('[data-r26-id]')&&r164Bench()?r164Full():null},true);
document.addEventListener('click',e=>{const a=e.target.closest('button[data-r164]');
 if(a&&r164Bench()){const was=r164Full(),pg=$('sheetBody')?.querySelector('.r14page'),y=pg?.scrollTop||0;state.r26Box=a.dataset.r164==='def'?r164Def(r164Bench()):[];persist();r164Redo(was);const p=$('sheetBody')?.querySelector('.r14page');if(p)p.scrollTop=y;return}
 if(r164Was!==null&&r164Was!==r164Full())r164Redo(r164Was);r164Was=null});
// 路线设置：说明句收进每行的“?”，展开后不再重复一遍已选的内容
const r164Open=new Set();
function r164Tidy(){const f=document.querySelector('#sheetBody .opening-route-settings');if(!f||f.dataset.tidy)return;f.dataset.tidy='1';
 const auto=f.querySelector('[data-r36="backup:auto"]'),b=r164Bench();if(auto&&b){auto.textContent='自动 · '+r164Count()+'/'+b.need+'人'}
 const sm=f.querySelector('summary small');if(sm&&b)sm.textContent=sm.textContent.replace(/^自动(?= ·|$)/,'不思观望 自动');
 const s=SOLO()?.support?.find(x=>x.key==='poiseRupture'),na=f.querySelector('[data-r26-ns="auto"]');if(na&&s)na.textContent='自动 · '+r26Count(s.key)+'/'+s.need+'人';
 let row=null;for(const el of [...f.querySelectorAll('.r26nsrow,.r36eff,.opening-route-note,.r36box>ul.r107pts:not(.r36eff)')]){
  if(el.matches('.r26nsrow')){row=el;continue}
  const to=el.matches('.r36eff,.opening-route-note')?row:f.querySelector('[data-r36^="letter:"]')?.closest('.r26nsrow');if(!to)continue;
  let tip=to.nextElementSibling;if(!tip?.classList.contains('r164tip')){tip=document.createElement('div');tip.className='r164tip';to.after(tip);
   const key=state.team+'|'+(to.querySelector('small')?.textContent||to.previousElementSibling?.textContent||''),q=document.createElement('button');q.type='button';q.className='r164q';q.textContent='?';q.dataset.r164q=key;q.setAttribute('aria-label','看说明');q.setAttribute('aria-expanded',r164Open.has(key));tip.hidden=!r164Open.has(key);to.append(q)}
  tip.append(el)}}
document.addEventListener('click',e=>{const q=e.target.closest('[data-r164q]');if(!q)return;const k=q.dataset.r164q,on=!r164Open.has(k);r164Open[on?'add':'delete'](k);q.setAttribute('aria-expanded',on);const t=q.parentElement.nextElementSibling;if(t?.classList.contains('r164tip'))t.hidden=!on});
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r164Tidy()}catch(err){console.error(err)}return r}}


// ===== R173（2026-12-24）：卡包页点饰品记“已拿到”（回车 / 空格也行）；换层快捷键（桌面版 Ctrl+Alt+1 / 2）=====
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.r82g[data-owned-gift]')){e.preventDefault();e.target.click()}});
// 走的就是“上一层 / 下一层”按钮，所以换层饰品提醒照常；提醒开着时再按一次“下一层”就直接过去
window.MD_WINDOW?.onFloorKey?.(d=>{const go=document.querySelector('#r104NextModal [data-r104-act="go"]');if(go){if(d>0)go.click();else r104CloseNextModal();return}
 const b=$(d>0?'r23next':'r23prev');if(b&&!b.disabled)b.click()});
if(window.MD_WINDOW?.onFloorKey){$('r23prev').title='上一层（Ctrl+Alt+1）';$('r23next').title='下一层（Ctrl+Alt+2）'}
// ===== R178（2026-12-24）：红神血充环指——1号位做成按钮（会改路线），点头像换缺的人 =====
// 换人只记在 state.r178[队]={原来的人:换上的人}；原攻略数据不动
const r178T=()=>SOLO()?.swaps?SOLO():null,r178Sw=id=>state.r178?.[id]||{};
let r178Sel='',r178Raw={};
for(const [id,t] of Object.entries(window.MD_SOLO_TEAMS||{})){const L=window.MD_TEAM_LINEUPS?.[id],V=L?.variants?.full;if(!t.swaps||!V)continue;
 const base=r178Raw[id]=V.members;for(const [kw,l] of t.swaps)for(const [cn,nick,wiki] of l)L.ids['r178:'+wiki]={cn,nick,wiki,kw};
 Object.defineProperty(V,'members',{configurable:true,enumerable:true,get(){const sw=r178Sw(id),lead=(state.r36?.[id]?.axis||'ring')==='red'?'core':'ringFather';
  const a=base.map(([k,tag])=>{const n=sw[k]&&'r178:'+sw[k];return n&&L.ids[n]?[n,L.ids[n].kw]:[k,String(tag||'').replace('1号位候选 · ',k===lead?'1号位 · ':'').replace('新 · ','')]});
  const i=a.findIndex(m=>m[0]===lead);if(i>0)a.unshift(...a.splice(i,1));return a}})}
// 头像对应原来的哪个人（换过的也找得到）
function r178Slot(k){if(!k.startsWith('r178:'))return k;const w=k.slice(5),sw=r178Sw(state.team);return Object.keys(sw).find(x=>sw[x]===w)||''}
function r178Panel(){const T=r178T(),L=window.MD_TEAM_LINEUPS[state.team],front=L.variants.full.members,ax=r36Get('axis'),sw=r178Sw(state.team),n=Object.keys(sw).length;
 const lead=T.choices.find(c=>c.key==='axis'),img=w=>window.MD_IDENTITY_IMG?.[w]||'';let h='<div class="r178">';
 h+='<div class="r178row"><b>1号位</b>'+lead.opts.map(([v,l])=>{const [,a,b]=/^([^（]+)（?([^）]*)/.exec(l);return '<button type="button" data-r36="axis:'+v+'" aria-pressed="'+(ax===v)+'" class="'+(ax===v?'on':'')+'"><b>'+escapeHTML(a)+'</b><small>'+escapeHTML(b)+'</small></button>'}).join('')+'</div>';
 h+='<div class="r178row r178who"><b>缺谁换谁</b>'+front.map(([k])=>{const s=r178Slot(k),x=L.ids[k];return '<button type="button" class="r178p'+(s===r178Sel?' on':'')+'" data-r178s="'+s+'" aria-expanded="'+(s===r178Sel)+'"><img src="'+escapeHTML(img(x.wiki))+'" alt=""><span>'+escapeHTML(x.nick)+'</span></button>'}).join('')+'</div>';
 if(r178Sel){const me=L.ids[r178Sel],other=new Set(front.filter(([k])=>r178Slot(k)!==r178Sel).map(([k])=>r53Sinner(L.ids[k].wiki))),chip=([cn,nick,wiki],on,back)=>'<button type="button" class="r178p'+(on?' on':'')+'" '+(back?'data-r178back="1"':'data-r178="'+escapeHTML(wiki)+'"')+' aria-pressed="'+on+'" title="'+escapeHTML(cn)+'"><img src="'+escapeHTML(img(wiki))+'" alt=""><span>'+escapeHTML(nick)+'</span></button>';
  h+='<div class="r178pick"><p>谁来换 '+escapeHTML(me.nick)+'？<button type="button" data-r178x aria-label="收起">×</button></p><div class="r178l"><small>原来</small>'+chip([me.cn,me.nick,me.wiki],!sw[r178Sel],true)+'</div>'
   +T.swaps.map(([kw,l])=>{const a=l.filter(x=>!other.has(r53Sinner(x[2])));return a.length?'<div class="r178l"><small>'+kw+'</small>'+a.map(x=>chip(x,sw[r178Sel]===x[2])).join('')+'</div>':''}).join('')+'</div>'}
 else if(n)h+='<p class="r178tip"><button type="button" data-r178reset>恢复原阵容</button></p>';
 return h+'</div>'}
{const old=r20Lineup;r20Lineup=(...a)=>{let h=old(...a);if(!r178T())return h;const m=window.MD_TEAM_LINEUPS[state.team].variants.full.members;let i=0;
 h=h.replace(/<div class="r20id"/g,x=>{const k=m[i++]?.[0];if(!k)return x;const s=r178Slot(k);return '<div class="r20id r178h'+(k!==s?' new':'')+(s===r178Sel?' sel':'')+'"'});
 return h.replace('<p class="minor">',()=>r178Panel()+'<p class="minor">')}}
function r178Keep(f){const pg=()=>$('sheetBody')?.querySelector('.r14page'),y=pg()?.scrollTop||0;f();const fix=()=>{const p=pg();if(p)p.scrollTop=y};fix();requestAnimationFrame(fix)}
// 1号位的人被换下时，1号位自动换成另一个；反过来选谁当1号位，谁就回到阵容里
function r178Set(sw){const id=state.team;state.r178={...state.r178,[id]:sw};persist();const ax=r36Get('axis'),to=ax==='ring'&&sw.ringFather?'red':ax==='red'&&sw.core&&!sw.ringFather?'ring':'';
 if(to){r36Set('axis',to);r12Replan();r54Toast('1号位改成'+(to==='red'?(sw.core?'其他人':'红神辛'):'环指父辈')+'，路线也换了',0,0)}else update()}
function r178Click(e){const t=e.target;if(!r178T()||t.closest('.atlas-trigger'))return false;
 const s=t.closest('[data-r178s]'),p=t.closest('[data-r178]'),back=t.closest('[data-r178back]'),x=t.closest('[data-r178x]'),r=t.closest('[data-r178reset]');if(!s&&!p&&!back&&!x&&!r)return false;
 r178Keep(()=>{const sw={...r178Sw(state.team)};if(s){r178Sel=r178Sel===s.dataset.r178s?'':s.dataset.r178s;update()}else if(x){r178Sel='';update()}
  else{if(r)for(const k of Object.keys(sw))delete sw[k];else if(back)delete sw[r178Sel];else sw[r178Sel]=p.dataset.r178;r178Sel='';r178Set(sw)}});return true}
document.addEventListener('click',e=>{const b=e.target.closest('[data-r36^="axis:"]');if(!b||!r178T())return;const k=b.dataset.r36==='axis:red'?'core':'ringFather',sw={...r178Sw(state.team)};if(sw[k]){delete sw[k];state.r178={...state.r178,[state.team]:sw}}
 const pg=$('sheetBody')?.querySelector('.r14page'),y=pg?.scrollTop||0;requestAnimationFrame(()=>{const p=$('sheetBody')?.querySelector('.r14page');if(p)p.scrollTop=y})},true);
document.addEventListener('click',r178Click);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-r178s]')&&r178Click(e))e.preventDefault()});
{const old=changeTeam;changeTeam=(...a)=>{r178Sel='';return old(...a)}}
// 体系人数跟着换人变：单体系人格少一边，换下环指就少一名环指
{const old=r111Cnt;r111Cnt=k=>{let n=old(k);if(!n||!r178T())return n;const L=window.MD_TEAM_LINEUPS[state.team];for(const [from,w] of Object.entries(r178Sw(state.team))){const m=L.ids['r178:'+w];if(!m)continue;if((k==='流血'||k==='充能')&&m.kw!==k)n--;if(k==='环指')n+=(m.nick==='环指罗'?1:0)-(from.startsWith('ring')?1:0)}return Math.max(0,n)}}

// ===== R182（2026-12-24，用户：按钮太多，做成“关键词 / 等级”选择栏）：整局饰品核对、这局要收集的饰品用两个下拉框（能一起用），商店“本队推荐”用一排关键词按钮；只影响显示，不存档 =====
const R182={shop:{k:'',t:'',need:false},all:{k:'',t:'',need:false}},R182_T=['EX','V','IV','III','II','I'];
function r180Raw(n){return String(r21Kb(canonical(n))?.keyword||'').replace(/法$/,'')||'无体系'}
// 回血＝作者单独列过的；其余没有关键词的算“通用”
function r180Kw(n){const c=canonical(n),k=r180Raw(c);if(!r129()&&(window.MD_GIFT_HEAL?.[state.team]||[]).some(x=>canonical(x)===c))return '回血';return k==='无体系'?'通用':k}
function r182Tier(n,t){return !t||(t==='fuse'?!!r125Kb(n)?.recipe:String(r125Kb(n)?.tier||'').replace('级','')===t)}
// 商店里不是本队体系的都并进“其他”，按钮才不会一大排
function r182K(w,n){const k=r180Kw(n);return w!=='shop'||k==='回血'||k==='通用'||r29TeamKw().includes(k)?k:'其他'}
// 换队或换层后，选中的那类已经没有了，就当没选
function r182Cur(w,items,nm){const S=R182[w],k=S.k&&items.some(x=>r182K(w,nm(x))===S.k)?S.k:'',t=S.t&&items.some(x=>(!k||r182K(w,nm(x))===k)&&r182Tier(nm(x),S.t))?S.t:'';return {k,t}}
function r182Show(w,items,nm,have){const {k,t}=r182Cur(w,items,nm);return items.filter(x=>(!k||r182K(w,nm(x))===k)&&r182Tier(nm(x),t)&&!(have&&R182[w].need&&have(x)))}
// 商店“本队推荐”：一排关键词按钮（用户 2026-12-24：商店用按钮，核对表和开局饰品页用下拉框）
function r182Chips(names){const I=x=>x,{k}=r182Cur('shop',names,I),c=new Map(),team=r29TeamKw(),rank=x=>({回血:50,通用:60,其他:70})[x]??team.indexOf(x);for(const n of names){const q=r182K('shop',n);c.set(q,(c.get(q)||0)+1)}
 if(c.size<2)return '';return '<div class="r182bar" role="group" aria-label="按关键词看">'+[['','全部',names.length],...[...c].sort((a,b)=>rank(a[0])-rank(b[0])).map(([q,n])=>[q,q,n])].map(([q,l,n])=>'<button type="button" class="r182c" data-r182c="'+escapeHTML(q)+'" aria-pressed="'+(q===k)+'">'+escapeHTML(l)+' <i>'+n+'</i></button>').join('')+'</div>'}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-r182c]');if(!b)return;e.preventDefault();const k=b.dataset.r182c;R182.shop.k=R182.shop.k===k?'':k;update()});
function r182Bar(w,items,nm,have){const {k,t}=r182Cur(w,items,nm),pool=have&&R182[w].need?items.filter(x=>!have(x)):items,team=r129()?[]:r29TeamKw(),rank=x=>x==='回血'?50:x==='通用'?60:team.includes(x)?team.indexOf(x):70;
 const kc=new Map();for(const x of items){const n=nm(x),q=r180Kw(n);if(!kc.has(q))kc.set(q,0);if(pool.includes(x)&&r182Tier(n,t))kc.set(q,kc.get(q)+1)}
 const ks=[...kc].filter(x=>x[1]||x[0]===k).sort((a,b)=>rank(a[0])-rank(b[0])||b[1]-a[1]),inK=pool.filter(x=>!k||r180Kw(nm(x))===k);
 const ts=[...R182_T.map(q=>[q,q+' 级']),['fuse','合成品']].map(([q,l])=>[q,l,inK.filter(x=>r182Tier(nm(x),q)).length]).filter(x=>x[2]||x[0]===t);
 const opt=(v,l,c,cur)=>'<option value="'+escapeHTML(v)+'"'+(v===cur?' selected':'')+'>'+escapeHTML(l)+(c==null?'':'（'+c+'）')+'</option>';
 const sel=(f,l,os,on)=>'<select class="r182s'+(on?' r182on':'')+'" data-r182="'+f+'" data-w="'+w+'" aria-label="'+l+'">'+os+'</select>';
 return '<div class="r182bar">'+(kc.size>1?sel('k','关键词',opt('','关键词',null,k)+ks.map(([q,c])=>opt(q,q,c,k)).join(''),k):'')
  +sel('t','等级',opt('','等级',null,t)+ts.map(([q,l,c])=>opt(q,l,c,t)).join(''),t)
  +(have?sel('v','排列',opt('all','整张',null,R126.v)+opt('floor','按楼层',null,R126.v),false)+'<button type="button" class="r182n" data-r182n="'+w+'" aria-pressed="'+R182[w].need+'">还缺 '+items.filter(x=>!have(x)&&(!k||r180Kw(nm(x))===k)&&r182Tier(nm(x),t)).length+'</button>':'')
  +(k||t?'<button type="button" class="r182x" data-r182x="'+w+'" title="回到全部">✕</button>':'')+'</div>'}
function r182Go(){update();window.MD_CUSTOM_GUIDE?.sync?.()}
document.addEventListener('change',e=>{const b=e.target.closest?.('[data-r182]');if(!b)return;const f=b.dataset.r182;if(f==='v'){R126.v=b.value;try{localStorage.setItem('md-gift-view',b.value)}catch{}}else R182[b.dataset.w][f]=b.value;r182Go()});
document.addEventListener('click',e=>{const n=e.target.closest?.('[data-r182n]'),x=e.target.closest?.('[data-r182x]');if(!n&&!x)return;e.preventDefault();if(n)R182[n.dataset.r182n].need=!R182[n.dataset.r182n].need;else Object.assign(R182[x.dataset.r182x],{k:'',t:''});r182Go()});
// ===== R181（2026-12-24，用户按示意图定）：商店“本队推荐”按作者的说法分组——标题写要不要拿，每件写一句用处；取代“前 6 件＋再看更多” =====
// 光翼展开怪两队的分组在 author-gifts.js（MD_GIFT_GROUPS）；锈町Rusty 的队用他自己的分档（先拿 / 后拿 / 其余按分档名）
const r181Open=new Map();
const R228_SAME=['关键小件','见到就拿','优先拿']; /* R228 */
function r181Groups(rec){const G=window.MD_GIFT_GROUPS?.[state.team],out=[],at=new Map(rec.map(x=>[canonical(x[0]),x]));
 const use=n=>window.MD_GIFT_USE?.[canonical(n)]||R72_GEN.flatMap(x=>x[1]).find(x=>x[0]===canonical(n))?.[1]||'',row=(n,l)=>[n,[l,use(n)].filter(Boolean).join(' · ')],last=l=>l.sort((a,b)=>(got(a[0])?1:0)-(got(b[0])?1:0));
 if(G){for(const [t,w,l] of G){const a=[];for(const [lab,ns] of Array.isArray(l)?[['',l]]:Object.entries(l))for(const n of ns){const c=canonical(n);if(at.has(c)){a.push(row(at.get(c)[0],R228_SAME.includes(lab)?'':lab));at.delete(c)}}out.push([t,w,last(a)])}
  out.push(['其他推荐','',last([...at.values()].map(x=>row(x[0],'')))])}
 else{const g=[['先拿','',[]],['后拿','',[]],['看效果拿','',[]],['另外推荐','',[]]];
  for(const [n,why] of rec){const t=String(why||'').replace('（合成）','');if(t==='先拿')g[0][2].push(row(n,''));else if(t==='后拿')g[1][2].push(row(n,''));else if(!t||t==='推荐'||t==='优先拿')g[3][2].push(row(n,''));else g[2][2].push(row(n,t))}
  out.push(...g)}
 return out.filter(x=>x[2].length)}
const r228=k=>k&&!['回血','通用','其他'].includes(k)?' r228one':''; /* R228：这几类里关键词不一样，还要写 */
function r181Shop(rec){const names=rec.map(x=>x[0]),I=x=>x,{k:qk,t:qt}=r182Cur('shop',names,I),k=qk||qt,ok=new Set(r182Show('shop',names,I)),gs=r181Groups(rec).map(([t,w,l])=>[t,w,l.filter(x=>ok.has(x[0]))]).filter(x=>x[2].length);
 return r182Chips(names)+'<div class="r180l'+r228(qk)+'">'+gs.map(([t,w,l],i)=>{const id=state.team+'|'+t,op=k?true:r181Open.get(id)??(i===0||rec.length<=20);
  return '<details class="r181g" data-r181="'+escapeHTML(id)+'"'+(k?' data-k="1"':'')+(op?' open':'')+'><summary><b>'+escapeHTML(t)+'</b>'+(w?' <em>'+escapeHTML(w)+'</em>':'')+' <small>'+l.length+' 件</small></summary>'+r29Tiles(l)+'</details>'}).join('')+'</div>'}
document.addEventListener('toggle',e=>{const d=e.target;if(d?.matches?.('.r181g')&&!d.dataset.k)r181Open.set(d.dataset.r181,d.open)},true);
// 识别页和“本层卡包专属”里的短标签也用同一份分组
{const old=r164Tag;r164Tag=n=>{const G=window.MD_GIFT_GROUPS?.[state.team],c=canonical(n);if(G)for(const [t,w,l] of G)for(const [lab,ns] of Array.isArray(l)?[['',l]]:Object.entries(l))if(ns.some(x=>canonical(x)===c))return (R228_SAME.includes(lab)?t:lab)||w.split('，').pop();return old(n)}}
// R184：刷新前清掉路线和合成的临时记录
{const old=update;update=(...a)=>{r184Memo=null;r109Memo=null;return old(...a)}}
// R185：同一个卡包在两层都手选过时只算一次（铁律）。新选的为准；旧存档里已经重复的，留靠前的那层
const r185Key=f=>{const sf=state.floor;state.floor=f;try{return (state.team==='burnVideo'?'route-v2:':'')+packKey()}finally{state.floor=sf}};
// 只清本队手动换过的卡包（以前会把所有队的一起清掉）
function r185Drop(){const pc=state.packChoice||(state.packChoice={});for(const k of Object.keys(pc))if(k.replace(/^route-v2:/,'').split(':')[0]===state.team)delete pc[k]}
function r185Clean(keep=0){const seen=new Set(),pc=state.packChoice||{},vis=state.r16Visited?.[r16Key()]||{};
 for(const f of [...(keep?[keep]:[]),...Array.from({length:15},(_,i)=>i+1).filter(f=>f!==keep)]){const key=r185Key(f),n=pc[key];if(!n)continue;const fam=R121_FAM(n);if(seen.has(fam)){delete pc[key];delete vis[f]}else seen.add(fam)}}
{const old=selectPack;selectPack=n=>{const f=state.floor;if(f&&n&&floorAllowed(n)!==false){state.packChoice[r185Key(f)]=n;r185Clean(f)}return old(n)}}
{const old=update;update=(...a)=>{if(!r129())try{r185Clean()}catch{}return old(...a)}}
// R187：替补卡包的理由不写“作者：”，也不截半句：太长就去掉括号里的补充，再在完整的分句处收尾
function r187Why(w){w=String(w||'').replace(/\*\*/g,'').replace(/作者：/g,'').replace(/…$/,'');const bal=x=>(x.match(/（/g)||[]).length===(x.match(/）/g)||[]).length;if(w.length<=34&&bal(w))return w;
 let t=w;while(/（[^（）]*）/.test(t))t=t.replace(/（[^（）]*）/g,'');t=t.replace(/（[^）]*$/,'').replace(/[，、：；]+$/,'');if(t.length<=34)return t;
 let o='';for(const x of t.split(/(?=[，；])/)){if((o+x).length>34)break;o+=x}return (o||t.split('：').pop().split(/(?=[，、；])/)[0]).replace(/[，、：；]+$/,'')}
r39PackLine=(old=>n=>{const t=SOLO();let s=t?.packNoteOf?.(n)||(isPinky()?R37_PINKY_PACK[n]:null)||R37_OLD_PLAIN[state.team]?.[n]||PACKAGE_INFO[n]?.goal||'';s=String(s).replace(/（[^（）]*）/g,x=>/[。；]/.test(x)?'':x).split(/[。；]/)[0];return s?r187Why(s):old(n)})(r39PackLine);
{const wrap=f=>(...a)=>f(...a).map(r=>r.why&&/作者：|\*\*|…$/.test(r.why)?{...r,why:r.why.split(' · ').map(r187Why).join(' · ')}:r);r37LateRank=wrap(r37LateRank);r47MidRank=wrap(r47MidRank)}
// R188：光翼呼破 6人 / 5人队的“＋”按钮写“选后台”，原来占着按钮的提示句移到头像下面那行

r20Lineup=(old=>()=>{const h=old();return /^gy/.test(state.team)?h.replace(/(<div class="r20id r21extra r27plus"[^>]*>\s*<span class="r21q">＋<\/span><b>)[^<]*/,'$1选后台'):h})(r20Lineup);
// ===== R193（用户 2026-12-24）：所有队伍同一套规矩——后台默认空着，只放作者的默认阵容；玩家自己选够人，路线自动换成不思观望，变了的地方用蓝色 =====
// 人数按各自作者说的算；作者没提要凑呼破的队不受影响
function r193Ns(){const t=SOLO();if(!t||t.wip)return null;const b=t.bench,s=t.support?.find(x=>x.key==='poiseRupture'),bk=t.choices?.some(c=>c.key==='bk');if(!b&&!s&&!bk)return null;
 const need=b?.need||s?.need||R193_BK,n=b?r164Count():r26Count('poiseRupture'),c=state.r36[state.team]||{},mode=b?r36Get('backup'):s?r26NSMode():'bk' in c?(c.bk==='rp'?'yes':'no'):'auto',full=n>=need,floor=r12Plan().slice(0,15).indexOf(R60_NS)+1;
 const say=mode==='yes'&&floor?'已设为走不思观望':mode==='no'?'已设为不走不思观望':floor&&full?'人数齐了，自动去不思观望'+(r193Yield()?'；这局先不合送达的信':''):floor?'走不思观望':!full?'还差 '+(need-n)+' 人，凑满自动去不思观望':state.r12Prediction.includes('水中月')?'观测了水中月，不用去不思观望':r193Pass()?'观测了自由通行券，不用去不思观望':bk&&r26Count('ammo')>=8?'8名子弹人格也齐了，先走琥珀色的黄昏':r36Get('letter')==='yes'?'人数齐了，但送达的信选了“安排”，5–10层放不下不思观望':'人数齐了，但5–10层已排满';
 return {n,need,mode,full,floor,say,auto:mode==='auto'&&full&&!!floor}}
window.MD_NS_INFO=r193Ns;
// 观测了山茶花枝（要走无改变者才合得成送达的信），但位置给了不思观望
function r193Yield(){const a=state.r12Prediction||[];return !!SOLO()?.choices?.some(c=>c.key==='letter')&&r36Get('letter')==='auto'&&a.includes('山茶花枝')&&!a.includes('破碎的眼镜')&&!r12Plan().slice(0,15).includes('无改变者')}
// 路线里没有血魔包可换时（手动选了“去”，或人齐了但位置被送达的信占着），让出 5–10 层里最靠后的可选包；必去包、手动选的送达的信不动
// 观测了自由通行券＝作者说的“不准备去不思观望，用通行券解决呼吸”，人齐了也不自动去
const r193Pass=()=>SOLO()?.support?.some(x=>x.key==='poiseRupture'&&x.alt!=='')&&(state.r12Prediction||[]).includes('拉·曼却领自由通行券');
{const old=soloPlan;soloPlan=()=>{const p=old(),t=SOLO(),s=t?.support?.find(x=>x.key==='poiseRupture');if(!s||p.slice(0,15).includes(R60_NS))return p;const m=r26NSMode();if(!(m==='yes'||m==='auto'&&!r193Pass()&&r26Count(s.key)>=s.need)||r23Wasted(R60_NS))return p;
 const opt=t.mid.optional.filter(n=>!t.mid.must.includes(n)&&n!=='时间杀人时间复刻'&&!(n==='无改变者'&&r36Get('letter')==='yes')),i=[4,5,6,7,8,9].filter(x=>opt.includes(p[x])).sort((a,b)=>opt.indexOf(p[b])-opt.indexOf(p[a]))[0];if(i>=0){const q=[...p];q[i]=R60_NS;return q}return p}}
r164Say=()=>r193Ns()?.say||'';
// 和作者默认方案相比变了的楼层：“换包 / 全路线”里也标蓝
function r193Base(){const T=state.team,ch=state.r36[T],box=state.r26Box,ns=state.r26NS?.[T];state.r36[T]={};state.r26Box=[];if(state.r26NS)delete state.r26NS[T];
 try{return window.MD_ROUTE_CHECK.plan(T,r12Defaults())}finally{state.r26Box=box;if(state.r26NS&&ns)state.r26NS[T]=ns;if(ch)state.r36[T]=ch;else delete state.r36[T]}}
{const old=r12Route;r12Route=()=>{const h=old();if(!r193Ns()?.auto)return h;const base=r193Base(),p=r12Plan();return h.replace(/<button data-route-floor="(\d+)" class="/g,(m,f)=>p[f-1]!==base[f-1]?m+'r36chg ':m)}}
// 走到这一层时，卡包名旁边用蓝色写明是自动换来的
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{if(state.floor&&activePack()===R60_NS&&r193Ns()?.auto){const em=document.querySelector('#sheetBody .r58head > em.r82plan');if(em){em.textContent='人数齐了，自动换';em.classList.add('r193auto')}}}catch(err){console.error(err)}return r}}
// 锈町的队：选够 / 不够的那一下也提示一句（光翼的队在 r164Redo 里提示）
let r193Was=null;
document.addEventListener('click',e=>{r193Was=e.target.closest?.('[data-r26-id]')&&!r164Bench()?r193Ns():null},true);
document.addEventListener('click',()=>{const w=r193Was;r193Was=null;if(!w)return;const n=r193Ns();if(n&&n.full!==w.full&&n.mode==='auto')r54Toast(n.full?n.say:'不够 '+n.need+' 人，不去不思观望',0,0)});
// R191：铁律的最后一道保险（用户 2026-12-24 再次强调：1–15 层绝不能有两个一样的卡包）。
// 以前只管程序排的路线，玩家手选的照单全收。现在每次出路线前先去掉重复的手选，屏幕上显示的包也一律以这条路线为准；不管手选、旧存档还是识屏进来的都一样
// （去重复手选这一步写在 R121 的 r12Plan 开头，R121 仍是最后一道路线规则）
{const old=activePack;let busy=false;activePack=(...a)=>{const f=state.floor;if(!f||busy||SOLO()?.wip)return old(...a);busy=true;try{return r12Plan()[f-1]||old(...a)}finally{busy=false}}}
// 默认作者：会刷新页面，必须放在最后，等所有功能都定义完
if(!R161_A[state.r161Author])delete state.r161Author;
if(!state.r161Author)state.r161Author=r161Now();
// ===== R194（2026-12-24，用户定）：光翼展开怪的观测下拉只留作者说过可以观测的；R156 的 8 件经济饰品是锈町Rusty的说法，不套给光翼 =====
{const old=r12OptsFor;r12OptsFor=team=>/^gy/.test(team)&&window.MD_SOLO_TEAMS?.[team]?[...window.MD_SOLO_TEAMS[team].predict.options]:old(team)}
// ===== R200（用户 2026-12-25，选丙）：“玩法”页的玩法细节 / 换技能 / 推荐 E.G.O 排成一行按钮，点哪个下面就显示哪个，再点一次收起 =====
// 内容仍放在原来的 details 里（标题藏起来），“开局”页小图跳过来展开的功能照样能用
function r200Tabs(){const det=document.querySelector('#sheetBody .r14page .r84more');if(!det)return;const card=det.closest('.panelCard')||det.parentElement;if(card.querySelector('.r200tabs'))return;
 const ds=[det,...card.querySelectorAll('.r38se > details')],bar=document.createElement('div');bar.className='r200tabs';
 const name=d=>d===det?'玩法细节':(d.querySelector('summary')?.firstChild?.textContent||'').trim();
 const btns=ds.map((d,i)=>{const b=document.createElement('button');b.type='button';b.textContent=name(d);d.classList.add('r200p');const s=d.querySelector('summary small');if(s)s.parentElement.insertAdjacentHTML('afterend','<small class="r200note">'+s.innerHTML+'</small>');
  b.onclick=()=>show(d.open?-1:i);d.addEventListener('toggle',()=>{if(d.open)show(i);else paint()});return b});
 const paint=()=>btns.forEach((b,i)=>{b.classList.toggle('on',ds[i].open);b.setAttribute('aria-expanded',ds[i].open)});
 function show(k){ds.forEach((d,i)=>{if(d.open!==(i===k))d.open=i===k});paint()}
 bar.append(...btns);det.before(bar);show(ds.findIndex(d=>d.open))}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r200Tabs()}catch(err){console.error(err)}return r}}
// R201（用户 2026-12-25，先选乙后改甲）：E.G.O 按用途分组，一行一个，图在左边，右边写用处（内容在 ego-pics.js 的 MD_EGO_CARDS）
function r201Ego(){const C=window.MD_EGO_CARDS?.[state.team];if(!C)return '';const all=Object.values(window.MD_EGO_PICS||{}).flat(),I=window.MD_EGO_IMG||{};
 const pic=(n,o)=>{const x=all.find(p=>p[1]===n+'（'+o+'）'),u=x&&I[x[2]];return u?'<img src="'+escapeHTML(u)+'" alt="'+escapeHTML(o)+'" loading="lazy">':'<i class="r201no">无图</i>'};
 const row=([n,os,t,d])=>'<div class="r201i"><span class="r201p">'+os.map(o=>pic(n,o)).join('')+'</span><div class="r201w"><b>'+escapeHTML(n)+'</b><small>'+os.map(o=>'<span>'+escapeHTML(o)+'</span>').join(' / ')+'</small></div>'+(t?'<em>'+escapeHTML(t)+'</em>':'')+(d?'<p class="r201d">'+escapeHTML(d)+'</p>':'')+'</div>';
 const wide=C.g.some(g=>g[1].some(x=>x[1].length>1));
 return '<div class="r201'+(wide?' r201two':'')+'">'+C.g.map(([g,l,or])=>'<section'+(or?' class="r201or"':'')+'><b class="r201g">'+escapeHTML(g)+'</b><div class="r201c">'+l.map(row).join(or?'<div class="r201x"><span>或</span></div>':'')+'</div></section>').join('')+'</div>'+(C.n?.length?'<div class="r201n">'+C.n.map(t=>'<p>'+escapeHTML(t)+'</p>').join('')+'</div>':'')}
// R202（用户 2026-12-25）：“换技能”每人一块：头像、名字，下面一行一种情况，右边是数字，提醒放最后（内容在 ego-pics.js 的 MD_SKILL_ROWS；没列的照原文拆）
function r202Skill(name,text){const yes=state.team!=='poiseRuptureTeam'&&SOLO()?.skillsBy&&r36Letter()==='yes',M=window.MD_SKILL_ROWS?.[state.team+(yes?':yes':'')]?.[name],m=M?null:text.match(/^((?:[0-6]{3})(?: 或 [0-6]{3})*)(?:（(.+)）)?。?$/);
 if(!M&&!m)return '<div class="r202i r202w"><p><b>'+escapeHTML(name)+'</b> '+escapeHTML(text)+'</p></div>';
 const rows=M?M[0]:[['',m[1].replaceAll(' 或 ',' ')]],tips=M?(M[1]||[]):(m[2]?[m[2]+'。']:[]);
 const code=t=>'<span class="r202k">'+t.split(/([0-6]{3})/).map((x,i)=>i%2?'<b>'+x+'</b>':x.trim()?'<i>'+escapeHTML(x.trim())+'</i>':'').join('')+'</span>';
 const ids=Object.values(window.MD_TEAM_LINEUPS?.[state.team]?.ids||{}),IMG=window.MD_IDENTITY_IMG||{},cut=x=>String(x||'').replace(/（.*?）/g,'').trim().toLowerCase();
 const pics=name.split(' / ').map(n=>ids.find(d=>cut(d.nick)===cut(n))).filter(Boolean).map(d=>IMG[d.wiki]).filter(Boolean).map(u=>'<img src="'+escapeHTML(u)+'" alt="" loading="lazy">').join('');
 const one=rows.length===1&&!rows[0][0];
 return '<div class="r202i'+(one&&!tips.length?'':' r202w')+'"><div class="r202h">'+pics+'<b>'+escapeHTML(name)+'</b>'+(one?code(rows[0][1]):'')+'</div>'+(one?'':'<div class="r202g">'+rows.map(([c,k])=>'<div class="r202r"><span>'+escapeHTML(c)+'</span>'+code(k)+'</div>').join('')+'</div>')+tips.map(t=>'<p class="r202t">'+escapeHTML(t)+'</p>').join('')+'</div>'}
// ===== R203（用户 2026-12-25，选甲）：玩法页收紧，“操作”并进速读。R219（用户 2026-12-26）：进来不自动打开“玩法细节”，换队伍也收起 =====
let r203Team='';
function r203Play(){const play=document.querySelectorAll('#r14Rail .r14page')[1]?.querySelector('.r21play'),dl=play?.querySelector('.r84quick');if(!dl)return;
 const t=[...play.querySelectorAll('.r108op')].map(p=>p.textContent.replace(/^操作：/,'').trim()).filter(Boolean).join('');
 let dd=dl.querySelector('.r203op');if(!t||dd?.textContent===t)return;
 if(!dd){dl.insertAdjacentHTML('beforeend','<dt>操作</dt><dd class="r203op"></dd>');dd=dl.querySelector('.r203op');play.classList.add('r203')}dd.textContent=t}
{const old=r108Team;r108Team=(...a)=>{const r=old(...a);try{r203Play()}catch(err){console.error(err)}return r}}
function r203Open(){const b=document.querySelector('#sheetBody .r200tabs>button');if(!b||r203Team===state.team)return;r203Team=state.team;window.__r84open=false;if(b.classList.contains('on'))b.onclick()}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r203Play();r203Open()}catch(err){console.error(err)}return r}}
// 小标签最小 12（用户 2026-12-25 要求放大，原来 11）；小窗口整页自动缩小（最低 85%）时按 11 补，免得小字比正文还大、又把页面撑高
{const f=()=>{const k=window.MD_WINDOW&&innerWidth?Math.min(1,Math.max(.8,outerWidth/innerWidth)):1;document.documentElement.style.setProperty('--md-min',Math.max(12,11/k).toFixed(2)+'px')};f();window.addEventListener('resize',f)}
// ===== R210（用户 2026-12-25）：补空位和备选只用这位作者给这队讲过的包（主路线那半在 R60 / R121 里）=====
// 备选：当前这层的包、玩家手选的、识屏认到的照旧；其余没讲过的不再推荐
{const old=packCandidates;packCandidates=()=>{const list=old(),f=state.floor||0;if(!f||SOLO()?.wip)return list;const seen=new Set([r53Choice(f),...(state.r48Offer?.[r48Key()]||[])]);
 return list.filter((n,i)=>i===0||seen.has(n)||r210Said(n))}}
// 讲过的包都用完了（要一局手动换很多个包才会碰到）：这层不推荐任何包
function r210None(f=state.floor){return !!f&&!SOLO()?.wip&&!r53Choice(f)&&!r12Plan()[f-1]}
{const old=activePack;activePack=(...a)=>r210None()?'':old(...a)}
{const old=renderReference;renderReference=(...a)=>{const r=old(...a);try{if(state.floor&&currentRef?.item==='route')for(const b of document.querySelectorAll('#refBody [data-route-floor]'))if(r210None(+b.dataset.routeFloor)){const s=b.querySelector('span');if(s)s.textContent='作者没指定'}}catch(err){console.error(err)}return r}}
// ===== R211（用户 2026-12-25）：合成页饰品名字下面写等级和关键词；卡包页平时不写楼层，快刷不到时才提醒：倒数第二层“只到第 N 层”，最后一层变橙色 =====
// 没有关键词的饰品写“通用”（和饰品页的筛选叫法一样）
function r211Tags(n){const k=r21Kb(canonical(n));if(!k)return '';const kw=String(k.keyword||'').replace(/法$/,'')||'通用';
 return `<span class="r211t">${k.tier?`<b class="r107tier">${escapeHTML(String(k.tier))}</b>`:''}<b class="r107kw" data-k="${escapeHTML(kw)}">${escapeHTML(kw)}</b></span>`}
// R221（用户 2026-12-26 选甲）：字压在封面下沿，不占标题行；替补卡封面小，用短写
function r211Floor(n,small){const f=state.floor||0,r=r151Fl(n);if(!r||!f||r[1]>=15||f<r[0]||f<r[1]-1||f>r[1])return ''; /* 能到 15 层的包不用提醒 */
 const end=r[1]===f;return `<i class="r211f${end?' end':''}" title="${end?'这层':'第 '+r[1]+' 层'}以后不再出现">${end?(small?'到本层':'只到本层'):small?'到'+r[1]+'层':'到第 '+r[1]+' 层'}</i>`}
function r221Put(box,h){if(!box||!h)return;box.classList.add('r221');box.insertAdjacentHTML('beforeend',h);box.closest('.r58cands')?.classList.add('r221row')}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{if(state.floor&&!SOLO()?.wip){const root=$('sheetBody'),main=root.querySelector('.r58main');
  if(r210None()){const h='<div class="panelCard r210none"><b>作者没指定这层</b><p>作者讲过的包都用完了，选一个没走过的包就行。</p></div>';if(main)main.outerHTML=h;else if(!root.querySelector('.r210none'))root.querySelector('.r14page')?.insertAdjacentHTML('afterbegin',h);root.querySelector('.r210none')?.closest('.r14page')?.querySelectorAll('.r54card,.r14note').forEach(x=>x.remove());return r}
  if(main&&!main.querySelector('.r211f'))r221Put(main.querySelector('.r58cover'),r211Floor(main.dataset.pack));
  for(const c of root.querySelectorAll('.r58cand')){if(c.querySelector('.r211f'))continue;r221Put(c.querySelector('.r58cimg'),r211Floor(c.dataset.pack,true))}}}catch(err){console.error(err)}return r}}
// ===== R216（2026-12-25）：latePair——5–10 层走了某个包，11 层后就把某个包换成配套的（黑派玛：走了黎明后拿黑色三角帽 → 血腥味拿拍手啪啪！，视频 24:05）=====
// 11–15 层按楼层上限重排：只有 11、12 两层能放“13 层前打掉”的包，多出来的不占 13 层（不然会把即刻处刑时间挤掉）
{const old=soloPlan;soloPlan=()=>{const p=old(),t=SOLO(),L=t?.latePair;if(!L)return p;const head=p.slice(0,10),hand=[5,6,7,8,9,10].map(f=>r53Choice(f)),q=[...new Set([...t.late,...t.soft])].filter(n=>!head.includes(n)&&!r23Wasted(n,state.r12Prediction||[])&&!t.avoid.includes(n));
 for(const [need,put,out] of L){if(!head.slice(4).includes(need)&&!hand.includes(need))continue;const i=q.indexOf(put),j=q.indexOf(out);if(i>=0&&j>=0){q[j]=put;q[i]=out}}
 const late=[];for(let f=11;f<=15;f++){const i=q.findIndex(n=>!(R53_CAP[n]<f)&&r60Can(n,f)!==false&&(f<14||t.soft.includes(n)));if(i>=0)late.push(q.splice(i,1)[0])}
 return [...head,...late]}}
// 替补不推荐作者说“不用去”的包；“换包”里仍能手选。R217：锈町Rusty 所有队，血魔包和不思观望走过一个就不再推另一个（作者各队都说二选一，只为拿一张自由通行券）。
// R218：不思观望没凑够作者说的人数就不推（人数在各队 support 里，没写的队不管）。breathOnce 的队（黑派玛）另外：不吃送达的信不推落花 / 无改变者（10:37、13:10）
{const drop=()=>{const own=!!SOLO()?.breathOnce,f=state.floor||0;if(r129()||r161Now()!=='xd'||f<(own?3:5)||f>10)return null;const p=r12Plan(),B=[...R60_BLOOD,R60_NS],had=p.slice(4,f-1).some(n=>B.includes(n)),letter=!own||r36Letter()==='yes';const few=!!nsSkip()||SOLO()?.choices?.some(x=>x.key==='bk')&&r36Get('bk')!=='rp'&&r26Count('poiseRupture')<6;if(!own&&!had&&!few)return null; /* 黑派箱没有 support，作者说不到 6 人不用来 */
  return n=>n!==p[f-1]&&(had&&B.includes(n)||few&&n===R60_NS||!letter&&['落花','无改变者'].includes(n))};
 {const old=r47MidRank;r47MidRank=(...a)=>{const rows=old(...a),d=drop();return d?rows.filter(r=>r.done||!d(r.n)):rows}}
 {const old=packCandidates;packCandidates=()=>{const a=old(),d=drop();if(!d)return a;const out=a.filter((n,i)=>!i||!d(n)),f=state.floor,p=r12Plan();
  if(out.length<3)for(const n of f<5?SOLO().alts?.[f]||[]:r47MidRank().filter(r=>!r.done&&r.tier<9&&!r153Late(r.n)).map(r=>r.n))if(out.length<3&&!out.includes(n)&&!d(n)&&!p.slice(0,f-1).includes(n))out.push(n);return out}}}
// ===== R219（用户 2026-12-26）：开局观测一次选好山茶花枝＋破碎的眼镜，合送达的信；再点一次换回原来的三件 =====
// 锈町各队口播稿都说“可以观测山茶花枝和破碎的眼镜，合成送达的信”，所以 16 队都有；光翼没说过观测眼镜，不出现。留住第一件（有八音盒就留八音盒）
const R219=['山茶花枝','破碎的眼镜'];let r219Was={};
const r219On=()=>R219.every(n=>state.r12Prediction.includes(n));
const r219Can=()=>!SOLO()?.wip&&!SOLO()?.author&&!r129()&&R219.every(n=>r12OptsFor(state.team).includes(n));
function r219Bar(){const d=document.querySelector('#sheetBody .opening-observation [data-r12-default]');if(!d||document.querySelector('#r219')||!r219Can())return;
 const on=r219On(),b=document.createElement('button');b.type='button';b.id='r219';b.className=on?'on':'';b.setAttribute('aria-pressed',on);b.setAttribute('aria-label','一起观测破碎的眼镜和山茶花枝，合送达的信');b.title=on?'再点一次取消，换回原来的观测':'一次选好两件，不用去落花和无改变者';
 b.innerHTML=giftImage(R219[1])+'<i>＋</i>'+giftImage(R219[0])+'<span>'+(on?'✓ ':'')+'合送达的信</span>';
 const row=document.createElement('div');row.className='r219row';d.before(row);row.append(b,d)}
document.addEventListener('click',e=>{if(!e.target.closest?.('#r219'))return;const cur=state.r12Prediction.filter(Boolean),pg=$('sheetBody')?.querySelector('section[aria-label="开局 / 路线"]'),y=pg?.scrollTop||0;
 if(r219On()){const was=r219Was[state.team],d=r12Defaults();state.r12Prediction=was||(R219.every(n=>d.includes(n))?d.filter(n=>!R219.includes(n)):d)}
 else{r219Was[state.team]=[...state.r12Prediction];const rest=cur.filter(n=>!R219.includes(n)),keep=rest.includes('宅邸模型八音盒')?'宅邸模型八音盒':rest[0]||r12Defaults().find(n=>!R219.includes(n));state.r12Prediction=[...(keep?[keep]:[]),...R219];if(SOLO()?.choices?.some(c=>c.key==='letter')&&r36Get('letter')==='no')r36Set('letter','auto')}
 if(isPinky())state.pinkyPredAuto=false;r12Replan();const p=$('sheetBody')?.querySelector('section[aria-label="开局 / 路线"]');if(p)p.scrollTop=y});
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r219Bar()}catch(err){console.error(err)}return r}}
// ===== R220（用户 2026-12-26，选甲“四行对齐”）：路线设置一行一项——左边名字、中间选项连成一条、右边圆形“?”；所有队伍一样 =====
// 只重排已有的按钮（data-r36 / data-r26-ns 不变，点击照旧）；按钮上只留短名，完整的字放进“?”和按钮提示
const R220_SHORT={'axis:ring':'环指父辈','axis:red':'红神辛','bk:ammo':'8子弹','bk:rp':'走呼破','bk:blood':'血魔包','bk:none':'都不去','slash:both':'多，走两包','slash:one':'多，走一包'},R220_SAME={'backup:yes':'安排','backup:no':'跳过'};
function r220Rows(){const f=document.querySelector('#sheetBody .opening-route-settings');if(!f||f.dataset.r220)return;f.dataset.r220='1';
 const tipOf=row=>{let t=row.nextElementSibling;if(t?.classList.contains('r164tip'))return t;const key=state.team+'|'+row.querySelector('small').textContent,on=r164Open.has(key);t=document.createElement('div');t.className='r164tip';t.hidden=!on;row.after(t);
  row.insertAdjacentHTML('beforeend','<button type="button" class="r164q" aria-label="看说明" aria-expanded="'+on+'">?</button>');row.lastElementChild.dataset.r164q=key;return t};
 const sum=[];
 for(const row of [...f.querySelectorAll('.r26nsrow')]){
  if(!row.querySelector(':scope>small')){const b=row.previousElementSibling?.tagName==='B'?row.previousElementSibling:null,s=document.createElement('small');s.textContent=b?.textContent||'';row.prepend(s);b?.remove()}
  const label=row.querySelector('small'),bs=[...row.querySelectorAll('[data-r36],[data-r26-ns]')],seg=document.createElement('div');if(!bs.length)continue;
  seg.className='r220seg';seg.setAttribute('role','group');seg.setAttribute('aria-label',label.textContent);label.after(seg);
  if(label.textContent==='W列车合成')label.textContent='W列车';
 const notes=[];for(const b of bs){if(R220_SAME[b.dataset.r36])b.textContent=R220_SAME[b.dataset.r36];const full=b.textContent.trim(),short=full.match(/^Type \w＋Type \w/)?full.replace(/^Type (\w)＋Type (\w).*/,'Type $1＋$2'):R220_SHORT[b.dataset.r36]||r36ShortLabel(full);b.setAttribute('aria-pressed',b.classList.contains('on'));
   if(short!==full){b.textContent=short;b.title=full;const m=full.match(/^(.*?)（(.*)）$/),rest=m?m[2]:full.startsWith(short)?full.slice(short.length).replace(/^[：:]/,''):full;notes.push([short,m&&m[1]!==short&&!m[1].startsWith(short)?m[1]+'，'+m[2]:rest])}
   if(b.dataset.r26Ns==='auto'||b.dataset.r36==='backup:auto')seg.prepend(b);else seg.append(b)} /* “自动”排第一个 */
  if(notes.length){const t=tipOf(row),ul=document.createElement('ul');ul.className='minor r107pts';ul.innerHTML=notes.map(([a,b])=>'<li><b>'+escapeHTML(a)+'</b>：'+escapeHTML(b)+'</li>').join('');t.prepend(ul)}
 }
 // 不思观望排在“送达的信”后面；黑派箱的人数和说明收进“后台”的“?”
 const ns=f.querySelector('[data-r26-ns]')?.closest('.r26nsrow'),box=f.querySelector('.r36box'),last=f.querySelector('[data-r36^="letter:"]')?.closest('.r26nsrow')||f.querySelector('[data-r36^="f1:"]')?.closest('.r26nsrow');
 if(ns&&box&&last&&ns.closest('.r26ns')!==box){const old=ns.closest('.r26ns'),t=ns.nextElementSibling;last.nextElementSibling?.classList.contains('r164tip')?last.nextElementSibling.after(ns,t):last.after(ns,t);if(old&&!old.children.length)old.remove()}
 const bk=f.querySelector('[data-r36^="bk:"]')?.closest('.r26nsrow');if(bk&&box)for(const x of [...box.children].filter(e=>e.matches('p.minor,ul.minor')))tipOf(bk).append(x);
 for(const row of f.querySelectorAll('.r26nsrow')){const on=row.querySelector('.r220seg>.on');if(on)sum.push(row.querySelector('small').textContent+' '+on.textContent)}
 const s=f.querySelector('summary small');if(s)s.textContent=sum.join(' · ');
 const u=f.querySelector('summary u');if(u)u.innerHTML='<span class="r220c">改</span><span class="r220o">收起</span>'}
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r220Rows()}catch(err){console.error(err)}return r}}
// ===== R225（用户 2026-12-26 选甲）：光翼展开怪的运营小建议，放在“饰品 / 路线”页，跟着本层卡包显示 =====
// 只写他在这支队的视频里说过的，出处见“攻略资料\17、18、20”的字幕时间；没讲过的卡包不显示。两支队分开写，不要互相套，也不要用到锈町的队
// 一句话的写成字符串；分步的写成 [标题, 饰品或关键词, 说明]，“#”开头的是关键词
const R225={
 gyPoise:{ // 17 号：呼吸破裂
  '经济卡包':'层底拿到赚钱或运营饰品就行，后面更宽松。', // 18:38
  '自动工厂':'鬼附鞋靠层底拿，定制随缘。', // 18:22
  '地狱鸡':'鸡酱从卡包专属或事件都容易拿；顺便找合成材料。', // 18:46
  '落花':'山茶花枝靠层底拿，万花筒随缘。', // 19:05
  '由子弹画下的句点':'两件都有事件，也都能手动合成。', // 19:22
  '憎恶与绝望':'翅膀从事件或商店拿。', // 19:30
  '切磋琢春 复刻':[['先备好再进',['#呼吸','#破裂'],'常驻尽量拿全，备足经费和材料'],['一次拿齐',['龙纹游戏牌','红扇','清酒酒壶','蛇鳞围巾','蒙蔽心扉的红布'],'带马箱再加黑色面甲'],['有余力再合',['品德 - 智','品德 - 勇','品德 - 仁'],'合切磋琢磨，嫌麻烦就不合']], // 20:23、20:38–20:50、23:41
  '2号线':'5–10 层多过几次卡包，走层底有枷锁的那个。节拍器看到就拿。', // 23:54–24:00
  'LCB定期体检复刻':'四件都用关键词合成，容易拿齐。', // 24:07
  '深夜清扫复刻':[['先拿斗笠',['影织斗笠'],'斩击三级'],['合漆字琉璃钿',['镌刻的异文','异文符咒'],'两件异文合成'],['有余力拿卯足',['卯足','黑兽丸 - 卯'],'带兔浮就和斗笠合暗中行动']], // 24:13–24:33
  '经验记忆':[['先备好经费',['#经费'],'四件目标，运营难度大'],['多刷新多合成',['捕绳','菖蒲剑','粉碎的木制刑具','无纹的刀镡'],'关键词刷新和合成都试'],['刀镡留着',['无纹的刀镡','红色流苏'],'以后和流苏合本国剑谱']], // 25:03–25:23
  '肉斩骨断复刻':'两件都要拿；流苏留着合本国剑谱。', // 25:30
  '无改变者':[['尽早走',['破碎的眼镜'],'层底必给；低层碰到坏苦难影响小'],['合未寄出的信',['破碎的眼镜','破损的雨伞'],'雨伞是常驻破裂二级'],['合送达的信',['未寄出的信','山茶花枝'],'花枝在落花的层底拿']], // 26:10–26:36
  '黎明后贯穿而来之楔':'想走就早点走，晚了来不及做完诅咒事件。', // 28:05
  '破竹之势':'和漫溢的暴食二选一，都有徽章。', // 28:13
  '漫溢的暴食':'和破竹之势二选一，都有徽章。', // 28:13
  '6号线 - 染污':'11 层走最稳；留着巫毒娃娃，收掉残血的君主宝大罪。', // 28:46–28:55
  '仲春夜之梦2':'通关就送，可以优先走。', // 29:33–29:43
  '3号线':'火种在商店用烧伤关键词合成，可以优先走。', // 29:33、29:48
  '2号线 - 终点站':'通关就送奖励装置。', // 29:54
  '5号线':'火炮从事件、商店、层底拿，也能穷举；悲闷的吐息顺手合。' // 30:08–30:22
 },
 gyWedge:{ // 18 号：呼吸震颤
  '经济卡包':'层底拿到赚钱或运营饰品就行，后面更宽松。', // 12:15
  '自动工厂':'鬼附鞋靠层底拿，定制随缘。', // 11:59
  '地狱鸡':'鸡酱从卡包专属或事件都容易拿；顺便找合成材料。', // 12:23
  '落花':'山茶花枝靠层底拿，万花筒随缘。', // 12:36
  '由子弹画下的句点':'两件都有事件，也都能手动合成。', // 12:43
  '伏行深渊':'鲸心用呼吸关键词合成，很容易出。', // 13:05
  '憎恶与绝望':'翅膀从事件或商店拿。', // 13:12
  '黎明后贯穿而来之楔':[['先备好再进',['#震颤','#突刺'],'常驻做得差不多，备好经费'],['五件都拿',['黑色三角帽','身体适应用装置','精心分类的药材','白色领巾','折断的枪尖'],'两个固定事件也可能给'],['随缘',['榜样'],'事件有概率给']], // 13:46–14:04
  '时间杀人时间复刻':[['先做常驻震颤',['#震颤'],'做得差不多再进，更好找'],['拿齐四件小件',['银色的表壳','褪色的表壳','蚀刻的指针','锈蚀的指针'],'拿齐了合两块怀表'],['再合这两件',['涓滴之杯','超精密时间加速装置'],'用震颤关键词合成，很轻松']], // 16:42–16:49、17:04、18:01–18:16
  '2号线':'5–10 层多过几次卡包，走层底有枷锁的那个。节拍器看到就拿。', // 18:31–18:37
  '不思观望':[['先找这两件',['镜中花','水中月'],'用关键词刷新找'],['别忘了做',['快感','标准负载电池'],'帮忙叠破裂层数']], // 19:06–19:12
  '无改变者':[['尽早走',['破碎的眼镜'],'层底必给；低层碰到坏苦难影响小'],['合未寄出的信',['破碎的眼镜','破损的雨伞'],'雨伞是常驻破裂二级'],['合送达的信',['未寄出的信','山茶花枝'],'花枝在落花的层底拿']], // 19:25–19:51
  '琥珀色的黄昏':[['拿粉红花瓣',['粉红花瓣'],'其他小件随缘'],['备好两件常驻',['曾经的祝福','残响'],'突刺二级和震颤二级'],['合粉红花束',['粉红花束'],'三件合成，加突刺伤害']], // 20:10–20:44
  '经验记忆':[['先备好经费',['#经费'],'四件目标，运营难度大'],['多刷新多合成',['捕绳','菖蒲剑','粉碎的木制刑具','无纹的刀镡'],'关键词刷新和合成都试'],['刀镡留着',['无纹的刀镡','红色流苏'],'以后和流苏合本国剑谱']], // 21:03–21:22
  '肉斩骨断复刻':'两件都要拿；流苏留着合本国剑谱。', // 21:29
  '深夜清扫':'没拿镜中花、水中月，就不用管异文。', // 21:54
  '仲春夜之梦2':'通关就送，可以优先走。', // 22:14–22:22
  '3号线':'火种在商店用烧伤关键词合成，可以优先走。', // 22:14、22:27
  '血腥味':'通关就送拍手啪啪！，也可以走。', // 22:33
  '5号线':'火炮从事件、商店、层底拿，也能穷举；悲闷的吐息顺手合。' // 22:41–22:55
 },
 gyCharge:{ // 20 号：充能震颤（R227）
  '经济卡包':'层底拿到赚钱或运营饰品就行，后面更顺。', // 10:24
  '地狱鸡':'鸡酱从卡包专属或事件都容易拿；顺便找合成材料。', // 10:37
  '憎恶与绝望':'翅膀必拿，头饰尽量拿。包里没有道中战，经费会少一点。', // 10:46–11:00
  '落花':'山茶花枝靠层底拿，万花筒随缘。', // 11:06
  '由子弹画下的句点':'两件都有事件，也都能手动合成。', // 11:15
  '魅惑、彷徨、猜疑':'只找被盗的收尾人杂志：给全队加打击威力。', // 11:22
  'WARP快车谋杀案':[['先做完常驻再进',['#充能'],'充能常驻做完，更好找这四件'],['找血液结晶',['血液结晶','#流血'],'免费关键词刷新都用在流血上'],['合两件四级',['心动力宝石','自动式关节'],'追加伤害高，最推荐']], // 11:42–13:42
  'WARP快车谋杀案复刻':[['先做完常驻再进',['#充能'],'充能常驻做完，更好找这四件'],['找血液结晶',['血液结晶','#流血'],'复刻包里更难刷到'],['C型套组随缘',['C型清扫人员装备套组'],'加成很小，可以不做']], // 12:43–13:42
  '时间杀人时间复刻':[['先做常驻震颤',['#震颤'],'做得差不多再进，更好找'],['拿齐四件小件',['银色的表壳','褪色的表壳','蚀刻的指针','锈蚀的指针'],'拿齐了合两块怀表'],['再合这两件',['涓滴之杯','超精密时间加速装置'],'用震颤关键词合成']], // 13:50–15:38
  '2号线':'5–10 层多过几次卡包，走层底有枷锁的那个。节拍器看到就拿。', // 15:48
  '无改变者':[['尽早走',['破碎的眼镜'],'层底必给；低层碰到坏苦难影响小'],['合未寄出的信',['破碎的眼镜','破损的雨伞'],'两件合成'],['合送达的信',['未寄出的信','山茶花枝'],'1–3号位留一、二技能才能吃满']], // 16:02–16:40
  '深夜清扫复刻':[['至少拿到音响',['登场专用音响'],'回血，事件也能给'],['斗笠和纹身',['影织斗笠','强化纹身-中指'],'两件都要拿'],['幼·兄登场随缘',['安息之地','血香降临'],'和音响一起合']], // 16:47–17:27
  '保存的信念':'两件都由固定事件送，商店的钱可以留给常驻饰品。', // 17:36–17:55
  '切磋琢春 复刻':[['备好再进',['#经费'],'稍晚点走，带上合成材料'],['先刷新两次',['#破裂','龙纹游戏牌','红扇'],'用破裂关键词刷新'],['没齐就合成',['#破裂','#III'],'合破裂三级，多试几次']], // 18:00–18:58
  '黎明后贯穿而来之楔':'想走就早点走，晚了来不及做完诅咒事件。', // 20:07
  '纷繁的色彩':'两件都值得拿，黑派人格都能吃到加成。', // 20:15–20:36
  '即刻处刑时间':'通关就送中指规矩，越早走越好。', // 21:15
  '精灵童话':'通关就送再来一杯！，越早走越好。', // 21:23
  '仲春夜之梦2':'有价值的包，11–14 层遇到就能走。', // 21:37
  '3号线':'火种在商店用烧伤关键词合成。', // 21:48
  '2号线 - 终点站':'通关就送奖励装置，加多少伤看运气。', // 21:54
  '蜘蛛巢：食指':'通关就送遗落的神谕。较难，但能稳定拿里恩的金枝。', // 22:03、22:38–25:09
  '身负重担者们':'15 层走简单包就行；想挑战，也可以换难一点的。', // 22:26–22:33
  '5号线':'火炮从事件、商店、层底拿，也能穷举。' // 22:12
 }
};
// Boss 打法（用户 2026-12-26 要求多找资料）：6号线 - 染污。视频 30:46–36:46 的演示；标“游戏”的两条出自游戏文字（技能“落针”、被动“受损的头”）
const R225_BOSS={gyPoise:{'6号线 - 染污':{sub:'三波：应龙、黑兽大罪、应龙',from:'来自视频演示和游戏里的技能文字。',steps:[
 ['应龙','1621',['打头部。护盾打破，就进下一波','别瞄准逆鳞，会被反击打死','拼赢“落针”，就不会多出葬花针']], // 30:46–31:34；游戏
 ['黑兽大罪','巫毒娃娃',['第 1 回合集火君主宝大罪，打到 1 血','赶在它放应龙 E.G.O 前打晕','下回合用巫毒娃娃收掉，不然后补的黑兽会放三技能','红玉也要打到 1 血']], // 33:16–34:58
 ['应龙第二次','1622',['打破“葬花楔”部位，它才会死','头部打破后，它每回合更容易受伤','红币多一点，正常拼点就好']] // 36:46；游戏
]}}};
// 整局通用：三支视频都说过（呼破 16:57–18:04，呼震 10:49–11:41，充震 09:17–10:10）
const R225_ALL=[[['#I','#IV'],'一级靠刷新，四级靠合成','二、三级两种都行'],[['金瓮','贪婪之锤','贵宾卡'],'赚钱的见到就拿，留着','贵宾卡、翻新的商品也要留'],[['神谕','咖啡与纸鹤','瓶中婴孩'],'资源饰品看你玩不玩 E.G.O','玩就多拿，不玩当合成材料'],[['月之记忆'],'月之记忆放后面合','一定要合；合完记得补石头'],[['缘分残片'],'钱多就一直合四级','主要饰品做完后，用来换缘分残片']];
const r225Key=n=>String(n||'').replace(/\s/g,'');
function r225Pic(n){if(n[0]==='#'){const k=n.slice(1);return `<i class="r225k" data-k="${k}">${k}</i>`}const nm=escapeHTML(n);return `<button type="button" class="r225g" data-item="${nm}" title="${nm}" aria-label="${nm}，看效果">${giftImage(n)}</button>`}
const r225Pics=a=>`<span class="r225i">${a.map(r225Pic).join('')}</span>`;
function r225Of(){const m=R225[state.team];if(!m||!state.floor||r129())return null;const p=state.floor===1&&SOLO()?.choices?.some(c=>c.key==='f1')&&r36Get('f1')==='econ'&&!state.r16Visited?.[r16Key()]?.[1]?'经济卡包':activePack(),k=r225Key(p);return {pack:p,tip:Object.entries(m).find(([n])=>r225Key(n)===k)?.[1]||''}}
// 两块都默认收起，点了才展开（用户 2026-12-26）；同一层里刷新页面不收，换层、换包、换队、重开程序都收回
let r225Seen={};
function r225Paint(){const o=r225Of(),pg=o&&document.querySelector('#sheetBody .r14page[aria-label="饰品 / 路线"]');if(!pg||pg.querySelector('.r225'))return;
 const t=o.tip,one=typeof t==='string',key=[state.team,state.floor,o.pack].join('|');if(r225Seen.key!==key)r225Seen={key,tip:false,boss:false,all:false};
 const box=(k,h,sub,body)=>`<details class="r225 ${k}" data-r225="${k}"${r225Seen[k]?' open':''}><summary><b>${h}</b><span>${escapeHTML(sub)}</span></summary>${body}</details>`;
 const tip=!t?'':box('tip','运营小建议',o.pack,one?`<p>${escapeHTML(t)}</p>`:`<ol style="--n:${t.length}">${t.map(([h,g,s],i)=>`<li><b><i>${i+1}</i><span>${escapeHTML(h)}</span></b>${r225Pics(g)}<small>${escapeHTML(s)}</small></li>`).join('')}</ol>`);
 const b=Object.entries(R225_BOSS[state.team]||{}).find(([n])=>r225Key(n)===r225Key(o.pack))?.[1];
 const boss=!b?'':box('boss','Boss 打法',b.sub,`<ol style="--n:${b.steps.length}">${b.steps.map(([h,g,l],i)=>`<li><b><i>${i+1}</i><span>${escapeHTML(h)}</span></b><span class="r225i">${/^\d+$/.test(g)?`<button type="button" class="r225g r225b" data-mdboss="${g}" title="${escapeHTML(h)}" aria-label="${escapeHTML(h)}，看技能"><img src="./assets/wiki/bosses/${g}.png" alt="" loading="lazy"></button>`:r225Pic(g)}</span><ul>${l.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul></li>`).join('')}</ol><small class="r225f">${escapeHTML(b.from)}</small>`);
 const all=box('all','整局通用','一级靠刷新，四级靠合成…',R225_ALL.map(([g,h,s])=>`<div class="r225r">${r225Pics(g)}<div><b>${escapeHTML(h)}</b><small>${escapeHTML(s)}</small></div></div>`).join(''));
 const at=pg.querySelector('.r14giftgrid');if(at)at.insertAdjacentHTML('afterend',tip+boss+all);else pg.insertAdjacentHTML('beforeend',tip+boss+all)}
document.addEventListener('toggle',e=>{const k=e.target?.dataset?.r225;if(k)r225Seen[k]=e.target.open},true);
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);try{r225Paint()}catch(err){console.error(err)}return r}}
// R229<
// ===== R229（用户 2026-12-26 选甲）：合成页每个合成排两行——上面成品，下面材料；图和名字横着排。等级放图角上，材料的关键词和成品不一样才写，“战斗 / 商店”不写 =====
function r229It(n){n=canonical(n);const k=r21Kb(n),own=got(n),pred=state.r12Prediction.includes(n),e=escapeHTML(n);
 return {n,own:own||pred,kw:k?String(k.keyword||'').replace(/法$/,'')||'通用':'',img:`<span class="r107img">${giftImage(n)}${k?.tier?`<b class="r107tier">${escapeHTML(String(k.tier))}</b>`:''}</span>`,
  at:`type="button" data-owned-gift="${e}" ${pred?'disabled':''} aria-pressed="${own}" title="${e}${pred?'（已开局观测）':own?'（已获得，点击取消）':'（点击记录已获得）'}"`,nm:(own||pred?'✓ ':'')+e}}
const r229Kw=k=>k?`<b class="r107kw" data-k="${escapeHTML(k)}">${escapeHTML(k)}</b>`:'';
// 材料另外要说明的：在别的层拿、要先合、这层里只有卡包才出的那件；同一个来源的并成一句
function r229Src(f,at){if(at===99)return '';const plan=r109Plan(),pack=at>0?plan[at-1]:'',by=new Map(),o=[],put=(k,n)=>by.set(k,[...(by.get(k)||[]),n]);
 for(const n of f.i){if(r109Has(n))continue;const g=r29G(n);if(g?.recipe){o.push(`${canonical(n)} ＝ ${r109Rec(n)?.i.join('＋')||g.recipe}`);continue}if(g?.type==='通用')continue;
  if(pack&&r109In(n,pack)){if(f.i.some(x=>x!==n&&!r109In(x,pack)))put('这层的卡包出',n);continue}
  const i=plan.findIndex(p=>r109In(n,p)),s=i>=0?`第${i+1}层 ${plan[i]}`:String(g?.packs||'').split('；')[0];if(s)put(s,n)}
 return [...o,...[...by].map(([s,ns])=>`${ns.length===f.i.length?'材料':ns.map(canonical).join('、')}：${s}`)].map(x=>`<p class="r229s">${escapeHTML(x)}</p>`).join('')}
r110Row=(f,at)=>{const o=r229It(f.o),m=f.i.map(r229It);let need='',long='';
 if(r108Need(f)){const h=r92FuNote(f),t=h.replace(/<[^>]*>/g,''),x=/r92ok/.test(h)&&t.match(/^需(\d+)名(.+)上场$/);if(x)need=`<span class="r92ok">${x[2]===o.kw?'':escapeHTML(x[2])+' '}${x[1]}人上场</span>`;else long=`<div class="r229s">${h}</div>`}
 return `<div class="r110f r229"><div class="r229h"><button class="r229o${o.own?' have':''}" ${o.at}>${o.img}<span class="r229n"><b>${o.nm}</b><small>${r229Kw(o.kw)}${need}${r155Opt(f)?'<span class="r110opt">可选</span>':''}</small></span></button><span class="r173n" title="已有材料（含开局观测）">${f.i.filter(r109Has).length}/${f.i.length}</span><button type="button" class="r104det" data-item="${escapeHTML(f.o)}" title="查看${escapeHTML(f.o)}详情">详情</button></div>`
  +`<div class="r229m" style="--n:${m.length}">${m.map(x=>`<button class="r229i${x.own?' have':''}" ${x.at}>${x.img}<span>${x.nm}${x.kw!==o.kw?' '+r229Kw(x.kw):''}</span></button>`).join('')}</div>${r229Src(f,at)}${long}</div>`};
// >R229
// ===== R231：给新首页用。记下“现在这局的路线”，首页打开就能画出来；首页的链接可以直接到某一层、某个页签、某个搜索结果 =====
{const K='md-home-route';let tm=0,last='';
 const save=()=>{clearTimeout(tm);tm=0;try{if(!(state.floor>0))return;const cg=r129(),v=JSON.stringify(cg?{cg:cg.name(),floor:state.floor}:{team:state.team,v:state.team==='burnVideo'?state.burnLineup:state.team==='wedgeVideo'?state.r12Wedge:isPinky()?state.r20Pinky:r36Get('lineup'),floor:state.floor,pred:state.r12Prediction,plan:r12Plan().slice(0,15)});if(v!==last){last=v;localStorage.setItem(K,v)}}catch{}};
 const old=persist;persist=function(){old();if(!tm)tm=setTimeout(save,400)};
 window.addEventListener('pagehide',save);
 const P=new URLSearchParams(location.search),fl=+P.get('floor'),pg=P.get('page'),q=P.get('q'),tab=P.get('tab'),mine=P.has('guide'),obs=P.has('obs')?P.get('obs').split('|'):[];
 if(fl>=1&&fl<=15||pg||q!=null||tab||mine||obs.length)window.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
  // 首页选好的开局观测：只在还没开始打（第 0 层）时换上，打到一半的局不动
  if(obs.length&&!r129()&&state.floor===0&&obs.length===(state.r12Prediction||[]).length&&new Set(obs.filter(Boolean)).size===obs.filter(Boolean).length&&obs.join('|')!==state.r12Prediction.join('|')&&obs.every((g,i)=>g===(state.r12Prediction[i]||'')||[...r12OptsFor(state.team),...r12Defaults()].includes(g))){if(isPinky())state.pinkyPredAuto=false;state.r12Prediction=[...obs];r12Replan()}
  if(fl>=1&&fl<=15&&state.floor!==fl){$('floor').value=fl;$('floor').dispatchEvent(new Event('change',{bubbles:true}))}
  if(pg)[...document.querySelectorAll('[data-r14-tab]')].find(b=>b.textContent.includes(pg))?.click();
  if(q!=null&&q.trim())r92Open(q.trim().slice(0,40));
  if(tab&&R92_TABS.some(t=>t[0]===tab)){if($('r92s')?.hidden!==false)r92Open('');r92S.tab=tab;r92Render()}
  if(mine)window.MD_CUSTOM_GUIDE?.open?.();
  try{const u=new URL(location.href);for(const k of ['floor','page','q','tab','guide','obs'])u.searchParams.delete(k);history.replaceState(null,'',u.href)}catch{}
 },0))}
// R235（2026-12-28，玩家反馈“药材是突刺不是震颤”）：饰品体系只认资料库（kb-gifts：零协会汉化 + wiki），旧表 overlay-knowledge 写的不算。
// 详情页“类型”、商店关键词筛选、本队推荐档位、饰品资料查询用的是同一批对象，改这里就都对。
{const fix=l=>{for(const g of l){const kb=g&&!g.isStatusNotGift&&g.english&&KB_LOOKUP(g.english);if(kb)g.category=r13KbCat(kb.keyword)}};
 fix(ALL_GIFTS);
 const old=catalogMerge;catalogMerge=function(d){const r=old(d);if(r)fix(ALL_GIFTS);return r}}
// ===== R282（用户 2026-12-31）：窗口边框，⋯ → 外观 里选 关 / 淡 / 明显，默认明显；线画在 preload.cjs =====
const r282Get=()=>{try{const v=localStorage.getItem('md-r282-edge');return ['off','soft','on'].includes(v)?v:'off'}catch{return 'off'}};
document.documentElement.dataset.mdEdge=r282Get();
const edgeRow=()=>'<div class="r148row"><span>窗口边框</span><span class="r148seg">'+[['off','关'],['soft','淡'],['on','明显']].map(([k,n])=>'<button type="button" data-r282="'+k+'" class="'+(r282Get()===k?'on':'')+'" aria-pressed="'+(r282Get()===k)+'">'+n+'</button>').join('')+'</span></div>';
document.addEventListener('click',e=>{const b=e.target.closest('[data-r282]');if(!b)return;const k=b.dataset.r282;try{localStorage.setItem('md-r282-edge',k)}catch{}document.documentElement.dataset.mdEdge=k;
 document.querySelectorAll('[data-r282]').forEach(x=>{const on=x.dataset.r282===k;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)})});
// ===== R236（2026-12-28）：食指外框。只有电脑版有；开关在“⋯ → 外观”第一行，默认关；画面在 src/frame/ =====
if(window.MD_WINDOW?.setSkin){
 const W236=window.MD_WINDOW,FX=[['still','静态'],['light','轻量'],['full','完整']];let s236={skin:'',skinFx:'light',skinSeen:true},got236=false;
 const PIC='<img src="../frame/art/butterfly.png" alt="">';
 const read=()=>W236.get().then(v=>{s236=v;got236=true;return v}).catch(()=>s236);
 const cur=()=>s236.skin==='index'?s236.skinFx:'off';
 const row=()=>'<div class="r148row"><span>食指外框</span><span class="r148seg">'+[['off','关'],...FX].map(([k,n])=>'<button type="button" data-r236="'+k+'" class="'+(cur()===k?'on':'')+'" aria-pressed="'+(cur()===k)+'">'+n+'</button>').join('')+'</span></div>'+edgeRow();
 const paint=()=>{const b=$('refBody');if(!b||!b.dataset.r148||!got236)return;let c=b.querySelector('.r236');const h=row(),at=b.querySelector('.r148tabs');if(c&&c.dataset.h===h&&c.previousElementSibling===at)return;c?.remove();c=document.createElement('div');c.className='panelCard r236';c.dataset.h=h;c.innerHTML=h;at?at.after(c):b.prepend(c)};
 {const old=r148Paint;r148Paint=(...a)=>{const r=old(...a);paint();return r}}
 const set=p=>W236.setSkin(p).then(read).then(()=>{paint();first()});
 // 换层：外框联动
 {const old=jump;jump=function(...a){const was=state.floor,r=old.apply(this,a);if(s236.skin==='index'&&state.floor!==was)W236.skinPulse(state.floor<was?-1:1);return r}}
 // 更新后第一次打开：只弹一次。新玩家先看完新手引导，下次打开再说
 let open236=false,done236=false;
 const close=()=>{open236=false;$('r236first')?.remove();document.querySelectorAll('.r236pt').forEach(x=>x.classList.remove('r236pt'))};
 function first(){if(!open236)return;const on=s236.skin==='index';let el=$('r236first');if(!el){el=document.createElement('div');el.id='r236first';el.setAttribute('role','dialog');el.setAttribute('aria-label','新皮肤：食指外框');document.body.appendChild(el)}
  $('settings')?.classList.add('r236pt');
  el.innerHTML='<div><h3>'+PIC+'新皮肤：食指外框</h3>'+(on&&done236?'<p>已打开。</p><p>想关掉或换动效：点右上角 <b>⋯</b> → <b>外观</b> → 第一行。</p><div class="bs"><button type="button" data-r236="close">知道了</button></div>'
   :'<p>默认关着，随时能开关。</p><ol><li>点右上角的 <b>⋯</b></li><li>点 <b>外观</b>，第一行就是 <b>食指外框</b></li><li>选动效就打开，选“关”就关掉</li></ol><div class="bs"><button type="button" class="y" data-r236="now">现在打开</button><button type="button" data-r236="close">先不用</button></div>')+'</div>'}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-r236]');if(!b)return;const k=b.dataset.r236;
  if(k==='off')set({on:false});else if(k==='now'){done236=true;set({on:true,seen:true})}else if(k==='close')close();else set({on:true,fx:k})});

 const ask=()=>read().then(v=>{if(v.skinSeen||open236)return;if(!state.r27TourDone)return;if(v.strip||$('r27tour')||$('r75')||$('r320'))return void setTimeout(ask,3000);open236=true;first();W236.setSkin({seen:true})});
 // 外框内侧底色跟着队伍皮肤
 let tint236='';const tint=()=>{const p=document.createElement('i');p.style.cssText='display:none;color:var(--tt-stroke);background-color:var(--tt-accent)';document.documentElement.appendChild(p);const c=getComputedStyle(p),f=c.color,l=c.backgroundColor;p.remove();if(f+l!==tint236){tint236=f+l;W236.skinTint(f,l)}};
 {let q=0;const go=()=>{if(!q)q=setTimeout(()=>{q=0;tint()},120)};for(const e of [document.documentElement,document.body])new MutationObserver(go).observe(e,{attributes:true});tint()}
 read().then(paint);setTimeout(ask,1500);
}
// ===== R238（2026-12-28）：饰品总核对。卡片上只放这个包能拿到、能合出的饰品；底部替补行只写第一个全名；月之记忆补写两件残片 =====
{const old=r125Said;r125Said=pack=>{const text=packCopy(pack)?.text||'',extra=pack==='绞丝结线'&&text.includes('两件杰作')?['杰作：正在进化的跃动','杰作：制成标本的野性']:null;
 return (extra||old(pack)).filter(n=>{const g=r125Kb(n);if(!g||g.type!=='卡包限定'||r125Own(pack,n))return true;return (g.recipe||'').split('＋').some(x=>x&&r125Own(pack,canonical(x.trim())))})}}
const R238_MOON='<span class="r92warn">另加任意 2 件残片</span>';
{const old=r92FuNote;r92FuNote=f=>f.o==='月之记忆'?R238_MOON:old(f)}
{const old=r229Src;r229Src=(f,at)=>(f.o==='月之记忆'?'<p class="r229s">另加任意 2 件残片</p>':'')+old(f,at)}
// ===== R240（2026-12-29，用户选甲）：换人统一成一个“换人”面板；点头像一律看图鉴 =====
// 整套阵容、1号位、缺谁换谁、后备人格都收进同一栏（沿用原来的 data-fold="lineup"，展开状态和存档都不变）。没得换的单通队不显示
const r240Atlas=w=>!!w&&!!window.MD_ATLAS_VIEW?.byWiki(w);
function r240Opts(title,sel){const d=document.createElement('div');d.className='r240row';d.innerHTML='<b>'+title+'</b><div role="group" aria-label="'+title+'">'+[...sel.options].map(o=>'<button type="button" data-r240="'+escapeHTML(sel.id+':'+o.value)+'" aria-pressed="'+o.selected+'" class="'+(o.selected?'on':'')+'"'+(o.disabled?' disabled':'')+'>'+escapeHTML(o.textContent)+'</button>').join('')+'</div>';return d}
function r240Swap(){if(state.floor||!TEAM_IDS.includes(state.team))return;const pg=document.querySelector('#r14Rail .r14page'),lu=pg?.querySelector('.r20lineup'),ids=lu?.querySelector('.r20ids');if(!ids)return;
 for(const c of ids.querySelectorAll('.r20id:not(.r21extra):not([data-r240a])')){const w=c.dataset.r26Id||c.querySelector('[data-identity-atlas]')?.dataset.identityAtlas;if(!r240Atlas(w))continue;
  c.dataset.r240a=w;c.setAttribute('role','button');c.tabIndex=0;const n=c.querySelector('b')?.textContent||'';c.setAttribute('aria-label','看'+n+'的图鉴');c.title=(c.title||n).replace('（点一下取消）','')}
 if(!lu.querySelector('.r240tip')&&ids.querySelector('[data-r240a]'))ids.insertAdjacentHTML('afterend','<p class="r240tip">点头像看图鉴</p>');
 const r178=lu.querySelector(':scope>.r178'),sup=pg.querySelector('.support-picker');let fold=pg.querySelector('.r36fold[data-fold="lineup"]');
 if(!fold&&r178){const m=window.MD_TEAM_LINEUPS[state.team],f=m.variants.full.members,n=Object.keys(r178Sw(state.team)).length;fold=document.createElement('details');fold.className='r36fold';fold.dataset.fold='lineup';fold.open=!!r36FoldOpen.lineup;
  fold.innerHTML='<summary><span>阵容：'+f.length+'人 · '+escapeHTML(m.ids[f[0][0]]?.nick||'')+' 1号位'+(n?' · 换了 '+n+' 人':'')+'</span><u>换人</u></summary>'}
 if(!fold||fold.dataset.r240f)return;fold.dataset.r240f='1';(lu.querySelector('.r240tip')||ids).after(fold);
 const sel=fold.querySelector('select');if(sel){(sel.closest('p')||sel).hidden=true;fold.append(r240Opts('整套阵容',sel))}
 const lead=pg.querySelector('#burnLead');if(lead){const l=lead.closest('label')||lead;l.hidden=true;fold.append(r240Opts('1号位',lead))}
 const fills=lu.querySelector('.wedge-fills');if(fills)fold.append(fills);if(r178)fold.append(r178);if(sup)fold.append(sup);
 const st=lu.querySelector('.fillStatus');if(st)st.textContent=st.textContent.replace(/下方待选 (\d) 人/,'还差 $1 人，点“换人”选')}
{const old=r108Team;r108Team=(...a)=>{const r=old(...a);r240Swap();return r}}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-r240]');if(!b)return;const [id,...v]=b.dataset.r240.split(':'),s=$(id);if(!s||s.value===v.join(':'))return;
 r178Keep(()=>{s.value=v.join(':');s.dispatchEvent(new Event('change',{bubbles:true}))});document.querySelector('[data-r240="'+CSS.escape(b.dataset.r240)+'"]')?.focus({preventScroll:true})});
// 头像：主力、补位、后备都一样，点了看图鉴（后备要取消，到“换人”里点）
document.addEventListener('click',e=>{const c=e.target.closest?.('.r20ids [data-r240a]');if(!c)return;e.stopPropagation();e.preventDefault();
 const w=c.dataset.r240a;reference('人格图鉴 · '+(c.querySelector('b')?.textContent||''),'identityAtlas',w);$('closeRef').focus({preventScroll:true})},true);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.r20ids [data-r240a]')){e.preventDefault();e.stopPropagation();e.target.click()}},true);
// “选后台”会打开后备名单：名单现在在“换人”里，一起打开
document.addEventListener('click',e=>{if(!e.target.closest?.('[data-r27-plus]'))return;r36FoldOpen.lineup=true;const f=document.querySelector('.r36fold[data-fold="lineup"]');if(f)f.open=true},true);

// 换人时页面不跳：重画后“我的攻略”那行同一刻放回去；点了哪个按钮，它就留在原来的位置（页面变短时底部先垫空白，往上滑就收掉）
{const old=renderSheet;renderSheet=(...a)=>{const r=old(...a);if(!state.floor)try{window.MD_CG_SYNC?.();r108Team()}catch(err){console.error(err)}return r}}
{const old=update;update=(...a)=>{const r=old(...a);if(!state.floor)try{window.MD_CG_SYNC?.();r108Team()}catch(err){console.error(err)}return r}}
const r240Pg=()=>document.querySelector('#r14Rail .r14page');
function r240Pad(p,n){const v=Math.max(0,Math.ceil(n));let s=p.querySelector(':scope>.r240pad');if(!v){s?.remove();return}if(!s){s=document.createElement('div');s.className='r240pad';s.setAttribute('aria-hidden','true');p.append(s)}s.style.height=v+'px'}
function r240Anchor(e){const el=e.target.closest?.('button,summary,select'),f=el?.closest('.r36fold[data-fold="lineup"]');if(!f||state.floor)return;
 const d=el.dataset,q=el.matches('.r36fold>summary')?'>summary':el.matches('.support-picker>summary')?' .support-picker>summary':el.id?' #'+CSS.escape(el.id):['r240','r178s','r36','r26Id'].filter(k=>d[k]).map(k=>' [data-'+k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+'="'+CSS.escape(d[k])+'"]')[0];
 const find=()=>{const F=document.querySelector('#r14Rail .r36fold[data-fold="lineup"]');return q&&document.querySelector('#r14Rail .r36fold[data-fold="lineup"]'+q)||F?.querySelector(':scope>summary')},t0=find();if(!t0)return;
 const top=x=>x.getBoundingClientRect().top,y=top(t0),y1=top(f.querySelector('summary')),isMe=x=>!x.matches('.r36fold>summary')||q==='>summary';
 const fix=()=>{const p=r240Pg(),x=find();if(!p||!x)return;const z=p.getBoundingClientRect().height/p.offsetHeight||1,dy=(top(x)-(isMe(x)||t0.matches('.r36fold>summary')?y:y1))/z;if(Math.abs(dy)<.5)return;
  const want=p.scrollTop+dy,room=p.scrollHeight-p.clientHeight;if(want>room)r240Pad(p,want-room+(p.querySelector(':scope>.r240pad')?.offsetHeight||0));p.scrollTop=want};
 const last=()=>{fix();let n=3;const go=()=>{fix();if(--n)requestAnimationFrame(go)};requestAnimationFrame(go)};
 window.addEventListener(e.type,last,{once:true})}
document.addEventListener('click',r240Anchor,true);document.addEventListener('change',r240Anchor,true);
document.addEventListener('scroll',e=>{const p=e.target,s=p.querySelector?.(':scope>.r240pad');if(s)r240Pad(p,p.scrollTop+p.clientHeight-(p.scrollHeight-s.offsetHeight))},true);

// ===== R242：高频小工具直达链接分享 + 本地存档一键备份/恢复（纯前端 localStorage） =====
{const SITE_ORIGIN='https://jinglaozh.cn/overlay.html';
 const flashBtn=(btn,okText='✓ 已复制')=>{if(!btn)return;const orig=btn.dataset.orig||btn.textContent;btn.dataset.orig=orig;btn.textContent=okText;clearTimeout(btn._t);btn._t=setTimeout(()=>{btn.textContent=orig},1600)};
 const shareUrl=(params)=>{const u=new URL(SITE_ORIGIN);for(const [k,v] of Object.entries(params))if(v)u.searchParams.set(k,String(v));return u.href};
 const refParams=r=>{if(!r||!r.item)return null;if(r.kind==='gift')return {gift:r.item};if(r.kind==='mdBoss')return {boss:r.item};if(r.kind==='searchPack')return {pack:r.item};if(r.kind==='identityAtlas')return {id:r.item};return null};
 const syncRefShare=()=>{const h=document.querySelector('#reference .sheetHead');if(!h)return;let b=$('r242refShare');
  if(!b){b=document.createElement('button');b.type='button';b.id='r242refShare';b.className='r242share';b.title='复制当前条目直达链接';b.textContent='🔗 复制链接';const cl=$('closeRef');cl?cl.before(b):h.append(b)}
  b.hidden=!refParams(currentRef)};
 const oldRefShare=renderReference;renderReference=(...a)=>{const r=oldRefShare(...a);syncRefShare();return r};
 document.addEventListener('click',e=>{
  const sb=e.target.closest?.('.r92share');
  if(sb){const p={};if(r92S.tab&&r92S.tab!=='all')p.tab=r92S.tab;if(r92S.q&&r92S.q.trim())p.q=r92S.q.trim().slice(0,40);r37Copy(shareUrl(p));flashBtn(sb);return}
  const rb=e.target.closest?.('#r242refShare');
  if(rb){const p=refParams(currentRef);if(p){r37Copy(shareUrl(p));flashBtn(rb)}return}
 });
 // 启动时支持 ?gift= / ?boss= / ?pack= / ?id= 直达对应详情页
 {const P=new URLSearchParams(location.search),g=P.get('gift'),b=P.get('boss'),pk=P.get('pack'),id=P.get('id');
  if(g||b||pk||id)window.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
   if(g)reference(g,'gift',g);
   else if(b)r93OpenBoss(b);
   else if(pk)reference(pk,'searchPack',pk);
   else if(id){r54Catalog??=r54SearchIndex();const nm=r54Catalog.identities.find(x=>x.wiki===id)?.name||id;reference(nm,window.MD_ATLAS_VIEW?.byWiki(id)?'identityAtlas':'searchIdentity',id)}
   try{const u=new URL(location.href);for(const k of ['gift','boss','pack','id'])u.searchParams.delete(k);history.replaceState(null,'',u.href)}catch{}
  },20))}
 // 本地存档备份 / 恢复（收集所有 md- / md_ 开头的 localStorage 键，包含已有人格、我的攻略、本局进度、偏好与未来成就进度）
 const BK_TAG='MD-BK1:';
 const collectBk=()=>{const data={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&/^md[-_]/.test(k))data[k]=localStorage.getItem(k)}return {_app:'md-overlay-backup',v:1,at:new Date().toISOString(),data}};
 const encodeBk=obj=>{const bytes=new TextEncoder().encode(JSON.stringify(obj));let bin='';for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);return BK_TAG+btoa(bin)};
 const decodeBk=raw=>{const s=String(raw||'').trim();if(!s)throw new Error('请先粘贴备份码或选择 .json 文件');
  let txt=s;if(s.startsWith(BK_TAG)){const bin=atob(s.slice(BK_TAG.length).trim());const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));txt=new TextDecoder().decode(bytes)}
  const obj=JSON.parse(txt);if(!obj||obj._app!=='md-overlay-backup'||!obj.data||typeof obj.data!=='object')throw new Error('格式不对，请确认是镜牢指挥条导出的备份');
  const clean={};for(const [k,v] of Object.entries(obj.data))if(/^md[-_]/.test(k)&&typeof v==='string')clean[k]=v;
  if(!Object.keys(clean).length)throw new Error('备份里没有可恢复的数据');
  return {at:obj.at||'',data:clean}};
 const summarizeBk=bk=>{let guides=0,owned=0;
  try{const g=JSON.parse(bk.data['md-custom-guides']||'null');if(Array.isArray(g?.list))guides=g.list.length}catch{}
  try{const st=JSON.parse(bk.data[KEY]||'null');if(Array.isArray(st?.r24Owned))owned=st.r24Owned.length}catch{}
  const dt=bk.at?bk.at.slice(0,10):'未知日期';
  return `✓ 备份有效（${dt}）：含我的攻略 ${guides} 份、已登记人格 ${owned} 位、共 ${Object.keys(bk.data).length} 项本地数据。`};
 let pendingBk=null;
 const mountBk=()=>{if(currentRef?.kind!=='r13detail'||currentRef.item!=='settings')return;const body=$('refBody');if(!body||body.querySelector('.r242bk'))return;
  const html=`<div class="panelCard r242bk"><div class="r242head"><b>💾 备份 / 恢复存档</b><small>换手机或清缓存前留底（已有人格、我的攻略、本局与设置）</small></div><div class="r242btns"><button type="button" data-r242="copy">复制备份码</button><button type="button" data-r242="dl">下载 .json 文件</button></div><p class="r242msg" hidden></p><details class="r242imp"><summary>从备份恢复存档 ›</summary><div class="r242impb"><label class="r242file">选择 .json 备份文件<input type="file" accept=".json,application/json,text/plain" data-r242-file="1"></label><textarea class="r242ta" rows="3" placeholder="或直接把 MD-BK1:... 备份码粘贴到这里"></textarea><div class="r242btns"><button type="button" data-r242="check">检查备份内容</button><button type="button" class="r242apply" data-r242="apply" hidden>确认恢复并刷新</button></div><p class="r242prev" hidden></p></div></details></div>`;
  const fb=body.querySelector('.r37fb');fb?fb.insertAdjacentHTML('afterend',html):body.insertAdjacentHTML('beforeend',html)};
 const oldRefBk=renderReference;renderReference=(...a)=>{const r=oldRefBk(...a);mountBk();return r};
 document.addEventListener('change',e=>{const inp=e.target.closest?.('[data-r242-file]');if(!inp||!inp.files?.[0])return;
  const card=inp.closest('.r242bk'),ta=card?.querySelector('.r242ta'),prev=card?.querySelector('.r242prev'),ap=card?.querySelector('.r242apply');
  const rd=new FileReader();rd.onload=()=>{if(ta)ta.value=String(rd.result||'');try{pendingBk=decodeBk(rd.result);if(prev){prev.hidden=false;prev.className='r242prev ok';prev.textContent=summarizeBk(pendingBk)}if(ap)ap.hidden=false}catch(err){pendingBk=null;if(prev){prev.hidden=false;prev.className='r242prev err';prev.textContent='✗ '+(err.message||'读取失败')}if(ap)ap.hidden=true}};rd.readAsText(inp.files[0],'utf-8')});
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-r242]');if(!b)return;const act=b.dataset.r242,card=b.closest('.r242bk'),msg=card?.querySelector('.r242msg'),prev=card?.querySelector('.r242prev'),ap=card?.querySelector('.r242apply');
  if(act==='copy'){const bk=collectBk(),code=encodeBk(bk);r37Copy(code);flashBtn(b,'✓ 已复制备份码');if(msg){msg.hidden=false;msg.textContent=`已复制备份码（共 ${Object.keys(bk.data).length} 项），可直接发微信/QQ 留底。`}}
  else if(act==='dl'){const bk=collectBk(),blob=new Blob([JSON.stringify(bk,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`镜牢指挥条存档-${new Date().toISOString().slice(0,10).replace(/-/g,'')}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);flashBtn(b,'✓ 已下载');if(msg){msg.hidden=false;msg.textContent=`已下载备份文件（共 ${Object.keys(bk.data).length} 项本地数据）。`}}
  else if(act==='check'){const raw=card?.querySelector('.r242ta')?.value||'';try{pendingBk=decodeBk(raw);if(prev){prev.hidden=false;prev.className='r242prev ok';prev.textContent=summarizeBk(pendingBk)}if(ap)ap.hidden=false}catch(err){pendingBk=null;if(prev){prev.hidden=false;prev.className='r242prev err';prev.textContent='✗ '+(err.message||'解析失败')}if(ap)ap.hidden=true}}
  else if(act==='apply'){if(!pendingBk)return;for(const [k,v] of Object.entries(pendingBk.data))localStorage.setItem(k,v);location.reload()}
 });
}

// ===== R247：已持有饰品滚动扫描与全 19 队联动（按需懒加载，网页端省首屏流量，桌面端支持实机抓窗） =====
{
 state.ownedLevels=state.ownedLevels||{};
 const isEn=()=>document.documentElement.lang==='en';
 const dispGift249=cn=>{if(!isEn())return cn;return window.MD_I18N_DATA?.gifts?.[cn]||window.MD_IMAGE_CATALOG?.gifts?.[cn]?.name||cn};
 const lazyLoaded=new Map();
 const loadMod=file=>{
  if(lazyLoaded.has(file))return lazyLoaded.get(file);
  const v=window.MD_LAZY_HASH?.[file]||'1.18';
  const p=new Promise((res,rej)=>{
   const s=document.createElement('script');s.src='./'+file+'?v='+v;
   s.onload=()=>res();s.onerror=()=>rej(new Error('load failed: '+file));
   document.head.appendChild(s);
  });
  lazyLoaded.set(file,p);return p;
 };
 window.MD_LOAD_MOD=loadMod;

 const decorateLevels=()=>{
  const levels=state.ownedLevels?.[state.team];if(!levels)return;
  for(const el of document.querySelectorAll('[data-owned-gift]')){
   const raw=el.dataset.ownedGift;if(!raw)continue;
   const c=canonical(raw),lv=levels[c];let badge=el.querySelector('.r247badge');
   if(lv==='+'||lv==='++'){
    if(!badge){badge=document.createElement('i');badge.className='r247badge'+(lv==='+'?' p1':'');const target=el.querySelector('.r22txt>b, span:not(.r107img)')||el;target.appendChild(badge)}
    badge.textContent=lv;badge.classList.toggle('p1',lv==='+');
   }else if(badge)badge.remove();
  }
 };

 const openHeld=()=>{if(!r60Snap)r60Take();reference(isEn()?'Owned Gift Scanner':'扫已有饰品','heldScan',{})};
 window.MD_OPEN_HELD_SCAN=openHeld;
 window.MD_HELD_BRIDGE={
  teamId:()=>state.team,
  teamName:()=>r129()?.name()||TEAM_SHORT[state.team]||state.team,
  floor:()=>state.floor||0,
  canonical,
  got,
  allGiftNames:()=>Object.values(R29_KB).map(x=>x.cn),
  giftThumb:n=>giftImage(n),
  teamGoals:()=>{
   let goals=[],fusions=[];
   try{goals=r17Goals()||[];}catch{}
   try{fusions=(r109Need()||[]).map(f=>({o:canonical(f.o),i:(f.i||[]).map(canonical),opt:!!r155Opt(f)}));}catch{}
   return {
    core:goals.filter(x=>x.g==='S').map(x=>x.n),
    recommended:goals.filter(x=>x.g==='A').map(x=>x.n),
    optional:goals.filter(x=>x.g==='B').map(x=>x.n),
    fusions
   };
  },
  ownedLevels:()=>state.ownedLevels[state.team]||{},
  // R292：本局记着哪些、去掉哪些（扫描后清掉以前认错留下的）
  ownedList:()=>{const cg=r129();return cg?Object.values(R29_KB).map(x=>x.cn).filter(n=>cg.isGot(n)):[...(state.ownedGifts[state.team]||[])]},
  dropOwned:names=>{
   const t=state.team,cg=r129(),del=new Set(names);
   if(cg){for(const n of del)if(cg.isGot(n))cg.toggleGot(n)}
   else state.ownedGifts[t]=(state.ownedGifts[t]||[]).filter(n=>!del.has(n)&&!del.has(canonical(n)));
   const lv=state.ownedLevels?.[t];if(lv)for(const n of del)delete lv[n];
   persist();update();decorateLevels();
  },
  syncOwned:(items,mode)=>{
   const list=Array.isArray(items)?items:[];
   const t=state.team;
   state.ownedLevels=state.ownedLevels||{};
   const nextLv=mode==='replace'?{}:{...(state.ownedLevels[t]||{})};
   const names=[];
   for(const it of list){
    if(!it||!it.name)continue;
    const c=canonical(it.name);
    names.push(c);
    if(it.level==='+'||it.level==='++'||it.level==='普通')nextLv[c]=it.level;
   }
   state.ownedLevels[t]=nextLv;
   const cg=r129();
   if(cg){
    if(mode==='replace'){const keep=new Set(names);for(const x of Object.values(R29_KB))if(!keep.has(x.cn)&&cg.isGot(x.cn))cg.toggleGot(x.cn)}
    for(const c of names)if(!cg.isGot(c))cg.toggleGot(c);
   }else{
    const base=mode==='replace'?[]:[...(state.ownedGifts[t]||[])];
    const merged=[...new Set([...base,...names])];
    state.ownedGifts[t]=merged;
   }
   persist();update();
   decorateLevels();
   r54Toast(isEn()?`Synced ${names.length} gifts to current run`:`已同步 ${names.length} 件饰品到当前队伍`);
  },
  jumpAfterSync:dest=>{
   currentRef=null;refStack=[];
   if(!state.floor)state.floor=1;
   update();
   const idx=dest==='packs'?0:dest==='shop'?2:3;
   r14Nav(idx,false);
  }
 };

 const oldRef247=renderReference;
 renderReference=(...a)=>{
  oldRef247(...a);
  if(currentRef?.kind==='heldScan'){
   $('refTitle').textContent=isEn()?'Owned Gift Scanner':'扫已有饰品';
   if(window.MD_HELD_SCAN)window.MD_HELD_SCAN.render($('refBody'));
   else{$('refBody').innerHTML=`<p class="minor" style="padding:16px 4px">${isEn()?'Loading scanner module…':'正在加载饰品扫描模块…'}</p>`;
    loadMod('held-scan.js').then(()=>{if(currentRef?.kind==='heldScan')renderReference()}).catch(()=>{$('refBody').innerHTML=`<p class="minor">${isEn()?'Failed to load scanner module.':'扫描模块加载失败，请刷新重试。'}</p>`});}
  }
  if(currentRef?.kind==='r13detail'&&currentRef.item==='settings'){
   const body=$('refBody');
   if(body&&!body.querySelector('.r247entry-bar')){
    const en=isEn();
    body.insertAdjacentHTML('afterbegin',`<div class="r247entry-bar"><div><b>${en?'Owned Gift Auto-Sync':'把已有饰品记进来'}</b><small>${en?'Scan Owned E.G.O Gifts to auto-sync route and shop':'滚一遍游戏「已持有」自动同步路线和商店'}</small></div><button type="button" class="r247entry" data-r247-open="1"><i class="r247dot"></i>${en?'Open Scanner':'打开扫描'}</button></div>`);
   }
  }
 };

 const injectHeldEntries=()=>{
  const en=isEn(),ownedCnt=(state.ownedGifts?.[state.team]||[]).length,lvCnt=Object.values(state.ownedLevels?.[state.team]||{}).filter(v=>v==='+'||v==='++').length;
  const sub=ownedCnt
   ?(en?`${ownedCnt} owned synced${lvCnt?` · ${lvCnt} upgraded (+/++)`:''}`:`本局已记录 ${ownedCnt} 件${lvCnt?`（含 ${lvCnt} 件 +/++）`:''} · 有新饰品就再扫一次`)
   :(en?'Scroll Owned Gifts in-game to auto-sync route and shop':'扫一遍，已经有的就不再叫你拿');
  const btn296=`<button type="button" class="r296held" data-r247-open="1" title="${escapeHTML(sub)}">${en?'Scan owned gifts':'扫已有饰品'}</button>`; /* R296：不再占一整条 */
  const pages=document.querySelectorAll('#r14Rail .r14page');
  for(const pg of state.floor&&pages.length>=4?[pages[2],pages[3]]:!state.floor&&pages.length>=5?[pages[4]]:[]){
   if(!pg||pg.querySelector('.r296held'))continue;
   const h=pg.querySelector('.r13shophead,.r16checkhead'),t=h?.querySelector(':scope>b');
   t?t.insertAdjacentHTML('afterend',btn296):pg.insertAdjacentHTML('afterbegin','<div class="r296bar">'+btn296+'</div>');
  }
  decorateLevels();
 };

 const oldSheet247=renderSheet;
 renderSheet=(...a)=>{const r=oldSheet247(...a);injectHeldEntries();return r};
 const oldUpd247=update;
 update=(...a)=>{const r=oldUpd247(...a);injectHeldEntries();return r};

 document.addEventListener('click',e=>{
  if(e.target.closest?.('[data-r247-open],[data-r247-tab]')){openHeld();return}
  if(e.target.closest?.('#closeRef,#backRef')&&currentRef?.kind==='heldScan')window.MD_HELD_SCAN?.stop();
 });
}

// ===== R248：自动跟随楼层（按需懒加载 + 进选包提前切卡包 & 自动顺手认卡包 + 进图确认 + 尊重手动切层） =====
{
 const isEn=()=>document.documentElement.lang==='en';
 const openFloor=()=>{if(!r60Snap)r60Take();if(currentRef?.kind!=='floorFollow')reference(isEn()?'Screen Recognition':'识屏','floorFollow',{})};
 window.MD_OPEN_FLOOR_FOLLOW=openFloor;
 let r248AutoJumping=false;
 // R257：记录是否从「缩成一条」临时展开；离开事件/商店/选包后自动再缩回一条（若玩家手动点过展开/设置则取消自动缩回）
 let r257WasStrip=false;

 // R264：扫已持有时不打断；开着“自动识别设置”时，玩家停手几秒后才换成结果
 let r273Item=null;{const old=renderReference;renderReference=(...a)=>{if(currentRef?.kind==='giftScan'&&currentRef.item?.shop)r273Item=currentRef.item;return old(...a)}}
 const r264Blocked=opts=>(currentRef?.kind==='heldScan'&&(!!window.MD_HELD_SCAN?.busy?.()||!opts?.idle))||(currentRef?.kind==='floorFollow'&&!opts?.idle);
 window.MD_FLOOR_BRIDGE={
  floor:()=>state.floor||0,
  toast:msg=>r54Toast(msg),
  navMark:()=>r301Mark(),
  activeRefKind:()=>currentRef?.kind||'',
  expandFromStrip:async ()=>{
   if(document.documentElement.classList.contains('mdStrip')){
    r257WasStrip=true;
    await window.MD_WINDOW?.setMode?.('compact');
   }
  },
  autoReturnToPacks:()=>{
   if(!currentRef)return false;
   const backToStrip=r257WasStrip;
   r257WasStrip=false;
   $('closeRef')?.click();
   r14Nav(0,false);
   if(backToStrip&&!document.documentElement.classList.contains('mdStrip')){
    setTimeout(()=>{if(!currentRef)window.MD_WINDOW?.setMode?.('strip');},80);
   }
   return true;
  },
  canAutoScanPack:()=>typeof window.MD_TRIGGER_SCREEN_SCAN==='function',
  triggerPackScan:opts=>{
   if(typeof window.MD_TRIGGER_SCREEN_SCAN!=='function')return false;
   if(r264Blocked(opts))return false;
   window.MD_TRIGGER_SCREEN_SCAN(opts);
   return true;
  },
  canAutoScanShop:()=>typeof window.MD_TRIGGER_GIFT_SCAN==='function',
  // R273：商店结果留着，暂时离开后原样放回来；货架整排换过只提示，不动内容
  shopItem:()=>r273Item,
  reopenShop:()=>{if(currentRef||!r273Item?.shop)return false;Promise.resolve(window.MD_FLOOR_BRIDGE.expandFromStrip()).then(()=>{if(currentRef)return;if(!r60Snap)r60Take();reference('认商店饰品','giftScan',r273Item)});return true},
  shopStale:on=>{if(!r273Item||(r273Item.stale||false)===on)return;r273Item.stale=on;if(currentRef?.kind!=='giftScan')return;r313Show(r273Item)},
  refreshShop:png=>window.MD_REFRESH_SHOP?.(png)??false,
  triggerShopScan:opts=>{
   if(typeof window.MD_TRIGGER_GIFT_SCAN!=='function')return false;
   // R254：允许在 giftScan 已打开时继续刷新重扫，点游戏内「刷新」即可实时更新推荐列表
   if(r264Blocked(opts))return false;
   window.MD_TRIGGER_GIFT_SCAN(opts);
   return true;
  },
  matchEventLines:(lines,w,h)=>{
   if(!window.MD_SCREEN_SCAN?.matchOcrLines)return null;
   return window.MD_SCREEN_SCAN.matchOcrLines(lines,{
    imgWidth:w||480,imgHeight:h||300,
    packNames:[],nameMigrations:{},searchPacks:[],packFloors:{},
    mdEvents:window.MD_EVENTS||[],mdEventsEn:window.MD_EVENTS_EN||[],
    packEvents:window.MD_PACK_EVENTS||{},includeEnglish:true,curPack:state.floor?activePack():''
   });
  },
  openMatchedEvent:async matched=>{
   if(!matched?.events?.length)return;
   // R253/R257：如果窗口正处于「缩成一条」，临时展开弹出事件推荐，离开事件后再自动缩回一条
   await window.MD_FLOOR_BRIDGE.expandFromStrip();
   if(!r60Snap)r60Take();
   reference(isEn()?'? Event Co-Pilot':'问号事件速查','eventCoPilot',matched);
  },
  trialContext:()=>{
   const ownedSet=new Set((state.ownedGifts?.[state.team]||[]).map(canonical));
   const tg=window.MD_HELD_BRIDGE?.teamGoals?.()||{};
   const pk=TEAM_PICKS?.[state.team]||{S:[],A:[],B:[]};
   const coreSet=new Set([...(pk.S||[]),...(tg.core||[])].map(canonical));
   const goalSet=new Set([...(pk.A||[]),...(tg.recommended||[])].map(canonical));
   const optSet=new Set([...(pk.B||[]),...(tg.optional||[])].map(canonical));
   const skipSet=new Set((r129()?.skip?.()||[]).map(canonical));
   const tierMap={};
   for(const [k,v] of Object.entries(window.R29_KB||{})){if(v?.tier)tierMap[canonical(v.cn||k)]=Number(v.tier)||0;}
   let isSolo=false;
   try{isSolo=!!r54Single?.()||!!SOLO?.()?.solo;}catch{}
   const fuseReadyFn=cn=>(typeof r250ShopFuse==='function'?r250ShopFuse(cn):'');
   const fl=Number(window.MD_FLOOR_FOLLOW?.current?.())||Number(state.floor)||0;
   return {floor:fl,isSolo,isEn:isEn(),ownedSet,coreSet,goalSet,optSet,skipSet,tierMap,fuseReadyFn};
  },
  // R277：最近看到的卡包下方奖励（按位置）；认出的几张都一致才用
  bonusFor:g=>{const list=[...(window.__r277?.values()||[])].reverse().filter(b=>g.every((n,i)=>!n||!b[i]||b[i]===n)&&g.filter((n,i)=>n&&b[i]===n).length>=2);return list.length?list[0]:null},
  evaluateAndOpenTrial:async payload=>{
   if(!window.MD_TRIAL_CALC)await window.MD_LOAD_MOD('trial-calc.js');
   if(!window.MD_TRIAL_CALC)return null;
   const catalog=window.MD_TRIAL_CALC.buildGiftCatalog(window.R29_KB||{},window.MD_I18N_DATA?.gifts||{});
   const ev=window.MD_TRIAL_CALC.parseOcrToEvaluation({...payload,giftCatalog:catalog},window.MD_FLOOR_BRIDGE.trialContext());
   if(!ev||ev.parsedCount<2)return ev;
   if(payload?.shouldOpen&&!payload.shouldOpen(ev))return ev;
   if(!payload?.manual)await window.MD_FLOOR_BRIDGE.expandFromStrip();
   if(!r60Snap)r60Take();
   reference(isEn()?'Boss Trials Co-Pilot':'关底苦难推荐','trialCoPilot',ev);
   return ev;
  },
  openEmptyEvent:msg=>{
   if(!r60Snap)r60Take();
   reference(isEn()?'? Event':'问号事件','eventCoPilot',{empty:true,error:msg||'',events:[]});
  },
  openEmptyTrial:msg=>{
   if(!r60Snap)r60Take();
   reference(isEn()?'Boss Trials Co-Pilot':'关底苦难推荐','trialCoPilot',{empty:true,error:msg||'',cards:[]});
  },
  applyFloor:(f,mode)=>{
   const n=Math.max(1,Math.min(15,Number(f)||1));
   r248AutoJumping=true;
   try{
    const keepRef=currentRef?.kind==='floorFollow';
    state.floor=n;state.expanded=true;
    if(keepRef){
     persist();
     const fl=$('floor');if(fl)fl.value=String(n);
     const r23fl=document.querySelector('#r23floor');if(r23fl)r23fl.value=String(n);
     document.title=(isEn()?`MD Overlay · F${n}`:`镜牢指挥条 · 第${n}层`);
     renderSheet();
    }else{
     jump(n);
     if(mode==='packs')r14Nav(0,false);
    }
   }finally{r248AutoJumping=false;}
  }
 };

 // 监听玩家手动切层（下拉、上下层按钮、快捷键），同步跟层起点，绝不强行改回
 {const oldJump=jump;jump=(...a)=>{const r=oldJump(...a);if(!r248AutoJumping){r301N++;window.MD_FLOOR_FOLLOW?.onManualFloor?.(state.floor)}return r}}

 const oldRef248=renderReference;
 renderReference=(...a)=>{
  oldRef248(...a);
  if(document.body)document.body.dataset.mdRefKind=currentRef?.kind||'';
  if(currentRef?.kind==='eventCoPilot'){
   // R268（用户定）：不替玩家选选项。只有作者点名要拿、已记进本队饰品清单的饰品才标“推荐”，其余一律一样
   const en=isEn(),evs=currentRef.item?.events||[];
   const ownedSet=new Set((state.ownedGifts?.[state.team]||[]).map(canonical));
   const tg=window.MD_HELD_BRIDGE?.teamGoals?.()||{};
   const t=r129()?null:SOLO(),good=g=>g==='S'||g==='A',pn=x=>String(x||'').replace(/\s+/g,'');
   const names=rows=>(rows||[]).filter(([,g])=>good(g)).map(([n])=>canonical(n));
   // 新写法的队伍只认本队自己的标记和分级。各队共用的默认表里，只有这 4 个包逐队对过作者原文（2026-12-31），其余默认标记不算
   const CHECKED=['地狱鸡','由子弹画下的句点','憎恶与绝望','深夜清扫复刻'];
   const EXTRA={jeongIshmael:['白瓷砚滴','菖蒲剑','粉碎的木制刑具'],noirHonglu:['白瓷砚滴'],wedgeOutis:['精心分类的药材']}; // 作者文字里说了推荐，但标记不在本队表里
   const goals=new Set(t?[...Object.values(t.packGiftsOf||{}).flatMap(names),...names(Object.entries(t.grades||{})),...CHECKED.flatMap(p=>names(t.packGifts(p))),...(EXTRA[state.team]||[])].map(canonical)
    :[...(tg.core||[]),...(tg.recommended||[])].map(canonical));
   // 三个老队伍的标记跟着路线走：这个包不在当前路线里时，也按作者对这个包的标记算
   const packWant=pk=>{const p=pn(pk);if(!p||t||r129())return [];return [...names(r17Targets(p)),...(p==='憎恶与绝望'&&!isPinky()?['可用之处已尽，郁积的憎恶']:[])]};
   const evalGift=(raw,want)=>{
    const cn=canonical(raw),owned=ownedSet.has(cn),rec=!owned&&(goals.has(cn)||want.includes(cn));
    return {cn,tag:owned?(en?'Owned':'已持有'):rec?(en?'Pick':'推荐'):'',cls:owned?'muted':rec?'pri':'',imgUrl:icon(cn)||kbImg(cn)||originIcon(cn)||''};
   };
   $('refTitle').textContent=en?'? Event':'问号事件';
   const rows=evs.map(ev=>{
    const want=packWant(ev.pack),scored=(ev.options||[]).map(o=>({o,gs:(o.gifts||[]).map(g=>evalGift(g,want))}));
    return `<div class="r102-ev r254ev"><b>${escapeHTML(ev.pack?`${ev.pack}${ev.title?' · '+ev.title:''}`:(ev.title||ev.source))}</b>${scored.map(({o,gs})=>{
     const giftChips=gs.length?`<div class="r254gchips">${gs.map(g=>`<button type="button" class="r254gchip ${g.cls}" data-ref-gift="${escapeHTML(g.cn)}">${g.imgUrl?`<img src="${escapeHTML(g.imgUrl)}" alt="">`:''}<b>${escapeHTML(g.cn)}</b>${g.tag?`<em>${escapeHTML(g.tag)}</em>`:''}</button>`).join('')}</div>`:'';
     return `<div class="r102-opt r254evopt"><div class="r254evrow"><b>「${escapeHTML(o.text)}」</b></div>${giftChips}<small>${escapeHTML(o.effect||(en?'No special effect':'无特殊效果'))}${o.deadly?(en?' · Death risk':' · 留意阵亡风险'):''}${o.combat?(en?' · Triggers battle':' · 触发战斗'):''}</small></div>`;
    }).join('')}</div>`;
   }).join('');
   $('refBody').innerHTML=`<div class="r102-head r256head"><div><b>${escapeHTML(r129()?.name()||TEAM_SHORT[state.team]||'')}</b> <small>${state.floor?(en?`F${state.floor}`:`第 ${state.floor} 层`):''}</small></div><span class="r102-hbtns"><button type="button" data-r272-event="1">${en?'Rescan':'重扫'}</button><button type="button" data-r248-open="1">${en?'Settings':'自动设置'}</button></span></div>${rows||`<p class="minor">${escapeHTML(currentRef.item?.error||(en?'No matching event options found.':'暂未匹配到事件选项。'))}</p>`}`;
   $('refBody')?.querySelectorAll('[data-ref-gift]').forEach(btn=>btn.addEventListener('click',()=>reference(btn.dataset.refGift,'gift',btn.dataset.refGift)));
  }
  if(currentRef?.kind==='trialCoPilot'){
   const en=isEn(),ev=currentRef.item||{};
   $('refTitle').textContent=en?'Boss Trials Co-Pilot':'关底苦难推荐';
   const dispGift=cn=>en?(window.MD_I18N_DATA?.gifts?.[cn]||cn):cn;
   const cardsHtml=(ev.cards||[]).map(c=>{
    const cn=c.gift?canonical(c.gift):'';
    const imgUrl=cn?(icon(cn)||kbImg(cn)||originIcon(cn)||''):'';
    const cls=c.overrideTier>=2?'must':c.recommended?'rec':c.avoid?'avoid':'';
    const tagTxt=c.giftTag||(c.owned?(en?'Owned':'已持有'):c.giftReason||'');
    const tagHi=!c.owned&&(c.overrideTier>=2||c.isCoreS||c.isGoalA||c.giftTier>=3);
    const giftChip=cn
     ?`<button type="button" class="r260gift${c.owned?' owned':''}" data-ref-gift="${escapeHTML(cn)}">${imgUrl?`<img src="${escapeHTML(imgUrl)}" alt="">`:''}<b>${escapeHTML(dispGift(cn))}</b>${tagTxt?`<em class="${tagHi?'hi':''}">${escapeHTML(tagTxt)}</em>`:''}</button>`
     :(c.giftRaw?`<span class="r260gift plain"><b>${escapeHTML(c.giftRaw)}</b>${tagTxt?`<em>${escapeHTML(tagTxt)}</em>`:''}</span>`:'');
    return `<div class="r260card ${cls}">
      <div class="r260top">
        <span class="r260slot">#${c.slot}</span>
        <b class="r260tname">${escapeHTML(c.trialName)}</b>
        <span class="r260eq${c.avoid?' avoid':''}">${c.parsed===false?'?':en?`Eq ${c.eqOff}`:`等效 ${c.eqOff}`}</span>
        ${c.badge?`<span class="r260badge ${c.badgeCls}">${escapeHTML(c.badge)}</span>`:''}
      </div>
      <div class="r260math">${escapeHTML(c.breakdown)}</div>
      ${c.tieNote?`<div class="r260tie">${escapeHTML(c.tieNote)}</div>`:''}
      ${giftChip}
    </div>`;
   }).join('');
   $('refBody').innerHTML=`<div class="r260wrap">
     <div class="r102-head r256head r260head">
       <div><b>${escapeHTML(ev.empty?(en?'No Boss Trials Detected':'未检测到关底苦难界面'):(ev.summary||(en?'Boss Trials':'关底苦难推荐')))}</b><small>${escapeHTML(ev.empty?(en?'Open the 3–4 Mounting Trials reward screen and tap Rescan':'打开关底 3～4 张苦难选择界面后点「重扫」'):(ev.subSummary||''))}</small></div>
       <span class="r102-hbtns"><button type="button" data-r261-trial="1">${en?'Rescan':'重扫'}</button><button type="button" data-r248-open="1">${en?'Auto':'自动设置'}</button></span>
     </div>
     ${ev.empty
       ? `<div class="r260empty"><p>${escapeHTML(ev.error||(en?'Open the Boss Clear Reward screen and click Rescan.':'当前画面不是关底苦难选择页，进入该界面后点击「重扫」，或直接开启「自动识别」自动弹出。'))}</p><div class="r260eacts"><button type="button" class="r260epri" data-r261-trial="1">${en?'Rescan Screen':'重扫当前画面'}</button></div></div>`
       : `<div class="r260list">${cardsHtml||`<p class="minor">${en?'No trial cards recognized.':'暂未识别到苦难卡片。'}</p>`}</div>`}
   </div>`;
   $('refBody')?.querySelectorAll('[data-ref-gift]').forEach(btn=>btn.addEventListener('click',()=>reference(btn.dataset.refGift,'gift',btn.dataset.refGift)));
  }
  const hub296=()=>['scanMenu','floorFollow'].includes(currentRef?.kind); /* R296：识屏菜单和自动识别设置合成一页 */
  if(hub296()){
   $('refTitle').textContent=isEn()?'Screen Recognition':'识屏';
   if(window.MD_FLOOR_FOLLOW)window.MD_FLOOR_FOLLOW.render($('refBody'));
   else{$('refBody').innerHTML=`<p class="minor" style="padding:16px 4px">${isEn()?'Loading Auto Floor Follow module…':'正在打开…'}</p>`;
    Promise.all([window.MD_LOAD_MOD('floor-sigs.js'),window.MD_LOAD_MOD('floor-follow.js')]).then(()=>{if(hub296())renderReference()}).catch(()=>{$('refBody').innerHTML=`<p class="minor">${isEn()?'Failed to load module.':'没打开，请关掉再试一次。'}</p>`});}
  }
  // R261：全识屏页统一顶部 5 栏导航（「自动识别」排在首位作主核心，右侧 4 项为单次/专题工具）
  const rk261=currentRef?.kind||'';
  if(['screenScan','giftScan','eventCoPilot','trialCoPilot','heldScan'].includes(rk261)&&!$('refBody')?.querySelector('.r115tabs')){
   const en=isEn(),autoOn=!!window.MD_FLOOR_FOLLOW?.isOn?.();
   const hasDesk=!!window.MD_WINDOW?.scanGifts;
   if(hasDesk){
    const mk=(v,s,tip)=>`<button type="button" data-r115-tab="${v}" aria-pressed="${rk261===v}"${tip?` title="${tip}"`:''}>${s}</button>`;
    $('refBody')?.insertAdjacentHTML('afterbegin',`<div class="r115tabs r261tabs"><button type="button" class="r261auto${autoOn?' live':''}" data-r248-tab="1" aria-pressed="${rk261==='floorFollow'}"><i class="r261tdot"></i>${en?'Auto':'自动识别'}</button><span class="r261sep" aria-hidden="true"></span>${mk('screenScan',en?'Packs':'认卡包','Ctrl+Alt+Q')}<button type="button" data-r272-event="1" aria-pressed="${rk261==='eventCoPilot'}">${en?'Event':'认事件'}</button>${mk('giftScan',en?'Shop':'认商店','Ctrl+Alt+E')}<button type="button" data-r261-trial="1" aria-pressed="${rk261==='trialCoPilot'}">${en?'Trials':'算苦难'}</button><button type="button" data-r247-tab="1" aria-pressed="${rk261==='heldScan'}">${en?'Owned':'扫已有'}</button></div>`);
   }
  }
  if(currentRef?.kind==='r13detail'&&currentRef.item==='settings'){
   const body=$('refBody');
   if(body&&!body.querySelector('.r248setCard')){
    const en=isEn(),on=!!window.MD_FLOOR_FOLLOW?.isOn?.();
    const card=`<div class="r247entry-bar r248setCard"><div><b>${en?'Auto Co-Pilot Settings':'自动识别'}</b><small>${en?'Toggle each auto feature independently (<0.05% idle CPU)':'换层、卡包、事件、商店、苦难，哪个要自动认'}</small></div><button type="button" class="r247entry" data-r248-open="1"><i class="r247dot" style="background:${on?'#34d399':'#94a3b8'};box-shadow:none"></i>${on?(en?'Running':'运行中'):(en?'Configure':'打开设置')}</button></div>`;
    const r247Bar=body.querySelector('.r247entry-bar');
    r247Bar?r247Bar.insertAdjacentHTML('afterend',card):body.insertAdjacentHTML('afterbegin',card);
   }
  }
 };

 // R253：不再向换包/蓝条里塞重复的「跟层中」按钮（顶部实时状态条已清晰展示，避免挤爆蓝条文字）
 const injectFloorBtn=()=>{
  document.querySelectorAll('.r248inlineBtn').forEach(b=>b.remove());
  window.MD_FLOOR_FOLLOW?.updateLiveBar?.();
 };

 const oldSheet248=renderSheet;renderSheet=(...a)=>{const r=oldSheet248(...a);injectFloorBtn();return r};
 const oldUpd248=update;update=(...a)=>{const r=oldUpd248(...a);if(document.body)document.body.dataset.mdRefKind=currentRef?.kind||'';injectFloorBtn();return r};

 window.MD_TRIGGER_EVENT_SCAN=async ()=>{
  const nav=r301Mark();
  try{
   if(!window.MD_FLOOR_FOLLOW)await Promise.all([window.MD_LOAD_MOD('floor-sigs.js'),window.MD_LOAD_MOD('floor-follow.js')]);
   if(!window.MD_SCREEN_SCAN)await window.MD_LOAD_MOD('screen-scan.js');
   return await window.MD_FLOOR_FOLLOW?.scanEventOnce?.(nav);
  }catch(err){window.MD_FLOOR_BRIDGE?.openEmptyEvent?.(r296Err(err));return null}
 };
 window.MD_TRIGGER_TRIAL_SCAN=async ()=>{
  const nav=r301Mark();
  try{
   if(!window.MD_FLOOR_FOLLOW)await Promise.all([window.MD_LOAD_MOD('floor-sigs.js'),window.MD_LOAD_MOD('floor-follow.js')]);
   if(!window.MD_TRIAL_CALC)await window.MD_LOAD_MOD('trial-calc.js');
   return await window.MD_FLOOR_FOLLOW?.scanTrialOnce?.(nav);
  }catch(err){
   window.MD_FLOOR_BRIDGE?.openEmptyTrial?.(r296Err(err));
   return null;
  }
 };

 document.addEventListener('click',e=>{
  if(e.target.closest?.('#r22unstrip,#settings,#r102ScanBtn'))r257WasStrip=false;
  if(e.target.closest?.('[data-r257-dot]')){r257WasStrip=false;if(document.documentElement.classList.contains('mdStrip'))window.MD_WINDOW?.setMode?.('compact');openFloor();return}
  if(e.target.closest?.('[data-r248-pause]')){setTimeout(()=>{if(['scanMenu','screenScan','giftScan','eventCoPilot','trialCoPilot'].includes(currentRef?.kind)){const B=$('refBody'),y=B.scrollTop;renderReference();B.scrollTop=y}},0);return}
  if(e.target.closest?.('[data-r248-open],[data-r248-tab]')){r257WasStrip=false;openFloor();return}
  if(e.target.closest?.('[data-r261-autostart]')){
   r257WasStrip=false;openFloor();
   Promise.all([window.MD_LOAD_MOD('floor-sigs.js'),window.MD_LOAD_MOD('floor-follow.js')]).then(()=>window.MD_FLOOR_FOLLOW?.start?.()).catch(()=>{});
   return;
  }
  const evBtn=e.target.closest?.('[data-r272-event]');
  if(evBtn&&!evBtn.classList.contains('busy')){
   r257WasStrip=false;
   const oldTxt=evBtn.innerHTML;evBtn.classList.add('busy');
   if(!evBtn.classList.contains('r261tile'))evBtn.textContent=isEn()?'Scanning…':'识别中…';
   window.MD_TRIGGER_EVENT_SCAN().finally(()=>{evBtn.classList.remove('busy');if(document.body.contains(evBtn))evBtn.innerHTML=oldTxt;});
   return;
  }
  const trBtn=e.target.closest?.('[data-r261-trial]');
  if(trBtn&&!trBtn.classList.contains('busy')){
   r257WasStrip=false;
   const oldTxt=trBtn.innerHTML;
   trBtn.classList.add('busy');
   if(trBtn.closest('.r115tabs')||trBtn.closest('.r102-hbtns'))trBtn.textContent=isEn()?'Scanning…':'测算中…';
   window.MD_TRIGGER_TRIAL_SCAN().finally(()=>{trBtn.classList.remove('busy');if(document.body.contains(trBtn))trBtn.innerHTML=oldTxt;});
   return;
  }
  if(e.target.closest?.('[data-r254-back]')){window.MD_FLOOR_BRIDGE?.autoReturnToPacks?.();return}
 });
}

// ===== R250：15 层通关战报长图一键生成（纯前端 Canvas，按需懒加载 run-card.js） =====
{
 const isEn=()=>document.documentElement.lang==='en';
 const dispGift=cn=>isEn()?(window.MD_I18N_DATA?.gifts?.[cn]||window.MD_IMAGE_CATALOG?.gifts?.[cn]?.name||cn):cn;
 const dispPack=p=>isEn()?(window.MD_I18N_DATA?.packs?.[p]||p):p;
 const openRunCard=()=>{if(!r60Snap)r60Take();reference(isEn()?'15F Clear Card':'15 层通关战报图','runCard',{})};
 window.MD_OPEN_RUN_CARD=openRunCard;

 window.MD_RUN_CARD_BRIDGE={
  toast:msg=>r54Toast(msg),
  collect:()=>{
   const t=state.team,en=isEn();
   const teamObj=window.MD_I18N_DATA?.teams?.[t];
   const teamName=en?(typeof teamObj==='string'?teamObj:(teamObj?.name||teamObj?.card||TEAM_SHORT[t]||t)):(r129()?.name()||TEAM_SHORT[t]||t);
   const owned=[...(state.ownedGifts?.[t]||[])];
   const lvMap=state.ownedLevels?.[t]||{};
   let goals=[];try{goals=(r17Goals()||[]).filter(x=>x.g==='S').map(x=>canonical(x.n))}catch{}
   const coreSet=new Set(goals);
   const coreHit=goals.filter(n=>owned.includes(n)).length;
   const p2Count=owned.filter(n=>lvMap[n]==='++').length;
   const ratio=goals.length?coreHit/goals.length:(owned.length>=20?0.85:owned.length/25);
   const grade=ratio>=0.85&&p2Count>=4?'S+':ratio>=0.65?'S':ratio>=0.4?'A':'CLEAR';
   let plan=[];try{plan=(r109Plan()||[]).slice(0,15).map(dispPack)}catch{}
   // 收集当前队伍前 6 名出战人格头像（兼容组队和单通队）
   const lineup=[];
   try{
    const idMap=window.MD_IDENTITY_IMG||{};
    const lu=window.MD_TEAM_LINEUPS?.[t];
    if(lu?.variants){
     const vk=r21VarKey?.()||'full';
     const mems=(lu.variants[vk]||Object.values(lu.variants)[0])?.members||[];
     for(const [idKey] of mems.slice(0,6)){
      const info=lu.ids?.[idKey];const wiki=info?.wiki||'';
      const img=wiki?(idMap[wiki]||''):'';
      lineup.push({name:en?(window.MD_I18N_DATA?.identities?.[info?.nick]||info?.nick||idKey):(info?.nick||idKey),img});
     }
    }else if(SOLO?.()?.wiki){
     const s=SOLO();
     lineup.push({name:en?(window.MD_I18N_DATA?.identities?.[s.nick]||s.nick||teamName):(s.nick||teamName),img:idMap[s.wiki]||''});
    }
   }catch{}
   // 精选展示 18 件：先核心 ++ -> 核心 -> 其他 ++ -> 其余
   const rankGift=n=>(coreSet.has(n)?100:0)+(lvMap[n]==='++'?40:lvMap[n]==='+'?15:0);
   const allGifts=[...owned].sort((a,b)=>rankGift(b)-rankGift(a)).map(n=>{
    const img=icon(n)||kbImg(n)||originIcon(n)||'';
    return {name:n,label:dispGift(n),level:lvMap[n]||'普通',core:coreSet.has(n),img,kw:r29Kw(r29G(n))};
   });
   const gifts=allGifts.slice(0,18);
   return {teamName,floor:state.floor||0,ownedCount:owned.length,p2Count,coreHit,coreTotal:goals.length,grade,plan,lineup,gifts,allGifts};
  }
 };

 const oldRef250=renderReference;
 renderReference=(...a)=>{
  oldRef250(...a);
  if(currentRef?.kind==='runCard'){
   $('refTitle').textContent=isEn()?'15F Clear Card':'15 层通关战报图';
   if(window.MD_RUN_CARD)window.MD_RUN_CARD.render($('refBody'));
   else{$('refBody').innerHTML=`<p class="minor" style="padding:16px 4px">${isEn()?'Loading report card generator…':'正在加载战报图生成器…'}</p>`;
    window.MD_LOAD_MOD('run-card.js').then(()=>{if(currentRef?.kind==='runCard')renderReference()}).catch(()=>{$('refBody').innerHTML=`<p class="minor">${isEn()?'Failed to load generator.':'战报生成器加载失败，请刷新重试。'}</p>`});}
  }
  if(currentRef?.kind==='r13detail'&&currentRef.item==='settings'){
   const body=$('refBody');
   if(body&&!body.querySelector('.r250setCard')){
    const en=isEn();
    const card=`<div class="r247entry-bar r250setCard" style="order:1"><div><b>${en?'15F Clear Report Card':'生成 15 层通关战报图'}</b><small>${en?'Export a shareable PNG card of your team, 15F route & ++ gifts':'一键生成带阵容、15 层路线与核心 ++ 饰品的战报长图'}</small></div><button type="button" class="r247entry" data-r250-card="1">${en?'Create PNG':'生成战报'}</button></div>`;
    const r248Card=body.querySelector('.r248setCard');
    r248Card?r248Card.insertAdjacentHTML('afterend',card):body.insertAdjacentHTML('afterbegin',card);
   }
  }
 };

 document.addEventListener('click',e=>{
  if(e.target.closest?.('[data-r250-card]')){openRunCard();return}
 });
}

// ===== R273（2026-12-31，用户选“甲”）：商店结果最上面列“本层限定，本队要拿”——只有这个卡包才有、本队要、还没拿到的，写等级和关键词；合成品不列 =====
function r273Text(it){const en=document.documentElement.lang==='en';if(it?.fresh)return en?'Updated':'已更新';if(it?.stale==='busy')return en?'Reading the new shelf…':'正在认新货架…';if(it?.stale)return en?'Shelf changed — tap Rescan':'货架换过了，点“重扫”';return ''}
// R316（用户 2027-01-01）：商店结果标题下直接放“刷新后自动重扫”的开关，和自动识别设置里的是同一个。自动识别没开 / 暂停着时显示关，点了一并打开
const r316On=()=>{const F=window.MD_FLOOR_FOLLOW;return !!(F?.isOn?.()&&!F.isPaused?.()&&F.prefs().shopRefresh)};
function r316Sync(){const b=document.querySelector('#refBody [data-r316]');if(!b)return;const on=r316On();b.classList.toggle('on',on);b.setAttribute('aria-checked',on)}
async function r316Click(){let F=window.MD_FLOOR_FOLLOW;if(r316On()){F.setPref('shopRefresh',false);r316Sync();return}
 if(!F){await Promise.all([window.MD_LOAD_MOD('floor-sigs.js'),window.MD_LOAD_MOD('floor-follow.js')]);F=window.MD_FLOOR_FOLLOW}
 F.setPref('shopRefresh',true);if(!F.isOn())await F.start();else if(F.isPaused())F.togglePause();r316Sync()}
function r273List(){const p=activePack();if(!p)return [];const S=new Set((TEAM_PICKS[state.team]?.S||[]).map(canonical)),core=n=>S.has(canonical(n))?1:0;return r29PackOnly(p).filter(n=>{if(!r158Only(n)||got(n)||(!r129()&&state.r12Prediction.includes(canonical(n))))return false;const w=r158Why(n);return !!w&&(!!r129()||w==='本队要拿'||w.startsWith('合成'))}).sort((a,b)=>core(b)-core(a))}
// ===== R312（用户 2027-01-01 选“甲”）：商店结果上加一行“建议刷什么 / 还缺几件”，点开才看清单；代替原来一直摊开的“本层限定”。
// 只收作者在视频里说过“定向刷 / 关键词刷新”的卡包；关键词就是那几件饰品自己的体系。没说过的不写。[队伍（* ＝ 锈町Rusty 全部队伍）, 卡包, 饰品…]
const R312_SAID=[
 ['*','地狱鸡','脏污的针与线'], // 各队字幕：在商店定向刷新流血饰品，尽量拿脏污的针与线
 ['poiseRuptureTeam drunkenSinclair','地狱鸡','干巴柴涩鸡胸肉'], // 没遇到炸鸡对决，定向刷破裂
 ['burnVideo middleTeam thumbRodion pinkyVideo','地狱鸡','火热多汁琵琶腿'], // 没遇到炸鸡对决，定向刷烧伤
 ['burnVideo wedgeVideo crimsonSinclair jeongIshmael noirHonglu noirYisang wildHeathcliff wedgeOutis crimsonRing noirCharge middleTeam despairRodion','20区的奇迹复刻','毛球帽','巨大的礼物袋'], // 另外两个呼吸小件可以在商店定向刷新
 ['burnVideo jeongIshmael','经验记忆','菖蒲剑','粉碎的木制刑具','无纹的刀镡'], // 三个斩击饰品也可以在商店定向刷
 ['gyPoise gyWedge','经验记忆','菖蒲剑','粉碎的木制刑具','无纹的刀镡','捕绳'], // 17 号 25:16、18 号 21:10 多试关键词刷新
 ['gyWedge','不思观望','镜中花','水中月'], // 18 号 19:06
 ['gyCharge','切磋琢春 复刻','龙纹游戏牌','红扇'], // 先用破裂关键词刷新两次
 ['gyCharge','WARP快车谋杀案','血液结晶'],['gyCharge','WARP快车谋杀案复刻','血液结晶'], // 20 号 12:14 免费关键词刷新用在流血
];
// R313：货架一换就在标题下走进度条，认完走满、写一下“已更新”。只走一次，不循环
let r313T=0,r313Ms=2500,r313At=0;
function r313Show(it){const e=document.querySelector('#refBody .r273st'),h=document.querySelector('#refBody .r265h');if(e)e.textContent=r273Text(it);r316Sync();if(!h)return;
 const b=it?.stale==='busy',was=h.classList.contains('r313busy');if(b&&!was){r313At=Date.now();h.style.setProperty('--r313',r313Ms+'ms')}h.classList.toggle('r313busy',b);h.classList.toggle('r313ok',!!it?.fresh)}
function r313Done(it){if(r313At){r313Ms=Math.max(800,Math.min(8000,Date.now()-r313At));r313At=0}it.stale=false;it.fresh=true;r313Show(it);clearTimeout(r313T);r313T=setTimeout(()=>{it.fresh=false;if(currentRef?.item===it)r313Show(it)},2500)}
// R314（用户 2027-01-01）：商店结果每一栏都能收起，记住玩家的选择。list 还缺几件、skill 换技能、cg 自制攻略的换技能、gift 选中那件的说明
const r314={list:false,skill:false,cg:true,gift:false};try{Object.assign(r314,JSON.parse(localStorage.getItem('md_shop_folds')||'{}'))}catch{}
function r314Set(k,v){r314[k]=v;try{localStorage.setItem('md_shop_folds',JSON.stringify(r314))}catch{}}
function r312Kw(L){if(r129())return [];const p=r29NoSp(activePack()||''),out=new Map();
 for(const [t,pk,...gs] of R312_SAID){if(r29NoSp(pk)!==p||!(t==='*'?r161Now()==='xd':t.split(' ').includes(state.team)))continue;
  for(const n of gs){const c=canonical(n);if(!L.some(x=>canonical(x)===c))continue;const k=r29G(c)?.keyword;if(k)out.set(k,[...(out.get(k)||[]),c])}}
 return [...out]}
window.MD_SHOP_CHECK.said=()=>R312_SAID.map(x=>[...x]);window.MD_SHOP_CHECK.line=()=>{const L=r273List();return {pack:activePack(),miss:L,kw:r312Kw(L)}};
function r273Html(){const L=r273List();if(!L.length)return '';const en=document.documentElement.lang==='en',K=r312Kw(L),E=escapeHTML,nm=n=>E(en?(window.MD_I18N_DATA?.gifts?.[n]||n):n);
 // 收着时先露前 3 件（建议刷的排前面），再多写“…”（用户 2027-01-01）
 const hot=new Set(K.flatMap(x=>x[1])),P=[...L].sort((a,b)=>hot.has(b)-hot.has(a)),pre=`<span class="p">${P.slice(0,3).map(n=>`<span>${r107Img(n,true,true)}${nm(n)}</span>`).join('')}${P.length>3?'<em>…</em>':''}</span>`;
 return `<details class="r273 r312${K.length?' kw':''}"${r314.list?' open':''}><summary>${K.length?`<span class="a">${en?'Refresh for':'建议刷'}</span>${K.map(([k])=>`<i class="k">${E(k)}</i>`).join('')}<span class="f">${en?'':'找 '}${K.flatMap(x=>x[1]).map(nm).join(en?', ':'、')}</span>`:`<span class="f">${E(activePack())}</span>`}${pre}<b>${en?`${L.length} missing`:`还缺 ${L.length} 件`}</b></summary>${L.map(n=>{const g=r29G(n),k=r29Kw(g);return `<button type="button" data-item="${E(n)}">${r107Img(n,true,true)}<b>${E(n)}</b><i>${E(g.tier)}${en?'':' 级'}</i><i class="k">${E(k)}</i></button>`}).join('')}</details>`}
// ===== R265（2026-12-31，用户选“甲”）：识别结果照游戏里的位置排，答案直接写在最上面；少占地方，放得下就自动展开 =====
{
 const isEn=()=>document.documentElement.lang==='en',T=(zh,en)=>isEn()?en:zh,E=escapeHTML,K=['screenScan','giftScan','eventCoPilot','trialCoPilot'];
 let trSel=-1,last=null,trOpen=false; /* R298（用户）：苦难只留上面几张卡，“怎么算的”点了才展开 */
 const touched=new Set(); /* touched：玩家自己开关过的折叠块，不再替他动 */
 const ready=()=>{const k=currentRef?.kind,it=currentRef?.item;
  if(k==='trialCoPilot')return !!it?.cards?.length&&!it.empty;
  if(k==='giftScan')return !!(it?.ok&&it.shop);
  if(k==='screenScan')return !!(it?.packs?.length);
  return k==='eventCoPilot'&&!!it?.events?.length};
 const plain=s=>String(s||'').replace(/本队核心 S/g,'本队核心').replace(/本队目标 A/g,'本队要用').replace(/未持有 · 随缘B/g,'没拿过').replace(/未持有 · /g,'没拿过 ').replace(/^未持有$/,'没拿过').replace('Core S (Unowned)','Core').replace('Goal A (Unowned)','Wanted').replace(/^Optional B$/,'New');
 const head=(ans,sub,btns='',menu='')=>`<div class="r265h"><div class="r265t"><b title="${E([].concat(ans).join(' '))}">${[].concat(ans).map(x=>`<span>${E(x)}</span>`).join(' ')}</b>${sub?`<small title="${E([].concat(sub).join(' '))}">${[].concat(sub).map(x=>`<span>${E(x)}</span>`).join(' ')}</small>`:''}</div>${btns}${window.MD_FLOOR_FOLLOW?.isOn?.()?`<button type="button" class="r292pz${window.MD_FLOOR_FOLLOW.isPaused?.()?' on':''}" data-r248-pause="1" title="${T('自动识别','Auto recognition')}">${window.MD_FLOOR_FOLLOW.isPaused?.()?T('继续','Resume'):T('暂停','Pause')}</button>`:''}<details class="r256more"><summary aria-label="${T('更多','More')}">⋯</summary><div class="r256mmenu">${menu}<button type="button" data-r248-open="1">${T('自动识别设置','Auto settings')}</button><button type="button" data-r265-menu="1">${T('认别的','Other scans')}</button></div></details><button type="button" class="r265x" data-r265-x="1" aria-label="${T('关闭','Close')}">×</button></div>`;
 const trial=ev=>{
  const g=cn=>isEn()?(window.MD_I18N_DATA?.gifts?.[cn]||cn):cn,cs=[...ev.cards].sort((a,b)=>a.slot-b.slot),pick=(ev.pickSlots||[]).filter(n=>cs.some(c=>c.slot===n&&c.recommended));
  const lv=c=>c.parsed===false?T('没看清','Unread'):T('难度 ','Eq ')+c.eqOff;
  const cell=c=>{const cn=c.gift?canonical(c.gift):'',img=cn?(icon(cn)||kbImg(cn)||originIcon(cn)||''):'',st=c.owned?T('已有','Owned'):plain(c.giftTag||c.giftReason);
   return `<button type="button" class="r265c${c.recommended?' on':''}${c.avoid?' avoid':''}" data-r265-tr="${c.slot}" aria-pressed="${trSel===c.slot}"><i>${c.slot}</i>${c.recommended?`<em>${T('选','Pick')}</em>`:c.avoid?`<em class="bad">${T('避开','Avoid')}</em>`:''}${img?`<img src="${E(img)}" alt="">`:'<span class="r265q">?</span>'}<b>${E(isEn()&&/[\u4e00-\u9fff]/.test(c.trialName||'')?String(c.breakdown||'').split(' = ')[0]:c.trialName||'?')}</b><strong>${E(lv(c))}</strong><small>${E(cn?g(cn):c.giftRaw||T('饰品没认出','Gift unread'))}</small>${st?`<small class="st">${E(st)}</small>`:''}</button>`};
  const why=c=>{const cn=c.gift?canonical(c.gift):'';return `<div class="r265w${trSel===c.slot?' sel':''}"><b>${c.slot}</b><span>${E(String(c.breakdown||'').replace(/等效/g,'难度'))}${c.tieNote?`<small>${E(c.tieNote.replace(/同等效攻等/g,'难度一样').replace(/攻等/g,'难度'))}</small>`:''}</span>${cn?`<button type="button" data-item="${E(cn)}">${T('饰品','Gift')}</button>`:''}</div>`};
  const one=cs.find(c=>c.slot===trSel);
  $('refBody').innerHTML=head(pick.length?T(`选第 ${pick.join('、')} 张`,`Pick ${pick.map(n=>'#'+n).join(' & ')}`):T('没看清，请重扫','Unreadable — rescan'),pick.length&&cs.some(c=>c.parsed===false)?T('有的没看清，自己看一眼','Some cards unread'):T('关底苦难','Boss trials'),`<button type="button" data-r261-trial="1">${T('重扫','Rescan')}</button>`)
   +`<div class="r265g n${cs.length}">${cs.map(cell).join('')}</div>${one?`<div class="r265ws">${why(one)}</div>`:`<details class="r265auto" data-k="trial"${trOpen?' open':''}><summary>${T('怎么算的（难度＝等效攻击等级）','How it adds up (Eq. Offense Lv)')}</summary><div class="r265ws">${cs.map(why).join('')}</div></details>`}`};
 const r314Gift=()=>{const d=$('refBody').querySelector('.r115d'),b=d?.querySelector('[data-r314]');if(!b)return;d.classList.toggle('r314shut',!r314.gift);b.textContent=r314.gift?'▴':'▾';b.setAttribute('aria-expanded',r314.gift);b.setAttribute('aria-label',r314.gift?T('收起','Fold'):T('展开','Unfold'))};
 const shop=()=>{const B=$('refBody'),recs=[...B.querySelectorAll('.r254srow')].map(r=>({i:r.querySelector('[data-r115-sel]').dataset.r115Sel,n:r.querySelector('.r254sinfo>b').textContent,t:r.querySelector('.r254stag').textContent}));
  B.querySelector('.r254shoprec')?.remove();B.querySelector('.r102-head')?.remove();
  for(const r of recs){const c=B.querySelector(`.r115c[data-r115-sel="${r.i}"]`);if(!c)continue;c.classList.add('r265on');c.querySelectorAll('.r158t').forEach(x=>x.remove());c.insertAdjacentHTML('beforeend',`<em>${T('买','Buy')}</em><small class="r265why">${E(plain(r.t))}</small>`)}
  B.insertAdjacentHTML('afterbegin',head(recs.length?[T('买','Buy'),...recs.slice(0,2).map((r,i)=>r.n+(i===0&&recs.length>1?T('、',','):'')),...(recs.length>2?[T(`等 ${recs.length} 件`,`+${recs.length-2}`)]:[])]:T('这排不用买','Nothing to buy'),r273Text(currentRef.item),`<button type="button" data-r115="scan">${T('重扫','Rescan')}</button>`,`<button type="button" data-r115="file">${T('选图测试','Test image')}</button>`));
  {const t=B.querySelector('.r265t');if(t){if(!t.querySelector('small'))t.insertAdjacentHTML('beforeend','<small><span></span></small>');if(window.MD_WINDOW?.heldJob)t.insertAdjacentHTML('beforeend',`<button type="button" role="switch" class="r316" data-r316="1" title="${T('刷新后自动重扫','Rescan after refresh')}">${T('<span>刷新后</span>自动重扫','Auto rescan')}<i></i></button>`);r316Sync()}}
  B.querySelector('.r265t small span')?.classList.add('r273st');const lim=r273Html();if(lim)B.querySelector('.r265h')?.insertAdjacentHTML('afterend',lim);
  const d=B.querySelector('.r115d'),sel=currentRef.item.items[+B.querySelector('.r115c[aria-pressed=true]')?.dataset.r115Sel];
  if(d&&sel?.name){d.querySelector('.r102-acts')?.insertAdjacentHTML('beforeend',`<button type="button" data-item="${E(sel.name)}">${T('详情','Details')}</button>`);d.querySelector('.r256drow>div')?.insertAdjacentHTML('beforeend',` ${r157Cost(sel.name)}`);d.insertAdjacentHTML('beforeend',r159Html(sel.name,{id:'r265',open:false}))}
  if(d){let a=d.querySelector('.r102-acts');if(a){a.insertAdjacentHTML('beforeend','<button type="button" data-r314="1"></button>');r314Gift()}}
  const f=B.querySelector('.r256fold');if(f){f.classList.add('r265auto');f.dataset.k='shop'}
  // R309：换技能的数字直接放在货架上方，不用点（以前收在最下面）
  const sk=r309Skills();if(sk)(B.querySelector('.r115g')||B.querySelector('.r265h'))?.insertAdjacentHTML(B.querySelector('.r115g')?'beforebegin':'afterend',sk)};
 const packs=()=>{const B=$('refBody');
  // 中间漏认一张时，后面的编号按游戏里的真实位置写
  if(currentRef.item.packs.every(p=>p.pos))currentRef.item.packs.forEach((p,i)=>{const e=B.querySelector(`.r253slot[data-r253-sel="${i}"] i,.r253rmain[data-r253-sel="${i}"] .r256slotno`);if(e)e.textContent='#'+p.pos;const d=B.querySelector(`.r253det [data-r102-fix="${i}"]`)?.closest('.r253det')?.querySelector('.r102-title b');if(d)d.textContent=d.textContent.replace(/^#\d+/,'#'+p.pos)});
  if(isEn())B.querySelectorAll('.r102-tag,.r253slot small,.r253row small,[data-r102-pick]').forEach(e=>{const m={'可用':'OK','备选':'Backup','替补':'Backup','推荐':'Pick','首选':'Top Pick','避坑':'Avoid','不常刷':'Rare','本队要的已齐':'All owned','没有本队要的':'Nothing for this team','注意避坑':'Caution','推荐路线':'On route','选这个包':'Pick this','选这个':'Pick','选':'Pick'}[e.textContent.trim()];if(m)e.textContent=m});
  const h=B.querySelector('.r102-head'),x=B.querySelector('.r253slot.best,.r253row.best'),best=x;
  const no=x?.querySelector('i,.r256slotno')?.textContent.replace('#','')||'',nm=x?.querySelector('b')?.textContent||'',plan=B.querySelector('.r258plan>span')?.textContent.replace(/^本层原计划：/,'').trim()||'';
  const it=currentRef.item,unsure=(it.missing||0)+it.packs.filter(p=>p.lowConf).length;
  const sub2=!!best&&!best.classList.contains('top');
  const ans=best?[sub2?T(`替补：第 ${no} 个`,`Backup: #${no}`):T(`选第 ${no} 个`,`Pick #${no}`),nm]:unsure?T(`有 ${unsure} 张没认准，自己看一眼`,`${unsure} unread — check yourself`):T('没有要去的卡包','None of the planned packs'),sub=h?.querySelector('small')?.textContent.replace(/ · \d+ms/,'');
  const fl=h?.querySelector('[data-r102-floor]')?.outerHTML||'',menu=[...(h?.querySelectorAll('.r256mmenu button')||[])].map(b=>b.outerHTML).join('');
  h?.remove();B.querySelector('.r258plan')?.remove();
  it.packs.forEach((p,i)=>{if(!p.lowConf)return;const c=B.querySelector(`.r253slot[data-r253-sel="${i}"],.r253row:has([data-r253-sel="${i}"])`),g=c?.querySelector('.r102-tag');if(g)g.textContent=T('没认准','Unsure');c?.classList.add('r265low')});
  const det=B.querySelector('.r253det'),go=det?.querySelector('[data-r102-pick]');if(go)det.querySelector('.r102-title')?.append(go);
  // R267：只有推荐的那张是金色、写“推荐”；作者原来排第一的写“原首选”，不再用绿色和它打架
  B.querySelectorAll('.r253slot,.r253row,.r253det').forEach(c=>{const g=c.querySelector('.r102-tag');if(!g||c.classList.contains('r265low'))return;
   const on=c===x||(c.classList.contains('r253det')&&x&&c.querySelector('.r102-title b')?.textContent.startsWith('#'+no+' '));
   if(on){c.classList.add(sub2?'r275sub':'r265rec');g.textContent=sub2?T('替补','Backup'):T('推荐','Pick')}
   else if(/^(首选|推荐|Top Pick|Pick)$/.test(g.textContent.trim()))g.textContent=g.textContent.includes('首选')||g.textContent.includes('Top')?T('原首选','Planned'):T('替补','Backup')});
  // R292（用户 2026-12-31）：只标“推荐”“替补”，其他卡包不写标签（没认准的要提醒，留着）
  B.querySelectorAll('.r253slot .r102-tag,.r253row .r102-tag,.r253det .r102-tag').forEach(g=>{if(!/^(推荐|替补|备选|没认准|Pick|Backup|Unsure)$/.test(g.textContent.trim()))g.remove()});
  B.querySelectorAll('.r102-note,.r253row small').forEach(n=>{if(n.textContent.includes('**'))n.textContent=n.textContent.replace(/\*\*/g,'')});
  B.insertAdjacentHTML('afterbegin',head(ans,sub,`${fl}<button type="button" data-r102-rescan="1">${T('重扫','Rescan')}</button>`,menu)+((!best||sub2)&&plan?`<p class="r265plan"><span>${T('本来要去','Planned')}</span> <b>${E(sub2?plan.split(/\s*·\s*替补/)[0]:plan)}</b></p>`:''))};
 const event=ev=>{const B=$('refBody'),e=ev.events[0];B.querySelector('.r102-head')?.remove(); // R268：只写事件名，不替玩家选
  B.insertAdjacentHTML('afterbegin',head(e.title||T('问号事件','? Event'),e.pack||'',window.MD_WINDOW?.ocrRoi?`<button type="button" data-r272-event="1">${T('重扫','Rescan')}</button>`:''));
  if(ev.events.length===1)B.querySelector('.r254ev>b')?.remove()};
 // 放得下就自动展开，放不下就收着；玩家自己点过的不动
 const fit=()=>{const B=$('refBody');if(!B||!document.documentElement.classList.contains('r265'))return;
  for(const d of B.querySelectorAll('details.r265auto')){if(d.dataset.k==='trial'||touched.has(d.dataset.k))continue;d.dataset.sys='1';d.open=true;if(B.scrollHeight>B.clientHeight+2)d.open=false}};
 // R274：结果放不下时窗口自己撑开；结果收起后变回去。R303（用户 2027-01-01）：刚好放下、最高半个屏幕，原来更高的缩矮
 let growT=0,grew=false,sized=null;
 const growOn=()=>{try{return JSON.parse(localStorage.getItem('md-r248-floor-follow')||'{}').autoGrow!==false}catch{return true}};
 const grow=()=>{clearTimeout(growT);growT=setTimeout(async()=>{const W=window.MD_WINDOW,B=$('refBody'),R=$('reference');if(!W?.autoSize)return;
  if(!currentRef||!R||R.hidden||!K.includes(currentRef.kind)){sized=null;if(grew){grew=false;await W.autoSize(null)}return}
  if(!ready()||!growOn()||document.documentElement.classList.contains('mdStrip'))return;
  const k=innerHeight?outerHeight/innerHeight:1,z={s:1,m:1.2,l:1.4}[document.documentElement.dataset.mdFont]||1;
  const tall=()=>{const e=[...B.children].filter(x=>x.offsetHeight).pop(),t=e?e.getBoundingClientRect().bottom-B.getBoundingClientRect().top+B.scrollTop+(parseFloat(getComputedStyle(B).paddingBottom)||0):B.scrollHeight;return innerHeight-B.clientHeight+(B.scrollHeight>B.clientHeight+1?B.scrollHeight:t)};
  // 先加宽再量高：宽了以后字换行变少，不会撑得过高
  const w=Math.round(430*z);if(outerWidth<w-3&&await W.autoSize({w,h:0})){grew=true;await new Promise(r=>setTimeout(r,120));if(!currentRef||!ready())return grow()}
  // 新结果才重新量（可以缩矮）；同一份结果里点来点去只会变高，不来回跳
  const it=currentRef.item,first=sized!==it;sized=it;
  if(first){const fs=[...B.querySelectorAll('details.r265auto')].filter(d=>d.dataset.k!=='trial'&&!touched.has(d.dataset.k)),shop=currentRef.kind==='giftScan';fs.forEach(d=>{d.open=!shop});if(!shop&&fs.length&&tall()*k>screen.availHeight/2)fs.forEach(d=>{d.open=false})}
  if(await W.autoSize({w:0,h:Math.ceil(tall()*k)+3,fit:first})){grew=true;setTimeout(fit,120)}
 },60)};
 if($('reference'))new MutationObserver(grow).observe($('reference'),{attributes:true,attributeFilter:['hidden']});
 const old=renderReference;renderReference=(...a)=>{const r=old(...a),on=ready();if(on||grew)grow();document.documentElement.classList.toggle('r265',on);if(!on)return r;
  const k=currentRef.kind,it=currentRef.item,fresh=it!==last,B=$('refBody');if(fresh){last=it;trSel=-1;trOpen=false;touched.clear()}
  B.querySelector(':scope>.r115tabs')?.remove();
  if(k==='trialCoPilot')trial(it);else if(k==='giftScan')shop();else if(k==='screenScan')packs();else event(it);
  fit();if(fresh){B.scrollTop=0;requestAnimationFrame(()=>{fit();const x=B.querySelector('.r265on,.r253slot.best,.r253row.best');if(x&&x.getBoundingClientRect().bottom>B.getBoundingClientRect().bottom){const k=currentRef?.kind==='giftScan'&&B.querySelector('.r309sk'),h=B.querySelector('.r265h');if(k)B.scrollTop+=k.getBoundingClientRect().top-B.getBoundingClientRect().top-(h?.offsetHeight||0)-4;else x.scrollIntoView({block:'nearest'})}})}
  return r};
 const oldU=update;update=(...a)=>{const r=oldU(...a);if(!K.includes(currentRef?.kind))document.documentElement.classList.remove('r265');return r};
 addEventListener('resize',()=>requestAnimationFrame(fit));
 $('refBody')?.addEventListener('click',e=>{if(e.target.closest('[data-r316]')){r316Click().catch(console.error);return}
  const m=e.target.closest('details.r312>summary');if(m){const v=!m.parentElement.open;r314Set('list',v);setTimeout(()=>{if(!v)sized=null;grow()},30);return}
  const sk=e.target.closest('.r309sk>summary'),gd=e.target.closest('[data-r314]');
  if(sk||gd){const k=gd?'gift':sk.parentElement.classList.contains('r309cg')?'cg':'skill',v=gd?!r314.gift:!sk.parentElement.open;r314Set(k,v);if(gd)r314Gift();setTimeout(()=>{if(!v)sized=null;grow()},30);return}
  const s=e.target.closest('details.r265auto>summary');if(s){touched.add(s.parentElement.dataset.k);if(s.parentElement.dataset.k==='trial'){trOpen=!s.parentElement.open;setTimeout(()=>{if(!trOpen)sized=null;grow()},30)}return}
  if(e.target.closest('.r309sk summary')){setTimeout(grow,30);return}
  if(e.target.closest('[data-r265-x]')){$('closeRef')?.click();return}
  if(e.target.closest('[data-r265-menu]')){window.MD_SCAN_MENU?.();return}
  const c=e.target.closest('[data-r265-tr]');if(c){const n=+c.dataset.r265Tr;trSel=trSel===n?-1:n;const y=$('refBody').scrollTop;renderReference();$('refBody').scrollTop=y}});
}

// ===== R299（用户 2026-12-31）：1.18 新功能引导，和新手引导一个样子，只讲新加的。R308（用户 2027-01-01）：新玩家第一次打开也弹这一套（不弹完整引导，不讲配色），⋯ → 其他 里两套都能重看 =====
if(window.MD_WINDOW?.ocrRoi){
 const home=()=>{if($('refBody')?.offsetParent)$('closeRef')?.click()},hub=()=>{if(currentRef?.kind!=='scanMenu'){home();window.MD_SCAN_MENU?.()}},set=t=>{r73Settings(true);setTimeout(()=>document.querySelector('[data-r148tab="'+t+'"]')?.click(),60)};
 const R299=[
  {sel:'#r73-none',title:'1.18 新功能',text:'这次新加了自动识别、扫已有饰品和战报图。攻略由 AI 根据视频整理，可能有错，请以原视频为准。',go:home},
  {sel:'#r102ScanBtn',title:'识屏',text:'自动识别和扫已有饰品，都从这个按钮进。',go:home},
  {sel:'.r296top',title:'自动识别',text:'点“开启自动识别”，游戏到了对应的页面，结果会自己弹出来。随时能暂停。每次打开软件都要自己开一次。',go:hub},
  {sel:'.r296rows .r296row:nth-child(2)',title:'能认什么',text:'换层、卡包、事件、商店、苦难。左边开关决定自动认哪几样；只想认现在这一页，点右边“认一次”。',go:hub},
  {sel:'#r73-none',title:'结果怎么看',text:'选包：标“推荐”“替补”。商店：标“买”。苦难：写选第几张，点“怎么算的”看算法。窗口会自己调到刚好放下，收起后变回来。',go:home},
  {sel:'.r296row.held',title:'扫已有饰品',text:'游戏里打开“E.G.O 饰品 → 已持有”，滚到最上面。这里点“去扫”，再点“开始识别”，慢慢滚到底，最后点“记进本局”。',go:hub},
  {sel:'.r255fold[data-fold="more"]>summary',title:'更多选项',text:'一般不用改。刷新商店后会自动重认，不想要可以在这里关掉。',go:hub},
  {sel:'.r250setCard',title:'战报图',text:'在 ⋯ → 其他。通关后点这里，把阵容、路线和全部饰品做成一张图。',go:()=>set('more')},
  {sel:'#settings',title:'再看一遍',text:'点「⋯」→“其他”，最下面有“看 1.18 新功能”。第一次用这个软件，也能在那里看完整的新手引导。',go:home}
 ];
 const start=()=>{state.r299Seen=state.r308Seen=true;persist();r73Start(R299)};
 window.MD_TOUR_NEW=start;
 const old=renderReference;renderReference=(...a)=>{const r=old(...a);if(currentRef?.item==='settings'){const b=$('refBody')?.querySelector('[data-r73-start]');if(b&&!b.parentElement.querySelector('[data-r299]'))b.insertAdjacentHTML('afterend','<button type="button" class="r148act" data-r299="1">看 1.18 新功能</button>')}return r};
 document.addEventListener('click',e=>{if(e.target.closest('[data-r299]')){e.preventDefault();r73Settings(false);setTimeout(start,150)}});
 // 自动弹出改到 R320：新玩家＝基础引导＋视频，老玩家＝视频
}

// ===== R309（用户 2027-01-01）：商店结果里直接写换技能的数字；按地图上的字改成实际进的卡包 =====
// 换技能：每人一行，只留“情况＋数字”。来源同玩法页（MD_SKILL_ROWS / lineup.skills）
const r309En=()=>document.documentElement.lang==='en';
function r309Skills(){
 const cg=r129();if(cg){const h=cg.skills?.()||'';return h?'<details class="r309sk r309cg"'+(r314.cg?' open':'')+'><summary><span>'+(r309En()?'Skill swaps':'换技能')+'</span></summary>'+h+'</details>':''}
 const L=window.MD_TEAM_LINEUPS?.[state.team];if(!L)return '';
 const en=r309En(),bare=x=>String(x||'').replace(/（.*?）/g,'').trim(),cut=x=>bare(x).toLowerCase();
 const yes=state.team!=='poiseRuptureTeam'&&SOLO()?.skillsBy&&r36Letter()==='yes',M=window.MD_SKILL_ROWS?.[state.team+(yes?':yes':'')]||null;
 const list=M?Object.entries(M).map(([n,v])=>[n,v[0]]):[],have=new Set(list.flatMap(([n])=>n.split(' / ').map(cut)));
 for(const [n,raw] of r281Rows(L)){
  if(n.split(' / ').every(x=>have.has(cut(x))))continue;
  const t=r281Clean(raw),rows=t.split(/[；;。]/).map(s=>s.trim()).filter(s=>/[0-6]{3}/.test(s)).map(s=>{const m=s.match(/^([^：:]{1,14})[：:](.+)$/);return m?[m[1],m[2]]:['',s]});
  if(rows.length)list.push([n,rows]);
 }
 if(!list.length)return '';
 const V=L.variants?.[r21VarKey()]||Object.values(L.variants||{})[0],mem=new Set((V?.members||[]).map(([k,,own])=>cut((own||L.ids?.[k])?.nick)));
 const isOn=([n])=>/全队|其他/.test(n)||n.split(' / ').some(x=>mem.has(cut(x)));
 let on=list.filter(isOn),off=list.filter(x=>!isOn(x));if(!on.length){on=list;off=[]}
 const ids=Object.values(L.ids||{}),IMG=window.MD_IDENTITY_IMG||{};
 const code=t=>String(t).split(/([0-6]{3})/).map((x,i)=>i%2?'<b>'+x+'</b>':x.trim()&&x.trim()!=='/'?escapeHTML(x.trim()):'').filter(Boolean).join(' ');
 const row=([n,rows])=>{const img=n.split(' / ').map(x=>ids.find(d=>cut(d.nick)===cut(x))).filter(Boolean).map(d=>IMG[d.wiki]).filter(Boolean).map(u=>'<img src="'+escapeHTML(u)+'" alt="">').join('');
  return '<div>'+img+'<strong>'+escapeHTML(bare(n))+'</strong>'+rows.map(([c,k])=>'<span>'+(c?'<small>'+escapeHTML(c)+'</small> ':'')+code(k)+'</span>').join('')+'</div>'};
 // 收起时只留排在最前面的三个人（按作者的先后），括号里的补充说明点开再看；“其他补位”不算人
 const note=([n,rows])=>{const [c,k]=rows[0],s=String(k).replace(/[（(][^（()）]*[）)]/g,''),m=s.match(/^(?:[\s\S]*?[0-6]{3}){1,3}/),p=m?m[0]:s,more=rows.length>1||/[0-6]{3}/.test(s.slice(p.length));return [n,[[/^(常规|一般|建议|一般建议)$/.test(c)?'':c,p.replace(/^\s*(建议|一般)\s*/,'')+(more?' …':'')]]]},who=on.filter(([n])=>!/全队|其他/.test(n)),top=(who.length?who:on).slice(0,3);
 return '<details class="r309sk"'+(r314.skill?' open':'')+'><summary><span>'+(en?'Skill swaps':'换技能')+'</span><div class="r309l r314p">'+top.map(note).map(row).join('')+'</div><small>'+(en?'S1 / S2 / S3 counts':'数字＝一、二、三技能各几个')+'</small></summary><div class="r309l">'+on.map(row).join('')+'</div>'+(off.length?'<details><summary>'+(en?'Not in lineup ':'没上场的人 ')+off.length+'</summary><div class="r309l">'+off.map(row).join('')+'</div></details>':'')+'</details>'}
// 地图左上角第二行是卡包名：认清了才改。原版和复刻分不清时看刚才认过的五张卡，再分不清就不动
let r309Packs=[];
{const old=renderReference;renderReference=(...a)=>{if(currentRef?.kind==='screenScan'&&currentRef.item?.packs?.length)r309Packs=currentRef.item.packs.map(p=>p.name);return old(...a)}}
function r309Match(f,lines){
 const PF=Object.fromEntries(Object.entries(window.MD_PACK_FLOORS||{}).map(([n,v])=>[MD_PACK_NAME(n),v])),EN=window.MD_I18N_DATA?.packs||{},N=s=>String(s||'').replace(/[^\u4e00-\u9fffA-Za-z0-9]/g,'').toLowerCase(),B=s=>N(s).replace(/复刻$/,'');
 const dist=(a,b)=>{const d=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=a[i-1]===b[j-1]?p:1+Math.min(p,d[j],d[j-1]);p=t}}return d[b.length]};
 const names=Object.keys(PF).filter(n=>f>=PF[n][0]&&f<=PF[n][1]);
 let best=99,hit=[],re=false;
 for(const l of lines||[]){
  const raw=N(l?.text),t=raw.replace(/(复刻|复.|刻)$/,'');if(t.length<2||/正在|探索|第\d+层|floor/.test(raw))continue;
  for(const n of names)for(const k of new Set([B(n),B(EN[n])])){if(!k)continue;const d=t===k?0:k.length>=4&&Math.abs(k.length-t.length)<=2?dist(t,k):99,ok=d===0||(d===1&&k.length>=4)||(d===2&&k.length>=8);if(!ok||d>best)continue;if(d<best){best=d;hit=[]}if(!hit.includes(n))hit.push(n);if(raw!==t)re=true}
 }
 {
  if(!hit.length)return '';
  if(hit.length>1&&re)hit=hit.filter(n=>/复刻$/.test(n));
  if(hit.length>1){const s=hit.filter(n=>r309Packs.includes(n));if(s.length===1)hit=s}
  if(hit.length>1){const s=hit.filter(n=>n===r309At(f));if(s.length===1)hit=s}
  if(hit.length===1)return hit[0];
 }
 return ''}
function r309At(f){const cg=r129();if(cg?.at)return cg.at(f);const k=state.floor;state.floor=f;try{return activePack()}finally{state.floor=k}}
window.MD_FLOOR_BRIDGE.packAt=f=>r309At(f);
window.MD_FLOOR_BRIDGE.placeTabs=()=>{try{r57PlaceTabs()}catch{}}; // R319：状态条出现或消失，页签马上跟着挪
window.MD_FLOOR_BRIDGE.mapPack=(f,lines)=>{
 const n=r309Match(f,lines);if(!n)return null;
 if(r309At(f)===n)return {name:n,changed:false};
 const keep=state.floor,stage=state.stage,ex=state.expanded,cg=r129();
 state.floor=f;
 if(cg){if(!cg.setRun(f,n)){state.floor=keep;return null}}else if(floorAllowed(n)===false){state.floor=keep;return null}else selectPack(n);
 state.floor=keep;state.stage=stage;state.expanded=ex;persist();update();
 r54Toast(r309En()?'Floor '+f+': '+n:'第 '+f+' 层按你进的包改成「'+n+'」');
 return {name:n,changed:true}};

/* 标题栏透明以后，滚到它下面的内容要裁掉，不然字会叠在一起 */
function r309Clip(){const B=$('refBody'),h=B?.querySelector('.r265h');if(!h)return;const y=h.getBoundingClientRect().bottom;for(const e of h.parentElement.children){if(e===h)continue;const o=y-e.getBoundingClientRect().top;e.style.clipPath=o>0?`inset(${Math.ceil(o)}px -20px -20px -20px)`:''}}
$('refBody')?.addEventListener('scroll',r309Clip,{passive:true});
if($('refBody'))new MutationObserver(()=>requestAnimationFrame(r309Clip)).observe($('refBody'),{childList:true});
window.addEventListener('resize',()=>requestAnimationFrame(r309Clip));
// ===== R310（用户 2027-01-01）：同一个包只用一种写法 =====
// 楼层表和识别用的是不带空格的名字（6号线-爱憎），路线用的带空格（6号线 - 爱憎）；对不上就会漏标“推荐”，还会当成两个包。这里统一成路线的写法
{const k=n=>String(n||'').replace(/\s+/g,'').toLowerCase(),m=new Map(),put=n=>{if(n&&typeof n==='string'&&!m.has(k(n)))m.set(k(n),n)};
 Object.keys(PACKAGE_INFO).forEach(put);
 for(const t of Object.values(window.MD_SOLO_TEAMS||{})){Object.keys(t.packs||{}).forEach(put);[...(t.first||[]),...(t.mid?.order||[]),...(t.late||[]),...(t.soft||[])].forEach(put)}
 window.MD_PACK_NAME=n=>m.get(k(n))||n;
 // 以前存错写法的选择一起改过来
 const fix=v=>typeof v==='string'?(m.get(k(v))||v):Array.isArray(v)?v.map(fix):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([a,b])=>[a,fix(b)])):v;
 for(const q of ['packChoice','r16Visited','r16Plans','r48Offer'])if(state[q]&&typeof state[q]==='object'){const z=fix(state[q]);if(JSON.stringify(z)!==JSON.stringify(state[q])){state[q]=z;persist()}}
 const old=selectPack;selectPack=n=>old(n&&window.MD_PACK_NAME(n))
 // 只改写法，不改顺序，也不增减卡包
 const cand=packCandidates;packCandidates=(...b)=>[...new Set(cand(...b).map(n=>n&&window.MD_PACK_NAME(n)))]}
// 作者说“人数不够就不去”的包，人数不够时也不当替补（自己选过的留着）
{const old=packCandidates;packCandidates=()=>{const a=old(),t=SOLO();if(!state.floor||a.length<2||!t?.routeRules)return a;const no=new Set(t.routeRules.filter(r=>r.skip&&r.cnt&&r36Hit(r,state.r12Prediction||[])).map(r=>r.skip));return no.size?a.filter((n,i)=>!i||!no.has(n)):a}}
// ===== R320（用户 2027-01-01 选“乙”）：新玩家＝6 步基础引导＋1.18 视频；老玩家更新后直接看 1.18 视频。视频点了才播、能跳着看，只弹一次；⋯ → 其他 里都能重看 =====
const R320_BASIC=['欢迎','选作者和队伍','阵容','开局 / 路线','换层','这一层走哪个卡包'],R320_CH=[['打开',0],['卡包',5],['商店',13],['事件',22],['苦难',25.5],['扫已有',29],['暂停识别',35]];
const r320On=()=>!!window.MD_WINDOW?.ocrRoi&&document.documentElement.lang!=='en'; // 视频里是中文，英文界面继续用文字引导
let r320New=false;
function r320Close(){const b=$('r320');if(!b)return;try{b.querySelector('video').pause()}catch{}b.remove()}
function r320Open(){
 if($('r320')||document.documentElement.classList.contains('mdStrip'))return;r73Settings(false);state.r320Seen=true;persist();
 const b=document.createElement('div');b.id='r320';b.setAttribute('role','dialog');b.setAttribute('aria-label','1.18 新功能视频');
 b.innerHTML='<div class="r320h"><b>1.18 新功能 · 40 秒</b><button type="button" data-r320="mute" aria-pressed="false">静音</button><button type="button" data-r320="close">跳过</button></div><div class="r320v"><video preload="metadata" playsinline poster="./assets/intro-1.18.jpg" src="./assets/intro-1.18.mp4"></video><button type="button" class="r320p" data-r320="play" aria-label="播放"></button><div class="r320e" hidden><button type="button" data-r320="again">再看一遍</button><button type="button" class="go" data-r320="go">去开启自动识别</button></div><p class="r320x" hidden>视频放不出来，可以在 ⋯ → 其他 里看文字说明。</p></div><div class="r320c">'+R320_CH.map(([n],i)=>'<button type="button" data-r320c="'+i+'">'+n+'</button>').join('')+'</div>';
 document.body.appendChild(b);
 const v=b.querySelector('video'),end=b.querySelector('.r320e'),big=b.querySelector('.r320p'),x=b.querySelector('[data-r320="close"]');v.volume=.7;
 const mark=()=>{const t=v.currentTime,i=v.currentTime||!v.paused?R320_CH.findLastIndex(c=>t>=c[1]-.05):-1;b.querySelectorAll('[data-r320c]').forEach((e,j)=>e.classList.toggle('on',j===i&&!v.ended))};
 const play=t=>{end.hidden=true;if(t!=null)v.currentTime=t;v.play().catch(()=>{})};
 v.addEventListener('timeupdate',mark);v.addEventListener('play',()=>{big.hidden=true;end.hidden=true;mark()});v.addEventListener('pause',()=>{big.hidden=v.ended});
 v.addEventListener('ended',()=>{big.hidden=true;end.hidden=false;x.textContent='关闭';mark()});v.addEventListener('error',()=>{big.hidden=true;b.querySelector('.r320x').hidden=false});
 b.addEventListener('click',e=>{e.stopPropagation();const c=e.target.closest('[data-r320c]');if(c)return play(R320_CH[+c.dataset.r320c][1]);
  const a=e.target.closest('[data-r320]')?.dataset.r320||(e.target===v?'play':'');
  if(a==='close')r320Close();else if(a==='play')v.paused?play():v.pause();else if(a==='again')play(0);
  else if(a==='mute'){v.muted=!v.muted;const m=e.target;m.setAttribute('aria-pressed',v.muted);m.textContent=v.muted?'开声音':'静音'}
  else if(a==='go'){r320Close();if(currentRef?.kind!=='scanMenu')window.MD_SCAN_MENU?.()}});
}
document.addEventListener('keydown',e=>{if($('r320')&&e.key==='Escape'){e.stopPropagation();r320Close()}},true);
new MutationObserver(()=>{if($('r320')&&document.documentElement.classList.contains('mdStrip'))r320Close()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
// 等没有别的弹窗、也没缩成一条时再弹
function r320Wait(ms){setTimeout(function go(){if(state.r320Seen||$('r320'))return;if(r73I>=0||$('r75')||$('r236first')||currentRef||document.documentElement.classList.contains('mdStrip'))return void setTimeout(go,3000);r320Open()},ms)}
window.MD_TOUR_FIRST=()=>{r320New=true;r73Start(R320_BASIC.map(t=>R73_TOUR.find(s=>s.title===t)).filter(Boolean))};
{const old=r73Close;r73Close=()=>{old();if(r320New){r320New=false;if(r320On())r320Wait(250)}}}
{const old=renderReference;renderReference=(...a)=>{const r=old(...a);if(currentRef?.item==='settings'&&r320On()){const b=$('refBody')?.querySelector('[data-r299]');if(b&&!b.parentElement.querySelector('[data-r320open]')){b.insertAdjacentHTML('beforebegin','<button type="button" class="r148act" data-r320open="1">看 1.18 新功能视频</button>');b.textContent='看 1.18 文字说明'}}return r}}
document.addEventListener('click',e=>{if(e.target.closest('[data-r320open]')){e.preventDefault();r73Settings(false);setTimeout(r320Open,150)}});
window.MD_TOUR_VIDEO=Object.freeze({open:r320Open,close:r320Close});
// 老玩家：更新后第一次打开弹一次；英文界面弹原来的文字说明
if(!/[?&](library|team|resume|cg|tour)=/.test(location.search)&&!(state.r132New&&!state.r27TourDone)){if(r320On())r320Wait(1200);else if(window.MD_TOUR_NEW&&!state.r308Seen)setTimeout(function go(){if(state.r308Seen)return;if(r73I>=0||$('r75')||$('r236first')||currentRef||document.documentElement.classList.contains('mdStrip'))return void setTimeout(go,3000);window.MD_TOUR_NEW()},1200)}

// ===== R322（用户 2027-01-01）：自动识别靠 Windows 的中文识字功能；没装时以前什么都不说，现在告诉玩家怎么装 =====
// 第一次用识屏时查一次；每次打开程序最多自己弹一次，关掉后识屏页顶上还留一行“怎么装”
let r322Res=null,r322Job=null,r322Shown=false;
const r322Bad=()=>!!r322Res&&!r322Res.zh,r322Line=()=>r322Res?.ok?'这台电脑缺中文识别，自动识别用不了':'Windows 的识字功能打不开，自动识别用不了';
function r322Close(){$('r322')?.remove()}
function r322Ask(fresh){if(!window.MD_WINDOW?.ocrCheck||document.documentElement.lang==='en')return Promise.resolve(null);if(r322Job&&!fresh)return r322Job;
 return r322Job=window.MD_WINDOW.ocrCheck(!!fresh).then(r=>{r322Res=r;r322Mark();return r}).catch(()=>{r322Job=null;return null})}
function r322Open(){if($('r322')||!r322Res)return;r322Shown=true;const no=r322Res.ok,b=document.createElement('div');b.id='r322';b.setAttribute('role','dialog');b.setAttribute('aria-label','怎么装中文识别');
 b.innerHTML='<div class="r322b"><h3>'+(no?'这台电脑缺中文识别':'Windows 的识字功能打不开')+'</h3>'+(no?'<p>自动识别要靠它认游戏里的字。在 Windows 里装一次就好：</p><ol><li>点“打开语言设置”，再点“添加语言”</li><li>选“中文（简体，中国）”安装，不用设成显示语言</li><li>等它下载完，回来点“装好了，再检查”</li></ol>':'<p>可能被安全软件拦住了，或者系统是精简版。允许镜牢指挥条运行后，点“再检查”。</p>')+'<p class="r322m" role="status"></p><div class="r322a">'+(no?'<button type="button" class="go" data-r322="set">打开语言设置</button>':'')+'<button type="button" data-r322="again">'+(no?'装好了，再检查':'再检查')+'</button><button type="button" data-r322="close">先不装</button></div><small>攻略、路线和搜索照常能用。</small></div>';
 if(!no)b.querySelector('[data-r322="close"]').textContent='关闭';document.body.appendChild(b);
 b.addEventListener('click',async e=>{e.stopPropagation();const t=e.target.closest('[data-r322]'),a=t?.dataset.r322,m=b.querySelector('.r322m');if(!a)return;
  if(a==='close')return r322Close();
  if(a==='set'){const ok=await window.MD_WINDOW.openLangSettings?.().catch(()=>false);m.textContent=ok?'已打开 Windows 语言设置。':'没打开。请自己进 Windows 设置 → 时间和语言 → 语言。';return}
  t.disabled=true;m.textContent='正在检查…';const was=r322Res.ok,r=await r322Ask(true);t.disabled=false;if(!b.isConnected)return;
  if(r?.zh){m.textContent='好了，可以自动识别了。';setTimeout(r322Close,1500)}
  else if(r&&r.ok!==was){r322Close();r322Open()}
  else m.textContent=was?'还没找到。等下载完再试，不行就重启电脑。':'还是打不开。'})}
function r322Check(){r322Ask().then(r=>{if(!r||r.zh||r322Shown)return;r322Shown=true;setTimeout(function go(){if(!r322Bad()||$('r322'))return;if(r73I>=0||$('r75')||$('r236first')||$('r320')||document.documentElement.classList.contains('mdStrip'))return void setTimeout(go,1000);r322Open()},300)})}
function r322Mark(){const b=$('refBody'),on=r322Bad()&&['scanMenu','floorFollow','screenScan','giftScan','eventCoPilot','trialCoPilot'].includes(currentRef?.kind),x=b?.querySelector('.r322n');
 if(!on)return void x?.remove();if(!x)b?.insertAdjacentHTML('afterbegin','<div class="r322n"><span>'+r322Line()+'</span><button type="button" data-r322open="1">怎么办</button></div>')}
if(window.MD_WINDOW?.ocrCheck){
 new MutationObserver(r322Mark).observe($('refBody'),{childList:true});
 {const old=r119Scan;r119Scan=(...a)=>{r322Check();return old(...a)}}
 document.addEventListener('click',e=>{if(e.target.closest('[data-r322open]')){e.preventDefault();r322Open()}});
 document.addEventListener('keydown',e=>{if($('r322')&&e.key==='Escape'){e.stopPropagation();r322Close()}},true);
 window.MD_OCR_CHECK=r322Check;
}

// R14 initialization.
update();
if('serviceWorker' in navigator && location.protocol==='https:')window.addEventListener('load',()=>navigator.serviceWorker.register('./overlay-sw.js').catch(()=>{}));
})();
