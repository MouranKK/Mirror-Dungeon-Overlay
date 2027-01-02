'use strict';
// R259：选包界面下方 CLEAR BONUS（通关奖励饰品）视觉识别（复用 src/gift-sigs.json，零新增体积）
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const N = 40, PAD = 4, M = N + PAD * 2;
const DARK_BG = [14, 16, 20]; // CLEAR BONUS 图标背后是深黑底（无商店棕色底框）
const SLOT_X_1080 = [308, 630, 952, 1274, 1596];

let T = null;

function blur(a, w) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length), h = a.length / 3 / w;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    const q = y * w + x, l = x ? q - 1 : q, r = x < w - 1 ? q + 1 : q;
    t[q * 3 + c] = (a[l * 3 + c] + 2 * a[q * 3 + c] + a[r * 3 + c]) / 4;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    const q = y * w + x, u = y ? q - w : q, d = y < h - 1 ? q + w : q;
    o[q * 3 + c] = (t[u * 3 + c] + 2 * t[q * 3 + c] + t[d * 3 + c]) / 4;
  }
  return o;
}

function norm(v) {
  let m = 0; for (let i = 0; i < v.length; i++) m += v[i]; m /= v.length;
  let q = 0; for (let i = 0; i < v.length; i++) { v[i] -= m; q += v[i] * v[i]; }
  q = Math.sqrt(q) || 1;
  for (let i = 0; i < v.length; i++) v[i] /= q;
  return v;
}

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function load() {
  if (T) return T;
  const j = JSON.parse(fs.readFileSync(path.join(__dirname, 'gift-sigs.json'), 'utf8'));
  const raw = zlib.inflateRawSync(Buffer.from(j.bgra, 'base64'));
  const S = j.size;
  const full = [], coarse = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N, w = (y + 0.5) / N;
    // 避开左上等级罗马字、右上角标、右下体系角标和最外圈边框
    if (u > 0.16 && u < 0.84 && w > 0.16 && w < 0.84 && !(u < 0.35 && w < 0.37) && !(u > 0.65 && w > 0.65) && !(u > 0.44 && w < 0.32)) {
      full.push([x, y]);
      if (!(x & 1) && !(y & 3)) coarse.push([x, y]);
    }
  }
  const px = new Float32Array(4);
  const at = (o, fx, fy) => {
    px.fill(0);
    if (fx < -0.5 || fy < -0.5 || fx > S - 0.5 || fy > S - 0.5) return px;
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    for (let j2 = 0; j2 < 2; j2++) for (let i2 = 0; i2 < 2; i2++) {
      const X = x0 + i2, Y = y0 + j2;
      if (X < 0 || Y < 0 || X >= S || Y >= S) continue;
      const w = (i2 ? tx : 1 - tx) * (j2 ? ty : 1 - ty), p = o + (Y * S + X) * 4, a = raw[p + 3] / 255 * w;
      px[0] += raw[p] * a; px[1] += raw[p + 1] * a; px[2] += raw[p + 2] * a; px[3] += a;
    }
    return px;
  };
  const make = (pts, g, s) => {
    const w = N * s, o = (N - w) / 2, v = new Float32Array(pts.length * 3);
    let idx = 0;
    const grid = new Float32Array(N * N * 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const p = at(g * S * S * 4, (x + 0.5 - o) / w * S - 0.5, (y + 0.5 - o) / w * S - 0.5), q = (y * N + x) * 3;
      for (let c = 0; c < 3; c++) grid[q + c] = p[c] + DARK_BG[c] * (1 - p[3]);
    }
    const b = blur(grid, N);
    for (const [x, y] of pts) for (let c = 0; c < 3; c++) v[idx++] = b[(y * N + x) * 3 + c];
    return norm(v);
  };
  const C = j.gifts.map((_, g) => [0.78, 0.85].map(s => make(coarse, g, s)));
  const F = j.gifts.map((_, g) => [0.74, 0.81, 0.88].map(s => make(full, g, s)));
  T = { gifts: j.gifts, full, coarse, C, F };
  return T;
}

function patch(bgra, width, height, cx, cy, box) {
  const step = box / N, o = new Float32Array(M * M * 3), k = Math.max(1, Math.min(4, Math.ceil(step)));
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    let b = 0, g = 0, r = 0;
    for (let j2 = 0; j2 < k; j2++) for (let i2 = 0; i2 < k; i2++) {
      const X = Math.max(0, Math.min(width - 1, Math.floor(cx - box / 2 + (x - PAD + (i2 + 0.5) / k) * step)));
      const Y = Math.max(0, Math.min(height - 1, Math.floor(cy - box / 2 + (y - PAD + (j2 + 0.5) / k) * step)));
      const p = (Y * width + X) * 4;
      b += bgra[p]; g += bgra[p + 1]; r += bgra[p + 2];
    }
    const q = (y * M + x) * 3, n = k * k;
    o[q] = b / n; o[q + 1] = g / n; o[q + 2] = r / n;
  }
  return blur(o, M);
}

