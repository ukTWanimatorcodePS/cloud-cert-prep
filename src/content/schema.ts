import { z } from 'zod';

/**
 * 代碼格式：領域 F1、任務 F11（官方 Task 1.1）、題目 original-F11-0001。
 * 這裡只檢查形狀；有哪些證照、領域、任務，一律以 curriculum.json 為準，新增證照不必改程式。
 */
export type ExamId = string;
export type DomainCode = string;
export type TaskCode = string;

export const DOMAIN_CODE = /^[A-Z]\d$/;
export const TASK_CODE = /^[A-Z]\d{2}$/;
export const QUESTION_ID = /^original-[A-Z]\d{2}-\d{4}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 去掉前後空白後至少 min 個字元（和 scripts/check-content.mjs 的 isText 相同） */
const text = (min: number, message: string) => z.string().refine((s) => s.trim().length >= min, message);

/* ---------- 課綱 ---------- */
export const taskSchema = z.object({
  code: z.string().regex(TASK_CODE),
  /** 官方考試指南的任務編號，例如 1.1 */
  official: z.string().regex(/^\d+\.\d+$/),
  name: z.string().min(1),
  /** 本站的出題目標（不是官方題數） */
  questionTarget: z.number().int().positive(),
  /** 講義必須教到的詞（正規表示式，任一寫法出現即可） */
  scopeTerms: z.array(z.string().min(1)).default([]),
});

export const domainSchema = z
  .object({
    code: z.string().regex(DOMAIN_CODE),
    name: z.string().min(1),
    nameEn: z.string().min(1),
    /** 官方領域比重（%） */
    weight: z.number().positive().max(100),
    tasks: z.array(taskSchema).min(1),
  })
  .superRefine((d, ctx) => {
    for (const t of d.tasks) if (!t.code.startsWith(d.code)) ctx.addIssue({ code: 'custom', message: `任務 ${t.code} 不屬於領域 ${d.code}` });
  });

export const examRulesSchema = z
  .object({
    totalQuestions: z.number().int().positive(),
    scoredQuestions: z.number().int().positive(),
    unscoredQuestions: z.number().int().min(0),
    durationMinutes: z.number().int().positive(),
    scaledScoreMin: z.number().int(),
    scaledScoreMax: z.number().int(),
    passingScaledScore: z.number().int(),
    feeUsd: z.number().positive(),
  })
  .refine((r) => r.scoredQuestions + r.unscoredQuestions === r.totalQuestions, '計分題加不計分題應等於總題數');

export const examSchema = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9-]*$/),
    code: z.string().min(1),
    name: z.string().min(1),
    nameZh: z.string().min(1),
    guideVersion: z.string().min(1),
    guidePublishedAt: z.string().regex(DATE),
    sourceUrl: z.url(),
    revisionsUrl: z.url(),
    examPageUrl: z.url(),
    rules: examRulesSchema,
    /** 講義建議字元數 [最少, 最多] */
    lessonChars: z.tuple([z.number().int().positive(), z.number().int().positive()]),
    domains: z.array(domainSchema).min(1),
  })
  .superRefine((e, ctx) => {
    const sum = e.domains.reduce((a, d) => a + d.weight, 0);
    if (sum !== 100) ctx.addIssue({ code: 'custom', message: `${e.code} 的領域比重合計為 ${sum}，應為 100` });
  });

export const curriculumSchema = z
  .object({
    lastVerifiedAt: z.string().regex(DATE),
    notes: z.string(),
    exams: z.array(examSchema).min(1),
  })
  .superRefine((c, ctx) => {
    const codes = [...c.exams.map((e) => e.id), ...c.exams.flatMap((e) => e.domains.flatMap((d) => [d.code, ...d.tasks.map((t) => t.code)]))];
    const dup = codes.filter((x, i) => codes.indexOf(x) !== i);
    if (dup.length) ctx.addIssue({ code: 'custom', message: `課綱代碼重複：${dup.join('、')}` });
  });

export type Curriculum = z.infer<typeof curriculumSchema>;
export type Exam = z.infer<typeof examSchema>;
export type ExamRules = z.infer<typeof examRulesSchema>;
export type Domain = z.infer<typeof domainSchema>;
export type Task = z.infer<typeof taskSchema>;

/* ---------- 題目 ---------- */

/**
 * draft：草稿，不會出現在練習中
 * ai-checked：由 AI 撰寫，並由另一個 AI 對話複查，尚未經真人專家審核
 * human-reviewed：已由真人專家審核
 * retired：已淘汰（不再出題，但保留以顯示歷史作答紀錄；ID 永不重用）
 */
export const REVIEW_STATUS = ['draft', 'ai-checked', 'human-reviewed', 'retired'] as const;
export type ReviewStatus = (typeof REVIEW_STATUS)[number];

export const OPTION_IDS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
export type OptionId = (typeof OPTION_IDS)[number];
const optionId = z.enum(OPTION_IDS);

/** 題型規格：單選 4 選 1；複選 5 選 2 或 6 選 3 */
export const QUESTION_SHAPES = {
  'single-choice': [{ options: 4, correct: 1 }],
  'multiple-choice': [
    { options: 5, correct: 2 },
    { options: 6, correct: 3 },
  ],
} as const;

