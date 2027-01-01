import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Grid3X3,
  LayoutGrid,
  Building2,
  ArrowLeft,
  ChevronRight,
  CalendarDays,
} from 'lucide-react';
import type { InvoiceStatus, RentFlowState, Room, RoomStatus } from '../types/domain';
import { formatINR, formatShortDueDate, getOutstandingAmount, shortTenantName } from '../utils/format';
import { MonthlyIncomeBar } from './ui/MonthlyIncomeBar';
import { DateWiseCalendar } from './ui/DateWiseCalendar';

type GridMode = '3x4' | '4x4' | 'calendar';

interface RoomsViewProps {
  state: RentFlowState;
  activeMonth: string;
  selectedPropertyId: string;
  onSelectProperty: (propertyId: string) => void;
  onSelectRoom: (roomId: string) => void;
  onAssignTenant: (room: Room) => void;
  onOpenAddRoom: () => void;
}

const DOT_COLOR: Record<InvoiceStatus | RoomStatus, string> = {
  Paid: 'bg-emerald-500',
  Partial: 'bg-amber-500',
  Overdue: 'bg-rose-500',
  Upcoming: 'bg-sky-500',
  Vacant: 'bg-slate-500',
  Occupied: 'bg-emerald-500',
};

const BORDER_TINT: Record<InvoiceStatus | RoomStatus, string> = {
  Paid: 'border-emerald-200 bg-emerald-50/70 dark:border-zinc-800/90 dark:bg-[#121216] hover:border-emerald-400',
  Partial: 'border-amber-300 bg-amber-50/85 dark:border-amber-500/40 dark:bg-amber-500/[0.04]',
  Overdue: 'border-rose-300 bg-rose-50/85 dark:border-rose-500/40 dark:bg-rose-500/[0.05]',
  Upcoming: 'border-sky-200 bg-sky-50/75 dark:border-sky-500/35 dark:bg-sky-500/[0.04]',
  Vacant: 'border-dashed border-slate-300 bg-white dark:border-zinc-800 dark:bg-[#121216] opacity-90',
  Occupied: 'border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-[#121216]',
};

