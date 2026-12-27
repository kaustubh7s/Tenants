import type { AppSettings, InvoiceStatus, MonthlyInvoice } from '../types/domain';

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-IN').format(abs);
  return rounded < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getNextMonthKey(monthKey = getCurrentMonthKey()): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getMonthOptions(): string[] {
  const curr = getCurrentMonthKey();
  const next = getNextMonthKey(curr);
  return [next, ...getRecentMonthKeys(5, curr).reverse()];
}

export function formatShortDueDate(monthKey: string, dueDay: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return '';
  const maxDay = new Date(y, m, 0).getDate();
  const clamped = Math.min(Math.max(1, dueDay), maxDay);
  const d = new Date(y, m - 1, clamped);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function isDueDatePassed(monthKey: string, dueDay: number): boolean {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return true;
  const maxDay = new Date(y, m, 0).getDate();
  const clamped = Math.min(Math.max(1, dueDay), maxDay);
  const dueDate = new Date(y, m - 1, clamped);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);
  return today.getTime() > dueDate.getTime();
}

export function getRecentMonthKeys(count: number, endMonthKey = getCurrentMonthKey()): string[] {
  const [y, m] = endMonthKey.split('-').map(Number);
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return keys;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function computeInvoiceStatus(
  totalDue: number,
  totalPaid: number,
  monthKey?: string,
  rentDueDay = 5
): InvoiceStatus {
  if (totalPaid >= totalDue && totalDue > 0) return 'Paid';
  if (totalDue === 0) return 'Paid';
  if (totalPaid > 0 && totalPaid < totalDue) return 'Partial';
  if (monthKey && !isDueDatePassed(monthKey, rentDueDay)) {
    return 'Upcoming';
  }
  return 'Overdue';
}

export function getInvoiceExtrasTotal(invoice: MonthlyInvoice): number {
  const { water, maintenance, parking, lateFee } = invoice.extras;
  return water + maintenance + parking + lateFee;
}

export function getOutstandingAmount(invoice: MonthlyInvoice): number {
  return Math.max(0, invoice.totalDue - invoice.totalPaid);
}

export function sanitizePhoneForWa(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith('91') && digits.length === 12) return digits;
  return digits;
}

export function buildUpiUri(upiId: string, name: string, amount: number, note: string): string {
  const params = new URLSearchParams({
    pa: upiId,
    pn: name,
    am: Math.max(0, Math.round(amount)).toString(),
    cu: 'INR',
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}

export function buildWhatsAppInvoiceLink(
  phone: string,
  invoice: MonthlyInvoice,
  settings: AppSettings
): string {
  const waPhone = sanitizePhoneForWa(phone);
  const outstanding = getOutstandingAmount(invoice);
  const extrasTotal = getInvoiceExtrasTotal(invoice);
  const monthLabel = formatMonthLabel(invoice.monthKey);

  const lines = [
    `*RentFlow Pro — Rent & Utility Statement (${monthLabel})*`,
    `Unit: *${invoice.roomName}*`,
    `Tenant: *${invoice.tenantName}*`,
    ``,
    `• Base Rent: ${formatINR(invoice.baseRent)}`,
    `• Electricity: ${invoice.prevReading} → ${invoice.currReading} = ${invoice.unitsConsumed} units × ${formatINR(invoice.ratePerUnit)} = ${formatINR(invoice.electricityAmount)}`,
  ];

  if (extrasTotal > 0) {
    lines.push(`• Extras (Water/Maint/Parking/Late): ${formatINR(extrasTotal)}`);
  }
  if (invoice.carriedForwardDue > 0) {
    lines.push(`• Carried Forward Due: ${formatINR(invoice.carriedForwardDue)}`);
  }
  if (invoice.totalPaid > 0) {
    lines.push(`• Paid So Far: ${formatINR(invoice.totalPaid)}`);
  }

  lines.push(``);
  lines.push(`*Total Balance Due: ${formatINR(outstanding)}*`);
  lines.push(``);
  if (settings.landlordUpiId) {
    lines.push(`Pay via UPI: \`${settings.landlordUpiId}\` (${settings.landlordName})`);
  }
  lines.push(`Thank you!`);

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function daysUntilDate(dateStr: string): number {
  const target = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function nextReceiptNumber(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(existingCount + 1).padStart(4, '0');
  return `RF-${year}-${seq}`;
}

export function shortTenantName(fullName: string): string {
  const clean = fullName.replace(/\s*\(.*?\)\s*/g, '').trim();
  const parts = clean.split(/\s+/);
  if (parts.length <= 1) return clean;
  return `${parts[0]} ${parts[1][0]}.`;
}
