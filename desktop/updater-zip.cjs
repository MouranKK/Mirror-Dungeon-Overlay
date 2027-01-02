'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// IEEE 802.3 CRC-32 查找表（用于 ZIP 校验与增量包安全解包）
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

/**
 * 校验并规范化压缩包 / changes.json 中的相对路径。
 * 拒绝绝对路径、盘符、UNC、空段、"."、".." 及空字节，防止 Zip-Slip 目录穿越。
 */
function safeRelPath(rawPath, opts = {}) {
  if (typeof rawPath !== 'string' || !rawPath || rawPath.includes('\0')) {
    throw new Error(`非法更新路径：${String(rawPath)}`);
  }
  const allowDirTrailing = !!opts.allowDirTrailing;
  if (rawPath.startsWith('/') || rawPath.startsWith('\\') || /^[A-Za-z]:/.test(rawPath)) {
    throw new Error(`拒绝绝对或带盘符路径：${rawPath}`);
  }
  const normalized = rawPath.replace(/\\/g, '/');
  const trimmed = allowDirTrailing ? normalized.replace(/\/+$/, '') : normalized;
  if (!trimmed) {
    if (allowDirTrailing) return '';
    throw new Error(`空更新路径：${rawPath}`);
  }
  const parts = trimmed.split('/');
  for (const seg of parts) {
    if (!seg || seg === '.' || seg === '..') {
      throw new Error(`检测到目录穿越或非法路径段：${rawPath}`);
    }
  }
  return parts.join('/');
}

/**
 * 将经过安全校验的相对路径拼接到 rootDir，并二次验证未越界。
 */
function safeJoin(rootDir, relPath) {
  const norm = safeRelPath(relPath);
  const base = path.resolve(rootDir);
  const full = path.resolve(base, norm);
  const prefix = base.endsWith(path.sep) ? base : base + path.sep;
  if (full !== base && !full.startsWith(prefix)) {
    throw new Error(`目标路径越界：${relPath}`);
  }
  return full;
}

function assertNoSymlinkChain(rootDir, targetPath) {
  const base = path.resolve(rootDir);
  const rel = path.relative(base, path.resolve(targetPath));
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`路径越界：${targetPath}`);
  }
  let cur = base;
  for (const seg of rel.split(path.sep)) {
    if (!seg) continue;
    cur = path.join(cur, seg);
    if (fs.existsSync(cur) && fs.lstatSync(cur).isSymbolicLink()) {
      throw new Error(`拒绝通过符号链接写入或删除：${cur}`);
    }
  }
}

function findEocdOffset(buf) {
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      const commentLen = buf.readUInt16LE(i + 20);
      if (i + 22 + commentLen === buf.length) return i;
    }
  }
  return -1;
}

function decodeZipFilename(rawBuf, flags, extraBuf) {
  // Info-ZIP Unicode Path Extra Field (0x7075)
  let off = 0;
  while (off + 4 <= extraBuf.length) {
    const id = extraBuf.readUInt16LE(off);
    const sz = extraBuf.readUInt16LE(off + 2);
    if (id === 0x7075 && sz >= 5 && off + 4 + sz <= extraBuf.length) {
      const ver = extraBuf.readUInt8(off + 4);
      const nameCrc = extraBuf.readUInt32LE(off + 5);
      if (ver === 1 && crc32(rawBuf) === nameCrc) {
        return extraBuf.slice(off + 9, off + 4 + sz).toString('utf8');
      }
    }
    off += 4 + sz;
  }
  return rawBuf.toString((flags & 0x0800) ? 'utf8' : 'utf8');
}

/**
 * 解析 ZIP 文件缓冲并在写入磁盘前完成全部结构与路径安全校验。
 * 支持 Stored(0) 与 Deflate(8)，拒绝符号链接及 CRC/长度不匹配条目。
 */
function parseZipBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) {
    throw new Error('ZIP 文件不完整或格式无效');
  }
  const eocdOff = findEocdOffset(buf);
  if (eocdOff < 0) throw new Error('找不到 ZIP 中央目录结束标记');

  const cdCount = buf.readUInt16LE(eocdOff + 10);
  const cdSize = buf.readUInt32LE(eocdOff + 12);
  const cdOffset = buf.readUInt32LE(eocdOff + 16);
  if (cdCount === 0xFFFF || cdOffset === 0xFFFFFFFF) {
    throw new Error('暂不支持 ZIP64 格式更新包');
  }
  if (cdOffset + cdSize > eocdOff) {
    throw new Error('ZIP 中央目录范围异常');
  }

  const entries = [];
  let pos = cdOffset;
  for (let i = 0; i < cdCount; i++) {
    if (pos + 46 > cdOffset + cdSize || buf.readUInt32LE(pos) !== 0x02014b50) {
      throw new Error(`ZIP 中央目录条目损坏 (#${i})`);
    }
    const flags = buf.readUInt16LE(pos + 8);
    const method = buf.readUInt16LE(pos + 10);
    const expectedCrc = buf.readUInt32LE(pos + 16);
    const compSize = buf.readUInt32LE(pos + 20);
    const uncompSize = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const extAttr = buf.readUInt32LE(pos + 38);
    const localOffset = buf.readUInt32LE(pos + 42);

    const nameEnd = pos + 46 + nameLen;
    const extraEnd = nameEnd + extraLen;
    if (extraEnd + commentLen > cdOffset + cdSize) {
      throw new Error(`ZIP 条目越界 (#${i})`);
    }
    // 拒绝 Unix 符号链接 (S_IFLNK = 0o120000)
    const unixMode = (extAttr >>> 16) & 0o170000;
    if (unixMode === 0o120000) {
      throw new Error('安全拦截：更新包内包含符号链接');
    }

    const rawName = decodeZipFilename(buf.slice(pos + 46, nameEnd), flags, buf.slice(nameEnd, extraEnd));
    const isDir = rawName.endsWith('/') || rawName.endsWith('\\');
    const relPath = safeRelPath(rawName, { allowDirTrailing: isDir });

    if (relPath) {
      if (localOffset + 30 > cdOffset || buf.readUInt32LE(localOffset) !== 0x04034b50) {
        throw new Error(`ZIP 本地文件头损坏：${relPath}`);
      }
      const lNameLen = buf.readUInt16LE(localOffset + 26);
      const lExtraLen = buf.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const dataEnd = dataStart + compSize;
      if (dataEnd > cdOffset) {
        throw new Error(`ZIP 文件数据越界：${relPath}`);
      }

      let data = Buffer.alloc(0);
      if (!isDir) {
        const compBuf = buf.slice(dataStart, dataEnd);
        if (method === 0) data = Buffer.from(compBuf);
        else if (method === 8) data = zlib.inflateRawSync(compBuf);
        else throw new Error(`不支持的 ZIP 压缩方式(${method})：${relPath}`);

        if (data.length !== uncompSize) {
          throw new Error(`文件解压长度不匹配：${relPath}`);
        }
        if (crc32(data) !== expectedCrc) {
          throw new Error(`文件 CRC32 校验失败：${relPath}`);
        }
      }
      entries.push({ relPath, isDir, data });
    }
    pos = extraEnd + commentLen;
  }
  return entries;
}

/**
 * 将 ZIP 安全解压到空白临时目录。先校验全部条目，再落盘，避免半途写入污染目录。
 */
function extractZipSafe(zipPath, destDir) {
  const buf = fs.readFileSync(zipPath);
  const entries = parseZipBuffer(buf);
  const root = path.resolve(destDir);
  fs.mkdirSync(root, { recursive: true });

  const files = [];
  const dirs = [];
  for (const e of entries) {
    const target = safeJoin(root, e.relPath);
    if (e.isDir) {
      fs.mkdirSync(target, { recursive: true });
      dirs.push(e.relPath);
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, e.data);
      files.push(e.relPath);
    }
  }
  return { files, dirs };
}

/**
 * 校验 Mirror 酱增量更新清单 changes.json。
 * 按规范支持 added / modified / deleted / added_dir / deleted_dir（缺失字段视为空数组）。
 */
function validateChangesJson(rawObj, extractDir) {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
    throw new Error('changes.json 格式无效：根节点必须是对象');
  }
  const fields = ['added', 'modified', 'deleted', 'added_dir', 'deleted_dir'];
  const out = {};
  for (const k of fields) {
    const val = rawObj[k];
    if (val === undefined || val === null) {
      out[k] = [];
      continue;
    }
    if (!Array.isArray(val)) {
      throw new Error(`changes.json 字段 ${k} 必须是数组`);
    }
    out[k] = val.map((item, idx) => {
      if (typeof item !== 'string') {
        throw new Error(`changes.json ${k}[${idx}] 不是字符串`);
      }
      return safeRelPath(item, { allowDirTrailing: k.endsWith('_dir') });
    }).filter(Boolean);
  }

  const root = path.resolve(extractDir);
  for (const k of ['added', 'modified']) {
    for (const rel of out[k]) {
      const src = safeJoin(root, rel);
      if (!fs.existsSync(src)) {
        throw new Error(`增量包缺少 ${k} 声明的文件：${rel}`);
      }
      const st = fs.lstatSync(src);
      if (st.isSymbolicLink() || !st.isFile()) {
        throw new Error(`增量包中 ${rel} 不是合法常规文件`);
      }
    }
  }
  return out;
}

