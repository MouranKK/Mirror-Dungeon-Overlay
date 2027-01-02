// 以攻略的固定成员为准。支援、补位和饰品触发门槛分开判断。
(() => {
  const names = {
    burnVideo:{dawn:'3 拇指＋3 黎明',thumb:'4 拇指＋2 黎明',fallback:'烧伤、震颤各补 1 人'},
    wedgeVideo:{seven:'7 人连携',six:'6 人双槽'},
    pinkyVideo:{full:'蜘蛛巢伪单通',few:'小指良单上'},
  };
  function rank(team, owned, fills=[]) {
    const lineup=window.MD_TEAM_LINEUPS[team];
    if (!lineup) return [];
    const own=new Set(owned), info=window.MD_SOLO_TEAMS?.[team];
    const base=Object.hasOwn(lineup.variants,'full')?'full':Object.keys(lineup.variants)[0];
    const rows=Object.entries(lineup.variants).map(([key,v])=>{
      const members=v.members.map(([id])=>lineup.ids[id]);
      const missing=members.filter(m=>!own.has(m.wiki));
      let need='';
      if(team==='burnVideo'&&key==='fallback')need='另补烧伤、震颤各 1 人';
      if(team==='noirCharge'&&key!=='full'&&key!=='ishmael')need=key==='rose'?'另补 1 名充能或震颤':'另补充能、震颤各 1 人';
      if(team==='wedgeVideo'){
        const chosen=fills[key]||[];
        if(chosen.length!==2||!chosen.every(([id])=>own.has(id)))need=key==='seven'?'核对 2 名呼吸补位':'核对呼吸、震颤各 1 人';
      }
      if(team==='poiseRuptureTeam'&&key==='five'&&missing.length===1&&missing[0]===members[4]){
        const alt=Object.values(lineup.ids).find(m=>['蛇虫','黛玉','五默'].includes(m.nick)&&own.has(m.wiki));
        if(alt){missing.pop();need='第 5 位可换'+alt.nick+'，请手动核对'}
      }
      const label=names[team]?.[key]||(key==='full'?info?.variantLabel:info?.variants?.[key]?.label)||(members.length===1?'单通':'推荐阵容');
      return {key,label,missing,need,pending:!!need,alternative:key!==base,members};
    });
    const core=rows[0].members.filter(m=>rows.every(r=>r.members.some(x=>x.wiki===m.wiki)));
    for(const r of rows)r.coreMissing=r.missing.filter(m=>core.includes(m)&&!(team==='crimsonRing'&&m.nick.startsWith('环指'))&&!(team==='burnVideo'&&m.nick==='雷横默'));
    return rows.sort((a,b)=>(a.missing.length?2:+a.pending)-(b.missing.length?2:+b.pending)||a.missing.length-b.missing.length||+a.alternative-+b.alternative);
  }
  window.MD_MATCH=rank;
})();
