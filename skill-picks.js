// R141：“自己做攻略 → 换技能”的作者推荐。只收锈町Rusty 讲过的换法（来自 team-lineups.js / solo-teams.js 的 skills），没讲过的人格不写。
// 键＝人格 wiki 名；每条“条件 码 码…”，码是一、二、三技能在 6 个技能位里各放几个（105＝一技能 1 个、三技能 5 个）。tip 是作者的补充。
window.MD_SKILL_PICKS = {
  // 烧震
  'Dawn Office Fixer Faust': { p: ['不吃山茶花 105 006', '吃山茶花 015 114'] },
  'Dawn Office Fixer Sinclair': { p: ['不吃送达的信 105 114 123 132 141', '吃送达的信 114 123 132 141'], tip: '后期多换三技能；当 1 号位怕三技能单币不稳，可以多换二技能。' },
  'Dawn Office Rep Gregor': { p: ['不吃山茶花 015 006', '吃山茶花 015'] },
  'The House of Spiders: The Thumb Nursefather Rodion': { p: ['不吃山茶花和送达的信 105 006', '吃山茶花和送达的信 015 114'] },
  'The House of Spiders: The Thumb Apprentice Heathcliff': { p: ['一般 015', '不吃决意和山茶花 006'] },
  'The Thumb East Capo IIII Meursault': { p: ['一般 006', '吃决意或送达的信 114'] },
  'The Thumb East Soldato II Sinclair': { p: ['一般 006', '吃送达的信 114'] },
  // 呼震
  'Wedge Office Rep Outis': { p: ['不吃血红鬃毛和送达的信 042 033 024 015 006', '吃血红鬃毛或送达的信 114 123 132 141'], tip: '三技能是单币，拼点不稳；到高层再多换三技能。' },
  'Wedge Office Fixer Don Quixote': { p: ['不吃送达的信 006', '吃送达的信 114'], tip: '和楔子辛克莱一起用时，两人保留同颜色的技能。' },
  'Wedge Office Fixer Sinclair': { p: ['不吃送达的信 006', '吃送达的信 114'], tip: '和楔子堂吉诃德一起用时，两人保留同颜色的技能。' },
  'LCCB Assistant Manager Ryōshū': { p: ['一般 006', '吃血红鬃毛 105', '吃送达的信 114'] },
  // 单通
  'Blade of the House of Spiders Ryōshū': { p: ['不吃送达的信 015 006', '吃满送达的信 105 114'], tip: '单通建议留一个二技能，应对反击怪。' },
  'Haute Couture::The Crimson God of Le Rouge Sinclair': { p: ['不吃送达的信 006 015', '吃满送达的信 114 105'] },
  "Jeong's Office Rep Ishmael": { p: ['怕麻烦 006', '吃决意 015 105', '吃满送达的信 114'], tip: '保留一技能才能吃血红鬃毛。' },
  'Wild Hunt Heathcliff': { p: ['11 层前小怪多 042 033', '高层单体多 024 015'], tip: '二技能要留几个；吃满送达的信要三个技能都留。' },
  // 充能震颤黑派
  'Haute Couture::Le Noir 3F Public Address Room Hong Lu': { p: ['不吃送达的信 105 015', '吃满送达的信 114'] },
  'Haute Couture::Le Noir B3F Drying Room Yi Sang': { p: ['不吃送达的信 015 006', '吃满送达的信 114'], tip: '二技能是忧郁，能吃简历、大衣，建议保留。' },
  'Haute Couture::Le Noir Brand Manager Don Quixote': { p: ['不吃送达的信 105 006', '吃满送达的信 015 114'] },
  'Haute Couture::Alteration Shop Rodion': { p: ['当辅助 303', '当输出 105 204 006'], tip: '一、二技能栏位都有追击，全换三技能也能吃满送达的信；当辅助就放后面顺位。' },
  'Haute Couture::Le Noir Footwear Hall Ryōshū': { p: ['不吃送达的信 015 006', '吃满送达的信 114'] },
  // 红派环指充血
  'Haute Couture::Boutique du Rouge Ishmael': { p: ['不吃送达的信 051 042 033 024 015 006', '吃满送达的信 114'] },
  'Haute Couture::Le Rouge King of Needleworks Heathcliff': { p: ['不吃送达的信 051 042 033 024 015 006', '吃满送达的信 114'], tip: '二技能硬币多，多留一点也可以。' },
  'Haute Couture::Le Rouge B2F Skein Nest Gregor': { p: ['吃不吃送达的信都行 006'], tip: '守备连线算用了一技能，追击算用了二技能；前两回合用守备。' },
  'The House of Spiders: The Ring Nursefather Hong Lu': { p: ['不吃送达的信 105 006', '吃满送达的信 015 114'], tip: '015 要和环指子辈一起上；想吃毛绒玩偶加成选 114。' },
  'The House of Spiders: The Ring Apprentice Faust': { p: ['不吃送达的信 015 006', '吃满送达的信 114'], tip: '留一个二技能能吃决意。' },
  // 超级中指
  'The House of Spiders: The Middle Nursefather Outis': { p: ['一般 015 006', '只吃血红鬃毛 105', '吃满送达的信 114'] },
  'The Middle Big Brother Heathcliff': { p: ['一般 015 006', '只吃送达的信 015', '只吃血红鬃毛 105', '两个都吃 114'] },
  'The House of Spiders: The Middle Apprentice Ishmael': { p: ['一般 015 006', '只吃血红鬃毛 015 105', '吃送达的信 114'] },
  'The Middle Little Brother Sinclair': { p: ['不吃送达的信 015 006', '吃满送达的信 114'] },
  'The Middle Little Sister Don Quixote': { p: ['一般 051', '吃送达的信或血红鬃毛 141'], tip: '三技能是傲慢，不主换三技能。' },
  'The Middle Little Brother Meursault': { p: ['不吃送达的信 051', '吃满送达的信 141'], tip: '三技能是暴怒，不主换三技能。' },
  'Liu Assoc. South Section 3 Yi Sang': { p: ['一般 006', '吃血红鬃毛 015', '吃满送达的信 114'] },
  'Lobotomy E.G.O::Lamp Gregor': { p: ['不吃送达的信 051 042 033 024 015 006'], tip: '二技能忧郁，多留能吃大衣回血；吃满送达的信要三个技能都留。' },
  // 绝望罗
  'Lobotomy E.G.O::The Sword Sharpened with Tears Rodion': { p: ['不吃送达的信 105 204', '吃满送达的信 114'], tip: '一技能是忧郁，建议保留。' },
  // 呼破
  'Heishou Pack - Si Branch Rodion': { p: ['一般 006', '吃决意或送达的信 114'] },
  'The Lord of Hongyuan Hong Lu': { p: ['一般 105 114 123 132', '吃满送达的信 114'], tip: '一、二技能至少留一个，全换三会丢破裂体系资格。' },
  'Night Drifter of the Drunken Palm Sinclair': { p: ['一般 006', '吃决意 105 015', '吃满送达的信 114'] },
  'Family Hierarch Candidate Ishmael': { p: ['6 人队 141 132 123 114 105', '5 人队 114 015'] },
  'Drifting Blade of Hongyuan Ryōshū': { p: ['一般 105', '吃满送达的信 114 015'], tip: '一技能是忧郁，建议保留。' },
  'Heishou Pack - Si Branch Adept Meursault': { p: ['一般 006', '吃决意 015', '吃满送达的信 114'] },
  'Heishou Pack - Si Branch Gregor': { p: ['一般 105 006', '吃满送达的信和决意 114'] },
  'Cinq Assoc. West Section 3 Meursault': { p: ['一般 105 015', '吃满送达的信 114'], tip: '一、二技能至少留一个，全换三会丢破裂体系资格。' }
};
