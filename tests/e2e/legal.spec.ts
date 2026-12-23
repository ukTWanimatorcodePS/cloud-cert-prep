import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow, isMobile, skipOnboarding } from './helpers';

test('隱私權與使用條款：每頁都有連結，可用鍵盤到達各段落', async ({ page }) => {
  await skipOnboarding(page);
  const link = page.getByRole('link', { name: '隱私權與使用條款' }).filter({ visible: true });
  if (isMobile(page)) await link.scrollIntoViewIfNeeded();
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: '隱私權與使用條款' })).toBeVisible();
  for (const name of ['隱私權政策', '查詢、匯出與刪除資料', 'Cookie 與本機儲存', '服務條款', '內容來源與授權', '營運者與聯絡方式'])
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  await page.getByRole('link', { name: '服務條款' }).press('Enter');
  await expect(page.getByRole('heading', { level: 2, name: '服務條款' })).toBeFocused();
  await expectNoHorizontalOverflow(page);
});

test('瀏覽各頁不連到外部網站，也不設定 Cookie（與隱私權政策一致）', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(origin)) external.push(r.url());
  });
  await skipOnboarding(page);
  for (const p of ['#/', '#/courses/F11', '#/practice', '#/exam-info', '#/settings', '#/legal']) {
    await page.goto(`./${p}`);
    await page.waitForLoadState('networkidle');
  }
  expect(external).toEqual([]);
  expect(await context.cookies()).toEqual([]);
});
