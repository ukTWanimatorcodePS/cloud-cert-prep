# AWS 證照備考題庫｜共用規則

自用兼公開的中文備考網站，一個網站收兩張證照：
**AIF-C01**（AWS Certified AI Practitioner）與 **SAA-C03**（AWS Certified Solutions Architect – Associate）。
講義 → 練題 → 解析 → 錯題 → 模擬考。純靜態網站，無後端、無帳號。

閱讀順序：本檔 → `docs/PLAN.md`（分工與時程）→ `docs/CONTENT_SPEC.md`（內容規格）→ `docs/briefs/<批次>.md`（自己的任務）。
代碼：F 開頭是 AIF，S 開頭是 SAA。`F1` 是領域 1，`F11` 是該領域的 Task 1.1。

## 檔案分工（同時有多個對話在工作）

每個對話只能改自己那一列的檔案，其他檔案只讀。需要改別人的檔案時，寫進自己的回報，由整合者處理。

| 批次 | 負責 | 只能寫入 |
| --- | --- | --- |
| SITE | 網站程式 | 根目錄設定檔（`AGENTS.md`、`CLAUDE.md` 除外）、`.github/`、`.claude/launch.json`、`public/`、`tests/`、`src/`（`src/content/lessons/`、`src/content/questions/`、`src/content/curriculum.json` 除外）、`scripts/`（`check-content.mjs` 除外）、`docs/reviews/SITE.md` |
| F12 | AIF 領域 1、2 | `src/content/{lessons,questions}/F1/`、`F2/`、`docs/reviews/F12.md` |
| F3 | AIF 領域 3 | `src/content/{lessons,questions}/F3/`、`docs/reviews/F3.md` |
| F45 | AIF 領域 4、5 | `src/content/{lessons,questions}/F4/`、`F5/`、`docs/reviews/F45.md` |
| S1 | SAA 領域 1 | `src/content/{lessons,questions}/S1/`、`docs/reviews/S1.md` |
| S2 | SAA 領域 2 | `src/content/{lessons,questions}/S2/`、`docs/reviews/S2.md` |
| S3 | SAA 領域 3 | `src/content/{lessons,questions}/S3/`、`docs/reviews/S3.md` |
| S4 | SAA 領域 4 | `src/content/{lessons,questions}/S4/`、`docs/reviews/S4.md` |
| 整合者 | 規格、合併、驗收 | `AGENTS.md`、`CLAUDE.md`、`docs/PLAN.md`、`docs/CONTENT_SPEC.md`、`docs/briefs/`、`src/content/curriculum.json`、`scripts/check-content.mjs`、題目 ID 登記檔 |

- 在自己的 worktree 與分支工作。每完成一個任務（一份講義加它的題目）就提交一次到自己的分支，用量中斷時才不會遺失進度。
- 不合併、不推送、不切換別人的分支。
- `E:\LocalAI\Projects\ipas-security-prep` 與 `E:\LocalAI\iPAS_AI_Application_Planning` 是已上線的專案，只能讀，不可修改。

## 必須遵守

- 題目全部自編。不可收錄、改寫或參考任何「考古題」、dump 網站或 AWS 官方練習題；AWS 考試有保密協議。
- 考試指南原文不整段複製，用自己的話寫並附連結。
- 不使用 AWS 標誌，不可寫成官方或 AWS 認可的網站。
- 題目 ID 合併後永不變更或重用；淘汰改 `reviewStatus: "retired"`。
- AI 寫的內容先標 `draft`。撰寫者不可複查自己寫的內容；由另一個對話複查通過後才改 `ai-checked`。只有真人專家審過才能標 `human-reviewed`。
- IndexedDB、localStorage 名稱一律用 `aws-cert-` 開頭，避免和同網域的另外兩個備考網站互相覆蓋。
- 開發伺服器用 25175，E2E 用 24180。
- 不放 API 金鑰、電子郵件或其他個資。
- 未經使用者同意，不推送、不建立遠端 repo、不公開。

## 檢查

```bash
node scripts/check-content.mjs F1 F2   # 只檢查指定領域，不需要安裝套件
node scripts/check-content.mjs         # 全部
```
