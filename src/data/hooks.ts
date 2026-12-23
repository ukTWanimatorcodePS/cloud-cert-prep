import { useLiveQuery } from 'dexie-react-hooks';
import type { ExamId } from '../content/schema';
import { db } from './db';
import type { AnswerAttempt, LessonProgress, QuizSession, ReviewItem, StudyTimeLog } from './types';

export function useLessonProgress(exam: ExamId): Map<string, LessonProgress> | undefined {
  return useLiveQuery(async () => {
    const list = await db.lessonProgress.where('exam').equals(exam).toArray();
    return new Map(list.map((p) => [p.code, p]));
  }, [exam]);
}

/** 講義閱讀時間的每日紀錄 */
export function useStudyTime(exam: ExamId): StudyTimeLog[] | undefined {
  return useLiveQuery(() => db.studyTime.where('exam').equals(exam).toArray(), [exam]);
}

export function useAttempts(exam: ExamId): AnswerAttempt[] | undefined {
  return useLiveQuery(() => db.attempts.where('exam').equals(exam).sortBy('answeredAt'), [exam]);
}

export function useReviewItems(exam: ExamId): ReviewItem[] | undefined {
  return useLiveQuery(() => db.reviewItems.where('exam').equals(exam).toArray(), [exam]);
}

export function useSessions(exam: ExamId): QuizSession[] | undefined {
  return useLiveQuery(async () => {
    const list = await db.quizSessions.where('exam').equals(exam).toArray();
    return list.sort((a, b) => b.startAt.localeCompare(a.startAt));
  }, [exam]);
}

export function useSession(id: string | undefined): QuizSession | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.quizSessions.get(id)) ?? null) : null), [id]);
}
