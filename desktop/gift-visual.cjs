'use strict';
// R115：商店饰品识别（只看画面）。商店货架固定 4 列；上下滚动后行的位置会变，所以先找行，再比图标。
// 输入 BGRA 像素；输出每格最像的饰品。和卡包识别（pack-visual.cjs）互不相干。
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const N = 40, PAD = 4, M = N + PAD * 2;         // 每格缩成 40×40，四周多取 4 格用来微调对齐
const SCALES = [0.74, 0.78, 0.82, 0.86];         // 图标占格子的比例（第 2、3 个最常见，粗找只用它们）
// 以 1920×1080 为准的货架尺寸
const L = { x0: 936.5, dx: 230.3, dy: 230.3, box: 90, top: 322, bottom: 802 };

let T = null, norm = null;
function load() {
  if (T) return T;
  const j = JSON.parse(fs.readFileSync(path.join(__dirname, 'gift-sigs.json'), 'utf8'));
  const raw = zlib.inflateRawSync(Buffer.from(j.bgra, 'base64')), S = j.size;
  const full = [], coarse = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N, w = (y + 0.5) / N;
    // 去掉左上等级、右上“+”、右下体系角标和边框
    if (u > 0.17 && u < 0.83 && w > 0.17 && w < 0.83 && !(u < 0.34 && w < 0.36) && !(u > 0.66 && w > 0.66) && !(u > 0.42 && w < 0.34)) {
      full.push([x, y]); if (!(x & 1) && !(y & 1)) coarse.push([x, y]);
    }
  }
  norm = v => { let m = 0; for (const a of v) m += a; m /= v.length; let q = 0; for (let i = 0; i < v.length; i++) { v[i] -= m; q += v[i] * v[i]; } q = Math.sqrt(q) || 1; for (let i = 0; i < v.length; i++) v[i] /= q; return v; };
  const px = new Float32Array(4);
  const at = (o, fx, fy) => {                     // 双线性取图标像素（预乘透明度）
    px.fill(0); if (fx < -0.5 || fy < -0.5 || fx > S - 0.5 || fy > S - 0.5) return px;
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const X = x0 + i, Y = y0 + j; if (X < 0 || Y < 0 || X >= S || Y >= S) continue;
      const w = (i ? tx : 1 - tx) * (j ? ty : 1 - ty), p = o + (Y * S + X) * 4, a = raw[p + 3] / 255 * w;
      px[0] += raw[p] * a; px[1] += raw[p + 1] * a; px[2] += raw[p + 2] * a; px[3] += a;
    } return px;
  };
  const frames = j.frames.map(b => Buffer.from(b, 'base64'));
  const make = (pts, g, s, f, sel) => { const w = N * s, o = (N - w) / 2, v = new Float32Array(pts.length * 3); let i = 0;
    const full = new Float32Array(N * N * 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = at(g * S * S * 4, (x + 0.5 - o) / w * S - 0.5, (y + 0.5 - o) / w * S - 0.5), q = (y * N + x) * 3; for (let c = 0; c < 3; c++) { const z = p[c] + frames[f][q + c] * (1 - p[3]); full[q + c] = z; } }
    const b = blur(full, N);
    for (const [x, y] of pts) for (let c = 0; c < 3; c++) v[i++] = b[(y * N + x) * 3 + c];
    return sel ? norm3(v) : norm(v); };
  const C = [];
  for (let g = 0; g < j.gifts.length; g++) { C.push(j.frames.flatMap((_, f) => [0.78, 0.82].map(s => make(coarse, g, s, f, false)))); }
  T = { frames, gifts: j.gifts, full, coarse, C, CS: null, F: new Map(), make };
  return T;
}
const coarseSel = () => T.CS || (T.CS = T.gifts.map((_, g) => T.frames.flatMap((_, f) => [0.78, 0.82].map(s => T.make(T.coarse, g, s, f, true)))));
function fine(g, sel) { const key = g + (sel ? 's' : ''); let a = T.F.get(key); if (!a) { a = T.frames.flatMap((_, f) => SCALES.map(s => T.make(T.full, g, s, f, sel))); T.F.set(key, a); } return a; }

