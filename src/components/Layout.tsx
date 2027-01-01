import { useState, type ReactNode } from 'react';
import {
  Home,
  LayoutGrid,
  Zap,
  ReceiptText,
  Plus,
  Search,
  Settings,
  Gauge,
  IndianRupee,
  Receipt,
  UserPlus,
  X,
  ChevronDown,
} from 'lucide-react';
import type { NavTab } from '../types/domain';
import { formatMonthLabel, getMonthOptions } from '../utils/format';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  activeMonth: string;
  onMonthChange: (monthKey: string) => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onQuickAction: (action: 'meter' | 'payment' | 'expense' | 'tenant') => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'rooms', label: 'Grid', icon: LayoutGrid },
  { id: 'billing', label: 'Meters', icon: Zap },
  { id: 'reports', label: 'Ledger', icon: ReceiptText },
];

export function Layout({
  activeTab,
  onTabChange,
  activeMonth,
  onMonthChange,
  onOpenSearch,
  onOpenSettings,
  onQuickAction,
  children,
}: LayoutProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const monthOptions = getMonthOptions();

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 via-slate-50 to-sky-50/70 dark:bg-[#050507] dark:bg-none text-zinc-900 dark:text-zinc-100 flex justify-center relative overflow-x-hidden">
      {/* Subtle Ambient Backdrop Lighting on Wide Screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden sm:block no-print"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.16), transparent 55%)',
        }}
      />

      {/* Phone & Foldable-First App Frame (Fold 7 Closed ~400px, Fold 7 Open ~780px) */}
      <div className="relative w-full max-w-[430px] sm:max-w-[780px] min-h-screen bg-slate-50 dark:bg-[#09090B] sm:border-x sm:border-zinc-200 dark:sm:border-zinc-800/80 sm:shadow-2xl flex flex-col">
        {/* Sticky Compact Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 h-14 px-3.5 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-[#09090B]/90 backdrop-blur-xl no-print">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/icon-192.png"
              alt="K"
              className="h-8 w-8 shrink-0 rounded-xl shadow-xs"
            />

            {/* Active Month Selector Pill */}
            <div className="relative">
              <select
                value={activeMonth}
                onChange={(e) => onMonthChange(e.target.value)}
                aria-label="Select active month"
                className="appearance-none rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-[#121216] pl-3 pr-7 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500/50 cursor-pointer"
              >
                {monthOptions.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
            </div>
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onOpenSearch}
              className="min-h-[48px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              aria-label="Search Room or Tenant"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[48px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              aria-label="Settings & Backup"
            >
              <Settings className="h-[18px] w-[18px]" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 px-3.5 pt-3.5 pb-28 space-y-4">
          {children}
        </main>

        {/* Floating Dock Bottom Nav (4 tabs + Center FAB) */}
        <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-[406px] sm:max-w-[540px] z-40 rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white/90 dark:bg-[#121216]/92 backdrop-blur-xl shadow-2xl shadow-black/40 no-print">
          <div className="grid grid-cols-5 items-center h-16 px-1">
            {NAV_ITEMS.slice(0, 2).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl text-[11px] font-medium transition-colors ${
                    active ? 'text-emerald-500' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* Center FAB (+) */}
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="-mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-500/30 active:scale-95 transition-transform border-4 border-zinc-50 dark:border-[#09090B]"
                aria-label="Quick Actions"
              >
                <Plus className="h-6 w-6 stroke-[2.5]" />
              </button>
            </div>

            {NAV_ITEMS.slice(2, 4).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl text-[11px] font-medium transition-colors ${
                    active ? 'text-emerald-500' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Thumb-Zone Bottom Sheet for Quick Actions */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm no-print"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full max-w-[430px] sm:max-w-[540px] rounded-t-3xl border-t border-x border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1A1A21] p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold">Quick Actions</h3>
                <p className="text-xs text-zinc-500">One-tap thumb shortcuts</p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  onQuickAction('meter');
                }}
                className="flex flex-col items-start gap-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] p-4 text-left active:scale-[0.98] transition-transform min-h-[104px]"
              >
                <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-500">
                  <Gauge className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Enter Meter Reading</div>
                  <div className="text-[11px] text-zinc-500">60-sec floor entry</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  onQuickAction('payment');
                }}
                className="flex flex-col items-start gap-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] p-4 text-left active:scale-[0.98] transition-transform min-h-[104px]"
              >
                <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-500">
                  <IndianRupee className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Record Payment</div>
                  <div className="text-[11px] text-zinc-500">UPI, Cash or Bank</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  onQuickAction('expense');
                }}
                className="flex flex-col items-start gap-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] p-4 text-left active:scale-[0.98] transition-transform min-h-[104px]"
              >
                <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-500">
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Log Expense</div>
                  <div className="text-[11px] text-zinc-500">Repairs, Main Meter</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  onQuickAction('tenant');
                }}
                className="flex flex-col items-start gap-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] p-4 text-left active:scale-[0.98] transition-transform min-h-[104px]"
              >
                <div className="p-2.5 rounded-xl bg-sky-500/15 text-sky-500">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Add Tenant</div>
                  <div className="text-[11px] text-zinc-500">Assign vacant unit</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
