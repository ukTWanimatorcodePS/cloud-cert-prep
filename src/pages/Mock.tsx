import { Timer } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useApp } from '../app/AppContext';
import { CardHead, PageHead } from '../components/ui';
import { MULTI_SCORING_NOTE, scaledScoreNote, UNOFFICIAL_NOTE, unscoredNote } from '../config/examRules';
import { getExam } from '../content';
import { mockPlanFor, startMock } from '../data/quizFactory';

export function MockPage() {
  const { exam: id } = useApp();
  const exam = getExam(id);
  const nav = useNavigate();
  const plan = mockPlanFor(id);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    if (busy) return;
    setBusy(true);
    const r = await startMock(id);
    setBusy(false);
    if (r.ok) nav(`/quiz/${r.sessionId}`);
    else setMsg(r.message);
  };

  return (
    <>
      <PageHead kicker="Mock exam" title="模擬考" desc={`${exam.code}：依官方領域比重從本站題庫抽題，限時作答，交卷後看答案與各領域表現。`} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="card" aria-labelledby="mock-title">
          <CardHead title={<span id="mock-title">{plan.full || !plan.total ? '完整模擬考' : '縮短版模擬考'}</span>} right={<span className="pill">題目為本站自編</span>} />
          {plan.total ? (
            <p className="mb-3 text-lg font-bold" data-testid="mock-size">
              {plan.total} 題／{plan.minutes} 分鐘
            </p>
          ) : (
            <p className="notice mb-3" data-testid="mock-unavailable">
              模擬考準備中：部分領域的題目還不夠，無法依官方比重組卷。可以先到<Link to="/practice">題庫練習</Link>。
            </p>
          )}
          {plan.total > 0 && !plan.full && (
            <p className="notice mb-3">
              題庫還不足 {exam.rules.totalQuestions} 題，所以維持官方比重縮短題數，時間也按比例減少。不會重複出題。
            </p>
          )}
          <table className="mb-4 w-full text-left text-sm" data-testid="mock-domains">
            <caption className="sr-only">各領域出題數</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2">領域</th>
                <th scope="col" className="py-2 pl-3 text-right whitespace-nowrap">比重</th>
                <th scope="col" className="py-2 pl-3 text-right whitespace-nowrap">本次題數</th>
                <th scope="col" className="py-2 pl-3 text-right whitespace-nowrap">題庫</th>
              </tr>
            </thead>
            <tbody>
              {plan.domains.map(({ domain, count, quota, available }) => (
                <tr key={domain.code} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2 font-normal">
                    {domain.code} {domain.name}
                  </th>
                  <td className="py-2 pl-3 text-right whitespace-nowrap">{domain.weight}%</td>
                  <td className="py-2 pl-3 text-right whitespace-nowrap">{count}</td>
                  <td className={`py-2 pl-3 text-right whitespace-nowrap ${available < quota ? 'text-bad' : ''}`}>
                    {available}
                    {available < quota && `（還差 ${quota - available}）`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {msg && <p className="notice mb-3" role="alert">{msg}</p>}
          <button type="button" className="btn" onClick={start} disabled={busy || !plan.total} data-testid="start-mock">
            <Timer size={16} /> 開始模擬考
          </button>
          <p className="mt-2 text-xs text-muted" data-testid="mock-timing-note">
            計時依實際經過時間：開始後切換分頁、離開或重新整理頁面，時間都會繼續計算，時間到自動交卷。
          </p>
        </section>
        <aside className="card text-sm" aria-labelledby="rule-title">
          <CardHead title={<span id="rule-title">和正式考試的差別</span>} />
          <ul className="ml-5 grid list-disc gap-2">
            <li>{unscoredNote(exam)}</li>
            <li>{scaledScoreNote(exam)}</li>
            <li>{MULTI_SCORING_NOTE}</li>
            <li>{UNOFFICIAL_NOTE}</li>
          </ul>
          <Link className="link mt-3" to="/exam-info">查看考試資訊</Link>
        </aside>
      </div>
    </>
  );
}
