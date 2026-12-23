import { getTask, loadLesson, questionsFor } from '../content';
import type { Question } from '../content/schema';
import type { TutorMode } from '../data/types';
import { bulletsOf, sectionBody, tableOf } from '../lib/lessonOutline';
import { lettersOf } from '../lib/optionOrder';

/**
 * 「重新教我這個觀念」：不呼叫任何外部服務。
 * 內容完全由題目解析與對應講義段落重新組合而成，因此不會產生與標準答案矛盾的新說法。
 */
export const RETEACH_LABEL = '內容由本站題目解析與講義重新組合，不是 AI 即時生成；標準答案以題目解析為準。';

export const TUTOR_MODE_LABEL: Record<TutorMode, string> = {
  simple: '簡單解釋',
  detailed: '詳細教學',
  example: '舉例說明',
  compare: '比較易混淆觀念',
  another: '再出一題',
};

export interface ReteachRequest {
  question: Question;
  selected: string[];
  mode: TutorMode;
  /** 原題作答當下的選項顯示順序（畫面代號依此標示；沒有時用題庫原始順序） */
  optionOrder?: string[];
  /** 本次已經出過的補強題 */
  excludeIds?: string[];
}

export interface TutorSection {
  kind: 'core' | 'why-wrong' | 'reteach' | 'compare';
  title: string;
  /** 純文字或簡單 Markdown（列表、粗體） */
  body: string;
}

export interface Reteach {
  sections: TutorSection[];
  /** 補強題（相同單元、不同情境）；沒有可用題目時為 null */
  reinforcementQuestionId: string | null;
}

/** 選出補強題：同一單元、不同題目，優先不同題型（換一個情境） */
export function pickReinforcement(q: Question, excludeIds: string[] = []): Question | null {
  const pool = questionsFor({ task: q.task }).filter((x) => x.id !== q.id && !excludeIds.includes(x.id));
  if (!pool.length) return null;
  const differentType = pool.filter((x) => x.questionType !== q.questionType);
  const candidates = differentType.length ? differentType : pool;
  // 依題目 ID 與排除數量決定，讓「再出一題」每次換題且結果可重現
  const seed = [...(q.id + excludeIds.length)].reduce((a, c) => a + c.charCodeAt(0), 0);
  return candidates[seed % candidates.length];
}

const list = (items: string[]) => items.map((x) => `- ${x}`).join('\n');

export async function reteach({ question: q, selected, mode, optionOrder, excludeIds = [] }: ReteachRequest): Promise<Reteach> {
  // 代號用使用者畫面上看到的（選項有打亂，和題庫原始代號不同）
  const option = (id: string) => `${lettersOf(q, optionOrder, [id])[0] ?? id}. ${q.options.find((o) => o.id === id)?.text ?? id}`;
  const task = getTask(q.task);
  const md = (await loadLesson(q.task)) ?? '';
  // 優先用這一題對應的段落；該段落沒有條列時退回「必考核心觀念」
  const own = bulletsOf(sectionBody(md, q.lessonSection));
  const points = own.length ? own : bulletsOf(sectionBody(md, '必考核心觀念'));
  const cases = bulletsOf(sectionBody(md, '實際案例'));
  const traps = bulletsOf(sectionBody(md, '常見考試陷阱'));
  const { head, rows } = tableOf(sectionBody(md, '容易混淆的觀念比較'));
  const correct = q.correctOptionIds.map(option).join('、');
  const wrongPicked = selected.filter((s) => !(q.correctOptionIds as string[]).includes(s));
  const missed = q.correctOptionIds.filter((id) => !selected.includes(id));

  const core: TutorSection = {
    kind: 'core',
    title: `核心考點：${q.task} ${task?.name ?? ''}`.trim(),
    body: [q.explanation.summary, ...(mode === 'simple' ? [] : [list(points.slice(0, 3))])].filter(Boolean).join('\n'),
  };
  const whyWrong: TutorSection = {
    kind: 'why-wrong',
    title: '為什麼這樣選會錯',
    body: list([
      ...wrongPicked.map((id) => `你選了 **${option(id)}**：${q.explanation.optionRationales[id]}`),
      // 複選題漏選：指出漏了哪一個，只說「答錯」看不出問題在哪
      ...(q.type === 'multiple-choice' && selected.length ? missed.map((id) => `你漏選了 **${option(id)}**：${q.explanation.optionRationales[id]}`) : []),
      `正確答案是 **${correct}**：${q.explanation.correctRationale}`,
    ]),
  };
  const example: TutorSection = {
    kind: 'reteach',
    title: '換個例子重新理解',
    body: cases.length ? list(cases.slice(0, mode === 'example' ? 3 : 1)) : '- 這個單元還沒有條列的案例，請回講義閱讀。',
  };
  const compare: TutorSection = {
    kind: 'compare',
    title: '正確觀念 vs. 常見誤解',
    body: list([
      `常見誤解：${q.explanation.commonTrap}`,
      // 表格欄位由講義決定，用表頭組成句子
      ...rows
        .slice(0, mode === 'compare' ? 4 : 2)
        .map(([first, ...cells]) => `**${first}**：${cells.map((c, i) => (head[i + 1] ? `${head[i + 1]}：${c}` : c)).join('；')}`),
      ...traps.slice(0, 1).map((t) => `考試陷阱：${t.replace(/^❌\s*/, '')}`),
    ]),
  };

  const byMode: Record<TutorMode, TutorSection[]> = {
    simple: [core, whyWrong],
    detailed: [core, whyWrong, example, compare],
    example: [core, example],
    compare: [whyWrong, compare],
    another: [],
  };
  return { sections: byMode[mode], reinforcementQuestionId: pickReinforcement(q, excludeIds)?.id ?? null };
}