export function RoomsView({
  state,
  activeMonth,
  selectedPropertyId,
  onSelectProperty,
  onSelectRoom,
  onAssignTenant,
  onOpenAddRoom,
}: RoomsViewProps) {
  const [query, setQuery] = useState('');
  const [gridMode, setGridMode] = useState<GridMode>('3x4');
  const [overviewCalendar, setOverviewCalendar] = useState(false);

  const activeProperty = useMemo(
    () => state.properties.find((p) => p.id === selectedPropertyId) ?? null,
    [state.properties, selectedPropertyId]
  );

  // Per-property stats for the 3-Property Overview Cards
  const propertySummaries = useMemo(() => {
    return state.properties.map((prop) => {
      const propRooms = state.rooms.filter((r) => r.propertyId === prop.id);
      const roomIds = new Set(propRooms.map((r) => r.id));
      const invs = state.invoices.filter(
        (i) => i.monthKey === activeMonth && roomIds.has(i.roomId)
      );
      const totalIncome = invs.reduce((s, i) => s + i.totalDue, 0);
      const collected = invs.reduce((s, i) => s + i.totalPaid, 0);
      const pending = invs.reduce((s, i) => s + getOutstandingAmount(i), 0);
      const occupied = propRooms.filter((r) => r.status === 'Occupied').length;
      return {
        property: prop,
        totalRooms: propRooms.length,
        occupied,
        totalIncome,
        collected,
        pending,
      };
    });
  }, [state.properties, state.rooms, state.invoices, activeMonth]);

  // Overall totals across all 3 properties
  const overallTotals = useMemo(() => {
    const invs = state.invoices.filter((i) => i.monthKey === activeMonth);
    return {
      totalIncome: invs.reduce((s, i) => s + i.totalDue, 0),
      collected: invs.reduce((s, i) => s + i.totalPaid, 0),
      pending: invs.reduce((s, i) => s + getOutstandingAmount(i), 0),
    };
  }, [state.invoices, activeMonth]);

  const activePropertySummary = useMemo(
    () => propertySummaries.find((s) => s.property.id === selectedPropertyId) ?? null,
    [propertySummaries, selectedPropertyId]
  );

  const enrichedRooms = useMemo(() => {
    if (!activeProperty) return [];
    const q = query.trim().toLowerCase();
    return state.rooms
      .filter((room) => room.propertyId === activeProperty.id)
      .map((room) => {
        const tenant = state.tenants.find((t) => t.roomId === room.id && t.isActive);
        const invoice = state.invoices.find(
          (i) => i.roomId === room.id && i.monthKey === activeMonth
        );
        const displayStatus: InvoiceStatus | RoomStatus =
          room.status === 'Vacant' ? 'Vacant' : invoice?.status ?? 'Paid';
        return { room, tenant, invoice, displayStatus };
      })
      .filter(({ room, tenant }) => {
        if (!q) return true;
        return (
          room.roomName.toLowerCase().includes(q) ||
          (tenant?.fullName.toLowerCase().includes(q) ?? false) ||
          (tenant?.phone.includes(q) ?? false)
        );
      });
  }, [activeProperty, state.rooms, state.tenants, state.invoices, activeMonth, query]);

  // VIEW 1: 3-PROPERTY CARDS (Tap a building to open its rooms grid)
  if (!activeProperty) {
    return (
      <div className="space-y-3.5">
        <MonthlyIncomeBar
          totalIncome={overallTotals.totalIncome}
          collected={overallTotals.collected}
          pending={overallTotals.pending}
        />

        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-bold">
            {overviewCalendar ? 'Date-Wise Income' : `My Properties (${propertySummaries.length})`}
          </h2>
          <button
            type="button"
            onClick={() => setOverviewCalendar((v) => !v)}
            className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold border transition-colors ${
              overviewCalendar
                ? 'bg-emerald-500 border-emerald-500 text-white'
                : 'bg-white dark:bg-[#121216] border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>{overviewCalendar ? 'Buildings' : 'Calendar'}</span>
          </button>
        </div>

        {overviewCalendar ? (
          <DateWiseCalendar
            activeMonth={activeMonth}
            rooms={state.rooms}
            tenants={state.tenants}
            invoices={state.invoices}
            properties={state.properties}
            showPropertyName
            onSelectRoom={onSelectRoom}
          />
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {propertySummaries.map(
            ({ property, totalRooms, occupied, totalIncome, collected, pending }) => (
              <button
                key={property.id}
                type="button"
                onClick={() => {
                  setQuery('');
                  onSelectProperty(property.id);
                }}
                className="w-full text-left rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-4 shadow-xs hover:border-emerald-400 active:scale-[0.99] transition-all space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-base font-bold tracking-tight truncate">
                        {property.name}
                      </div>
                      <div className="text-xs text-zinc-500 tabular-nums">
                        {occupied} / {totalRooms} Rooms Occupied
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-zinc-400 shrink-0" />
                </div>

                {/* Building's Total Income, Collected, Pending */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 tabular-nums">
                  <div className="rounded-xl bg-slate-50 dark:bg-zinc-900/60 px-2.5 py-2">
                    <div className="text-[10px] font-medium uppercase text-zinc-500">Income</div>
                    <div className="mt-0.5 text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {formatINR(totalIncome)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-2">
                    <div className="text-[10px] font-medium uppercase text-emerald-600 dark:text-emerald-400">
                      Collected
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 truncate">
                      {formatINR(collected)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-500/10 px-2.5 py-2">
                    <div className="text-[10px] font-medium uppercase text-rose-600 dark:text-rose-400">
                      Pending
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-rose-600 dark:text-rose-400 truncate">
                      {formatINR(pending)}
                    </div>
                  </div>
                </div>
              </button>
            )
          )}
        </div>
        )}
      </div>
    );
  }

  // VIEW 2: SELECTED BUILDING'S ROOMS GRID (3x4 / 4x4)
  return (
    <div className="space-y-3">
      {/* Back to Properties + Building Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectProperty('ALL')}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] px-3 text-xs font-semibold"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All Properties</span>
        </button>

        <div className="text-right min-w-0">
          <div className="text-sm font-bold truncate">{activeProperty.name}</div>
          <div className="text-[11px] text-zinc-500 tabular-nums">
            {activePropertySummary?.occupied ?? 0}/{activePropertySummary?.totalRooms ?? 0} Occupied
          </div>
        </div>
      </div>

      {/* Building's Monthly Income Bar */}
      {activePropertySummary && (
        <MonthlyIncomeBar
          totalIncome={activePropertySummary.totalIncome}
          collected={activePropertySummary.collected}
          pending={activePropertySummary.pending}
        />
      )}

      {/* Search + 3x4 / 4x4 Switcher + Add Room */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tenant or room..."
            className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] pl-9 pr-3 text-xs sm:text-sm placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
          />
        </div>

        <div className="flex items-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] p-1 shrink-0">
          <button
            type="button"
            onClick={() => setGridMode('3x4')}
            className={`min-h-[34px] px-2 rounded-lg flex items-center gap-1 text-[11px] font-semibold transition-colors ${
              gridMode === '3x4'
                ? 'bg-emerald-500 text-white'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span>3×4</span>
          </button>
          <button
            type="button"
            onClick={() => setGridMode('4x4')}
            className={`min-h-[34px] px-2 rounded-lg flex items-center gap-1 text-[11px] font-semibold transition-colors ${
              gridMode === '4x4'
                ? 'bg-emerald-500 text-white'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>4×4</span>
          </button>
          <button
            type="button"
            onClick={() => setGridMode('calendar')}
            className={`min-h-[34px] px-2 rounded-lg flex items-center gap-1 text-[11px] font-semibold transition-colors ${
              gridMode === 'calendar'
                ? 'bg-emerald-500 text-white'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
            title="Date-wise Calendar"
          >
            <CalendarDays className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAddRoom}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white shrink-0"
          aria-label="Add Room"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {/* Calendar Date-Wise View OR Rooms Grid */}
      {gridMode === 'calendar' ? (
        <DateWiseCalendar
          activeMonth={activeMonth}
          rooms={state.rooms.filter((r) => r.propertyId === activeProperty.id)}
          tenants={state.tenants}
          invoices={state.invoices}
          properties={state.properties}
          onSelectRoom={onSelectRoom}
        />
      ) : enrichedRooms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#121216] p-8 text-center space-y-3">
          <p className="text-xs text-zinc-500">
            No rooms in {activeProperty.name} yet.
          </p>
          <button
            type="button"
            onClick={onOpenAddRoom}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 text-white px-4 text-xs font-bold"
          >
            <Plus className="h-4 w-4" />
            <span>Add First Room</span>
          </button>
        </div>
      ) : (
        <div
          className={`grid gap-2 ${
            gridMode === '4x4' ? 'grid-cols-4 sm:grid-cols-6' : 'grid-cols-3 sm:grid-cols-4'
          }`}
        >
          {enrichedRooms.map(({ room, tenant, invoice, displayStatus }) => {
            const isVacant = room.status === 'Vacant';
            const compactRoom = room.roomName.replace(/^Room\s+/i, '');
            const outstanding = invoice ? getOutstandingAmount(invoice) : room.baseRent;

            const bottomText = isVacant
              ? '+ Assign'
              : displayStatus === 'Paid'
              ? formatINR(invoice?.totalDue ?? room.baseRent)
              : displayStatus === 'Upcoming'
              ? `Due ${formatShortDueDate(activeMonth, tenant?.rentDueDay ?? 5)}`
              : `Due ${formatINR(outstanding)}`;

            const primaryLabel = isVacant
              ? 'Vacant'
              : gridMode === '4x4'
              ? shortTenantName(tenant?.fullName ?? 'Tenant')
              : tenant?.fullName ?? 'Tenant';

            return (
              <button
                key={room.id}
                type="button"
                onClick={() => (isVacant ? onAssignTenant(room) : onSelectRoom(room.id))}
                className={`text-left rounded-2xl border shadow-xs transition-all active:scale-[0.97] flex flex-col justify-between ${
                  BORDER_TINT[displayStatus]
                } ${gridMode === '4x4' ? 'p-2 min-h-[84px]' : 'p-2.5 min-h-[96px]'}`}
              >
                <div className="flex items-center gap-1.5 w-full min-w-0">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${DOT_COLOR[displayStatus]}`}
                  />
                  <span
                    className={`font-bold tracking-tight truncate text-zinc-900 dark:text-zinc-100 ${
                      gridMode === '4x4' ? 'text-[11px]' : 'text-xs'
                    }`}
                  >
                    {primaryLabel}
                  </span>
                </div>

                <div
                  className={`w-full truncate font-medium ${
                    isVacant ? 'text-slate-500' : 'text-zinc-500 dark:text-zinc-400'
                  } ${gridMode === '4x4' ? 'text-[10px]' : 'text-[11px]'}`}
                >
                  {gridMode === '4x4' ? compactRoom : room.roomName}
                </div>

                <div
                  className={`font-bold tabular-nums truncate w-full ${
                    isVacant
                      ? 'text-emerald-600 dark:text-emerald-400 text-[11px]'
                      : displayStatus === 'Overdue'
                      ? 'text-rose-600 dark:text-rose-500'
                      : displayStatus === 'Upcoming'
                      ? 'text-sky-600 dark:text-sky-400'
                      : displayStatus === 'Partial'
                      ? 'text-amber-600 dark:text-amber-500'
                      : 'text-emerald-600 dark:text-emerald-500'
                  } ${gridMode === '4x4' ? 'text-[10px]' : 'text-xs'}`}
                >
                  {bottomText}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