// 轻微模糊：细线条的图标差一两个像素也能对上
function blur(a, w) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length), h = a.length / 3 / w;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { const q = y * w + x, l = x ? q - 1 : q, r = x < w - 1 ? q + 1 : q; t[q * 3 + c] = (a[l * 3 + c] + 2 * a[q * 3 + c] + a[r * 3 + c]) / 4; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { const q = y * w + x, u = y ? q - w : q, d = y < h - 1 ? q + w : q; o[q * 3 + c] = (t[u * 3 + c] + 2 * t[q * 3 + c] + t[d * 3 + c]) / 4; }
  return o;
}
// 取一块方形，缩成 M×M（按面积平均）
function patch(im, cx, cy, box) {
  const step = box / N, o = new Float32Array(M * M * 3), k = Math.max(1, Math.min(4, Math.ceil(step)));
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    let b = 0, g = 0, r = 0;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const X = Math.max(0, Math.min(im.width - 1, Math.floor(cx - box / 2 + (x - PAD + (i + 0.5) / k) * step)));
      const Y = Math.max(0, Math.min(im.height - 1, Math.floor(cy - box / 2 + (y - PAD + (j + 0.5) / k) * step)));
      const p = (Y * im.width + X) * 4; b += im.data[p]; g += im.data[p + 1]; r += im.data[p + 2];
    }
    const q = (y * M + x) * 3, n = k * k; o[q] = b / n; o[q + 1] = g / n; o[q + 2] = r / n;
  }
  return o;
}
// 选中的格子盖了一层橙色：三个颜色各自归一化，就不受染色影响
function norm3(v) { for (let c = 0; c < 3; c++) { let m = 0, n = v.length / 3, q = 0; for (let i = c; i < v.length; i += 3) m += v[i]; m /= n; for (let i = c; i < v.length; i += 3) { v[i] -= m; q += v[i] * v[i]; } q = Math.sqrt(q * 3) || 1; for (let i = c; i < v.length; i += 3) v[i] /= q; } return v; }
function cut(pt, pts, dx, dy, sel) {
  const v = new Float32Array(pts.length * 3); let i = 0, m = 0;
  for (const [x, y] of pts) { const q = ((y + PAD + dy) * M + x + PAD + dx) * 3; for (let c = 0; c < 3; c++) { m += v[i] = pt[q + c]; i++; } }
  m /= v.length; let s = 0; for (i = 0; i < v.length; i++) { v[i] -= m; s += v[i] * v[i]; }
  const sd = Math.sqrt(s / v.length); if (sel) return { v: norm3(v), sd }; s = Math.sqrt(s) || 1; for (i = 0; i < v.length; i++) v[i] /= s;
  return { v, sd };
}
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
// 格子边框像不像（-1～1）：只比最外一圈，和里面是什么饰品无关
let RING = null;
const SPECIAL = 2;                               // gift-sigs.json 的 frames：0、1 普通商店，2 特殊商店（黄黑警示条框，R158）
function frameLike(pt, sel) {
  const J = T.framesB || (T.framesB = T.frames.map(f => blur(Float32Array.from(f), N))), pts = RING || (RING = (() => { const a = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.min(x, y, N - 1 - x, N - 1 - y) < 5 && !(x < 14 && y < 14) && !(x > 26 && y < 14) && !(x > 26 && y > 26)) a.push([x, y]); return a; })());
  let best = -1, kind = 0; pt = blur(pt, M);
  for (const [i, f] of J.entries()) { const t = (sel ? norm3 : norm)(Float32Array.from(pts.flatMap(([x, y]) => { const q = (y * N + x) * 3; return [f[q], f[q + 1], f[q + 2]]; })));
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const d = dot(t, cut(pt, pts, dx, dy, sel).v); if (d > best) { best = d; kind = i; } } }
  return { s: best, kind };
}
function matchIcon(pt, sel) {
  load(); pt = blur(pt, M);
  const cs = []; for (let dy = -PAD; dy <= PAD; dy += 2) for (let dx = -PAD; dx <= PAD; dx += 2) cs.push(cut(pt, T.coarse, dx, dy, sel));
  if (cs[12].sd < 4) return null;                 // 空格子
  const sc = (sel ? coarseSel() : T.C).map((a, g) => { let b = -1; for (const t of a) for (const c of cs) { const d = dot(t, c.v); if (d > b) b = d; } return [g, b]; }).sort((a, b) => b[1] - a[1]).slice(0, 20);
  const fs_ = []; for (let dy = -PAD; dy <= PAD; dy++) for (let dx = -PAD; dx <= PAD; dx++) fs_.push(cut(pt, T.full, dx, dy, sel).v);
  const r = sc.map(([g]) => { let b = -1; for (const t of fine(g, sel)) for (const c of fs_) { const d = dot(t, c); if (d > b) b = d; } return [g, b]; }).sort((a, b) => b[1] - a[1]);
  return r.slice(0, 5).map(([g, s]) => ({ name: T.gifts[g][0], score: Math.round(s * 1000) / 1000 }));
}

