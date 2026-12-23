import type { ExamId, DomainCode } from '../content/schema';

export type ThemePref = 'light' | 'dark' | 'system';

export interface UserSettings {
  id: 'user';
  /** 目前準備的證照；進度、錯題、計畫、模擬考都依證照分開 */
  exam: ExamId;
  /** 休息日（0 = 週日 … 6 = 週六） */
  restDays: number[];
  dailyMinutes: { min: number; max: number };
  theme: ThemePref;
  highContrast: boolean;
  fontScale: number;
  /** 單元測驗建議門檻（%） */
  passThreshold: number;
  /** 錯題複習間隔（天） */
  reviewIntervals: number[];
  onboarded: boolean;
  /** 各證照預計的考試日期（YYYY-MM-DD，由使用者自訂）；沒有設定時不含該證照或為 null */
  examDate: Record<ExamId, string | null>;
  updatedAt: string;
}

export interface LessonProgress {
  code: string;
  exam: ExamId;
  visitedAt: string;
  completedAt: string | null;
  /** 最後閱讀到的段落錨點 id */
  lastPosition: string | null;
  timeSpentSec: number;
}

export type QuizMode = 'practice' | 'test' | 'mock' | 'review' | 'tutor';

export interface QuizSession {
  sessionId: string;
  exam: ExamId;
  mode: QuizMode;
  domain: DomainCode | null;
  /** 顯示用範圍，例如「F11 AI 基本概念與名詞」 */
  scopeLabel: string;
  taskCodes: string[];
  questionIds: string[];
  answers: Record<string, string[]>;
  /** 練習模式中已提交（已顯示解析）的題目 */
  revealed: string[];
  flagged: string[];
  currentIndex: number;
  startAt: string;
  submittedAt: string | null;
  durationSec: number;
  timeLimitSec: number | null;
  /** 答對題數（交卷後） */
  rawScore: number | null;
  /** 交卷時題庫中仍存在的有效題數 */
  validCount: number | null;
  /** 驗證測驗：只出沒看過答案或解析的題目；「再做一次」時沿用 */
  unseenOnly?: boolean;
  /**
   * 每題選項的顯示順序（原始選項 ID 依畫面 A、B、C、D 的順序排列），建立測驗時打亂。
   * 作答仍記錄原始選項 ID；題目已從題庫移除時沒有紀錄。
   */
  optionOrders: Record<string, string[]>;
}

/** 每題上一次顯示的選項順序：讓下一次出題的正確答案位置一定換掉 */
export interface LastOptionOrder {
  questionId: string;
  order: string[];
}

export interface AnswerAttempt {
  id?: number;
  questionId: string;
  sessionId: string;
  exam: ExamId;
  domain: DomainCode;
  task: string;
  mode: QuizMode;
  selectedIds: string[];
  correct: boolean;
  timeMs: number;
  answeredAt: string;
  /** 作答當下的選項顯示順序，錯題本重看解析時用同樣的代號 */
  optionOrder?: string[];
}

export type MasteryStatus = 'unresolved' | 'reviewing' | 'mastered';
export type MistakeReason = 'concept' | 'careless' | 'misread' | 'not-learned' | 'unknown';

export interface ReviewItem {
  questionId: string;
  exam: ExamId;
  domain: DomainCode;
  task: string;
  mistakeCount: number;
  correctStreak: number;
  intervalDays: number;
  /** 下次到期時間；已掌握時為 null */
  nextDueAt: string | null;
  masteryStatus: MasteryStatus;
  reason: MistakeReason;
  firstWrongAt: string;
  lastWrongAt: string;
  lastAnsweredAt: string;
}

export const MASTERY_LABEL: Record<MasteryStatus, string> = {
  unresolved: '尚未訂正',
  reviewing: '待複習',
  mastered: '已掌握',
};

export const REASON_LABEL: Record<MistakeReason, string> = {
  concept: '觀念不清',
  careless: '粗心',
  misread: '題意誤讀',
  'not-learned': '尚未學過',
  unknown: '未分類',
};

export const MODE_LABEL: Record<QuizMode, string> = {
  practice: '練習模式',
  test: '測驗模式',
  mock: '模擬考',
  review: '錯題重測',
  tutor: '導師補強題',
};

export type TutorMode = 'simple' | 'detailed' | 'example' | 'compare' | 'another';

/** 講義閱讀時間的每日紀錄：用來計算本週／本月實際學習時間。key = 「本地日期|任務代碼」 */
export interface StudyTimeLog {
  key: string;
  /** 本地日期 YYYY-MM-DD */
  date: string;
  code: string;
  exam: ExamId;
  seconds: number;
}

/** AI 導師互動紀錄（補強題結果用於判斷是否需要再複習） */
export interface TutorLog {
  id?: number;
  questionId: string;
  task: string;
  exam: ExamId;
  modes: TutorMode[];
  reinforcementQuestionId: string | null;
  reinforcementCorrect: boolean | null;
  at: string;
}
