/**
 * 內容驗證（純函式），由 scripts/validate-content.ts 與單元測試共用。
 *
 * 分工：講義結構、題數、選項長度與正解位置由 scripts/check-content.mjs 檢查（規則來源 docs/CONTENT_SPEC.md）；
 * 這裡負責「網站載入時會略過的壞檔與壞題」，以及跨題的檢查：近似重複、LaTeX、已知錯誤說法、已釋出的題目 ID。
 * 自動檢查通過不代表內容正確，更不代表人工審核通過。
 */
import { buildBank, isReleased, pathCodes, type ContentIssue } from './bank.ts';
import { findMisconceptions } from './misconceptions.ts';
import type { Curriculum, Question } from './schema.ts';

export interface ValidateInput {
  curriculum: Curriculum;
  /** 檔案路徑 → 內容 */
  questionFiles: Record<string, string>;
  lessonFiles: Record<string, string>;
  /** 曾經釋出的題目 ID（永不刪除）；登記檔尚未建立時為空陣列 */
  registry: string[];
}

export interface CoverageRow {
  exam: string;
  domain: string;
  code: string;
  hasLesson: boolean;
  total: number;
  released: number;
  target: number;
}

export interface ValidateResult {
  errors: ContentIssue[];
  warnings: ContentIssue[];
  questions: Question[];
  coverage: CoverageRow[];
}

export const SIMILARITY_ERROR = 0.85;
export const SIMILARITY_WARN = 0.65;

/** 題目畫面以純文字顯示，不渲染公式；「US$100 與 US$150」這類金額不算 */
const LATEX = /\$(?=[^$\n]*[\\^_{}=])[^$\n]+\$|\$\$|\\[([]|\\(frac|sqrt|approx|times|cdot|sum|log|leq|geq|bar|hat|left|right|text)\b/;
/** Markdown 粗體或連結也不會渲染，會直接看到符號 */
const MARKDOWN = /\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(https?:|^#{1,6}\s/m;

const normalize = (s: string) => s.replace(/[\s\p{P}\p{S}]/gu, '').toLowerCase();

export function bigrams(s: string): Set<string> {
  const t = normalize(s);
  const out = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  if (t.length === 1) out.add(t);
  return out;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** 題目「指紋」：題幹＋排序後的選項，用於偵測只換公司名、數字的重複題 */
export function fingerprint(q: Pick<Question, 'stem' | 'options'>): Set<string> {
  return bigrams(
    q.stem +
      q.options
        .map((o) => o.text)
        .sort()
        .join('|'),
  );
}

export function headingsOf(md: string): string[] {
  const out: string[] = [];
  let inCode = false;
  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith('```')) inCode = !inCode;
    const m = !inCode && /^#{2,3}\s+(.+?)\s*$/.exec(line);
    if (m) out.push(m[1]);
  }
  return out;
}

export function validateContent(input: ValidateInput): ValidateResult {
  const { questions, issues: errors } = buildBank(input.questionFiles, input.curriculum);
  const warnings: ContentIssue[] = [];

  const lessons = new Map<string, string>();
  for (const [path, md] of Object.entries(input.lessonFiles)) {
    const codes = pathCodes(path);
    if (codes) lessons.set(codes.task, md);
    else errors.push({ at: path, message: '講義檔案位置應為 <領域>/<任務>.md' });
  }

  for (const q of questions) {
    const lesson = lessons.get(q.task);
    if (lesson && !headingsOf(lesson).includes(q.lessonSection)) errors.push({ at: q.id, message: `講義沒有「${q.lessonSection}」這個標題` });
    if (isReleased(q) && !lesson) errors.push({ at: q.id, message: `題目已釋出，但 ${q.task} 還沒有講義` });

    const { summary, correctRationale, commonTrap, optionRationales } = q.explanation;
    const texts = [q.stem, ...q.options.map((o) => o.text), summary, correctRationale, commonTrap, ...Object.values(optionRationales)];
    if (texts.some((t) => LATEX.test(t))) errors.push({ at: q.id, message: '含 LaTeX 公式，但題目畫面不渲染公式；請改用一般文字或 Unicode 符號（如 ÷、×、≈）' });
    if (texts.some((t) => MARKDOWN.test(t))) warnings.push({ at: q.id, message: '含 Markdown 標記，題目畫面會直接顯示符號' });

    // 錯誤選項（誘答）與它的解析本來就會提到錯誤說法，不檢查
    const claims = [q.stem, ...q.options.filter((o) => q.correctOptionIds.includes(o.id)).map((o) => o.text), summary, correctRationale];
    for (const m of findMisconceptions(claims.join('\n'))) errors.push({ at: q.id, message: `已知錯誤說法［${m.id}］：${m.message}` });
  }
  for (const [code, md] of lessons) {
    for (const m of findMisconceptions(md)) errors.push({ at: `講義 ${code}`, message: `已知錯誤說法［${m.id}］：${m.message}` });
    if (LATEX.test(md.replace(/```[\s\S]*?```|`[^`\n]+`/g, ''))) warnings.push({ at: `講義 ${code}`, message: '含 LaTeX 公式，講義頁不渲染公式' });
  }

  // 相似度：同一任務內提醒，任何兩題極度相似都視為重複（已淘汰的題目不比）
  const prints = questions.filter((q) => q.reviewStatus !== 'retired').map((q) => ({ q, fp: fingerprint(q) }));
  prints.forEach((a, i) => {
    for (const b of prints.slice(i + 1)) {
      const s = jaccard(a.fp, b.fp);
      if (s >= SIMILARITY_ERROR) errors.push({ at: b.q.id, message: `與 ${a.q.id} 高度相似（${s.toFixed(2)}），疑似重複題` });
      else if (a.q.task === b.q.task && s >= SIMILARITY_WARN) warnings.push({ at: b.q.id, message: `與 ${a.q.id} 相似度 ${s.toFixed(2)}，請確認是否只換了情境或數字` });
    }
  });

  const ids = new Set(questions.map((q) => q.id));
  for (const id of input.registry) if (!ids.has(id)) errors.push({ at: id, message: '已釋出的題目 ID 從題庫消失（應改為 retired，不可刪除）' });

  const coverage = input.curriculum.exams.flatMap((e) =>
    e.domains.flatMap((d) =>
      d.tasks.map((t) => {
        const list = questions.filter((q) => q.task === t.code);
        return { exam: e.code, domain: d.code, code: t.code, hasLesson: lessons.has(t.code), total: list.length, released: list.filter(isReleased).length, target: t.questionTarget };
      }),
    ),
  );
  return { errors, warnings, questions, coverage };
}
