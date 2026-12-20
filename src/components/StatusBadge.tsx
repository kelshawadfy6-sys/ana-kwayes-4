import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { MemberStatus, Translations } from '../types';

interface StatusBadgeProps {
  status: MemberStatus;
  t: Translations;
  size?: 'sm' | 'md' | 'lg';
}

export function StatusBadge({ status, t, size = 'md' }: StatusBadgeProps) {
  const styles: Record<MemberStatus, string> = {
    ok: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    waiting: 'bg-amber-50 text-amber-800 border-amber-200',
    help: 'bg-red-50 text-red-800 border-red-300',
  };

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-1 text-xs gap-1.5'
      : size === 'lg'
        ? 'px-4 py-2 text-base gap-2 font-bold'
        : 'px-3 py-1.5 text-sm gap-1.5 font-semibold';

  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 20 : 16;

  return (
    <span
      className={`inline-flex items-center rounded-lg border whitespace-nowrap shrink-0 ${styles[status]} ${sizeClasses}`}
    >
      {status === 'ok' && <CheckCircle2 size={iconSize} className="text-emerald-700 shrink-0" />}
      {status === 'waiting' && <Clock size={iconSize} className="text-amber-700 shrink-0" />}
      {status === 'help' && <AlertTriangle size={iconSize} className="text-red-700 shrink-0" />}
      <span>{t.status[status]}</span>
    </span>
  );
}
