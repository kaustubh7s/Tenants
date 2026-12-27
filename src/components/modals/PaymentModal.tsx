import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { MonthlyInvoice, PaymentMode } from '../../types/domain';
import { formatINR, formatMonthLabel, getOutstandingAmount } from '../../utils/format';

interface PaymentModalProps {
  open: boolean;
  invoice: MonthlyInvoice | null;
  availableInvoices: MonthlyInvoice[];
  onClose: () => void;
  onSubmit: (invoiceId: string, amount: number, mode: PaymentMode, referenceId?: string) => void;
}

export function PaymentModal({
  open,
  invoice,
  availableInvoices,
  onClose,
  onSubmit,
}: PaymentModalProps) {
  const [selectedId, setSelectedId] = useState('');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [referenceId, setReferenceId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      const target = invoice ?? availableInvoices[0] ?? null;
      setSelectedId(target?.id ?? '');
      setAmount(target ? String(Math.max(0, getOutstandingAmount(target))) : '');
      setMode('UPI');
      setReferenceId('');
      setError('');
    }
  }, [open, invoice, availableInvoices]);

  if (!open) return null;

  const activeInvoice =
    invoice ?? availableInvoices.find((i) => i.id === selectedId) ?? availableInvoices[0];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeInvoice) return;
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) {
      setError('Payment amount must be greater than ₹0.');
      return;
    }
    onSubmit(activeInvoice.id, num, mode, referenceId.trim() || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold">Record Payment</h2>
            {activeInvoice && (
              <p className="text-xs text-zinc-500">
                {activeInvoice.roomName} • {activeInvoice.tenantName} ({formatMonthLabel(activeInvoice.monthKey)})
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200">
            <X className="h-4 w-4" />
          </button>
        </div>

        {!activeInvoice ? (
          <p className="text-sm text-zinc-500 py-4">No pending invoices available to record payment.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
                {error}
              </div>
            )}

            {!invoice && (
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Select Invoice</label>
                <select
                  value={activeInvoice.id}
                  onChange={(e) => {
                    const next = availableInvoices.find((i) => i.id === e.target.value);
                    setSelectedId(e.target.value);
                    if (next) setAmount(String(getOutstandingAmount(next)));
                  }}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2.5 text-sm"
                >
                  {availableInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.roomName} • {inv.tenantName} — Due {formatINR(getOutstandingAmount(inv))}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3 flex justify-between text-xs tabular-nums">
              <span className="text-zinc-500">Outstanding Balance</span>
              <span className="font-bold text-rose-500">
                {formatINR(getOutstandingAmount(activeInvoice))}
              </span>
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1">Amount Received (₹) *</label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2.5 text-sm font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1">Payment Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {(['UPI', 'Cash', 'Bank Transfer'] as PaymentMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold transition-colors ${
                      mode === m
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1">UTR / Reference ID (Optional)</label>
              <input
                type="text"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="e.g. UPI/6350192831"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Save Payment &amp; Issue Receipt
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
