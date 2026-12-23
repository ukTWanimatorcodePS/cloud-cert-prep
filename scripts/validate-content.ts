#!/usr/bin/env node
/**
 * 內容驗證：npm run validate:content
 *   1. 網站載入時會略過的壞檔與壞題（視為錯誤）、近似重複、LaTeX、已知錯誤說法、已釋出 ID 是否遺失。
 *   2. 檔案已齊全的領域，再執行 scripts/check-content.mjs 的完整規則；還沒寫完的領域只列進度，不擋部署。
 *   --sync-registry：把已釋出的題目 ID 加入 src/content/question-registry.json（只增不減，由整合者執行）。
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { curriculumSchema } from '../src/content/schema.ts';
import { validateContent } from '../src/content/validate.ts';

const content = join(process.cwd(), 'src', 'content');
const registryPath = join(content, 'question-registry.json');

function readTree(folder: string, extension: string): Record<string, string> {
  const base = join(content, folder);
  if (!existsSync(base)) return {};
  const files = readdirSync(base, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith(extension));
  return Object.fromEntries(files.map((f) => [`${folder}/${f.replace(/\\/g, '/')}`, readFileSync(join(base, f), 'utf8')]));
}

const curriculum = curriculumSchema.parse(JSON.parse(readFileSync(join(content, 'curriculum.json'), 'utf8')));
const registry: { note: string; ids: string[] } = existsSync(registryPath)
  ? JSON.parse(readFileSync(registryPath, 'utf8'))
  : { note: '已釋出的題目 ID，永不刪除或重用；由 npm run registry:sync 更新。', ids: [] };

const result = validateContent({ curriculum, questionFiles: readTree('questions', '.json'), lessonFiles: readTree('lessons', '.md'), registry: registry.ids });

if (process.argv.includes('--sync-registry')) {
  const released = result.questions.filter((q) => q.reviewStatus !== 'draft').map((q) => q.id);
  registry.ids = [...new Set([...registry.ids, ...released])].sort();
  writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
  console.log(`已同步題目 ID 登記檔：${registry.ids.length} 筆`);
}

const complete: string[] = [];
for (const exam of curriculum.exams) {
  const rows = result.coverage.filter((r) => r.exam === exam.code);
  const sum = (key: 'released' | 'total' | 'target') => rows.reduce((a, r) => a + r[key], 0);
  console.log(`\n【${exam.code}】講義 ${rows.filter((r) => r.hasLesson).length}／${rows.length}；題目 ${sum('total')}／${sum('target')}，已釋出 ${sum('released')}`);
  for (const d of exam.domains) {
    const own = rows.filter((r) => r.domain === d.code);
    if (own.every((r) => r.hasLesson && r.total)) complete.push(d.code);
    console.log(`  ${d.code} ${own.map((r) => `${r.code}：${r.hasLesson ? '講義✓' : '講義—'} ${r.total}／${r.target} 題`).join('；')}`);
  }
}

for (const w of result.warnings) console.warn(`警告  ${w.at}：${w.message}`);
for (const e of result.errors) console.error(`錯誤  ${e.at}：${e.message}`);
console.log(`\n網站載入檢查：${result.errors.length} 個錯誤、${result.warnings.length} 個警告，共 ${result.questions.length} 題。自動檢查通過不代表人工審核通過。`);

let failed = result.errors.length > 0;
if (complete.length) {
  console.log(`\n檔案齊全的領域（${complete.join('、')}）執行完整規則：`);
  failed = spawnSync(process.execPath, [join('scripts', 'check-content.mjs'), ...complete], { stdio: 'inherit' }).status !== 0 || failed;
}
process.exit(failed ? 1 : 0);
