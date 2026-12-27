import { formatINR } from '../../utils/format';

interface MonthlyIncomeBarProps {
  totalIncome: number;
  collected: number;
  pending: number;
}

export function MonthlyIncomeBar({ totalIncome, collected, pending }: MonthlyIncomeBarProps) {
  return (
    <div className="grid grid-cols-3 gap-2 rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-2.5">
      <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 px-2.5 py-2">
        <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          Total Income
        </div>
        <div className="mt-0.5 text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100 truncate">
          {formatINR(totalIncome)}
        </div>
      </div>

      <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/15 px-2.5 py-2">
        <div className="text-[10px] font-medium uppercase tracking-wider text-emerald-500/90">
          Collected
        </div>
        <div className="mt-0.5 text-sm font-bold tabular-nums text-emerald-500 truncate">
          {formatINR(collected)}
        </div>
      </div>

      <div className="rounded-xl bg-rose-500/8 border border-rose-500/15 px-2.5 py-2">
        <div className="text-[10px] font-medium uppercase tracking-wider text-amber-500">
          Pending
        </div>
        <div className="mt-0.5 text-sm font-bold tabular-nums text-rose-500 truncate">
          {formatINR(pending)}
        </div>
      </div>
    </div>
  );
}
