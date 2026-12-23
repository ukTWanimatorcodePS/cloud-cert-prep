import { getExam, getReleasedQuestion, questionsFor } from '../content';
import type { DomainCode, ExamId } from '../content/schema';
import { drawMock, planMock } from '../lib/mockExam';
import { buildQuiz } from '../lib/quizBuilder';
import { isDue } from '../lib/review';
import { db } from './db';
import { createSession, scopeLabelFor } from './repo';
import type { QuizMode } from './types';

export type StartResult = { ok: true; sessionId: string; shortfall: number; count: number } | { ok: false; message: string };

async function history(exam: ExamId) {
  const attempts = await db.attempts.where('exam').equals(exam).toArray();
  const attempted = new Set(attempts.map((a) => a.questionId));
  const reviews = await db.reviewItems.where('exam').equals(exam).toArray();
  const wrong = new Set(reviews.filter((r) => r.masteryStatus !== 'mastered').map((r) => r.questionId));
  return { attempted, wrong };
}

/**
 * 已看過答案或解析的題目（驗證測驗要排除）：
 * - 有作答紀錄的題目
 * - 練習模式中已顯示解析的題目（revealed）
 * - 已交卷測驗中的所有題目：結果頁會顯示每題解析，包含交白卷、未作答的題目
 * - AI 導師中已提交的補強題
 * 未交卷的測驗模式題目尚未顯示答案，不算看過。
 */
export async function exposedQuestionIds(exam: ExamId): Promise<Set<string>> {
  const [attempts, sessions, tutorLogs] = await Promise.all([
    db.attempts.where('exam').equals(exam).toArray(),
    db.quizSessions.where('exam').equals(exam).toArray(),
    db.tutorLogs.where('exam').equals(exam).toArray(),
  ]);
  const seen = new Set(attempts.map((a) => a.questionId));
  for (const s of sessions) {
    s.revealed.forEach((id) => seen.add(id));
    if (s.submittedAt) s.questionIds.forEach((id) => seen.add(id));
  }
  for (const t of tutorLogs) if (t.reinforcementQuestionId && t.reinforcementCorrect !== null) seen.add(t.reinforcementQuestionId);
  return seen;
}

export async function startQuiz(opts: {
  exam: ExamId;
  mode: QuizMode;
  count: number;
  taskCodes?: string[];
  domains?: DomainCode[];
  scopeLabel?: string;
  /** 只出從未看過答案或解析的題目（驗證測驗：確認真的懂，而不是記住答案） */
  unseenOnly?: boolean;
}): Promise<StartResult> {
  let pool = questionsFor({ exam: opts.exam });
  if (opts.taskCodes?.length) pool = pool.filter((q) => opts.taskCodes!.includes(q.task));
  if (opts.domains?.length) pool = pool.filter((q) => opts.domains!.includes(q.domain));
  if (pool.length === 0) return { ok: false, message: '本範圍尚無可用題目。請先回講義閱讀，或選擇其他單元。' };

  const { attempted, wrong } = await history(opts.exam);
  if (opts.unseenOnly) {
    const exposed = await exposedQuestionIds(opts.exam);
    pool = pool.filter((q) => !exposed.has(q.id));
    if (pool.length === 0)
      return { ok: false, message: '本範圍的題目你都已經作答過或看過解析，沒有可用於驗證的新題目。可改用錯題重測，或到其他單元練習。' };
  }
  const built = buildQuiz(pool, opts.count, { attemptedIds: attempted, wrongIds: wrong });
  const domain = opts.domains?.length === 1 ? opts.domains[0] : opts.taskCodes?.length ? pool[0].domain : null;
  const sessionId = await createSession({
    exam: opts.exam,
    mode: opts.mode,
    domain: opts.domains && opts.domains.length > 1 ? null : domain,
    scopeLabel: opts.scopeLabel ?? scopeLabelFor(opts.taskCodes ?? []),
    taskCodes: opts.taskCodes ?? [],
    questionIds: built.questionIds,
    unseenOnly: opts.unseenOnly,
  });
  return { ok: true, sessionId, shortfall: built.shortfall, count: built.questionIds.length };
}

/** 目前題庫能組出的模擬考 */
export function mockPlanFor(exam: ExamId) {
  return planMock(getExam(exam), (domain) => questionsFor({ domain }).length);
}

/** 模擬考：依官方領域比重抽題，限時；優先抽沒在模擬考出現過的題目 */
export async function startMock(exam: ExamId): Promise<StartResult> {
  const plan = mockPlanFor(exam);
  if (!plan.total) return { ok: false, message: '題庫還不足以組成模擬考，部分領域的題目仍在準備中。' };
  const timesUsed = new Map<string, number>();
  for (const s of await db.quizSessions.where('exam').equals(exam).toArray())
    if (s.mode === 'mock') for (const id of s.questionIds) timesUsed.set(id, (timesUsed.get(id) ?? 0) + 1);
  const questionIds = drawMock(plan, questionsFor({ exam }), timesUsed);
  const sessionId = await createSession({
    exam,
    mode: 'mock',
    domain: null,
    scopeLabel: `${getExam(exam).code} ${plan.full ? '' : '縮短版'}模擬考（${plan.total} 題／${plan.minutes} 分鐘）`,
    taskCodes: [],
    questionIds,
    timeLimitSec: plan.minutes * 60,
  });
  return { ok: true, sessionId, shortfall: 0, count: questionIds.length };
}

/** 錯題重測：預設只出到期與尚未訂正的題目 */
export async function startReviewQuiz(exam: ExamId, questionIds?: string[]): Promise<StartResult> {
  let ids = questionIds;
  if (!ids) {
    const items = await db.reviewItems.where('exam').equals(exam).toArray();
    ids = items.filter((r) => r.masteryStatus === 'unresolved' || isDue(r)).map((r) => r.questionId);
  }
  // 只出仍釋出且屬於這張證照的題目；停用（retired）的題目保留歷史紀錄，但不再出題
  ids = ids.filter((id) => getReleasedQuestion(id)?.exam === exam);
  if (!ids.length) return { ok: false, message: '目前沒有到期或待訂正的錯題。' };
  const sessionId = await createSession({
    exam,
    mode: 'review',
    domain: null,
    scopeLabel: `錯題重測（${ids.length} 題）`,
    taskCodes: [],
    questionIds: ids.slice(0, 30),
  });
  return { ok: true, sessionId, shortfall: 0, count: Math.min(30, ids.length) };
}