function listFilesRecursive(dir, base = dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`拒绝处理符号链接：${full}`);
    }
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (entry.isDirectory()) listFilesRecursive(full, base, out);
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

/**
 * 将压缩包中的相对路径映射到当前安装目录，并自动识别：
 * 1. 标准打包结构：`镜牢指挥条/程序/resources/app/...` + `镜牢指挥条/使用说明.txt`
 * 2. 扁平便携结构：`镜牢指挥条.exe` + `resources/app/...`
 * 3. 纯代码资源结构：`package.json` + `main.cjs` + `web/...`
 */
function buildPathMapper(layout, samplePaths) {
  const execDir = path.resolve(layout.execDir);
  const appDir = path.resolve(layout.appDir);
  const parentDir = path.dirname(execDir);
  const hasWrapProgram = samplePaths.some(p => /^([^/]+\/)?程序\//.test(p));
  const looksAppOnly = !hasWrapProgram
    && !samplePaths.some(p => p.startsWith('resources/'))
    && samplePaths.some(p => p === 'package.json' || p === 'main.cjs' || p.startsWith('web/'));

  const topWrapNames = new Set(samplePaths.map(p => p.split('/')[0]).filter(Boolean));
  const singleTopDir = topWrapNames.size === 1 && samplePaths.every(p => p.includes('/'))
    ? Array.from(topWrapNames)[0] : '';

  return function mapRel(rawRel) {
    const rel = safeRelPath(rawRel, { allowDirTrailing: true });
    if (!rel) return null;

    if (hasWrapProgram) {
      const mProg = rel.match(/^(?:[^/]+\/)?程序\/(.+)$/);
      if (mProg) {
        return { root: execDir, target: safeJoin(execDir, mProg[1]), relInRoot: mProg[1], scope: 'exec' };
      }
      // 诸如 `镜牢指挥条/使用说明.txt`：仅当当前运行在 `.../程序` 子目录时才写入上级 `镜牢指挥条/`
      const strippedTop = singleTopDir && rel.startsWith(singleTopDir + '/') ? rel.slice(singleTopDir.length + 1) : rel;
      if (strippedTop === '程序') return null;
      if (path.basename(execDir) === '程序') {
        return { root: parentDir, target: safeJoin(parentDir, strippedTop), relInRoot: strippedTop, scope: 'parent' };
      }
      return { root: execDir, target: safeJoin(execDir, strippedTop), relInRoot: strippedTop, scope: 'exec' };
    }

    if (looksAppOnly) {
      return { root: appDir, target: safeJoin(appDir, rel), relInRoot: rel, scope: 'app' };
    }

    // 若多出单个外层文件夹且不包含程序字样，剥离外壳或直落 execDir
    if (singleTopDir && singleTopDir !== 'resources' && !rel.startsWith('resources/')) {
      const inner = rel.slice(singleTopDir.length + 1);
      if (inner && (samplePaths.some(p => p.startsWith(singleTopDir + '/resources/')))) {
        return { root: execDir, target: safeJoin(execDir, inner), relInRoot: inner, scope: 'exec' };
      }
    }
    return { root: execDir, target: safeJoin(execDir, rel), relInRoot: rel, scope: 'exec' };
  };
}

function isInsideDir(dirPath, candidatePath) {
  const base = path.resolve(dirPath);
  const full = path.resolve(candidatePath);
  const prefix = base.endsWith(path.sep) ? base : base + path.sep;
  return full === base || full.startsWith(prefix);
}

/**
 * 构建并校验更新安装计划。区分增量（含 changes.json）与完整覆盖包，
 * 并判断是否只改 `resources/app`（可应用内原地热替换）还是触及 EXE/DLL 运行时（需外部脚本替换）。
 */
function prepareInstallPlan(extractDir, layout) {
  const extRoot = path.resolve(extractDir);
  const appDir = path.resolve(layout.appDir);
  const changesPath = path.join(extRoot, 'changes.json');
  const hasChanges = fs.existsSync(changesPath);

  let changes = null;
  let allFiles = [];
  if (hasChanges) {
    const rawJson = JSON.parse(fs.readFileSync(changesPath, 'utf8'));
    changes = validateChangesJson(rawJson, extRoot);
    allFiles = [
      ...changes.added,
      ...changes.modified,
      ...changes.deleted,
      ...changes.added_dir,
      ...changes.deleted_dir
    ];
  } else {
    allFiles = listFilesRecursive(extRoot).filter(f => f !== 'changes.json');
  }

  const mapRel = buildPathMapper(layout, allFiles);
  const copies = [];
  const deletes = [];
  const addedDirs = [];
  const deletedDirs = [];

  if (changes) {
    for (const rel of [...changes.added, ...changes.modified]) {
      const m = mapRel(rel);
      if (!m) continue;
      copies.push({ src: safeJoin(extRoot, rel), dst: m.target, root: m.root, rel });
    }
    for (const rel of changes.deleted) {
      const m = mapRel(rel);
      if (!m) continue;
      deletes.push({ target: m.target, root: m.root, rel });
    }
    for (const rel of changes.added_dir) {
      const m = mapRel(rel);
      if (!m) continue;
      addedDirs.push({ target: m.target, root: m.root, rel });
    }
    // 最深子目录优先删除
    const sortedDelDirs = [...changes.deleted_dir].sort((a, b) => b.length - a.length);
    for (const rel of sortedDelDirs) {
      const m = mapRel(rel);
      if (!m) continue;
      deletedDirs.push({ target: m.target, root: m.root, rel });
    }
  } else {
    for (const rel of allFiles) {
      const m = mapRel(rel);
      if (!m) continue;
      copies.push({ src: safeJoin(extRoot, rel), dst: m.target, root: m.root, rel });
    }
  }

  const allTargets = [
    ...copies.map(x => x.dst),
    ...deletes.map(x => x.target),
    ...addedDirs.map(x => x.target),
    ...deletedDirs.map(x => x.target)
  ];
  const appOnly = allTargets.length > 0 && allTargets.every(t => isInsideDir(appDir, t));
  const touchesExe = [...copies.map(x => x.dst), ...deletes.map(x => x.target)]
    .some(t => /\.(exe|dll|pak|bin|dat)$/i.test(t) && !isInsideDir(appDir, t));

  return {
    isIncremental: hasChanges,
    appOnly,
    needsExternalHelper: !appOnly && (touchesExe || !layout.allowDirectRuntimeWrite),
    copies,
    deletes,
    addedDirs,
    deletedDirs
  };
}

function removeDirIfEmpty(dirPath) {
  if (!fs.existsSync(dirPath)) return;
  const st = fs.lstatSync(dirPath);
  if (st.isSymbolicLink() || !st.isDirectory()) return;
  if (fs.readdirSync(dirPath).length === 0) fs.rmdirSync(dirPath);
}

/**
 * 原地执行更新计划，失败时自动回滚已覆盖或删除的文件。
 */
function applyPlanInPlace(plan, backupDir) {
  const bkRoot = path.resolve(backupDir);
  fs.mkdirSync(bkRoot, { recursive: true });
  const records = [];
  let idx = 0;

  try {
    for (const d of plan.addedDirs) {
      assertNoSymlinkChain(d.root, d.target);
      if (!fs.existsSync(d.target)) {
        fs.mkdirSync(d.target, { recursive: true });
        records.push({ type: 'rmdir', target: d.target });
      }
    }

    for (const item of plan.copies) {
      assertNoSymlinkChain(item.root, item.dst);
      fs.mkdirSync(path.dirname(item.dst), { recursive: true });
      if (fs.existsSync(item.dst)) {
        const bkFile = path.join(bkRoot, `${++idx}.bak`);
        fs.copyFileSync(item.dst, bkFile);
        records.push({ type: 'restore', target: item.dst, bk: bkFile });
      } else {
        records.push({ type: 'unlink', target: item.dst });
      }
      fs.copyFileSync(item.src, item.dst);
    }

    for (const del of plan.deletes) {
      assertNoSymlinkChain(del.root, del.target);
      if (fs.existsSync(del.target) && fs.lstatSync(del.target).isFile()) {
        const bkFile = path.join(bkRoot, `${++idx}.bak`);
        fs.copyFileSync(del.target, bkFile);
        records.push({ type: 'restore', target: del.target, bk: bkFile });
        fs.unlinkSync(del.target);
      }
    }

    for (const d of plan.deletedDirs) {
      assertNoSymlinkChain(d.root, d.target);
      if (fs.existsSync(d.target) && fs.lstatSync(d.target).isDirectory()) {
        const bkDir = path.join(bkRoot, `${++idx}.dirbak`);
        fs.cpSync(d.target, bkDir, { recursive: true });
        records.push({ type: 'restoreDir', target: d.target, bk: bkDir });
        fs.rmSync(d.target, { recursive: true, force: true });
      }
    }
  } catch (err) {
    for (let i = records.length - 1; i >= 0; i--) {
      const r = records[i];
      try {
        if (r.type === 'restore') {
          fs.mkdirSync(path.dirname(r.target), { recursive: true });
          fs.copyFileSync(r.bk, r.target);
        } else if (r.type === 'restoreDir') {
          fs.mkdirSync(path.dirname(r.target), { recursive: true });
          fs.cpSync(r.bk, r.target, { recursive: true });
        } else if (r.type === 'unlink') {
          if (fs.existsSync(r.target)) fs.unlinkSync(r.target);
        } else if (r.type === 'rmdir') {
          removeDirIfEmpty(r.target);
        }
      } catch {}
    }
    throw err;
  }

  return {
    copied: plan.copies.length,
    deleted: plan.deletes.length + plan.deletedDirs.length
  };
}

/**
 * 生成供主进程退出后执行的 PowerShell 外部替换脚本（用于替换 EXE/DLL 等占用文件）。
 */
function writeExternalUpdateHelper({ workDir, plan, pid, relaunchExe }) {
  const planFile = path.join(workDir, 'external-plan.json');
  const scriptFile = path.join(workDir, 'apply-update.ps1');
  const payload = {
    pid,
    relaunchExe,
    workDir,
    addedDirs: plan.addedDirs.map(x => x.target),
    copies: plan.copies.map(x => ({ src: x.src, dst: x.dst })),
    deletes: plan.deletes.map(x => x.target),
    deletedDirs: plan.deletedDirs.map(x => x.target)
  };
  fs.writeFileSync(planFile, JSON.stringify(payload, null, 2), 'utf8');

  const ps = [
    '$ErrorActionPreference = "Stop"',
    `$planPath = '${planFile.replace(/'/g, "''")}'`,
    '$plan = Get-Content -LiteralPath $planPath -Raw -Encoding UTF8 | ConvertFrom-Json',
    'if ($plan.pid) {',
    '  for ($i = 0; $i -lt 60; $i++) {',
    '    $p = Get-Process -Id ([int]$plan.pid) -ErrorAction SilentlyContinue',
    '    if (-not $p) { break }',
    '    Start-Sleep -Milliseconds 250',
    '  }',
    '}',
    'foreach ($d in $plan.addedDirs) {',
    '  if (-not (Test-Path -LiteralPath $d)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }',
    '}',
    'foreach ($c in $plan.copies) {',
    '  $parent = Split-Path -Parent $c.dst',
    '  if (-not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }',
    '  Copy-Item -LiteralPath $c.src -Destination $c.dst -Force',
    '}',
    'foreach ($f in $plan.deletes) {',
    '  if (Test-Path -LiteralPath $f) { Remove-Item -LiteralPath $f -Force }',
    '}',
    'foreach ($d in $plan.deletedDirs) {',
    '  if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force }',
    '}',
    'if ($plan.relaunchExe -and (Test-Path -LiteralPath $plan.relaunchExe)) {',
    '  Start-Process -FilePath $plan.relaunchExe',
    '}',
    'try { Remove-Item -LiteralPath $plan.workDir -Recurse -Force -ErrorAction SilentlyContinue } catch {}'
  ].join('\r\n');

  // 写入 UTF-8 BOM，确保 PowerShell 5.1 正确识别中文路径
  fs.writeFileSync(scriptFile, Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), Buffer.from(ps, 'utf8')]));
  return { planFile, scriptFile };
}

module.exports = {
  crc32,
  safeRelPath,
  safeJoin,
  parseZipBuffer,
  extractZipSafe,
  validateChangesJson,
  buildPathMapper,
  prepareInstallPlan,
  applyPlanInPlace,
  writeExternalUpdateHelper
};
