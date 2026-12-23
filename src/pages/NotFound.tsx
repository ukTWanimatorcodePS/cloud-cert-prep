import { Link } from 'react-router';
import { EmptyState } from '../components/ui';
import { usePageTitle } from '../components/usePageTitle';

export function NotFound() {
  usePageTitle('找不到頁面');
  return (
    <div className="card">
      <EmptyState as="h1" title="找不到這個頁面" action={<Link className="btn" to="/">回到首頁</Link>}>
        連結可能有誤，或該課綱代碼不存在。
      </EmptyState>
    </div>
  );
}
