#!/usr/bin/env node
/* 原创性扫描：检查 lab/ 与主入口是否残留参考站点品牌、旧目录/路由、旧类名与旧文案。
   用法：node tools/originality-scan.mjs
   退出码：0 = 通过；1 = 发现高风险残留。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'vendor', '3d']);
const TEXT_EXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.md', '.txt', '.csv']);

const REFERENCE_PHRASES = [
  '铜匠十点睡觉', '铜匠', 'tongjiang', 'lab.tongjiang.app',
  '只靠一只斜槽和一块挡板', '能不能把平抛拆成两个分运动', '认识器材', '先做竖直',
  '末端要水平', '描四个点', '定时间间隔', '水平是匀速', '换一条刻线', '两种偏大',
  '课本3D实验', 'GAN_3D_COURSES', 'GAN_3D_READY', 'view3dLab', 'view3dCourse'
];

const SLUG_RE = /\b[a-z0-9]+(?:-[a-z0-9]+)*-step\b/;
const REF_ID_RE = /\bid\s*=\s*["'](gl|tabL|tabR|steps|seccv|secview|anno|console|countdown|eqb|flash|labels|chart|foot|toast)["']/;
const REF_CLASS_RE = /\bclass(?:Name)?\s*=\s*["'][^"']*\b(cur|done|nav|warn)\b/;
const OLD_PATH_RE = /(?:^|["'(\s])(?:\.\.?\/)?3d\/lib\/|tongjiang-lab|covers\/|courses\//;
const CLASS_ATTR_RE = /\bclass(?:Name)?\s*=\s*["']([^"']+)["']/g;
const ID_ATTR_RE = /\bid\s*=\s*["']([^"']+)["']/g;
const EXT_URL_RE = /https?:\/\/[^\s"'<>)]+/g;

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.isDirectory()) {
      if (!SKIP_DIRS.has(ent.name)) walk(path.join(dir, ent.name), out);
    } else if (TEXT_EXT.has(path.extname(ent.name).toLowerCase())) {
      out.push(path.join(dir, ent.name));
    }
  }
  return out;
}

const issues = [];
function report(file, lineNo, rule, snippet) {
  issues.push({ file: path.relative(ROOT, file), line: lineNo, rule, snippet: snippet.trim().slice(0, 140) });
}

/* 1) 全仓文本：参考站品牌 / 旧 slug / 旧文案 / 旧资源路径（vendor 与 3d 跳过） */
const files = [path.join(ROOT, 'index.html'), ...walk(path.join(ROOT, 'lab')), ...walk(path.join(ROOT, 'docs')), ...walk(path.join(ROOT, 'tools'))]
  .filter((f) => fs.existsSync(f) && !f.endsWith('originality-scan.mjs'));

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  const isLabSource = path.relative(ROOT, file).startsWith('lab' + path.sep) &&
    !path.relative(ROOT, file).includes('README.md');
  lines.forEach((line, i) => {
    for (const phrase of REFERENCE_PHRASES) {
      if (line.includes(phrase)) report(file, i + 1, `参考站品牌/旧内容：「${phrase}」`, line);
    }
    const slug = line.match(SLUG_RE);
    if (slug) report(file, i + 1, `旧课程 slug 命名：${slug[0]}`, line);
    if (REF_ID_RE.test(line)) report(file, i + 1, '参考站旧 id', line);
    if (file.endsWith('index.html') || file.endsWith('.js') || file.endsWith('.html')) {
      if (REF_CLASS_RE.test(line)) report(file, i + 1, '参考站旧 class（cur/done/k/nav/warn）', line);
    }
    if (OLD_PATH_RE.test(line)) report(file, i + 1, '旧资源/目录路径', line);
  });

  /* 2) lab/ 源码命名空间与外部链接检查 */
  if (isLabSource) {
    lines.forEach((rawLine, i) => {
      const line = rawLine.replace(/\$\{[^}]*\}/g, 'X');
      for (const m of line.matchAll(CLASS_ATTR_RE)) {
        const tokens = m[1].split(/\s+/).filter(Boolean);
        const bad = tokens.filter((t) => !(t.startsWith('gx-') || t.startsWith('is-') || t === 'X'));
        if (bad.length) report(file, i + 1, `class 未使用 gx-/is- 前缀：${bad.join(' ')}`, rawLine);
      }
      for (const m of line.matchAll(ID_ATTR_RE)) {
        const id = m[1];
        if (!(id.startsWith('gx-') || id === 'X')) report(file, i + 1, `id 未使用 gx- 前缀：${id}`, rawLine);
      }
      for (const m of rawLine.matchAll(EXT_URL_RE)) {
        report(file, i + 1, `lab 源码出现外部 URL：${m[0]}`, rawLine);
      }
    });
  }
}

/* 3) 旧 3d/ 目录不应留在仓库中 */
if (fs.existsSync(path.join(ROOT, '3d'))) {
  report(path.join(ROOT, '3d'), 0, '仓库仍存在旧 3d/ 目录，应移出仓库', '3d/');
}

/* 4) 主入口应已接入 lab/ */
const main = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (!main.includes('viewLabHub') || !main.includes('labBase()') || !main.includes('lab3d-frame')) {
  report(path.join(ROOT, 'index.html'), 0, '主入口未接入新 lab/ 工作台', 'viewLabHub / labBase / lab3d-frame');
}

const grouped = new Map();
for (const it of issues) {
  const k = `${it.file}:${it.line}`;
  if (!grouped.has(k)) grouped.set(k, []);
  grouped.get(k).push(it);
}
if (issues.length) {
  console.error(`原创性扫描未通过：发现 ${issues.length} 处高风险项`);
  for (const [k, list] of grouped) {
    console.error(`- ${k}`);
    for (const it of list) console.error(`    · [${it.rule}] ${it.snippet}`);
  }
  process.exit(1);
} else {
  console.log(`原创性扫描通过：共检查 ${files.length} 个文本文件，0 处参考站品牌/旧 slug/旧类名/旧路径/外部链接残留。`);
  console.log('说明：three.min.js 及其许可目录（vendor）按第三方组件单独登记，不参与命名空间扫描。');
}