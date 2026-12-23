/**
 * 靜態內容載入器：課綱、講義、題庫一律經由此處載入並驗證。
 * 內容檔案隨網站一起打包，不依賴任何執行期伺服器。
 */
import { lessonFiles, questionFiles } from '#content-files';
import { buildBank, isReleased, pathCodes } from './bank';
import rawCurriculum from './curriculum.json';
import { curriculumSchema, type Domain, type DomainCode, type Exam, type ExamId, type Question, type Task, type TaskCode } from './schema';

export const curriculum = curriculumSchema.parse(rawCurriculum);

/* ---------- 證照 ---------- */
export const exams: Exam[] = curriculum.exams;
export const DEFAULT_EXAM: ExamId = exams[0].id;

export function isExamId(id: unknown): id is ExamId {
  return exams.some((e) => e.id === id);
}
export function getExam(id: ExamId): Exam {
  const exam = exams.find((e) => e.id === id);
  if (!exam) throw new Error(`未知證照 ${id}`);
  return exam;
}
/** 短代號，用在空間有限的地方：AIF-C01 → AIF */
export function examTag(id: ExamId): string {
  return getExam(id).code.split('-')[0];
}

/* ---------- 領域與任務 ---------- */
export interface TaskRef extends Task {
  exam: ExamId;
  domain: Domain;
  /** 該證照學習順序中的索引 */
  order: number;
}

const taskIndex = new Map<TaskCode, TaskRef>();
for (const exam of exams) {
  let order = 0;
  for (const domain of exam.domains) for (const t of domain.tasks) taskIndex.set(t.code, { ...t, exam: exam.id, domain, order: order++ });
}

export function getTask(code: TaskCode): TaskRef | undefined {
  return taskIndex.get(code);
}
/** 依官方考試指南的順序 */
export function allTasks(exam?: ExamId): TaskRef[] {
  const all = [...taskIndex.values()];
  return exam ? all.filter((t) => t.exam === exam) : all;
}
export function domainsOf(exam: ExamId): Domain[] {
  return getExam(exam).domains;
}
export function getDomain(code: DomainCode): Domain | undefined {
  return exams.flatMap((e) => e.domains).find((d) => d.code === code);
}

/* ---------- 講義（Markdown，懶載入） ---------- */
const lessonByTask = new Map<TaskCode, () => Promise<string>>();
for (const [path, load] of Object.entries(lessonFiles)) {
  const codes = pathCodes(path);
  if (codes && taskIndex.get(codes.task)?.domain.code === codes.domain) lessonByTask.set(codes.task, load);
}

export function hasLesson(code: TaskCode): boolean {
  return lessonByTask.has(code);
}
/** 沒有講義或檔案還是空的，都回傳 null（畫面顯示「準備中」） */
export async function loadLesson(code: TaskCode): Promise<string | null> {
  const md = await lessonByTask.get(code)?.();
  return md?.trim() ? md : null;
}
export function lessonCodes(): TaskCode[] {
  return [...lessonByTask.keys()].sort();
}

/* ---------- 題庫（JSON，打包時載入並驗證） ---------- */
const bank = buildBank(questionFiles, curriculum);
/** 載入時略過的檔案或題目（多半是還沒寫完）；`npm run validate:content` 會列出並視為錯誤 */
export const contentIssues = bank.issues;
if (import.meta.env.DEV && contentIssues.length)
  console.warn(`題庫有 ${contentIssues.length} 個問題，已略過：\n${contentIssues.map((i) => `${i.at}：${i.message}`).join('\n')}`);

/** 全部題目（含草稿與已淘汰），供顯示歷史紀錄與驗證使用 */
export const allQuestions: Question[] = bank.questions;
/** 已釋出、可在練習中使用的題目 */
export const releasedQuestions: Question[] = allQuestions.filter(isReleased);
const questionById = new Map(allQuestions.map((q) => [q.id, q]));

/** 取得題目（含已停用者），用於顯示歷史紀錄與解析 */
export function getQuestion(id: string): Question | undefined {
  return questionById.get(id);
}

/** 取得可以出題的題目：已釋出才回傳。組新測驗時一律用這個，不可用 getQuestion */
export function getReleasedQuestion(id: string): Question | undefined {
  const q = questionById.get(id);
  return q && isReleased(q) ? q : undefined;
}
export function questionsFor(filter: { exam?: ExamId; domain?: DomainCode; task?: TaskCode }): Question[] {
  return releasedQuestions.filter(
    (q) => (!filter.exam || q.exam === filter.exam) && (!filter.domain || q.domain === filter.domain) && (!filter.task || q.task === filter.task),
  );
}
