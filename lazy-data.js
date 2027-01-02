// R94：大资料文件按需下载，第一次打开网页 / 程序时不用先下载完
//   atlas：人格技能（identity-skills-data.js，约 1MB）＋图标（identity-atlas-data.js，约 4MB）——点“看技能”时才下载
//   boss ：Boss 详细资料（boss-details.js，约 0.6MB）——网页打开后在后台下载，或打开 Boss / 卡包时马上下载
// 用法：MD_LAZY.load('atlas').then(...)；下载完会发出 window 事件 'md-lazy'（detail = 名字），各处收到后重新显示
(function () {
  'use strict';
  const FILES = { atlas: ['identity-skills-data.js?v=1.17.3', 'MD_IDENTITY_SKILLS', 'skill-short.js?v=1.17.3', 'MD_SKILL_SHORT', 'identity-atlas-data.js?v=1.17.3', 'MD_IDENTITY_ATLAS'], boss: ['boss-details.js?v=1.17.4', 'MD_BOSS_DETAILS'] };
  const jobs = {};
  function ready(name) { const f = FILES[name]; return !!(f && f.every((x, i) => i % 2 === 0 || window[x])); }
  function load(name) {
    const f = FILES[name]; if (!f) return Promise.reject(new Error('unknown ' + name));
    if (ready(name)) return Promise.resolve();
    if (jobs[name]) return jobs[name];
    const one = file => new Promise((resolve, reject) => {
      const s = document.createElement('script'); s.src = './' + file; s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { s.remove(); reject(new Error('load failed ' + name)); };
      document.head.appendChild(s);
    });
    // 一项可以有几个文件（R136：人格技能 + 图标），全部下载完才算好；已经有的不重下
    jobs[name] = Promise.all(f.filter((x, i) => i % 2 === 0 && !window[f[i + 1]]).map(one)).then(() => { window.dispatchEvent(new CustomEvent('md-lazy', { detail: name })); },
      e => { delete jobs[name]; window.dispatchEvent(new CustomEvent('md-lazy-fail', { detail: name })); throw e; });
    return jobs[name];
  }
  window.MD_LAZY = { load, ready, loading: name => !!jobs[name] && !ready(name) };
  // Boss 资料由搜索和卡包详情触发。
})();
