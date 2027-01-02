(function () {
  'use strict';

  // R260/R262：关底苦难 + 饰品综合推荐计算器（光翼展开怪等效攻等公式 + 490 图标/队伍饰品价值联合评估）
  // 官方 113 种镜牢苦难（中/英 226 键）数值对照表：[攻击等级, 拼点威力, 基础威力, 最终威力, 加算硬币威力]
  const TRIAL_DB = {"攻击等级强化I":[1,0,0,0,0],"offenselevelupi":[1,0,0,0,0],"防御等级强化":[0,0,0,0,0],"defenselevelup":[0,0,0,0,0],"受到的伤害减少强化":[0,0,0,0,0],"takelessdamage":[0,0,0,0,0],"顽强I":[0,0,0,0,0],"headstrongi":[0,0,0,0,0],"顽强II":[0,0,0,0,0],"headstrongii":[0,0,0,0,0],"强韧I":[0,0,0,0,0],"resilienti":[0,0,0,0,0],"生长I":[0,0,0,0,0],"growthi":[0,0,0,0,0],"守备技能强化":[0,0,0,0,0],"defenseskillup":[0,0,0,0,0],"攻击等级强化II":[2,0,0,0,0],"offenselevelupii":[2,0,0,0,0],"肉体强化I":[1,0,0,0,0],"bodyupi":[1,0,0,0,0],"锐利I":[1,0,0,0,0],"keeni":[1,0,0,0,0],"强韧II":[0,0,0,0,0],"resilientii":[0,0,0,0,0],"强韧III":[0,0,0,0,0],"resilientiii":[0,0,0,0,0],"生长II":[0,0,0,0,0],"growthii":[0,0,0,0,0],"锐利II":[2,0,0,0,0],"keenii":[2,0,0,0,0],"锐利III":[3,0,0,0,0],"keeniii":[3,0,0,0,0],"强韧IV":[0,0,0,0,0],"resilientiv":[0,0,0,0,0],"强韧V":[0,0,0,0,0],"resilientv":[0,0,0,0,0],"生长III":[0,0,0,0,0],"growthiii":[0,0,0,0,0],"拼点威力增幅":[0,1,0,0,0],"clashpowerboost":[0,1,0,0,0],"最终威力增幅":[0,0,0,1,0],"finalpowerboost":[0,0,0,1,0],"基础威力增幅":[0,0,1,0,0],"basepowerboost":[0,0,1,0,0],"锐利IV":[3,0,0,0,0],"keeniv":[3,0,0,0,0],"肉体强化II":[2,0,0,0,0],"bodyupii":[2,0,0,0,0],"肉体强化III":[3,0,0,0,0],"bodyupiii":[3,0,0,0,0],"生长IV":[0,0,0,0,0],"growthiv":[0,0,0,0,0],"拼点威力增强":[0,1,0,0,0],"clashpowerspurt":[0,1,0,0,0],"最终威力增强":[0,0,0,1,0],"finalpowerspurt":[0,0,0,1,0],"基础威力增强":[0,0,1,0,0],"basepowerspurt":[0,0,1,0,0],"破坏力":[0,0,0,0,1],"brutality":[0,0,0,0,1],"锐利V":[4,0,0,0,0],"keenv":[4,0,0,0,0],"肉体强化IV":[3,0,0,0,0],"bodyupiv":[3,0,0,0,0],"肉体强化V":[4,0,0,0,0],"bodyupv":[4,0,0,0,0],"生长V":[1,0,0,0,0],"growthv":[1,0,0,0,0],"拼点威力增强II":[1,1,0,0,0],"clashpowerupii":[1,1,0,0,0],"最终威力增强II":[1,0,0,1,0],"finalpowerupii":[1,0,0,1,0],"基础威力增强II":[1,0,1,0,0],"basepowerupii":[1,0,1,0,0],"破坏力II":[0,0,0,0,1],"brutalityii":[0,0,0,0,1],"锐利VI":[5,0,0,0,0],"keenvi":[5,0,0,0,0],"强韧VI":[2,0,0,0,0],"resilientvi":[2,0,0,0,0],"肉体强化VI":[5,0,0,0,0],"bodyupvi":[5,0,0,0,0],"生长VI":[2,0,0,0,0],"growthvi":[2,0,0,0,0],"拼点威力增强III":[2,1,0,0,0],"clashpowerupiii":[2,1,0,0,0],"最终威力增强III":[2,0,0,1,0],"finalpowerupiii":[2,0,0,1,0],"基础威力增强III":[2,0,1,0,0],"basepowerupiii":[2,0,1,0,0],"破坏力III":[0,0,0,0,1],"brutalityiii":[0,0,0,0,1],"锐利VII":[5,0,0,0,0],"keenvii":[5,0,0,0,0],"强韧VII":[2,0,0,0,0],"resilientvii":[2,0,0,0,0],"肉体强化VII":[5,0,0,0,0],"bodyupvii":[5,0,0,0,0],"生长VII":[2,0,0,0,0],"growthvii":[2,0,0,0,0],"拼点威力增强IV":[2,1,0,0,0],"clashpowerupiv":[2,1,0,0,0],"最终威力增强IV":[2,0,0,1,0],"finalpowerupiv":[2,0,0,1,0],"基础威力增强IV":[2,0,1,0,0],"basepowerupiv":[2,0,1,0,0],"破坏力IV":[0,0,0,0,1],"brutalityiv":[0,0,0,0,1],"锐利VIII":[6,0,0,0,0],"keenviii":[6,0,0,0,0],"强韧VIII":[3,0,0,0,0],"resilientviii":[3,0,0,0,0],"肉体强化VIII":[5,0,0,0,0],"bodyupviii":[5,0,0,0,0],"生长VIII":[3,0,0,0,0],"growthviii":[3,0,0,0,0],"拼点威力增强V":[1,2,0,0,0],"clashpowerupv":[1,2,0,0,0],"最终威力增强V":[1,0,0,2,0],"finalpowerupv":[1,0,0,2,0],"基础威力增强V":[1,0,2,0,0],"basepowerupv":[1,0,2,0,0],"破坏力V":[0,0,0,0,2],"brutalityv":[0,0,0,0,2],"锐利IX":[8,0,0,0,0],"keenix":[8,0,0,0,0],"强韧IX":[3,0,0,0,0],"resilientix":[3,0,0,0,0],"肉体强化IX":[6,0,0,0,0],"bodyupix":[6,0,0,0,0],"生长IX":[3,0,0,0,0],"growthix":[3,0,0,0,0],"拼点威力增强VI":[2,2,0,0,0],"clashpowerupvi":[2,2,0,0,0],"最终威力增强VI":[2,0,0,2,0],"finalpowerupvi":[2,0,0,2,0],"基础威力增强VI":[2,0,2,0,0],"basepowerupvi":[2,0,2,0,0],"破坏力VI":[0,0,0,0,2],"brutalityvi":[0,0,0,0,2],"锐利XII":[8,1,0,0,0],"keenxii":[8,1,0,0,0],"强韧XII":[4,1,0,0,0],"resilientxii":[4,1,0,0,0],"肉体强化XII":[6,1,0,0,0],"bodyupxii":[6,1,0,0,0],"生长XII":[3,1,0,0,0],"growthxii":[3,1,0,0,0],"拼点威力增强VII":[2,3,0,0,0],"clashpowerupvii":[2,3,0,0,0],"最终威力增强VII":[2,1,0,2,0],"finalpowerupvii":[2,1,0,2,0],"基础威力增强VII":[2,1,2,0,0],"basepowerupvii":[2,1,2,0,0],"锐利XIII":[8,0,0,0,1],"keenxiii":[8,0,0,0,1],"强韧XIII":[5,0,0,0,1],"resilientxiii":[5,0,0,0,1],"肉体强化XIII":[7,0,0,0,1],"bodyupxiii":[7,0,0,0,1],"生长XIII":[3,0,0,0,1],"growthxiii":[3,0,0,0,1],"拼点威力增强VIII":[3,2,0,0,1],"clashpowerupviii":[3,2,0,0,1],"最终威力增强VIII":[2,0,0,2,1],"finalpowerupviii":[2,0,0,2,1],"基础威力增强VIII":[2,0,2,0,1],"basepowerupviii":[2,0,2,0,1],"锐利XIV":[10,0,0,0,0],"keenxiv":[10,0,0,0,0],"强韧XIV":[5,0,0,0,0],"resilientxiv":[5,0,0,0,0],"肉体强化XIV":[8,0,0,0,0],"bodyupxiv":[8,0,0,0,0],"生长XIV":[3,0,0,0,0],"growthxiv":[3,0,0,0,0],"拼点威力增强IX":[4,2,0,0,0],"clashpowerupix":[4,2,0,0,0],"最终威力增强IX":[3,0,0,2,0],"finalpowerupix":[3,0,0,2,0],"基础威力增强IX":[3,0,2,0,0],"basepowerupix":[3,0,2,0,0],"锐利XV":[10,0,0,0,0],"keenxv":[10,0,0,0,0],"强韧XV":[5,0,0,0,0],"resilientxv":[5,0,0,0,0],"肉体强化XV":[8,0,0,0,0],"bodyupxv":[8,0,0,0,0],"生长XV":[3,0,0,0,0],"growthxv":[3,0,0,0,0],"拼点威力增强X":[4,2,0,0,0],"clashpowerupx":[4,2,0,0,0],"最终威力增强X":[3,0,0,2,0],"finalpowerupx":[3,0,0,2,0],"基础威力增强X":[3,0,2,0,0],"basepowerupx":[3,0,2,0,0],"锐利XVI":[10,0,0,0,0],"keenxvi":[10,0,0,0,0],"强韧XVI":[5,0,0,0,0],"resilientxvi":[5,0,0,0,0],"肉体强化XVI":[8,0,0,0,0],"bodyupxvi":[8,0,0,0,0],"生长XVI":[3,0,0,0,0],"growthxvi":[3,0,0,0,0],"拼点威力增强XI":[4,2,0,0,0],"clashpowerupxi":[4,2,0,0,0],"最终威力增强XI":[3,0,0,2,0],"finalpowerupxi":[3,0,0,2,0],"基础威力增强XI":[3,0,2,0,0],"basepowerupxi":[3,0,2,0,0],"衰弱":[0,0,0,0,0],"frailness":[0,0,0,0,0],"生命增幅":[0,0,0,0,0],"vitalityboost":[0,0,0,0,0],"饱腹感":[0,0,0,0,0],"indulged":[0,0,0,0,0],"糖果":[0,5,0,0,0],"candy":[0,5,0,0,0],"关于自浓于水之血中解放出来，":[0,0,0,0,0],"inwhichisrecountedtheliberationfrombloodthickerthanwater":[0,0,0,0,0],"关于无法自浓于水之血中解放，":[0,0,0,0,0],"inwhichisrecountedthethralldomtobloodthickerthanwater.":[0,0,0,0,0],"我孩子的同伴们啊":[0,1,0,0,0],"ocompatriotsofmydearchild":[0,1,0,0,0],"代替我，与那孩子一同追寻梦想吧":[0,2,0,0,0],"dreamherdreamtogetherinmystead":[0,2,0,0,0],"备用糖果":[0,0,0,0,0],"backupcandy":[0,0,0,0,0],"饥饿":[0,0,0,0,0],"hunger":[0,0,0,0,0],"光辉的饱腹感":[0,0,0,0,0],"incandescentindulgence":[0,0,0,0,0]};

  // Tier-1 无视苦难必拿（即便绑定硬币威力+2也拿，已持有不触发）
  const TIER1_ALWAYS = new Set(['枷锁', '月之记忆', '山茶花枝', '破碎的眼镜']);
  const TIER1_SOLO_ONLY = new Set(['紧急授予型搜查官徽章']);
  // Tier-2 强力卡包专属通用（除非绑定硬币威力+2，否则高优先，已持有不触发）
  const TIER2_STRONG = new Set(['虚假的光相', '又小又可能很坏的玩偶', '白瓷砚滴', '缘分碎片']);
  // 高价值经济/运营饰品
  const ECON_GIFTS = new Set(['招财猫', '黄金瓮', '金瓮', '贪婪的印章', '信用证', '会员卡', '染血的钱袋', '返利礼券', '名片', '祝愿之石', '经济舱折扣券']);

  const normZh = s => String(s || '').replace(/[\s\u3000·•.,，。:：;；!！?？「」『』【】()（）\[\]]+/g, '');
  const normEn = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const isEffectLikeLine = s => /体力|上限|造成|伤害|防御等级|防诣|防级|攻击等级\s*[+＋\d]|拼点威力\s*[+＋\d]|基础威力\s*[+＋\d]|最终威力\s*[+＋\d]|硬币威力\s*[+＋\-\d]|Max\s*HP|Damage|Defense\s*Level|Offense\s*Level\s*\+/i.test(String(s || '').replace(/\s+/g, ''));

  function lookupTrialDb(titleRaw) {
    if (!titleRaw) return null;
    const raw = String(titleRaw).replace(/\s+/g, '');
    if (isEffectLikeLine(raw)) return null;
    const cleaned = raw
      .replace(/^[、，,.·•+＋\-\s]+/, '')
      .replace(/追?加?的?[苦葫叾]难?/g, '')
      .replace(/敌方等级增加/g, '')
      .replace(/^[+＋]?\d+/, '')
      .replace(/^[飞一二三四五六七八九十、，,.]+(?=[拼锐强破肉生基最攻防守])/, '');
    if (!cleaned) return null;
    if (TRIAL_DB[cleaned]) return { name: cleaned, stats: TRIAL_DB[cleaned] };
    // 容错「拼点威力张V -> 拼点威力增强V」等中间 1~2 字模糊但前缀+罗马数字明确的情况
    const rm = cleaned.match(/^(拼点威力|基础威力|最终威力).{1,2}([IVX]{1,4})$/i);
    if (rm) {
      const cand = rm[1] + '增强' + rm[2].toUpperCase();
      if (TRIAL_DB[cand]) return { name: cand, stats: TRIAL_DB[cand] };
    }
    const low = normEn(cleaned);
    if (low && TRIAL_DB[low]) return { name: titleRaw.trim(), stats: TRIAL_DB[low] };
    let best = null, bestLen = 0;
    for (const k of Object.keys(TRIAL_DB)) {
      if (k.length < 3) continue;
      if (cleaned.includes(k) && k.length > bestLen) {
        best = { name: k, stats: TRIAL_DB[k] };
        bestLen = k.length;
      } else if (low && /^[a-z0-9]+$/.test(k) && low.includes(k) && k.length > bestLen) {
        best = { name: titleRaw.trim(), stats: TRIAL_DB[k] };
        bestLen = k.length;
      }
    }
    return best;
  }

  function synthesizeTrialName(offLv, clash, base, finalP, coin, rawText, isEn) {
    const ns = String(rawText || '').replace(/\s+/g, '');
    if (coin >= 2) return isEn ? 'Destructive Power' : '破坏力';
    if (coin === 1 && clash === 0 && offLv === 0) return isEn ? 'Destructive Power' : '破坏力';
    if (clash > 0 && offLv === 0 && coin === 0) return isEn ? 'Clash Power Boost' : '拼点威力增幅';
    if (clash > 0) return isEn ? 'Clash Power Up' : '拼点威力增强';
    if (finalP > 0 && offLv === 0) return isEn ? 'Final Power Boost' : '最终威力增幅';
    if (finalP > 0) return isEn ? 'Final Power Up' : '最终威力增强';
    if (base > 0 && offLv === 0) return isEn ? 'Base Power Boost' : '基础威力增幅';
    if (base > 0) return isEn ? 'Base Power Up' : '基础威力增强';
    if (offLv > 0) {
      if (/防御|防级|防诣|Defense/i.test(ns)) return isEn ? 'Resilient / Body Up' : '肉体强化 / 强韧';
      return isEn ? 'Keen (Offense Up)' : '锐利';
    }
    if (/守备|DefenseSkill/i.test(ns)) return isEn ? 'Defense Skill Up' : '守备技能强化';
    if (/防御|防级|防诣|Defense/i.test(ns)) return isEn ? 'Resilient' : '强韧';
    if (/体力|MaxHP/i.test(ns)) return isEn ? 'Growth' : '生长';
    return isEn ? 'Mounting Trial' : '苦难';
  }

  function parseTrialStats(text, titleHint, isEn) {
    const raw = String(text || '');
    const clean = raw
      .replace(/守备技能最终威力[^，,。\n]*/g, '')
      .replace(/Defense\s*Skill\s*Final\s*Power[^,.\n]*/gi, '')
      .replace(/减算硬币威[力]?[^，,。\n]*/g, '')
      .replace(/Minus\s*Coin\s*Power[^,.\n]*/gi, '');
    const ns = clean.replace(/\s+/g, '');

    const pickNum = (reZh, reEn) => {
      const m1 = ns.match(reZh);
      if (m1) return Number(m1[1] || m1[2]) || 0;
      const m2 = clean.match(reEn);
      return m2 ? (Number(m2[1]) || 0) : 0;
    };

    let offLv = pickNum(/攻?击(?:等[级]?)?[+＋加十](\d+)|攻?击等[级]?(\d+)/, /Offense\s*Level\s*\+?\s*(\d+)/i);
    const guess = [false, false, false, false, false]; // R303：只看到“基础威力”、没看到数字时先当 1，但要记着这是猜的
    let clash = pickNum(/拼点(?:威[力]?)?[+＋加十](\d+)|拼点威[力]?(\d+)/, /Clash\s*Power\s*\+?\s*(\d+)/i);
    if (!clash && /拼点威力/.test(ns) && !/拼点威力降低/.test(ns)) { clash = 1; guess[1] = true; }
    let base = pickNum(/基础(?:威[力]?)?[+＋加十](\d+)|基础威[力]?(\d+)/, /Base\s*Power\s*\+?\s*(\d+)/i);
    if (!base && /基础威力/.test(ns)) { base = 1; guess[2] = true; }
    let finalP = pickNum(/最终(?:威[力]?)?[+＋加十](\d+)|最终威[力]?(\d+)/, /Final\s*Power\s*\+?\s*(\d+)/i);
    if (!finalP && /最终威力/.test(ns)) { finalP = 1; guess[3] = true; }
    let coin = pickNum(/(?:加算)?硬币(?:威[力]?)?[+＋加十](\d+)|(?:加算)?硬币威[力]?(\d+)/, /(?:Plus\s*)?Coin\s*Power\s*\+?\s*(\d+)/i);

    const safeHint = isEffectLikeLine(titleHint) ? '' : String(titleHint || '');
    const dbHit = lookupTrialDb(safeHint);
    let trialName = safeHint.replace(/\s+/g, '').replace(/^[、，,.·•+＋\d]+/, '').replace(/^飞(?=[拼锐强破肉生基最攻防守])/, '').trim();
    if (dbHit) {
      const [dOff, dClash, dBase, dFinal, dCoin] = dbHit.stats;
      const parsedAny = (offLv + clash + base + finalP + coin) > 0;
      if (!parsedAny) {
        offLv = dOff; clash = dClash; base = dBase; finalP = dFinal; coin = dCoin;
      } else {
        if (dOff > offLv) offLv = dOff;
        if (dClash > clash) clash = dClash;
        if (dBase > base) base = dBase;
        if (dFinal > finalP) finalP = dFinal;
        if (dCoin > coin) coin = dCoin;
      }
      trialName = dbHit.name;
    } else {
      // 严禁把效果正文或英文噪点（如 tfiU%i）当作苦难标题
      const validTitle = /[拼锐强破肉生基最攻防守]/.test(trialName) || /\b(?:Keen|Resilient|Clash|Base|Final|Coin|Body|Growth)\b/i.test(safeHint);
      if (!trialName || trialName.length > 11 || isEffectLikeLine(trialName) || !validTitle) {
        trialName = synthesizeTrialName(offLv, clash, base, finalP, coin, raw, !!isEn);
      } else if (/^破坏/.test(trialName)) trialName = '破坏力';
      else if (/^强韧/.test(trialName)) trialName = '强韧';
      else if (/^锐利/.test(trialName)) trialName = '锐利';
      else if (/增幅/.test(trialName) && clash > 0) trialName = '拼点威力增幅';
      else if (/^拼点威力/.test(trialName)) trialName = '拼点威力增强';
      else if (/^基础威力/.test(trialName)) trialName = '基础威力增强';
      else if (/^最终威力/.test(trialName)) trialName = '最终威力增强';
    }

    return {
      trialName,
      guess,
      offLv,
      clash,
      base,
      final: finalP,
      coin,
      parsed: (offLv + clash + base + finalP + coin) > 0 || !!dbHit || /防御等级|防诣|防级/.test(ns) || (/生长|Growth/i.test(safeHint) && /体力上限|Max\s*HP/i.test(clean.replace(/\s+/g, ' ').replace(/([\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '$1'))) || /Defense\s*Level/i.test(clean), // R263：只读到“体力上限”不算看清，免得漏掉攻击等级却被当成最安全
    };
  }

  // R263：同一张卡读两遍，再用苦难名字和对照表核对；对不上就算没看清，不拿来推荐
  const TRIAL_FAMILY = [[/拼点/, '拼点威力'], [/基础|基石/, '基础威力'], [/最终/, '最终威力'], [/[锐鋭]利/, '锐利'], [/肉体/, '肉体强化'], [/强[韧靭]/, '强韧'], [/生长/, '生长'], [/破坏/, '破坏力'], [/[顽頑顼]强|headstrong/i, '顽强'], [/伤害减少|takeless/i, '受到的伤害减少强化'], [/守备技能强|defenseskillup/i, '守备技能强化'], [/防御等级强|defenselevelup/i, '防御等级强化'], [/攻击等级强/, '攻击等级强化']];
  // R269：这几类完全不加攻击等级和威力（作者：防等、血量、伤害提升可以直接无视），认出名字就算看清
  const ZERO_FAMILY = new Set(['顽强', '受到的伤害减少强化', '守备技能强化', '防御等级强化']);
  const FAMILY_FIELD = { 拼点威力: 1, 基础威力: 2, 最终威力: 3, 破坏力: 4 };
  const fixOcr = t => String(t || '').replace(/\s*[·•．]\s*(?=\d)/g, m => (/．/.test(m) ? '.' : '+')).replace(/(\d)\s*[.．]\s*(\d)/g, '$1.$2');
  // R303（用户 2027-01-01）：苦难名字后面的 XI、XVI 直接比字形。Windows 读字常把 XI 读成“刈”或漏掉，
  // 而名字＋数字就能在对照表里查到全部数值。把每个可能的名字画出来和画面上的标题条比，最像且领先才用
  const TW = 300, TH = 44, EM = 26.5, tplCache = new Map();
  const TITLE_KEYS = Object.keys(TRIAL_DB).filter(k => /^[\u4e00-\u9fff]+[IVX]*$/.test(k) && k.length < 16);
  const inkOf = d => { const g = new Float32Array(d.length / 4); for (let i = 0; i < g.length; i++) g[i] = Math.min(d[i * 4], d[i * 4 + 1] * 1.15, d[i * 4 + 2] * 1.6); return g; };
  const soften = a => { const g = new Float32Array(a.length), H = a.length / TW; for (let y = 1; y < H - 1; y++) for (let q = 1; q < TW - 1; q++) { const k = y * TW + q; g[k] = (a[k] * 4 + (a[k - 1] + a[k + 1] + a[k - TW] + a[k + TW]) * 2 + a[k - TW - 1] + a[k - TW + 1] + a[k + TW - 1] + a[k + TW + 1]) / 16; } return g; };
  function titleTpl(name) {
    let t = tplCache.get(name); if (t) return t;
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, TW, TH); x.fillStyle = '#fff';
    const [, zh, num] = name.match(/^(.*?)([IVX]*)$/), a = zh.length * EM;
    x.font = `bold ${EM}px "Microsoft YaHei","Noto Sans SC",sans-serif`;
    for (let i = 0; i < zh.length; i++) x.fillText(zh[i], 20 + i * EM, 32);
    x.font = `bold ${EM}px Arial,sans-serif`; x.fillText(num, 20 + a, 31.5);
    const w = Math.ceil(a + x.measureText(num).width), g = soften(inkOf(x.getImageData(0, 0, TW, TH).data));
    tplCache.set(name, t = { g, w, a }); return t;
  }
  // 两块图有多像（-1～1）：模板从 (x0,8) 到 (x1,38)，画面挪 (dx,dy)
  function likeness(g, P, x0, x1, dx, dy, step) {
    const H = P.length / TW; let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let y = 8; y < 38; y += step) {
      const yy = y + dy; if (yy < 0 || yy >= H) continue;
      for (let x = x0; x < x1; x += step) { const X = x + dx, A = x < TW ? g[y * TW + x] : 0, B = X >= 0 && X < TW ? P[yy * TW + X] : 0; n++; sa += A; sb += B; saa += A * A; sbb += B * B; sab += A * B; }
    }
    return (sab - sa * sb / n) / Math.sqrt((saa - sa * sa / n) * (sbb - sb * sb / n) || 1);
  }
  // rgba：300×96 的标题条。卡片位置可能差二十像素，先拿名字（不带数字）找到它在哪，再在那附近比带数字的
  function matchTitle(rgba, fam) {
    const P = soften(inkOf(rgba)), H = P.length / TW, at = new Map();
    const find = word => {
      let p = at.get(word); if (p) return p;
      const { g, w } = titleTpl(word), x1 = Math.min(TW, 22 + w); p = { s: -1, dx: 0, dy: 0 };
      const tryAt = (dx, dy, st) => { const s = likeness(g, P, 17, x1, dx, dy, st); if (s > p.s) p = { s, dx, dy }; };
      for (let dy = -6; dy <= H - 36; dy += 2) for (let dx = -14; dx <= TW - x1; dx += 2) tryAt(dx, dy, 3);
      const { dx: X, dy: Y } = p; p = { s: -1 };
      for (let dy = Y - 1; dy <= Y + 1; dy++) for (let dx = X - 1; dx <= X + 1; dx++) tryAt(dx, dy, 1);
      p.h = likeness(g, P, 17, Math.min(w + 20, 20 + 2 * EM | 0), p.dx, p.dy, 1); // 头两个字（拼点、基础、最终）像不像
      at.set(word, p); return p;
    };
    return TITLE_KEYS.filter(k => !fam || k.startsWith(fam)).map(name => {
      const { g, w, a } = titleTpl(name), p = find(name.replace(/[IVX]+$/, '')), x1 = Math.min(TW, 28 + w); let b = { s: -1 };
      for (let dy = p.dy - 1; dy <= p.dy + 1; dy++) for (let dx = p.dx - 2; dx <= p.dx + 2; dx++) { const s = likeness(g, P, 14, x1, dx, dy, 2); if (s > b.s) b = { s, dx, dy }; }
      const nx = Math.round(20 + a) - 3, t = likeness(g, P, nx, nx + 78, b.dx, b.dy, 1); // 再单看数字那一截
      return { name, v: TRIAL_DB[name], s: b.s, t, sum: b.s + t + p.h };
    }).sort((p, q) => q.sum - p.sum);
  }
  // 读到的数值和比字形的结果互相核对。v：读到的数值（没读到的是 0）；both：两遍读到的一样
  // said：读字读出来的名字（带数字），两边说法一样就加点分
  function settleTitle(rgba, fam, v, both, vec, said) {
    const all = matchTitle(rgba, fam).map(c => (said.includes(c.name) ? { ...c, sum: c.sum + 0.08 } : c)).sort((p, q) => q.sum - p.sum), eq = (a, b) => a.every((n, i) => n === b[i]), fits = c => v.every((n, i) => !n || n === c.v[i]);
    const good = (L, s) => { const a = L[0]; if (!a || a.s < s || a.t < 0.66) return null; const n = L.find(c => c !== a), d = L.find(c => !eq(c.v, a.v)); return { ...a, lead: n ? a.sum - n.sum : 1, leadV: d ? a.sum - d.sum : 1 }; };
    const free = good(all, fam ? 0.72 : 0.78), fit = good(all.filter(fits), 0.7);
    if (vec) { const h = good(all.filter(c => eq(c.v, vec)), 0.7); return h && h.lead >= 0.04 && all[0].sum - h.sum < 0.03 ? { name: h.name, vec } : free && !both && free.lead >= 0.12 && !eq(free.v, vec) ? { name: free.name, vec: free.v } : null; }
    if (free && free.leadV >= 0.06 && (fits(free) || (!both && free.lead >= 0.12))) return { name: free.lead >= 0.04 ? free.name : '', vec: free.v };
    if (fit && v.some(Boolean) && fit.leadV >= 0.05 && all[0].sum - fit.sum < 0.05) return { name: fit.lead >= 0.04 ? fit.name : '', vec: fit.v };
    return null;
  }

  function readTrialCard(passes, isEn, title) {
    // R269：补读过的卡有三遍以上，两两核对，哪一对看清了用哪一对
    if ((passes || []).length > 2) {
      let r0 = null;
      for (let i = 0; i < passes.length; i++) for (let j = i + 1; j < passes.length; j++) {
        const r = readTrialCard([passes[i], passes[j]], isEn, title);
        if (r.stats.parsed) return r;
        if (!r0 || (!r0.lv && r.lv)) r0 = r;
      }
      return r0;
    }
    const reads = (passes || []).map(lines => {
      const rows = [...lines].sort((a, b) => (a.y || 0) - (b.y || 0)).map(l => fixOcr(l.text));
      const flat = rows.map(r => r.replace(/\s+/g, ''));
      const bodyAt = flat.findIndex(r => /[+＋]\d|等级[+＋]?\d/.test(r) && isEffectLikeLine(r));
      const head = flat.slice(0, bodyAt < 0 ? flat.length : bodyAt).filter(r => !/^追?加?的|敌方等级/.test(r));
      const fam = (TRIAL_FAMILY.find(([re]) => head.some(r => re.test(r))) || [])[1] || '';
      const title = head.find(r => TRIAL_FAMILY.some(([re]) => re.test(r))) || rows.find(r => lookupTrialDb(r)) || '';
      // R269：暗的画面上常见的错字先改回来（荨级→等级、等级巧→等级+5、拼点力→拼点威力）
      const body = (bodyAt < 0 ? rows : rows.slice(bodyAt)).join(' ').replace(/([\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])/g, '$1')
        .replace(/攻[击壬山冚]?[等荨諄寺]*[级趿緩]/g, '攻击等级').replace(/等级\s*巧/g, '等级+5').replace(/(拼点|基础|最终)[^，,+＋\d]{0,2}力/g, '$1威力');
      const lv = flat.map(r => (r.match(/^[+＋]([1-3])$/) || [])[1]).find(Boolean);
      // 只看正文里的数字，标题另外核对
      const st = parseTrialStats(body, '', isEn);
      const flatBody = body.replace(/\s+/g, '');
      // 低层的生长 / 强韧只加体力和防御：正文读到这些、又完全没有攻击或威力字样，才算 0
      const calm = bodyAt >= 0 && /体力上限|防御等级/.test(flatBody) && !/攻|击|威力|硬币/.test(flatBody);
      return { fam, title, calm, body: flatBody, lv: Number(lv) || 0, st, v: [st.offLv, st.clash, st.base, st.final, st.coin] };
    });
    const a = reads[0], b = reads[1] || a;
    const fam = a.fam || b.fam;
    const v = a.v.map((n, i) => Math.max(n, b.v[i]));
    const same = a.v.every((n, i) => n === b.v[i]) && a.st.parsed && b.st.parsed;
    const any = v.some(Boolean);
    const zhKeys = Object.keys(TRIAL_DB).filter(k => /[\u4e00-\u9fff]/.test(k));
    const pool = fam ? zhKeys.filter(k => k.startsWith(fam)) : zhKeys;
    const eq = (x, y) => x.every((n, i) => n === y[i]);
    let vec = null;
    if (pool.some(k => eq(TRIAL_DB[k], v)) && (any || same)) vec = v;
    else if (same && any && (!fam || !FAMILY_FIELD[fam] || v[FAMILY_FIELD[fam]] > 0)) vec = v;
    else if (fam && any) {
      const cand = new Set(pool.filter(k => TRIAL_DB[k].every((n, i) => !v[i] || n === v[i])).map(k => TRIAL_DB[k].join()));
      if (cand.size === 1) vec = [...cand][0].split(',').map(Number);
    }
    const dmgOnly = r => /受到的?伤害/.test(r.body) && !/攻击|威力|硬币|等级[+＋]?\d|体力/.test(r.body);
    if (!vec && !any && (ZERO_FAMILY.has(fam) || (!fam && (dmgOnly(a) || dmgOnly(b))))) vec = v;
    if (!vec && !any && (fam === '生长' || fam === '强韧') && a.calm && b.calm) vec = v;
    // 英文版没有中文名字可核对：两遍里读到数值就用
    if (!vec && isEn && any) vec = v;
    // R269：写着“攻击等级”却没读到数字，不能当 0，算没看清
    const roman = r => { const t = r.title.replace(/^[^\u4e00-\u9fff]+/, '').replace(/刈/g, 'XI').replace(/[xX×]/g, 'X').replace(/[vV]/g, 'V').replace(/[《丨|lｌ]/g, 'I').replace(/\s+/g, ''); return TRIAL_DB[t] ? t : ''; };
    const atkSeen = /攻/.test(a.body) || /攻/.test(b.body);
    if (vec && !vec[0] && atkSeen) vec = null;
    if (vec && !vec.some(Boolean) && /拼点|基础威力|最终威力|硬币/.test((a.body + b.body).replace(/守备技能的?最终威力/g, ''))) vec = null;
    const ta = roman(a);
    if (!vec && ta && ta === roman(b) && !(atkSeen && !TRIAL_DB[ta][0]) && TRIAL_DB[ta].every((n, i) => !v[i] || v[i] === n)) vec = TRIAL_DB[ta].slice();
    // R303：名字＋数字比字形，和读到的数值互相核对
    const sure = v.map((n, i) => n && ![a, b].some(r => r.v[i] === n && !r.st.guess[i]) ? 0 : n); // 猜的不算读到
    if (vec && !isEn && sure.some((n, i) => n !== v[i])) vec = null;
    const hit = title && !isEn ? settleTitle(title, fam, sure, same, vec, [roman(a), roman(b)]) : null;
    if (hit) vec = hit.vec.slice();
    const raw = (a.title || b.title).replace(/^[^\u4e00-\u9fffA-Za-z]+/, '').replace(/\)\(/g, 'X').replace(/[xX×]/g, 'X').replace(/[vV]/g, 'V').replace(/刈/g, 'XI').replace(/[《丨|lｌ]/g, 'I');
    const m = raw.match(/^([\u4e00-\u9fff]+)([IVX]*)/);
    // R292：读字会把罗马数字认成汉字（IX→以），名字只留已知的部分；数字换回来后和数值对得上才显示
    const nameOf = t => {
      const word = fam + ((t.slice(fam.length).match(/^增[强幅]/) || [])[0] || '');
      const num = t.slice(word.length).replace(/以/g, 'IX').replace(/^[^IVX]+/, '').match(/^[IVX]*/)[0];
      return word + (num && vec && zhKeys.includes(word + num) && eq(TRIAL_DB[word + num], vec) ? num : '');
    };
    let name = fam ? (raw.startsWith(fam) && m ? nameOf(raw) : fam) : '';
    if (hit?.name) name = hit.name;
    if (vec && !name) name = synthesizeTrialName(...vec, '', isEn);
    const [offLv, clash, base, final, coin] = vec || [0, 0, 0, 0, 0];
    return { lv: a.lv || b.lv, stats: { trialName: name || (isEn ? 'Mounting Trial' : '苦难'), offLv, clash, base, final, coin, parsed: !!vec } };
  }

  function cleanGiftOcrNoise(rawText) {
    return String(rawText || '')
      .replace(/已持有|获得E\.?G\.?O?饰品|获得EG[O0]?[饰筛鳝]品|[üuUiI14]*E\s*G\s*[O0]?\s*[饰筛鳝]品|E\.?G\.?O?\s*Gift|Owned|Obtain/gi, '')
      .trim();
  }

  function matchGiftNameDetailed(rawText, catalog) {
    const stripped = cleanGiftOcrNoise(rawText);
    const cleanZh = normZh(stripped).replace(/^[IVX1l|]+$/i, '');
    const cleanEn = normEn(stripped).replace(/^(?:i|ii|iii|iv|v)$/i, '');
    if (!cleanZh && !cleanEn) return { cn: '', score: 0 };
    const list = Array.isArray(catalog) ? catalog : [];
    for (const item of list) {
      if (cleanZh && item.zhNorm === cleanZh) return { cn: item.cn, score: 1.0 };
      if (cleanEn && item.enNorm && item.enNorm === cleanEn) return { cn: item.cn, score: 1.0 };
    }
    let bestCn = '', bestScore = 0;
    for (const item of list) {
      if (cleanZh && cleanZh.length >= 2 && item.zhNorm) {
        if (item.zhNorm.includes(cleanZh)) {
          const sc = Math.min(0.96, cleanZh.length / item.zhNorm.length + 0.35);
          if (sc > bestScore) { bestScore = sc; bestCn = item.cn; }
          continue;
        }
        if (cleanZh.includes(item.zhNorm) && item.zhNorm.length >= 2) {
          const sc = Math.min(0.92, item.zhNorm.length / cleanZh.length + 0.30);
          if (sc > bestScore) { bestScore = sc; bestCn = item.cn; }
          continue;
        }
        let hit = 0;
        for (const ch of cleanZh) if (item.zhNorm.includes(ch)) hit++;
        const prec = hit / cleanZh.length;
        const rec = hit / item.zhNorm.length;
        const f1 = (prec + rec) ? (2 * prec * rec) / (prec + rec) : 0;
        if (hit >= 2 && f1 >= 0.68 && f1 > bestScore) { bestScore = f1; bestCn = item.cn; }
      }
      if (cleanEn && cleanEn.length >= 4 && item.enNorm) {
        if (item.enNorm.includes(cleanEn) || cleanEn.includes(item.enNorm)) {
          const sc = Math.min(0.94, Math.min(cleanEn.length, item.enNorm.length) / Math.max(cleanEn.length, item.enNorm.length) + 0.25);
          if (sc > bestScore) { bestScore = sc; bestCn = item.cn; }
        }
      }
    }
    return bestScore >= 0.68 ? { cn: bestCn, score: bestScore } : { cn: '', score: 0 };
  }

  // R269：名字、图标、效果文字三样合起来认。单独一样不够准时，用另外两样来确认
  const bigrams = s => { const z = String(s || '').replace(/[^\u4e00-\u9fff]/g, ''), o = new Set(); for (let i = 0; i < z.length - 1; i++) o.add(z.slice(i, i + 2)); return o; };
  function lcsRate(a, b) {
    if (!a || !b) return 0;
    let p = new Array(b.length + 1).fill(0);
    for (let i = 1; i <= a.length; i++) { const q = [0]; for (let j = 1; j <= b.length; j++) q[j] = a[i - 1] === b[j - 1] ? p[j - 1] + 1 : Math.max(p[j], q[j - 1]); p = q; }
    return 2 * p[b.length] / (a.length + b.length);
  }
  function resolveGift(icon, texts, desc, catalog) {
    const list = Array.isArray(catalog) ? catalog : [];
    if (!list.length) return '';
    if (!list.df) { list.df = new Map(); for (const it of list) { it.bi = bigrams(it.effect); for (const g of it.bi) list.df.set(g, (list.df.get(g) || 0) + 1); } }
    const names = (texts || []).map(t => normZh(cleanGiftOcrNoise(t)).replace(/[^\u4e00-\u9fff]/g, '')).filter(t => t.length >= 2);
    const top = new Map((icon?.top || []).map(x => [x.name, x.score]));
    if (icon?.name && !top.has(icon.name)) top.set(icon.name, icon.score);
    const dg = bigrams(desc);
    let all = 0; for (const g of dg) if (list.df.has(g)) all += 1 / list.df.get(g);
    let best = null, second = 0;
    for (const it of list) {
      const t = Math.max(0, ...names.map(n => lcsRate(n, it.zhNorm)));
      const i = Math.max(0, Math.min(1, ((top.get(it.cn) || 0) - 0.55) / 0.3));
      let d = 0; if (dg.size >= 8 && all) { for (const g of dg) if (it.bi.has(g)) d += 1 / list.df.get(g); d /= all; }
      const sum = t + i * 0.8 + d * 1.1;
      if (!best || sum > best.sum) { if (best) second = best.sum; best = { cn: it.cn, sum, t, i, d }; } else if (sum > second) second = sum;
    }
    return best && best.sum >= 0.8 && best.sum - second >= 0.18 ? best.cn : '';
  }

  function matchGiftName(rawText, catalog) {
    return matchGiftNameDetailed(rawText, catalog).cn;
  }

  function buildGiftCatalog(kbMap, enGiftMap) {
    const fx = {}; // 饰品效果文字（资料库按英文名存，这里按中文名取）
    for (const g of Object.values(window.MD_KB_GIFTS || {})) if (g?.cn) fx[g.cn] = g.effect || '';
    const out = [];
    const seen = new Set();
    const add = (cn, en) => {
      if (!cn || seen.has(cn)) return;
      seen.add(cn);
      out.push({ cn, zhNorm: normZh(cn), enNorm: en ? normEn(en) : '', effect: fx[cn] || '' });
    };
    if (kbMap && typeof kbMap === 'object') {
      for (const cn of Object.keys(kbMap)) add(cn, enGiftMap?.[cn] || '');
    }
    if (enGiftMap && typeof enGiftMap === 'object') {
      for (const [cn, en] of Object.entries(enGiftMap)) add(cn, en);
    }
    return out;
  }

  function formatBreakdown(card, isEn) {
    const parts = [];
    parts.push(isEn ? ('Lv+' + card.enemyLv) : (card.enemyLv + '级'));
    if (card.clash) parts.push(isEn ? ('Clash+' + card.clash + '×3') : (card.clash + '拼点×3'));
    if (card.base) parts.push(isEn ? ('Base+' + card.base + '×3') : (card.base + '基础×3'));
    if (card.final) parts.push(isEn ? ('Final+' + card.final + '×3') : (card.final + '最终×3'));
    if (card.offLv) parts.push(isEn ? ('Off+' + card.offLv) : (card.offLv + '攻等'));
    const eq = isEn ? ('Eq ' + card.eqOff) : ('等效 ' + card.eqOff);
    let out = parts.join(' + ') + ' = ' + eq;
    if (card.coin >= 2) out += isEn ? (' · Coin +' + card.coin + ' (Avoid)') : (' · 硬币威力+' + card.coin + '（避坑）');
    else if (card.coin === 1) out += isEn ? ' · Coin +1' : ' · 硬币威力+1';
    return out;
  }

  function romanTier(n) {
    const v = Number(n) || 0;
    return v === 5 ? 'V' : v === 4 ? 'IV' : v === 3 ? 'III' : v === 2 ? 'II' : v === 1 ? 'I' : '';
  }

  // R262：综合「关底苦难等效攻等 + 未持有饰品实际价值」的联合推荐算法
  function evaluateTrials(cardsInput, ctx) {
    const c = ctx || {};
    const floor = Number(c.floor) || 0;
    const isSolo = !!c.isSolo;
    const isEn = !!c.isEn;
    const ownedSet = c.ownedSet instanceof Set ? c.ownedSet : new Set(c.ownedSet || []);
    const coreSet = c.coreSet instanceof Set ? c.coreSet : new Set(c.coreSet || []);
    const goalSet = c.goalSet instanceof Set ? c.goalSet : new Set(c.goalSet || []);
    const optSet = c.optSet instanceof Set ? c.optSet : new Set(c.optSet || []);
    const skipSet = c.skipSet instanceof Set ? c.skipSet : new Set(c.skipSet || []);
    const tierMap = c.tierMap && typeof c.tierMap === 'object' ? c.tierMap : {};
    const fuseReadyFn = typeof c.fuseReadyFn === 'function' ? c.fuseReadyFn : () => '';
    const pickCount = Math.max(1, Math.min(cardsInput.length || 1, Number(c.pickCount) || (cardsInput.length >= 4 ? 2 : 1)));
    const earlyFloor = floor >= 1 && floor <= 2;

    const cards = (cardsInput || []).map((raw, idx) => {
      const stats = raw.stats || parseTrialStats(raw.trialText || '', raw.trialTitle || '', isEn);
      const enemyLv = Math.max(1, Math.min(5, Number(raw.enemyLv) || 1));
      const offLv = Number(raw.offLv ?? stats.offLv) || 0;
      const clash = Number(raw.clash ?? stats.clash) || 0;
      const base = Number(raw.base ?? stats.base) || 0;
      const finalP = Number(raw.final ?? stats.final) || 0;
      const coin = Number(raw.coin ?? stats.coin) || 0;
      const eqOff = enemyLv + offLv + 3 * (clash + base + finalP);
      const avoid = coin >= 2;
      const effPressure = eqOff + (coin >= 2 ? 40 : coin === 1 ? 4.5 : 0);
      // 同等效攻等优先级（从安全到危险）：拼点威力 > 攻等提升 >= 基础威力 ≈ 最终威力
      const tieDanger = clash * -0.30 + base * 0.25 + finalP * 0.28 + coin * 0.60;

      const gift = raw.gift || '';
      const owned = !!(raw.owned || (gift && ownedSet.has(gift)));
      const giftTier = gift ? (Number(tierMap[gift]) || 0) : 0;
      const fuseOut = (!owned && gift) ? (fuseReadyFn(gift) || '') : '';
      const isSkip = !owned && gift && skipSet.has(gift);
      const isTier1 = !owned && gift && (TIER1_ALWAYS.has(gift) || (isSolo && TIER1_SOLO_ONLY.has(gift)));
      const isTier2 = !owned && gift && !isTier1 && TIER2_STRONG.has(gift);
      const isCoreS = !owned && gift && coreSet.has(gift);
      const isGoalA = !owned && gift && goalSet.has(gift);
      const isOptB = !owned && gift && optSet.has(gift);
      const isEcon = !owned && gift && ECON_GIFTS.has(gift);

      // 硬性覆盖档位（Tier-1 无视一切苦难；Tier-2 / 买完即合 在非硬币+2 时强力优先）
      let overrideTier = 0;
      let giftReason = '';
      let giftTag = '';
      let giftCredit = 0; // 抵扣等效攻等的饰品价值分（越高越值得多承担少量攻等去拿未持有好饰品）

      if (owned) {
        giftTag = isEn ? 'Owned' : '已持有';
        giftCredit = 0;
      } else if (isTier1) {
        overrideTier = 3;
        giftReason = isEn ? 'Must-pick gift (ignore trial)' : '无视苦难必拿';
        giftTag = giftReason;
        giftCredit = 15;
      } else if ((isTier2 || fuseOut) && !avoid) {
        overrideTier = 2;
        giftReason = fuseOut
          ? (isEn ? ('Fuses ' + fuseOut) : ('拿完即合 ' + fuseOut))
          : (isEn ? 'Top pack gift' : '强力专属优先');
        giftTag = giftReason;
        giftCredit = 8;
      } else if (isSkip) {
        giftTag = isEn ? 'Skip for team' : '本队不拿';
        giftCredit = -0.6;
      } else if (isCoreS) {
        giftTag = isEn ? 'Core S (Unowned)' : '本队核心 S';
        giftReason = giftTag;
        giftCredit = earlyFloor ? 5.0 : 2.8;
        if (earlyFloor && !avoid) overrideTier = 1;
      } else if (isEcon && (earlyFloor || floor <= 7)) {
        giftTag = isEn ? 'Econ Gift' : '经济运营';
        giftReason = giftTag;
        giftCredit = earlyFloor ? 4.0 : 1.5;
        if (earlyFloor && !avoid) overrideTier = 1;
      } else if (isGoalA) {
        giftTag = isEn ? 'Goal A (Unowned)' : '本队目标 A';
        giftReason = giftTag;
        giftCredit = earlyFloor ? 3.2 : 1.6;
        if (earlyFloor && !avoid) overrideTier = 1;
      } else if (giftTier >= 3) {
        const rt = romanTier(giftTier);
        giftTag = isEn ? ('Unowned Tier ' + rt) : ('未持有 · ' + rt + '级');
        giftCredit = earlyFloor ? 2.4 : (giftTier >= 4 ? 1.5 : 1.15);
      } else if (isOptB) {
        giftTag = isEn ? 'Optional B' : '未持有 · 随缘B';
        giftCredit = earlyFloor ? 1.6 : 0.7;
      } else if (gift) {
        const rt = romanTier(giftTier);
        giftTag = isEn ? ('Unowned' + (rt ? ' ' + rt : '')) : ('未持有' + (rt ? ' · ' + rt + '级' : ''));
        giftCredit = earlyFloor ? 1.1 : 0.45;
      }

      // 综合代价（越低越优先）：等效拼点压力 - 未持有饰品价值抵扣 + 微小同分偏置
      const jointCost = effPressure - giftCredit + tieDanger * 0.05;

      const item = {
        slot: raw.slot || (idx + 1),
        gift,
        giftRaw: raw.giftRaw || gift,
        giftTier,
        owned,
        fuseOut,
        isCoreS,
        isGoalA,
        trialName: raw.trialName || stats.trialName || '苦难',
        enemyLv, offLv, clash, base, final: finalP, coin,
        eqOff, effPressure, tieDanger, avoid,
        overrideTier, giftReason, giftTag, giftCredit, jointCost,
        parsed: raw.parsed !== undefined ? !!raw.parsed : !!stats.parsed,
        lvUnread: !!raw.lvUnread,
        recommended: false,
        rank: 0,
        badge: '',
        badgeCls: '',
        tieNote: '',
        breakdown: '',
      };
      item.breakdown = item.parsed ? formatBreakdown(item, isEn) : (isEn ? 'Trial text unreadable, please check it yourself' : '苦难文字没看清，请自己看一眼');
      if (item.parsed && item.lvUnread) item.breakdown += isEn ? ' · level badge unread, counted as +1' : ' · 等级没看清，按 +1 算';
      return item;
    });

    const ranked = [...cards].sort((a, b) => {
      // R263：没看清的卡不参与推荐，永远排最后
      if (a.parsed !== b.parsed) return a.parsed ? -1 : 1;
      // 1) Tier-1 无视苦难必拿永远第一
      if ((a.overrideTier === 3) !== (b.overrideTier === 3)) return b.overrideTier - a.overrideTier;
      // 2) 硬币威力+2 永远排最后（非 Tier-1）
      if (a.avoid !== b.avoid) return a.avoid ? 1 : -1;
      // 3) Tier-2 强力专属 / 拿完即合 优先
      if ((a.overrideTier === 2) !== (b.overrideTier === 2)) return b.overrideTier - a.overrideTier;
      // 4) 1~2 层：高价值未持有饰品（overrideTier=1）优先，再比综合代价
      if (earlyFloor && a.overrideTier !== b.overrideTier) return b.overrideTier - a.overrideTier;
      // 5) 综合「苦难等效攻等 - 未持有饰品价值」比较（若差距 >= 0.25 直接按综合最优）
      if (Math.abs(a.jointCost - b.jointCost) >= 0.25) return a.jointCost - b.jointCost;
      // 6) 综合代价极接近时，严格走光翼同分规则：等效攻等更低 -> 拼点 > 攻等 >= 基础 ≈ 最终 -> 未持有饰品价值
      if (a.effPressure !== b.effPressure) return a.effPressure - b.effPressure;
      if (Math.abs(a.tieDanger - b.tieDanger) > 1e-6) return a.tieDanger - b.tieDanger;
      if (a.giftCredit !== b.giftCredit) return b.giftCredit - a.giftCredit;
      return a.slot - b.slot;
    });

    ranked.forEach((item, i) => {
      item.rank = i + 1;
      if (!item.parsed) {
        item.badge = isEn ? 'Unreadable' : '没看清';
        item.badgeCls = 'warn';
      } else if (i < pickCount) {
        item.recommended = true;
        if (item.overrideTier === 3) {
          item.badge = isEn ? 'Must Pick' : '无视苦难必拿';
          item.badgeCls = 'must';
        } else if (item.overrideTier === 2) {
          item.badge = item.fuseOut ? (isEn ? 'Instant Fuse' : '即合优先') : (isEn ? 'Top Gift' : '强力饰品优先');
          item.badgeCls = 'must';
        } else if (item.isCoreS) {
          item.badge = isEn ? 'Pick · Core S' : '推荐 · 本队核心';
          item.badgeCls = 'must';
        } else if (!item.owned && item.gift && item.giftCredit >= 1.1) {
          item.badge = isEn ? 'Pick · New Gift' : '推荐 · 兼顾饰品';
          item.badgeCls = 'rec';
        } else {
          item.badge = isEn ? 'Recommended' : '推荐';
          item.badgeCls = 'rec';
        }
      } else if (item.avoid) {
        item.badge = isEn ? 'Avoid (Coin+2)' : '避开 · 硬币+2';
        item.badgeCls = 'avoid';
      } else if (item.coin === 1) {
        item.badge = isEn ? 'Coin +1' : '注意硬币+1';
        item.badgeCls = 'warn';
      }
    });

    const recList = ranked.filter(x => x.recommended);
    const nonRecList = ranked.filter(x => !x.recommended && x.parsed);
    for (const r of recList) {
      if (r.overrideTier >= 2 || r.avoid) continue;
      // 若因未持有好饰品反超了某张苦难稍低但已持有的卡，写明综合理由
      const lowerEqOwned = nonRecList.find(o => !o.avoid && o.eqOff < r.eqOff && o.owned && !r.owned);
      if (lowerEqOwned && r.gift) {
        r.tieNote = isEn
          ? ('Joint pick: unowned ' + r.gift + ' outweighs +' + (r.eqOff - lowerEqOwned.eqOff) + ' Eq Off duplicate')
          : ('综合推荐：仅多 ' + (r.eqOff - lowerEqOwned.eqOff) + ' 点攻等，优先拿未持有「' + r.gift + '」');
        continue;
      }
      const tiedLoser = nonRecList.find(o => !o.avoid && o.overrideTier === 0 && o.eqOff === r.eqOff);
      if (tiedLoser) {
        if (!r.owned && tiedLoser.owned && r.gift) {
          r.tieNote = isEn ? 'Same trial pressure: prefer unowned gift' : '同等苦难：优先拿未持有新饰品';
        } else if (r.tieDanger < tiedLoser.tieDanger - 1e-6) {
          if (r.clash > tiedLoser.clash) r.tieNote = isEn ? 'Tie-break: Clash Power is safest' : '同等效攻等：拼点威力更安全';
          else if ((tiedLoser.base + tiedLoser.final) > (r.base + r.final)) r.tieNote = isEn ? 'Tie-break: Offense Lv safer than Base/Final' : '同等效攻等：攻等优于基础/最终威力';
        }
      }
    }

    const pickSlots = recList.map(x => x.slot).sort((a, b) => a - b);
    const summary = isEn
      ? ('Pick ' + pickSlots.map(n => '#' + n).join(' & ') + ' (' + pickCount + ' total)')
      : pickSlots.length ? ('建议选 ' + pickSlots.map(n => '#' + n).join('、') + '（共选 ' + pickCount + ' 项' + (pickSlots.length < pickCount ? '，其余没看清' : '') + '）') : '四张都没看清，请点「重扫」';
    const subSummary = earlyFloor
      ? (isEn ? 'F1-2 Joint Calc: unowned useful gifts + lowest Eq. Offense Lv' : '1–2 层综合推荐：优先拿未持有好饰品 + 低等效攻等')
      : (isEn ? 'Joint Calc: Eq. Offense Lv + Unowned Gift Value (Clash > Off ≥ Base ≈ Final)' : '苦难等效攻等 + 未持有饰品价值综合测算（同分：拼点 > 攻等 ≥ 基础≈最终）');

    return {
      cards,
      ranked,
      pickCount,
      pickSlots,
      summary,
      subSummary,
      floor,
      parsedCount: cards.filter(x => x.parsed).length,
    };
  }

  function parseOcrToEvaluation(payload, ctx) {
    const p = payload || {};
    const imgW = Number(p.imgWidth) || 960;
    const topW = Number(p.topWidth) || imgW;
    const botW = Number(p.botWidth) || imgW;
    const count = Number(p.layoutCount) === 3 ? 3 : 4;
    const topLines = Array.isArray(p.topLines) ? p.topLines : [];
    const botLines = Array.isArray(p.botLines) ? p.botLines : [];
    const badgeLevels = Array.isArray(p.badgeLevels) ? p.badgeLevels : [];
    const ownedFlags = Array.isArray(p.ownedFlags) ? p.ownedFlags : [];
    const iconMatches = Array.isArray(p.iconMatches) ? p.iconMatches : [];
    const slotCenters = Array.isArray(p.slotCenters) && p.slotCenters.length === count ? p.slotCenters : null;
    const catalog = Array.isArray(p.giftCatalog) ? p.giftCatalog : [];
    const isEn = !!ctx?.isEn;

    const slotOfFx = fx => {
      if (slotCenters) {
        let bestI = 0, bestD = 999;
        for (let i = 0; i < count; i++) {
          const d = Math.abs(fx - slotCenters[i]);
          if (d < bestD) { bestD = d; bestI = i; }
        }
        return bestI;
      }
      if (count === 3) return fx < 0.37 ? 0 : fx < 0.63 ? 1 : 2;
      return Math.max(0, Math.min(3, Math.floor(fx * 4)));
    };

    const bucketsTop = Array.from({ length: count }, () => []);
    const bucketsBot = Array.from({ length: count }, () => []);
    for (const l of topLines) {
      if (!l || !l.text) continue;
      const cx = (Number(l.x) || 0) + (Number(l.w) || 60) * 0.4;
      bucketsTop[slotOfFx(cx / topW)].push(l);
    }
    for (const l of botLines) {
      if (!l || !l.text) continue;
      const cx = (Number(l.x) || 0) + (Number(l.w) || 80) * 0.35;
      bucketsBot[slotOfFx(cx / botW)].push(l);
    }

    const rawCards = [];
    for (let i = 0; i < count; i++) {
      const tLines = (Array.isArray(p.nameLines) ? (p.nameLines[i] || []) : bucketsTop[i]).sort((a, b) => (a.y || 0) - (b.y || 0));
      const bLines = bucketsBot[i].sort((a, b) => (a.y || 0) - (b.y || 0));
      const card = Array.isArray(p.cardPasses) && p.cardPasses[i] ? readTrialCard(p.cardPasses[i], isEn, p.titleImgs?.[i]) : null;
      const topJoined = tLines.map(x => x.text).join(' ');
      const botJoined = bLines.map(x => x.text).join(' ');

      // 标题行只允许取苦难框上半区（y <= 88）且非效果正文的行！绝不拿「防诣级+4」当标题
      const titleLine = bLines.find(x => {
        const y = Number(x.y) || 0;
        const t = String(x.text || '').replace(/\s+/g, '');
        return y >= 28 && y <= 104 && !/^追?加?的/.test(t) && !/^敌方等级/.test(t) && !isEffectLikeLine(t);
      })?.text || '';

      // 敌方等级 +N：只信任独立徽标框 OCR（或纯标题行前导 +1/+2），绝不从效果正文「攻击等级+2/+3」里偷抓数字！
      let enemyLv = Number(badgeLevels[i]) || card?.lv || 0;
      if (!enemyLv && titleLine) {
        const lm = titleLine.match(/^[\s+＋]*([1-3])(?![0-9%％])/);
        if (lm) enemyLv = Number(lm[1]);
      }
      const lvUnread = !enemyLv; // R263：徽标没看清时按 +1 算，但界面要写明
      if (!enemyLv) enemyLv = 1;

      // 饰品识别：490 官方大图标视觉匹配 + 过滤后的干净文字联合判定（彻底消灭 'III' 与 'üiGEG鳝品'）
      const iconHit = iconMatches[i] && iconMatches[i].name && !iconMatches[i].weak ? iconMatches[i] : null;
      let ocrBest = { cn: '', score: 0 };
      for (const row of tLines) {
        const m = matchGiftNameDetailed(row.text, catalog);
        if (m.score > ocrBest.score) ocrBest = m;
      }
      if (!ocrBest.cn) {
        const m = matchGiftNameDetailed(topJoined, catalog);
        if (m.score > ocrBest.score) ocrBest = m;
      }

      let gift = '', unsure = false;
      if (iconHit && iconHit.name === ocrBest.cn) gift = iconHit.name;
      else if (ocrBest.score >= 1) gift = ocrBest.cn; // 名字一字不差，以名字为准
      else {
        // 名字和图标没有互相印证：图标很像且和第二名拉得开、又没有别的名字冲突，才单独采信；否则三样合起来判断
        const iconSure = iconHit && iconHit.score >= 0.84 && iconHit.margin >= 0.10 && ocrBest.score < 0.86;
        const nameSure = !iconHit && ocrBest.score >= 0.86;
        if (iconSure) gift = iconHit.name;
        else if (nameSure) gift = ocrBest.cn;
        else {
          unsure = true;
          gift = resolveGift(iconMatches[i], tLines.map(x => x.text), (p.descLines?.[i] || []).map(x => x.text).join(''), catalog)
            || (!iconHit && ocrBest.cn) || (iconHit && iconHit.margin >= 0.10 ? iconHit.name : '') || '';
        }
      }
      if (Array.isArray(p.unsure)) p.unsure[i] = unsure || !gift;

      const owned = !!ownedFlags[i] || /已持有|Owned/i.test(topJoined);
      const stats = card ? card.stats : parseTrialStats(botJoined, titleLine, isEn);

      rawCards.push({
        slot: i + 1,
        gift,
        giftRaw: gift, // 未匹配到合法官方饰品名时留空，绝不渲染 'III' 或 'üiGEG鳝品' 乱码
        owned,
        enemyLv,
        lvUnread,
        stats,
        trialName: stats.trialName,
        parsed: stats.parsed,
      });
    }

    return evaluateTrials(rawCards, {
      ...(ctx || {}),
      pickCount: Number(p.pickCount) || (count >= 4 ? 2 : 1),
    });
  }

  window.MD_TRIAL_CALC = {
    TRIAL_DB,
    lookupTrialDb,
    parseTrialStats,
    matchGiftName,
    buildGiftCatalog,
    evaluateTrials,
    readTrialCard,
    matchTitle,
    resolveGift,
    parseOcrToEvaluation,
  };
})();
