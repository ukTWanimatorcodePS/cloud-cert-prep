# 雲端證照備考室

適用於 AWS AIF-C01、SAA-C03 考試：<https://uktwanimatorcodeps.github.io/cloud-cert-prep/>

準備兩張 AWS 證照的免費中文備考網站：讀講義 → 練題 → 看解析 → 訂正錯題 → 模擬考。

- **AIF-C01**：AWS Certified AI Practitioner
- **SAA-C03**：AWS Certified Solutions Architect – Associate

> 個人製作的獨立學習工具，**與 Amazon Web Services（AWS）無關，也未經 AWS 贊助、認可或授權**。講義與題目全部自編，不收錄考古題、外流題或官方練習題。考試規則以[官方考試指南](https://docs.aws.amazon.com/aws-certification/latest/examguides/aws-certification-exam-guides.html)為準。

**狀態：** 28 份講義、418 題，由 AI 撰寫、另一個 AI 複查，尚未經真人專家審核。更新內容見 [CHANGELOG.md](CHANGELOG.md)。

## 功能

- 一個網站切換兩張證照，進度、錯題、學習計畫與模擬考分開記錄
- 單選（4 選 1）與複選（5 選 2、6 選 3）；每次作答打亂選項
- 解析附官方依據、查核日期與考試指南版本
- 依官方領域比重組成的 65 題限時模擬考；只顯示答對率與各領域表現，不換算官方量尺分數
- 錯題本與間隔複習、學習計畫、考前衝刺、成績分析
- 選用的 AI 導師：使用者自備 API 金鑰，預設關閉

## 本機開發

需要 Node.js 24。

```bash
npm ci --ignore-scripts
npm run dev -- --port 25175 --strictPort   # 正式內容
npm run dev:fixtures                       # 測試內容，同樣使用 25175
```

| 指令 | 用途 |
| --- | --- |
| `npm run typecheck`、`npm run lint`、`npm test`、`npm run build` | 型別、程式風格、單元測試、正式建置 |
| `npm run test:e2e` | E2E 與無障礙掃描（埠 24180）；本機可設 `PW_CHANNEL=msedge` 使用系統的 Edge |
| `node scripts/check-content.mjs` | 講義與題目的內容規格 |
| `npm run validate:content` | 網站載入檢查、相似題與已知錯誤說法 |
| `npm run check:release` | 公開前的必填項目（例如 repo 網址） |
| `npm run licenses` | 更新隨站發布的第三方授權清單 |

證照、領域、比重與考試規則都在 `src/content/curriculum.json`。分工與內容規則見 [AGENTS.md](AGENTS.md) 與 [docs/CONTENT_SPEC.md](docs/CONTENT_SPEC.md)。

## 隱私

沒有後端、帳號、廣告、Cookie 或分析工具；學習紀錄只存在使用者的瀏覽器，可匯出、匯入與刪除。詳見網站內的「隱私權與使用條款」。

## 授權

尚未指定開放授權。AWS 與相關服務名稱是 Amazon.com, Inc. 或其關係企業的商標，本專案只用來指稱證照與服務。
