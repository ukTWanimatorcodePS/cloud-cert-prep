import Dexie, { type Table } from 'dexie';
import { DEFAULT_EXAM, isExamId } from '../content';
import { DEFAULT_INTERVALS } from '../lib/review';
import type {
  AnswerAttempt,
  LastOptionOrder,
  TutorLog,
  LessonProgress,
  StudyTimeLog,
  QuizSession,
  ReviewItem,
  UserSettings,
} from './types';

/**
 * 名稱一律以 aws-cert- 開頭：同一個 <user>.github.io 網域下還有其他備考網站，
 * 瀏覽器視為同一來源，共用 IndexedDB 與 localStorage，同名會互相覆蓋學習紀錄。
 */
export const DB_NAME = 'aws-cert-prep';

/**
 * IndexedDB 結構。
 * 新增欄位或索引時請「新增一個 version」並在 upgrade 中搬移資料，不可刪除舊版本定義，
 * 以免使用者更新網站後紀錄被清空。
 */
export class PrepDB extends Dexie {
  settings!: Table<UserSettings, string>;
  lessonProgress!: Table<LessonProgress, string>;
  quizSessions!: Table<QuizSession, string>;
  attempts!: Table<AnswerAttempt, number>;
  reviewItems!: Table<ReviewItem, string>;
  tutorLogs!: Table<TutorLog, number>;
  studyTime!: Table<StudyTimeLog, string>;
  lastOptionOrders!: Table<LastOptionOrder, string>;

  constructor(name = DB_NAME) {
    super(name);
    this.version(1).stores({
      settings: 'id',
      lessonProgress: 'code, exam, completedAt',
      quizSessions: 'sessionId, exam, mode, submittedAt, startAt',
      attempts: '++id, questionId, sessionId, exam, task, answeredAt',
      reviewItems: 'questionId, exam, masteryStatus, nextDueAt',
      tutorLogs: '++id, questionId, task, exam, at',
      studyTime: 'key, date, exam',
      lastOptionOrders: 'questionId',
    });
  }
}

/**
 * 依時間先後從測驗與 AI 導師作答紀錄推出每題最後一次的顯示順序（升級資料庫、匯入備份時使用）。
 * 只用來決定「下一次要避開的位置」；找不到時下一次以題庫原始順序為準。
 */
export function rebuildLastOptionOrders(sessions: QuizSession[], attempts: AnswerAttempt[]): LastOptionOrder[] {
  const events: { at: string; questionId: string; order: string[] }[] = [];
  for (const s of sessions) for (const [questionId, order] of Object.entries(s.optionOrders)) events.push({ at: s.startAt, questionId, order });
  for (const a of attempts) if (a.mode === 'tutor' && a.optionOrder) events.push({ at: a.answeredAt, questionId: a.questionId, order: a.optionOrder });
  events.sort((x, y) => x.at.localeCompare(y.at));
  const last = new Map<string, string[]>();
  for (const e of events) last.set(e.questionId, e.order);
  return [...last].map(([questionId, order]) => ({ questionId, order }));
}

export let db = new PrepDB();

/** 測試用：切換到全新資料庫 */
export function __setDb(next: PrepDB) {
  db = next;
}

export function defaultSettings(): UserSettings {
  return {
    id: 'user',
    exam: DEFAULT_EXAM,
    restDays: [0, 6],
    dailyMinutes: { min: 60, max: 90 },
    theme: 'system',
    highContrast: false,
    fontScale: 1,
    passThreshold: 80,
    reviewIntervals: [...DEFAULT_INTERVALS],
    onboarded: false,
    examDate: {},
    updatedAt: new Date().toISOString(),
  };
}

export async function ensureInitialized(): Promise<UserSettings> {
  const existing = await db.settings.get('user');
  if (existing) {
    // 補齊新版本新增的設定欄位，不覆蓋使用者既有值；課綱已沒有的證照改回預設
    const merged = { ...defaultSettings(), ...existing };
    if (!isExamId(merged.exam)) merged.exam = DEFAULT_EXAM;
    if (JSON.stringify(merged) !== JSON.stringify(existing)) await db.settings.put(merged);
    return merged;
  }
  const s = defaultSettings();
  await db.settings.put(s);
  return s;
}
