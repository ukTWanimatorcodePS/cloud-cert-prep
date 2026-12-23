import { expect, test } from '@playwright/test';
import { choose, currentQuestion, expectNoHorizontalOverflow, isMobile, loadBank, skipOnboarding, switchExam } from './helpers';

const bank = loadBank();

test('完整學習閉環：講義 → 完成 → 練習 → 答錯 → 錯題本 → 再測 → 重新整理仍保留', async ({ page }) => {
  await skipOnboarding(page);

  // 首頁 → F11 講義
  await page.getByTestId('continue-learning').click();
  await expect(page.getByRole('heading', { level: 1, name: /F11/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: '學習目標' })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // 標記完成
  await page.getByTestId('toggle-complete').click();
  await expect(page.getByText('已標記完成！')).toBeVisible();

  // 開始練習（練習模式：每題提交後看解析）
  await page.getByTestId('start-quiz-5').click();
  await expect(page.locator('#q-stem')).toBeVisible();

  const answered: string[] = [];
  for (let i = 0; i < 3; i++) {
    const q = await currentQuestion(page, bank);
    answered.push(q.id);
    await choose(page, q, i !== 0); // 第一題故意答錯
    const reveal = page.getByTestId('reveal').filter({ visible: true });
    await reveal.click();
    await expect(page.getByTestId(`explanation-${q.id}`)).toBeVisible();
    // 已提交：重複點擊不應再出現提交鈕
    await expect(page.getByTestId('reveal').filter({ visible: true })).toHaveCount(0);
    if (i === 0) await expect(page.getByTestId(`explanation-${q.id}`).getByText('答錯', { exact: true })).toBeVisible();
    if (i < 2) await page.getByTestId('next').filter({ visible: true }).click();
  }

  // 交卷（剩下題目未作答 → 確認框提示）
  if (isMobile(page)) {
    await page.getByRole('button', { name: '開啟題號導覽' }).click();
    await page.getByRole('dialog', { name: '題號導覽' }).getByRole('button', { name: '交卷' }).click();
  } else {
    await page.locator('aside').getByRole('button', { name: '交卷' }).click();
  }
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: '確定交卷' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '測驗結果' })).toBeVisible();
  await expect(page.getByText(/未作答以不得分計|全部作答/)).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // 錯題本
  await page.goto('./#/review');
  await expect(page.getByRole('tab', { name: /尚未訂正（1）/ })).toBeVisible();
  const wrongStem = (await currentStemOnReview(page)).trim();
  expect(bank.get(wrongStem)?.id).toBe(answered[0]);

  // 再做一次（錯題重測）並答對
  await page.getByRole('button', { name: '重測此題' }).click();
  const q = await currentQuestion(page, bank);
  await choose(page, q, true);
  await page.getByTestId('submit').filter({ visible: true }).click();
  await page.getByRole('button', { name: '確定交卷' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '測驗結果' })).toBeVisible();

  // 重新整理後仍保留：錯題移到「待複習」，不會答對一次就消失
  await page.goto('./#/review');
  await page.reload();
  await expect(page.getByRole('tab', { name: /待複習（1）/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /已掌握（0）/ })).toBeVisible();

  await page.goto('./#/');
  await page.reload();
  await expect(page.getByText('累計作答題數').locator('..')).toContainText('4');
  await expect(page.getByText(/已讀 1\//)).toBeVisible();
});

async function currentStemOnReview(page: import('@playwright/test').Page) {
  return page.locator('[role="tabpanel"] article h2').first().innerText();
}

test('切換證照並保存；兩張證照的錯題分開', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto('./#/courses/F11');
  await page.getByTestId('start-quiz-5').click();
  await choose(page, await currentQuestion(page, bank), false);
  await page.getByTestId('reveal').filter({ visible: true }).click();
  await page.goto('./#/review');
  await expect(page.getByRole('tab', { name: /尚未訂正（1）/ })).toBeVisible();
  await switchExam(page, 'SAA');
  await expect(page.getByText('目前沒有錯題')).toBeVisible();

  await page.goto('./#/');
  await expect(page.getByTestId('continue-learning')).toContainText('S11');
  await page.reload();
  await expect(page.getByRole('radiogroup', { name: '切換證照' }).getByRole('radio', { name: 'SAA' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: '先跳過' })).toHaveCount(0);
  await page.goto('./#/courses');
  await expect(page.getByRole('heading', { name: /^S2 / })).toBeVisible();
  await switchExam(page, 'AIF');
  await expect(page.getByRole('heading', { name: /^F1 / })).toBeVisible();
  await page.goto('./#/review');
  await expect(page.getByRole('tab', { name: /尚未訂正（1）/ })).toBeVisible();
});

test('沒有講義與題目的單元顯示準備中，不能開始練習', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto('./#/courses/F52');
  await expect(page.getByText('這份講義準備中')).toBeVisible();
  await expect(page.getByTestId('toggle-complete')).toHaveCount(0);
  await expect(page.getByTestId('start-quiz-5')).toBeDisabled();
});

test('未完成測驗可在重新整理後恢復', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto('./#/practice');
  await page.getByRole('radio', { name: /測驗模式/ }).check();
  await page.getByRole('button', { name: '開始練習' }).click();
  const q = await currentQuestion(page, bank);
  await choose(page, q, true);
  // 勾選狀態來自 IndexedDB（live query），出現代表已寫入；未等待就重新整理會在寫入前中斷
  await expect(page.locator('label.opt input:checked')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#q-stem')).toHaveText(q.stem);
  await expect(page.locator('label.opt input:checked')).toHaveCount(1);
  await page.goto('./#/');
  await expect(page.getByText('你有一份未完成的測驗')).toBeVisible();
  await page.getByRole('link', { name: '繼續作答' }).click();
  await expect(page.locator('#q-stem')).toHaveText(q.stem);
});

test('SAA 講義顯示必考核心觀念與對應練習題入口；不存在的單元顯示找不到頁面', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto('./#/courses/S11');
  await expect(page.getByRole('heading', { name: '必考核心觀念' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '對應練習題入口' })).toBeVisible();
  await expect(page.getByTestId('start-quiz-5')).toBeEnabled();
  await expectNoHorizontalOverflow(page);
  await page.goto('./#/courses/F99');
  await expect(page.getByText('找不到這個頁面')).toBeVisible();
});

test('深連結直接進站與重新整理（GitHub Pages 子路徑）', async ({ page }) => {
  await page.goto('./#/courses/F11');
  await expect(page.getByRole('heading', { level: 1, name: /F11/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /F11/ })).toBeVisible();
  await page.goto('./#/does-not-exist');
  await expect(page.getByText('找不到這個頁面')).toBeVisible();
});

test('主要頁面在此視窗寬度沒有橫向溢出', async ({ page }) => {
  await skipOnboarding(page);
  for (const path of ['#/', '#/courses', '#/courses/F11', '#/practice', '#/exam-info', '#/mock', '#/review', '#/stats', '#/settings', '#/me', '#/legal', '#/search?q=加密']) {
    await page.goto(`./${path}`);
    await page.waitForLoadState('networkidle');
    await expectNoHorizontalOverflow(page);
  }
});

test('手機版顯示底部導覽、桌面版顯示側欄', async ({ page }) => {
  await skipOnboarding(page);
  if (isMobile(page)) {
    const nav = page.getByRole('navigation', { name: '主要導覽（行動版）' });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole('link')).toHaveCount(5);
    const box = await nav.getByRole('link', { name: '首頁' }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  } else {
    await expect(page.getByRole('navigation', { name: '主要導覽', exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: '主要導覽（行動版）' })).toBeHidden();
  }
});
