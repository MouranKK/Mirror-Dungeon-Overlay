// 镜牢成就（测试中，只在 分享\test 里）：西西弗斯之镜（第 8 赛季）。
// 来源：wiki.gg Mirror of Sisyphe 成就表（limbus-kb/raw/wiki-md-achievements-sisyphe.txt，2026-12-07）；名称用零协会汉化，没有的标“暂译”。
// 结构：cats → groups（同一件事的几档合成一行）→ tiers [显示文字, 投影率]。ids = 需要上场的指定人格 [wiki 名, 中文]。
// 作者锈町没讲过成就，tip 是 AI 根据成就条件整理的做法。
window.MD_ACH = {
  season: '西西弗斯之镜（第 8 赛季，暂译）',
  source: 'wiki.gg（Mirror of Sisyphe 成就表）· AI 整理，以游戏内为准',
  cats: [
    { id: 'col', name: '收集', groups: [
      { id: 'gifts', n: '通关时带的饰品数量', tiers: [['10 个', 10], ['20 个', 30], ['30 个', 50]], tip: '第 5 层以上通关时计算。正常打到后面自然够。' },
      { id: 'kwgifts', n: '通关时带 15 个同体系饰品', tiers: [['烧伤', 20], ['流血', 20], ['震颤', 20], ['破裂', 20], ['沉沦', 20], ['呼吸', 20], ['充能', 20]], tip: '和“配队”里的 5 个同体系人格放在同一局做。' },
      { id: 'atkgifts', n: '通关时带 10 个同攻击类型饰品', tiers: [['斩击', 10], ['突刺', 10], ['打击', 10]], tip: '顺带在体系局里完成。' },
      { id: 'tier4', n: '通关时带 IV 级以上饰品', tiers: [['5 个', 30], ['10 个', 50], ['20 个', 80]], tip: '多合成、多买高级饰品；20 个要打长局。' },
      { id: 'fuse4', n: '通关时带“只能合成得到”的 IV 级饰品', tiers: [['2 个', 10], ['10 个', 50]], tip: '合成配方专属的 IV 级饰品。' },
      { id: 'packfuse', n: '通关时带 8 个卡包专属合成饰品', tiers: [['8 个', 50]], tip: '多走有专属合成的卡包。' },
      { id: 'packdex', n: '卡包图鉴解锁', tiers: [['普通 40 个', 50], ['困难 70 个', 50], ['极限 10 个', 50]], tip: '每局尽量选没去过的卡包。困难 70 个最慢。' },
      { id: 'kwdex', n: '饰品图鉴：解锁 20 个同体系饰品', tiers: [['烧伤', 20], ['流血', 20], ['震颤', 20], ['破裂', 20], ['沉沦', 20], ['呼吸', 20], ['充能', 20]], tip: '体系局里多拿没见过的该体系饰品。' },
      { id: 'dex', n: '饰品图鉴：解锁总数', tiers: [['300 个', 50], ['350 个', 80]], tip: '多拿没见过的饰品。' }
    ] },
    { id: 'clr', name: '通关', groups: [
      { id: 'clears', n: '第 5 层以上通关次数', tiers: [['5 次', 10], ['10 次', 10], ['20 次', 20], ['30 次', 30], ['40 次', 40], ['50 次', 50]], tip: '最耗时的一条。每一局都算，不用专门安排。' },
      { id: 'hard', n: '全程困难通关次数', tiers: [['1 次', 20], ['5 次', 30], ['10 次', 40]], tip: '每一层都要是困难。平时都开困难打。' },
      { id: 'floors', n: '打到第几层（各一次）', tiers: [['1', 10], ['2', 10], ['3', 10], ['4', 10], ['5', 10], ['6', 20], ['7', 20], ['8', 30], ['9', 40], ['10', 50], ['11', 60], ['12', 70], ['13', 80], ['14', 90], ['15', 100]], tip: '打到第 10 层后进极限镜，一局打到第 15 层就全拿。' },
      { id: 'f10x10', n: '打到第 10 层', tiers: [['10 次', 50]], tip: '平时多打 10 层局。' }
    ] },
    { id: 'load', name: '配队', groups: [
      { id: 'kwids', n: '阵容里有 5 个同体系人格通关', tiers: [['烧伤', 10], ['流血', 10], ['震颤', 10], ['破裂', 10], ['沉沦', 10], ['呼吸', 10], ['充能', 10]], tip: '第 5 层以上。可以参考工具里的队伍：烧震、红神血充环指、充能震颤黑派、呼震、绝望罗。租借队不算。' },
      { id: 'sisy', n: '阵容里有 5 个西西弗斯人格通关（暂译）', tiers: [['完成', 40]], tip: '就是“高级定制::”开头的 9 个人格（4 个黑派、4 个红派、改衣室罗佳）。红神血充环指队带 4 个红派，再加 1 个就够。租借队不算。' },
      { id: 'thumb', n: '阵容里有 2 个拇指人格通关', tiers: [['完成', 40]], tip: '带“拇指”标签的有 4 个：拇指 东部 指挥官IIII 默尔索、拇指 东部 士兵II 辛克莱，以及蜘蛛巢的拇指父辈罗佳、拇指子辈希斯克利夫（wiki 人格页标签）。烧震队本来就带蜘蛛巢拇指母子。' },
      { id: 'office', n: '阵容里有 6 个事务所或工坊人格通关', tiers: [['完成', 50]], tip: '黎明事务所、楔子事务所、玫瑰扳手工坊这类都算。' },
      { id: 'noir', n: '3 个以上黑派人格打“暴食重临”首领', tiers: [['完成', 80]], tip: '暴食重临在第 4–10 层。后台待命不算，租借队不行。', ids: [['Haute Couture::Le Noir Brand Manager Don Quixote', '高级定制::黑派 品牌经理 堂吉诃德']] },
      { id: 'rouge', n: '3 个以上红派人格打“保存的信念”首领', tiers: [['完成', 80]], tip: '保存的信念在第 4–10 层。后台待命不算，租借队不行。', ids: [['Haute Couture::The Crimson God of Le Rouge Sinclair', '高级定制::红派 赤红之神 辛克莱']] },
      { id: 'chicken', n: '良·派厨师长 ＋ 帮厨打“地狱鸡”首领', tiers: [['完成', 50]], tip: '地狱鸡只在第 2 层，开局就要选对。后台待命不算。', ids: [['R.B. Chef de Cuisine Ryōshū', '良·派 厨师长 良秀'], ['R.B. Sous-chef Gregor', '良·派 帮厨 格里高尔']] },
      { id: 'molar', n: '4 个臼齿事务所人格打“去·海·边”首领', tiers: [['完成', 50]], tip: '去·海·边在第 2–3 层，开局就要选对。后台待命不算。' },
      { id: 'pequod', n: '3 个以上裴廓德号人格打三个首领', tiers: [['完成', 60]], tip: '伏行深渊（第 3–4 层）、定义为恶（第 4–10 层）、去·海·边·激·蟹（第 11–15 层），一局打到第 15 层就能都碰上。', ids: [['The Pequod Captain Ishmael', '裴廓德号 船长 以实玛利']] },
      { id: 'kuro', n: '6 个以上黑云会人格打“肉斩骨断 复刻”首领', tiers: [['完成', 60]], tip: '肉斩骨断 复刻在第 4–10 层。', ids: [['Kurokumo Clan Captain Gregor', '黑云会 副会长 格里高尔']] },
      { id: 'blade', n: '6 个以上剑契组人格打三个首领', tiers: [['完成', 60]], tip: '由子弹画下的句点（第 3–4 层）、肉斩骨断 复刻（第 4–10 层）、经验记忆（第 5–10 层），一局能都碰上。', ids: [['Blade Lineage Mentor Meursault', '剑契组 头领 默尔索']] },
      { id: 'hcorp', n: '7 个以上 H 公司人格打四个首领', tiers: [['完成', 60]], tip: '深夜清扫、四大家族与欲念、不思观望、切磋琢春（都在第 4–10 层）。', ids: [['The Lord of Hongyuan Hong Lu', '鸿园的君主 鸿璐'], ['Family Hierarch Candidate Ishmael', '家主候选人 以实玛利']] },
      { id: 'rental', n: '用租借队伍通关第 5 层', tiers: [['完成', 10]], tip: '随便借一队打一次。' }
    ] },
    { id: 'shop', name: '商店', groups: [
      { id: 'refresh', n: '一局里刷新商店次数（含关键词刷新）', tiers: [['10 次', 20], ['20 次', 40], ['30 次', 60], ['40 次', 80], ['50 次', 100]], tip: '专门开一局“商店局”。和“不刷新打到第 10 层”冲突，分开打。' },
      { id: 'buy', n: '一局里从商店买饰品', tiers: [['10 个', 10], ['20 个', 30], ['30 个', 50], ['40 个', 80], ['50 个', 100]], tip: '和刷新放在同一局。不需要的饰品买了再卖。' },
      { id: 'enh', n: '通关时带强化过的饰品', tiers: [['5 个', 20], ['10 个', 50], ['20 个', 80]], tip: '几级都算。商店里多强化。' },
      { id: 'cost', n: '通关时手上的经费', tiers: [['1000', 30], ['3000', 70], ['5000', 100]], tip: '5000 要整局少买、多卖饰品。' },
      { id: 'spend', n: '在一次商店里花 3000 经费买饰品', tiers: [['完成', 40]], tip: '攒钱后在一个商店一次花完。' },
      { id: 'sell', n: '一局里卖饰品累计拿到 5000 经费', tiers: [['完成', 40]], tip: '放在商店局里一起做。' },
      { id: 'norefresh', n: '打到第 10 层一次也不刷新商店', tiers: [['完成', 70]], tip: '可以和“不带合成饰品打到第 10 层”放在同一局。' },
      { id: 'rebate', n: '一局里触发“返利礼券”3 次', tiers: [['完成', 80]], tip: '拿到返利礼券后在商店多强化，有 20% 几率返还。' }
    ] },
    { id: 'cmb', name: '战斗', groups: [
      { id: 'dmg', n: '单个技能打出的伤害', tiers: [['3000', 30], ['5000', 40], ['10000', 60], ['20000', 80], ['25000', 100]], tip: '护盾伤害和“沉沦泛滥”这类命中伤害也算；状态本身的伤害不算。', how: {"ids":[],"t":"护盾伤害、沉沦泛滥、时间延付这类“命中时触发”的伤害算；状态本身的伤害不算；EGO 也算。攻略作者手上有三色碎片时，用群攻的三属性 EGO 打出接近 30000。","src":"日文攻略（鉄ナイン，作者已实测）"} },
      { id: 'pot', n: '把状态叠到上限', tiers: [['敌方烧伤 99', 20], ['敌方流血 99', 20], ['敌方震颤 99', 20], ['敌方破裂 99', 20], ['敌方沉沦 99', 20], ['自己呼吸 99', 20], ['自己充能 10', 20]], tip: '放在对应的体系局里做。集中战只算一个部位。', how: {"ids":[],"t":"普通难度也行，用对应体系的队加饰品叠。集中战每个部位分开算。呼吸、沉沦（自己）、充能看的是自己身上的威力；充能看图标左边的数字（威力），右边是次数。","src":"日文攻略（鉄ナイン，作者已实测）"} },
      { id: 'nofuse', n: '不带任何合成饰品打到第 10 层', tiers: [['完成', 100]], tip: '可以和“不刷新商店打到第 10 层”放在同一局。' },
      { id: 'speed', n: '同一回合 6 个人格速度都到 12 以上', tiers: [['完成', 60]], tip: '带加速饰品或高速人格。', how: {"ids":[["The Thumb East Capo IIII Meursault","拇指 东部 指挥官IIII 默尔索"],["The Thumb East Soldato II Sinclair","拇指 东部 士兵II 辛克莱"],["The House of Spiders: The Thumb Nursefather Rodion","蜘蛛巢 拇指 父辈 罗佳"],["The House of Spiders: The Thumb Apprentice Heathcliff","蜘蛛巢 拇指 子辈 希斯克利夫"],["Dawn Office Rep Gregor","黎明事务所 代表 格里高尔"],["Dawn Office Fixer Faust","黎明事务所 收尾人 浮士德"]],"t":"攻略作者用拇指＋黎明队一路打到第 15 层时达成。多拿给“迅捷”的饰品，多用给迅捷的技能。黑兽-卯、Cinq协会的人格基础速度高，低层可能也行（攻略说还没验证）。","src":"日文攻略（鉄ナイン，作者已实测）"} },
      { id: 'chargeuse', n: '一回合里攻击技能合计消耗 100 次充能次数', tiers: [['完成', 60]], tip: '放在充能局里做。', how: {"ids":[["W Corp. L2 Cleanup Agent Hong Lu","W公司 2级 清扫人员 鸿璐"],["LCE E.G.O::Dimension Shredder Yi Sang","LCE E.G.O:: 次元撕裂者 李箱"],["W Corp. L3 Cleanup Captain Outis","W公司 3级 清扫组长 奥提斯"],["W Corp. L3 Cleanup Agent Ryōshū","W公司 3级 清扫人员 良秀"],["W Corp. L3 Cleanup Agent Don Quixote","W公司 3级 清扫人员 堂吉诃德"],["W Corp. L4 Cleanup Agent - CCA Heathcliff","W公司 4级 清扫人员 - CCA 希斯克利夫"],["LCE E.G.O::AEDD Gregor","LCE E.G.O:: AEDD 格里高尔"]],"t":"先把充能次数攒满，同一回合全员放三技能。攻略作者用的就是上面 7 个（数字看着差一点，但还是完成了）。各人格消耗：W公司鸿璐、环指父辈鸿璐、环指子辈浮士德、黑派制鞋馆良秀、红派裁缝之王希斯克利夫、驯鹿队以实玛利 / 罗佳、多裂纹代表浮士德（二技能）会把充能全耗掉（约 20）；次元撕裂者李箱、W公司李箱 / 奥提斯 / 良秀各 15；W公司堂吉诃德、W公司希斯克利夫、AEDD格里高尔各 10。想稳一点就用带黑派制鞋馆良秀和环指父辈鸿璐 / 子辈浮士德的充能队。","src":"日文攻略（鉄ナイン，作者已实测）"} },
      { id: 'assist', n: '一场战斗用 5 次“援护防御”专属技能并获胜', tiers: [['完成', 50]], tip: '需要有援护防御技能的人格。', how: {"ids":[["Haute Couture::Le Noir 3F Public Address Room Hong Lu","高级定制::黑派 3F 广播室 鸿璐"],["Heishou Pack - Mao Branch Adept Faust","黑兽 - 卯 魁首 浮士德"],["Wedge Office Rep Outis","楔子事务所 代表 奥提斯"],["Dawn Office Rep Gregor","黎明事务所 代表 格里高尔"],["LCD OSIR Team Ishmael","LCD 现场推理小队 以实玛利"],["The House of Spiders: The Ring Apprentice Faust","蜘蛛巢 环指 子辈 浮士德"],["The House of Spiders: The Ring Nursefather Hong Lu","蜘蛛巢 环指 父辈 鸿璐"]],"t":"援护防御：队友要挨敌人的单方面攻击时，带援护防御的人格替他挡，并放援护防御专用技能（用一层算一次，回合结束清掉；被保护的队友装了守备技能就不触发）。所以要留着敌人多打几回合，同一场战斗凑满 5 次再赢；上场人数少一点更容易触发。这些人格伤害高，小心把敌人提前打死。攻略作者用黑兽-卯魁首浮士德完成；黑派广播室鸿璐一回合能用两次，攻略说更容易。","src":"日文攻略（鉄ナイン，作者已实测）；人格名单按 wiki “有援护防御的人格”分类（只列自己能获得援护防御的）"} },
      { id: 'shield', n: '一个罪人一回合获得 1000 以上护盾', tiers: [['完成', 60]], tip: '护盾队。', how: {"ids":[["Dieci Assoc. South Section 4 Rodion","Dieci协会 南部4科 罗佳"],["Dieci Assoc. South Section 4 Yi Sang","Dieci协会 南部4科 李箱"],["Dieci Assoc. South Section 4 Director Meursault","Dieci协会 南部4科科长 默尔索"]],"t":"Dieci 罗佳单独上场，Dieci 李箱、Dieci 默尔索放后台（它们的支援被动给护盾）。在商店把罗佳的技能都换成三技能，打到深一点的层后连放三技能。也可以多用星光加强化，护盾到 1000 后退回窗口确认成就，再放弃这局（星光会退还）。","src":"日文攻略（鉄ナイン，作者已实测）"} },
      { id: 'karma', n: '异想体“无我入定”战中，用“业报”效果击杀 4 个敌人', tiers: [['完成', 100]], tip: '遇到这场异想体战再做。', how: {"ids":[["Zwei Assoc. West Section 3 Ishmael","Zwei协会 西部3科 以实玛利"],["Dieci Assoc. South Section 4 Rodion","Dieci协会 南部4科 罗佳"]],"t":"困难第 5 层选「1号线」卡包，最后一战就是这只异想体（前面还有两场首领战，先把饰品强化好）。上场：Zwei西部3科以实玛利（1号位，用能拼点的守备挡小怪的 3 次攻击）、Dieci罗佳（用守备接住异想体给的业报）、再带一个会闪避的鸿璐。罗佳拿到业报后去打小怪，把业报转给小怪；业报到 108 层的回合结束会直接阵亡。小怪留残血别打死，异想体给队友上业报的拼点别插手。只剩异想体时继续把业报转回给它，直到它自爆。输出高的人格别带，容易把小怪直接打死；敌人血量越高越好操作。","src":"日文攻略（鉄ナイン，作者已实测）（还引用了海外玩家的实测视频）；业报 108 层阵亡出自零协会汉化的效果说明"} },
      { id: 'tremconv', n: '一回合对同一敌人做 5 种不同的振幅转换', tiers: [['完成', 50]], tip: '放在震颤局里做。', how: {"ids":[["T Corp. Class 3 Collection Staff Don Quixote","T公司 3级 征收人员 堂吉诃德"],["N Corp. E.G.O::Contempt, Awe Ryōshū","N公司E.G.O:: 轻蔑，敬畏 良秀"],["The Thumb East Capo IIII Meursault","拇指 东部 指挥官IIII 默尔索"],["District 20 Yurodivy Hong Lu","20区 圣愚 鸿璐"],["Öufi Assoc. South Section 3 Heathcliff","Öufi协会 南部3科 希斯克利夫"],["The Thumb East Soldato II Sinclair","拇指 东部 士兵II 辛克莱"],["Night Awls Capitano Gregor","夜锥组 队长 格里高尔"]],"t":"能转的振幅：震颤-灼热（拇指、黎明的人格）、震颤-锁链（T公司堂吉诃德 / 奥提斯）、震颤-大出血（轻蔑敬畏良秀、夜锥组队长格里高尔）、震颤-回响（20区圣愚鸿璐）、震颤-崩坏（楔子事务所、定事务所以实玛利、Öufi希斯克利夫），还有黑派品牌经理堂吉诃德的三技能。同一回合对同一个敌人依次转 5 种，顺序要排好（后转的会盖掉前一种）；T公司奥提斯和楔子要求目标身上没有别的振幅才转得了。挑血厚、不会被打死的敌人，拼点要赢；商店里把技能换成三技能更好凑。上面 7 个是攻略里写的通关阵容。","src":"日文攻略（鉄ナイン）列出的阵容；振幅名单按 wiki 分类核对"} }
    ] },
    { id: 'adv', name: '极限制约', groups: [
      { id: 'advtype', n: '选过这种制约并通关', tiers: [['等级强化', 50], ['衰弱', 50], ['炎之烙印', 50], ['通货膨胀', 50], ['自我干涉', 50], ['精神错乱', 50], ['神经加速', 50], ['理智枯竭', 50], ['震颤阻绝', 50], ['生命增幅', 50], ['破坏力', 50]], tip: '第 11–15 层选。一局可以同时选好几种，2–3 局就能选全。“制约”页签有每种的说明。' },
      { id: 'advscore', n: '制约分达到多少并通关', tiers: [['5', 100], ['15', 100], ['25', 150], ['35', 150], ['50', 200]], tip: '先打低分熟悉，再逐步加分。50 分留到阵容和饰品成熟后再打。' },
      { id: 'nolunar', n: '打到第 15 层，整局没拿“月之记忆”', tiers: [['完成', 100]], tip: '看到月之记忆就别拿。' }
    ] }
  ]
};
// 专属成就阵容（阵容页“🏆 成就阵容”用）：need = 至少上场几个；team = 这个阵营的人格 [wiki 名, 中文, 是否必带]；rec = 一行推荐。
// 名单按 wiki.gg 人格页的阵营标签（keyword 字段，2026-12-07 查）：H Corp. 13 个里 12 个已上线（黑兽 - 巳 魁首 默尔索的标签还被注释掉，没算）；臼齿修船厂两人也带 Molar Office 标签；剑契组含 LCD 现场推理小队 以实玛利；改衣室罗佳只有西西弗斯标签，不算红派 / 黑派。
window.MD_ACH_TEAMS = {
  noir: { name: '黑派', need: 3, team: [['Haute Couture::Le Noir Brand Manager Don Quixote', '高级定制::黑派 品牌经理 堂吉诃德', 1], ['Haute Couture::Le Noir B3F Drying Room Yi Sang', '高级定制::黑派 B3F 干燥室 李箱'], ['Haute Couture::Le Noir 3F Public Address Room Hong Lu', '高级定制::黑派 3F 广播室 鸿璐'], ['Haute Couture::Le Noir Footwear Hall Ryōshū', '高级定制::黑派制鞋馆 良秀']], rec: '工具里的“充能震颤黑派”队就带着品牌经理堂吉诃德，选它来打最省事。', team2: 'noirCharge' },
  rouge: { name: '红派', need: 3, team: [['Haute Couture::The Crimson God of Le Rouge Sinclair', '高级定制::红派 赤红之神 辛克莱', 1], ['Haute Couture::Le Rouge King of Needleworks Heathcliff', '高级定制::红派 裁缝之王 希斯克利夫'], ['Haute Couture::Le Rouge B2F Skein Nest Gregor', '高级定制::红派 B2F 线团巢 格里高尔（暂译）'], ['Haute Couture::Boutique du Rouge Ishmael', '高级定制::红派精品店 以实玛利']], rec: '工具里的“红神血充环指”队有红神辛，再补 2 个红派上场。', team2: 'crimsonRing' },
  chicken: { name: '良·派', need: 2, team: [['R.B. Chef de Cuisine Ryōshū', '良·派 厨师长 良秀', 1], ['R.B. Sous-chef Gregor', '良·派 帮厨 格里高尔', 1]], rec: '两个都要上场。地狱鸡只在第 2 层，第 1 层打完就要选它。' },
  molar: { name: '臼齿', need: 4, team: [['Molar Office Fixer Yi Sang', '臼齿事务所 收尾人 李箱'], ['Molar Office Fixer Outis', '臼齿事务所 收尾人 奥提斯'], ['Molar Boatworks Fixer Ishmael', '臼齿修船厂 收尾人 以实玛利'], ['Molar Boatworks Fixer Sinclair', '臼齿修船厂 收尾人 辛克莱']], rec: '4 个都上。去·海·边在第 2–3 层，开局就盯着。' },
  pequod: { name: '裴廓德号', need: 3, team: [['The Pequod Captain Ishmael', '裴廓德号 船长 以实玛利', 1], ['The Pequod First Mate Yi Sang', '裴廓德号 大副 李箱'], ['The Pequod Harpooneer Heathcliff', '裴廓德号 鱼叉手 希斯克利夫']], rec: '3 个都上，要打到第 15 层（最后一个首领在 11–15 层）。' },
  kuro: { name: '黑云会', need: 6, team: [['Kurokumo Clan Captain Gregor', '黑云会 副会长 格里高尔', 1], ['Kurokumo Clan Captain Ishmael', '黑云会 副会长 以实玛利'], ['Kurokumo Clan Wakashu Hong Lu', '黑云会 若众 鸿璐'], ['Kurokumo Clan Wakashu Rodion', '黑云会 若众 罗佳'], ['Kurokumo Clan Wakashu Ryōshū', '黑云会 若众 良秀'], ['Kurokumo Clan Wakashu Heathcliff', '黑云会 若众 希斯克利夫']], rec: '6 个全上。首领卡包是肉斩骨断复刻（第 4–10 层）。' },
  blade: { name: '剑契组', need: 6, team: [['Blade Lineage Mentor Meursault', '剑契组 头领 默尔索', 1], ['Blade Lineage Salsu Yi Sang', '剑契组 杀手 李箱'], ['Blade Lineage Salsu Faust', '剑契组 杀手 浮士德'], ['Blade Lineage Salsu Don Quixote', '剑契组 杀手 堂吉诃德'], ['Blade Lineage Salsu Sinclair', '剑契组 杀手 辛克莱'], ['Blade Lineage Salsu Outis', '剑契组 杀手 奥提斯'], ['LCD OSIR Team Ishmael', 'LCD 现场推理小队 以实玛利']], rec: '7 个里上 6 个（LCD 现场推理小队以实玛利也带剑契组标签）。三个首领：第 3–4 层、4–10 层、5–10 层各一个。' },
  hcorp: { name: 'H 公司', need: 7, team: [['The Lord of Hongyuan Hong Lu', '鸿园的君主 鸿璐', 1], ['Family Hierarch Candidate Ishmael', '家主候选人 以实玛利', 1], ['Drifting Blade of Hongyuan Ryōshū', '鸿园的 流浪武者 良秀'], ['Heishou Pack - Mao Branch Adept Faust', '黑兽 - 卯 魁首 浮士德'], ['Heishou Pack - Mao Branch Outis', '黑兽 - 卯 奥提斯'], ['Heishou Pack - Mao Branch Ryōshū', '黑兽 - 卯 良秀'], ['Heishou Pack - Si Branch Gregor', '黑兽 - 巳 格里高尔'], ['Heishou Pack - Si Branch Rodion', '黑兽 - 巳 罗佳'], ['Heishou Pack - Wu Branch Adept Yi Sang', '黑兽 - 午 魁首 李箱'], ['Heishou Pack - Wei Branch Don Quixote', '黑兽 - 未 堂吉诃德'], ['Heishou Pack - You Branch Adept Heathcliff', '黑兽 - 酉 魁首 希斯克利夫'], ['Heishou Pack - You Branch Sinclair', '黑兽 - 酉 辛克莱']], rec: '上场 7 个，要有鸿园的君主和家主候选人。四个首领卡包都在第 4–10 层，一局可能碰不全，碰不到下局接着记。' }
,
  // R62w：战斗成就队（cmb:1）。人格 = 成就清单“用谁”（日文攻略鉄ナイン的实测阵容 / wiki 分类）；need = 至少上场几个；remind = 战斗中卡包页的提醒；tag = 推荐人格下面的小字
  shield: { cmb: 1, name: "护盾", need: 1, team: [["Dieci Assoc. South Section 4 Rodion", "Dieci协会 南部4科 罗佳", 1], ["Dieci Assoc. South Section 4 Yi Sang", "Dieci协会 南部4科 李箱", 0, "后台（支援被动给护盾）"], ["Dieci Assoc. South Section 4 Director Meursault", "Dieci协会 南部4科科长 默尔索", 0, "后台（支援被动给护盾）"]], rec: "Dieci 罗佳单独上场，李箱、默尔索放后台；商店把罗佳技能换成三技能，到深一点的层连放三技能。", remind: "护盾到 1000 后退回窗口看成就；做到了可以直接放弃这局（战斗成就不用通关）。" },
  assist: { cmb: 1, name: "援护", need: 2, team: [["Haute Couture::Le Noir 3F Public Address Room Hong Lu", "高级定制::黑派 3F 广播室 鸿璐"], ["Heishou Pack - Mao Branch Adept Faust", "黑兽 - 卯 魁首 浮士德"], ["Wedge Office Rep Outis", "楔子事务所 代表 奥提斯"], ["Dawn Office Rep Gregor", "黎明事务所 代表 格里高尔"], ["LCD OSIR Team Ishmael", "LCD 现场推理小队 以实玛利"], ["The House of Spiders: The Ring Apprentice Faust", "蜘蛛巢 环指 子辈 浮士德"], ["The House of Spiders: The Ring Nursefather Hong Lu", "蜘蛛巢 环指 父辈 鸿璐"]], rec: "带 2 个以上能拿援护防御的人格，上场人数少一点；同一场战斗凑满 5 次援护防御专用技能再赢。", remind: "同一场战斗凑满 5 次援护防御专用技能再赢，别太快把敌人打死。" },
  chargeuse: { cmb: 1, name: "充能", need: 7, team: [["W Corp. L2 Cleanup Agent Hong Lu", "W公司 2级 清扫人员 鸿璐"], ["LCE E.G.O::Dimension Shredder Yi Sang", "LCE E.G.O:: 次元撕裂者 李箱"], ["W Corp. L3 Cleanup Captain Outis", "W公司 3级 清扫组长 奥提斯"], ["W Corp. L3 Cleanup Agent Ryōshū", "W公司 3级 清扫人员 良秀"], ["W Corp. L3 Cleanup Agent Don Quixote", "W公司 3级 清扫人员 堂吉诃德"], ["W Corp. L4 Cleanup Agent - CCA Heathcliff", "W公司 4级 清扫人员 - CCA 希斯克利夫"], ["LCE E.G.O::AEDD Gregor", "LCE E.G.O:: AEDD 格里高尔"]], rec: "攻略作者用的 7 人。先攒满充能次数，同一回合全员放三技能。", remind: "先攒充能次数，同一回合全员放三技能（合计消耗 100）。" },
  tremconv: { cmb: 1, name: "振幅", need: 5, team: [["T Corp. Class 3 Collection Staff Don Quixote", "T公司 3级 征收人员 堂吉诃德"], ["N Corp. E.G.O::Contempt, Awe Ryōshū", "N公司E.G.O:: 轻蔑，敬畏 良秀"], ["The Thumb East Capo IIII Meursault", "拇指 东部 指挥官IIII 默尔索"], ["District 20 Yurodivy Hong Lu", "20区 圣愚 鸿璐"], ["Öufi Assoc. South Section 3 Heathcliff", "Öufi协会 南部3科 希斯克利夫"], ["The Thumb East Soldato II Sinclair", "拇指 东部 士兵II 辛克莱"], ["Night Awls Capitano Gregor", "夜锥组 队长 格里高尔"]], rec: "攻略里完成用的 7 人，至少凑出 5 种振幅。同一回合对同一个敌人依次转 5 种。", remind: "同一回合对同一个敌人依次转 5 种振幅（后转的会盖掉前一种），挑血厚的敌人。" },
  karma: { cmb: 1, name: "业报", need: 2, team: [["Zwei Assoc. West Section 3 Ishmael", "Zwei协会 西部3科 以实玛利", 1, "1号位，守备挡小怪"], ["Dieci Assoc. South Section 4 Rodion", "Dieci协会 南部4科 罗佳", 1, "守备接业报"]], rec: "再带一个会闪避的鸿璐，输出高的人格别带。困难第 5 层选「1号线」，最后一战就是无我入定。", remind: "把业报转给残血小怪，到 108 层的回合结束会阵亡；别把小怪直接打死。", pack: "1号线" },
  speed: { cmb: 1, name: "速度", need: 6, team: [["The Thumb East Capo IIII Meursault", "拇指 东部 指挥官IIII 默尔索"], ["The Thumb East Soldato II Sinclair", "拇指 东部 士兵II 辛克莱"], ["The House of Spiders: The Thumb Nursefather Rodion", "蜘蛛巢 拇指 父辈 罗佳"], ["The House of Spiders: The Thumb Apprentice Heathcliff", "蜘蛛巢 拇指 子辈 希斯克利夫"], ["Dawn Office Rep Gregor", "黎明事务所 代表 格里高尔"], ["Dawn Office Fixer Faust", "黎明事务所 收尾人 浮士德"]], rec: "攻略作者用拇指＋黎明队打到第 15 层时达成。多拿给迅捷的饰品。", remind: "多拿给“迅捷”的饰品；每回合看看 6 人速度是不是都到 12。" }
};
