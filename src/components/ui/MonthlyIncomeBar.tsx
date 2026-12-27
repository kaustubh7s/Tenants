import { Users } from 'lucide-react';
import { formatINR } from '../../utils/format';

interface MonthlyIncomeBarProps {
  totalIncome: number;
  collected: number;
  pending: number;
  totalTenants?: number;
}

export function MonthlyIncomeBar({
  totalIncome,
  collected,
  pending,
  totalTenants,
}: MonthlyIncomeBarProps) {
  return (
    <div className="grid grid-cols-3 gap-2 rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-2.5">
      <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 px-2.5 py-2">
        <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 whitespace-nowrap">
          Total Income
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-1">
          <span className="text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100 truncate">
            {formatINR(totalIncome)}
          </span>
          {totalTenants !== undefined && (
            <span
              className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/12 px-1.5 py-0.5 text-[10px] font-bold text-sky-600 dark:text-sky-400 tabular-nums shrink-0"
              title="Total Tenants"
            >
              <Users className="h-2.5 w-2.5" />
              {totalTenants}
            </span>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/15 px-2.5 py-2">
        <div className="text-[10px] font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-500">
          Collected
        </div>
        <div className="mt-0.5 text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-500 truncate">
          {formatINR(collected)}
        </div>
      </div>

      <div className="rounded-xl bg-rose-500/8 border border-rose-500/15 px-2.5 py-2">
        <div className="text-[10px] font-medium uppercase tracking-wider text-rose-500">
          Pending
        </div>
        <div className="mt-0.5 text-sm font-bold tabular-nums text-rose-600 dark:text-rose-500 truncate">
          {formatINR(pending)}
        </div>
      </div>
    </div>
  );
}
