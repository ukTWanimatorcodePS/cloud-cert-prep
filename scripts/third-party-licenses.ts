/**
 * 產生 public/third-party-licenses.txt：隨網站發佈的第三方套件授權全文（MIT、BSD、ISC、Apache-2.0 都要求保留）。
 * 相依套件有增減或升級時執行 `npm run licenses`。
 */
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = execSync('npm ls --omit=dev --all --parseable', { encoding: 'utf8' });
const dirs = [...new Set(out.split(/\r?\n/).filter((d) => d.includes('node_modules')))];

const items = dirs.map((dir) => {
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { name: string; version: string; license?: string };
  const file = existsSync(dir) ? readdirSync(dir).find((f) => /^(licen[cs]e|copying)/i.test(f)) : undefined;
  return { ...pkg, text: file ? readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n').trim() : '' };
});
items.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

const body = items.map((i) => `${i.name} ${i.version}\n授權：${i.license ?? '未標示'}\n\n${i.text || '（套件未附授權全文，以上列授權名稱為準）'}`);
writeFileSync(
  'public/third-party-licenses.txt',
  `AWS 雲端證照備考室使用的第三方套件與授權\n由 npm run licenses 自動產生，共 ${items.length} 個套件。\n\n${'='.repeat(72)}\n${body.join(`\n\n${'='.repeat(72)}\n`)}\n`,
);
console.log(`已寫入 ${items.length} 個套件；未附全文：${items.filter((i) => !i.text).map((i) => i.name).join('、') || '無'}`);
console.log([...new Set(items.map((i) => i.license))].join('、'));
