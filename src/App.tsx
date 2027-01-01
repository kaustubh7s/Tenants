import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  ExpenseRecord,
  MeterReadingRecord,
  MonthlyInvoice,
  NavTab,
  PaymentMode,
  PaymentRecord,
  RentFlowState,
  Room,
  Tenant,
} from './types/domain';
import { localRepository } from './services/storage';
import { isSupabaseConfigured, supabase } from './services/supabaseClient';
import {
  clearSupabaseData,
  loadFromSupabase,
  saveToSupabase,
} from './services/supabaseSync';
import { AuthGate } from './components/AuthGate';
import { AppPinLock } from './components/AppPinLock';
import {
  fetchOwnerAccessPolicy,
  fetchPublicIp,
  getDeviceId,
  isAccessAllowed,
  submitAccessRequest,
  type AccessPolicy,
} from './services/deviceLock';
import {
  computeInvoiceStatus,
  formatINR,
  formatMonthLabel,
  generateId,
  getCurrentMonthKey,
  getInvoiceExtrasTotal,
  getOutstandingAmount,
  getPreviousMonthKey,
  nextReceiptNumber,
} from './utils/format';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { RoomsView } from './components/RoomsView';
import { BillingView } from './components/BillingView';
import { ReportsView } from './components/ReportsView';
import { RoomDetailDrawer } from './components/RoomDetailDrawer';
import { CommandSearchModal } from './components/ui/CommandSearchModal';
import { ToastContainer, type ToastItem } from './components/ui/Toast';
import { AssignTenantModal } from './components/modals/AssignTenantModal';
import { AddRoomModal } from './components/modals/AddRoomModal';
import { PaymentModal } from './components/modals/PaymentModal';
import { ExpenseModal } from './components/modals/ExpenseModal';
import { InvoiceReceiptModal } from './components/modals/InvoiceReceiptModal';
import { SettingsModal } from './components/modals/SettingsModal';

const INACTIVITY_LOCK_MS = 15 * 60 * 1000;
const LAST_ACTIVE_KEY = 'rentflow_last_active_at';
const APP_LOCK_PIN = '997050';

