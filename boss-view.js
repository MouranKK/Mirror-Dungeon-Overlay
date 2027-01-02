// R93：Boss 单独页（搜索 Boss 页签、路线页卡包、卡包详情、自制攻略共用）
// 数据：boss-details.js（tools/fetch-boss-details.cjs：名字 / 被动 / 技能文字用零协会汉化，数字用 wiki）
//       custom-guide-wiki.js（卡包 → Boss，头像），pack-floors.js（卡包楼层）
// 点击约定：data-mdboss="<Boss id>" 打开 Boss 页；data-mdpack="<卡包名>" 打开卡包详情（由 overlay.js 处理）
(function () {
  'use strict';
  const W = window;
  const SINS = ['暴怒', '色欲', '怠惰', '暴食', '忧郁', '傲慢', '嫉妒'];
  const SIN_COLOR = { 暴怒: '#d6453a', 色欲: '#e8862e', 怠惰: '#e3c13e', 暴食: '#8fbf3f', 忧郁: '#47a6d9', 傲慢: '#3c62c9', 嫉妒: '#9a5ac4' };
  const PHYS = ['斩击', '突刺', '打击'];
  const RISKS = ['ZAYIN', 'TETH', 'HE', 'WAW', 'ALEPH', '高危头目'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nk = s => String(s || '').replace(/[\s·・:：\-—_「」【】()（）]/g, '').toLowerCase();
  const WK = () => W.MD_CG_WIKI || { bosses: {}, enemies: {}, noEv: [] };
  const D = id => (W.MD_BOSS_DETAILS || {})[id] || null;
  // R94：Boss 资料按需下载（lazy-data.js）；没下载完时先显示名字，下载完收到 md-lazy 事件再重新显示
  const have = () => !!W.MD_BOSS_DETAILS;
  const need = () => { if (!have() && W.MD_LAZY) W.MD_LAZY.load('boss').catch(() => {}); return have(); };
  W.addEventListener('md-lazy', e => { if (e.detail === 'boss') IDX = null; });
  const nameOf = id => { const d = D(id), e = WK().enemies[id] || {}; return String((d && d.cn) || e.cn || '').trim(); };
  const cleanName = n => n.replace(/（暂译）$/, '');

  // ---- 索引：每个 Boss 出现在哪些卡包、哪些楼层；同名 Boss 合成一条 ----
  let IDX = null;
  function index() {
    if (IDX) return IDX;
    const full = need();
    const PF = W.MD_PACK_FLOORS || {}, byId = {}, packKey = {};
    for (const [pack, ids] of Object.entries(WK().bosses || {})) {
      packKey[nk(pack)] = pack;
      for (const id of ids) {
        const r = byId[id] || (byId[id] = { id, packs: [], lo: 99, hi: 0 });
        if (!r.packs.includes(pack)) r.packs.push(pack);
        const f = PF[pack]; if (f && f.length === 2) { r.lo = Math.min(r.lo, f[0]); r.hi = Math.max(r.hi, f[1]); }
      }
    }
    const byName = new Map();
    for (const r of Object.values(byId)) {
      const cn = nameOf(r.id); if (!cn) continue;
      const g = byName.get(cn) || { cn, ids: [], packs: [], lo: 99, hi: 0 };
      g.ids.push(r.id); for (const p of r.packs) if (!g.packs.includes(p)) g.packs.push(p);
      g.lo = Math.min(g.lo, r.lo); g.hi = Math.max(g.hi, r.hi); byName.set(cn, g);
    }
    const score = id => { const d = D(id) || {}; return (d.skills || []).filter(s => !s.u).length * 3 + (d.passives || []).length * 2 + ((d.parts || []).length ? 5 : 0); };
    const list = [...byName.values()].map(g => {
      g.ids.sort((a, b) => score(b) - score(a)); g.id = g.ids[0];
      const d = D(g.id) || {}, e = WK().enemies[g.id] || {};
      g.risk = d.risk || ''; g.img = e.img || ''; g.en = e.en || ''; g.code = d.code || '';
      g.search = nk([g.cn, g.en, g.code, ...(d.passives || []).map(p => p[0]), ...(d.skills || []).map(s => s.n)].join('|'));
      return g;
    }).sort((a, b) => (a.lo - b.lo) || (RISKS.indexOf(a.risk) - RISKS.indexOf(b.risk)) || a.cn.localeCompare(b.cn, 'zh'));
    const groupOf = {}; for (const g of list) for (const id of g.ids) groupOf[id] = g;
    const idx = { list, groupOf, packKey, full };
    if (full) IDX = idx;
    return idx;
  }
  const group = id => index().groupOf[id] || null;
  const packName = n => index().packKey[nk(n)] || '';
  // 卡包里的 Boss（同名去重）
  function packBosses(pack) {
    const real = packName(pack); if (!real) return [];
    const seen = new Set(), out = [];
    for (const id of WK().bosses[real] || []) { const cn = nameOf(id); if (!cn || seen.has(cn)) continue; seen.add(cn); out.push({ id, cn, img: (WK().enemies[id] || {}).img || '' }); }
    return out;
  }

  // ---- 弱点一句话：第一个部位，倍率 > 1 的伤害类型和罪孽 ----
  function weak(id, short) {
    if (!need()) return '';
    const d = D(id), p = d && d.parts && d.parts[0]; if (!p) return '';
    const ph = PHYS.map((n, i) => [n, p.phys[i]]).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]);
    const sn = SINS.map((n, i) => [n, p.sins[i]]).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).slice(0, short ? 2 : 4);
    const f = a => a.map(([n, v]) => n + '×' + v).join(' ');
    const t = [ph.length ? f(ph) : '', sn.length ? f(sn) : ''].filter(Boolean).join(short ? ' · ' : '　');
    return t ? (short ? '弱 ' + t : t) : (short ? '没有明显弱点' : '');
  }
  function grade(v) {
    if (v >= 2) return ['fatal', '致命'];
    if (v > 1) return ['weak', '弱点'];
    if (v === 1) return ['norm', '普通'];
    if (v > 0.5) return ['res', '耐性'];
    return ['ineff', v === 0 ? '免疫' : '极耐'];
  }
  const floorText = g => g && g.hi ? (g.lo === g.hi ? `第 ${g.lo} 层` : `第 ${g.lo}–${g.hi} 层`) : '';

  // ---- 技能一条 ----
  function skillHTML(s) {
    const sinTag = s.s ? `<i class="r93sin" style="--c:${SIN_COLOR[s.s] || '#999'}">${esc(s.s)}</i>` : '';
    const nums = [s.sp != null ? `基础 ${s.sp}` : '', s.cp ? `硬币 ${esc(s.cp)}` : '', s.c ? `×${s.c}` : '', s.w ? `攻击权重 ${s.w}` : ''].filter(Boolean).join(' ');
    // 硬币效果：相邻相同的合成一行
    const cds = s.cd || [], rows = [];
    for (let i = 0; i < cds.length; i++) {
      if (!cds[i]) continue; let j = i; while (j + 1 < cds.length && cds[j + 1] === cds[i]) j++;
      rows.push(`<li><b>硬币 ${i + 1}${j > i ? '–' + (j + 1) : ''}</b>${esc(cds[i])}</li>`); i = j;
    }
    return `<div class="r93sk"><div class="r93skh">${sinTag}<b>${s.u ? '<span class="minor">（零协会还没有这个技能的中文）</span>' : esc(s.n)}</b>${s.t ? `<small>${esc(s.t)}</small>` : ''}<span class="r93num">${nums}</span></div>${s.d ? `<p>${esc(s.d)}</p>` : ''}${rows.length ? `<ul>${rows.join('')}</ul>` : ''}</div>`;
  }
  function partsHTML(d) {
    return (d.parts || []).map(pt => `<div class="r75part"><div class="r75partHead"><b>${esc(pt.n)}</b>${pt.hp ? `<small>生命 ${pt.hp}</small>` : ''}</div>
      <div class="r75phys">${PHYS.map((n, i) => { const [c, t] = grade(pt.phys[i]); return `<span class="r75res ${c}"><b>${n}</b>×${pt.phys[i]} ${t}</span>`; }).join('')}</div>
      <div class="r75sinsRes">${SINS.map((n, i) => { const [c] = grade(pt.sins[i]); return `<span class="r75sinCell ${c}" title="${n} ×${pt.sins[i]}"><i style="color:${SIN_COLOR[n]}">${n.slice(0, 1)}</i><b>×${pt.sins[i]}</b></span>`; }).join('')}</div></div>`).join('');
  }

  // ---- Boss 整页 ----
  // opt.inline：嵌在别的面板里（自制攻略），不显示“出现在”卡包按钮
  function page(id, opt) {
    opt = opt || {};
    const d = D(id), e = WK().enemies[id] || {}, g = group(id);
    const cn = nameOf(id); if (!cn) return '<p class="minor">这个 Boss 资料还没有收录。</p>';
    if (!need()) return `<div class="r93boss"><p class="minor r93loading">${esc(cleanName(cn))}：正在下载 Boss 资料（第一次要几秒）…</p></div>`;
    if (!d) return `<div class="r93boss"><p class="minor">${esc(cn)}：详细资料还没有收录。</p></div>`;
    const meta = [d.hp ? `生命 ${d.hp}` : '', d.spd ? `速度 ${esc(d.spd)}` : '', d.stg && d.stg.length ? `混乱线 ${d.stg.join('% / ')}%` : '', floorText(g)].filter(Boolean).join(' · ');
    const pas = d.passives || [], sks = d.skills || [], wk = weak(id);
    const others = g && g.ids.length > 1 ? g.ids : [];
    const zan = /（暂译）$/.test(cn);
    return `<div class="r93boss">
      <header class="r93bh">${e.img ? `<img src="${esc(e.img)}" alt="">` : ''}<div><b>${esc(cleanName(cn))}</b>${zan ? '<small class="minor">暂译</small>' : ''}
        <p>${d.risk ? `<span class="r75riskTag">${esc(d.risk)}</span>` : ''}${d.code ? `<small class="minor">${esc(d.code)}</small>` : ''}</p>${meta ? `<p>${meta}</p>` : ''}</div></header>
      ${others.length && !opt.inline ? `<p class="r93ver">同名 Boss 有 ${others.length} 个版本（不同卡包数值可能不同）：${others.map((x, i) => `<button type="button" class="${x === id ? 'on' : ''}" data-mdboss="${esc(x)}">版本 ${i + 1}</button>`).join('')}</p>` : ''}
      ${wk ? `<p class="r75weakSum">弱点：${esc(wk)}</p>` : ''}
      ${d.tip ? `<p class="r75bossTip">⚠ ${esc(d.tip)}</p>` : ''}
      ${!opt.inline && g && g.packs.length ? `<div class="r93in"><b>出现在</b>${g.packs.map(p => `<button type="button" data-mdpack="${esc(p)}">${esc(p)} ›</button>`).join('')}</div>` : ''}
      <h4>抗性</h4>${partsHTML(d) || '<p class="minor">暂无抗性资料。</p>'}
      <h4>被动 <small>${pas.length}</small></h4>${pas.length ? pas.map(([n, t]) => `<div class="r93pa"><b>${esc(n)}</b>${t ? `<p>${esc(t)}</p>` : ''}</div>`).join('') : '<p class="minor">wiki 上没有列出这个 Boss 的被动。</p>'}
      ${d.paU ? `<p class="minor">另有 ${d.paU} 个被动零协会还没有中文。</p>` : ''}
      <h4>技能 <small>${sks.length}</small></h4>${sks.length ? sks.map(skillHTML).join('') : '<p class="minor">wiki 上没有列出这个 Boss 的技能。</p>'}
      <p class="minor r93src">文字：零协会汉化${/（暂译）/.test(JSON.stringify([pas.map(p => p[0]), sks.map(k => k.n)])) ? '；标“暂译”的按 wiki 英文翻译' : ''}；数值：limbuscompany.wiki.gg</p>
    </div>`;
  }

  // ---- 卡包里的 Boss 一行（头像 ＋ 弱点），点开 Boss 页 ----
  function packRow(pack, max) {
    const bs = packBosses(pack); if (!bs.length) return '';
    const shown = bs.slice(0, max || 4);
    return `<div class="r93prow"><span class="r93pl">Boss</span>${shown.map(b => `<button type="button" class="r93pb" data-mdboss="${esc(b.id)}" title="看 ${esc(cleanName(b.cn))} 的抗性、被动和技能">${b.img ? `<img src="${esc(b.img)}" alt="" loading="lazy">` : ''}<span><b>${esc(cleanName(b.cn))} ›</b><small>${esc(weak(b.id, true))}</small></span></button>`).join('')}${bs.length > shown.length ? `<small class="minor">另有 ${bs.length - shown.length} 个</small>` : ''}</div>`;
  }

  // ---- 卡包的问号事件（零协会文本）。不在资料里的：专属没有 / 资料没收录 ----
  function packEvents(pack) {
    const list = (W.MD_EVENT_SEARCH || []).filter(e => (e.p || []).some(p => nk(p) === nk(pack)));
    const noEv = (WK().noEv || []).some(p => nk(p) === nk(pack));
    return { list, noEv };
  }

  W.MD_BOSS_VIEW = { have, need, RISKS, index, group, page, packRow, packBosses, weak, floorText, packEvents, nameOf, cleanName, esc, nk };
})();
