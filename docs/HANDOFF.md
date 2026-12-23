# 總交接（整合者）

更新：2026-12-23。接手順序：本檔 → `AGENTS.md` → `docs/PLAN.md` → `docs/reviews/`。

## 現況

- 八個批次都已合併到本機 `main`。遠端是私人 repo `ukTWanimatorcodePS/cloud-cert-prep`（2026-12-24 上傳），網站還沒公開。
- 使用者於 2026-12-24 決定用 GitHub Pages 上線，讓網址點了就能用：<https://uktwanimatorcodeps.github.io/cloud-cert-prep/>。不讓搜尋引擎收錄（`index.html` 的 `noindex`）。repo 改 Public 與開啟 Pages 由使用者操作。本機也可用 `scripts/start-local.cmd` 開啟。
- **不可直接推送 `main`**：舊提交含本機使用者名稱。要更新遠端時，用 `git commit-tree "main^{tree}" -p publish -m "<說明>"` 建立提交，把本機 `publish` 分支指過去，再執行 `git push origin publish:main`。每次推送前都要使用者同意。
- 內容 28 份講義、418 題。`check-content.mjs` 0 錯誤、0 警告；型別檢查、lint、建置、319 項單元測試通過；E2E 78 項通過、8 項略過（要設 `PW_CHANNEL=msedge` 使用系統 Edge）。E2E 在改名與內容修正後重跑過（2026-12-23）。
- 已用正式內容開過網站：28 份講義頁都正常顯示，練題與解析正常。兩張證照的練題與模擬考都已開放並實際試過。

## 交叉複查（已完成）

- 418 題全部為 `ai-checked`，28 份講義查完並修正。做法與結果見 `docs/reviews/CODEX.md`。
- 網站名稱是「雲端證照備考室」，副標題「適用於 AWS AIF-C01、SAA-C03 考試」。曾短暫改名加上 AWS，因不符 AWS 商標指引第 7 條而改回，不要再把 AWS 放進名稱。儲存名稱前綴 `aws-cert-` 不變。

## 上線前還缺

- 用真的螢幕報讀軟體測試，要由人操作。
- 21 項合規逐條狀態在 `docs/reviews/SITE.md`。

## 注意

- 考試指南用 Amazon Quick，AWS 已改名 AWS Quick。題目沿用指南名稱，並在解析註明現名。
- 不要刪除或清理 worktree。

## 之後新增或修改題目時

1. 改過的題目先改回 `draft`、`verifiedAt` 設為 `null`。
2. 到 `D:\LocalAI\Workspaces\Claude\aws-cert-review`，把題目 ID 寫進 `recheck.json`，舊的 `out/RC1*` 移到 `pilot/`，執行 `node run2.mjs 2 RC1`。額度用完時會等到重置再接續；印出「停止」表示讀不到重置時間。
3. `node rc.mjs` 看結果；`APPLY=<日期> node rc.mjs` 把通過的標成 `ai-checked`，再執行 `npm run registry:sync`。

判斷尺度：只修會讓考生答錯或學錯的問題。冷門例外、版本或區域限制不必寫進教材。Codex 的意見要自己判斷，不照單全收。
