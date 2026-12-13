'use strict';
const assert = require('node:assert');
const path = require('node:path');
const {patchVdf, buildLaunchOptions, vdfEscape} = require('../steam-companion.cjs');

const EXE = 'C:\\镜牢指挥条\\程序\\MirrorDungeonOverlay.exe';
const VBS = 'C:\\镜牢指挥条\\程序\\resources\\app\\steam-launch.vbs';
const OPTS = buildLaunchOptions(EXE, VBS);
const ESCAPED = vdfEscape(OPTS);

const base = (appsBody) => `"UserLocalConfigStore"
{
	"Software"
	{
		"Valve"
		{
			"Steam"
			{
${appsBody}
			}
		}
	}
}`;

// 1. 已有 app 块且已有 LaunchOptions → 替换
let v = base(`\t\t\t\t"apps"
\t\t\t\t{
\t\t\t\t\t"1973530"
\t\t\t\t\t{
\t\t\t\t\t\t"LaunchOptions"\t\t"-old"
\t\t\t\t\t\t"LastPlayed"\t\t"123"
\t\t\t\t\t}
\t\t\t\t}`);
let out = patchVdf(v, '1973530', OPTS);
assert(out.includes(`"LaunchOptions"\t\t"${ESCAPED}"`), 'case1 replace');
assert(out.includes('"LastPlayed"\t\t"123"'), 'case1 keep siblings');
assert(!out.includes('-old'), 'case1 old gone');

// 2. 已有 app 块但无 LaunchOptions → 插入
v = base(`\t\t\t\t"apps"
\t\t\t\t{
\t\t\t\t\t"1973530"
\t\t\t\t\t{
\t\t\t\t\t\t"LastPlayed"\t\t"123"
\t\t\t\t\t}
\t\t\t\t}`);
out = patchVdf(v, '1973530', OPTS);
assert(out.includes(`"LaunchOptions"\t\t"${ESCAPED}"`), 'case2 insert');
assert(out.includes('"LastPlayed"'), 'case2 keep');

// 3. 无 app 块 → 新建
v = base(`\t\t\t\t"apps"
\t\t\t\t{
\t\t\t\t\t"570"
\t\t\t\t\t{
\t\t\t\t\t\t"LastPlayed"\t\t"1"
\t\t\t\t\t}
\t\t\t\t}`);
out = patchVdf(v, '1973530', OPTS);
assert(out.includes('"1973530"'), 'case3 new app');
assert(out.includes('"570"'), 'case3 keep other app');

// 4. 连 apps 块都没有 → 新建 apps
v = base(`\t\t\t\t"FriendStore"\t\t"1"`);
out = patchVdf(v, '1973530', OPTS);
assert(out.includes('"apps"'), 'case4 new apps');
assert(out.includes('"1973530"'), 'case4 new app');

// 5. 移除：已有 → 删掉键；无 → 原样
v = base(`\t\t\t\t"apps"
\t\t\t\t{
\t\t\t\t\t"1973530"
\t\t\t\t\t{
\t\t\t\t\t\t"LaunchOptions"\t\t"${ESCAPED}"
\t\t\t\t\t\t"LastPlayed"\t\t"123"
\t\t\t\t\t}
\t\t\t\t}`);
out = patchVdf(v, '1973530', null);
assert(!out.includes('LaunchOptions'), 'case5 removed');
assert(out.includes('"LastPlayed"'), 'case5 keep');
assert.strictEqual(patchVdf(out, '1973530', null), out, 'case5 idempotent');

// 6. 字符串里带花括号不干扰块定位
v = base(`\t\t\t\t"apps"
\t\t\t\t{
\t\t\t\t\t"1973530"
\t\t\t\t\t{
\t\t\t\t\t\t"LaunchOptions"\t\t"{weird} \\"quoted\\" value"
\t\t\t\t\t}
\t\t\t\t}`);
out = patchVdf(v, '1973530', OPTS);
assert(out.includes(`"LaunchOptions"\t\t"${ESCAPED}"`), 'case6 braces in string');
assert(!out.includes('weird'), 'case6 old gone');

// 7. 幂等：重复写入结果一致
out = patchVdf(base(`\t\t\t\t"apps"\n\t\t\t\t{\n\t\t\t\t}`), '1973530', OPTS);
assert.strictEqual(patchVdf(out, '1973530', OPTS), out, 'case7 idempotent');

// 8. 写入→移除→再写入 往返
let rt = patchVdf(base(`\t\t\t\t"apps"\n\t\t\t\t{\n\t\t\t\t}`), '1973530', OPTS);
rt = patchVdf(rt, '1973530', null);
rt = patchVdf(rt, '1973530', OPTS);
assert(rt.includes(`"LaunchOptions"\t\t"${ESCAPED}"`), 'case8 roundtrip');

// 9. 结构异常 → 抛错
assert.throws(() => patchVdf('"SomethingElse"\n{\n}', '1973530', OPTS), /结构异常/, 'case9 throw');

