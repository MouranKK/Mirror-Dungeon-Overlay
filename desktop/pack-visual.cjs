'use strict';
// R103：桌面端卡包封面自适应视觉比对（核心插画区避开极端红框与底部字区，叠加色度惩罚与复刻黄标检测）
const fs = require('fs');
const path = require('path');

let cache = null;

function computeChroma(buf, expectedLen) {
  let sr = 0, sg = 0, sb = 0;
  for (let i = 0; i < expectedLen; i += 3) {
    sr += buf[i];
    sg += buf[i + 1];
    sb += buf[i + 2];
  }
  const total = sr + sg + sb + 1e-3;
  return [sr / total, sg / total, sb / total];
}

function chromaDist(a, b) {
  return 0.5 * (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]));
}

function toNormVecAndChroma(buf, expectedLen) {
  if (!Buffer.isBuffer(buf) || buf.length < expectedLen) return null;
  const chroma = computeChroma(buf, expectedLen);
  const vec = new Float32Array(expectedLen);
  let sum = 0;
  for (let i = 0; i < expectedLen; i++) {
    const v = buf[i];
    vec[i] = v;
    sum += v;
  }
  const mean = sum / expectedLen;
  let sq = 0;
  for (let i = 0; i < expectedLen; i++) {
    const d = vec[i] - mean;
    vec[i] = d;
    sq += d * d;
  }
  const norm = Math.sqrt(sq);
  if (norm < 1e-6) return null;
  for (let i = 0; i < expectedLen; i++) vec[i] /= norm;
  return { vec, chroma };
}

function loadSigs() {
  if (cache) return cache;
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, 'pack-sigs.json'), 'utf8'));
  const artW = raw.artW || 16;
  const artH = raw.artH || 16;
  const midW = raw.midW || 16;
  const midH = raw.midH || 12;
  const artLen = artW * artH * 3;
  const midLen = midW * midH * 3;
  const packs = [];
  for (const p of raw.packs || []) {
    const art = toNormVecAndChroma(Buffer.from(p.artB64 || '', 'base64'), artLen);
    const mid = toNormVecAndChroma(Buffer.from(p.midB64 || '', 'base64'), midLen);
    if (art && mid) {
      packs.push({ name: p.name, artVec: art.vec, artChroma: art.chroma, midVec: mid.vec, midChroma: mid.chroma, hubPenalty: 0 });
    }
  }
  for (let i = 0; i < packs.length; i++) {
    const pi = packs[i];
    const sims = [];
    for (let j = 0; j < packs.length; j++) {
      if (i === j) continue;
      const pj = packs[j];
      const base = 0.62 * dot(pi.artVec, pj.artVec) + 0.38 * dot(pi.midVec, pj.midVec);
      const cd = 0.5 * (chromaDist(pi.artChroma, pj.artChroma) + chromaDist(pi.midChroma, pj.midChroma));
      sims.push(base - 0.42 * cd);
    }
    sims.sort((a, b) => b - a);
    const k = Math.min(10, sims.length);
    const meanTop10 = k > 0 ? sims.slice(0, k).reduce((s, x) => s + x, 0) / k : 0;
    pi.hubPenalty = Math.max(0, meanTop10 - 0.35) * 0.30;
  }
  cache = { artW, artH, midW, midH, packs };
  return cache;
}

