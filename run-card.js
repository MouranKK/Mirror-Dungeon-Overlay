(function () {
  'use strict';
  // R302：用玩家电脑的日期（toISOString 是国际时间，会差一天）
  function localDay() { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }

  // R250：15 层通关战报长图生成器（纯前端 Canvas，按需懒加载，零首屏流量）
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isEn = () => typeof document !== 'undefined' && document.documentElement?.lang === 'en';
  const T = (zh, en) => isEn() ? en : zh;
  const B = () => (typeof window !== 'undefined' ? window.MD_RUN_CARD_BRIDGE : null);

  let memoText = '';
  let lastCanvas = null;
  // R289（用户 2026-12-31 选 A＋C）：全部饰品按体系分组，每件带名字；可切回精选 18 件
  const ALL_KEY = 'md-r289-card-gifts';
  let showAll = true;
  try { showAll = localStorage.getItem(ALL_KEY) !== 'top'; } catch {}
  const KWS = [['烧伤', 'Burn'], ['流血', 'Bleed'], ['震颤', 'Tremor'], ['破裂', 'Rupture'], ['沉沦', 'Sinking'], ['呼吸', 'Poise'], ['充能', 'Charge'], ['斩击', 'Slash'], ['突刺', 'Pierce'], ['打击', 'Blunt'], ['无体系', 'Other']];
  const COLS = 7, CW = 98, CH = 88, CG = 6;
  const groupsOf = list => {
    const known = new Set(KWS.map(k => k[0]));
    return KWS.map(([k, en]) => ({ name: T(k, en), list: list.filter(g => (known.has(g.kw) ? g.kw : '无体系') === k) })).filter(g => g.list.length);
  };
  const groupH = g => Math.ceil(g.list.length / COLS) * (CH + CG) + 8;
  let drawId = 0;

  function loadImg(src) {
    return new Promise(resolve => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      if (/^https?:/.test(src) && !src.startsWith(location.origin)) img.crossOrigin = 'anonymous'; // 外站图不这样取，整张图就存不下来
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitText(ctx, text, maxW) {
    let s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }

  // 先画在看不见的画布上，画完再换上去：连着点几下也不会叠在一起
  async function drawReportCard(canvas, data) {
    const id = ++drawId, off = document.createElement('canvas');
    await paintCard(off, data);
    if (id !== drawId) return;
    canvas.width = off.width; canvas.height = off.height;
    canvas.getContext('2d').drawImage(off, 0, 0);
  }

  async function paintCard(canvas, data) {
    const all = data.allGifts || data.gifts || [];
    const groups = showAll && all.length ? groupsOf(all) : null;
    const W = 900, H = groups ? 764 + groups.reduce((a, g) => a + groupH(g), 0) + 92 : 1260;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const cs = typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement) : null;
    const bg = (cs?.getPropertyValue('--tt-bg') || '').trim() || '#11161f';
    const panel = (cs?.getPropertyValue('--tt-panel') || '').trim() || '#1a2434';
    const panel2 = (cs?.getPropertyValue('--tt-panel2') || '').trim() || '#141c28';
    const accent = (cs?.getPropertyValue('--tt-accent') || '').trim() || '#dfc18a';
    const gold = (cs?.getPropertyValue('--tt-gold') || '').trim() || '#f4cf8b';
    const stroke = (cs?.getPropertyValue('--tt-stroke') || '').trim() || '#374b63';

    // 1. 黑金渐变底纹
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const g1 = ctx.createRadialGradient(W * 0.85, 80, 20, W * 0.85, 120, 520);
    g1.addColorStop(0, 'rgba(223,193,138,0.22)');
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(120, H - 180, 20, 120, H - 180, 480);
    g2.addColorStop(0, 'rgba(110,231,183,0.10)');
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

    // 外框
    roundRect(ctx, 20, 20, W - 40, H - 40, 22);
    ctx.strokeStyle = 'rgba(244,207,139,0.36)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 2. 顶部标题区
    const today = localDay();
    // R291：放工具图标，一眼看得出是哪个工具做的
    const mark = await loadImg('overlay-icon-mark.png'), tx = mark ? 176 : 52, tw = 696 - tx;
    if (mark) ctx.drawImage(mark, 48, 42, 116, 116);
    ctx.fillStyle = gold;
    ctx.font = '700 17px "Microsoft YaHei", system-ui, sans-serif';
    ctx.fillText(T('镜牢指挥条 · 15 层镜牢通关战报', 'MD OVERLAY · 15F MIRROR DUNGEON CLEAR'), tx, 68);

    ctx.fillStyle = '#fff8ea';
    ctx.font = '800 38px "Microsoft YaHei", system-ui, sans-serif';
    ctx.fillText(fitText(ctx, data.teamName || '15F Run', tw), tx, 120);

    ctx.fillStyle = '#b9c9d8';
    ctx.font = '500 17px "Microsoft YaHei", system-ui, sans-serif';
    const subLine = [memoText.trim() || T('镜牢纪念', 'Mirror Dungeon Run'), today].join('  ·  ');
    ctx.fillText(fitText(ctx, subLine, tw), tx, 154);

    // 右上角评级徽章
    const badgeX = W - 188, badgeY = 46, badgeW = 136, badgeH = 104;
    roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 16);
    ctx.fillStyle = 'rgba(244,207,139,0.12)';
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff5dc';
    ctx.font = isEn() ? '800 34px Georgia, serif' : '800 34px "Microsoft YaHei", sans-serif';
    // 不打评级；到 15 层写“通关”，没到就写到了第几层
    ctx.fillText(isEn() ? (data.floor >= 15 ? 'CLEAR' : 'F' + (data.floor || 1)) : (data.floor >= 15 ? '通关' : (data.floor ? data.floor + ' 层' : '准备中')), badgeX + badgeW / 2, badgeY + 58);
    ctx.fillStyle = '#9ff0cd';
    ctx.font = '700 14px "Microsoft YaHei", sans-serif';
    ctx.fillText(data.floor ? T(data.floor >= 15 ? '第 15 层' : '进行中', `FLOOR ${data.floor}`) : T('还没进镜牢', 'NOT STARTED'), badgeX + badgeW / 2, badgeY + 86);
    ctx.textAlign = 'left';

    // 分隔线
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(52, 178); ctx.lineTo(W - 52, 178); ctx.stroke();

    // 3. 阵容头像条
    const lineup = (data.lineup || []).slice(0, 6);
    const idImgs = await Promise.all(lineup.map(x => loadImg(x.img)));
    ctx.fillStyle = gold;
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    ctx.fillText(T('出战阵容', 'LINEUP'), 52, 208);

    const slotW = 122, slotH = 92, gap = 12;
    for (let i = 0; i < lineup.length; i++) {
      const sx = 52 + i * (slotW + gap), sy = 220;
      roundRect(ctx, sx, sy, slotW, slotH, 10);
      ctx.fillStyle = panel2; ctx.fill();
      ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke();
      const im = idImgs[i];
      if (im) {
        ctx.save();
        roundRect(ctx, sx + 4, sy + 4, slotW - 8, 62, 7);
        ctx.clip();
        const r = Math.max((slotW - 8) / im.width, 62 / im.height);
        const dw = im.width * r, dh = im.height * r;
        ctx.drawImage(im, sx + 4 + (slotW - 8 - dw) / 2, sy + 4 + (62 - dh) / 3, dw, dh);
        ctx.restore();
      }
      ctx.fillStyle = '#edf3f8';
      ctx.font = '600 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(fitText(ctx, lineup[i].name, slotW - 10), sx + slotW / 2, sy + 83);
      ctx.textAlign = 'left';
    }

    // 4. 四项核心指标条
    const kpis = [
      { lab: T('已持有饰品', 'Owned Gifts'), val: String(data.ownedCount || 0), unit: T('件', '') },
      { lab: T('++ 满级强化', '++ Upgraded'), val: String(data.p2Count || 0), unit: T('件', '') },
      { lab: T('本队核心达成', 'Core Goals'), val: `${data.coreHit || 0}/${data.coreTotal || 0}`, unit: '' },
      { lab: T('已记录楼层', 'Reached Floor'), val: T(data.floor ? `${data.floor} 层` : '无', data.floor ? `${data.floor}F` : '-'), unit: '' },
    ];
    const kw = (W - 104 - 36) / 4;
    for (let i = 0; i < 4; i++) {
      const kx = 52 + i * (kw + 12), ky = 334;
      roundRect(ctx, kx, ky, kw, 76, 12);
      ctx.fillStyle = panel; ctx.fill();
      ctx.strokeStyle = i === 0 ? accent : stroke; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#a9bdd0';
      ctx.font = '500 13px "Microsoft YaHei", sans-serif';
      ctx.fillText(kpis[i].lab, kx + 14, ky + 26);
      ctx.fillStyle = i === 1 ? '#ffb273' : i === 2 ? '#9ff0cd' : '#fff7e6';
      ctx.font = '800 26px "Microsoft YaHei", sans-serif';
      ctx.fillText(kpis[i].val + (kpis[i].unit ? ' ' + kpis[i].unit : ''), kx + 14, ky + 60);
    }

    // 5. 15 层卡包路线（3 列 × 5 行）
    ctx.fillStyle = gold;
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    ctx.fillText(T('15 层卡包路线', '15-FLOOR THEME PACK ROUTE'), 52, 444);

    const plan = data.plan || [];
    const rw = (W - 104 - 24) / 3, rh = 44;
    for (let i = 0; i < 15; i++) {
      const col = Math.floor(i / 5), row = i % 5;
      const rx = 52 + col * (rw + 12), ry = 458 + row * (rh + 8);
      roundRect(ctx, rx, ry, rw, rh, 9);
      ctx.fillStyle = i >= 10 ? 'rgba(244,207,139,0.08)' : panel2;
      ctx.fill();
      ctx.strokeStyle = i >= 10 ? 'rgba(244,207,139,0.34)' : 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 楼层小徽章
      roundRect(ctx, rx + 8, ry + 10, 36, 24, 6);
      ctx.fillStyle = i >= 10 ? 'rgba(244,207,139,0.2)' : 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.fillStyle = i >= 10 ? gold : '#c5d4e2';
      ctx.font = '700 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText((i + 1) + 'F', rx + 26, ry + 26);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#eef4f8';
      ctx.font = '600 13.5px "Microsoft YaHei", sans-serif';
      ctx.fillText(fitText(ctx, plan[i] || '—', rw - 58), rx + 52, ry + 27);
    }

    // 6. 精选核心与 ++ 饰品展示（6 列 × 3 行 = 18 件）
    ctx.fillStyle = gold;
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    ctx.fillText(groups ? T(`全部饰品（${all.length} 件）`, `ALL E.G.O GIFTS (${all.length})`) : T(`本局精选核心与高强化饰品（共持有 ${data.ownedCount || 0} 件）`, `SIGNATURE & ++ E.G.O GIFTS (${data.ownedCount || 0} OWNED)`), 52, 748);

    const gifts = (data.gifts || []).slice(0, 18);
    const giftImgs = await Promise.all(gifts.map(g => loadImg(g.img)));
    const gw = (W - 104 - 50) / 6, gh = 114;
    if (groups) {
      const imgs = new Map(await Promise.all(all.map(async g => [g, await loadImg(g.img)])));
      let y = 764;
      for (const grp of groups) {
        ctx.fillStyle = '#fff7e6';
        ctx.font = `700 ${isEn() ? 13 : 16}px "Microsoft YaHei", sans-serif`;
        ctx.fillText(grp.name, 52, y + 36);
        ctx.fillStyle = '#a9bdd0';
        ctx.font = '500 12.5px "Microsoft YaHei", sans-serif';
        ctx.fillText(T(`${grp.list.length} 件`, `×${grp.list.length}`), 52, y + 56);
        grp.list.forEach((g, i) => drawGift(ctx, g, imgs.get(g), 124 + (i % COLS) * (CW + CG), y + Math.floor(i / COLS) * (CH + CG), CW, CH, 56, 5, panel2));
        y += groupH(grp);
      }
    } else if (gifts.length) {
      for (let i = 0; i < gifts.length; i++) {
        const c = i % 6, r = Math.floor(i / 6);
        const gx = 52 + c * (gw + 10), gy = 764 + r * (gh + 10);
        const g = gifts[i];
        roundRect(ctx, gx, gy, gw, gh, 10);
        ctx.fillStyle = panel2; ctx.fill();
        ctx.strokeStyle = g.level === '++' ? 'rgba(255,158,94,0.58)' : g.core ? 'rgba(244,207,139,0.45)' : 'rgba(255,255,255,0.1)';
        ctx.lineWidth = g.level === '++' ? 1.8 : 1.2;
        ctx.stroke();

        const im = giftImgs[i];
        if (im) {
          ctx.drawImage(im, gx + (gw - 64) / 2, gy + 10, 64, 64);
        }
        if (g.level === '+' || g.level === '++') {
          roundRect(ctx, gx + gw - 30, gy + 6, 24, 18, 5);
          ctx.fillStyle = g.level === '++' ? 'rgba(234,88,12,0.88)' : 'rgba(217,119,6,0.85)';
          ctx.fill();
          ctx.fillStyle = '#fff8ec';
          ctx.font = '800 11px Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(g.level, gx + gw - 18, gy + 19);
          ctx.textAlign = 'left';
        }
        ctx.fillStyle = '#edf3f8';
        ctx.font = '600 11.5px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(fitText(ctx, g.label, gw - 10), gx + gw / 2, gy + 98);
        ctx.textAlign = 'left';
      }
    } else {
      roundRect(ctx, 52, 764, W - 104, 120, 12);
      ctx.fillStyle = panel2; ctx.fill();
      ctx.fillStyle = '#9cb1c4';
      ctx.font = '500 15px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(T('提示：先用「扫描同步」同步本局已持有饰品，战报图会自动展示你的核心与 ++ 饰品图标！', 'Tip: Run Owned Gift Sync first to display your core & ++ E.G.O Gift artwork here!'), W / 2, 830);
      ctx.textAlign = 'left';
    }

    // 7. 底部水印条
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.moveTo(52, H - 82); ctx.lineTo(W - 52, H - 82); ctx.stroke();
    ctx.fillStyle = '#9eb2c6';
    ctx.font = '500 14px "Microsoft YaHei", sans-serif';
    if (mark) ctx.drawImage(mark, 50, H - 74, 44, 44);
    ctx.fillText(T('镜牢指挥条 · 免费边狱巴士 15 层镜牢攻略工具', 'MD Overlay · Free Limbus Company 15F Mirror Dungeon Companion'), mark ? 104 : 52, H - 46);
    ctx.fillStyle = gold;
    ctx.font = '700 18px Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('jinglaozh.cn', W - 52, H - 45);
    ctx.textAlign = 'left';
  }

  function drawGift(ctx, g, im, x, y, w, h, ic, top, fill) {
    roundRect(ctx, x, y, w, h, 9);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = g.level === '++' ? 'rgba(255,158,94,0.58)' : g.core ? 'rgba(244,207,139,0.45)' : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = g.level === '++' ? 1.8 : 1.2;
    ctx.stroke();
    if (im) ctx.drawImage(im, x + (w - ic) / 2, y + top, ic, ic);
    ctx.textAlign = 'center';
    if (g.level === '+' || g.level === '++') {
      roundRect(ctx, x + w - 27, y + 4, 23, 16, 5);
      ctx.fillStyle = g.level === '++' ? 'rgba(234,88,12,0.88)' : 'rgba(217,119,6,0.85)';
      ctx.fill();
      ctx.fillStyle = '#fff8ec';
      ctx.font = '800 11px Arial, sans-serif';
      ctx.fillText(g.level, x + w - 15.5, y + 16);
    }
    ctx.fillStyle = '#edf3f8';
    ctx.font = '600 12px "Microsoft YaHei", sans-serif';
    const full = ctx.measureText(g.label).width;
    if (full > w - 6 && full <= (w - 6) * 1.35) ctx.font = `600 ${Math.max(9, 12 * (w - 6) / full)}px "Microsoft YaHei", sans-serif`; // 稍长的名字缩一点，不截断
    ctx.fillText(fitText(ctx, g.label, w - 5), x + w / 2, y + h - 9);
    ctx.textAlign = 'left';
  }

  const modeBtns = () => [['all', T('全部饰品', 'All gifts')], ['top', T('精选 18 件', 'Top 18')]].map(([k, n]) => `<button type="button" data-r289="${k}" class="${(k === 'all') === showAll ? 'on' : ''}" aria-pressed="${(k === 'all') === showAll}">${n}</button>`).join('');

  function render(container) {
    const br = B();
    const data = br?.collect?.() || {};
    const presets = isEn()
      ? ['60 Adversity Clear', '15F Solo Clear', 'Zero-Death Clear']
      : ['60 制约满制约通关', '15 层通关纪念', '单通留念', '一遍稳过'];

    container.innerHTML = `<div class="r250cardWrap">
      <section class="r250ctrl">
        <div class="r247coopHead">
          <b>${T('15 层通关战报长图', '15F Clear Report Card')}</b>
          <small>${T('做好就能存图、发给别人', 'Generated locally — ready to share anywhere')}</small>
        </div>
        <div class="r250ctrlRow">
          <input id="r250memo" value="${esc(memoText)}" maxlength="36" placeholder="${T('加一句战报寄语（可选，如：60 制约一遍过）', 'Optional run note (e.g. 60 Adversity Clear)')}">
        </div>
        <div class="r247filters r289mode">${modeBtns()}</div>
        <div class="r247filters">${presets.map(p => `<button type="button" data-r250-pre="${esc(p)}">${esc(p)}</button>`).join('')}</div>
        <div class="r247acts">
          <button type="button" class="r247btn sync" data-r250-act="dl">${T('下载高清战报图 (.png)', 'Download PNG')}</button>
          <button type="button" class="r247btn pri" data-r250-act="copy">${T('复制图片到剪贴板', 'Copy Image')}</button>
        </div>
      </section>
      <div class="r250prevBox"><canvas id="r250canvas" width="900" height="1260"></canvas></div>
    </div>`;

    const canvas = container.querySelector('#r250canvas');
    lastCanvas = canvas;
    drawReportCard(canvas, data);

    if (!container.dataset.r250Bound) {
      container.dataset.r250Bound = '1';
      container.addEventListener('input', e => {
        if (e.target.id === 'r250memo') {
          memoText = e.target.value;
          const c = container.querySelector('#r250canvas');
          if (c) drawReportCard(c, B()?.collect?.() || {});
        }
      });
      container.addEventListener('click', async e => {
        const mode = e.target.closest?.('[data-r289]');
        if (mode) {
          showAll = mode.dataset.r289 === 'all';
          try { localStorage.setItem(ALL_KEY, showAll ? 'all' : 'top'); } catch {}
          const box = container.querySelector('.r289mode'); if (box) box.innerHTML = modeBtns();
          const c = container.querySelector('#r250canvas');
          if (c) drawReportCard(c, B()?.collect?.() || {});
          return;
        }
        const pre = e.target.closest?.('[data-r250-pre]');
        if (pre) {
          memoText = pre.dataset.r250Pre;
          const inp = container.querySelector('#r250memo');
          if (inp) inp.value = memoText;
          const c = container.querySelector('#r250canvas');
          if (c) drawReportCard(c, B()?.collect?.() || {});
          return;
        }
        const act = e.target.closest?.('[data-r250-act]')?.dataset?.r250Act;
        const c = container.querySelector('#r250canvas') || lastCanvas;
        if (!act || !c) return;
        if (act === 'dl') {
          const a = document.createElement('a');
          a.download = `镜牢战报-${(B()?.collect?.()?.teamName || '15F').replace(/[\\/:*?"<>|]/g, '')}-${localDay()}.png`;
          a.href = c.toDataURL('image/png');
          document.body.appendChild(a); a.click(); a.remove();
          B()?.toast?.(T('✓ 战报长图已保存', '✓ Clear card PNG saved'));
        } else if (act === 'copy') {
          try {
            const blob = await new Promise(r => c.toBlob(r, 'image/png'));
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            B()?.toast?.(T('✓ 已复制图片，按 Ctrl+V 就能发送', '✓ Image copied to clipboard!'));
          } catch {
            B()?.toast?.(T('当前环境不支持直接复制图片，请点左侧「下载高清战报图」', 'Clipboard image copy unavailable — please use Download PNG'));
          }
        }
      });
    }
  }

  window.MD_RUN_CARD = { render };
})();
