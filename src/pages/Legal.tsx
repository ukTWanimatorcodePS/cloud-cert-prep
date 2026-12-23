import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { PageHead } from '../components/ui';
import { OPERATOR, REPO_URL } from '../config/project';

const UPDATED = '2026-12-22';

const SECTIONS = [
  ['privacy', '隱私權政策'],
  ['data', '查詢、匯出與刪除資料'],
  ['cookies', 'Cookie 與本機儲存'],
  ['terms', '服務條款'],
  ['licenses', '內容來源與授權'],
  ['contact', '營運者與聯絡方式'],
] as const;

const H2 = 'mb-2 text-lg font-bold';
const UL = 'my-2 list-disc space-y-1 pl-5';

/** 上線合規頁：內容必須和程式實際行為一致；新增會傳送或儲存資料的功能時要同步修改 */
export function LegalPage() {
  const { section } = useParams();
  useEffect(() => {
    if (!section) return;
    const el = document.getElementById(`legal-${section}`);
    el?.scrollIntoView({ block: 'start' });
    el?.focus({ preventScroll: true });
  }, [section]);

  return (
    <>
      <PageHead kicker="Legal" title="隱私權與使用條款" desc={`最後更新：${UPDATED}。本站免費、沒有帳號、沒有廣告，也沒有使用分析工具。`} />
      <nav aria-label="本頁目錄" className="card mb-5">
        <ul className="grid gap-1 sm:grid-cols-2">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <Link className="inline-flex min-h-[40px] items-center font-semibold" to={`/legal/${id}`}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="grid gap-5 text-sm leading-7">
        <section className="card" aria-labelledby="legal-privacy">
          <h2 id="legal-privacy" tabIndex={-1} className={H2}>隱私權政策</h2>
          <p>本站沒有自己的伺服器，營運者收不到你的學習紀錄、設定或 AI 對話。</p>
          <ul className={UL}>
            <li><strong>存在你瀏覽器裡的資料</strong>：作答與錯題、講義進度、學習時間、考試日期、顯示設定。用途是記錄學習進度，會保留到你刪除，或瀏覽器清除網站資料為止。</li>
            <li><strong>網站代管</strong>：網頁由 GitHub Pages 提供。GitHub 會為了安全記錄訪客的 IP 位址，依 <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" target="_blank" rel="noopener noreferrer">GitHub 的說明</a>處理。</li>
            <li><strong>AI 導師（預設關閉）</strong>：只有你自己填入 API 設定並按下送出時，你的提問、目前題目或講義的相關段落與近期對話，才會由瀏覽器直接傳給<strong>你選擇的 AI 服務</strong>，並適用該服務的隱私權政策與收費。請不要在提問中填寫個人資料或公司機密。</li>
            <li><strong>API 金鑰</strong>：預設只存在目前的分頁；勾選記住後才會存在這台裝置。請不要在公用電腦上勾選。</li>
            <li><strong>第三方程式</strong>：沒有廣告、分析、社群外掛，字型與程式也不從外部網站載入。</li>
            <li><strong>兒童</strong>：本站為準備雲端證照的人設計，不以兒童為對象，也不會刻意蒐集兒童資料。未成年人使用 AI 導師前，請先取得家長或監護人同意。</li>
          </ul>
        </section>

        <section className="card" aria-labelledby="legal-data">
          <h2 id="legal-data" tabIndex={-1} className={H2}>查詢、匯出與刪除資料</h2>
          <ul className={UL}>
            <li><strong>查詢</strong>：在<Link to="/stats">成績分析</Link>與<Link to="/review">錯題本</Link>查看。</li>
            <li><strong>匯出或刪除學習紀錄</strong>：到<Link to="/settings">設定</Link>匯出 JSON，或清除這台裝置的紀錄。刪除後無法復原。</li>
            <li><strong>刪除 AI 金鑰</strong>：在設定的 AI 導師區塊清除。</li>
            <li>資料只在你的裝置上，所以營運者無法代為查詢、還原或刪除。</li>
          </ul>
        </section>

        <section className="card" aria-labelledby="legal-cookies">
          <h2 id="legal-cookies" tabIndex={-1} className={H2}>Cookie 與本機儲存</h2>
          <p>本站程式不設定 Cookie，也不追蹤你，因此沒有 Cookie 同意視窗。以下是維持功能所需的瀏覽器儲存：</p>
          <ul className={UL}>
            <li><strong>IndexedDB</strong>（aws-cert-prep）：學習紀錄與設定。</li>
            <li><strong>localStorage</strong>（aws-cert- 開頭）：主題與字級、講義字級、AI 導師視窗與連線設定，以及你選擇記住的金鑰。</li>
            <li><strong>sessionStorage</strong>：未選擇記住的金鑰，關閉分頁後消失。</li>
          </ul>
        </section>

        <section className="card" aria-labelledby="legal-terms">
          <h2 id="legal-terms" tabIndex={-1} className={H2}>服務條款</h2>
          <ul className={UL}>
            <li>本站是個人製作的獨立學習工具，<strong>與 Amazon Web Services（AWS）無關，也未經 AWS 贊助、認可或授權</strong>。</li>
            <li>講義與題目由 AI 協助編寫與查核，可能有錯。每題都標示審核狀態；考試規則與 AWS 服務內容請以官方現行文件為準。</li>
            <li>本站分數只供練習參考，不能預測或保證考試結果。</li>
            <li>AWS 考生須遵守官方的考試規範與保密協議；請勿透過本站的回報管道提供正式考題。</li>
            <li>講義可能提到會收費的 AWS 服務。你在自己的 AWS 帳號操作所產生的費用，由你自行負擔。</li>
            <li>本站免費，沒有訂閱或付費功能，因此沒有退款或取消訂閱流程。AI 服務的費用由你和該服務商處理。</li>
            <li>本站依現況提供，可能更新、中斷或停止。請自行匯出備份；在法律允許的範圍內，營運者不對資料遺失或考試結果負責。</li>
          </ul>
        </section>

        <section className="card" aria-labelledby="legal-licenses">
          <h2 id="legal-licenses" tabIndex={-1} className={H2}>內容來源與授權</h2>
          <ul className={UL}>
            <li>講義與題目為本站自編，未收錄考古題、外流題或 AWS 官方練習題；AWS 官方文件只提供連結。</li>
            <li>文字使用你裝置內建的字型。介面圖示來自 Lucide（ISC 授權）。</li>
            <li>其他開放原始碼套件的授權全文見<a href="./third-party-licenses.txt" target="_blank" rel="noopener noreferrer">第三方授權清單</a>。</li>
            <li>AWS、Amazon 及文中提到的 AWS 服務名稱是 Amazon.com, Inc. 或其關係企業的商標，本站只用來指稱證照與服務。其他產品與商標屬於各自的權利人。</li>
          </ul>
        </section>

        <section className="card" aria-labelledby="legal-contact">
          <h2 id="legal-contact" tabIndex={-1} className={H2}>營運者與聯絡方式</h2>
          <p>
            營運者：{OPERATOR}（個人專案）。
            {REPO_URL ? (
              <>
                內容錯誤、無障礙問題或隱私權詢問，請到{' '}
                <a href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer">GitHub Issues</a> 提出。Issues 是公開的，請不要張貼個人資料或金鑰。
              </>
            ) : (
              '本站尚未公開，聯絡管道會在公開前補上。'
            )}
          </p>
        </section>
      </div>
    </>
  );
}
