'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const crypto = require('crypto');

const os = require('os');
const MIRROR_RID = 'MirrorDungeonOverlay';
const MIRROR_DEFAULT_BASE = `https://mirrorchyan.com/api/resources/${MIRROR_RID}/latest`;
const MIRROR_BUY_URL = 'https://mirrorchyan.com/zh/projects?rid=MirrorDungeonOverlay&source=md_overlay_client';
const VALID_CHANNELS = new Set(['cnb', 'mirror', 'github']);

const MC_ERROR_MAP = {
  1001: { code: 'PARAMS_INVALID', retryCnb: true, msg: 'Mirror 酱请求参数无效，请检查版本或改用 CNB 免费更新。' },
  7001: { code: 'KEY_EXPIRED', cdkError: true, retryCnb: true, msg: 'CDK 已过期，请续费或更换 CDK，也可以改用 CNB 免费更新。' },
  7002: { code: 'KEY_INVALID', cdkError: true, retryCnb: true, msg: 'CDK 无效或格式有误，请检查是否多空格或输错字符。' },
  7003: { code: 'RESOURCE_QUOTA_EXHAUSTED', cdkError: true, retryCnb: true, msg: '该 CDK 今日下载次数已达上限，请明日再试或改用 CNB 免费更新。' },
  7004: { code: 'KEY_MISMATCHED', cdkError: true, retryCnb: true, msg: 'CDK 类型与本软件不匹配，请使用适用于镜牢指挥条的 CDK。' },
  7005: { code: 'KEY_BLOCKED', cdkError: true, retryCnb: true, msg: '该 CDK 已被封禁，请联系 Mirror 酱售后或改用 CNB 免费更新。' },
  8001: { code: 'RESOURCE_NOT_FOUND', retryCnb: true, msg: 'Mirror 酱当前平台/通道暂无可用更新，可改用 CNB 免费更新。' },
  8002: { code: 'INVALID_OS', retryCnb: true, msg: '当前系统参数不受支持，请改用 CNB 免费更新。' },
  8003: { code: 'INVALID_ARCH', retryCnb: true, msg: '当前架构参数不受支持，请改用 CNB 免费更新。' },
  8004: { code: 'INVALID_CHANNEL', retryCnb: true, msg: '更新通道参数无效，请改用 CNB 免费更新。' },
  8009: { code: 'TEST_CDK_NO_DOWNLOAD', cdkError: true, retryCnb: true, msg: '流程测试 CDK 不支持实际下载，请换用正式 CDK 或 CNB 免费更新。' }
};

function normalizeVersion(v) {
  return String(v || '').trim().replace(/^v/i, '');
}

function compareVersions(a, b) {
  const splitPre = v => {
    const s = normalizeVersion(v || 0);
    const i = s.indexOf('-');
    return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)];
  };
  const [ac, ap] = splitPre(a);
  const [bc, bp] = splitPre(b);
  const x = ac.split('.').map(n => parseInt(n, 10) || 0);
  const y = bc.split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  if (!ap && bp) return 1;
  if (ap && !bp) return -1;
  if (!ap && !bp) return 0;
  const px = ap.split('.');
  const py = bp.split('.');
  for (let i = 0; i < Math.max(px.length, py.length); i++) {
    const sa = px[i], sb = py[i];
    if (sa === undefined) return -1;
    if (sb === undefined) return 1;
    if (/^\d+$/.test(sa) && /^\d+$/.test(sb)) {
      const na = parseInt(sa, 10), nb = parseInt(sb, 10);
      if (na !== nb) return na > nb ? 1 : -1;
    } else if (sa !== sb) {
      return sa > sb ? 1 : -1;
    }
  }
  return 0;
}

function maskCdk(cdk) {
  const s = String(cdk || '').trim();
  if (!s) return '';
  if (s.length <= 8) return '*'.repeat(s.length);
  return s.slice(0, 4) + '****' + s.slice(-4);
}

function redactSecret(text, extraSecrets = []) {
  let out = String(text || '');
  for (const sec of extraSecrets) {
    const s = String(sec || '').trim();
    if (s.length >= 6) {
      out = out.split(s).join(maskCdk(s));
    }
  }
  out = out.replace(/([?&]cdk=)([^&\s]+)/gi, (_, k, v) => k + (v ? maskCdk(decodeURIComponent(v)) : ''));
  return out;
}

function configFilePath(userDataDir) {
  return path.join(userDataDir, 'updater-config.json');
}

