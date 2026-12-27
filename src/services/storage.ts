import type { RentFlowState } from '../types/domain';
import { createLiveState } from './seed';

const STORAGE_KEY = 'rentflow_live_v1';

export interface RentFlowRepository {
  load(): RentFlowState;
  save(state: RentFlowState): void;
  clearAll(): RentFlowState;
}

export const localRepository: RentFlowRepository = {
  load(): RentFlowState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createLiveState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(raw) as RentFlowState;
      if (!parsed || !Array.isArray(parsed.properties) || !Array.isArray(parsed.rooms)) {
        const initial = createLiveState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      return parsed;
    } catch {
      return createLiveState();
    }
  },

  save(state: RentFlowState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded or unavailable
    }
  },

  clearAll(): RentFlowState {
    const empty = createLiveState();
    this.save(empty);
    return empty;
  },
};

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportPaymentsToCsv(state: RentFlowState): void {
  const header = ['Date', 'Receipt #', 'Room Name', 'Tenant Name', 'Mode', 'Reference ID', 'Amount (INR)'];
  const rows = state.payments.map((p) => [
    p.paidAt.slice(0, 10),
    p.receiptNumber,
    `"${p.roomName.replace(/"/g, '""')}"`,
    `"${p.tenantName.replace(/"/g, '""')}"`,
    p.mode,
    `"${(p.referenceId ?? '').replace(/"/g, '""')}"`,
    p.amount.toString(),
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  downloadFile(`rentflow-ledger-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8;');
}

export function exportInvoicesToCsv(state: RentFlowState): void {
  const header = [
    'Month',
    'Room Name',
    'Tenant Name',
    'Base Rent',
    'Prev Reading',
    'Curr Reading',
    'Units',
    'Electricity',
    'Extras',
    'Carried Forward',
    'Total Due',
    'Total Paid',
    'Status',
  ];
  const rows = state.invoices.map((inv) => {
    const extras = inv.extras.water + inv.extras.maintenance + inv.extras.parking + inv.extras.lateFee;
    return [
      inv.monthKey,
      `"${inv.roomName.replace(/"/g, '""')}"`,
      `"${inv.tenantName.replace(/"/g, '""')}"`,
      inv.baseRent,
      inv.prevReading,
      inv.currReading,
      inv.unitsConsumed,
      inv.electricityAmount,
      extras,
      inv.carriedForwardDue,
      inv.totalDue,
      inv.totalPaid,
      inv.status,
    ].join(',');
  });
  const csv = [header.join(','), ...rows.map((r) => r)].join('\n');
  downloadFile(`rentflow-invoices-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8;');
}