// 10. applyToConfigs 沙箱：备份只建一次、写入/移除、无变化不备份
const fs = require('fs');
const os = require('os');
const {applyToConfigs, BACKUP_SUFFIX} = require('../steam-companion.cjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mdo-test-'));
const cfg = path.join(dir, 'localconfig.vdf');
const original = base(`\t\t\t\t"apps"\n\t\t\t\t{\n\t\t\t\t}`);
fs.writeFileSync(cfg, original);
let changed = applyToConfigs([cfg], '1973530', OPTS);
assert.deepStrictEqual(changed, [cfg], 'case10 written');
assert(fs.existsSync(cfg + BACKUP_SUFFIX), 'case10 backup created');
assert.strictEqual(fs.readFileSync(cfg + BACKUP_SUFFIX, 'utf8'), original, 'case10 backup is original');
changed = applyToConfigs([cfg], '1973530', OPTS);
assert.deepStrictEqual(changed, [], 'case10 idempotent no rewrite');
changed = applyToConfigs([cfg], '1973530', null);
assert.deepStrictEqual(changed, [cfg], 'case10 removed');
assert(!fs.readFileSync(cfg, 'utf8').includes('LaunchOptions'), 'case10 key gone');
fs.rmSync(dir, {recursive: true, force: true});

// 11. 保留用户已有启动选项 / 读取 / 卸载还原
const {readLaunchOptions, buildUninstall, isInstalled} = require('../steam-companion.cjs');
const WSCRIPT = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'wscript.exe');
const PREFIX = `"${WSCRIPT}" "${VBS}" "${EXE}" `;
assert.strictEqual(buildLaunchOptions(EXE, VBS), PREFIX + '%command%', 'case11 full-path wscript prefix');
assert.strictEqual(buildLaunchOptions(EXE, VBS, '-windowed'), PREFIX + '-windowed & %command%', 'case11 keep existing no %command%');
assert.strictEqual(buildLaunchOptions(EXE, VBS, 'foo %command% bar'), PREFIX + 'foo %command% bar', 'case11 keep existing with %command%');
const already = buildLaunchOptions(EXE, VBS);
assert.strictEqual(buildLaunchOptions(EXE, VBS, already), already, 'case11 idempotent');
v = base(`\t\t\t\t"apps"\n\t\t\t\t{\n\t\t\t\t\t"1973530"\n\t\t\t\t\t{\n\t\t\t\t\t\t"LaunchOptions"\t\t"${vdfEscape(already)}"\n\t\t\t\t\t}\n\t\t\t\t}`);
assert.strictEqual(readLaunchOptions(v, '1973530'), already, 'case11 read roundtrip');
assert.strictEqual(readLaunchOptions(v, '570'), '', 'case11 other app empty');
assert.strictEqual(buildUninstall(already), null, 'case11 uninstall pure → remove key');
assert.strictEqual(buildUninstall(buildLaunchOptions(EXE, VBS, '-windowed')), '-windowed & %command%', 'case11 uninstall restores existing (等价形式)');
assert.strictEqual(buildUninstall('-other-tool'), '-other-tool', 'case11 foreign untouched');
assert.strictEqual(buildUninstall(`cmd /c start "" "D:\\旧位置\\MirrorDungeonOverlay.exe" & %command%`), null, 'case11 old path removable');
assert.strictEqual(buildUninstall(`cmd /c start "" "D:\\旧位置\\镜牢指挥条.exe" & %command%`), null, 'case11 old chinese name removable');
assert(isInstalled(already, EXE, VBS), 'case11 isInstalled true');
assert(!isInstalled('-other-tool', EXE, VBS), 'case11 isInstalled false');

// 12. 旧版 cmd 格式自动迁移到 wscript 格式
const legacy = `cmd /c start "" "${EXE}" & %command%`;
assert.strictEqual(buildLaunchOptions(EXE, VBS, legacy), PREFIX + '%command%', 'case12 legacy migrated');
const legacyUser = `cmd /c start "" "D:\\旧\\镜牢指挥条.exe" & -windowed & %command%`;
assert.strictEqual(buildLaunchOptions(EXE, VBS, legacyUser), PREFIX + '-windowed & %command%', 'case12 legacy keeps user opts');
assert.strictEqual(buildUninstall(legacyUser), '-windowed & %command%', 'case12 legacy uninstall');

// 13. 裸 wscript.exe 格式（Steam 报可执行文件缺失的那版）迁移到全路径
const bare = `wscript.exe "${VBS}" "${EXE}" %command%`;
assert.strictEqual(buildLaunchOptions(EXE, VBS, bare), PREFIX + '%command%', 'case13 bare migrated');
const bareUser = `wscript.exe "${VBS}" "${EXE}" -windowed & %command%`;
assert.strictEqual(buildLaunchOptions(EXE, VBS, bareUser), PREFIX + '-windowed & %command%', 'case13 bare keeps user opts');
assert.strictEqual(buildUninstall(bare), null, 'case13 bare uninstall');
assert(isInstalled(bare), 'case13 bare counts as installed');
assert(isInstalled(`wscript.exe "${VBS}" "D:\\旧\\镜牢指挥条.exe" %command%`), 'case13 stale path counts as installed');

console.log('steam-companion: 全部 13 组断言通过');