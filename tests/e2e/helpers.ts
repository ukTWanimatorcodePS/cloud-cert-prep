import { expect, type Locator, type Page } from '@playwright/test';
import { questionFiles } from '../fixtures/content/files';

export interface Q {
  id: string;
  stem: string;
  task: string;
  options: { id: string; text: string }[];
  correctOptionIds: string[];
  reviewStatus: string;
}

/** 從測試題庫讀出答案（和 dist-e2e 用的是同一份資料；格式錯誤的檔案略過） */
export function loadBank(): Map<string, Q> {
  const map = new Map<string, Q>();
  for (const text of Object.values(questionFiles)) {
    try {
      for (const q of JSON.parse(text) as Q[]) map.set(q.stem, q);
    } catch {
      // F33 刻意放格式錯誤的檔案
    }
  }
  return map;
}

export async function skipOnboarding(page: Page) {
  await page.goto('./');
  const skip = page.getByRole('button', { name: '先跳過' });
  await skip.click();
  await expect(skip).toBeHidden();
}

export async function switchExam(page: Page, tag: 'AIF' | 'SAA') {
  const radio = page.getByRole('radiogroup', { name: '切換證照' }).getByRole('radio', { name: tag });
  await radio.click();
  await expect(radio).toHaveAttribute('aria-checked', 'true');
}

export async function currentQuestion(page: Page, bank: Map<string, Q>): Promise<Q> {
  const stem = (await page.locator('#q-stem').innerText()).trim();
  const q = bank.get(stem);
  if (!q) throw new Error(`題庫找不到題幹：${stem}`);
  return q;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, (c) => '\\' + c);
}

/**
 * 依「完整選項文字」精確點選，避免只命中部分文字。
 * 選項每次打亂，畫面代號不等於題庫原始代號，因此只比對文字，代號接受任何字母。
 */
export function optionLocator(root: Page | Locator, opt: { id: string; text: string }) {
  return root.locator('label.opt').filter({ hasText: new RegExp(`^\\s*[A-F]\\.\\s*${escapeRegExp(opt.text)}\\s*$`) });
}

/** 要點選的選項：答錯時先選一個錯的，再補足複選題要求的個數 */
export function picks(q: Q, correct: boolean) {
  const right = q.options.filter((o) => q.correctOptionIds.includes(o.id));
  if (correct) return right;
  const wrong = q.options.find((o) => !q.correctOptionIds.includes(o.id))!;
  return [wrong, ...right.slice(1)];
}

export async function choose(root: Page | Locator, q: Q, correct: boolean) {
  for (const o of picks(q, correct)) await optionLocator(root, o).first().click();
}

export async function reveal(page: Page) {
  await page.getByTestId('reveal').filter({ visible: true }).click();
}

export async function next(page: Page, q: Q) {
  await page.getByTestId('next').filter({ visible: true }).click();
  await expect(page.locator('#q-stem')).not.toHaveText(q.stem);
}

/** 交卷並確認 */
export async function submitQuiz(page: Page) {
  if (isMobile(page)) {
    await page.getByRole('button', { name: '開啟題號導覽' }).click();
    await page.getByRole('dialog', { name: '題號導覽' }).getByRole('button', { name: '交卷' }).click();
  } else await page.locator('aside').getByRole('button', { name: '交卷' }).click();
  await page.getByRole('button', { name: '確定交卷' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '測驗結果' })).toBeVisible();
}

export async function expectNoHorizontalOverflow(page: Page) {
  // 以 clientWidth（版面視窗寬度）比較：行動裝置模擬下 innerWidth 會隨溢出內容放大，無法偵測溢出
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, '頁面不應有橫向溢出').toBeLessThanOrEqual(0);
}

export function isMobile(page: Page) {
  return (page.viewportSize()?.width ?? 1200) < 1024;
}
