import { expect, test } from '@playwright/test';
import { choose, currentQuestion, expectNoHorizontalOverflow, loadBank, next, skipOnboarding, submitQuiz, switchExam } from './helpers';

const bank = loadBank();

test('AIF 模擬考：65 題、90 分鐘；交卷前不顯示答案，結果只有答對率與各領域表現', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto('./#/mock');
  await expect(page.getByTestId('mock-size')).toHaveText('65 題／90 分鐘');
  await expect(page.getByTestId('mock-domains').getByRole('row')).toHaveCount(6);
  await page.getByTestId('start-mock').click();
  for (let i = 0; i < 3; i++) {
    const q = await currentQuestion(page, bank);
    await choose(page, q, i < 2);
    await expect(page.getByTestId('reveal')).toHaveCount(0);
    await next(page, q);
  }
  await submitQuiz(page);
  await expect(page.getByTestId('domain-scores')).toContainText('F5');
  const notes = page.getByTestId('score-notes');
  await expect(notes).toContainText('不換算');
  await expect(notes).toContainText('15 題不計分');
  await expect(notes).toContainText('本站');
  await expect(page.getByText('2/65', { exact: true })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('SAA 題庫不足時提供縮短版，並列出各領域還差幾題', async ({ page }) => {
  await skipOnboarding(page);
  await switchExam(page, 'SAA');
  await page.goto('./#/mock');
  await expect(page.getByRole('heading', { name: '縮短版模擬考' })).toBeVisible();
  await expect(page.getByTestId('mock-domains')).toContainText('還差');
  await page.getByTestId('start-mock').click();
  const q = await currentQuestion(page, bank);
  expect(q.task).toMatch(/^S/);
  await choose(page, q, true);
  await submitQuiz(page);
  await expect(page.getByTestId('domain-scores')).toContainText('S4');
});
