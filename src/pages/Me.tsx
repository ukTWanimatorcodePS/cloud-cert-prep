import { BarChart3, BookOpen, CalendarDays, Info, Flame, Settings, Timer } from 'lucide-react';
import { Link } from 'react-router';
import { useApp } from '../app/AppContext';
import { OfficialDisclaimer, PageHead } from '../components/ui';
import { getExam } from '../content';

const LINKS = [
  { to: '/plan', label: '學習計畫', desc: '每日任務、倒數與學習進度', icon: CalendarDays },
  { to: '/sprint', label: '考前衝刺', desc: '個人弱點、錯題重測、混合測驗', icon: Flame },
  { to: '/stats', label: '成績分析', desc: '領域正確率、趨勢、弱點排名', icon: BarChart3 },
  { to: '/mock', label: '模擬考', desc: '依官方比重抽題、計時', icon: Timer },
  { to: '/exam-info', label: '考試資訊', desc: '題數、時間、領域比重與官方連結', icon: Info },
  { to: '/courses', label: '課程講義', desc: '依領域與單元瀏覽', icon: BookOpen },
  { to: '/settings', label: '設定與備份', desc: '學習計畫、深色模式、匯出匯入', icon: Settings },
];

export function MePage() {
  const { settings, exam } = useApp();
  const info = getExam(exam);
  return (
    <>
      <PageHead
        kicker="Me"
        title="我的"
        desc={`目前準備：${info.code} ${info.nameZh}・考試日期 ${settings.examDate[exam] ?? '尚未設定'}`}
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {LINKS.map(({ to, label, desc, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className="card flex min-h-[72px] items-center gap-3 text-ink no-underline">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary" aria-hidden>
                <Icon size={20} />
              </span>
              <span>
                <strong className="block">{label}</strong>
                <span className="text-xs text-muted">{desc}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-5">
        <OfficialDisclaimer />
      </div>
    </>
  );
}
