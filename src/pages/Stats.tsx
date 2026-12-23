import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../app/AppContext';
import { CardHead, EmptyState, PageHead, ProgressBar, Stat } from '../components/ui';
import { formatDuration } from '../lib/format';
import { getDomain, getExam, getQuestion, getTask } from '../content';
import { UNOFFICIAL_NOTE } from '../config/examRules';
import { DIFFICULTY_LABEL, QTYPE_LABEL } from '../content/schema';
import { downloadText, exportBackup, toCsv } from '../data/backup';
import { useAttempts, useLessonProgress, useSessions, useStudyTime } from '../data/hooks';
import { MODE_LABEL } from '../data/types';
import { MIN_SAMPLE, taskStats, dimensionStats, mostMissed, planCompletion, sessionPct, domainStats } from '../lib/stats';

export default function StatsPage() {
  const { exam, settings } = useApp();
  const attempts = useAttempts(exam) ?? [];
  const sessions = useSessions(exam) ?? [];
  const lessons = [...(useLessonProgress(exam)?.values() ?? [])];
  const submitted = sessions.filter((s) => s.submittedAt).sort((a, b) => a.submittedAt!.localeCompare(b.submittedAt!));
  const subj = domainStats(attempts);
  const comp = taskStats(attempts);
  const weak = comp.filter((c) => c.accuracy !== null).sort((a, b) => a.accuracy! - b.accuracy!).slice(0, 5);
  const missed = mostMissed(attempts);
  const quizTime = submitted.reduce((a, s) => a + s.durationSec, 0);
  const readTime = lessons.reduce((a, l) => a + l.timeSpentSec, 0);
  const studyTime = useStudyTime(exam) ?? [];
  const week = planCompletion('week', settings, sessions, studyTime);
  const month = planCompletion('month', settings, sessions, studyTime);

  const trend = submitted.slice(-20).map((s, i) => ({ name: `#${i + 1}`, score: sessionPct(s) ?? 0, label: s.scopeLabel }));
  const subjChart = subj.map((s) => ({ name: s.code, accuracy: s.accuracy ?? 0, insufficient: s.accuracy === null, total: s.total }));

  const exportCsv = () => {
    const rows = attempts.map((a) => ({
      answeredAt: a.answeredAt,
      questionId: a.questionId,
      domain: a.domain,
      task: a.task,
      mode: MODE_LABEL[a.mode],
      selected: a.selectedIds.join('|'),
      correct: a.correct ? 1 : 0,
      timeSec: Math.round(a.timeMs / 1000),
    }));
    downloadText(`AWS雲端證照備考室_${getExam(exam).code}_作答紀錄_${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows, Object.keys(rows[0] ?? { answeredAt: '' })), 'text/csv');
  };
  const exportJson = async () => downloadText(`AWS雲端證照備考室_備份_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await exportBackup(), null, 2));

  return (
    <>
      <PageHead
        kicker="Analytics"
        title="成績分析"
        desc={`${getExam(exam).code} 的學習紀錄。樣本少於 ${MIN_SAMPLE} 題的項目顯示「樣本不足」，避免過度解讀。`}
        actions={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv} disabled={!attempts.length}>
              <Download size={14} /> CSV
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportJson}>
              <Download size={14} /> JSON
            </button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="完成測驗" value={submitted.length} />
        <Stat label="作答題數" value={attempts.length} />
        <Stat label="測驗時間" value={<span className="text-xl">{formatDuration(quizTime)}</span>} />
        <Stat label="講義閱讀" value={<span className="text-xl">{formatDuration(readTime)}</span>} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card" aria-labelledby="st-subj">
          <CardHead title={<span id="st-subj">領域正確率</span>} />
          {subj.length === 0 ? (
            <EmptyState title="尚無作答紀錄" />
          ) : (
            <>
              <div className="h-56" aria-hidden>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart accessibilityLayer={false} data={subjChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" />
                    <XAxis dataKey="name" stroke="var(--c-muted)" />
                    <YAxis domain={[0, 100]} stroke="var(--c-muted)" />
                    <Tooltip />
                    <Bar dataKey="accuracy" name="正確率 %" fill="#4355dc" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 text-sm">
                {subj.map((s) => (
                  <li key={s.code} className="flex justify-between border-b border-line py-1.5 last:border-0">
                    <span>
                      {s.code} {getDomain(s.code)?.name}
                    </span>
                    <span>{s.accuracy === null ? `樣本不足（${s.total} 題）` : `${s.accuracy}%（${s.correct}/${s.total}）`}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card" aria-labelledby="st-trend">
          <CardHead title={<span id="st-trend">歷次測驗趨勢</span>} right={<span className="pill">最近 20 次</span>} />
          {trend.length < 2 ? (
            <EmptyState title="樣本不足">完成至少 2 次測驗後顯示趨勢。</EmptyState>
          ) : (
            <div className="h-64" aria-label={`最近 ${trend.length} 次測驗答對率：${trend.map((t) => t.score).join('、')}`} role="img">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart accessibilityLayer={false} data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" />
                  <XAxis dataKey="name" stroke="var(--c-muted)" />
                  <YAxis domain={[0, 100]} stroke="var(--c-muted)" />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" name="答對率 %" stroke="#19a987" strokeWidth={2.5} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card" aria-labelledby="st-weak">
          <CardHead title={<span id="st-weak">弱點排名（正確率最低的單元）</span>} />
          {weak.length === 0 ? (
            <p className="text-sm text-muted">每個單元至少作答 {MIN_SAMPLE} 題後才列入排名。</p>
          ) : (
            weak.map((w, i) => (
              <div key={w.code} className="mb-3">
                <div className="flex justify-between gap-2 text-sm">
                  <span>
                    {i + 1}. {w.code} {getTask(w.code)?.name}
                  </span>
                  <strong>{w.accuracy}%</strong>
                </div>
                <ProgressBar value={w.accuracy!} label={`${w.code} 正確率`} tone={w.accuracy! >= settings.passThreshold ? 'ok' : 'bad'} />
              </div>
            ))
          )}
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-semibold">全部單元正確率</summary>
            <ul className="mt-2">
              {comp.map((c) => (
                <li key={c.code} className="flex justify-between border-b border-line py-1 last:border-0">
                  <span>{c.code}</span>
                  <span>{c.accuracy === null ? `樣本不足（${c.total}）` : `${c.accuracy}%（${c.correct}/${c.total}）`}</span>
                </li>
              ))}
            </ul>
          </details>
        </section>

        <section className="card" aria-labelledby="st-dim" data-testid="stats-dimension">
          <CardHead title={<span id="st-dim">依難度與題型的正確率</span>} />
          {attempts.length === 0 ? (
            <p className="text-sm text-muted">尚無作答紀錄。</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ['難度', dimensionStats(attempts, 'difficultyTier', getQuestion), DIFFICULTY_LABEL],
                  ['題型', dimensionStats(attempts, 'questionType', getQuestion), QTYPE_LABEL],
                ] as const
              ).map(([title, rows, labels]) => (
                <div key={title}>
                  <h3 className="mb-1 text-sm font-bold">{title}</h3>
                  <ul className="text-sm">
                    {rows.map((r) => (
                      <li key={r.code} className="flex justify-between gap-2 border-b border-line py-1 last:border-0">
                        <span>{(labels as Record<string, string>)[r.code] ?? '已移除題目'}</span>
                        <span>{r.accuracy === null ? `樣本不足（${r.total}）` : `${r.accuracy}%（${r.correct}/${r.total}）`}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-muted">每組至少 {MIN_SAMPLE} 題才計算正確率。</p>
        </section>

        <section className="card" aria-labelledby="st-plan">
          <CardHead title={<span id="st-plan">學習計畫完成率</span>} />
          {[
            ['本週', week],
            ['本月', month],
          ].map(([label, p]) => {
            const v = p as typeof week;
            return (
              <div key={label as string} className="mb-4">
                <div className="flex justify-between text-sm">
                  <span>{label as string}</span>
                  <span>
                    {v.actualMin} / {v.plannedMin} 分鐘{v.pct !== null ? `（${v.pct}%）` : ''}
                  </span>
                </div>
                <ProgressBar value={v.pct ?? 0} label={`${label}計畫完成率`} tone="ok" />
              </div>
            );
          })}
          <p className="text-xs text-muted">計畫 = 可讀日 × 每日最少 {settings.dailyMinutes.min} 分；實際 = 本期內的講義閱讀時間 + 本期交卷的測驗作答時間（講義頁面可見時才計時）。</p>
        </section>

        <section className="card" aria-labelledby="st-missed">
          <CardHead title={<span id="st-missed">最常錯的題目</span>} />
          {missed.length === 0 ? (
            <p className="text-sm text-muted">尚無錯題。</p>
          ) : (
            <ol className="ml-4 list-decimal text-sm">
              {missed.map((m) => (
                <li key={m.questionId} className="py-1">
                  {getQuestion(m.questionId)?.stem ?? m.questionId}
                  <span className="pill pill-red ml-2">錯 {m.count} 次</span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-3 text-xs text-muted">{UNOFFICIAL_NOTE}</p>
        </section>
      </div>
    </>
  );
}
