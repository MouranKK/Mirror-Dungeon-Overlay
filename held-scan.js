(function () {
  'use strict';

  // ===== 1. 经过 104/104 + 490全量压测验证的核心定位与去重引擎 =====
  const W = 680, H = 410, COLS = [67, 203, 339, 474, 610];

  function locate(d) {
    const out = [];
    for (const x of COLS) {
      let last = -10, start = 0, n = 0;
      const end = () => {
        if (n < 24) return;
        // R290：图案的金色和等级数字连成一片时会很长，数字在最上面，按开头定位
        const weak = n > 42;
        const y = weak ? start + 52 : Math.round((start + last) / 2) + 35;
        if (y < 54 || y > 356) return;
        const sig = [], counts = [0, 0];
        for (let v = -34; v <= 34; v += 5) for (let u = -34; u <= 34; u += 5) {
          const k = ((y + v) * W + x + u) * 4;
          sig.push(d[k], d[k + 1], d[k + 2]);
        }
        for (let v = -45; v < -25; v++) for (let u = -4; u < 48; u++) {
          const k = ((y + v) * W + x + u) * 4;
          if (d[k + 2] > 241 && d[k + 1] > 85 && d[k + 1] < 213 && d[k] < 50) counts[+(u >= 23)]++;
        }
        out.push({ x, y, sig, level: counts[1] > 110 ? (counts[0] > 110 ? '++' : '+') : '普通', weak });
      };
      for (let v = 0; v < H; v++) {
        let count = 0;
        for (let k = (v * W + x - 53) * 4; k <= (v * W + x - 26) * 4; k += 4) {
          if (d[k + 2] > 208 && d[k + 1] > 139 && d[k + 1] < 222 && d[k] < 62) count++;
        }
        if (count < 3) continue;
        if (v - last > 3) { end(); start = v; n = 0; }
        last = v; n++;
      }
      end();
    }
    const cells = align(out, d).sort((a, b) => a.y - b.y);
    return cells;
  }

  // R290：真格子一排排对齐（排距 122）。饰品图案里的金色会被当成等级数字，在两排中间多切出半件——对不齐的不要
  const ROW = 122;
  // R291：上下两条框线都露出来才算完整一格；露一半的不拿来认
  function edges(d, x, y) {
    const line = (a, z) => {
      for (let v = a; v <= z; v++) {
        if (y + v < 0 || y + v >= H) continue;
        let n = 0;
        for (let u = -24; u <= 24; u++) { const k = ((y + v) * W + x + u) * 4; if (Math.max(d[k], d[k + 1], d[k + 2]) > 40) n++; }
        if (n < 46) continue;
        // R300：格子之间的空隙也是亮的，说明这是游戏列表的外框，不是格子的框线（最底下一排被挡住一截时会认错）
        let g = 0;
        const side = x > 600 ? -1 : 1;
        for (let u = 64; u <= 72; u++) { const k = ((y + v) * W + x + side * u) * 4; if (Math.max(d[k], d[k + 1], d[k + 2]) > 40) g++; }
        if (g < 6) return true;
      }
      return false;
    };
    return [line(-60, -49), line(52, 63)];
  }
  function align(all, d) {
    for (const c of all) { const [a, b] = edges(d, c.x, c.y); c.full = a && b; c.edge = a || (b && c.y < 62); } // 上框线该看得见却没有的，不算
    // R300：游戏的金色鼠标箭头会被当成等级数字；上下框线都没有、同一排也没有别的格子，就不是饰品
    const cells = all.filter(c => c.edge || all.some(o => o.edge && Math.abs(o.y - c.y) < 8));
    if (cells.length < 2) return cells.filter(c => !c.weak);
    const near = (a, b) => { const m = (((a.y - b.y) % ROW) + ROW) % ROW; return Math.min(m, ROW - m) < 12; };
    // 半件图的正中间是上一格的底边，会有横贯的亮线；只在票数打平时用来分真假
    const seam = c => {
      for (let v = -12; v <= 12; v++) {
        let n = 0;
        for (let u = -24; u <= 24; u++) { const k = ((c.y + v) * W + c.x + u) * 4; if (Math.max(d[k], d[k + 1], d[k + 2]) > 80) n++; }
        if (n >= 47) return 1;
      }
      return 0;
    };
    let best = null;
    for (const c of cells) if (!c.weak) {
      const g = cells.filter(o => near(o, c)), n = g.filter(o => !o.weak).length;
      if (!best || n > best.n || (n === best.n && !g.includes(best.c) && seam(c) < seam(best.c))) best = { c, g, n };
    }
    if (!best) return [];
    // R300：“主题卡包限定”和“常规”两段中间隔着标题，排距对不上；离已认定的格子够一整排远、有框线的，是另一段
    const keep = [...best.g];
    for (;;) {
      const rest = cells.filter(c => c.edge && !keep.includes(c) && keep.every(o => Math.abs(o.y - c.y) > 108));
      let more = null;
      for (const c of rest) if (!c.weak) { const g = rest.filter(o => near(o, c)); if (!more || g.length > more.length) more = g; }
      if (!more) return keep;
      keep.push(...more);
    }
  }

  function diff(a, b) {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
    return s / a.length;
  }

  // R300：整格对不上时，用露出的半排画面对位置。把五列图标压成一行行的颜色，上下移动找最像的地方
  const LN = 174;
  function strip(d) {
    const o = new Uint8Array(LN * 105);
    let i = 0;
    for (let l = 0; l < LN; l++) for (const x of COLS) for (let u = -36; u <= 36; u += 12) { const k = ((l * 2 + 4) * W + x + u) * 4; o[i++] = d[k]; o[i++] = d[k + 1]; o[i++] = d[k + 2]; }
    return o;
  }
  function slide(a, b) { // b 比 a 往下滚了多少像素；没把握返回 null
    const cost = [];
    for (let m = 36 - LN; m <= LN - 36; m++) {
      let t = 0, n = 0;
      for (let l = Math.max(0, -m); l < LN && l + m < LN; l++) for (let c = 0; c < 105; c++) { t += Math.abs(a[(l + m) * 105 + c] - b[l * 105 + c]); n++; }
      cost.push([m, t / n]);
    }
    const best = cost.reduce((p, q) => q[1] < p[1] ? q : p), next = Math.min(...cost.filter(q => Math.abs(q[0] - best[0]) > 6).map(q => q[1]));
    return best[1] < 18 && next > best[1] * 1.6 + 4 ? best[0] * 2 : null;
  }

  const mid = a => [...a].sort((p, q) => p - q)[a.length >> 1];
  class ScrollScan {
    constructor() { this.prev = []; this.offset = 0; this.slots = []; this.gap = false; this.strip = null; }
    // R300：断开后，滚回任何扫过的地方都能接上。至少三格图案和位置都对得上才算
    relocate(cells) {
      const hits = [];
      cells.forEach((a, i) => { for (const s of this.slots) if (s.x === a.x && s.samples.length) {
        const error = Math.min(...s.samples.map(q => diff(q, a.sig)));
        if (error < 20) hits.push({ i, at: s.pos - a.y, error });
      } });
      let best = null;
      for (const h of hits) { const g = hits.filter(q => Math.abs(q.at - h.at) < 6), n = new Set(g.map(q => q.i)).size, e = g.reduce((t, q) => t + q.error, 0) / g.length; if (!best || n > best.n || (n === best.n && e < best.e)) best = { n, e, at: h.at }; }
      if (!best || best.n < 3) return null;
      const seen = cells.filter(a => this.slots.some(s => s.x === a.x && s.samples.length && Math.abs(s.pos - a.y - best.at) < 12)).length;
      return best.n >= seen * 0.7 ? best.at : null;
    }
    feed(d) {
      const cells = locate(d);
      if (!cells.length) return { empty: true, gap: this.gap, tasks: [] };
      const pairs = [];
      for (const a of cells) for (const b of this.prev) if (a.x === b.x) {
        const error = diff(a.sig, b.sig);
        if (error < 24) pairs.push({ dy: b.y - a.y, error });
      }
      if (this.prev.length) {
        // R300：滚得快时深色饰品会互相像，光看“有两格像”会接错一排。重叠的格子要大部分都对得上才算
        const fits = dy => { const E = []; for (const a of cells) { const b = this.prev.find(q => q.x === a.x && Math.abs(q.y - a.y - dy) < 8); if (b) E.push(diff(a.sig, b.sig)); } return E.length > 0 && E.filter(e => e < 24).length >= E.length * 0.7; };
        const candidates = pairs.map(p => ({ ...p, count: pairs.filter(q => Math.abs(p.dy - q.dy) < 5).length }));
        const best = candidates.sort((a, b) => b.count - a.count || a.error - b.error).find(c => fits(c.dy));
        if (!best || (best.count < 2 && best.error > 10)) {
          const dy = this.strip ? slide(this.strip, strip(d)) : null, back = dy === null ? this.relocate(cells) : this.offset + dy;
          if (back === null) { this.gap = true; return { gap: true, tasks: [] }; }
          this.offset = back;
        } else this.offset += mid(pairs.filter(q => Math.abs(best.dy - q.dy) < 5).map(q => q.dy));
        // R300：跟已记下的格子对齐，每一步差的一两个像素不会越积越多
        const off = [];
        for (const a of cells) { const s = this.slots.find(q => q.x === a.x && Math.abs(q.pos - this.offset - a.y) < 30); if (s && s.samples.some(q => diff(q, a.sig) < 24)) off.push(s.pos - this.offset - a.y); }
        if (off.length > 1) this.offset += mid(off);
      }
      this.prev = cells; this.gap = false; this.strip = strip(d);
      const tasks = [];
      for (const a of cells) {
        const pos = this.offset + a.y;
        let slot = this.slots.find(s => s.x === a.x && Math.abs(s.pos - pos) < 45);
        if (!slot) { slot = { id: this.slots.length, x: a.x, pos, samples: [], seen: 0 }; this.slots.push(slot); }
        slot.seen++;
        if (!a.full) {
          if (slot.samples.length || (slot.half = (slot.half || 0) + 1) > 2) continue;
          tasks.push({ id: slot.id, x: a.x, y: a.y, level: a.level, full: false });
          continue;
        }
        if (slot.samples.length >= 6) continue;
        if (slot.samples.length >= 2 && slot.samples.some(s => diff(s, a.sig) < 3)) continue;
        if (slot.samples.length >= 3 && Math.abs(slot.lastY - a.y) < 25) continue;
        slot.lastY = a.y;
        slot.samples.push(a.sig);
        tasks.push({ id: slot.id, x: a.x, y: a.y, level: a.level, full: true });
      }
      return { tasks, gap: false };
    }
  }

  function extractTile(d, x, y) {
    const a = new Uint8Array(136 * 136 * 4);
    for (let j = 0; j < 136; j++) {
      const k = (Math.min(409, Math.max(0, y + j - 68)) * 680 + x - 68) * 4;
      a.set(d.subarray(Math.max(0, k), k + 544), j * 544);
    }
    return a;
  }

  // R291：看得够清楚才算数。标准是用真实画面量的：正确答案被拿掉时，旧标准硬认 52 次，这个 16 次
  const clearLook = x => x.name !== '未识别' && ((x.score >= 0.75 && x.score + 2 * (x.margin || 0) >= 1) || (x.score >= 0.93 && x.margin >= 0.015));
  function aggregate(all) {
    const full = all.filter(x => x.full), v = full.length ? full : all;
    const count = (list, key) => {
      const m = new Map();
      for (const a of list) m.set(a[key], (m.get(a[key]) || 0) + 1);
      return [...m].sort((p, q) => q[1] - p[1]);
    };
    const sure = full.filter(clearLook), names = count(sure, 'name');
    const ev = x => (x.score || 0) + 2 * (x.margin || 0);
    const top = (sure.length ? sure.filter(x => x.name === names[0][0]) : v).reduce((p, q) => ev(q) > ev(p) ? q : p);
    const lv = count(sure.length ? sure : v, 'level');
    // R300：少问一点。等级和体系都对得上时，看一次就极清楚的、或两次同名且领先很多的，直接记。
    // 用录屏 155 格反过来测过（故意拿掉正确答案）：这两条没有多认错一件
    const one = names.length === 1 && lv[0][1] === sure.length && sure.some(x => x.fit && x.score >= 0.92 && x.margin >= 0.15);
    const two = names.length < 2 && full.filter(x => x.fit && x.score >= 0.65 && x.margin >= 0.28).length >= 2 && new Set(full.map(x => x.name)).size === 1 && new Set(full.map(x => x.level)).size === 1;
    return {
      name: top.name, level: lv[0][0], best: top.score, half: !full.length,
      // 两次完整画面都看清、名字一致，才直接记下；其余问玩家
      uncertain: !one && !two && (!sure.length || names[0][1] < 2 || names.length > 1 || lv[0][1] / (sure.length || v.length) < 0.6),
      alts: [...new Set([...(top.alts || [top.name]), ...v.flatMap(x => x.alts || [x.name])])].slice(0, 6),
    };
  }

  function quickHash(d) {
    let h = 0;
    for (let i = 0; i < d.length; i += 2903) h = ((h << 5) - h + d[i]) | 0;
    return h;
  }

  // ===== 2. 工具辅助与中英双语支持 =====
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isEn = () => typeof document !== 'undefined' && document.documentElement?.lang === 'en';
  const T = (zh, en) => isEn() ? en : zh;
  const dispGift = cn => {
    if (!isEn()) return cn;
    const d = window.MD_I18N_DATA?.gifts;
    if (d?.[cn]) return d[cn];
    const kb = window.MD_I18N_EN_KB?.gifts;
    if (kb?.[cn]?.en) return kb[cn].en;
    const m = window.MD_IMAGE_CATALOG?.gifts?.[cn];
    return m?.name || cn;
  };
  const resolveGiftInput = raw => {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (!isEn()) return B()?.canonical ? B().canonical(s) : s;
    const low = s.toLowerCase();
    const d = window.MD_I18N_DATA?.gifts || {};
    for (const [cn, en] of Object.entries(d)) if (String(en).toLowerCase() === low) return cn;
    const all = B()?.allGiftNames?.() || [];
    for (const cn of all) if (dispGift(cn).toLowerCase() === low) return cn;
    return B()?.canonical ? B().canonical(s) : s;
  };
  const dispTeam = () => {
    const br = B();
    const id = br?.teamId?.() || '';
    const zh = br?.teamName?.() || '';
    if (!isEn()) return zh;
    const t = window.MD_I18N_DATA?.teams?.[id];
    const en = typeof t === 'string' ? t : (t?.name || t?.card || '');
    return en || document.getElementById('r22team')?.textContent?.trim() || zh;
  };
  const sep = () => isEn() ? ', ' : '、';
  const semi = () => isEn() ? '; ' : '；';
  const dispLv = lv => lv === '普通' ? T('普通', 'Base') : lv;
  const B = () => window.MD_HELD_BRIDGE || null;
  const hasDesktopCapture = () => !!(window.MD_WINDOW?.heldJob && navigator?.mediaDevices?.getDisplayMedia);

  // ===== 3. 扫描状态（跨面板切换保留进度，支持暂停与断点续扫） =====
  const S = {
    run: 0,
    scan: new ScrollScan(),
    stream: null,
    video: null,
    timer: 0,
    rvfcId: 0,
    active: false,
    paused: false,
    ended: false,
    started: false,
    reconnecting: false,
    syncedAt: 0,
    syncMode: 'merge', // 'merge' | 'replace'
    queue: 0,
    votes: [],
    manual: new Map(),
    filter: 'all',
    search: '',
    editingId: -1,
    jobTiles: {}, // R265：每件饰品留一张看得最清楚的游戏原图，待确认时给玩家对着选
    tiles: {},
    skip: new Set(),
    pickQ: null, // null＝没在搜；字符串＝正在搜名字
    empty: 0,
    lastGap: false,
    lastVideo: -1,
    frameSeq: 0,
    lastFrameSeq: -1,
    lastHash: -1,
    lastUpdate: 0,
    lastReconnect: 0,
    pixelStaleAt: 0,
    stationaryAt: 0,
    scale: 100,
    dx: 0,
    dy: 0,
    autoCal: null,
    autoCalKey: '',
    calCanvas: null,
    msg: '',
    msgWarn: false,
    previewOpen: false,
  };

  let rootEl = null;

  function setMsg(text, warn, hold) {
    if (!hold && Date.now() < (S.msgHold || 0)) return; // 刚点完的结果多留几秒，别被扫描提示盖掉
    S.msgHold = hold ? Date.now() + 6000 : 0;
    S.msg = text;
    S.msgWarn = !!warn;
    const el = rootEl?.querySelector('#r247msg');
    if (el) {
      el.textContent = text;
      el.classList.toggle('warn', !!warn);
    }
  }

  function getRows() {
    const unique = new Map();
    for (const [id, v] of S.votes.entries()) {
      if (!v || S.manual.get(id)?.drop) continue;
      const o = S.manual.get(id) || aggregate(v);
      if (o.half && S.votes.some(q => q?.some(x => x.full))) continue; // 只露出一半的先不记
      const canon = B()?.canonical ? B().canonical(o.name) : o.name;
      const item = { ...o, name: canon, id };
      const old = unique.get(canon);
      if (!old || (o.manual && !old.manual) || (!old.manual && (Number(!o.uncertain) - Number(!old.uncertain) || (o.best || 0) - (old.best || 0)) > 0)) unique.set(canon, item);
    }
    return [...unique.values()];
  }

  // ===== R265：待确认的饰品不用去翻图鉴——左边放游戏里的原图，右边放最像的几件，点一下就好 =====
  const settled = () => !S.queue && (!S.active || S.paused || (S.stationaryAt && Date.now() - S.stationaryAt > 3500));
  const halfCount = () => S.votes.some(q => q?.some(x => x.full)) ? S.votes.filter((v, id) => v && !S.manual.has(id) && !v.some(x => x.full)).length : 0;
  const pendingPicks = () => settled() ? getRows().filter(x => x.uncertain && !x.manual && !S.skip.has(x.id)) : [];
  function tileUrl(id) {
    const t = S.tiles[id];
    if (!t) return '';
    if (!t.url) {
      const c = document.createElement('canvas'); c.width = c.height = 136;
      const g = c.getContext('2d'), im = g.createImageData(136, 136), a = t.tile;
      for (let i = 0; i < a.length; i += 4) { im.data[i] = a[i + 2]; im.data[i + 1] = a[i + 1]; im.data[i + 2] = a[i]; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); t.url = c.toDataURL('image/png');
      const m = document.createElement('canvas'); m.width = m.height = 80; m.getContext('2d').drawImage(c, 6, 6, 124, 124, 0, 0, 80, 80); t.small = m.toDataURL('image/jpeg', 0.85);
    }
    return t.url;
  }
  const tileSmall = id => tileUrl(id) && S.tiles[id].small;
  // R290：整排小图，框出是哪一件，回游戏里好找
  function whereHtml(id) {
    const t = S.tiles[id], s = S.scan.slots[id];
    if (!t?.row || !s) return '';
    t.rowUrl ||= t.row.toDataURL('image/jpeg', 0.85);
    const col = COLS.indexOf(s.x);
    let row = 1, last = null; // 两段之间隔着标题，按真有几排来数
    for (const p of S.scan.slots.map(q => q.pos).sort((a, b) => a - b)) { if (p > s.pos - 45) break; if (last === null || p - last > 45) { row++; last = p; } }
    return `<div class="r290where"><div class="r290row"><img src="${t.rowUrl}" alt=""><i style="left:${((s.x - 62) / W * 100).toFixed(1)}%"></i></div><small>${T(`从开始扫的那排往下数第 ${row} 排，左起第 ${col + 1} 个`, `Row ${row} from where the scan began, column ${col + 1}`)}</small></div>`;
  }
  function extraHtml() {
    const L = S.extraTeam === B()?.teamId?.() ? S.extra || [] : [];
    if (!L.length) return '';
    return `<section class="r265pick r292extra">
      <div class="r265ph"><b>${T(`这 ${L.length} 件这次没扫到`, `${L.length} gifts were not in this scan`)}</b></div>
      <p>${T('本局里还记着它们，战报图也会画出来。真有的点一下留着，其余一起去掉。', 'Still recorded for this run. Click one to keep it, then remove the rest.')}</p>
      <div class="r265alts">${L.map(n => pickBtn(n).replace('data-r265-pick', 'data-r292-keep')).join('')}</div>
      <div class="r265pf"><button type="button" class="r247btn pri" data-r247="extra-drop">${T(`去掉这 ${L.length} 件`, `Remove ${L.length}`)}</button><button type="button" class="r247btn ghost" data-r247="extra-keep">${T('都留着', 'Keep all')}</button></div>
    </section>`;
  }
  const pickBtn = n => `<button type="button" class="r265alt" data-r265-pick="${esc(n)}">${B()?.giftThumb ? B().giftThumb(n) : ''}<b>${esc(dispGift(n))}</b></button>`;
  function pickMatches() {
    const q = (S.pickQ || '').trim().toLowerCase();
    if (!q) return `<p class="minor">${T('打一两个字就会列出来', 'Type a few letters')}</p>`;
    const hit = (B()?.allGiftNames?.() || []).filter(n => n.toLowerCase().includes(q) || dispGift(n).toLowerCase().includes(q)).slice(0, 8);
    return hit.map(pickBtn).join('') || `<p class="minor">${T('没有这个名字，换个字试试', 'No match')}</p>`;
  }
  function pickHtml() {
    const list = pendingPicks(), x = list[0];
    if (!x) return '';
    const url = tileUrl(x.id), where = whereHtml(x.id), alts = x.alts.filter(n => n && n !== '未识别').slice(0, 4), find = S.pickQ !== null || !alts.length;
    return `<section class="r265pick" data-id="${x.id}">
      <div class="r265ph"><b>${T('游戏里这件是哪个？', 'Which gift is this?')}</b><small>${T(`还有 ${list.length} 件`, `${list.length} left`)}</small></div>
      ${where}
      <div class="r265pb">
        <div class="r265src">${url ? `<img src="${url}" alt="">` : '<span>?</span>'}<small>${T('游戏原图', 'In game')}${x.level !== '普通' ? ' ' + esc(x.level) : ''}</small></div>
        <div class="r265alts">${find ? pickMatches() : alts.map(pickBtn).join('')}</div>
      </div>
      <div class="r265pf">${find
        ? `<input id="r265pickQ" value="${esc(S.pickQ || '')}" placeholder="${T('输入饰品名', 'Gift name')}" autocomplete="off">${alts.length ? `<button type="button" class="r247btn ghost" data-r247="pick-back">${T('返回', 'Back')}</button>` : ''}`
        : `<button type="button" class="r247btn ghost" data-r247="pick-find">${T('都不是，搜名字', 'None of these — search')}</button>`}<button type="button" class="r247btn ghost" data-r247="pick-skip">${T('跳过', 'Skip')}</button></div>
    </section>`;
  }

  function trackFrames() {
    if (!S.video?.requestVideoFrameCallback) return;
    const onFrame = () => {
      S.frameSeq++;
      if (S.active) S.rvfcId = S.video.requestVideoFrameCallback(onFrame);
    };
    S.rvfcId = S.video.requestVideoFrameCallback(onFrame);
  }

  function stopCapture() {
    clearInterval(S.timer); S.timer = 0;
    if (S.rvfcId && S.video?.cancelVideoFrameCallback) {
      try { S.video.cancelVideoFrameCallback(S.rvfcId); } catch {}
    }
    S.rvfcId = 0; S.active = false; S.paused = false; S.ended = true; S.reconnecting = false;
    if (S.stream) {
      for (const tr of S.stream.getTracks()) try { tr.stop(); } catch {}
      S.stream = null;
    }
    if (S.video) {
      S.video.pause();
      S.video.srcObject = null;
      S.video.removeAttribute('src');
    }
    try { window.MD_FLOOR_FOLLOW?.resumeAfterHeld?.(); } catch {}
    refreshUI();
  }

  async function reconnectStream() {
    if (S.reconnecting || !S.active || S.paused) return;
    const now = Date.now();
    if (now - S.lastReconnect < 2200) return;
    S.reconnecting = true; S.lastReconnect = now;
    setMsg(T('抓帧停滞，正在自动重连 Limbus Company 窗口（已保留识别结果）…', 'Capture stalled, auto-reconnecting to Limbus Company (progress kept)…'), true);
    try {
      const old = S.stream;
      const next = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 30 } }, audio: false });
      if (!S.active) { for (const tr of next.getTracks()) tr.stop(); return; }
      S.stream = next; S.video.srcObject = next;
      next.getVideoTracks()[0].onended = () => {
        if (S.stream !== next) return;
        if (S.active && !S.paused) { reconnectStream(); return; }
        stopCapture();
        setMsg(T('游戏窗口共享已中断，已保留结果。点「继续识别」可接回。', 'Window capture ended (results kept). Click Resume to continue.'), true);
      };
      await S.video.play();
      if (old) for (const tr of old.getTracks()) try { tr.stop(); } catch {}
      S.lastVideo = -1; S.lastFrameSeq = -1; S.lastHash = -1;
      S.lastUpdate = Date.now(); S.pixelStaleAt = Date.now();
      trackFrames();
      setMsg(T('已重新接上游戏窗口，请继续慢慢往下滚动。', 'Reconnected to game window. Continue scrolling slowly.'), false);
    } catch {
      setMsg(T('画面暂无更新，请确认游戏未最小化（已保留识别结果）。', 'No frame updates. Ensure the game is not minimized (results kept).'), true);
    } finally {
      S.reconnecting = false;
    }
  }

  // R252：跨分辨率自动 5 列精准对齐（实测 1800×998 / 720p / 1080p / 2K / 4K / 16:10 / 21:9 均误差 <1px，0/15→15/15）
  // R291：16:10、超宽屏四周有黑边时，按中间真正的 16:9 游戏画面来量
  function gameBox(video) {
    const w = video.videoWidth, h = video.videoHeight, full = { x: 0, y: 0, w, h };
    const r = w / h;
    if (Math.abs(r - 16 / 9) < 0.03) return full;
    const bw = r > 16 / 9 ? Math.round(h * 16 / 9) : w, bh = r > 16 / 9 ? h : Math.round(w * 9 / 16);
    const box = { x: Math.round((w - bw) / 2), y: Math.round((h - bh) / 2), w: bw, h: bh };
    const c = document.createElement('canvas'); c.width = 96; c.height = 54;
    const g = c.getContext('2d', { willReadFrequently: true });
    const dark = (x, y, a, b) => {
      if (a < 2 || b < 2) return true;
      g.drawImage(video, x, y, a, b, 0, 0, 96, 54);
      const d = g.getImageData(0, 0, 96, 54).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) > 14) n++;
      return n < 60;
    };
    const bars = r > 16 / 9 ? dark(0, 0, box.x - 2, h) && dark(box.x + bw + 2, 0, w - box.x - bw - 2, h) : dark(0, 0, w, box.y - 2) && dark(0, box.y + bh + 2, w, h - box.y - bh - 2);
    return bars ? box : full;
  }

  function autoCalibrateGrid(video) {
    const gb = gameBox(video), iw = gb.w, ih = gb.h;
    if (iw < 480 || ih < 270) return null;
    const x0 = gb.x + Math.floor(iw * 0.44), x1 = gb.x + Math.floor(iw * 0.96);
    const y0 = gb.y + Math.floor(ih * 0.28), y1 = gb.y + Math.floor(ih * 0.80);
    const cw = Math.max(1, x1 - x0), ch = Math.max(1, y1 - y0);
    if (!S.calCanvas) S.calCanvas = document.createElement('canvas');
    if (S.calCanvas.width !== cw || S.calCanvas.height !== ch) { S.calCanvas.width = cw; S.calCanvas.height = ch; }
    const cctx = S.calCanvas.getContext('2d', { willReadFrequently: true });
    cctx.drawImage(video, x0, y0, cw, ch, 0, 0, cw, ch);
    const d = cctx.getImageData(0, 0, cw, ch).data; // RGBA
    const colHist = new Int32Array(cw);
    for (let y = 0; y < ch; y += 2) {
      const row = y * cw * 4;
      for (let x = 0; x < cw; x++) {
        const p = row + x * 4;
        const r = d[p], g = d[p + 1], b = d[p + 2];
        if (r > 208 && g > 139 && g < 222 && b < 62) colHist[x]++;
      }
    }
    const minP = Math.round(ih * 0.115), maxP = Math.round(ih * 0.155);
    let best = { score: 0, sx: 0, pitch: 0 };
    for (let pitch = minP; pitch <= maxP; pitch++) {
      const bw = Math.max(8, Math.round(pitch * 0.17));
      const maxSx = cw - pitch * 4 - bw;
      for (let sx = 0; sx <= maxSx; sx += 2) {
        let sc = 0, colsHit = 0;
        for (let c = 0; c < 5; c++) {
          const cx = sx + c * pitch;
          let colSum = 0;
          for (let dx = 0; dx < bw; dx++) colSum += colHist[cx + dx];
          if (colSum >= 12) colsHit++;
          sc += Math.sqrt(Math.max(0, colSum));
        }
        if (colsHit >= 4 && sc > best.score) best = { score: sc, sx, pitch };
      }
    }
    if (!best.pitch) return null;
    const bw = Math.max(8, Math.round(best.pitch * 0.17));
    const pts = [];
    for (let c = 0; c < 5; c++) {
      const lo = Math.max(0, best.sx + c * best.pitch - 6);
      const hi = Math.min(cw - 1, best.sx + c * best.pitch + bw + 6);
      let sw = 0, sxw = 0;
      for (let x = lo; x <= hi; x++) {
        const v = colHist[x];
        if (v >= 4) { sw += v; sxw += x * v; }
      }
      if (sw >= 15) pts.push([c, sxw / sw]);
    }
    if (pts.length < 4) return null;
    const n = pts.length;
    const mc = pts.reduce((s, p) => s + p[0], 0) / n;
    const mx = pts.reduce((s, p) => s + p[1], 0) / n;
    let num = 0, den = 0;
    for (const [c, x] of pts) { num += (c - mc) * (x - mx); den += (c - mc) * (c - mc); }
    const pitch = den > 0 ? num / den : best.pitch;
    const center0 = x0 + (den > 0 ? (mx - pitch * mc) : (best.sx + bw / 2));
    const k = pitch / 135.75;
    // R253：同步自动校准上下 Y 位置（同时兼容「选包页无页签」与「地图页带 4 个页签 + 主题卡包限定标题」向下偏移 ~65px）
    const rowHist = new Int32Array(ch);
    for (let c = 0; c < 5; c++) {
      const lx = Math.max(0, Math.round(center0 - x0 + c * pitch - bw * 0.7));
      const rx = Math.min(cw - 1, Math.round(center0 - x0 + c * pitch + bw * 0.7));
      for (let y = 0; y < ch; y++) {
        const row = y * cw * 4;
        for (let x = lx; x <= rx; x += 2) {
          const p = row + x * 4;
          if (d[p] > 208 && d[p + 1] > 139 && d[p + 1] < 222 && d[p + 2] < 62) rowHist[y]++;
        }
      }
    }
    let firstRowY = -1, run = 0;
    for (let y = 0; y < ch; y++) {
      if (rowHist[y] >= 8) {
        if (++run >= 10) { firstRowY = y - run + 1; break; }
      } else run = 0;
    }
    // 首排金色角标上沿在 680x410 取景框里理想位于 y≈36（中心 y≈90，可完整容纳 3 满排 90/218/346）
    const autoCropY = firstRowY >= 0
      ? Math.max(gb.y + Math.round(ih * 0.25), Math.min(gb.y + Math.round(ih * 0.44), Math.round(y0 + firstRowY - 36 * k)))
      : gb.y + Math.round(ih * 0.322);
    return { cropX: center0 - 27.5 * k, cropY: autoCropY, k, cols: pts.length };
  }

  function captureFrame() {
    if (!S.active || S.paused || S.reconnecting) return;
    const canvas = rootEl?.querySelector('#r247crop');
    if (!canvas || !S.video) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const now = Date.now();
    const track = S.stream?.getVideoTracks?.()[0];
    const trackDead = !track || track.readyState !== 'live' || track.muted;
    const noNewFrame = S.video.currentTime === S.lastVideo && S.frameSeq === S.lastFrameSeq;
    if (!S.video.videoWidth || S.video.readyState < 2 || trackDead) {
      if (now - S.lastUpdate > 1800) reconnectStream();
      return;
    }
    if (noNewFrame) {
      if (now - S.lastUpdate > 1800) {
        try { S.video.play().catch(() => {}); } catch {}
        reconnectStream();
      }
      return;
    }
    S.lastUpdate = now;
    S.lastVideo = S.video.currentTime;
    S.lastFrameSeq = S.frameSeq;

    const w = S.video.videoWidth, h = S.video.videoHeight;
    const calKey = w + 'x' + h;
    if (!S.autoCal || S.autoCalKey !== calKey) {
      const cal = autoCalibrateGrid(S.video);
      if (cal) { S.autoCal = cal; S.autoCalKey = calKey; }
    }
    let cropX, cropY, k;
    if (S.autoCal) {
      k = S.autoCal.k * (S.scale / 100);
      cropX = S.autoCal.cropX + S.dx * k;
      cropY = S.autoCal.cropY + S.dy * k;
    } else {
      const top = h / w > 0.55 ? 0 : Math.max(0, Math.min(44, Math.round(h * 0.021)));
      k = (h - top) / 1024 * (S.scale / 100);
      cropX = w / 2 + (-19 + S.dx) * k;
      cropY = top + (322 + S.dy) * k;
    }
    ctx.drawImage(S.video, cropX, cropY, 680 * k, 410 * k, 0, 0, 680, 410);
    const d = ctx.getImageData(0, 0, 680, 410).data;
    const ph = quickHash(d);
    if (ph !== S.lastHash) { S.lastHash = ph; S.pixelStaleAt = now; }
    else if (now - S.pixelStaleAt > 4500 && now - S.lastReconnect > 6000) {
      reconnectStream();
      return;
    }
    for (let i = 0; i < d.length; i += 4) { const r = d[i]; d[i] = d[i + 2]; d[i + 2] = r; }
    const oldOff = S.scan.offset;
    const res = S.scan.feed(d);
    if (res.empty) {
      if (++S.empty === 2) { const cal = autoCalibrateGrid(S.video); if (cal) { S.autoCal = cal; S.autoCalKey = calKey; } }
      if (S.empty >= 3) setMsg(T('未看到完整 5 列图标，请确认游戏在「已持有」页，或展开下方微调对齐。', 'No 5-column gift grid detected. Open "Owned" gifts or adjust alignment below.'), true);
      return;
    }
    S.empty = 0;
    if (res.gap) {
      S.lastGap = true;
      setMsg(T('滚得太快，断开了。往回滚到扫过的地方，会自动接上。', 'Scroll gap — scroll back to any scanned part to reconnect.'), true);
      return;
    }
    if (!S.stationaryAt || Math.abs(S.scan.offset - oldOff) > 2 || S.lastGap) S.stationaryAt = now;
    S.lastGap = false;
    if (now - S.stationaryAt > 3500 && !S.queue && halfCount()) {
      if (!rootEl?.querySelector('.r265pick') && pendingPicks().length) refreshUI();
      setMsg(T(`还有 ${halfCount()} 件只露出一半，没有记下。再滚一点，让它整格露出来。`, `${halfCount()} gifts are only half visible — scroll a little so they show fully.`), true);
    } else if (now - S.stationaryAt > 3500) {
      if (!S.queue && !rootEl?.querySelector('.r265pick') && pendingPicks().length) refreshUI();
      setMsg(T('停住了？已经到底的话，点“暂停”，再点“记进本局”。', 'List stationary — if you reached the bottom, click Sync to Team.'), false);
    } else {
      setMsg(T('画面已锁定！请慢慢向下滚动，每次保留一排重叠。', 'Locked on! Scroll down slowly, keeping 1 row overlapping.'), false);
    }
    for (const t of res.tasks) {
      S.queue++;
      const tile = extractTile(d, t.x, t.y), row = document.createElement('canvas');
      row.width = 510; row.height = 96;
      row.getContext('2d').drawImage(canvas, 0, t.y - 64, 680, 128, 0, 0, 510, 96);
      (S.jobTiles[t.id] ??= []).push({ tile, row });
      window.MD_WINDOW.heldJob({ tile, level: t.level, id: t.id, run: S.run, full: t.full });
    }
    if (res.tasks.length) refreshUI();
  }

  async function startLive() {
    if (S.started || S.active || S.queue > 0) return;
    if (!hasDesktopCapture()) {
      setMsg(T('网页版看不到游戏画面，请用电脑版。', 'Browser preview cannot capture the game window directly. Use the Windows desktop app for live capture.'), true);
      return;
    }
    const resuming = S.ended && S.votes.length > 0;
    if (S.votes.length && !resuming) clearAll(true);
    S.started = true; S.ended = false; S.previewOpen = true;
    S.lastVideo = -1; S.lastFrameSeq = -1; S.lastHash = -1;
    S.lastUpdate = Date.now(); S.pixelStaleAt = Date.now(); S.stationaryAt = Date.now();
    if (!S.video) {
      S.video = document.createElement('video');
      S.video.muted = true; S.video.playsInline = true;
    }
    try { window.MD_FLOOR_FOLLOW?.pauseForHeld?.(); } catch {}
    setMsg(resuming ? T('正在重新连接 Limbus Company 窗口（已保留已有进度）…', 'Reconnecting to Limbus Company (progress kept)…') : T('正在连接 Limbus Company 游戏窗口…', 'Connecting to Limbus Company window…'), false);
    refreshUI();
    try {
      S.stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 30 } }, audio: false });
      S.video.srcObject = S.stream;
      const cur = S.stream;
      cur.getVideoTracks()[0].onended = () => {
        if (S.stream !== cur) return;
        if (S.active && !S.paused) { reconnectStream(); return; }
        stopCapture();
        setMsg(T('游戏窗口共享已结束（结果已保留），点「继续识别」可接回。', 'Capture ended (results kept). Click Resume to reconnect.'), true);
      };
      await S.video.play();
      S.active = true;
      trackFrames();
      // R298：页面关掉或换走了就算扫完，别一直占着自动识别
      S.timer = setInterval(() => { const k = window.MD_FLOOR_BRIDGE?.activeRefKind; if (k && k() !== 'heldScan') stopCapture(); else if ((S.tick = (S.tick || 0) + 1) % 3 === 0 || Date.now() - (S.stationaryAt || 0) < 700 || S.lastGap) captureFrame(); }, 45); // R300：正在滚时抓快三倍，停住后照旧
      captureFrame();
    } catch {
      stopCapture();
      setMsg(T('未找到唯一的 Limbus Company 窗口。请打开游戏、不要最小化并切为窗口/无边框模式，再试一次。', 'Could not find Limbus Company window. Keep it open (windowed/borderless, not minimized) and retry.'), true);
    } finally {
      S.started = false;
      refreshUI();
    }
  }

  function clearAll(silent) {
    S.run++; S.msgHold = 0; S.extra = [];
    stopCapture();
    try { window.MD_WINDOW?.heldReset?.(); } catch {}
    S.queue = 0; S.scan = new ScrollScan(); S.votes = []; S.manual.clear(); S.jobTiles = {}; S.tiles = {}; S.skip.clear(); S.pickQ = null;
    S.filter = 'all'; S.search = ''; S.editingId = -1; S.empty = 0;
    S.lastGap = false; S.ended = false; S.syncedAt = 0;
    const canvas = rootEl?.querySelector('#r247crop');
    if (canvas) canvas.getContext('2d')?.clearRect(0, 0, W, H);
    if (!silent) {
      setMsg(T('已清空。游戏内打开「E.G.O 饰品 → 已持有」并滚到顶部后即可重新开始。', 'Cleared. Open E.G.O Gifts → Owned at the top of the list to start again.'), false);
      refreshUI();
    }
  }

  // ===== 5. 本队智能联动分析（核心进度 / 可合与差1件 / 待强化++ / 11~15层成型度体检） =====
  const CLASH_GIFTS = new Set(['探戈鸡酱料','锐利的针与线','脏污的针与线','影织斗笠','灰色星座的加护','明镜止水','福袋','血雾','怀表：Type E','怀表：Type Y','枷锁','为了指挥官','中指规矩','月之记忆','黑焰烟斗','白色领巾','黑色三角帽','第一类永动机','第五类永动机','震颤耦合','燃烧的命运','人剑合一','万物的骨架','万物的本能']);
  const SURVIVE_GIFTS = new Set(['未孵化的火种','量产型K公司安瓿','紧急授予型搜查官徽章','快乐的毛绒玩偶','灰色大衣','采血包','便携式急救包','信念','镇魂','重叠的创可贴','精心分类的药材','止痛药','生存的里程标','安息之地','安息','可米的小小礼物']);

  function computeCoop(rows) {
    const br = B();
    const g = br?.teamGoals?.() || { core: [], recommended: [], optional: [], fusions: [] };
    const byName = new Map(rows.map(r => [r.name, r]));
    const coreSet = new Set(g.core || []);
    const recSet = new Set(g.recommended || []);
    const matSet = new Set((g.fusions || []).flatMap(f => f.i || []));

    const coreHit = (g.core || []).filter(n => byName.has(n));

    const readyFusions = [];
    const almostFusions = [];
    for (const f of (g.fusions || [])) {
      if (byName.has(f.o) || !f.i?.length) continue;
      const missing = f.i.filter(m => !byName.has(m));
      if (missing.length === 0) readyFusions.push({ out: f.o, mats: f.i });
      else if (missing.length === 1) almostFusions.push({ out: f.o, need: missing[0], have: f.i.length - 1, total: f.i.length });
    }

    // #2 11~15层成型度 4 维体检（纯只读评估，零风险）
    const clashHits = rows.filter(r => CLASH_GIFTS.has(r.name));
    const surviveHits = rows.filter(r => SURVIVE_GIFTS.has(r.name));
    const coreRatio = g.core?.length ? coreHit.length / g.core.length : (rows.length >= 20 ? 0.75 : rows.length / 26);
    const sCore = Math.min(100, Math.round(coreRatio * 100));
    const sClash = Math.min(100, Math.round((clashHits.length / 5) * 100));
    const sSurv = Math.min(100, Math.round((surviveHits.length / 3) * 100));
    const totalScore = Math.round(sCore * 0.4 + sClash * 0.3 + sSurv * 0.3);
    const grade = totalScore >= 85 ? 'S+' : totalScore >= 72 ? 'S' : totalScore >= 55 ? 'A' : 'B';
    const gaps = [];
    if (sSurv < 66) gaps.push(T('保命容错（如火种/安瓿/徽章/毛绒玩偶）', 'Survival (Embers/Ampule/Badge/Plushie)'));
    if (sClash < 60) gaps.push(T('拼点威力件（如鸡酱料/针线/斗笠/体系四级）', 'Clash Power (Marinade/Needle/Hat/T4)'));
    if (readyFusions.length) gaps.push(T(`尽快合成：${readyFusions.slice(0, 2).map(x => dispGift(x.out)).join(sep())}`, `Fuse now: ${readyFusions.slice(0, 2).map(x => dispGift(x.out)).join(sep())}`));

    const verdict = totalScore >= 76 && sSurv >= 66
      ? null // R298（用户）：成型了就不写话
      : totalScore >= 55
      ? { cls: 'mid', text: T(`◐ 基本成型，但还有短板：进 11 层前建议优先补 ${gaps.slice(0, 2).join('、') || '核心饰品'}。`, `◐ Nearly ready — before F11, prioritize: ${gaps.slice(0, 2).join(', ') || 'core gifts'}.`) }
      : { cls: 'low', text: T(`⚠ 当前偏脆或输出不足：建议先补齐 ${gaps.slice(0, 2).join('、') || '核心合成与保命饰品'} 再冲高层。`, `⚠ Under-geared for F11–15 — build ${gaps.slice(0, 2).join(', ') || 'core fusions & survival'} first.`) };

    return {
      coreSet, recSet, matSet,
      coreTotal: (g.core || []).length,
      coreHitCount: coreHit.length,
      readyFusions,
      almostFusions,
      readiness: { totalScore, grade, sCore, sClash, sSurv, clashCount: clashHits.length, surviveCount: surviveHits.length, verdict },
    };
  }

  // ===== 6. 渲染整套主题自适应 UI =====
  function renderPanel(container) {
    rootEl = container;
    const rows = getRows();
    const coop = computeCoop(rows);
    const br = B();
    const teamName = dispTeam();
    const floor = br?.floor?.() || 0;
    const desktop = hasDesktopCapture();

    const cntBase = rows.filter(x => x.level === '普通').length;
    const cntP1 = rows.filter(x => x.level === '+').length;
    const cntP2 = rows.filter(x => x.level === '++').length;
    const cntWarn = rows.filter(x => x.uncertain).length;

    const pillCls = S.active ? (S.paused ? 'paused' : 'live') : S.syncedAt ? 'synced' : '';
    const pillTxt = S.active
      ? (S.paused ? T('已暂停', 'Paused') : T('正在扫', 'Live Capture · Deduplicating'))
      : S.syncedAt ? T('已记进本局', 'Synced to Team')
      : S.ended && rows.length ? T('扫完了，点下面记进本局', 'Ready to Sync')
      : T('还没开始', 'Standby');

    const defaultMsg = desktop
      ? T('① 游戏里打开“E.G.O 饰品 → 已持有”，滚到最上面　② 点“开始识别”　③ 慢慢往下滚到底，别一下跳过去', 'Open E.G.O Gifts → Owned at the top, click Start Scan and scroll down slowly.')
      : T('网页版看不到游戏画面，请用电脑版。', 'Browser preview cannot capture the game window. Use Windows desktop app for live capture.');

    const recentHtml = rows.length
      ? `<div class="r247recent"><small>${T('最新识别', 'Recent')}</small>${rows.slice(-7).reverse().map(x => `<span class="r247thumb" title="${esc(dispGift(x.name))} (${esc(dispLv(x.level))})">${br?.giftThumb ? br.giftThumb(x.name) : ''}${x.level !== '普通' ? `<i class="r247lv${x.level === '+' ? ' p1' : ''}">${esc(x.level)}</i>` : ''}</span>`).join('')}</div>`
      : '';

    const corePct = coop.coreTotal ? Math.round((coop.coreHitCount / coop.coreTotal) * 100) : 0;
    const fusionShortcutCount = coop.readyFusions.length + coop.almostFusions.length;

    const alertsHtml = [];
    if (coop.readyFusions.length) {
      alertsHtml.push(`<div class="r247alert ready"><span class="r247tag">${T('材料已齐', 'Ready')}</span><div class="r247alertBody">${T('可直接合成：', 'Ready to fuse: ')}<b>${coop.readyFusions.slice(0, 3).map(f => esc(dispGift(f.out))).join(sep())}</b></div></div>`);
    }
    if (coop.almostFusions.length) {
      alertsHtml.push(`<div class="r247alert"><span class="r247tag">${T('仅差 1 件', '1 Away')}</span><div class="r247alertBody">${coop.almostFusions.slice(0, 2).map(f => `${T('拿到', 'Find')} <b>${esc(dispGift(f.need))}</b> → ${T('合出', 'fuse')} <b>${esc(dispGift(f.out))}</b>`).join(semi())}</div></div>`);
    }

    const rd = coop.readiness;
    const readyBar = (label, pct, sub) => `<div class="r250m"><div><span>${esc(label)}</span><small>${esc(sub)}</small></div><div class="r247bar"><i style="width:${pct}%"></i></div></div>`;
    const readinessHtml = rows.length ? `
      <div class="r250ready">
        <div class="r250rhead">
          <b>🛡 ${T('11～15 层成型度体检', 'F11–15 Readiness Checkup')}</b>
          <span class="r250grade g-${rd.grade.replace('+','p')}">${rd.grade} · ${rd.totalScore}${T('分', 'pt')}</span>
        </div>
        <div class="r250bars">
          ${readyBar(T('本队核心', 'Core'), rd.sCore, `${coop.coreHitCount}/${coop.coreTotal}`)}
          ${readyBar(T('拼点压制', 'Clash'), rd.sClash, `${rd.clashCount} ${T('件', 'pcs')}`)}
          ${readyBar(T('保命容错', 'Survival'), rd.sSurv, `${rd.surviveCount} ${T('件', 'pcs')}`)}
        </div>
        ${rd.verdict ? `<div class="r250verdict ${rd.verdict.cls}">${esc(rd.verdict.text)}</div>` : ''}
      </div>` : '';

    const coopHtml = rows.length ? `
      <section class="r247coop">
        <div class="r247coopHead">
          <b>${T('本队进度', 'Team Sync Intelligence')}</b>
          <small>${esc(teamName)}${floor ? (isEn() ? ` · Floor ${floor}` : ` · 第 ${floor} 层`) : ''}</small>
        </div>
        <div class="r247kpis">
          <div class="r247kpi ok">
            <small>${T('本队核心已拿', 'Core Goals')}</small>
            <strong>${coop.coreHitCount}<em>/ ${coop.coreTotal}</em></strong>
            <div class="r247bar"><i style="width:${corePct}%"></i></div>
          </div>
          <div class="r247kpi${fusionShortcutCount ? ' hot' : ''}">
            <small>${T('快能合的', 'Fusion Ready')}</small>
            <strong>${fusionShortcutCount}<em>${T('条', 'recipes')}</em></strong>
          </div>
        </div>
        ${readinessHtml}
        ${alertsHtml.length ? `<div class="r247alerts">${alertsHtml.join('')}</div>` : ''}
        <div class="r247syncRow">
          <button type="button" class="r247btn sync" data-r247="sync">✓ ${S.syncedAt ? T('再记一次', 'Re-sync to Run') : T('记进本局', 'Sync to Current Run')}</button>
          <div class="r247mode" role="group" aria-label="${T('同步模式', 'Sync mode')}">
            <button type="button" data-r247-mode="merge" aria-pressed="${S.syncMode === 'merge'}" title="${T('保留你之前手动勾选的饰品，加上新扫到的', 'Keep manually checked gifts and add scanned ones')}">${T('加上新的', 'Merge')}</button>
            <button type="button" data-r247-mode="replace" aria-pressed="${S.syncMode === 'replace'}" title="${T('以本次扫描结果为准，同步本局饰品列表', 'Replace current run gifts with scanned results')}">${T('只留扫到的', 'Replace')}</button>
          </div>
        </div>
        ${S.syncedAt ? `<div class="r247jumps">
          <button type="button" data-r247-jump="shop">${T('去商店 →', 'View Shop →')}</button>
          <button type="button" data-r247-jump="fusion">${T('看合成材料进度 →', 'View Fusions →')}</button>
          <button type="button" data-r250-card="1">${T('生成 15 层战报图', '15F Clear Card')}</button>
        </div>` : ''}
      </section>` : '';

    // 过滤后的清单
    const q = S.search.trim().toLowerCase();
    const filtered = rows.filter(x => {
      if (S.filter === 'core' && !coop.coreSet.has(x.name)) return false;
      if (S.filter === 'warn' && !x.uncertain) return false;
      if (['普通', '+', '++'].includes(S.filter) && x.level !== S.filter) return false;
      if (q) {
        const cn = x.name.toLowerCase(), en = dispGift(x.name).toLowerCase();
        if (!cn.includes(q) && !en.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => Number(b.uncertain) - Number(a.uncertain) || Number(coop.coreSet.has(b.name)) - Number(coop.coreSet.has(a.name)));

    const filterBtns = [
      ['all', T(`全部 ${rows.length}`, `All ${rows.length}`)],
      ['core', T(`本队核心 ${coop.coreHitCount}`, `Core ${coop.coreHitCount}`)],
      ...(cntWarn ? [['warn', T(`待确认 ${cntWarn}`, `Review ${cntWarn}`)]] : []),
      ['++', `++ ${cntP2}`],
      ['+', `+ ${cntP1}`],
      ['普通', `${T('普通', 'Base')} ${cntBase}`],
    ];

    const editingItem = S.editingId >= 0 ? rows.find(x => x.id === S.editingId) : null;
    const editBoxHtml = editingItem ? (() => {
      const allNames = br?.allGiftNames?.() || [];
      const src = tileUrl(editingItem.id), others = (editingItem.alts || []).filter(a => a && a !== '未识别' && a !== editingItem.name).slice(0, 4);
      return `<div class="r247edit">
        <div class="r247editHead">
          <b>${T('手动纠错：', 'Edit Gift: ')}${esc(dispGift(editingItem.name))}</b>
          <button type="button" class="r247btn ghost" data-r247="edit-cancel">×</button>
        </div>
        ${whereHtml(editingItem.id)}
        ${src || others.length ? `<div class="r265pb"><div class="r265src">${src ? `<img src="${src}" alt="">` : '<span>?</span>'}<small>${T('游戏原图', 'In game')}</small></div><div class="r265alts">${others.map(a => pickBtn(a).replace('data-r265-pick', 'data-r291-fix')).join('')}</div></div>` : ''}
        <div class="r247editRow">
          <input id="r247editName" list="r247allGifts" value="${esc(dispGift(editingItem.name))}" placeholder="${T('输入或选择饰品名', 'Gift name')}">
          <datalist id="r247allGifts">${allNames.map(n => `<option value="${esc(dispGift(n))}"></option>`).join('')}</datalist>
          <select id="r247editLv">
            <option value="普通"${editingItem.level === '普通' ? ' selected' : ''}>${T('普通', 'Base')}</option>
            <option value="+"${editingItem.level === '+' ? ' selected' : ''}>+</option>
            <option value="++"${editingItem.level === '++' ? ' selected' : ''}>++</option>
          </select>
        </div>
        <div class="r247acts">
          <button type="button" class="r247btn pri" data-r247="edit-save">${T('保存修改', 'Save')}</button>
          <button type="button" class="r247btn ghost" data-r247="edit-drop">${T('排除这件', 'Remove')}</button>
        </div>
      </div>`;
    })() : '';

    const vaultHtml = rows.length ? `
      <section class="r247vault">
        <div class="r247coopHead">
          <b>${T('已识别饰品清单', 'Recognized Gifts')}</b>
          <small>${T('左边是游戏原图，右边是认出来的；不一样就点它改', 'Left: in game. Right: recognized. Click to fix.')}</small>
        </div>
        <div class="r247filters">${filterBtns.map(([k, lab]) => `<button type="button" data-r247-f="${esc(k)}" aria-pressed="${S.filter === k}">${esc(lab)}</button>`).join('')}</div>
        <input class="r247search" id="r247search" value="${esc(S.search)}" placeholder="${T('搜索已识别饰品…', 'Filter recognized gifts…')}">
        ${editBoxHtml}
        <div class="r247grid">${filtered.map(x => {
          const isCore = coop.coreSet.has(x.name);
          const isMat = !isCore && coop.matSet.has(x.name);
          return `<button type="button" class="r247card${x.uncertain ? ' warn' : isCore ? ' core' : ''}" data-r247-id="${x.id}">
            ${tileSmall(x.id) ? `<span class="r291src"><img src="${tileSmall(x.id)}" alt=""></span>` : ''}<span class="r247cimg">${br?.giftThumb ? br.giftThumb(x.name) : ''}${x.level !== '普通' ? `<i class="r247lv${x.level === '+' ? ' p1' : ''}">${esc(x.level)}</i>` : ''}</span>
            <span class="r247cmeta">
              <b>${esc(dispGift(x.name))}</b>
              <span class="r247ctags">
                ${isCore ? `<span class="t-core">${T('本队核心', 'Core')}</span>` : isMat ? `<span class="t-mat">${T('合成材料', 'Material')}</span>` : ''}
                ${x.uncertain ? `<span class="t-warn">${T('待确认', 'Check')}</span>` : ''}
                <span>${esc(dispLv(x.level))}</span>
              </span>
            </span>
          </button>`;
        }).join('') || `<p class="minor">${T('当前筛选下没有饰品', 'No gifts match this filter')}</p>`}</div>
      </section>` : '';

    // 保留已有 canvas 画面避免重绘闪烁
    const prevCanvas = rootEl.querySelector('#r247crop');
    let snapshot = null;
    if (prevCanvas && (S.active || S.ended)) {
      snapshot = document.createElement('canvas');
      snapshot.width = W; snapshot.height = H;
      snapshot.getContext('2d').drawImage(prevCanvas, 0, 0);
    }

    container.innerHTML = `<div class="r247wrap">
      ${pickHtml()}
      ${extraHtml()}
      <section class="r247hero">
        <div class="r247top">
          <span class="r247pill ${pillCls}"><i></i>${esc(pillTxt)}${S.queue ? ` · ${T(`匹配中 ${S.queue}`, `Matching ${S.queue}`)}` : ''}</span>
          <span class="r247teamtag">${T('记给：', 'Linked Team: ')}<b>${esc(teamName)}</b></span>
        </div>
        <div class="r247stats">
          <div class="r247count"><strong>${rows.length}</strong><span>${T('件已识别', 'gifts detected')}</span></div>
          <div class="r247chips">
            <span class="r247chip">${T('普通', 'Base')} ${cntBase}</span>
            <span class="r247chip p1">+ ${cntP1}</span>
            <span class="r247chip p2">++ ${cntP2}</span>
            ${cntWarn ? `<span class="r247chip warn">${T('待确认', 'Check')} ${cntWarn}</span>` : ''}
          </div>
        </div>
        <div class="r247acts">
          ${desktop
            ? `<button type="button" class="r247btn pri" data-r247="start" ${S.started || S.active || S.queue > 0 ? 'disabled' : ''}>${!S.active && S.ended && rows.length ? T('继续识别', 'Resume Scan') : T('开始识别', 'Start Scan')}</button>`
            : `<button type="button" class="r247btn" disabled>${T('只有电脑版能扫', 'Desktop app only')}</button>`}
          <button type="button" class="r247btn" data-r247="pause" ${!S.active ? 'disabled' : ''}>${S.paused ? T('继续', 'Resume') : T('暂停', 'Pause')}</button>
          <button type="button" class="r247btn ghost" data-r247="clear" ${!rows.length && !S.active ? 'disabled' : ''}>${T('清空', 'Clear')}</button>
        </div>
        <div id="r247msg" class="r247msg${S.msgWarn ? ' warn' : ''}">${esc(S.msg || defaultMsg)}</div>
        ${recentHtml}
      </section>

      ${coopHtml}

      <details class="r247preview" id="r247prevDet"${S.previewOpen ? ' open' : ''}>
        <summary>
          <span>${T('认不准？点开看范围', 'Capture Viewfinder & Alignment')}</span>
          <small>${T('要框住右边 5 列图标', 'Frame the 5-column gift grid')}</small>
        </summary>
        <div class="r247vf"><canvas id="r247crop" width="680" height="410"></canvas></div>
        <details class="r247adj">
          <summary>${T('位置偏了？调整范围 / 左右 / 上下', 'Box misaligned? Adjust Scale / X / Y')}</summary>
          <div class="r247sliders">
            <label><span>${T('范围 %', 'Scale %')}</span><input type="range" data-r247-sl="scale" min="75" max="125" value="${S.scale}"><small>${S.scale}</small></label>
            <label><span>${T('左右', 'Shift X')}</span><input type="range" data-r247-sl="dx" min="-140" max="140" value="${S.dx}"><small>${S.dx}</small></label>
            <label><span>${T('上下', 'Shift Y')}</span><input type="range" data-r247-sl="dy" min="-100" max="100" value="${S.dy}"><small>${S.dy}</small></label>
          </div>
          <button type="button" class="r247btn" data-r247="restore">${T('恢复默认', 'Reset Alignment')}</button>
        </details>
      </details>

      ${vaultHtml}
    </div>`;

    if (snapshot) {
      const nc = container.querySelector('#r247crop');
      nc?.getContext('2d')?.drawImage(snapshot, 0, 0);
    }

    // 绑定一次事件代理
    if (!container.dataset.r247Bound) {
      container.dataset.r247Bound = '1';
      container.addEventListener('click', onPanelClick);
      container.addEventListener('input', onPanelInput);
      container.addEventListener('toggle', e => {
        if (e.target?.id === 'r247prevDet') S.previewOpen = e.target.open;
      }, true);
    }
  }

  function refreshUI() {
    if (rootEl && document.body?.contains(rootEl) && rootEl.querySelector('.r247wrap')) {
      if (S.active && document.activeElement?.id === 'r265pickQ') return; // 正在打字，别重画
      const activeSearch = document.activeElement?.id === 'r247search';
      const pos = activeSearch ? document.activeElement.selectionStart : null;
      renderPanel(rootEl);
      if (activeSearch) {
        const inp = rootEl.querySelector('#r247search');
        if (inp) { inp.focus(); if (pos !== null) inp.setSelectionRange(pos, pos); }
      }
    }
  }

  function onPanelClick(e) {
    const t = e.target;
    const act = t.closest?.('[data-r247]')?.dataset?.r247;
    if (act === 'start') { startLive(); return; }
    if (act === 'pause') {
      if (!S.active) return;
      S.paused = !S.paused;
      setMsg(S.paused ? T('已暂停识别。请保持游戏列表位置，返回后点继续。', 'Scan paused. Keep game list position and click Resume.') : T('已继续识别。', 'Resumed scanning.'), false);
      refreshUI();
      return;
    }
    if (act === 'clear') { clearAll(false); return; }
    if (act === 'restore') { S.scale = 100; S.dx = 0; S.dy = 0; refreshUI(); return; }
    if (act === 'sync') {
      const every = getRows(), rows = every.filter(x => !x.uncertain), left = every.length - rows.length;
      if (!rows.length) { setMsg(T('还没有认准的饰品。先把上面待确认的选好。', 'Nothing confirmed yet — pick the gifts above first.'), true, true); return; }
      B()?.syncOwned?.(rows.map(x => ({ name: x.name, level: x.level })), S.syncMode);
      S.syncedAt = Date.now();
      if (S.active) stopCapture(); // R298：记进本局就是扫完了，自动识别马上接着干
      // R292：本局里还记着、这次却没扫到的，列出来让玩家决定（多半是以前认错留下的）
      const canon = n => B()?.canonical ? B().canonical(n) : n, seen = new Set(every.map(x => x.name));
      S.extraTeam = B()?.teamId?.();
      S.extra = S.syncMode === 'replace' ? [] : [...new Set((B()?.ownedList?.() || []).map(canon))].filter(n => !seen.has(n));
      setMsg(T(`✓ 已将 ${rows.length} 件已持有饰品（含 + / ++ 等级）同步到「${dispTeam()}」！${left ? `还有 ${left} 件待确认，没有写进去；在最上面选好后再点一次同步。` : '路线、商店与合成页已实时更新。'}`, `✓ Synced ${rows.length} owned gifts (with +/++ levels) to "${dispTeam()}"! Route, Shop & Fusion updated.`), left > 0, true);
      refreshUI();
      return;
    }
    const keep = t.closest?.('[data-r292-keep]');
    if (keep) { S.extra = S.extra.filter(n => n !== keep.dataset.r292Keep); refreshUI(); return; }
    if (act === 'extra-keep') { S.extra = []; refreshUI(); return; }
    if (act === 'extra-drop') {
      const L = S.extra; S.extra = [];
      B()?.dropOwned?.(L);
      setMsg(T(`已去掉 ${L.length} 件，本局现在记着 ${B()?.ownedList?.().length} 件。`, `Removed ${L.length}.`), false, true);
      refreshUI();
      return;
    }
    const fix = t.closest?.('[data-r291-fix]');
    if (fix) {
      const row = getRows().find(x => x.id === S.editingId);
      if (row) S.manual.set(S.editingId, { name: fix.dataset.r291Fix, level: row.level, alts: row.alts, manual: true, uncertain: false, best: 1 });
      S.editingId = -1;
      setMsg(T(S.syncedAt ? '改好了，再点一次“再记一次”就行。' : '改好了。', 'Fixed.'), false, true);
      refreshUI();
      return;
    }
    const pk = t.closest?.('[data-r265-pick]');
    if (pk || act === 'pick-skip') {
      const id = Number(t.closest('.r265pick').dataset.id), row = getRows().find(x => x.id === id);
      if (pk && row) S.manual.set(id, { name: pk.dataset.r265Pick, level: row.level, manual: true, uncertain: false, best: 1 });
      else S.skip.add(id);
      S.pickQ = null; document.activeElement?.blur?.();
      if (pk && !pendingPicks().length) setMsg(T(S.syncedAt ? '都确认好了，再点一次同步就行。' : '都确认好了，点“记进本局”。', 'All confirmed — sync to this run.'), false, true);
      refreshUI();
      return;
    }
    if (act === 'pick-find') { S.pickQ = ''; refreshUI(); rootEl?.querySelector('#r265pickQ')?.focus(); return; }
    if (act === 'pick-back') { S.pickQ = null; document.activeElement?.blur?.(); refreshUI(); return; }
    if (act === 'edit-cancel') { S.editingId = -1; refreshUI(); return; }
    if (act === 'edit-drop') {
      if (S.editingId >= 0) { S.manual.set(S.editingId, { drop: true }); S.editingId = -1; refreshUI(); }
      return;
    }
    if (act === 'edit-save') {
      const rawNm = rootEl?.querySelector('#r247editName')?.value?.trim();
      const nm = resolveGiftInput(rawNm);
      const lv = rootEl?.querySelector('#r247editLv')?.value || '普通';
      if (S.editingId >= 0 && nm) {
        S.manual.set(S.editingId, { name: nm, level: lv, manual: true, uncertain: false, best: 1 });
        S.editingId = -1;
        refreshUI();
      }
      return;
    }

    const modeBtn = t.closest?.('[data-r247-mode]');
    if (modeBtn) { S.syncMode = modeBtn.dataset.r247Mode; refreshUI(); return; }

    const fBtn = t.closest?.('[data-r247-f]');
    if (fBtn) { S.filter = fBtn.dataset.r247F; refreshUI(); return; }

    const altBtn = t.closest?.('[data-r247-alt]');
    if (altBtn) {
      const inp = rootEl?.querySelector('#r247editName');
      if (inp) inp.value = dispGift(altBtn.dataset.r247Alt);
      return;
    }

    const card = t.closest?.('[data-r247-id]');
    if (card) { S.editingId = Number(card.dataset.r247Id); refreshUI(); rootEl?.querySelector('.r247edit')?.scrollIntoView({ block: 'nearest' }); return; }

    const jumpBtn = t.closest?.('[data-r247-jump]');
    if (jumpBtn) {
      const dest = jumpBtn.dataset.r247Jump;
      B()?.jumpAfterSync?.(dest);
      return;
    }
  }

  function onPanelInput(e) {
    const sl = e.target.closest?.('[data-r247-sl]');
    if (sl) {
      S[sl.dataset.r247Sl] = Number(sl.value);
      const sm = sl.nextElementSibling;
      if (sm) sm.textContent = sl.value;
      return;
    }
    if (e.target.id === 'r265pickQ') { // 只换下面的结果，输入框不重画，中文输入法才不会断
      S.pickQ = e.target.value;
      const box = rootEl?.querySelector('.r265alts');
      if (box) box.innerHTML = pickMatches();
      return;
    }
    if (e.target.id === 'r247search') {
      S.search = e.target.value;
      refreshUI();
    }
  }

  // 订阅桌面端 Worker 返回结果
  if (typeof window !== 'undefined' && window.MD_WINDOW?.onHeldResult) {
    window.MD_WINDOW.onHeldResult(v => {
      if (!v || v.run !== S.run) return;
      S.queue = Math.max(0, S.queue - 1);
      (S.votes[v.id] ??= []).push(v);
      const job = S.jobTiles[v.id]?.shift(), ev = (v.score || 0) + 2 * (v.margin || 0) + (v.full ? 10 : 0);
      if (job && (!S.tiles[v.id] || ev > S.tiles[v.id].ev)) S.tiles[v.id] = { ...job, ev, url: '' };
      // 清单里有很多小图，合并着刷新，别每件都重画
      S.drawT ||= setTimeout(() => { S.drawT = 0; refreshUI(); }, 220);
    });
    window.MD_WINDOW.onHeldFail?.(() => {
      stopCapture();
      S.queue = 0;
      setMsg(T('后台匹配线程意外中断，请点清空后重试。', 'Matcher worker interrupted. Click Clear and try again.'), true);
      refreshUI();
    });
  }

  // 给已同步的饰品加上 + / ++ 微角标（在商店 / 饰品 / 合成页自动生效）
  function decorateLevels() {
    const br = B();
    const levels = br?.ownedLevels?.();
    if (!levels || typeof document === 'undefined') return;
    for (const el of document.querySelectorAll('[data-owned-gift]')) {
      const raw = el.dataset.ownedGift;
      if (!raw) continue;
      const c = br.canonical ? br.canonical(raw) : raw;
      const lv = levels[c];
      let badge = el.querySelector('.r247badge');
      if (lv === '+' || lv === '++') {
        if (!badge) {
          badge = document.createElement('i');
          badge.className = 'r247badge' + (lv === '+' ? ' p1' : '');
          const target = el.querySelector('.r22txt>b, span:not(.r107img)') || el;
          target.appendChild(badge);
        }
        badge.textContent = lv;
        badge.classList.toggle('p1', lv === '+');
      } else if (badge) {
        badge.remove();
      }
    }
  }

  window.MD_HELD_SCAN = {
    render: renderPanel,
    decorateLevels,
    stop: stopCapture,
    busy: () => S.active || S.started || S.queue > 0 || (!S.syncedAt && S.votes.length > 0),
    count: () => getRows().length,
  };
})();
