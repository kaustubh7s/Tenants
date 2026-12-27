import { Printer, X, ExternalLink } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { AppSettings, MonthlyInvoice, PaymentRecord } from '../../types/domain';
import {
  buildUpiUri,
  formatDate,
  formatINR,
  formatMonthLabel,
  getInvoiceExtrasTotal,
  getOutstandingAmount,
} from '../../utils/format';

interface InvoiceReceiptModalProps {
  open: boolean;
  invoice: MonthlyInvoice | null;
  payment?: PaymentRecord | null;
  settings: AppSettings;
  onClose: () => void;
}

export function InvoiceReceiptModal({
  open,
  invoice,
  payment,
  settings,
  onClose,
}: InvoiceReceiptModalProps) {
  if (!open || !invoice) return null;

  const outstanding = getOutstandingAmount(invoice);
  const extras = getInvoiceExtrasTotal(invoice);
  const upiAmount = outstanding > 0 ? outstanding : invoice.totalDue;
  const upiUri = settings.landlordUpiId
    ? buildUpiUri(
        settings.landlordUpiId,
        settings.landlordName,
        upiAmount,
        `${invoice.roomName} ${formatMonthLabel(invoice.monthKey)}`
      )
    : '';

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden">
        {/* Top Action Bar (Hidden in Print) */}
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5 py-3 no-print">
          <span className="text-sm font-semibold">
            {invoice.roomName} • {invoice.tenantName}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div id="printable-receipt" className="p-6 space-y-5 text-sm">
          <div className="flex items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <div>
              <div className="text-lg font-bold tracking-tight">RentFlow Pro — Rent Receipt</div>
              <div className="text-xs text-zinc-500 mt-0.5">
                Landlord: {settings.landlordName} {settings.landlordPhone ? `• ${settings.landlordPhone}` : ''}
              </div>
              {settings.landlordPan && (
                <div className="text-xs text-zinc-500">
                  Landlord PAN (HRA): <span className="font-mono font-medium">{settings.landlordPan}</span>
                </div>
              )}
            </div>
            <div className="text-right text-xs">
              <div className="font-mono font-semibold">
                {payment?.receiptNumber ?? `INV-${invoice.monthKey}`}
              </div>
              <div className="text-zinc-500 mt-0.5">
                Date: {formatDate(payment?.paidAt ?? invoice.createdAt)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3.5 text-xs">
            <div>
              <div className="text-zinc-500">Unit / Room</div>
              <div className="font-bold text-sm mt-0.5">{invoice.roomName}</div>
            </div>
            <div>
              <div className="text-zinc-500">Tenant Name</div>
              <div className="font-bold text-sm mt-0.5">{invoice.tenantName}</div>
            </div>
            <div>
              <div className="text-zinc-500">Billing Period</div>
              <div className="font-medium mt-0.5">{formatMonthLabel(invoice.monthKey)}</div>
            </div>
            <div>
              <div className="text-zinc-500">Payment Mode</div>
              <div className="font-medium mt-0.5">{payment?.mode ?? invoice.status}</div>
            </div>
          </div>

          {/* Itemized Table */}
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 text-left">
                <th className="py-2 font-medium">Description</th>
                <th className="py-2 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 tabular-nums">
              <tr>
                <td className="py-2.5">Monthly Base Rent</td>
                <td className="py-2.5 text-right font-medium">{formatINR(invoice.baseRent)}</td>
              </tr>
              <tr>
                <td className="py-2.5">
                  Electricity ({invoice.prevReading} → {invoice.currReading} = {invoice.unitsConsumed} units ×{' '}
                  {formatINR(invoice.ratePerUnit)})
                </td>
                <td className="py-2.5 text-right font-medium">{formatINR(invoice.electricityAmount)}</td>
              </tr>
              {extras > 0 && (
                <tr>
                  <td className="py-2.5">Water, Maintenance, Parking &amp; Late Fee</td>
                  <td className="py-2.5 text-right font-medium">{formatINR(extras)}</td>
                </tr>
              )}
              {invoice.carriedForwardDue > 0 && (
                <tr>
                  <td className="py-2.5">Previous Carried-Forward Balance</td>
                  <td className="py-2.5 text-right font-medium">{formatINR(invoice.carriedForwardDue)}</td>
                </tr>
              )}
            </tbody>
            <tfoot className="border-t-2 border-zinc-200 dark:border-zinc-800 tabular-nums">
              <tr>
                <td className="pt-3 font-bold">Total Invoice Amount</td>
                <td className="pt-3 text-right font-bold">{formatINR(invoice.totalDue)}</td>
              </tr>
              <tr>
                <td className="py-1 text-emerald-500 font-semibold">Total Paid</td>
                <td className="py-1 text-right text-emerald-500 font-semibold">
                  {formatINR(invoice.totalPaid)}
                </td>
              </tr>
              {outstanding > 0 && (
                <tr>
                  <td className="py-1 text-rose-500 font-bold">Balance Due</td>
                  <td className="py-1 text-right text-rose-500 font-bold">{formatINR(outstanding)}</td>
                </tr>
              )}
            </tfoot>
          </table>

          {/* Dynamic UPI QR Section */}
          {settings.landlordUpiId && outstanding > 0 && (
            <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4">
              <div className="rounded-xl bg-white p-2 shrink-0">
                <QRCodeSVG value={upiUri} size={96} />
              </div>
              <div className="text-center sm:text-left space-y-1">
                <div className="text-xs font-semibold">Scan &amp; Pay Exact Balance via UPI</div>
                <div className="text-xs text-zinc-500">
                  UPI ID: <span className="font-mono">{settings.landlordUpiId}</span>
                </div>
                <div className="text-xs font-bold tabular-nums text-emerald-500">
                  Amount: {formatINR(outstanding)}
                </div>
                <a
                  href={upiUri}
                  className="inline-flex items-center gap-1 text-xs text-emerald-500 hover:underline pt-1 no-print"
                >
                  <span>Open UPI App</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