function deriveLocalKey() {
  const identity = `${os.userInfo().username}|${os.homedir()}|${process.env.COMPUTERNAME || os.hostname()}`;
  return crypto.scryptSync(identity, 'MirrorDungeonOverlay-Updater-v1', 32);
}

function encryptCdk(cdk) {
  const s = String(cdk || '').trim();
  if (!s) return { cdkCipher: '', cdkEnc: '', cdkPlain: '' };
  const key = deriveLocalKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(s, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    cdkCipher: `${iv.toString('base64')}.${tag.toString('base64')}.${enc.toString('base64')}`,
    cdkEnc: '',
    cdkPlain: ''
  };
}

function decryptCdk(rawObj, safeStorage) {
  if (!rawObj || typeof rawObj !== 'object') return '';
  if (rawObj.cdkCipher) {
    try {
      const [ivB64, tagB64, dataB64] = String(rawObj.cdkCipher).split('.');
      const decipher = crypto.createDecipheriv('aes-256-gcm', deriveLocalKey(), Buffer.from(ivB64, 'base64'));
      decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
      return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8').trim();
    } catch {}
  }
  try {
    if (rawObj.cdkEnc && safeStorage && typeof safeStorage.isEncryptionAvailable === 'function' && safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(Buffer.from(rawObj.cdkEnc, 'base64')).trim();
    }
  } catch {}
  try {
    if (rawObj.cdkPlain) return Buffer.from(rawObj.cdkPlain, 'base64').toString('utf8').trim();
  } catch {}
  return '';
}

function readConfig(userDataDir, safeStorage) {
  const file = configFilePath(userDataDir);
  let raw = {};
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    raw = {};
  }
  const channel = VALID_CHANNELS.has(raw.channel) ? raw.channel : 'cnb';
  const cdk = decryptCdk(raw, safeStorage);
  return {
    channel,
    cdk,
    cdkExpiredTime: Number(raw.cdkExpiredTime) || 0,
    cdkValidatedAt: Number(raw.cdkValidatedAt) || 0
  };
}

function publicConfigView(cfg) {
  return {
    channel: VALID_CHANNELS.has(cfg.channel) ? cfg.channel : 'cnb',
    hasCdk: Boolean(cfg.cdk),
    cdkMasked: maskCdk(cfg.cdk),
    cdkExpiredTime: Number(cfg.cdkExpiredTime) || 0,
    cdkValidatedAt: Number(cfg.cdkValidatedAt) || 0,
    buyUrl: MIRROR_BUY_URL
  };
}

function writeConfig(userDataDir, patch, safeStorage) {
  const prev = readConfig(userDataDir, safeStorage);
  const next = {
    channel: patch.channel !== undefined
      ? (VALID_CHANNELS.has(patch.channel) ? patch.channel : prev.channel)
      : prev.channel,
    cdk: patch.clearCdk ? '' : (patch.cdk !== undefined ? String(patch.cdk).trim() : prev.cdk),
    cdkExpiredTime: patch.clearCdk ? 0 : (patch.cdkExpiredTime !== undefined ? Number(patch.cdkExpiredTime) || 0 : prev.cdkExpiredTime),
    cdkValidatedAt: patch.clearCdk ? 0 : (patch.cdkValidatedAt !== undefined ? Number(patch.cdkValidatedAt) || 0 : prev.cdkValidatedAt)
  };
  const enc = encryptCdk(next.cdk);
  const disk = {
    channel: next.channel,
    cdkCipher: enc.cdkCipher,
    cdkExpiredTime: next.cdkExpiredTime,
    cdkValidatedAt: next.cdkValidatedAt,
    updatedAt: Date.now()
  };
  fs.mkdirSync(userDataDir, { recursive: true });
  const target = configFilePath(userDataDir);
  const tmp = target + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(disk, null, 2), 'utf8');
  fs.renameSync(tmp, target);
  return next;
}

function fetchJsonSingle(url, timeoutMs = 12000, extraSecrets = []) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn, val) => {
      if (settled) return;
      settled = true;
      fn(val);
    };
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return done(reject, new Error('无效的更新接口地址'));
    }
    const mod = parsed.protocol === 'https:' ? https : http;
    const req = mod.request(parsed, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'MirrorDungeonOverlay-Desktop'
      }
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const bodyText = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(bodyText); } catch {}
        done(resolve, { status: res.statusCode || 0, json, text: redactSecret(bodyText, extraSecrets) });
      });
    });
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('连接 Mirror 酱服务器超时'));
    });
    req.on('error', err => {
      done(reject, new Error(redactSecret(err.message || String(err), extraSecrets)));
    });
    req.end();
  });
}

