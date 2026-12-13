'use strict';
// 端到端：wscript + steam-launch.vbs 隐藏等待"假游戏"（带空格路径）。
// 假悬浮窗是控制台程序（PING），style 1 下它自己的控制台可见属预期；断言除此之外无任何新窗口（wscript 本身零窗口）。
const {spawn, execFile} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const PS = path.join(__dirname, 'window-enum.ps1');
const sleep = ms => new Promise(r => setTimeout(r, ms));
function windows() {
  return new Promise(res => execFile('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', PS], {encoding: 'buffer', timeout: 20000, windowsHide: true}, (e, out) => res((out || Buffer.alloc(0)).toString('utf8'))));
}
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'md vbs test '));
  const game = path.join(dir, 'LimbusCompany.exe');
  fs.copyFileSync('C:\\Windows\\System32\\PING.EXE', game);
  const vbs = path.join(__dirname, '..', 'steam-launch.vbs');
  const base = await windows();
  const t0 = Date.now();
  const child = spawn('wscript.exe', [vbs, 'C:\\Windows\\System32\\PING.EXE', game, '-n', '6', '127.0.0.1'], {detached: true, stdio: 'ignore', windowsHide: false});
  let exitAt = null;
  child.on('exit', c => { exitAt = Date.now() - t0; console.log('wscript 退出 code', c, 'at', exitAt, 'ms（应≈6秒后，说明隐藏等待生效）'); });
  await sleep(3000);
  const now = await windows();
  const added = now.split('\n').filter(l => l.trim() && !base.includes(l));
  console.log('3秒时新增可见窗口:', added.length ? added.join('\n') : '(无)');
  const unexpected = added.filter(l => /\[(wscript|cmd|conhost|WindowsTerminal|powershell|LimbusCompany)\]/i.test(l));
  if (unexpected.length) { console.error('意外窗口（wscript 与隐藏等待应零窗口）:', unexpected.join('\n')); process.exitCode = 1; }
  execFile('tasklist', ['/FI', `PID eq ${child.pid}`, '/NH', '/FO', 'CSV'], {windowsHide: true, encoding: 'buffer'}, (e, out) => {
    console.log('3秒时 wscript 仍在运行:', out.toString('utf8').toLowerCase().includes('wscript.exe'));
  });
  await sleep(6000);
  console.log('9秒时 wscript 已自行退出:', exitAt !== null);
  fs.rmSync(dir, {recursive: true, force: true});
})();