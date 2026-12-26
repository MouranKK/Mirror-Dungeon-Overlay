// 首页只在打开登记或已经登记时读入配队数据。存档与攻略页共用同一来源。
(() => {
  const T=window.MD_HOME_TEAMS;
  const $=id=>document.getElementById(id), key='md-gamebar-overlay-r12';
  const read=()=>JSON.parse(localStorage.getItem(key)||'{}');
  let data={}, teams=[], roster=new Map(), selected='all', author='xd', job;
  const status=$('matchStatus');
  const name=m=>m.nick||m.cn;
  const list=ms=>ms.map(name).join('、');
  function load(){
    if(job)return job;
    job=Promise.all(['team-lineups.js?v=1.17.4','identity-images.js?v=1.17.3','lineup-match.js?v=1.17.5','solo-teams.js?v=1.17.5'].map(file=>new Promise((ok,fail)=>{
      const s=document.createElement('script');s.async=false;s.src=file;s.onload=ok;s.onerror=fail;document.head.append(s);
    }))).then(()=>{
      for(const [id] of T)for(const v of Object.values(MD_TEAM_LINEUPS[id].variants))
        for(const [k] of v.members){
          const m=MD_TEAM_LINEUPS[id].ids[k];
          if(m?.wiki&&(!roster.has(m.wiki)||m.nick))roster.set(m.wiki,m);
        }
      for(const [wiki,m] of roster){
        const b=document.createElement('button');b.type='button';b.dataset.id=wiki;b.title=m.cn;
        const src=MD_IDENTITY_IMG[wiki];
        if(src){const img=new Image();img.alt='';img.loading='lazy';img.src=src;b.append(img)}
        b.append(name(m));$('ownGrid').append(b);
      }
      paint();
    }).catch(()=>{status.textContent='名单加载失败，请刷新重试。'});
    return job;
  }
  function paint(){
    const own=new Set(data.r39Own||[]), active=[...roster.keys()].some(k=>own.has(k));
    for(const b of $('ownGrid').children)b.setAttribute('aria-pressed',own.has(b.dataset.id));
    $('matchToggle').textContent=($('ownPanel').hidden?'登记已有人格':'收起名单')+(own.size?' · '+own.size:'');
    teams.forEach((a,i)=>{
      const id=T[i][0],rows=MD_MATCH(id,own),r=rows[0];
      a.hidden=(T[i][4]||'xd')!==author||(selected==='group'?T[i][2]==='单通'||T[i][2]==='伪单通':selected!=='all'&&T[i][2]!=='单通'&&T[i][2]!=='伪单通');
      a.querySelector('.rank')?.remove();
      a.href='overlay.html?team='+id;
      a.style.order='';
      if(!active)return;
      const label=document.createElement('span');label.className='rank';
      const missing=r.missing.length;
      const reason=r.coreMissing.length?'缺核心：'+list(r.coreMissing):missing?'缺：'+list(r.missing):r.need;
      const title=missing?'缺 '+missing+' 人':r.pending?'待补位':r.alternative?'可换阵':id==='pinkyVideo'?'名单齐全':'前场齐全';
      a.style.order=missing?3+missing:r.pending?2:+r.alternative;
      label.textContent=missing?(missing===1?'缺 '+list(r.missing):title):title;
      if(!missing&&!r.pending&&r.members.length>1)label.textContent+=' · '+r.label.split('（')[0].replace(/ /g,'');
      if(reason&&missing!==1){const note=document.createElement('small');note.textContent=missing?(r.coreMissing.length?"缺核心：":"缺：")+list((r.coreMissing.length?r.coreMissing:r.missing).slice(0,2))+((r.coreMissing.length||missing)>2?" 等":""):reason;label.append(note)}
      else if(!missing)label.classList.add('ready');
      a.title=rows.map(x=>x.label+' · '+(x.missing.length?'缺 '+list(x.missing):x.need||'名单齐全')).join('\n');
      if(!missing)a.href+='&variant='+encodeURIComponent(r.key);
      a.append(label);
    });
  }
  function refresh(){
    try{data=read()}catch{status.textContent='无法读取浏览器存档。';return}
    const t=T.find(([id])=>id===data.team),f=data.floor;
    const a=$('resume');
    a.hidden=!(t&&Number.isInteger(f)&&f>0&&f<=15);
    if(!a.hidden)a.textContent='继续上局 · '+t[1]+' · 第 '+f+' 层　›';
    if(roster.size)paint();else if(data.r39Own?.length)load();
  }
  teams=Array.from($('teamList').children);
  $('matchToggle').onclick=()=>{
    $('ownPanel').hidden=!$('ownPanel').hidden;
    $('matchToggle').setAttribute('aria-expanded',!$('ownPanel').hidden);
    load().then(()=>{if(roster.size)paint()});
  };
  $('ownGrid').onclick=e=>{
    const b=e.target.closest('[data-id]');if(!b)return;
    try{
      const next=read(),set=new Set(next.r39Own||[]),id=b.dataset.id;
      if(set.has(id))set.delete(id);else set.add(id);
      next.r39Own=[...set];next.r85Filter='all';
      localStorage.setItem(key,JSON.stringify(next));data=next;paint();
    }catch{status.textContent='无法保存，请检查浏览器的存储权限。'}
  };
  $('ownQuery').oninput=e=>{
    for(const b of $('ownGrid').children)b.hidden=!(b.title+b.textContent).includes(e.target.value.trim());
  };
  $('types').onclick=e=>{
    if(!e.target.dataset.type)return;
    selected=e.target.dataset.type;
    for(const b of $('types').children)b.setAttribute('aria-pressed',b===e.target);
    show();
  };
  const solo=t=>t[2]==='单通'||t[2]==='伪单通';
  function show(){teams.forEach((a,i)=>a.hidden=(T[i][4]||'xd')!==author||(selected==='group'?T[i][2]==='单通'||T[i][2]==='伪单通':selected!=='all'&&T[i][2]!=='单通'&&T[i][2]!=='伪单通'))}
  function pick(){const L=T.filter(t=>(t[4]||'xd')===author),n={all:L.length,group:L.filter(t=>!solo(t)).length};n.solo=n.all-n.group;
    for(const b of $('types').children){const k=b.dataset.type,c=k==='all'?n.all:k==='group'?n.group:n.solo;b.textContent=b.textContent.replace(/\d+/,c);b.hidden=!c;b.setAttribute('aria-pressed',k==='all')}selected='all';show()}
  $('authors').onclick=e=>{const b=e.target.closest('[data-author]');if(!b)return;author=b.dataset.author;for(const x of $('authors').children)x.setAttribute('aria-pressed',x===b);pick()};
  pick();refresh();window.addEventListener('pageshow',refresh);window.addEventListener('storage',refresh);
})();
