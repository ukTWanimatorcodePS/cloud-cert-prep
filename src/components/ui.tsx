import { useRef, type ReactNode } from 'react';
import { useModalFocus } from './useModalFocus';
import { usePageTitle } from './usePageTitle';
import { useApp } from '../app/AppContext';
import { getExam } from '../content';

export function PageHead({ kicker, title, desc, actions }: { kicker: string; title: string; desc?: ReactNode; actions?: ReactNode }) {
  usePageTitle(title);
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <div className="kicker">{kicker}</div>
        <h1 className="mt-1 text-[1.65rem] leading-snug font-extrabold tracking-tight md:text-[2rem]">{title}</h1>
        {desc && <p className="mt-1 text-sm text-muted">{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function CardHead({ title, right, as: As = 'h2' }: { title: ReactNode; right?: ReactNode; as?: 'h2' | 'h3' }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <As className="m-0 text-base font-bold">{title}</As>
      {right}
    </div>
  );
}

export function ProgressBar({ value, label, tone = 'primary' }: { value: number; label: string; tone?: 'primary' | 'ok' | 'bad' }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const color = tone === 'ok' ? 'var(--c-ok-bar)' : tone === 'bad' ? 'var(--c-bad-bar)' : 'var(--c-primary)';
  return (
    <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={label}>
      <span style={{ width: `${v}%`, background: color }} />
    </div>
  );
}

/** 整頁只有這個訊息時用 as="h1"，讓每頁都有主標題 */
export function EmptyState({ icon, title, children, action, as: As = 'h3' }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode; as?: 'h1' | 'h3' }) {
  return (
    <div className="px-3 py-10 text-center text-muted">
      {icon && <div className="mb-2 flex justify-center text-primary" aria-hidden>{icon}</div>}
      <As className="mb-1 text-base font-bold text-ink">{title}</As>
      {children && <div className="mx-auto max-w-md text-sm">{children}</div>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div className="card !p-4 md:!p-5">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-2xl font-extrabold tracking-tight md:text-[1.8rem]">{value}</div>
      {note && <div className="text-[0.72rem] text-muted">{note}</div>}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = '確認',
  cancelLabel = '取消',
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useModalFocus(box, open, onCancel, ref);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onCancel}>
      <div
        ref={box}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="card w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="mb-2 text-lg font-bold">
          {title}
        </h2>
        <div className="text-sm text-muted">{children}</div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button ref={ref} type="button" className="btn btn-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : ''}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function OfficialDisclaimer({ compact }: { compact?: boolean }) {
  const { exam } = useApp();
  return (
    <p className={`notice ${compact ? '!text-[0.72rem]' : ''}`}>
      獨立學習工具，<strong>與 AWS 無關，也未經 AWS 認可</strong>。講義與題目為本站自編，考試規則請以
      <a href={getExam(exam).sourceUrl} target="_blank" rel="noopener noreferrer">
        官方考試指南
      </a>
      為準。
    </p>
  );
}
