import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import { choose, currentQuestion, expectNoHorizontalOverflow, isMobile, loadBank, skipOnboarding } from './helpers';

/**
 * 上線前無障礙檢查（WCAG 2.2 AA）。axe 只能找出部分問題，通過不代表完全無障礙。
 */
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const bank = loadBank();
const ROUTES = ['', 'plan', 'courses', 'courses/F22', 'courses/F52', 'courses/S21', 'practice', 'exam-info', 'mock', 'sprint', 'review', 'stats', 'settings', 'me', 'search?q=加密', 'legal', 'no-such-page'];

interface AxeNode { target: unknown[]; failureSummary?: string }
interface AxeResult { violations: { id: string; impact: string; nodes: AxeNode[] }[] }

async function scan(page: Page, where: string): Promise<string[]> {
  await page.evaluate(axeSource);
  const r = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (c: Document, o: object) => Promise<AxeResult> } }).axe;
    return axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] });
  });
  return r.violations.map((v) => `${where}｜${v.id}（${v.impact}）×${v.nodes.length}：${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} → ${(n.failureSummary ?? '').split('\n')[1]?.trim()}`).join(' ‖ ')}`);
}

async function open(page: Page, route: string) {
  await page.goto(`./#/${route}`);
  await expect(page.locator('main h1').first()).toBeVisible();
}

for (const theme of ['light', 'dark'] as const)
  test(`axe：各頁沒有 WCAG 2.2 AA 違規（${theme}）`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await page.goto('./');
    await expect(page.getByRole('dialog')).toBeVisible();
    const found = await scan(page, '首次設定');
    await skipOnboarding(page);
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(theme);
    const titles: string[] = [];
    for (const r of ROUTES) {
      await open(page, r);
      titles.push(await page.title());
      found.push(...(await scan(page, r || '首頁')));
    }
    expect(new Set(titles).size, '每頁的分頁標題都不同').toBe(ROUTES.length);
    // 作答、解析、結果
    await open(page, 'courses/F11');
    await page.getByTestId('start-quiz-5').click();
    const q = await currentQuestion(page, bank);
    found.push(...(await scan(page, '作答')));
    await choose(page, q, false);
    await page.getByTestId('reveal').filter({ visible: true }).click();
    await expect(page.getByTestId(`explanation-${q.id}`)).toBeVisible();
    found.push(...(await scan(page, '解析')));
    if (isMobile(page)) {
      await page.getByRole('button', { name: '開啟題號導覽' }).click();
      found.push(...(await scan(page, '題號導覽')));
      await page.getByRole('dialog', { name: '題號導覽' }).getByRole('button', { name: '交卷' }).click();
    } else await page.locator('aside').getByRole('button', { name: '交卷' }).click();
    found.push(...(await scan(page, '交卷確認')));
    await page.getByRole('button', { name: '確定交卷' }).click();
    await expect(page.getByRole('heading', { level: 1, name: '測驗結果' })).toBeVisible();
    found.push(...(await scan(page, '結果')));
    await open(page, 'review');
    found.push(...(await scan(page, '錯題本（有題目）')));
    expect(found, found.join('\n')).toEqual([]);
  });

test('axe：高對比、程式碼區塊與 AI 導師視窗', async ({ page }) => {
  test.setTimeout(90_000);
  const found: string[] = [];
  await page.route('https://api.openai.com/**', (r) =>
    r.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify({ data: [{ id: 'test-model' }] }) }),
  );
  await skipOnboarding(page);
  await open(page, 'settings');
  await page.getByTestId('tutor-enable').check();
  const form = page.getByTestId('byok-settings').first();
  await form.getByRole('combobox', { name: /^AI 服務/ }).selectOption('openai');
  await form.getByRole('combobox', { name: /^模型/ }).fill('test-model');
  await form.getByTestId('byok-key').fill('sk-e2e-FAKE-KEY-0000');
  await form.getByTestId('byok-save').click();
  await expect(form.getByRole('status')).toContainText('已儲存。已連線');
  found.push(...(await scan(page, '設定（導師開啟）')));
  await open(page, 'courses/F21');
  await page.getByTestId('tutor-fab').click();
  await expect(page.getByTestId('tutor-chat')).toBeVisible();
  found.push(...(await scan(page, 'AI 導師視窗')));
  await page.getByTestId('tutor-minimize').click();

  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await open(page, 'courses/F11');
    await expect(page.locator('main pre').first()).toBeVisible();
    found.push(...(await scan(page, `程式碼區塊 ${theme}`)));
    await page.evaluate(() => (document.documentElement.dataset.contrast = 'high'));
    for (const r of ['', 'courses/F22', 'practice', 'stats']) {
      await open(page, r);
      found.push(...(await scan(page, `高對比 ${theme} ${r || '首頁'}`)));
    }
    await page.evaluate(() => delete document.documentElement.dataset.contrast);
  }
  expect(found, found.join('\n')).toEqual([]);
});

test('放大 200% 與 320px 寬度都不會橫向溢出', async ({ page }) => {
  await skipOnboarding(page);
  // 1280px 視窗放大 200% 等於 640px 寬；WCAG 1.4.10 要求 320px 寬可重排
  for (const width of [640, 320]) {
    await page.setViewportSize({ width, height: 512 });
    for (const r of ROUTES) {
      await open(page, r);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect.soft(over, `${width}px ${r || '首頁'}`).toBeLessThanOrEqual(0);
    }
  }
});

test('只用鍵盤完成：講義 → 練習 → 作答 → 看解析 → 交卷', async ({ page }) => {
  test.skip(isMobile(page), '桌面版流程');
  await skipOnboarding(page);
  const tabTo = async (match: () => boolean, label: string) => {
    for (let i = 0; i < 150; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(match)) {
        const visible = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const s = getComputedStyle(el.closest('label.opt') ?? el);
          return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2;
        });
        expect(visible, `${label} 的焦點框看得見`).toBe(true);
        return;
      }
    }
    throw new Error(`Tab 到不了：${label}`);
  };
  await tabTo(() => (document.activeElement as HTMLElement)?.dataset.testid === 'continue-learning', '繼續學習');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: /F11/ })).toBeVisible();
  await tabTo(() => (document.activeElement as HTMLElement)?.dataset.testid === 'start-quiz-5', '開始練習');
  await page.keyboard.press('Enter');
  await expect(page.locator('#q-stem')).toBeVisible();
  for (let k = (await currentQuestion(page, bank)).correctOptionIds.length; k > 0; k--) {
    await tabTo(() => !!document.activeElement?.closest('label.opt'), '選項');
    await page.keyboard.press('Space');
  }
  await tabTo(() => (document.activeElement as HTMLElement)?.dataset.testid === 'reveal', '提交');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-testid^="explanation-"]')).toBeVisible();
  await tabTo(() => document.activeElement?.textContent?.trim() === '交卷', '交卷');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await tabTo(() => document.activeElement?.textContent?.trim() === '確定交卷', '確定交卷');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: '測驗結果' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('手機功能選單：焦點留在視窗內，Esc 關閉後回到按鈕', async ({ page }) => {
  test.skip(!isMobile(page), '只有手機版有功能選單');
  await skipOnboarding(page);
  const btn = page.getByRole('button', { name: '開啟功能選單' });
  await btn.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: '功能選單' });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((d) => d.contains(document.activeElement)), `第 ${i + 1} 次 Tab`).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(btn).toBeFocused();
});
