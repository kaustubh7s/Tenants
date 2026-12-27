import { useMemo, useState } from 'react';
import { Download, Plus, Zap, FileSpreadsheet } from 'lucide-react';
import type { MonthlyInvoice, PaymentRecord, RentFlowState } from '../types/domain';
import { formatDate, formatINR, formatMonthLabel } from '../utils/format';
import { exportInvoicesToCsv, exportPaymentsToCsv } from '../services/storage';

interface ReportsViewProps {
  state: RentFlowState;
  activeMonth: string;
  onOpenAddExpense: () => void;
  onOpenReceipt: (invoice: MonthlyInvoice, payment?: PaymentRecord) => void;
}

export function ReportsView({
  state,
  activeMonth,
  onOpenAddExpense,
  onOpenReceipt,
}: ReportsViewProps) {
  const [feedTab, setFeedTab] = useState<'payments' | 'expenses'>('payments');

  const electricityAudit = useMemo(() => {
    const subMeterBilled = state.invoices
      .filter((i) => i.monthKey === activeMonth)
      .reduce((s, i) => s + i.electricityAmount, 0);
    const mainMeterPaid = state.expenses
      .filter((e) => e.category === 'Main Meter' && e.date.startsWith(activeMonth))
      .reduce((s, e) => s + e.amount, 0);
    return {
      subMeterBilled,
      mainMeterPaid,
      variance: subMeterBilled - mainMeterPaid,
    };
  }, [state.invoices, state.expenses, activeMonth]);

  const sortedPayments = useMemo(
    () => [...state.payments].sort((a, b) => b.paidAt.localeCompare(a.paidAt)),
    [state.payments]
  );

  const sortedExpenses = useMemo(
    () => [...state.expenses].sort((a, b) => b.date.localeCompare(a.date)),
    [state.expenses]
  );

  return (
    <div className="space-y-3.5">
      {/* Export & Log Expense Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => exportPaymentsToCsv(state)}
            className="min-h-[40px] inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] px-2.5 text-[11px] font-semibold"
          >
            <Download className="h-3.5 w-3.5 text-emerald-500" />
            <span>Ledger CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportInvoicesToCsv(state)}
            className="min-h-[40px] inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] px-2.5 text-[11px] font-semibold"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-sky-500" />
            <span>Bills CSV</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAddExpense}
          className="min-h-[40px] inline-flex items-center gap-1 rounded-xl bg-emerald-500 text-zinc-950 px-3 text-xs font-bold"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Expense</span>
        </button>
      </div>

      {/* Electricity Audit */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <Zap className="h-3.5 w-3.5 text-amber-500" />
          <span>Electricity Audit ({formatMonthLabel(activeMonth)})</span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
          <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 p-2.5">
            <div className="text-[10px] text-zinc-500">Sub-Meters</div>
            <div className="font-bold text-emerald-500 mt-0.5">
              {formatINR(electricityAudit.subMeterBilled)}
            </div>
          </div>
          <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 p-2.5">
            <div className="text-[10px] text-zinc-500">Main Meter</div>
            <div className="font-bold text-rose-500 mt-0.5">
              {formatINR(electricityAudit.mainMeterPaid)}
            </div>
          </div>
          <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 p-2.5">
            <div className="text-[10px] text-zinc-500">Variance</div>
            <div
              className={`font-bold mt-0.5 ${
                electricityAudit.variance >= 0 ? 'text-emerald-500' : 'text-amber-500'
              }`}
            >
              {formatINR(electricityAudit.variance)}
            </div>
          </div>
        </div>
      </div>

      {/* Payments vs Expenses Switcher */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] p-1">
        <button
          type="button"
          onClick={() => setFeedTab('payments')}
          className={`min-h-[38px] rounded-lg text-xs font-semibold ${
            feedTab === 'payments' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-500'
          }`}
        >
          Payments ({sortedPayments.length})
        </button>
        <button
          type="button"
          onClick={() => setFeedTab('expenses')}
          className={`min-h-[38px] rounded-lg text-xs font-semibold ${
            feedTab === 'expenses' ? 'bg-rose-500 text-white' : 'text-zinc-500'
          }`}
        >
          Expenses ({sortedExpenses.length})
        </button>
      </div>

      {/* Compact Mobile Feed */}
      {feedTab === 'payments' ? (
        <div className="space-y-2">
          {sortedPayments.map((p) => {
            const inv = state.invoices.find((i) => i.id === p.invoiceId);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => inv && onOpenReceipt(inv, p)}
                className="w-full text-left rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-3 flex items-center justify-between gap-2 active:scale-[0.99]"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {p.roomName} • {p.tenantName}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    {formatDate(p.paidAt)} • {p.mode} • {p.receiptNumber}
                  </div>
                </div>
                <div className="text-sm font-bold text-emerald-500 tabular-nums shrink-0">
                  +{formatINR(p.amount)}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {sortedExpenses.map((exp) => {
            const prop = state.properties.find((p) => p.id === exp.propertyId);
            const room = exp.roomId ? state.rooms.find((r) => r.id === exp.roomId) : undefined;
            return (
              <div
                key={exp.id}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold">
                      {exp.category}
                    </span>
                    <span className="text-xs font-semibold truncate">{exp.description}</span>
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    {formatDate(exp.date)} • {prop?.name} {room ? `• ${room.roomName}` : ''}
                  </div>
                </div>
                <div className="text-sm font-bold text-rose-500 tabular-nums shrink-0">
                  −{formatINR(exp.amount)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
