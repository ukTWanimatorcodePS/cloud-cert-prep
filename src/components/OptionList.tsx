import type { Question } from '../content/schema';
import { displayOptions } from '../lib/optionOrder';

/** 選項清單：單選用單選鈕、複選用核取方塊；公布答案後標出正解與選錯的選項 */
export function OptionList({
  q,
  order,
  selected,
  revealed,
  onChange,
  name,
  compact = false,
}: {
  q: Question;
  order?: readonly string[];
  selected: string[];
  revealed: boolean;
  /** 傳回「依目前答案算出新答案」的函式：連續快速勾選時，畫面上的 selected 可能還沒更新，不能直接拿來算 */
  onChange: (update: (prev: readonly string[]) => string[]) => void;
  /** 同一頁可能同時有多題，單選鈕的群組名稱不可重複 */
  name: string;
  compact?: boolean;
}) {
  const multi = q.type === 'multiple-choice';
  const need = q.correctOptionIds.length;
  const pick = (id: string) => {
    onChange((prev) => (!multi ? [id] : prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].sort()));
  };

  return (
    <fieldset className={`grid ${compact ? 'mt-2 gap-2' : 'mt-4 gap-2.5'}`} disabled={revealed}>
      <legend className="sr-only">{multi ? `選項，請選出 ${need} 個` : '選項'}</legend>
      {multi && !revealed && (
        <p className={`text-xs ${selected.length > need ? 'font-bold text-bad' : 'text-muted'}`} role="status" data-testid="pick-count">
          已選 {selected.length}／{need} 個{selected.length > need && '，選太多了，請取消多選的項目'}
        </p>
      )}
      {displayOptions(q, order).map(({ option: o, letter }) => {
        const state = !revealed ? undefined : q.correctOptionIds.includes(o.id) ? 'correct' : selected.includes(o.id) ? 'wrong' : undefined;
        return (
          <label key={o.id} className={`opt ${compact ? '!min-h-[44px] !py-2 text-sm' : ''}`} data-state={state} aria-disabled={revealed}>
            <input type={multi ? 'checkbox' : 'radio'} name={name} checked={selected.includes(o.id)} onChange={() => pick(o.id)} />
            <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
              <strong>{letter}.</strong> {o.text}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
