import { useEffect, useMemo, useState } from 'react';
import { Save, AlertTriangle, RefreshCw, Zap } from 'lucide-react';
import type { RentFlowState } from '../types/domain';
import { formatINR, formatMonthLabel, getPreviousMonthKey } from '../utils/format';

interface BulkRowDraft {
  prevReading: string;
  currReading: string;
  meterReplaced: boolean;
}

interface BillingViewProps {
  state: RentFlowState;
  activeMonth: string;
  onSaveBulkReadings: (
    monthKey: string,
    entries: { roomId: string; prevReading: number; currReading: number; meterReplaced: boolean }[]
  ) => void;
  onSyncMonthInvoices: (monthKey: string) => void;
}

const DRAFT_KEY_PREFIX = 'rentflow_meter_drafts_v1_';

function loadSavedDrafts(monthKey: string): Record<string, BulkRowDraft> {
  try {
    const raw = localStorage.getItem(`${DRAFT_KEY_PREFIX}${monthKey}`);
    return raw ? (JSON.parse(raw) as Record<string, BulkRowDraft>) : {};
  } catch {
    return {};
  }
}

export function BillingView({
  state,
  activeMonth,
  onSaveBulkReadings,
  onSyncMonthInvoices,
}: BillingViewProps) {
  const prevMonthKey = getPreviousMonthKey(activeMonth);

  const meterPropertyIds = useMemo(
    () => new Set(state.properties.filter((p) => p.hasElectricityMeter).map((p) => p.id)),
    [state.properties]
  );

  const meterPropertyNames = useMemo(
    () =>
      state.properties
        .filter((p) => p.hasElectricityMeter)
        .map((p) => p.name)
        .join(', '),
    [state.properties]
  );

  const occupiedRooms = useMemo(
    () =>
      state.rooms.filter(
        (r) => r.status === 'Occupied' && meterPropertyIds.has(r.propertyId)
      ),
    [state.rooms, meterPropertyIds]
  );

  const monthInvoices = useMemo(
    () => state.invoices.filter((i) => i.monthKey === activeMonth),
    [state.invoices, activeMonth]
  );

  const prevMonthInvoices = useMemo(
    () => state.invoices.filter((i) => i.monthKey === prevMonthKey),
    [state.invoices, prevMonthKey]
  );

  const [drafts, setDrafts] = useState<Record<string, BulkRowDraft>>(() =>
    loadSavedDrafts(activeMonth)
  );

  const todayStr = new Date().toISOString().slice(0, 10);

  // When activeMonth changes, load that month's drafts & fill only missing rooms
  // Rule: If a reading was saved TODAY, keep both Prev & Curr as-is for 1 day;
  // on the next day, roll the saved Curr reading into Prev automatically.
  useEffect(() => {
    const saved = loadSavedDrafts(activeMonth);
    setDrafts((prevDrafts) => {
      const base = Object.keys(saved).length > 0 ? saved : prevDrafts;
      const next: Record<string, BulkRowDraft> = {};
      for (const room of occupiedRooms) {
        const inv = monthInvoices.find((i) => i.roomId === room.id);
        const prevInv = prevMonthInvoices.find((i) => i.roomId === room.id);
        const latestReading = (state.meterReadings ?? [])
          .filter((r) => r.roomId === room.id && r.monthKey === activeMonth)
          .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];

        const savedToday = latestReading && latestReading.recordedAt.slice(0, 10) === todayStr;

        let defaultPrev: number;
        let defaultCurr: number;

        if (savedToday) {
          // Keep both Prev & Curr as-is for 1 day
          defaultPrev = latestReading.prevReading;
          defaultCurr = latestReading.currReading;
        } else if (latestReading && latestReading.recordedAt.slice(0, 10) < todayStr) {
          // Next day: roll yesterday's Current reading into Last/Prev reading
          defaultPrev = latestReading.currReading;
          defaultCurr = latestReading.currReading;
        } else if (prevInv) {
          defaultPrev = prevInv.currReading;
          defaultCurr = inv && inv.currReading > prevInv.currReading ? inv.currReading : prevInv.currReading;
        } else {
          defaultPrev = inv ? inv.prevReading : room.lastMeterReading;
          defaultCurr = inv ? inv.currReading : defaultPrev;
        }

        if (base[room.id]) {
          next[room.id] = {
            ...base[room.id],
            prevReading: savedToday || prevInv ? String(defaultPrev) : base[room.id].prevReading,
          };
        } else {
          next[room.id] = {
            prevReading: String(defaultPrev),
            currReading: String(defaultCurr),
            meterReplaced: false,
          };
        }
      }
      return next;
    });
  }, [activeMonth, occupiedRooms, monthInvoices, prevMonthInvoices, state.meterReadings, todayStr]);

  const updateDraft = (roomId: string, updated: BulkRowDraft) => {
    setDrafts((d) => {
      const next = { ...d, [roomId]: updated };
      try {
        localStorage.setItem(`${DRAFT_KEY_PREFIX}${activeMonth}`, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const errors = useMemo(() => {
    const errs: Record<string, string> = {};
    for (const room of occupiedRooms) {
      const draft = drafts[room.id];
      if (!draft) continue;
      const prev = Number(draft.prevReading);
      const curr = Number(draft.currReading);
      if (draft.prevReading === '' || Number.isNaN(prev) || prev < 0) {
        errs[room.id] = 'Enter valid prev reading';
      } else if (draft.currReading === '' || Number.isNaN(curr) || curr < 0) {
        errs[room.id] = 'Enter valid reading';
      } else if (curr < prev && !draft.meterReplaced) {
        errs[room.id] = `Must be ≥ ${prev} or toggle Replaced`;
      }
    }
    return errs;
  }, [occupiedRooms, drafts]);

  const handleSave = () => {
    if (Object.keys(errors).length > 0) return;
    const entries = occupiedRooms.map((room) => ({
      roomId: room.id,
      prevReading: Number(drafts[room.id]?.prevReading ?? room.lastMeterReading),
      currReading: Number(drafts[room.id]?.currReading ?? room.lastMeterReading),
      meterReplaced: Boolean(drafts[room.id]?.meterReplaced),
    }));
    try {
      localStorage.removeItem(`${DRAFT_KEY_PREFIX}${activeMonth}`);
    } catch {
      // ignore
    }
    onSaveBulkReadings(activeMonth, entries);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-bold tracking-tight flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-amber-500" />
            <span>Enter Meter Readings ({formatMonthLabel(activeMonth)})</span>
          </h1>
          <p className="text-[11px] text-zinc-500">
            {meterPropertyNames
              ? `Tracking meters for: ${meterPropertyNames}`
              : 'Enable Meter in Settings for a property'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSyncMonthInvoices(activeMonth)}
          className="min-h-[40px] inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] px-2.5 text-[11px] font-semibold"
        >
          <RefreshCw className="h-3.5 w-3.5 text-emerald-500" />
          <span>Create Bills</span>
        </button>
      </div>

      {/* Responsive 1-col (Fold Closed) / 2-col (Fold Open) Queue */}
      {occupiedRooms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#121216] p-8 text-center text-xs text-zinc-500">
          {meterPropertyNames
            ? `No occupied rooms in ${meterPropertyNames} yet.`
            : 'No building has electricity meter tracking enabled. Toggle Meter ON in Settings.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {occupiedRooms.map((room) => {
            const tenant = state.tenants.find((t) => t.roomId === room.id && t.isActive);
            const inv = monthInvoices.find((i) => i.roomId === room.id);
            const prevInv = prevMonthInvoices.find((i) => i.roomId === room.id);
            const isFirstReading = !state.invoices.some(
              (i) => i.roomId === room.id && i.monthKey < activeMonth
            );
            const latestReading = (state.meterReadings ?? [])
              .filter((r) => r.roomId === room.id && r.monthKey === activeMonth)
              .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
            const savedToday = latestReading && latestReading.recordedAt.slice(0, 10) === todayStr;

            const defaultPrev = savedToday
              ? latestReading.prevReading
              : latestReading && latestReading.recordedAt.slice(0, 10) < todayStr
              ? latestReading.currReading
              : prevInv
              ? prevInv.currReading
              : inv
              ? inv.prevReading
              : room.lastMeterReading;

            const draft = drafts[room.id] ?? {
              prevReading: String(defaultPrev),
              currReading: String(defaultPrev),
              meterReplaced: false,
            };
            const prevNum = Number(draft.prevReading);
            const currNum = Number(draft.currReading);
            const units =
              !Number.isNaN(currNum) && !Number.isNaN(prevNum) && currNum >= 0
                ? draft.meterReplaced
                  ? currNum
                  : Math.max(0, currNum - prevNum)
                : 0;
            const elecBill = units * room.defaultElectricityRate;
            const totalDue = room.baseRent + elecBill + (inv?.carriedForwardDue ?? 0);
            const err = errors[room.id];

            return (
              <div
                key={room.id}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#121216] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">
                      {room.roomName} — {tenant?.fullName ?? 'Tenant'}
                    </div>
                    <div className="text-[11px] text-zinc-500 tabular-nums">
                      Rent {formatINR(room.baseRent)} • {formatINR(room.defaultElectricityRate)}/unit
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="text-[10px] text-zinc-500">Total Due</div>
                    <div className="text-sm font-bold text-emerald-500">{formatINR(totalDue)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 items-end">
                  <div>
                    <div className="text-[10px] text-zinc-500 mb-1">
                      {isFirstReading ? 'Prev (1st time)' : 'Prev'}
                    </div>
                    {isFirstReading ? (
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={draft.prevReading}
                        onChange={(e) =>
                          updateDraft(room.id, { ...draft, prevReading: e.target.value })
                        }
                        className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm font-semibold tabular-nums focus:outline-none focus:border-emerald-500"
                      />
                    ) : (
                      <div className="min-h-[44px] flex items-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm tabular-nums text-zinc-500">
                        {defaultPrev}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="text-[10px] text-zinc-500 mb-1">Curr Reading</div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={draft.currReading}
                      onChange={(e) =>
                        updateDraft(room.id, { ...draft, currReading: e.target.value })
                      }
                      className={`w-full min-h-[44px] rounded-xl border px-3 text-sm font-bold tabular-nums bg-zinc-50 dark:bg-zinc-950 focus:outline-none ${
                        err
                          ? 'border-rose-500 text-rose-500'
                          : 'border-zinc-200 dark:border-zinc-800 focus:border-emerald-500'
                      }`}
                    />
                  </div>

                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-2.5 py-2 text-right tabular-nums min-h-[44px] flex flex-col justify-center">
                    <div className="text-[10px] text-amber-500 font-medium">{units} units</div>
                    <div className="text-xs font-bold text-amber-500">{formatINR(elecBill)}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-zinc-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.meterReplaced}
                      onChange={(e) =>
                        updateDraft(room.id, { ...draft, meterReplaced: e.target.checked })
                      }
                      className="accent-amber-500"
                    />
                    <span>Meter Replaced</span>
                  </label>

                  {err && (
                    <span className="flex items-center gap-1 text-[11px] text-rose-500">
                      <AlertTriangle className="h-3 w-3" />
                      {err}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        disabled={occupiedRooms.length === 0 || Object.keys(errors).length > 0}
        onClick={handleSave}
        className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 text-sm font-bold shadow-lg shadow-emerald-500/20"
      >
        <Save className="h-4 w-4" />
        <span>Save All Readings ({occupiedRooms.length} Units)</span>
      </button>
    </div>
  );
}
