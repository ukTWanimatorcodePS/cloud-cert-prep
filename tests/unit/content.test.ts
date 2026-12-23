import { describe, expect, it } from 'vitest';
import { lessonFiles, questionFiles } from '#content-files';
import {
  allQuestions, allTasks, contentIssues, curriculum, domainsOf, exams, examTag, getQuestion, getReleasedQuestion, getTask, hasLesson, loadLesson, questionsFor, releasedQuestions,
} from '../../src/content';
import { questionSchema, type QuestionRecord } from '../../src/content/schema';
import { validateContent } from '../../src/content/validate';
import { outline, REQUIRED_SECTIONS, sectionBody, tableOf } from '../../src/lib/lessonOutline';
import { reportIssueUrl } from '../../src/config/project';

const lessons = async () => Object.fromEntries(await Promise.all(Object.entries(lessonFiles).map(async ([p, load]) => [p, await load()] as const)));

describe('課綱', () => {
  it('兩張證照都由 curriculum.json 驅動，單元歸屬一致', () => {
    expect(exams.map((e) => examTag(e.id))).toEqual(['AIF', 'SAA']);
    for (const t of allTasks()) {
      expect(t.code.startsWith(t.domain.code)).toBe(true);
      expect(domainsOf(t.exam)).toContain(t.domain);
    }
    expect(allTasks('aif').length + allTasks('saa').length).toBe(allTasks().length);
    expect(getTask('F11')?.official).toBe('1.1');
  });
});

describe('題庫載入', () => {
  it('壞檔與壞題略過並記錄，其他題目照常可用', () => {
    expect(contentIssues.map((i) => i.at).join('\n')).toContain('F33');
    expect(contentIssues.map((i) => i.at).join('\n')).toContain('original-F12-0101');
    expect(getQuestion('original-F12-0101')).toBeUndefined();
    expect(questionsFor({ task: 'F12' }).length).toBeGreaterThan(0);
  });

  it('草稿與已淘汰的題目不出題；歷史紀錄仍查得到', () => {
    for (const id of ['original-F11-0101', 'original-F11-0102']) {
      expect(getQuestion(id)).toBeDefined();
      expect(getReleasedQuestion(id)).toBeUndefined();
      expect(releasedQuestions.some((q) => q.id === id)).toBe(false);
    }
  });

  it('兩張證照的題目分開', () => {
    expect(questionsFor({ exam: 'aif' }).every((q) => q.task.startsWith('F'))).toBe(true);
    expect(questionsFor({ exam: 'saa' }).every((q) => q.task.startsWith('S'))).toBe(true);
  });

  it('沒有講義的單元回傳 null（畫面顯示準備中）', async () => {
    expect(hasLesson('F52')).toBe(false);
    expect(await loadLesson('F52')).toBeNull();
    expect(questionsFor({ task: 'F52' })).toEqual([]);
  });
});

describe('題目格式', () => {
  const single = questionsFor({ task: 'F11' }).find((q) => q.type === 'single-choice')!;
  const multi5 = questionsFor({ task: 'F11' }).find((q) => q.options.length === 5)!;
  const multi6 = questionsFor({ task: 'F11' }).find((q) => q.options.length === 6)!;
  const ok = (q: object) => questionSchema.safeParse(q).success;

  it('接受 4 選 1、5 選 2、6 選 3', () => {
    expect([single, multi5, multi6].map((q) => [q.options.length, q.correctOptionIds.length, ok(q)])).toEqual([[4, 1, true], [5, 2, true], [6, 3, true]]);
  });
  it('拒絕其他組合與不一致的資料', () => {
    expect(ok({ ...single, type: 'multiple-choice' })).toBe(false);
    expect(ok({ ...multi5, correctOptionIds: multi5.correctOptionIds.slice(0, 1) })).toBe(false);
    expect(ok({ ...multi5, stem: multi5.stem.replace('（選出 2 個）', '') })).toBe(false);
    expect(ok({ ...single, task: 'F12' })).toBe(false);
    expect(ok({ ...single, sources: [] })).toBe(false);
    expect(ok({ ...single, reviewStatus: 'draft' })).toBe(false);
    expect(ok({ ...single, explanation: { ...single.explanation, summary: '答案 A 才對，其他不對' } })).toBe(false);
  });
});

describe('validateContent', () => {
  it('回報載入問題、相似題、LaTeX、已知錯誤說法與遺失的 ID', async () => {
    const files = await lessons();
    const base = JSON.parse(questionFiles['./questions/F1/F11.json']) as QuestionRecord[];
    const run = (list: object[], registry: string[] = []) =>
      validateContent({ curriculum, questionFiles: { 'questions/F1/F11.json': JSON.stringify(list) }, lessonFiles: files, registry }).errors.map((e) => e.message).join('\n');
    expect(run(base)).toBe('');
    expect(run([base[0], { ...base[0], id: 'original-F11-0900', stem: `${base[0].stem}。` }])).toContain('高度相似');
    expect(run([{ ...base[0], stem: '若 $x^2=4$，請問 x 的可能值為何？' }])).toContain('LaTeX');
    expect(run([{ ...base[0], stem: '方案費用 US$100 與 US$150 的差別是什麼？' }])).toBe('');
    expect(run([{ ...base[0], explanation: { ...base[0].explanation, summary: '安全群組是無狀態的防火牆。' } }])).toContain('security-group-stateless');
    expect(run([{ ...base[0], lessonSection: '不存在的段落' }])).toContain('不存在的段落');
    expect(run(base, ['original-F11-0999'])).toContain('從題庫消失');
  });
});

describe('講義段落工具', () => {
  it('標題、段落與表格', async () => {
    const md = (await loadLesson('F11'))!;
    expect(outline(md).filter((o) => o.depth === 2).map((o) => o.text)).toEqual([...REQUIRED_SECTIONS]);
    expect(sectionBody(md, '共同責任模型')).toContain('測試重點一');
    expect(sectionBody(md, '共同責任模型')).not.toContain('###');
    expect(sectionBody(md, '沒有這段')).toBeNull();
    expect(tableOf(sectionBody(md, '容易混淆的觀念比較'))).toEqual({
      head: ['項目', '適合情境', '限制'],
      rows: [['安全群組', '控管執行個體流量', '有狀態'], ['網路 ACL', '控管子網路流量', '無狀態']],
    });
  });
});

describe('回報錯誤連結', () => {
  it('repo 還沒設定時不產生連結；設定後只帶題目 ID', () => {
    const id = allQuestions[0].id;
    expect(reportIssueUrl({ kind: 'question', id }, null)).toBeNull();
    const url = new URL(reportIssueUrl({ kind: 'question', id }, 'https://github.com/example/repo')!);
    expect(url.pathname).toBe('/example/repo/issues/new');
    expect(url.searchParams.get('title')).toContain(id);
  });
});