function cut(pt, pts, dx, dy) {
  const v = new Float32Array(pts.length * 3);
  let i = 0, m = 0;
  for (const [x, y] of pts) {
    const q = ((y + PAD + dy) * M + x + PAD + dx) * 3;
    for (let c = 0; c < 3; c++) { m += v[i] = pt[q + c]; i++; }
  }
  m /= v.length;
  let s = 0;
  for (i = 0; i < v.length; i++) { v[i] -= m; s += v[i] * v[i]; }
  const sd = Math.sqrt(s / v.length);
  s = Math.sqrt(s) || 1;
  for (i = 0; i < v.length; i++) v[i] /= s;
  return { v, sd };
}

function matchIcon(bgra, width, height, cx, cy, box, minSd = 11, near = false) {
  const lib = load();
  const pt = patch(bgra, width, height, cx, cy, box);
  const cs = [], R = near ? 2 : PAD; // near：位置已经知道，只在附近找，省时间
  for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) cs.push(cut(pt, lib.coarse, dx, dy));
  if (cs[(cs.length - 1) / 2].sd < minSd) return null;
  const top18 = lib.C.map((a, g) => {
    let b = -1;
    for (const t of a) for (const c of cs) { const d = dot(t, c.v); if (d > b) b = d; }
    return [g, b];
  }).sort((a, b) => b[1] - a[1]).slice(0, 18);
  const fs_ = [];
  for (let dy = -PAD; dy <= PAD; dy += 2) for (let dx = -PAD; dx <= PAD; dx += 2) fs_.push(cut(pt, lib.full, dx, dy).v);
  let bestG = -1, bestS = -1, secondS = -1, bestI = 12;
  const top = [];
  for (const [g] of top18) {
    let gBest = -1, gI = 12;
    for (const t of lib.F[g]) for (let i = 0; i < fs_.length; i++) { const d = dot(t, fs_[i]); if (d > gBest) { gBest = d; gI = i; } }
    top.push({ name: lib.gifts[g][0], score: Math.round(gBest * 1000) / 1000 });
    if (gBest > bestS) { secondS = bestS; bestS = gBest; bestG = g; bestI = gI; }
    else if (gBest > secondS) secondS = gBest;
  }
  if (bestG < 0) return null;
  return { name: lib.gifts[bestG][0], score: Math.round(bestS * 1000) / 1000, margin: Math.round((bestS - secondS) * 1000) / 1000, dx: ((bestI % 5) * 2 - PAD) * box / N, top: top.sort((a, b) => b.score - a.score).slice(0, 5) };
}

// 检测图标正下方是否带有亮红「已持有 / Owned」标签
function hasOwnedPill(bgra, width, height, cx, cy, k) {
  const x0 = Math.max(0, Math.round(cx - 28 * k));
  const x1 = Math.min(width - 1, Math.round(cx + 28 * k));
  const y0 = Math.max(0, Math.round(cy + 30 * k));
  const y1 = Math.min(height - 1, Math.round(cy + 58 * k));
  if (x1 <= x0 || y1 <= y0) return false;
  let red = 0, total = 0;
  for (let y = y0; y <= y1; y += 2) {
    for (let x = x0; x <= x1; x += 2) {
      const p = (y * width + x) * 4;
      const b = bgra[p], g = bgra[p + 1], r = bgra[p + 2];
      total++;
      if (r >= 110 && (r - g) >= 48 && (r - b) >= 48 && g <= 85) red++;
    }
  }
  return total > 0 && (red / total) >= 0.14;
}

function detectViewport(bgra, width, height) {
  // 自动扣除顶部浅色 Windows 标题栏（如最大化窗口 1920x1032+31px）
  let tbH = 0;
  const xStart = Math.round(width * 0.25), xEnd = Math.round(width * 0.75);
  const rowAvg = y => {
    let s = 0, n = 0;
    for (let x = xStart; x < xEnd; x += 16) {
      const p = (y * width + x) * 4;
      s += 0.114 * bgra[p] + 0.587 * bgra[p + 1] + 0.299 * bgra[p + 2];
      n++;
    }
    return n ? s / n : 0;
  };
  const top4 = rowAvg(4);
  if (top4 >= 120) {
    for (let y = 20; y < Math.min(56, height - 4); y++) {
      if (rowAvg(y) < 85) { tbH = y; break; }
    }
    if (tbH < 22 || tbH > 52) tbH = 0;
  }
  const ih = height - tbH;
  const k = Math.min(width / 1920, ih / 1080);
  const vw = 1920 * k, vh = 1080 * k;
  return { k, ox: (width - vw) / 2, oy: tbH + (ih - vh) / 2, vw, vh };
}

