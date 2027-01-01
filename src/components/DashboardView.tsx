import { useMemo } from 'react';
import { MessageCircle, IndianRupee, CheckCircle2, ArrowRight, CalendarPlus } from 'lucide-react';
import type { MonthlyInvoice, RentFlowState } from '../types/domain';
import {
  buildWhatsAppInvoiceLink,
  formatINR,
  formatMonthLabel,
  formatShortDueDate,
  getOutstandingAmount,
} from '../utils/format';
import { MonthlyIncomeBar } from './ui/MonthlyIncomeBar';
import { StatusBadge } from './ui/StatusBadge';

interface DashboardViewProps {
  state: RentFlowState;
  activeMonth: string;
  onRecordPayment: (invoice: MonthlyInvoice) => void;
  onSelectRoom: (roomId: string) => void;
  onOpenGrid: () => void;
  onStartMonth: (monthKey: string) => void;
}

export function DashboardView({
  state,
  activeMonth,
  onRecordPayment,
  onSelectRoom,
  onOpenGrid,
  onStartMonth,
}: DashboardViewProps) {
  const summary = useMemo(() => {
    const invs = state.invoices.filter((i) => i.monthKey === activeMonth);
    const totalIncome = invs.reduce((s, i) => s + i.totalDue, 0);
    const collected = invs.reduce((s, i) => s + i.totalPaid, 0);
    const pending = invs.reduce((s, i) => s + getOutstandingAmount(i), 0);
    const pct = totalIncome > 0 ? Math.min(100, Math.round((collected / totalIncome) * 100)) : 0;
    const totalRooms = state.rooms.length;
    const occupiedRooms = state.rooms.filter((r) => r.status === 'Occupied').length;
    const totalTenants = state.tenants.filter((t) => t.isActive).length;
    const billedRoomIds = new Set(invs.map((i) => i.roomId));
    const missingBillsCount = state.rooms.filter(
      (r) => r.status === 'Occupied' && !billedRoomIds.has(r.id)
    ).length;

    return {
      totalIncome,
      collected,
      pending,
      pct,
      totalRooms,
      occupiedRooms,
      totalTenants,
      missingBillsCount,
    };
  }, [state.invoices, state.rooms, state.tenants, activeMonth]);

  const pendingList = useMemo(() => {
    return state.invoices
      .filter((i) => i.monthKey === activeMonth && i.status !== 'Paid')
      .map((inv) => {
        const tenant = state.tenants.find((t) => t.id === inv.tenantId);
        return {
          invoice: inv,
          tenant,
          dueDay: tenant?.rentDueDay ?? 5,
          property: state.properties.find(
            (p) => p.id === state.rooms.find((r) => r.id === inv.roomId)?.propertyId
          ),
          outstanding: getOutstandingAmount(inv),
        };
      })
      .sort((a, b) => a.dueDay - b.dueDay);
  }, [state.invoices, state.tenants, state.properties, state.rooms, activeMonth]);

  return (
    <div className="space-y-3.5">
      {/* Simple 4-Metric Monthly Bar (Income, Collected, Pending, Tenants) */}
      <MonthlyIncomeBar
        totalIncome={summary.totalIncome}
        collected={summary.collected}
        pending={summary.pending}
        totalTenants={summary.totalTenants}
      />

      {/* Simple Collection Progress Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-zinc-500">
              {formatMonthLabel(activeMonth)} Rent (1st–30th)
            </div>
            <div className="mt-0.5 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-500">
              {formatINR(summary.collected)}{' '}
              <span className="text-xs font-normal text-zinc-500">
                of {formatINR(summary.totalIncome)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenGrid}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 dark:bg-zinc-800 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-zinc-200"
          >
            <span>
              {summary.occupiedRooms}/{summary.totalRooms} Rooms
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-emerald-500" />
          </button>
        </div>

        <div className="h-2.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${summary.pct}%` }}
          />
        </div>
      </div>

      {/* 1-Tap Start New Month Rollover */}
      {summary.missingBillsCount > 0 && (
        <button
          type="button"
          onClick={() => onStartMonth(activeMonth)}
          className="w-full min-h-[50px] flex items-center justify-between gap-2 rounded-2xl border border-emerald-300 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-left active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarPlus className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 truncate">
                Start {formatMonthLabel(activeMonth)} Bills ({summary.missingBillsCount} rooms)
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400/80 truncate">
                Auto-carries forward any unpaid balance
              </div>
            </div>
          </div>
          <span className="rounded-xl bg-emerald-500 text-white px-3 py-1.5 text-xs font-bold shrink-0">
            Create
          </span>
        </button>
      )}

      {/* Who Owes Rent Right Now */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-bold">
            Pending Payments ({pendingList.length})
          </h2>
          <button
            type="button"
            onClick={onOpenGrid}
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-500"
          >
            See All Rooms
          </button>
        </div>

        {summary.totalRooms === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-300 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/5 p-5 text-center space-y-3">
            <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Ready to go live!
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Name your 3 properties in Settings, then open Grid to add your rooms and tenants.
            </p>
            <button
              type="button"
              onClick={onOpenGrid}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 text-white px-4 text-xs font-bold"
            >
              <span>Open My 3 Properties</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : pendingList.length === 0 ? (
          <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 p-4 text-sm text-emerald-600 dark:text-emerald-500 font-medium">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>Everyone has paid for {formatMonthLabel(activeMonth)}!</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {pendingList.map(({ invoice, tenant, dueDay, property, outstanding }) => (
              <div
                key={invoice.id}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-3.5 flex items-center justify-between gap-2 shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => onSelectRoom(invoice.roomId)}
                  className="min-w-0 text-left flex-1"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold truncate">{invoice.tenantName}</span>
                    <StatusBadge status={invoice.status} size="xs" />
                  </div>
                  <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                    {property?.name} • {invoice.roomName} • Payout {formatShortDueDate(activeMonth, dueDay)}
                  </div>
                  <div
                    className={`mt-0.5 text-xs font-bold tabular-nums ${
                      invoice.status === 'Upcoming'
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-rose-600 dark:text-rose-500'
                    }`}
                  >
                    {invoice.status === 'Upcoming' ? 'Scheduled: ' : 'Due: '}
                    {formatINR(outstanding)}
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {tenant?.phone && (
                    <a
                      href={buildWhatsAppInvoiceLink(tenant.phone, invoice, state.settings)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-500"
                      aria-label={`WhatsApp ${invoice.tenantName}`}
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onRecordPayment(invoice)}
                    className="min-h-[44px] inline-flex items-center gap-1 rounded-xl bg-emerald-500 text-white px-3.5 text-xs font-bold"
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    <span>Collect</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
