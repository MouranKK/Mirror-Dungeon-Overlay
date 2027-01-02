'use strict';
// R247：已持有饰品滚动识别后台匹配线程（复用 src/gift-sigs.json，不增加额外图标体积）
const path = require('node:path');
const { Worker, isMainThread, parentPort } = require('node:worker_threads');

if (!isMainThread) {
  const fs = require('node:fs');
  const zlib = require('node:zlib');
  const N = 40, PAD = 4, M = N + PAD * 2;
  const SCALES = [0.74, 0.78, 0.82, 0.86];
  let T = null, norm = null;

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

  function norm3(v) {
    for (let c = 0; c < 3; c++) {
      let m = 0, n = v.length / 3, q = 0;
      for (let i = c; i < v.length; i += 3) m += v[i];
      m /= n;
      for (let i = c; i < v.length; i += 3) { v[i] -= m; q += v[i] * v[i]; }
      q = Math.sqrt(q * 3) || 1;
      for (let i = c; i < v.length; i += 3) v[i] /= q;
    }
    return v;
  }

  function load() {
    if (T) return T;
    const j = JSON.parse(fs.readFileSync(path.join(__dirname, 'gift-sigs.json'), 'utf8'));
    const raw = zlib.inflateRawSync(Buffer.from(j.bgra, 'base64')), S = j.size;
    const full = [], coarse = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N, w = (y + 0.5) / N;
      if (u > 0.17 && u < 0.83 && w > 0.17 && w < 0.83 && !(u < 0.34 && w < 0.36) && !(u > 0.66 && w > 0.66) && !(u > 0.42 && w < 0.34)) {
        full.push([x, y]);
        if (!(x & 1) && !(y & 3)) coarse.push([x, y]);
      }
    }
    norm = v => {
      let m = 0; for (const a of v) m += a; m /= v.length;
      let q = 0; for (let i = 0; i < v.length; i++) { v[i] -= m; q += v[i] * v[i]; }
      q = Math.sqrt(q) || 1; for (let i = 0; i < v.length; i++) v[i] /= q;
      return v;
    };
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
    const frames = j.frames.map(b => Buffer.from(b, 'base64'));
    const make = (pts, g, s, f, sel) => {
      const w = N * s, o = (N - w) / 2, v = new Float32Array(pts.length * 3);
      let idx = 0;
      const grid = new Float32Array(N * N * 3);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const p = at(g * S * S * 4, (x + 0.5 - o) / w * S - 0.5, (y + 0.5 - o) / w * S - 0.5), q = (y * N + x) * 3;
        for (let c = 0; c < 3; c++) grid[q + c] = p[c] + frames[f][q + c] * (1 - p[3]);
      }
      const b = blur(grid, N);
      for (const [x, y] of pts) for (let c = 0; c < 3; c++) v[idx++] = b[(y * N + x) * 3 + c];
      return sel ? norm3(v) : norm(v);
    };
    const C = [];
    for (let g = 0; g < j.gifts.length; g++) {
      C.push(j.frames.flatMap((_, f) => [0.78, 0.82].map(s => make(coarse, g, s, f, false))));
    }
    T = { frames, gifts: j.gifts, full, coarse, C, CS: null, F: new Map(), make };
    return T;
  }

  function fine(g, sel) {
    const key = g + (sel ? 's' : '');
    let a = T.F.get(key);
    if (!a) {
      a = T.frames.flatMap((_, f) => SCALES.map(s => T.make(T.full, g, s, f, sel)));
      T.F.set(key, a);
    }
    return a;
  }

  function patch(im, cx, cy, box) {
    const step = box / N, o = new Float32Array(M * M * 3), k = Math.max(1, Math.min(4, Math.ceil(step)));
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      let b = 0, g = 0, r = 0;
      for (let j2 = 0; j2 < k; j2++) for (let i2 = 0; i2 < k; i2++) {
        const X = Math.max(0, Math.min(im.width - 1, Math.floor(cx - box / 2 + (x - PAD + (i2 + 0.5) / k) * step)));
        const Y = Math.max(0, Math.min(im.height - 1, Math.floor(cy - box / 2 + (y - PAD + (j2 + 0.5) / k) * step)));
        const p = (Y * im.width + X) * 4;
        b += im.data[p]; g += im.data[p + 1]; r += im.data[p + 2];
      }
      const q = (y * M + x) * 3, n = k * k;
      o[q] = b / n; o[q + 1] = g / n; o[q + 2] = r / n;
    }
    return o;
  }

  function cut(pt, pts, dx, dy, sel) {
    const v = new Float32Array(pts.length * 3);
    let i = 0, m = 0;
    for (const [x, y] of pts) {
      const q = ((y + PAD + dy) * M + x + PAD + dx) * 3;
      for (let c = 0; c < 3; c++) { m += v[i] = pt[q + c]; i++; }
    }
    m /= v.length;
    let s = 0; for (i = 0; i < v.length; i++) { v[i] -= m; s += v[i] * v[i]; }
    const sd = Math.sqrt(s / v.length);
    if (sel) return { v: norm3(v), sd };
    s = Math.sqrt(s) || 1;
    for (i = 0; i < v.length; i++) v[i] /= s;
    return { v, sd };
  }

  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

  // 读图标左上角的罗马数字（金色）：1–4；读不准返回 0。录屏 43 格全部读对
  function readTier(d) {
    const gold = (x, y) => { const p = (y * 136 + x) * 4; return d[p + 2] > 208 && d[p + 1] > 139 && d[p + 1] < 222 && d[p] < 62; };
    let a = -1, b = -1, y1 = -1;
    for (let x = 8; x < 56; x++) {
      let c = 0;
      for (let y = 8; y < 48; y++) if (gold(x, y)) { c++; if (y > y1) y1 = y; }
      if (c >= 3) { if (a < 0) a = x; b = x; }
    }
    const w = a < 0 ? 0 : b - a + 1;
    if (w >= 2 && w <= 7) return 1;
    if (w >= 11 && w <= 16) return 2;
    if (w < 19 || w > 26) return 0;
    // III 底部是三竖，IV 底部是一竖加一个尖
    const cnt = {};
    for (let y = y1 - 9; y <= y1 - 2; y++) {
      let r = 0, on = false;
      for (let x = a; x <= b; x++) { const g = gold(x, y); if (g && !on) r++; on = g; }
      cnt[r] = (cnt[r] || 0) + 1;
    }
    return (cnt[3] || 0) >= 6 ? 3 : (cnt[2] || 0) >= 5 ? 4 : 0;
  }

  let TIERS = null;
  function tierOf(name) {
    if (!TIERS) { try { TIERS = JSON.parse(fs.readFileSync(path.join(__dirname, 'gift-tiers.json'), 'utf8')); } catch { TIERS = {}; } }
    return TIERS[name] || 0;
  }

  // R291：读右下角的体系标记（看颜色）。''＝没有标记，null＝读不准。真实画面 60 种全部读对
  function readKw(d) {
    let r = 0, g = 0, b = 0, n = 0, gold = 0;
    for (let y = 98; y < 124; y++) for (let x = 98; x < 124; x++) {
      const p = (y * 136 + x) * 4, B = d[p], G = d[p + 1], R = d[p + 2];
      if (Math.max(R, G, B) <= 120) continue;
      r += R; g += G; b += B; n++;
      if (R > 190 && G > 120 && B < 100) gold++;
    }
    if (n < 40) return '';
    if (n < 200) return null;
    r /= n; g /= n; b /= n;
    const M = Math.max(r, g, b), m = Math.min(r, g, b), s = 1 - m / M, D = M - m || 1;
    const h = ((M === r ? (g - b) / D : M === g ? (b - r) / D + 2 : (r - g) / D + 4) * 60 + 360) % 360;
    if (s < 0.2) return n > 320 ? '呼吸' : null;
    if (h >= 22 && h <= 40 && s < 0.48) return '物理';
    if (h >= 25 && h <= 46 && s >= 0.55 && n > 380) return '震颤';
    if (s > 0.65 && (h > 345 || h < 14)) return g > 48 && gold > 25 ? '烧伤' : g < 60 && gold < 60 ? '流血' : null;
    if (s > 0.65 && h >= 150 && h < 173) return '破裂';
    if (s > 0.65 && h >= 174 && h < 195) return '充能';
    if (s > 0.6 && h >= 200 && h < 228) return '沉沦';
    return null;
  }

  let KW = null;
  function kwOf(name) {
    if (!KW) { try { KW = JSON.parse(fs.readFileSync(path.join(__dirname, 'gift-kw.json'), 'utf8')); } catch { KW = {}; } }
    const k = KW[name];
    return k === '斩击' || k === '突刺' || k === '打击' ? '物理' : k;
  }
  // 等级、体系对不上的往后压，不直接删：万一资料有误，正确的还留在候选里
  const pen = (name, tier, kw) => (tier && tierOf(name) && tierOf(name) !== tier ? 0.3 : 0) + (kw !== null && kwOf(name) !== undefined && kwOf(name) !== kw ? 0.3 : 0);

  function matchIcon(pt, sel, precise, tier, kw) {
    load();
    pt = blur(pt, M);
    const cs = [];
    for (let dy = -PAD; dy <= PAD; dy += 2) for (let dx = -PAD; dx <= PAD; dx += 2) cs.push(cut(pt, T.coarse, dx, dy, sel));
    if (cs[12].sd < 4) return null;
    const sc = T.C.map((a, g) => {
      let b = -1;
      const picks = precise ? cs : [cs[6], cs[7], cs[8], cs[11], cs[12], cs[13], cs[16], cs[17], cs[18]];
      for (const t of a) for (const c of picks) { const d = dot(t, c.v); if (d > b) b = d; }
      return [g, b - pen(T.gifts[g][0], tier, kw)];
    }).sort((a, b) => b[1] - a[1]).slice(0, precise ? 18 : 9);
    const fs_ = [];
    for (let dy = -PAD; dy <= PAD; dy += precise ? 1 : 2) for (let dx = -PAD; dx <= PAD; dx += precise ? 1 : 2) fs_.push(cut(pt, T.full, dx, dy, sel).v);
    const r = sc.map(([g]) => {
      let b = -1;
      for (const t of fine(g, sel)) for (const c of fs_) { const d = dot(t, c); if (d > b) b = d; }
      return [g, b - pen(T.gifts[g][0], tier, kw)];
    }).sort((a, b) => b[1] - a[1]);
    return r.slice(0, 5).map(([g, s]) => ({ name: T.gifts[g][0], score: Math.round(s * 1000) / 1000 }));
  }

  parentPort.on('message', ({ tile, level, id, run, full }) => {
    try {
      const data = tile instanceof Uint8Array ? tile : new Uint8Array(tile.buffer || tile, tile.byteOffset || 0, tile.byteLength || tile.length);
      const p = patch({ width: 136, height: 136, data }, 68, 68, 115);
      const tier = readTier(data), kw = full ? readKw(data) : null;
      let a = matchIcon(p, false, false, tier, kw);
      if (a && (a[0].score < 0.8 || (a[1] && a[0].score - a[1].score < 0.06))) a = matchIcon(p, false, true, tier, kw);
      parentPort.postMessage({
        id,
        level,
        run,
        tier,
        kw,
        full: !!full,
        // R300：等级数字和体系标记都读出来了，而且和这个名字的资料一致
        fit: !!(a && tier && kw !== null && tierOf(a[0].name) === tier && kwOf(a[0].name) === kw),
        name: a?.[0]?.name || '未识别',
        score: a?.[0]?.score || 0,
        margin: a && a[1] ? Math.round((a[0].score - a[1].score) * 1000) / 1000 : a?.[0]?.score || 0,
        alts: (a || []).slice(0, 6).map(x => x.name),
      });
    } catch (e) {
      parentPort.postMessage({ id, level, run, name: '未识别', score: 0, margin: 0, alts: [], error: String(e?.message || e) });
    }
  });
} else {
  let worker = null;
  let onRes = null;
  let onFail = null;
  let idleTimer = null;

  function dispose() {
    clearTimeout(idleTimer);
    idleTimer = null;
    if (worker) {
      const w = worker;
      worker = null;
      try { w.terminate(); } catch {}
    }
  }

  function ensure() {
    if (worker) return worker;
    const w = new Worker(__filename);
    w.on('message', msg => { if (worker === w && onRes) onRes(msg); });
    w.on('error', () => { if (worker === w) { dispose(); if (onFail) onFail(); } });
    worker = w;
    return w;
  }

  function submit(task) {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(dispose, 5 * 60 * 1000);
    idleTimer.unref?.();
    ensure().postMessage(task);
  }

  function reset() {
    dispose();
  }

  function bind(handlers) {
    onRes = handlers?.onResult || null;
    onFail = handlers?.onFail || null;
  }

  module.exports = { submit, reset, dispose, bind };
}