// 找行：每件下面都有一条横的名字底板，底板下面是黑缝
function findRows(im, v) {
  const { k, ox, oy } = v, x0 = ox + (L.x0 - 108) * k, x1 = ox + (L.x0 + 108) * k, top = Math.round(oy + L.top * k), bot = Math.round(oy + L.bottom * k);
  if (top < 0 || bot > im.height || x0 < 0 || x1 > im.width) return null;
  const row = new Float32Array(bot - top);
  for (let y = top; y < bot; y++) { const a = []; for (let i = 0; i < 48; i++) { const X = Math.floor(x0 + (x1 - x0) * (i + 0.5) / 48), p = (y * im.width + X) * 4; a.push(im.data[p] * 0.114 + im.data[p + 1] * 0.587 + im.data[p + 2] * 0.299); } a.sort((p, q) => p - q); row[y - top] = a[14]; } // 偏暗的分位数：底板整条都亮，文字和图标只亮一部分
  const mean = (a, b) => { let s = 0, n = 0; for (let y = Math.round(a); y < b; y++) if (y >= 0 && y < row.length) { s += row[y]; n++; } return n ? s / n : null; };
  const P = L.dy * k; let best = null;
  for (let p = 0; p < P; p++) {                   // p：某一行图标中心（相对货架顶部）
    let s = 0, n = 0;
    for (let c = p - P; c < row.length + P; c += P) { const bar = mean(c + 99 * k, c + 138 * k), gap = mean(c + 145 * k, c + 163 * k), above = mean(c - 40 * k, c + 60 * k); if (bar === null || c + 138 * k > row.length) continue; s += bar - Math.max(gap ?? 0, above ?? 0); n++; }
    if (n && (!best || s / n > best.s)) best = { s: s / n, p };
  }
  return best;
}
const SHOPS = im => { const a = [], k1 = Math.min(im.width / 1920, im.height / 1080), k2 = im.height / 1080; for (const k of new Set([k1, k2])) a.push({ k, ox: (im.width - 1920 * k) / 2, oy: (im.height - 1080 * k) / 2 });
  if (im.height - 1080 * k1 > 4) a.push({ k: k1, ox: 0, oy: im.height - 1080 * k1 }); // 带标题栏的窗口：画面贴着底边
  return a; };

