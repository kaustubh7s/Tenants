import { useMemo, useState, type ChangeEvent } from 'react';
import {
  X,
  Phone,
  MessageCircle,
  IndianRupee,
  QrCode,
  Gauge,
  Upload,
  LogOut,
  UserPlus,
} from 'lucide-react';
import type { MonthlyInvoice, RentFlowState, Room, Tenant } from '../types/domain';
import {
  buildWhatsAppInvoiceLink,
  formatDate,
  formatINR,
  formatMonthLabel,
  getInvoiceExtrasTotal,
  getOutstandingAmount,
} from '../utils/format';
import { StatusBadge } from './ui/StatusBadge';
import { ConfirmModal } from './ui/ConfirmModal';

interface RoomDetailDrawerProps {
  room: Room | null;
  activeMonth: string;
  state: RentFlowState;
  onClose: () => void;
  onAssignTenant: (room: Room) => void;
  onRecordPayment: (invoice: MonthlyInvoice) => void;
  onOpenReceipt: (invoice: MonthlyInvoice) => void;
  onGoToMeters: () => void;
  onUpdateTenantDocs: (
    tenantId: string,
    field: 'idProofDataUrl' | 'agreementDataUrl',
    dataUrl: string
  ) => void;
  onFinalizeMoveOut: (roomId: string, tenantId: string, netRefundable: number) => void;
}

