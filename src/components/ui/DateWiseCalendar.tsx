import { useMemo, useState } from 'react';
import type { InvoiceStatus, MonthlyInvoice, Property, Room, Tenant } from '../../types/domain';
import { formatINR, formatMonthLabel, getOutstandingAmount } from '../../utils/format';

interface DateWiseCalendarProps {
  activeMonth: string;
  rooms: Room[];
  tenants: Tenant[];
  invoices: MonthlyInvoice[];
  properties: Property[];
  showPropertyName?: boolean;
  onSelectRoom: (roomId: string) => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const STATUS_DOT: Record<InvoiceStatus, string> = {
  Paid: 'bg-emerald-500',
  Partial: 'bg-amber-500',
  Overdue: 'bg-rose-500',
  Upcoming: 'bg-sky-500',
};

export function DateWiseCalendar({
  activeMonth,
  rooms,
  tenants,
  invoices,
  properties,
  showPropertyName = false,
  onSelectRoom,
}: DateWiseCalendarProps) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const [year, month] = useMemo(() => {
    const [y, m] = activeMonth.split('-').map(Number);
    return [y || new Date().getFullYear(), m || new Date().getMonth() + 1];
  }, [activeMonth]);

  const daysInMonth = useMemo(() => new Date(year, month, 0).getDate(), [year, month]);
  const firstWeekday = useMemo(() => new Date(year, month - 1, 1).getDay(), [year, month]);

  const entriesByDay = useMemo(() => {
    const map = new Map<
      number,
      {
        room: Room;
        tenant: Tenant;
        propertyName: string;
        amount: number;
        status: InvoiceStatus;
      }[]
    >();

    for (const room of rooms) {
      if (room.status !== 'Occupied') continue;
      const tenant = tenants.find((t) => t.roomId === room.id && t.isActive);
      if (!tenant) continue;

      const day = Math.min(Math.max(1, tenant.rentDueDay), daysInMonth);
      const inv = invoices.find((i) => i.roomId === room.id && i.monthKey === activeMonth);
      const prop = properties.find((p) => p.id === room.propertyId);

      const status: InvoiceStatus = inv?.status ?? 'Upcoming';
      const amount = inv
        ? status === 'Paid'
          ? inv.totalPaid
          : getOutstandingAmount(inv)
        : room.baseRent;

      const list = map.get(day) ?? [];
      list.push({
        room,
        tenant,
        propertyName: prop?.name ?? '',
        amount,
        status,
      });
      map.set(day, list);
    }
    return map;
  }, [rooms, tenants, invoices, properties, activeMonth, daysInMonth]);

  const sortedDays = useMemo(() => {
    const all = Array.from(entriesByDay.keys()).sort((a, b) => a - b);
    if (selectedDay !== null) {
      return all.filter((d) => d === selectedDay);
    }
    return all;
  }, [entriesByDay, selectedDay]);

  const monthShort = formatMonthLabel(activeMonth).split(' ')[0];

  return (
    <div className="space-y-3">
      {/* Compact Monthly Calendar Grid */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold">{formatMonthLabel(activeMonth)} Payout Calendar</span>
          {selectedDay !== null && (
            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400"
            >
              Show All Dates
            </button>
          )}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-zinc-400 mb-1">
          {WEEKDAYS.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstWeekday }).map((_, i) => (
            <div key={`pad_${i}`} />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const items = entriesByDay.get(day) ?? [];
            const isSelected = selectedDay === day;
            const hasItems = items.length > 0;
            const hasOverdue = items.some((x) => x.status === 'Overdue');
            const allPaid = hasItems && items.every((x) => x.status === 'Paid');

            return (
              <button
                key={day}
                type="button"
                disabled={!hasItems}
                onClick={() => setSelectedDay((prev) => (prev === day ? null : day))}
                className={`h-9 rounded-xl flex flex-col items-center justify-center text-xs tabular-nums transition-colors ${
                  isSelected
                    ? 'bg-emerald-500 text-white font-bold'
                    : hasItems
                    ? 'bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 font-bold text-zinc-900 dark:text-zinc-100'
                    : 'text-zinc-400 dark:text-zinc-600'
                }`}
              >
                <span>{day}</span>
                {hasItems && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full mt-0.5 ${
                      isSelected
                        ? 'bg-white'
                        : hasOverdue
                        ? 'bg-rose-500'
                        : allPaid
                        ? 'bg-emerald-500'
                        : 'bg-sky-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Date-Wise Income List (1st -> 5th -> 20th...) */}
      {sortedDays.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-6 text-center text-xs text-zinc-500">
          No payouts scheduled{selectedDay ? ` on ${selectedDay} ${monthShort}` : ''}.
        </div>
      ) : (
        <div className="space-y-2">
          {sortedDays.map((day) => {
            const items = entriesByDay.get(day) ?? [];
            const dayTotal = items.reduce((s, x) => s + x.amount, 0);

            return (
              <div
                key={day}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] overflow-hidden"
              >
                <div className="flex items-center justify-between px-3.5 py-2 bg-zinc-50 dark:bg-zinc-900/60 border-b border-zinc-100 dark:border-zinc-800/80 text-xs">
                  <span className="font-bold">
                    {day} {monthShort}
                  </span>
                  <span className="font-bold tabular-nums text-zinc-700 dark:text-zinc-200">
                    {formatINR(dayTotal)}
                  </span>
                </div>

                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {items.map(({ room, tenant, propertyName, amount, status }) => (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => onSelectRoom(room.id)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${STATUS_DOT[status]}`} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">
                            {tenant.fullName}
                          </div>
                          <div className="text-[11px] text-zinc-500 truncate">
                            {showPropertyName && propertyName ? `${propertyName} • ` : ''}
                            {room.roomName}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`text-xs font-bold tabular-nums shrink-0 ${
                          status === 'Paid'
                            ? 'text-emerald-600 dark:text-emerald-500'
                            : status === 'Overdue'
                            ? 'text-rose-600 dark:text-rose-500'
                            : status === 'Partial'
                            ? 'text-amber-600 dark:text-amber-500'
                            : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {status === 'Paid' ? `${formatINR(amount)} ✓` : formatINR(amount)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