// 在 fy=0.73..0.89 间自动定位 CLEAR BONUS 图标行纵坐标中心 cy（兼容不同版本/字幕微偏）
function findBonusRowY(bgra, width, height, vp) {
  const { k, ox, oy, vw, vh } = vp;
  const yStart = Math.max(0, Math.round(oy + vh * 0.73));
  const yEnd = Math.min(height - 1, Math.round(oy + vh * 0.89));
  const x0 = Math.max(0, Math.round(ox + vw * 0.11));
  const x1 = Math.min(width - 1, Math.round(ox + vw * 0.89));
  const bandH = Math.max(12, Math.round(52 * k));
  const rowE = new Float32Array(yEnd - yStart + 1);
  for (let y = yStart; y <= yEnd; y++) {
    let hit = 0;
    for (let x = x0; x <= x1; x += 6) {
      const p = (y * width + x) * 4;
      const lum = 0.114 * bgra[p] + 0.587 * bgra[p + 1] + 0.299 * bgra[p + 2];
      if (lum > 42) hit++;
    }
    rowE[y - yStart] = hit;
  }
  let bestY = oy + 908 * k, bestSum = -1;
  for (let i = 0; i + bandH < rowE.length; i++) {
    let s = 0;
    for (let j = 0; j < bandH; j++) s += rowE[i + j];
    if (s > bestSum) { bestSum = s; bestY = yStart + i + bandH / 2; }
  }
  return bestSum > 40 ? bestY : oy + 908 * k;
}

/**
 * 扫描选包画面 5 张卡包正下方的 CLEAR BONUS 通关奖励饰品
 * @param {Buffer} bgra - BGRA 像素
 * @param {number} width
 * @param {number} height
 * @param {Array} visualSlots - 可选，pack-visual.cjs 返回的卡包槽位（含 x）
 */