function sampleRegion(buf, bw, bh, band, rx, ry, rw, rh, outW, outH) {
  const len = outW * outH * 3;
  const vec = new Float32Array(len);
  let idx = 0;
  for (let oy = 0; oy < outH; oy++) {
    const fyNorm = ry + ((oy + 0.5) / outH) * rh;
    const by = ((fyNorm - band.ry) / band.rh) * bh - 0.5;
    const y0 = Math.max(0, Math.min(bh - 1, Math.floor(by)));
    const y1 = Math.max(0, Math.min(bh - 1, y0 + 1));
    const ty = Math.max(0, Math.min(1, by - y0));
    const row0 = y0 * bw * 3;
    const row1 = y1 * bw * 3;
    for (let ox = 0; ox < outW; ox++) {
      const fxNorm = rx + ((ox + 0.5) / outW) * rw;
      const bx = ((fxNorm - band.rx) / band.rw) * bw - 0.5;
      const x0 = Math.max(0, Math.min(bw - 1, Math.floor(bx)));
      const x1 = Math.max(0, Math.min(bw - 1, x0 + 1));
      const tx = Math.max(0, Math.min(1, bx - x0));
      const w00 = (1 - tx) * (1 - ty);
      const w10 = tx * (1 - ty);
      const w01 = (1 - tx) * ty;
      const w11 = tx * ty;
      const p00 = row0 + x0 * 3;
      const p10 = row0 + x1 * 3;
      const p01 = row1 + x0 * 3;
      const p11 = row1 + x1 * 3;
      for (let c = 0; c < 3; c++) {
        vec[idx++] = buf[p00 + c] * w00 + buf[p10 + c] * w10 + buf[p01 + c] * w01 + buf[p11 + c] * w11;
      }
    }
  }
  return vec;
}

function sampleNormAndChroma(buf, bw, bh, band, rx, ry, rw, rh, outW, outH) {
  const vec = sampleRegion(buf, bw, bh, band, rx, ry, rw, rh, outW, outH);
  const len = vec.length;
  const chroma = computeChroma(vec, len);
  let sum = 0;
  for (let i = 0; i < len; i++) sum += vec[i];
  const mean = sum / len;
  let sq = 0;
  for (let i = 0; i < len; i++) {
    const d = vec[i] - mean;
    vec[i] = d;
    sq += d * d;
  }
  if (Math.sqrt(sq / len) < 8) return null;
  const norm = Math.sqrt(sq);
  if (norm < 1e-6) return null;
  for (let i = 0; i < len; i++) vec[i] /= norm;
  return { vec, chroma };
}

function computeBokGold(buf, bw, bh, band, rx, ry, rw, rh) {
  const vec = sampleRegion(buf, bw, bh, band, rx, ry, rw, rh, 12, 6);
  const total = 12 * 6;
  let gold = 0;
  for (let i = 0; i < vec.length; i += 3) {
    const r = vec[i], g = vec[i + 1], b = vec[i + 2];
    if (r >= 170 && g >= 135 && b <= 95 && (r - b) >= 85 && (g - b) >= 55) gold++;
  }
  return gold / total;
}

