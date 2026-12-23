/**
 * 把題庫檔案的文字轉成題目（純函式，網站與驗證指令共用）。
 * 內容由多人同時撰寫，隨時可能有寫到一半的檔案：壞檔、壞題只記錄問題並略過，不讓整個網站掛掉。
 */
import { questionSchema, type Curriculum, type Exam, type Question } from './schema.ts';

export interface ContentIssue {
  /** 檔案位置加題號，例如 questions/F1/F11.json original-F11-0001 */
  at: string;
  message: string;
}

export interface QuestionBank {
  questions: Question[];
  issues: ContentIssue[];
}

/** 任意路徑 → 「領域/任務」；不符合 <領域>/<任務>.<副檔名> 時回傳 null */
export function pathCodes(path: string): { domain: string; task: string } | null {
  const m = /([A-Z]\d)\/([A-Z]\d{2})\.(?:json|md)$/.exec(path.replace(/\\/g, '/'));
  return m ? { domain: m[1], task: m[2] } : null;
}

export function buildBank(files: Record<string, string>, curriculum: Curriculum): QuestionBank {
  const owner = new Map<string, { exam: Exam; domain: string }>();
  for (const exam of curriculum.exams) for (const d of exam.domains) for (const t of d.tasks) owner.set(t.code, { exam, domain: d.code });

  const questions: Question[] = [];
  const issues: ContentIssue[] = [];
  const ids = new Set<string>();
  const stems = new Map<string, string>();

  for (const [path, body] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const codes = pathCodes(path);
    const known = codes && owner.get(codes.task);
    if (!codes || !known || known.domain !== codes.domain) {
      issues.push({ at: path, message: '檔案位置不是課綱中的任務' });
      continue;
    }
    const at = `questions/${codes.domain}/${codes.task}.json`;
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch (e) {
      issues.push({ at, message: `JSON 格式錯誤：${e instanceof Error ? e.message : String(e)}` });
      continue;
    }
    if (!Array.isArray(data) || !data.length) {
      issues.push({ at, message: '應為非空的 JSON 陣列' });
      continue;
    }
    data.forEach((raw: unknown, i) => {
      const rawId = (raw as { id?: unknown } | null)?.id;
      const where = `${at} ${typeof rawId === 'string' ? rawId : `第 ${i + 1} 題`}`;
      const parsed = questionSchema.safeParse(raw);
      const problems = parsed.success ? [] : parsed.error.issues.map((x) => (x.path.length ? `${x.path.join('.')}：${x.message}` : x.message));
      if (parsed.success) {
        const q = parsed.data;
        if (q.domain !== codes.domain || q.task !== codes.task) problems.push('domain 或 task 與檔案位置不符');
        if (q.guideVersion !== known.exam.guideVersion) problems.push(`guideVersion 應為 ${known.exam.guideVersion}`);
        if (ids.has(q.id)) problems.push('ID 重複');
        if (stems.has(q.stem)) problems.push(`題幹與 ${stems.get(q.stem)} 相同`);
        if (!problems.length) {
          ids.add(q.id);
          stems.set(q.stem, q.id);
          questions.push({ ...q, exam: known.exam.id });
        }
      }
      for (const message of problems) issues.push({ at: where, message });
    });
  }
  return { questions, issues };
}

/** 可以出題的狀態：草稿與已淘汰的題目不出題 */
export function isReleased(q: Pick<Question, 'reviewStatus'>): boolean {
  return q.reviewStatus === 'ai-checked' || q.reviewStatus === 'human-reviewed';
}
