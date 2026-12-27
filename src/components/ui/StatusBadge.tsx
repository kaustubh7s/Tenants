import type { InvoiceStatus, RoomStatus } from '../../types/domain';

type StatusValue = InvoiceStatus | RoomStatus;

const STATUS_STYLES: Record<StatusValue, string> = {
  Paid: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-500 border-emerald-500/25',
  Partial: 'bg-amber-500/12 text-amber-600 dark:text-amber-500 border-amber-500/25',
  Overdue: 'bg-rose-500/12 text-rose-600 dark:text-rose-500 border-rose-500/25',
  Upcoming: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
  Vacant: 'bg-slate-500/15 text-slate-500 dark:text-slate-400 border-slate-500/25',
  Occupied: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-500 border-emerald-500/25',
};

const DOT_STYLES: Record<StatusValue, string> = {
  Paid: 'bg-emerald-500',
  Partial: 'bg-amber-500',
  Overdue: 'bg-rose-500',
  Upcoming: 'bg-sky-500',
  Vacant: 'bg-slate-500',
  Occupied: 'bg-emerald-500',
};

export function StatusBadge({ status, size = 'sm' }: { status: StatusValue; size?: 'xs' | 'sm' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium tracking-tight ${
        STATUS_STYLES[status]
      } ${size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_STYLES[status]}`} />
      {status}
    </span>
  );
}
