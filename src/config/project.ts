/* 專案公開資訊（不含任何個人資料或金鑰） */

/** 網站版本（與 package.json 的 version 一致；單元測試會檢查） */
export const APP_VERSION = '0.1.0';

/** 網站名稱。AWS 商標指引第 7 條：不可把 AWS 放進產品或服務名稱 */
export const SITE_NAME = '雲端證照備考室';
/** 副標題。格式依 AWS 商標指引第 13 條：自己的品牌＋適用於＋AWS 名稱 */
export const SITE_TAGLINE = '適用於 AWS AIF-C01、SAA-C03 考試';

/**
 * 公開的 GitHub repo 網址（結尾不加斜線），用於聯絡與「回報錯誤」連結。
 * 設為 null 時畫面不顯示連結；`npm run check:release` 會擋下部署。
 */
export const REPO_URL: string | null = 'https://github.com/ukTWanimatorcodePS/cloud-cert-prep';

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
