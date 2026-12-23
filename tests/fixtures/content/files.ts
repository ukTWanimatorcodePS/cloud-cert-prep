/**
 * 測試專用內容，由程式依課綱產生；不是正式講義或題目，也不會進入正式網站。
 * 刻意包含各種狀態，讓測試不受正式題庫進度影響：
 * - AIF 可組完整模擬考；F52 沒有講義也沒有題目（準備中）；F33 的題目檔格式錯誤
 * - F11 多一題草稿、一題已淘汰；F12 多一題不合規格（只有三個選項）
 * - SAA 的 S1～S3 齊全；S4 只有 S41 的 8 題，只能組縮短版模擬考
 */
import curriculum from '../../../src/content/curriculum.json' with { type: 'json' };

const REVIEWED = '2026-12-22';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** 固定種子的亂數：每次產生的內容都相同 */
function rng(seed: string) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const WHO = ['電商公司', '醫院', '遊戲工作室', '大學', '物流業者', '地方電視台', '保險公司', '新創團隊', '製造廠', '圖書館', '航空公司', '農業合作社', '銀行', '博物館', '健身房'];
const GOAL = ['降低維運負擔', '縮短回應時間', '控制每月支出', '保護客戶資料', '應付流量高峰', '保留稽核紀錄', '減少人工作業', '加快資料查詢', '提高服務可用性', '分析歷史趨勢'];
const HOW = ['佇列', '快取', '索引', '副本', '加密', '標籤', '警示', '排程', '分區', '快照', '範本', '日誌', '憑證', '金鑰', '閘道', '叢集', '容器', '函式', '資料湖', '模型', '提示詞', '向量庫', '管線', '端點', '政策', '角色'];
const DO = ['集中管理', '自動調整', '分批處理', '定期檢視', '逐步汰換', '平行執行', '隔離存放', '跨區複寫', '即時監控', '延後處理', '版本控管', '依量計費'];

type Task = (typeof curriculum.exams)[number]['domains'][number]['tasks'][number];
interface Place {
  exam: (typeof curriculum.exams)[number];
  domain: (typeof curriculum.exams)[number]['domains'][number];
  task: Task;
}

function question({ exam, domain, task }: Place, n: number, status = 'ai-checked') {
  const r = rng(`${task.code}-${n}`);
  const pick = <T,>(list: T[]) => list[Math.floor(r() * list.length)];
  // 每 5 題一題複選，5 選 2 與 6 選 3 輪流
  const [size, need] = n % 5 !== 0 ? [4, 1] : n % 10 === 0 ? [6, 3] : [5, 2];
  const texts = new Set<string>();
  while (texts.size < size) texts.add(`以${pick(HOW)}與${pick(HOW)}${pick(DO)}並搭配${pick(HOW)}${pick(DO)}`);
  const ids = LETTERS.slice(0, size);
  const correct = Array.from({ length: need }, (_, i) => ids[(n + i * 2) % size]).sort();
  const goal = pick(GOAL);
  return {
    id: `original-${task.code}-${String(n).padStart(4, '0')}`,
    domain: domain.code,
    task: task.code,
    type: need === 1 ? 'single-choice' : 'multiple-choice',
    origin: 'original',
    copyrightStatus: 'original',
    guideVersion: exam.guideVersion,
    stem: `［測試題 ${task.code}-${n}］${pick(WHO)}想用${pick(HOW)}與${pick(HOW)}${goal}，目前以${pick(HOW)}${pick(DO)}。哪${need === 1 ? '一' : '幾'}個做法最適合？${need === 1 ? '' : `（選出 ${need} 個）`}`,
    options: [...texts].map((text, i) => ({ id: ids[i], text })),
    correctOptionIds: correct,
    explanation: {
      summary: `測試摘要：重點在於${goal}。`,
      correctRationale: `測試說明：這個做法符合題目要求的${goal}。`,
      optionRationales: Object.fromEntries(ids.map((id) => [id, correct.includes(id) ? `正確。能${goal}。` : `無法${goal}，不符合題目條件。`])),
      commonTrap: `測試陷阱：只看${pick(HOW)}而忽略題目條件。`,
    },
    difficultyTier: ['basic', 'advanced', 'applied'][n % 3],
    questionType: ['concept', 'scenario', 'comparison', 'practical'][n % 4],
    lessonSection: '必考核心觀念',
    sources: [{ title: `${exam.code} 考試指南`, url: exam.sourceUrl, checkedAt: REVIEWED }],
    authoring: 'ai-drafted',
    tags: ['測試'],
    reviewStatus: status,
    verifiedAt: status === 'draft' ? null : REVIEWED,
  };
}

function lesson({ exam, domain, task }: Place): string {
  // scopeTerms 是正規表示式：取第一種寫法並去掉 [Pp] 這類字元集合
  const terms = task.scopeTerms.map((t) => t.split('|')[0].replace(/\[(\w)\w\]/g, '$1'));
  return `# ${task.code} ${task.name}

## 學習目標

- 說明${task.name}的用途。
- 分辨常見的做法。

## 必考核心觀念

### 共同責任模型

這是測試講義，用來確認網站功能。

- **測試重點一**：先看題目條件，再選做法。
- **測試重點二**：比較成本與維運負擔。

${terms.map((t) => `### ${t}\n\n${t}是「${task.name}」會談到的名詞，這裡只有測試文字。`).join('\n\n')}

## AWS 服務對照

| 服務 | 用途 |
| --- | --- |
| Amazon S3 | 物件儲存 |

\`\`\`json
{ "Effect": "Allow", "Action": "s3:GetObject" }
\`\`\`

## 容易混淆的觀念比較

| 項目 | 適合情境 | 限制 |
| --- | --- | --- |
| 安全群組 | 控管執行個體流量 | 有狀態 |
| 網路 ACL | 控管子網路流量 | 無狀態 |

## 實際案例

- **製造業**：工廠用測試資料確認流程。
- **零售業**：商店用測試資料安排補貨。

## 常見考試陷阱

- ❌ 沒看清楚題目要求的是成本還是效能。

## 中英名詞對照

| 中文 | 英文 |
| --- | --- |
| 過度擬合 | Overfitting |

## 單元重點整理

- 先看條件，再選做法。

## 延伸參考與來源

- [${exam.code} 考試指南：${domain.name}](${exam.sourceUrl})（查核日期 ${REVIEWED}）

本講義為自編內容，非 AWS 官方教材。
`;
}

export const lessonFiles: Record<string, () => Promise<string>> = {};
export const questionFiles: Record<string, string> = {};

for (const exam of curriculum.exams)
  for (const domain of exam.domains)
    for (const task of domain.tasks) {
      const at = { exam, domain, task };
      if (task.code === 'F52' || (domain.code === 'S4' && task.code !== 'S41')) continue;
      lessonFiles[`./lessons/${domain.code}/${task.code}.md`] = async () => lesson(at);
      const file = `./questions/${domain.code}/${task.code}.json`;
      if (task.code === 'F33') {
        questionFiles[file] = '[{ "id": "original-F33-0001", ';
        continue;
      }
      const count = task.code === 'S41' ? 8 : task.questionTarget;
      const list = Array.from({ length: count }, (_, i) => question(at, i + 1));
      if (task.code === 'F11') list.push(question(at, 101, 'draft'), question(at, 102, 'retired'));
      if (task.code === 'F12') {
        const bad = question(at, 101);
        list.push({ ...bad, options: bad.options.slice(0, 3) });
      }
      questionFiles[file] = JSON.stringify(list, null, 2);
    }
