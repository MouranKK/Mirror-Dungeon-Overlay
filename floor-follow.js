(function () {
  'use strict';

  // ===== 1. 经过 10/10 跨队验证 + 48分钟 2927帧 3/3 实测的楼层跟踪核心算法 =====
  const W = 480, H = 270;
  const TX = 196, TY = 38, TW = 94, TH = 13;
  const MX = 68, MY = 230, MW = 354, MH = 36;
  const PREF_KEY = 'md-r248-floor-follow';

  let sigsLoaded = false;
  let patterns = null; // 45 x 1222 Uint8Array
  let refs = null;     // 3 x 1222 Uint8Array (F13, F14, F15)

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function ensureSigs() {
    if (sigsLoaded) return true;
    const raw = typeof window !== 'undefined' ? window.MD_FLOOR_SIGS : null;
    if (!raw || !raw.p || !raw.r) return false;
    const pAll = b64ToBytes(raw.p);
    const rAll = b64ToBytes(raw.r);
    const sz = TW * TH;
    patterns = [];
    for (let i = 0; i < 45; i++) patterns.push(pAll.subarray(i * sz, (i + 1) * sz));
    refs = [];
    for (let i = 0; i < 3; i++) refs.push(rAll.subarray(i * sz, (i + 1) * sz));
    sigsLoaded = true;
    return true;
  }

  // 计算任意宽高比（16:9 / 16:10 / 21:9 / 32:9 / 带标题栏窗口模式 / 最大化窗口模式）内的 16:9 游戏视口
  function computeViewport(cw, ch, bottomAlign, titlebarH) {
    const tb = Math.max(0, Math.min(72, Math.round(titlebarH || 0)));
    const ih = ch - tb;
    if (cw < 480 || ih < 270) return null;
    if (cw * 9 > ih * 16) {
      const vh = ih, vw = Math.round(ih * 16 / 9);
      return { ox: Math.round((cw - vw) / 2), oy: tb, vw, vh };
    }
    const vw = cw, vh = Math.round(cw * 9 / 16);
    const oy = tb + (bottomAlign ? Math.max(0, ih - vh) : Math.round((ih - vh) / 2));
    return { ox: 0, oy, vw, vh };
  }

  // 在 96x54 极轻缩略图上一次性探测：问号事件横幅 + 商店红按钮/金币 + 画面指纹（<0.25ms，零负载）
  const PW = 96, PH = 54;
  function probeSceneRgba(rgba) {
    let topN = 0, topD22 = 0;
    let banN = 0, banTan = 0;
    let leaveN = 0, leaveRed = 0, leaveDim = 0;
    let goldN = 0, goldHit = 0;
    const fpEv = new Uint8Array(32); // 8x4 事件选项区指纹
    const fpSh = new Uint8Array(32); // 8x4 商店货架区指纹
    const fpEvC = new Uint8Array(32), fpShC = new Uint8Array(32);
    const fpEvS = new Uint32Array(32), fpShS = new Uint32Array(32);

    for (let y = 0; y < PH; y++) {
      const fy = (y + 0.5) / PH;
      const row = y * PW;
      for (let x = 0; x < PW; x++) {
        const fx = (x + 0.5) / PW;
        const k = (row + x) * 4;
        const r = rgba[k], g = rgba[k + 1], b = rgba[k + 2];
        const lum = (299 * r + 587 * g + 114 * b) / 1000;

        if (fx >= 0.50 && fx <= 0.84 && fy >= 0.035 && fy <= 0.12) {
          topN++;
          if (lum < 22) topD22++;
        }
        // R254：兼容普通层金棕与 11~15 极限层亮橙红「选项 / Choices」横幅
        if (fx >= 0.525 && fx <= 0.64 && fy >= 0.14 && fy <= 0.22) {
          banN++;
          if (r >= 120 && g >= 65 && b >= 18 && r > g && g > b && (r - b) >= 40 && (r - g) <= 125) banTan++;
        }
        // R254：对齐现行镜牢商店右下角暗红「离开 / Leave」按钮（0.82..0.965, 0.85..0.94）
        if (fx >= 0.82 && fx <= 0.965 && fy >= 0.85 && fy <= 0.94) {
          leaveN++;
          if (r >= 95 && g <= 115 && b <= 85 && (r - g) >= 35 && (r - b) >= 45) leaveRed++;
          if (r >= 22 && r > g * 2.2 && r > b * 2) leaveDim++; // R309：弹窗口时按钮只是变暗
        }
        if (fx >= 0.39 && fx <= 0.47 && fy >= 0.155 && fy <= 0.23) {
          goldN++;
          if (r >= 145 && g >= 95 && b <= 90 && (r - b) >= 60) goldHit++;
        }
        if (fx >= 0.52 && fx < 0.85 && fy >= 0.21 && fy < 0.71) {
          const bx = Math.min(7, Math.floor((fx - 0.52) / 0.33 * 8));
          const by = Math.min(3, Math.floor((fy - 0.21) / 0.50 * 4));
          const idx = by * 8 + bx;
          fpEvS[idx] += lum; fpEvC[idx]++;
        }
        if (fx >= 0.42 && fx < 0.90 && fy >= 0.30 && fy < 0.76) {
          const bx = Math.min(7, Math.floor((fx - 0.42) / 0.48 * 8));
          const by = Math.min(3, Math.floor((fy - 0.30) / 0.46 * 4));
          const idx = by * 8 + bx;
          fpShS[idx] += lum; fpShC[idx]++;
        }
      }
    }
    for (let i = 0; i < 32; i++) {
      fpEv[i] = fpEvC[i] ? Math.round(fpEvS[i] / fpEvC[i]) : 0;
      fpSh[i] = fpShC[i] ? Math.round(fpShS[i] / fpShC[i]) : 0;
    }
    const topVoid = topN ? topD22 / topN : 0;
    const bannerTan = banN ? banTan / banN : 0;
    const redLeave = leaveN ? leaveRed / leaveN : 0;
    const dimLeave = leaveN ? leaveDim / leaveN : 0;
    const shopGold = goldN ? goldHit / goldN : 0;
    let maxLum = 0;
    for (let i = 0; i < rgba.length; i += 16) {
      const l = (299 * rgba[i] + 587 * rgba[i + 1] + 114 * rgba[i + 2]) / 1000;
      if (l > maxLum) maxLum = l;
    }
    const isEvent = topVoid >= 0.88 && bannerTan >= 0.20 && redLeave < 0.20;
    // R254：商店顶部背景也是黑的（topVoid 可达 0.95），去掉错误的 topVoid<0.85，改用 !isEvent + 红离开按钮 + 经费金币
    const isShop = !isEvent && redLeave >= 0.22 && shopGold >= 0.025;

    // R260b：96×54 上快速预筛暗色遮罩顶部（零额外开销，用于触发高精度 192×108 关底苦难探测）
    let trTopDark = 0, trTopN = 0;
    for (let y = 3; y <= 8; y++) {
      for (let x = 29; x <= 86; x++) {
        const k = (y * PW + x) * 4;
        const lum = (299 * rgba[k] + 587 * rgba[k + 1] + 114 * rgba[k + 2]) / 1000;
        trTopN++;
        if (lum < 42) trTopDark++;
      }
    }
    const trialTopDark = trTopN ? trTopDark / trTopN : 0;
    let isTrial = false, trialLayout = 4;
    const fpTr = new Uint8Array(32);
    if (!isEvent && !isShop && trialTopDark >= 0.72) {
      const matchTrialSlots = slots => {
        let hit = 0;
        for (let si = 0; si < slots.length; si++) {
          const cx = Math.round(slots[si] * PW);
          let hasTop = false, hasBox = false;
          for (let y = 33; y <= 35 && !hasTop; y++) {
            for (let x = Math.max(0, cx - 2); x <= Math.min(PW - 1, cx + 2); x++) {
              const k = (y * PW + x) * 4, r = rgba[k], g = rgba[k + 1], b = rgba[k + 2];
              if (r >= 44 && r <= 185 && (r - g) >= 16 && (r - b) >= 18 && g <= 150) { hasTop = true; break; }
            }
          }
          for (let y = 35; y <= 38 && !hasBox; y++) {
            for (let x = Math.max(0, cx - 2); x <= Math.min(PW - 1, cx + 2); x++) {
              const k = (y * PW + x) * 4, r = rgba[k], g = rgba[k + 1], b = rgba[k + 2];
              if (r >= 24 && r <= 95 && (r - g) >= 16 && (r - b) >= 14 && g <= 35 && b <= 35) { hasBox = true; break; }
            }
          }
          const rx = Math.min(PW - 1, cx + 8);
          const rk = (34 * PW + rx) * 4;
          const rlum = (299 * rgba[rk] + 587 * rgba[rk + 1] + 114 * rgba[rk + 2]) / 1000;
          if (hasTop && hasBox && rlum < 42) hit++;
        }
        return hit >= 3;
      };
      if (matchTrialSlots([0.11, 0.32, 0.53, 0.74])) { isTrial = true; trialLayout = 4; }
      else if (matchTrialSlots([0.215, 0.425, 0.635])) { isTrial = true; trialLayout = 3; }
    }
    {
      const fpTrS = new Uint32Array(32), fpTrC = new Uint8Array(32);
      for (let y = 32; y < 44; y++) {
        for (let x = 7; x < 89; x++) {
          const k = (y * PW + x) * 4;
          const lum = (299 * rgba[k] + 587 * rgba[k + 1] + 114 * rgba[k + 2]) / 1000;
          const bx = Math.min(7, Math.floor((x - 7) / 82 * 8));
          const by = Math.min(3, Math.floor((y - 32) / 12 * 4));
          const idx = by * 8 + bx;
          fpTrS[idx] += lum; fpTrC[idx]++;
        }
      }
      for (let i = 0; i < 32; i++) fpTr[i] = fpTrC[i] ? Math.round(fpTrS[i] / fpTrC[i]) : 0;
    }
    return { topVoid, bannerTan, redLeave, dimLeave, shopGold, maxLum, trialTopDark, fpEv, fpSh, fpTr, isEvent, isShop, isTrial, trialLayout };
  }

  // R262：192×108 动态周期梳状关底苦难定位器（不死卡固定横纵坐标，自适应各种 16:9 / 16:10 / 窗口偏移与局部遮挡）
  function defaultTrialLoc(cnt) {
    const n = cnt === 3 ? 3 : 4;
    const xs = n === 3 ? [0.196, 0.403, 0.610] : [0.094, 0.300, 0.507, 0.713]; // R269：按 1920×1080 真截图量的
    return {
      isTrial: false,
      layout: n,
      fyTop: 0.608,
      slots: xs.map(fx0 => ({ fx0, fx1: fx0 + 0.191, fcx: fx0 + 0.0955 })),
    };
  }

  function locateTrialCards192(rgba) {
    const W192 = 192, H108 = 108;
    let td = 0, tn = 0;
    for (let y = 5; y <= 16; y += 2) {
      for (let x = 68; x <= 172; x += 2) {
        const k = (y * W192 + x) * 4;
        const lum = (299 * rgba[k] + 587 * rgba[k + 1] + 114 * rgba[k + 2]) / 1000;
        tn++; if (lum < 44) td++;
      }
    }
    if (!tn || td / tn < 0.70) return { isTrial: false, layout: 4, fyTop: 0.608, slots: [] };

    // 卡片上方（y=42..57）不能是大片纯红（100% 屏蔽 E.G.O 红光全屏动画）
    // R271：选中的卡会整张变橙红（最多两张）。按卡分三段看，三段都红才是全屏红光；以前合在一起算，选中一张就当成不是苦难页
    const abRed = [0, 0, 0], abN = [0, 0, 0];
    for (let y = 42; y <= 57; y += 2) {
      for (let x = 68; x <= 172; x += 4) {
        const k = (y * W192 + x) * 4, r = rgba[k], g = rgba[k + 1], b = rgba[k + 2], s = x < 97 ? 0 : x < 136 ? 1 : 2;
        abN[s]++;
        if (r >= 45 && (r - g) >= 20 && (r - b) >= 20 && g <= 60) abRed[s]++;
      }
    }
    const redSeg = abRed.map((n, i) => n / abN[i] > 0.22), someRed = redSeg.some(Boolean);
    if (redSeg.every(Boolean)) return { isTrial: false, layout: 4, fyTop: 0.608, slots: [] };

    const colCr = new Float32Array(W192);
    const colOr = new Float32Array(W192);
    const rowCr = new Float32Array(24);
    for (let y = 62; y <= 82; y++) {
      for (let x = 8; x < W192 - 4; x++) {
        const k = (y * W192 + x) * 4, r = rgba[k], g = rgba[k + 1], b = rgba[k + 2];
        if (r >= 32 && r <= 165 && (r - g) >= 15 && (r - b) >= 14 && g <= 56 && b <= 56) {
          colCr[x]++;
          if (x >= 68) rowCr[y - 62]++;
        }
        if (y >= 65 && y <= 76 && r >= 110 && g >= 38 && (r - b) >= 42 && (r - g) >= 14) {
          colOr[x]++;
        }
      }
    }
    const sumRange = (arr, a, b) => {
      let s = 0;
      const a0 = Math.max(0, Math.round(a)), b0 = Math.min(W192 - 1, Math.round(b));
      for (let x = a0; x <= b0; x++) s += arr[x];
      return s;
    };
    const maxRange = (arr, a, b) => {
      let m = 0;
      const a0 = Math.max(0, Math.round(a)), b0 = Math.min(W192 - 1, Math.round(b));
      for (let x = a0; x <= b0; x++) if (arr[x] > m) m = arr[x];
      return m;
    };

    let best = null;
    for (const [cnt, minX0, maxX0] of [[4, 13, 23], [3, 33, 44]]) {
      for (let P = 39; P <= 43; P += 0.5) {
        for (let x0 = minX0; x0 <= maxX0; x0++) {
          let fullHits = 0, partialHits = 0, score = 0, lit = 0;
          for (let s = 0; s < cnt; s++) {
            const sx = Math.round(x0 + s * P);
            if (sx + 38 >= W192) continue;
            const badgeCr = sumRange(colCr, sx, sx + 9);
            const badgeOr = sumRange(colOr, sx + 1, sx + 11);
            const bodyCr = sumRange(colCr, sx + 10, sx + 34);
            const rightWall = maxRange(colCr, sx + 35, sx + 40);
            if (badgeCr >= 40 && badgeOr >= 2 && bodyCr >= 22 && rightWall >= 9) {
              fullHits++;
              if (bodyCr >= 280) lit++;
              score += badgeCr + badgeOr * 4 + rightWall * 2;
            } else if (bodyCr >= 26 && rightWall >= 10) {
              partialHits++;
              score += bodyCr + rightWall * 2;
            }
          }
          // 有一段发红：只有四张都对得上、并且真有一两张整张变橙红，才算是选中了卡
          const ok = someRed ? (fullHits === cnt && lit >= 1 && lit <= (cnt === 4 ? 2 : 1)) : (fullHits >= 3) || (cnt === 4 && fullHits >= 2 && partialHits >= 1);
          if (ok && (!best || fullHits > best.fullHits || (fullHits === best.fullHits && score > best.score))) {
            best = { cnt, x0, P, fullHits, partialHits, score };
          }
        }
      }
    }
    if (!best) return { isTrial: false, layout: 4, fyTop: 0.608, slots: [] };

    let yTop = 66;
    for (let y = 63; y <= 72; y++) {
      if (rowCr[y - 62] >= 10) { yTop = y; break; }
    }
    const cardW = best.P * 0.915;
    const slots = [];
    for (let s = 0; s < best.cnt; s++) {
      const sx = best.x0 + s * best.P;
      slots.push({ fx0: sx / W192, fx1: (sx + cardW) / W192, fcx: (sx + cardW * 0.5) / W192 });
    }
    return { isTrial: true, layout: best.cnt, fyTop: yTop / H108, slots };
  }

  const detectTrial192Rgba = locateTrialCards192;

  function detectTrialScreen(v, vp, probe) {
    if (probe.isEvent || probe.isShop || probe.trialTopDark < 0.68) return { isTrial: false, layout: 4, fyTop: 0.608, slots: [] };
    const c = S.trProbe192 || (S.trProbe192 = document.createElement('canvas'));
    if (c.width !== 192) { c.width = 192; c.height = 108; }
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(v, vp.ox, vp.oy, vp.vw, vp.vh, 0, 0, 192, 108);
    return locateTrialCards192(relight(ctx.getImageData(0, 0, 192, 108).data));
  }

  function fpDiff(a, b) {
    if (!a || !b || a.length !== b.length) return 999;
    let s = 0;
    for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
    return s / a.length;
  }

  // 自动识别窗口模式顶部标题栏（兼容 16:10 / 窗口 / 最大化窗口带白/灰 Windows 标题栏）
  function isWindowTitlebarTop(topStripRgba, botStripRgba) {
    const avgLum = rgba => {
      let s = 0, n = rgba.length / 4;
      for (let i = 0; i < rgba.length; i += 4) s += (299 * rgba[i] + 587 * rgba[i + 1] + 114 * rgba[i + 2]) / 1000;
      return n ? s / n : 0;
    };
    const topL = avgLum(topStripRgba), botL = avgLum(botStripRgba);
    return topL >= 14 && (topL > botL + 6 || botL < 8);
  }

  // R254/R257：测量顶部纯色 Windows 标题栏像素高度（22~56px，同时兼容浅色与深色 Windows 标题栏），解决最大化窗口（如 1920x1032）偏移
  function detectUniformTitlebarH(stripRgba, w, h) {
    const rowStats = y => {
      let sum = 0, minL = 255, maxL = 0, maxCh = 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r = stripRgba[i], g = stripRgba[i + 1], b = stripRgba[i + 2];
        const l = (299 * r + 587 * g + 114 * b) / 1000;
        sum += l; if (l < minL) minL = l; if (l > maxL) maxL = l;
        const ch = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
        if (ch > maxCh) maxCh = ch;
      }
      return { avg: sum / w, spread: maxL - minL, maxCh };
    };
    const top = rowStats(4);
    const isLightBar = top.avg >= 120 && top.spread <= 28 && top.maxCh <= 30;
    let isDarkBar = false;
    if (!isLightBar && top.avg >= 22 && top.avg < 120 && top.spread <= 14 && top.maxCh <= 14) {
      // 深色模式 Windows 标题栏：顶部 y=4..22 每行都必须是极其平坦的纯灰，避免误认暗色游戏画面
      isDarkBar = true;
      for (let y = 6; y <= 20; y += 4) {
        const s = rowStats(y);
        if (s.spread > 14 || s.maxCh > 14 || Math.abs(s.avg - top.avg) > 8) { isDarkBar = false; break; }
      }
    }
    if (!isLightBar && !isDarkBar) return 0;
    let endY = 0;
    for (let y = 20; y < Math.min(h - 4, 56); y++) {
      const s = rowStats(y);
      if (isLightBar ? (Math.abs(s.avg - top.avg) > 45 || s.avg < 85) : (Math.abs(s.avg - top.avg) > 12 || s.spread > 18)) {
        endY = y; break;
      }
    }
    if (endY < 22 || endY > 52) return 0;
    const below = rowStats(endY + 3);
    if (isLightBar) return below.avg < top.avg - 65 ? endY : 0;
    return (Math.abs(below.avg - top.avg) >= 14 || below.spread >= 18) ? endY : 0;
  }

  function distSlice(a, b, l, r) {
    let s = 0;
    for (let y = 0; y < TH; y++) {
      const row = y * TW;
      for (let x = l; x < r; x++) s += Math.abs(a[row + x] - b[row + x]);
    }
    return s / TH / (r - l);
  }

  function corrSlice(a, b, l, r, shift) {
    let aa = 0, bb = 0, ab = 0, sa = 0, sb = 0, count = 0;
    for (let y = 1; y < TH - 1; y++) {
      const row = y * TW;
      for (let x = l; x < r; x++) {
        const i = row + x;
        const u = a[i + shift], w = b[i];
        aa += u * u; bb += w * w; ab += u * w; sa += u; sb += w; count++;
      }
    }
    const denom = Math.sqrt(Math.max(1, (aa - sa * sa / count) * (bb - sb * sb / count)));
    return 1 - (ab - sa * sb / count) / denom;
  }

  // RGBA canvas pixels -> 标题识别（与 Floor15.cs v2 数学完全一致）
  function identifyTitleRgba(rgba) {
    const res = { floor: 0, best: 999, margin: 0, energy: 0 };
    let energy = 0, bright = 0;
    for (let y = 1; y < TH - 1; y++) {
      for (let x = 5; x < TW - 7; x++) {
        const k = (y * TW + x) * 4;
        const R = rgba[k], G = rgba[k + 1], Bv = rgba[k + 2];
        const yw = Math.max(0, Math.min(G, R) - Bv);
        if ((x & 1) === 1 && (y & 1) === 1) energy += yw;
        if (G > 110 && G - Bv > 42) bright++;
      }
    }
    res.energy = energy;
    if (energy < 3000 || bright < 40 || !ensureSigs()) return res;

    const v = new Uint8Array(TW * TH);
    for (let i = 0, k = 0; k < v.length; i += 4, k++) {
      v[k] = Math.max(0, Math.min(rgba[i + 1], rgba[i]) - rgba[i + 2]);
    }

    let best = 60, second = 100, result = 0;
    for (let n = 1; n <= 15; n++) {
      let score = 999;
      for (let j = n - 1; j < 45; j += 15) {
        const a = patterns[j];
        if (corrSlice(v, a, 3, 91, 0) > 0.55) continue;
        for (let shift = -2; shift <= 2; shift++) {
          const shape = corrSlice(v, a, 3, 91, shift);
          if (shape > 0.34) continue;
          const digit = corrSlice(v, a, n < 10 ? 26 : 23, n < 10 ? 34 : 36, shift);
          const s = 42 * shape + 38 * digit;
          if (s < score) score = s;
        }
      }
      if (n >= 13 && refs) {
        const refv = refs[n - 13];
        const dScore = distSlice(v, refv, 0, TW) * 0.55 + distSlice(v, refv, 21, 35) * 0.45;
        if (dScore < score) score = dScore;
        for (let shift = -2; shift <= 2; shift++) {
          const cScore = 42 * corrSlice(v, refv, 3, 91, shift) + 38 * corrSlice(v, refv, 23, 36, shift);
          if (cScore < score) score = cScore;
        }
      }
      if (score < best) { second = best; best = score; result = n; }
      else if (score < second) second = score;
    }
    res.best = best;
    res.margin = second - best;
    if (best < 22 && second - best > 0.45) res.floor = result;
    return res;
  }

  // 跨队、跨头像、跨亮度的底部 12 罪人六边形橙红外框地图识别（RGBA）
  const WALL_DX = [0, 1, 2, 23, 24, 25];
  function isMapRgba(rgba) {
    let bestSlots = 0, bestAbove = 100;
    for (let dy = -2; dy <= 2; dy++) {
      let slots = 0;
      for (let s = 0; s < 12; s++) {
        const sx = Math.round(71 + s * 28.7) - MX;
        let wHit = 0;
        for (let wi = 0; wi < WALL_DX.length; wi++) {
          const x = sx + WALL_DX[wi];
          if (x < 0 || x >= MW) continue;
          for (let y = 11 + dy; y <= 28 + dy; y++) {
            if (y < 0 || y >= MH) continue;
            const k = (y * MW + x) * 4;
            const R = rgba[k], G = rgba[k + 1], Bv = rgba[k + 2];
            if (R > 55 && (R - G) >= 14 && (R - Bv) >= 22 && R * 100 >= G * 118) wHit++;
          }
        }
        if (wHit >= 10) slots++;
      }
      let warmAbove = 0, abCnt = 0;
      for (let x = 12; x < MW - 20; x += 4) {
        for (let y = 1; y <= 4; y++) {
          const k = (y * MW + x) * 4;
          const R = rgba[k], G = rgba[k + 1], Bv = rgba[k + 2];
          abCnt++;
          if (R > 85 && (R - G) >= 20 && (R - Bv) >= 30) warmAbove++;
        }
      }
      const pct = abCnt > 0 ? Math.round(warmAbove * 100 / abCnt) : 100;
      if (slots > bestSlots) { bestSlots = slots; bestAbove = pct; }
    }
    return bestSlots >= 9 && bestAbove < 35;
  }

  // ===== 2. 偏好与状态 =====
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isEn = () => typeof document !== 'undefined' && document.documentElement?.lang === 'en';
  const T = (zh, en) => isEn() ? en : zh;
  const B = () => (typeof window !== 'undefined' ? window.MD_FLOOR_BRIDGE : null);
  const hasDesktopCapture = () => typeof window !== 'undefined' && !!(window.MD_WINDOW?.heldJob && navigator?.mediaDevices?.getDisplayMedia);

  function loadPrefs() {
    const def = { autoFloor: true, preSwitch: true, autoScanPack: true, autoDetectEvent: true, autoScanShop: true, shopRefresh: true, v311: true, autoGrow: true, autoDetectTrial: true, autoReturnPack: true, respectManual: true, autoRecover: true };
    try {
      const saved = JSON.parse(localStorage.getItem(PREF_KEY) || 'null');
      if (saved && typeof saved === 'object' && !saved.v311) { delete saved.shopRefresh; } // R311：以前默认关着的，这次改成默认开
      return saved && typeof saved === 'object' ? { ...def, ...saved } : def;
    } catch { return def; }
  }
  function savePrefs(p) { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch {} }

  const P = loadPrefs();
  const S = {
    on: false,
    pausedByHeld: false,
    waitingGame: false,
    stream: null,
    video: null,
    titleCanvas: null,
    mapCanvas: null,
    probeCanvas: null,
    edgeCanvas: null,
    tbCanvas: null,
    flankCanvas: null,
    ocrCanvas: null,
    evCanvas: null,
    vpCacheKey: '',
    vpBottomAlign: false,
    vpTitlebarH: 0,
    vpCheckTick: 0,
    blackStreak: 0,
    timer: 0,
    reconnectTimer: 0,
    packScanTimer: 0,
    shopScanTimer: 0,
    lastAutoScanFloor: 0,
    lastPackScanAt: 0,
    lastScannedPackFp: null,
    prevPackFp: null,
    ocrPackConfirmed: false,
    lastTitleOcrAt: 0,
    lastEvOcrAt: 0,
    lastShopScanAt: 0,
    titleAttempt: null,
    lastEvFp: null,
    evRetryCount: 0,
    evLastFailFp: null,
    lastTrFp: null,
    trRetryCount: 0,
    trLastFailFp: null,
    lastTrOcrAt: 0,
    lastTrialKey: '',
    lastShopFp: null,
    prevShopIcons: null,
    inShopNow: false,
    autoPanel: '',
    leaveStreak: 0,
    missStreak: 0,        // 连续几次没看到事件 / 商店 / 苦难（闪一下不算离开）
    closed: null,         // 玩家自己关掉的那个面板：同一画面不再弹
    trSeenFp: null,       // 上一次疑似苦难的画面
    keepIcons: null,      // 最近一次认过的货架
    keepPackFp: null,     // 最近一次认过的选包画面
    ocrBusy: false,
    busyStage: '',
    lastFailText: '',
    lastFailAt: 0,
    risky: '', riskKey: '', riskSince: 0,
    diag: { cw: 0, ch: 0, vw: 0, vh: 0, tb: 0, warn: '', okText: '' },
    lastEventKey: '',
    // 状态机字段
    current: 0,
    pending: 0,
    lastNum: 0,
    streak: 0,
    highStreak: 0,
    maps: 0,
    at: 0,
    manualAt: 0,
    t0: 0,
    msg: '',
    msgWarn: false,
    logs: [],
  };

  let rootEl = null;

  function nowClock() {
    const d = new Date(), z = n => String(n).padStart(2, '0');
    return `${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`;
  }

  function pushLog(text, kind) {
    S.logs.unshift({ time: nowClock(), text, kind: kind || '' });
    if (S.logs.length > 8) S.logs.length = 8;
  }

  function setMsg(text, warn) {
    S.msg = text;
    S.msgWarn = !!warn;
  }

  // R264：玩家正在看 / 点 / 打字时，不弹新面板，也不收起正在看的面板
  const user = { inside: false, move: 0, act: 0 };
  if (typeof document !== 'undefined') {
    const on = (t, f) => document.addEventListener(t, f, { capture: true, passive: true });
    on('pointermove', e => { if (e.isTrusted === false) return; user.inside = true; user.move = Date.now(); });
    document.documentElement?.addEventListener?.('pointerleave', () => { user.inside = false; });
    for (const t of ['pointerdown', 'wheel', 'keydown', 'input']) on(t, () => { user.act = Date.now(); });
  }
  const typing = () => {
    const a = typeof document !== 'undefined' ? document.activeElement : null;
    return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|button|range)$/.test(a.type || '') && Date.now() - user.act < 12000;
  };
  // 刚点过、滚过或正在打字：先别弹
  const userBusy = () => typing() || Date.now() - user.act < 2500;
  // 鼠标还在窗口里动、刚点过或正在打字：先别收
  const userReading = () => typing() || Date.now() - user.act < 5000 || (user.inside && Date.now() - user.move < 4000);
  // 玩家自己关掉了 kind 面板，3 分钟内同一画面不再弹
  // R309：收起时只等玩家真的在点、在打字或鼠标刚在窗口里动过
  const userHolding = () => typing() || Date.now() - user.act < 2000 || (user.inside && Date.now() - user.move < 1200);
  const closedByUser = kind => !!S.closed && S.closed.kind === kind && Date.now() - S.closed.at < 180000;

  // 玩家手动切层时调用：同步跟层起点，绝不强行覆盖回旧层

  // 使已经发出的异步识别结果失效，防止跨窗口、跨场景或覆盖手动选择。
  let generation=0, titleCache=null, blockedFloor=0, titleEpoch=0;
  function invalidateScan() {
    generation++; titleEpoch++; titleCache=null;
    S.titleAttempt=null; S.lastTitleOcrAt=0; S.lastEvFp=null; S.evRetryCount=0; S.evLastFailFp=null;
    S.lastNum=S.streak=S.highStreak=S.pending=S.maps=0;
    clearTimeout(S.packScanTimer); clearTimeout(S.shopScanTimer);
    S.inShopNow=false; S.lastShopFp=null; S.lastIcons=null; S.prevShopIcons=null; S.lastShopScanAt=0; S.lastEvOcrAt=0;
    S.lastScannedPackFp=null; S.prevPackFp=null; S.ocrPackConfirmed=false; S.autoPanel=''; S.leaveStreak=0; S.missStreak=0;
    S.mapNear=S.mapRead=0; S.mapDone=S.shopHold=false;
    S.vpCacheKey=''; S.vpCheckTick=0; S.blackStreak=0;
  }
  function onManualFloor(floor) {
    const f = Number(floor) || 0;
    S.manualAt = Date.now();
    if (P.respectManual && f >= 1 && f <= 15) {
      if (S.on) {
        blockedFloor=S.pending || S.lastNum || blockedFloor;
        if (S.pending > 1) S.mapFloor = S.pending - 1; // R317：还在选包页，游戏最后那张地图是上一层
        invalidateScan();
        S.current = f;
        S.pending = 0;
        S.maps = 0;
        pushLog(T(`你手动切到第 ${f} 层 → 已同步为当前起点`, `Manual switch to F${f} → synced tracker`), '');
        updateLiveBar();
        refreshPanel();
      }
    }
  }

  // 状态机核心步进
  function stepFrame(tSec, titleRes, mapOk) {
    const num = titleRes.floor;
    if (P.respectManual && num && num===blockedFloor) return;
    if (num && num!==blockedFloor) blockedFloor=0;
    const fromOcr = !!titleRes.fromOcr;
    const highConf = fromOcr || (num > 0 && titleRes.best < 18.5 && titleRes.margin > 0.85);

    // R317：刚手动换完层的 8 秒里先不动；以前会把这一层一直挡掉，真进去了也不跟
    if (P.respectManual && num && Date.now()-S.manualAt<8000 && num!==S.current) return;
    if (S.pending > 0 && num === S.pending) S.at = tSec;
    if (S.pending > 0 && tSec - S.at > 300) { S.pending = 0; S.maps = 0; }

    if (num > 0) {
      if (num === S.lastNum) { S.streak++; S.highStreak = highConf ? S.highStreak + 1 : 0; }
      else { S.lastNum = num; S.streak = fromOcr ? 2 : 1; S.highStreak = fromOcr ? 3 : (highConf ? 1 : 0); }

      if (num !== S.current) {
        const isFirst = S.current === 0;
        const isNext = S.current > 0 && num === S.current + 1;
        const isCatchUp = P.autoRecover && S.current > 0 && num > S.current + 1;
        const isNewRun = P.autoRecover && S.current >= 2 && num === 1;

        let accepted = false, tag = '';
        if ((isFirst || isNext) && S.streak >= 2) { accepted = true; }
        else if (isCatchUp && S.highStreak >= 3) { accepted = true; tag = T('（漏层补齐）', ' (catch-up)'); }
        else if (isNewRun && S.highStreak >= 3) { accepted = true; tag = T('（新开一局）', ' (new run)'); }

        if (accepted && S.pending !== num) {
          S.pending = num; S.at = tSec; S.pendAt = Date.now(); S.mapPack = 0; S.mapTry = 0; S.mapDone = false; S.mapRead = 0;
          S.lastScannedPackFp = null; S.prevPackFp = null;
          const justManual = P.respectManual && (Date.now() - S.manualAt < 8000);
          if (P.autoFloor && P.preSwitch && !justManual) {
            B()?.applyFloor?.(num, userBusy() ? 'keep' : 'packs');
            pushLog(T(`检测到第 ${num} 层选包${tag} → 已提前切到推荐卡包`, `Detected F${num} Pack Select${tag} → previewing packs`), 'cand');
            setMsg(T(`检测到第 ${num} 层选包，已切到本层推荐卡包。`, `F${num} Pack Select detected — previewing floor packs.`), false);
          } else if (P.autoFloor) {
            pushLog(T(`检测到第 ${num} 层选包${tag}（待进地图确认）`, `Detected F${num} Pack Select${tag} (waiting for Map)`), 'cand');
          }
          // R249/R252/R254/R255：仅在开启「自动认卡包」时触发 5 张卡包识屏
          if (P.autoScanPack && !justManual && B()?.canAutoScanPack?.()) {
            S.lastAutoScanFloor = num;
            S.lastPackScanAt = Date.now();
            clearTimeout(S.packScanTimer);
            S.busyStage = 'pack';
            updateLiveBar();
            // R301：卡包还在飞进来就先等，停稳了再认（最多等 2.4 秒），免得先弹一次错的
            let still = null; const packT0 = Date.now();
            const packGo = () => {
              const v = S.video;
              if (S.on && !S.pausedByHeld && v?.videoWidth >= 480 && Date.now() - packT0 < 2400) {
                const sig = packSig(v, detectVideoViewport(v)), ok = still && packStill(sig, still);
                still = sig;
                if (!ok) { S.packScanTimer = setTimeout(packGo, 260); return; }
              }
              S.busyStage = '';
              if (!S.on || !P.autoScanPack || (S.pending !== num && S.current !== num) || S.pausedByHeld) { updateLiveBar(); return; }
              // 正在操作：这次先不弹，等停手后由 checkPackRefresh 补上
              if (userBusy()) { S.lastPackScanAt = 0; updateLiveBar(); return; }
              if (B()?.triggerPackScan?.({ auto: true, idle: !userReading(), floor: num })) {
                S.closed = null; S.autoPanel = 'screenScan'; S.leaveStreak = 0; S.lastFailText = '';
                pushLog(T(`已自动识别第 ${num} 层 5 张卡包`, `Auto-scanned F${num} theme packs`), 'ok');
                refreshPanel();
              }
              updateLiveBar();
            };
            S.packScanTimer = setTimeout(packGo, 260);
          }
          updateLiveBar();
          refreshPanel();
        }
      }
      S.maps = 0;
      return;
    }

    S.lastNum = 0; S.streak = 0; S.highStreak = 0;
    const late = S.pending > 0 && tSec - S.at > 25; // R309：选包页早就不见了＝已经进去了，不让黄灯一直亮
    if (late || (S.pending > 0 && titleRes.energy < 5000 && mapOk)) {
      S.maps++;
      if (S.maps >= 2 || late) {
        const confirmed = S.pending;
        S.current = confirmed;
        S.pending = 0;
        S.maps = 0;
        const justManual = P.respectManual && (Date.now() - S.manualAt < 8000);
        if (P.autoFloor && !justManual) {
          B()?.applyFloor?.(confirmed, 'keep');
          pushLog(T(`✓ 已确认进入第 ${confirmed} 层地图`, `✓ Confirmed Floor ${confirmed} Map`), 'ok');
          setMsg(T(`✓ 已正式确认第 ${confirmed} 层。`, `✓ Confirmed Floor ${confirmed}.`), false);
          B()?.toast?.(T(`✓ 自动跟层：已进入第 ${confirmed} 层`, `✓ Auto-Follow: Floor ${confirmed}`));
        }
        updateLiveBar();
        refreshPanel();
      }
    } else {
      S.maps = 0;
    }
  }

  // ===== 3. 桌面端局部 ROI 极轻抓帧循环 =====
  function ensureCanvases() {
    if (!S.titleCanvas) {
      S.titleCanvas = document.createElement('canvas');
      S.titleCanvas.width = TW; S.titleCanvas.height = TH;
    }
    if (!S.mapCanvas) {
      S.mapCanvas = document.createElement('canvas');
      S.mapCanvas.width = MW; S.mapCanvas.height = MH;
    }
    if (!S.probeCanvas) {
      S.probeCanvas = document.createElement('canvas');
      S.probeCanvas.width = PW; S.probeCanvas.height = PH;
    }
    if (!S.edgeCanvas) {
      S.edgeCanvas = document.createElement('canvas');
      S.edgeCanvas.width = 16; S.edgeCanvas.height = 2;
    }
  }

  // R301：玩家把游戏调暗、调亮，或系统开了 HDR，画面会整体偏暗 / 发灰，按固定亮度判断页面就全认不出。
  // 所有真实画面最暗处都接近 0、最亮处都在 200 以上，用这个推算差了多少再还原。画面正常时 S.lut 为空，什么都不改
  function measureLight(v, vp) {
    if ((S.lightTick = (S.lightTick || 0) + 1) > 6 && S.lightTick % 3) return;
    const c = S.lightCanvas || (S.lightCanvas = document.createElement('canvas'));
    if (c.width !== 160) { c.width = 160; c.height = 90; }
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(v, vp.ox, vp.oy, vp.vw, vp.vh, 0, 0, 160, 90);
    const d = ctx.getImageData(0, 0, 160, 90).data, lo = new Uint32Array(256), hi = new Uint32Array(256);
    for (let i = 0; i < d.length; i += 4) { lo[(299 * d[i] + 587 * d[i + 1] + 114 * d[i + 2]) / 1000 | 0]++; hi[Math.max(d[i], d[i + 1], d[i + 2])]++; }
    let a = 0, n = 0; while (a < 255 && (n += lo[a]) < 288) a++;
    let b = 255; n = 0; while (b > 0 && (n += hi[b]) < 24) b--;
    if (b < 90) return; // 过场黑屏，不算
    const L = S.light || (S.light = []);
    L.push([a, b]); if (L.length > 5) L.shift();
    if (L.length < 3) return;
    const black = Math.min(...L.map(q => q[0])), white = Math.max(...L.map(q => q[1]));
    const lift = black > 7 ? black : 0, gain = white - lift < 222 ? Math.min(2.2, 245 / Math.max(1, white - lift)) : 1;
    const old = S.lutKey || [0, 1];
    if (Math.abs(lift - old[0]) < 4 && Math.abs(gain - old[1]) < 0.09) return;
    S.lutKey = [lift, gain];
    S.lut = lift || gain !== 1 ? Uint8ClampedArray.from({ length: 256 }, (_, i) => (i - lift) * gain) : null;
  }
  const relight = d => { const m = S.lut; if (m) for (let i = 0; i < d.length; i += 4) { d[i] = m[d[i]]; d[i + 1] = m[d[i + 1]]; d[i + 2] = m[d[i + 2]]; } return d; };
  const relightCanvas = (ctx, w, h) => { if (!S.lut) return; const im = ctx.getImageData(0, 0, w, h); relight(im.data); ctx.putImageData(im, 0, 0); };

  function detectVideoViewport(v) {
    const cw = v.videoWidth, ch = v.videoHeight;
    if (cw < 480 || ch < 270) return null;
    const key = cw + 'x' + ch;
    // R257：彻底消除「第一帧黑屏加载锁死标题栏高度缓存」的暗病——尺寸变化时立即重测，平时每 3 帧极轻复测（<0.03ms）
    const sizeChanged = key !== S.vpCacheKey;
    const needProbe = sizeChanged || (S.vpCheckTick++ % 3 === 0);
    if (needProbe) {
      S.vpCacheKey = key;
      ensureCanvases();
      if (!S.tbCanvas) { S.tbCanvas = document.createElement('canvas'); S.tbCanvas.width = 16; S.tbCanvas.height = 64; }
      const tbCtx = S.tbCanvas.getContext('2d', { willReadFrequently: true });
      tbCtx.drawImage(v, cw * 0.25, 0, cw * 0.5, Math.min(64, ch), 0, 0, 16, 64);
      const tbData = relight(tbCtx.getImageData(0, 0, 16, 64).data);
      const measuredTb = detectUniformTitlebarH(tbData, 16, 64);
      if (sizeChanged || measuredTb > 0) {
        S.vpTitlebarH = measuredTb;
      } else if (S.vpTitlebarH > 0) {
        // 同尺寸下仅当顶部标题栏区域确实不再是纯色条（如窗口切无边框）才清零，防止战斗白光闪屏误清
        let sum = 0;
        for (let x = 0; x < 16; x++) { const i = (4 * 16 + x) * 4; sum += (299 * tbData[i] + 587 * tbData[i + 1] + 114 * tbData[i + 2]) / 1000; }
        const topAvg = sum / 16;
        if (topAvg < 18) S.vpTitlebarH = 0;
      }
      S.vpBottomAlign = false;
      if (!S.vpTitlebarH) {
        const diff = ch - Math.round(cw * 9 / 16);
        if (diff >= 18 && diff <= 76) {
          const eCtx = S.edgeCanvas.getContext('2d', { willReadFrequently: true });
          eCtx.drawImage(v, cw * 0.2, 2, cw * 0.6, 6, 0, 0, 16, 1);
          const topRgba = relight(eCtx.getImageData(0, 0, 16, 1).data);
          eCtx.drawImage(v, cw * 0.2, ch - 8, cw * 0.6, 6, 0, 1, 16, 1);
          const botRgba = relight(eCtx.getImageData(0, 1, 16, 1).data);
          S.vpBottomAlign = isWindowTitlebarTop(topRgba, botRgba);
        }
      }
    }
    const vp = computeViewport(cw, ch, S.vpBottomAlign, S.vpTitlebarH);
    // R260：实时记录游戏窗口捕获尺寸与环境诊断（分辨率过低 / 非 16:9 / 带标题栏），便于定位漏识原因
    if (vp) {
      const ih = Math.max(1, ch - S.vpTitlebarH);
      const ratio = cw / ih;
      let warn = '', risky = '';
      if (vp.vw < 1100 || vp.vh < 620) {
        warn = T(`游戏窗口偏小（${cw}×${ch}），文字易模糊漏识，建议 ≥ 1280×720 无边框`, `Small window (${cw}×${ch}) may hurt OCR; recommend ≥ 1280×720 Borderless`);
      } else if (Math.abs(ratio - 16 / 9) > 0.14) {
        warn = T(`当前画面非标准 16:9（${cw}×${ch}），已自动裁切；若漏识请改 16:9 无边框`, `Non-16:9 (${cw}×${ch}) auto-cropped; switch to 16:9 Borderless if missed`);
      } else if (S.vpTitlebarH > 0) {
        warn = T(`检测到窗口标题栏（${cw}×${ch}，已补偿 ${S.vpTitlebarH}px），建议用「无边框窗口」更稳`, `Window titlebar detected (${cw}×${ch}, +${S.vpTitlebarH}px); Borderless is most reliable`);
      }
      // R266：画面太小或不是 16:9 时，弹一次提示，之后一直留在状态条上，玩家才知道为什么漏认
      if (vp.vw < 1100 || vp.vh < 620) risky = T(`画面偏小 ${cw}×${ch}，可能漏认`, `Small window ${cw}×${ch}, may miss`);
      else if (Math.abs(ratio - 16 / 9) > 0.14) risky = T(`画面不是 16:9（${cw}×${ch}），可能漏认`, `Not 16:9 (${cw}×${ch}), may miss`);
      S.risky = risky;
      if (!risky) S.riskSince = 0;
      else if (S.riskKey !== key) {
        if (!S.riskSince) S.riskSince = Date.now();
        else if (Date.now() - S.riskSince > 2500) { S.riskKey = key; B()?.toast?.(risky + T('。建议把游戏设成 16:9、1280×720 以上、无边框窗口。', '. Use a 16:9 borderless window, 1280×720 or larger.')); }
      }
      const changed = S.diag.cw !== cw || S.diag.ch !== ch || S.diag.tb !== S.vpTitlebarH || S.diag.warn !== warn;
      S.diag = { cw, ch, vw: vp.vw, vh: vp.vh, tb: S.vpTitlebarH, warn, okText: T(`${cw}×${ch}（16:9 正常）`, `${cw}×${ch} (16:9 OK)`) };
      if (changed) { updateLiveBar(); refreshPanel(); }
    }
    return vp;
  }

  function recordFailNotice(stageLabel, detail) {
    const resHint = S.diag.warn
      ? S.diag.warn
      : (S.diag.cw ? T(`当前捕获 ${S.diag.cw}×${S.diag.ch}，请确认未遮挡、分辨率 ≥ 1280×720 且为无边框窗口`, `Captured ${S.diag.cw}×${S.diag.ch} — check unobstructed view, ≥1280×720 & Borderless`) : T('请确认游戏为 16:9 无边框窗口且未被遮挡', 'Use 16:9 Borderless window and keep unobstructed'));
    const msg = detail ? `${stageLabel}：${detail}（${resHint}）` : `${stageLabel}（${resHint}）`;
    S.lastFailText = msg;
    S.lastFailAt = Date.now();
    clearTimeout(S.failT); S.failT = setTimeout(updateLiveBar, 12200); // 到时间把黄灯和提示收掉
    pushLog(msg, 'cand');
    setMsg(msg, true);
    updateLiveBar();
    refreshPanel();
  }

  // R254：检查「选择X层主题卡包」标题左右两侧是否为纯暗背景，彻底屏蔽时间杀人魔等亮金色 Boss 战场误触发认卡包
  function packFlanksDark(v, vp) {
    const c = S.flankCanvas || (S.flankCanvas = document.createElement('canvas'));
    if (c.width !== 32) { c.width = 32; c.height = 8; }
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(v, vp.ox + vp.vw * 0.20, vp.oy + vp.vh * 0.135, vp.vw * 0.12, vp.vh * 0.06, 0, 0, 16, 8);
    ctx.drawImage(v, vp.ox + vp.vw * 0.68, vp.oy + vp.vh * 0.135, vp.vw * 0.12, vp.vh * 0.06, 16, 0, 16, 8);
    const px = relight(ctx.getImageData(0, 0, 32, 8).data);
    let dark = 0, n = px.length / 4;
    for (let i = 0; i < px.length; i += 4) {
      if ((299 * px[i] + 587 * px[i + 1] + 114 * px[i + 2]) / 1000 < 38) dark++;
    }
    return n ? dark / n : 0;
  }

  function scheduleNextTick() {
    clearTimeout(S.timer);
    if (!S.on || S.pausedByHeld) return;
    const ms = S.shelfMove && !S.ocrBusy ? 200 : S.shelfFps && S.inShopNow ? 300 : S.trSeenFp && !S.lastTrFp && !S.ocrBusy ? 250 : (S.pending > 0 || S.lastNum > 0 || S.trSeenFp || S.autoPanel || S.mapNear) ? 500 : 1000;
    S.timer = setTimeout(sampleOnce, ms);
  }

  // 解析英文端或自定义字体中文端选包标题（SELECT FLOOR X THEME PACK / 选择X层主题卡包）
  function parseBilingualFloorFromLines(lines) {
    for (const l of (lines || [])) {
      const t = String(l?.text || l || '');
      const ns = t.replace(/\s+/g, '');
      const m = t.match(/SELECT\s*FL[O0]{2}R\s*(1[0-5]|[1-9])\b/i)
        || t.match(/FL[O0]{2}R\s*(1[0-5]|[1-9])\s*(?:THEME|PACK)?/i)
        || t.match(/SELECT\s*(1[0-5]|[1-9])\s*THEME/i)
        // R301：读字常把 L 认成 I、单词拆开（SEIECT FIOO R 7 THEME PACK）：去掉空格再对一次
        || ns.match(/F[LI1|][O0]{2}R(1[0-5]|[1-9])(?!\d)/i)
        || ns.match(/(?:^|\D)(1[0-5]|[1-9])THEME/i)
        || ns.match(/第(1[0-5]|[1-9])层/)
        || ns.match(/选择(1[0-5]|[1-9])层/)
        || ns.match(/(1[0-5]|[1-9])层(?:主|主题|卡包)/);
      if (m) return Number(m[1]);
      if (/SELECT\s*FL[O0]{2}R\s*[IL|!]\b/i.test(t) || /FL[O0]{2}R\s*[IL|!]\s*THEME/i.test(t) || /选择[IL|!]层/.test(ns)) return 1;
    }
    return 0;
  }

  async function tryTitleOcr(v, vp, energy, titleRgba) {
    if (S.ocrBusy || !window.MD_WINDOW?.ocrRoi) return;
    const now = Date.now();
    // 不复用一次 OCR 当作两次识别。相同标题连续核实后休眠，离开选包页立即失效。
    const epoch=titleEpoch, token=generation;
    const snapshot=titleRgba.slice();
    if(now-S.lastTitleOcrAt<450)return;
    S.lastTitleOcrAt = now; S.ocrBusy = true;
    try {
      // R301：上次没读出来就换个画法再读，免得同样的画面一直同样读不出
      const alt = (S.titleMiss || 0) % 3, big = alt === 1 ? 2 : 1;
      const rw = Math.max(240, Math.min(480, Math.round(vp.vw * 0.32))) * big;
      const rh = Math.max(32, Math.min(84, Math.round(vp.vh * 0.085))) * big;
      if (!S.ocrCanvas) S.ocrCanvas = document.createElement('canvas');
      if (S.ocrCanvas.width !== rw || S.ocrCanvas.height !== rh) { S.ocrCanvas.width = rw; S.ocrCanvas.height = rh; }
      const ctx = S.ocrCanvas.getContext('2d');
      ctx.drawImage(v, vp.ox + vp.vw * 0.34, vp.oy + vp.vh * 0.12, vp.vw * 0.32, vp.vh * 0.085, 0, 0, rw, rh);
      relightCanvas(ctx, rw, rh);
      const b64 = S.ocrCanvas.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
      const res = await window.MD_WINDOW.ocrRoi(b64, { invert: alt === 2 ? 'none' : 'orange', lang: 'both' });
      if (!S.on || S.pausedByHeld || token!==generation || epoch!==titleEpoch || !res?.ok) return;
      const fl = parseBilingualFloorFromLines([...(res.enLines || []), ...(res.lines || [])]);
      S.titleMiss = fl ? 0 : (S.titleMiss || 0) + 1;
      if (fl >= 1 && fl <= 15) {
        S.ocrPackConfirmed = true;
        stepFrame((Date.now() - S.t0) / 1000, { floor: fl, best: 8, margin: 6, energy, fromOcr: true }, false);
        if (S.pending===fl || S.current===fl || blockedFloor===fl || S.streak>=2) titleCache=snapshot;
      } else {
        S.ocrPackConfirmed = false;
        S.streak=S.highStreak=S.lastNum=0;
        S.lastTitleOcrAt=Date.now()+1400;
      }
    } catch {} finally { S.ocrBusy = false; }
  }

  // ===== R309（用户 2027-01-01）：直接读地图左上角“正在探索第X层 / 卡包名”。单通时没上场的头像是灰的，数头像认不出地图 =====
  function mapTextNear(v, vp) {
    const c = S.mtCanvas || (S.mtCanvas = document.createElement('canvas')), w = 96, h = 16;
    if (c.width !== w) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(v, vp.ox + vp.vw * 0.02, vp.oy + vp.vh * 0.125, vp.vw * 0.16, vp.vh * 0.045, 0, 0, w, h);
    const p = relight(ctx.getImageData(0, 0, w, h).data);
    let n = 0, e = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = 4 * (y * w + x), r = p[k], g = p[k + 1], b = p[k + 2];
      if (r > 60 && r - b > 22 && r > g && g > b && r - g < 70) n++;
      if (x) e += Math.abs(g - p[k - 3]);
    }
    return n >= 200 && n <= 1150 && e >= 9000;
  }
  function parseMapFloor(lines) {
    for (const l of lines || []) {
      const t = String(l?.text || '').replace(/\s+/g, '').replace(/(\d)[OoＯ〇]/g, '$10');
      const m = (/正在|探/.test(t) && t.match(/(1[0-5]|[1-9])层/)) || t.match(/Exp\w{3,7}F[LI1|][O0]{2}R(1[0-5]|[1-9])(?!\d)/i);
      if (m) return Number(m[1]);
    }
    return 0;
  }
  function checkMapText(v, vp) {
    if (!P.autoFloor || !window.MD_WINDOW?.ocrRoi) return;
    const near = mapTextNear(v, vp), now = Date.now();
    if (!near) { if (S.mapNear && ++S.mapMiss > 3) { S.mapNear = 0; S.mapDone = false; S.mapRead = 0; } return; }
    S.mapNear = 1; S.mapMiss = 0;
    // R318：读完了也隔几秒再看一眼，万一读到的是旧地图，能自己改回来（以前读一次就不看了，错了会一直停着）
    if (S.ocrBusy || now - (S.mapOcrAt || 0) < (!S.mapDone ? 400 : now - (S.mapAt || 0) < 30000 ? 3000 : 5000)) return;
    S.mapOcrAt = now; readMapText(v, vp);
  }
  async function readMapText(v, vp) {
    const token = generation;
    S.ocrBusy = true;
    try {
      const c = S.mtOcr || (S.mtOcr = document.createElement('canvas')), w = Math.round(Math.max(440, vp.vw * 0.3)), h = Math.round(w * 0.11 / 0.3 * vp.vh / vp.vw);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const ctx = c.getContext('2d');
      ctx.drawImage(v, vp.ox + vp.vw * 0.012, vp.oy + vp.vh * 0.108, vp.vw * 0.3, vp.vh * 0.11, 0, 0, w, h);
      relightCanvas(ctx, w, h);
      // 字会一明一暗，底色也有金棕的：只留棕色字读层数，整体提亮读卡包名（录屏实测两种合起来都读得出）
      const im = ctx.getImageData(0, 0, w, h), o = im.data.slice();
      const read = async fn => { const d = im.data; for (let i = 0; i < d.length; i += 4) fn(d, o, i); ctx.putImageData(im, 0, 0); return window.MD_WINDOW.ocrRoi(c.toDataURL('image/png').split(',')[1], { invert: 'none', lang: 'both' }); };
      const a = await read((d, q, i) => { d[i] = d[i + 1] = d[i + 2] = 255 - (q[i] - q[i + 2] - 8) * 6; });
      const b = await read((d, q, i) => { d[i] = (q[i] - 25) * 2.6; d[i + 1] = (q[i + 1] - 20) * 2.6; d[i + 2] = (q[i + 2] - 15) * 2.6; });
      if (!S.on || S.pausedByHeld || token !== generation) return;
      const f = [a, b].reduce((n, r) => n || parseMapFloor(r?.lines) || parseMapFloor(r?.enLines), 0);
      if (f) onMapText(f, [a, b].flatMap(r => [...(r?.lines || []), ...(r?.enLines || [])]));
    } catch {} finally { S.ocrBusy = false; }
  }
  function onMapText(f, lines) {
    const same = S.mapRead === f, now = Date.now(); S.mapRead = f; if (!same) S.mapReadAt = now;
    if (S.mapFloor && f !== S.mapFloor) S.mapDone = false; // 层数变了：马上连着再读，不等下一轮
    // R318：选完包游戏会先露一下旧地图。往回跳的要连着看到 6 秒才信
    const was = S.manualAt ? S.mapFloor : S.current; // 玩家自己翻过页的，和游戏上次那一层比
    if (!S.pending && was && f < was && now - S.mapReadAt < 6000) return;
    if (S.mapFloor !== f) S.mapAt = now;
    // 刚选完下一层的包时，游戏会先闪一下上一层的地图
    if (S.pending && f === S.pending - 1) return;
    if (f !== S.pending && !same) return; // 和选包页对不上的，要连着读到两次
    if (f !== S.current || S.pending) {
      // 玩家自己换过层：地图还是换之前那一层时，听玩家的
      // R317：还没读过地图时，正好是玩家选的下一层＝已经走进去了，要跟上（以前当成旧地图，一直停着）
      if (P.respectManual && S.manualAt && !S.pending && (S.mapFloor ? S.mapFloor === f : f !== S.current + 1)) { S.mapFloor = f; S.mapDone = true; return; }
      const hit = S.pending === f;
      S.current = f; S.pending = 0; S.maps = 0; S.manualAt = 0; blockedFloor = 0;
      B()?.applyFloor?.(f, 'keep');
      pushLog(T(`✓ 已进入第 ${f} 层地图`, `✓ Floor ${f} Map`), 'ok');
      setMsg(T(`✓ 已确认第 ${f} 层。`, `✓ Confirmed Floor ${f}.`), false);
      if (hit) B()?.toast?.(T(`✓ 自动跟层：已进入第 ${f} 层`, `✓ Auto-Follow: Floor ${f}`));
      S.mapTry = 0;
      updateLiveBar(); refreshPanel();
    }
    S.mapFloor = f;
    // 卡包名：读清了才改，每层只改一次；读不出就多试几次
    if (S.mapPack === f) { S.mapDone = true; return; }
    const got = B()?.mapPack?.(f, lines);
    if (got) {
      S.mapPack = f; S.mapDone = true;
      if (got.changed) { pushLog(T(`第 ${f} 层实际进的是「${got.name}」→ 已改好`, `Floor ${f}: entered ${got.name} → updated`), 'ok'); refreshPanel(); }
    } else if ((S.mapTry = (S.mapTry || 0) + 1) >= 8) S.mapDone = true;
  }

  // R298：两次读到的字有一半以上（按两字一组算）相同，就是同一页
  const grams = r => { const o = new Set(); for (const l of [...(r?.lines || []), ...(r?.enLines || [])]) { const x = String(l?.text || '').toLowerCase().replace(/[^\u4e00-\u9fffa-z0-9]/g, ''); for (let i = 0; i + 2 <= x.length; i++) o.add(x.slice(i, i + 2)); } return o; };
  const sameText = (a, b) => { if (!a || !b || a.size < 8 || b.size < 8) return false; let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.min(a.size, b.size) >= 0.5; };

  async function tryEventOcr(v, vp, evFp) {
    if (S.ocrBusy || !P.autoDetectEvent || !window.MD_WINDOW?.ocrRoi || !B()?.matchEventLines) return;
    const now = Date.now();
    // 已成功弹出且画面未变：直接跳过（0% CPU）
    if (S.lastEvFp && fpDiff(evFp, S.lastEvFp) < 3.5) return;
    // R298：鼠标移到选项上会变亮，读过还是同一个事件的样子都记着，不再重读
    const known = !!S.lastEventKey;
    if (known && S.evSeen?.key === S.lastEventKey && S.evSeen.fps.some(f => fpDiff(evFp, f) < 3.5)) return;
    // 渐入未匹配时最多自动重试 4 次（每 1.2s 一次），绝不在首次半透明渐入帧锁死
    if (S.evLastFailFp && fpDiff(evFp, S.evLastFailFp) < 3.5 && S.evRetryCount >= 4) return;
    if (now - S.lastEvOcrAt < 1200) return;
    if (userBusy()) return;
    const token=generation;
    S.lastEvOcrAt = now; S.ocrBusy = true; S.busyStage = known ? '' : 'event';
    if (!known && !(S.evLastFailFp && fpDiff(evFp, S.evLastFailFp) < 3.5)) window.MD_SCAN_BAR?.start('event'); // 自动重试时不再闪
    updateLiveBar();
    try {
      const big = S.evLastFailFp && S.evRetryCount % 2 === 1 ? 2 : 1, rw = 480 * big, rh = 400 * big; // 没认出就换大图再读
      if (!S.evCanvas) S.evCanvas = document.createElement('canvas');
      S.evCanvas.width = rw; S.evCanvas.height = rh;
      const ctx = S.evCanvas.getContext('2d');
      ctx.drawImage(v, vp.ox + vp.vw * 0.52, vp.oy + vp.vh * 0.21, vp.vw * 0.33, vp.vh * 0.50, 0, 0, rw, rh);
      relightCanvas(ctx, rw, rh);
      const b64 = S.evCanvas.toDataURL('image/jpeg', 0.90).replace(/^data:image\/jpeg;base64,/, '');
      const res = await window.MD_WINDOW.ocrRoi(b64, { invert: 'none', lang: 'both' });
      if (!S.on || S.pausedByHeld || !P.autoDetectEvent || token!==generation) return;
      if (!res?.ok) {
        if (!S.evLastFailFp || fpDiff(evFp, S.evLastFailFp) >= 3.5) { S.evLastFailFp = evFp; S.evRetryCount = 1; }
        else S.evRetryCount++;
        if (!known && S.evRetryCount >= 2) recordFailNotice(T('问号事件未识别成功', '? Event OCR failed'), T('系统文字识别未返回内容', 'OCR returned empty'));
        return;
      }
      const mZh = Array.isArray(res.lines) && res.lines.length ? B().matchEventLines(res.lines, rw, rh) : null;
      const mEn = Array.isArray(res.enLines) && res.enLines.length ? B().matchEventLines(res.enLines, rw, rh) : null;
      const sZh = mZh?.events?.[0]?.score || 0;
      const sEn = mEn?.events?.[0]?.score || 0;
      const matched = sEn > sZh ? mEn : mZh;
      const topEv = matched?.events?.[0];
      if (!topEv || !(topEv.matchedCount >= 2 || topEv.score >= 1.35)) {
        if (known && S.evSeen?.key === S.lastEventKey && sameText(grams(res), S.evSeen.txt)) { S.evSeen.fps.push(evFp); if (S.evSeen.fps.length > 12) S.evSeen.fps.shift(); return; }
        if (!S.evLastFailFp || fpDiff(evFp, S.evLastFailFp) >= 3.5) { S.evLastFailFp = evFp; S.evRetryCount = 1; }
        else S.evRetryCount++;
        if (!known && S.evRetryCount === 4) recordFailNotice(T('检测到问号事件但未匹配到选项', '? Event seen but options unmatched'), T('可以点“认事件”再试一次', 'Try the ? Event button'));
        return;
      }
      // 真正命中后再锁指纹，避免渐入动画第一帧锁死
      S.lastEvFp = evFp; S.evRetryCount = 0; S.evLastFailFp = null; S.lastFailText = '';
      const keyOf = e => `${e.pack || ''}|${e.title || e.options?.[0]?.text || ''}|${S.current}`, evKey = keyOf(topEv);
      const txt = grams(res);
      const raw = [...(res.lines || []), ...(res.enLines || [])].map(l => String(l?.text || '')).join('').replace(/\s+/g, '');
      // R298：读到的是苦难文字就不是事件
      if (!topEv.title && ['攻击等级', '防御等级', '体力上限', '造成的伤害', '敌方等级', 'OffenseLevel', 'DefenseLevel', 'MaxHP'].filter(k => raw.includes(k)).length >= 2) { S.evLastFailFp = evFp; S.evRetryCount = 4; return; }
      if (known && (S.evSeen?.key === S.lastEventKey && sameText(txt, S.evSeen.txt) || matched.events.some(e => keyOf(e) === S.lastEventKey && (e.matchedCount >= 2 || e.score >= 1.35)))) {
        S.evRetryCount = 0; S.evLastFailFp = null;
        if (S.evSeen?.key !== S.lastEventKey) S.evSeen = { key: S.lastEventKey, fps: [], txt };
        S.evSeen.fps.push(evFp); if (S.evSeen.fps.length > 12) S.evSeen.fps.shift();
        return;
      }
      S.lastEventKey = evKey; S.evSeen = { key: evKey, fps: [evFp], txt };
      S.closed = null; S.autoPanel = 'eventCoPilot'; S.leaveStreak = 0; S.shopVisit = null;
      B()?.openMatchedEvent?.(matched);
      pushLog(T(`检测到问号事件「${topEv.pack ? topEv.pack + '·' : ''}${topEv.title || topEv.options?.[0]?.text || '事件'}」→ 已自动弹出具体饰品与推荐`, `Detected ? Event "${topEv.title || topEv.options?.[0]?.text || 'Event'}" → opened choices`), 'ok');
      setMsg(T(`已自动识别问号事件并弹出各选项的饰品。`, `Detected ? Event and opened its choices & gifts.`), false);
      updateLiveBar();
      refreshPanel();
    } catch {} finally { window.MD_SCAN_BAR?.end('event'); S.ocrBusy = false; S.busyStage = ''; updateLiveBar(); }
  }

  // R260/R261/R262：关底苦难 + 饰品联合识别（动态卡位 + 490 官方图标匹配 + 独立逐卡 +1/+2 徽标 + 分层 OCR）
  // R285（用户 2026-12-31）：真游戏里卡片的位置会上下左右差二三十像素，名字、图标、+2 全截偏。
  // 先找每张卡左上角的红方块（敌方等级增加，1920 宽时约 82×68），所有取字位置都跟着它走
  function anchorTrialLoc(src, vp, loc) {
    if (loc.fit) return loc;
    const Y0 = 540, HH = 270, c = S.trAnchor || (S.trAnchor = document.createElement('canvas'));
    if (c.width !== 1920) { c.width = 1920; c.height = HH; }
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(src, vp.ox, vp.oy + vp.vh * Y0 / 1080, vp.vw, vp.vh * HH / 1080, 0, 0, 1920, HH);
    const d = relight(x.getImageData(0, 0, 1920, HH).data);
    const red = (X, Y) => { if (X < 0 || X > 1919) return 0; const k = (Y * 1920 + X) * 4; return d[k] >= 48 && d[k] <= 175 && d[k + 1] <= 32 && d[k + 2] <= 32 && d[k] - d[k + 1] >= 40 ? 1 : 0; };
    const PITCH = 397, n = loc.slots.length, base = Math.round(loc.slots.reduce((a, q, i) => a + q.fx0 * 1920 - i * PITCH, 0) / n);
    let best = { v: -1 };
    for (let y = 20; y <= 180; y += 2) for (let X = base - 40; X <= base + 70; X += 2) {
      let v = 0;
      for (let q = 0; q < n; q++) {
        const L = X + q * PITCH;
        for (const j of [2, 5, 8, 11, 14, 54, 57, 60, 63]) for (let i = 2; i < 80; i += 6) v += red(L + i, y + j);
        for (let i = 2; i < 80; i += 6) v -= red(L + i, y - 5) + red(L + i, y + 73);
        for (let j = 4; j < 66; j += 6) v -= red(L - 5, y + j);
      }
      if (v > best.v) best = { v, X, y: y + Y0 };
    }
    if (best.v < n * 45) return { ...loc, fit: true, dy: 0 };
    return { ...loc, fit: true, dy: (best.y - 660) / 1080, fyTop: (best.y - 4) / 1080,
      slots: loc.slots.map((q, i) => { const fx0 = (best.X + i * PITCH - 10) / 1920; return { fx0, fx1: fx0 + 0.191, fcx: fx0 + 0.0955 }; }) };
  }

  async function runTrialOcrOnSource(src, vp, locOrLayout, opts) {
    const manual = !!opts?.manual;
    let loc = (locOrLayout && typeof locOrLayout === 'object' && Array.isArray(locOrLayout.slots) && locOrLayout.slots.length >= 3)
      ? locOrLayout
      : defaultTrialLoc(locOrLayout === 3 ? 3 : 4);
    loc = anchorTrialLoc(src, vp, loc);
    const dy = loc.dy || 0;
    const cnt = loc.slots.length >= 4 ? 4 : 3;
    const slots = loc.slots.slice(0, cnt);
    const fyTop = Math.max(0.56, Math.min(0.65, Number(loc.fyTop) || 0.608));

    // R263：每张卡单独放大读两遍（原色 + 黑白反转）。四张拼一条读时，深层三四行的长文字会漏行，推荐就会选错
    const roiCard = (s, fy, fh, W, H, gray, pad) => {
      const P = pad || 0;
      const c = document.createElement('canvas'); c.width = W + P * 2; c.height = H + P * 2;
      const x = c.getContext('2d', { willReadFrequently: !!gray });
      if (P) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, vp.ox + vp.vw * (s.fx0 + 0.010), vp.oy + vp.vh * fy, vp.vw * 0.174, vp.vh * fh, P, P, W, H);
      if (gray) {
        const im = x.getImageData(P, P, W, H), p = relight(im.data);
        for (let i = 0; i < p.length; i += 4) {
          const l = gray === 'name' ? Math.max(p[i], p[i + 1], p[i + 2]) : Math.min(p[i], p[i + 1] * 1.2);
          p[i] = p[i + 1] = p[i + 2] = 255 - Math.max(0, Math.min(255, (l - 50) * 1.6));
        }
        x.putImageData(im, P, P);
      }
      const b64 = c.toDataURL('image/jpeg', 0.94).replace(/^data:image\/jpeg;base64,/, '');
      return window.MD_WINDOW.ocrRoi(b64, { invert: 'none', lang: 'both' }).catch(() => ({ ok: false }));
    };
    // R277：名字只截中间一小条、缩小再读。暗红的字放大了反而读不出来（蜜拉卡）
    const roiName = (s, w, pad, hard) => {
      const h = Math.round(w * 0.211), c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2;
      const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, vp.ox + vp.vw * (s.fx0 + 0.040), vp.oy + vp.vh * (0.268 + dy), vp.vw * 0.120, vp.vh * 0.045, pad, pad, w, h);
      const im = x.getImageData(pad, pad, w, h), p = relight(im.data);
      // R283：动画途中字还是暗的，先按最亮的字提亮再读
      const hist = new Array(256).fill(0); for (let i = 0; i < p.length; i += 4) hist[Math.max(p[i], p[i + 1], p[i + 2])]++;
      let top = 255; for (let n = 0; top > 40 && (n += hist[top]) < w * h * 0.02;) top--;
      const up = top < 190 ? 215 / top : 1;
      for (let i = 0; i < p.length; i += 4) {
        const l = Math.max(p[i], p[i + 1], p[i + 2]) * up;
        p[i] = p[i + 1] = p[i + 2] = hard ? (l > 120 ? 0 : 255) : 255 - Math.max(0, Math.min(255, (l - 50) * 1.6));
      }
      x.putImageData(im, pad, pad);
      return window.MD_WINDOW.ocrRoi(c.toDataURL('image/png').split(',')[1], { invert: 'none', lang: 'both' }).catch(() => ({ ok: false }));
    };
    // 左上角「+1 / +2」没读到时换个大小再读
    const roiBadge = (s, w, gray) => {
      const h = Math.round(w * 0.62), c = document.createElement('canvas'); c.width = w + 60; c.height = h + 60;
      const x = c.getContext('2d'); x.fillStyle = gray ? '#fff' : '#300'; x.fillRect(0, 0, c.width, c.height);
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, vp.ox + vp.vw * (s.fx0 + 0.006), vp.oy + vp.vh * (fyTop + 0.030), vp.vw * 0.042, vp.vh * 0.046, 30, 30, w, h);
      if (gray) {
        const im = x.getImageData(30, 30, w, h), p = relight(im.data);
        for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 - Math.max(0, Math.min(255, (p[i + 1] - 60) * 2.4));
        x.putImageData(im, 30, 30);
      }
      return window.MD_WINDOW.ocrRoi(c.toDataURL('image/png').split(',')[1], { invert: 'none', lang: 'both' }).then(r => {
        const m = [...(r?.enLines || []), ...(r?.lines || [])].map(l => String(l?.text || '').replace(/\s+/g, '')).join(' ').match(/[+＋]([1-3])(?!\d)/);
        return m ? Number(m[1]) : 0;
      }).catch(() => 0);
    };
    const linesOf = r => [...(r?.lines || []), ...(r?.enLines || [])].filter(l => l && l.text);
    // 自动识别时先只读右边两张（左边常被悬浮窗挡住）：一个苦难词都没有，就不是苦难页，省下后面十几次识别
    const first = slots.map(() => null), fill = opts?.fill;
    if (!manual && !fill) {
      const two = [cnt - 1, cnt - 2];
      const got = await Promise.all(two.map(i => (first[i] = roiCard(slots[i], fyTop + 0.005, 0.195, 1002, 632, ''))));
      const txt = got.map(r => linesOf(r).map(l => l.text).join(' ')).join(' ').replace(/([\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])/g, '$1');
      const okAny = got.some(r => r?.ok);
      if (okAny && !/等级|威力|体力|伤害|防御|混乱|level|power|damage|defense|max\s*hp/i.test(txt)) return { ok: false, none: true, ev: null };
    }
    if (!fill && !opts?.quiet) window.MD_SCAN_BAR?.start('trial'); // 确认是苦难页才出进度条，战斗里不会闪
    const cardTasks = fill ? [] : slots.map((s, i) => Promise.all([
      first[i] || roiCard(s, fyTop + 0.005, 0.195, 1002, 632, ''),
      roiCard(s, fyTop + 0.005, 0.195, 1002, 632, 'body'),
      roiCard(s, 0.262 + dy, 0.055, 501, 90, 'name', 40), // R269：以前上边切多了，字顶被切掉，又放得太大，读不出来
    ]));

    // 3) 逐卡直测左上角红底「已持有 / Owned」标签 + 裁取卡片正中央大饰品图标交由 490 官方特征库匹配
    const ownC = S.trOwnCanvas || (S.trOwnCanvas = document.createElement('canvas'));
    ownC.width = 48; ownC.height = 22;
    const ownCtx = ownC.getContext('2d', { willReadFrequently: true });
    const readOwned = () => slots.map(s => {
      ownCtx.drawImage(src, vp.ox + vp.vw * Math.max(0, s.fx0 - 0.005), vp.oy + vp.vh * (0.212 + dy), vp.vw * 0.082, vp.vh * 0.044, 0, 0, 48, 22);
      const px = relight(ownCtx.getImageData(0, 0, 48, 22).data);
      let red = 0;
      for (let i = 0; i < px.length; i += 4) {
        if (px[i] >= 120 && px[i + 1] <= 55 && px[i + 2] <= 55 && (px[i] - px[i + 1]) >= 75) red++;
      }
      return red / (48 * 22) >= 0.045;
    });
    const ownedFlags = readOwned();

    const icC = S.trIconCanvas || (S.trIconCanvas = document.createElement('canvas'));
    icC.width = 128; icC.height = 128;
    const icCtx = icC.getContext('2d');
    const boxPx = vp.vh * 0.145;
    const iconPatches = slots.map(s => {
      // R277：图标不在卡片正中，偏右约 18 像素（按 1920 宽）
      const cx = vp.ox + vp.vw * (s.fcx + 0.0085);
      const cy = vp.oy + vp.vh * (0.355 + dy);
      icCtx.clearRect(0, 0, 128, 128);
      icCtx.drawImage(src, cx - boxPx / 2, cy - boxPx / 2, boxPx, boxPx, 0, 0, 128, 128);
      return icC.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
    });
    // R303：苦难名字那一条原样留下来，给 trial-calc 比字形（认 XI、XVI）
    const ttC = S.trTitleCanvas || (S.trTitleCanvas = document.createElement('canvas'));
    ttC.width = 300; ttC.height = 96;
    const ttCtx = ttC.getContext('2d', { willReadFrequently: true });
    ttCtx.imageSmoothingQuality = 'high';
    const titleNew = slots.map(s => {
      ttCtx.drawImage(src, vp.ox + vp.vw * (s.fx0 + 85 / 1920), vp.oy + vp.vh * (fyTop + 18 / 1080), vp.vw * 300 / 1920, vp.vh * 96 / 1080, 0, 0, 300, 96);
      return ttCtx.getImageData(0, 0, 300, 96).data; // 比的是形状，不用还原亮度
    });

    const iconPromise = window.MD_WINDOW?.matchTrialIcons
      ? window.MD_WINDOW.matchTrialIcons(iconPatches).catch(() => [])
      : Promise.resolve([]);

    // 4) 逐卡独立高对比「+1 / +2 / +3」徽标（s.fx0+0.002 避开左侧红竖边框，仅截每张卡内侧橙黄数字）
    const lvC = S.trLvCanvas || (S.trLvCanvas = document.createElement('canvas'));
    lvC.width = 160; lvC.height = 96;
    const lvCtx = lvC.getContext('2d', { willReadFrequently: true });
    const badgeTasks = fill ? [] : slots.map(s => {
      lvCtx.fillStyle = '#ffffff';
      lvCtx.fillRect(0, 0, 160, 96);
      lvCtx.drawImage(src, vp.ox + vp.vw * (s.fx0 + 0.002), vp.oy + vp.vh * (fyTop + 0.032), vp.vw * 0.056, vp.vh * 0.052, 20, 12, 120, 72);
      const img = lvCtx.getImageData(0, 0, 160, 96); relight(img.data);
      const d = img.data;
      for (let y = 12; y < 84; y++) for (let x = 20; x < 140; x++) {
        const k = (y * 160 + x) * 4, r = d[k], g = d[k + 1], b = d[k + 2];
        const isInk = (r >= 130 && g >= 65 && (r - b) >= 20) || (r >= 145 && g >= 120 && b >= 90);
        const cVal = isInk ? 10 : 255;
        d[k] = cVal; d[k + 1] = cVal; d[k + 2] = cVal; d[k + 3] = 255;
      }
      lvCtx.putImageData(img, 0, 0);
      const b64 = lvC.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
      return window.MD_WINDOW.ocrRoi(b64, { invert: 'none', lang: 'en' }).then(r => {
        const raw = [...(r?.enLines || []), ...(r?.lines || [])].map(x => x?.text || '').join(' ');
        const norm = raw.replace(/[+＋]\s*[7Il!|]/g, '+1').replace(/[+＋]\s*[Zz]/g, '+2');
        const m = norm.match(/[+＋]\s*([1-3])\b/) || norm.match(/\b([1-3])\b/);
        return m ? Number(m[1]) : 0;
      }).catch(() => 0);
    });

    const [cardRes, badgeNew, iconNew] = await Promise.all([
      Promise.all(cardTasks),
      Promise.all(badgeTasks),
      iconPromise,
    ]);

    const old = fill?.payload, badgeLevels = old ? old.badgeLevels : badgeNew;
    const cardPasses = old ? old.cardPasses : cardRes.map(r => [linesOf(r[0]), linesOf(r[1])]);
    const nameLines = old ? old.nameLines : cardRes.map(r => linesOf(r[2]));
    // R283 补认：已经认出的留着，只重读没认出的那几张
    const iconMatches = old ? slots.map((s, i) => fill.miss.includes(i) ? iconNew[i] : old.iconMatches[i]) : iconNew;
    if (old) fill.miss.forEach(i => { nameLines[i] = []; if (cardPasses[i].length > 4) cardPasses[i].length = 2; });
    if (!cardPasses.some(p => p[0].length || p[1].length)) {
      return { ok: false, ocrErr: !cardRes.some(r => r[0]?.ok || r[1]?.ok), ev: null };
    }
    const payload = {
      cardPasses,
      titleImgs: old?.titleImgs ? old.titleImgs.map((t, i) => fill.miss.includes(i) ? titleNew[i] : t) : titleNew,
      nameLines,
      descLines: slots.map(() => []),
      unsure: old ? old.unsure : slots.map(() => false),
      badgeLevels,
      ownedFlags,
      iconMatches,
      layoutCount: cnt,
      pickCount: cnt >= 4 ? 2 : 1,
      manual,
    };
    // R269：先不弹，看有没有漏的；漏了就只补读那几张（换个大小再读一遍，并读饰品的效果文字）
    const missing = e => (e?.cards || []).map((c, i) => (!c.gift || c.parsed === false ? i : -1)).filter(i => i >= 0);
    let ev = await B().evaluateAndOpenTrial({ ...payload, shouldOpen: () => false });
    const miss = (ev?.cards || []).map((c, i) => (!c.gift || payload.unsure[i] || c.parsed === false || c.lvUnread ? i : -1)).filter(i => i >= 0);
    if (ev && miss.length && (manual || ev.parsedCount >= 1)) {
      await Promise.all(miss.map(async i => {
        const c = ev.cards[i], s = slots[i], jobs = [];
        if (!c.gift || payload.unsure[i]) jobs.push(
          ...(fill ? [roiCard(s, 0.262 + dy, 0.055, 501, 90, 'name', 40).then(r => { nameLines[i] = nameLines[i].concat(linesOf(r)); })] : []),
          roiCard(s, 0.262 + dy, 0.055, 501, 90, '').then(r => { nameLines[i] = nameLines[i].concat(linesOf(r)); }),
          roiName(s, 230, 40).then(r => { nameLines[i] = nameLines[i].concat(linesOf(r)); }),
          roiName(s, 483, 80, true).then(r => { nameLines[i] = nameLines[i].concat(linesOf(r)); }),
          roiCard(s, 0.402, 0.170, 1002, 552, '').then(r => { payload.descLines[i] = (r?.lines || []).filter(l => l?.text); }));
        if (c.lvUnread) for (const [w, g] of [[93, 'name'], [230, 'name'], [150, '']]) jobs.push(roiBadge(s, w, g).then(n => { if (n && !badgeLevels[i]) badgeLevels[i] = n; }));
        if (c.parsed === false) jobs.push(
          roiCard(s, fyTop - 0.004, 0.200, 760, 491, '').then(r => { cardPasses[i].push(linesOf(r)); }),
          roiCard(s, fyTop + 0.005, 0.195, 1300, 820, 'name').then(r => { cardPasses[i].push(linesOf(r)); }));
        await Promise.all(jobs);
      }));
      payload.ownedFlags = readOwned(); // 补读要几秒，“已持有”按最新画面
    }

    // R271：同一张苦难刚才认出过饰品，这次（选中变色、动画途中）没读到，就沿用刚才读到的名字
    const mem = S.trGiftMem || (S.trGiftMem = new Map()), memKey = (c, i) => [i, cnt, String(c.trialName || '').replace(/增强|[IVX]+$/g, ''), c.coin, c.eqOff].join('|');
    if (ev && !manual) {
      const mid = missing(ev).length ? await B().evaluateAndOpenTrial({ ...payload, shouldOpen: () => false }) : null;
      (mid?.cards || []).forEach((c, i) => {
        const m = !c.gift && c.parsed !== false && mem.get(memKey(c, i));
        if (m && Date.now() - m.at < 180000) nameLines[i] = m.lines;
      });
    }

    // R277：苦难给的饰品就是选包时卡包下方那几个，顺序也一样。别的几张都对得上时，没认出的那张按它补
    if (ev && cnt === 4) {
      const cur = await B().evaluateAndOpenTrial({ ...payload, shouldOpen: () => false }), g = (cur?.cards || []).map(c => c.gift || '');
      const from = g.length === 4 && g.some(x => !x) && g.filter(Boolean).length >= 2 ? B().bonusFor?.(g) : null;
      if (from) g.forEach((x, i) => { if (!x && from[i]) nameLines[i] = [{ text: from[i] }]; });
    }

    const ev2 = await B().evaluateAndOpenTrial({ ...payload, shouldOpen: opts?.shouldOpen });
    ev = ev2 || ev;
    (ev?.cards || []).forEach((c, i) => { if (c.gift && c.parsed !== false) mem.set(memKey(c, i), { at: Date.now(), lines: [{ text: c.gift }] }); });
    if (mem.size > 40) mem.clear();
    if (ev) {
      const left = missing(ev); ev.missing = left.length;
      if (!manual) S.trFill = left.length ? { payload: { cardPasses, titleImgs: payload.titleImgs, nameLines, badgeLevels, iconMatches, unsure: payload.unsure }, miss: left, loc: { ...loc, slots, fyTop }, n: fill ? fill.n : 0 } : null;
    }
    return { ok: !!(ev && ev.parsedCount >= 2), ocrErr: false, ev };
  }

  const trialKey = ev => ev.cards.map(c => c.eqOff + '/' + c.coin + '/' + (c.gift || '') + (c.parsed === false ? '?' : '')).join(',');
  // R283（用户 2026-12-31）：弹出来时有的饰品没认出（字还没显示完、反光），人还在这页就每 3 秒补认一次，只读缺的那几张
  async function fillTrial(v, vp) {
    const F = S.trFill, now = Date.now();
    if (!F || F.n >= 25 || S.ocrBusy || now - S.lastTrOcrAt < 3000 || userBusy() || B()?.activeRefKind?.() !== 'trialCoPilot') return;
    F.n++; S.lastTrOcrAt = now; S.ocrBusy = true; S.busyStage = 'trial';
    const token = generation, before = F.miss.length;
    try {
      const r = await runTrialOcrOnSource(v, vp, F.loc, { fill: F, shouldOpen: ev => token === generation && S.on && B()?.activeRefKind?.() === 'trialCoPilot' && ev.cards.filter(c => !c.gift || c.parsed === false).length < before });
      if (r?.ev && r.ev.missing < before) { S.lastTrialKey = trialKey(r.ev); S.trBestMiss = r.ev.missing; pushLog(T('苦难饰品已补认', 'Trial gifts filled in'), 'ok'); refreshPanel(); }
      if (S.trFill) S.trFill.n = F.n;
    } catch {} finally { S.ocrBusy = false; S.busyStage = ''; updateLiveBar(); }
  }

  // R283（用户 2026-12-31）：结果被关掉后，人还在这页就点“识屏”，直接再认这一页，不用从菜单里找
  function reopen() {
    const p = S.pageNow;
    if (!S.on || S.pausedByHeld || !p || Date.now() - p.at > 4000 || B()?.activeRefKind?.()) return false;
    if (p.kind === 'giftScan') { if (!B()?.reopenShop?.()) return false; }
    else if (p.kind === 'trialCoPilot' && window.MD_TRIGGER_TRIAL_SCAN) window.MD_TRIGGER_TRIAL_SCAN();
    else if (p.kind === 'eventCoPilot' && window.MD_TRIGGER_EVENT_SCAN) window.MD_TRIGGER_EVENT_SCAN();
    else return false;
    S.closed = null; S.autoPanel = p.kind; S.apPrev = ''; S.leaveStreak = 0;
    if (S.shopVisit) S.shopVisit.closed = false;
    return true;
  }

  // R288：刚看到苦难页时临时多取几帧，好早点确认停稳；平时每秒 2 帧
  function fastFrames(on) {
    if (!!S.fastFps === on) return;
    S.fastFps = on;
    try { S.stream?.getVideoTracks?.()[0]?.applyConstraints?.({ frameRate: on ? { ideal: 5, max: 5 } : { ideal: 2, max: 5 } })?.catch?.(() => {}); } catch {}
  }

  // R288：连上游戏就提前准备读字；读字程序闲 5 分钟会自己退出，每 4 分钟叫它一次
  function keepWarm() {
    if (!P.autoDetectTrial && !P.autoDetectEvent && !P.autoScanShop) return;
    if (S.warmAt && Date.now() - S.warmAt < 240000) return;
    S.warmAt = Date.now();
    window.MD_WINDOW?.ocrWarm?.();
    if (P.autoDetectTrial && !window.MD_TRIAL_CALC) window.MD_LOAD_MOD?.('trial-calc.js')?.catch?.(() => {});
  }

  // R298：按内容认是不是同一页苦难——至少两张卡的饰品或“苦难名＋难度”对得上（鼠标停上去变亮、点选、个别字读错都不算换）
  const trialSame = (a, b) => !!a && !!b && a.length === b.length && a.filter((c, i) => (c.gift && c.gift === b[i].gift) || (c.trialName && c.trialName === b[i].trialName && c.eqOff === b[i].eqOff)).length >= 2;

  async function tryTrialOcr(v, vp, trFp, trLoc) {
    if (S.ocrBusy || !P.autoDetectTrial || !window.MD_WINDOW?.ocrRoi || !B()?.evaluateAndOpenTrial) return;
    const now = Date.now();
    if (S.lastTrFp && fpDiff(trFp, S.lastTrFp) < 3.5) return fillTrial(v, vp);
    const old = S.lastTrialKey && S.trOk ? S.trOk : null; // 这一页已经认过的内容和见过的样子
    if (old && old.fps.some(f => fpDiff(trFp, f) < 3.5) && (B()?.activeRefKind?.() || closedByUser('trialCoPilot'))) return fillTrial(v, vp);
    // 若停留超过 6 秒允许自动解锁复试一次，防止渐入黑帧或临时遮挡永久锁死
    if (S.trLastFailFp && fpDiff(trFp, S.trLastFailFp) < 3.5 && S.trRetryCount >= 4) {
      if (now - S.lastTrOcrAt < 20000) return;
      S.trRetryCount = 0;
    }
    if (now - S.lastTrOcrAt < 1200) return;
    if (userBusy()) return;
    // 苦难页是静止的；战斗画面一直在动，不去认
    // R288：每 0.25 秒看一次；间隔短时画面要更像才算停稳，画面还没换新的一帧就先不下结论
    const frame = v.getVideoPlaybackQuality?.().totalVideoFrames || 0, gap = now - (S.trSeenAt || 0);
    if (S.trSeenFp && frame === S.trSeenFrame && gap < 480) return;
    const still = S.trSeenFp && fpDiff(trFp, S.trSeenFp) < (gap < 420 ? 2.5 : 5);
    S.shelfMove = false; if (!S.trSeenFp) fastFrames(true);
    S.trSeenFp = trFp; S.trSeenAt = now; S.trSeenFrame = frame;
    if (!still) return;
    fastFrames(false);
    const token = generation;
    S.lastTrOcrAt = now; S.ocrBusy = true; S.busyStage = old ? '' : 'trial';
    updateLiveBar();
    try {
      const r = await runTrialOcrOnSource(v, vp, trLoc, {
        manual: false, quiet: !!old,
        // 点选卡片会让画面变，重认后还是同一组苦难：玩家关掉了就不再弹
        shouldOpen: ev => {
          if (old && trialSame(ev.cards, old.cards)) return !closedByUser('trialCoPilot') && (ev.cards.filter(c => !c.gift || c.parsed === false).length < old.miss || !B()?.activeRefKind?.());
          const again = S.trFixFp && fpDiff(trFp, S.trFixFp) < 3.5, miss = ev.cards.filter(c => !c.gift || c.parsed === false).length;
          if (again && (closedByUser('trialCoPilot') || miss >= S.trBestMiss)) return false; // 没认得更全就不动已经弹出来的
          return !(trialKey(ev) === S.lastTrialKey && closedByUser('trialCoPilot'));
        },
      });
      if (!S.on || S.pausedByHeld || !P.autoDetectTrial || token !== generation) return;
      if (!r.ok) {
        if (!S.trLastFailFp || fpDiff(trFp, S.trLastFailFp) >= 3.5) { S.trLastFailFp = trFp; S.trRetryCount = 1; }
        else S.trRetryCount++;
        if (!old && S.trRetryCount >= 2 && !r.none) recordFailNotice(
          r.ocrErr ? T('关底苦难文字读取失败', 'Boss Trials OCR failed') : T('检测到关底苦难但仅读出部分卡片', 'Boss Trials partially read'),
          r.ocrErr ? T('系统文字识别异常或截图被拦截', 'OCR engine returned error') : T('请检查是否被遮挡或窗口分辨率过低', 'Check occlusion or resolution')
        );
        return;
      }
      const ev = r.ev;
      S.inShopNow = false;
      S.trRetryCount = 0; S.trLastFailFp = null; S.lastFailText = '';
      const trKey = trialKey(ev);
      if (old && trialSame(ev.cards, old.cards)) {
        if (ev.missing && S.trFixN < 2) S.trFixN++; // 没认全的再读两次
        else { old.fps.push(trFp); if (old.fps.length > 12) old.fps.shift(); }
        if (ev.missing < old.miss) { old.miss = S.trBestMiss = ev.missing; old.cards = ev.cards; S.lastTrialKey = trKey; }
        return;
      }
      // R269：有没看清的就隔一会儿自动再认，最多再认两次（以前认一次就不再认了）
      const same = S.trFixFp && fpDiff(trFp, S.trFixFp) < 3.5;
      if (!same) { S.trFixFp = trFp; S.trFixN = 0; S.trBestMiss = 99; }
      if (ev.missing && S.trFixN < 2) { S.trFixN++; S.lastTrFp = null; } else S.lastTrFp = trFp;
      const worse = ev.missing >= S.trBestMiss; S.trBestMiss = Math.min(S.trBestMiss, ev.missing);
      if (same && worse && S.lastTrialKey) return;
      if (trKey === S.lastTrialKey && (B()?.activeRefKind?.() === 'trialCoPilot' || closedByUser('trialCoPilot'))) return;
      S.closed = null;
      S.lastTrialKey = trKey; S.trOk = { cards: ev.cards, miss: ev.missing, fps: ev.missing ? [] : [trFp] };
      S.autoPanel = 'trialCoPilot'; S.leaveStreak = 0; S.shopVisit = null;
      pushLog(T(`检测到关底苦难 → ${ev.summary}`, `Boss Trials detected → ${ev.summary}`), 'ok');
      setMsg(T(`已自动综合苦难与饰品算出推荐：${ev.summary}。`, `Calculated Boss Trials & Gifts: ${ev.summary}.`), false);
      updateLiveBar();
      refreshPanel();
    } catch (err) {
      recordFailNotice(T('关底苦难识别异常', 'Boss Trials scan error'), (window.MD_ERR_TEXT?.(err) || ''));
    } finally { window.MD_SCAN_BAR?.end('trial'); S.ocrBusy = false; S.busyStage = ''; updateLiveBar(); }
  }

  // R261：手动一键「算当前苦难」（自动识别已开直接读实时流，未开则单次截屏，两种情况都能 1 秒出结果）
  // 手动点一次时取当前游戏画面：自动识别开着就用它的画面，没开就截一张
  async function currentShot() {
    if (S.on && !S.pausedByHeld && S.video && S.video.videoWidth >= 480) return { src: S.video, vp: detectVideoViewport(S.video) };
    const g = await window.MD_WINDOW?.grabFrame?.();
    if (!g?.ok || !g.b64) return { err: g?.error || T('未能截取游戏画面（请使用无边框或窗口模式）', 'Failed to capture game screen') };
    const img = await new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im); im.onerror = () => rej(new Error('image decode failed'));
      im.src = 'data:image/jpeg;base64,' + g.b64;
    });
    const c = S.tbCanvas || (S.tbCanvas = document.createElement('canvas'));
    c.width = 16; c.height = 64;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, img.width * 0.25, 0, img.width * 0.5, Math.min(64, img.height), 0, 0, 16, 64);
    return { src: img, vp: computeViewport(img.width, img.height, false, detectUniformTitlebarH(relight(x.getImageData(0, 0, 16, 64).data), 16, 64)) };
  }

  // R272（用户要求）：手动认一次问号事件。先读右边选项那一块，没认出再把范围放大读一遍
  async function scanEventOnce(nav) {
    if (S.ocrBusy) return null;
    const gone = (typeof nav === 'function' && nav) || B()?.navMark?.() || (() => false); // R301：等结果时玩家去看别的了，就不弹
    const none = msg => { if (!gone()) B()?.openEmptyEvent?.(msg); return null; };
    if (!window.MD_WINDOW?.ocrRoi || !B()?.matchEventLines) return none(T('这个功能只有电脑版能用', 'Desktop version only'));
    S.ocrBusy = true; S.busyStage = 'event';
    window.MD_SCAN_BAR?.start('event');
    updateLiveBar();
    try {
      const shot = await currentShot();
      if (!shot.src || !shot.vp) return none(shot.err || T('未找到游戏窗口，请先打开《边狱巴士》', 'Limbus Company window not found'));
      const { src, vp } = shot;
      for (const [x, y, w, h, W, H] of [[0.52, 0.21, 0.33, 0.50, 480, 400], [0.52, 0.21, 0.33, 0.50, 960, 800], [0.42, 0.08, 0.57, 0.86, 1090, 926]]) {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
        g.drawImage(src, vp.ox + vp.vw * x, vp.oy + vp.vh * y, vp.vw * w, vp.vh * h, 0, 0, W, H);
        const r = await window.MD_WINDOW.ocrRoi(c.toDataURL('image/jpeg', 0.92).replace(/^data:image\/jpeg;base64,/, ''), { invert: 'none', lang: 'both' }).catch(() => null);
        const best = [r?.lines, r?.enLines].filter(l => Array.isArray(l) && l.length).map(l => B().matchEventLines(l, W, H))
          .filter(m => { const e = m?.events?.[0]; return e && (e.matchedCount >= 2 || e.score >= 1.35); })
          .sort((a, b) => b.events[0].score - a.events[0].score)[0];
        if (best) {
          S.lastFailText = '';
          if (gone()) return best;
          await B().openMatchedEvent(best);
          pushLog(T(`手动认问号事件 → ${best.events[0].title || best.events[0].pack || '已认出'}`, 'Manual ? Event scan done'), 'ok');
          refreshPanel();
          return best;
        }
      }
      return none(T('没认出问号事件。等选项全部显示出来、别让悬浮窗挡住选项，再点一次', 'No ? Event found. Wait until all choices show, keep this window off them, then retry'));
    } catch (err) {
      return none(T('认问号事件失败：', '? Event scan failed: ') + (window.MD_ERR_TEXT?.(err) || ''));
    } finally { window.MD_SCAN_BAR?.end('event'); S.ocrBusy = false; S.busyStage = ''; updateLiveBar(); }
  }

  async function scanTrialOnce(nav) {
    if (!window.MD_WINDOW?.ocrRoi) {
      B()?.openEmptyTrial?.(T('认苦难请用电脑版', 'Use the desktop app'));
      return null;
    }
    if (S.ocrBusy) return null;
    const gone = (typeof nav === 'function' && nav) || B()?.navMark?.() || (() => false), empty = msg => { if (!gone()) B()?.openEmptyTrial?.(msg); };
    S.ocrBusy = true; S.busyStage = 'trial';
    updateLiveBar();
    try {
      let src = null, vp = null, layout = 4;
      if (S.on && !S.pausedByHeld && S.video && S.video.videoWidth >= 480) {
        src = S.video;
        vp = detectVideoViewport(S.video);
      } else if (window.MD_WINDOW?.grabFrame) {
        const g = await window.MD_WINDOW.grabFrame();
        if (!g?.ok || !g.b64) {
          empty(g?.error || T('未能截取游戏画面（请使用无边框或窗口模式）', 'Failed to capture game screen'));
          return null;
        }
        const img = await new Promise((res, rej) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = () => rej(new Error('image decode failed'));
          im.src = 'data:image/jpeg;base64,' + g.b64;
        });
        src = img;
        const tbC = S.tbCanvas || (S.tbCanvas = document.createElement('canvas'));
        tbC.width = 16; tbC.height = 64;
        const tbCtx = tbC.getContext('2d', { willReadFrequently: true });
        tbCtx.drawImage(img, img.width * 0.25, 0, img.width * 0.5, Math.min(64, img.height), 0, 0, 16, 64);
        const tbH = detectUniformTitlebarH(relight(tbCtx.getImageData(0, 0, 16, 64).data), 16, 64);
        vp = computeViewport(img.width, img.height, false, tbH);
      }
      if (!src || !vp) {
        empty(T('未找到游戏窗口，请先打开《边狱巴士》（推荐 16:9 无边框窗口）', 'Limbus Company window not found'));
        return null;
      }
      // 顺手用 192×108 动态梳状定位器精确锁定每张卡片位置
      const c192 = S.trProbe192 || (S.trProbe192 = document.createElement('canvas'));
      c192.width = 192; c192.height = 108;
      const ctx192 = c192.getContext('2d', { willReadFrequently: true });
      ctx192.drawImage(src, vp.ox, vp.oy, vp.vw, vp.vh, 0, 0, 192, 108);
      const det = locateTrialCards192(relight(ctx192.getImageData(0, 0, 192, 108).data));
      const r = await runTrialOcrOnSource(src, vp, det.isTrial ? det : defaultTrialLoc(4), { manual: true, shouldOpen: () => !gone() });
      if (!r.ok) {
        empty(
          det.isTrial
            ? T('已检测到关底苦难页，但文字未能完整读出（请确认画面无遮挡且分辨率 ≥ 1280×720）', 'Boss Trials detected, but text could not be read cleanly')
            : T('当前画面未检测到关底苦难选择页（请在进入关底 3～4 张苦难界面后再点「算苦难」，或开启「自动识别」）', 'Not on Boss Clear Reward screen — open the 3–4 trials screen and retry')
        );
        return null;
      }
      S.lastFailText = '';
      pushLog(T(`手动算苦难 → ${r.ev.summary}`, `Manual Boss Trials → ${r.ev.summary}`), 'ok');
      refreshPanel();
      return r.ev;
    } catch (err) {
      empty(T('算苦难失败：', 'Trial scan failed: ') + (window.MD_ERR_TEXT?.(err) || ''));
      return null;
    } finally { window.MD_SCAN_BAR?.end('trial'); S.ocrBusy = false; S.busyStage = ''; updateLiveBar(); }
  }

  // 全画面缩到 96×54 后，小金币的金色边缘会与深色背景混合。
  // 仅在离开按钮明显且不是问号事件时，用小区域复查经费金币，不额外启动 OCR。
  function shopCoinVisible(v,vp,probe){
    if(probe.redLeave<0.22 || probe.isEvent)return false;
    const c=S.coinCanvas || (S.coinCanvas=document.createElement('canvas'));
    if(c.width!==48){c.width=48;c.height=30;}
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(v,vp.ox+vp.vw*.409,vp.oy+vp.vh*.166,vp.vw*.045,vp.vh*.052,0,0,48,30);
    const px=relight(ctx.getImageData(0,0,48,30).data);
    let hits=0;
    for(let i=0;i<px.length;i+=4){
      if(px[i]>145&&px[i+1]>95&&px[i+2]<90&&px[i]-px[i+2]>60)hits++;
    }
    return hits>=80 && hits<=560;
  }

  // 换货后整排平均亮度可能不变。每格单独比较图标，多格变化才判定为换货。
  function shelfIcons(v,vp){
    const c=S.shelfCanvas || (S.shelfCanvas=document.createElement('canvas'));
    if(c.width!==96){c.width=96;c.height=48;}
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(v,vp.ox+vp.vw*822/1920,vp.oy+vp.vh*322/1080,vp.vw*921/1920,vp.vh*460/1080,0,0,96,48);
    return ctx.getImageData(0,0,96,48).data;
  }
  // R259：逐格统计货架 8 格里有多少格发生明显变化（买单件只变 1 格，点「刷新/关键词刷新」整排同时变 >=3 格）
  function shelfDiffCount(a, b, min = 14) {
    if (!a || !b) return 0;
    let changed = 0;
    for (let cell = 0; cell < 8; cell++) {
      let hits = 0;
      for (let y = 3; y < 13; y++) for (let x = 7; x < 17; x++) {
        const i = 4 * ((y + (cell >= 4 ? 24 : 0)) * 96 + x + (cell % 4) * 24);
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 85) hits++;
      }
      if (hits >= min) changed++;
    }
    return changed;
  }
  async function shopPng(v, vp) {
    const c = S.shopCanvas || (S.shopCanvas = document.createElement('canvas')), h = Math.min(1080, Math.round(vp.vh)), w = Math.round(vp.vw * h / vp.vh);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    c.getContext('2d').drawImage(v, vp.ox, vp.oy, vp.vw, vp.vh, 0, 0, w, h);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    return blob && new Uint8Array(await blob.arrayBuffer());
  }
  // R311：货架换新、停稳后，把手上的这一帧直接拿去认；认不出再试一次，还不行才提示点“重扫”
  async function shelfRefresh(vis, icons, still, now, v, vp) {
    if (vis.scanning) return;
    S.shelfMove = true;
    if (vis.tries >= 2) { S.shelfMove = false; B()?.shopStale?.(true); return; }
    const open = B()?.activeRefKind?.();
    if ((open && open !== 'giftScan') || typing()) return;
    if (!still || !vis.staleAt) { vis.staleAt = now; return; }
    B()?.shopStale?.('busy'); // R313：看到换货就先走进度条
    if (now - vis.staleAt < 300) return;
    vis.scanning = true; S.shelfMove = false;
    const before = vis.icons; let ok = false;
    try {
      const png = await shopPng(v, vp);
      if (S.on && S.shopVisit === vis && png) ok = await B()?.refreshShop?.(png);
    } catch {}
    vis.scanning = false; vis.staleAt = 0;
    if (S.shopVisit !== vis) return;
    if (ok) { vis.icons = icons; vis.item = B()?.shopItem?.(); vis.tries = 0; S.closed = null; S.autoPanel = 'giftScan'; S.leaveStreak = 0; pushLog(T('商店刷新了 → 已重新认', 'Shop refreshed → rescanned'), 'ok'); refreshPanel(); }
    else { vis.icons = before; vis.tries = (vis.tries || 0) + 1; }
  }
  function maybeAutoScanShop(shopFp, v, vp) {
    if (!P.autoScanShop || !B()?.canAutoScanShop?.()) return;
    const now = Date.now();
    const icons = shelfIcons(v, vp);
    // R273：买东西、弹确认框、去强化合成再回来，都不重认。
    // R311（用户 2027-01-01 定）：刷新 / 关键词刷新后自动重认（开关 shopRefresh，默认开）：至少三格换了、停稳约半秒就认，直接用手上的游戏画面，不藏窗口
    if (!S.shopVisit && S.autoPanel === 'giftScan' && B()?.activeRefKind?.() === 'giftScan') S.shopVisit = { floor: S.current, seen: now, icons, item: B()?.shopItem?.(), staleAt: 0 };
    const vis = S.shopVisit;
    if (vis && (!vis.floor || !S.current || vis.floor === S.current) && (now - vis.seen < 90000 || shelfDiffCount(icons, vis.icons) <= 4)) {
      vis.seen = now; vis.floor = vis.floor || S.current;
      if (S.closed?.kind === 'giftScan') vis.closed = true;
      const item = B()?.shopItem?.();
      if (item !== vis.item) { vis.item = item; vis.icons = icons; vis.staleAt = 0; vis.closed = false; }
      if (!S.inShopNow) {
        S.inShopNow = true;
        // 暂时离开后回来：把刚才那份结果放回来，不重新认
        if (!vis.closed && !B()?.activeRefKind?.() && !userBusy() && B()?.reopenShop?.()) { S.closed = null; S.autoPanel = 'giftScan'; S.leaveStreak = 0; }
      }
      // R311：深色图标换货时一格只差 14–20 个点，门槛放到 10；鼠标停在一格上只亮一格，所以两格起才算换货
      const auto = P.shopRefresh, lim = auto ? 10 : 14, still = S.prevShopIcons && shelfDiffCount(icons, S.prevShopIcons, lim) === 0, d = shelfDiffCount(icons, vis.icons, lim);
      S.prevShopIcons = S.lastIcons = S.keepIcons = icons; S.lastShopFp = shopFp;
      if (d >= 2 && auto && !vis.closed) { shelfRefresh(vis, icons, still, now, v, vp); return; }
      S.shelfMove = false;
      if (d <= 2) { if (still) vis.icons = icons; vis.staleAt = 0; vis.tries = 0; if (!vis.scanning) B()?.shopStale?.(false); }
      else if (still) { vis.staleAt = vis.staleAt || now; if (now - vis.staleAt >= 3000) {
          B()?.shopStale?.(true);
        } }
      return;
    }
    if (vis) { S.shopVisit = null; S.inShopNow = false; }
    // 1) 刚进商店：自动识别 1 次
    if (!S.inShopNow) {
      if (now - S.lastShopScanAt < 2500) return;
      // 还是刚才那一排货，而且玩家自己关掉了：不再弹
      if (closedByUser('giftScan') && S.keepIcons && shelfDiffCount(icons, S.keepIcons) <= 2) {
        S.inShopNow = true; S.lastIcons = icons; S.prevShopIcons = icons; S.lastShopFp = shopFp;
        return;
      }
      if (userBusy()) return;
      S.inShopNow = true;
      S.lastIcons = icons;
      S.prevShopIcons = icons;
      S.lastShopFp = shopFp;
      S.lastShopScanAt = now;
      S.busyStage = 'shop';
      updateLiveBar();
      clearTimeout(S.shopScanTimer);
      S.shopScanTimer = setTimeout(() => {
        S.busyStage = '';
        if (!S.on || !P.autoScanShop || !S.inShopNow || S.pausedByHeld) { updateLiveBar(); return; }
        if (userBusy() || !B()?.triggerShopScan?.({ auto: true, idle: !userReading() })) { S.inShopNow = false; updateLiveBar(); return; }
        S.closed = null; S.keepIcons = icons;
        S.autoPanel = 'giftScan'; S.leaveStreak = 0; S.lastFailText = '';
        pushLog(T('检测到进入商店 → 已自动生成推荐购买列表', 'Shop entered → auto-generated buy recommendations'), 'ok');
        setMsg(T('已自动识别商店货架，顶部已列出本队推荐购买。', 'Shop shelves scanned — see recommended buys.'), false);
        updateLiveBar();
        refreshPanel();
      }, 340);
      return;
    }

    // 2) 已在商店内：买单件/连买（仅变 1~2 格）静默吸收为新基线、绝不重扫；只有点「刷新/关键词刷新」（>=3 格同时换新图且动画停稳）才重扫
    const diffFromLast = shelfDiffCount(icons, S.lastIcons);
    const diffFromPrev = shelfDiffCount(icons, S.prevShopIcons);
    S.prevShopIcons = icons;
    if (diffFromLast === 0) return;
    if (diffFromLast <= 2) {
      if (diffFromPrev === 0) { S.lastIcons = icons; S.keepIcons = icons; S.lastShopFp = shopFp; }
      return;
    }
    // diffFromLast >= 3：等待刷新动画停稳（连续两帧一致）且满足冷却后再重扫 1 次
    if (diffFromPrev > 0 || now - S.lastShopScanAt < 2200 || userBusy()) return;
    S.lastIcons = icons;
    S.lastShopFp = shopFp;
    S.lastShopScanAt = now;
    clearTimeout(S.shopScanTimer);
    S.shopScanTimer = setTimeout(() => {
      if (!S.on || !P.autoScanShop || !S.inShopNow || S.pausedByHeld) return;
      if (B()?.triggerShopScan?.({ auto: true, idle: !userReading() })) {
        S.closed = null; S.keepIcons = icons; S.autoPanel = 'giftScan'; S.leaveStreak = 0;
        pushLog(T('检测到商店刷新货架 → 已重新生成推荐购买列表', 'Shop refreshed → updated recommended buy list'), 'ok');
        setMsg(T('检测到你刷新了商店货架，已自动更新推荐购买清单。', 'Shop refresh detected — updated buy list.'), false);
        refreshPanel();
      }
    }, 320);
  }

  // R297：五张卡分开比。每张取 9×12 格的亮度和两路颜色，去掉整体明暗后看图案像不像，允许晃动一格。
  // 实测：同一张变亮 / 放大 / 平移 / 歪 3 度都 ≥.69，换一批 ≤.58
  const PK_W = 45, PK_H = 12, PK_SAME = 0.63;
  function packSig(v, vp) {
    const c = S.packFpCanvas || (S.packFpCanvas = document.createElement('canvas'));
    if (c.width !== PK_W) { c.width = PK_W; c.height = PK_H; }
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(v, vp.ox + vp.vw * 0.08, vp.oy + vp.vh * 0.25, vp.vw * 0.825, vp.vh * 0.47, 0, 0, PK_W, PK_H);
    const p = ctx.getImageData(0, 0, PK_W, PK_H).data;
    return Array.from({ length: 5 }, (_, n) => {
      const o = [[], [], []];
      for (let y = 0; y < PK_H; y++) for (let x = 0; x < 9; x++) {
        const k = (y * PK_W + n * 9 + x) * 4, r = p[k], g = p[k + 1], b = p[k + 2];
        o[0].push(r * 0.3 + g * 0.59 + b * 0.11); o[1].push(r - g); o[2].push(b - g);
      }
      return o;
    });
  }
  function packSim(a, b) {
    let best = -1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      let t = 0;
      for (let k = 0; k < 3; k++) {
        let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0;
        for (let y = 1; y < PK_H - 1; y++) for (let x = 1; x < 8; x++) {
          const u = a[k][y * 9 + x], w = b[k][(y + dy) * 9 + x + dx];
          n++; sa += u; sb += w; aa += u * u; bb += w * w; ab += u * w;
        }
        const va = aa / n - (sa / n) ** 2, vb = bb / n - (sb / n) ** 2;
        t += (ab / n - sa * sb / n / n) / Math.sqrt((va + 1) * (vb + 1)) * (k ? 0.7 : 1);
      }
      best = Math.max(best, t / 2.4);
    }
    return best;
  }
  const packStill = (a, b) => a.every((c, i) => c[0].reduce((s, x, k) => s + Math.abs(x - b[i][0][k]), 0) / c[0].length < 6);
  const packBlank = c => { const m = c[0].reduce((s, x) => s + x, 0) / c[0].length; return Math.sqrt(c[0].reduce((s, x) => s + (x - m) ** 2, 0) / c[0].length) < 9; };
  // seen＝这一批每张卡见过的样子（平时、被说明框挡住时……）。真换了一批才返回 true
  function packSwapped(sig, seen) {
    if (!seen) return true;
    const shown = sig.map((c, i) => i).filter(i => !packBlank(sig[i])), changed = shown.filter(i => !seen[i].some(o => packSim(sig[i], o) >= PK_SAME));
    return shown.length > 0 && changed.length >= Math.max(2, Math.min(3, shown.length));
  }
  function packRemember(sig, seen) {
    sig.forEach((c, i) => { if (!packBlank(c) && !seen[i].some(o => packSim(c, o) >= 0.9)) { seen[i].push(c); if (seen[i].length > 8) seen[i].splice(1, 1); } });
  }

  // R252/R254：选包页点「刷新 / 关键词刷新」后自动重认；鼠标停在卡上不算（R297）
  function checkPackRefresh(v, vp, floorHint) {
    if (!P.autoScanPack || S.pausedByHeld || !B()?.canAutoScanPack?.()) return;
    const sig = packSig(v, vp), prev = S.prevPackFp;
    S.prevPackFp = sig;
    if (!prev || !packStill(sig, prev)) return; // 还在动
    const keep = () => { S.lastScannedPackFp = S.keepPackFp = sig.map(c => [c]); };
    // 首次进入选包页时记住这一批（首次扫描已由 stepFrame 触发；若当时没扫过则允许补扫一次）
    if (!S.lastScannedPackFp) {
      const fresh = Date.now() - S.lastPackScanAt < 6000;
      // 刚认过，或玩家自己关掉了同一批卡包：只记住画面；否则一直等到能弹为止
      if (fresh || (closedByUser('screenScan') && S.keepPackFp && !packSwapped(sig, S.keepPackFp))) { keep(); return; }
      if (!userBusy() && B()?.triggerPackScan?.({ auto: true, idle: !userReading(), floor: floorHint || S.pending || S.current })) {
        keep(); S.closed = null;
        S.lastPackScanAt = Date.now();
        S.autoPanel = 'screenScan'; S.leaveStreak = 0;
        pushLog(T(`已自动识别${floorHint ? `第 ${floorHint} 层` : '当前'} 5 张卡包`, `Auto-scanned ${floorHint ? `F${floorHint} ` : ''}theme packs`), 'ok');
        refreshPanel();
      }
      return;
    }
    const now = Date.now();
    if (now - S.lastPackScanAt < 2200) return;
    if (!packSwapped(sig, S.lastScannedPackFp)) { packRemember(sig, S.lastScannedPackFp); return; }
    if (userBusy()) return;
    if (B()?.triggerPackScan?.({ auto: true, idle: !userReading(), refresh: true, floor: floorHint || S.pending || S.current })) {
      keep(); S.lastPackScanAt = now; // 认出来确实不一样，才由 onPackShown 弹出并记一笔
    }
  }
  function onPackShown() {
    S.closed = null; S.autoPanel = 'screenScan'; S.leaveStreak = 0;
    pushLog(T('↻ 卡包刷新了 → 已重新识别', '↻ Packs refreshed → re-scanned'), 'ok');
    setMsg(T('卡包刷新了，已重新识别。', 'Packs refreshed — re-scanned.'), false);
    refreshPanel();
  }

  // R254/R260：离开事件 / 商店 / 选包 / 苦难页后，自动收起自动弹出的面板并返回当前楼层卡包页
  function maybeAutoReturn(inPack, inEv, inShop, inTrial) {
    if (!S.autoPanel) { S.apPrev = ''; return; }
    const activeKind = B()?.activeRefKind?.() || '';
    // R263：识别要几秒，结果面板还没弹出来时先等着，否则慢电脑上面板会一直留着不收
    if (S.apPrev !== S.autoPanel) { S.apPrev = S.autoPanel; S.apAt = Date.now(); S.apSeen = false; }
    if (activeKind === S.autoPanel) S.apSeen = true;
    if (!activeKind && !S.apSeen && Date.now() - S.apAt < 20000) return;
    if (activeKind !== S.autoPanel) {
      if (!activeKind && S.apSeen) S.closed = { kind: S.autoPanel, at: Date.now() };
      S.autoPanel = ''; S.leaveStreak = 0; return;
    }
    if (!P.autoReturnPack) return;
    const stillIn = (S.autoPanel === 'eventCoPilot' && inEv)
      || (S.autoPanel === 'giftScan' && inShop)
      || (S.autoPanel === 'screenScan' && inPack)
      || (S.autoPanel === 'trialCoPilot' && inTrial);
    if (stillIn) { S.leaveStreak = 0; return; }
    if (!S.leaveStreak) S.leaveAt = Date.now();
    S.leaveStreak++;
    // R309（用户 2027-01-01）：真离开了约 1 秒就收。商店里弹窗口（强化、确认框）时“离开”按钮只是变暗，算还在商店，走不到这里
    const need = inPack || inEv || inShop || S.autoPanel !== 'eventCoPilot' ? 450 : 900;
    if (S.leaveStreak >= 2 && Date.now() - S.leaveAt >= need && !userHolding()) {
      const prev = S.autoPanel;
      S.autoPanel = ''; S.leaveStreak = 0;
      if (B()?.autoReturnToPacks?.()) {
        const lbl = prev === 'eventCoPilot' ? T('问号事件', '? Event') : prev === 'giftScan' ? T('商店', 'Shop') : prev === 'trialCoPilot' ? T('关底苦难', 'Boss Trials') : T('选包页', 'Pack Select');
        pushLog(T(`已离开${lbl} → 自动返回卡包页`, `Left ${lbl} → returned to Packs`), '');
        refreshPanel();
      }
    }
  }

  function sampleOnce() {
    if (!S.on || S.pausedByHeld) return;
    const v = S.video;
    const track = S.stream?.getVideoTracks?.()[0];
    if (!v || !track || track.readyState !== 'live' || !v.videoWidth || v.readyState < 2) {
      handleLostStream();
      return;
    }
    keepWarm();
    const vp = detectVideoViewport(v);
    if (!vp) { scheduleNextTick(); return; }
    measureLight(v, vp);
    ensureCanvases();

    // 1) 仅当「自动跟层」或「自动认卡包」开启时，才检测顶部选包标题（两者都关时零开销跳过）
    const needPackTrack = P.autoFloor || P.autoScanPack;
    let titleRes = { floor: 0, best: 999, margin: 0, energy: 0 };
    let titleRgba = null;
    let flanksOk = false;
    if (needPackTrack) {
      const tCtx = S.titleCanvas.getContext('2d', { willReadFrequently: true });
      tCtx.drawImage(
        v,
        vp.ox + vp.vw * (TX / W), vp.oy + vp.vh * (TY / H),
        vp.vw * (TW / W), vp.vh * (TH / H),
        0, 0, TW, TH
      );
      titleRgba = relight(tCtx.getImageData(0, 0, TW, TH).data);
      titleRes = identifyTitleRgba(titleRgba);
      // R254：如果标题两侧不是深暗背景（如时间杀人魔亮金色齿轮战场），直接屏蔽选包识别与标题 OCR
      flanksOk = (titleRes.floor > 0 || titleRes.energy >= 6500) ? packFlanksDark(v, vp) >= 0.50 : false;
      if (!flanksOk) {
        titleRes.floor = 0;
        if (titleRes.energy >= 5000) titleRes.energy = 0;
        S.ocrPackConfirmed = false;
      }
    } else {
      S.ocrPackConfirmed = false; S.pending = 0; S.lastNum = 0; S.streak = 0;
    }

    const inConfirmedPack = needPackTrack && flanksOk && (titleRes.floor > 0 || S.ocrPackConfirmed);
    if (inConfirmedPack || S.pending) { S.inShopNow = false; S.shopVisit = null; S.lastEvFp = null; S.lastTrFp = null; }
    // R254：仅在真正确认选包页且开启「自动认卡包」时才监听「刷新」更换 5 张卡包
    if (inConfirmedPack) {
      if (P.autoScanPack) checkPackRefresh(v, vp, titleRes.floor || S.pending || S.current);
      maybeAutoReturn(true, false, false, false);
    } else if (!flanksOk || titleRes.energy < 4000) {
      S.lastScannedPackFp = null; S.prevPackFp = null; S.ocrPackConfirmed = false;
    }
    const needsOcr = needPackTrack && flanksOk && titleRes.floor === 0 && titleRes.energy >= 6500 && window.MD_WINDOW?.ocrRoi;
    if (!needsOcr) {
      titleEpoch++; titleCache=null; S.titleAttempt=null;
    } else {
      // 聚焦数字区域，避免背景火光微动打断 OCR 计数
      const changed=(prev)=>{
        if (!prev) return true;
        let diff=0;
        for(let y=1;y<TH-1;y++)for(let x=14;x<TW-14;x++){
          const k=(y*TW+x)*4;
          diff+=Math.abs(prev[k+1]-titleRgba[k+1]);
        }
        return diff>9*(TW-28)*(TH-2);
      };
      if(changed(S.titleAttempt)){
        titleEpoch++; S.titleAttempt=titleRgba.slice(); titleCache=null;
        S.lastTitleOcrAt=0;
      }
      S.maps=0;
      if(S.pending && titleCache)S.at=(Date.now()-S.t0)/1000;
      if(!titleCache)tryTitleOcr(v,vp,titleRes.energy,titleRgba);
      scheduleNextTick(); return;
    }

    // 2) 非选包画面时，做 96x54 极轻探测 + 黑屏看门狗 +（若在等进地图）核对地图
    let mapOk = false;
    if (titleRes.floor === 0 && titleRes.energy < 5000) {
      const pCtx = S.probeCanvas.getContext('2d', { willReadFrequently: true });
      pCtx.drawImage(v, vp.ox, vp.oy, vp.vw, vp.vh, 0, 0, PW, PH);
      const probe = probeSceneRgba(relight(pCtx.getImageData(0, 0, PW, PH).data));
      // R257：连续 6 帧全纯黑（如切独占全屏 / 最小化恢复导致抓流黑屏），自动重连窗口流并给出明确原因提示
      if (probe.maxLum < 4) {
        if (++S.blackStreak >= 6) {
          S.blackStreak = 0;
          recordFailNotice(T('画面持续纯黑（游戏可能处于独占全屏）', 'Black screen (Exclusive Fullscreen?)'), T('请改「无边框窗口」；正在自动重连…', 'Switch to Borderless; reconnecting…'));
          handleLostStream();
          return;
        }
      } else {
        S.blackStreak = 0;
      }
      const shopSure = P.autoScanShop && (probe.isShop || shopCoinVisible(v, vp, probe));
      // R309：刚才在商店、按钮一直还在（只是变暗）＝弹了窗口，不算离开
      if (shopSure) S.shopHold = true; else if (S.shopHold && probe.dimLeave < 0.16) S.shopHold = false;
      const isShopHit = shopSure;
      if (!shopSure && !S.shopHold && S.shelfFps) { S.shelfFps = S.shelfMove = false; if (!S.trSeenFp) fastFrames(false); }
      const trDet = P.autoDetectTrial ? detectTrialScreen(v, vp, probe) : { isTrial: false, layout: 4, slots: [] };
      // R298：已经认定的苦难页，卡片变亮时别猜成事件
      const isEvHit = P.autoDetectEvent && probe.isEvent && !(S.lastTrialKey && S.trOk);
      const isTrialHit = P.autoDetectTrial && trDet.isTrial; // R301：粗略那道（probe.isTrial）只在战斗画面误报，白白去读字，不用了
      const trLoc = trDet.isTrial ? trDet : defaultTrialLoc(probe.trialLayout);

      // R254/R260：离开事件 / 商店 / 选包 / 苦难页 2 帧后自动回到当前层卡包页
      if (isEvHit || isShopHit || isTrialHit) S.pageNow = { kind: isEvHit ? 'eventCoPilot' : isShopHit ? 'giftScan' : 'trialCoPilot', at: Date.now() };
      else S.pageNow = null;
      maybeAutoReturn(false, isEvHit, isShopHit || S.shopHold, isTrialHit);

      if (!isEvHit && !isShopHit && !isTrialHit && !S.shopHold) checkMapText(v, vp); else S.mapNear = 0;

      // 若玩家直接进了问号事件、商店或关底苦难，说明早已进入该层，自动顺手确认楼层避免卡住
      if (S.pending > 0 && (isEvHit || isShopHit || isTrialHit)) {
        const confirmed = S.pending;
        S.current = confirmed; S.pending = 0; S.maps = 0;
        if (P.autoFloor) {
          B()?.applyFloor?.(confirmed, 'keep');
          pushLog(T(`已确认进入第 ${confirmed} 层`, `Confirmed Floor ${confirmed}`), 'ok');
        }
        updateLiveBar(); refreshPanel();
      }

      if (S.pending > 0) {
        const mCtx = S.mapCanvas.getContext('2d', { willReadFrequently: true });
        mCtx.drawImage(
          v,
          vp.ox + vp.vw * (MX / W), vp.oy + vp.vh * (MY / H),
          vp.vw * (MW / W), vp.vh * (MH / H),
          0, 0, MW, MH
        );
        mapOk = isMapRgba(relight(mCtx.getImageData(0, 0, MW, MH).data));
        const c=S.nodeCanvas || (S.nodeCanvas=document.createElement('canvas'));
        if(c.width!==192){c.width=192;c.height=108;}
        const ctx=c.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(v,vp.ox,vp.oy,vp.vw,vp.vh,0,0,192,108);
        const data=relight(ctx.getImageData(0,0,192,108).data);
        function gold(x,y,w,h){
          let count=0;
          for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
            const k=4*(192*j+i);
            if(data[k]>80&&data[k+1]>48&&data[k]-data[k+2]>30)count++;
          }
          return count;
        }
        const nodeDetail=!isEn() && gold(14,12,28,5)>=7&&gold(148,69,25,10)>=28&&gold(32,88,64,10)>=65&&gold(112,88,44,10)<15;
        const icons=[11,20,29].filter(y=>gold(179,y,8,8)>=2).length;
        mapOk=gold(62,2,65,8)>=10 && (nodeDetail || (mapOk && icons>=2));
      } else if (isEvHit) {
        S.missStreak = 0; S.trSeenFp = null; S.inShopNow = false; S.lastTrFp = null;
        tryEventOcr(v, vp, probe.fpEv);
      } else if (isShopHit) {
        S.missStreak = 0; S.trSeenFp = null; S.lastEvFp = null; S.lastTrFp = null;
        if (P.shopRefresh && !S.shelfFps) { S.shelfFps = true; fastFrames(true); }
        maybeAutoScanShop(probe.fpSh, v, vp);
      } else if (isTrialHit) {
        S.missStreak = 0; S.lastEvFp = null;
        tryTrialOcr(v, vp, probe.fpTr, trLoc);
      } else if (S.shopHold) {
        S.missStreak = 0;
      } else if ((S.trSeenFp = null, S.missStreak++ || (S.missAt = Date.now()), S.missStreak >= 2) && Date.now() - S.missAt >= (S.inShopNow ? 4500 : 2500)) {
        S.inShopNow = false;
        S.lastIcons = null; S.prevShopIcons = null;
        S.lastEvFp = null; S.evRetryCount = 0; S.evLastFailFp = null; S.lastEventKey = '';
        S.lastTrFp = null; S.trRetryCount = 0; S.trLastFailFp = null; S.lastTrialKey = ''; S.trFixFp = null; // R288：离开再回到同一页也重新弹（以前会一直不弹）
      }
    }
    if (!S.trSeenFp && !S.shelfFps) fastFrames(false);

    stepFrame((Date.now() - S.t0) / 1000, titleRes, mapOk);
    scheduleNextTick();
  }

  function releaseStream() {
    invalidateScan(); blockedFloor=0;
    clearTimeout(S.timer); S.timer = 0;
    clearTimeout(S.reconnectTimer); S.reconnectTimer = 0;
    if (S.stream) {
      for (const tr of S.stream.getTracks()) try { tr.stop(); } catch {}
      S.stream = null;
    }
    if (S.video) {
      S.video.pause();
      S.video.srcObject = null;
    }
  }

  function handleLostStream() {
    releaseStream();
    if (!S.on || S.pausedByHeld) return;
    S.waitingGame = true;
    setMsg(T('未检测到运行中的 Limbus Company 窗口，每 5 秒自动重试连接…', 'Limbus Company window not found, retrying every 5s…'), true);
    updateLiveBar();
    refreshPanel();
    S.reconnectTimer = setTimeout(() => { if (S.on && !S.pausedByHeld) connectStream(); }, 5000);
  }

  async function connectStream() {
    if (!S.on || S.pausedByHeld) return;
    const conn = S.conn = (S.conn || 0) + 1;
    try {
      const st = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 2, max: 5 } }, audio: false });
      if (!S.on || S.pausedByHeld || conn !== S.conn) { for (const tr of st.getTracks()) tr.stop(); return; }
      S.stream = st;
      if (!S.video) {
        S.video = document.createElement('video');
        S.video.muted = true; S.video.playsInline = true;
      }
      S.video.srcObject = st;
      st.getVideoTracks()[0].onended = () => { if (S.stream === st) handleLostStream(); };
      await S.video.play();
      S.waitingGame = false;
      setMsg(T('已连上 Limbus Company 窗口，进选包页就会自动跟着换层。', 'Connected to Limbus Company. Enter any Pack Select screen to auto-follow (1 Hz low-power).'), false);
      pushLog(T('已连接 Limbus Company 窗口', 'Connected to Limbus Company'), 'ok');
      updateLiveBar();
      refreshPanel();
      scheduleNextTick();
    } catch {
      if (conn !== S.conn || S.pausedByHeld) return;
      handleLostStream();
    }
  }

  async function startLive() {
    if (!hasDesktopCapture()) {
      setMsg(T('网页预览无法直接读取游戏窗口；自动跟层请在电脑桌面版开启。', 'Browser preview cannot capture game windows. Use the Windows desktop app.'), true);
      refreshPanel();
      return;
    }
    window.MD_OCR_CHECK?.(); // R322：缺中文识别就告诉玩家怎么装
    S.on = true; S.pausedByHeld = false; S.userPause = false; S.t0 = Date.now();
    S.light = []; S.lightTick = 0; S.lutKey = null; S.lut = null;
    // R252：开启跟层时保持 current=0（待实景锁定），避免默认第 1 层导致进第 1 层选包不触发推荐与自动识包
    S.current = 0; S.pending = 0; S.lastAutoScanFloor = 0; S.lastScannedPackFp = null; S.prevPackFp = null;
    S.mapNear = S.mapRead = S.mapPack = S.mapFloor = S.mapTry = 0; S.mapDone = S.shopHold = false; S.manualAt = 0;
    S.lastEventKey = ''; S.lastEvFp = null; S.evLastFailFp = null; S.lastTrialKey = ''; S.lastTrFp = null; S.trFixFp = null; S.trLastFailFp = null; S.closed = null; S.warmAt = 0; S.fastFps = false; // R286：重新打开自动识别，还在同一页也重新认
    S.waitingGame = true;
    setMsg(T('正在连接 Limbus Company 游戏窗口…', 'Connecting to Limbus Company window…'), false);
    updateLiveBar();
    refreshPanel();
    await connectStream();
  }

  function stopAll() {
    S.on = false; S.waitingGame = false; S.pausedByHeld = false; S.userPause = false; S.lastAutoScanFloor = 0; S.inShopNow = false; S.shopVisit = null; S.lastEvFp = null; S.lastTrFp = null; S.lastShopFp = null; S.titleAttempt = null; S.lastTrialKey = ''; S.busyStage = ''; S.lastFailText = ''; S.lastFailAt = 0; S.diag = { cw: 0, ch: 0, vw: 0, vh: 0, tb: 0, warn: '', okText: '' };
    clearTimeout(S.packScanTimer); S.packScanTimer = 0;
    clearTimeout(S.shopScanTimer); S.shopScanTimer = 0;
    releaseStream();
    setMsg(T('自动识别已关。要再开，点右上角的识屏按钮。', 'Auto-Follow is off. Re-enable anytime in Scan → Auto Floor or ⋯ Settings.'), false);
    updateLiveBar();
    refreshPanel();
  }

  function resetProgress() {
    invalidateScan(); blockedFloor=0; S.manualAt=0;
    S.current = 0; S.pending = 0; S.lastNum = 0; S.streak = 0; S.highStreak = 0; S.maps = 0; S.lastAutoScanFloor = 0; S.lastEventKey = ''; S.lastTrialKey = ''; S.lastTrFp = null;
    clearTimeout(S.packScanTimer); S.packScanTimer = 0;
    S.logs = [];
    pushLog(T('已重置跟层记录，等待下一次选包页面', 'Tracker reset — waiting for next Pack Select'), '');
    setMsg(T('已重置，下次进选包页会重新认楼层。', 'Tracker reset. Next Pack Select will re-lock your floor.'), false);
    updateLiveBar();
    refreshPanel();
  }

  // R292：玩家按“暂停”后什么都不自动认，直到自己点“继续”；手动点“认…”照常能用
  function togglePause() {
    if (!S.on) return;
    if (S.held && S.pausedByHeld) { // R298：扫已有饰品占着时按“继续”，直接接回来（以前按了没反应）
      S.userPause = false; S.held = false;
      window.MD_HELD_SCAN?.stop?.();
      if (S.pausedByHeld) { S.pausedByHeld = false; S.waitingGame = true; connectStream(); }
      setMsg('', false); updateLiveBar(); refreshPanel();
      return;
    }
    if (!S.userPause) {
      S.userPause = true; S.pausedByHeld = true;
      S.busyStage = ''; S.waitingGame = false; S.lastFailText = '';
      releaseStream();
      setMsg(T('自动识别已暂停，点“继续”才会再认。', 'Auto recognition paused until you resume.'), false);
    } else {
      S.userPause = false;
      S.closed = null; S.lastTrFp = null; S.trFixFp = null; S.trLastFailFp = null; S.lastTrialKey = ''; S.lastEventKey = '';
      setMsg('', false);
      if (!S.held) { S.pausedByHeld = false; S.waitingGame = true; connectStream(); }
    }
    updateLiveBar();
    refreshPanel();
  }

  // 与 R247 已持有饰品扫描互斥协作（避免同时开两条抓屏流）
  function pauseForHeld() {
    S.held = true;
    if (!S.on || S.pausedByHeld) return;
    S.pausedByHeld = true;
    releaseStream();
    updateLiveBar();
  }
  function resumeAfterHeld() {
    S.held = false;
    if (!S.on || !S.pausedByHeld || S.userPause) return; // 玩家自己按了暂停，扫完也不恢复
    S.pausedByHeld = false;
    connectStream();
    updateLiveBar();
  }

  // ===== 5. 顶部轻量实时状态条（仅在开启时出现） =====
  function updateLiveBar() {
    if (typeof document === 'undefined') return;
    let bar = document.getElementById('r248livebar');
    if (!bar) {
      const host = document.querySelector('#app .toolbar');
      if (!host) return;
      host.insertAdjacentHTML('afterend', '<div id="r248livebar" class="r248livebar" hidden><i class="r248ldot"></i><span class="r248ltxt"></span><button type="button" class="r248lbtn pz" data-r248-pause="1"></button><button type="button" class="r248lbtn" data-r248-open="1"></button><button type="button" class="r248lbtn stop" data-r248-stop="1" title="关闭自动跟层">×</button></div>');
      bar = document.getElementById('r248livebar');
      if (typeof ResizeObserver === 'function') new ResizeObserver(() => window.MD_FLOOR_BRIDGE?.placeTabs?.()).observe(bar); // R319
    }
    if (!S.on) { bar.hidden = true; return; }
    bar.hidden = false;
    const recentFail = S.lastFailText && (Date.now() - S.lastFailAt < 12000);
    const busyMap = {
      trial: T('正在识别关底苦难…', 'Scanning Boss Trials…'),
      event: T('正在识别问号事件…', 'Scanning ? Event…'),
      pack: T('正在识别本层卡包…', 'Scanning Theme Packs…'),
      shop: T('正在识别商店货架…', 'Scanning Shop…'),
    };
    const busyLabel = busyMap[S.busyStage] || '';
    bar.classList.toggle('cand', S.pending > 0 || !!busyLabel || recentFail);
    bar.classList.toggle('fail', !busyLabel && !!recentFail);
    bar.classList.toggle('wait', S.waitingGame || S.pausedByHeld);
    const txt = bar.querySelector('.r248ltxt');
    const btn = bar.querySelector('[data-r248-open]');
    if (btn) btn.textContent = T('详情', 'Panel');
    const pz = bar.querySelector('[data-r248-pause]');
    if (pz) { pz.textContent = S.userPause || S.held ? T('继续', 'Resume') : T('暂停', 'Pause'); pz.title = S.userPause || S.held ? T('继续自动识别', 'Resume auto recognition') : T('先不自动识别，直到你点“继续”', 'Stop auto recognition until you resume'); }
    bar.classList.toggle('paused', !!S.userPause);
    if (S.userPause) txt.innerHTML = T('自动识别 · <b>已暂停</b>', 'Auto Co-Pilot · <b>Paused</b>');
    else if (S.pausedByHeld) txt.innerHTML = T('正在扫已有饰品，自动识别先停一下…', 'Auto-Follow paused for Owned Gift Scan…');
    else if (S.waitingGame) txt.innerHTML = T('自动识别 · <b>等待游戏窗口</b>', 'Auto Co-Pilot · <b>Waiting for game</b>');
    else if (busyLabel) txt.innerHTML = `<b>${esc(busyLabel)}</b>`;
    else if (recentFail) txt.innerHTML = `<b>${esc(S.lastFailText)}</b>`;
    else if (S.pending > 0) txt.innerHTML = T(`自动跟层 · <b>检测到第 ${S.pending} 层选包</b>（进地图确认）`, `Auto-Follow · <b>F${S.pending} Pack Select</b> (confirming on Map)`);
    else if (S.current > 0) txt.innerHTML = S.risky ? T(`第 ${S.current} 层 · <b>${esc(S.risky)}</b>`, `F${S.current} · <b>${esc(S.risky)}</b>`) : T(`自动识别 · <b>第 ${S.current} 层</b>`, `Auto Co-Pilot · <b>Floor ${S.current}</b>`);
    else if (S.diag.warn) txt.innerHTML = T(`自动识别 · <b>${esc(S.diag.warn)}</b>`, `Auto Co-Pilot · <b>${esc(S.diag.warn)}</b>`);
    else txt.innerHTML = T('自动识别已开启 · <b>待命中（选包/事件/商店/苦难）</b>', 'Auto Co-Pilot ON · <b>Standby (Pack/Event/Shop/Trials)</b>');

    // 同步卡包页轻按钮状态
    document.querySelectorAll('.r248inlineBtn').forEach(b => {
      b.classList.toggle('on', S.on);
      b.innerHTML = `<i></i>${S.on ? (S.current ? T(`跟层中 ${S.current}F`, `Follow F${S.current}`) : T('跟层中', 'Following')) : T('自动跟层', 'Auto Floor')}`;
    });

    // R257：小窗口「缩成一条」模式旁边的实时小绿点状态灯（运行中亮绿，选包候选中琥珀色，点击直达设置）
    let sdot = document.getElementById('r257stripdot');
    const unstrip = document.getElementById('r22unstrip');
    if (!sdot && unstrip) {
      unstrip.insertAdjacentHTML('beforebegin', '<button type="button" id="r257stripdot" class="r257stripdot" data-r257-dot="1" hidden aria-label="自动识别状态"><i></i></button>');
      sdot = document.getElementById('r257stripdot');
    }
    if (sdot) {
      sdot.hidden = !S.on;
      sdot.classList.toggle('cand', S.pending > 0 || !!S.busyStage || !!(S.lastFailText && Date.now() - S.lastFailAt < 12000));
      sdot.classList.toggle('wait', S.waitingGame || S.pausedByHeld);
      const onCnt = enabledCoreCount();
      sdot.title = S.userPause
        ? T('自动识别已暂停（点开可以继续）', 'Auto Co-Pilot paused (click to resume)')
        : S.pausedByHeld
        ? T('正在扫已有饰品，自动识别先停一下', 'Paused for Owned Scan')
        : S.waitingGame
        ? T('自动识别等待游戏窗口（点击查看）', 'Waiting for Limbus window (click)')
        : S.busyStage
        ? T('正在识别当前游戏画面…', 'Scanning current game screen…')
        : S.pending > 0
        ? T(`自动识别运行中 · 检测到第 ${S.pending} 层选包（点击打开设置）`, `Auto Co-Pilot · F${S.pending} Pack Select`)
        : T(`自动识别运行中（${onCnt}/5 项已开${S.current ? ` · 第 ${S.current} 层` : ''}）· 遇到选包/事件/商店/苦难会自动弹出`, `Auto Co-Pilot ON (${onCnt}/5${S.current ? ` · F${S.current}` : ''}) · Auto-expands on Pack/Event/Shop/Trials`);
    }
  }

  // ===== 6. 极简模块化自动识别控制面板（R255/R260） =====
  const CORE_KEYS = ['autoFloor', 'autoScanPack', 'autoDetectEvent', 'autoScanShop', 'autoDetectTrial'];
  function enabledCoreCount() { return CORE_KEYS.filter(k => !!P[k]).length; }

  function renderPanel(container) {
    rootEl = container;
    const desktop = hasDesktopCapture();
    const onCnt = enabledCoreCount();
    const pillCls = S.on && !S.userPause ? (S.pending > 0 ? 'cand' : 'live') : '';
    const pillTxt = !S.on
      ? T('未开启', 'Off')
      : S.userPause ? T('已暂停', 'Paused')
      : S.waitingGame ? T('等待游戏窗口', 'Waiting')
      : S.pending > 0 ? T(`检测到 ${S.pending}F 选包`, `F${S.pending} Pack`)
      : T('运行中', 'Running');

    const curLabel = S.pending > 0
      ? (isEn() ? `F${S.current || '?'} → F${S.pending}` : `${S.current || '?'}F → ${S.pending}F`)
      : S.current > 0
      ? (isEn() ? `Floor ${S.current}` : `第 ${S.current} 层`)
      : T('还没认出', 'Standby');

    // R296：一样一行：左边自动开关，右边手动认一次
    const row = (key, title, desc, act, tip) => `
      <div class="r296row${P[key] ? ' on' : ''}">
        <button type="button" class="r248sw" role="switch" data-r248-opt="${key}" aria-checked="${!!P[key]}" aria-label="${esc(title)}"></button>
        <span data-r248-opt="${key}"><b>${esc(title)}</b><small>${esc(desc)}</small></span>
        ${act ? `<button type="button" class="r296once" ${act}${tip ? ` title="${tip}"` : ''}>${T('认一次', 'Scan once')}</button>` : ''}
      </div>`;

    const optRow = (key, title, desc) => `
      <div class="r248opt" data-r248-opt="${key}">
        <span><b>${esc(title)}</b><small>${esc(desc)}</small></span>
        <button type="button" class="r248sw" role="switch" aria-checked="${!!P[key]}" aria-label="${esc(title)}"></button>
      </div>`;

    const logHtml = S.logs.length
      ? S.logs.map(l => `<div class="r248logRow ${l.kind}"><time>${esc(l.time)}</time><span>${esc(l.text)}</span></div>`).join('')
      : `<p class="minor">${T('认出来的东西会记在这里。', 'Detection events will appear here.')}</p>`;

    const statusLine = S.msg
      ? `<div class="r248msg${S.msgWarn ? ' warn' : ''}">${esc(S.msg)}</div>`
      : (onCnt === 0
          ? `<div class="r248msg warn">${T('下面都关着，至少打开一项。', 'All 5 auto modules are off. Enable any module below.')}</div>`
          : '');

    const folds = [...container.querySelectorAll('.r255fold')].map(d => d.open); // 点开关会重画，折叠的开合要留住
    container.innerHTML = `<div class="r248wrap r255wrap">
      <section class="r296top">
        ${S.on ? `<div class="r255toprow">
          <span class="r248pill ${pillCls}"><i></i>${esc(pillTxt)}</span>
          <span class="r255flbadge">${T('楼层', 'Floor')} <b>${esc(curLabel)}</b></span>
          <button type="button" class="r255rst" data-r248="reset" ${!S.current && !S.pending && !S.logs.length ? 'disabled' : ''} title="${T('重新认楼层', 'Reset tracker')}">${T('重置', 'Reset')}</button>
        </div>` : ''}
        <div class="r255mainact">
          ${desktop
            ? (S.on
                ? `<button type="button" class="r248btn${S.userPause ? ' pri' : ''}" data-r248-pause="1">${S.userPause ? T('继续自动识别', 'Resume') : T('暂停', 'Pause')}</button><button type="button" class="r248btn stop" data-r248="stop">${T('关闭自动识别', 'Stop Auto Co-Pilot')}</button>`
                : `<button type="button" class="r248btn pri" data-r248="start" ${onCnt === 0 ? 'disabled' : ''}>${T('开启自动识别', 'Start Auto Co-Pilot')}</button>`)
            : `<button type="button" class="r248btn" disabled>${T('只有电脑版能用', 'Desktop app only')}</button>`}
        </div>
        ${S.on && S.diag.cw && S.diag.warn ? `<div class="r260diag warn"><span>${T('游戏画面', 'Capture')}：<b>${esc(S.diag.warn)}</b></span></div>` : ''}
        ${statusLine}
      </section>

      <section class="r296rows">
        ${row('autoFloor', T('换层', 'Floor'), T('跟着游戏自动换到对应的层', 'Switch floor on Pack & Map'))}
        ${row('autoScanPack', T('卡包', 'Packs'), T('该选哪张', 'Which pack to pick'), 'data-r115-tab="screenScan"', 'Ctrl+Alt+Q')}
        ${row('autoDetectEvent', T('事件', '? Event'), T('每个选项给什么', 'What each choice gives'), 'data-r272-event="1"')}
        ${row('autoScanShop', T('商店', 'Shop'), T('该买哪件', 'What to buy'), 'data-r115-tab="giftScan"', 'Ctrl+Alt+E')}
        ${row('autoDetectTrial', T('苦难', 'Boss Trials'), T('关底选哪几个', 'Which trials to take'), 'data-r261-trial="1"')}
        <div class="r296row held"><span><b>${T('已有饰品', 'Owned Gifts')}</b><small>${T('在游戏饰品列表里滚一遍，记进本局', 'Scroll your owned gifts list to sync')}</small></span><button type="button" class="r296once" data-r247-tab="1">${T('去扫', 'Open')}</button></div>
      </section>

      <details class="r255fold" data-fold="more">
        <summary><span>${T('更多选项', 'More options')}</span><small>${T('一般不用改', 'Defaults OK')}</small></summary>
        <div class="r255foldbody">
        <div class="r255subopt">
          ${optRow('autoGrow', T('出结果时窗口自动调大小', 'Fit the window to results'), T('刚好放下，最多半个屏幕；看完变回原来的大小', 'Just big enough, half the screen at most; then restores your size'))}
          ${optRow('shopRefresh', T('刷新货架后自动再认', 'Auto-rescan on shop refresh'), T('普通刷新、关键词刷新都算；关着就要点“重扫”', 'Off: tap Rescan after a refresh'))}
          ${optRow('autoReturnPack', T('离开后自动回卡包页', 'Auto-return to Packs on exit'), T('结果几秒后收起；你正在看或正在点时不收', 'Closes a few seconds after leaving; never while you are using it'))}
          ${optRow('preSwitch', T('选包时就先换到那一层', 'Preview packs on Pack Select'), T('关掉的话，进了地图才换', 'Off: switch only on Map entry'))}
          ${optRow('respectManual', T('我自己换层时听我的', 'Respect manual floor switches'), T('从你换到的那层接着跟', 'Never overrides manual switches'))}
          ${optRow('autoRecover', T('漏了层或重开时自动接上', 'Catch-up & auto new-run'), T('切出去再回来、重开一局都能接上', 'Recovers skipped floors or F1'))}
        </div>
      </details>

      <details class="r255fold">
        <summary><span>${T('最近识别记录', 'Activity Log')}</span><small>${S.logs.length ? T(`共 ${S.logs.length} 条`, `${S.logs.length} items`) : T('暂无记录', 'Empty')}</small></summary>
        <div class="r255foldbody">
          <div class="r248log">${logHtml}</div>
          <div class="r248meta" style="margin-top:8px">
            <span>${T('几乎不占电脑', '<0.05% idle CPU')}</span>
            <span>${T('建议 1280×720 以上', 'Best at 16:9 · 1280×720+')}</span>
            <span>${T('只看画面，不动鼠标', 'Read-only · No automation')}</span>
          </div>
        </div>
      </details>
    </div>`;

    folds.forEach((o, i) => { const d = container.querySelectorAll('.r255fold')[i]; if (d) d.open = o; });

    if (!container.dataset.r248Bound) {
      container.dataset.r248Bound = '1';
      container.addEventListener('click', onPanelClick);
    }
  }

  function refreshPanel() {
    if (rootEl && document.body?.contains(rootEl) && rootEl.querySelector('.r248wrap')) {
      renderPanel(rootEl);
    }
  }

  function onPanelClick(e) {
    const act = e.target.closest?.('[data-r248]')?.dataset?.r248;
    if (act === 'start') { startLive(); return; }
    if (act === 'stop') { stopAll(); return; }
    if (act === 'reset') { resetProgress(); return; }
    if (act === 'retry-now' || act === 'scan-trial-now') {
      S.lastTrFp = null; S.trRetryCount = 0; S.trLastFailFp = null; S.lastTrOcrAt = 0; S.lastTrialKey = '';
      S.lastEvFp = null; S.evRetryCount = 0; S.evLastFailFp = null; S.lastEvOcrAt = 0; S.lastEventKey = '';
      S.lastFailText = ''; S.lastFailAt = 0;
      if (act === 'scan-trial-now') { scanTrialOnce(); return; }
      setMsg(T('已重置当前画面缓存，正在重新识别…', 'Cleared screen cache, retrying now…'), false);
      updateLiveBar(); refreshPanel();
      if (S.on && !S.pausedByHeld) sampleOnce();
      return;
    }

    const preset = e.target.closest?.('[data-r255-preset]')?.dataset?.r255Preset;
    if (preset) {
      if (preset === 'all') { CORE_KEYS.forEach(k => { P[k] = true; }); P.autoReturnPack = true; }
      else if (preset === 'floorOnly') { P.autoFloor = true; P.autoScanPack = false; P.autoDetectEvent = false; P.autoScanShop = false; P.autoDetectTrial = false; }
      else if (preset === 'none') { CORE_KEYS.forEach(k => { P[k] = false; }); }
      clearTimeout(S.packScanTimer); clearTimeout(S.shopScanTimer);
      S.inShopNow = false; S.lastShopFp = null; S.lastIcons = null; S.lastEvFp = null; S.lastEventKey = ''; S.lastTrFp = null; S.lastTrialKey = '';
      savePrefs(P);
      refreshPanel();
      return;
    }

    const opt = e.target.closest?.('[data-r248-opt]')?.dataset?.r248Opt;
    if (opt && Object.prototype.hasOwnProperty.call(P, opt)) {
      P[opt] = !P[opt];
      if (opt === 'autoScanShop') { clearTimeout(S.shopScanTimer); S.inShopNow = false; S.shopVisit = null; S.lastShopFp = null; S.lastIcons = null; S.prevShopIcons = null; S.lastShopScanAt = 0; }
      if (opt === 'autoDetectEvent') { S.lastEvFp = null; S.evRetryCount = 0; S.evLastFailFp = null; S.lastEvOcrAt = 0; S.lastEventKey = ''; }
      if (opt === 'autoDetectTrial') { S.lastTrFp = null; S.trRetryCount = 0; S.trLastFailFp = null; S.lastTrOcrAt = 0; S.lastTrialKey = ''; }
      if (opt === 'autoScanPack' || opt === 'autoFloor') { clearTimeout(S.packScanTimer); S.lastScannedPackFp = null; S.prevPackFp = null; }
      if (opt === 'respectManual' || opt === 'autoRecover') { blockedFloor = 0; titleCache = null; S.manualAt = 0; }
      savePrefs(P);
      refreshPanel();
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('click', e => {
      if (e.target.closest?.('[data-r248-pause]')) { togglePause(); return; }
      if (e.target.closest?.('[data-r248-stop]')) { stopAll(); return; }
      if (e.target.closest?.('[data-r248-toggle]')) { S.on ? stopAll() : startLive(); return; }
    });
  }

  window.MD_FLOOR_FOLLOW = {
    render: renderPanel,
    start: startLive,
    stop: stopAll,
    reset: resetProgress,
    scanTrialOnce,
    scanEventOnce,
    reopen,
    onManualFloor,
    onPackShown,
    shopTest: () => S.video && shopPng(S.video, detectVideoViewport(S.video)),
    packTest: { sig: packSig, swapped: packSwapped, remember: packRemember, still: packStill },
    pauseForHeld,
    resumeAfterHeld,
    updateLiveBar,
    isOn: () => S.on,
    isPaused: () => !!S.userPause,
    togglePause,
    current: () => S.current,
    prefs: () => ({ ...P }),
    setPref: (k, v) => { if (Object.prototype.hasOwnProperty.call(P, k)) { P[k] = !!v; savePrefs(P); refreshPanel(); } },
  };
})();
