# 任務：SITE（網站程式）

## 開始前

1. 確認自己在獨立的 git worktree 與分支。如果不是，先用 EnterWorktree 建一個，再開始改檔案。
2. 讀 `AGENTS.md`、`docs/PLAN.md`、`docs/CONTENT_SPEC.md`、`src/content/curriculum.json`。
3. 另外七個對話可能同時在工作。只改 `AGENTS.md` 分工表中自己那一列的檔案。

## 工作

把 `E:\LocalAI\Projects\ipas-security-prep`（只讀，不可修改）的網站程式複製過來，改成雙證照的 AWS 備考網站。
不要複製它的 `.git`、`node_modules`、`dist`、`test-results`、講義、題目、`question-registry.json`、`official-sources.json`、`docs`、`AGENTS.md`、`CLAUDE.md` 與交接檔。

1. **證照切換**：首次使用選 AIF 或 SAA，之後可隨時切換。進度、錯題、學習計畫、模擬考依證照分開。原本寫死的「初級／中級、I11～I22」改由 `curriculum.json` 的 exams → domains → tasks 驅動。
2. **題目格式**：`src/content/schema.ts` 依 `docs/CONTENT_SPEC.md` 改寫，支援單選 4 選 1、複選 5 選 2 與 6 選 3（選項 A～F）。解析頁顯示 `sources` 與考試指南版本。移除用不到的題組功能。
3. **模擬考**：65 題，依官方領域比重抽題，時間與及格分數讀 `curriculum.json` 的 `rules`。AWS 沒有公開量尺分數的換算方式，所以只顯示答對率與各領域表現，不可假裝算出 100～1,000 分。說明正式考試有 15 題不計分。複選採全對才得分，並註明這是本站的算法。
4. **內容可以不完整**：其他對話還在寫，缺講義或題目時要正常運作並顯示「準備中」。`draft` 題目不出現在正式練習。測試資料放 `tests/fixtures/`，不要在 `src/content/lessons`、`src/content/questions` 建檔。內容驗證規則要和 `scripts/check-content.mjs` 一致。
5. **名稱與儲存**：瀏覽器儲存一律 `aws-cert-` 開頭。不用 AWS 標誌；頁尾與條款寫明是獨立學習工具、與 AWS 無關。iPAS、資安工程師的字樣與連結全部換掉或移除，包括 AI 導師提示詞、`src/config/project.ts` 與 README。遠端 repo 尚未建立，網址用明確的待填值並列進回報。
6. **連接埠**：開發 25175、E2E 24180。設好 `.claude/launch.json` 後，在 `D:\LocalAI\Reports\StorageOptimization\2026-12-05\10_Local_AI_Port_Registry.md` 照既有格式新增一列，不動其他內容。
7. **合規**：使用者全域 `CLAUDE.md` 的 21 項上線合規檢查，逐條處理或列為「尚未處理」並寫原因。

安裝套件前先執行 `D:\LocalAI\Scripts\Check-DiskSpace.ps1 -Drive E -RequiredGB 2 -ExtractFactor 1`。

## 完成條件

- typecheck、lint、單元測試、build、E2E（本機設 `PW_CHANNEL=msedge`，含 axe）全部通過。
- 實際開網站確認：兩張證照都能切換、練題、看解析、跑模擬考。
- 每完成一塊就提交到自己的分支。不推送、不合併、不建立遠端 repo。
- `docs/reviews/SITE.md` 寫好：做了什麼、測試結果、21 項合規狀態、需要整合者處理的事。
