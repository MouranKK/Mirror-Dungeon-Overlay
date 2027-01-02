'use strict';
// R115：识商店饰品（和卡包识屏分开）。图标比对放在后台线程里算，不卡界面；名字用本机 Windows 文字识别复核。
const { Worker, isMainThread, parentPort } = require('node:worker_threads');

if (!isMainThread) {
  const V = require('./gift-visual.cjs');
  let last = null;
  parentPort.on('message', ({ id, op, data, width, height, lines, enLines }) => {
    try {
      if (op === 'look') {
        const im = { data: Buffer.from(data.buffer, data.byteOffset, data.byteLength), width, height };
        last = V.recognizeShop(im);
        const may = last.shop && (last.cells.some(c => c.frame >= 0.55) || (last.rowScore >= 38 && last.cells.length >= 4 && last.cells.some(c => c.frame >= 0.35)));
        parentPort.postMessage({ id, r: { may, cut: last.cutRows || 0, sheet: may ? V.nameSheet(im, last) : null } });
      } else {
        const rZh = V.settle(last, lines || [], enLines || []);
        if (Array.isArray(enLines) && enLines.length) {
          const rEn = V.settle(last, enLines, lines || []);
          const cnt = r => (r.items || []).filter(x => x.kind === 'gift').length;
          parentPort.postMessage({ id, r: (cnt(rEn) > cnt(rZh) || (!rZh.shop && rEn.shop)) ? rEn : rZh });
        } else parentPort.postMessage({ id, r: rZh });
      }
    } catch (e) { parentPort.postMessage({ id, error: String(e && e.message || e) }); }
  });
} else {
  let w = null, seq = 0, idle = null; const wait = new Map();
  const dispose = () => { clearTimeout(idle); const x = w; w = null; for (const p of wait.values()) p.no(Error('已停止')); wait.clear(); if (x) x.terminate(); };
  const call = msg => new Promise((ok, no) => {
    if (!w) { const x = w = new Worker(__filename);
      x.on('message', m => { const p = wait.get(m.id); if (!p) return; wait.delete(m.id); clearTimeout(p.t); m.error ? p.no(Error(m.error)) : p.ok(m.r); });
      x.on('error', e => { if (w === x) { console.error(e); dispose(); } }); }
    clearTimeout(idle); idle = setTimeout(dispose, 5 * 60 * 1000); idle.unref?.();
    const id = ++seq; wait.set(id, { ok, no, t: setTimeout(() => { if (wait.delete(id)) { no(Error('识别超时')); dispose(); } }, 15000) }); w.postMessage({ ...msg, id });
  });
  let busy = Promise.resolve();
  /** img：nativeImage；ocr：ocr-scan.cjs */
  const scan = (img, ocr, nativeImage) => { const job = busy.then(async () => {
    ocr.warm(); const t = Date.now(), { width, height } = img.getSize(), data = img.toBitmap();
    const a = await call({ op: 'look', data, width, height }), t1 = Date.now();
    if (!a.may) return { ok: true, shop: false, items: [], ms: Date.now() - t };
    let lines = [], enLines = [], read = false;
    try { const s = a.sheet, r = await ocr.readPlain(nativeImage.createFromBitmap(Buffer.from(s.data), { width: s.width, height: s.height }).toPNG()); if (r && r.ok) { lines = [].concat(r.lines || []); enLines = [].concat(r.enLines || []); read = true; } } catch (e) { console.warn('名字识别不可用：', e.message); }
    const b = await call({ op: 'settle', lines, enLines });
    if (process.env.MD_OVERLAY_PROFILE) console.log('gift', t1 - t, Date.now() - t1);
    return { ok: true, shop: b.shop, msLook: t1 - t, items: b.shop ? b.items : [], cut: a.cut, read, ms: Date.now() - t };
  }); busy = job.catch(() => {}); return job; };
  module.exports = { scan, dispose };
}
