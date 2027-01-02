// R75 / R76：自己做攻略——玩家选 12 个人格（站位、几破、EGO）、每层首选 + 备选卡包、每层备注，生成分享码给别人导入。
// 资料：custom-guide-data.js（编号表）、custom-guide-wiki.js（人格罪孽 / 体系、EGO、卡包 Boss；tools/fetch-cg-wiki.cjs）、
//       pack-floors.js（每层能出的卡包）、identity-images.js、wiki-images.js、pack-events.js、identity-atlas.js。
// 草稿单独存 localStorage 'md-custom-guide'，不碰主程序的 state。
// R79：加入卡包 Boss 规范中文详卡（面板/部位抗性/零协会官中被动与技能）＋ 开局星光加护/初始关键词/起始饰品（MD4 分享码向后兼容）
(() => {
  'use strict';
  const W = window, KEY = 'md-custom-guide', FLOORS = 15, ONFIELD = 7, BACKUP = 8; // 站位：0 不上场，1–7 上场，8 后台
  // R80c：第 1 层多一个“经济卡包”（和其他卡包一样能设首选 / 备选，封面是“?”，专属饰品＝经济饰品）。编号固定 9999，不在卡包表里
  const ECON_ID = 9999, ECON_NAME = '经济卡包';
  const ECON = [['贵宾卡', '商店买饰品经费 -30%'], ['金瓮', '战斗胜利经费 +20%'], ['翻新的商品', '商店强化经费 -30%'], ['预约优惠券', '商店一般刷新经费 -30%'], ['贪婪之锤', '战斗胜利后按阵亡敌人数给经费'], ['生存的里程标', '过阶层头目额外给经费']];
  const ECON_TIP = '想先攒钱时走：看三个卡包的下方可选，选有这些经济饰品的那个包。';
  const SIN = W.MD_CG_SINNERS || [], IDS = W.MD_CG_IDS || [], PACKS = (W.MD_CG_PACKS || []).slice(), EGOS = W.MD_CG_EGOS || [], GIFTS = W.MD_CG_GIFTS || [];
  PACKS[ECON_ID] = ECON_NAME;
  const WK = W.MD_CG_WIKI ||{ ids: {}, egos: [], bosses: {}, enemies: {}, noEv: [] };
  const PF = W.MD_PACK_FLOORS || {}, IMG = W.MD_IDENTITY_IMG || {};
  const RISKS = ['ZAYIN', 'TETH', 'HE', 'WAW', 'ALEPH'];
  const STARS = [['起始之星', 10, '起始经费与刷新'], ['层积星云', 10, '经费运营'], ['星际旅行', 20, '卡包刷新与等级'], ['倾落的流星雨', 20, '起始经费与饰品'], ['双星商店', 30, '商店与战斗经费'], ['卫星商店', 30, '关键词刷新'], ['星云的宠爱', 40, '等级成长'], ['星芒的引导', 40, '速度与拼点'], ['偶然的彗星', 50, '合成与饰品'], ['全面的可能性', 60, '初始饰品与残影']];
  const INIT_KWS = ['烧伤', '流血', '震颤', '破裂', '沉沦', '呼吸', '充能', '斩击', '突刺', '打击'];
  // R76b：第 11–15 层制约（adversities.js）。分享码按每层列表里的位置记，所以列表只能在末尾追加
  const ADV = (W.MD_ADVERSITIES && W.MD_ADVERSITIES.floors) || {}, ADV_FROM = 11;
  const advList = fl => ADV[fl] || [];
  const SINS = ['暴怒', '色欲', '怠惰', '暴食', '忧郁', '傲慢', '嫉妒'];
  const SIN_COLOR = { 暴怒: '#d6453a', 色欲: '#e8862e', 怠惰: '#e3c13e', 暴食: '#8fbf3f', 忧郁: '#47a6d9', 傲慢: '#3c62c9', 嫉妒: '#9a5ac4' };
  const KWS = ['烧伤', '流血', '震颤', '破裂', '沉沦', '呼吸', '充能'];
  const packLabel = n => esc(W.MD_GAME_PACK_NAME(n));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nk = s => String(s || '').replace(/\s+/g, '').toLowerCase();
  const byName = (obj, n) => { if (!obj) return undefined; if (obj[n] !== undefined) return obj[n]; const k = nk(n); const hit = Object.keys(obj).find(x => nk(x) === k); return hit === undefined ? undefined : obj[hit]; };
  const packImg = n => (W.MD_WIKI_PACK_IMG && W.MD_WIKI_PACK_IMG(n)) || '';
  const egoInfo = (() => { const m = {}; for (const e of WK.egos || []) m[e.wiki] = e; return x => EGOS[x] ? m[EGOS[x][1]] : null; })();
  const idInfo = v => IDS[v] ? (WK.ids || {})[IDS[v][2]] : null;

  // ===== 攻略数据 =====
  // R141：换技能。每人 6 个技能位，默认 321；存三位数字（一、二、三技能各几个），没换的存空
  const SK0 = '321', skOk = k => /^[0-6]{3}$/.test(k) && [...k].reduce((n, c) => n + +c, 0) === 6;
  const SKN = 80; // 换技能备注最多几个字
  const skOf = (g, s) => (g.sk && g.sk[s]) || SK0;
  const blank = () => ({ title: '', team: Array(12).fill(-1), pos: Array(12).fill(0), up: Array(12).fill(0), ego: Array.from({ length: 12 }, () => []), sk: Array(12).fill(''), skn: Array(12).fill(''),
    star: Array(10).fill(0), init: 0, gifts: [],
    adv: Array.from({ length: FLOORS - ADV_FROM + 1 }, () => []), floors: Array.from({ length: FLOORS }, () => ({ p: [], n: '' })) });
  const fix = g => { const b = blank(); if (!g || typeof g !== 'object') return b;
    b.title = String(g.title || '').slice(0, 40);
    (g.team || []).slice(0, 12).forEach((v, i) => { b.team[i] = IDS[v] && IDS[v][0] === i ? v : -1; });
    const used = new Set();
    for (let s = 0; s < 12; s++) {
      if (b.team[s] < 0) continue;
      let p = +((g.pos || [])[s]) || 0; if (p < 0 || p > BACKUP) p = 0;
      if (p >= 1 && p <= ONFIELD) { if (used.has(p)) p = 0; else used.add(p); }
      b.pos[s] = p;
      const u = +((g.up || [])[s]) || 0; b.up[s] = u === 3 || u === 4 ? u : 0;
      const k = String((g.sk || [])[s] || ''); b.sk[s] = skOk(k) && k !== SK0 ? k : ''; b.skn[s] = String((g.skn || [])[s] || '').slice(0, SKN);
      const risks = new Set(); b.ego[s] = ((g.ego || [])[s] || []).filter(x => { const e = EGOS[x], info = egoInfo(x); if (!e || e[0] !== s || !info || risks.has(info.risk)) return false; risks.add(info.risk); return true; });
    }
    // R88：只有完全没写站位的旧数据（MD1 分享码）才自动排站位；玩家自己点的“不上场”要保留，不然重开 / 导入后会变成 #7 和后台，和分享码开头的人数对不上
    if (!g.pos?.length) for (let s = 0; s < 12; s++) if (b.team[s] >= 0 && !b.pos[s]) b.pos[s] = freePos(b);
    (g.star || []).slice(0, 10).forEach((v, i) => { const n = +v || 0; b.star[i] = n >= 0 && n <= 3 ? n : 0; });
    const ini = +g.init || 0; b.init = ini >= 1 && ini <= INIT_KWS.length ? ini : 0;
    b.gifts = [...new Set((g.gifts || []).map(Number).filter(x => GIFTS[x] != null))].slice(0, 3);
    (g.adv || []).slice(0, FLOORS - ADV_FROM + 1).forEach((l, k) => { b.adv[k] = [...new Set((l || []).map(Number))].filter(x => advList(k + ADV_FROM)[x]).sort((a, c) => a - c); });
    (g.floors || []).slice(0, FLOORS).forEach((f, i) => { const p = (f && f.p || []).filter(x => PACKS[x] != null && (x !== ECON_ID || i === 0)); // 经济卡包只在第 1 层
      if (i === 0 && f && f.e && !p.includes(ECON_ID)) p.push(ECON_ID); // 旧的“经济卡包”开关 → 变成备选卡包
      b.floors[i] = { p: [...new Set(p)].slice(0, 8), n: String(f && f.n || '').slice(0, 120), e: false }; });
    return b; };
  function freePos(g) { for (let p = 1; p <= ONFIELD; p++) if (!g.pos.includes(p)) return p; return BACKUP; }
  // R77：可以存多份攻略。LIB_KEY = { list: [{ id, src: 'self' | 'import', g }], active: 选中当队伍用的 id, edit: 面板里正在编辑的 id }
  //      旧的单份草稿（KEY）第一次打开时自动变成第一份
  const LIB_KEY = 'md-custom-guides', MAX_GUIDES = 20;
  const newId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const isEmpty = g => !g.title && !g.team.some(x => x >= 0) && !g.star.some(Boolean) && !g.init && !g.gifts.length && !g.floors.some(f => f.p.length || f.n || f.e) && !g.adv.some(l => l.length);
  let lib; try { lib = JSON.parse(localStorage.getItem(LIB_KEY) || 'null'); } catch { lib = null; }
  if (!lib || !Array.isArray(lib.list)) {
    lib = { list: [], active: '', edit: '' };
    try { const old = fix(JSON.parse(localStorage.getItem(KEY) || 'null')); if (!isEmpty(old)) lib.list.push({ id: newId(), src: 'self', g: old }); } catch {}
  }
  lib.list = lib.list.filter(e => e && e.id).slice(0, MAX_GUIDES).map(e => ({ id: String(e.id), src: e.src === 'import' ? 'import' : 'self', g: fix(e.g) }));
  if (!lib.list.some(e => e.id === lib.active)) lib.active = '';
  const entryOf = id => lib.list.find(e => e.id === id);
  const ensureEdit = () => { if (!entryOf(lib.edit)) { if (!lib.list.length) lib.list.push({ id: newId(), src: 'self', g: blank() }); lib.edit = (entryOf(lib.active) || lib.list[0]).id; } return entryOf(lib.edit); };
  let guide = ensureEdit().g;
  const save = () => { const e = entryOf(lib.edit); if (e) e.g = guide; try { localStorage.setItem(LIB_KEY, JSON.stringify(lib)); } catch {} W.dispatchEvent(new Event('md-custom-guides')); };
  const label = (e, k) => e.g.title || `我的攻略 ${k + 1}`;
  // 新增一份（新建 / 导入）：满 20 份时不加
  const addGuide = (g, src) => { if (lib.list.length >= MAX_GUIDES) return false; const e = { id: newId(), src, g }; lib.list.push(e); lib.edit = e.id; guide = g; return true; };
  const firstEmpty = () => { const i = guide.floors.findIndex(f => !f.p.length); return i < 0 ? 0 : i; };
  let ui = { sinner: -1, tab: 'id', floor: firstEmpty(), q: '', atlas: -1, msg: '', code: '', info: '', boss: '', note: -1, copy: '', gq: '', gkw: 'rec', kwf: [], own: false, starOpen: false, giftOpen: false, giftAll: false, step: 'team' };

  // ===== 队伍属性：上场的人按换技能后的数量（默认 一技×3、二技×2、三技×1）数罪孽；EGO 只算上场的人；体系另给含后台的总数 =====
  function teamStats() {
    const prod = Object.fromEntries(SINS.map(s => [s, 0])), cost = Object.fromEntries(SINS.map(s => [s, 0]));
    const kwOn = {}, kwAll = {}; let on = 0, back = 0;
    for (let s = 0; s < 12; s++) {
      const v = guide.team[s]; if (v < 0) continue; const p = guide.pos[s], info = idInfo(v), field = p >= 1 && p <= ONFIELD;
      if (field) on++; else if (p === BACKUP) back++;
      for (const k of (info && info.k) || []) { kwAll[k] = (kwAll[k] || 0) + 1; if (field) kwOn[k] = (kwOn[k] || 0) + 1; }
      if (!field) continue;
      [...skOf(guide, s)].forEach((w, j) => { const sn = info && info.s[j]; if (sn && prod[sn] != null) prod[sn] += +w; });
      for (const x of guide.ego[s]) { const e = egoInfo(x); for (const [sn, n] of Object.entries((e && e.cost) || {})) if (cost[sn] != null) cost[sn] += n; }
    }
    return { prod, cost, kwOn, kwAll, on, back };
  }
  const teamKws = () => { const t = teamStats(); return KWS.filter(k => t.kwOn[k]); };

  // ===== 卡包资料 =====
  let giftByCn = null;
  const giftInfo = cn => { if (!giftByCn) { giftByCn = {}; for (const g of Object.values(W.MD_KB_GIFTS || {})) if (g && g.cn) giftByCn[g.cn] = g; } return giftByCn[cn]; };
  const giftImg = cn => (W.MD_WIKI_IMG && W.MD_WIKI_IMG.gifts && W.MD_WIKI_IMG.gifts[cn]) || '';
  const packGifts = n => n === ECON_NAME ? ECON.map(x => x[0]) : byName(W.MD_CG_PACK_GIFTS, n) || [];
  const packEvents = n => byName(W.MD_PACK_EVENTS, n) || [];
  const packBosses = n => { const seen = new Set(); return (byName(WK.bosses, n) || []).map(id => WK.enemies[id] ? { id, ...WK.enemies[id] } : null).filter(e => e && e.cn && !seen.has(e.cn) && seen.add(e.cn)); };
  const packKws = n => [...new Set(packGifts(n).map(cn => (giftInfo(cn) || {}).keyword).filter(Boolean))];
  const floorPacks = fl => PACKS.map((n, i) => [i, n]).filter(([, n]) => { const r = PF[n]; return r && r.length === 2 && fl >= r[0] && fl <= r[1]; });
  function resGrade(v) {
    if (v >= 2) return ['fatal', `×${v} 致命`];
    if (v > 1) return ['weak', `×${v} 弱点`];
    if (v === 1) return ['norm', '×1 普通'];
    if (v > 0.5) return ['res', `×${v} 耐性`];
    return ['ineff', v === 0 ? '×0 免疫' : `×${v} 极耐`];
  }
  function bossDetailHTML(id) {
    if (!id) return '';
    // R93：Boss 整页（被动全文、全部技能）由 boss-view.js 统一生成
    if (W.MD_BOSS_VIEW) return `<div class="r75bossDet"><div class="r75row"><span></span><button type="button" class="r75more" data-r75-boss-close="1">收起 Boss</button></div>${W.MD_BOSS_VIEW.page(id, { inline: true })}</div>`;
    const d = (W.MD_BOSS_DETAILS || {})[id], en = WK.enemies[id] || {};
    const cn = (d && d.cn) || en.cn || ''; if (!cn) return '';
    const parts = (d && d.parts) || [], p0 = parts[0];
    const metaParts = [d && d.hp ? `生命 ${d.hp}` : '', d && d.spd ? `速度 ${d.spd}` : '', d && d.stg && d.stg.length ? `混乱线 ${d.stg.join('% / ')}%` : ''].filter(Boolean).join(' · ');
    const weakTips = p0 ? (() => {
      const ph = ['斩击', '突刺', '打击'].map((n, i) => [n, p0.phys[i]]).filter(([, v]) => v > 1).map(([n, v]) => `${n}×${v}`);
      const sn = SINS.map((n, i) => [n, p0.sins[i]]).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, v]) => `${n}×${v}`);
      return [ph.length ? `弱点伤害：${ph.join('、')}` : '', sn.length ? `弱点罪孽：${sn.join('、')}` : ''].filter(Boolean).join('　|　');
    })() : '';
    const partsHtml = parts.map(pt => `<div class="r75part">
      <div class="r75partHead"><b>${esc(pt.n)}</b>${pt.hp ? `<small>生命 ${pt.hp}</small>` : ''}</div>
      <div class="r75phys">${['斩击', '突刺', '打击'].map((nm, i) => { const [cls, lb] = resGrade(pt.phys[i]); return `<span class="r75res ${cls}"><b>${nm}</b>${lb}</span>`; }).join('')}</div>
      <div class="r75sinsRes">${SINS.map((sn, i) => { const [cls] = resGrade(pt.sins[i]); return `<span class="r75sinCell ${cls}"><i style="color:${SIN_COLOR[sn]}">${sn.slice(0, 1)}</i><b>×${pt.sins[i]}</b></span>`; }).join('')}</div>
    </div>`).join('');
    const pas = (d && d.passives) || [], sks = (d && d.skills) || [];
    return `<div class="r75bossDet">
      <div class="r75row">${en.img ? `<img class="r75bdImg" src="${esc(en.img)}" alt="">` : ''}
        <div class="r75bdHead"><b>${esc(cn)}</b>${d && d.risk ? `<small class="r75riskTag">${esc(d.risk)}</small>` : ''}${d && d.code ? `<small class="minor">${esc(d.code)}</small>` : ''}${metaParts ? `<p>${esc(metaParts)}</p>` : ''}</div>
        <button type="button" class="r75more" data-r75-boss-close="1">收起 Boss</button>
      </div>
      ${weakTips ? `<p class="r75weakSum">${esc(weakTips)}</p>` : ''}
      ${d && d.tip ? `<p class="r75bossTip">⚠ ${esc(d.tip)}</p>` : ''}
      ${partsHtml || '<p class="minor">该 Boss 暂无抗性面板记录。</p>'}
      ${pas.length ? `<details class="r75bossSub"><summary>核心被动（${pas.length}）</summary>${pas.map(([nm, ds]) => `<p><b>${esc(nm)}</b>${ds ? '：' + esc(ds) : ''}</p>`).join('')}</details>` : ''}
      ${sks.length ? `<details class="r75bossSub"><summary>${d && d.skTotal && d.skTotal > sks.length ? `主要技能（已收录官中 ${sks.length} / ${d.skTotal}）` : `主要技能（${sks.length}）`}</summary>${sks.map(([nm, sn, tp, cn2]) => `<p><b>${esc(nm)}</b> <small>${sn ? `<i style="color:${SIN_COLOR[sn] || 'inherit'}">${esc(sn)}</i>` : ''}${tp ? ' · ' + esc(tp) : ''}${cn2 ? ' · ' + cn2 + ' 硬币' : ''}</small></p>`).join('')}${d && d.skTotal && d.skTotal > sks.length ? '<p class="minor">该 Boss 较新，其余技能零协会官中暂未收录。</p>' : ''}</details>` : (d && d.skTotal ? `<p class="minor">技能与被动：该新 Boss 零协会官中暂未收录（Wiki 共 ${d.skTotal} 个技能），请先参考上方抗性面板。</p>` : '')}
    </div>`;
  }
  // R159：长说明先列简短版，点“完整说明”看原文（和识别页、搜索同一套）
  function giftText(cn, d) { return W.MD_GIFT_HTML ? W.MD_GIFT_HTML(cn) : `<p>${esc(d.effect).replace(/ \/ /g, '<br>')}</p>`; }
  function infoHTML(x, activeBoss) {
    if (x === ECON_ID) return `<div class="r75info"><div class="r75row"><b>${ECON_NAME}</b><button type="button" class="r75more" data-r75-info="">收起详情</button></div>
      <div class="r75infoBody"><span class="r75noimg r75infoCover">?</span><div><p>出现楼层：第 1 层</p><p>${esc(ECON_TIP)}</p><p><b>经济饰品</b></p>
      ${ECON.map(([cn, s]) => { const d = giftInfo(cn), im = giftImg(cn); return `<details class="r75gift"><summary>${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : ''}<span>${esc(cn)} <small>${d && d.tier ? esc(d.tier) + ' 级 · ' : ''}${esc(s)}</small></span></summary>${d && d.effect ? `<div class="zb">${giftText(cn, d)}</div>` : ''}</details>`; }).join('')}</div></div></div>`;
    const n = PACKS[x], r = PF[n] || [], img = packImg(n), gifts = packGifts(n), evs = packEvents(n), bosses = packBosses(n);
    const kn = Object.values(W.MD_OVERLAY_KNOWLEDGE && W.MD_OVERLAY_KNOWLEDGE.packs || {}).find(p => p && p.name === n);
    const noEv = (WK.noEv || []).some(p => nk(p) === nk(n));
    const g = gifts.map(cn => { const d = giftInfo(cn), im = giftImg(cn);
      return `<details class="r75gift"><summary>${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : ''}<span>${esc(cn)}${d && d.tier ? ` <small>${esc(d.tier)} 级${d.keyword ? ' · ' + esc(d.keyword) : ''}</small>` : ''}</span></summary>${d && d.effect ? `<div class="zb">${giftText(cn, d)}</div>` : '<p class="minor">效果暂未收录</p>'}</details>`; }).join('');
    const e = evs.map((ev, k) => `<div class="r75ev"><b>${esc(ev.title || '问号事件 ' + (k + 1))}</b>${(ev.opts || []).map(o => `<p>选项 ${o.n}${o.sins && o.sins.length ? `（${esc(o.sins.join('、'))}检定）` : ''}：${esc(o.what || '')}${o.deadly ? ' <span class="warn">有危险</span>' : ''}</p>`).join('')}</div>`).join('');
    const curBoss = activeBoss && bosses.some(b2 => b2.id === activeBoss) ? activeBoss : '';
    const b = bosses.map(en => `<button type="button" class="r75boss${curBoss === en.id ? ' on' : ''}" data-r75-boss="${esc(en.id)}" title="查看 ${esc(en.cn)} 的抗性与技能">${en.img ? `<img src="${esc(en.img)}" alt="" loading="lazy">` : ''}<span>${esc(en.cn)}</span></button>`).join('');
    return `<div class="r75info"><div class="r75row"><b>${esc(n)}</b><button type="button" class="r75more" data-r75-info="">收起详情</button></div>
      <div class="r75infoBody">${img ? `<img class="r75infoCover" src="${esc(img)}" alt="">` : ''}<div>
        <p>出现楼层：${r.length === 2 ? (r[0] === r[1] ? `第 ${r[0]} 层` : `第 ${r[0]}–${r[1]} 层`) : '未知'}</p>
        ${kn && kn.combat || W.MD_PACK_COPY?.[n]?.combat ? `<p>战斗：${esc(kn && kn.combat || W.MD_PACK_COPY[n].combat)}</p>` : ''}
        <p><b>可能的 Boss</b>${bosses.length ? '<small class="minor">　点头像看抗性与技能</small>' : '<span class="minor">　资料还没有收录</span>'}</p>${b ? `<div class="r75bosses">${b}</div>` : ''}${curBoss ? bossDetailHTML(curBoss) : ''}
        <p><b>专属饰品</b>${gifts.length ? '' : '<span class="minor">　这个卡包没有专属饰品</span>'}</p>${g}
        <p><b>问号事件</b>${evs.length ? '' : `<span class="minor">　${noEv ? '这个卡包没有专属问号事件' : '这个卡包的事件资料还没有收录'}</span>`}</p>${e}
      </div></div></div>`;
  }

  // ===== 分享码：R80 起是 S7H5A…（见 encode）；旧的 MD1–MD4-<base64url> 仍可导入。第一个字节 1＝未压缩，2＝压缩，取短的 =====
  const vPush = (a, n) => { while (n > 127) { a.push((n & 127) | 128); n = Math.floor(n / 128); } a.push(n); };
  const sPush = (a, s) => { const b = new TextEncoder().encode(s || ''); vPush(a, b.length); for (const x of b) a.push(x); };
  function pack(g) {
    const a = []; sPush(a, g.title);
    g.team.forEach(v => vPush(a, v + 1)); g.pos.forEach(p => vPush(a, p)); g.up.forEach(u => vPush(a, u));
    g.ego.forEach(list => { vPush(a, list.length); list.forEach(x => vPush(a, x)); });
    g.floors.forEach(f => { vPush(a, f.p.length); f.p.forEach(x => vPush(a, x)); });
    g.adv.forEach(l => { vPush(a, l.length); l.forEach(x => vPush(a, x)); });
    const allZero = g.star.every(v => v === 0), allFull = g.star.every(v => v === 3);
    vPush(a, allZero ? 0 : allFull ? 1 : 2);
    if (!allZero && !allFull) g.star.forEach(v => vPush(a, v));
    vPush(a, g.init);
    vPush(a, g.gifts.length); g.gifts.forEach(x => vPush(a, x));
    vPush(a, g.floors.reduce((m, f, i) => f.e ? m + 2 ** i : m, 0)); // R80（格式 5）：哪几层加了“可选：经济卡包”
    const notes = g.floors.map(f => f.n);
    // R141：换技能接在备注后面；旧版本读完备注就停，照样能导入，只是没有换技能
    const sk = g.sk || [], skn = g.skn || [], hasSkn = skn.some(Boolean), hasSk = sk.some(Boolean) || hasSkn;
    if (hasSk || notes.some(Boolean)) notes.forEach(n => sPush(a, n));
    if (hasSk) for (let s = 0; s < 12; s++) vPush(a, sk[s] ? +sk[s][0] * 7 + +sk[s][1] + 1 : 0);
    if (hasSkn) for (let s = 0; s < 12; s++) sPush(a, skn[s]); // R143：换技能备注
    return new Uint8Array(a);
  }
  function unpack(u, ver) {
    let i = 0; const vGet = () => { let n = 0, m = 1, b; do { if (i >= u.length) throw Error('短'); b = u[i++]; n += (b & 127) * m; m *= 128; } while (b & 128); return n; };
    const sGet = () => { const L = vGet(); if (i + L > u.length) throw Error('短'); const s = new TextDecoder().decode(u.slice(i, i + L)); i += L; return s; };
    const g = blank(); g.title = sGet();
    for (let s = 0; s < 12; s++) g.team[s] = vGet() - 1;
    if (ver >= 2) { for (let s = 0; s < 12; s++) g.pos[s] = vGet(); for (let s = 0; s < 12; s++) g.up[s] = vGet();
      for (let s = 0; s < 12; s++) { const k = vGet(); for (let j = 0; j < k; j++) g.ego[s].push(vGet()); } }
    for (let f = 0; f < FLOORS; f++) { const k = vGet(); for (let j = 0; j < k; j++) g.floors[f].p.push(vGet()); }
    if (ver >= 3) for (let f = 0; f < g.adv.length; f++) { const k = vGet(); for (let j = 0; j < k; j++) g.adv[f].push(vGet()); }
    if (ver >= 4) {
      const sm = vGet();
      if (sm === 1) g.star.fill(3);
      else if (sm === 2) for (let s = 0; s < 10; s++) g.star[s] = vGet();
      g.init = vGet();
      const gk = vGet(); for (let j = 0; j < gk; j++) g.gifts.push(vGet());
    }
    if (ver >= 5) { const em = vGet(); for (let f = 0; f < FLOORS; f++) g.floors[f].e = !!(Math.floor(em / 2 ** f) % 2); }
    if (i < u.length) for (let f = 0; f < FLOORS; f++) g.floors[f].n = sGet();
    if (i < u.length) for (let s = 0; s < 12; s++) { const v = vGet() - 1; if (v >= 0) { const x = Math.floor(v / 7), y = v % 7; g.sk[s] = `${x}${y}${6 - x - y}`; } }
    if (i < u.length) for (let s = 0; s < 12; s++) g.skn[s] = sGet();
    if (ver === 1) delete g.pos; // 旧分享码没有站位字段
    return fix(g);
  }
  const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  const pipe = async (u, Stream) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer());
  // R80：新分享码 S<上场人数>H<后台人数>A<只有数字和字母>，例如 S7H5A3kZ…：没有中文、没有“-”“_”，聊天软件不会在中间断行；
  //      开头一眼看出上场 / 后台几人，导入后再数一遍，对不上就提示。A＝格式版本（＝MD4 再加经济卡包层），以后改格式换成 B、C…
  const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const to62 = u => { let n = 0n; for (const b of u) n = n * 256n + BigInt(b); let s = ''; while (n > 0n) { s = B62[Number(n % 62n)] + s; n /= 62n; } return s || '0'; };
  const from62 = s => { let n = 0n; for (const c of s) { const k = B62.indexOf(c); if (k < 0) throw Error('分享码里有不认识的字'); n = n * 62n + BigInt(k); } const a = []; while (n > 0n) { a.unshift(Number(n & 255n)); n >>= 8n; } return Uint8Array.from(a); };
  const counts = g => { let on = 0, back = 0; g.team.forEach((v, s) => { if (v < 0) return; const p = g.pos[s]; if (p >= 1 && p <= ONFIELD) on++; else if (p === BACKUP) back++; }); return { on, back }; };
  let decodeWarn = ''; // 导入时人数对不上的提示
  async function encode(g) {
    const raw = pack(g); let best = Uint8Array.of(1, ...raw);
    try { if (W.CompressionStream) { const z = await pipe(raw, CompressionStream); if (z.length + 1 < best.length) best = Uint8Array.of(2, ...z); } } catch {}
    const c = counts(g); return `S${c.on}H${c.back}A${to62(best)}`;
  }
  const whyBad = err => /[\u4e00-\u9fff]/.test(err.message) && err.message !== '短' ? err.message : '分享码不完整，可能没复制全';
  async function decode(code) {
    const s = String(code || '').replace(/\s+/g, ''); decodeWarn = '';
    let ver, u, want = null, m = s.match(/S(\d{1,2})H(\d{1,2})A([0-9A-Za-z]+)/);
    if (m) { ver = 5; want ={ on: +m[1], back: +m[2] }; u = from62(m[3]); }
    else { if (/S\d{1,2}H\d{1,2}[B-Z][0-9A-Za-z]/.test(s)) throw Error('分享码版本比较新，请更新工具'); if (/S\d{1,2}H\d{1,2}/.test(s)) throw Error('短');
      m = s.match(/MD([1234])-([A-Za-z0-9_-]+)/); if (!m) throw Error('不是分享码'); ver = +m[1]; u = unb64(m[2]); } // 旧格式仍可导入
    let g;
    if (u[0] === 1) g = unpack(u.slice(1), ver);
    else if (u[0] === 2) { if (!W.DecompressionStream) throw Error('这个浏览器打不开压缩过的分享码'); g = unpack(await pipe(u.slice(1), DecompressionStream), ver); }
    else throw Error('短');
    if (want) { const c = counts(g); if (c.on !== want.on || c.back !== want.back) decodeWarn = `注意：分享码写的是上场 ${want.on} 人、后台 ${want.back} 人，导入后是上场 ${c.on} 人、后台 ${c.back} 人，可能没复制全，或者对方的工具版本不同，请和对方核对。`; }
    return g;
  }

  // ===== 从内置攻略复制底稿：队伍（阵容第一套）＋ 全满星光 / 初始关键词 ＋ 默认 15 层路线 =====
  const builtinTeams = () => { const C = W.MD_ROUTE_CHECK; if (!C || !C.teams) return [];
    return C.teams().map(id => { const o = document.querySelector(`option[value="${id}"]`); return [id, o ? o.textContent.trim() : id]; }); };
  function copyBuiltin(id) {
    const C = W.MD_ROUTE_CHECK, g = blank(), wk = s => String(s || '').normalize('NFC').replace(/::\s+/g, '::').replace(/\s+/g, ' ').trim(), byWiki = new Map(IDS.map((x, i) => [wk(x && x[2]), i]));
    const L = (W.MD_TEAM_LINEUPS || {})[id];
    if (L) { const v = Object.values(L.variants || {})[0] || {}; let pos = 1;
      for (const [key] of v.members || []) { const w = L.ids && L.ids[key] && L.ids[key].wiki, x = byWiki.get(wk(w)); if (x == null) continue; const s = IDS[x][0]; if (g.team[s] >= 0) continue; g.team[s] = x; g.pos[s] = pos <= ONFIELD ? pos++ : BACKUP; } }
    g.star.fill(3);
    const S = (W.MD_SOLO_TEAMS || {})[id];
    const iniStr = (S && S.initial && S.initial[0]) || (id === 'burnVideo' ? '烧伤' : id === 'wedgeVideo' ? '呼吸' : '震颤');
    const iniIdx = INIT_KWS.findIndex(k => iniStr.includes(k));
    if (iniIdx >= 0) g.init = iniIdx + 1;
    const plan = C.plan(id, []);
    plan.forEach((n, i) => { if (!n || i >= FLOORS) return; const x = PACKS.findIndex(p => nk(p) === nk(n)); if (x >= 0) g.floors[i].p = [x]; else g.floors[i].n = n; });
    const name = (builtinTeams().find(t => t[0] === id) || [])[1] || '';
    g.title = (name + ' 底稿').slice(0, 40);
    return fix(g);
  }

  // ===== 界面：① 队伍 =====
  const portrait = v => { const x = IDS[v], src = x && IMG[x[2]]; return src ? `<img src="${esc(src)}" alt="" loading="lazy">` : '<span class="r75noimg">?</span>'; };
  const posLabel = p => p >= 1 && p <= ONFIELD ? '#' + p : p === BACKUP ? '后台' : '';
  const sinBar = (v, sk = SK0) => { const info = idInfo(v); if (!info) return ''; return `<span class="r75bar">${[...sk].map(Number).map((w, j) => !w ? '' : `<i style="flex:${w};background:${SIN_COLOR[info.s[j]] || '#777'}" title="${esc(info.s[j] || '')}"></i>`).join('')}</span>`; };
  const egoIcon = x => { const e = egoInfo(x); return e ? `<img class="r75egoIco" src="${esc(e.img)}" alt="${esc(e.cn)}" title="${esc(e.cn)}（${esc(e.risk)}）" loading="lazy">` : ''; };
  function sinnerCell(name, s) {
    const v = guide.team[s];
    const selected = ui.sinner === s, set = v >= 0, pos = guide.pos[s];
    const badge = set ? posLabel(pos) || '不上场' : '未选';
    return `<button type="button" class="r75sin${set ? ' set' : ''}${pos === BACKUP ? ' back' : ''}${selected ? ' open' : ''}" data-r75-sin="${s}">
      <span class="r75pic${set ? '' : ' empty'}">${set ? portrait(v) + sinBar(v, skOf(guide, s)) : '＋'}</span>
      <span class="cgName"><strong>${esc(name)}</strong><small class="cgBadge">${badge}</small></span>
      ${set ? `<span class="r75idName">${esc(IDS[v][1])}</span>
      <span class="r75egos">${guide.up[s] ? `<b>${guide.up[s] === 4 ? 'IV' : 'III'}</b>` : ''}${guide.ego[s].map(egoIcon).join('') || (pos === BACKUP ? '只算被动' : '')}</span>` : ''}
    </button>`;
  }
  // R141：换技能总表（只列上场的人）。推荐只用作者讲过的（skill-picks.js），没讲过就写明
  const skKey = s => String(s || '').normalize('NFC').replace(/::\s+/g, '::').replace(/\s+/g, ' ').trim();
  let skMap = null;
  const skPick = v => { if (!skMap) skMap = new Map(Object.entries(W.MD_SKILL_PICKS || {}).map(([k, x]) => [skKey(k), x])); return IDS[v] ? skMap.get(skKey(IDS[v][2])) : null; };
  const skField = g => g.team.map((v, s) => s).filter(s => g.team[s] >= 0 && g.pos[s] >= 1 && g.pos[s] <= ONFIELD).sort((a, b) => g.pos[a] - g.pos[b]);
  // R143：颜色条＋文字（一技能 ×1　三技能 ×5），不再写 105 这种代码
  const SKC = '一二三';
  const skSay = c => { if (c === SK0) return '默认'; if (c === '006') return '三技能全换'; const k = [0, 1, 2].filter(j => +c[j]); return k.map(j => `<span>${SKC[j]}${k.length < 3 ? '技能' : ''} ×${c[j]}</span>`).join(' '); };
  const skBar = (v, c) => { const info = idInfo(v) || { s: [] }; return `<span class="skBar">${[...c].map((n, j) => +n ? `<i style="flex:${n};background:${SIN_COLOR[info.s[j]] || '#777'}"></i>` : '').join('')}</span>`; };
  const skSum = (g, s) => `<span class="skSum">${skBar(g.team[s], skOf(g, s))}<span class="skSay">${skSay(skOf(g, s))}</span></span>`;
  let skNames = null;
  const skName = v => { if (!skNames) skNames = new Map(Object.entries(W.MD_SKILL_NAMES || {}).map(([k, x]) => [skKey(k), x])); return IDS[v] && skNames.get(skKey(IDS[v][2])) || []; };
  const skWho = (g, s) => `${portrait(g.team[s])}<span class="skWho"><b>${esc(SIN[s])}</b><small>${esc(String(IDS[g.team[s]][1]).replace(/^高级定制::/, ''))}</small></span>`;
  function skillsHTML() {
    const list = skField(guide), head = '<div class="cgHead"><strong>换技能</strong><small>点开一个人来改，每人共 6 个技能</small></div>';
    if (!list.length) return head + '<p class="minor">先选好上场的人格。</p>';
    return head + list.map(s => { const v = guide.team[s], cur = skOf(guide, s), on = ui.sk === s, info = idInfo(v) || { s: [] };
      const row = `<button type="button" class="skRow skHead" data-r75-skopen="${s}" aria-expanded="${on}">${skWho(guide, s)}${skSum(guide, s)}<span class="skCh" aria-hidden="true">›</span></button>`;
      if (!on) return `<div class="skItem">${row}${guide.skn[s] ? `<p class="skNote">${esc(guide.skn[s])}</p>` : ''}</div>`;
      const nm = skName(v), pk = skPick(v), plans = new Map();
      for (const t of (pk && pk.p) || []) { const w = t.split(' '), cs = w.filter(x => /^\d{3}$/.test(x)), l = w.filter(x => !cs.includes(x)).join(' '); for (const c of cs) plans.set(c, plans.has(c) ? plans.get(c) + ' / ' + l : l); }
      const lines = [0, 1, 2].map(j => `<div class="skLine"><i class="skDot" style="background:${SIN_COLOR[info.s[j]] || '#777'}" title="${esc(info.s[j] || '')}"></i><span class="skT">${SKC[j]}技能<small>${esc(nm[j] || '')}</small></span><span class="skStep"><button type="button" data-r75-skstep="${s}:${j}:-1" aria-label="${SKC[j]}技能减一个"${+cur[j] ? '' : ' disabled'}>−</button><b>${cur[j]}</b><button type="button" data-r75-skstep="${s}:${j}:1" aria-label="${SKC[j]}技能加一个"${+cur[j] < 6 ? '' : ' disabled'}>＋</button></span></div>`).join('');
      return `<div class="skItem open">${row}<div class="skEd">${lines}${cur !== SK0 ? `<button type="button" class="r75link" data-r75-sk="${s}:${SK0}">恢复默认</button>` : ''}
        <input type="text" class="skNoteIn" data-r75-skn="${s}" maxlength="${SKN}" aria-label="${esc(SIN[s])}换技能备注" placeholder="备注：为什么这样换、什么时候换" value="${esc(guide.skn[s])}">
        ${plans.size ? `<div class="skRec"><p>作者推荐</p>${[...plans].map(([c, l]) => `<button type="button" class="skPlan${c === cur ? ' on' : ''}" data-r75-sk="${s}:${c}">${skBar(v, c)}<span class="skSay">${skSay(c)}</span><small>${esc(l)}</small></button>`).join('')}${pk.tip ? `<p>${esc(pk.tip)}</p>` : ''}</div>` : ''}</div></div>`; }).join('');
  }
  // 开局“玩法”页和每层“商店”页：只列要换的人（或写了备注的人）
  function skillsView(g, small) {
    const all = skField(g), list = all.filter(s => g.sk[s] || g.skn[s]);
    if (!list.length) return small ? '' : '<div class="r77box skView"><b class="r77h">换技能</b><p class="minor">还没设置。</p><button type="button" data-r77-go="skill">设置换技能</button></div>';
    return `<${small ? 'section class="r29sec skView small"' : 'div class="r77box skView"'}><b${small ? '' : ' class="r77h"'}>换技能 <small>在商店换成这样</small></b>${list.map(s => `<div class="skItem"><div class="skRow">${skWho(g, s)}${skSum(g, s)}</div>${g.skn[s] ? `<p class="skNote">${esc(g.skn[s])}</p>` : ''}</div>`).join('')}${list.length < all.length ? '<p class="minor">其他人没写，保持默认。</p>' : ''}${small ? '</section>' : '<button type="button" data-r77-go="skill">修改换技能</button></div>'}`;
  }
  function statsHTML() {
    const t = teamStats();
    const missing = SINS.filter(k => t.cost[k] && !t.prod[k]);
    const kw = KWS.filter(k => t.kwOn[k]).map(k => `<span>${k} ×${t.kwOn[k]}</span>`);
    return `<section class="r75stats"><div class="cgHead"><strong>队伍属性</strong><small>上场 ${t.on} · 后台 ${t.back}</small></div>
      <table class="cgCosts"><thead><tr><th>罪孽</th>${SINS.map(k => `<th><i style="background:${SIN_COLOR[k]}"></i>${k}</th>`).join('')}</tr></thead>
      <tbody><tr><th>技能</th>${SINS.map(k => `<td>${t.prod[k]}</td>`).join('')}</tr>
      <tr><th>EGO 消耗</th>${SINS.map(k => `<td>${t.cost[k] || '—'}</td>`).join('')}</tr></tbody></table>
      ${missing.length ? `<p class="r75lack">缺少技能来源　${missing.join('、')}</p>` : ''}
      <div class="cgTags">上场体系 ${kw.join('') || '暂无'}</div></section>`;
  }
  function pickHTML() {
    const s = ui.sinner; if (s < 0) return ''; const v = guide.team[s];
    const tabs = `<div class="r75tabs"><button type="button" class="${ui.tab === 'id' ? 'on' : ''}" data-r75-tab="id">选人格和站位</button><button type="button" class="${ui.tab === 'ego' ? 'on' : ''}" data-r75-tab="ego">选 EGO${guide.ego[s].length ? ' · ' + guide.ego[s].length : ''}</button></div>`;
    let body;
    if (ui.tab === 'ego') {
      const mine = EGOS.map((e, i) => [i, e]).filter(([, e]) => e[0] === s).map(([i]) => [i, egoInfo(i)]).filter(([, e]) => e);
      body = RISKS.map(r => { const list = mine.filter(([, e]) => e.risk === r); if (!list.length) return '';
        return `<div class="r75egoRow"><span class="r75risk">${r}</span><div>${list.map(([i, e]) => { const on = guide.ego[s].includes(i);
          return `<button type="button" class="r75ego${on ? ' on' : ''}" data-r75-ego="${i}">${e.img ? `<img src="${esc(e.img)}" alt="" loading="lazy">` : ''}<span>${esc(e.cn)}<small><i style="color:${SIN_COLOR[e.sin] || 'inherit'}">${esc(e.sin)}</i>${Object.entries(e.cost || {}).map(([k, n]) => ` ${esc(k)}${n}`).join('')}</small></span></button>`; }).join('')}</div></div>`; }).join('')
        + '<p class="minor">每个等级最多选 1 个，可以不选；再点一次取消。</p>';
    } else {
      const all = IDS.map((x, i) => [i, x]).filter(([, x]) => x[0] === s), f = idFilter(), list = f ? all.filter(([i]) => f(i) || i === v) : all;
      const posBtns = [0, 1, 2, 3, 4, 5, 6, 7, BACKUP].map(p => `<button type="button" class="${guide.pos[s] === p ? 'on' : ''}" data-r75-pos="${p}">${p === 0 ? '不上场' : posLabel(p)}</button>`).join('');
      const upBtns = [[0, '不写'], [3, 'III'], [4, 'IV']].map(([u, l]) => `<button type="button" class="${guide.up[s] === u ? 'on' : ''}" data-r75-upl="${u}">${l}</button>`).join('');
      body = `<div class="cgControls">
        ${v >= 0 ? `<details class="cgOption" name="cgOption"><summary>站位　${posLabel(guide.pos[s]) || '不上场'}</summary>
          <div class="r75opts"><div>${posBtns}</div><small>占位时互换，后台只提供支援被动。</small><button type="button" data-r75-offall>全部不上场</button></div></details>
          <details class="cgOption" name="cgOption"><summary>几破　${['不写','','','III','IV'][guide.up[s]]}</summary><div class="r75opts"><div>${upBtns}</div><small>不写表示不指定突破等级。</small></div></details>` : ''}
        <button type="button" data-r75-id="-1">不选</button></div>
        ${f ? `<small>符合筛选或已选　${list.length} / ${all.length}</small>` : ''}
        <div class="r75ids">${list.map(([i, x]) => `<button type="button" class="r75id${v === i ? ' on' : ''}" data-r75-id="${i}">${portrait(i)}<span>${esc(x[1])}</span>${sinBar(i)}</button>`).join('')}</div>
        ${v >= 0 ? `
        ${W.MD_ATLAS_VIEW && W.MD_ATLAS_VIEW.byWiki(IDS[v][2]) ? `<button type="button" class="r75atlasBtn" data-r75-atlas="${v}">${ui.atlas === v ? '收起技能' : '看技能'}</button>` : ''}
        ${ui.atlas >= 0 && ui.atlas === v ? W.MD_ATLAS_VIEW.render(IDS[v][2], { cn: IDS[v][1] }, '', esc) : ''}` : ''}`;
    }
    return `<div class="r75pick"><div class="r75row"><b>${esc(SIN[s])}</b><button type="button" class="r75more" data-r75-sin="${s}">收起</button></div>${tabs}${body}</div>`;
  }
  // R80：像 wiki 一样按体系找人格（勾几个就只留同时有这些体系的），可再加“只看我有的”（阵容页“我的人格”）
  const ownSet = () => { try { return new Set(JSON.parse(localStorage.getItem('md-gamebar-overlay-r12') || '{}').r39Own || []); } catch { return new Set(); } };
  const idFilter = () => { if (!ui.kwf.length && !ui.own) return null; const own = ui.own ? ownSet() : null;
    return i => { const k = (idInfo(i) && idInfo(i).k) || []; return ui.kwf.every(x => k.includes(x)) && (!own || own.has(IDS[i][2])); }; };
  function kwFilterHTML() {
    const f = idFilter(), chips = KWS.map(k => `<button type="button" class="${ui.kwf.includes(k) ? 'on' : ''}" data-r75-kwf="${k}">${k}</button>`).join('');
    let res = '';
    if (f) { const hits = IDS.map((x, i) => [i, x]).filter(([i]) => f(i)).sort((a, b) => a[1][0] - b[1][0]);
      const noOwn = ui.own && !ownSet().size;
      res = `<p class="minor">${noOwn ? '还没登记拥有的人格：先在阵容页点“我的人格”登记。' : `找到 ${hits.length} 个，点一下就放进队伍。`}</p>
        <div class="r75ids r75kwres">${hits.map(([i, x]) => `<button type="button" class="r75id${guide.team[x[0]] === i ? ' on' : ''}" data-r75-any="${i}">${portrait(i)}<span><small>${esc(SIN[x[0]])}</small>${esc(x[1])}</span>${sinBar(i)}</button>`).join('')}</div>`; }
    return `<div class="r75kwf"><div class="r75row"><b>按体系找人格</b>${chips}<button type="button" class="${ui.own ? 'on' : ''}" data-r75-own>只看我有的</button>${f ? '<button type="button" class="r75link" data-r75-kwf="">清空</button>' : ''}</div>${res}</div>`;
  }
  function rosterHeading() {
    const c = counts(guide);
    return `<strong>阵容　${guide.team.filter(v => v >= 0).length}/12</strong><small>上场 ${c.on} · 后台 ${c.back}</small>
      <button type="button" data-r75-offall ${guide.pos.some(Boolean) ? '' : 'disabled'}>全部不上场</button>`;
  }
  const teamHTML = () => `${kwFilterHTML()}<div class="cgHead cgRoster">${rosterHeading()}</div>
    <div class="r75sins">${SIN.map(sinnerCell).join('')}</div><div class="cgEditor">${pickHTML()}</div><section class="r75skills">${skillsHTML()}</section>${statsHTML()}`;
  // 保留筛选列表和未变动的头像节点，避免重新加载后丢失滚动位置。
  function refreshTeam(root, saveEdit = true) {
    if (saveEdit) { ui.code = ''; save(); }
    const grid = root.querySelector('.r75sins');
    const height = root.scrollTop;
    const count = guide.team.filter(v => v >= 0).length;
    root.querySelector('[data-r75-step="team"] small').textContent = count + '/12';
    root.querySelector('[data-r75-step="share"] small').textContent = ui.code ? ui.code.length + '字' : '导入/导出';
    root.querySelector('.cgRoster').innerHTML = rosterHeading();
    const row = document.createElement('template');
    row.innerHTML = SIN.map(sinnerCell).join('');
    [...row.content.children].forEach((cell, i) => {
      if (!cell.isEqualNode(grid.children[i])) grid.children[i].replaceWith(cell);
    });
    root.querySelectorAll('[data-r75-any]').forEach(el => el.classList.toggle('on', guide.team.includes(+el.dataset.r75Any)));
    root.querySelector('.cgEditor').innerHTML = pickHTML();
    const fa = document.activeElement, fk = fa && fa.closest && fa.closest('.r75skills') && ['r75Skopen', 'r75Skstep', 'r75Sk'].find(k => fa.dataset[k] != null), fv = fk && fa.dataset[fk];
    root.querySelector('.r75skills').innerHTML = skillsHTML();
    if (fk) [...root.querySelectorAll('.r75skills button')].find(b => b.dataset[fk] === fv && !b.disabled)?.focus({ preventScroll: true });
    root.querySelector('.r75stats').outerHTML = statsHTML();
    root.scrollTop = height;
  }

  const STAR_PRESETS = [['full', '全满 930', () => Array(10).fill(3)], ['lite', '省星光 330', () => [3, 3, 0, 0, 3, 0, 0, 0, 0, 3]], ['zero', '不写', () => Array(10).fill(0)]];
  const starPts = arr => arr.reduce((s, lv, i) => s + (STARS[i] ? STARS[i][1] * lv : 0), 0);
  const OBS_TIERS = new Set(['I', 'II', 'III']);
  const OBS_COST = [0, 70, 160, 270];
  const HOT_OBS = ['贵宾卡', '锐利的针与线', '金瓮', '探戈鸡酱料', '赤红纠缠的蜘蛛巢', '紧急授予型搜查官徽章', '宅邸模型八音盒', '翼形蜡烛', '山茶花枝', '破碎的眼镜', '灰色星座的加护', '鬼附鞋', '冰封的哀嚎', '可用之处已尽，郁积的憎恶', '红色流苏', '血红鬃毛', '灰色大衣', '归途', '翻新的商品', '预约优惠券', '四叶草', '白色领巾', '黑色三角帽', '红领带', '精神屏蔽力场'];
  const HOT_RANK = Object.fromEntries(HOT_OBS.map((n, i) => [n, i]));
  const GIFT_ALIAS = { '贵宾卡': '黑卡 经济', '锐利的针与线': '针线 针与线', '脏污的针与线': '针线', '探戈鸡酱料': '鸡酱', '赤红纠缠的蜘蛛巢': '蜘蛛巢', '紧急授予型搜查官徽章': '徽章 时杀徽章', '宅邸模型八音盒': '八音盒', '翼形蜡烛': '蜡烛', '山茶花枝': '花枝', '破碎的眼镜': '眼镜', '灰色大衣': '大衣', '蒙蔽心扉的红布': '红布' };
  const isObsGift = x => { const cn = GIFTS[x], d = giftInfo(cn); return !!(d && OBS_TIERS.has(d.tier) && d.type !== '诅咒饰品' && d.type !== '旧版/其他' && !d.recipe && !/残影$/.test(cn)); };
  function giftResultsHTML() {
    const kws = teamKws(), iniKw = guide.init ? INIT_KWS[guide.init - 1] : '';
    const recKws = [...new Set([...(KWS.includes(iniKw) ? [iniKw] : []), ...kws])];
    const gq = nk(ui.gq), matches = [];
    for (let x = 0; x < GIFTS.length; x++) {
      if (!isObsGift(x)) continue;
      const cn = GIFTS[x], d = giftInfo(cn) || {}, kw = d.keyword || '';
      if (gq) {
        if (!nk(cn).includes(gq) && !nk(kw || '通用').includes(gq) && !nk(GIFT_ALIAS[cn] || '').includes(gq)) continue;
      } else if (ui.gkw === 'hot') {
        if (HOT_RANK[cn] == null) continue;
      } else if (ui.gkw === 'rec') {
        if (recKws.length && !recKws.includes(kw) && kw) continue;
      } else if (ui.gkw === '通用') {
        if (kw) continue;
      } else if (ui.gkw !== 'all' && kw !== ui.gkw) continue;
      matches.push([x, cn, d]);
    }
    matches.sort((a, b) => {
      const ra = HOT_RANK[a[1]] != null ? HOT_RANK[a[1]] : 9999;
      const rb = HOT_RANK[b[1]] != null ? HOT_RANK[b[1]] : 9999;
      return ra !== rb ? ra - rb : a[0] - b[0];
    });
    const shown = ui.giftAll ? matches : matches.slice(0, 36);
    const giftGrid = shown.map(([x, cn, d]) => {
      const on = guide.gifts.includes(x), im = giftImg(cn), full = !on && guide.gifts.length >= 3;
      const meta = [d.tier ? d.tier + '级' : '', d.keyword || '通用'].filter(Boolean).join(' · ');
      return `<button type="button" class="r75giftBtn${on ? ' on' : ''}${full ? ' full' : ''}" data-r75-gift="${x}" title="${on ? '点击取消' : full ? '最多选 3 个起始饰品' : '点击添加到起始饰品'}">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : '<span class="r75noimg">?</span>'}<span><b>${esc(cn)}</b>${meta ? `<small>${esc(meta)}</small>` : ''}</span><em>${on ? '✓' : '+'}</em></button>`;
    }).join('');
    return `<div class="r75giftPickGrid">${giftGrid || '<span class="minor">没有符合条件的饰品</span>'}</div>
      ${!ui.giftAll && matches.length > 36 ? `<p class="minor">共找到 ${matches.length} 个，当前显示前 36 个（常用排前），<button type="button" class="r75link" data-r75-gift-all="1">展开全部 ${matches.length} 个</button></p>` : ''}`;
  }
  function openingHTML() {
    const pts = starPts(guide.star), cnt = guide.star.filter(v => v > 0).length;
    const isFull = guide.star.every(v => v === 3), isZero = guide.star.every(v => v === 0);
    const isLite = guide.star.every((v, i) => v === STAR_PRESETS[1][2]()[i]);
    const presetOn = k => (k === 'full' && isFull) || (k === 'lite' && isLite) || (k === 'zero' && isZero);
    const starBtns = STAR_PRESETS.map(([k, lb]) => `<button type="button" class="${presetOn(k) ? 'on' : ''}" data-r75-star-mode="${k}">${lb}</button>`).join('');
    const starList = ui.starOpen ? `<div class="r75starGrid">${STARS.map(([nm, c, ds], i) => `<div class="r75starItem"><span><b>${esc(nm)}</b><small>${esc(ds)} · ${c}/级</small></span><div>${[0, 1, 2, 3].map(lv => `<button type="button" class="${guide.star[i] === lv ? 'on' : ''}" data-r75-star="${i}:${lv}">${lv === 0 ? '0' : ['I', 'II', 'III'][lv - 1]}</button>`).join('')}</div></div>`).join('')}</div>` : '';
    const iniKw = guide.init ? INIT_KWS[guide.init - 1] : '';
    const initHtml = `<div class="r75initPills"><button type="button" class="${!guide.init ? 'on' : ''}" data-r75-init="0">不写（不指定）</button>${INIT_KWS.map((kw, i) => `<button type="button" class="${guide.init === i + 1 ? 'on' : ''}" data-r75-init="${i + 1}">${esc(kw)}</button>`).join('')}</div>`;
    const pickedHtml = guide.gifts.map(x => { const cn = GIFTS[x], d = giftInfo(cn) || {}, im = giftImg(cn);
      return `<button type="button" class="r75giftChip" data-r75-gift="${x}" title="点一下取消">${im ? `<img src="${esc(im)}" alt="">` : ''}<span>${esc(cn)}${d.tier ? ` <small>${esc(d.tier)}级</small>` : ''}</span><em>×</em></button>`; }).join('');
    const kwChips = [['rec', '★ 本队相关'], ['hot', '★ 常用观测'], ['通用', '通用'], ['all', '全部'], ...INIT_KWS.map(k => [k, k])].map(([k, lb]) => `<button type="button" class="${ui.gkw === k ? 'on' : ''}" data-r75-gkw="${k}">${esc(lb)}</button>`).join('');
    const obsCost = OBS_COST[guide.gifts.length] || 0;
    return `<div class="r75openSec">
      <div class="r75openBlock"><div class="r75row"><b>星光加护</b><span class="minor">共 ${pts} 星光 · 已点 ${cnt}/10 项</span><button type="button" class="r75more" data-r75-star-open="1">${ui.starOpen ? '收起逐项' : '逐项调整'}</button></div><div class="r75presetRow">${starBtns}</div>${starList}</div>
      <div class="r75openBlock"><div class="r75row"><b>初始关键词</b><span class="minor">${iniKw ? '已选：' + iniKw : '没选'}</span></div>${initHtml}</div>
      <div class="r75openBlock"><div class="r75row"><b>起始 / 观测饰品</b><span class="minor">已选 ${guide.gifts.length}/3${obsCost ? ` · 需 ${obsCost} 星光` : ''}${guide.gifts.length >= 3 ? '（已满，点已选取消）' : ''}</span><button type="button" class="r75more" data-r75-gift-open="1">${ui.giftOpen ? '收起饰品库' : '选饰品'}</button></div>
        ${pickedHtml ? `<div class="r75giftPicked">${pickedHtml}</div>` : '<p class="minor">还没选，点右上“选饰品”可从 I–III 级饰品里挑最多 3 个。</p>'}
        ${ui.giftOpen ? `<p class="minor">只列能开局观测的 I–III 级饰品。</p><div class="r75kwRow">${kwChips}</div>
        <input type="search" class="r75gq" placeholder="搜饰品名、体系或俗称" value="${esc(ui.gq)}">
        <div class="r75giftResults">${giftResultsHTML()}</div>` : ''}
      </div></div>`;
  }

  // ===== 界面：③ 卡包 =====
  const packChip = (x, k, fl) => `<span class="r75chip${k ? '' : ' first'}"><button type="button" class="r75chipName" data-r75-info="${fl}:${x}" title="看详情">${packImg(PACKS[x]) ? `<img src="${esc(packImg(PACKS[x]))}" alt="" loading="lazy">` : ''}<span>${packLabel(PACKS[x])}</span></button><em>${k ? '备选 ' + k : '首选'}</em>${k ? `<button type="button" title="设为首选" aria-label="设为首选" data-r75-top="${fl}:${x}">↑</button>` : ''}<button type="button" title="去掉" aria-label="去掉" data-r75-del="${fl}:${x}">×</button></span>`;
  function firstPackCardHTML(i, x) {
    const n = PACKS[x], img = packImg(n), bosses = packBosses(n), gifts = packGifts(n);
    return `<div class="r75firstCard">
      <button type="button" class="r75firstCover" data-r75-info="${i}:${x}" title="看详情">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : '<span class="r75noimg">?</span>'}</button>
      <div class="r75firstBody">
        <div class="r75firstTitle"><span class="r75firstTag">首选</span><b>${packLabel(n)}</b></div>
        ${bosses.length ? `<p class="r75firstMeta">Boss：${esc(bosses.map(b => b.cn).join('、'))}</p>` : ''}
        ${gifts.length ? `<div class="r75firstGifts">${giftIcons(gifts)}</div>` : ''}
      </div>
      <div class="r75firstActs"><button type="button" data-r75-info="${i}:${x}">详情</button><button type="button" class="r75danger" data-r75-del="${i}:${x}" title="去掉">去掉</button></div>
    </div>`;
  }
  function packCard(i, x, n) {
    const p = guide.floors[i].p, k = p.indexOf(x), img = packImg(n);
    const used = guide.floors.map((f, j) => j !== i && f.p.length && fam(f.p[0]) === fam(x) ? j + 1 : 0).filter(Boolean); // 一局里同一个卡包只会走一次
    return `<div class="r75pk${k === 0 ? ' first' : k > 0 ? ' back' : ''}">
      <button type="button" class="r75pkCover" data-r75-info="${i}:${x}" title="看详情">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : '<span class="r75noimg">?</span>'}${k === 0 ? '<em>首选</em>' : k > 0 ? `<em>备选 ${k}</em>` : ''}</button>
      <span class="r75pkName">${packLabel(n)}</span>${used.length ? `<span class="r75pkUsed">已是第 ${used.join('、')} 层首选</span>` : ''}
      <button type="button" class="r75pkMain" data-r75-first="${i}:${x}">${k === 0 ? '已是首选' : used.length ? '不能重复首选' : '设为首选'}</button>
      <span class="r75pkBtns"><button type="button" data-r75-pk="${i}:${x}">${k > 0 ? '去掉' : k === 0 ? '去掉' : '+备选'}</button><button type="button" data-r75-info="${i}:${x}">详情</button></span></div>`;
  }
  // 制约：进入第 11–15 层时选；做攻略的人自己勾，不给建议（内置建议是按内置队伍写的）
  let advOpen = false;
  function advHTML(i) {
    const fl = i + 1, list = advList(fl); if (!list.length) return '';
    const on = guide.adv[fl - ADV_FROM] || [], pts = on.reduce((s, x) => s + (list[x] ? list[x].points : 0), 0);
    // R77b：默认收起，标题行写已选的制约；点标题展开全部（展开状态记在 advOpen，换层也保持）
    const picked = on.map(x => (list[x] || {}).name).filter(Boolean).join('、');
    return `<details class="r75adv"${advOpen ? ' open' : ''}><summary class="r75row"><b>制约</b><span class="r75advSum">${picked ? esc(picked) : '没选'}</span><span class="r75advPts">本层 ${pts} 分</span><span class="r75advTog">${advOpen ? '收起' : '展开全部'}</span></summary>
      ${list.map((a, x) => `<label class="r75advItem"><input type="checkbox" data-r75-adv="${fl}:${x}"${on.includes(x) ? ' checked' : ''}><span>${esc(a.name)} · ${a.points} 分<small>${esc(a.rule)}</small></span></label>`).join('')}</details>`;
  }
  function packResultsHTML(i) {
    const fl = i + 1, all = floorPacks(fl), q = nk(ui.q);
    const match = ([, n]) => !q || nk(n).includes(q) || nk(W.MD_GAME_PACK_NAME(n)).includes(q) || packGifts(n).some(g => nk(g).includes(q)) || packBosses(n).some(b => nk(b.cn).includes(q));
    const shown = all.filter(match), kws = teamKws();
    // R80e：第 1 层的“经济卡包”排在最前面
    const econ = i === 0 && match([ECON_ID, ECON_NAME]) ? `<p class="r75sec">经济卡包<span class="minor">　想先攒钱时选</span></p><div class="r75packs">${packCard(i, ECON_ID, ECON_NAME)}</div>` : '';
    const rec = kws.length ? shown.filter(([, n]) => packKws(n).some(k => kws.includes(k))) : [];
    const rest = shown.filter(e => !rec.includes(e));
    return `${econ}${rec.length ? `<p class="r75sec">★ 本队体系相关（${kws.map(k => `${esc(k)} 上场 ${teamStats().kwOn[k]} 名`).join(' / ')}）<span class="minor">　卡包专属饰品里有这些体系</span></p><div class="r75packs">${rec.map(([x, n]) => packCard(i, x, n)).join('')}</div>` : ''}
      <p class="r75sec">${rec.length ? '本层其余可用卡包' : '本层可用卡包'}${q ? `<span class="minor">　找到 ${shown.length} 个</span>` : ''}</p>
      <div class="r75packs">${rest.map(([x, n]) => packCard(i, x, n)).join('') || '<span class="minor">没有找到</span>'}</div>`;
  }
  const copyBarHTML = () => { const teams = builtinTeams(); return `<div class="r75copy"><select class="r75copySel" aria-label="选择内置攻略"><option value="">从内置攻略复制底稿…</option>${teams.map(([id, nm]) => `<option value="${esc(id)}"${ui.copy === id ? ' selected' : ''}>${esc(nm)}</option>`).join('')}</select><button type="button" data-r75-copy-base>复制</button></div>`; };
  function floorsHTML() {
    const i = ui.floor, fl = i + 1, f = guide.floors[i], all = floorPacks(fl);
    const strip = guide.floors.map((g, j) => { const a = j + 1 >= ADV_FROM ? (guide.adv[j + 1 - ADV_FROM] || []).length : 0, pn = g.p.length ? PACKS[g.p[0]] : '';
      return `<button type="button" class="${j === i ? 'on' : ''}${g.p.length ? ' done' : ''}" data-r75-fl="${j}" title="${j + 1}层：${packLabel(pn || '未选')}"><span><b>${j + 1}F</b>${a ? `<i class="r75flAdv">制${a}</i>` : ''}</span><small>${pn ? packLabel(pn) : '未选'}</small></button>`; }).join('');
    const noteOpen = ui.note === i || f.n;
    const selHtml = f.p.length
      ? `${firstPackCardHTML(i, f.p[0])}${f.p.length > 1 ? `<div class="r75chips r75backs"><span class="r75backLbl">备选</span>${f.p.slice(1).map((x, k) => packChip(x, k + 1, i)).join('')}</div>` : ''}`
      : `<p class="r75emptySel minor">还没选第 ${fl} 层首选卡包。点下方卡片上的“设为首选”，再按需要加备选。</p>`;
    return `${dupHTML(guide)}<div class="cgNav"><button type="button" data-r75-fl="${i-1}" ${i===0?"disabled":""}>上一层</button><details class="cgLevels"><summary>第 ${fl} 层 · ${packLabel(PACKS[f.p[0]] || '未选')}　换层</summary><div class="r75strip">${strip}</div></details><button type="button" data-r75-fl="${i+1}" ${i===14?"disabled":""}>下一层</button></div>
      <div class="r75floor open">
        <div class="r75row"><b>第 ${fl} 层</b><span class="minor">这一层可能出现 ${all.length} 个卡包</span></div>
        ${selHtml}
        ${noteOpen ? `<input type="text" class="r75note" data-r75-note="${i}" maxlength="120" placeholder="这层的备注，比如：没有首选就拿备选 1" value="${esc(f.n)}">` : `<button type="button" class="r75addNote" data-r75-addnote="${i}">+ 备注</button>`}
        ${advHTML(i)}
        ${ui.info && +ui.info.split(':')[0] === i ? infoHTML(+ui.info.split(':')[1], ui.boss) : ''}
        <input type="search" class="r75q" placeholder="搜卡包名、卡包里的饰品名或 Boss 名" value="${esc(ui.q)}">
        <div class="r75packResults">${packResultsHTML(i)}</div>
      </div>`;
  }

  // 顶部的字号 / 皮肤按钮由主程序处理，这里只在之后重画一次面板（按钮的“开 / 关”跟着变）
  // R108：字号收成一个按钮，点开再选；点别处收起
  document.addEventListener('click', e => { const l = document.querySelector('#r75 .r75fontList'); if (!l) return; const b = e.target.closest && e.target.closest('[data-r75-fontmenu]');
    l.hidden = !(b && l.hidden); l.previousElementSibling.setAttribute('aria-expanded', String(!l.hidden)); });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#r75 [data-r37font],#r75 [data-r67pref]')) setTimeout(() => { if (document.getElementById('r75')) render(); }, 80); });
  document.addEventListener('change', e => { if (e.target.id === 'r66palette') setTimeout(() => { if (document.getElementById('r75')) render(); }, 80); }); // R307：皮肤按钮打开的是主程序同一个配色列表
  const STEP_ORDER = [['team', '① 队伍'], ['open', '② 开局'], ['floors', '③ 卡包'], ['share', '④ 分享']];
  function render() {
    const root = document.getElementById('r75'); if (!root) return;
    const kwY = root.querySelector(".r75kwres")?.scrollTop || 0;
    const y = root.scrollTop, focus = document.activeElement, fSel = focus && focus.matches('.r75q') ? '.r75q' : focus && focus.matches('.r75gq') ? '.r75gq' : null, caret = fSel ? focus.selectionStart : 0;
    const used = guide.team.filter(v => v >= 0).length, floorsSet = guide.floors.filter(f => f.p.length).length, isActive = lib.active === lib.edit;
    const step = STEP_ORDER.some(([k]) => k === ui.step) ? ui.step : 'team';
    const pts = starPts(guide.star);
    const stepMeta = {
      team: `${used}/12`,
      open: `${pts}星${guide.gifts.length ? '·' + guide.gifts.length + '饰' : ''}`,
      floors: `${floorsSet}/15`,
      share: ui.code ? `${ui.code.length}字` : '导入/导出'
    };
    const tabsHtml = `<div class="r75steps" role="tablist">${STEP_ORDER.map(([k, lb]) => `<button type="button" role="tab" aria-selected="${step === k}" class="${step === k ? 'on' : ''}" data-r75-step="${k}"><b>${lb}</b><small>${esc(stepMeta[k])}</small></button>`).join('')}</div>`;
    let pageHtml = '';
    if (step === 'team') {
      pageHtml = `<section class="panelCard"><details class="cgBase"><summary>从内置攻略复制</summary>${copyBarHTML()}</details>${teamHTML()}</section>`;
    } else if (step === 'open') {
      pageHtml = `<section class="panelCard"><b>② 开局加护与起始饰品</b><p>“不写”表示攻略不指定此项。最多选 3 个 I–III 级起始 / 观测饰品。</p>${openingHTML()}</section>`;
    } else if (step === 'floors') {
      pageHtml = `<section class="panelCard r75floorsCard"><b>③ 第 1–15 层卡包</b><p>每层 1 个首选，可加多个备选。</p>${floorsHTML()}</section>`;
    } else {
      pageHtml = `<section class="panelCard r75shareCard"><b>④ 分享码</b><p>把分享码发给别人；别人粘贴、点“导入”，会在他的“我的攻略”里多出这一份。写了备注码会长一些。</p>
        <div class="r75row"><button type="button" data-r75-make>生成分享码</button>${ui.code ? '<button type="button" data-r75-copy>复制</button>' : ''}</div>
        ${ui.code ? `<textarea class="r75code" rows="3">${esc(ui.code)}</textarea><p class="minor">${ui.code.length} 个字符 · 开头 S＝上场人数、H＝后台人数（${esc((ui.code.match(/^S\d+H\d+/) || [''])[0])}） · 框里的字可以直接改或删，<button type="button" class="r75link" data-r75-hidecode>收起分享码</button></p>` : ''}
        <div class="r75row"><input type="text" class="r75paste" placeholder="粘贴别人的分享码"><button type="button" data-r75-import>导入成新的一份</button></div><details class="cgReset"><summary>清空操作</summary><button type="button" class="r75danger" data-r75-clear>清空这份</button></details></section>`;
    }
    const si = STEP_ORDER.findIndex(([k]) => k === step);
    const prev = si > 0 ? STEP_ORDER[si - 1] : null, next = si + 1 < STEP_ORDER.length ? STEP_ORDER[si + 1] : null;
    const pagerHtml = `<div class="r75pager">
      ${prev ? `<button type="button" data-r75-step="${prev[0]}">← 上一步：${prev[1]}</button>` : '<span></span>'}
      ${next ? `<button type="button" class="r75next" data-r75-step="${next[0]}">下一步：${next[1]} →</button>` : (!isActive ? '<button type="button" class="r75next" data-r77-use>✓ 用这份打镜牢</button>' : '<button type="button" class="r75next" data-r75-close>完成并关闭</button>')}
    </div>`;
    // R80：顶部也能改字号（和“⋯”里同一个设置，整个面板一起放大）和专属皮肤
    // R80c：字号和皮肤放在右上角（关闭左边）；皮肤是和主程序一样的配色下拉（选项照抄主程序的 #r66palette，改了就是改主程序那个）
    const fz = document.documentElement.dataset.mdFont || 's', mainPal = document.getElementById('r66palette');
    const skinSel = mainPal ? `<button type="button" class="r75skinSel" data-skin-open aria-haspopup="menu" aria-expanded="false" title="皮肤配色（和主程序右上角同一个）">${esc(mainPal.selectedOptions[0]?.textContent || '默认')} ▾</button>`
      : '<button type="button" class="r75skin" data-r67pref="themeOn" title="打开专属皮肤">皮肤 关</button>';
    const viewBtns = `<span class="r75view"><span class="r75fontMenu"><button type="button" data-r75-fontmenu aria-expanded="false">字号：${({ s: '小', m: '中', l: '大' })[fz] || '小'} ▾</button><span class="r75fontList" hidden>${[['s', '小'], ['m', '中'], ['l', '大']].map(([k, l]) => `<button type="button" class="${fz === k ? 'on' : ''}" data-r37font="${k}">${l}</button>`).join('')}</span></span>${skinSel}</span>`;
    root.innerHTML = `<div class="r75head"><b>自己做攻略</b><span class="minor">人格 ${used}/12 · 已选 ${floorsSet}/15 层</span>${isActive ? '<span class="r77using">正在用这份</span>' : '<button type="button" data-r77-use>用这份打镜牢</button>'}${viewBtns}<button type="button" data-r75-close>关闭</button></div>
      <div class="r75body">
      <div class="r75nameRow"><label for="r75titleIn">攻略名</label><input id="r75titleIn" type="text" class="r75title" maxlength="40" placeholder="比如：我的烧伤 15 层" value="${esc(guide.title)}"></div>
      ${tabsHtml}
      ${ui.msg ? `<p class="r75msg r75banner">${esc(ui.msg)}</p>` : ''}
      ${pageHtml}
      ${pagerHtml}
      </div>`;
    root.style.setProperty('--cgTop',root.querySelector('.r75head').offsetHeight+'px');
    root.scrollTop = y;
    const kwList = root.querySelector(".r75kwres");
    if (kwList && kwY) kwList.scrollTop = kwY;
    if (fSel) { const q = root.querySelector(fSel); if (q) { q.focus(); q.setSelectionRange(caret, caret); } }
  }
  const resetUi = msg => { ui = { sinner: -1, tab: 'id', floor: firstEmpty(), q: '', atlas: -1, msg, code: '', info: '', boss: '', note: -1, copy: '', gq: '', gkw: 'rec', kwf: [], own: false, starOpen: false, giftOpen: false, giftAll: false, step: 'team' }; };
  function open(id, jump) {
    if (id && entryOf(id)) lib.edit = id;
    guide = ensureEdit().g; if (id) resetUi('');
    if(jump==='skill')ui.step='team';else if(jump){ui.step='floors';ui.floor=Math.max(0,curFloor()-1);ui.note=jump==='note'?ui.floor:-1;}
    let root = document.getElementById('r75');
    if (!root) { root = document.createElement('div'); root.id = 'r75'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '自己做攻略'); document.body.appendChild(root); }
    document.body.classList.add('r75on'); render();
    if (jump === 'skill') root.querySelector('.r75skills')?.scrollIntoView({ block: 'center' });
  }
  // 关闭时：没写任何东西、也没被选中的那份自动删掉，免得“我的攻略”里堆空卡
  const close = () => { document.getElementById('r75')?.remove(); document.body.classList.remove('r75on');
    const before = lib.list.length; lib.list = lib.list.filter(e => !isEmpty(e.g) || e.id === lib.active);
    if (!entryOf(lib.edit)) lib.edit = ''; if (lib.list.length !== before || true) save(); sync(); };
  // R94：人格图鉴 / Boss 资料按需下载完后，面板开着就重新显示（render 在面板没开时直接返回）
  W.addEventListener('md-lazy', () => { const r = document.getElementById('r75'); const top = r ? r.scrollTop : 0; render(); if (r) r.scrollTop = top; });
  const ask = q => { try { return W.confirm(q); } catch { return true; } };
  const tell = m => { try { W.alert(m); } catch {} };
  const changed = () => { ui.code = ''; save(); render(); };
  const hasWork = () => !isEmpty(guide);

  document.addEventListener('click', async e => {
    // ===== 主工具里的“我的攻略”一行 =====
    const a = e.target.closest('[data-r77-go],[data-r77-pick],[data-r77-new],[data-r77-edit],[data-r77-share],[data-r77-del],[data-r77-off],[data-r77-info],[data-r77-floor],[data-r75-open-tool]');
    if (a && !a.closest('#r75')) {
      const d = a.dataset;
      if(d.r77Go) return open(lib.active,d.r77Go);
      if (d.r77Pick) { lib.active = d.r77Pick; save(); return sync(); }
      if (d.r77Off != null) { lib.active = ''; save(); return sync(); }
      if (d.r77New != null || d.r75OpenTool != null) { if (!addGuide(blank(), 'self')) return tell(`最多存 ${MAX_GUIDES} 份，先删掉不用的再新建。`); resetUi('新的一份。可以从头做，也可以直接复制内置攻略当底稿，或点顶部“④ 分享”导入分享码。'); save(); return open(); }
      if (d.r77Edit) return open(d.r77Edit);
      if (d.r77Share) { open(d.r77Share); ui.step = 'share'; ui.code = await encode(guide); render(); return; }
      if (d.r77Del) { const en = entryOf(d.r77Del); if (!en || !ask(`删除“${label(en, lib.list.indexOf(en))}”？删除后不能恢复（有分享码的话可以再导入）。`)) return;
        lib.list = lib.list.filter(x => x !== en); if (lib.active === en.id) lib.active = ''; if (lib.edit === en.id) lib.edit = ''; delete got[en.id]; delete run[en.id]; saveGot(); saveRun(); save(); return sync(); }
      // R77e：在楼层页里直接展开详情，不跳到编辑面板
      if (d.r77Info) { fInfo = d.r77Info === 'close' || fInfo === d.r77Info ? '' : d.r77Info; fBoss = ''; sync();
        if (fInfo) document.querySelector('.r77page .r75info')?.scrollIntoView({ block: 'nearest' }); return; }
      if (d.r77Floor) { const s = document.getElementById('floor'); if (s) { s.value = d.r77Floor; s.dispatchEvent(new Event('change', { bubbles: true })); } return; }
    }
    const fb = e.target.closest('.r77page [data-r75-boss], .r77page [data-r75-boss-close]');
    if (fb && !fb.closest('#r75')) {
      if (fb.dataset.r75BossClose) { fBoss = ''; sync(); return; }
      if (fb.dataset.r75Boss) { fBoss = fBoss === fb.dataset.r75Boss ? '' : fb.dataset.r75Boss; sync();
        if (fBoss) document.querySelector('.r77page .r75bossDet')?.scrollIntoView({ block: 'nearest' }); return; }
    }
    if (e.target.closest('#r77badge')) { const s = document.getElementById('floor'); if (s && s.value !== '0') { s.value = '0'; s.dispatchEvent(new Event('change', { bubbles: true })); }
      setTimeout(() => { document.querySelector('#r14Rail .r14page')?.scrollIntoView({ block: 'nearest', inline: 'start' }); document.querySelector('.r77row')?.scrollIntoView({ block: 'center' }); }, 150); return; }
    // 点内置队伍 = 不用“我的攻略”
    if (e.target.closest('[data-r24-team]') && lib.active) { lib.active = ''; save(); setTimeout(sync); }
    const root = e.target.closest('#r75'); if (!root) return;
    const d = e.target.closest('button')?.dataset || {};
    const fx = s => s.split(':').map(Number);
    if ('r75Close' in d) return close();
    if ('r77Use' in d) { lib.active = lib.edit; save(); render(); return sync(); }
    if ('r75Offall' in d) { guide.pos.fill(0); return refreshTeam(root); }
    if (d.r75Sin != null) { const s = +d.r75Sin; ui.sinner = ui.sinner === s ? -1 : s; ui.tab = 'id'; ui.atlas = -1; return refreshTeam(root, false); }
    if (d.r75Tab) { ui.tab = d.r75Tab; return refreshTeam(root, false); }
    // R80：按体系找人格
    if (d.r75Kwf != null) { const k = d.r75Kwf; ui.kwf = !k ? [] : ui.kwf.includes(k) ? ui.kwf.filter(x => x !== k) : [...ui.kwf, k]; if (!k) ui.own = false; return render(); }
    if ('r75Own' in d) { ui.own = !ui.own; return render(); }
    if (d.r75Any != null) { const v = +d.r75Any, s = IDS[v] ? IDS[v][0] : -1; if (s < 0) return;
      if (guide.team[s] !== v) { guide.team[s] = v; guide.ego[s] = []; guide.up[s] = 0; guide.sk[s] = ''; guide.skn[s] = ''; if (!guide.pos[s]) guide.pos[s] = freePos(guide); }
      ui.sinner = s; ui.tab = 'id'; ui.atlas = -1; return refreshTeam(root); }
    if (d.r75Id != null) { const s = ui.sinner; if (s < 0) return; const v = +d.r75Id;
      if (v < 0) { guide.team[s] = -1; guide.pos[s] = 0; guide.up[s] = 0; guide.ego[s] = []; guide.sk[s] = ''; guide.skn[s] = ''; }
      else { if (guide.team[s] !== v) guide.sk[s] = ''; guide.skn[s] = ''; guide.team[s] = v; if (!guide.pos[s]) guide.pos[s] = freePos(guide); }
      ui.atlas = -1; return refreshTeam(root); }
    if (d.r75Pos != null) { const s = ui.sinner, p = +d.r75Pos; if (s < 0) return;
      if (p >= 1 && p <= ONFIELD) { const o = guide.pos.findIndex((x, j) => x === p && j !== s); if (o >= 0) guide.pos[o] = guide.pos[s] && guide.pos[s] <= ONFIELD ? guide.pos[s] : BACKUP; }
      guide.pos[s] = p; return refreshTeam(root); }
    // R141：换技能。加一个时从最多的那项里拿；减一个时给三技能（减三技能就给二技能）
    if (d.r75Skopen != null) { const s = +d.r75Skopen; ui.sk = ui.sk === s ? -1 : s; return refreshTeam(root, false); }
    if (d.r75Sk) { const [s, c] = d.r75Sk.split(':'); if (skOk(c)) guide.sk[+s] = c === SK0 ? '' : c; return refreshTeam(root); }
    if (d.r75Skstep) { const [s, j, n] = fx(d.r75Skstep), a = [...skOf(guide, s)].map(Number), o = n > 0 ? [0, 1, 2].filter(k => k !== j).sort((x, y) => a[y] - a[x])[0] : j === 2 ? 1 : 2;
      if (o == null || (n < 0 && !a[j])) return; a[j] += n; a[o] -= n; const c = a.join(''); guide.sk[s] = c === SK0 ? '' : c; return refreshTeam(root); }
    if (d.r75Upl != null) { const s = ui.sinner; if (s < 0) return; guide.up[s] = +d.r75Upl; return refreshTeam(root); }
    if (d.r75Ego != null) { const s = ui.sinner, x = +d.r75Ego, e2 = egoInfo(x); if (s < 0 || !e2) return; const list = guide.ego[s];
      if (list.includes(x)) list.splice(list.indexOf(x), 1); else { const k = list.findIndex(y => (egoInfo(y) || {}).risk === e2.risk); if (k >= 0) list.splice(k, 1); list.push(x); }
      return refreshTeam(root); }
    if (d.r75Atlas != null) { const v = +d.r75Atlas; ui.atlas = ui.atlas === v ? -1 : v; return render(); }
    if (d.r75Step) { ui.step = d.r75Step; ui.msg = ''; render(); root.scrollTop = 0; return; }
    if (d.r75GiftOpen) { ui.giftOpen = !ui.giftOpen; return render(); }
    if (d.r75StarOpen) { ui.starOpen = !ui.starOpen; return render(); }
    if (d.r75StarMode) { const p = STAR_PRESETS.find(x => x[0] === d.r75StarMode); if (!p) return; guide.star = p[2](); return changed(); }
    if (d.r75Star != null) { const [i, lv] = fx(d.r75Star); if (guide.star[i] != null) guide.star[i] = lv; return changed(); }
    if (d.r75Init != null) { const k = +d.r75Init; guide.init = guide.init === k ? 0 : k; return changed(); }
    if (d.r75Gkw != null) { ui.gkw = d.r75Gkw; ui.giftAll = false; return render(); }
    if (d.r75GiftAll) { ui.giftAll = true; return render(); }
    if (d.r75Gift != null) { const x = +d.r75Gift, k = guide.gifts.indexOf(x); if (k >= 0) guide.gifts.splice(k, 1); else if (guide.gifts.length < 3) guide.gifts.push(x); return changed(); }
    if (d.r75Fl != null) { ui.floor = +d.r75Fl; ui.q = ''; ui.info = ''; ui.boss = ''; return render(); }
    if (d.r75Addnote != null) { ui.note = +d.r75Addnote; render(); root.querySelector('.r75note')?.focus(); return; }
    if (d.r75Info != null) { ui.info = ui.info === d.r75Info ? '' : d.r75Info; ui.boss = ''; render(); if (ui.info) root.querySelector('.r75info')?.scrollIntoView({ block: 'nearest' }); return; }
    if (d.r75Boss != null) { ui.boss = ui.boss === d.r75Boss ? '' : d.r75Boss; render(); if (ui.boss) root.querySelector('.r75bossDet')?.scrollIntoView({ block: 'nearest' }); return; }
    if (d.r75BossClose != null) { ui.boss = ''; return render(); }
    // R129：同一个包已在别的层当首选时不能再设；去掉 / 换掉的包如果是这局手选的，一起取消手选
    const say = m => { if (W.MD_TOAST) W.MD_TOAST(m, e.clientX, e.clientY); else { ui.msg = m; render(); } };
    const clash = (i, x) => guide.floors.findIndex((f, j) => j !== i && f.p.length && fam(f.p[0]) === fam(x)) + 1;
    const block = (i, x, tail) => { const j = clash(i, x); if (j) say(`「${PACKS[x]}」已是第 ${j} 层首选，一局只能走一次。${tail || '先换掉那一层。'}`); return j; };
    const drop = (i, x) => { const r = run[lib.edit]; if (r && r[i] === x) { delete r[i]; saveRun(); } };
    if (d.r75First) { const [i, x] = fx(d.r75First), p = guide.floors[i].p; if (p[0] === x || block(i, x)) return;
      const k = p.indexOf(x); if (k < 0 && p.length >= 8) return say('这层已经选满 8 个，先去掉一个。'); if (k >= 0) p.splice(k, 1); p.unshift(x);
      return changed(); } // 选完留在本层，由玩家自己点“下一层”（用户 2026-12-20 要求）
    if (d.r75Pk) { const [i, x] = fx(d.r75Pk), p = guide.floors[i].p, k = p.indexOf(x); if (k < 0 && !p.length && block(i, x, '这层先选别的当首选，再加它当备选。')) return;
      if (k < 0 && p.length >= 8) return say('这层已经选满 8 个，先去掉一个。'); if (k >= 0) { p.splice(k, 1); drop(i, x); } else p.push(x); changed(); if (k === 0 && p.length) block(i, p[0], '这层请另选首选。'); return; }
    if (d.r75Del) { const [i, x] = fx(d.r75Del), p = guide.floors[i].p, k = p.indexOf(x); p.splice(k, 1); drop(i, x); changed(); if (!k && p.length) block(i, p[0], '这层请另选首选。'); return; }
    if (d.r75Top) { const [i, x] = fx(d.r75Top), p = guide.floors[i].p; if (block(i, x)) return; p.splice(p.indexOf(x), 1); p.unshift(x); return changed(); }
    if ('r75CopyBase' in d) { const id = root.querySelector('.r75copySel')?.value; if (!id) { ui.msg = '先在左边选一个内置攻略'; return render(); }
      if (hasWork() && !ask('复制底稿会替换这一份的队伍和 15 层卡包，继续吗？')) return;
      try { guide = copyBuiltin(id); delete run[lib.edit]; saveRun(); save(); resetUi('已复制底稿：' + guide.title + '。路线是“没有开局观测”时的默认路线，可以再改。'); ui.copy = id; }
      catch (err) { ui.msg = '复制失败：' + err.message; }
      return render(); }
    if ('r75Make' in d) { ui.code = await encode(guide); ui.msg = ''; return render(); }
    if ('r75Hidecode' in d) { ui.code = ''; return render(); }
    if ('r75Copy' in d) { const ta = root.querySelector('.r75code'); if (ta) ui.code = ta.value; try { await navigator.clipboard.writeText(ui.code); ui.msg = '已复制'; } catch { const ta = root.querySelector('.r75code'); ta?.select(); try { document.execCommand('copy'); ui.msg = '已复制'; } catch { ui.msg = '复制失败，请手动全选复制'; } } return render(); }
    if ('r75Clear' in d) { if (!ask('清空这一份攻略？清空后不能恢复。')) return; guide = blank(); delete run[lib.edit]; saveRun(); save(); resetUi('已清空'); return render(); }
    if ('r75Import' in d) {
      const v = root.querySelector('.r75paste')?.value || '';
      try { const g = await decode(v);
        if (isEmpty(guide) && entryOf(lib.edit)) { guide = g; entryOf(lib.edit).src = 'import'; } // 这一份还是空的：直接放进来
        else if (!addGuide(g, 'import')) { ui.msg = `最多存 ${MAX_GUIDES} 份，先在阵容页删掉不用的再导入。`; return render(); }
        const c = counts(g); lib.active = lib.edit; save(); resetUi('已导入' + (g.title ? '：' + g.title : '') + `（上场 ${c.on} 人、后台 ${c.back} 人），并选为当前队伍` + (decodeWarn ? '。' + decodeWarn : '')); sync(); }
      catch (err) { ui.msg = '导入失败：' + whyBad(err); }
      return render();
    }
  });
  let composing = false;
  document.addEventListener('compositionstart', e => { if (e.target && e.target.closest && e.target.closest('#r75')) composing = true; });
  document.addEventListener('compositionend', e => {
    const el = e.target; if (!el || !el.closest || !el.closest('#r75')) return;
    composing = false;
    if (el.matches('.r75gq')) { ui.gq = el.value; const box = el.closest('#r75').querySelector('.r75giftResults'); if (box) box.innerHTML = giftResultsHTML(); }
    else if (el.matches('.r75q')) { ui.q = el.value; const box = el.closest('#r75').querySelector('.r75packResults'); if (box) box.innerHTML = packResultsHTML(ui.floor); }
  });
  document.addEventListener('input', e => {
    const el = e.target; if (!el.closest || !el.closest('#r75')) return;
    if (el.matches('.r75q')) { if (e.isComposing || composing) return; ui.q = el.value; const box = el.closest('#r75').querySelector('.r75packResults'); if (box) box.innerHTML = packResultsHTML(ui.floor); return; }
    if (el.matches('.r75gq')) { if (e.isComposing || composing) return; ui.gq = el.value; const box = el.closest('#r75').querySelector('.r75giftResults'); if (box) box.innerHTML = giftResultsHTML(); return; }
    if (el.matches('.r75code')) { ui.code = el.value; return; }
    if (el.matches('.r75title')) { guide.title = el.value.slice(0, 40); ui.code = ''; save(); return; }
    if (el.dataset.r75Skn != null) { guide.skn[+el.dataset.r75Skn] = el.value.slice(0, SKN); ui.code = ''; save(); return; }
    if (el.dataset.r75Note != null) { guide.floors[+el.dataset.r75Note].n = el.value.slice(0, 120); ui.code = ''; save(); }
  });
  document.addEventListener('change', e => { const el = e.target; if (!el.matches) return;
    if (el.matches('#team') && lib.active) { lib.active = ''; save(); setTimeout(sync); }
    if (el.matches('#r75 .r75copySel')) ui.copy = el.value;
    if (el.matches('#r75 [data-r75-adv]')) { const [fl, x] = el.dataset.r75Adv.split(':').map(Number), l = guide.adv[fl - ADV_FROM]; if (!l) return;
      const k = l.indexOf(x); if (el.checked && k < 0) l.push(x); if (!el.checked && k >= 0) l.splice(k, 1); l.sort((a, c) => a - c); changed(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('r75')) { e.stopPropagation(); close(); } }, true);
  // R77b：制约展开 / 收起记住
  document.addEventListener('toggle', e => { const el = e.target; if (!el.matches || !el.matches('#r75 .r75adv')) return; advOpen = el.open; const t = el.querySelector('.r75advTog'); if (t) t.textContent = advOpen ? '收起' : '展开全部'; }, true);
  // R77b：鼠标滚轮在只能左右滚的地方（楼层条等）也能滚
  document.addEventListener('wheel', e => { if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    let el = e.target; while (el && el !== document.body) { const cs = getComputedStyle(el);
      if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(cs.overflowY)) return; // 能上下滚的就照常上下滚
      if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(cs.overflowX) && el.closest('#r75')) { const before = el.scrollLeft; el.scrollLeft += e.deltaY; if (el.scrollLeft !== before) e.preventDefault(); return; }
      el = el.parentElement; } }, { passive: false });

  // ===== R77：接进主工具。阵容页队伍列表下面一行“我的攻略”；选中一份后：
  //   开局：阵容页显示这份的人格 / 站位 / 几破 / EGO；开局 / 路线页显示 15 层路线；饰品页显示各层卡包专属饰品；玩法页只留说明
  //   每层：卡包页顶部显示本层首选 / 备选 / 专属饰品 / 制约 / 备注；内置队伍专用的路线、商店推荐、收集核对不显示
  const withGuide = (g, fn) => { const keep = guide; guide = g; try { return fn(); } finally { guide = keep; } };
  const curFloor = () => +((document.getElementById('floor') || {}).value || 0);
  const giftChips = names => names.map(cn => { const d = giftInfo(cn), im = giftImg(cn);
    return `<details class="r77gift"><summary>${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : ''}${esc(cn)}${d && d.tier ? ` <small>${esc(d.tier)}</small>` : ''}</summary>${d && d.effect ? `<div class="zb">${giftText(cn, d)}</div>` : '<p class="minor">效果暂未收录</p>'}</details>`; }).join('');
  function rowHTML() {
    const cards = lib.list.filter(e => !isEmpty(e.g)).map(e => { const k = lib.list.indexOf(e), n = e.g.team.filter(v => v >= 0).length, on = e.id === lib.active;
      return `<button type="button" class="r77card${on ? ' on' : ''}" data-r77-pick="${esc(e.id)}" title="${esc(label(e, k))}" role="radio" aria-checked="${on}"><b>${esc(label(e, k))}</b><small>${e.src === 'import' ? '导入' : '自己做'} · ${n} 人</small></button>`; }).join('');
    const act = entryOf(lib.active);
    return `<div class="r77title"><b>我的攻略</b><small>最多 ${MAX_GUIDES} 份</small></div>
      <div class="r77cards" role="radiogroup" aria-label="我的攻略">${cards}<button type="button" class="r77card r77new" data-r77-new><b>＋ 新建</b><small>或导入分享码</small></button></div>
      ${act ? `<div class="r77acts"><span>正在用：${esc(label(act, lib.list.indexOf(act)))}</span><button type="button" data-r77-edit="${esc(act.id)}">编辑</button><button type="button" data-r77-share="${esc(act.id)}">分享码</button><button type="button" class="r75danger" data-r77-del="${esc(act.id)}">删除</button><button type="button" data-r77-off>改用内置队伍</button></div>` : ''}`;
  }
  function lineupHTML(g) { return withGuide(g, () => `<div class="r77box r77lineup"><b class="r77h">阵容 · ${esc(g.title || '我的攻略')}</b>
    ${g.team.some(v => v >= 0) ? `<div class="r75sins r77ro">${SIN.map((nm, s) => g.team[s] < 0 ? '' : sinnerCell(nm, s).replace(/^<button type="button"/, '<div').replace(/ data-r75-sin="\d+"/, '').replace(/ open"/, '"').replace(/<\/button>$/, '</div>')).join('')}</div>${statsHTML()}` : '<p class="minor">这份攻略还没选人格。</p>'}</div>`); }
  function openingViewHTML(g) {
    const pts = starPts(g.star), iniKw = g.init ? INIT_KWS[g.init - 1] : '', openG = g.gifts.map(x => GIFTS[x]).filter(Boolean);
    if (!pts && !iniKw && !openG.length) return '';
    const starText = pts === 930 ? '全满 930 星光' : pts ? `共 ${pts} 星光（${STARS.map(([nm], i) => g.star[i] ? `${nm} ${['', 'I', 'II', 'III'][g.star[i]]}` : '').filter(Boolean).join('、')}）` : '不点星光';
    return `<div class="r77box r77openView"><b class="r77h">开局配置</b>
      <p><b>星光加护</b>：${esc(starText)}</p>
      ${iniKw ? `<p><b>初始关键词</b>：${esc(iniKw)}</p>` : ''}
      ${openG.length ? `<div class="r77openGifts"><b>起始 / 观测饰品</b>${giftTiles(openG, '开局观测')}</div>` : ''}</div>`;
  }
  function routeHTML(g) {
    return `${openingViewHTML(g)}<div class="r77box r77route"><b class="r77h">15 层路线 · ${esc(g.title || '我的攻略')}</b>${dupHTML(g)}${g.floors.map((f, i) => { const px = pickOf(g, i), adv = i + 1 >= ADV_FROM ? (g.adv[i + 1 - ADV_FROM] || []) : [];
      return `<button type="button" class="r77fl" data-r77-floor="${i + 1}"><span>${i + 1}F</span><b>${px >= 0 ? packLabel(PACKS[px]) : f.p.length ? '重复，请另选' : '未选'}</b>${px >= 0 && px !== f.p[0] ? `<small>这局走${roleOf(f, px)}</small>` : f.p.length > 1 ? `<small>备选 ${f.p.length - 1}</small>` : ''}${adv.length ? `<small>制约 ${adv.length}</small>` : ''}</button>`; }).join('')}
      <p class="minor">点一层直接跳过去。</p></div>`;
  }
  // ===== R77c：饰品 / 商店 / 核对三页 =====
  // 拿到的饰品按攻略分开记：GOT_KEY = { 攻略id: [饰品名] }
  const GOT_KEY = 'md-custom-guides-got';
  let got; try { got = JSON.parse(localStorage.getItem(GOT_KEY) || '{}') || {}; } catch { got = {}; }
  const gotList = () => (got[lib.active] = got[lib.active] || []);
  // R129：同一件饰品的别名也算（识屏、搜索、详情用的是主程序的正式名）
  const canon = n => W.MD_GIFT_CANON ? W.MD_GIFT_CANON(n) : n;
  const gotIdx = cn => gotList().findIndex(x => x === cn || canon(x) === canon(cn));
  const isGot = cn => gotIdx(cn) >= 0;
  const flipGot = cn => { const l = gotList(), k = gotIdx(cn); if (k >= 0) l.splice(k, 1); else l.push(cn); saveGot(); W.MD_CG_GOT?.(cn); };
  // ===== R129：饰品的人数条件（只认原文里“人数到了才触发”的句子；人数到了只是加强的不算）。人数按人格的体系标签数 =====
  const FACTION = { 黑云会: /^Kurokumo Clan/, 剑契组: /^Blade Lineage/, 中指: /The Middle/, 环指: /The Ring /, 拇指: /The Thumb/, 裴廓德号: /^The Pequod/, 黎明事务所: /^Dawn Office/, 楔子事务所: /^Wedge Office/ };
  const needMemo = new Map();
  function needOf(cn) {
    if (needMemo.has(cn)) return needMemo.get(cn);
    const d = giftInfo(cn) || giftInfo(canon(cn)), t = (d && d.effect) || ''; let r = null, m = t.match(/若拥有([^。]*?)的人格不低于(\d+)名，则在本场战斗期间触发该效果/);
    if (m) { const w = (m[1].match(/【([^】]+)】/) || [])[1] || '', k = w === '呼吸法' ? '呼吸' : w; r = KWS.includes(k) ? { n: +m[2], k } : { n: +m[2], k: '能消耗' + w + '的人格', ask: true }; }
    else if ((m = t.match(/属于([^，。]+?)的人格不低于(\d+)名(?:，则触发该效果|时，触发以下效果)([^/]*)/))) r = { n: +m[2], k: m[1], fac: true, ask: !FACTION[m[1]], all: /编队人员|包括待命/.test(m[3]) };
    needMemo.set(cn, r); return r;
  }
  const FULL = 5; // 体系合成品都要 5 名同体系上场
  function haveOf(g, nd) {
    if (!nd || nd.ask) return null;
    if (!nd.fac) return withGuide(g, () => teamStats().kwOn[nd.k] || 0);
    return g.team.filter((v, i) => v >= 0 && FACTION[nd.k].test(IDS[v][2]) && (g.pos[i] >= 1 && g.pos[i] <= ONFIELD || nd.all && g.pos[i] === BACKUP)).length;
  }
  // 返回 null = 没有人数条件；ok = 人数够（数不出来的算 ok，只写条件）
  function needInfo(g, cn, fk) {
    const nd = needOf(cn) || (fk ? { n: FULL, k: fk } : null); if (!nd) return null; const h = haveOf(g, nd);
    return { ok: h == null || h >= nd.n, have: h || 0, k: nd.k, text: (nd.all ? `需编入 ${nd.n} 名${nd.k}（后台也算）` : `需 ${nd.n} 名${nd.k}上场`) + (h == null ? '' : `，现在 ${h} 名`) };
  }
  const isShort = (g, cn) => { const x = needInfo(g, cn); return !!x && !x.ok; };
  const okFirst = (g, names) => [...names.filter(n => !isShort(g, n)), ...names.filter(n => isShort(g, n))];
  const saveGot = () => { try { localStorage.setItem(GOT_KEY, JSON.stringify(got)); } catch {} };
  // 带“拿到了”勾的饰品：点名字看效果，点右边的勾记录
  // R77d：和内置队伍商店一样的饰品卡（图、名字、级别 · 体系、来源 + 详情按钮）；点卡片记“拿到了”
  const tierTxt = d => d && d.tier ? (/级$/.test(d.tier) ? d.tier : d.tier + '级') : '';
  const giftTiles = (names, src) => `<div class="r13tiles">${names.map(cn => { const act = entryOf(lib.active), nd = act && needInfo(act.g, cn), d = giftInfo(cn), im = giftImg(cn), ok = isGot(cn), s = typeof src === 'function' ? src(cn) : (src || '');
    // R139：等级、体系改成图标上的小角标（和内置队伍同一套），不再占一行字
    const meta = [tierTxt(d), d && d.keyword].filter(Boolean).join(' · '), kw = String(d && d.keyword || '').replace(/法$/, '');
    const badge = (d && d.tier ? `<b class="r107tier">${esc(String(d.tier).replace(/级$/, ''))}</b>` : '') + (kw && kw !== '无体系' ? `<b class="r107kw" data-k="${esc(kw)}">${esc(kw.slice(0, 2))}</b>` : '');
    return `<div class="r16tile r22tile${ok ? ' r77ok' : ''}"><button type="button" class="r13tile" data-r77-got="${esc(cn)}" aria-pressed="${ok}" title="${esc([cn, meta].filter(Boolean).join(' · '))} · 点击${ok ? '取消' : '记录'}已获得">${im ? `<span class="r107img"><img src="${esc(im)}" alt="${esc(cn)}游戏饰品图片" loading="lazy">${badge}</span>` : ''}<span class="r22txt"><b>${esc(cn)}</b>${s || ok ? `<small class="r21src">${ok ? '✓ 已获得' : esc(s)}</small>` : ''}${nd && !nd.ok ? `<small class="r129need">${esc(nd.text)}</small>` : ''}</span></button><button type="button" class="r16info" data-item="${esc(cn)}" title="效果、获取方式、合成材料">详情</button></div>`; }).join('')}</div>`;
  const oneTile = (n, src) => giftTiles([n], src).replace(/^<div class="r13tiles">|<\/div>$/g, '');
  const giftIcons = names => names.length ? `<span class="r58giftpreview" role="group" aria-label="专属饰品：${esc(names.join('、'))}">${names.map(cn => giftImg(cn) ? `<span class="r58gifticon" title="${esc(cn)}"><img src="${esc(giftImg(cn))}" alt="${esc(cn)}游戏饰品图片" loading="lazy"></span>` : '').join('')}</span>` : '';
  // 队伍体系：上场人格的关键词按人数排；只取作者有分档图的体系
  const AUTHOR = () => W.MD_AUTHOR_GIFTS || {};
  function teamKwRank(g) { return withGuide(g, () => { const t = teamStats(); return Object.entries(t.kwOn).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n, all: t.kwAll[k] || n })); }); }
  function shopKws(g) { const r = teamKwRank(g), A = AUTHOR(); const has = r.filter(x => A[x.k] && x.n * 2 >= r[0].n), ok = has.filter(x => x.n >= FULL); return (ok.length ? ok : has).slice(0, 2); }
  // R129：有体系满 5 名时，没满的体系单独收起来
  const shopRest = g => { const A = AUTHOR(), use = shopKws(g); return use.length && use[0].n >= FULL ? teamKwRank(g).filter((x, i, r) => A[x.k] && x.n < FULL && x.n * 2 >= r[0].n).slice(0, 2 - use.length) : []; };
  // 卡包专属问号事件：每个事件一块，选项写检定罪孽和结果；open = 默认展开
  const evHTML = (n, open) => { const evs = packEvents(n), noEv = (WK.noEv || []).some(p => nk(p) === nk(n));
    if (!evs.length) return `<p class="minor">${noEv ? '这个卡包没有专属问号事件' : '这个卡包的事件资料还没有收录'}</p>`;
    return evs.map((ev, k) => `<details class="r75ev r77ev"${open ? ' open' : ''}><summary><b>${esc(ev.title || '问号事件 ' + (k + 1))}</b></summary>${(ev.opts || []).map(o => `<p>选项 ${o.n}${o.sins && o.sins.length ? `（${esc(o.sins.join('、'))}检定）` : ''}：${esc(o.what || '')}${o.deadly ? ' <span class="warn">有危险</span>' : ''}</p>`).join('')}</details>`).join(''); };
  function giftsHTML(g, fl) {
    // R77g：每个卡包列专属饰品 + 专属问号事件；这局走的那个排最前、事件默认展开
    if (fl) { const f = g.floors[fl - 1], px = pickOf(g, fl - 1);
      const order = f ? [...(px < 0 ? [] : [px]), ...f.p.filter(x => x !== px)] : [];
      return `<div class="r77page2">${order.length ? order.map(x => { const n = PACKS[x], gs = okFirst(g, packGifts(n)), cur = x === px, role = roleOf(f, x);
        return `<section class="r29sec"><b>${cur ? '✓ ' : ''}${packLabel(n)} <small>${role}${cur ? ' · 当前计划' : ''}</small></b>
          <p class="r72g"><b>专属饰品</b></p>${gs.length ? giftTiles(gs, cur ? '本层卡包' : role + '卡包') : '<p class="minor">没有专属饰品</p>'}
          <p class="r72g"><b>专属问号事件</b></p>${evHTML(n, cur)}</section>`; }).join('')
        : '<p class="minor">这一层还没选卡包。</p><button type="button" data-r77-go="pack">选卡包</button>'}<p class="minor">点饰品卡记“已获得”，会记进“饰品合成”页的核对里；点“详情”看效果。</p></div>`; }
    // 开局：起始/观测饰品 + 各层首选卡包，同一个包只列一次
    const openG = g.gifts.map(x => GIFTS[x]).filter(Boolean);
    // R124：和内置队伍一样排成一张小格子表，每件只标层数；没拿到的在前
    const at = new Map(openG.map(n => [n, '开局观测'])), flOf = new Map(openG.map(n => [n, [0]]));
    for (const r of packRows(g)) for (const n of r.gs) if (!at.has(n)) { at.set(n, r.fl.join('、') + 'F'); flOf.set(n, r.fl); }
    const all = [...at.keys()], have = all.filter(isGot), names = [...all.filter(n => !isGot(n)), ...have];
    return `<div class="r77page2"><section class="r29sec"><b>这局要收集的饰品</b> <small>已获 ${have.length}/${all.length}</small>${all.length ? (W.MD_GIFT_VIEW ? W.MD_GIFT_VIEW(names.map(n => ({ n, fl: flOf.get(n), have: isGot(n) })), x => oneTile(x.n, at.get(x.n)), 'r13tiles', f => packLabel(PACKS[pickOf(g, f - 1)] || '')) : giftTiles(names, n => at.get(n))) + '<p class="minor">点饰品记录已获得，点「详情」看效果和获取方式。</p>' : ''}</section>${g.floors.some(f => f.p.length) ? '' : '<p class="minor">还没选卡包。</p><button type="button" data-r77-go="pack">选卡包</button>'}</div>`;
  }
  const packRows = g => { const m = new Map(); planOf(g).forEach((x, i) => { if (x < 0) return; const nm = PACKS[x], gs = packGifts(nm); if (!gs.length) return; if (!m.has(nm)) m.set(nm, { nm, fl: [], gs }); m.get(nm).fl.push(i + 1); }); return [...m.values()]; };
  // 体系推荐：作者分档，按上场人数最多的两个体系，摊平成一排（来源行写分档名）
  const shopTier = (g, list = shopKws(g)) => { const A = AUTHOR(), lab = {}, names = []; for (const { k } of list) for (const [t, l] of A[k].tiers) for (const n of l) if (!names.includes(n)) { names.push(n); lab[n] = t; } return { names: okFirst(g, names), lab }; };
  function shopHTML(g, fl) {
    const rank = teamKwRank(g), use = shopKws(g), px = pickOf(g, fl - 1), packG = px >= 0 ? okFirst(g, packGifts(PACKS[px])) : [], st = shopTier(g), rest = shopRest(g), low = use.length && use[0].n < FULL, rs = rest.length ? shopTier(g, rest) : null;
    if (rs) rs.names = rs.names.filter(n => !st.names.includes(n));
    return `<div class="r77page2">${skillsView(g, true)}
      ${packG.length ? `<section class="r29sec"><b>本层卡包专属 <small>${packLabel(PACKS[px])}：只有这一层的商店会刷</small></b>${giftTiles(packG, '本层商店')}</section>` : ''}
      <section class="r29sec"><b>本队推荐 <small>${use.length ? use.map(x => `${esc(x.k)} 上场 ${x.n} 名`).join(' / ') : '—'}</small></b>
        ${low ? `<p class="r108warn">上场不满 ${FULL} 名同体系：这些能买，体系合成品先别合。</p>` : ''}${use.length ? giftTiles(st.names, cn => st.lab[cn]) : `<p class="minor">${rank.length ? '你队伍的体系（' + rank.map(x => esc(x.k)).join('、') + '）没有分档推荐，看下面的通用好饰品。' : '这份攻略还没选上场人格。'}</p>`}
        ${rank.length ? `<p class="minor">按上场人格的体系人数挑：${rank.map(x => `${esc(x.k)} ×${x.n}`).join('、')}</p>` : ''}</section>
      ${rs && rs.names.length ? `<details class="r29sec"><summary><b>人数不够的体系</b> <small>${rest.map(x => `${esc(x.k)} 上场 ${x.n} 名`).join(' / ')}</small></summary>${giftTiles(rs.names, cn => rs.lab[cn])}</details>` : ''}</div>`;
  }
  function checkHTML(g) {
    const fus = (W.MD_SEARCH_DATA && W.MD_SEARCH_DATA.fusion) || [], use = [...shopKws(g), ...shopRest(g)], kws = use.map(x => x.k), nOf = f => needInfo(g, f.o, f.k), short = f => { const x = nOf(f); return !!x && !x.ok; };
    const chip = (cn, cls = '') => { const ok = isGot(cn), im = giftImg(cn);
      return `<button type="button" class="r104chip${ok ? ' have' : ''}${cls}" data-r77-got="${esc(cn)}" aria-pressed="${ok}" title="${esc(cn)} · 点击${ok ? '取消' : '记录'}已获得">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : ''}<span>${ok ? '✓ ' : ''}${esc(cn)}</span></button>`; };
    const fuCard = f => `<div class="r104fu">${f.i.map(n => chip(n)).join('<span class="r104op">＋</span>')}<span class="r104op">→</span>${chip(f.o, ' out')}<button type="button" class="r104det" data-item="${esc(f.o)}" title="查看${esc(f.o)}详情">详情</button><div class="r104meta">${f.t ? `<span class="r92kw">卡包限定：${esc(f.t)}</span>` : `<span class="r92kw r92k-${KWS.indexOf(f.k)}">${esc(f.k)}</span>`}${nOf(f) ? `<span class="${nOf(f).ok ? 'r92ok' : 'r92warn'}">${esc(nOf(f).text)}</span>` : ''}<small>${f.i.filter(isGot).length}/${f.i.length} 素材已有</small></div></div>`;
    const teamFus = use.map(({ k, n }) => { const rows = fus.filter(f => f.k === k && !short(f)); if (!rows.length) return '';
      return `<details class="r29sec r104grp" open><summary><b>${esc(k)} · 体系合成</b> <small>${rows.length} 条 · 上场 ${n} 名，人数够</small></summary>${rows.map(fuCard).join('')}</details>`; }).join('')
      || `<p class="${use.length ? 'r108warn' : 'minor'}">${use.length ? `上场不满 ${FULL} 名同体系（${use.map(x => `${esc(x.k)} ${x.n} 名`).join('、')}），体系合成品合了不生效。` : '这份攻略暂无对应体系合成表，可点下面查看卡包主题合成或使用顶部 🔍。'}</p>`;
    const no = fus.filter(f => short(f) && (f.t || kws.includes(f.k))).sort((a, b) => nOf(b).have - nOf(a).have);
    const noFus = no.length ? `<details class="r29sec r104grp r108no"><summary><b>人数不够，合了不生效</b> <small>${no.length} 条</small></summary>${no.map(fuCard).join('')}</details>` : '';
    const themes = [...new Set(fus.filter(f => f.t && !short(f)).map(f => f.t))];
    const themeFus = themes.length ? `<details class="r29sec r104grp"><summary><b>卡包主题合成</b> <small>${themes.length} 个卡包 · 没有人数要求或人数够</small></summary>${themes.map(t => { const rows = fus.filter(f => f.t === t && !short(f)); return `<p class="r72g"><b>${esc(t)}</b></p>${rows.map(fuCard).join('')}`; }).join('')}</details>` : '';
    const openG = g.gifts.map(x => GIFTS[x]).filter(Boolean), rows = packRows(g), st = shopTier(g, use), all = [...new Set([...openG, ...rows.flatMap(r => r.gs), ...st.names])], n = all.filter(isGot).length;
    const chk = `<details class="r29sec r104chk"><summary><b>整局饰品核对（自选查看）</b> <small>已获 ${n} / ${all.length} · 按来源分类</small></summary>
      <div class="r77fh"><span class="minor">点饰品可记录已获得</span><button type="button" data-r77-gotreset>新开局清空</button></div>
      <div class="r77prog"><i style="width:${all.length ? Math.round(n / all.length * 100) : 0}%"></i></div>
      ${openG.length ? `<p class="r72g"><b>开局观测 ${openG.filter(isGot).length}/${openG.length}</b></p>${giftTiles(openG, '开局观测')}` : ''}
      <p class="r72g"><b>卡包专属产出 ${rows.flatMap(r => r.gs).filter(isGot).length}/${rows.flatMap(r => r.gs).length}</b></p>${rows.map(r => `<p class="r72g"><b>${packLabel(r.nm)}</b> <small class="minor">${r.fl.join('、')} 层</small></p>${giftTiles(r.gs)}`).join('') || '<p class="minor">还没选卡包。</p><button type="button" data-r77-go="pack">选卡包</button>'}
      <p class="r72g"><b>商店刷取 ${st.names.filter(isGot).length}/${st.names.length}</b> <small class="minor">${kws.map(esc).join(' / ')}</small></p>${st.names.length ? giftTiles(st.names, cn => st.lab[cn]) : '<p class="minor">没有。</p>'}
      <p class="minor">在饰品、商店、饰品合成任何一页点饰品卡都会记在这里，按攻略分开记。</p></details>`;
    return `<div class="r77page2"><div class="r77fh"><b>饰品合成 · ${esc(g.title || '我的攻略')}</b></div>${teamFus}${themeFus}${noFus}${chk}</div>`;
  }
  let fInfo = '', fBoss = ''; // 楼层页里展开详情的卡包 "楼层下标:卡包" 与当前展开的 Boss ID
  // R77f：这一局每层实际走的卡包（和内置队伍一样：点备选卡片 = 这局走它）。只记这一局，不改攻略本身
  //   RUN_KEY = { 攻略id: { 楼层下标: 卡包 } }；“新开局清空”一起清
  const RUN_KEY = 'md-custom-guides-run';
  let run; try { run = JSON.parse(localStorage.getItem(RUN_KEY) || '{}') || {}; } catch { run = {}; }
  const saveRun = () => { try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch {} };
  // R129：一局里同一个卡包只走一次（普通版 / 复刻版算同一个）。这局手选的优先（可以是攻略外的包）；没手选就拿首选，首选已走过就往下找备选；都走过了是 -1
  const fam = x => nk(PACKS[x]).replace(/复刻$/, '');
  function planOf(g) {
    const r = run[lib.active] || {}, man = {}, taken = new Map(), out = [];
    for (let i = 0; i < FLOORS; i++) { const x = r[i]; if (x == null || PACKS[x] == null || x === ECON_ID && i || taken.has(fam(x))) continue; man[i] = x; taken.set(fam(x), i); }
    for (let i = 0; i < FLOORS; i++) { if (man[i] != null) { out.push(man[i]); continue; }
      const x = g.floors[i].p.find(y => !taken.has(fam(y))); out.push(x == null ? -1 : x); if (x != null) taken.set(fam(x), i); }
    return out;
  }
  const pickOf = (g, i) => { const x = planOf(g)[i]; return x == null ? -1 : x; };
  const roleOf = (f, x) => { const k = f.p.indexOf(x); return k < 0 ? '攻略外' : k ? '备选 ' + k : '首选'; };
  // 同一个包在别的楼层走（返回楼层号，0 = 没有）
  const elsewhere = (g, i, x) => planOf(g).findIndex((y, j) => j !== i && y >= 0 && fam(y) === fam(x)) + 1;
  const setRun = (i, x) => { const r = run[lib.active] = run[lib.active] || {}; for (const j of Object.keys(r)) if (+j !== i && PACKS[r[j]] != null && fam(r[j]) === fam(x)) delete r[j]; r[i] = x; fInfo = ''; fBoss = ''; saveRun(); };
  // 首选重复的卡包：[{ x, fl: [楼层] }]
  const dupFirst = g => { const m = new Map(); g.floors.forEach((f, i) => { if (!f.p.length) return; const k = fam(f.p[0]); if (!m.has(k)) m.set(k, { x: f.p[0], fl: [] }); m.get(k).fl.push(i + 1); }); return [...m.values()].filter(d => d.fl.length > 1); };
  const dupHTML = g => dupFirst(g).map(d => `<p class="r108warn">第 ${d.fl.join('、')} 层首选都是「${packLabel(PACKS[d.x])}」，一局只能走一次，请换掉重复的。</p>`).join('');
  // 卡包页：和内置队伍一样的横排大图主卡（这局走的）+ 其余小卡；点小卡 = 这局改走它；角上“详情”展开资料
  function floorHTML(g, fl) {
    const i = fl - 1, f = g.floors[i]; if (!f) return '';
    const adv = fl >= ADV_FROM ? (g.adv[fl - ADV_FROM] || []) : [], list = advList(fl), pts = adv.reduce((s, x) => s + (list[x] ? list[x].points : 0), 0);
    const head = `<div class="r77fh"><b>我的攻略 · 第 ${fl} 层</b><small>${esc(g.title || '')}</small><button type="button" data-r77-edit="${esc(lib.active)}">编辑</button></div>`;
    const x0 = pickOf(g, i);
    if (x0 < 0) return `<div class="r77page2">${head}<p class="${f.p.length ? 'r108warn' : 'minor'}">${f.p.length ? `攻略选的${f.p.map(x => `「${packLabel(PACKS[x])}」在第 ${elsewhere(g, i, x)} 层走`).join('，')}，一局只能走一次，这层请另选。` : `这份攻略第 ${fl} 层还没选卡包。`}</p><button type="button" data-r77-go="pack">选卡包</button></div>`;
    const n0 = PACKS[x0], cover = packImg(n0), moved = x0 !== f.p[0], hand = (run[lib.active] || {})[i] === x0, firstAt = moved && f.p.length ? elsewhere(g, i, f.p[0]) : 0;
    const notes = [x0 === ECON_ID ? `<p class="r54l"><b>经济</b><span class="r54t">${esc(ECON_TIP)}</span></p>` : '', f.n ? `<p class="r54l"><b>备注</b><span class="r54t">${esc(f.n)}</span></p>` : '', adv.length ? `<p class="r54l"><b>制约</b><span class="r54t">${adv.map(x => esc((list[x] || {}).name || '')).join('、')}（本层 ${pts} 分）</span></p>` : ''].join('');
    const infoBtn = x => `<button type="button" class="r77infoBtn" data-r77-info="${i}:${x}" title="出现楼层、Boss、饰品、事件">详情</button>`;
    const main = `<div class="visual chosen r58main r77main"><div class="r58cover">${cover ? `<img src="${esc(cover)}" alt="${packLabel(n0)}卡包封面" loading="lazy">` : '<span class="r75noimg r77qcover">?</span>'}</div><div class="r58body"><div class="r58head"><b>${packLabel(n0)}</b><em>✓ 当前计划</em><small class="r77role">${roleOf(f, x0)}</small>${infoBtn(x0)}</div>${giftIcons(packGifts(n0))}${notes ? `<div class="r54card">${notes}</div>` : ''}</div></div>`;
    const cands = f.p.filter(x => x !== x0).map(x => { const nm = PACKS[x], im = packImg(nm), at = elsewhere(g, i, x), gone = at && at < fl;
      return `<div class="r58cand-wrap"><button type="button" class="visual r58cand" data-r77-run="${i}:${x}"${gone ? ' disabled style="opacity:.55"' : ''} title="${gone ? '一局只能走一次' : '这局走这个卡包'}"><span class="r58cimg">${im ? `<img src="${esc(im)}" alt="${packLabel(nm)}卡包封面" loading="lazy">` : '<span class="r75noimg r77qcover">?</span>'}</span><span class="r58cbody"><b>${packLabel(nm)}</b><em>${roleOf(f, x)} · ${at ? `第 ${at} 层${gone ? '已走' : '要走，点一下改到这层'}` : '点一下改走这个'}</em>${giftIcons(packGifts(nm))}</span></button>${infoBtn(x)}</div>`; }).join('');
    const fx = fInfo.split(':').map(Number), detail = fInfo && fx[0] === i && (fx[1] === x0 || f.p.includes(fx[1])) ? infoHTML(fx[1], fBoss).replace('data-r75-info=""', 'data-r77-info="close"') : '';
    return `<div class="r77page2">${head}<div class="r14packrow r58layout">${main}${cands ? `<div class="r58cands">${cands}</div>` : ''}</div>
      ${firstAt && !hand ? `<p class="minor">首选「${packLabel(PACKS[f.p[0]])}」在第 ${firstAt} 层走，这层自动换成${roleOf(f, x0)}。</p>` : moved ? `<p class="minor">这局改走了${roleOf(f, x0)}${f.p.includes(x0) ? '' : '的卡包，攻略本身没改'}。${!f.p.length || firstAt && firstAt < fl ? '' : `<button type="button" class="r75link" data-r77-run="${i}:${f.p[0]}">改回首选 ${packLabel(PACKS[f.p[0]])}</button>`}</p>` : ''}
      ${detail || `<p class="minor">${f.p.length > 1 && !moved ? '没刷到首选就点下面的备选卡片，这局就改走它。' : ''}“详情”看出现楼层、Boss、饰品、事件。</p>`}</div>`;
  }
  const PAGE_FLOOR0 = { '玩法': 'play', '开局 / 路线': 'route', '饰品': 'gifts' };
  const PAGE_FLOOR = { '卡包': 'floor', '饰品 / 路线': 'gifts', '商店': 'shop', '饰品合成': 'check', '收集核对': 'check', '制约': 'none' };
  // R130：玩法页列出自己写的每层备注；制约页列出自己勾的制约
  const playHTML = g => { const l = g.floors.map((f, i) => f.n ? `<p><b>第 ${i + 1} 层</b>　${esc(f.n)}</p>` : '').join('');
    return `${skillsView(g)}<div class="r77box">${l || '<p class="minor">打法写在每层备注里，这份还没写。</p>'}<button type="button" data-r77-go="note">编辑楼层备注</button></div>`; };
  const trialHTML = (g, fl) => { const l = advList(fl), on = (g.adv[fl - ADV_FROM] || []).map(x => l[x]).filter(Boolean), all = g.adv.reduce((n, a, k) => n + a.reduce((m, x) => m + ((advList(k + ADV_FROM)[x] || {}).points || 0), 0), 0);
    return `<div class="r77box"><b class="r77h">第 ${fl} 层制约 · ${on.reduce((n, a) => n + a.points, 0)} 分（11–15 层共 ${all} 分）</b>${on.map(a => `<p><b>${esc(a.name)}</b>　${a.points} 分<br><span class="minor">${esc(a.rule)}</span></p>`).join('') || '<p class="minor">这层没有勾制约。</p>'}<button type="button" data-r77-go="pack">编辑制约</button></div>`; };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-r77-got],[data-r77-gotreset],[data-r77-run]'); if (!b || !lib.active) return;
    if (b.dataset.r77Run) { const [i, x] = b.dataset.r77Run.split(':').map(Number); setRun(i, x); return sync(); }
    if (b.dataset.r77Got) { flipGot(b.dataset.r77Got); sync(); } else newRun(); });
  const newRun = () => { if (!ask('新开局：清空这份攻略记下的“已获得”和这局改走的卡包？')) return false; got[lib.active] = []; run[lib.active] = {}; saveRun(); saveGot(); sync(); W.MD_CG_SWITCH?.(); return true; };
  // 只在内容变了时才改 DOM，避免和主程序的重绘互相触发
  const put = (parent, cls, html, where) => { let el = parent.querySelector(':scope > .' + cls);
    if (!el) { el = document.createElement('div'); el.className = cls; if (where === 'first') parent.prepend(el); else if (where) where.after(el); else parent.append(el); }
    if (el.dataset.k !== html) {
      // 1.16.3：重画前记下展开的栏和滚动位置，画完恢复（以前点饰品后展开的“详情 / 整局饰品核对”会全部收起）
      const dkey = (d, i) => (d.className || '') + '|' + (d.querySelector(':scope > summary')?.textContent || '').replace(/[\d✓／/（）()\s]+/g, '').slice(0, 30) + '|' + (d.querySelector('[data-item],[data-r77-got],[data-mdpack],[data-mdboss]')?.getAttribute('data-item') || '');
      const was = [...el.querySelectorAll('details')].map((d, i) => ({ k: dkey(d, i), open: d.open }));
      const scr = []; for (let a = el; a && a !== document.documentElement; a = a.parentElement) if (a.scrollTop) scr.push([a, a.scrollTop]);
      el.innerHTML = html; el.dataset.k = html;
      if (was.some(w => w.open)) { const now = [...el.querySelectorAll('details')], used = new Set();
        now.forEach((d, i) => { let j = was.findIndex((w, x) => !used.has(x) && w.k === dkey(d, i)); if (j < 0 && now.length === was.length) j = i; if (j >= 0 && was[j]) { used.add(j); if (was[j].open) d.open = true; } }); }
      scr.forEach(([a, t]) => { a.scrollTop = t; });
    } return el; };
  // R77j：鼠标滚轮换页签（所有队伍）：当前页滚到底再往下滚 → 下一个页签（卡包 → 饰品 → 商店 → 核对）；在顶部往上滚 → 上一个。
  //   要连续滚一小段才换（触控板不会一碰就跳），换完停 0.6 秒
  // R80：最后一个页签滚到底 → 下一层的第一个页签；第一个页签顶部往上滚 → 上一层的最后一个页签（滚到底部）。
  //   “⋯”里“滚轮翻页”可以关掉（localStorage md-wheel-pages = '0'）
  const WHEEL_KEY = 'md-wheel-pages', wheelOn = () => { try { return localStorage.getItem(WHEEL_KEY) !== '0'; } catch { return true; } };
  function wheelPref() {
    const grid = document.querySelector('#refBody .r67prefsGrid'); if (!grid) return;
    const on = wheelOn(), html = `<span>滚轮翻页</span><em>${on ? '开' : '关'}</em>`;
    let b = grid.querySelector('[data-r80wheel]');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.r80wheel = '1'; b.title = '页面滚到底再往下滚，换到下一页 / 下一层'; grid.appendChild(b); }
    if (b.innerHTML !== html) b.innerHTML = html; b.classList.toggle('on', on);
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-r80wheel]'); if (!b) return; e.preventDefault(); try { localStorage.setItem(WHEEL_KEY, wheelOn() ? '0' : '1'); } catch {} wheelPref(); });
  const floorSel = () => document.getElementById('floor');
  // 现在显示的是哪一页（宽窗口里页面的 offsetLeft 带左边距，要减掉第一页的）
  const railPage = rail => { const k = [...(rail && rail.children || [])]; if (!k.length) return null; const o = k[0].offsetLeft; return k.reduce((a, p) => Math.abs(p.offsetLeft - o - rail.scrollLeft) < Math.abs(a.offsetLeft - o - rail.scrollLeft) ? p : a); };
  function wheelFloor(dir) { // 换到相邻楼层；dir>0 停在第一个页签顶部，dir<0 停在最后一个页签底部
    const s = floorSel(); if (!s) return false; const n = +s.value + dir; if (n < 0 || n > s.options.length - 1) return false;
    s.value = String(n); s.dispatchEvent(new Event('change', { bubbles: true }));
    setTimeout(() => { const tabs = [...document.querySelectorAll('.r14nav [data-r14-tab]')], t = dir > 0 ? tabs[0] : tabs[tabs.length - 1];
      if (t && !t.classList.contains('chosen')) t.click();
      setTimeout(() => { const page = railPage(document.getElementById('r14Rail')); if (page) page.scrollTop = dir > 0 ? 0 : page.scrollHeight; }, 450); }, 80);
    return true;
  }
  { let acc = 0, accT = 0, lock = 0;
    document.addEventListener('wheel', e => {
      if (!wheelOn()) return;
      const rail = document.getElementById('r14Rail'); if (!rail || !rail.contains(e.target) || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      // 里面还有能上下滚的小区域（比如展开的长列表）就先滚它
      for (let el = e.target; el && el !== rail; el = el.parentElement) {
        const oy = getComputedStyle(el).overflowY; if (!/auto|scroll/.test(oy) || el.scrollHeight <= el.clientHeight + 1) continue;
        if (e.deltaY > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 1) { acc = 0; return; }
        break; }
      const now = Date.now(); if (now < lock) { e.preventDefault(); return; }
      if (now - accT > 500 || Math.sign(acc) !== Math.sign(e.deltaY)) acc = 0; accT = now; acc += e.deltaY;
      if (Math.abs(acc) < 100) return;
      const dir = acc > 0 ? 1 : -1; acc = 0;
      const tabs = [...document.querySelectorAll('.r14nav [data-r14-tab]')], cur = tabs.findIndex(t => t.classList.contains('chosen'));
      const edge = tabs.length && (dir > 0 ? cur === tabs.length - 1 : cur === 0);
      if (edge) { if (wheelFloor(dir)) { lock = now + 800; e.preventDefault(); } return; }
      const btns = [...document.querySelectorAll('.r14nav button')], btn = dir > 0 ? btns[btns.length - 1] : btns[0];
      if (!btn || btn.disabled) { if (wheelFloor(dir)) { lock = now + 800; e.preventDefault(); } return; }
      const before = rail.scrollLeft; btn.click(); lock = now + 600; e.preventDefault();
      setTimeout(() => { if (rail.scrollLeft === before) return; const page = railPage(rail); if (page) page.scrollTop = dir > 0 ? 0 : page.scrollHeight; }, 450);
    }, { passive: false }); }
  // R77h：内置队伍（作者的队伍）卡包页也加“详情”：每张卡包卡片一个小按钮，详情展开在卡包下面
  let bInfo = '', bInfoFl = -1, bBoss = '';
  const packIdx = n => PACKS.findIndex(p => nk(p) === nk(n));
  function builtinInfo(fl) {
    if (bInfoFl !== fl) { bInfo = ''; bBoss = ''; bInfoFl = fl; }
    for (const row of document.querySelectorAll('#r14Rail .r14page:not([data-r77]) .r14packrow')) {
      const add = (host, name) => { if (!host || !name || packIdx(name) < 0 || host.querySelector(':scope > .r77binfoBtn')) return;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'r77infoBtn r77binfoBtn'; b.dataset.r77Binfo = name; b.textContent = '详情'; b.title = '出现楼层、Boss、饰品、事件'; host.appendChild(b); };
      const main = row.querySelector('.r58main'); add(main && main.querySelector('.r58head'), main && main.dataset.pack);
      for (const w of row.querySelectorAll('.r58cand-wrap')) add(w, (w.querySelector('[data-pack]') || {}).dataset?.pack);
      const x = packIdx(bInfo), html = bInfo && x >= 0 ? infoHTML(x, bBoss).replace('data-r75-info=""', 'data-r77-binfo="close"') : '';
      let box = row.nextElementSibling && row.nextElementSibling.classList.contains('r77binfo') ? row.nextElementSibling : null;
      if (!html) { box?.remove(); continue; }
      if (!box) { box = document.createElement('div'); box.className = 'r77binfo'; row.after(box); }
      if (box.dataset.k !== html) { box.innerHTML = html; box.dataset.k = html; }
    }
  }
  document.addEventListener('click', e => {
    const bb = e.target.closest('.r77binfo [data-r75-boss], .r77binfo [data-r75-boss-close]');
    if (bb) { e.stopPropagation(); e.preventDefault();
      bBoss = bb.dataset.r75BossClose || bBoss === bb.dataset.r75Boss ? '' : bb.dataset.r75Boss; sync();
      if (bBoss) document.querySelector('.r77binfo .r75bossDet')?.scrollIntoView({ block: 'nearest' }); return; }
    const b = e.target.closest('[data-r77-binfo]'); if (!b) return; e.stopPropagation(); e.preventDefault();
    bInfo = b.dataset.r77Binfo === 'close' || bInfo === b.dataset.r77Binfo ? '' : b.dataset.r77Binfo; bBoss = ''; sync();
    if (bInfo) document.querySelector('.r77binfo')?.scrollIntoView({ block: 'nearest' }); }, true);
  let busy = false;
  function sync() {
    if (busy) return; busy = true;
    try {
      wheelPref();
      builtinInfo(curFloor());
      const act = entryOf(lib.active), g = act && act.g, fl = curFloor();
      document.body.classList.toggle('r77on', !!g);
      // R128：换了攻略就换成它自己的皮肤
      const skinId = g ? act.id : ''; if ((document.body.dataset.r77id || '') !== skinId) { if (skinId) document.body.dataset.r77id = skinId; else delete document.body.dataset.r77id; W.MD_TEAM_THEME_REFRESH?.(); setTimeout(() => W.MD_CG_SWITCH?.()); }
      const box = document.querySelector('.r24teams');
      if (box && box.parentElement) { document.querySelectorAll('.r75entry').forEach(x => x.remove()); put(box.parentElement, 'r77row', rowHTML(), box);
        const row = box.parentElement.querySelector(':scope > .r77row');
        if (g) put(box.parentElement, 'r77lineupWrap', lineupHTML(g), row); else box.parentElement.querySelector(':scope > .r77lineupWrap')?.remove(); }
      for (const page of document.querySelectorAll('#r14Rail .r14page')) {
        const name = page.getAttribute('aria-label') || '', kind = !g ? '' : fl ? PAGE_FLOOR[name] : PAGE_FLOOR0[name];
        if (!kind) { delete page.dataset.r77; page.querySelectorAll(':scope > .r77page').forEach(x => x.remove()); continue; }
        page.dataset.r77 = kind;
        const html = kind === 'floor' ? floorHTML(g, fl) : kind === 'route' ? routeHTML(g) : kind === 'gifts' ? giftsHTML(g, fl) : kind === 'shop' ? shopHTML(g, fl) : kind === 'check' ? checkHTML(g) : kind === 'play' ? playHTML(g) : trialHTML(g, fl);
        put(page, 'r77page', html, kind === 'floor' || kind === 'route' || kind === 'shop' ? 'first' : null);
      }
      const sel = document.getElementById('team');
      if (sel) { let bd = document.getElementById('r77badge');
        if (g) { const nm = label(act, lib.list.indexOf(act)), tx = act.g.title ? '✎ ' + nm : nm; // 没起名时 label 已经是“我的攻略 N”
          if (!bd) { bd = document.createElement('button'); bd.type = 'button'; bd.id = 'r77badge'; bd.className = 'r77badge'; bd.title = '点一下回到阵容页换队伍'; sel.after(bd); }
          if (bd.textContent !== tx) bd.textContent = tx;
          const seal = document.getElementById('r66seal'); if (seal && bd.nextElementSibling !== seal) bd.after(seal); }
        else bd?.remove(); }
      const cmd = document.getElementById('command'), sub = document.getElementById('subline');
      if (g && fl && cmd) { const f = g.floors[fl - 1], px = pickOf(g, fl - 1), t = `第 ${fl} 层 · 我的攻略：${px >= 0 ? W.MD_GAME_PACK_NAME(PACKS[px]) : f.p.length ? '首选重复，请另选' : '还没选卡包'}`;
        if (cmd.textContent !== t) cmd.textContent = t;
        const s2 = f && f.p.length > 1 ? '其余：' + f.p.filter(x => x !== px).map(x => W.MD_GAME_PACK_NAME(PACKS[x])).join('、') : (f && f.n) || '';
        if (sub && sub.textContent !== s2) sub.textContent = s2; }
      const st = document.getElementById('r22strip');
      if (g && st) {
        const nm = label(act, lib.list.indexOf(act));
        let sh;
        if (!fl) {
          sh = `<b>✎ ${esc(nm)} · 点 ▾ 展开</b>`;
        } else {
          const px = pickOf(g, fl - 1), pn = px >= 0 ? PACKS[px] : '', src = pn ? packImg(pn) : '';
          sh = `${src ? `<img src="${esc(src)}" alt="">` : ''}<b>${packLabel(pn || '本层未选卡包')}</b><span class="r22stripgift"><span><small>✎ ${packLabel(nm)}</small></span></span>`;
        }
        if (st.dataset.r77s !== sh) { st.innerHTML = sh; st.dataset.r77s = sh; }
      } else if (st && st.dataset.r77s) {
        delete st.dataset.r77s;
      }
    } finally { busy = false; }
  }
  if (typeof MutationObserver === 'undefined') return; // 检查脚本（tools/check.cjs）里没有浏览器环境
  let queued = false;
  W.MD_CG_SYNC = () => { if (!busy) sync(); }; // R240：换阵容重画时马上补上“我的攻略”，不晚一帧（晚了页面会跳）
  new MutationObserver(() => { if (busy || queued) return; queued = true; requestAnimationFrame(() => { queued = false; sync(); }); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  W.addEventListener('md-custom-guides', () => setTimeout(sync));
  sync();
  // 网页版：链接带 ?cg=分享码 时导入成新的一份并选中
  const q = (location.search.match(/[?&]cg=([^&]+)/) || [])[1];
  if (q) setTimeout(async () => {
    // R130：导入一次就把 ?cg= 从地址里去掉，刷新不会再多一份；已经有一样的就直接选中它
    try { const u = new URL(location.href); u.searchParams.delete('cg'); history.replaceState(history.state, '', u); } catch {}
    try { const g = await decode(decodeURIComponent(q)), k = JSON.stringify(g), had = lib.list.find(e => JSON.stringify(e.g) === k);
      if (had) { lib.active = lib.edit = had.id; guide = had.g; save(); resetUi('这份攻略之前导入过，已选为当前队伍'); open(); return; }
      if (!addGuide(g, 'import')) { tell(`最多存 ${MAX_GUIDES} 份，先删掉不用的再导入。`); return; }
      lib.active = lib.edit; save(); resetUi('已从链接导入' + (g.title ? '：' + g.title : '') + '，并选为当前队伍'); } catch (err) { ui.msg = '链接里的分享码打不开：' + whyBad(err); } open(); }, 600);
  W.MD_CUSTOM_GUIDE = { open, close, encode, decode, get: () => JSON.parse(JSON.stringify(guide)), stats: teamStats, lib: () => JSON.parse(JSON.stringify(lib)), sync,
    floorMissing: fl => { const act = entryOf(lib.active); if (!act || !fl || fl >= FLOORS) return null; const px = pickOf(act.g, fl - 1); if (px < 0) return null; const nm = PACKS[px]; return { pack: nm, missing: packGifts(nm).filter(cn => !isGot(cn) && !isShort(act.g, cn)) }; },
    toggleGot: cn => { if (!lib.active) return; flipGot(cn); sync(); },
    // R129：给主程序（识屏、搜索、饰品详情）用的。on() 为假时主程序照旧用内置队伍
    on: () => !!entryOf(lib.active), name: () => { const a = entryOf(lib.active); return a ? label(a, lib.list.indexOf(a)) : ''; },
    kws: () => { const a = entryOf(lib.active); return a ? teamKwRank(a.g) : []; }, onField: () => counts(entryOf(lib.active).g).on,
    skills: () => { const a = entryOf(lib.active); return a ? skillsView(a.g, true) : ''; },
    isGot, starts: cn => entryOf(lib.active).g.gifts.some(x => canon(GIFTS[x]) === canon(cn)), newRun,
    at: fl => { const x = pickOf(entryOf(lib.active).g, fl - 1); return x < 0 ? '' : PACKS[x]; },
    need: (cn, k) => needInfo(entryOf(lib.active).g, cn, k), setRun: (fl, n) => { const x = packIdx(n); if (x < 0 || !(fl >= 1 && fl <= FLOORS)) return false; setRun(fl - 1, x); sync(); return true; },
    // 这个卡包在这份攻略里的位置
    role: (n, fl) => { const g = entryOf(lib.active).g, x = packIdx(n), i = fl - 1, f = g.floors[i], gs = okFirst(g, packGifts(PACKS[x] || n)), kw = teamKwRank(g).map(t => t.k);
      const miss = gs.filter(c => !isGot(c) && !isShort(g, c)).sort((a, b) => kw.includes((giftInfo(b) || {}).keyword) - kw.includes((giftInfo(a) || {}).keyword));
      const k = f ? f.p.findIndex(y => fam(y) === fam(x)) : -1, at = x < 0 ? 0 : elsewhere(g, i, x), hand = f && (run[lib.active] || {})[i] === x;
      const [tag, cls, rank] = at && at <= i ? [`第 ${at} 层已走`, 'avoid', -40] : hand ? ['这局已选', 'top', 130] : k === 0 ? ['本层首选', 'top', 120] : k > 0 ? ['备选 ' + k, 'plan', 90 - k * 3] : at ? [`第 ${at} 层计划`, 'plan', 20] : ['攻略外', '', 0];
      return { tag, cls, rank, missing: miss, note: f && (k === 0 || hand) ? f.n : '' }; },
    // 饰品在这份攻略里的位置（饰品详情页用）
    grade: cn => { const g = entryOf(lib.active).g, c = canon(cn), same = n => canon(n) === c; if (g.gifts.some(x => same(GIFTS[x]))) return '开局观测';
      const i = planOf(g).findIndex(x => x >= 0 && packGifts(PACKS[x]).some(same)); if (i >= 0) return `第 ${i + 1} 层卡包专属`;
      const st = shopTier(g), n = st.names.find(same); if (n) return '商店推荐（' + st.lab[n] + '）';
      const f = ((W.MD_SEARCH_DATA && W.MD_SEARCH_DATA.fusion) || []).find(y => y.k && same(y.o)); return f && shopKws(g).some(t => t.k === f.k) && needInfo(g, f.o, f.k).ok ? '体系合成，人数够' : '没有列入'; } };
})();