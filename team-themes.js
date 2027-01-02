// R70：方案 1【处理 C · 精修多层矢量家徽】＋ 全 14 队「专属具象物件进度条」＋ 护眼暗色配色 ＋ 纯队伍本名 ＋ 呼破12罪人后台选择 ＋ 补位说明横向收起 ＋ 设置一键开关
(function () {
  'use strict';

  const PREF_KEY = 'md_r67b_prefs';
  // R86：柔和动效三档——motionOn:false＝关；motionOn:true＋motionForce:false＝跟随系统（系统“减少动画”时不动）；motionForce:true＝开（不管系统设置）
  const DEFAULT_PREFS = { themeOn: true, bannerOn: true, foilOn: false, motionOn: true, motionForce: false };

  function loadPrefs() {
    try {
      const raw = typeof localStorage !== 'undefined' && localStorage.getItem ? localStorage.getItem(PREF_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          themeOn: parsed.themeOn !== false,
          bannerOn: true,
          foilOn: false,
          motionOn: parsed.motionOn !== false,
          motionForce: parsed.motionOn !== false && parsed.motionForce === true
        };
      }
    } catch (_) {}
    return { ...DEFAULT_PREFS };
  }

  function savePrefs(p) {
    try {
      if (typeof localStorage !== 'undefined' && localStorage.setItem) {
        localStorage.setItem(PREF_KEY, JSON.stringify(p));
      }
    } catch (_) {}
  }

  let prefs = loadPrefs();
  let lastState = null;
  const paletteKey = 'md_team_palettes';
  let teamPalettes = {};
  try { teamPalettes = JSON.parse(localStorage.getItem(paletteKey)) || {}; } catch (_) {}

  const THEMES = {
    poiseRuptureTeam: { theme: 'jade-seal', shape: 'scroll', layout: 'squad', seal: '鸿园' },
    gyPoise:          { theme: 'jade-seal', shape: 'scroll', layout: 'squad', seal: '鸿园' },
    burnVideo:        { theme: 'ember-forge', shape: 'chamfer', layout: 'squad', seal: '烧震' },
    wedgeVideo:       { theme: 'wedge-steel', shape: 'shard', layout: 'squad', seal: '楔子' },
    gyWedge:          { theme: 'wedge-steel', shape: 'shard', layout: 'squad', seal: '楔子' },
    wedgeOutis:       { theme: 'wedge-steel', shape: 'shard', layout: 'solo', seal: '楔单' },
    middleTeam:       { theme: 'envy-chain', shape: 'chamfer', layout: 'squad', seal: '中指' },
    despairRodion:    { theme: 'abyss-tears', shape: 'shard', layout: 'solo', seal: '泪锋' },
    pinkyVideo:       { theme: 'crimson-silk', shape: 'scroll', layout: 'solo', seal: '蛛巢' },
    crimsonSinclair:  { theme: 'rouge-atelier', shape: 'scroll', layout: 'solo', seal: '红神' },
    crimsonRing:      { theme: 'rouge-atelier', shape: 'scroll', layout: 'squad', seal: '红环' },
    noirCharge:       { theme: 'noir-workshop', shape: 'chamfer', layout: 'squad', seal: '黑派' },
    noirHonglu:       { theme: 'noir-workshop', shape: 'chamfer', layout: 'solo', seal: '经理' },
    noirYisang:       { theme: 'noir-workshop', shape: 'chamfer', layout: 'solo', seal: '黑箱' },
    noirIshmael:      { theme: 'noir-workshop', shape: 'chamfer', layout: 'solo', seal: '染坊' },
    jeongIshmael:     { theme: 'hanafuda-indigo', shape: 'scroll', layout: 'solo', seal: '花札' },
    wildHeathcliff:   { theme: 'storm-heath', shape: 'shard', layout: 'solo', seal: '狂猎' },
// R227<
    gyCharge:         { theme: 'noir-workshop', shape: 'chamfer', layout: 'squad', seal: '圣域' },
// >R227
    drunkenSinclair:  { theme: 'bamboo-moon', shape: 'scroll', layout: 'solo', seal: '醉手' }
  };

  const paletteLabels = {/*R227<*/ gyCharge: '黑唐 · 圣域金',/*>R227*/
    gyPoise: '鸿园 · 翡翠', poiseRuptureTeam: '鸿园 · 翡翠', burnVideo: '烧震 · 暖铜', wedgeVideo: '楔子呼震 · 钢青', gyWedge: '楔子呼震 · 钢青',
    wedgeOutis: '楔子奥 · 古金', middleTeam: '中指 · 柔紫', despairRodion: '泪锋 · 冰蓝',
    pinkyVideo: '蛛巢 · 绯红', crimsonSinclair: '红神 · 朱砂', crimsonRing: '红环 · 玫瑰',
    noirCharge: '黑派 · 雾银', noirHonglu: '经理宝 · 苔绿', noirYisang: '黑箱 · 石墨', noirIshmael: '黑派玛 · 靛橙',
    jeongIshmael: '花札 · 暖杏', wildHeathcliff: '狂猎 · 灰紫',
    drunkenSinclair: '醉手 · 竹青'
  };

  // R70：14 队家徽元信息（处理 C · 精修多层矢量家徽，区分单通/伪单/组队与外框角标）
  const CREST_META = {
    poiseRuptureTeam: { mode: 'squad', stamp: '组队' },
    gyPoise:          { mode: 'squad', stamp: '组队' },
    burnVideo:        { mode: 'squad', stamp: '组队' },
    wedgeVideo:       { mode: 'squad', stamp: '组队' },
    gyWedge:          { mode: 'squad', stamp: '组队' },
    wedgeOutis:       { mode: 'solo',  stamp: '单通' },
    middleTeam:       { mode: 'squad', stamp: '组队' },
    despairRodion:    { mode: 'solo',  stamp: '单通' },
    pinkyVideo:       { mode: 'solo',  stamp: '伪单' },
    crimsonSinclair:  { mode: 'solo',  stamp: '单通' },
    crimsonRing:      { mode: 'squad', stamp: '组队' },
    noirCharge:       { mode: 'squad', stamp: '组队' },
    noirHonglu:       { mode: 'solo',  stamp: '单通' },
    noirYisang:       { mode: 'solo',  stamp: '单通' },
    noirIshmael:      { mode: 'solo',  stamp: '单通' },
    jeongIshmael:     { mode: 'solo',  stamp: '单通' },
    wildHeathcliff:   { mode: 'solo',  stamp: '单通' },
// R227<
    gyCharge:         { mode: 'squad', stamp: '组队' },
// >R227
    drunkenSinclair:  { mode: 'solo',  stamp: '单通' }
  };

  const SINNERS = ['Yi Sang', 'Faust', 'Don Quixote', 'Ryoshu', 'Meursault', 'Hong Lu', 'Heathcliff', 'Ishmael', 'Rodion', 'Sinclair', 'Outis', 'Gregor'];
  const sinnerOf = w => {
    const s = String(w || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return SINNERS.find(n => s.endsWith(n)) || s;
  };
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const normKey = s => String(s || '').replace(/[\s·・:：!！,，'’]/g, '').toLowerCase();

  let giftTierMap = null;
  function lookupGiftTier(name) {
    if (!giftTierMap) {
      giftTierMap = new Map();
      const kb = typeof window !== 'undefined' ? window.MD_KB_GIFTS : null;
      if (kb) {
        for (const [en, g] of Object.entries(kb)) {
          if (!g || !g.tier) continue;
          if (g.cn) giftTierMap.set(normKey(g.cn), g.tier);
          giftTierMap.set(normKey(en), g.tier);
        }
      }
    }
    return giftTierMap.get(normKey(name)) || '';
  }

  // R70：全 14 队「处理 C · 精修多层矢量家徽」（零重复 1 号位专属纹章）
  function heraldicCrestSvg(team) {
    const meta = CREST_META[team] || { mode: 'squad', stamp: '组队' };
    const gid = 'r70g-' + String(team).replace(/[^a-zA-Z0-9_-]/g, '');
    const frameMarks = meta.mode === 'solo'
      ? '<path d="M32 3 L34 7 L30 7 Z M32 61 L34 57 L30 57 Z M3 32 L7 30 L7 34 Z M61 32 L57 30 L57 34 Z" fill="var(--tt-accent)" opacity="0.82"/>'
      : '<path d="M7 11 L7 7 L11 7 M53 7 L57 7 L57 11 M7 53 L7 57 L11 57 M53 57 L57 57 L57 53" fill="none" stroke="var(--tt-gold)" stroke-width="1.3" opacity="0.72"/><circle cx="10" cy="10" r="1.4" fill="var(--tt-gold)" opacity="0.85"/><circle cx="54" cy="10" r="1.4" fill="var(--tt-gold)" opacity="0.85"/>';

    const ring =
      '<defs>' +
        '<radialGradient id="' + gid + '" cx="50%" cy="45%" r="62%">' +
          '<stop offset="0%" stop-color="var(--tt-accent)" stop-opacity="0.22"/>' +
          '<stop offset="68%" stop-color="var(--tt-panel)" stop-opacity="0.96"/>' +
          '<stop offset="100%" stop-color="var(--tt-bg)" stop-opacity="1"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<rect width="64" height="64" fill="url(#' + gid + ')"/>' +
      '<circle cx="32" cy="32" r="27" fill="none" stroke="var(--tt-gold)" stroke-width="1.2" opacity="0.68"/>' +
      '<circle cx="32" cy="32" r="23.5" fill="none" stroke="var(--tt-gold)" stroke-width="0.65" stroke-dasharray="2 2" opacity="0.48"/>' +
      frameMarks;

    let art = '';
    if (team === 'poiseRuptureTeam' || team === 'gyPoise') {
      // 鸿园翡翠折扇扇骨 + 45° 玉玺菱印 + 金穗扇轴
      art =
        '<path d="M12 44 Q32 10 52 44 Z" fill="var(--tt-panel)" stroke="var(--tt-gold)" stroke-width="1.5"/>' +
        '<path d="M32 14 L32 45 M25 18 L32 45 M39 18 L32 45 M19 25 L32 45 M45 25 L32 45" stroke="var(--tt-accent)" stroke-width="1.05" opacity="0.82"/>' +
        '<rect x="21" y="21" width="22" height="22" rx="2" fill="none" stroke="var(--tt-gold)" stroke-width="1.4" transform="rotate(45 32 32)"/>' +
        '<circle cx="32" cy="44" r="3.4" fill="var(--tt-gold)" stroke="var(--tt-bg)" stroke-width="1.2"/>' +
        '<path d="M18 49 Q32 43 46 49" fill="none" stroke="var(--tt-gold)" stroke-width="1.4"/>';
    } else if (team === 'burnVideo') {
      // 拇指五槽黄铜左轮弹巢 + 黎明炽刃穿心
      art =
        '<circle cx="32" cy="33" r="14" fill="var(--tt-panel)" stroke="var(--tt-gold)" stroke-width="1.6"/>' +
        '<circle cx="32" cy="24" r="2.6" fill="var(--tt-bg)" stroke="var(--tt-accent)" stroke-width="1.2"/>' +
        '<circle cx="40.5" cy="29.5" r="2.6" fill="var(--tt-bg)" stroke="var(--tt-accent)" stroke-width="1.2"/>' +
        '<circle cx="37.2" cy="39.5" r="2.6" fill="var(--tt-bg)" stroke="var(--tt-accent)" stroke-width="1.2"/>' +
        '<circle cx="26.8" cy="39.5" r="2.6" fill="var(--tt-bg)" stroke="var(--tt-accent)" stroke-width="1.2"/>' +
        '<circle cx="23.5" cy="29.5" r="2.6" fill="var(--tt-bg)" stroke="var(--tt-accent)" stroke-width="1.2"/>' +
        '<path d="M32 10 L35.2 28 L32 51 L28.8 28 Z" fill="var(--tt-accent)" stroke="var(--tt-gold)" stroke-width="1.2"/>';
    } else if (team === 'wedgeVideo' || team === 'gyWedge') {
      // 双柄交叉楔子长枪 + 黎明翼盾（组队）
      art =
        '<polygon points="32,16 44,24 41,42 32,50 23,42 20,24" fill="var(--tt-panel)" stroke="var(--tt-gold)" stroke-width="1.5"/>' +
        '<path d="M14 50 L49 15 M50 50 L15 15" stroke="var(--tt-accent)" stroke-width="2" stroke-linecap="round"/>' +
        '<polygon points="50,14 48,22 42,16" fill="var(--tt-gold)"/>' +
        '<polygon points="14,14 22,16 16,22" fill="var(--tt-gold)"/>' +
        '<path d="M25 31 L32 23 L39 31 L32 41 Z" fill="var(--tt-seal-bg)" stroke="var(--tt-gold)" stroke-width="1.2"/>';
    } else if (team === 'wedgeOutis') {
      // 单柄斜刺骑士长枪 + 精密黄金星盘齿轮环（单通，与 wedgeVideo 严格区分）
      art =
        '<circle cx="32" cy="32" r="14" fill="none" stroke="var(--tt-gold)" stroke-width="1.4"/>' +
        '<circle cx="32" cy="32" r="8.5" fill="var(--tt-panel)" stroke="var(--tt-accent)" stroke-width="1.3"/>' +
        '<path d="M32 15 L32 19 M32 45 L32 49 M15 32 L19 32 M45 32 L49 32" stroke="var(--tt-gold)" stroke-width="1.4"/>' +
        '<path d="M14 50 L49 15" stroke="var(--tt-gold)" stroke-width="2.3" stroke-linecap="round"/>' +
        '<polygon points="51,13 49,22 42,15" fill="var(--tt-accent)" stroke="var(--tt-gold)" stroke-width="0.9"/>' +
        '<circle cx="32" cy="32" r="3" fill="var(--tt-gold)"/>';
    } else if (team === 'middleTeam') {
      // 斜向锻铁锁链 + 五角中指复仇盾 + 铁拳铆钉核心
      art =
        '<path d="M12 52 L52 12 M16 56 L56 16" stroke="var(--tt-gold)" stroke-width="1.15" opacity="0.32" stroke-dasharray="3 2"/>' +
        '<rect x="13" y="27" width="12" height="10" rx="5" transform="rotate(-35 19 32)" fill="var(--tt-bg)" stroke="var(--tt-accent)" stroke-width="2"/>' +
        '<rect x="39" y="27" width="12" height="10" rx="5" transform="rotate(-35 45 32)" fill="var(--tt-bg)" stroke="var(--tt-accent)" stroke-width="2"/>' +
        '<polygon points="32,14 45,25 40,47 24,47 19,25" fill="var(--tt-panel)" stroke="var(--tt-gold)" stroke-width="1.6"/>' +
        '<path d="M32 18 L32 45 M23 28 L41 28 M26 37 L38 37" stroke="var(--tt-accent)" stroke-width="1.4"/>' +
        '<circle cx="32" cy="30" r="5.5" fill="var(--tt-bg)" stroke="var(--tt-gold)" stroke-width="1.4"/>' +
        '<circle cx="32" cy="30" r="2.1" fill="var(--tt-accent)"/>';
    } else if (team === 'drunkenSinclair') {
      // 酒葫芦 + 酒纹 + 两片竹叶（竹影月夜）
      art =
        '<path d="M29 13h6l-1 6c5 1 7 7 3 11c9 2 12 9 10 15c-2 6-8 8-15 8s-13-2-15-8c-2-6 1-13 10-15c-4-4-2-10 3-11Z" fill="var(--tt-bg)" stroke="var(--tt-gold)" stroke-width="1.6"/>' +
        '<path d="M26 30q6 3 12 0" stroke="var(--tt-accent)" stroke-width="2" fill="none"/>' +
        '<path d="M22 42q5-4 10 0t10 0" stroke="var(--tt-accent)" stroke-width="1.5" fill="none"/>' +
        '<path d="M42 17q8-4 13 0q-7 3-13 0ZM10 40q6-6 11-5q-4 6-11 5Z" fill="var(--tt-accent)"/>';
    } else if (team === 'despairRodion') {
      // 凛冬泪锋冰晶大剑 + 悲叹羽环 + 中央泪晶
      art =
        '<path d="M18 22 Q12 32 21 42 M46 22 Q52 32 43 42" fill="none" stroke="var(--tt-accent)" stroke-width="1.6"/>' +
        '<polygon points="32,10 36.5,41 32,48 27.5,41" fill="var(--tt-accent)" fill-opacity="0.28" stroke="var(--tt-gold)" stroke-width="1.5"/>' +
        '<line x1="32" y1="12" x2="32" y2="54" stroke="var(--tt-gold)" stroke-width="1.5"/>' +
        '<path d="M21 41 L43 41 L39 44.5 L25 44.5 Z" fill="var(--tt-gold)"/>' +
        '<path d="M32 21 C35.2 25.5 36 29 32 32.5 C28 29 28.8 25.5 32 21 Z" fill="var(--tt-gold)"/>';
    } else if (team === 'pinkyVideo') {
      // 绯红蛛丝弧网 + 弯刃太刀 + 展翅蝶印
      art =
        '<path d="M10 15 Q32 26 54 15 M10 49 Q32 38 54 49 M13 32 L51 32" stroke="var(--tt-accent)" stroke-width="0.95" opacity="0.52"/>' +
        '<path d="M16 49 Q34 32 49 15" fill="none" stroke="var(--tt-gold)" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M32 31 C22 17 14 23 19 32 C15 39 24 44 32 34 C40 44 49 39 45 32 C50 23 42 17 32 31 Z" fill="var(--tt-accent)" fill-opacity="0.34" stroke="var(--tt-gold)" stroke-width="1.4"/>' +
        '<line x1="32" y1="22" x2="32" y2="41" stroke="var(--tt-gold)" stroke-width="1.8"/>';
    } else if (team === 'crimsonSinclair') {
      // 红神荆棘冠冕 + 竖立高定金针 + 绯红血滴（单通）
      art =
        '<path d="M15 31 C19 18 45 18 49 31" fill="none" stroke="var(--tt-accent)" stroke-width="1.7"/>' +
        '<path d="M18 26 L22 20 M26 21 L29 15 M35 15 L38 21 M42 20 L46 26" stroke="var(--tt-gold)" stroke-width="1.3" stroke-linecap="round"/>' +
        '<line x1="32" y1="12" x2="32" y2="51" stroke="var(--tt-gold)" stroke-width="2" stroke-linecap="round"/>' +
        '<ellipse cx="32" cy="14" rx="2.4" ry="3.5" fill="var(--tt-bg)" stroke="var(--tt-gold)" stroke-width="1.3"/>' +
        '<path d="M32 33 C36 39 37 43 32 47 C27 43 28 39 32 33 Z" fill="var(--tt-seal-bg)" stroke="var(--tt-accent)" stroke-width="1.3"/>';
    } else if (team === 'crimsonRing') {
      // 巴洛克画框 + 交叉画笔与环指缝针 + 血充弧光（组队，与 crimsonSinclair 区分）
      art =
        '<rect x="17" y="17" width="30" height="30" rx="2" fill="var(--tt-panel)" stroke="var(--tt-gold)" stroke-width="1.5"/>' +
        '<rect x="21" y="21" width="22" height="22" fill="none" stroke="var(--tt-accent)" stroke-width="0.9" stroke-dasharray="2.5 2"/>' +
        '<path d="M15 48 L48 15" stroke="var(--tt-gold)" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M46 14 C50 14 50 18 47 21 L43 17 Z" fill="var(--tt-accent)"/>' +
        '<path d="M17 17 L46 46" stroke="var(--tt-accent)" stroke-width="1.8" stroke-linecap="round"/>' +
        '<circle cx="32" cy="32" r="4.5" fill="var(--tt-seal-bg)" stroke="var(--tt-gold)" stroke-width="1.3"/>';
    } else if (team === 'noirCharge') {
      // 黑派高定裁缝剪刀 + 交叉高压充能线圈 + 齿轮环
      art =
        '<circle cx="32" cy="32" r="14" fill="none" stroke="var(--tt-accent)" stroke-width="1.2" stroke-dasharray="4 2.5"/>' +
        '<path d="M19 44 L45 19 M19 19 L45 44" stroke="var(--tt-gold)" stroke-width="2.1" stroke-linecap="round"/>' +
        '<circle cx="20" cy="44" r="4" fill="var(--tt-bg)" stroke="var(--tt-gold)" stroke-width="1.5"/>' +
        '<circle cx="44" cy="44" r="4" fill="var(--tt-bg)" stroke="var(--tt-gold)" stroke-width="1.5"/>' +
        '<path d="M33 21 L28 31 L34 31 L30 41" fill="none" stroke="var(--tt-accent)" stroke-width="1.7" stroke-linecap="round"/>';
    } else if (team === 'noirHonglu') {
      // 3F 广播室复古立麦 + 声波双弧 + 黑派钟针（与 noirYisang 区分）
      art =
        '<path d="M15 26 Q11 32 15 38 M49 26 Q53 32 49 38" fill="none" stroke="var(--tt-accent)" stroke-width="1.5" stroke-linecap="round"/>' +
        '<rect x="25" y="16" width="14" height="20" rx="7" fill="var(--tt-panel)" stroke="var(--tt-gold)" stroke-width="1.6"/>' +
        '<line x1="26" y1="23" x2="38" y2="23" stroke="var(--tt-accent)" stroke-width="1.2"/>' +
        '<line x1="26" y1="28" x2="38" y2="28" stroke="var(--tt-accent)" stroke-width="1.2"/>' +
        '<path d="M22 33 Q32 43 42 33 M32 39 L32 49 M24 49 L40 49" fill="none" stroke="var(--tt-gold)" stroke-width="1.6" stroke-linecap="round"/>';
    } else if (team === 'noirYisang') {
      // B3F 干燥室衣架与针织廓形 + 双扇叶 + 碎镜锋片（与 noirHonglu 区分）
      art =
        '<path d="M32 13 C35 13 35 18 32 20 L48 31 L16 31 L32 20" fill="none" stroke="var(--tt-gold)" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<polygon points="21,31 43,31 46,48 18,48" fill="var(--tt-panel)" stroke="var(--tt-accent)" stroke-width="1.4"/>' +
        '<path d="M32 31 L32 48 M25 36 L39 43 M39 36 L25 43" stroke="var(--tt-gold)" stroke-width="1.15" opacity="0.82"/>';
    } else if (team === 'noirIshmael') {
      // R206：12 格加速针表盘 + 一滴半蓝半红的染料
      art =
        Array.from({ length: 12 }, (_, i) => '<path d="M32 12.5V17.5" transform="rotate(' + (i * 30) + ' 32 32)" stroke="' + ['#ff8a5c', '#f7694a', '#e8455a', '#c93f86', '#9a4fc0', '#6f63dc', '#4f7fe8', '#4a9bef', '#6f63dc', '#9a4fc0', '#d2456e', '#f7794f'][i] + '" stroke-width="3" stroke-linecap="round"/>').join('') +
        '<path d="M32 19C30 26 23.5 30.5 23.5 38A8.5 8.5 0 0 0 32 46.5Z" fill="#3f7fe0"/>' +
        '<path d="M32 19C34 26 40.5 30.5 40.5 38A8.5 8.5 0 0 1 32 46.5Z" fill="#f0593c"/>' +
        '<path d="M32 19C30 26 23.5 30.5 23.5 38A8.5 8.5 0 0 0 40.5 38C40.5 30.5 34 26 32 19Z" fill="none" stroke="var(--tt-gold)" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M27.5 38.5Q28 42 31 43" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round"/>';
// R227<
    } else if (team === 'gyCharge') {
      // 圣域光环 + 斜砸下来的大锤 + 光钉
      art =
        '<circle cx="32" cy="32" r="15.5" fill="none" stroke="var(--tt-accent)" stroke-width="1.1" stroke-dasharray="7 2.6" opacity=".8"/>' +
        '<g transform="rotate(38 32 32)"><path d="M32 50L29.6 43.6L31 41V29H33V41L34.4 43.6Z" fill="#fff6d8" stroke="var(--tt-gold)" stroke-width=".7"/>' +
        '<path d="M27.4 27.6h9.2l-1.7 2.6h-5.8Z" fill="#fff6d8" stroke="var(--tt-gold)" stroke-width=".8"/>' +
        '<rect x="21" y="14.6" width="22" height="11.6" rx="1.4" fill="var(--tt-bg)" stroke="var(--tt-gold)" stroke-width="1.6"/>' +
        '<path d="M24.6 18.4h14.8M24.6 22.4h14.8" stroke="var(--tt-accent)" stroke-width="1.3" stroke-linecap="round"/>' +
        '<path d="M32 14.6V7.6" stroke="var(--tt-gold)" stroke-width="2.2" stroke-linecap="round"/></g>';
// >R227
    } else if (team === 'jeongIshmael') {
      // 双张展开花札手牌（左牌烫金 3 + 右牌红月梅印）+ 和纸墨浪
      art =
        '<rect x="17" y="17" width="16" height="25" rx="2" transform="rotate(-14 25 30)" fill="var(--tt-panel)" stroke="var(--tt-gold)" stroke-width="1.5"/>' +
        '<rect x="30" y="19" width="16" height="25" rx="2" transform="rotate(11 38 31)" fill="var(--tt-bg)" stroke="var(--tt-gold)" stroke-width="1.5"/>' +
        '<circle cx="38" cy="27" r="4.6" fill="var(--tt-accent)" stroke="var(--tt-gold)" stroke-width="0.9"/>' +
        '<text x="23" y="34" fill="var(--tt-gold)" font-size="11" font-weight="800" font-family="Georgia,serif" transform="rotate(-14 25 30)">3</text>' +
        '<path d="M16 48 Q32 43 48 48" stroke="var(--tt-accent)" stroke-width="1.3" fill="none"/>';
    } else {
      // wildHeathcliff：铁缚棺椁六角框 + 锯齿狂猎风暴雷电 + 交叉锁链
      art =
        '<polygon points="24,13 40,13 45,25 39,51 25,51 19,25" fill="var(--tt-panel)" stroke="var(--tt-gold)" stroke-width="1.6"/>' +
        '<polygon points="27,17 37,17 41,26 36,47 28,47 23,26" fill="var(--tt-bg)" stroke="var(--tt-accent)" stroke-width="1"/>' +
        '<path d="M35 16 L26 32 L33 32 L28 46 L39 29 L32 29 Z" fill="var(--tt-accent)" stroke="var(--tt-gold)" stroke-width="0.9"/>' +
        '<path d="M17 25 L47 39 M47 25 L17 39" stroke="var(--tt-gold)" stroke-width="1.1" opacity="0.52"/>';
    }

    return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' + ring + art + '</svg>';
  }

  function buildCrestHtml(team) {
    const c = CREST_META[team] || { mode: 'squad', stamp: '组队' };
    return `<div class="r70crest ${c.mode}" aria-hidden="true">${heraldicCrestSvg(team)}<span class="r70stamp">${esc(c.stamp)}</span></div>`;
  }

  // R70：全 14 队「专属具象物件进度条」
  function thematicMeterSvg(kind, opts) {
    const o = opts || {};
    const offFill = 'rgba(255,255,255,0.08)';
    const offStroke = 'rgba(255,255,255,0.24)';

    if (kind === 'chain') {
      const val = o.count || 5;
      const burn = !!o.burnMode;
      let out = '';
      for (let i = 0; i < 7; i++) {
        const x = 2 + i * 28;
        const lit = i < val;
        const is7Red = i === 6 && burn;
        const stroke = is7Red ? 'var(--tt-danger)' : (lit ? 'var(--tt-accent)' : offStroke);
        const fill = is7Red ? 'rgba(219,124,138,0.26)' : (lit ? 'rgba(183,154,216,0.22)' : offFill);
        const y = (i % 2 === 0) ? 2 : 4;
        out += `<rect x="${x}" y="${y}" width="30" height="12" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>`;
        if (lit) out += `<line x1="${x + 7}" y1="${y + 6}" x2="${x + 23}" y2="${y + 6}" stroke="${stroke}" stroke-width="1.4" stroke-linecap="round"/>`;
      }
      return `<svg viewBox="0 0 212 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'fan') {
      const val = o.count || 0;
      const slot6 = !!o.slot6;
      let out = `<circle cx="11.5" cy="10" r="6" fill="${slot6 ? 'var(--tt-seal-bg)' : offFill}" stroke="${slot6 ? 'var(--tt-gold)' : offStroke}" stroke-width="1.2"/>`;
      out += `<text x="11.5" y="13" text-anchor="middle" font-size="8.5" font-weight="800" fill="${slot6 ? 'var(--tt-gold)' : offStroke}">6</text>`;
      for (let i = 0; i < 12; i++) {
        const lit = i < val;
        const rx = 25 + i * 14.8;
        const is12 = i === 11;
        const col = is12 && lit ? 'var(--tt-gold)' : (lit ? 'var(--tt-accent)' : offStroke);
        const h = is12 ? 14 : 12;
        out += `<rect x="${rx}" y="${17 - h}" width="8.5" height="${h}" rx="2" fill="${lit ? col : offFill}" fill-opacity="${lit ? '0.44' : '1'}" stroke="${col}" stroke-width="1.1"/>`;
      }
      return `<svg viewBox="0 0 206 20" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'tears') {
      const val = o.count || 0;
      let out = '';
      for (let i = 0; i < 10; i++) {
        const cx = 10 + i * 19.5;
        const lit = i < val;
        const isGold = i === 9 && val >= 10;
        const stroke = isGold ? 'var(--tt-gold)' : (lit ? 'var(--tt-accent)' : offStroke);
        const fill = isGold ? 'rgba(205,221,233,0.48)' : (lit ? 'rgba(136,185,220,0.4)' : offFill);
        out += `<path d="M${cx} 2 L${cx + 5.6} 10.5 L${cx} 17 L${cx - 5.6} 10.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.3"/>`;
      }
      return `<svg viewBox="0 0 202 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'silk') {
      const val = o.count || 2;
      const done = !!o.butterfly;
      let out = `<line x1="12" y1="9.5" x2="176" y2="9.5" stroke="var(--tt-accent)" stroke-width="1.4" opacity="0.45"/>`;
      for (let i = 0; i < 5; i++) {
        const cx = 14 + i * 36;
        const lit = i < val;
        out += `<circle cx="${cx}" cy="9.5" r="5.3" fill="${lit ? 'var(--tt-seal-bg)' : offFill}" stroke="${lit ? 'var(--tt-accent)' : offStroke}" stroke-width="1.5"/>`;
        if (lit) out += `<circle cx="${cx}" cy="9.5" r="2" fill="var(--tt-gold)"/>`;
      }
      out += `<path d="M188 9.5 C182 3 177 7 183 10 C178 13 183 16 188 11 C193 16 198 13 193 10 C199 7 194 3 188 9.5 Z" fill="${done ? 'var(--tt-accent)' : offFill}" stroke="${done ? 'var(--tt-gold)' : offStroke}" stroke-width="1.2"/>`;
      return `<svg viewBox="0 0 206 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'shells') {
      const shellsLit = o.shells || 5;
      const cellsLit = o.cells || 5;
      let out = '';
      for (let i = 0; i < 5; i++) {
        const sx = 4 + i * 16;
        const lit = i < shellsLit;
        out += `<path d="M${sx} 16 L${sx} 6 L${sx + 4.5} 2 L${sx + 9} 6 L${sx + 9} 16 Z" fill="${lit ? 'var(--tt-gold)' : offFill}" fill-opacity="${lit ? '0.45' : '1'}" stroke="${lit ? 'var(--tt-gold)' : offStroke}" stroke-width="1.2"/>`;
      }
      out += `<line x1="92" y1="3" x2="92" y2="16" stroke="${offStroke}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
      for (let j = 0; j < 5; j++) {
        const rx = 102 + j * 20;
        const litR = j < cellsLit;
        out += `<rect x="${rx}" y="4" width="15" height="11" rx="2.5" fill="${litR ? 'var(--tt-accent)' : offFill}" fill-opacity="${litR ? '0.42' : '1'}" stroke="${litR ? 'var(--tt-accent)' : offStroke}" stroke-width="1.3"/>`;
      }
      return `<svg viewBox="0 0 204 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'hanafuda') {
      const val = Math.max(1, Math.min(10, o.count || 1));
      let out = '';
      for (let i = 0; i < 10; i++) {
        const x = 2 + i * 20;
        const isThree = i === 0;
        const lit = i < val;
        const stroke = isThree ? 'var(--tt-gold)' : (lit ? 'var(--tt-accent)' : offStroke);
        const fill = isThree ? 'rgba(219,197,140,0.22)' : (lit ? 'rgba(212,130,136,0.24)' : offFill);
        out += `<rect x="${x}" y="2" width="15" height="15" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.3"/>`;
        if (isThree) out += `<text x="${x + 7.5}" y="13" text-anchor="middle" font-size="10" font-weight="800" fill="var(--tt-gold)">3</text>`;
        else if (lit) out += `<circle cx="${x + 7.5}" cy="9.5" r="2.6" fill="var(--tt-accent)"/>`;
      }
      return `<svg viewBox="0 0 204 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'storm') {
      const val = o.count || 0;
      let out = '';
      for (let i = 0; i < 10; i++) {
        const x = 3 + i * 19.8;
        const lit = i < val;
        const stroke = lit ? 'var(--tt-accent)' : offStroke;
        const fill = lit ? 'rgba(166,157,216,0.38)' : offFill;
        out += `<polygon points="${x + 5},2 ${x + 13},2 ${x + 9},8.5 ${x + 14},8.5 ${x + 4},17 ${x + 7},10 ${x},10" fill="${fill}" stroke="${stroke}" stroke-width="1.15"/>`;
      }
      return `<svg viewBox="0 0 202 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'lance') {
      const val = o.count || 0;
      let out = '';
      for (let i = 0; i < 12; i++) {
        const x = 2 + i * 16.5;
        const lit = i < val;
        const is12 = i === 11;
        const col = is12 ? (lit ? 'var(--tt-gold)' : 'rgba(213,194,144,0.45)') : (lit ? 'var(--tt-accent)' : offStroke);
        out += `<polygon points="${x},3 ${x + 7},3 ${x + 13},9.5 ${x + 7},16 ${x},16 ${x + 6},9.5" fill="${lit ? col : offFill}" fill-opacity="${lit ? '0.45' : '1'}" stroke="${col}" stroke-width="1.15"/>`;
      }
      return `<svg viewBox="0 0 204 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

// R227<
    if (kind === 'nails') { // 光钉：充能震颤两种都算的点亮整根，只补充能 / 只补震颤的亮一半
      let out = '';
      for (let i = 0; i < 6; i++) {
        const x = 12 + i * 32, v = (o.list || [])[i], on = v === 2 ? 'var(--tt-gold)' : v === 1 ? 'var(--tt-accent)' : offStroke;
        out += `<ellipse cx="${x}" cy="3.6" rx="7.5" ry="2.4" fill="${v ? on : offFill}" fill-opacity="${v === 2 ? '.75' : v ? '.3' : '1'}" stroke="${on}" stroke-width="1.1"/><path d="M${x - 2.2} 6V12.4L${x} 17.6L${x + 2.2} 12.4V6Z" fill="${v ? on : offFill}" fill-opacity="${v === 2 ? '.55' : v ? '.2' : '1'}" stroke="${on}" stroke-width="1.1" stroke-linejoin="round"/>`;
      }
      return `<svg viewBox="0 0 184 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }
// >R227
    if (kind === 'wedgeSquad') {
      const val = Math.max(0, Math.min(6, o.count || 6));
      const hatOn = !!o.hatOn;
      let out = '';
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 32;
        const lit = i < val;
        const is6 = i === 5 && hatOn;
        const col = is6 ? 'var(--tt-gold)' : (lit ? 'var(--tt-accent)' : offStroke);
        out += `<polygon points="${x},4 ${x + 18},4 ${x + 25},9.5 ${x + 18},15 ${x},15 ${x + 6},9.5" fill="${lit || is6 ? col : offFill}" fill-opacity="${lit || is6 ? '0.42' : '1'}" stroke="${col}" stroke-width="1.25"/>`;
      }
      return `<svg viewBox="0 0 200 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'crown') {
      const boxOn = !!o.boxOn;
      let out = '';
      for (let i = 0; i < 4; i++) {
        const x = 6 + i * 36;
        out += `<line x1="${x}" y1="9.5" x2="${x + 22}" y2="9.5" stroke="var(--tt-gold)" stroke-width="1.8" stroke-linecap="round"/>`;
        out += `<circle cx="${x + 2}" cy="9.5" r="2.2" fill="var(--tt-accent)"/>`;
      }
      const cStroke = boxOn ? 'var(--tt-gold)' : 'var(--tt-danger)';
      const cFill = boxOn ? 'rgba(216,190,137,0.34)' : 'rgba(220,128,122,0.16)';
      out += `<path d="M162 14 L165 6 L172 11 L179 4 L186 11 L193 6 L196 14 Z" fill="${cFill}" stroke="${cStroke}" stroke-width="1.4" stroke-linejoin="round"/>`;
      return `<svg viewBox="0 0 204 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'ringDual') {
      const honglu = !!o.honglu;
      let out = '';
      for (let i = 0; i < 4; i++) {
        const cx = 14 + i * 28;
        const c = !honglu ? 'var(--tt-accent)' : offStroke;
        out += `<circle cx="${cx}" cy="9.5" r="5" fill="${!honglu ? 'rgba(207,133,152,0.28)' : offFill}" stroke="${c}" stroke-width="1.4"/>`;
      }
      out += `<line x1="122" y1="3" x2="122" y2="16" stroke="${offStroke}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
      for (let j = 0; j < 2; j++) {
        const cx = 148 + j * 32;
        const c = honglu ? 'var(--tt-gold)' : offStroke;
        out += `<circle cx="${cx}" cy="9.5" r="5.5" fill="${honglu ? 'rgba(216,190,137,0.28)' : offFill}" stroke="${c}" stroke-width="1.5"/>`;
        out += `<circle cx="${cx}" cy="9.5" r="2" fill="${c}"/>`;
      }
      return `<svg viewBox="0 0 202 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'battery') {
      const cells = o.cells || 4;
      const gearsOn = !!o.gearsOn;
      let out = '';
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 22;
        const lit = i < cells;
        out += `<rect x="${x}" y="4" width="17" height="11" rx="2" fill="${lit ? 'var(--tt-accent)' : offFill}" fill-opacity="${lit ? '0.45' : '1'}" stroke="${lit ? 'var(--tt-accent)' : offStroke}" stroke-width="1.2"/>`;
      }
      const gCol = gearsOn ? 'var(--tt-gold)' : offStroke;
      out += `<circle cx="158" cy="9.5" r="5.5" fill="${gearsOn ? 'rgba(214,190,130,0.3)' : offFill}" stroke="${gCol}" stroke-width="1.4" stroke-dasharray="2.5 1.5"/>`;
      out += `<circle cx="176" cy="9.5" r="4.5" fill="${gearsOn ? 'rgba(214,190,130,0.3)' : offFill}" stroke="${gCol}" stroke-width="1.4" stroke-dasharray="2.2 1.4"/>`;
      return `<svg viewBox="0 0 192 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    if (kind === 'wave') {
      const safeOn = !!o.safeOn;
      const heights = [7, 13, 10, 15, 8];
      let out = '';
      for (let i = 0; i < 5; i++) {
        const x = 8 + i * 24;
        const h = heights[i];
        out += `<rect x="${x}" y="${17 - h}" width="11" height="${h}" rx="2" fill="rgba(155,181,199,0.34)" stroke="var(--tt-accent)" stroke-width="1.2"/>`;
      }
      const dotCol = safeOn ? 'var(--tt-gold)' : offStroke;
      out += `<circle cx="164" cy="9.5" r="5.5" fill="${safeOn ? 'rgba(216,190,126,0.38)' : offFill}" stroke="${dotCol}" stroke-width="1.4"/>`;
      return `<svg viewBox="0 0 186 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }

    // clips: noirYisang
    const safeOn = !!o.safeOn;
    let out = '';
    for (let i = 0; i < 5; i++) {
      const x = 6 + i * 26;
      out += `<path d="M${x + 2} 15 L${x + 2} 6 Q${x + 8} 2 ${x + 14} 6 L${x + 14} 15" fill="none" stroke="var(--tt-accent)" stroke-width="1.5" stroke-linecap="round"/>`;
      out += `<circle cx="${x + 8}" cy="11" r="2" fill="var(--tt-gold)"/>`;
    }
    const dotCol = safeOn ? 'var(--tt-gold)' : offStroke;
    out += `<circle cx="164" cy="9.5" r="5.5" fill="${safeOn ? 'rgba(207,186,132,0.38)' : offFill}" stroke="${dotCol}" stroke-width="1.4"/>`;
    return `<svg viewBox="0 0 186 19" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
  }

  function hasGift(st, name) {
    const team = st.team;
    const owned = (st.ownedGifts && st.ownedGifts[team]) || [];
    const pred = st.r12Prediction || [];
    return owned.includes(name) || pred.includes(name);
  }

  function activeSquadWikis(st) {
    const team = st.team;
    const t = (window.MD_SOLO_TEAMS || {})[team];
    if (!t) return [];
    const vKey = (st.r36 && st.r36[team] && st.r36[team].lineup) || 'full';
    const members = vKey !== 'full' && t.variants && t.variants[vKey] ? t.variants[vKey].members : t.members;
    if (Array.isArray(members)) return members.map(m => m[1] && m[1].wiki).filter(Boolean);
    return t.id && t.id.wiki ? [t.id.wiki] : [];
  }

  function countBench(st, key, includeMain) {
    const list = (window.MD_SUPPORT_IDS && window.MD_SUPPORT_IDS[key]) || [];
    const allowed = new Set(list.map(x => x[0]));
    const main = new Map(activeSquadWikis(st).map(w => [sinnerOf(w), w]));
    const box = st.r26Box || [];
    const seen = new Set();
    for (const [sn, w] of main) {
      if (includeMain && allowed.has(w)) seen.add(sn);
    }
    for (const w of box) {
      if (!allowed.has(w)) continue;
      const sn = sinnerOf(w);
      if (main.has(sn) || seen.has(sn)) continue;
      seen.add(sn);
    }
    return seen.size;
  }

  function giftIcon(name, fallbackId) {
    const src = (window.MD_WIKI_IMG && window.MD_WIKI_IMG.gifts && window.MD_WIKI_IMG.gifts[name]) || `./assets/wiki/gifts/${fallbackId}.png`;
    return `<img src="${esc(src)}" alt="${esc(name)}" title="${esc(name)}">`;
  }

  const SUPPORT_METERS = new Set(['poiseRuptureTeam','gyPoise','despairRodion','jeongIshmael','wildHeathcliff','wedgeOutis','drunkenSinclair']);
  const PLAN_METERS = new Set([/*R227<*/'gyCharge',/*>R227*/'burnVideo','middleTeam','crimsonRing','wedgeVideo','gyWedge']);
  function lineupMeterLabel(team) {
    return SUPPORT_METERS.has(team) ? '编入人数' : PLAN_METERS.has(team) ? '阵容方案' : '饰品检查';
  }
  // R196：横幅上标视频发布日期（B 站视频页）和赛季。换新赛季时在 SEASONS 末尾加一行，早于它的视频就显示“旧赛季”
  const SEASONS = [['2026-10-15', 8]];
  const VIDEO_DATE = {/*R227<*/
    BV1iMSEzWEH8: '2026-12-26',/*>R227*/
    BV1VRsx6ZEnX: '2026-11-19',
    BV1duWk6zE5M: '2026-11-13',
    BV1Mty9zfEXo: '2026-11-24',
    BV1ECnY6yEjj: '2026-10-24',
    BV11zsX6XE3Q: '2026-10-29',
    BV1Lcxz6KEZT: '2026-10-31',
    BV1rj1ozoEb4: '2026-12-01',
    BV1qBWP6KEQg: '2026-11-10',
    BV18FsL6REJ7: '2026-11-15',
    BV1ei14zaEzE: '2026-11-28',
    BV18b1EzNE1m: '2026-11-27',
    BV18ikizkE8u: '2026-12-03',
    BV1NVkbzLEmi: '2026-12-05',
    BV1x3CZzAED4: '2026-12-12',
    BV1XSUMzDEMv: '2026-12-15',
    BV1MCsL6xEZc: '2026-11-15',
    BV1utU2znEEk: '2026-12-23',
    BV1dqSgzhE9a: '2026-12-26'
  };
  const OLD_VIDEO = { burnVideo: 'BV1VRsx6ZEnX', wedgeVideo: 'BV1duWk6zE5M', pinkyVideo: 'BV1Mty9zfEXo' };
  function videoDateTag(team) {
    const t = (window.MD_SOLO_TEAMS || {})[team], d = VIDEO_DATE[(t && t.video) || OLD_VIDEO[team]];
    if (!d) return '';
    const now = SEASONS[SEASONS.length - 1], old = d < now[0];
    return `<span class="r196date${old ? ' old' : ''}">${d.slice(2).replace(/-/g, '/')} · ${old ? '旧赛季' : `第 ${now[1]} 赛季`}</span>`;
  }
  function buildLineupHud(st) {
    const html = buildLineupHud1(st), tag = html && videoDateTag(st.team);
    return tag ? html.replace(/(<div class="r66sub">[\s\S]*?<\/div>)/, (m) => m + tag) : html;
  }
  // R193：能去不思观望的队，横幅说明用同一套算法；人齐了自动去就用蓝字
  function buildLineupHud1(st) {
    const html = buildLineupHud0(st), ns = window.MD_NS_INFO && window.MD_NS_INFO();
    if (!html || !ns || !(ns.full || /^(gyPoise|gyWedge|poiseRuptureTeam)$/.test(st.team))) return html;
    const pick = '<span class="r66pick" data-r27-plus="1" role="button" tabindex="0">选后台 ›</span>', b = window.MD_BENCH_INFO && window.MD_BENCH_INFO();
    return html.replace(/(<div class="r66sub">)[\s\S]*?(<\/div>)/, (m, x, y) => `${x}${b ? `前场 ${b.front}＋后台 ${b.back}：` : ''}<span class="${ns.auto ? 'r193say' : ''}">${esc(ns.say)}</span>　${pick}${y}`);
  }
  function buildLineupHud0(st) {
    const team = st.team;
    const vKey = (st.r36 && st.r36[team] && st.r36[team].lineup) || 'full';
    const crest = team==='pinkyVideo'&&st.r20Pinky==='few'?buildCrestHtml(team).replace('伪单','真单'):buildCrestHtml(team);
    const meterLabel = `<small class="r70meter-label">${lineupMeterLabel(team)}</small>`;

    if (team === 'poiseRuptureTeam') {
      const mainWikis = activeSquadWikis(st);
      const frontCount = mainWikis.length;
      const total = Math.min(12, countBench(st, 'poiseRupture', true));
      const benchCount = Math.max(0, total - frontCount);
      const isFive = vKey === 'five';
      const hasDaiyu = vKey === 'snakeShot';
      const full12 = total >= 12;

      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot ${full12 ? 'on' : 'warn'}"></i>呼破体系队</span>
                <span class="r66badge${isFive ? ' off' : ''}">${isFive ? '5人（不吃6号位）' : '6号位惜春 ✓'}</span>
                <span class="r66badge${full12 ? ' seal' : ' off'}">呼破 ${total} / 12</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${thematicMeterSvg('fan', { count: total, slot6: !isFive })}</div>
              <div class="r66sub">${full12 ? '已凑满 12 名呼破：镜中花／水中月全额增伤＋解负面。' : `还差 ${12 - total} 名呼破（前场 ${frontCount}＋后台 ${benchCount}）　<span class="r66pick" data-r27-plus="1" role="button" tabindex="0">选后台 ›</span>`}</div>
            </div>
          </div>
          ${hasDaiyu ? '<div class="r66alert">⚠ <b>选到黛玉注意</b>：惜春红扇回合开始高频触发强化1技能后，黛玉会紧接着追击，经常抢掉君主宝红币。</div>' : ''}
        </div>`;
    }

    // 光翼展开怪的两队：人数、去不去不思观望都和“后备人格”名单同一套算法
    if (team === 'gyPoise' || team === 'gyWedge') {
      const info = window.MD_BENCH_INFO && window.MD_BENCH_INFO();
      if (!info) return '';
      const poise = team === 'gyPoise', goal = info.need, enough = info.n >= info.need;
      const slot6 = poise && activeSquadWikis(st).length >= 6;
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot ${enough ? 'on' : 'warn'}"></i>${poise ? '呼吸破裂队' : '呼吸震颤队'}</span>
                ${slot6 ? '<span class="r66badge">6号位惜春 ✓</span>' : ''}
                <span class="r66badge${enough ? ' seal' : ' off'}">呼破 ${info.n > goal ? info.n + ' 人 ✓' : info.n + ' / ' + goal}</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${poise ? thematicMeterSvg('fan', { count: info.n, slot6 }) : thematicMeterSvg('wedgeSquad', { count: activeSquadWikis(st).length, hatOn: hasGift(st, '黑色三角帽') })}</div>
              <div class="r66sub">前场 ${info.front}＋后台 ${info.back}：${esc(info.say)}　<span class="r66pick" data-r27-plus="1" role="button" tabindex="0">选后台 ›</span></div>
            </div>
          </div>
        </div>`;
    }

// R227<
    // 光翼展开怪 · 充震：这队没有讲后备，只看前场充能、震颤各几人
    if (team === 'gyCharge') {
      const six = vKey === 'six', mix = vKey === 'four11', n = six ? 6 : 5;
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot ${mix ? 'warn' : 'on'}"></i>充能震颤队</span>
                <span class="r66badge seal">各 ${n} 人 ✓</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${thematicMeterSvg('nails', { list: mix ? [2, 2, 2, 2, 1, 1] : [2, 2, 2, 2, 2, six ? 2 : 0] })}</div>
              <div class="r66sub">${mix ? '过渡阵容：4 位充能震颤＋1 充能＋1 震颤，凑满各 5 人。' : six ? '6人全是充能震颤，人多更稳。' : '五位黑派都是充能震颤，两人能行动两次。'}</div>
            </div>
          </div>
        </div>`;
    }
// >R227
    if (team === 'burnVideo') {
      const bl = st.burnLineup || 'dawn';
      const status = bl === 'thumb'
        ? { badge: '弹药 8/8 ✓', dot: 'warn', shells: 5, cells: 2, text: '4拇指＋2黎明：凑齐 8 弹药人格，但吃不到翼形蜡烛。' }
        : bl === 'fallback'
          ? { badge: '替补混编', dot: '', shells: 3, cells: 3, text: '三黎明＋雷横默补 1 烧伤＋1 震颤，奉纳的雪茄只吃通用效果。' }
          : { badge: '烧伤 5/5 · 震颤 5/5 ✓', dot: 'on', shells: 5, cells: 5, text: '3拇指＋3黎明：拿翼形蜡烛开双体系，触发奉纳的雪茄。' };
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot ${status.dot}"></i>烧震体系队</span>
                <span class="r66badge">${esc(status.badge)}</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${thematicMeterSvg('shells', { shells: status.shells, cells: status.cells })}</div>
              <div class="r66sub">${esc(status.text)}</div>
            </div>
          </div>
        </div>`;
    }

    if (team === 'middleTeam') {
      const burnMode = vKey === 'burn' || (st.r36 && st.r36.middleTeam && st.r36.middleTeam.burn === 'yes');
      const count = burnMode ? 7 : vKey === 'six' ? 6 : 5;
      const modeText = burnMode
        ? '7人烧血双体系（路线已加 LCB定期体检复刻＋教材）'
        : vKey === 'six'
          ? '6人全中指（补中指默凑 6 嫉妒共鸣）'
          : '5人纯中指（1号位中指奥吃双槽 · 推荐）';
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot on"></i>超级中指队</span>
                <span class="r66badge seal">${burnMode ? '7人烧血' : vKey === 'six' ? '6嫉妒' : '5人双槽'}</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${thematicMeterSvg('chain', { count: count, burnMode: burnMode })}</div>
              <div class="r66sub">${esc(modeText)}；敌人混乱或全用非攻击技能时，我方无法反击。能拼赢就用攻击技能。</div>
            </div>
          </div>
        </div>`;
    }

    if (team === 'despairRodion') {
      const n = countBench(st, 'sinking', true);
      const ok = n >= 10;
      const hasBelief = hasGift(st, '信念');
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot ${ok ? 'on' : 'warn'}"></i>绝望罗单通</span>
                <span class="r66badge${ok ? ' seal' : ' off'}">乌云 ${n} / 10${ok ? ' ✓' : ''}</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${thematicMeterSvg('tears', { count: n })}</div>
              <div class="r66sub">单通仅上绝望罗 1 人；全队编入 10 名沉沦（含主位）满额触发乌云。</div>
            </div>
          </div>
          <div class="r66alert${hasBelief ? ' danger' : ''}">
            ${hasBelief ? '🚨 <b>红线触发：已持有「信念」</b>，进商店立刻卖掉「朱红蛾群」，防止扣崩理智！' : '红线提醒：拿到「信念」后务必卖掉「朱红蛾群」；全程保持常态正位。'}
          </div>
        </div>`;
    }

    if (team === 'drunkenSinclair') {
      const n = Math.min(12, countBench(st, 'poiseRupture', true));
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot on"></i>醉辛单通</span>
                <span class="r66badge">呼破 ${n}/12</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${thematicMeterSvg('lance', { count: n })}</div>
              <div class="r66sub">12 名呼吸／破裂吃满水中月，凑不齐也能玩。</div>
            </div>
          </div>
          <div class="r66alert">第1回合别打出三技能：用闪避或普通技能把它弃掉（扔掉不用），攒酒更快。</div>
        </div>`;
    }

    if (team === 'pinkyVideo') {
      const few=st.r20Pinky==='few';const spiderOn = hasGift(st, '赤红纠缠的蜘蛛巢');
      const silkKeys = ['赤红纠缠的蜘蛛巢', '山茶花枝', '影织斗笠', '血雾', '撕裂而出之蝶'];
      const silkHits = silkKeys.filter(k => hasGift(st, k)).length;
      const silkCount = Math.max(2, silkHits);
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot ${spiderOn ? 'on' : 'danger'}"></i>小指良${few?'真':'伪'}单通</span>
                <span class="r66badge${spiderOn ? ' seal' : ' off'}">${few?(spiderOn?'已记录蜘蛛巢 · 可换':'无需蜘蛛巢'):spiderOn?'已记录蜘蛛巢':'未记录蜘蛛巢'}</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${thematicMeterSvg('silk', { count: silkCount, butterfly: spiderOn })}</div>
              <div class="r66sub">${few?'单人上场，无需牺牲队友。':'后排「牺牲位」全灭后拿【撕裂而出之蝶】。'}</div>
            </div>
          </div>
        </div>`;
    }

    if (team === 'jeongIshmael' || team === 'wildHeathcliff') {
      const n = countBench(st, 'sinking', true);
      const ok = n >= 10;
      const isJeong = team === 'jeongIshmael';
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot ${ok ? 'on' : 'warn'}"></i>${isJeong ? '花札玛单通' : '狼夫单通'}</span>
                <span class="r66badge${ok ? ' seal' : ' off'}">乌云 ${n} / 10</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${thematicMeterSvg(isJeong ? 'hanafuda' : 'storm', { count: n })}</div>
              <div class="r66sub">${isJeong ? '最左行动槽尽量留 3 技能保光斩；第 1 层优先合霜冻足迹。' : '八音盒＋折射玻璃管合「狂风呼啸的山丘」；11 层前多留 2 技能清群杂。'}</div>
            </div>
          </div>
        </div>`;
    }

    if (team === 'wedgeVideo' || team === 'wedgeOutis') {
      const isSolo = team === 'wedgeOutis';
      const bench = isSolo ? countBench(st, 'poiseRupture', true) : 0;
      const squadCount = isSolo ? 0 : activeSquadWikis(st).length;
      const hatOn = hasGift(st, '黑色三角帽');
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot on"></i>${isSolo ? '楔子奥单通' : '楔子呼震'}</span>
                ${isSolo ? `<span class="r66badge">呼破 ${bench}/12</span>` : ''}
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${isSolo ? thematicMeterSvg('lance', { count: Math.min(12, bench) }) : thematicMeterSvg('wedgeSquad', { count: squadCount, hatOn: hatOn })}</div>
              <div class="r66sub">${isSolo ? '自带胜机解混乱，免观测八音盒；白瓷砚滴闪避援护极强；单通不合四级怀表。' : '楔子奥三技能只有 1 枚硬币，高层勿全程开自动；拿黑色三角帽后去血腥味。'}</div>
            </div>
          </div>
        </div>`;
    }

    if (team === 'crimsonSinclair' || team === 'crimsonRing') {
      const boxOn = hasGift(st, '宅邸模型八音盒');
      const isRing = team === 'crimsonRing';
      const ringLead = (st.r36?.[team]?.axis || 'ring') !== 'red';
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot ${isRing ? 'on' : (boxOn ? 'on' : 'danger')}"></i>${isRing ? '红神血充环指' : '红神辛单通'}</span>
                <span class="r66badge">${isRing ? (ringLead ? '环指父辈主C' : '红神辛主C') : (boxOn ? '八音盒 ✓' : '建议观测八音盒')}</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${isRing ? thematicMeterSvg('ringDual', { honglu: ringLead }) : thematicMeterSvg('crown', { boxOn: boxOn })}</div>
              <div class="r66sub">${isRing ? '选环指父辈进绞丝结线／刀与作品（商店早买归途）；9–10F 进 W列车合过充＋永动电机。' : '未狂暴前首回合怕被打混乱；饥饿满 100 后用转换出的三技能变身，勿用 EGO 或闪避替掉它。'}</div>
            </div>
          </div>
        </div>`;
    }

    if (team === 'noirCharge' || team === 'noirHonglu' || team === 'noirYisang' || team === 'noirIshmael') {
      const label = team === 'noirCharge' ? '充能震颤黑派' : team === 'noirHonglu' ? '经理宝单通' : team === 'noirIshmael' ? '黑派玛单通' : '黑派箱单通';
      const sub = team === 'noirCharge'
        ? '9–10F 必进 W列车（先C型套组）与时杀（双表）；全队多打击能额外触发中指规矩。'
        : team === 'noirIshmael' ? '必定观测八音盒；凑 10 名呼破防断气。'
        : '不去 W列车与保存的信念；无自解混乱建议观测八音盒；幼·兄登场提供打击吸血续航。';
      const wGears = hasGift(st, 'C型套组') || hasGift(st, '永动电机') || hasGift(st, '怀表');
      const musicBox=hasGift(st, '宅邸模型八音盒');
      const stageSupport=hasGift(st, '幼·兄登场');
      const checkText=team === 'noirCharge' ? (wGears?'充能套件已记录':'待找充能套件') :
        musicBox?'八音盒已记录':stageSupport?'幼·兄登场已记录':'八音盒未记录';
      const meterHtml = team === 'noirCharge'
        ? thematicMeterSvg('battery', { cells: wGears ? 6 : 4, gearsOn: wGears })
        : team === 'noirHonglu'
          ? thematicMeterSvg('wave', { safeOn: hasGift(st, '宅邸模型八音盒') || hasGift(st, '幼·兄登场') })
          : thematicMeterSvg('clips', { safeOn: hasGift(st, '宅邸模型八音盒') });
      return `
        <div class="r66hud r67hero" data-r66-hud="1">
          <div class="r67svgwrap">
            ${crest}
            <div class="r67svginfo">
              <div class="r66row">
                <span class="r66title"><i class="r66dot on"></i>${label}</span>
                <span class="r66badge seal">${checkText}</span>
              </div>
              <div class="r70meter-wrap">${meterLabel}</div><div class="r70meter">${meterHtml}</div>
              <div class="r66sub">${sub}</div>
            </div>
          </div>
        </div>`;
    }

    return '';
  }

  function buildOpeningShopHud(st, inRun) {
    const team = st.team;
    if (team === 'poiseRuptureTeam' && (!inRun || st.floor <= 2)) {
      const initKw = st.r12Initial || '呼吸';
      const poiseStart = /呼吸/.test(initKw);
      const letterVal = (st.r36 && st.r36.poiseRuptureTeam && st.r36.poiseRuptureTeam.letter) || 'auto';
      const pred = st.r12Prediction || [];
      const letterOn = letterVal === 'yes' || (letterVal === 'auto' && (pred.includes('山茶花枝') || pred.includes('破碎的眼镜')));
      return `
        <div class="r66hud" data-r66-hud="1">
          <div class="r66shop">
            <span class="r66icons">${giftIcon('烟斗', '9046')}<span style="color:var(--tt-gold);font-weight:800">→</span>${giftIcon('雾化吸入器', '9066')}</span>
            <div style="min-width:0;flex:1">
              <div class="r66row"><span class="r66title">${poiseStart ? '置顶提醒：呼吸开局先处理初始烟斗' : '破裂开局可不急处理烟斗 · 但拿到吸入器仍必买'}</span></div>
              <div class="r66sub">开局缺稳定呼吸时烟斗吃不满；拿到雾化吸入器等开局给呼吸的饰品后再拿回烟斗。</div>
            </div>
          </div>
          ${letterOn ? `
            <div class="r66alert r66shop">
              <span class="r66icons">${giftIcon('桶装烈酒', '9180')}</span>
              <span><b>花信节奏提醒：</b>呼吸合成饰品「桶装烈酒」带弃牌效果，会拖慢送达的信启动，建议进 ${inRun ? '商店优先留好 1/2 技能' : '局时留意 1/2 技能保留数量'}。</span>
            </div>` : ''}
        </div>`;
    }

    if (team === 'despairRodion' && hasGift(st, '信念')) {
      return `
        <div class="r66hud" data-r66-hud="1">
          <div class="r66alert danger">🚨 <b>信念已持有：</b>商店见到或包里有「朱红蛾群」务必立刻卖掉！</div>
        </div>`;
    }
    return '';
  }

  function buildPackHud(st) {
    const f = st.floor || 0;
    if (!f) return '';
    const team = st.team;
    // R82：烧震 2F 的顶部“地狱鸡目标”提醒去掉（和卡包卡片里的要点重复），“没鸡酱可重开”改放卡包名旁
    if (false && team === 'burnVideo' && f === 2) {
      return `<div class="r66hud" data-r66-hud="1"><div class="r66row"><span class="r66title"><i class="r66dot danger"></i>2F 地狱鸡目标</span><span class="r66badge seal">没鸡酱可重开</span></div><div class="r66sub">离开前务必拿下「火热多汁琵琶腿」和「探戈鸡酱料」。</div></div>`;
    }
    return '';
  }

  function extractExtraNotes(root) {
    if (!root) return;
    const lineup = root.querySelector('.r20lineup');
    if (!lineup) return;
    lineup.querySelectorAll('.r67exnote').forEach(el => el.remove());
    const idsRow = lineup.querySelector('.r20ids');
    if (!idsRow) return;

    const notes = [];
    [...idsRow.querySelectorAll('.r20id.r21extra')].forEach(el => {
      const b = el.querySelector('b');
      const txt = b ? b.textContent.trim() : '';
      const isPicker = el.dataset && el.dataset.r27Plus;
      if (txt.length > 14) {
        if (el.classList.contains('poise-slot')) return;
        if (!isPicker) notes.push(txt);
        if (isPicker && b) {
          b.textContent = '选后台';
          el.title = '选择不上场的支援人格';
        } else {
          el.remove();
        }
      }
    });

    if (!notes.length) return;
    const first = notes[0].split(/[。；]/)[0].trim();
    const hint = first.length > 46 ? '查看补位与阵容限制' : first;
    const html = '<details class="r67exnote"><summary><b>补位：</b>'+esc(hint)+'</summary>'+notes.map(note=>'<p>'+esc(note)+'</p>').join('')+'</details>';
    idsRow.insertAdjacentHTML('afterend', html);
  }

  function decoratePortraits(root, st, cfg) {
    const team = st.team;
    const ids = [...root.querySelectorAll('.r20ids .r20id')];
    if (!ids.length) return;
    ids.forEach(el => {
      el.classList.remove('r66-lead', 'r66-solo', 'r66-slot6', 'r66-sac');
      el.querySelectorAll('.r66tag').forEach(x => x.remove());
    });
    const active = ids.filter(el => !el.classList.contains('r21extra') && !el.classList.contains('r26pick'));
    if (cfg && cfg.layout === 'solo' && active[0]) {
      active[0].classList.add('r66-solo');
      active[0].insertAdjacentHTML('afterbegin', '<span class="r66tag solo">单通</span>');
    } else if (active[0] && (team === 'poiseRuptureTeam' || team === 'burnVideo' || team === 'middleTeam' || team === 'noirCharge' || team === 'crimsonRing')) {
      active[0].classList.add('r66-lead');
      active[0].insertAdjacentHTML('afterbegin', '<span class="r66tag">01</span>');
    }
    const vKey = (st.r36 && st.r36[team] && st.r36[team].lineup) || 'full';
    if (team === 'poiseRuptureTeam' && vKey !== 'five' && active[5]) {
      active[5].classList.add('r66-slot6');
      active[5].insertAdjacentHTML('afterbegin', '<span class="r66tag slot6">06</span>');
    }
    if (team === 'pinkyVideo') {
      active.forEach((el, i) => {
        if (i > 0 && /牺牲/.test(el.textContent || '')) {
          el.classList.add('r66-sac');
          el.insertAdjacentHTML('afterbegin', '<span class="r66tag sac">牺牲</span>');
        }
      });
    }
  }

  function decorateGiftTiers(root) {
    if (!root) return;
    root.querySelectorAll('.r22tile').forEach(tile => {
      const btn = tile.querySelector('[data-owned-gift]');
      const tier = btn ? lookupGiftTier(btn.dataset.ownedGift) : '';
      if (tier) tile.dataset.giftTier = tier;
      else tile.removeAttribute('data-gift-tier');
    });
    root.querySelectorAll('.r22ing[data-item]').forEach(el => {
      const tier = lookupGiftTier(el.dataset.item);
      if (tier) el.dataset.giftTier = tier;
      else el.removeAttribute('data-gift-tier');
    });
    root.querySelectorAll('.r29fu').forEach(el => {
      const b = el.querySelector('.r29fuhead b');
      const tier = b ? lookupGiftTier(b.textContent) : '';
      if (tier) el.dataset.giftTier = tier;
      else el.removeAttribute('data-gift-tier');
    });
  }

  function decorateTrials(st) {
    const advBox = document.querySelector('#r14Rail .r22adv');
    if (!advBox) return;
    advBox.querySelectorAll('.r67advbar, .r67advwarn').forEach(el => el.remove());

    const sel = (st.r22Adv && st.r22Adv[st.team]) || {};
    const advData = (typeof window !== 'undefined' && window.MD_ADVERSITIES && window.MD_ADVERSITIES.floors) || {};
    let total = 0;
    for (const f of [11, 12, 13, 14, 15]) {
      for (const x of advData[f] || []) {
        if (sel[f + ':' + x.id]) total += x.points || 0;
      }
    }
    const hasAvoid = !!advBox.querySelector('.r22advrow.adv-avoid input:checked');
    const pct = Math.min(100, Math.round((total / 50) * 100));
    const head = advBox.querySelector('.r22advhead');
    if (head) {
      head.insertAdjacentHTML('afterend', `<div class="r67advbar${hasAvoid ? ' danger' : ''}" title="全程已选制约 ${total} / 50 成就分"><i style="width:${pct}%"></i></div>`);
    }
    if (hasAvoid) {
      advBox.insertAdjacentHTML('afterbegin', `<div class="r67advwarn">🚨 已勾选本队红色避坑制约！11–15 层极易直接翻车，请核对是否误点。</div>`);
    }
  }

  function syncFloorProgress(st) {
    const nav = document.getElementById('r23floors');
    if (!nav) return;
    let prog = document.getElementById('r67prog');
    if (!prog) {
      nav.insertAdjacentHTML('afterend', '<div id="r67prog" aria-hidden="true"></div>');
      prog = document.getElementById('r67prog');
    }
    if (!prog) return;
    const f = st.floor || 0;
    prog.hidden = !prefs.themeOn || f <= 0;
    if (prog.hidden) return;
    prog.innerHTML = Array.from({ length: 15 }, (_, i) => {
      const fl = i + 1;
      const cls = fl < f ? 'done' : fl === f ? 'curr' : '';
      return `<i class="${cls}" title="第 ${fl} 层"></i>`;
    }).join('');
  }

  function syncSettingsPrefs() {
    const rootEl = document.documentElement;
    const body = document.getElementById('refBody');
    if (!rootEl || !rootEl.classList.contains('r60set') || !body) return;
    // R254：仅在真正的「设置」面板（含字号卡片 .r37font）里注入外观与专属皮肤，绝不渗入自动跟层 / 扫已持有 / 识屏 / 事件弹窗
    const isRealSettings = !!body.querySelector('.r37font') && !body.querySelector('.r102-head, .r115tabs, .r247wrap, .r248wrap, .r250cardWrap');
    const current = body.querySelector('.r67prefs');
    if (!isRealSettings) { current?.remove(); return; }
    const revision = Object.values(prefs).map(Number).join('');
    if (current?.dataset.prefsRevision === revision) return;
    current?.remove();

    const html = `
      <div class="panelCard r67prefs" data-r67-prefs="1" data-prefs-revision="${revision}">
        <b>外观与专属皮肤 <small class="minor">随时可一键退回经典素色版</small></b>
        <div class="r67prefsGrid">
          <button type="button" data-r67pref="themeOn" class="${prefs.themeOn ? 'on' : ''}">
            <span>专属皮肤</span><em>${prefs.themeOn ? '开' : '简洁版'}</em>
          </button>
          <button type="button" data-r67pref="motionOn" class="${prefs.motionOn ? 'on' : ''}" title="跟随系统：电脑 / 手机设置了“减少动画”时背景不动；开：总是动；关：总是不动">
            <span>柔和动效</span><em>${!prefs.motionOn ? '关' : prefs.motionForce ? '开' : '跟随系统'}</em>
          </button>
          <button type="button" id="leanPref" class="${document.body.classList.contains('r23lean') ? 'on' : ''}"><span>精简说明</span><em>${document.body.classList.contains('r23lean')?'开':'关'}</em></button>
        </div>
      </div>`;

    const fontCard = body.querySelector('.r37font');
    if (fontCard) fontCard.insertAdjacentHTML('afterend', html);
    else body.insertAdjacentHTML('afterbegin', html);
  }

  function inject(page, html, anchorSel) {
    if (!page || !html) return;
    const anchor = anchorSel ? page.querySelector(anchorSel) : null;
    if (anchor) anchor.insertAdjacentHTML('beforebegin', html);
    else page.insertAdjacentHTML('afterbegin', html);
  }

  function clearThemeDom() {
    window.MD_TEAM_SCENE?.(null);
    const rootEl = document.documentElement;
    if (rootEl && rootEl.dataset) {
      delete rootEl.dataset.teamTheme;
      delete rootEl.dataset.teamId;
      delete rootEl.dataset.teamPalette;
      delete rootEl.dataset.teamShape;
      delete rootEl.dataset.teamLayout;
      delete rootEl.dataset.ttBanner;
      delete rootEl.dataset.ttFoil;
      delete rootEl.dataset.ttMotion;
      delete rootEl.dataset.ttStart;
    }
    const seal = document.getElementById('r66seal');
    if (seal) seal.remove();
    const prog = document.getElementById('r67prog');
    if (prog) prog.hidden = true;
    document.querySelectorAll('[data-r66-hud], .r67advbar, .r67advwarn, .r66tag').forEach(el => el.remove());
    document.querySelectorAll('.r20id').forEach(el => el.classList.remove('r66-lead', 'r66-solo', 'r66-slot6', 'r66-sac'));
    document.querySelectorAll('[data-gift-tier]').forEach(el => el.removeAttribute('data-gift-tier'));
  }

  // R128：自己做的攻略各记各的皮肤（键 cg:攻略id）；没选过就跟着原来队伍的配色
  const customId = () => (document.body && document.body.classList.contains('r77on') && document.body.dataset.r77id) || '';
  window.MD_TEAM_THEME_REFRESH = () => { if (lastState) window.MD_TEAM_THEME_SYNC(lastState); };
  window.MD_TEAM_THEME_SYNC = function (st) {
    if (!st || typeof document === 'undefined') return;
    lastState = st;

    const rail = document.getElementById('r14Rail');
    const pages = rail ? [...rail.querySelectorAll('.r14page')] : [];
    if (!st.floor && pages[0]) {
      extractExtraNotes(pages[0]);
    }

    if (!prefs.themeOn) {
      clearThemeDom();
      syncSettingsPrefs();
      return;
    }

    const cfg = THEMES[st.team] || { theme: 'wedge-steel', shape: 'shard', layout: 'squad', seal: '攻略' };
    const cgId = customId(), ownSkin = cgId ? teamPalettes['cg:' + cgId] || '' : '', choice = ownSkin || teamPalettes[st.team];
    const palette = choice === 'default-blue' || Object.hasOwn(THEMES, choice) ? choice : '';
    const rootEl = document.documentElement;
    if (rootEl && rootEl.dataset) {
      rootEl.dataset.teamTheme = palette === 'default-blue' ? palette : THEMES[palette]?.theme || cfg.theme;
      rootEl.dataset.teamPalette = palette || st.team;
      rootEl.dataset.teamId = st.team;
      rootEl.dataset.teamShape = cfg.shape;
      rootEl.dataset.teamLayout = cfg.layout;
      rootEl.dataset.ttBanner = prefs.bannerOn ? '1' : '0';
      rootEl.dataset.ttFoil = prefs.foilOn ? '1' : '0';
      rootEl.dataset.ttMotion = prefs.motionOn ? (prefs.motionForce ? '2' : '1') : '0';
      rootEl.dataset.ttStart = st.floor ? '0' : '1'; // R81b：开局准备页用静态渐变底色
    }

    window.MD_TEAM_SCENE?.(st.team, palette, prefs.motionOn ? (prefs.motionForce ? 'force' : true) : false, !!st.floor); // R81b：第 0 层（开局准备）不放动态背景
    const teamSel = document.getElementById('team');
    if (teamSel && teamSel.insertAdjacentHTML) {
      let badge = document.getElementById('r66seal');
      if (!badge) {
        // R80e：下拉里只写两个字（家徽名，如“中指”），不写“· 柔紫”
        const options = Object.keys(paletteLabels).map(id => `<option value="${id}" title="${paletteLabels[id]}">${THEMES[id]?.seal || paletteLabels[id]}</option>`).join('');
        teamSel.insertAdjacentHTML('afterend', `<span id="r66seal" class="r66seal"><span data-palette-label aria-hidden="true"></span><select id="r66palette" tabindex="-1" aria-hidden="true"><option value="">队伍专属</option><option value="default-blue">默认蓝</option>${options}</select><button type="button" id="r307open" aria-haspopup="menu" aria-expanded="false" aria-label="更改配色"></button></span>`);
        badge = document.getElementById('r66seal');
      }
      const picker = document.getElementById('r66palette');
      const badgeLabel = badge?.querySelector?.('[data-palette-label]');
      if (picker && badgeLabel) {
        picker.value = cgId ? (palette === ownSkin ? palette : '') : palette;
        if (picker.options?.[0]) picker.options[0].textContent = cgId ? '默认' : '队伍专属';
        badgeLabel.textContent = palette === 'default-blue' ? '默认蓝' : THEMES[palette]?.seal || (cgId ? '默认' : cfg.seal);
        badge.title = cgId ? '更改这份攻略的配色' : '更改当前队伍配色';
      }
    }

    syncFloorProgress(st);

    document.querySelectorAll('[data-r66-hud]').forEach(el => el.remove());
    if (pages.length) {
      if (!st.floor) {
        const p0 = pages[0];
        if (p0) {
          decoratePortraits(p0, st, cfg);
          inject(p0, buildLineupHud(st), '.r20lineup');
        }
        const p2 = pages[2];
        if (p2) inject(p2, buildOpeningShopHud(st, false), '.panelCard');
      } else {
        const p0 = pages[0];
        if (p0) inject(p0, buildPackHud(st), '.r14packrow, .r58layout');
        const p2 = pages[2];
        if (p2) {
          const shopHead = p2.querySelector('.r13shophead');
          const h = buildOpeningShopHud(st, true);
          if (h) {
            if (shopHead) shopHead.insertAdjacentHTML('afterend', h);
            else p2.insertAdjacentHTML('afterbegin', h);
          }
        }
        decorateTrials(st);
      }
    }

    if (prefs.foilOn) {
      decorateGiftTiers(document.getElementById('sheetBody'));
      decorateGiftTiers(document.getElementById('refBody'));
    } else {
      document.querySelectorAll('[data-gift-tier]').forEach(el => el.removeAttribute('data-gift-tier'));
    }
    syncSettingsPrefs();
  };

  // R307：配色列表只露“队伍专属、默认蓝、最近用过的三个”，其余收进“更多配色”。#r66palette 仍是存选择的地方，列表自己画
  const RECENT_KEY = 'md_recent_skins', RECENT_MAX = 3;
  let recentSkins; try { recentSkins = JSON.parse(localStorage.getItem(RECENT_KEY)); } catch (_) {}
  if (!Array.isArray(recentSkins)) recentSkins = Object.values(teamPalettes);
  const isSkin = id => Object.hasOwn(paletteLabels, id);
  const TWIN = { gyPoise: 'poiseRuptureTeam', gyWedge: 'wedgeVideo' }, one = id => TWIN[id] || id; // 两位作者共用的同一套颜色，列表里只出现一次
  recentSkins = [...new Set(recentSkins.map(one))].filter(isSkin).slice(0, RECENT_MAX);
  const rememberSkin = id => { id = one(id); if (!isSkin(id)) return; recentSkins = [id, ...recentSkins.filter(x => x !== id)].slice(0, RECENT_MAX); try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentSkins)); } catch (_) {} };
  const closeSkins = back => { const m = document.getElementById('r307'); if (!m) return; m.remove(); document.querySelectorAll('[data-skin-open],#r307open').forEach(b => b.setAttribute('aria-expanded', 'false')); if (back?.isConnected) back.focus(); };
  function openSkins(anchor) {
    closeSkins();
    const picker = document.getElementById('r66palette'); if (!picker || !lastState) return;
    const now = one(picker.value), color = id => window.MD_TEAM_COLOR?.(one(id)) || '#c8c2d4';
    const row = (id, name, c) => `<button type="button" role="menuitemradio" aria-checked="${id === now}" data-skin="${id}"${isSkin(id) ? ` title="${paletteLabels[id]}"` : ''}><i style="background:${c}"></i><span>${name}</span></button>`;
    const skin = id => row(id, THEMES[id]?.seal || paletteLabels[id], color(id));
    // 正在用的那个一定要看得到，哪怕它是很久以前选的
    const shown = isSkin(now) && !recentSkins.includes(now) ? [now, ...recentSkins].slice(0, RECENT_MAX) : recentSkins;
    const rest = Object.keys(paletteLabels).filter(id => !TWIN[id] && !shown.includes(id));
    const wrap = document.createElement('div'); wrap.id = 'r307';
    wrap.innerHTML = `<div class="r307m" role="menu" aria-label="皮肤配色">${row('', picker.options[0].textContent, color(lastState.team))}${row('default-blue', '默认蓝', color('default-blue'))}${shown.length ? '<p>最近用过</p>' + shown.map(skin).join('') : ''}<button type="button" class="r307more" aria-expanded="false"><span>更多配色</span><b aria-hidden="true">›</b></button><div class="r307rest" hidden>${rest.map(skin).join('')}</div></div>`;
    document.body.append(wrap);
    const menu = wrap.firstElementChild, r = anchor.getBoundingClientRect();
    const place = () => { menu.style.maxHeight = Math.max(120, innerHeight - r.bottom - 10) + 'px'; menu.style.top = r.bottom + 4 + 'px'; menu.style.left = Math.max(6, Math.min(r.left, innerWidth - menu.offsetWidth - 6)) + 'px'; };
    place(); anchor.setAttribute('aria-expanded', 'true');
    (menu.querySelector('[aria-checked="true"]') || menu.querySelector('button')).focus({ preventScroll: true });
    wrap.addEventListener('click', e => {
      const more = e.target.closest('.r307more'), b = e.target.closest('[data-skin]');
      if (more) { const box = menu.querySelector('.r307rest'); box.hidden = !box.hidden; more.setAttribute('aria-expanded', String(!box.hidden)); place(); if (!box.hidden) more.scrollIntoView({ block: 'nearest' }); return; }
      if (b) { rememberSkin(b.dataset.skin); picker.value = b.dataset.skin; closeSkins(anchor); picker.dispatchEvent(new Event('change', { bubbles: true })); return; }
      if (e.target === wrap) closeSkins(anchor);
    });
    wrap.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSkins(anchor); return; }
      const list = [...menu.querySelectorAll('button')].filter(x => x.offsetParent), i = list.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Tab: e.shiftKey ? -1 : 1 }[e.key];
      if (d) { e.preventDefault(); e.stopPropagation(); list[(i + d + list.length) % list.length].focus(); }
    });
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', e => { const b = e.target.closest?.('#r307open,[data-skin-open]'); if (b) openSkins(b); });
    window.addEventListener?.('resize', () => closeSkins());
    document.addEventListener('change', e => {
      if (e.target.id !== 'r66palette' || !lastState) return;
      const cgId = customId(), team = cgId ? 'cg:' + cgId : lastState.team;
      teamPalettes = { ...teamPalettes, [team]: e.target.value };
      try { localStorage.setItem(paletteKey, JSON.stringify(teamPalettes)); } catch (_) {}
      window.MD_TEAM_THEME_SYNC(lastState);
    });
    document.addEventListener('click', e => {
      const btn = e.target.closest && e.target.closest('[data-r67pref]');
      if (!btn) return;
      const k = btn.dataset.r67pref;
      if (!(k in prefs)) return;
      if (k === 'motionOn') {
        // 跟随系统 → 开 → 关 → 跟随系统
        if (prefs.motionOn && !prefs.motionForce) prefs.motionForce = true;
        else if (prefs.motionOn) { prefs.motionOn = false; prefs.motionForce = false; }
        else prefs.motionOn = true;
      } else prefs[k] = !prefs[k];

      savePrefs(prefs);
      if (lastState) window.MD_TEAM_THEME_SYNC(lastState);
      else syncSettingsPrefs();
    });

    if (typeof MutationObserver === 'function' && document.getElementById) {
      const refBody = document.getElementById('refBody');
      if (refBody) {
        new MutationObserver(() => {
          if (document.documentElement.classList.contains('r60set')) syncSettingsPrefs();
          if (prefs.themeOn && prefs.foilOn) decorateGiftTiers(refBody);
        }).observe(refBody, { childList: true });
      }
    }
  }
})();
