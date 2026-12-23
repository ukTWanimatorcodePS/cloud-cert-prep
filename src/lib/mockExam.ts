import type { Domain, DomainCode, Exam, Question } from '../content/schema';
import { shuffle } from './quizBuilder';

/** 題庫太少時不提供模擬考：低於這個題數，各領域分不到有意義的題數 */
export const MIN_MOCK_QUESTIONS = 10;

/**
 * 依官方領域比重分配題數（最大餘數法）：先取整數部分，剩下的題數依小數部分由大到小補一題，
 * 合計一定等於 total。
 */
export function allocateByWeight(total: number, domains: Pick<Domain, 'code' | 'weight'>[]): Map<DomainCode, number> {
  const sum = domains.reduce((a, d) => a + d.weight, 0);
  const parts = domains.map((d) => ({ code: d.code, exact: (total * d.weight) / sum }));
  const quota = new Map(parts.map((p) => [p.code, Math.floor(p.exact)]));
  const left = total - [...quota.values()].reduce((a, b) => a + b, 0);
  const byRemainder = [...parts].sort((a, b) => (b.exact % 1) - (a.exact % 1));
  for (const p of byRemainder.slice(0, left)) quota.set(p.code, quota.get(p.code)! + 1);
  return quota;
}

export interface MockPlan {
  /** 本次可以出的題數；0 代表題庫還不足以組卷 */
  total: number;
  minutes: number;
  /** 達到正式考試的題數 */
  full: boolean;
  domains: { domain: Domain; quota: number; count: number; available: number }[];
}

/**
 * 模擬考規劃：目標是官方題數；題庫不足時，維持官方比重縮短題數，時間按比例減少。
 * 不會重複出題，也不會拿別的領域補足缺額（那會破壞比重）。
 */
export function planMock(exam: Exam, available: (domain: DomainCode) => number): MockPlan {
  const { totalQuestions, durationMinutes } = exam.rules;
  const official = allocateByWeight(totalQuestions, exam.domains);
  let total = totalQuestions;
  let count = official;
  while (total > 0 && exam.domains.some((d) => count.get(d.code)! > available(d.code))) count = allocateByWeight(--total, exam.domains);
  if (total < MIN_MOCK_QUESTIONS) {
    total = 0;
    count = new Map();
  }
  return {
    total,
    minutes: Math.ceil((durationMinutes * total) / totalQuestions),
    full: total === totalQuestions,
    domains: exam.domains.map((domain) => ({
      domain,
      quota: official.get(domain.code)!,
      count: count.get(domain.code) ?? 0,
      available: available(domain.code),
    })),
  };
}

/**
 * 依規劃抽題。同一領域內優先抽「在模擬考出現次數最少」的題目，連續幾份模擬考才不會重複；
 * 次數相同時各任務輪流抽，避免某個任務整份沒考到。最後把各領域混在一起打亂。
 */
export function drawMock(plan: MockPlan, pool: Question[], timesUsed: ReadonlyMap<string, number>, rand: () => number = Math.random): string[] {
  const picked = plan.domains.flatMap(({ domain, count }) => {
    const turn = new Map<string, number>();
    return shuffle(
      pool.filter((q) => q.domain === domain.code),
      rand,
    )
      .map((q) => {
        const nth = turn.get(q.task) ?? 0;
        turn.set(q.task, nth + 1);
        return { id: q.id, used: timesUsed.get(q.id) ?? 0, nth };
      })
      .sort((a, b) => a.used - b.used || a.nth - b.nth)
      .slice(0, count)
      .map((q) => q.id);
  });
  return shuffle(picked, rand);
}

export interface DomainScore {
  code: DomainCode;
  total: number;
  correct: number;
  pct: number;
}

/** 各領域答對率；未作答視為答錯 */
export function scoreByDomain(questions: Pick<Question, 'id' | 'domain'>[], isRight: (id: string) => boolean): DomainScore[] {
  const rows = new Map<DomainCode, { total: number; correct: number }>();
  for (const q of questions) {
    const row = rows.get(q.domain) ?? { total: 0, correct: 0 };
    row.total++;
    if (isRight(q.id)) row.correct++;
    rows.set(q.domain, row);
  }
  return [...rows].map(([code, r]) => ({ code, ...r, pct: Math.round((r.correct / r.total) * 1000) / 10 })).sort((a, b) => a.code.localeCompare(b.code));
}