function computeBokGoldFromMap(goldBuf, gw, gh, band, rx, ry, rw, rh) {
  const x0 = Math.max(0, Math.min(gw - 1, Math.floor(((rx - band.rx) / band.rw) * gw)));
  const x1 = Math.max(x0, Math.min(gw - 1, Math.ceil(((rx + rw - band.rx) / band.rw) * gw) - 1));
  const y0 = Math.max(0, Math.min(gh - 1, Math.floor(((ry - band.ry) / band.rh) * gh)));
  const y1 = Math.max(y0, Math.min(gh - 1, Math.ceil(((ry + rh - band.ry) / band.rh) * gh) - 1));
  let sum = 0, cnt = 0;
  for (let gy = y0; gy <= y1; gy++) {
    const row = gy * gw;
    for (let gx = x0; gx <= x1; gx++) {
      sum += goldBuf[row + gx];
      cnt++;
    }
  }
  return cnt > 0 ? (sum / (cnt * 255)) : 0;
}

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function evalGrid(layoutName, centers, pw, topY, ph, buf, bw, bh, band, sigs, w, h, titleLines, goldInfo) {
  const { artW, artH, midW, midH, packs } = sigs;
  const shifts = [[0, 0], [-0.015, 0], [0.015, 0], [0, -0.02], [0, 0.025], [-0.015, 0.025], [0.015, 0.025]];
  const slots = [];
  let gridScore = 0;

  for (let si = 0; si < centers.length; si++) {
    const cx = centers[si];
    const px = cx - pw / 2;
    const bestByPack = packs.map(p => ({ name: p.name, score: -1, art: -1, mid: -1 }));
    let hasContent = false;
    let bestBokGold = 0;

    for (const [dx, dy] of shifts) {
      const sArt = sampleNormAndChroma(buf, bw, bh, band, px + dx + pw * 0.15, topY + dy + ph * 0.22, pw * 0.70, ph * 0.36, artW, artH);
      const sMid = sampleNormAndChroma(buf, bw, bh, band, px + dx + pw * 0.15, topY + dy + ph * 0.40, pw * 0.70, ph * 0.26, midW, midH);
      if (!sArt && !sMid) continue;
      hasContent = true;

      const gx = px + dx + pw * 0.66, gy = topY + dy + ph * 0.54, gwR = pw * 0.28, ghR = ph * 0.13;
      const bg = goldInfo
        ? computeBokGoldFromMap(goldInfo.buf, goldInfo.w, goldInfo.h, band, gx, gy, gwR, ghR)
        : computeBokGold(buf, bw, bh, band, gx, gy, gwR, ghR);
      if (bg > bestBokGold) bestBokGold = bg;

      for (let pi = 0; pi < packs.length; pi++) {
        const p = packs[pi];
        const a = sArt ? dot(sArt.vec, p.artVec) : -1;
        const m = sMid ? dot(sMid.vec, p.midVec) : -1;
        const base = (sArt && sMid) ? (0.62 * a + 0.38 * m) : (sArt ? a : m * 0.85);
        let chromaDiff = 0;
        let chromaCnt = 0;
        if (sArt) { chromaDiff += chromaDist(sArt.chroma, p.artChroma); chromaCnt++; }
        if (sMid) { chromaDiff += chromaDist(sMid.chroma, p.midChroma); chromaCnt++; }
        if (chromaCnt > 1) chromaDiff /= chromaCnt;
        const sc = base - 0.42 * chromaDiff - (p.hubPenalty || 0);
        const b = bestByPack[pi];
        if (sc > b.score) b.score = sc;
        if (a > b.art) b.art = a;
        if (m > b.mid) b.mid = m;
      }
    }

    if (!hasContent) continue;
    bestByPack.sort((a, b) => b.score - a.score);
    const candidates = bestByPack.slice(0, 8).map(c => ({
      name: c.name,
      score: Math.round(c.score * 1000) / 1000,
      art: Math.round(c.art * 1000) / 1000,
      mid: Math.round(c.mid * 1000) / 1000,
    }));
    const scores = {};
    for (const c of bestByPack) {
      scores[c.name] = Math.round(c.score * 1000) / 1000;
    }

    const topScore = candidates[0]?.score || 0;
    gridScore += Math.max(0, topScore - 0.42);
    slots.push({
      slot: slots.length + 1,
      layout: layoutName,
      cx: Math.round(cx * w),
      cy: Math.round((topY + ph * 0.72) * h),
      slotW: Math.round(pw * w),
      bokGold: Math.round(bestBokGold * 1000) / 1000,
      candidates,
      scores,
    });
  }

  for (const ln of titleLines) {
    const lcx = ln.x + ln.w / 2;
    if (slots.some(s => Math.abs(lcx - s.cx) <= pw * w * 0.35)) {
      gridScore += 0.20;
    }
  }

  return { slots, gridScore };
}

function makeCenters(midX, pitch, pw, offsets) {
  return offsets
    .map(k => midX + k * pitch)
    .filter(c => c - pw / 2 >= 0.02 && c + pw / 2 <= 0.98);
}

