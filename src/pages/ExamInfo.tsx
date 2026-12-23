import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { useApp } from '../app/AppContext';
import { CardHead, OfficialDisclaimer, PageHead } from '../components/ui';
import { MULTI_SCORING_NOTE, scaledScoreNote, unscoredNote } from '../config/examRules';
import { curriculum, getExam, hasLesson, questionsFor } from '../content';

/** 考試資訊：內容全部來自 curriculum.json */
export function ExamInfoPage() {
  const { exam: id } = useApp();
  const exam = getExam(id);
  const { rules } = exam;
  const facts: [string, string][] = [
    ['題數', `${rules.totalQuestions} 題（計分 ${rules.scoredQuestions} 題、不計分 ${rules.unscoredQuestions} 題）`],
    ['時間', `${rules.durationMinutes} 分鐘`],
    ['題型', '單選（4 選 1）與複選（5 個以上選項，選 2 個以上）'],
    ['及格分數', `${rules.passingScaledScore}（量尺分數 ${rules.scaledScoreMin}～${rules.scaledScoreMax.toLocaleString('en-US')}）`],
    ['報名費', `${rules.feeUsd} 美元（未含稅，實際金額以報名頁為準）`],
    ['考試指南', `${exam.guideVersion}（${exam.guidePublishedAt} 發布）`],
  ];
  const links: [string, string][] = [
    ['官方考試指南', exam.sourceUrl],
    ['考試指南修訂紀錄', exam.revisionsUrl],
    ['官方考試頁（報名與費用）', exam.examPageUrl],
  ];
  return (
    <>
      <PageHead kicker="Exam info" title="考試資訊" desc={`${exam.code}｜${exam.name}・${exam.nameZh}。最後核對 ${curriculum.lastVerifiedAt}。`} />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card" aria-labelledby="info-facts">
          <CardHead title={<span id="info-facts">考試規格</span>} />
          <dl className="text-sm" data-testid="exam-facts">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 border-b border-line py-2 last:border-0">
                <dt className="font-bold">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-3 ml-5 list-disc text-xs text-muted">
            <li>{unscoredNote(exam)}</li>
            <li>{scaledScoreNote(exam)}</li>
            <li>{MULTI_SCORING_NOTE}</li>
          </ul>
        </section>

        <section className="card" aria-labelledby="info-links">
          <CardHead title={<span id="info-links">官方連結</span>} />
          <ul className="grid gap-1 text-sm">
            {links.map(([label, url]) => (
              <li key={url}>
                <a className="inline-flex min-h-[40px] items-center gap-1 font-semibold" href={url} target="_blank" rel="noopener noreferrer">
                  {label} <ExternalLink size={14} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            本站<strong>不收錄考古題或官方練習題</strong>。AWS 的考試內容受保密協議保護，本站題目全部自編。
          </p>
          <div className="mt-3">
            <OfficialDisclaimer compact />
          </div>
        </section>

        <section className="card lg:col-span-2" aria-labelledby="info-domains">
          <CardHead title={<span id="info-domains">領域與比重</span>} />
          <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="領域與比重表格，可左右捲動">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-3">領域</th>
                  <th scope="col" className="py-2 pr-3">比重</th>
                  <th scope="col" className="py-2">單元（官方 Task）</th>
                </tr>
              </thead>
              <tbody>
                {exam.domains.map((d) => (
                  <tr key={d.code} className="border-b border-line align-top last:border-0">
                    <th scope="row" className="py-2 pr-3 font-bold">
                      {d.code} {d.name}
                      <span className="block text-xs font-normal text-muted" lang="en">{d.nameEn}</span>
                    </th>
                    <td className="py-2 pr-3 whitespace-nowrap">{d.weight}%</td>
                    <td className="py-2">
                      <ul>
                        {d.tasks.map((t) => (
                          <li key={t.code} className="py-0.5">
                            <Link to={`/courses/${t.code}`} className="inline-flex min-h-[24px] items-center">
                              {t.code} {t.name}
                            </Link>
                            <span className="text-xs text-muted">
                              （Task {t.official}・{hasLesson(t.code) ? '有講義' : '講義準備中'}・{questionsFor({ task: t.code }).length} 題）
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted">比重為官方考試指南所列；中文名稱為本站自譯。</p>
        </section>
      </div>
    </>
  );
}