export function App() {
  const [state, setState] = useState<RentFlowState>(() => localRepository.load());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [activeMonth, setActiveMonth] = useState<string>(() => getCurrentMonthKey());
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('ALL');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addRoomOpen, setAddRoomOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [assignTargetRoom, setAssignTargetRoom] = useState<Room | null>(null);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentTargetInvoice, setPaymentTargetInvoice] = useState<MonthlyInvoice | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<{
    invoice: MonthlyInvoice;
    payment?: PaymentRecord | null;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(
    isSupabaseConfigured ? 'syncing' : 'idle'
  );
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [currentIp, setCurrentIp] = useState<string | null>(null);
  const [deviceId] = useState<string>(() => getDeviceId());
  const [accessPolicy, setAccessPolicy] = useState<AccessPolicy>({
    ipLockEnabled: true,
    allowedIps: [],
    allowedDevices: [],
  });
  const [accessChecked, setAccessChecked] = useState(!isSupabaseConfigured);
  const [requestSent, setRequestSent] = useState(false);
  const [appLocked, setAppLocked] = useState<boolean>(() => {
    try {
      const last = Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0);
      return last > 0 && Date.now() - last >= INACTIVITY_LOCK_MS;
    } catch {
      return false;
    }
  });

  // 15-minute inactivity app lock (keeps Supabase session active on approved devices)
  useEffect(() => {
    const touchActivity = () => {
      if (!appLocked) {
        try {
          localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
        } catch {
          // ignore
        }
      }
    };

    touchActivity();
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, touchActivity, { passive: true }));

    const checkInterval = window.setInterval(() => {
      try {
        const last = Number(localStorage.getItem(LAST_ACTIVE_KEY) || Date.now());
        if (Date.now() - last >= INACTIVITY_LOCK_MS) {
          setAppLocked(true);
        }
      } catch {
        // ignore
      }
    }, 15000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, touchActivity));
      window.clearInterval(checkInterval);
    };
  }, [appLocked]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user.email);
      setAuthChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email);
      setAuthChecked(true);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const addToast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  // Load live data & IP/Device access policy from Supabase on sign-in & window focus
  useEffect(() => {
    if (!isSupabaseConfigured || !userEmail) return;
    let active = true;

    const syncFromCloud = () => {
      Promise.all([loadFromSupabase(), fetchOwnerAccessPolicy(), fetchPublicIp()])
        .then(([remote, policy, ip]) => {
          if (!active) return;
          if (ip) setCurrentIp(ip);
          if (policy) setAccessPolicy(policy);
          setAccessChecked(true);
          if (remote) {
            localRepository.save(remote);
            setState(remote);
            setSyncStatus('synced');
          }
        })
        .catch(() => {
          if (active) {
            setSyncStatus('error');
            setAccessChecked(true);
          }
        });
    };

    syncFromCloud();
    const onFocus = () => syncFromCloud();
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
    };
  }, [userEmail]);

  const updateState = useCallback((updater: (prev: RentFlowState) => RentFlowState) => {
    setState((prev) => {
      const next = updater(prev);
      localRepository.save(next);
      if (isSupabaseConfigured) {
        setSyncStatus('syncing');
        saveToSupabase(next)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('error'));
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const selectedRoom = useMemo(
    () => state.rooms.find((r) => r.id === selectedRoomId) ?? null,
    [state.rooms, selectedRoomId]
  );

  const vacantRooms = useMemo(
    () => state.rooms.filter((r) => r.status === 'Vacant'),
    [state.rooms]
  );

  const pendingInvoices = useMemo(
    () => state.invoices.filter((i) => getOutstandingAmount(i) > 0),
    [state.invoices]
  );

  const handleToggleTheme = () => {
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const handleSyncMonthInvoices = (monthKey: string) => {
    const prevMonth = getPreviousMonthKey(monthKey);
    let createdCount = 0;

    updateState((prev) => {
      const nextInvoices = [...prev.invoices];
      const nextRooms = prev.rooms.map((room) => {
        if (room.status !== 'Occupied') return room;
        const exists = nextInvoices.some((i) => i.roomId === room.id && i.monthKey === monthKey);
        if (exists) return room;
        const tenant = prev.tenants.find((t) => t.roomId === room.id && t.isActive);
        if (!tenant) return room;

        const prevInv = nextInvoices.find((i) => i.roomId === room.id && i.monthKey === prevMonth);
        const prevReading = prevInv ? prevInv.currReading : room.lastMeterReading;
        const carriedForwardDue = prevInv ? getOutstandingAmount(prevInv) : 0;
        const totalDue = room.baseRent + carriedForwardDue;

        nextInvoices.push({
          id: generateId('inv'),
          monthKey,
          roomId: room.id,
          roomName: room.roomName,
          tenantId: tenant.id,
          tenantName: tenant.fullName,
          baseRent: room.baseRent,
          prevReading,
          currReading: prevReading,
          unitsConsumed: 0,
          ratePerUnit: room.defaultElectricityRate,
          electricityAmount: 0,
          extras: { water: 0, maintenance: 0, parking: 0, lateFee: 0 },
          carriedForwardDue,
          totalDue,
          totalPaid: 0,
          status: computeInvoiceStatus(totalDue, 0, monthKey, tenant.rentDueDay),
          createdAt: new Date().toISOString(),
        });
        createdCount++;
        return { ...room, lastMeterReading: prevReading };
      });
      return { ...prev, rooms: nextRooms, invoices: nextInvoices };
    });

    if (createdCount > 0) {
      addToast(`Generated ${createdCount} invoice(s) for ${formatMonthLabel(monthKey)}.`);
    } else {
      addToast(`All occupied units already synced for ${formatMonthLabel(monthKey)}.`, 'info');
    }
  };

  const handleSaveBulkReadings = (
    monthKey: string,
    entries: { roomId: string; prevReading: number; currReading: number; meterReplaced: boolean }[]
  ) => {
    const prevMonth = getPreviousMonthKey(monthKey);
    const nowIso = new Date().toISOString();

    updateState((prev) => {
      const nextInvoices = [...prev.invoices];
      const nextReadings: MeterReadingRecord[] = [...(prev.meterReadings ?? [])];

      const nextRooms = prev.rooms.map((room) => {
        const entry = entries.find((e) => e.roomId === room.id);
        if (!entry) return room;
        const tenant = prev.tenants.find((t) => t.roomId === room.id && t.isActive);
        if (!tenant) return room;

        const idx = nextInvoices.findIndex((i) => i.roomId === room.id && i.monthKey === monthKey);
        const prevInv = nextInvoices.find((i) => i.roomId === room.id && i.monthKey === prevMonth);
        const hasPriorMonth = nextInvoices.some(
          (i) => i.roomId === room.id && i.monthKey < monthKey
        );
        const prevReading = hasPriorMonth
          ? prevInv
            ? prevInv.currReading
            : idx >= 0
            ? nextInvoices[idx].prevReading
            : room.lastMeterReading
          : entry.prevReading;
        const unitsConsumed = entry.meterReplaced
          ? entry.currReading
          : Math.max(0, entry.currReading - prevReading);
        const electricityAmount = unitsConsumed * room.defaultElectricityRate;

        if (idx >= 0) {
          const existing = nextInvoices[idx];
          const extrasTotal = getInvoiceExtrasTotal(existing);
          const totalDue =
            existing.baseRent + electricityAmount + extrasTotal + existing.carriedForwardDue;
          nextInvoices[idx] = {
            ...existing,
            prevReading,
            currReading: entry.currReading,
            unitsConsumed,
            electricityAmount,
            totalDue,
            status: computeInvoiceStatus(totalDue, existing.totalPaid, monthKey, tenant.rentDueDay),
          };
        } else {
          const carriedForwardDue = prevInv ? getOutstandingAmount(prevInv) : 0;
          const totalDue = room.baseRent + electricityAmount + carriedForwardDue;

          nextInvoices.push({
            id: generateId('inv'),
            monthKey,
            roomId: room.id,
            roomName: room.roomName,
            tenantId: tenant.id,
            tenantName: tenant.fullName,
            baseRent: room.baseRent,
            prevReading,
            currReading: entry.currReading,
            unitsConsumed,
            ratePerUnit: room.defaultElectricityRate,
            electricityAmount,
            extras: { water: 0, maintenance: 0, parking: 0, lateFee: 0 },
            carriedForwardDue,
            totalDue,
            totalPaid: 0,
            status: computeInvoiceStatus(totalDue, 0, monthKey, tenant.rentDueDay),
            createdAt: nowIso,
          });
        }

        // Store reading history record (also powers the 1-day hold rule)
        nextReadings.push({
          id: generateId('mr'),
          roomId: room.id,
          roomName: room.roomName,
          tenantName: tenant.fullName,
          monthKey,
          prevReading,
          currReading: entry.currReading,
          unitsConsumed,
          ratePerUnit: room.defaultElectricityRate,
          electricityAmount,
          recordedAt: nowIso,
        });

        return { ...room, lastMeterReading: entry.currReading };
      });

      return { ...prev, rooms: nextRooms, invoices: nextInvoices, meterReadings: nextReadings };
    });

    addToast(`Saved meter readings for ${formatMonthLabel(monthKey)}.`);
  };

  const handleRecordPayment = (
    invoiceId: string,
    amount: number,
    mode: PaymentMode,
    referenceId?: string
  ) => {
    let receiptNo = '';
    updateState((prev) => {
      const inv = prev.invoices.find((i) => i.id === invoiceId);
      if (!inv) return prev;
      receiptNo = nextReceiptNumber(prev.payments.length);

      const newPayment: PaymentRecord = {
        id: generateId('pay'),
        invoiceId,
        roomName: inv.roomName,
        tenantName: inv.tenantName,
        amount,
        mode,
        referenceId,
        paidAt: new Date().toISOString(),
        receiptNumber: receiptNo,
      };

      const nextInvoices = prev.invoices.map((i) => {
        if (i.id !== invoiceId) return i;
        const totalPaid = i.totalPaid + amount;
        const tenant = prev.tenants.find((t) => t.id === i.tenantId);
        return {
          ...i,
          totalPaid,
          status: computeInvoiceStatus(i.totalDue, totalPaid, i.monthKey, tenant?.rentDueDay ?? 5),
        };
      });

      return {
        ...prev,
        invoices: nextInvoices,
        payments: [...prev.payments, newPayment],
      };
    });

    addToast(`Recorded ${formatINR(amount)} (${receiptNo}).`);
  };

  const handleAssignTenant = (
    tenant: Tenant,
    roomId: string,
    alreadyPaidThisMonth = false
  ) => {
    updateState((prev) => {
      const room = prev.rooms.find((r) => r.id === roomId);
      if (!room) return prev;

      const nextRooms = prev.rooms.map((r) =>
        r.id === roomId ? { ...r, status: 'Occupied' as const } : r
      );
      const nextTenants = [...prev.tenants, tenant];
      const nextInvoices = [...prev.invoices];
      const nextPayments = [...prev.payments];

      const hasInv = nextInvoices.some((i) => i.roomId === roomId && i.monthKey === activeMonth);
      if (!hasInv) {
        const invId = generateId('inv');
        const totalPaid = alreadyPaidThisMonth ? room.baseRent : 0;
        nextInvoices.push({
          id: invId,
          monthKey: activeMonth,
          roomId: room.id,
          roomName: room.roomName,
          tenantId: tenant.id,
          tenantName: tenant.fullName,
          baseRent: room.baseRent,
          prevReading: room.lastMeterReading,
          currReading: room.lastMeterReading,
          unitsConsumed: 0,
          ratePerUnit: room.defaultElectricityRate,
          electricityAmount: 0,
          extras: { water: 0, maintenance: 0, parking: 0, lateFee: 0 },
          carriedForwardDue: 0,
          totalDue: room.baseRent,
          totalPaid,
          status: computeInvoiceStatus(room.baseRent, totalPaid, activeMonth, tenant.rentDueDay),
          createdAt: new Date().toISOString(),
        });

        if (alreadyPaidThisMonth && room.baseRent > 0) {
          nextPayments.push({
            id: generateId('pay'),
            invoiceId: invId,
            roomName: room.roomName,
            tenantName: tenant.fullName,
            amount: room.baseRent,
            mode: 'Cash',
            paidAt: new Date().toISOString(),
            receiptNumber: nextReceiptNumber(nextPayments.length),
          });
        }
      }

      return {
        ...prev,
        rooms: nextRooms,
        tenants: nextTenants,
        invoices: nextInvoices,
        payments: nextPayments,
      };
    });
    addToast(`Assigned ${tenant.fullName}.`);
  };

  const handleFinalizeMoveOut = (roomId: string, tenantId: string, netRefundable: number) => {
    updateState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === roomId ? { ...r, status: 'Vacant' } : r)),
      tenants: prev.tenants.map((t) => (t.id === tenantId ? { ...t, isActive: false } : t)),
    }));
    addToast(`Move-out finalized. Refundable: ${formatINR(netRefundable)}.`);
  };

  const handleUpdateTenantDocs = (
    tenantId: string,
    field: 'idProofDataUrl' | 'agreementDataUrl',
    dataUrl: string
  ) => {
    updateState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === tenantId ? { ...t, [field]: dataUrl } : t)),
    }));
    addToast('Document saved to vault.');
  };

  const handleAddRoom = (room: Room) => {
    updateState((prev) => ({ ...prev, rooms: [...prev.rooms, room] }));
    addToast(`Added ${room.roomName}.`);
  };

  const handleAddExpense = (expense: ExpenseRecord) => {
    updateState((prev) => ({ ...prev, expenses: [...prev.expenses, expense] }));
    addToast(`Logged expense: ${formatINR(expense.amount)}.`);
  };

  const handleSaveSettings = (settings: AppSettings) => {
    updateState((prev) => ({ ...prev, settings }));
    addToast('Settings saved.');
  };

  const handleQuickAction = (action: 'meter' | 'payment' | 'expense' | 'tenant') => {
    if (action === 'meter') {
      setActiveTab('billing');
    } else if (action === 'payment') {
      setPaymentTargetInvoice(null);
      setPaymentModalOpen(true);
    } else if (action === 'expense') {
      setExpenseOpen(true);
    } else if (action === 'tenant') {
      setAssignTargetRoom(null);
      setAssignModalOpen(true);
    }
  };

  if (isSupabaseConfigured && !authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#09090B] text-xs text-zinc-500">
        Loading RentFlow...
      </div>
    );
  }

  if (isSupabaseConfigured && !userEmail) {
    return <AuthGate onAuthenticated={() => {}} />;
  }

  if (isSupabaseConfigured && !accessChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#09090B] text-xs text-zinc-500">
        Verifying IP &amp; device access...
      </div>
    );
  }

  if (
    isSupabaseConfigured &&
    accessChecked &&
    !isAccessAllowed(accessPolicy, currentIp, deviceId)
  ) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#09090B] flex items-center justify-center p-4">
        <div className="w-full max-w-[380px] rounded-3xl border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-[#121216] p-6 text-center space-y-4 shadow-xl">
          <div className="text-base font-bold text-rose-600 dark:text-rose-400">
            Access Locked (IP / Device Not Approved)
          </div>
          <p className="text-xs text-zinc-500">
            This device or IP address is not in your Supabase allowlist.
          </p>
          <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900 p-3 text-left text-[11px] font-mono space-y-1">
            <div>IP: {currentIp ?? 'Unavailable'}</div>
            <div>Device: {deviceId}</div>
          </div>
          {requestSent ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Request sent to DB! Approve it in Supabase `access_requests`.
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                submitAccessRequest({
                  email: userEmail ?? '',
                  ipAddress: currentIp,
                  deviceId,
                })
                  .then(() => setRequestSent(true))
                  .catch(() => addToast('Run updated schema.sql first.', 'error'));
              }}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-white text-xs font-bold"
            >
              Request Access
            </button>
          )}
          <button
            type="button"
            onClick={() => supabase?.auth.signOut()}
            className="w-full min-h-[44px] rounded-xl bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-semibold"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (appLocked) {
    return (
      <AppPinLock
        expectedPin={APP_LOCK_PIN}
        onUnlock={() => {
          try {
            localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
          } catch {
            // ignore
          }
          setAppLocked(false);
        }}
      />
    );
  }

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      activeMonth={activeMonth}
      onMonthChange={setActiveMonth}
      onOpenSearch={() => setSearchOpen(true)}
      onOpenSettings={() => setSettingsOpen(true)}
      onQuickAction={handleQuickAction}
    >
      {activeTab === 'dashboard' && (
        <DashboardView
          state={state}
          activeMonth={activeMonth}
          onRecordPayment={(inv) => {
            setPaymentTargetInvoice(inv);
            setPaymentModalOpen(true);
          }}
          onSelectRoom={(id) => setSelectedRoomId(id)}
          onOpenGrid={() => setActiveTab('rooms')}
          onStartMonth={handleSyncMonthInvoices}
        />
      )}

      {activeTab === 'rooms' && (
        <RoomsView
          state={state}
          activeMonth={activeMonth}
          selectedPropertyId={selectedPropertyId}
          onSelectProperty={setSelectedPropertyId}
          onSelectRoom={(id) => setSelectedRoomId(id)}
          onAssignTenant={(room) => {
            setAssignTargetRoom(room);
            setAssignModalOpen(true);
          }}
          onOpenAddRoom={() => setAddRoomOpen(true)}
        />
      )}

      {activeTab === 'billing' && (
        <BillingView
          state={state}
          activeMonth={activeMonth}
          onSaveBulkReadings={handleSaveBulkReadings}
          onSyncMonthInvoices={handleSyncMonthInvoices}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsView
          state={state}
          activeMonth={activeMonth}
          onOpenAddExpense={() => setExpenseOpen(true)}
          onOpenReceipt={(inv, pay) => setReceiptTarget({ invoice: inv, payment: pay })}
        />
      )}

      <RoomDetailDrawer
        room={selectedRoom}
        activeMonth={activeMonth}
        state={state}
        onClose={() => setSelectedRoomId(null)}
        onAssignTenant={(room) => {
          setAssignTargetRoom(room);
          setAssignModalOpen(true);
        }}
        onRecordPayment={(inv) => {
          setPaymentTargetInvoice(inv);
          setPaymentModalOpen(true);
        }}
        onOpenReceipt={(inv) => setReceiptTarget({ invoice: inv })}
        onGoToMeters={() => setActiveTab('billing')}
        onUpdateTenantDocs={handleUpdateTenantDocs}
        onFinalizeMoveOut={handleFinalizeMoveOut}
      />

      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        rooms={state.rooms}
        tenants={state.tenants}
        properties={state.properties}
        onSelectRoom={(id) => setSelectedRoomId(id)}
      />

      <AssignTenantModal
        open={assignModalOpen}
        vacantRooms={vacantRooms}
        initialRoom={assignTargetRoom}
        activeMonthLabel={formatMonthLabel(activeMonth)}
        onClose={() => setAssignModalOpen(false)}
        onSubmit={handleAssignTenant}
      />

      <AddRoomModal
        open={addRoomOpen}
        properties={state.properties}
        onClose={() => setAddRoomOpen(false)}
        onAddRoom={handleAddRoom}
      />

      <PaymentModal
        open={paymentModalOpen}
        invoice={paymentTargetInvoice}
        availableInvoices={pendingInvoices}
        onClose={() => setPaymentModalOpen(false)}
        onSubmit={handleRecordPayment}
      />

      <ExpenseModal
        open={expenseOpen}
        properties={state.properties}
        rooms={state.rooms}
        onClose={() => setExpenseOpen(false)}
        onSubmit={handleAddExpense}
      />

      <InvoiceReceiptModal
        open={receiptTarget !== null}
        invoice={receiptTarget?.invoice ?? null}
        payment={receiptTarget?.payment}
        settings={state.settings}
        onClose={() => setReceiptTarget(null)}
      />

      <SettingsModal
        open={settingsOpen}
        state={state}
        syncStatus={syncStatus}
        isSupabaseConfigured={isSupabaseConfigured}
        userEmail={userEmail}
        currentIp={currentIp}
        deviceId={deviceId}
        accessPolicy={accessPolicy}
        onSignOut={() => {
          supabase?.auth.signOut();
          setSettingsOpen(false);
        }}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={handleToggleTheme}
        onSaveSettings={handleSaveSettings}
        onRenameProperty={(propertyId, name) => {
          updateState((prev) => ({
            ...prev,
            properties: prev.properties.map((p) =>
              p.id === propertyId ? { ...p, name } : p
            ),
          }));
        }}
        onTogglePropertyMeter={(propertyId) => {
          updateState((prev) => ({
            ...prev,
            properties: prev.properties.map((p) =>
              p.id === propertyId
                ? { ...p, hasElectricityMeter: !p.hasElectricityMeter }
                : p
            ),
          }));
        }}
        onRestoreBackup={(restored) => {
          localRepository.save(restored);
          setState(restored);
          if (isSupabaseConfigured) {
            setSyncStatus('syncing');
            saveToSupabase(restored)
              .then(() => setSyncStatus('synced'))
              .catch(() => setSyncStatus('error'));
          }
          addToast('Backup restored.');
        }}
        onClearAll={() => {
          setState(localRepository.clearAll());
          if (isSupabaseConfigured) {
            setSyncStatus('syncing');
            clearSupabaseData()
              .then(() => setSyncStatus('synced'))
              .catch(() => setSyncStatus('error'));
          }
          addToast('All data cleared.', 'info');
        }}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </Layout>
  );
}

export default App;
