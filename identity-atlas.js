(() => {
  'use strict';

  // R94：图鉴资料按需下载（lazy-data.js）。没下载完时 byWiki 先用名单（identity-atlas-keys.js）回答“有没有”
  const norm = k => String(k).replace(/[\s_:.\-]/g, '').toLowerCase();
  const keys = new Set((window.MD_IDENTITY_ATLAS_KEYS || []).map(norm));
  // R136：identity-skills-data.js（零协会原文＋wiki 数值，没有图标）为主，旧图鉴提供图标和暂译人格
  let merged = null;
  const loaded = () => {
    if (merged) return merged;
    const icons = window.MD_IDENTITY_ATLAS, text = window.MD_IDENTITY_SKILLS; if (!icons || !text) return null;
    const m = {}; for (const [k, v] of Object.entries(icons)) m[norm(k)] = v;
    for (const [k, v] of Object.entries(text)) { const old = m[norm(k)];
      m[norm(k)] = old ? { ...v, skills: v.skills.map(s => { const o = old.skills.find(x => x.name === s.name && x.image); return o ? { ...s, image: o.image } : s; }) } : v; }
    // 英文模式直接合并官方英文技能与被动（零竞态、不影响中文模式）
    const enKb = document.documentElement.lang === 'en' && window.MD_I18N_EN_KB?.idSkills;
    if (enKb) {
      const enByNorm = new Map(Object.entries(enKb).map(([k, v]) => [norm(k), v]));
      for (const [nk, obj] of Object.entries(m)) {
        const r = enByNorm.get(nk);
        if (!r) continue;
        m[nk] = {
          ...obj,
          skills: (obj.skills || []).map((s, i) => {
            const rs = r.skills?.[i];
            return rs ? { ...s, slot: rs.slot || s.slot, name: rs.name || s.name, desc: rs.desc || s.desc, effects: rs.effects || s.effects } : s;
          }),
          passives: Array.isArray(r.passives) && r.passives.length ? r.passives : obj.passives
        };
      }
    }
    return merged = m;
  };
  // R160：长技能先显示简短版（skill-short.js），点“完整说明”看原文；短技能直接显示原文（英文模式直接展示官方英文全文）
  const shorts = {}; let shortReady = false;
  const shortOf = (wiki, i) => { if (document.documentElement.lang === 'en') return null; if (!shortReady && window.MD_SKILL_SHORT) { for (const [k, v] of Object.entries(window.MD_SKILL_SHORT)) shorts[norm(k)] = v; shortReady = true; } return shorts[norm(wiki)]?.[i]; };
  const shortHtml = (list, escape) => '<ul class="zs">' + list.map(x => { const m = /^(-{1,2}) /.exec(x), t = escape(m ? x.slice(m[0].length) : x).replace(/^(硬币 [\d、]+)/, '<b>$1</b>'); return `<li${m ? ` class="z${m[1].length}"` : ''}>${t}</li>`; }).join('') + '</ul>';
  const labels = {
    Wrath:'暴怒', Lust:'色欲', Sloth:'怠惰', Gluttony:'暴食', Gloom:'忧郁', Pride:'傲慢', Envy:'嫉妒',
    Slash:'斩击', Pierce:'突刺', Blunt:'打击', Guard:'防御', Evade:'闪避', Counter:'反击'
  };
  const keyOf = norm;
  const byWiki = wiki => { const k = keyOf(wiki), all = loaded(); return all ? all[k] : (keys.has(k) || undefined); };

  // 没传中文名时，从自定义攻略的人格表里找
  const cnName = wiki => { const r = (window.MD_CG_IDS || []).find(x => norm(x[2]) === norm(wiki)); return r ? r[1] + ' ' + ((window.MD_CG_SINNERS || [])[r[0]] || '') : wiki; };

  function render(wiki, identity, recommendation, escape) {
    if (!loaded()) {
      if (!keys.has(keyOf(wiki))) return '<p class="minor">该人格暂未收录。</p>';
      window.MD_LAZY?.load('atlas').catch(() => {});
      return '<p class="minor atlas-loading">正在下载人格技能资料（第一次要几秒）…</p>';
    }
    const data = byWiki(wiki);
    if (!data) return '<p class="minor">该人格暂未收录。</p>';
    const portrait = window.MD_IDENTITY_IMG?.[wiki];
    let hasShort = false;
    const skills = data.skills.map((skill, index) => {
      const meta = [(skill.powers || []).join(' / '), skill.coins ? skill.coins + ' 枚硬币' : '',
        labels[skill.affinity], labels[skill.damage]].filter(Boolean).map(escape).join(' · ');
      const icon = skill.image
        ? `<img class="atlas-skill-icon" src="${escape(skill.image)}" alt="">`
        : '';
      const coins = (skill.effects || []).map((effects, i) => effects.length
        ? `<p><b>硬币 ${i+1}</b> · ${effects.map(escape).join('<br>')}</p>` : '').join('');
      const full = `${skill.desc ? `<p>${escape(skill.desc)}</p>` : ''}${coins}`, brief = shortOf(wiki, index);
      if (brief) hasShort = true;
      const body = brief ? `${shortHtml(brief, escape)}<details class="zd"><summary><span class="zm">完整说明</span></summary><div class="zf">${full}</div></details>` : full;
      return `<details><summary>${icon}<span><b>${escape(skill.slot)} · ${escape(skill.name)}</b>${meta ? `<small>${meta}</small>` : ''}</span></summary>
        ${body}</details>`;
    }).join('');
    const passives = (data.passives || []).map(p =>
      `<details><summary>${escape(p.type)} · ${escape(p.name)}</summary>${p.need ? `<p class="minor">生效要求：${escape(p.need)}</p>` : ''}<p>${escape(p.desc)}</p></details>`).join('');
    const stats = data.hp && data.speed && Number.isFinite(data.defense)
      ? `<p>生命 ${data.hp} · 速度 ${escape(data.speed)} · 防御等级 ${data.defense}（65 级、四破）</p>` : '';
    const resist = data.resistance?.length === 3 && data.resistance.every(Boolean)
      ? `<p>抗性 · ${['斩击','突刺','打击'].map((name, i) => name+' ×'+escape(data.resistance[i])).join(' / ')}</p>` : '';
    const isEn = document.documentElement.lang === 'en';
    const sourceNote = isEn
      ? 'Official English skill data from game localization & limbuscompany.wiki.gg.'
      : (data.translation ? escape(data.translation) : '中文技能来自都市零协会汉化组，已调整关键词标记与排版。');
    const chineseSource = (isEn || data.translation) ? '' :
      ' · <a class="sourceLink" href="https://github.com/LocalizeLimbusCompany/LocalizeLimbusCompany/tree/main/LLC_zh-CN" target="_blank" rel="noopener">简中来源</a> · <a class="sourceLink" href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>';
    return `<div class="panelCard identity-atlas">
      <header>${portrait ? `<img src="${escape(portrait)}" alt="">` : ''}<div><b>${escape(identity?.cn || data.cn || cnName(wiki))}</b>${stats}${resist}</div></header>
      ${recommendation ? `<p><b>本队换技能</b> · ${escape(recommendation)}</p>` : ''}
      <div class="atlas-skills">${skills}</div>${passives}
      <p class="minor">${sourceNote}${hasShort ? '简短说明由 AI 整理，以完整说明为准。' : ''}</p>
      <p><a class="sourceLink" href="${escape(data.url)}" target="_blank" rel="noopener">${isEn ? 'Stats & Icons: limbuscompany.wiki.gg' : 'Wiki 数值与图标来源'}</a>${isEn ? ' · <a class="sourceLink" href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>' : chineseSource}</p>
    </div>`;
  }

  const reset = () => { merged = null; shortReady = false; for (const k in shorts) delete shorts[k]; };
  window.MD_ATLAS_VIEW = { byWiki, render, reset };
})();
