import { beforeEach, describe, expect, it } from 'vitest';
import { scaledScoreNote, unscoredNote } from '../../src/config/examRules';
import { getExam, getQuestion, questionsFor } from '../../src/content';
import { PrepDB, __setDb, db, ensureInitialized } from '../../src/data/db';
import { mockPlanFor, startMock } from '../../src/data/quizFactory';
import { submitSession } from '../../src/data/repo';
import { allocateByWeight, planMock, scoreByDomain } from '../../src/lib/mockExam';

const aif = getExam('aif');
const saa = getExam('saa');
let n = 0;
beforeEach(async () => {
  __setDb(new PrepDB(`mock-${++n}`));
  await ensureInitialized();
});

describe('依官方比重分配題數', () => {
  it('合計等於官方題數，與精確值相差不到一題', () => {
    for (const exam of [aif, saa]) {
      const quota = allocateByWeight(65, exam.domains);
      expect([...quota.values()].reduce((a, b) => a + b, 0)).toBe(65);
      for (const d of exam.domains) expect(Math.abs(quota.get(d.code)! - (65 * d.weight) / 100)).toBeLessThan(1);
    }
  });
  it('題庫足夠時為 65 題與官方時間；不足時縮短；完全缺一個領域時不提供', () => {
    expect(planMock(aif, () => 100)).toMatchObject({ total: 65, minutes: 90, full: true });
    expect(planMock(saa, () => 100)).toMatchObject({ total: 65, minutes: 130, full: true });
    const short = planMock(saa, (d) => (d === 'S4' ? 4 : 100));
    expect(short.full).toBe(false);
    expect(short.total).toBeGreaterThanOrEqual(10);
    expect(short.minutes).toBe(Math.ceil((130 * short.total) / 65));
    expect(short.domains.every((d) => d.count <= d.available)).toBe(true);
    expect(planMock(aif, (d) => (d === 'F5' ? 0 : 100)).total).toBe(0);
  });
});

describe('開始模擬考', () => {
  it('AIF：65 題、90 分鐘、不重複，各領域題數符合比重', async () => {
    const r = await startMock('aif');
    if (!r.ok) throw new Error(r.message);
    const s = (await db.quizSessions.get(r.sessionId))!;
    expect(new Set(s.questionIds).size).toBe(65);
    expect(s.timeLimitSec).toBe(90 * 60);
    const count = scoreByDomain(s.questionIds.map((id) => getQuestion(id)!), () => true);
    expect(count.map((d) => [d.code, d.total])).toEqual(mockPlanFor('aif').domains.map((d) => [d.domain.code, d.quota]));
  });
  it('連續兩份優先抽沒在模擬考出現過的題目', async () => {
    const ids: string[][] = [];
    for (let i = 0; i < 2; i++) {
      const r = await startMock('aif');
      if (!r.ok) throw new Error(r.message);
      ids.push((await db.quizSessions.get(r.sessionId))!.questionIds);
      await submitSession(r.sessionId, 1);
    }
    for (const { domain, count } of mockPlanFor('aif').domains) {
      const own = ids.map((list) => list.filter((id) => getQuestion(id)!.domain === domain.code));
      const repeated = own[1].filter((id) => own[0].includes(id)).length;
      expect(repeated).toBe(Math.max(0, 2 * count - questionsFor({ domain: domain.code }).length));
    }
  });
  it('SAA 的題庫不足 65 題時為縮短版', async () => {
    const r = await startMock('saa');
    if (!r.ok) throw new Error(r.message);
    const s = (await db.quizSessions.get(r.sessionId))!;
    expect(s.scopeLabel).toContain('縮短版');
    expect(s.questionIds.length).toBe(mockPlanFor('saa').total);
  });
});

describe('成績說明', () => {
  it('讀課綱的數字，並說明不換算量尺分數、15 題不計分', () => {
    expect(scaledScoreNote(aif)).toContain('100～1,000');
    expect(scaledScoreNote(aif)).toContain('700 分及格');
    expect(scaledScoreNote(saa)).toContain('720 分及格');
    expect(scaledScoreNote(saa)).toContain('不換算');
    expect(unscoredNote(saa)).toContain('15 題不計分');
  });
  it('各領域答對率', () => {
    const qs = [{ id: 'a', domain: 'F1' }, { id: 'b', domain: 'F1' }, { id: 'c', domain: 'F2' }];
    expect(scoreByDomain(qs, (id) => id === 'a')).toEqual([{ code: 'F1', total: 2, correct: 1, pct: 50 }, { code: 'F2', total: 1, correct: 0, pct: 0 }]);
  });
});
