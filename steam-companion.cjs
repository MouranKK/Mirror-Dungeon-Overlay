'use strict';
// Steam 伴随启动 + 游戏进程检测核心逻辑（无 Electron 依赖，可单测）
const {execFile} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const GAME_PROCESS = 'LimbusCompany.exe';
const STEAM_APP_ID = '1973530';
const VBS_NAME = 'steam-launch.vbs';

function run(cmd, args, encoding = 'utf8') {
  return new Promise(resolve => {
    execFile(cmd, args, {windowsHide: true, timeout: 15000, encoding}, (err, stdout) => resolve({err, stdout: stdout || (encoding === 'buffer' ? Buffer.alloc(0) : '')}));
  });
}

async function processCheck(imageName) {
  const {err, stdout} = await run('tasklist', ['/FI', `IMAGENAME eq ${imageName}`, '/NH', '/FO', 'CSV'], 'buffer');
  if (err) return {ok: false, running: false};
  // tasklist 按 OEM 代码页输出：中文系统下非 ASCII 进程名要用 GBK 解码才能匹配
  let text = stdout.toString('utf8');
  if (!/^[\x00-\x7F]*$/.test(imageName)) {
    try { text = new TextDecoder('gbk').decode(stdout); } catch {}
  }
  return {ok: true, running: text.toLowerCase().includes(imageName.toLowerCase())};
}

async function isProcessRunning(imageName) {
  return (await processCheck(imageName)).running;
}

async function findSteamPath() {
  const {err, stdout} = await run('reg', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath']);
  if (err) return null;
  const m = stdout.match(/SteamPath\s+REG_SZ\s+(.+)/i);
  if (!m) return null;
  const p = m[1].trim().replace(/\//g, '\\');
  return fs.existsSync(p) ? p : null;
}

// wscript 是 GUI 程序：不产生控制台窗口；vbs 内隐藏等待游戏退出，Steam 仍能记录游戏时长
// 必须写全路径：Steam 对启动选项里带 .exe 的首 token 按游戏目录做存在性检查，裸 wscript.exe 会报"可执行文件缺失"(AppError_28)
function wscriptExe() {
  return path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'wscript.exe');
}

function launchPrefix(exePath, vbsPath) {
  return `"${wscriptExe()}" "${vbsPath}" "${exePath}" `;
}

// 本工具加过的前缀（全路径 wscript / 裸 wscript / 旧版 cmd），用于迁移和卸载
const OUR_PREFIX_RE = /^(?:(?:"[^"]*\\wscript\.exe"|wscript\.exe) "[^"]*steam-launch\.vbs" "[^"]*" |cmd \/c start "" "[^"]*(?:MirrorDungeonOverlay|镜牢指挥条)\.exe" & )/;

function stripOurPrefix(current) {
  const m = current.match(OUR_PREFIX_RE);
  return m ? current.slice(m[0].length) : null;
}

function buildLaunchOptions(exePath, vbsPath, existing = '') {
  const prefix = launchPrefix(exePath, vbsPath);
  if (existing.startsWith(prefix)) return existing;
  const rest = stripOurPrefix(existing);
  const base = rest == null ? existing : rest;
  if (!base.trim()) return prefix + '%command%';
  return prefix + base + (base.includes('%command%') ? '' : ' & %command%');
}

// 移除本工具加的前缀，还原用户原有选项；返回 null 表示整个键删掉
function buildUninstall(current) {
  const rest = stripOurPrefix(current);
  if (rest == null) return current;
  const t = rest.trim();
  if (!t || t === '%command%') return null;
  return t;
}

// 任一历史格式都算已导入（含旧路径/旧格式；点导入时会重建成当前路径的全路径格式）
function isInstalled(options) {
  return OUR_PREFIX_RE.test(options);
}

function readLaunchOptions(text, appId) {
  const steam = findBlockPath(text, ['UserLocalConfigStore', 'Software', 'Valve', 'Steam']);
  if (!steam) return '';
  const apps = findBlock(text, 'apps', steam.open + 1, steam.close);
  if (!apps) return '';
  const app = findBlock(text, appId, apps.open + 1, apps.close);
  if (!app) return '';
  const m = text.slice(app.open + 1, app.close).match(/"LaunchOptions"\s*"((?:[^"\\]|\\.)*)"/);
  return m ? m[1].replace(/\\(.)/g, '$1') : '';
}