function scanClearBonus(bgra, width, height, visualSlots) {
  if (!Buffer.isBuffer(bgra) || width < 480 || height < 270) return [];
  const vp = detectViewport(bgra, width, height);
  const { k, ox } = vp;
  const cy = findBonusRowY(bgra, width, height, vp);
  const box = 66 * k;
  const y0 = Math.max(0, Math.round(cy - 34 * k));
  const y1 = Math.min(height - 1, Math.round(cy + 34 * k));

  // 用 visualSlots 的真实卡包中心（cx 或 x）或标准 5 槽中心
  const slotXs = Array.isArray(visualSlots) && visualSlots.length >= 3
    ? [...visualSlots].sort((a, b) => (Number(a.cx || a.x) || 0) - (Number(b.cx || b.x) || 0)).map(s => Number(s.cx || s.x) || 0)
    : SLOT_X_1080.map(v => ox + v * k);

  const halfW = 148 * k;
  const out = [];
  for (let s = 0; s < slotXs.length; s++) {
    const sx = slotXs[s];
    const sx0 = Math.max(0, Math.round(sx - halfW));
    const sx1 = Math.min(width - 1, Math.round(sx + halfW));
    if (sx1 - sx0 < 40 * k) { out.push({ slot: s, x: Math.round(sx), gifts: [] }); continue; }

    const col = new Float32Array(sx1 - sx0);
    for (let x = sx0; x < sx1; x++) {
      let hit = 0;
      for (let y = y0; y <= y1; y++) {
        const p = (y * width + x) * 4;
        const lum = 0.114 * bgra[p] + 0.587 * bgra[p + 1] + 0.299 * bgra[p + 2];
        if (lum > 34) hit++;
      }
      col[x - sx0] = hit;
    }
    const segs = [];
    let a = -1;
    for (let i = 0; i < col.length; i++) {
      if (col[i] >= 5) { if (a < 0) a = i; }
      else if (a >= 0) { if (i - a >= 24 * k) segs.push([sx0 + a, sx0 + i - 1]); a = -1; }
    }
    if (a >= 0 && col.length - a >= 24 * k) segs.push([sx0 + a, sx0 + col.length - 1]);

    const centers = [];
    for (const [l, r] of segs) {
      const w = r - l + 1;
      const cnt = Math.min(4, Math.max(1, Math.round(w / (68 * k))));
      for (let c = 0; c < cnt; c++) centers.push(l + (c + 0.5) * w / cnt);
    }

    // R276：图标等距排（间隔约 64.5）。先认出最清楚的一个当基准，其余按固定间隔找；
    // 以前按亮的地方平均分，图标偏暗时会偏十来个像素，认成“火热多汁琵琶腿”这类别的饰品
    const pitch = 64.5 * k, hits = [];
    const at = (x, dark) => {
      const m = matchIcon(bgra, width, height, x, cy, box, dark ? 5 : 11, dark);
      return m && { x: x + m.dx, m, dark };
    };
    const first = centers.slice(0, 4).map(x => {
      let h = at(x);
      if (!h || h.m.score >= 0.85) return h;
      for (const d of [-10 * k, 10 * k]) { const n = at(x + d); if (n && n.m.score > h.m.score) h = n; }
      return h;
    }).filter(Boolean).sort((p, q) => q.m.score - p.m.score);
    const base = first.find(h => h.m.score >= 0.85 && h.m.margin >= 0.08); // 连最清楚的都不像：整排不写
    if (base) {
      hits.push(base);
      for (const dir of [-1, 1]) for (let n = 1, miss = 0; n <= 4 && miss < 2; n++) {
        const x = base.x + dir * n * pitch;
        if (x < sx0 + 12 * k || x > sx1 - 12 * k) break;
        const h = at(x, true);
        if (h && h.m.score >= 0.6) hits.push(h); else miss++;
      }
    }
    const gifts = [], seen = new Set();
    for (const { x, m } of hits.sort((p, q) => p.x - q.x)) {
      if (global.__pb) global.__pb(s, Math.round(x), m);
      // 保守阈值：不够像或和第二名太接近就不写
      if (m.score < 0.75 || (m.score < 0.80 && m.margin < 0.12) || (m.score < 0.86 && m.margin < 0.05) || seen.has(m.name)) continue;
      seen.add(m.name);
      gifts.push({ name: m.name, score: m.score, pos: Math.round((x - sx) / pitch + 1.5), owned: hasOwnedPill(bgra, width, height, x, cy, k) });
    }
    out.push({ slot: s, x: Math.round(sx), gifts });
  }
  return out;
}

/**
 * R262：关底苦难卡片中央官方饰品图标视觉识别（复用 490 件 gift-sigs.json，彻底杜绝 OCR 蓝字漏识或乱码）
 * @param {Array<{bgra:Buffer, width:number, height:number}>} patches
 */
// R263：原来每张卡试 75 个位置，四张要 6 秒多，期间整个窗口僵住。改成先看正中，再往更像的方向挪，每试一次就让出主进程
async function matchTrialPatches(patches) {
  if (!Array.isArray(patches) || !patches.length) return [];
  load();
  const out = [];
  for (const p of patches) {
    if (!p || !Buffer.isBuffer(p.bgra) || p.width < 32 || p.height < 32) { out.push(null); continue; }
    const cx = p.width / 2, cy = p.height / 2, s = Math.min(p.width, p.height);
    const stepX = Math.max(4, Math.round(s * 0.055)), stepY = Math.max(4, Math.round(s * 0.045));
    const seen = new Set();
    let best = null, at = [0, 0, 0.66];
    const tryAt = async (dx, dy, ratio) => {
      const key = dx + ',' + dy + ',' + ratio;
      if (seen.has(key) || Math.abs(dx) > 2 || Math.abs(dy) > 2) return false;
      seen.add(key);
      await new Promise(r => setImmediate(r));
      const m = matchIcon(p.bgra, p.width, p.height, cx + dx * stepX, cy + dy * stepY, s * ratio);
      if (m && (!best || m.score > best.score)) { best = m; at = [dx, dy, ratio]; return true; }
      return false;
    };
    for (const r of [0.60, 0.66, 0.55]) await tryAt(0, 0, r);
    for (let n = 0; n < 4 && !(best && best.score >= 0.9); n++) {
      const [x, y, r] = at;
      let up = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) up = (await tryAt(x + dx, y + dy, r)) || up;
      if (!up) break;
    }
    // R269：不够像的也交出去，标 weak，只用来和名字、效果文字互相印证
    out.push(!best ? null : best.score < 0.78 || (best.score < 0.83 && best.margin < 0.10) ? { ...best, weak: true } : best);
  }
  return out;
}

module.exports = { scanClearBonus, matchTrialPatches, matchIcon, load };
