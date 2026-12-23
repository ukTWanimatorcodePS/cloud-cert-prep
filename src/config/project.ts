/* 專案公開資訊（不含任何個人資料或金鑰） */

/** 網站版本（與 package.json 的 version 一致；單元測試會檢查） */
export const APP_VERSION = '0.1.0';

/** 網站名稱（使用者於 2026-12-23 決定）。AWS 只用來說明證照範圍；畫面、條款與 README 都要保留「與 AWS 無關，也未經 AWS 認可」 */
export const SITE_NAME = 'AWS 雲端證照備考室';

/**
 * 【待填】公開的 GitHub repo 網址，格式：https://github.com/<帳號>/<repo>（結尾不加斜線）。
 * 遠端 repo 還沒建立，所以先留 null：畫面不顯示「回報錯誤」等連結，也不會有壞連結。
 * 公開部署前一定要填；`npm run check:release` 會檢查，部署流程沒通過就不會發布。
 */
export const REPO_URL: string | null = null;

/** 營運者的公開名稱（GitHub 帳號）；不放電子郵件或地址 */
export const OPERATOR = 'ukTWanimatorcodePS';

/**
 * 產生「回報錯誤」的 GitHub Issue 連結。
 * 只帶入題目 ID／講義代碼與名稱，不帶入使用者的作答紀錄或任何個人資料。
 * REPO_URL 還沒填時回傳 null，呼叫端不顯示連結。
 */
export function reportIssueUrl(target: { kind: 'question' | 'lesson'; id: string; title?: string }, repo: string | null = REPO_URL): string | null {
  if (!repo) return null;
  const label = target.kind === 'question' ? '題目' : '講義';
  const title = `［${label}回報］${target.id}${target.title ? ` ${target.title}` : ''}`;
  const body = [
    `${label}：${target.id}`,
    '',
    '問題描述（哪一句、哪個選項或解析有誤）：',
    '',
    '建議修正與依據（AWS 官方文件或其他可查證的一手來源）：',
    '',
  ].join('\n');
  const q = new URLSearchParams({ title, body });
  return `${repo}/issues/new?${q.toString()}`;
}
