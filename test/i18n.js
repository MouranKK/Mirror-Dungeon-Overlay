// R64（测试版）：内置中文 / English 实时切换引擎（不修改 overlay.js 原逻辑与存档键）
(function (global) {
  'use strict';

  var STORAGE_KEY = 'md_lang';
  var DATA = global.MD_I18N_DATA || {};

  function detectInitialLang() {
    try {
      var search = (global.location && global.location.search) || '';
      var m = /[?&]lang=(en|zh)(?:&|$)/i.exec(search);
      if (m) {
        var forced = m[1].toLowerCase();
        try { if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, forced); } catch (e) {}
        return forced;
      }
      if (global.localStorage) {
        var saved = global.localStorage.getItem(STORAGE_KEY);
        if (saved === 'en' || saved === 'zh') return saved;
      }
    } catch (e) {}
    return 'zh';
  }

  var currentLang = detectInitialLang();

  // 第一层：精确整句 / UI 词典（含页签、13 支队伍、成就分类、常用按钮与引导文案）
  var EXACT = {
    // 顶栏与基础操作
    '镜牢指挥条': 'MD Command Bar',
    '镜牢指挥条（测试版 1.11）': 'MD Command Bar (Test 1.11)',
    '准备': 'Prep',
    '选择队伍，开始攻略': 'Pick a team to begin',
    '只显示目前要做的事': 'Showing only your next action',
    '展开或收起': 'Expand / Collapse',
    '收起 ⌃': 'Collapse ⌃',
    '← 返回': '← Back',
    '返回': 'Back',
    '关闭': 'Close',
    '当前操作': 'Current Step',
    '更多': 'Settings & More',
    '上一层': 'Prev Floor',
    '下一层': 'Next Floor',
    '选择队伍': 'Select Team',
    '选择楼层': 'Select Floor',

    // 全部页签
    '开局准备': 'Prep',
    '阵容': 'Team',
    '玩法': 'Guide',
    '开局': 'Start',
    '卡包': 'Packs',
    '地图': 'Map',
    '饰品': 'Gifts',
    '商店': 'Shop',
    '核对': 'Check',
    '制约': 'Trials',
    '事件': 'Events',
    '本局': 'Run',

    // 13 支内置队伍 + 分组 + 流派
    '组队': 'Team',
    '单通': 'Solo',
    '伪单通': 'Pseudo-Solo',
    '单通 / 伪单通': 'Solo / Pseudo-Solo',
    '成就': 'Achiev.',
    '拇指×黎明·烧震': 'Burn/Tremor (Thumb+Dawn)',
    '楔子×黎明·呼震': 'Poise/Tremor (Wedge+Dawn)',
    '小指良·伪单通': 'Pinky Ryōshū (Pseudo-Solo)',
    '烧震': 'Burn/Tremor',
    '呼震': 'Poise/Tremor',
    '小指良': 'Pinky Ryōshū',
    '红神血充': 'Crimson Bleed/Charge',
    '红神血充环指': 'Crimson Bleed/Charge (Ring)',
    '充震黑派': 'Le Noir Charge/Tremor',
    '超级中指': 'Super Middle Team',
    '绝望罗单通': 'Despair Rodion Solo',
    '绝望罗': 'Despair Rodion',
    '红神辛': 'Crimson Sinclair',
    '花札玛': 'Hanafuda Ishmael',
    '经理宝': 'Manager Hong Lu',
    '黑派箱': 'Le Noir Yi Sang',
    '狼夫': 'Wild Hunt Heathcliff',
    '楔子奥': 'Wedge Outis',

    // 按钮与常用功能入口
    '★ 饰品优先表': '★ Gift Tier List',
    '🛒 更多饰品推荐': '🛒 Smart Shop Picks',
    '📖 实战攻略补充': '📖 Run Guides',
    '▦ 饰品资料查询（高级）': '▦ Gift Library (Adv)',
    '⚗ 固定合成': '⚗ Fixed Fusions',
    '☠ BOSS 攻略': '☠ Boss Guides',
    '✦ 署名 / 来源 / 反馈': '✦ Credits / Source',
    '饰品图鉴': 'Gift Compendium',
    '恢复推荐': 'Reset Plan',
    '恢复作者推荐': 'Reset Plan',
    '新开一局': 'New Run',
    '我有哪些人格?': 'My Owned IDs',
    '我有哪些人格': 'My Owned IDs',
    '稳定通关': 'Safe Clear',
    '极速冲层': 'Speedrun',
    '小': 'S',
    '中': 'M',
    '大': 'L',
    '字号': 'Font Size',
    '窗口内背景浓度': 'Panel Opacity',
    '手动选别的包 / 看全 15 层路线 ›': 'Pick Other Pack / Full 15F Route ›',
    '手动选别的包 / 看全 15 层路线': 'Pick Other Pack / Full 15F Route',
    '✓ 当前计划': '✓ Planned',
    '✓ 已打': '✓ Cleared',
    '已打': 'Cleared',
    '没有': 'Missing',
    '有': 'Owned',
    '必带': 'Required',
    '后台': 'Support',
    '1号位': 'Slot 1',
    '要点': 'Tip',
    '选': 'Pick',
    '避开': 'Avoid',
    '避开：': 'Avoid: ',
    '必去': 'Must Go',
    '必买': 'Must Buy',
    '本队必买': 'Core Buy',
    '实用': 'Useful',
    '可选': 'Optional',
    '软柿子': 'Easy Pack',
    '看情况': 'Situational',
    '建议选': 'Take',
    '尽量避开': 'Avoid',
    '普通': 'Normal',
    '困难': 'Hard',
    '平行叠加': 'Parallel Superposition',
    '极限': 'Extreme',

    // 成就系统（test 版 R62）
    '镜牢成就': 'MD Achievements',
    '🏆 打开成就清单': '🏆 Open Achievements',
    '打开成就清单': 'Open Achievements',
    '只看没完成的': 'Incomplete Only',
    '全勾': 'Check All',
    '清空': 'Clear',
    '完成': 'Done',
    '收集': 'Collection',
    '通关': 'Clears',
    '配队': 'Loadout',
    '战斗': 'Combat',
    '极限制约': 'Adversity',
    '这局是成就局': 'Achievement Run',
    '🏆 这局是成就局': '🏆 Achievement Run',
    '成就阵容（全AI总结）': 'Achievement Teams (AI Summary)',
    '首领成就': 'Boss Achievements',
    '战斗成就': 'Combat Achievements',
    '✓ 做到了': '✓ Completed',
    '黑派': 'Le Noir',
    '红派': 'Le Rouge',
    '良·派': 'R.B.',
    '臼齿': 'Molar',
    '裴廓德号': 'Pequod',
    '黑云会': 'Kurokumo',
    '剑契组': 'Blade Lineage',
    'H 公司': 'H Corp.',
    'H公司': 'H Corp.',
    '护盾': 'Shield',
    '援护': 'Assist Def.',
    '振幅': 'Amp. Conv.',
    '业报': 'Karma',
    '速度': 'Speed',

    // 极限制约规则整句命中（与 adversities.js 一一对应）
    '全体敌方单位提升 3 级': 'All Enemies gain +3 Level',
    '全体友方体力上限 −10%': 'All Allies Max HP -10%',
    '回合结束全队受到 5 点固定伤害，每回合 +3（最多 20）': 'Turn End: Allies take 5 fixed dmg, +3 per turn (Max 20)',
    '除了卖饰品，商店功能价格变 2 倍': 'Shop costs ×2 (except selling gifts)',
    '使用 E.G.O 消耗的资源变 2 倍': 'E.G.O Sin resource cost ×2',
    '敌人阵亡后，下回合其余敌人获得 3 层攻击等级提升（每回合最多 3 次）': 'On Enemy death, others gain +3 Offense Level next turn (Max 3/turn)',
    '回合结束全队失去 3 点理智': 'Turn End: All Allies lose 3 SP',
    '全体敌方最小、最大速度 +1': 'All Enemies Min & Max Speed +1',
    '战斗中友方理智无法恢复到 35 以上': 'Ally SP cannot heal above 35 in battle',
    '回合开始全体敌方恢复 20 点理智（全是减算硬币的敌人改为失去 15）': 'Turn Start: Enemies heal 20 SP (-15 if all Minus Coin)',
    '移除全体敌方的第一混乱阈值': "Remove all Enemies' first Stagger Threshold",
    '除了卖饰品，商店功能价格变 3 倍（会取代 I）': 'Shop costs ×3 (replaces Inflation I)',
    '使用 E.G.O 消耗的资源变 3 倍（会取代 I）': 'E.G.O Sin resource cost ×3 (replaces I)',
    '全体敌方获得 3000 护盾（集中战只给本体；回合结束不消失）': 'All Enemies gain 3,000 Shield (persists across turns)',
    '全体敌方体力上限 +30%': 'All Enemies Max HP +30%',
    '全体敌方加算硬币威力 +2，减算硬币威力 −2': 'All Enemies Plus Coin Power +2, Minus Coin Power -2',
    '回合结束全队受到 10 点固定伤害，每回合 +5（最多 30，会取代 I）': 'Turn End: Allies take 10 fixed dmg, +5/turn (Max 30, replaces I)',
    '敌人技能施加的烧伤、流血、震颤、破裂、沉沦变 2 倍': 'Enemy-inflicted Burn/Bleed/Tremor/Rupture/Sinking ×2',
    '回合结束全队失去 5 点理智（会取代 I）': 'Turn End: All Allies lose 5 SP (replaces I)',
    '全体敌方最小、最大速度 +2': 'All Enemies Min & Max Speed +2',
    '战斗中友方理智无法恢复到 30 以上（会取代 I）': 'Ally SP cannot heal above 30 in battle (replaces I)',
    '回合开始全体友方随机获得 5 点烧伤 / 流血 / 震颤 / 破裂 / 沉沦之一': 'Turn Start: Allies gain 5 random Burn/Bleed/Tremor/Rupture/Sinking',

    // 页脚与杂项
    '卡包 → 地图 → 饰品 → 商店速看 → 制约 · 非实时游戏读取': 'Packs → Map → Gifts → Shop → Trials · Manual Companion',
    '攻略来源：锈町Rusty · 工具：MouranKK　·　查看署名 ›': 'Guide: Rusty · Tool: MouranKK · Credits ›'
  };

  // 将 UI / Teams 补充进 EXACT
  if (DATA.ui && DATA.ui.labels) {
    Object.keys(DATA.ui.labels).forEach(function (k) {
      if (!EXACT[k]) EXACT[k] = DATA.ui.labels[k];
    });
  }
  if (DATA.ui && DATA.ui.tabs) {
    Object.keys(DATA.ui.tabs).forEach(function (k) {
      if (!EXACT[k]) EXACT[k] = DATA.ui.tabs[k];
    });
  }
  if (DATA.teams) {
    Object.keys(DATA.teams).forEach(function (tk) {
      var t = DATA.teams[tk];
      if (t && t.name && !EXACT[t.name]) EXACT[t.name] = t.name;
    });
  }

  // 第三层：构建按中文词长降序排列的“单一正则替换引擎”（彻底防止长短词错切）
  var PHRASES = {
    '个人建议必去': 'Strongly recommended',
    '个人建议': 'Recommended',
    '（来源：B站UP主 锈町Rusty · 测试版，不保证完全正确）': ' (Source: Bilibili Rusty · Beta, subject to updates)',
    '来源：B站UP主 锈町Rusty': 'Source: Bilibili Rusty',
    '西西弗斯之镜（第 8 赛季，暂译）': 'Mirror of Sisyphe (Season 8)',
    '西西弗斯之镜（第 8 赛季）': 'Mirror of Sisyphe (Season 8)',
    '西西弗斯之镜': 'Mirror of Sisyphe',
    '离开前建议必定拥有': 'Try to get before leaving',
    '离开前一定要有': 'Must get before leaving',
    '没拿到可重开': 'Reset run if missed',
    '没拿到可以考虑重开': 'Consider resetting if missed',
    '没鸡酱料可考虑重开': 'Consider resetting if missing Tango Marinade',
    '尽量拿取但不强求': 'Take if seen, not forced',
    '尽量拿': 'Take if possible',
    '不强求': 'optional',
    '顺手拿': 'grab along the way',
    '优先拿': 'prioritize',
    '只为': 'Only for ',
    '后台待命不算': 'Support bench does NOT count',
    '租借队不算': 'Rental teams do NOT count',
    '租借队不行': 'Rental teams do NOT count',
    '开局观测': 'Starting E.G.O Gift Search',
    '开局已观测': 'Already searched at start',
    '开局准备': 'Starting Prep',
    '推荐人格': 'Recommended IDs',
    '关键支援': 'Key Support IDs',
    '按顺位；缺核心人格就不建议玩这队': 'In deployment order; skip team if core IDs missing',
    '点头像标记“我有”，所有队伍共用': 'Click portraits to mark owned',
    '跟着上面的阵容自动切换': 'Auto-syncs with lineup above',
    '已自动取消同罪人原选人格': 'Replaced same Sinner from slot',
    '该罪人已在主力上场，不能重复选后台': 'Sinner already in main lineup',
    '看后台被动全文': 'View full support passive',
    '生效要求：': 'Condition: ',
    '生效要求': 'Condition',
    '来源：零协会汉化': 'Source: LLC Translation',
    '（以参战人员为基准）': ' (Deployed allies)',
    '集中遭遇战': 'Focused Encounter',
    '普通遭遇战': 'Regular Encounter',
    '体力上限': 'Max HP',
    '攻击等级提升': 'Offense Level Up',
    '防御等级降低': 'Defense Level Down',
    '伤害强化': 'Damage Up',
    '拼点威力': 'Clash Power',
    '基础威力': 'Base Power',
    '硬币威力': 'Coin Power',
    '最终威力': 'Final Power',
    '加算硬币威力': 'Plus Coin Power',
    '减算硬币威力': 'Minus Coin Power',
    '加算硬币': 'Plus Coin',
    '减算硬币': 'Minus Coin',
    '震颤引爆': 'Tremor Burst',
    '振幅转换': 'Amplitude Conversion',
    '援护防御': 'Assist Defense',
    '不可摧毁硬币': 'Unbreakable Coin',
    '混乱阈值': 'Stagger Threshold',
    '无理智条': 'No SP',
    '理智值': 'SP',
    '理智': 'SP',
    '易损': 'Fragile',
    '强壮': 'Attack Power Up',
    '守护': 'Protection',
    '迅捷': 'Haste',
    '束缚': 'Bind',
    '忍耐': 'Defense Power Up',
    '体力': 'HP',
    '速度': 'Speed',
    '换技能': 'Skill Replace:',
    '一技能': 'Skill 1',
    '二技能': 'Skill 2',
    '三技能': 'Skill 3',
    '守备': 'Defense',
    '闪避': 'Evade',
    '反击': 'Counter',
    '固定伤害': 'Fixed Dmg',
    '暴击倍率': 'Crit Dmg',
    '暴击率': 'Crit Rate',
    '全队': 'All Allies',
    '全体友方单位': 'All Allies',
    '全体敌方单位': 'All Enemies',
    '回合开始时': 'Turn Start:',
    '回合结束时': 'Turn End:',
    '关卡开始时': 'Encounter Start:',
    '战斗开始时': 'Combat Start:',
    '拼点胜利': 'Clash Win',
    '无明显要求': 'No special req',
    '（暂译）': ''
  };

  var entityMap = Object.create(null);
  function addAll(obj) {
    if (!obj) return;
    var ks = Object.keys(obj);
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i], v = obj[k];
      if (!k || !v || k.length < 2) continue;
      if (typeof v === 'string') entityMap[k] = v;
      else if (v && typeof v.en === 'string') entityMap[k] = v.en;
    }
  }
  addAll(DATA.gifts);
  addAll(DATA.packs);
  addAll(DATA.identities);
  addAll(DATA.adversities);
  addAll(DATA.keywords);
  addAll(PHRASES);

  var sortedKeys = Object.keys(entityMap).sort(function (a, b) {
    return b.length - a.length;
  });

  function escRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  var ENTITY_RE = sortedKeys.length
    ? new RegExp(sortedKeys.map(escRe).join('|'), 'g')
    : null;

  function replaceEntities(str) {
    if (!ENTITY_RE || !str) return str;
    var out = str.replace(ENTITY_RE, function (m) {
      return entityMap[m] || m;
    });
    // 给英文词紧贴数字（如 Middle Outis015）和英文间的·分隔加空格
    out = out.replace(/([A-Za-z])(\d{3}\b)/g, '$1 $2');
    out = out.replace(/([A-Za-z0-9)])·([A-Za-z0-9(])/g, '$1 · $2');
    // 清理中文标点
    out = out
      .replace(/（/g, ' (')
      .replace(/）/g, ')')
      .replace(/、/g, ', ')
      .replace(/；/g, '; ')
      .replace(/：/g, ': ')
      .replace(/，/g, ', ')
      .replace(/。/g, '.')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return out;
  }

  function translateText(raw) {
    if (currentLang !== 'en' || !raw) return raw;
    var trimmed = raw.trim();
    if (!trimmed) return raw;
    // 无中文字符直接跳过，避免浪费算力或误改英文
    if (!/[\u4e00-\u9fff]/.test(trimmed)) return raw;

    var lead = raw.match(/^\s*/)[0];
    var trail = raw.match(/\s*$/)[0];

    if (EXACT[trimmed]) return lead + EXACT[trimmed] + trail;

    // 1. 精确卡包 / 饰品 / 人格 / 制约直接命中
    if (DATA.packs && DATA.packs[trimmed]) return lead + DATA.packs[trimmed] + trail;
    if (DATA.gifts && DATA.gifts[trimmed]) return lead + DATA.gifts[trimmed] + trail;
    if (DATA.identities && DATA.identities[trimmed]) return lead + DATA.identities[trimmed] + trail;
    if (DATA.adversities && DATA.adversities[trimmed]) return lead + DATA.adversities[trimmed].en + trail;

    // 2. 动态模板规则
    var m;
    if ((m = /^第\s*(\d+(?:[-–—~到]\d+)?)\s*层$/.exec(trimmed))) {
      return lead + 'Floor ' + m[1].replace(/[–—到]/g, '-') + trail;
    }
    if ((m = /^(\d+(?:[-–—~到]\d+)?)\s*层$/.exec(trimmed))) {
      return lead + m[1].replace(/[–—到]/g, '-') + 'F' + trail;
    }
    if ((m = /^候选\s*(\d+)$/.exec(trimmed))) {
      return lead + 'Alt ' + m[1] + trail;
    }
    if ((m = /^盯下方可选[：:]\s*(.+)$/.exec(trimmed))) {
      return lead + 'Watch below for: ' + replaceEntities(m[1]) + trail;
    }
    if ((m = /^下方有\s*(.+?)\s*(?:→|->)\s*手选\s*(.+)$/.exec(trimmed))) {
      return lead + 'If ' + replaceEntities(m[1]) + ' below → Pick ' + replaceEntities(m[2]) + trail;
    }
    if ((m = /^下方有(.+?)才去$/.exec(trimmed))) {
      return lead + 'Only if ' + replaceEntities(m[1]) + ' below' + trail;
    }
    if ((m = /^下方没有(.+?)就走这个$/.exec(trimmed))) {
      return lead + 'If no ' + replaceEntities(m[1]) + ' below, go here' + trail;
    }
    if ((m = /^看下方有无(.+)$/.exec(trimmed))) {
      return lead + 'Check ' + replaceEntities(m[1]) + ' below' + trail;
    }
    if ((m = /^没刷到[「"](.+?)[」"]？\s*替补[：:]\s*(.+)$/.exec(trimmed))) {
      return lead + 'No "' + replaceEntities(m[1]) + '"? Alts: ' + replaceEntities(m[2]) + trail;
    }
    if ((m = /^原计划[「"](.+?)[」"]已顺延到第\s*(\d+)\s*层$/.exec(trimmed))) {
      return lead + 'Planned "' + replaceEntities(m[1]) + '" shifted to Floor ' + m[2] + trail;
    }
    if ((m = /^缺[：:]\s*(.+)$/.exec(trimmed))) {
      return lead + 'Missing: ' + replaceEntities(m[1]) + trail;
    }
    if ((m = /^(?:已选|已标记)\s*(\d+)\s*[/／]\s*建议\s*(\d+)$/.exec(trimmed))) {
      return lead + 'Selected ' + m[1] + ' / Rec ' + m[2] + trail;
    }
    if ((m = /^已有\s*(\d+)\s*[/／]\s*需\s*(\d+)\s*人/.exec(trimmed))) {
      return lead + 'Owned ' + m[1] + ' / Need ' + m[2] + trail;
    }
    if ((m = /^还差\s*(\d+)\s*人$/.exec(trimmed))) {
      return lead + 'Need ' + m[1] + ' more' + trail;
    }
    if ((m = /^符合条件的人格[（(](\d+)[)）]$/.exec(trimmed))) {
      return lead + 'Eligible IDs (' + m[1] + ')' + trail;
    }
    if ((m = /^已完成\s*(\d+)\s*[/／]\s*(\d+)\s*条\s*[·・]\s*投影率\s*(\d+)\s*[/／]\s*(\d+)$/.exec(trimmed))) {
      return lead + 'Done ' + m[1] + ' / ' + m[2] + ' · Points ' + m[3] + ' / ' + m[4] + trail;
    }
    if ((m = /^换技能\s+(.+)$/.exec(trimmed))) {
      return lead + 'Skill Replace: ' + replaceEntities(m[1]) + trail;
    }

    // 制约规则精确命中
    if (DATA.adversities) {
      var advKeys = Object.keys(DATA.adversities);
      for (var j = 0; j < advKeys.length; j++) {
        var ak = advKeys[j];
        var obj = DATA.adversities[ak];
        if (obj && trimmed === obj.rule) return lead + obj.ruleEn + trail;
      }
    }

    // 3. 混合句实体与高频短语最长匹配替换
    return lead + replaceEntities(trimmed) + trail;
  }

  // ---------- 浏览器 DOM 翻译与防死循环 Observer ----------
  var observer = null;
  var translating = false;

  function translateNode(root) {
    if (currentLang !== 'en' || !root || typeof document === 'undefined' || !document.createTreeWalker) return;
    if (translating) return;
    translating = true;
    if (observer) observer.disconnect();
    try {
      var target = root.nodeType === 1 ? root : document.body;
      if (!target) return;

      var walker = document.createTreeWalker(target, 4 /* NodeFilter.SHOW_TEXT */);
      var n;
      while ((n = walker.nextNode())) {
        var parentTag = n.parentNode && n.parentNode.tagName;
        if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'TEXTAREA') continue;
        if (n.parentNode && n.parentNode.closest && n.parentNode.closest('[data-no-i18n]')) continue;
        var orig = n.nodeValue;
        if (!orig || !/[\u4e00-\u9fff]/.test(orig)) continue;
        var next = translateText(orig);
        if (next && next !== orig) n.nodeValue = next;
      }

      if (target.querySelectorAll) {
        var els = target.querySelectorAll('[title], [aria-label], [placeholder]');
        for (var i = 0; i < els.length; i++) {
          var el = els[i];
          if (el.closest && el.closest('[data-no-i18n]')) continue;
          ['title', 'aria-label', 'placeholder'].forEach(function (attr) {
            var v = el.getAttribute(attr);
            if (v && /[\u4e00-\u9fff]/.test(v)) {
              var nv = translateText(v);
              if (nv !== v) el.setAttribute(attr, nv);
            }
          });
        }
        var opts = target.querySelectorAll('optgroup[label]');
        for (var k = 0; k < opts.length; k++) {
          var lbl = opts[k].getAttribute('label');
          if (lbl && /[\u4e00-\u9fff]/.test(lbl)) {
            opts[k].setAttribute('label', translateText(lbl));
          }
        }
      }
    } finally {
      translating = false;
      startObserver();
    }
  }

  function injectToolbarButton() {
    if (typeof document === 'undefined' || !document.querySelector) return;
    var tb = document.querySelector('#app .toolbar');
    var setBtn = document.getElementById('settings');
    if (!tb || !setBtn) return;
    var btn = document.getElementById('mdLangBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'mdLangBtn';
      btn.setAttribute('data-no-i18n', '1');
      btn.addEventListener('click', function () {
        setLang(currentLang === 'en' ? 'zh' : 'en');
      });
      tb.insertBefore(btn, setBtn);
    }
    btn.textContent = currentLang === 'en' ? '中' : 'EN';
    btn.title = currentLang === 'en' ? '切换回中文' : 'Switch to English';
    btn.setAttribute('aria-label', btn.title);
  }

  function injectSettingsToggle() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (!document.documentElement.classList.contains('r60set')) return;
    var refBody = document.getElementById('refBody');
    if (!refBody || refBody.querySelector('.r64lang')) return;

    var bar = document.createElement('div');
    bar.className = 'r64lang';
    bar.setAttribute('data-no-i18n', '1');
    bar.innerHTML =
      '<b>语言 / Language</b>' +
      '<button type="button" data-r64-lang="zh"' + (currentLang === 'zh' ? ' class="on"' : '') + '>中文</button>' +
      '<button type="button" data-r64-lang="en"' + (currentLang === 'en' ? ' class="on"' : '') + '>English</button>';
    bar.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-r64-lang]');
      if (!b) return;
      var next = b.getAttribute('data-r64-lang');
      if (next !== currentLang) setLang(next);
    });
    refBody.prepend(bar);
  }

  function startObserver() {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined' || !document.body) return;
    if (!observer) {
      observer = new MutationObserver(function () {
        if (translating) return;
        injectToolbarButton();
        injectSettingsToggle();
        if (currentLang === 'en') {
          translateNode(document.body);
        }
      });
    }
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  }

  function applyLang() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (currentLang === 'en') {
      document.documentElement.lang = 'en';
      document.documentElement.dataset.mdLang = 'en';
      document.title = 'MD Command Bar (Test 1.11)';
      injectToolbarButton();
      injectSettingsToggle();
      translateNode(document.body);
    } else {
      document.documentElement.lang = 'zh-CN';
      delete document.documentElement.dataset.mdLang;
      document.title = '镜牢指挥条（测试版 1.11）';
      injectToolbarButton();
      injectSettingsToggle();
    }
    startObserver();
  }

  function setLang(nextLang) {
    var target = nextLang === 'en' ? 'en' : 'zh';
    if (target === currentLang) return;
    currentLang = target;
    try { if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, target); } catch (e) {}

    if (target === 'zh') {
      // 切回中文时，若 URL 带 ?lang=en 则清除参数后干净刷新，确保中文 DOM 100% 原始状态
      if (global.location && typeof global.location.reload === 'function') {
        var href = global.location.href || '';
        if (/[?&]lang=en/i.test(href) && global.history && global.history.replaceState) {
          var cleanUrl = href.replace(/([?&])lang=en(&|$)/i, function (_, p1, p2) { return p2 ? p1 : ''; }).replace(/[?&]$/, '');
          global.history.replaceState(null, '', cleanUrl);
        }
        global.location.reload();
      }
      return;
    }

    applyLang();
  }

  function getLang() {
    return currentLang;
  }

  global.MD_I18N = {
    getLang: getLang,
    setLang: setLang,
    translateText: translateText,
    translateNode: translateNode,
    applyLang: applyLang
  };

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', applyLang);
    } else {
      applyLang();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
