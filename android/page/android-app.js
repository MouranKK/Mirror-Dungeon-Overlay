// 安卓版专用：把攻略页面和 app 的悬浮窗接起来。只在 app 里加载，网页版和电脑版不会用到。
(() => {
  const A = window.MDApp, D = document, H = D.documentElement, $ = id => D.getElementById(id);
  if (!A) return;
  H.classList.add('mdApp');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 页面放大字号时用的是 zoom，浮层要抵消掉
  const flat = el => { const z = parseFloat(H.style.zoom) || 1; el.style.zoom = z === 1 ? '' : String(1 / z); };
  let mode = 'full';

  // 内容都在手机里，不需要网页版的离线缓存
  if (window.ServiceWorkerContainer) ServiceWorkerContainer.prototype.register = () => new Promise(() => {});

  // ---------- 滑动：有的设备（如 Steam Deck 里的安卓）把手指当成鼠标，网页自己不会滑，这里补上 ----------
  let grab = null, eat = false, glide = 0;
  /** 从点到的地方往外找，第一个能朝这个方向滑的框。 */
  const slider = (el, across, step) => {
    for (; el && el !== D.documentElement; el = el.parentElement) {
      const max = across ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight, now = across ? el.scrollLeft : el.scrollTop;
      if (max < 2 || (step < 0 ? now >= max - 1 : now <= 0)) continue;
      const c = getComputedStyle(el);
      if (/auto|scroll/.test(across ? c.overflowX : c.overflowY)) return el;
    }
    return null;
  };
  const shift = (g, d) => { if (g.across) g.box.scrollLeft -= d / g.zoom; else g.box.scrollTop -= d / g.zoom; };
  addEventListener('pointerdown', e => {
    cancelAnimationFrame(glide);
    eat = false;
    grab = e.pointerType === 'mouse' && e.button === 0 && e.target instanceof Element && !e.target.closest('.appTry,textarea,input[type=range]')
      ? { x: e.clientX, y: e.clientY, el: e.target, on: false, box: null, track: [] } : null;
  }, true);
  addEventListener('pointermove', e => {
    if (!grab) return;
    if (!(e.buttons & 1)) { grab = null; return; }
    const g = grab, dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.hypot(dx, dy) <= 10) return;
      g.on = eat = true;
      g.across = Math.abs(dx) > Math.abs(dy);
      g.box = slider(g.el, g.across, g.across ? dx : dy);
      if (g.box) { const r = g.box.getBoundingClientRect(); g.zoom = (g.across ? r.width / g.box.offsetWidth : r.height / g.box.offsetHeight) || 1; }
      g.last = g.across ? g.x : g.y;
    }
    const at = g.across ? e.clientX : e.clientY;
    if (g.box && g.box.id !== 'r14Rail') shift(g, at - g.last);
    g.last = at;
    g.track.push([e.timeStamp, at]);
    if (g.track.length > 6) g.track.shift();
  }, true);
  addEventListener('pointerup', e => {
    const g = grab;
    grab = null;
    if (!g?.box) return;
    if (g.box.id === 'r14Rail') { // 左右换页
      const d = e.clientX - g.x, tab = D.querySelector('.r14nav .chosen'), to = d < 0 ? tab?.nextElementSibling : tab?.previousElementSibling;
      if (Math.abs(d) > 50 && to) to.click();
      return;
    }
    // 松手后顺着再滑一小段；停住再松手就不滑
    const a = g.track[0], b = g.track[g.track.length - 1];
    let v = a && b[0] > a[0] && e.timeStamp - b[0] < 50 ? (b[1] - a[1]) / (b[0] - a[0]) : 0, then = performance.now();
    v = Math.max(-4, Math.min(4, v));
    const go = now => {
      const t = Math.min(40, now - then);
      then = now;
      shift(g, v * t);
      v *= Math.pow(0.996, t);
      if (Math.abs(v) > 0.03) glide = requestAnimationFrame(go);
    };
    if (Math.abs(v) > 0.1) glide = requestAnimationFrame(go);
  }, true);
  addEventListener('pointercancel', () => { grab = null; }, true);
  addEventListener('dragstart', e => e.preventDefault(), true);
  addEventListener('click', e => { if (eat && e.isTrusted) { eat = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  // ---------- 复制：交给 app，悬浮时也能用 ----------
  const clip = navigator.clipboard;
  if (clip) clip.writeText = async t => { A.copy(String(t)); };
  const exec = D.execCommand.bind(D);
  D.execCommand = (c, ...r) => {
    if (String(c).toLowerCase() !== 'copy') return exec(c, ...r);
    const e = D.activeElement, t = e && 'selectionStart' in e && e.selectionEnd > e.selectionStart ? e.value.slice(e.selectionStart, e.selectionEnd) : String(getSelection());
    if (t) A.copy(t);
    return !!t;
  };

  // ---------- 下拉框：悬浮窗里系统的下拉框会出错，换成页面里的列表 ----------
  let pick = null;
  function closePick() {
    if (!pick) return;
    pick.remove();
    pick = null;
  }
  function openPick(sel) {
    closePick();
    if (sel.disabled) return;
    const opts = [...sel.options], floors = /^(r23)?floor$/.test(sel.id), skins = sel.id === 'r66palette';
    const twin = o => skins && o.title && !o.selected && opts.some(x => x !== o && x.title === o.title && (x.selected || opts.indexOf(x) < opts.indexOf(o))); // 两支队共用的颜色只列一次
    const one = o => `<button type="button" data-i="${opts.indexOf(o)}"${o.disabled ? ' disabled' : ''}${o.selected ? ' class="on"' : ''}>${esc(floors ? o.textContent.trim().replace(/^第\s*(\d+)\s*层.*/, '$1 层').replace('开局准备', '开局') : skins && o.title || o.textContent.trim())}</button>`;
    let html = '';
    for (const c of sel.children) html += c.tagName === 'OPTGROUP' ? `<h4>${esc(c.label)}</h4><div>${[...c.children].map(one).join('')}</div>` : twin(c) ? '' : one(c);
    pick = D.createElement('div');
    pick.id = 'appPick';
    pick.className = floors ? 'grid' : skins ? 'grid two' : '';
    pick.innerHTML = `<div class="appPickBox" role="listbox" aria-label="${esc(sel.getAttribute('aria-label') || '选择')}">${html}</div>`;
    flat(pick);
    pick.addEventListener('click', e => {
      e.stopPropagation();
      const b = e.target.closest('button[data-i]');
      if (!b && e.target !== pick) return;
      closePick();
      if (!b) { sel.dispatchEvent(new Event('blur')); return; }
      sel.selectedIndex = +b.dataset.i;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sel.dispatchEvent(new Event('blur'));
    });
    D.body.appendChild(pick);
    pick.querySelector('.on')?.scrollIntoView({ block: 'center' });
  }
  HTMLSelectElement.prototype.showPicker = function () { openPick(this); };
  const onSelect = e => e.target instanceof Element ? e.target.closest('select') : null;
  addEventListener('mousedown', e => { const s = onSelect(e); if (s) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('click', e => { const s = onSelect(e); if (s) { e.preventDefault(); openPick(s); } }, true);
  addEventListener('keydown', e => { const s = onSelect(e); if (s && (e.key === 'Enter' || e.key === ' ' || e.key.startsWith('Arrow'))) { e.preventDefault(); openPick(s); } }, true);

  // ---------- 键盘：只有点了输入框，悬浮窗才去要键盘 ----------
  const texty = e => !!e && (e.tagName === 'TEXTAREA' || e.isContentEditable || (e.tagName === 'INPUT' && !/^(button|checkbox|radio|range|submit|reset|image|hidden)$/i.test(e.type)));
  let typing = false;
  const type = on => { if (typing !== on || on) { typing = on; A.typing(on); } };
  for (const P of [HTMLInputElement, HTMLTextAreaElement]) {
    const focus = HTMLElement.prototype.focus;
    P.prototype.focus = function (...a) { focus.apply(this, a); if (texty(this)) type(true); };
  }
  addEventListener('click', e => {
    if (texty(e.target)) type(true);
    else if (typing) setTimeout(() => { if (!texty(D.activeElement)) type(false); }, 60);
  }, true);

  // ---------- 安卓版自己的新手引导 ----------
  const SEEN = 'md-android-guide-2';
  const ring = n => Array.from({ length: 15 }, (_, i) => `<path d="M28 2A26 26 0 0 1 36.03 3.27" transform="rotate(${i * 24 + 3} 28 28)" class="${i < n ? 'on' : ''}"/>`).join('');
  const ball = n => `<svg class="appBall" viewBox="0 0 56 56"><circle cx="28" cy="28" r="28"/>${ring(n)}<text x="28" y="31" font-size="21" font-weight="700">${n}</text><text x="28" y="43" font-size="11">层</text></svg>`;
  // 练习用的例子：名字、封面、饰品图
  const EXAMPLE = [['地狱鸡', 'Hell_s_Chicken', 9701, 9703], ['憎恶与绝望', 'Hatred_and_Despair', 9805, 9809], ['2号线', 'Line_2', 9754, 9753]];
  const mini = n => { const [name, pic, ...g] = EXAMPLE[n % 3]; return `<div class="appMini"><i>‹</i><img src="./assets/wiki/packs/${pic}.png" alt=""><div><b>${name}</b><span>${n} 层${g.map(x => `<img src="./assets/wiki/gifts/${x}.png" alt="">`).join('')}</span></div><i>›</i></div>`; };
  const rows = l => `<dl>${l.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  const bar = '<div class="appBar"><i></i><b>烧震 ▾</b><u></u><b>🔍</b><b>⋯</b><b class="on">收起</b></div>';
  const STEPS = [
    { t: '欢迎', h: () => '<p>这是能盖在游戏上看的镜牢攻略。</p><p>攻略由 AI 根据视频整理，可能有错，请以原视频为准。</p><p>先用几步看看怎么悬浮。</p>' },
    { t: '先在这里选好队伍', h: () => '<p>打开 app 先看到的是完整页面。选好队伍和开局观测，15 层路线会跟着变。</p><p>选好后点最下面的“悬浮到游戏上”，再打开游戏。</p>' },
    {
      t: '打开悬浮权限', h: () => A.allowed()
        ? '<p class="appOk">✓ 已经打开了，可以直接下一步。</p>'
        : '<p>要盖在游戏上，需要你打开一个开关：</p>' + rows([['1', '点下面的“去打开”'], ['2', '找到“镜牢指挥条”，打开开关'], ['3', '按返回，回到这里']])
          + '<button type="button" class="appMain" data-app="permit">去打开</button><details><summary>开关点不动？</summary><p>点“应用设置” → 右上角 ⋮ → “允许受限制的设置”，再回来打开开关。有的手机没有这一项。</p><button type="button" data-app="settings">应用设置</button></details>'
    },
    {
      t: '小卡片', h: () => `<div class="appTry">${mini(3)}<small>可以在这里试着点、按住、拖动</small></div>` + rows([['‹ ›', '上一层、下一层'], ['点中间', '打开攻略'], ['按住', '一直按着，会缩成小圆球；点一下变回来'], ['拖动', '想放哪就放哪；拖到底部的 × 就关掉']])
    },
    {
      t: '打开攻略以后', h: () => bar + rows([['最上面一行', '按住拖动；双击恢复大小'], ['收起', '点它或窗外，变回小卡片'], ['两个下角', '拖动改大小'], ['⋯', '调透明度，换皮肤'], ['最下面一行', '换层']]) + '<p>和完整页面一样都能点，记录是同一份。</p>'
    },
    {
      t: '小卡片自己不见了？', h: () => '<p>有些手机为了省电会把它关掉。点“应用设置”，把下面几项打开（不同手机叫法不一样，没有就跳过）：</p>' + rows([['电池', '改成“不限制”'], ['自启动', '允许'], ['后台', '允许在后台运行']])
        + '<button type="button" data-app="settings">应用设置</button><p>想看完整页面，点通知栏里的“镜牢指挥条正在悬浮”，或再打开一次 app。</p>'
    },
  ];
  let guide = null, at = 0;
  function closeGuide() {
    guide?.remove();
    guide = null;
    try { localStorage.setItem(SEEN, '1'); } catch { }
  }
  function paint() {
    const s = STEPS[at], last = at === STEPS.length - 1;
    guide.innerHTML = `<div class="appCard" role="dialog" aria-label="安卓版怎么用"><header><b>${esc(s.t)}</b><span>${at + 1} / ${STEPS.length}</span></header><section>${s.h()}</section><footer>`
      + (last ? '<button type="button" data-app="tour">攻略页怎么用</button>' : '<button type="button" class="plain" data-app="skip">跳过</button>')
      + (at ? '<button type="button" data-app="prev">上一步</button>' : '') + `<button type="button"${s.t === '打开悬浮权限' && !A.allowed() ? '' : ' class="appMain"'} data-app="next">${last ? '开始用' : '下一步'}</button></footer></div>`;
    guide.querySelector('details')?.addEventListener('toggle', e => { if (e.target.open) e.target.scrollIntoView({ block: 'end' }); });
    if (s.t === '小卡片') practice(guide.querySelector('.appTry'));
  }
  function practice(box) {
    let n = 3, small = false, timer = 0, from = null, held = false, moved = false, x = 0;
    const it = () => box.firstElementChild, say = t => { box.querySelector('small').textContent = t; };
    const put = () => { x = Math.max(0, Math.min(box.clientWidth - it().getBoundingClientRect().width / (it().currentCSSZoom || 1), x)); it().style.transform = `translateX(${x}px) scale(1)`; };
    const draw = () => { it().outerHTML = small ? ball(n) : mini(n); put(); };
    box.addEventListener('pointerdown', e => {
      if (!it().contains(e.target)) return;
      try { box.setPointerCapture(e.pointerId); } catch { }
      const r = it().getBoundingClientRect(), at = (e.clientX - r.left) / r.width;
      from = [e.clientX, e.clientY, x, small ? 0 : at < 0.21 ? -1 : at > 0.79 ? 1 : 0];
      held = moved = false;
      clearTimeout(timer);
      timer = setTimeout(() => { if (small) return; small = held = true; draw(); say('缩成小圆球了，点一下变回来'); }, 450);
    });
    box.addEventListener('pointermove', e => {
      if (!from || (!moved && Math.hypot(e.clientX - from[0], e.clientY - from[1]) <= 8)) return;
      if (!moved) { moved = true; clearTimeout(timer); say('松手就停在这里'); }
      x = from[2] + e.clientX - from[0];
      put();
    });
    const end = up => {
      if (!from) return;
      const way = from[3];
      from = null;
      clearTimeout(timer);
      if (moved) say('拖动：想放哪就放哪');
      else if (held) say('缩成小圆球了，点一下变回来');
      else if (up && small) { small = false; say('变回小卡片了'); }
      else if (up && way) { n = Math.max(1, Math.min(15, n + way)); say(`到第 ${n} 层`); }
      else if (up) say('点中间：打开攻略，下一步就讲');
      held = false;
      draw();
    };
    box.addEventListener('pointerup', () => end(true));
    box.addEventListener('pointercancel', () => end(false));
    new ResizeObserver(put).observe(box); // 转屏后不跑到外面
    box.addEventListener('contextmenu', e => e.preventDefault());
  }
  function openGuide() {
    if (guide || mode !== 'full') return;
    window.MD_TOUR?.close && $('r27tour') && window.MD_TOUR.close();
    closePick();
    at = 0;
    guide = D.createElement('div');
    guide.id = 'appGuide';
    flat(guide);
    D.body.appendChild(guide);
    paint();
  }
  addEventListener('click', e => {
    const b = guide && e.target instanceof Element && e.target.closest('#appGuide [data-app]');
    if (!b) return;
    e.stopPropagation();
    const a = b.dataset.app;
    if (a === 'permit') A.permit();
    else if (a === 'settings') A.settings();
    else if (a === 'prev') { at--; paint(); }
    else if (a === 'next' && at < STEPS.length - 1) { at++; paint(); }
    else { closeGuide(); if (a === 'tour') window.MD_TOUR?.start(); }
  }, true);

  // ---------- 小卡片：把本层的卡包、饰品和这支队的颜色交给 app ----------
  // 半透明时浏览器写成 color(srgb 0.1 0.2 0.3 / 0.4)，只取颜色、不管透明
  const rgb = c => { const t = String(c), n = (t.replace('srgb', '').match(/[\d.]+(e-?\d+)?/g) || []).map(Number); return n.length < 3 || n[3] === 0 ? null : n.slice(0, 3).map(v => Math.round(t.startsWith('color(') ? v * 255 : v)); };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const GOLD = [244, 207, 139];
  let skin = null, told = '';
  /** 底色、边框、按钮、没走到的格子，都从这支队页面的顶栏算出来。 */
  function paintSkin() {
    const t = D.querySelector('#app .toolbar'), c = t && getComputedStyle(t), bg = c && rgb(c.backgroundColor), bd = c && rgb(c.borderTopColor);
    if (!bg || !bd) return;
    const now = [bg, mix(bd, GOLD, 0.42), mix(bg, bd, 0.55), mix(bg, bd, 0.9)].map(hex);
    if (skin && now.join() === skin.join()) return;
    skin = now;
    ['bg', 'line', 'key', 'off'].forEach((k, i) => H.style.setProperty('--app-' + k, now[i]));
  }
  const file = i => { const s = i?.getAttribute('src') || ''; return /^(\.?\/)?assets\//.test(s) ? decodeURI(s.replace(/^\.?\//, '')) : ''; };
  function card() {
    const f = +(D.title.match(/第\s*(\d+)\s*层/)?.[1] || 0), strip = $('r22strip'), said = strip?.querySelector(':scope > b')?.textContent.trim() || '', pic = file(strip?.querySelector(':scope > img'));
    const t = $('r22team')?.textContent.replace('▾', '').trim() || '';
    if (!f) return { f, t, n: '开局准备', c: '', p: '', g: [], more: 0 };
    const title = m => m.querySelector('.r58head b')?.textContent.trim();
    // 名字用页面上写的（有的卡包程序里是另一个名字）
    const main = [...D.querySelectorAll('#r14Rail .r58main')].find(m => title(m) === said || (pic && file(m.querySelector('.r58cover img')) === pic));
    const gifts = [...main?.querySelectorAll('.r82g:not(.got) img') || []].map(file).filter(Boolean), show = gifts.length > 3 ? 2 : gifts.length;
    return { f, t, n: main && title(main) || said, c: main?.querySelector('.r49cond')?.textContent.trim() || '', p: pic, g: gifts.slice(0, show), more: gifts.length - show };
  }
  function tell() {
    paintSkin();
    const now = JSON.stringify({ ...card(), s: skin });
    if (now === told) return;
    told = now;
    A.card(now);
  }
  function watch() {
    const o = new MutationObserver(tell);
    o.observe(H, { attributes: true, attributeFilter: ['class', 'data-team-theme', 'data-team-palette', 'data-team-id'] });
    o.observe(D.body, { attributes: true });
    for (const e of [D.querySelector('title'), $('r22strip'), $('r14Rail')]) if (e) o.observe(e, { childList: true, subtree: true, characterData: true });
    D.querySelector('#app .toolbar')?.addEventListener('transitionend', tell);
    if ($('refBody')) new MutationObserver(putSet).observe($('refBody'), { childList: true, attributes: true, attributeFilter: ['data-r148'] });
    tell();
  }

  // ---------- 悬浮时的透明度、皮肤和窗口：放在“⋯”设置的第一页；只淡底色，字和图片不变 ----------
  const look = () => ({ see: Number(A.look?.() || 40) });
  /** 和电脑版的“背景深浅”同一套算法。 */
  function paintSee(see = look().see) {
    const on = mode === 'panel', a = see / 100;
    const material = Number(A.glass?.() || 0);
    if (on && material) H.dataset.glass = String(material);
    else delete H.dataset.glass;
    for (const [k, v] of [['--md-bg-a', a], ['--md-card-a', a >= 1 ? 1 : a * 0.9]]) if (on) H.style.setProperty(k, v); else H.style.removeProperty(k);
    if (on) H.dataset.mdBgLow = a < 0.72 ? '1' : '0'; else delete H.dataset.mdBgLow;
  }
  // 专属皮肤关着时，页面上没有那份列表；点“皮肤”就先打开它
  const skinName = () => { const p = $('r66palette'); if (!p) return '没开'; const o = p.selectedOptions[0]; return o?.title || o?.textContent.trim() || '队伍专属'; };
  const skinNow = () => { for (const b of D.querySelectorAll('[data-app-skin]')) b.textContent = skinName() + ' ▾'; };
  function putSet() {
    const b = $('refBody');
    if (!b?.dataset.r148 || b.querySelector('.appSet')) return;
    const { see } = look(), box = D.createElement('div');
    box.className = 'panelCard appSet';
    box.innerHTML = `<label class="r148row"><span>透明度</span><span class="r148rng"><input type="range" min="0" max="85" step="5" value="${100 - see}" data-app-see aria-label="悬浮时的透明度"><span>${100 - see}%</span></span></label>`;
    const glassRow = D.createElement('label');
    glassRow.className = 'r148row';
    glassRow.innerHTML = '<span>悬浮皮肤</span><select aria-label="悬浮皮肤" data-glass-picker></select>';
    const picker = glassRow.querySelector('select');
    ['跟随队伍', '烟色玻璃', '极简透明', '黑金玻璃'].forEach((name, i) => picker.add(new Option(name, String(i))));
    picker.value = String(A.glass?.() || 0);
    picker.onchange = () => {
      A.setGlass(Number(picker.value));
      const slider = box.querySelector('[data-app-see]');
      slider.value = 100 - look().see;
      slider.nextElementSibling.textContent = slider.value + '%';
      paintSee();
    };
    box.prepend(glassRow);
    for (const [kind, name, locked] of [['panel', '攻略窗大小', A.sizeLocked?.()], ['mini', '小卡片大小', A.miniLocked?.()]]) {
      const row = D.createElement('div');
      row.className = 'r148row appWin';
      row.innerHTML = '<span>' + name + '</span><button type="button" data-adjust>调整</button><label>锁定 <input type="checkbox"></label>';
      const adjust = row.querySelector('button'), lock = row.querySelector('input');
      lock.checked = !!locked;
      function sync() {
        adjust.disabled = lock.checked;
        adjust.hidden = mode !== 'panel';
      }
      lock.onchange = () => { A.lockWindow(kind === 'mini', lock.checked); sync(); };
      adjust.onclick = () => { $('closeRef').click(); A.adjustWindow(kind === 'mini'); };
      sync();
      box.append(row);
    }
    const [ballSize, outside, tuck] = String(A.floatOptions?.() || '1,true,true').split(',');
    box.insertAdjacentHTML('beforeend', '<label class="r148row"><span>点外面自动收起</span><input type="checkbox" data-app-outside' + (outside === 'true' ? ' checked' : '') + '></label>'
      + '<label class="r148row"><span>悬浮球自动隐藏</span><input type="checkbox" data-app-tuck' + (tuck === 'true' ? ' checked' : '') + '></label>'
      + '<label class="r148row"><span>悬浮球大小</span><select data-app-ball aria-label="悬浮球大小">' + ['小', '中', '大'].map((n, i) => '<option value="' + i + '"' + (+ballSize === i ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>');
    box.insertAdjacentHTML('beforeend', `<div class="r148row"><span>队伍皮肤</span><button type="button" class="appSkin" data-app-skin>${esc(skinName())} ▾</button></div>`);
    b.querySelector('.r148tabs')?.after(box);
  }
  addEventListener('change', e => {
    if (!e.target?.matches?.('[data-app-ball], [data-app-outside], [data-app-tuck]')) return;
    const box = e.target.closest('.appSet');
    A.floatOptions?.(+box.querySelector('[data-app-ball]').value, box.querySelector('[data-app-outside]').checked, box.querySelector('[data-app-tuck]').checked);
  });
  // 皮肤：和完整页面顶栏上那个标签是同一份列表
  addEventListener('click', e => {
    if (!(e.target instanceof Element)) return;
    if (e.target.closest('[data-r67pref="themeOn"]')) setTimeout(skinNow);
    if (!e.target.closest('[data-app-skin]')) return;
    if (!$('r66palette')) D.querySelector('#refBody [data-r67pref="themeOn"]')?.click();
    if ($('r66palette')) openPick($('r66palette'));
  });
  addEventListener('change', e => { if (e.target?.id === 'r66palette') setTimeout(skinNow); });
  addEventListener('input', e => {
    const r = e.target instanceof Element && e.target.closest('[data-app-see]');
    if (!r) return;
    e.stopPropagation();
    r.nextElementSibling.textContent = r.value + '%';
    A.look(100 - r.value);
    paintSee(100 - r.value);
  }, true);

  // ---------- app 能叫页面做的事 ----------
  window.MD_APP = {
    /** full＝完整页面，panel＝悬浮的攻略卡片，card＝只剩小卡片或小圆球，页面不显示。 */
    mode(m) {
      closePick();
      if (typing) { typing = false; D.activeElement?.blur?.(); }
      mode = m;
      for (const key of D.querySelectorAll('.appSet [data-adjust]')) key.hidden = m !== 'panel';
      if (m !== 'full') { guide?.remove(); guide = null; }
      H.classList.toggle('mdStrip', m === 'card'); // 页面看到它，换层时就不弹提醒
      H.classList.toggle('mdFloat', m !== 'full');
      H.classList.toggle('appPanel', m === 'panel'); // 悬浮时最上面一行由 app 画，换层放最下面
      const clock = $('r28timer');
      if (clock) if (m === 'panel') $('r23floors')?.before(clock); else $('r23lean')?.before(clock);
      paintSee();
      dispatchEvent(new Event('resize'));
      if (m === 'full') {
        if (guide) paint();
        else { let seen = null; try { seen = localStorage.getItem(SEEN); } catch { } if (!seen) openGuide(); }
      }
      tell();
    },
    next() { $('next')?.click(); tell(); },
    prev() { $('prev')?.click(); tell(); },
    guide: openGuide,
    /** 攻略卡片最上面那行的三个按钮；再点一次就关掉。 */
    team() { if (pick) closePick(); else if ($('team')) openPick($('team')); },
    find() { closePick(); if (!$('reference').hidden) $('closeRef').click(); $('r54sbtn')?.click(); },
    more() {
      closePick();
      const s = $('r92s');
      if (s && !s.hidden) $('r54sbtn')?.click();
      if (!$('reference').hidden && $('refBody').dataset.r148) $('closeRef').click(); else $('settings').click();
    },
    /** 返回键：关掉最上面的一层；没有可关的就返回 false。 */
    back() {
      if (pick) { closePick(); return true; }
      if (guide) { if (at) { at--; paint(); } else closeGuide(); return true; }
      if ($('r27tour')) { window.MD_TOUR?.close(); return true; }
      const shown = q => [...D.querySelectorAll(q)].find(e => e.getClientRects().length);
      const m = shown('#r104NextModal [data-r104-act="stay"]') || shown('#r92s .r92x') || shown('#r75 [data-r75-close]') || shown('#backRef') || shown('#closeRef');
      if (!m) return false;
      m.click();
      return true;
    },
  };
  addEventListener('load', () => { if (window.MD_TOUR && $('r22strip')) { watch(); A.ready(); } });
})();
