import { allTasks, hasLesson, type TaskRef } from '../content';
import type { ExamId } from '../content/schema';
import type { LessonProgress } from '../data/types';

/** 已有講義的單元，依官方考試指南的順序 */
export function readyTasks(exam: ExamId): TaskRef[] {
  return allTasks(exam).filter((t) => hasLesson(t.code));
}

/** 下一份要讀的講義：第一份還沒讀完的；全部讀完時回到第一份 */
export function nextLesson(exam: ExamId, progress: Map<string, LessonProgress> | undefined): TaskRef | undefined {
  const list = readyTasks(exam);
  return list.find((t) => !progress?.get(t.code)?.completedAt) ?? list[0];
}

export function lastVisitedLesson(progress: Map<string, LessonProgress> | undefined): LessonProgress | undefined {
  if (!progress) return undefined;
  return [...progress.values()].sort((a, b) => b.visitedAt.localeCompare(a.visitedAt))[0];
}