function parseReleaseNotes(rawNote) {
  if (!rawNote) return [];
  return String(rawNote)
    .split(/\r?\n/)
    .map(s => s.replace(/^[\s\-*•]+/, '').trim())
    .filter(Boolean)
    .slice(0, 20);
}

function formatMirrorError(code, serverMsg, secrets) {
  const mapped = MC_ERROR_MAP[code];
  if (mapped) return { ...mapped };
  const cleanMsg = redactSecret(serverMsg || '', secrets).trim();
  return {
    code: `MC_${code}`,
    cdkError: code >= 7000 && code < 8000,
    retryCnb: true,
    msg: cleanMsg ? `Mirror 酱返回错误(${code})：${cleanMsg}` : `Mirror 酱返回未知错误(${code})，请稍后重试或改用 CNB 免费更新。`
  };
}

/**
 * 查询 Mirror 酱最新版本与 CDK 状态。
 * 注意：即使不传 CDK 也能从 version_name 判断是否有新版，不可用 url 是否为空判断有无更新。
 */
async function checkMirror({ apiBase, currentVersion, cdk, channel = 'stable', os = 'win', arch = 'x64', timeoutMs = 12000 }) {
  const cleanCdk = String(cdk || '').trim();
  const baseUrl = apiBase || process.env.MD_MIRROR_API_BASE || MIRROR_DEFAULT_BASE;
  const u = new URL(baseUrl);
  u.searchParams.set('current_version', normalizeVersion(currentVersion));
  u.searchParams.set('cdk', cleanCdk);
  u.searchParams.set('os', os);
  u.searchParams.set('arch', arch);
  u.searchParams.set('channel', channel);
  u.searchParams.set('user_agent', 'MirrorDungeonOverlay_desktop');

  let res;
  try {
    res = await fetchJsonSingle(u.toString(), timeoutMs, [cleanCdk]);
  } catch (err) {
    return {
      ok: false,
      channel: 'mirror',
      networkError: true,
      retryCnb: true,
      errorCode: 'NETWORK_ERROR',
      error: `连不上 Mirror 酱服务器（${redactSecret(err.message, [cleanCdk])}），可先改用 CNB 免费更新。`,
      current: normalizeVersion(currentVersion)
    };
  }

  const payload = res.json;
  if (!payload || typeof payload !== 'object') {
    return {
      ok: false,
      channel: 'mirror',
      retryCnb: true,
      errorCode: `HTTP_${res.status}`,
      error: `Mirror 酱响应异常（HTTP ${res.status}），可改用 CNB 免费更新。`,
      current: normalizeVersion(currentVersion)
    };
  }

  if (payload.code !== 0) {
    const errInfo = formatMirrorError(payload.code, payload.msg, [cleanCdk]);
    return {
      ok: false,
      channel: 'mirror',
      code: payload.code,
      errorCode: errInfo.code,
      cdkError: Boolean(errInfo.cdkError),
      retryCnb: true,
      error: errInfo.msg,
      current: normalizeVersion(currentVersion)
    };
  }

  const data = payload.data || {};
  const latest = normalizeVersion(data.version_name);
  const current = normalizeVersion(currentVersion);
  const hasUpdate = Boolean(latest) && compareVersions(latest, current) > 0;
  return {
    ok: true,
    channel: 'mirror',
    current,
    latest,
    versionNumber: Number(data.version_number) || 0,
    hasUpdate,
    needCdkToDownload: hasUpdate && !data.url,
    hasDownloadUrl: Boolean(data.url),
    downloadUrl: data.url || '',
    sha256: String(data.sha256 || '').toLowerCase(),
    filesize: Number(data.filesize) || 0,
    updateType: data.update_type || 'full',
    cdkExpiredTime: Number(data.cdk_expired_time) || 0,
    notes: parseReleaseNotes(data.release_note),
    fullNeeded: false
  };
}

/**
 * 单连接流式下载安装包并同步计算 SHA256（禁止多线程/断点分段，避免消耗每日 CDK 次数）。
 */