function matchPackBand(packBand, imgW, imgH, ocrLines) {
  if (!packBand || !packBand.rgbB64 || !packBand.w || !packBand.h) return [];
  const bw = Number(packBand.w);
  const bh = Number(packBand.h);
  const buf = Buffer.from(packBand.rgbB64, 'base64');
  if (buf.length < bw * bh * 3) return [];

  const band = {
    rx: Number(packBand.rx) || 0.04,
    ry: Number(packBand.ry) || 0.20,
    rw: Number(packBand.rw) || 0.92,
    rh: Number(packBand.rh) || 0.65,
  };
  const sigs = loadSigs();
  const w = Number(imgW) || 1280;
  const h = Number(imgH) || 720;
  const aspect = w / h;

  const oddOffsets = [-2, -1, 0, 1, 2];
  const evenOffsets = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
  const gridConfigs = [];
  if (aspect >= 2.05) {
    const altPw = Math.min(0.150, 0.267 / aspect);
    gridConfigs.push(
      { name: 'odd_ultra', midX: 0.492, pw: 0.140, pitch: 0.165, topY: 0.195, ph: 0.590, offsets: oddOffsets, isEven: false },
      { name: 'even_ultra', midX: 0.492, pw: 0.140, pitch: 0.165, topY: 0.195, ph: 0.590, offsets: evenOffsets, isEven: true },
      { name: 'odd_ultra_alt', midX: 0.500, pw: altPw, pitch: altPw * 1.206, topY: 0.255, ph: 0.530, offsets: oddOffsets, isEven: false }
    );
  } else if (aspect < 1.70) {
    const ph = 0.53 * (aspect / 1.778);
    const topY = 0.53 - ph / 2;
    gridConfigs.push(
      { name: 'odd_std', midX: 0.516, pw: 0.150, pitch: 0.181, topY, ph, offsets: oddOffsets, isEven: false },
      { name: 'odd_hud', midX: 0.492, pw: 0.144, pitch: 0.167, topY, ph, offsets: oddOffsets, isEven: false },
      { name: 'even_std', midX: 0.516, pw: 0.150, pitch: 0.181, topY, ph, offsets: evenOffsets, isEven: true }
    );
  } else {
    gridConfigs.push(
      { name: 'odd_std', midX: 0.516, pw: 0.150, pitch: 0.181, topY: 0.265, ph: 0.530, offsets: oddOffsets, isEven: false },
      { name: 'odd_hud', midX: 0.492, pw: 0.144, pitch: 0.167, topY: 0.255, ph: 0.515, offsets: oddOffsets, isEven: false },
      { name: 'even_std', midX: 0.516, pw: 0.150, pitch: 0.181, topY: 0.265, ph: 0.530, offsets: evenOffsets, isEven: true },
      { name: 'even_hud', midX: 0.492, pw: 0.144, pitch: 0.167, topY: 0.255, ph: 0.515, offsets: evenOffsets, isEven: true }
    );
  }

  const titleLines = (Array.isArray(ocrLines) ? ocrLines : []).filter(l => {
    const cleanLen = String(l.text || '').replace(/\s+/g, '').length;
    return cleanLen >= 2 && l.y >= h * 0.55 && l.y <= h * 0.80 && l.w <= w * 0.20;
  });

  let goldInfo = null;
  if (packBand.goldB64 && packBand.goldW && packBand.goldH) {
    const gw = Number(packBand.goldW), gh = Number(packBand.goldH);
    const gBuf = Buffer.from(packBand.goldB64, 'base64');
    if (gBuf.length >= gw * gh) goldInfo = { buf: gBuf, w: gw, h: gh };
  }

  let bestRes = null;
  for (const cfg of gridConfigs) {
    const centers = makeCenters(cfg.midX, cfg.pitch, cfg.pw, cfg.offsets);
    const res = evalGrid(cfg.name, centers, cfg.pw, cfg.topY, cfg.ph, buf, bw, bh, band, sigs, w, h, titleLines, goldInfo);
    const score = res.gridScore - (cfg.isEven ? 0.05 : 0);
    if (!bestRes || score > bestRes.score) {
      bestRes = { score, slots: res.slots };
    }
  }

  return bestRes ? bestRes.slots : [];
}

module.exports = { matchPackBand };
