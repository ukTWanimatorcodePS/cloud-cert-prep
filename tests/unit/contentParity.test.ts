/** 網站的載入驗證必須和整合者的 scripts/check-content.mjs 一致：用同一批資料跑兩邊比對 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lessonFiles, questionFiles } from '#content-files';
import { questionSchema } from '../../src/content/schema';

type Json = Record<string, unknown> & { explanation: Record<string, unknown>; options: { id: string; text: string }[]; correctOptionIds: string[] };
const FILE = 'questions/F1/F11.json';
const original = JSON.parse(questionFiles[`./${FILE}`]) as Json[];
let root = '';
const write = (path: string, text: string) => {
  const full = join(root, 'src/content', path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const check = (...domains: string[]) => spawnSync(process.execPath, [join(root, 'scripts/check-content.mjs'), ...domains], { encoding: 'utf8' });

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'aws-cert-parity-'));
  mkdirSync(join(root, 'scripts'));
  mkdirSync(join(root, 'src/content'), { recursive: true });
  copyFileSync('scripts/check-content.mjs', join(root, 'scripts/check-content.mjs'));
  copyFileSync('src/content/curriculum.json', join(root, 'src/content/curriculum.json'));
  for (const [path, load] of Object.entries(lessonFiles)) write(path, await load());
  for (const [path, text] of Object.entries(questionFiles)) write(path, text);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('和 check-content.mjs 一致', () => {
  it('兩邊都接受完整的領域', () => {
    const r = check('S1', 'S2', 'S3', 'F2');
    expect(r.stdout).toContain('0 個錯誤');
    expect(r.status).toBe(0);
  });

  const cases: [string, (q: Json) => void][] = [
    ['不改', () => {}],
    ['ID 流水號不是四位', (q) => (q.id = 'original-F11-1')],
    ['領域不符', (q) => (q.domain = 'F2')],
    ['考試指南版本不符', (q) => (q.guideVersion = 'AIF-C01 v1.0')],
    ['題幹太短', (q) => (q.stem = '太短')],
    ['少一個選項', (q) => q.options.pop()],
    ['選項順序不對', (q) => q.options.reverse()],
    ['選項文字重複', (q) => (q.options[1].text = q.options[0].text)],
    ['空白選項', (q) => (q.options[1].text = ' ')],
    ['兩個正解的單選', (q) => (q.correctOptionIds = ['A', 'B'])],
    ['正解不存在', (q) => (q.correctOptionIds = ['E'])],
    ['題型不存在', (q) => (q.type = 'ordering')],
    ['缺摘要', (q) => delete q.explanation.summary],
    ['缺一個選項解析', (q) => delete (q.explanation.optionRationales as Record<string, string>).A],
    ['解析開頭不符', (q) => ((q.explanation.optionRationales as Record<string, string>)[q.correctOptionIds[0]] = '錯誤的說明文字')],
    ['解析用代號指稱選項', (q) => (q.explanation.commonTrap = '很多人會選答案 B，因為沒看清楚')],
    ['難度不存在', (q) => (q.difficultyTier = 'hard')],
    ['題型分類不存在', (q) => (q.questionType = 'trivia')],
    ['沒有來源', (q) => (q.sources = [])],
    ['來源不是 https', (q) => (q.sources = [{ title: '測試頁面', url: 'http://example.com', checkedAt: '2026-12-22' }])],
    ['撰寫方式不符', (q) => (q.authoring = 'human')],
    ['缺標籤', (q) => delete q.tags],
    ['審核狀態不存在', (q) => (q.reviewStatus = 'done')],
    ['草稿卻有查核日', (q) => (q.reviewStatus = 'draft')],
  ];
  it.each(cases)('%s：兩邊判斷相同', (_name, change) => {
    const q = structuredClone(original[0]);
    change(q);
    write(FILE, JSON.stringify([q]));
    // 只看逐題的錯誤；題數等整份檔案的規則由 check-content.mjs 負責
    const errors = check('F1').stdout.split('\n').filter((l) => l.startsWith(`錯誤  ${FILE} `));
    const site = questionSchema.safeParse(q).success && q.guideVersion === 'AIF-C01 v1.2';
    expect(site, errors.join('\n')).toBe(errors.length === 0);
  });
});