// R158：截图被裁过、缩过时，按整屏比例找不到货架。4 件的名字底板连成一条棕色横条，宽 921：用它反推大小和位置（4 列都要在图里）
function findBars(im) {
  const W = im.width, m = new Map(), step = Math.max(1, Math.floor(im.height / 1500));
  const brown = p => { const b = im.data[p], g = im.data[p + 1], r = im.data[p + 2]; return r > 26 && r < 150 && r - b > r * 0.3 && r - b < r * 0.8 && g > r * 0.5 && g < r * 0.84 && g > b; };
  for (let y = 0; y < im.height; y += step) { let l = -1, e = -1, n = 0; const gap = Math.max(4, W * 0.008);
    const end = () => { const w = e - l + 1; if (l >= 0 && w >= 360 && n > w * 0.93) { const q = Math.round(l / 4) + ',' + Math.round(e / 4); (m.get(q) || m.set(q, { l: [], e: [], y: [] }).get(q)); const o = m.get(q); o.l.push(l); o.e.push(e); o.y.push(y); } };
    for (let x = 0; x < W; x++) if (brown((y * W + x) * 4)) { if (l < 0 || x - e > gap) { end(); l = x; n = 0; } e = x; n++; } end(); }
  const mid = a => a.slice().sort((p, q) => p - q)[a.length >> 1], out = [];
  for (const o of [...m.values()].sort((a, b) => b.y.length - a.y.length).slice(0, 6)) {
    const l = mid(o.l), e = mid(o.e), k = (e - l + 1) / 921, near = [...m.values()].filter(q => Math.abs(mid(q.l) - l) < 7 && Math.abs(mid(q.e) - e) < 7).flatMap(q => q.y).sort((a, b) => a - b);
    const bars = []; for (const y of near) { const b = bars[bars.length - 1]; if (b && y - b[0] < 52 * k) { b[1] = y; b[2]++; } else bars.push([y, y, 1]); }
    // 底板高约 43；中间有字的几行认不出，只看上下沿
    const ys = bars.filter(b => b[1] - b[0] > 34 * k && b[1] - b[0] < 50 * k && b[2] * step > 10 * k).map(b => (b[0] + b[1]) / 2 - 118.3 * k).filter(c => c - 48 * k >= 0);
    if (ys.length) out.push({ k, ox: l - 822 * k, oy: ys[0] - 397 * k, ys });
  }
  return out.filter((a, i) => !out.slice(0, i).some(b => Math.abs(a.ox - b.ox) < 12 && Math.abs(a.k - b.k) < 0.02)).slice(0, 3);
}

/** im: {data, width, height}（BGRA，只含游戏画面；裁过的截图也行） */
function recognizeShop(im) {
  const a = atFixed(im), good = r => r.cells.filter(c => c.frame >= 0.55).length; if (good(a) >= Math.max(4, a.cells.length * 0.75)) return a;
  let best = a; for (const v of findBars(im)) { const ys = v.ys.slice();
    // 自动裁图有时只有一条完整色带。用实测行距找另一条，并要求至少两个图标框吻合。
    if (ys.length === 1 && a.cells.length >= 8) {
      for (const sign of [-1, 1]) {
        const y = ys[0] + sign * L.dy * v.k;
        if (y < 48*v.k || y + 140*v.k > im.height || !a.cells.some(c=>Math.abs(c.y-y)<22*v.k)) continue;
        if (good(cellsAt(im,v,[y]))>=2) ys.push(y);
      }
      ys.sort((a,b)=>a-b);
    }
    const r = cellsAt(im,v,ys);
    if (good(r) > good(best)) best = r; }
  return best;
}
function atFixed(im) {
  load();
  let v = null; for (const c of SHOPS(im)) { const r = findRows(im, c); if (r && (!v || r.s > v.s)) v = { ...c, ...r }; }
  if (!v || v.s < 9) return { shop: false, cells: [], rowScore: v ? v.s : 0 };
  const { k, ox, oy } = v, ys = []; let cut_ = 0;
  for (let c = v.p - L.dy * k * 2; c < (L.bottom - L.top) * k + L.dy * k; c += L.dy * k) {
    const cy = oy + L.top * k + c, t = oy + L.top * k, b = oy + L.bottom * k;
    if (cy + 50 * k < t || cy - 50 * k > b) continue;
    if (cy - 48 * k < t || cy + 48 * k > b) {
      cut_++;
      // 上沿滚出一部分，中心与整条名称仍可见；购买标记不可见时仅供核对。
      if (cy < t || cy + 142*k > b) continue;
    } // 切掉一半的行不认，往下滚一点再认
    ys.push(cy);
  }
  return { ...cellsAt(im, v, ys), cutRows: cut_ };
}
function cellsAt(im, v, ys) {
  load();
  const { k, ox, oy } = v, cells = [];
  for (const [i, cy] of ys.entries()) {
    for (let col = 0; col < 4; col++) {
      const cx = ox + (L.x0 + L.dx * col) * k, pt = patch(im, cx, cy, L.box * k);
      let og = 0; for (const [x, y] of [[1, 20], [1, 34], [46, 14], [46, 30], [10, 46], [24, 46]]) { const q = (y * M + x) * 3; if (pt[q + 2] - pt[q] > 34 && pt[q + 2] > 55) og++; } // 选中的格子四边都是橙的
      // 有点橙的：按“选中”和“没选中”各比一次，取边框更像的
      const fk = [og >= 5 ? null : frameLike(pt, false), og >= 2 ? frameLike(pt, true) : null], fr = fk.map(x => x ? x.s : -1), sel = fr[1] > fr[0], special = fk[sel ? 1 : 0].kind === SPECIAL, m = matchIcon(pt, sel); if (!m) continue;
      let hit = 0, n = 0;                          // “已购买”：图标框上沿外面有一条橙字
      for (let y = Math.round(cy - 64 * k); y < cy - 57 * k; y++) for (let x = Math.round(cx - 58 * k); x < cx + 58 * k; x++) { const p = (y * im.width + x) * 4; if (y < 0) continue; n++; if (im.data[p + 2] > 190 && im.data[p + 1] > 95 && im.data[p] < 90) hit++; }
      cells.push({ row: i, col, x: Math.round(cx), y: Math.round(cy), icon: m, frame: Math.round(Math.max(...fr) * 100) / 100, sel, special, bought: n > 0 && hit / n > 0.25, hot: Math.round(hit / (n || 1) * 100) / 100 });
    }
  }
  return { shop: cells.length > 0, cells, k, ox, oy, phase: v.p, rowScore: Math.round((v.s || 0) * 10) / 10, cutRows: 0, shelf: { x: Math.round(ox + 822 * k), y: Math.round(oy + L.top * k), width: Math.round(922 * k), height: Math.round((L.bottom - L.top) * k) } };
}