function downloadAndVerify({ url, destPath, expectedSha256, onProgress, secrets = [], inactivityTimeoutMs = 30000, maxRedirects = 5 }) {
  return new Promise((resolve, reject) => {
    const cleanSecrets = secrets.filter(Boolean);
    const partPath = destPath + '.part';
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    try { if (fs.existsSync(partPath)) fs.unlinkSync(partPath); } catch {}

    function attempt(targetUrl, redirectsLeft) {
      let settled = false;
      let fileStream = null;
      let req = null;
      let timer = null;

      const fail = err => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        try { if (fileStream) fileStream.destroy(); } catch {}
        try { if (fs.existsSync(partPath)) fs.unlinkSync(partPath); } catch {}
        const msg = redactSecret(err && err.message ? err.message : String(err), cleanSecrets);
        reject(new Error(msg));
      };

      const bumpTimer = () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          const e = new Error('下载超时（网络中断）');
          if (req) req.destroy(e);
          fail(e);
        }, inactivityTimeoutMs);
      };

      let u;
      try {
        u = new URL(targetUrl);
      } catch {
        return fail(new Error('下载地址无效'));
      }
      const mod = u.protocol === 'https:' ? https : http;
      bumpTimer();

      req = mod.request(u, {
        method: 'GET',
        headers: { 'User-Agent': 'MirrorDungeonOverlay-Desktop' }
      }, res => {
        bumpTimer();
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          if (timer) clearTimeout(timer);
          if (redirectsLeft <= 0) return fail(new Error('下载重定向次数过多'));
          let nextUrl;
          try {
            const nu = new URL(res.headers.location, u);
            if (nu.protocol !== 'https:' && nu.protocol !== 'http:') throw new Error('bad protocol');
            nextUrl = nu.toString();
          } catch {
            return fail(new Error('下载重定向地址无效'));
          }
          settled = true;
          return attempt(nextUrl, redirectsLeft - 1);
        }
        if (status !== 200) {
          res.resume();
          return fail(new Error(`下载失败（HTTP ${status}）`));
        }

        const total = Number(res.headers['content-length']) || 0;
        let got = 0;
        const hash = crypto.createHash('sha256');
        fileStream = fs.createWriteStream(partPath);
        let lastReport = 0;

        fileStream.on('error', err => fail(new Error(`写入临时文件失败：${err.message}`)));
        res.on('error', err => fail(new Error(`下载流中断：${err.message}`)));
        res.on('aborted', () => fail(new Error('下载被连接中断')));

        res.on('data', chunk => {
          bumpTimer();
          got += chunk.length;
          hash.update(chunk);
          if (!fileStream.write(chunk)) {
            res.pause();
            fileStream.once('drain', () => res.resume());
          }
          const now = Date.now();
          if (onProgress && (now - lastReport >= 120 || (total && got >= total))) {
            lastReport = now;
            onProgress({ got, total });
          }
        });

        res.on('end', () => {
          if (timer) clearTimeout(timer);
          if (!res.complete) {
            return fail(new Error('下载未完整结束（连接提前关闭）'));
          }
          if (total > 0 && got !== total) {
            return fail(new Error(`下载大小不完整（收到 ${got} / 预期 ${total} 字节）`));
          }
          if (got <= 0) {
            return fail(new Error('下载文件为空'));
          }
          fileStream.end(() => {
            if (settled) return;
            const actualSha = hash.digest('hex').toLowerCase();
            const wantSha = String(expectedSha256 || '').trim().toLowerCase();
            if (wantSha && actualSha !== wantSha) {
              return fail(new Error('安装包完整性校验失败（SHA256 不匹配），已放弃安装'));
            }
            try {
              if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
              fs.renameSync(partPath, destPath);
            } catch (e) {
              return fail(new Error(`保存下载包失败：${e.message}`));
            }
            settled = true;
            if (onProgress) onProgress({ got, total: total || got });
            resolve({ path: destPath, bytes: got, sha256: actualSha });
          });
        });
      });

      req.on('error', err => fail(new Error(`下载请求失败：${err.message}`)));
      req.end();
    }

    attempt(url, maxRedirects);
  });
}

module.exports = {
  MIRROR_RID,
  MIRROR_DEFAULT_BASE,
  MIRROR_BUY_URL,
  VALID_CHANNELS,
  MC_ERROR_MAP,
  normalizeVersion,
  compareVersions,
  maskCdk,
  redactSecret,
  readConfig,
  writeConfig,
  publicConfigView,
  checkMirror,
  downloadAndVerify
};
