// 英文模式（本地预览 / 海外镜像站支持 ?lang=en 或右上角 EN/中 切换）
// 默认中文时零侵入、不改任何 DOM 文本；仅在 lang==='en' 时按官方词典（i18n-data.js）+ 精译词库翻译界面。
(() => {
  'use strict';
  if (typeof document === 'undefined' || typeof location === 'undefined' || typeof URLSearchParams === 'undefined') return;
  const LANG_KEY = 'md-lang';
  const SHOW_LANG = false; // R321（用户 2027-01-01）：英文还没公开，中文界面里不显示开关；改成 true 就公开。网址加 ?lang=en 照样能用；已经在用英文的人仍看得到，好切回中文
  const params = new URLSearchParams(location.search);
  const urlLang = (params.get('lang') || '').toLowerCase();
  if (urlLang === 'en' || urlLang === 'zh') {
    try { localStorage.setItem(LANG_KEY, urlLang); } catch {}
  }
  const getLang = () => {
    try { return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'zh'; } catch { return 'zh'; }
  };
  let lang = getLang();
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  if (lang === 'en') document.documentElement.classList.add('mdEn');

  function setLang(next) {
    if (next !== 'en' && next !== 'zh') return;
    if (next === lang) return;
    try { localStorage.setItem(LANG_KEY, next); } catch {}
    // 切换时平滑刷新，确保中/英文状态干净不残留旧节点文本
    try {
      const u = new URL(location.href);
      u.searchParams.delete('lang');
      location.href = u.href;
    } catch {
      location.reload();
    }
  }

  function mountLangBtn() {
    // 已移入 ⋯ 设置 → 外观页（不再占顶栏位置）
    const oldTop = document.getElementById('mdLangBtn');
    if (oldTop) oldTop.remove();
    const fontCard = document.querySelector('#refBody .r37font');
    if (!SHOW_LANG && lang !== 'en') return;
    if (!fontCard || document.getElementById('mdLangRow')) return;
    const row = document.createElement('div');
    row.id = 'mdLangRow';
    row.className = 'r148row';
    row.innerHTML = `<span>${lang === 'en' ? 'Language' : '界面语言'}</span><span class="r148seg" role="group" aria-label="Language"><button type="button" data-md-lang="zh" class="${lang === 'zh' ? 'on' : ''}" aria-pressed="${lang === 'zh'}">中文</button><button type="button" data-md-lang="en" class="${lang === 'en' ? 'on' : ''}" aria-pressed="${lang === 'en'}">EN</button></span>`;
    row.addEventListener('click', e => {
      const b = e.target.closest?.('[data-md-lang]');
      if (b) setLang(b.dataset.mdLang);
    });
    fontCard.appendChild(row);
  }

  // 中文模式：只监听设置面板出现时挂入“界面语言”开关，完全不动其他任何 DOM 内容
  if (lang !== 'en') {
    const watchSettings = () => {
      mountLangBtn();
      const ref = document.getElementById('refBody') || document.body;
      if (ref) {
        const mo = new MutationObserver(() => mountLangBtn());
        mo.observe(ref, { childList: true, subtree: true });
      }
    };
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', watchSettings);
    else watchSettings();
    return;
  }

  // ==================== 英文模式词库 ====================
  const D = window.MD_I18N_DATA || { gifts: {}, packs: {}, identities: {}, adversities: {}, keywords: {}, teams: {} };

  // 界面固定词条 + 45 条卡包短评 + 5 支热门队精译玩法
  const EXACT = {
    '镜牢指挥条': 'MD Overlay',
    '边狱公司 · 15 层镜牢攻略': 'Limbus Company · 15F Mirror Dungeon',
    '正在准备路线与饰品资料…': 'Loading routes & E.G.O Gifts…',
    '首页': 'Home',
    '开局准备': 'Prep',
    '‹ 上一层': '‹ Prev',
    '下一层 ›': 'Next ›',
    '上一层': 'Prev',
    '下一层': 'Next',
    '阵容': 'Team',
    '玩法': 'Guide',
    '开局 / 路线': 'Start / Route',
    '开局': 'Start',
    '饰品': 'Gifts',
    '卡包': 'Packs',
    '饰品 / 路线': 'Gifts & Route',
    '商店': 'Shop',
    '饰品合成': 'Fusions',
    '地图': 'Map',
    '制约': 'Adversity',
    '本局': 'Run',
    '详情': 'Info',
    '关闭': 'Close',
    '← 返回': '← Back',
    '收起 ⌃': 'Hide ⌃',
    '返回': 'Back',
    '全部': 'All',
    '合成': 'Fusions',
    '事件': 'Events',
    '人格': 'IDs',
    'Boss': 'Bosses',
    '推荐路线': 'Recommended',
    '只到本层': 'Last Floor',
    '到本层': 'Final',
    '没刷到主包时优先': 'Backup if main missing',
    '看实际奖励': 'Check Rewards',
    '要点': 'Tip',
    '速读': 'Quick Read',
    '核心': 'Core',
    '打法': 'Playstyle',
    '操作': 'Tips',
    '玩法细节': 'Guide Details',
    '推荐 E.G.O': 'Recommended E.G.O',
    '视频攻略 ↗': 'Video Guide ↗',
    '看效果拿': 'Situational',
    '按可见地图选择；专属池不等于问号奖励。': 'Pick by visible map nodes; pack pool ≠ event rewards.',
    '暂无已核实的固定目标': 'No fixed targets on this floor',
    '锈町Rusty · 原版攻略': 'Rusty · Original Guide',
    '▶ 锈町Rusty · 原版攻略': '▶ Rusty · Original Guide',
    '光翼展开怪 · 原版攻略': 'GY · Original Guide',
    '▶ 光翼展开怪 · 原版攻略': '▶ GY · Original Guide',
    '① 阵容': '① Team',
    '② 玩法': '② Guide',
    '③ 开局 / 路线': '③ Start / Route',
    '＋ 新建': '+ New',
    '小指良·单通变阵': 'Pinky Ryōshū (Solo Variant)',
    '组队：按下面的阵容编入': 'Lineup: Deploy the IDs below',
    '↻ 新开局': '↻ New Run',
    '开局设置 ›': 'Run Setup ›',
    '开始攻略 →': 'Start Run →',
    '恢复推荐观测': 'Reset Starting Gifts',
    '其他体系': 'Other Keywords',
    '通用好饰品': 'Universal Gifts',
    '分档来自 B站UP主 锈町Rusty': 'Tier ratings by Rusty (Bilibili)',
    '分档来自 B站UP主 光翼展开怪': 'Tier ratings by GY (Bilibili)',
    '清单来自 B站UP主 锈町Rusty': 'List by Rusty (Bilibili)',
    '清单来自 B站UP主 光翼展开怪': 'List by GY (Bilibili)',
    '单通 / 伪单通': 'Solo / Pseudo-Solo',
    '队伍专属': 'Team Theme',
    '默认蓝': 'Default Blue',
    '最近用过': 'Recently used',
    '更多配色': 'More skins',
    '楔子': 'Wedge',
    '楔单': 'Wedge Solo',
    '泪锋': 'Tear-Edge',
    '蛛巢': 'Spider House',
    '红神': 'Crimson God',
    '黑派': 'Le Noir',
    '经理': 'Manager',
    '染坊': 'Dyehouse',
    '花札': 'Hanafuda',
    '五位黑派都是充能震颤，两人能行动两次。': 'All 5 Le Noir IDs have Charge & Tremor; 2 act twice.',
    'Y＋E 伤害': 'Y+E Dmg',
    'P＋L 攻击等级': 'P+L Off. Lv',
    '3号线': 'Line 3',
    '5号线': 'Line 5',
    '终点站': 'Terminus',
    '食指': 'The Index',
    '1号位': '#1',
    '2号位': '#2',
    '前场': 'Active',
    '后台': 'Support',
    '前台': 'Active',
    '替补': 'Backup',
    '替补卡包': 'Backup Packs',
    '选后台 ›': 'Pick Support ›',
    '选后台': 'Support',
    '＋选后台': '+ Support',
    '＋ · 选后台': '+ Support',
    '换人': 'Swap IDs',
    '烧震体系队': 'Burn/Tremor Team',
    '拿翼形蜡烛开双体系，触发奉纳的雪茄。': 'Grab Wing-shaped Waxen Candle for dual keywords & trigger Tributary Cigar.',
    '环指父辈主C': 'Ring Nursefather Carry',
    '选环指父辈进绞丝结线／刀与作品（商店早买归途）；9–10F 进 W列车合过充＋永动电机。': 'Pick Ring Nursefather; route Twining Threads / Blade & Artwork (buy Homeward early); F9–10 WARP Express for Charge T4s.',
    '超级中指队': 'Super Middle Team',
    '5人双槽': '5-Man Double Slot',
    '敌人混乱或全用非攻击技能时，我方无法反击。能拼赢就用攻击技能。': 'Cannot Counter when enemies are Staggered or use Defense — use attack skills if winning clashes.',
    '待找充能套件': 'Charge Core Setup',
    '9–10F 必进 W列车（先C型套组）与时杀（双表）；全队多打击能额外触发中指规矩。': 'F9–10 must route WARP Express (Type C first) & Timekilling Time (2 Watches); Blunt-heavy team procs Rules of the Middle.',
    '楔子奥三技能只有 1 枚硬币，高层勿全程开自动；拿黑色三角帽后去血腥味。': 'Wedge Outis S3 is 1-coin (avoid full auto on high floors); take Bloodtinged Odor after Black Tricorne.',
    '固定 5 人＋还差 2 人，点“换人”选': '5 core + 2 flex — tap "Swap IDs" to pick',
    '置顶提醒：呼吸开局先处理初始烟斗': 'Pinned Tip: Swap starter Cigarette Holder early',
    '开局缺稳定呼吸时烟斗吃不满；拿到雾化吸入器等开局给呼吸的饰品后再拿回烟斗。': 'Cigarette Holder underperforms without steady Poise; re-pick it after Nebulizer or turn-start Poise Gifts.',
    '伪单': 'P-Solo',
    '小指良伪单通': 'Pinky Pseudo-Solo',
    '已记录蜘蛛巢': 'Spider House tracked',
    '后排「牺牲位」全灭后拿【撕裂而出之蝶】。': 'Sacrifice backline allies to trigger [Butterfly Torn Apart].',
    '配队流派': 'Variant',
    '纯中指': 'Pure Middle',
    '进攻': 'Offense',
    '3楔子+2黎明+2呼吸': '3 Wedge + 2 Dawn + 2 Poise',
    '黑兽君主（三蛇全上 · 推荐）': 'Heishou Lord (Full Si · Rec.)',
    '惜春在 6 号位': 'Xichun in #6',
    '正在下载人格技能资料（第一次要几秒）…': 'Loading ID skill data (a few seconds on first load)…',
    '显示全部（共': 'Show All (',
    '显示全部（': 'Show All (',
    '：16 队的路线和打法，依据这位作者的 B 站视频整理。': ': Routes & playbooks for 16 teams, adapted from their Bilibili video guides.',
    '：3 队的路线和打法，依据这位作者的 B 站视频整理。': ': Routes & playbooks for 3 teams, adapted from their Bilibili video guides.',
    '16 队的路线和打法，依据这位作者的 B 站视频整理。': 'Routes & playbooks for 16 teams, adapted from their Bilibili video guides.',
    '3 队的路线和打法，依据这位作者的 B 站视频整理。': 'Routes & playbooks for 3 teams, adapted from their Bilibili video guides.',
    '厌倦&怠惰 Abel': 'Abel',
    '「不可摧毁的硬币」': '[Unbreakable Coin]',
    '不可摧毁的硬币': 'Unbreakable Coin',
    '🎲 有随机：检定成功获得随机 1 件无体系饰品；失败获得 迅捷指挥（随机的那件不是固定的）': '🎲 RNG: Pass check for 1 random keywordless Gift; Fail for Swift Command.',
    '主线卡包': 'Main Story Packs',
    '开局就群攻': 'T1 AoE',
    '启动后上限高': 'Higher ceiling',
    '本队换技能': 'Skill Swaps',
    '完整说明': 'Full Description',
    '技能 1': 'Skill 1',
    '技能 2': 'Skill 2',
    '技能 3': 'Skill 3',
    '守备': 'Defense',
    '追加守备': 'Bonus Def',
    '追加技能': 'Bonus Skill',
    '战斗被动': 'Combat Passive',
    '后台被动': 'Support Passive',
    '裴廓德号': 'The Pequod',
    '出伤': 'Damage',
    '续航': 'Sustain',
    '加伤': 'Dmg Boost',
    '有就三个都带': 'Bring all 3 if owned',
    '补一点加伤': 'Extra dmg boost',
    '没有 E.G.O 也能玩。': 'Playable without E.G.O.',
    '组队可打落花 / 无改变者': 'Team can route Falling Flowers / The Unchanging',
    '桶装烈酒弃牌，花信启动偏慢': 'Cask Spirits discards skills, slowing Mailed Letter',
    '饰花剪刀给1号位每个技能 15% 追伤，毛毯组队很少用守备。偏玩具，优先级不高。': 'Blossom Scissors gives #1 +15% bonus dmg per skill; Blanket rarely triggers in teams. Low priority.',
    '1号位选环指父辈时来：合杰作': 'Pick if #1 is Ring Nursefather: craft Exquisite Artwork',
    '个人建议必去，9–10层再去': 'Strongly recommended — route on F9–10',
    '额外震颤：拿黑色三角帽，配通用震颤（如真理之钟）': 'Extra Tremor: grab Black Tricorne + universal Tremor (e.g. Bell of Truth)',
    '作者说：上场人数够时（比如 6 人上场），1号位每回合能出两个技能。': 'With enough Sinners deployed (e.g. 6), Slot #1 gets 2 skill slots every turn.',
    '：作者说：上场人数够时（比如 6 人上场），1号位每回合能出两个技能。': ': With enough Sinners deployed (e.g. 6), Slot #1 gets 2 skill slots every turn.',
    '推荐阵容 · 呼破体系队 · 6人 · 黑兽君主（三蛇全上 · 推荐） · 6 人 · 惜春在 6 号位': 'Lineup · Hongyuan Poise/Rupture · 6 Sinners · Heishou Lord (Full Si · Rec.) · Xichun #6',
    '发生战斗': 'Triggers battle',
    '拿了山茶花枝就建议必去：下方可选必有破碎的眼镜': 'Must-pick with Spicebush Branch: Broken Glasses guaranteed in clear rewards',
    '七协新饰品：Seven协会徽章': 'New Seven Assoc. Gift: Seven Association Badge',
    '七协新饰品：Seven协会徽章，和漫溢的暴食二选一': 'New Seven Assoc. Gift: Seven Association Badge (pick this or Excessive Gluttony)',
    '令理智值最高的1名友方单位通过技能获得的呼吸法层数额外+1层。': '1 ally with the highest SP gains +1 more Poise Count from Skills.',
    '来源：wiki 卡包页面，事件和选项文字是游戏里的中文（零协会汉化）…▸': 'Source: Limbus Wiki & official game event text ▸',
    '来源：wiki 卡包页面，事件和选项文字是游戏里的中文（零协会汉化）…': 'Source: Limbus Wiki & official game event text',
    '中指超级大队': 'Super Middle Team',
    '十指三红': 'Crimson Ring',
    '小指良伪单通 · 已记录蜘蛛巢 · 后排「牺牲位」全灭后拿【撕裂而出之蝶】。': 'Pinky Pseudo-Solo · Spider House tracked · Sacrifice backline for [Butterfly Torn Apart].',
    '蜘蛛巢人格充足': 'Enough Spider House IDs',
    '牺牲队友': 'Sacrifice Allies',
    '马箱＋兔浮': 'Wu Yi Sang + Mao Faust',
    '尤娜浮＋2个呼吸': 'Yuna Faust + 2 Poise',
    '未狂暴前首回合怕被打混乱；饥饿满 100 后用转换出的三技能变身，勿用 EGO 或闪避替掉它。': 'Avoid T1 Stagger before Berserk; transform with converted S3 at 100 Hunger (do not replace with E.G.O/Evade).',
    '最左行动槽尽量留 3 技能保光斩；第 1 层优先合霜冻足迹。': 'Keep S3 on leftmost slot for Gwang; craft Hoarfrost Footprint on F1.',
    '八音盒已记录': 'Music Box tracked',
    '不去 W列车与保存的信念；无自解混乱建议观测八音盒；幼·兄登场提供打击吸血续航。': 'Skip WARP Express & Creed of Preservation; take Music Box for Stagger safety; ENTER: The B.B. gives Blunt lifesteal.',
    '必定观测八音盒；凑 10 名呼破防断气。': 'Must start with Music Box; bring 10 Poise/Rupture IDs to keep Poise count.',
    '八音盒＋折射玻璃管合「狂风呼啸的山丘」；11 层前多留 2 技能清群杂。': 'Fuse Music Box + Refraction Glass Pod for Wuthering Heights; keep S2 for mob waves before F11.',
    '自带胜机解混乱，免观测八音盒；白瓷砚滴闪避援护极强；单通不合四级怀表。': 'Self-cleanses Stagger (skip Music Box); Baekja Water Dropper boosts Evade; skip T4 Pocket Watch in Solo.',
    '红线提醒：拿到「信念」后务必卖掉「朱红蛾群」；全程保持常态正位。': 'Warning: Sell Eclipse of Scarlet Moths after getting Faith; stay Upright all run.',
    '12 名呼吸／破裂吃满水中月，凑不齐也能玩。': '12 Poise/Rupture maxes Moon in the Water (still playable with fewer).',
    '第1回合别打出三技能：用闪避或普通技能把它弃掉（扔掉不用），攒酒更快。': 'Do NOT use S3 on T1: discard it via Evade/basic skill to stack faster.',
    '置顶提醒：呼吸开局先处理初始烟斗（观测 / 一层找）。': 'Pinned Tip: Swap out starter Cigarette Holder early (Starting Gift or F1).',
    '6号位惜春 ✓': '#6 Xichun ✓',
    '强化到++后1号位才生效': 'Upgrade to ++ for #1 slot',
    '10F强化到++后1号位才生效': 'F10: Upgrade to ++ for #1',
    '楔子唐·辛006': 'Wedge Don/Sinclair 0-0-6',
    '下方有枷锁才去': 'Only if Bridle in rewards',
    '下方没有枷锁就走这个': 'Pick if no Bridle below',
    '⚠本层是最后机会。徽章要强化到 ++，1 号位才能用。': '⚠ Last chance! Upgrade Badge to ++ so #1 can trigger it.',
    '只选绿色最稳；成就要全程 50 分。': 'Green options are safest; 50 pts total needed for Achievement.',
    '光翼展开怪：11–15 层制约全选。成就要全程 50 分。': 'GY: Take all F11–15 Adversities (50 pts total for Achievement).',
    '战斗：按当前敌方技能与生命判断，避免无谓隐蔽战。': 'Combat: Check enemy skills & HP; avoid unnecessary risky fights.',
    '文字：零协会汉化；数值：limbuscompany.wiki.gg': 'Text: Official EN (LLC) · Stats: limbuscompany.wiki.gg',
    '中文技能来自都市零协会汉化组，已调整关键词标记与排版。简短说明由 AI 整理，以完整说明为准。': 'Official English skill data from game localization & limbuscompany.wiki.gg.',
    'Wiki 数值与图标来源 · 简中来源 · CC BY-NC-SA 4.0': 'Stats & Icons: limbuscompany.wiki.gg · CC BY-NC-SA 4.0',
    '没有明显弱点': 'No major weaknesses',
    '闪避': 'Evade',
    '反击': 'Counter',
    '防御': 'Guard',
    '卡包主题（注意人数要求）': 'Theme Pack Fusions (check unit counts)',
    '专属皮肤': 'Team Skin',
    '外观与专属皮肤': 'Appearance & Team Skins',
    '随时可一键退回经典素色版': 'Toggle back to classic theme anytime',
    '柔和动效': 'Soft Motion',
    '跟随系统': 'System',
    '简洁版': 'Classic',
    '开': 'On',
    '柔和动效跟随系统': 'Soft Motion · System',
    '精简说明': 'Compact Notes',
    '后备人格': 'Support IDs',
    '作者的后备': "Author's Supports",
    '名单按技能算出，不是作者点名。': 'Auto-matched by skill keywords (not hand-picked by author).',
    '来源：锈町Rusty 的视频和配队码。': 'Source: Rusty (Bilibili) video & team code.',
    '来源：光翼展开怪 的视频和配队码。': 'Source: GY (Bilibili) video & team code.',
    '；点头像编入': '; tap portrait to add',
    '新视频': 'New Video',
    '切磋琢春 复刻': 'Spring Cultivation BokGak',
    '时杀复刻': 'Timekilling Time BokGak',
    '20区复刻': 'Miracle in District 20 BokGak',
    '1号线': 'Line 1',
    '2号线': 'Line 2',
    '3号线': 'Line 3',
    '4号线': 'Line 4',
    '5号线': 'Line 5',
    '本国剑谱': 'The Book of the Homeland Swordplay',
    '品德 - 智': 'Virtue - Zhi',
    '品德 - 勇': 'Virtue - Yong',
    '品德 - 仁': 'Virtue - Ren',
    '自动': 'Auto',
    '合霜冻足迹': 'Craft Hoarfrost',
    '看情况': 'Situational',
    '尽量避开': 'Avoid',
    '建议选': 'Recommended',
    '▶ 锈町Rusty 新视频': '▶ Rusty New Video',
    '▶ RustyRusty New Video': '▶ Rusty New Video',
    '锈町': 'Rusty',
    '锈町Rusty：16 队的路线和打法，依据这位作者的 B 站视频整理。': 'Rusty (Bilibili): Routes & playbooks for 16 teams, adapted from their video guides.',
    '光翼展开怪：3 队的路线和打法，依据这位作者的 B 站视频整理。': 'GY (Bilibili): Routes & playbooks for 3 teams, adapted from their video guides.',
    '厌倦&怠惰 Abel(Bilibili: Buqimingde): built the early mobile floating overlay prototype that inspired the Android version—thank you!': 'Abel (Bilibili: Buqimingde): built the early mobile floating overlay prototype that inspired the Android version — thank you!',
    '优先': 'Priority',
    '目标': 'Target',
    '随缘': 'Optional',
    '已获得': 'Obtained',
    '合成材料': 'Material',
    '优先拿': 'Top Pick',
    '推荐': 'Good',
    '实用': 'Useful',
    '普通': 'Normal',
    '先拿': 'Priority Picks',
    '后拿': 'Secondary Picks',
    '其他': 'Other',
    '外观': 'Look',
    '窗口': 'Window',
    '设置 / 开局': 'Settings',
    '署名 / 来源 / 反馈': 'Credits / Source',
    '攻略来源与署名': 'Sources & Credits',
    '非实时读取游戏 · ': 'Manual Companion · ',
    '换包 / 全路线 ›': 'Change Pack / Full Route ›',
    '查看全路线': 'Full Route',
    '换人': 'Swap IDs',
    '换阵容': 'Lineup',
    '点头像看图鉴': 'Tap portrait for ID details',
    '登记已有人格': 'My Owned IDs',
    '我的攻略': 'My Guides',
    '+ 新建': '+ New',
    '或导入分享码': 'or Import Code',
    '新建': 'New',
    '锈町Rusty': 'Rusty (Bilibili)',
    '光翼展开怪': 'GY (Bilibili)',
    '组队': 'Team',
    '单通': 'Solo',
    '伪单通': 'Pseudo-Solo',
    '全队': 'All',
    '通用': 'Universal',
    '无体系': 'Keywordless',
    '本队推荐': 'Team Picks',
    '本层卡包专属': 'Pack-Exclusive (This Floor)',
    '换技能': 'Skill Swaps (S1-S2-S3)',
    '开始攻略': 'Start Run',
    '新开一局': 'New Run',
    '恢复默认': 'Reset Default',
    '恢复推荐': 'Reset Plan',
    '清空': 'Clear',
    '取消': 'Cancel',
    '确认': 'Confirm',
    '保存': 'Save',
    '删除': 'Delete',
    '编辑': 'Edit',
    '分享': 'Share',
    '导入': 'Import',
    '导出': 'Export',
    '🔗 复制链接': '🔗 Copy Link',
    '✓ 已复制': '✓ Copied',
    '💾 备份 / 恢复存档': '💾 Backup / Restore',
    '换手机或清缓存前留底（已有人格、我的攻略、本局与设置）': 'Save owned IDs, custom guides, run state & prefs locally',
    '复制备份码': 'Copy Backup Code',
    '下载 .json 文件': 'Download .json',
    '从备份恢复存档 ›': 'Restore from Backup ›',
    '选择 .json 备份文件': 'Choose .json File',
    '检查备份内容': 'Verify Backup',
    '确认恢复并刷新': 'Confirm & Reload',
    '快速查阅': 'Quick Browse',
    '效果与来源': 'Effects & Sources',
    '材料与配方': 'Materials & Recipes',
    '楼层与事件': 'Floors & Events',
    '风险与弱点': 'Risks & Weaknesses',
    '选项与奖励': 'Choices & Rewards',
    '技能与被动': 'Skills & Passives',
    '最近搜过': 'Recent',
    '本包事件': 'Pack Events',
    '本包详情': 'Pack Info',
    '已收录饰品': 'Pack E.G.O Gifts',
    '问号事件': 'Abnormality Events',
    '点一下看抗性、被动和技能': 'Tap Boss for resistances & skills',
    '资料还没有收录': 'Not recorded yet',
    '资料库暂无该包的饰品记录': 'No exclusive gifts recorded for this pack',
    '无专属问号事件，走通用事件池（🔍“事件”页签可查）': 'No pack-exclusive events (uses general pool)',
    '该卡包的事件资料还没有收录': 'Event data not recorded yet',
    '体系': 'Keyword',
    '等级': 'Tier',
    '风险': 'Risk',
    '楼层': 'Floor',
    '人类 / 其他': 'Human / Other',
    '清除筛选': 'Clear',
    '字号': 'Font Size',
    '小': 'S',
    '中': 'M',
    '大': 'L',
    '反馈 QQ 群': 'Feedback QQ Group',
    '作者 QQ': 'Dev QQ',
    '始终置顶': 'Always on Top',
    '贴边自动收起': 'Auto-Dock Edge',
    '食指外框': 'Index Frame', '窗口边框': 'Window Border', '淡': 'Faint', '明显': 'Clear',
    '关': 'Off',
    '静态': 'Still',
    '轻量': 'Light',
    '完整': 'Full',
    '小指良 · 重制版 Vol.3 制作中': 'Pinky Ryōshū · Vol.3 Guide WIP',
    '当前使用旧版攻略': 'Using previous guide for now',
    '小指良旧版攻略可用': 'Previous Pinky guide available',
    '▶ 锈町Rusty 新视频': '▶ Rusty New Video',
    '▶ 锈町 新视频': '▶ New Video',
    '▶ 锈町新视频': '▶ New Video',
    '优先能取得缺失目标的节点': 'Prioritize nodes with missing targets',
    '问号优先': 'Prioritize Event (?) Nodes',
    '事件选项': 'Event Choices',
    '高难制约': 'Mounting Adversities',
    '敌方强化': 'Enemy Buffs',
    '全部队伍': 'All Teams',
    '可组队伍': 'Ready Teams',
    '仅看可组': 'Ready Only',
    '按楼层': 'By Floor',
    '整张列表': 'Full List',
    '还缺': 'Missing',
    '卡包限定': 'Pack Exclusive',
    '固定合成': 'Fixed Fusion',
    '开局观测': 'Starting Gifts',
    '星光加护': 'Starlight Grace',
    '全满': 'Max',
    '部分': 'Partial',
    // ---- 45 条卡包短评（严格使用官方英文饰品名）----
    '血红鬃毛：没挨打就加速减伤，需有暴怒或色欲技能。': 'Blood-red Mane: Haste & dmg reduction if unhit (needs Wrath/Lust).',
    '探戈鸡酱料：速度越快拼点越高，离开前要拿到。': 'Tango Marinade: Higher Speed = higher Clash Power. Must grab before leaving.',
    '黑焰烟斗：1 号位每回合得 2 层强壮，稳定加伤。': 'Darkflame Smoking Pipe: #1 deployed gains 2 Attack Power Up every turn.',
    '灰色星座的加护：1 号位全程防护，难得的保命件。': "Ashen Constellation's Blessing: Permanent Protection on #1 — top survival gift.",
    '枷锁：全队体力上限最多 +20%，高层更耐打。': 'Bridle: Team Max HP up to +20% for high-floor survival.',
    '红领带：烧伤三技能拼点 +2、伤害 +30%。': 'Red Necktie: Burn Skill 3 gains Clash Power +2 and +30% damage.',
    '一次补齐多件体系饰品，目标栏里的都拿。': 'Stock up on multiple keyword gifts here — grab all listed targets.',
    '影织斗笠：速度越快减伤越多，最多 30%。': 'Shadow Bamboo Hat: Up to 30% dmg reduction scaling with Speed.',
    '黑色三角帽：拼点上震颤，暴击引爆，多一份伤害。': 'Black Tricorne: Inflicts Tremor on clash & bursts on Crit for extra damage.',
    '白瓷砚滴：1 号位速度越快伤害越高，最多 +30%。': 'Baekja Water Dropper: Up to +30% dmg on #1 based on Speed.',
    '量产型K公司安瓿：1 号位被打倒时回满体力。': 'Mid-range K Corp. Ampule: Revives #1 to full HP on lethal hit.',
    '未孵化的火种：致命伤不死并回复 20%，每场一次。': 'Unhatched Embers: Survive lethal hit & heal 20% HP (once per battle).',
    '燃烧的命运：烧伤上限 +30，拼点赢就触发烧伤。': 'Burning Fate: Burn cap +30; triggers Burn on Clash Win.',
    '为了指挥官：暴怒共鸣满 4 时，1 号位硬币威力 +2。': 'For the Capo: At 4+ Wrath Res., #1 gains Coin Power +2.',
    '拍手啪啪！：拼点赢叠特殊震颤，配黑色三角帽加伤。': 'Clappity Clap!: Stacks unique Tremor on Clash Win; pairs with Black Tricorne.',
    '虚假的光相越打越痛，蛇蜕给全队加防，各队通用。': 'False Halo scales damage; Snake Slough boosts team defense — universally strong.',
    '快乐的毛绒玩偶：攻击叠呼吸法，从下方可选拿。': 'Jolly Plushie: Builds Poise on attack (grab from floor clear rewards).',
    '搜查官徽章：被打倒时回复 80% 体力，每场一次。': 'Emergency Investigator Badge: Heals 80% HP on lethal hit (once per battle).',
    '可米的小小礼物：残血回复 30%，没用掉会叠饥饿。': "Kkomi's Mini-Gift: Heals 30% at low HP.",
    '头目好打，没有必拿饰品，用来稳妥收尾。': 'Easy Boss with no mandatory gifts — safe pack for finishing high floors.',
    '亡命之徒：凑齐 8 名弹药人格才有大幅增伤。': 'Desperado: Needs 8 Ammo IDs for full damage bonus.',
    '时间的枷锁：打击人格每回合提升攻击等级。': 'Temporal Bridle: Blunt IDs gain Offense Level every turn.',
    '被盗的收尾人杂志：每回合打击威力 +1。': 'Stolen Fixer Magazine: Blunt Skill Power +1 every turn.',
    '自由通行券：命中流血或破裂敌人叠呼吸法，防断气。': 'Free Pass: Gains Poise vs. Bleed/Rupture targets to maintain count.',
    '中指规矩：打击硬币威力 +1，中指人格 +2。': 'Rules of the Middle: Blunt Coin Power +1 (+2 for Middle IDs).',
    '孝心、错位的晶体管：流血和充能伤害各最多 +20%。': 'Filial Love & Misaligned Transistor: Up to +20% Bleed & +20% Charge dmg.',
    '两件杰作都合：2 名环指上场时，每件让环指伤害 +20%。': 'Craft both Masterpieces: With 2 Ring IDs deployed, +20% Ring dmg each.',
    '合成杰作：给环指人格专属强化。归途在商店看到就早点买。': 'Craft Masterpiece for Ring buffs. Buy Homeward early if seen in Shop.',
    '生物发电电池：充能人格拼点加攻击等级，满 10 层还加速。': 'Biogenerative Battery: Charge IDs gain Offense Level in clashes (+Haste at 10 Count).',
    '家人的怨恨：流血技能回复伤害的 30%，保续航。': "The Family's Resentment: Bleed skills heal 30% of damage dealt for sustain.",
    '再来一杯！：耗充能或震颤时增伤 20%，返还一半。': 'Another Round!: +20% dmg when spending Charge/Tremor & refunds half.',
    '鬼附鞋：合成霜冻足迹，开战就给全体敌人上沉沦。': 'Haunted Shoes: Material for Hoarfrost Footprint (battle-start AoE Sinking).',
    '乌云：凑 10 名沉沦，威力、伤害、硬币全加。': 'Raincloud: With 10 Sinking IDs, boosts Power, Damage & Coin Power.',
    '电击斧：凑 6 名充能或破裂，触发破裂就回充能。': 'Lightning Axe: With 6 Charge/Rupture IDs, restores Charge on Rupture trigger.',
    '折射玻璃管：合成狂风呼啸的山丘，狼夫专属加伤。': 'Refraction Glass Pod: Material for Wuthering Heights (Wild Hunt dmg boost).',
    '冰封的哀嚎：挨打或拼点赢就给敌人上沉沦。': 'Frozen Cries: Inflicts Sinking on Clash Win or when hit.',
    '选下方可选带经济饰品的包，后面商店买得更多。': 'Pick a pack showing economy gifts in clear rewards to snowball Cost.',
    '在这里补齐缺的破裂和呼吸饰品。': 'Fill in missing Rupture & Poise gifts here.',
    '逆鳞：1 号位首次被打倒时不死，并得 50% 护盾。': 'Reverse Scale: #1 survives first lethal hit and gains 50% Shield.',
    '异想体之卵：1 号位对标记敌人伤害 +10%。': 'Abnormality Egg: #1 deals +10% damage to marked enemies.',
    '镜中花、水中月：凑满 12 名呼吸或破裂才吃满。': 'Flower in the Mirror & Moon in the Water: Full bonus requires 12 Poise/Rupture IDs.',
    '不完善的预知眼：拼点叠震颤和烧伤。包名暂译。': 'Imperfect Eye of Precognition: Inflicts Tremor & Burn on clash.',
    '遗落的神谕：沉沦和呼吸越高，拼点越高，最多 +5。包名暂译。': 'The Abandoned Oracle: Higher Sinking/Poise grants up to +5 Clash Power.',
    '复仇账簿：附录：每名中指让全队开场多 50 护盾。包名暂译。': 'The Book of Vengeance: Annex: +50 battle-start Shield per Middle ID.',
    '化为作品的大师指环：目标负面状态越多，环指越强。包名暂译。': "A Maestro's Ring-Turned-Artwork: Scales Ring damage with target negative status count.",
    // ---- 5 支热门队精译玩法（严格官方饰品名）----
    '核心：3拇指＋3黎明。三名黎明事务所人格拿到翼形蜡烛后，黎明辛也算烧伤震颤双体系；三名拇指人格触发奉纳的雪茄。': 'Core: 3 Thumb + 3 Dawn Office. With Wing-shaped Waxen Candle, Dawn Sinclair counts as both Burn & Tremor; 3 Thumb IDs activate Tributary Cigar.',
    '烧伤、震颤的体系饰品都要前场各5人以上才激活。': 'Both Burn and Tremor keyword gifts require 5+ deployed Sinners each.',
    '整队没有强回复：遇到终末日历这种一直磨血的怪要速战速决。': 'Low sustain team: burst down chip-damage bosses like Doomsday Calendar fast.',
    '3+3 只吃得到亡命之徒的5人档，不必去琥珀色的黄昏；4+2（拇指辛）能凑8名弹药人格，但吃不到翼形蜡烛。两种都能玩。': '3+3 only hits Desperado’s 5-unit tier (skip Amber Dusk); 4+2 hits 8 Ammo IDs but drops Wing-shaped Waxen Candle. Both work.',
    '路线核心：第2层地狱鸡拿火热多汁琵琶腿和探戈鸡酱料（没鸡酱料可考虑重开）；5–10层必去2号线、教材、LCB定期体检复刻，时间杀人时间复刻放最后；翼形蜡烛在解放的暴怒或盛火时节，也可以开局观测省一个包位。': "Route core: F2 Hell's Chicken for Hot 'n Juicy Drumstick + Tango Marinade; F5–10 prioritize Line 2, Textbook, LCB Check-up BokGak, and save TKT BokGak for F10; grab Wing-shaped Waxen Candle or take as Starting Gift.",
    '开局观测赤红纠缠的蜘蛛巢：队友阵亡后过关不会复活；只剩小指良时获得【撕裂而出之蝶】（加伤、混乱和护盾相关加成）。作者建议把后排蜘蛛巢人格全部牺牲。': 'Start with Spiderweb Entangled in Red: fallen allies stay dead, granting solo Pinky Ryōshū massive dmg, stagger & shield buffs. Sacrifice backline House of Spiders allies early.',
    '小指良常驻高减伤、闪避守备、能移除混乱条和自锁血，下限高、上限高，很稳。': 'Pinky Ryōshū has high damage reduction, Evade, stagger removal & HP lock — extremely consistent.',
    '地慧星刀：每个在场的蜘蛛巢队友在第一场战斗给5层，但每回合最多拿25层，所以第一回合放不出大招；第二回合靠三技能叠层，回合结束一定能到50层。': 'T1 caps at 25 stacks (5 per House of Spiders ally), so S3-2 cannot fire T1; use Skill 3 on T2 to reliably hit 50 stacks by Turn End.',
    '50层：回合结束追击“空间斩·原”（算三技能，攻击容量5，能吃大衣回血），并移除她唯一的混乱线；下一回合出现强化大招“空间斩·残”。': 'At 50 stacks: Turn-End AoE follow-up (Attack Weight 5, procs Grey Coat heal) removes her only Stagger Threshold, unlocking enhanced nuke next turn.',
    '路线：第2层地狱鸡必拿鸡腿肉和探戈鸡酱料；憎恶与绝望拿灰色星座的加护（盾牌）；深夜清扫复刻拿影织斗笠；黎明后贯穿而来之楔碰空洞的自尊（变成骑士的自尊）；11–13层前处理紫色编码、身负重担者们。': "Route: F2 Hell's Chicken (Hot 'n Juicy Drumstick + Tango Marinade); Hatred and Despair (Ashen Constellation's Blessing); Nocturnal Sweeping BokGak (Shadow Bamboo Hat); Wedge after Dawn (Hollow Pride → Pride of the Knight); clear Violet Code & Burdened before F11–13.",
    '1号位二选一：环指父辈或红神辛。': '#1 Slot choice: Ring Nursefather or Crimson Sinclair.',
    '缺人时充能补裁缝罗。': 'If missing a unit, fill Charge with Alteration Rodion.',
    '5–10层个人建议必去：2号线、切磋琢春复刻、深夜清扫复刻、LCB定期体检复刻；有12名呼破再加不思观望。切磋和深夜清扫东西多，可以晚点去。': 'F5–10 must-picks: Line 2, Spring Cultivation BokGak, Nocturnal Sweeping BokGak, LCB Check-up BokGak (+ Surrendered Witnessing if 12 Poise/Rupture).',
    '6人常规分两条路：选五默＋黛玉＝全队只有蛇罗1只黑兽，君主宝每次连携必拉蛇罗爽射；选蛇默＋蛇虫＝黑兽加成更多、无黛玉抢君主宝红币。蛇默与五默同罪人互斥。': 'Two 6-unit variants: Cinq Meursault + Daiyu guarantees Lord Hong Lu always calls Si Rodion; Si Meursault + Si Gregor gives stronger Heishou buffs with no Coin-steal.',
    '惜春新专属饰品（红扇）会在回合开始高频触发强化一技能，紧接着黛玉马上追击，极易抢掉君主宝红币；5人全呼破则惜春吃不到6号位专属，但照样能玩。': 'Crimson Fan triggers frequent enhanced S1s on Xichun (causing Daiyu to follow up and steal Hong Lu’s coins); 5-unit pure Poise/Rupture also works smoothly.',
    '送达的信优先给前三位（蛇罗、君主宝、醉辛）吃；注意呼吸合成饰品桶装烈酒有弃牌效果，会降低小技能使用频率并拖慢花信启动。': 'Give Mailed Letter to top 3 slots first. Note: Cask Spirits discards skills and can slow Mailed Letter activation.',
    '呼吸开局先把初始烟斗处理掉，等拿到雾化吸入器这类开局给呼吸的饰品后再拿烟斗；计划去不思观望建议编满12名呼破人格。': 'Swap out starter Cigarette Holder early until you get Nebulizer/turn-start Poise gifts; bring 12 Poise/Rupture IDs if routing Surrendered Witnessing.',
    '五位黑派凑齐就能组。5人队有两人能行动两次；6人队再加改衣罗，人多更稳。': 'Core is all 5 Le Noir IDs (2 units act twice in 5-man; add Alteration Rodion for a safer 6-man).',
    '只有4位充能震颤人格：再补1个充能、1个震颤，凑满各5人。': 'If you only have 4 Charge/Tremor IDs, flex 1 Charge + 1 Tremor to hit 5 each.',
    '黑唐的三技能不能转强化三，反击才能转。': 'Le Noir Don’s normal Skill 3 does NOT convert to Enhanced S3 — use Counter to trigger it.',
    'W列车、时杀复刻先攒好常驻饰品再进；切磋琢春先备好经费。': 'Save WARP Express & TKT BokGak until core keyword gifts are online; save Cost before Spring Cultivation.',
    '11–15层制约全选。': 'F11–15: Take all Mounting Adversities.'
  };

  // 构建 英文事件选项索引（来自 md-events-en.js 与 md-events.js）
  const evOptMap = new Map();
  if (Array.isArray(window.MD_EVENTS) && Array.isArray(window.MD_EVENTS_EN)) {
    for (let i = 0; i < window.MD_EVENTS.length; i++) {
      const zhOpts = window.MD_EVENTS[i]?.o || [];
      const enOpts = window.MD_EVENTS_EN[i] || [];
      for (let j = 0; j < zhOpts.length && j < enOpts.length; j++) {
        const z = String(zhOpts[j]?.t || '').trim();
        const e = String(enOpts[j] || '').trim();
        if (z && e && !evOptMap.has(z)) evOptMap.set(z, e);
      }
    }
  }

  // 构建 19 队名称/卡片/标签精确映射
  const teamExact = {};
  for (const t of Object.values(D.teams || {})) {
    // 补充常见中文队伍简称与全称
  }
  Object.assign(EXACT, {
    '拇指×黎明·烧震': 'Burn/Tremor (Thumb+Dawn)',
    '楔子×黎明·呼震': 'Poise/Tremor (Wedge+Dawn)',
    '小指良·伪单通': 'Pinky Ryōshū Solo',
    '烧震': 'Burn/Tremor',
    '呼震': 'Poise/Tremor',
    '小指良': 'Pinky Ryōshū',
    '红神辛': 'Crimson Sin.',
    '红神辛单通': 'Crimson Sinclair Solo',
    '花札玛': 'Hanafuda Ish.',
    '花札玛单通': 'Hanafuda Ishmael Solo',
    '经理宝': 'Le Noir Hong',
    '经理宝单通': 'Le Noir Hong Lu Solo',
    '黑派箱': 'Le Noir Yi',
    '黑派箱单通': 'Le Noir Yi Sang Solo',
    '狼夫': 'Wild Hunt',
    '狼夫单通': 'Wild Hunt Solo',
    '楔子奥': 'Wedge Outis',
    '楔子奥单通': 'Wedge Outis Solo',
    '红神血充': 'Crimson Ring',
    '红神血充环指': 'Crimson Bleed/Charge',
    '充震黑派': 'Le Noir Chg.',
    '充能震颤黑派': 'Le Noir Charge/Tremor',
    '超级中指': 'Middle Team',
    '超级中指体系队': 'Super Middle Team',
    '绝望罗': 'Despair Rod.',
    '绝望罗单通': 'Despair Rodion Solo',
    '呼破': 'Poise/Rupture',
    '呼破体系队': 'Hongyuan Poise/Rupture',
    '呼吸破裂队': 'Poise/Rupture (GY)',
    '呼吸震颤队': 'Poise/Tremor (GY)',
    '充能震颤队': 'Charge/Tremor (GY)',
    '充震': 'Charge/Tremor',
    '醉辛': 'Drunken Sin.',
    '醉辛单通': 'Drunken Sinclair Solo',
    '黑派玛': 'Le Noir Ish.',
    '黑派玛单通': 'Le Noir Ishmael Solo',
    '锈': 'R',
    '翼': 'G',
    '圣域': 'Sanctum',
    '鸿园': 'Hongyuan',
    '红环': 'Crimson',
    '醉手': 'Drunken'
  });

  // 合并全量精译包 + 官方词典到精确查表（优先级：EXACT > 官方 packs/gifts/adversities/identities/keywords > MD_I18N_EN_PACK）
  const dictExact = Object.create(null);
  let packPrefixKeys = [];
  function rebuildDict() {
    const P = window.MD_I18N_EN_PACK || {};
    const KB = window.MD_I18N_EN_KB || {};
    const setBoth = (k, v) => {
      if (!k || !v) return;
      dictExact[k] = v;
      if (k.includes('**')) dictExact[k.replace(/\*\*/g, '')] = v.replace(/\*\*/g, '');
    };
    for (const [k, v] of Object.entries(P)) setBoth(k, v);
    for (const [k, v] of Object.entries(KB.eventText || {})) setBoth(k, v);
    for (const [k, v] of Object.entries(KB.allGifts || {})) {
      dictExact[k] = v;
      if (/\s/.test(k)) dictExact[k.replace(/\s+/g, '')] = v;
    }
    for (const [k, v] of Object.entries(KB.allPacks || {})) {
      dictExact[k] = v;
      if (/\s/.test(k)) dictExact[k.replace(/\s+/g, '')] = v;
    }
    for (const [k, v] of Object.entries(KB.allEgos || {})) dictExact[k] = v;
    // 把官方支援被动英文名也加入查表（供搜索页“后台被动「...」：”使用）
    if (window.MD_SUPPORT_PASSIVES && KB.support) {
      for (const [id, enPair] of Object.entries(KB.support)) {
        const zhPair = window.MD_SUPPORT_PASSIVES[id];
        if (zhPair && zhPair[0] && enPair && enPair[0] && HAS_ZH.test(zhPair[0])) dictExact[zhPair[0]] = enPair[0];
      }
    }
    for (const [k, v] of Object.entries(D.keywords || {})) dictExact[k] = v;
    for (const [k, v] of Object.entries(D.identities || {})) dictExact[k] = v;
    for (const [k, v] of Object.entries(D.adversities || {})) dictExact[k] = v.en || v;
    for (const [k, v] of Object.entries(D.gifts || {})) dictExact[k] = v;
    for (const [k, v] of Object.entries(D.packs || {})) dictExact[k] = v;
    for (const [k, v] of Object.entries(EXACT)) dictExact[k] = v;
    // 确保带装饰汉字的 4 件饰品始终使用纯英文名
    dictExact['本国剑谱'] = 'The Book of the Homeland Swordplay';
    dictExact['品德 - 智'] = 'Virtue - Zhi';
    dictExact['品德 - 勇'] = 'Virtue - Yong';
    dictExact['品德 - 仁'] = 'Virtue - Ren';
    packPrefixKeys = Object.keys(dictExact).filter(k => k.length >= 8 && /[\u4e00-\u9fff]/.test(k));
  }
  rebuildDict();

  // 将官方英文百科资料（饰品效果/升级、Boss、事件、被动、技能）直接覆盖到内存数据（仅英文模式生效）
  function applyEnKb() {
    const KB = window.MD_I18N_EN_KB;
    if (!KB) return;
    if (window.MD_KB_GIFTS && KB.gifts) {
      for (const [enName, g] of Object.entries(window.MD_KB_GIFTS)) {
        const r = KB.gifts[enName] || (g && g.cn && KB.gifts[g.cn]);
        if (r && r.e) g.effect = r.e;
      }
    }
    if (window.MD_SEARCH_DATA && window.MD_SEARCH_DATA.gifts && KB.gifts) {
      for (const [cnName, g] of Object.entries(window.MD_SEARCH_DATA.gifts)) {
        const r = KB.gifts[cnName];
        if (r && r.u) g.u = r.u;
      }
    }
    if (Array.isArray(window.MD_EVENTS) && Array.isArray(KB.events)) {
      for (let i = 0; i < window.MD_EVENTS.length && i < KB.events.length; i++) {
        const opts = window.MD_EVENTS[i].o || [], eo = KB.events[i] || [];
        for (let j = 0; j < opts.length && j < eo.length; j++) {
          if (eo[j][0]) opts[j][0] = eo[j][0];
          if (eo[j][1]) opts[j][1] = eo[j][1];
        }
      }
    }
    if (window.MD_PACK_EVENTS && KB.eventText) {
      for (const arr of Object.values(window.MD_PACK_EVENTS)) {
        for (const ev of arr || []) {
          if (ev.title && KB.eventText[ev.title]) ev.title = KB.eventText[ev.title];
          for (const o of ev.opts || []) {
            if (o.zh && KB.eventText[o.zh]) o.zh = KB.eventText[o.zh];
            if (o.what) {
              const w = translateCore(o.what, 0);
              if (w && !HAS_ZH.test(w)) o.what = w;
            }
          }
        }
      }
    }
    if (Array.isArray(window.MD_EVENT_SEARCH) && KB.eventText) {
      for (const ev of window.MD_EVENT_SEARCH) {
        if (ev.t && KB.eventText[ev.t]) ev.t = KB.eventText[ev.t];
        for (const o of ev.o || []) {
          if (o.m && KB.eventText[o.m]) o.m = KB.eventText[o.m];
          if (o.od && KB.eventText[o.od]) o.od = KB.eventText[o.od];
          if (o.d) {
            const w = translateCore(o.d, 0);
            if (w && !HAS_ZH.test(w)) o.d = w;
          }
        }
      }
    }
    if (window.MD_SUPPORT_PASSIVES && KB.support) {
      for (const [k, v] of Object.entries(KB.support)) {
        if (window.MD_SUPPORT_PASSIVES[k]) window.MD_SUPPORT_PASSIVES[k] = v;
      }
    }
    if (window.MD_CG_WIKI && window.MD_CG_WIKI.enemies) {
      for (const e of Object.values(window.MD_CG_WIKI.enemies)) {
        if (e && e.en) e.cn = e.en;
      }
    }
    if (window.MD_BOSS_DETAILS && KB.bosses) {
      for (const [id, b] of Object.entries(window.MD_BOSS_DETAILS)) {
        const r = KB.bosses[id];
        if (!r) continue;
        if (r.en) b.cn = r.en;
        if (Array.isArray(b.parts) && Array.isArray(r.parts)) {
          b.parts.forEach((p, i) => { if (r.parts[i]) p.n = r.parts[i]; });
        }
        if (Array.isArray(r.passives)) b.passives = r.passives;
        if (Array.isArray(b.skills) && Array.isArray(r.skills)) {
          b.skills.forEach((s, i) => {
            const rs = r.skills[i];
            if (!rs) return;
            if (rs.n) s.n = rs.n;
            if (rs.d) s.d = rs.d;
            if (rs.cd) s.cd = rs.cd;
          });
        }
      }
    }
    const patchIdMap = (target) => {
      if (!target || !KB.idSkills) return false;
      let hit = false;
      const normK = s => String(s).replace(/[\s_:.\-]/g, '').toLowerCase();
      const byNorm = new Map(Object.entries(KB.idSkills).map(([k, v]) => [normK(k), v]));
      for (const [k, obj] of Object.entries(target)) {
        const r = KB.idSkills[k] || byNorm.get(normK(k));
        if (!r) continue;
        hit = true;
        if (Array.isArray(obj.skills) && Array.isArray(r.skills)) {
          obj.skills.forEach((s, i) => {
            const rs = r.skills[i];
            if (!rs) return;
            if (rs.slot) s.slot = rs.slot;
            if (rs.name) s.name = rs.name;
            if (rs.desc) s.desc = rs.desc;
            if (rs.effects) s.effects = rs.effects;
          });
        }
        if (Array.isArray(r.passives)) obj.passives = r.passives;
      }
      return hit;
    };
    const p1 = patchIdMap(window.MD_IDENTITY_SKILLS);
    const p2 = patchIdMap(window.MD_IDENTITY_ATLAS);
    if ((p1 || p2) && window.MD_ATLAS_VIEW?.reset) window.MD_ATLAS_VIEW.reset();
  }
  window.addEventListener('md-lazy', (e) => {
    applyEnKb();
    // 若 md-lazy 的先注册监听器用未替换前的旧数据渲染了图鉴，补一次重绘
    if (e.detail === 'atlas' && document.querySelector('#refBody .identity-atlas')) {
      setTimeout(() => { applyEnKb(); schedule(); }, 30);
    }
    schedule();
  }, true);

  // 常见简称（用于“换技能 黑唐105 / 黑宝015 / 黑玛015”等动态行）
  const SHORT_ALIAS = {
    '黑唐': 'Le Noir Don', '黑玛': 'Le Noir Ishmael', '黑箱': 'Le Noir Yi Sang',
    '黑良': 'Le Noir Ryōshū', '黑宝': 'Le Noir Hong Lu', '黑派堂': 'Le Noir Don',
    '黑派良': 'Le Noir Ryōshū', '黑派宝': 'Le Noir Hong Lu', '黑派箱': 'Le Noir Yi Sang',
    '改衣罗': 'Alteration Rodion', '裁缝罗': 'Alteration Rodion', '红神辛': 'Crimson Sinclair',
    '红衣玛': 'Ring Ishmael', '新红夫': 'Ring Heathcliff', '红神夫': 'Ring Heathcliff',
    '环指父': 'Ring Nursefather', '环指女': 'Ring Apprentice', '小指良': 'Pinky Ryōshū',
    '君主宝': 'Lord Hong Lu', '蛇罗': 'Si Rodion', '蛇默': 'Si Meursault',
    '蛇虫': 'Si Gregor', '五默': 'Cinq Meursault', '黛玉': 'Daiyu',
    '惜春玛': 'Xichun Ishmael', '惜春': 'Xichun', '醉辛': 'Drunken Sinclair', '酒辛': 'Drunken Sinclair',
    '马箱': 'Wu Yi Sang', '兔浮': 'Mao Faust', '狼夫': 'Wild Hunt', '楔子奥': 'Wedge Outis',
    '绝望罗': 'Despair Rodion', '花札玛': 'Hanafuda Ishmael',
    '黎明辛': 'Dawn Sinclair', '黎明浮': 'Dawn Faust', '黎明虫': 'Dawn Gregor',
    '拇指罗': 'Thumb Rodion', '拇指夫': 'Thumb Heathcliff', '拇指辛': 'Thumb Sinclair',
    '雷横默': 'Lei Heng Meursault', '中指奥': 'Middle Outis', '中指夫': 'Middle Heathcliff',
    '中指玛': 'Middle Ishmael', '中指辛': 'Middle Sinclair', '中指堂': 'Middle Don',
    '中指默': 'Middle Meursault', '尤娜浮': 'Yuna Faust', '玫瑰默': 'Rosespanner Meursault'
  };

  const HAS_ZH = /[\u4e00-\u9fff]/;

  function translateTerm(s) {
    const t = String(s || '').trim();
    if (!t) return s;
    if (dictExact[t]) return dictExact[t];
    if (SHORT_ALIAS[t]) return SHORT_ALIAS[t];
    if (evOptMap.has(t)) return evOptMap.get(t);
    return t;
  }

  function splitPackList(str) {
    // 保护本身含“、”的官方卡包名，避免被误拆
    const protectedPacks = ['魅惑、彷徨、猜疑', '巢、工坊、技术'];
    let tmp = str;
    protectedPacks.forEach((p, i) => { tmp = tmp.split(p).join(`__PK${i}__`); });
    return tmp.split(/[、,，]/).map(x => {
      let t = x.trim();
      protectedPacks.forEach((p, i) => { t = t.replace(`__PK${i}__`, p); });
      return translateTerm(t);
    });
  }

  function translateCore(s, depth) {
    if (!s || !HAS_ZH.test(s)) return s;
    if (dictExact[s]) return dictExact[s];
    if (SHORT_ALIAS[s]) return SHORT_ALIAS[s];
    if (evOptMap.has(s)) return evOptMap.get(s);

    const qEv = s.match(/^[「“"](.+)[」”"]$/);
    if (qEv) {
      const inner = evOptMap.get(qEv[1]) || dictExact[qEv[1]];
      if (inner) return '"' + inner + '"';
    }
    const caret = s.match(/^(.+?)\s*([▾▼▸▶›↗→←▴▲✓×])$/);
    if (caret && dictExact[caret[1]]) return dictExact[caret[1]] + ' ' + caret[2];
    const leadMark = s.match(/^([▶▸►•✦📍⚠✓↻+＋])\s*(.+)$/);
    if (leadMark) {
      const rest = translateCore(leadMark[2], depth + 1);
      if (!HAS_ZH.test(rest)) return leadMark[1] + ' ' + rest;
    }

    // 省略号截断匹配（如 "一级靠刷新，四级靠合成..."）
    const ellip = s.match(/^(.{6,}?)(\.{3}|…)$/);
    if (ellip) {
      const pref = ellip[1];
      if (dictExact[pref]) return dictExact[pref] + '…';
      const hit = packPrefixKeys.find(k => k.startsWith(pref));
      if (hit) {
        const en = dictExact[hit];
        return en.length > 48 ? en.slice(0, 45).trim() + '…' : en;
      }
    }

    // 动态句型模板
    let m;
    if ((m = s.match(/^第\s*(\d+)\s*层\s*\/\s*15$/))) return `Floor ${m[1]} / 15`;
    if ((m = s.match(/^(\d+\/\d+\/\d+)\s*·\s*第\s*(\d+)\s*赛季$/))) return `${m[1]} · Season ${m[2]}`;
    if ((m = s.match(/^到第?\s*(\d+)\s*层$/))) return `Till F${m[1]}`;
    if ((m = s.match(/^出现楼层：第\s*(\d+)\s*层$/))) return `Floors: F${m[1]}`;
    if ((m = s.match(/^出现楼层：第\s*(\d+)[–-](\d+)\s*层$/))) return `Floors: F${m[1]}–${m[2]}`;
    if ((m = s.match(/^第\s*(\d+)[–-](\d+)\s*层$/))) return `F${m[1]}–${m[2]}`;
    if ((m = s.match(/^第\s*(\d+)\s*层$/))) return `Floor ${m[1]}`;
    if ((m = s.match(/^第\s*(\d+)\s*层\s+(.+)$/))) {
      const pk = translateCore(m[2], depth + 1);
      if (!HAS_ZH.test(pk)) return `F${m[1]} ${pk}`;
    }
    if ((m = s.match(/^([IVX]+)\s*级\s*[（(](\d+)[）)]$/))) return `Tier ${m[1]} (${m[2]})`;
    if ((m = s.match(/^只看还缺\s*(\d+)$/))) return `Missing Only (${m[1]})`;
    if ((m = s.match(/^各\s*(\d+)\s*人(\s*✓)?$/))) return `${m[1]} each${m[2] ? ' ✓' : ''}`;
    if ((m = s.match(/^单通吃不到[（(]第\s*(\d+)\s*顺位专属[）)]$/))) return `N/A in Solo (Slot #${m[1]} only)`;
    if ((m = s.match(/^(.+?)\s*预设\s*(\d+)\s*名\s*·\s*生效需\s*(\d+)\s*名$/))) {
      const kw = translateTerm(m[1]);
      if (!HAS_ZH.test(kw)) return `${kw} Preset ${m[2]} · Needs ${m[3]}`;
    }
    if ((m = s.match(/^预设\s*(\d+)\s*名\s*·\s*当前已选约\s*(\d+)\s*名\s*·\s*生效需\s*(\d+)\s*名$/))) {
      return `Preset ${m[1]} · Selected ~${m[2]} · Needs ${m[3]}`;
    }
    if ((m = s.match(/^预设\s*(\d+)\s*名\s*·\s*生效需\s*(\d+)\s*名$/))) {
      return `Preset ${m[1]} · Needs ${m[2]}`;
    }
    if ((m = s.match(/^已改选「(.+?)」\s*·\s*原计划「(.+?)」已顺延或跳过[（(]后续路线已自动重排[）)]$/))) {
      const p1 = translateTerm(m[1].trim()), p2 = translateTerm(m[2].trim());
      if (!HAS_ZH.test(p1) && !HAS_ZH.test(p2)) return `Switched to "${p1}" · Original "${p2}" shifted/skipped (route auto-updated)`;
    }
    if ((m = s.match(/^已改选「(.+?)」\s*·\s*原第\s*(\d+)\s*层「(.+?)」顺延至第\s*(\d+)\s*层$/))) {
      const p1 = translateTerm(m[1].trim()), p2 = translateTerm(m[3].trim());
      if (!HAS_ZH.test(p1) && !HAS_ZH.test(p2)) return `Switched to "${p1}" · Original F${m[2]} "${p2}" shifted to F${m[4]}`;
    }
    if ((m = s.match(/^拿(.+?)[（(]作者原本放在第\s*(\d+)\s*层[）)]$/))) {
      const g = translateTerm(m[1].trim());
      if (!HAS_ZH.test(g)) return `Get ${g} (originally planned for F${m[2]})`;
    }
    if ((m = s.match(/^(.+?)检定\s*→\s*检定成功可能获得\s+(.+?)[（(]看结果[）)]$/))) {
      const sin = translateTerm(m[1].trim());
      const gs = m[2].split(/\s*\/\s*/).map(x => translateTerm(x.trim())).join(' / ');
      if (!HAS_ZH.test(sin) && !HAS_ZH.test(gs)) return `${sin} Check → Pass may grant ${gs}`;
    }
    if ((m = s.match(/^(.+?)检定\s*→\s*检定成功获得\s+(.+)$/))) {
      const sin = translateTerm(m[1].trim());
      const gs = m[2].split(/\s*\/\s*/).map(x => translateTerm(x.trim())).join(' / ');
      if (!HAS_ZH.test(sin) && !HAS_ZH.test(gs)) return `${sin} Check → Pass: Get ${gs}`;
    }
    if ((m = s.match(/^(.+?)[（(]走过了[）)]$/))) {
      const pk = translateTerm(m[1].trim());
      if (!HAS_ZH.test(pk)) return `${pk} (Cleared)`;
    }
    if ((m = s.match(/^路线里排在第\s*(\d+)\s*层$/))) return `Planned on F${m[1]}`;
    if ((m = s.match(/^展开其余\s*(\d+)\s*个包[（(]前面已打过的\s*(\d+)\s*个不再列出[）)]$/))) {
      return `Show ${m[1]} more packs (${m[2]} cleared hidden)`;
    }
    if ((m = s.match(/^(.+?)\s*·\s*B\s*站视频\s*·\s*尚未核实本包时间$/))) {
      return `${translateTerm(m[1].trim())} · Bilibili Video · Timestamp not indexed`;
    }
    if ((m = s.match(/^「(.+?)」选「(.+?)」检定失败会失去全部体力$/))) {
      return `Event "${translateTerm(m[1])}" → "${translateTerm(m[2])}": Failing check loses all HP`;
    }
    if ((m = s.match(/^本层「(.+?)」没有专属问号事件，问号事件来自通用事件池。输入至少\s*2\s*个字可搜通用事件。$/))) {
      return `"${translateTerm(m[1].trim())}" has no pack-exclusive events (uses general pool). Type 2+ chars to search all.`;
    }
    if ((m = s.match(/^(\d+\s*\/\s*\d+)[（(]含主位[）)]\s*·\s*还差\s*(\d+)\s*人$/))) {
      return `${m[1]} (incl. active) · Need ${m[2]} more`;
    }
    if ((m = s.match(/^呼吸或破裂估计\s*(\d+\/\d+)[（(]含主位[）)]\s*·\s*还差\s*(\d+)\s*人。[\s\S]*$/))) {
      return `Est. Poise/Rupture: ${m[1]} (incl. active) · Need ${m[2]} more (1 per Sinner, E.G.O excluded). Skipped — following route below.`;
    }
    if ((m = s.match(/^生效要求[：:]\s*(.+)$/))) {
      const req = m[1].replace(/^共鸣\s*/, 'Res. ').replace(/^持有\s*/, 'Owned ')
        .replace(/(\d+)\s*个(暴怒|色欲|怠惰|暴食|忧郁|傲慢|嫉妒)/g, (_, n, sn) => `${n} ${translateTerm(sn)}`)
        .replace(/\s*[＋+]\s*/g, ' + ').replace(/、/g, ', ');
      if (!HAS_ZH.test(req)) return `Requirement: ${req}`;
    }
    if ((m = s.match(/^(\d+)\s*星$/))) return `${m[1]}★`;
    if ((m = s.match(/^共\s*(\d+)\s*星光\s*·\s*已点\s*(\d+\/\d+)\s*项$/))) return `${m[1]} Starlight · ${m[2]} picked`;
    if ((m = s.match(/^可能获得\s+(.+?)[（(]看结果[）)]$/))) {
      const gs = m[1].split(/\s*\/\s*/).map(x => translateTerm(x.trim())).join(' / ');
      if (!HAS_ZH.test(gs)) return `May grant ${gs} (by check)`;
    }
    if ((m = s.match(/^获得\s+(.+)$/))) {
      const gs = m[1].split(/\s*\/\s*/).map(x => translateTerm(x.trim())).join(' / ');
      if (!HAS_ZH.test(gs)) return `Get ${gs}`;
    }
    if ((m = s.match(/^卡包限定[：:]\s*(.+)$/))) {
      const pk = translateTerm(m[1].trim());
      if (!HAS_ZH.test(pk)) return `Pack-Exclusive: ${pk}`;
    }
    if ((m = s.match(/^需编入\s*(\d+)\s*名(.+?)[（(]后台也算[）)]$/))) {
      const kw = translateTerm(m[2].trim());
      if (!HAS_ZH.test(kw)) return `Needs ${m[1]} ${kw} (incl. Support)`;
    }
    if ((m = s.match(/^前场\s*(\d+)\s*[＋+]\s*后台\s*(\d+)[：:]?$/))) {
      return `Active ${m[1]} + Support ${m[2]}:`;
    }
    if ((m = s.match(/^(\d+)\s*\/\s*(\d+)\s*人$/))) return `${m[1]}/${m[2]}`;
    if ((m = s.match(/^手选(.+)$/))) {
      const pk = translateCore(m[1].trim(), depth + 1);
      if (!HAS_ZH.test(pk)) return `Pick ${pk}`;
    }
    if ((m = s.match(/^合(.+)$/))) {
      const g = translateCore(m[1].trim(), depth + 1);
      if (!HAS_ZH.test(g)) return `Craft ${g}`;
    }
    if ((m = s.match(/^没刷到「(.+?)」[？?]\s*替补[：:]\s*(.+)$/))) {
      const missed = translateTerm(m[1].trim());
      const rest = m[2].replace(/…$/, '').split(/[、,，/]/).map(x => translateTerm(x.trim())).join(', ');
      if (!HAS_ZH.test(missed) && !HAS_ZH.test(rest)) return `Missed "${missed}"? Backup: ${rest}${m[2].endsWith('…') ? '…' : ''}`;
    }
    if ((m = s.match(/^(.+?)[：:]\s*这层的卡包出$/))) {
      const gs = m[1].split('、').map(x => translateTerm(x.trim())).join(', ');
      if (!HAS_ZH.test(gs)) return `${gs}: From this floor's pack`;
    }
    if ((m = s.match(/^(.+?)[：:]\s*第\s*(\d+)\s*层\s+(.+)$/))) {
      const gs = m[1].split('、').map(x => translateTerm(x.trim())).join(', ');
      const pk = translateTerm(m[3].trim());
      if (!HAS_ZH.test(gs) && !HAS_ZH.test(pk)) return `${gs}: F${m[2]} ${pk}`;
    }
    // 14层制约页
    if ((m = s.match(/^第\s*(\d+)\s*层制约$/))) return `Floor ${m[1]} Adversities`;
    if ((m = s.match(/^第\s*(\d+)\s*层打完、进入本层时选\s*·\s*绿色合计\s*(\d+)\s*分\s*·\s*手动记录\s*(\d+)\s*分[（(]11–15 层可选共\s*(\d+)\s*分[）)]\s*·\s*(\d+)\s*分是成就门槛，勾选不影响游戏$/))) {
      return `Picked entering floor · Green: ${m[2]} pts · Checked: ${m[3]}/${m[4]} pts · ${m[5]} pts for Achievement`;
    }
    if ((m = s.match(/^\+(\d+)\s*分\s*·\s*(.+)$/))) {
      const tag = translateTerm(m[2].trim());
      if (!HAS_ZH.test(tag)) return `+${m[1]} pt · ${tag}`;
    }
    // Boss 详情页
    if ((m = s.match(/^部位\s*(\d+)$/))) return `Parts: ${m[1]}`;
    if ((m = s.match(/^基础\s*(\S+)\s+硬币\s*(\S+)\s*×\s*(\d+)(?:\s+攻击权重\s*(\d+))?$/))) {
      return `Base ${m[1]} · Coin ${m[2]} ×${m[3]}${m[4] ? ` · Atk Wt ${m[4]}` : ''}`;
    }
    if ((m = s.match(/^攻击权重\s*(\d+)$/))) return `Atk Weight ${m[1]}`;
    if (/^[暴色怠忧傲嫉]\s*×/.test(s)) {
      const mapSin = { '暴': 'Wrath', '色': 'Lust', '怠': 'Sloth', '忧': 'Gloom', '傲': 'Pride', '嫉': 'Envy' };
      let idx = 0;
      return s.replace(/([暴色怠忧傲嫉])\s*×\s*([\d.]+)/g, (_, ch, val) => {
        const lbl = ch === '暴' ? (idx++ === 0 ? 'Wrath' : 'Gluttony') : mapSin[ch];
        return `${lbl}×${val}`;
      });
    }
    if (/^(?:弱\s*)?(?:(?:斩击|突刺|打击|暴怒|色欲|怠惰|暴食|忧郁|傲慢|嫉妒)\s*×\s*[\d.]+\s*)+$/.test(s)) {
      const rw = s.replace(/^弱\s*/, 'Weak: ')
        .replace(/斩击/g, 'Slash').replace(/突刺/g, 'Pierce').replace(/打击/g, 'Blunt')
        .replace(/暴怒/g, 'Wrath').replace(/色欲/g, 'Lust').replace(/怠惰/g, 'Sloth')
        .replace(/暴食/g, 'Gluttony').replace(/忧郁/g, 'Gloom').replace(/傲慢/g, 'Pride').replace(/嫉妒/g, 'Envy');
      if (!HAS_ZH.test(rw)) return rw;
    }
    if ((m = s.match(/^Boss[：:]\s*(.+)$/))) {
      const rest = translateCore(m[1].trim(), depth + 1);
      if (!HAS_ZH.test(rest)) return `Boss: ${rest}`;
    }
    if ((m = s.match(/^(.+?)\s*等\s*(\d+)\s*个$/))) {
      const items = m[1].split('、').map(x => translateTerm(x.trim())).join(', ');
      if (!HAS_ZH.test(items)) return `${items} (${m[2]} total)`;
    }
    if ((m = s.match(/^(.+?)：(\d+)\s*队的路线和打法，依据这位作者的 B 站视频整理。$/))) {
      return `${translateTerm(m[1].trim())}: Routes & playbooks for ${m[2]} teams, adapted from their Bilibili video guides.`;
    }
    if ((m = s.match(/^Coin:\s*([\d–-]+)\s*·\s*「不可摧毁的硬币」$/))) return `Coin ${m[1]} · [Unbreakable Coin]`;
    if ((m = s.match(/^(\d+)\s*）$/))) return `${m[1]})`;
    // 顿号分隔词表（如 "充能、震颤" / "去·海·边·激·蟹、去·海·边"）
    if (s.includes('、') && !/[。！？]/.test(s)) {
      const items = s.split('、').map(x => translateTerm(x.trim()));
      if (items.every(x => !HAS_ZH.test(x))) return items.join(', ');
    }
    // 饰品详情页
    if ((m = s.match(/^获取[：:]\s*卡包[：:]\s*(.+)$/))) {
      const pks = m[1].split(/[、,，]/).map(x => translateTerm(x.trim())).join(', ');
      if (!HAS_ZH.test(pks)) return `Source: Pack: ${pks}`;
    }
    if ((m = s.match(/^游戏内关键词[：:]\s*(.+)$/))) {
      const kw = m[1].trim() === '无' ? 'None' : translateTerm(m[1].trim());
      if (!HAS_ZH.test(kw)) return `In-Game Keyword: ${kw}`;
    }
    if ((m = s.match(/^·?\s*(.+?)\s*问号事件「(.+?)」，选项\s*(\d+)[：:]\s*(.+)$/))) {
      const pk = translateTerm(m[1].trim()), ev = translateTerm(m[2].trim()), act = translateTerm(m[4].trim());
      if (!HAS_ZH.test(pk) && !HAS_ZH.test(ev) && !HAS_ZH.test(act)) return `· ${pk} Event "${ev}", Opt ${m[3]}: ${act}`;
    }
    if ((m = s.match(/^·?\s*卡包专属[（(](.+?)[）)][：:]\s*走到这个卡包的楼层时，商店可能刷到；也可能在通关可选奖励里$/))) {
      const pk = translateTerm(m[1].trim());
      if (!HAS_ZH.test(pk)) return `· Pack-Exclusive (${pk}): Appears in this floor's Shop or clear rewards`;
    }
    // 人格图鉴弹窗
    if ((m = s.match(/^人格图鉴\s*·\s*(.+)$/))) return `ID Atlas · ${translateTerm(m[1].trim())}`;
    if ((m = s.match(/^生命\s*(\d+)\s*·\s*速度\s*([\d~-]+)\s*·\s*防御等级\s*(\d+)[（(](\d+)\s*级、四破[）)]$/))) {
      return `HP ${m[1]} · Speed ${m[2]} · Def Lv ${m[3]} (Lv.${m[4]}, UT4)`;
    }
    if ((m = s.match(/^抗性\s*·\s*斩击\s*×([\d.]+)\s*\/\s*突刺\s*×([\d.]+)\s*\/\s*打击\s*×([\d.]+)$/))) {
      return `Res · Slash ×${m[1]} / Pierce ×${m[2]} / Blunt ×${m[3]}`;
    }
    if ((m = s.match(/^本队换技能\s*·\s*([0-6])([0-6])([0-6])$/))) return `Skill Swaps (S1-S2-S3) · ${m[1]}-${m[2]}-${m[3]}`;
    if ((m = s.match(/^本队换技能\s*·\s*(\d+)$/))) return `Skill Swaps (S1-S2-S3) · ${m[1]}`;
    if ((m = s.match(/^(.+?)\s*·\s*(\d+)\s*枚硬币\s*·\s*(.+?)\s*·\s*(.+)$/))) {
      const sn = translateTerm(m[3].trim()), dm = translateTerm(m[4].trim());
      if (!HAS_ZH.test(sn) && !HAS_ZH.test(dm)) return `${m[1]} · ${m[2]} Coins · ${sn} · ${dm}`;
    }
    // 搜索页动态行
    if ((m = s.match(/^Team Archetype[：:]\s*(.+)$/))) {
      const kws = m[1].split('、').map(x => translateTerm(x.trim())).join(', ');
      if (!HAS_ZH.test(kws)) return `Team Keywords: ${kws}`;
    }
    if ((m = s.match(/^需\s*(\d+)\s*名(.+?)上场，当前估算\s*(\d+)\s*名$/))) {
      const kw = translateTerm(m[2].trim());
      if (!HAS_ZH.test(kw)) return `Needs ${m[1]} ${kw} deployed (~${m[3]} est.)`;
    }
    if ((m = s.match(/^需\s*(\d+)\s*名(.+?)上场$/))) {
      const kw = translateTerm(m[2].trim());
      if (!HAS_ZH.test(kw)) return `Needs ${m[1]} ${kw} deployed`;
    }
    if ((m = s.match(/^主线卡包\s*(\d+)\s*条$/))) return `Main Story Packs (${m[1]})`;
    if ((m = s.match(/^困难\s*\/\s*极限\s*第\s*([\d–-]+)\s*层$/))) return `Hard / Extreme · F${m[1]}`;
    if ((m = s.match(/^专属饰品[：:]\s*(.+?)(?:\s*等\s*(\d+)\s*个)?$/))) {
      const gs = m[1].split('、').map(x => translateTerm(x.trim())).join(', ');
      if (!HAS_ZH.test(gs)) return `Exclusive Gifts: ${gs}${m[2] ? ` (+${m[2]} total)` : ''}`;
    }
    if ((m = s.match(/^卡包[：:]\s*(.+?)\s*等\s*(\d+)\s*个$/))) {
      const pks = splitPackList(m[1]).join(', ');
      if (!HAS_ZH.test(pks)) return `Packs: ${pks} (${m[2]} total)`;
    }
    if ((m = s.match(/^卡包[：:]\s*(.+)$/))) {
      const pks = splitPackList(m[1]).join(', ');
      if (!HAS_ZH.test(pks)) return `Pack: ${pks}`;
    }
    if ((m = s.match(/^显示全部\s*[（(]共?\s*(\d+)[）)]$/))) return `Show All (${m[1]})`;
    if ((m = s.match(/^Show All\s*[（(][：:]?\s*(\d+)[）)]$/))) return `Show All (${m[1]})`;
    if ((m = s.match(/^后台被动「(.+?)」[：:]?$/))) {
      const sk = translateTerm(m[1].trim());
      if (!HAS_ZH.test(sk)) return `Support Passive "${sk}": `;
    }
    if ((m = s.match(/^检定成功获得\s*(.+)$/))) {
      const g = translateCore(m[1].trim(), depth + 1);
      if (!HAS_ZH.test(g)) return `Pass check: Get ${g}`;
    }
    if ((m = s.match(/^直接获得\s*(.+)$/))) {
      const g = translateCore(m[1].trim(), depth + 1);
      if (!HAS_ZH.test(g)) return `Get ${g}`;
    }
    if ((m = s.match(/^战斗后获得\s*(.+)$/))) {
      const g = translateCore(m[1].trim(), depth + 1);
      if (!HAS_ZH.test(g)) return `After battle: Get ${g}`;
    }
    // 合成公式："A ＝ B＋C" 或 "A = B + C"
    if ((m = s.match(/^(.+?)\s*[＝=]\s*(.+)$/))) {
      const lhs = translateCore(m[1].trim(), depth + 1);
      const rhsParts = m[2].split(/\s*[＋+]\s*/).map(x => translateCore(x.trim(), depth + 1));
      if (!HAS_ZH.test(lhs) && rhsParts.every(x => !HAS_ZH.test(x))) return `${lhs} = ${rhsParts.join(' + ')}`;
    }
    if ((m = s.match(/^商店\s*·\s*(.+?)\s*·\s*第\s*(\d+)\s*层$/))) {
      return `Shop · ${translateTerm(m[1])} · F${m[2]}`;
    }
    if ((m = s.match(/^📍\s*当前第\s*(\d+)\s*层：$/))) return `📍 Floor ${m[1]}: `;
    if ((m = s.match(/^📍\s*当前第\s*(\d+)\s*层：(.+)$/))) return `📍 Floor ${m[1]}: ${translateTerm(m[2])}`;
    if ((m = s.match(/^下方有(.+?)才考虑$/))) return `Pick if ${translateTerm(m[1])} in rewards`;
    if ((m = s.match(/^📍\s*本层「(.+?)」问号事件$/))) return `📍 "${translateTerm(m[1])}" Events`;
    if ((m = s.match(/^(.+?)：本包限定，离开本层后商店不再刷$/))) return `${translateTerm(m[1])}: Pack-exclusive (this floor shop only)`;
    if ((m = s.match(/^共\s*(\d+)\s*个\s*·\s*输入\s*2\s*字可搜全库$/))) return `${m[1]} events · Type 2+ chars to search all`;
    if ((m = s.match(/^共\s*(\d+)\s*[件个条]$/))) return `${m[1]} items`;
    if ((m = s.match(/^(\d+)\s*[件个条]$/))) return m[1];
    if ((m = s.match(/^最多\s*(\d+)\s*份$/))) return `Max ${m[1]}`;
    if ((m = s.match(/^(\d+)\s*号位$/))) return `#${m[1]}`;
    if ((m = s.match(/^(\d+)\s*人上场$/))) return `${m[1]} deployed`;
    if ((m = s.match(/^(\d+)\s*人$/))) return `${m[1]} Sinners`;
    if ((m = s.match(/^本队目标\s*·\s*已记成品\s*(\d+\s*\/\s*\d+)$/))) return `Team Targets · Tracked ${m[1]}`;
    if ((m = s.match(/^已记成品\s*(\d+\s*\/\s*\d+)$/))) return `Tracked ${m[1]}`;
    if ((m = s.match(/^事件选项\s*[（(](\d+)[）)]$/))) return `Event Choices (${m[1]})`;
    if ((m = s.match(/^(.+?)\s*·\s*速读$/))) return `${translateTerm(m[1])} · Quick Read`;
    if ((m = s.match(/^本队体系：(.+)$/))) return 'Team Keywords: ' + m[1].split('、').map(translateTerm).join(', ');
    if ((m = s.match(/^卡包：(.+)$/))) return 'Pack: ' + m[1].split('、').map(translateTerm).join(', ');
    if ((m = s.match(/^弱\s*(.+)$/))) {
      const rw = m[1].replace(/斩击/g, 'Slash').replace(/突刺/g, 'Pierce').replace(/打击/g, 'Blunt')
        .replace(/暴怒/g, 'Wrath').replace(/色欲/g, 'Lust').replace(/怠惰/g, 'Sloth')
        .replace(/暴食/g, 'Gluttony').replace(/忧郁/g, 'Gloom').replace(/傲慢/g, 'Pride').replace(/嫉妒/g, 'Envy');
      if (!HAS_ZH.test(rw)) return 'Weak: ' + rw;
    }
    if ((m = s.match(/^去(.+)$/))) {
      const pk = translateCore(m[1], depth + 1);
      if (!HAS_ZH.test(pk)) return `Go ${pk}`;
    }
    if ((m = s.match(/^拿(.+)$/))) {
      const g = translateCore(m[1], depth + 1);
      if (!HAS_ZH.test(g)) return `Get ${g}`;
    }
    if ((m = s.match(/^(.+?)\s*小件$/))) {
      const kw = translateCore(m[1], depth + 1);
      if (!HAS_ZH.test(kw)) return `${kw} Basics`;
    }
    if ((m = s.match(/^硬币\s*(\d+)$/))) return `Coin ${m[1]}`;
    if ((m = s.match(/^([IVX]+|\d+)级$/))) return 'T' + m[1];
    if ((m = s.match(/^([\u4e00-\u9fff]+)\s+(\d+)$/))) {
      if (dictExact[m[1]]) return `${dictExact[m[1]]} ${m[2]}`;
    }
    // 技能替换简称（例如 "黑唐105" / "黑宝015" / "换技能 黑唐105 / 黑宝015" → "Le Noir Don 1-0-5"）
    if ((m = s.match(/^([\u4e00-\u9fff]{2,5})\s*([0-6])([0-6])([0-6])$/))) {
      const who = SHORT_ALIAS[m[1]] || dictExact[m[1]];
      if (who && (+m[2] + +m[3] + +m[4] === 6)) return `${who} ${m[2]}-${m[3]}-${m[4]}`;
      if (who) return `${who} ${m[2]}${m[3]}${m[4]}`;
    }
    if ((m = s.match(/^换技能\s+(.+)$/))) {
      const parts = m[1].split(/\s*\/\s*/).map(x => translateCore(x.trim(), depth + 1));
      if (parts.every(x => !HAS_ZH.test(x))) return 'Skill Swaps (S1-S2-S3) · ' + parts.join(' / ');
    }
    if ((m = s.match(/^已复制备份码（共\s*(\d+)\s*项），可直接发微信\/QQ\s*留底。$/))) return `Backup code copied (${m[1]} items) — save it safely.`;
    if ((m = s.match(/^已下载备份文件（共\s*(\d+)\s*项本地数据）。$/))) return `Backup .json downloaded (${m[1]} items).`;
    if ((m = s.match(/^✓\s*备份有效（([^）]+)）：含我的攻略\s*(\d+)\s*份、已登记人格\s*(\d+)\s*位、共\s*(\d+)\s*项本地数据。$/))) return `✓ Valid backup (${m[1]}): ${m[2]} custom guides, ${m[3]} owned IDs, ${m[4]} items.`;

    // 组合分隔符拆段翻译（仅当拆开后的每一段中文都能干净翻出英文时才替换，彻底杜绝半中半英！）
    if (depth < 2) {
      for (const sepRe of [/\s*·\s*/, /\s*\/\s*/, /；\s*/, /：\s*/]) {
        if (!sepRe.test(s)) continue;
        const joiner = sepRe.source.includes('·') ? ' · ' : sepRe.source.includes('\\/') ? ' / ' : sepRe.source.includes('；') ? '; ' : ': ';
        const parts = s.split(sepRe);
        if (parts.length < 2) continue;
        const tr = parts.map(p => translateCore(p.trim(), depth + 1));
        if (tr.every(x => !HAS_ZH.test(x))) return tr.join(joiner);
      }
      // 括号后缀（例如 "核心（5人）"）
      if ((m = s.match(/^(.+?)\s*[（(]([^）)]+)[）)]$/))) {
        const a = translateCore(m[1].trim(), depth + 1);
        const b = translateCore(m[2].trim(), depth + 1);
        if (!HAS_ZH.test(a) && !HAS_ZH.test(b)) return `${a} (${b})`;
      }
      // 空格分隔的键值短语（例如折叠路线摘要里的 "送达的信 按观测" / "第13层 3号线" / "怀表 Y＋E 伤害"）
      if (/\s/.test(s)) {
        const sp = s.match(/^(\S+)\s+(.+)$/);
        if (sp) {
          const a = translateCore(sp[1].trim(), depth + 1);
          const b = translateCore(sp[2].trim(), depth + 1);
          if (!HAS_ZH.test(a) && !HAS_ZH.test(b)) return `${a}: ${b}`;
        }
      }
    }

    return s;
  }

  function translateText(raw) {
    if (!raw || !HAS_ZH.test(raw)) return raw;
    const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    const s = raw.trim();
    const out = translateCore(s, 0);
    // 严格防止半中半英：若没完全翻译干净，则保持原文不动
    if (out === s || HAS_ZH.test(out)) return raw;
    return lead + out + trail;
  }

  // 仅在英文模式下按需加载全量精译包 + 官方英文资料包（中文用户零额外流量）
  function loadEnPack() {
    const loadOne = (src, check, cb) => {
      if (check()) { cb(); return; }
      const sc = document.createElement('script');
      sc.src = src;
      sc.onload = cb;
      (document.head || document.documentElement).appendChild(sc);
    };
    loadOne('./i18n-en-pack.js?v=1.18', () => !!window.MD_I18N_EN_PACK, () => {
      rebuildDict();
      applyEnKb();
      if (document.body) translateTree(document.body);
    });
    loadOne('./i18n-en-kb.js?v=1.18', () => !!window.MD_I18N_EN_KB, () => {
      rebuildDict();
      applyEnKb();
      if (document.body) translateTree(document.body);
    });
  }
  loadEnPack();

  let translating = false;
  function translateTree(root) {
    if (!root || translating) return;
    translating = true;
    try {
      // 1. 翻译文本框 placeholder / aria-label
      const phMap = {
        '搜索名称、效果或事件选项': 'Search gifts, packs, events, bosses or IDs',
        '搜名称、效果或事件选项（按 / 快捷呼出）': 'Search gifts, packs, events, bosses (/ shortcut)',
        '搜饰品、卡包、Boss、事件、人格，或“5层”': 'Search gifts, packs, bosses, events, IDs…',
        '或直接把 MD-BK1:... 备份码粘贴到这里': 'Or paste MD-BK1:... backup code here',
        '比如：我的烧伤 15 层': 'e.g. My 15F Burn Route',
        '搜卡包名、卡包里的饰品名或 Boss 名': 'Search pack, gift, or boss name',
        '粘贴别人的分享码': 'Paste a share code here'
      };
      if (root.querySelectorAll) {
        root.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(el => {
          const p = el.getAttribute('placeholder');
          if (phMap[p]) el.setAttribute('placeholder', phMap[p]);
        });
        // 0. 拆除中文术语高亮 span（.r39term），防止把整句攻略拆成三段无法整句翻译
        root.querySelectorAll('.r39term').forEach(sp => {
          const p = sp.parentNode;
          if (!p) return;
          sp.replaceWith(document.createTextNode(sp.textContent || ''));
          p.normalize();
        });
        // 0.2 特殊内联元素整块替换（避免 “▶ 锈町<span>Rusty </span>新视频” 重复 Rusty，并把换技能徽章 051/006 格式化为 0-5-1/0-0-6）
        root.querySelectorAll('.pinkyPreview a').forEach(a => {
          if (HAS_ZH.test(a.textContent || '') || /RustyRusty/.test(a.textContent || '')) a.textContent = '▶ Rusty New Video';
        });
        root.querySelectorAll('.r202 kbd, .r202 code, .r38se kbd, .r38se code').forEach(el => {
          const t = (el.textContent || '').trim();
          const m3 = t.match(/^([0-6])([0-6])([0-6])$/);
          if (m3 && (+m3[1] + +m3[2] + +m3[3] === 6)) el.textContent = `${m3[1]}-${m3[2]}-${m3[3]}`;
        });
        // 0.5 整句容器翻译（修复 **加粗** / <b> / <strong> 拆碎整句的情况；跳过 flex/grid 多列容器避免压坏布局）
        const inlineSel = 'p:not(.r54l):not(.r82ev), li, dd, small, .r54l > span, .r20hint, .minor, .r14note, .r36eff, .r92eff, .r93pa p, .r93sk p, .r93sk li';
        root.querySelectorAll(inlineSel).forEach(el => {
          if (!el.children.length || !HAS_ZH.test(el.textContent || '')) return;
          if (el.querySelector('button,select,input,textarea,a,img,details,summary,table,ul,ol,div')) return;
          const disp = getComputedStyle(el).display || '';
          if (disp.includes('flex') || disp.includes('grid')) return;
          const full = (el.textContent || '').replace(/\s+/g, ' ').trim();
          const en = translateCore(full, 0);
          if (en && en !== full && !HAS_ZH.test(en)) el.textContent = en;
        });
        // 翻译 <option> 和 <optgroup label>
        root.querySelectorAll('option').forEach(opt => {
          const nt = translateText(opt.textContent);
          if (nt !== opt.textContent) opt.textContent = nt;
        });
        root.querySelectorAll('optgroup[label]').forEach(og => {
          const lb = og.getAttribute('label');
          const nt = translateText(lb);
          if (nt !== lb) og.setAttribute('label', nt);
        });
      }
      // 2. 翻译所有可见文本节点（跳过 script/style/textarea/input）
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          if (!n.nodeValue || !/[\u4e00-\u9fff]/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
          const p = n.parentElement;
          if (!p || p.id === 'mdLangBtn' || p.closest('#mdLangRow,script,style,textarea,input')) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const n of nodes) {
        const next = translateText(n.nodeValue);
        if (next !== n.nodeValue) n.nodeValue = next;
      }
    } finally {
      translating = false;
    }
  }

  let rafId = 0, lateId = 0;
  const schedule = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      mountLangBtn();
      translateTree(document.body);
      document.title = 'MD Overlay · Limbus Company';
      // 补一次 80ms 后的轻扫，接住 guide-video.js 等在 DOM 变动后二次重建的节点
      clearTimeout(lateId);
      lateId = setTimeout(() => { if (!translating && document.body) translateTree(document.body); }, 80);
    });
  };

  const start = () => {
    mountLangBtn();
    translateTree(document.body);
    document.title = 'MD Overlay · Limbus Company';
    const mo = new MutationObserver(() => { if (!translating) schedule(); });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  };

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', start);
  else start();
})();
