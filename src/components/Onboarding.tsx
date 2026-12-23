import { useRef, useState } from 'react';
import { useApp } from '../app/AppContext';
import { exams } from '../content';
import type { ExamId } from '../content/schema';
import { useModalFocus } from './useModalFocus';

/** 首次進入的設定精靈：選證照、考試日期與每日時間；可跳過直接使用 */
export function Onboarding() {
  const { settings, update } = useApp();
  const box = useRef<HTMLDivElement>(null);
  useModalFocus(box, true);
  const [exam, setExam] = useState<ExamId>(settings.exam);
  const [min, setMin] = useState(settings.dailyMinutes.min);
  const [max, setMax] = useState(settings.dailyMinutes.max);
  const [date, setDate] = useState('');

  const save = () =>
    update({
      exam,
      dailyMinutes: { min: Math.max(0, Math.min(min, max)), max: Math.max(0, min, max) },
      examDate: { ...settings.examDate, [exam]: date || null },
      onboarded: true,
    });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center">
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="ob-title" className="card max-h-[92vh] w-full max-w-lg overflow-y-auto">
        <div className="kicker">歡迎使用</div>
        <h2 id="ob-title" className="mt-1 mb-1 text-xl font-extrabold">先選你要準備的證照</h2>
        <p className="mb-4 text-sm text-muted">之後隨時能在右上角切換，兩張證照的進度分開記錄。</p>

        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-bold">要準備的證照</legend>
          <div className="grid gap-2">
            {exams.map((e) => (
              <label key={e.id} className="opt !min-h-[44px] !py-2">
                <input type="radio" name="ob-exam" checked={exam === e.id} onChange={() => setExam(e.id)} />
                <span>
                  <strong>{e.code}</strong> {e.nameZh}
                  <span className="block text-xs text-muted">{e.name}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="mb-4 block text-sm">
          <span className="mb-1 block font-bold">預計考試日期（選填）</span>
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <div className="mb-2 grid grid-cols-2 gap-3">
          <label className="text-sm">
            <span className="mb-1 block font-bold">每日最少（分）</span>
            <input className="field" type="number" min={0} max={600} value={min} onChange={(e) => setMin(Number(e.target.value))} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-bold">每日最多（分）</span>
            <input className="field" type="number" min={0} max={600} value={max} onChange={(e) => setMax(Number(e.target.value))} />
          </label>
        </div>
        <p className="mb-4 text-xs text-muted">預設平日學習、週末休息，可在「設定」修改。</p>

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => update({ onboarded: true })}>
            先跳過
          </button>
          <button type="button" className="btn" onClick={save}>
            儲存並開始
          </button>
        </div>
      </div>
    </div>
  );
}
