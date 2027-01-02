// R103：一键识屏文字匹配器（纯中文优先，支持卡包/问号事件/自动识层/视觉兜底）——浏览器与 Node 共用
(function(root){
 'use strict';
 const FULLWIDTH=/[\uFF01-\uFF5E]/g;
 const STRIP=/[\s·・:：\-—_「」『』【】()（）,.，。!！?？'"’‘“”`、~～/\\|<>《》@#$%^&*+=;；•●○▪▫※]+/g;
 const CN_SCAN_ALIASES={
  '快车谋杀案':'WARP快车谋杀案',
  '列车谋杀案':'WARP快车谋杀案',
  'WARP列车谋杀案':'WARP快车谋杀案',
  '快车谋杀案复刻':'WARP快车谋杀案复刻',
  '列车谋杀案复刻':'WARP快车谋杀案复刻',
  'WARP列车谋杀案复刻':'WARP快车谋杀案复刻',
  '定期体检':'LCB定期体检',
  '定期体检复刻':'LCB定期体检复刻',
  '新九人会':'N公司新九人会',
  '20区奇迹':'20区的奇迹',
  '区的奇迹':'20区的奇迹',
  '20区奇迹复刻':'20区的奇迹复刻',
  '区的奇迹复刻':'20区的奇迹复刻',
  '琥珀黄昏':'琥珀色的黄昏',
  '琥珀色黄昏':'琥珀色的黄昏',
  '3号线终点':'3号线-终点站',
  '2号线终点':'2号线-终点站',
  '1号线疯狂':'1号线:疯狂',
  '第3区段':'4号线-第3区段',
  '第4区段':'4号线-第4区段',
  '去海边激蟹':'去·海·边·激·蟹',
  '凤凰':'凤·皇',
  '凤王':'凤·皇',
  '仲春夜之梦':'仲春夜之梦2',
 };
 function norm(s){
  return String(s||'').replace(FULLWIDTH,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).toUpperCase().replace(STRIP,'');
 }
 function editDist(a,b){
  const m=a.length,n=b.length;
  if(!m)return n;if(!n)return m;
  const dp=new Array(n+1);
  for(let j=0;j<=n;j++)dp[j]=j;
  for(let i=1;i<=m;i++){
   let prev=dp[0];dp[0]=i;
   for(let j=1;j<=n;j++){
    const tmp=dp[j];
    dp[j]=a[i-1]===b[j-1]?prev:1+Math.min(prev,dp[j],dp[j-1]);
    prev=tmp;
   }
  }
  return dp[n];
 }
 function charJaccard(a,b){
  if(!a||!b)return 0;
  const sa=new Set(a),sb=new Set(b);
  let hit=0;
  for(const c of sa)if(sb.has(c))hit++;
  return (2*hit)/(sa.size+sb.size);
 }
 function bigramDice(a,b){
  if(!a||!b||a.length<2||b.length<2)return 0;
  const ba=new Map();
  for(let i=0;i<a.length-1;i++){const g=a.slice(i,i+2);ba.set(g,(ba.get(g)||0)+1);}
  let hit=0;
  for(let i=0;i<b.length-1;i++){
   const g=b.slice(i,i+2),c=ba.get(g)||0;
   if(c>0){hit++;ba.set(g,c-1);}
  }
  return (2*hit)/((a.length-1)+(b.length-1));
 }
 let bokUp=25; // 复刻标记可能在名字上方（封面右上的小黄标）
 function hasBokgakNear(lines,ref){
  return lines.some(l=>{
   const ln=l.norm;
   // 名字换行后第二行常只读出一个“刻”字
   if(ln.length<=4&&ln.includes('刻')&&!ln.includes('复刻')&&ref.idx!==l.idx&&Math.abs((l.x+l.w/2)-(ref.x+ref.w/2))<70&&l.y-ref.y>=8&&l.y-ref.y<=80)return true;
   if(!ln.includes('复刻')&&!ln.includes('BOKGAK'))return false;
   if(ref.idx===l.idx)return true;
   const dx=Math.abs((l.x+l.w/2)-(ref.x+ref.w/2));
   const dy=l.y-ref.y;
   return dx<190&&dy>=-bokUp&&dy<=160;
  });
 }
 function detectFloor(lines){
  for(const l of lines){
   const t=String(l.text||'');
   const ns=t.replace(/\s+/g,'');
   let m=t.match(/SELECT\s*FL[O0]{2}R\s*(1[0-5]|[1-9])\b/i)||t.match(/FL[O0]{2}R\s*(1[0-5]|[1-9])\s*(?:THEME|PACK)?/i)||t.match(/SELECT\s*(1[0-5]|[1-9])\s*THEME/i)||ns.match(/第(1[0-5]|[1-9])层/)||ns.match(/选择(1[0-5]|[1-9])层/)||ns.match(/(1[0-5]|[1-9])层(?:主|主题|卡包)/);
   if(m)return Number(m[1]);
   if(/SELECT\s*FL[O0]{2}R\s*[IL|!]\s*THEME/i.test(t)||/FL[O0]{2}R\s*[IL|!]\s*THEMEPACK/i.test(t)||/选择[IL|!]层/.test(ns)||/[IL|!]层主题/.test(ns))return 1;
  }
  return 0;
 }
 function matchPacks(lines,packNames,nameMigrations,searchPacks,imgWidth,imgHeight,includeEnglish){
  const packSet=new Set(packNames);
  const byNorm=new Map();
  const uniqueSubCounts=new Map();
  const scanLines=(imgHeight>=300)?lines.filter(l=>{
   const cy=l.y+(l.h||0)/2;
   return cy>=imgHeight*0.48&&cy<=imgHeight*0.84;
  }):lines;
  for(const name of packNames){
   const n=norm(name);
   if(n)byNorm.set(n,name);
   if(n&&n.length>=5&&!n.endsWith('复刻')&&!n.endsWith('BOKGAK')){
    const seenSub=new Set();
    for(let len=4;len<n.length;len++){
     for(let i=0;i<=n.length-len;i++){
      const sub=n.slice(i,i+len);
      if(!seenSub.has(sub)){seenSub.add(sub);uniqueSubCounts.set(sub,(uniqueSubCounts.get(sub)||0)+1);}
     }
    }
   }
  }
  // R301：长名字只读清中间三个字时（“孑倩感沉溺”），这三个字全部卡包里只有一个名字有，也算
  const tri=new Map();
  for(const name of packNames){const n=norm(name).replace(/复刻$/,''),g=new Set();for(let i=0;i<=n.length-3;i++)g.add(n.slice(i,i+3));for(const x of g){if(!tri.has(x))tri.set(x,new Set());tri.get(x).add(n);}}
  const candidates=[];
  const seenCand=new Set();
  function addCand(canon,match,isEn){
   const mn=norm(match);
   if(!mn||mn.length<2)return;
   const k=canon+'|'+mn;
   if(seenCand.has(k))return;
   seenCand.add(k);
   candidates.push({canon,match,mn,isEn:!!isEn});
  }
  for(const n of packNames)addCand(n,n,false);
  for(const [alias,canon] of Object.entries(nameMigrations||{})){
   if(alias&&canon&&packSet.has(canon))addCand(canon,alias,false);
  }
  for(const [alias,canon] of Object.entries(CN_SCAN_ALIASES)){
   if(alias&&canon&&packSet.has(canon))addCand(canon,alias,false);
  }
  const enNormSet=new Set();
  if(includeEnglish){
   for(const row of (searchPacks||[])){
    if(!Array.isArray(row)||row.length<2)continue;
    const cn=row[0],en=row[1];
    const canon=packSet.has(cn)?cn:byNorm.get(norm(cn));
    if(!canon||!en)continue;
    addCand(canon,en,true);
    enNormSet.add(norm(en));
   }
  }
  const hits=[];
  for(const cand of candidates){
   const name=cand.canon,pNorm=cand.mn;
   const isBok=cand.isEn?pNorm.endsWith('BOKGAK'):pNorm.endsWith('复刻');
   const baseNorm=isBok?pNorm.slice(0,cand.isEn?-6:-2):pNorm;
   const hasBokSibling=!isBok&&(cand.isEn?(enNormSet.has(pNorm+'BOKGAK')||byNorm.has(norm(name)+'复刻')):(byNorm.has(pNorm+'复刻')||byNorm.has(pNorm+'BOKGAK')||byNorm.has(norm(name)+'复刻')));
   const isLineNo=!cand.isEn&&/^[1-6]号线$/.test(pNorm);
   const triadKey=!cand.isEn?pNorm.match(/^当([斩贯碎])之物$/):null;
   const pDigits=pNorm.replace(/[^0-9]/g,'');
   let best=null;
   for(const l of scanLines){
    const ln=l.norm;
    if(!ln||ln.length<2)continue;
    if(!cand.isEn){
     if(pNorm==='去海边'&&/[激蟹]/.test(ln))continue;
     if(isLineNo&&/终点|疯狂/.test(ln))continue;
     if(triadKey&&(!ln.includes(triadKey[1])||(!ln.includes('当')&&!ln.includes('之物'))))continue;
    }
    const lDigits=ln.replace(/[^0-9]/g,'');
    let score=0;
    let hitX=l.x+Math.round((l.w||0)/2);
    if(ln===pNorm){
     score=1.0;
    }else if(cand.isEn){
     if(pNorm.length>=5&&ln.includes(pNorm)&&ln.length<=pNorm.length+14){
      score=0.92-(ln.length-pNorm.length)*0.01;
     }else if(pNorm.length>=6&&ln.length>=6&&pNorm.includes(ln)&&(ln.length/pNorm.length)>=0.60){
      score=0.86*(ln.length/pNorm.length);
     }else if(pNorm.length>=6&&Math.abs(ln.length-pNorm.length)<=4){
      const d=editDist(ln,pNorm),maxD=Math.max(2,Math.floor(pNorm.length*0.28));
      const dice=bigramDice(ln,pNorm);
      if(d<=maxD||dice>=0.65){
       score=Math.max(d<=maxD?0.86-(d/pNorm.length)*0.5:0,dice*0.9);
      }
     }else if(pNorm.length>=4&&pNorm.length<=5&&Math.abs(ln.length-pNorm.length)<=1){
      if(editDist(ln,pNorm)<=1)score=0.78;
     }
    }else{
     if(pNorm.length===2){
      const pos2=ln.indexOf(pNorm);
      if(pos2>=0&&ln.length<=5){
       score=0.86;
       if(ln.length>2&&l.w>0)hitX=l.x+Math.round(l.w*((pos2+1)/ln.length));
      }
     }else if(isLineNo){
      const posL=ln.indexOf(pNorm);
      if(posL>=0&&(posL===0||!/[0-9]/.test(ln[posL-1]))){
       score=ln.length<=pNorm.length+10?0.93-(ln.length-pNorm.length)*0.015:0.85;
       if(ln.length>pNorm.length+2&&l.w>0)hitX=l.x+Math.round(l.w*((posL+pNorm.length/2)/ln.length));
      }
     }else{
      const pos=pNorm.length>=3?ln.indexOf(pNorm):-1;
      if(pos>=0&&(!pDigits||lDigits.includes(pDigits))){
       score=ln.length<=pNorm.length+12?0.92-(ln.length-pNorm.length)*0.015:0.85;
       if(ln.length>pNorm.length+4&&l.w>0){
        hitX=l.x+Math.round(l.w*((pos+pNorm.length/2)/ln.length));
       }
      }else if(!isBok&&pNorm.length>=5){
       let bestSub='';
       for(let len=pNorm.length-1;len>=4;len--){
        if((len/pNorm.length)<0.62)break;
        for(let i=0;i<=pNorm.length-len;i++){
         const sub=pNorm.slice(i,i+len);
         if(uniqueSubCounts.get(sub)===1&&ln.includes(sub)&&(!pDigits||sub.replace(/[^0-9]/g,'')===pDigits)){bestSub=sub;break;}
        }
        if(bestSub)break;
       }
       if(bestSub){
        score=bestSub.length>=5?0.86:0.82;
        const spos=ln.indexOf(bestSub);
        if(ln.length>bestSub.length+4&&l.w>0){
         hitX=l.x+Math.round(l.w*((spos+bestSub.length/2)/ln.length));
        }
       }else if(Math.abs(ln.length-pNorm.length)<=2&&(!pDigits||lDigits===pDigits)){
        const d=editDist(ln,pNorm);
        if(d<=1||(d<=2&&charJaccard(ln,pNorm)>=0.60))score=0.82-d*0.11;
        else if(ln.length>=4)for(let i=0;i<=pNorm.length-3;i++){const g=pNorm.slice(i,i+3);if(/^[\u4e00-\u9fff]{3}$/.test(g)&&tri.get(g)?.size===1&&ln.includes(g)){score=0.6;break;}}
       }
      }else if(pNorm.length===4&&Math.abs(ln.length-4)<=1&&(!pDigits||lDigits===pDigits)){
       if(editDist(ln,pNorm)<=1)score=0.78;
      }else if(pNorm.length===3&&Math.abs(ln.length-3)<=1&&(!pDigits||lDigits===pDigits)){
       if(editDist(ln,pNorm)<=1&&charJaccard(ln,pNorm)>=0.55)score=0.76;
      }
     }
    }
    if(isBok&&score===0&&baseNorm.length>=3){
     if((ln===baseNorm||(ln.includes(baseNorm)&&ln.length<=baseNorm.length+12))&&hasBokgakNear(lines,l)){
      score=0.95;
     }
    }
    if(score>0&&(!best||score>best.score)){
     best={name,score,line:l,hitX,isEn:cand.isEn,enMatch:cand.isEn?cand.match:''};
    }
   }
   if(best){
    if(hasBokSibling&&hasBokgakNear(lines,{idx:best.line.idx,x:best.hitX,y:best.line.y,w:best.line.w,h:best.line.h}))continue;
    hits.push(best);
   }
  }
  hits.sort((a,b)=>(b.score-a.score)||(b.name.length-a.name.length)||(a.hitX-b.hitX));
  const slotTol=(imgWidth>=400)?Math.max(70,Math.min(180,Math.round(imgWidth*0.078))):85;
  const yTol=(imgHeight>=300)?Math.round(imgHeight*0.25):180;
  const picked=[],usedPos=[];
  for(const h of hits){
   const prev=picked.find(p=>p.name===h.name);
   if(prev){
    if(h.score>prev.score){prev.score=Math.round(h.score*100)/100;prev.matchedText=h.line.text;if(h.enMatch)prev.matchedEn=h.enMatch;}
    continue;
   }
   const clash=usedPos.find(u=>Math.abs(u.x-h.hitX)<slotTol&&Math.abs(u.y-h.line.y)<yTol);
   if(clash){
    if(h.score>clash.score||(Math.abs(h.score-clash.score)<=0.02&&h.name.length>clash.item.name.length)){
     clash.item.name=h.name;clash.item.score=Math.round(h.score*100)/100;clash.item.matchedText=h.line.text;clash.item.matchedEn=h.enMatch;clash.score=h.score;
    }
    continue;
   }
   const entry={name:h.name,score:Math.round(h.score*100)/100,x:h.hitX,y:h.line.y,matchedText:h.line.text,matchedEn:h.enMatch||''};
   picked.push(entry);
   usedPos.push({x:h.hitX,y:h.line.y,score:h.score,item:entry});
  }
  picked.sort((a,b)=>a.x-b.x);
  return picked;
 }
 function matchEvents(lines,mdEvents,mdEventsEn,packEvents,includeEnglish,curPack){
  const merged=[];
  for(let i=0;i<lines.length;i++){
   merged.push(lines[i].norm);
   const dy=i+1<lines.length?(lines[i+1].y-lines[i].y):0;
   if(i+1<lines.length&&Math.abs(lines[i+1].x-lines[i].x)<140&&dy>=-10&&dy<75){
    merged.push(lines[i].norm+lines[i+1].norm);
   }
  }
  let optOwners=null;
  const onlyOne=o=>{if(!optOwners){optOwners=new Map();for(const ev of mdEvents||[])for(const t of new Set((ev.o||[]).map(x=>norm(bare(x[0])))))optOwners.set(t,(optOwners.get(t)||0)+1)}return optOwners.get(o)===1};
  // R279：选项下面的小字（“色欲优势判定 …获得1件流血E.G.O饰品”）也在画面上，用来分清选项相同的事件
  const all=lines.map(l=>l.norm).join(''),SIN=/暴怒|色欲|怠惰|暴食|忧郁|傲慢|嫉妒/g,GAIN=/经费|体力/g;
  const seen={sin:new Set(all.match(SIN)||[]),gain:new Set(all.match(GAIN)||[])};
  const wrongOf=opts=>{ // 资料里写了、画面上却没有的条件个数
   const t=opts.map(o=>(o.sins||[]).join('')+String(o.effect||'').replace(/「[^」]*」/g,'')).join('');let n=0;
   if(seen.sin.size)for(const x of new Set(t.match(SIN)||[]))if(!seen.sin.has(x))n++;
   if(seen.gain.size)for(const x of new Set(t.match(GAIN)||[]))if(!seen.gain.has(x))n++;
   return n;
  };
  const descSeen=t=>{const a=norm(String(t||'').split(/ → |「/)[0]);if(a.length<8)return false;let h=0;for(let i=0;i<a.length-1;i++)if(all.includes(a.slice(i,i+2)))h++;return h/(a.length-1)>=0.6};
  const bare=t=>String(t||'').replace(/^(.{4,}?)\s*(?:持有(?:E\.G\.O|不少于)[\s\S]*可选择|（要有[\s\S]*）)\s*$/,'$1');
  function scoreOptions(optTexts,isEn,descs){
   let total=0,matched=0,longMatched=0;
   const own=isEn?new Set():new Set(optTexts.map(t=>norm(bare(t))).filter(t=>merged.includes(t))); // 已经一字不差对上的行，不再拿去凑相似的选项
   const matchedIdx=new Set(),shorts=[];
   for(let oi=0;oi<optTexts.length;oi++){
    const o=norm(isEn?optTexts[oi]:bare(optTexts[oi]));
    if(!isEn&&optTexts.findIndex(t=>norm(bare(t))===o)<oi)continue; // 同一句话写了两遍只算一次
    const minLen=isEn?5:4;
    if(o.length<minLen){if(!isEn&&o.length>=2)shorts.push([oi,o]);continue}
    const isShortEn=isEn&&o.length<8;
    let best=0;
    for(const seg of merged){
     if(!seg||seg.length<minLen)continue;
     if(isShortEn){
      if(seg===o||(seg.includes(o)&&seg.length<=o.length+4)){best=1.0;break;}
      if(Math.abs(seg.length-o.length)<=1&&editDist(seg,o)<=1){best=Math.max(best,0.78);}
      continue;
     }
     if(!isEn&&seg===o){best=1.02;break;} // 整行一样比“包含”强：“继续转动轮盘”不算“转动轮盘”
     if(seg.includes(o)){best=Math.max(best,1.0);if(isEn)break;continue;}
     if(own.has(seg))continue;
     if(o.length>=(isEn?12:6)&&o.includes(seg)&&seg.length>=Math.floor(o.length*0.65)){best=Math.max(best,0.86);continue;}
     if(!isEn&&o.length>=4&&o.length<=5&&Math.abs(seg.length-o.length)<=1){
      const d=editDist(seg,o);
      if(d<=1)best=Math.max(best,0.82);
     }
     if(o.length>=(isEn?12:6)&&Math.abs(seg.length-o.length)<=(isEn?8:6)){
      const sim=isEn?bigramDice(seg,o):charJaccard(seg,o);
      if(sim>=(isEn?0.62:0.58))best=Math.max(best,sim*0.92);
     }
    }
    if(best>=0.53){
     total+=best;
     matched++;
     if(!isShortEn)longMatched++;
     matchedIdx.add(oi);
    }
   }
   // R278：“经过。”这种两三个字的选项：别的选项对上了，并且整行就是这几个字，也算对上
   // 两个选项都很短的（“靠近床。”“远离床。”）：要两行都对上，其中至少一行一字不差
   {const hit=shorts.map(([oi,o])=>[oi,merged.includes(o)?1:o.length===3&&merged.some(g=>g.length===3&&editDist(g,o)===1)?2:0]).filter(x=>x[1]),sure=hit.some(x=>x[1]===1);
    if(sure&&(matched||hit.length>=2))for(const [oi,k] of hit){total+=k===1?0.8:0.5;matched++;matchedIdx.add(oi)}}
   // 其余选项都太短、没读到时：唯一那条长选项一字不差、又只有这个事件有，就够了
   if(!isEn&&matched===1&&shorts.length===optTexts.length-1){const oi=[...matchedIdx][0],o=norm(bare(optTexts[oi]));if(total>=1&&onlyOne(o)&&(o.length>=5||(total>=1.02&&descSeen(descs&&descs[oi]))))total=1.36}
   if(isEn&&matched===1&&longMatched===0)return {score:0,matched:0,matchedIdx:new Set()};
   if(matched>=2)total+=0.85;
   return {score:total,matched,matchedIdx};
  }
  const results=[];
  for(let idx=0;idx<(mdEvents||[]).length;idx++){
   const ev=mdEvents[idx],opts=(ev&&ev.o)||[];
   const sZh=scoreOptions(opts.map(x=>x[0]),false,opts.map(x=>x[1]));
   const enOpts=includeEnglish&&Array.isArray(mdEventsEn?.[idx])?mdEventsEn[idx]:[];
   const sEn=enOpts.length?scoreOptions(enOpts,true):{score:0,matched:0,matchedIdx:new Set()};
   const useEn=sEn.score>sZh.score;
   const s=useEn?sEn:sZh;
   if(s.matched>=1&&(s.matched>=2||s.score>=0.98)){
    results.push({
     source:useEn?'通用问号事件（英文匹配）':'通用问号事件',
     pack:'',
     title:'',
     score:Math.round(s.score*100)/100,
     matchedCount:s.matched,
     hasGifts:opts.some(x=>Array.isArray(x[2])&&x[2].length>0),
     options:opts.map(([text,effect,gifts],oi)=>({text,effect,gifts:Array.isArray(gifts)?gifts:[],matched:s.matchedIdx.has(oi)}))
    });
   }
  }
  for(const [pack,arr] of Object.entries(packEvents||{})){
   for(const ev of (arr||[])){
    const opts=(ev&&ev.opts)||[];
    const optList=opts.map(o=>o.zh||'').filter(Boolean);
    const sOpts=scoreOptions(optList,false);
    const sTitle=ev.title?scoreOptions([ev.title],false):{score:0,matched:0,matchedIdx:new Set()};
    if(sOpts.matched>=1&&(sOpts.matched>=2||sOpts.score>=0.98||(sOpts.score>=0.85&&sTitle.matched>=1))){
     const totalScore=sOpts.score+(sTitle.matched>=1?0.35:0);
     results.push({
      source:'卡包专属事件',
      pack,
      title:ev.title||'',
      score:Math.round(totalScore*100)/100,
      matchedCount:sOpts.matched,
      hasGifts:opts.some(o=>Array.isArray(o.gifts)&&o.gifts.length>0),
      options:opts.map((o,oi)=>({text:o.zh||('选项 '+o.n),effect:o.what||'',sins:o.sins||[],gifts:o.gifts||[],deadly:!!o.deadly,combat:!!o.combat,matched:sOpts.matchedIdx.has(oi)}))
     });
    }
   }
  }
  // 低清中文选项：要求两行、两个不同选项、两组互不重叠且只属于同一事件的连续汉字。
  if(!results.some(r=>r.matchedCount>=2||r.score>=1.35)&&lines.filter(l=>/[一-龥]{3}/.test(l.norm)).length>=2){
   const owner=new Map(), hits=new Map();
   function triples(t){
    const out=new Set();
    for(const m of norm(t).matchAll(/(?=([一-龥]{3}))/g))out.add(m[1]);
    return out;
   }
   for(const ev of mdEvents)for(const opt of ev.o||[])for(const g of triples(opt[0])){
    if(!owner.has(g))owner.set(g,ev);
    else if(owner.get(g)!==ev)owner.set(g,null);
   }
   for(const list of Object.values(packEvents||{}))if(Array.isArray(list))for(const ev of list)
    for(const o of ev.opts||[])for(const g of triples(o.zh||'')){
     const base=owner.get(g);
     // 同一事件的卡包专属副本不构成歧义，只有整组选项完全一致才去重。
     if(base&&(base.o.length!==ev.opts.length||base.o.some((a,i)=>norm(a[0])!==norm(ev.opts[i].zh||''))))owner.delete(g);
    }
   for(const line of lines)for(const g of triples(line.text)){
    const ev=owner.get(g);
    if(!ev)continue;
    if(!hits.has(ev))hits.set(ev,[]);
    const opts=ev.o.map((o,i)=>({i,t:norm(o[0])})).filter(o=>o.t.includes(g));
    opts.sort((a,b)=>a.t.length-b.t.length);
    if(opts.length)hits.get(ev).push({line,g,i:opts[0].i});
   }
   const matches=[];
   for(const [ev,rows] of hits){
    const pair=rows.some(a=>rows.some(b=>a.i!==b.i&&a.line.idx!==b.line.idx&&
     Math.abs(a.line.y-b.line.y)>=12&&![...a.g].some(c=>b.g.includes(c))));
    if(pair)matches.push(ev);
   }
   if(matches.length===1){
    const ev=matches[0];
    results.push({source:'通用问号事件',pack:'',title:'',score:1.36,matchedCount:2,
     options:ev.o.map(([text,effect],i)=>({text,effect,matched:hits.get(ev).some(h=>h.i===i),
      deadly:/阵亡|死亡|即死/.test(effect||''),combat:/战斗|进入/.test(effect||'')}))});
   }
  }
  // 优先展示信息更全的「卡包专属事件」与带具体饰品名的事件，去掉重复的「通用问号事件」
  const optSetOf=r=>new Set((r.options||[]).map(o=>norm(String(o.text||'').split(/持有E\.G\.O|要有/)[0])).filter(x=>x.length>=2));
  const sameEv=(a,b)=>{
   const sa=optSetOf(a),sb=optSetOf(b);
   let hit=0;
   for(const x of sa)if([...sb].some(y=>x===y||(x.length>=4&&y.length>=4&&(x.includes(y)||y.includes(x)))))hit++;
   return hit>=2||(Math.min(sa.size,sb.size)===1&&hit===1);
  };
  for(const r of results){r.wrong=wrongOf(r.options||[]);r.extra=(r.options||[]).filter(o=>!o.matched).length}
  const here=r=>curPack&&r.pack&&r.pack.replace(/\s*复刻$/,'').replace(/\s+/g,'')===curPack?1:0; // 同样的选项几个卡包都有时，先看现在这个卡包
  results.sort((a,b)=>(b.score-a.score)||(a.extra-b.extra)||(a.wrong-b.wrong)||(here(b)-here(a))||((b.pack?1:0)-(a.pack?1:0))||((b.hasGifts?1:0)-(a.hasGifts?1:0))||(b.matchedCount-a.matchedCount));
  // 卡包资料把前后几步写在一起时，只留画面上这一步的选项
  function onlyStep(r,old){
   const a=old.options||[],b=r.options||[];
   if(b.length<=a.length||!a.every(o=>o.matched))return r;
   if(new Set(b.map(o=>norm(o.text))).size<b.length)return {...r,options:a,hasGifts:old.hasGifts}; // 两条分支写在一起，分不清是哪条，用官方这一步的说明
   const eq=(x,y)=>{x=norm(bare(x.text));y=norm(bare(y.text));return x===y};
   for(let i=0;i+a.length<=b.length;i++)if(a.every((o,k)=>eq(o,b[i+k])))return {...r,options:b.slice(i,i+a.length)};
   const pick=a.map(o=>b.find(x=>eq(o,x)));
   return pick.every(Boolean)?{...r,options:pick}:r;
  }
  const deduped=[];
  for(const r of results){
   const dupIdx=deduped.findIndex(x=>sameEv(x,r));
   if(dupIdx>=0){
    const old=deduped[dupIdx];
    const step=onlyStep(r,old),rBetter=wrongOf(step.options)<=old.wrong&&((r.pack&&!old.pack)||(r.hasGifts&&!old.hasGifts&&!old.pack&&r.score>=old.score-0.005));
    if(rBetter)deduped[dupIdx]={...step,score:Math.max(r.score,old.score)};
    continue;
   }
   deduped.push(r);
  }
  return deduped.slice(0,3);
 }
 function matchOcrLines(rawLines,data){
  const d=data||{};
  const packNames=d.packNames||Object.keys((root&&root.MD_PACK_FLOORS)||{});
  const mdEvents=d.mdEvents||(root&&root.MD_EVENTS)||[];
  const mdEventsEn=d.mdEventsEn||(root&&root.MD_EVENTS_EN)||[];
  const packEvents=d.packEvents||(root&&root.MD_PACK_EVENTS)||{};
  const nameMigrations=d.nameMigrations||(root&&root.MD_NAME_MIGRATIONS)||{};
  const searchPacks=d.searchPacks||(root&&root.MD_SEARCH_CATALOG&&root.MD_SEARCH_CATALOG.packs)||[];
  const lines=(Array.isArray(rawLines)?rawLines:[]).map((l,idx)=>({
   idx,
   text:String(l&&l.text||'').trim(),
   norm:norm(l&&l.text||'').replace(/[2Z乙][0OQD〇口日]区/g,'20区'),
   x:Number(l&&l.x)||0,
   y:Number(l&&l.y)||0,
   w:Number(l&&l.w)||0,
   h:Number(l&&l.h)||0,
  })).filter(l=>l.norm.length>0);
  const includeEnglish=!!d.includeEnglish;
  const imgWidth=Number(d.imgWidth)||0;
  const imgHeight=Number(d.imgHeight)||0;
  bokUp=Math.max(25,Math.round(imgHeight*0.12));
  const packFloors=d.packFloors||(root&&root.MD_PACK_FLOORS)||{};
  const floorHint=Number(d.floorHint)||0; /* R266：自动识别已经从标题认出第几层，文字识别读花了也照用 */
  const detectedFloor=detectFloor(lines)||(floorHint>=1&&floorHint<=15?floorHint:0);
  const events=matchEvents(lines,mdEvents,mdEventsEn,packEvents,includeEnglish,String(d.curPack||'').replace(/\s*复刻$/,'').replace(/\s+/g,''));
  let packs=matchPacks(lines,packNames,nameMigrations,searchPacks,imgWidth,imgHeight,includeEnglish);
  if(detectedFloor>=1&&detectedFloor<=15){
   packs=packs.filter(p=>{
    const rg=packFloors[p.name];
    if(!Array.isArray(rg)||rg.length!==2)return true;
    if(detectedFloor>=rg[0]&&detectedFloor<=rg[1])return true;
    return p.score>=0.96;
   });
  }
  const visualSlots=Array.isArray(d.visualSlots)?d.visualSlots:[];
  const currentFloor=Number(d.currentFloor)||0;
  // R266：英文标题常被读花；三张以上封面都很像且明显比第二名像，也算选包页
  const sureCovers=visualSlots.filter(s=>{const c=(s&&s.candidates)||[];return c.length>1&&c[0].score>=0.6&&c[0].score-c[1].score>=0.08}).length;
  const isPackScreen=detectedFloor>0||packs.length>=2||sureCovers>=3||visualSlots.filter(s=>{const c=(s&&s.candidates)||[];return c.length>1&&c[0].score>=0.72&&c[0].score-c[1].score>=0.10}).length>=2||lines.some(l=>/主题卡包|EMEPACK|THEMEP|CLEARBON/i.test(l.norm));
  if(visualSlots.length){
   for(const p of packs){
    const bokName=p.name+'复刻';
    if(p.name.endsWith('复刻')||!packFloors[bokName])continue;
    if(detectedFloor>=1&&detectedFloor<=15){
     const brg=packFloors[bokName];
     if(Array.isArray(brg)&&brg.length===2&&(detectedFloor<brg[0]||detectedFloor>brg[1]))continue;
    }
    const slot=visualSlots.find(s=>s&&Math.abs((Number(s.cx)||0)-p.x)<=(Number(s.slotW)||140)*0.60);
    if(!slot)continue;
    const bokGold=Number(slot.bokGold)||0;
    const baseVis=slot.scores&&typeof slot.scores[p.name]==='number'?slot.scores[p.name]:null;
    const bokVis=slot.scores&&typeof slot.scores[bokName]==='number'?slot.scores[bokName]:null;
    const visSure=baseVis!==null&&bokVis!==null&&((bokVis>=0.5&&bokVis-baseVis>=0.15)||(bokVis>=0.3&&bokVis-baseVis>=0.2)); // 封面明显更像复刻版
    // R292：LCB定期体检原版的标志本身就是金色，只看金色会认成复刻；封面更像原版时不改
    if(visSure||(bokGold>=0.06&&(baseVis!==null&&bokVis!==null?(bokVis>baseVis||(bokGold>=0.16&&baseVis-bokVis<0.05)):bokGold>=0.16))){
     if(!packs.some(x=>x!==p&&x.name===bokName)){
      p.name=bokName;
      p.matchedText=(p.matchedText||'')+' (复刻图标确认)';
     }
    }
   }
   const pendingVisual=[];
   for(const slot of visualSlots){
    const pool=(slot&&slot.scores&&typeof slot.scores==='object')?Object.entries(slot.scores).map(([name,score])=>({name,score:Number(score)||-1})):(slot&&Array.isArray(slot.candidates)?slot.candidates:[]);
    if(!pool.length)continue;
    const sw=Number(slot.slotW)||140;
    if(packs.some(p=>Math.abs(p.x-slot.cx)<sw*0.58))continue;
    const reranked=[];
    for(const c of pool){
     if(packs.some(p=>p.name===c.name))continue;
     const range=packFloors[c.name];
     const hasRange=Array.isArray(range)&&range.length===2;
     if(detectedFloor>=1&&detectedFloor<=15&&hasRange&&(detectedFloor<range[0]||detectedFloor>range[1]))continue;
     let floorAdj=0;
     if(detectedFloor>0&&hasRange){
      floorAdj=0.05;
     }else if(currentFloor>0&&hasRange){
      floorAdj=(currentFloor>=range[0]&&currentFloor<=range[1])?0.03:0;
     }
     let bokAdj=0;
     const bokGold=Number(slot.bokGold)||0;
     const pv=n=>slot.scores&&typeof slot.scores[n]==='number'?slot.scores[n]:null,fb=c.name.replace(/复刻$/,''),pb=pv(fb),pk=pv(fb+'复刻');
     const baseSure=pb!==null&&pk!==null&&pb-pk>=0.1;
     const nearBok=!baseSure&&hasBokgakNear(lines,{idx:-1,x:slot.cx-sw/2,y:slot.cy,w:sw,h:24})||(!baseSure&&bokGold>=0.06);
     if(c.name.endsWith('复刻')){
      const baseName=c.name.slice(0,-2);
      const baseRange=packFloors[baseName];
      const baseValid=!detectedFloor||(Array.isArray(baseRange)&&baseRange.length===2&&detectedFloor>=baseRange[0]&&detectedFloor<=baseRange[1]);
      if(nearBok)bokAdj=0.06;
      else if(baseValid)bokAdj=-0.08;
     }else if(packFloors[c.name+'复刻']&&bokGold>=0.08&&!baseSure){
      bokAdj=-0.05;
     }
     reranked.push({name:c.name,score:c.score,adj:c.score+floorAdj+bokAdj});
    }
    reranked.sort((a,b)=>b.adj-a.adj);
    const top1=reranked[0],top2=reranked[1]||{score:-1,adj:-1};
    if(!top1)continue;
    const alts=reranked.slice(1,5).map(c=>c.name);
    if(isPackScreen){
     const minGap=top1.score>=0.68?0.03:0.06;
     if(top1.score>=0.50&&top1.adj>=0.52&&(top1.adj-top2.adj)>=minGap){
      packs.push({name:top1.name,score:Math.round(top1.score*100)/100,x:slot.cx,y:slot.cy,matchedText:'封面识别',matchedEn:'',viaVisual:true,lowConf:false,altCandidates:alts});
     }else if(top1.score>=0.28){
      packs.push({name:top1.name,score:Math.round(top1.score*100)/100,x:slot.cx,y:slot.cy,matchedText:'封面待确认',matchedEn:'',viaVisual:true,lowConf:true,altCandidates:alts});
     }
    }else if(top1.score>=0.72&&(top1.score-top2.score)>=0.10){
     pendingVisual.push({name:top1.name,score:Math.round(top1.score*100)/100,x:slot.cx,y:slot.cy,matchedText:'封面识别',matchedEn:'',viaVisual:true,lowConf:false,altCandidates:alts});
    }
   }
   if(!isPackScreen&&pendingVisual.length>=2){
    for(const pv of pendingVisual){
     if(!packs.some(p=>p.name===pv.name))packs.push(pv);
    }
   }
   packs.sort((a,b)=>a.x-b.x);
  }
  // R259：把每张卡包正下方识别到的 CLEAR BONUS 通关奖励饰品按最近 X 坐标绑定到对应卡包
  const bonusBySlot=Array.isArray(d.bonusBySlot)?d.bonusBySlot:[];
  // R276：别的卡包限定的饰品不会出现在这个包下面，认成那种就是认错了，不写
  const fam=n=>String(n||'').replace(/\s+/g,'').replace(/复刻$/,'');
  const bonusFits=(gift,pack)=>{
   const kb=Object.values(window.MD_KB_GIFTS||{}).map(x=>Array.isArray(x)?x[1]:x).filter(x=>x?.type==='卡包限定'&&x.packs);
   const own=kb.find(x=>x.cn===gift);
   if(!own)return true;
   const list=x=>String(x.packs).split('；').map(fam);
   return list(own).includes(fam(pack))||!kb.some(x=>list(x).includes(fam(pack)));
  };
  if(bonusBySlot.length&&packs.length){
   const maxDist=Math.max(120,(imgWidth||1920)*0.11);
   for(const p of packs){
    let best=null,bestD=maxDist;
    for(const s of bonusBySlot){
     if(!s||!Array.isArray(s.gifts)||!s.gifts.length)continue;
     const dist=Math.abs((Number(s.x)||0)-(Number(p.x)||0));
     if(dist<bestD){bestD=dist;best=s;}
    }
    if(best)p.bonusGifts=best.gifts.filter(g=>bonusFits(g?.name,p.name));
   }
  }
  // R266：还差几张没认出（按中间空出的位置和封面格数算），没认全时不能叫人刷新
  let missing=0;
  if(packs.length&&isPackScreen){
   const xs=packs.map(p=>p.x).sort((a,b)=>a-b),step=(imgWidth&&imgHeight?Math.min(imgWidth,imgHeight*16/9):1920)*0.167;
   let holes=0;for(let i=1;i<xs.length;i++)holes+=Math.max(0,Math.round((xs[i]-xs[i-1])/step-0.05)-1);
   {const o=[...packs].sort((a,b)=>a.x-b.x);let n=1;o.forEach((p,i)=>{if(i)n+=Math.max(1,Math.round((p.x-o[i-1].x)/step-0.05));p.pos=n})}
   missing=Math.max(holes,Math.min(5,visualSlots.length)-packs.length,packs.length<3?1:0);
  }
  let kind='none';
  if(events.length&&(events[0].matchedCount>=2||packs.length===0||events[0].score>=1.4)){
   kind='event';
  }else if(packs.length){
   kind='packs';
  }else if(events.length){
   kind='event';
  }
  const nameOf=root&&root.MD_PACK_NAME; /* R310：统一成路线用的写法 */
  if(nameOf)for(const p of packs){p.name=nameOf(p.name);if(p.altCandidates)p.altCandidates=p.altCandidates.map(nameOf)}
  return {
   kind,
   detectedFloor,
   packs,
   missing,
   events,
   lineCount:lines.length,
   rawLines:lines.map(l=>l.text),
  };
 }
 const api={norm,matchOcrLines};
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.MD_SCREEN_SCAN=api;
})(typeof window!=='undefined'?window:globalThis);