function vdfEscape(s) {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

// 在 text 中找 "key" 后随的 { ... } 块，返回 {open, close}（花括号下标）；跳过字符串内的花括号
function findBlock(text, key, from = 0, to = text.length) {
  const keyRe = new RegExp(`"${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s*\\{`, 'g');
  keyRe.lastIndex = from;
  let m;
  while ((m = keyRe.exec(text)) && m.index < to) {
    const open = m.index + m[0].length - 1;
    let depth = 1, i = open + 1, inStr = false;
    while (i < text.length && depth > 0) {
      const c = text[i];
      if (inStr) {
        if (c === '\\') i++;
        else if (c === '"') inStr = false;
      } else if (c === '"') inStr = true;
      else if (c === '{') depth++;
      else if (c === '}') depth--;
      i++;
    }
    if (depth === 0) return {open, close: i - 1, keyStart: m.index};
    keyRe.lastIndex = open + 1;
  }
  return null;
}

function findBlockPath(text, keys) {
  let from = 0, to = text.length, block = null;
  for (const k of keys) {
    block = findBlock(text, k, from, to);
    if (!block) return null;
    from = block.open + 1;
    to = block.close;
  }
  return block;
}

const LAUNCH_RE = /"LaunchOptions"\s*"(?:[^"\\]|\\.)*"/;

// 返回修改后的 vdf 文本；launchOptions 传 null 表示移除该键
function patchVdf(text, appId, launchOptions) {
  const steam = findBlockPath(text, ['UserLocalConfigStore', 'Software', 'Valve', 'Steam']);
  if (!steam) throw new Error('localconfig.vdf 结构异常：找不到 Steam 配置块');
  let apps = findBlock(text, 'apps', steam.open + 1, steam.close);
  const valueLine = launchOptions == null ? null : `"LaunchOptions"\t\t"${vdfEscape(launchOptions)}"`;
  if (!apps) {
    if (launchOptions == null) return text;
    const insert = `\n\t\t\t\t"apps"\n\t\t\t\t{\n\t\t\t\t\t"${appId}"\n\t\t\t\t\t{\n\t\t\t\t\t\t${valueLine}\n\t\t\t\t\t}\n\t\t\t\t}`;
    return text.slice(0, steam.open + 1) + insert + text.slice(steam.open + 1);
  }
  let app = findBlock(text, appId, apps.open + 1, apps.close);
  if (!app) {
    if (launchOptions == null) return text;
    const insert = `\n\t\t\t\t\t"${appId}"\n\t\t\t\t\t{\n\t\t\t\t\t\t${valueLine}\n\t\t\t\t\t}`;
    return text.slice(0, apps.open + 1) + insert + text.slice(apps.open + 1);
  }
  const inner = text.slice(app.open + 1, app.close);
  if (LAUNCH_RE.test(inner)) {
    const replaced = launchOptions == null
      ? inner.replace(LAUNCH_RE, '').replace(/^\s*\n/, '')
      : inner.replace(LAUNCH_RE, valueLine);
    return text.slice(0, app.open + 1) + replaced + text.slice(app.close);
  }
  if (launchOptions == null) return text;
  return text.slice(0, app.open + 1) + `\n\t\t\t\t\t\t${valueLine}` + text.slice(app.open + 1);
}

function listUserConfigs(steamPath) {
  const userdata = path.join(steamPath, 'userdata');
  if (!fs.existsSync(userdata)) return [];
  return fs.readdirSync(userdata, {withFileTypes: true})
    .filter(d => d.isDirectory() && /^\d+$/.test(d.name))
    .map(d => path.join(userdata, d.name, 'config', 'localconfig.vdf'))
    .filter(p => fs.existsSync(p));
}

const BACKUP_SUFFIX = '.bak-mirrordungeon';

// 对每个配置文件：首次修改前备份原件，然后写入/移除启动选项
function applyToConfigs(configs, appId, launchOptions) {
  const changed = [];
  for (const p of configs) {
    const text = fs.readFileSync(p, 'utf8');
    const out = patchVdf(text, appId, launchOptions);
    if (out === text) continue;
    const bak = p + BACKUP_SUFFIX;
    if (!fs.existsSync(bak)) fs.copyFileSync(p, bak);
    fs.writeFileSync(p, out, 'utf8');
    changed.push(p);
  }
  return changed;
}

async function closeSteamGracefully(waitMs = 20000, steamPath) {
  // taskkill 不带 /F 只发 WM_CLOSE，steam.exe 主进程无窗口收不到；官方 -shutdown 才是干净退出
  if (steamPath) await run(path.join(steamPath, 'steam.exe'), ['-shutdown']);
  else await run('taskkill', ['/IM', 'steam.exe']);
  const deadline = Date.now() + waitMs;
  while (Date.now() < deadline) {
    if (!(await isProcessRunning('steam.exe'))) return true;
    await new Promise(r => setTimeout(r, 1000));
  }
  return false;
}

module.exports = {
  GAME_PROCESS, STEAM_APP_ID, VBS_NAME,
  isProcessRunning, processCheck, findSteamPath, buildLaunchOptions, buildUninstall, isInstalled, readLaunchOptions,
  patchVdf, listUserConfigs, applyToConfigs, closeSteamGracefully, vdfEscape, BACKUP_SUFFIX,
};