// ---- 名字复核 ----
const clean = s => String(s || '').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]+/gu, '');
function dist(a, b) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
let names = null;
function matchName(text) {
  load(); names = names || T.gifts.flatMap(([cn, en]) => [[clean(cn), cn], ...(en ? [[clean(en), cn]] : [])]);
  const t = clean(text); if (t.length < 2) return null;
  let b = null, b2 = 9; for (const [n, cn] of names) { const d = dist(t, n) / Math.max(t.length, n.length); if (!b || d < b.d) { if (b && b.cn !== cn) b2 = b.d; b = { cn, d }; } else if (cn !== b.cn && d < b2) b2 = d; }
  return b.d === 0 ? { name: b.cn, sure: true } : b.d <= 0.34 && b2 - b.d >= 0.12 ? { name: b.cn, sure: b.d <= 0.2 } : null;
}
/** 把每格的名字条拼成一张竖图（省得隔壁两件的名字连成一行），给文字识别用 */
const SW = 448, SH = 100, SG = 44;
function nameSheet(im, res) {
  const h = res.cells.length * (SH + SG) + SG, w = SW + 80, o = Buffer.alloc(w * h * 4); for (let i = 3; i < o.length; i += 4) o[i] = 255;
  const s = 224 * res.k / SW;
  res.cells.forEach((c, i) => { for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const fx = c.x - 112 * res.k + x * s, fy = c.y + 92 * res.k + y * s, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, q = ((SG + i * (SH + SG) + y) * w + 40 + x) * 4;
    if (x0 < 0 || y0 < 0 || x0 + 1 >= im.width || y0 + 1 >= im.height) continue;
    const p = (y0 * im.width + x0) * 4, r = p + im.width * 4;
    for (let a = 0; a < 3; a++) o[q + a] = (im.data[p + a] * (1 - tx) + im.data[p + 4 + a] * tx) * (1 - ty) + (im.data[r + a] * (1 - tx) + im.data[r + 4 + a] * tx) * ty;
  } });
  return { data: o, width: w, height: h };
}
function sheetTexts(lines, n) { const a = Array.from({ length: n }, () => []); for (const l of lines || []) { const i = Math.floor((l.y + l.h / 2 - SG / 2) / (SH + SG)); if (a[i]) a[i].push(l); } return a.map(v => v.sort((p, q) => p.y - q.y || p.x - q.x).map(l => l.text).join('')); }
/** 图标 + 名字一起定下每格结果。lines = 名字条拼图里读到的文字行 */
function settle(res, lines, other) {
  const out = [], texts = sheetTexts(lines, res.cells.length), alt = sheetTexts(other, res.cells.length), SKILL = /技能|人格|SK[IL1]{2,}|REPLACE/i;
  const special = res.cells.filter(c => c.special).length * 2 > res.cells.length; // 多数格子是警示条框＝特殊商店
  for (const [i, c] of res.cells.entries()) {
    const text = texts[i];
    const [a, b] = c.icon, gap = a.score - (b ? b.score : 0), nm = matchName(text), r = { row: c.row, col: c.col, bought: c.bought, sel: c.sel, text, alts: c.icon.map(x => x.name), frame: c.frame, score: a.score, gap: Math.round(gap * 1000) / 1000 };
    const full = a.score >= 0.93 && gap >= 0.2 && c.frame >= 0.3; // 图标画得很满，盖住了边框
    const iconOK = full || (c.frame >= 0.7 && gap >= 0.06 && (a.score >= 0.8 || (c.frame >= 0.85 && a.score >= 0.66)));
    if (!nm && (SKILL.test(clean(text)) || (!matchName(alt[i]) && SKILL.test(clean(alt[i]))))) r.kind = 'skill';
    else if (nm && nm.name !== a.name && iconOK && a.score >= 0.9 && gap >= 0.15) { r.kind = 'gift'; r.name = a.name; r.by = 'icon'; r.low = nm.sure; }
    else if (nm && (nm.sure || c.icon.some(x => x.name === nm.name))) { r.kind = 'gift'; r.name = nm.name; r.by = a.name === nm.name ? 'both' : 'text'; }
    else if (iconOK) { r.kind = 'gift'; r.name = a.name; r.by = 'icon'; r.low = gap < 0.08; }
    else r.kind = 'unknown';
    // 用户 2026-12-18：货架第一格固定是换技能；升级过的商店前 2～3 格都是。
    // 第 1 格只有图标和名字都对上才算饰品（滚动后这个位置才会是饰品）；第 2、3 格没有十足把握就当换技能
    // 特殊商店没有换技能那几格，不套这条
    // R301：货架往下滚过，第 1 格就是饰品；图标特别像、又远超第二名时也算（两张实机图都被误当成换技能）
    const sure = r.by === 'both' || (r.kind === 'gift' && r.by === 'icon' && c.frame >= 0.9 && a.score >= 0.88 && gap >= 0.2) || (c.col > 0 && r.kind === 'gift' && !r.low && (r.by === 'text' || a.score >= 0.85));
    if (!special && c.col < 3 && Math.abs((c.y - res.oy) / res.k - 397) < 16 && !sure && !(c.col > 0 && c.bought)) { r.kind = 'skill'; delete r.name; r.bought = false; r.low = false; }
    if (res.phase != null && c.y-res.oy < (L.top+48)*res.k && r.kind==='gift') {
      if (!nm?.sure || nm.name!==r.name) {r.kind='unknown';delete r.name;}
      else {r.low=true; r.clipped=true;}
    }
    out.push(r);
  }
  // 是不是商店：至少两件不同的饰品认得准；只剩一件时要特别像
  const g = out.filter(r => r.kind === 'gift'), sure = g.filter(r => r.by === 'both' || (r.by === 'icon' && r.frame >= 0.9 && r.score >= 0.9));
  return { shop: new Set(g.map(r => r.name)).size >= 2 || sure.length > 0, items: out };
}
module.exports = { recognizeShop, nameSheet, settle, matchName, load };
