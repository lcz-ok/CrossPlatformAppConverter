#!/usr/bin/env node
/* POLYFORGE v3.0 · 本地反编译对接工具
 *
 * 用法:
 *   node tools/pf-decompile.cjs <输入文件> [输出.json]
 *
 * 作用: 调用本机反编译器把二进制还原成带方法体的源码，导出为 POLYFORGE 可导入的 JSON。
 *       在应用的「二进制」面板点「导入反编译结果」选择该 JSON，即可载入完整源码。
 *
 * 支持:
 *   .apk / .dex / .jar / .class  →  jadx（需本机安装 jadx，或设置 JADX 环境变量）
 *   .dll / .exe（.NET）          →  ilspycmd（若已安装）；否则仅导出元数据线索
 *   其它                          →  透传文本 / 提示
 *
 * 输出格式: { "files": [ { "path": "...", "code": "...", "lang": "java" }, ... ] }
 *
 * 诚实说明: 方法体由外部反编译器生成，准确率取决于反编译器与混淆情况；
 *           POLYFORGE 浏览器内仅解析元数据（类/字段/方法签名），不篡改导入内容。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

function fail(msg) { console.error('pf-decompile: ' + msg); process.exit(1); }
function findJadx() {
  if (process.env.JADX && fs.existsSync(process.env.JADX)) return process.env.JADX;
  const candidates = ['/tmp/tools/jadx/bin/jadx', '/opt/jadx/bin/jadx', '/usr/local/bin/jadx', 'jadx'];
  for (const c of candidates) {
    try { cp.execSync(`"${c}" --version`, { stdio: 'pipe' }); return c; } catch (e) { /* try next */ }
  }
  return null;
}
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(java|kt|smali|cs|vb|xaml|xml|csproj|sln|resx|props|targets|gradle|json|properties|txt)$/i.test(e.name)) out.push(p);
  }
}
function langOf(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.java') return 'java';
  if (ext === '.kt') return 'kotlin';
  if (ext === '.cs') return 'csharp';
  if (ext === '.smali') return 'smali';
  if (ext === '.xml' || ext === '.csproj' || ext === '.resx' || ext === '.props' || ext === '.targets') return 'xml';
  if (ext === '.sln') return 'text';
  if (ext === '.json') return 'json';
  return 'text';
}
function runJadx(input) {
  const jadx = findJadx();
  if (!jadx) fail('未找到 jadx。安装 jadx（https://github.com/skylot/jadx）或设置 JADX 环境变量后重试。');
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pfjadx-'));
  process.stderr.write('pf-decompile: 运行 jadx → ' + outDir + ' …（可能需要数十秒）\n');
  try {
    cp.execFileSync(jadx, ['-d', outDir, '--no-res', input], { stdio: 'inherit', timeout: 300000 });
  } catch (e) {
    // jadx 即使部分失败也会产出文件，不致命
    process.stderr.write('pf-decompile: jadx 返回非零退出码，仍尝试收集已产出的文件。\n');
  }
  const files = [];
  walk(outDir, files);
  const result = files.map(f => ({
    path: path.relative(outDir, f).split(path.sep).join('/'),
    code: fs.readFileSync(f, 'utf8'),
    lang: langOf(f)
  }));
  return result;
}
function detect(input) {
  const ext = path.extname(input).toLowerCase();
  const head = (() => { try { return fs.readFileSync(input).subarray(0, 16); } catch (e) { return Buffer.alloc(0); } })();
  const magic = [...head].map(b => b.toString(16).padStart(2, '0')).join('');
  if (ext === '.apk' || ext === '.dex' || ext === '.jar' || ext === '.class' || magic.startsWith('6465780a') || magic.startsWith('504b0304')) return 'android';
  if (ext === '.dll' || ext === '.exe') return 'dotnet';
  return 'other';
}

const input = process.argv[2];
const outArg = process.argv[3];
if (!input) fail('缺少输入文件。用法: node tools/pf-decompile.cjs <输入> [输出.json]');
if (!fs.existsSync(input)) fail('输入文件不存在: ' + input);

let files = [];
const kind = detect(input);
if (kind === 'android') {
  files = runJadx(input);
} else if (kind === 'dotnet') {
  // 尝试 ilspycmd；不可用时回退为提示
  let ilspy = process.env.ILSPY || 'ilspycmd';
  let ok = false;
  try { cp.execSync(`"${ilspy}" --version`, { stdio: 'pipe' }); ok = true; } catch (e) { ok = false; }
  if (ok) {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pfcs-'));
    process.stderr.write('pf-decompile: 运行 ilspycmd → ' + outDir + ' …\n');
    try { cp.execFileSync(ilspy, ['-p', '-o', outDir, input], { stdio: 'inherit', timeout: 300000 }); }
    catch (e) { process.stderr.write('pf-decompile: ilspycmd 返回非零，仍尝试收集文件。\n'); }
    const list = []; walk(outDir, list);
    files = list.map(f => ({ path: path.relative(outDir, f).split(path.sep).join('/'), code: fs.readFileSync(f, 'utf8'), lang: langOf(f) }));
  } else {
    fail('.NET 反编译需要 ilspycmd（dotnet tool install -g ilspycmd）。当前未安装；浏览器内仍可解析 .NET 元数据得到类/方法签名骨架。');
  }
} else {
  // 纯文本透传
  try { const text = fs.readFileSync(input, 'utf8'); files = [{ path: path.basename(input), code: text, lang: langOf(input) }]; }
  catch (e) { fail('无法读取输入: ' + e.message); }
}

const json = JSON.stringify({ generatedBy: 'pf-decompile', source: input, files }, null, 2);
if (outArg) { fs.writeFileSync(outArg, json); process.stderr.write('pf-decompile: 已写入 ' + outArg + '（' + files.length + ' 个文件）\n'); }
else { process.stdout.write(json); }
