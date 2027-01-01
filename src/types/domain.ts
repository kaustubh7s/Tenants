export type UnitType = 'Residential' | 'Commercial' | 'PG';
export type RoomStatus = 'Occupied' | 'Vacant';
export type InvoiceStatus = 'Paid' | 'Partial' | 'Overdue' | 'Upcoming';
export type PaymentMode = 'UPI' | 'Cash' | 'Bank Transfer';
export type ExpenseCategory = 'Repair' | 'Plumbing' | 'Cleaning' | 'Main Meter' | 'Tax' | 'Other';
export type IdProofType = 'Aadhaar' | 'PAN' | 'Passport' | 'Driving License' | 'Other';

export interface Property {
  id: string;
  name: string;
  address: string;
  totalFloors: number;
  mainMeterNumber: string;
  commonAreaElectricityRate: number;
  hasElectricityMeter: boolean;
}

export interface Room {
  id: string;
  propertyId: string;
  roomName: string;
  floor: number;
  unitType: UnitType;
  baseRent: number;
  defaultElectricityRate: number;
  lastMeterReading: number;
  status: RoomStatus;
}

export interface Tenant {
  id: string;
  roomId: string;
  fullName: string;
  phone: string;
  email?: string;
  moveInDate: string; // YYYY-MM-DD
  leaseEndDate: string; // YYYY-MM-DD
  rentDueDay: number; // 1-28
  securityDeposit: number;
  idProofType: IdProofType;
  idProofDataUrl?: string;
  agreementDataUrl?: string;
  isActive: boolean;
}

export interface InvoiceExtras {
  water: number;
  maintenance: number;
  parking: number;
  lateFee: number;
}

export interface MonthlyInvoice {
  id: string;
  monthKey: string; // YYYY-MM
  roomId: string;
  roomName: string;
  tenantId: string;
  tenantName: string;
  baseRent: number;
  prevReading: number;
  currReading: number;
  unitsConsumed: number;
  ratePerUnit: number;
  electricityAmount: number;
  extras: InvoiceExtras;
  carriedForwardDue: number;
  totalDue: number;
  totalPaid: number;
  status: InvoiceStatus;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  roomName: string;
  tenantName: string;
  amount: number;
  mode: PaymentMode;
  referenceId?: string;
  paidAt: string; // ISO string
  receiptNumber: string; // RF-2026-0001
}

export interface ExpenseRecord {
  id: string;
  propertyId: string;
  roomId?: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  date: string; // YYYY-MM-DD
}

export interface MeterReadingRecord {
  id: string;
  roomId: string;
  roomName: string;
  tenantName: string;
  monthKey: string;
  prevReading: number;
  currReading: number;
  unitsConsumed: number;
  ratePerUnit: number;
  electricityAmount: number;
  recordedAt: string; // ISO string
}

export interface AppSettings {
  landlordName: string;
  landlordPhone: string;
  landlordUpiId: string;
  landlordPan?: string;
  currency: 'INR';
  defaultLateFee: number;
  theme: 'dark' | 'light';
}

export interface RentFlowState {
  properties: Property[];
  rooms: Room[];
  tenants: Tenant[];
  invoices: MonthlyInvoice[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  meterReadings?: MeterReadingRecord[];
  settings: AppSettings;
}

export type NavTab = 'dashboard' | 'rooms' | 'billing' | 'reports';