/** 難度：基礎、進階、應用 */
export const DIFFICULTY_TIERS = ['basic', 'advanced', 'applied'] as const;
export type DifficultyTier = (typeof DIFFICULTY_TIERS)[number];
/** 題型：概念理解、情境應用、比較判斷、實務分析 */
export const QUESTION_TYPES = ['concept', 'scenario', 'comparison', 'practical'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTY_LABEL: Record<DifficultyTier, string> = { basic: '基礎', advanced: '進階', applied: '應用' };
export const QTYPE_LABEL: Record<QuestionType, string> = { concept: '概念理解', scenario: '情境應用', comparison: '比較判斷', practical: '實務分析' };
export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  draft: '草稿（未釋出）',
  'ai-checked': 'AI 撰寫並經 AI 複查・尚未由真人專家審核',
  'human-reviewed': '已由真人專家審核',
  retired: '已淘汰（保留歷史紀錄）',
};
/** 目前題目一律為自編、AI 草擬（規格只允許這一種） */
export const ORIGIN_LABEL = '自編練習題';
export const AUTHORING_LABEL = 'AI 草擬';

/** 解析不可用代號指稱選項：畫面每次都會打亂選項順序 */
export const OPTION_REFERENCE = /(選項|答案)\s*[A-F](?![A-Za-z])/;

/**
 * 單題規則。必須和 scripts/check-content.mjs 一致：通過該檢查的題目，網站一定要能使用
 * （tests/unit/contentParity.test.ts 會拿同一批資料跑兩邊比對）。
 */
export const questionSchema = z
  .object({
    id: z.string().regex(QUESTION_ID, 'ID 格式應為 original-<任務>-<四位流水號>'),
    domain: z.string().regex(DOMAIN_CODE, '領域代碼格式不正確'),
    task: z.string().regex(TASK_CODE, '任務代碼格式不正確'),
    type: z.enum(['single-choice', 'multiple-choice']),
    origin: z.literal('original'),
    copyrightStatus: z.literal('original'),
    guideVersion: z.string().min(1),
    stem: text(10, '題幹太短'),
    options: z.array(z.object({ id: optionId, text: text(1, '有空白選項') })),
    correctOptionIds: z.array(optionId),
    explanation: z.object({
      summary: text(5, 'explanation.summary 缺少或太短'),
      correctRationale: text(5, 'explanation.correctRationale 缺少或太短'),
      optionRationales: z.record(z.string(), z.string()),
      commonTrap: text(5, 'explanation.commonTrap 缺少或太短'),
    }),
    difficultyTier: z.enum(DIFFICULTY_TIERS),
    questionType: z.enum(QUESTION_TYPES),
    /** 對應講義段落標題（必須存在於該任務的講義中） */
    lessonSection: z.string().min(1),
    sources: z
      .array(
        z.object({
          title: text(2, 'sources 缺少 title'),
          url: z.string().regex(/^https:\/\//, 'sources 的網址要用 https'),
          checkedAt: z.string().regex(DATE, 'sources 的 checkedAt 格式應為 YYYY-MM-DD'),
        }),
      )
      .min(1, '至少要有一筆 sources'),
    authoring: z.literal('ai-drafted'),
    tags: z.array(z.string()),
    reviewStatus: z.enum(REVIEW_STATUS),
    verifiedAt: z.string().regex(DATE, 'verifiedAt 格式應為 YYYY-MM-DD').nullable(),
  })
  .superRefine((q, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (!q.task.startsWith(q.domain) || !q.id.startsWith(`original-${q.task}-`)) fail('id、domain、task 不一致');

    const ids = q.options.map((o) => o.id);
    const correct = q.correctOptionIds;
    if (ids.join('') !== OPTION_IDS.slice(0, ids.length).join('')) fail('選項 ID 要從 A 依序排列');
    if (new Set(q.options.map((o) => o.text)).size !== ids.length) fail('選項文字重複');
    if (new Set(correct).size !== correct.length || correct.some((c) => !ids.includes(c))) fail('正解重複或不在選項中');
    if (!QUESTION_SHAPES[q.type].some((s) => s.options === ids.length && s.correct === correct.length))
      fail(q.type === 'single-choice' ? '單選題要 4 個選項、1 個正解' : '複選題要 5 選 2 或 6 選 3');
    if (q.type === 'multiple-choice' && !q.stem.endsWith(`（選出 ${correct.length} 個）`)) fail(`題幹結尾要寫「（選出 ${correct.length} 個）」`);

    const { summary, correctRationale, optionRationales, commonTrap } = q.explanation;
    if (Object.keys(optionRationales).sort().join('') !== [...ids].sort().join('')) fail('每個選項都要有 optionRationales');
    for (const id of ids) {
      const r = optionRationales[id];
      if (r && r.trim().length >= 4 && r.startsWith('正確') !== correct.includes(id)) fail(`選項 ${id} 的解析開頭與正解不符`);
    }
    if (OPTION_REFERENCE.test([summary, correctRationale, commonTrap, ...Object.values(optionRationales)].join('\n'))) fail('解析不可用 A、B、C、D 指稱選項');

    if ((q.reviewStatus === 'draft') !== (q.verifiedAt === null)) fail('verifiedAt 與 reviewStatus 不符');
  });

/** 題庫檔案中的一題 */
export type QuestionRecord = z.infer<typeof questionSchema>;
/** 載入後的題目：補上所屬證照 */
export type Question = QuestionRecord & { exam: ExamId };
