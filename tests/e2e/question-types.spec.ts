import { expect, test } from '@playwright/test';
import { choose, currentQuestion, expectNoHorizontalOverflow, loadBank, next, optionLocator, picks, reveal, skipOnboarding, switchExam } from './helpers';

const bank = loadBank();

test('複選連續快速勾選，每一個都要記到', async ({ page }) => {
  await skipOnboarding(page);
  await switchExam(page, 'SAA');
  await page.goto('./#/courses/S31');
  await page.getByTestId('start-quiz-10').click();
  let q = await currentQuestion(page, bank);
  while (q.options.length !== 6) {
    await choose(page, q, true);
    await reveal(page);
    await next(page, q);
    q = await currentQuestion(page, bank);
  }
  // 在同一個事件循環內連點，畫面來不及更新
  await page.locator('label.opt input').evaluateAll((els) => els.slice(0, 3).forEach((el) => (el as HTMLInputElement).click()));
  await expect(page.getByTestId('pick-count')).toContainText('3／3');
});

test('複選：選滿指定個數才能提交，全部選對才算答對；解析附官方依據', async ({ page }) => {
  await skipOnboarding(page);
  await switchExam(page, 'SAA');
  // S31 剛好 10 題，一定包含一題 5 選 2 與一題 6 選 3
  await page.goto('./#/courses/S31');
  await page.getByTestId('start-quiz-10').click();
  const sizes: number[] = [];
  for (let i = 0; i < 10; i++) {
    const q = await currentQuestion(page, bank);
    const need = q.correctOptionIds.length;
    const right = sizes.length === 0; // 第一題複選答對，第二題選滿但有一個錯
    if (need > 1) {
      await expect(page.getByRole('checkbox')).toHaveCount(q.options.length);
      const button = page.getByTestId('reveal').filter({ visible: true });
      const list = picks(q, right);
      for (const [k, o] of list.entries()) {
        await expect(button).toBeDisabled();
        await expect(page.getByTestId('pick-count')).toContainText(`${k}／${need}`);
        await optionLocator(page, o).click();
      }
      await expect(button).toBeEnabled();
      sizes.push(q.options.length);
    } else await choose(page, q, true);
    await reveal(page);
    const verdict = page.getByTestId(`explanation-${q.id}`);
    await expect(verdict.getByText(need === 1 || right ? '答對' : '答錯', { exact: true }).first()).toBeVisible();
    await expect(verdict.getByTestId('question-sources')).toContainText('SAA-C03');
    await expect(verdict.getByTestId('question-sources').getByRole('link').first()).toHaveAttribute('href', /^https:\/\/docs\.aws\.amazon\.com\//);
    await expectNoHorizontalOverflow(page);
    if (i < 9) await next(page, q);
  }
  expect(sizes.sort()).toEqual([5, 6]);
});