export function RoomDetailDrawer({
  room,
  activeMonth,
  state,
  onClose,
  onAssignTenant,
  onRecordPayment,
  onOpenReceipt,
  onGoToMeters,
  onUpdateTenantDocs,
  onFinalizeMoveOut,
}: RoomDetailDrawerProps) {
  const [sheetTab, setSheetTab] = useState<'bill' | 'more'>('bill');
  const [damages, setDamages] = useState('0');
  const [finalElec, setFinalElec] = useState('0');
  const [confirmMoveOut, setConfirmMoveOut] = useState(false);

  const tenant: Tenant | undefined = useMemo(
    () => (room ? state.tenants.find((t) => t.roomId === room.id && t.isActive) : undefined),
    [room, state.tenants]
  );

  const property = useMemo(
    () => (room ? state.properties.find((p) => p.id === room.propertyId) : undefined),
    [room, state.properties]
  );

  const hasMeter = property?.hasElectricityMeter ?? true;

  const roomInvoices = useMemo(() => {
    if (!room) return [];
    return state.invoices
      .filter((i) => i.roomId === room.id)
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [room, state.invoices]);

  const currentInvoice = useMemo(
    () => roomInvoices.find((i) => i.monthKey === activeMonth) ?? roomInvoices[0],
    [roomInvoices, activeMonth]
  );

  const unpaidRent = useMemo(
    () => roomInvoices.reduce((s, i) => s + getOutstandingAmount(i), 0),
    [roomInvoices]
  );

  const settlement = useMemo(() => {
    const deposit = tenant?.securityDeposit ?? 0;
    const dmg = Math.max(0, Number(damages) || 0);
    const elec = Math.max(0, Number(finalElec) || 0);
    return {
      deposit,
      unpaidRent,
      elec,
      dmg,
      netRefundable: deposit - unpaidRent - elec - dmg,
    };
  }, [tenant, unpaidRent, damages, finalElec]);

  if (!room) return null;

  const handleFileUpload = (
    e: ChangeEvent<HTMLInputElement>,
    field: 'idProofDataUrl' | 'agreementDataUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !tenant) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateTenantDocs(tenant.id, field, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const currentOutstanding = currentInvoice ? getOutstandingAmount(currentInvoice) : 0;
  const extrasTotal = currentInvoice ? getInvoiceExtrasTotal(currentInvoice) : 0;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 backdrop-blur-sm no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] sm:max-w-[540px] max-h-[88vh] rounded-t-3xl border-t border-x border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1A1A21] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle + Simple Header */}
        <div className="pt-2.5 px-4 pb-3 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold truncate">
                  {room.roomName} {tenant ? `• ${tenant.fullName}` : ''}
                </h2>
                <StatusBadge
                  status={
                    room.status === 'Vacant' ? 'Vacant' : currentInvoice?.status ?? 'Occupied'
                  }
                  size="xs"
                />
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                {tenant ? `Phone: ${tenant.phone}` : `Base Rent ${formatINR(room.baseRent)}/mo`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Simple 2-Tab Switcher so screen stays uncluttered */}
          {tenant && (
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 dark:bg-[#121216] p-1">
              <button
                type="button"
                onClick={() => setSheetTab('bill')}
                className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                  sheetTab === 'bill'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                This Month&apos;s Bill
              </button>
              <button
                type="button"
                onClick={() => setSheetTab('more')}
                className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                  sheetTab === 'more'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                Lease, Docs &amp; Move-Out
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Sheet Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!tenant ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-6 text-center space-y-3">
              <p className="text-sm text-zinc-500">{room.roomName} is currently vacant.</p>
              <button
                type="button"
                onClick={() => onAssignTenant(room)}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-sm"
              >
                <UserPlus className="h-4 w-4" />
                <span>Assign New Tenant</span>
              </button>
            </div>
          ) : sheetTab === 'bill' ? (
            /* TAB 1: CLEAN BILL SUMMARY */
            <div className="space-y-3">
              {currentInvoice ? (
                <>
                  {/* Big Balance Banner */}
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-zinc-500">
                        {formatMonthLabel(currentInvoice.monthKey)} Balance
                      </div>
                      <div
                        className={`mt-0.5 text-2xl font-bold tabular-nums ${
                          currentOutstanding > 0 ? 'text-rose-500' : 'text-emerald-500'
                        }`}
                      >
                        {currentOutstanding > 0 ? formatINR(currentOutstanding) : 'Paid ✓'}
                      </div>
                    </div>
                    {currentOutstanding > 0 && (
                      <button
                        type="button"
                        onClick={() => onRecordPayment(currentInvoice)}
                        className="min-h-[46px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 text-zinc-950 px-4 text-sm font-bold"
                      >
                        <IndianRupee className="h-4 w-4" />
                        <span>Collect</span>
                      </button>
                    )}
                  </div>

                  {/* Clean Line Items */}
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] p-4 space-y-2.5 text-sm tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Monthly Rent</span>
                      <span className="font-semibold">{formatINR(currentInvoice.baseRent)}</span>
                    </div>
                    {hasMeter && (
                      <div className="flex justify-between">
                        <span className="text-zinc-500">
                          Electricity ({currentInvoice.unitsConsumed} units)
                        </span>
                        <span className="font-semibold">
                          {formatINR(currentInvoice.electricityAmount)}
                        </span>
                      </div>
                    )}
                    {extrasTotal > 0 && (
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Water &amp; Maintenance</span>
                        <span className="font-semibold">{formatINR(extrasTotal)}</span>
                      </div>
                    )}
                    {currentInvoice.carriedForwardDue > 0 && (
                      <div className="flex justify-between text-rose-500">
                        <span>Previous Unpaid</span>
                        <span className="font-semibold">
                          {formatINR(currentInvoice.carriedForwardDue)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2.5 border-t border-zinc-200 dark:border-zinc-800 font-bold">
                      <span>Total Bill</span>
                      <span>{formatINR(currentInvoice.totalDue)}</span>
                    </div>
                    {currentInvoice.totalPaid > 0 && (
                      <div className="flex justify-between text-emerald-500 font-semibold">
                        <span>Paid So Far</span>
                        <span>{formatINR(currentInvoice.totalPaid)}</span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 text-center text-xs text-zinc-500">
                  No bill generated for {formatMonthLabel(activeMonth)} yet.
                </div>
              )}

              {/* Tenant Rent History Timeline */}
              {roomInvoices.length > 0 && (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-zinc-700 dark:text-zinc-200">
                    Rent History ({roomInvoices.length} months)
                  </div>
                  <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                    {roomInvoices.slice(0, 12).map((inv) => {
                      const out = getOutstandingAmount(inv);
                      return (
                        <div
                          key={inv.id}
                          className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs tabular-nums"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                              {formatMonthLabel(inv.monthKey)}
                            </span>
                            <StatusBadge status={inv.status} size="xs" />
                          </div>
                          <div className="text-right font-semibold shrink-0">
                            {out > 0 ? (
                              <span className="text-rose-500">Due {formatINR(out)}</span>
                            ) : (
                              <span className="text-emerald-600 dark:text-emerald-500">
                                {formatINR(inv.totalPaid)} ✓
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* TAB 2: LEASE, DOCS & MOVE-OUT */
            <div className="space-y-4 text-xs">
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] p-3.5 space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Security Deposit</span>
                  <span className="font-bold tabular-nums">{formatINR(tenant.securityDeposit)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Lease Period</span>
                  <span className="font-medium">
                    {formatDate(tenant.moveInDate)} → {formatDate(tenant.leaseEndDate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Rent Due Day</span>
                  <span className="font-medium">{tenant.rentDueDay}th of every month</span>
                </div>
              </div>

              {/* Document Vault */}
              <div className="grid grid-cols-2 gap-2">
                <label className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 px-2 py-2 font-medium cursor-pointer">
                  <Upload className="h-3.5 w-3.5 text-emerald-500" />
                  <span>{tenant.idProofDataUrl ? 'ID Saved ✓' : `Upload ${tenant.idProofType}`}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'idProofDataUrl')}
                  />
                </label>
                <label className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 px-2 py-2 font-medium cursor-pointer">
                  <Upload className="h-3.5 w-3.5 text-sky-500" />
                  <span>{tenant.agreementDataUrl ? 'Agreement ✓' : 'Upload Agreement'}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'agreementDataUrl')}
                  />
                </label>
              </div>

              {/* Deposit Settlement */}
              <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold">
                  <LogOut className="h-3.5 w-3.5 text-rose-500" />
                  <span>Move-Out Deposit Refund</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">Final Elec (₹)</label>
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={finalElec}
                      onChange={(e) => setFinalElec(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] px-2.5 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">Damages (₹)</label>
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={damages}
                      onChange={(e) => setDamages(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] px-2.5 py-2 tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex justify-between font-bold tabular-nums pt-1">
                  <span>Refundable to Tenant</span>
                  <span className={settlement.netRefundable >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                    {formatINR(settlement.netRefundable)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmMoveOut(true)}
                  className="min-h-[44px] w-full rounded-xl bg-rose-600 text-white font-semibold"
                >
                  Mark Tenant Moved Out
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Thumb-Zone Action Bar */}
        {tenant && (
          <div
            className={`shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] px-3 py-2.5 grid gap-1.5 ${
              hasMeter ? 'grid-cols-5' : 'grid-cols-4'
            }`}
          >
            <a
              href={`tel:${tenant.phone}`}
              className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-[10px] font-medium"
            >
              <Phone className="h-4 w-4" />
              <span>Call</span>
            </a>

            {currentInvoice ? (
              <a
                href={buildWhatsAppInvoiceLink(tenant.phone, currentInvoice, state.settings)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-[10px] font-medium"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp</span>
              </a>
            ) : (
              <div />
            )}

            {hasMeter && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToMeters();
                }}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-amber-500 text-[10px] font-medium"
              >
                <Gauge className="h-4 w-4" />
                <span>Meter</span>
              </button>
            )}

            {currentInvoice ? (
              <button
                type="button"
                onClick={() => onOpenReceipt(currentInvoice)}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-[10px] font-medium"
              >
                <QrCode className="h-4 w-4" />
                <span>Receipt</span>
              </button>
            ) : (
              <div />
            )}

            {currentInvoice && currentOutstanding > 0 ? (
              <button
                type="button"
                onClick={() => onRecordPayment(currentInvoice)}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl bg-emerald-500 text-zinc-950 text-[10px] font-bold"
              >
                <IndianRupee className="h-4 w-4" />
                <span>Pay</span>
              </button>
            ) : (
              <div className="min-h-[48px] flex flex-col items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 text-[10px] font-semibold">
                <span>Paid ✓</span>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmMoveOut}
        title={`Move Out ${tenant?.fullName ?? 'Tenant'}?`}
        description={`${room.roomName} will become Vacant. Net refundable deposit: ${formatINR(settlement.netRefundable)}.`}
        confirmLabel="Confirm Move-Out"
        onCancel={() => setConfirmMoveOut(false)}
        onConfirm={() => {
          if (tenant) onFinalizeMoveOut(room.id, tenant.id, settlement.netRefundable);
          setConfirmMoveOut(false);
          onClose();
        }}
      />
    </div>
  );
}
