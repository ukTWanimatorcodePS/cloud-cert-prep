# 內容規格（講義與題目）

語氣與深度可參考資安備考室的範本（只讀）：`E:\LocalAI\Projects\ipas-security-prep\src\content\lessons\I11\I11101.md`。欄位格式以本檔為準。
任務清單、題數目標與必須出現的詞（`scopeTerms`）見 `src/content/curriculum.json`。F 開頭是 AIF-C01，S 開頭是 SAA-C03。

讀者是零基礎、準備第一張雲端證照的人。先用白話講清楚，再帶出專有名詞。
SAA 假設讀者沒有 AWS 實務經驗：每個服務先說明它是什麼、解決什麼問題，再談怎麼選。

## 1. 查證

- 動筆前先打開該領域的官方考試指南頁，逐條對照（AIF 是 Objectives，SAA 是 Knowledge of 與 Skills in），每一條都要在講義教到：
  - AIF：`https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01-domain<1～5>.html`
  - SAA：`https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain<1～4>.html`
- 服務是否在考試範圍，以指南的 In-Scope、Out-of-Scope 清單為準。不在範圍內的服務不可當正解。
- AWS 事實只以 AWS 官方文件、官方服務頁與官方部落格為準；一般 AI 觀念可用原始論文、NIST、ISO 等一手來源。補習班、部落格、題庫網站不可當依據。
- AWS 服務常改名、改功能。服務名稱、功能、計價方式一律打開現行頁面確認，不可憑記憶。特別注意 Amazon Quick、Kiro、Strands Agents、Amazon Bedrock AgentCore、SageMaker AI 這些較新的名稱。
- 查不到就不寫，也不出題，並列進回報的「未確認」。具體價格不寫數字，只寫計價方式。
- 全部自己撰寫，不抄官方文件，不參考任何考古題或官方練習題。

## 2. 講義

- 檔案：`src/content/lessons/<領域>/<任務>.md`，例如 `lessons/F1/F11.md`。AIF 4,000～9,000 字元，SAA 5,000～14,000 字元。臺灣用語。
- `#` 標題一行，之後的 `##` 段落依序為：
  學習目標、必考核心觀念、AWS 服務對照、容易混淆的觀念比較、實際案例、常見考試陷阱、中英名詞對照、單元重點整理、延伸參考與來源
- 「AWS 服務對照」「容易混淆的觀念比較」「中英名詞對照」要有表格。任務沒有直接對應的服務時，「AWS 服務對照」說明觀念會在哪些服務用到。
- 服務名稱一律用英文全名；專有名詞第一次出現時附英文。
- 「延伸參考與來源」第一項是官方考試指南的該領域頁，其餘是實際打開過的頁面，附查核日期；最後一行寫「本講義為自編內容，非 AWS 官方教材。」

## 3. 題目

- 檔案：`src/content/questions/<領域>/<任務>.json`，JSON 陣列，依 ID 排序。題數等於 `questionTarget`。
- 約兩成是複選。單選固定 4 個選項、1 個正解；複選為 5 個選項選 2 個，或 6 個選項選 3 個，題幹結尾寫「（選出 2 個）」或「（選出 3 個）」。
- AIF 難度約為 basic 三成、advanced 四成、applied 三成。applied 用簡短的企業情境，考「該選哪個服務或做法」。
- SAA 難度約為 basic 一成、advanced 四成、applied 五成。以情境題為主：給需求與限制（成本、可用性、維運負擔、既有系統），選出最符合的架構。題幹要寫明最重要的條件，例如「維運負擔最低」或「成本最低」。
- 不超出考試指南的程度。AIF 不考寫程式、超參數調校、數學推導或實際建置步驟；SAA 不考指令語法或主控台操作步驟。

```json
{
  "id": "original-F11-0001",
  "domain": "F1",
  "task": "F11",
  "type": "single-choice",
  "origin": "original",
  "copyrightStatus": "original",
  "guideVersion": "AIF-C01 v1.2",
  "stem": "題幹",
  "options": [{ "id": "A", "text": "選項" }],
  "correctOptionIds": ["A"],
  "explanation": {
    "summary": "一句話說明答案",
    "correctRationale": "為什麼是這個答案",
    "optionRationales": { "A": "正確。……", "B": "錯在哪裡" },
    "commonTrap": "容易錯在哪裡"
  },
  "difficultyTier": "basic",
  "questionType": "concept",
  "lessonSection": "必考核心觀念",
  "sources": [{ "title": "頁面名稱", "url": "https://docs.aws.amazon.com/…", "checkedAt": "2026-12-22" }],
  "authoring": "ai-drafted",
  "tags": [],
  "reviewStatus": "draft",
  "verifiedAt": null
}
```

- `guideVersion` 照抄 `curriculum.json` 該證照的值：`AIF-C01 v1.2` 或 `SAA-C03 v1.1`。
- `type`：`single-choice` 或 `multiple-choice`。`difficultyTier`：`basic`、`advanced`、`applied`。`questionType`：`concept`、`scenario`、`comparison`、`practical`。
- `lessonSection` 必須與該任務講義中的 `##` 或 `###` 標題逐字相同。
- `optionRationales` 每個選項都要有：正解以「正確」開頭，其他不可以「正確」開頭。解析不可用 A、B、C、D 指稱選項，因為畫面會打亂順序。
- `sources` 至少一筆，必須是支持正解的頁面，而且實際打開過。
- 文字不用 Markdown 與 LaTeX。

### 唯一正解，而且不能讓人猜中

- 只能有一組最佳答案；其他選項為何較差，題幹要有條件可以判斷。
- 選項長度相近。單選題中，正解是最長選項的比例不可超過三成五。
- 正解位置平均分布，單一位置不可超過四成。
- 誘答要是真實的誤解或次佳做法，不可荒謬，也不靠「一定、絕對、永遠、完全、所有、只要、必定、只能」露餡。
- 同一任務內的題目要考不同觀念，不可只換公司名或數字。

## 4. 回報

`docs/reviews/<批次>.md`，簡短列出：完成數量、檢查結果、官方每條要求對應的講義段落、「未確認」清單、需要整合者處理的事（例如規格或考綱檔有錯）。
