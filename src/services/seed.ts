import type {
  ExpenseRecord,
  MonthlyInvoice,
  PaymentRecord,
  Property,
  RentFlowState,
  Room,
  Tenant,
} from '../types/domain';
import { computeInvoiceStatus, getCurrentMonthKey, getNextMonthKey, getPreviousMonthKey } from '../utils/format';

export function createSeedData(): RentFlowState {
  const mNext = getNextMonthKey(getCurrentMonthKey());
  const m0 = getCurrentMonthKey();
  const m1 = getPreviousMonthKey(m0);
  const m2 = getPreviousMonthKey(m1);
  const m3 = getPreviousMonthKey(m2);

  const now = new Date();
  const in12Days = new Date(now.getTime() + 12 * 86400000).toISOString().slice(0, 10);
  const in24Days = new Date(now.getTime() + 24 * 86400000).toISOString().slice(0, 10);

  const properties: Property[] = [
    {
      id: 'prop_skyline',
      name: 'Skyline Residency',
      address: '42 Indiranagar 2nd Stage, Bengaluru',
      totalFloors: 2,
      mainMeterNumber: 'BESCOM-8841209',
      commonAreaElectricityRate: 8,
    },
    {
      id: 'prop_greenview',
      name: 'Greenview Heights',
      address: '15 Koramangala 4th Block, Bengaluru',
      totalFloors: 2,
      mainMeterNumber: 'BESCOM-7731902',
      commonAreaElectricityRate: 9,
    },
    {
      id: 'prop_metro',
      name: 'Metro Arcade',
      address: '18 MG Road Commercial Complex, Bengaluru',
      totalFloors: 1,
      mainMeterNumber: 'BESCOM-5529014',
      commonAreaElectricityRate: 11,
    },
  ];

  const rooms: Room[] = [
    // Property 1: Skyline Residency
    { id: 'r101', propertyId: 'prop_skyline', roomName: 'Room 101', floor: 1, unitType: 'Residential', baseRent: 14500, defaultElectricityRate: 8, lastMeterReading: 4280, status: 'Occupied' },
    { id: 'r102', propertyId: 'prop_skyline', roomName: 'Room 102', floor: 1, unitType: 'Residential', baseRent: 13500, defaultElectricityRate: 8, lastMeterReading: 3190, status: 'Occupied' },
    { id: 'r103', propertyId: 'prop_skyline', roomName: 'Room 103', floor: 1, unitType: 'Residential', baseRent: 14000, defaultElectricityRate: 8, lastMeterReading: 2810, status: 'Occupied' },
    { id: 'r104', propertyId: 'prop_skyline', roomName: 'Room 104', floor: 1, unitType: 'PG', baseRent: 9500, defaultElectricityRate: 9, lastMeterReading: 1940, status: 'Occupied' },
    { id: 'r105', propertyId: 'prop_skyline', roomName: 'Room 105', floor: 1, unitType: 'PG', baseRent: 9500, defaultElectricityRate: 9, lastMeterReading: 1620, status: 'Vacant' },
    { id: 'r106', propertyId: 'prop_skyline', roomName: 'Room 106', floor: 1, unitType: 'Residential', baseRent: 15000, defaultElectricityRate: 8, lastMeterReading: 3510, status: 'Occupied' },

    // Property 2: Greenview Heights
    { id: 'r201', propertyId: 'prop_greenview', roomName: 'Room 201', floor: 2, unitType: 'Residential', baseRent: 16500, defaultElectricityRate: 8, lastMeterReading: 5610, status: 'Occupied' },
    { id: 'r202', propertyId: 'prop_greenview', roomName: 'Room 202', floor: 2, unitType: 'Residential', baseRent: 16000, defaultElectricityRate: 8, lastMeterReading: 4120, status: 'Occupied' },
    { id: 'r203', propertyId: 'prop_greenview', roomName: 'Room 203', floor: 2, unitType: 'PG', baseRent: 10000, defaultElectricityRate: 9, lastMeterReading: 2240, status: 'Vacant' },
    { id: 'r204', propertyId: 'prop_greenview', roomName: 'Room 204', floor: 2, unitType: 'Residential', baseRent: 17500, defaultElectricityRate: 8, lastMeterReading: 4980, status: 'Occupied' },
    { id: 'r205', propertyId: 'prop_greenview', roomName: 'Room 205', floor: 2, unitType: 'Residential', baseRent: 15500, defaultElectricityRate: 8, lastMeterReading: 3740, status: 'Occupied' },
    { id: 'r206', propertyId: 'prop_greenview', roomName: 'Room 206', floor: 2, unitType: 'PG', baseRent: 10500, defaultElectricityRate: 9, lastMeterReading: 2560, status: 'Occupied' },

    // Property 3: Metro Arcade
    { id: 'r_shop_a', propertyId: 'prop_metro', roomName: 'Shop A', floor: 0, unitType: 'Commercial', baseRent: 32000, defaultElectricityRate: 11, lastMeterReading: 9150, status: 'Occupied' },
    { id: 'r_shop_b', propertyId: 'prop_metro', roomName: 'Shop B', floor: 0, unitType: 'Commercial', baseRent: 30000, defaultElectricityRate: 11, lastMeterReading: 7820, status: 'Occupied' },
    { id: 'r_shop_c', propertyId: 'prop_metro', roomName: 'Shop C', floor: 0, unitType: 'Commercial', baseRent: 28000, defaultElectricityRate: 11, lastMeterReading: 4100, status: 'Vacant' },
  ];

  const tenants: Tenant[] = [
    { id: 't1', roomId: 'r101', fullName: 'Rahul Sharma', phone: '9845011223', email: 'rahul.sharma@example.in', moveInDate: '2025-04-01', leaseEndDate: '2027-03-31', rentDueDay: 5, securityDeposit: 45000, idProofType: 'Aadhaar', isActive: true },
    { id: 't2', roomId: 'r102', fullName: 'Priya Patel', phone: '9880123456', email: 'priya.patel@example.in', moveInDate: '2025-06-15', leaseEndDate: in12Days, rentDueDay: 15, securityDeposit: 40000, idProofType: 'PAN', isActive: true },
    { id: 't3', roomId: 'r103', fullName: 'Karan Mehta', phone: '9845022334', moveInDate: '2025-08-01', leaseEndDate: '2027-07-31', rentDueDay: 1, securityDeposit: 42000, idProofType: 'Aadhaar', isActive: true },
    { id: 't4', roomId: 'r104', fullName: 'Deepak Rao', phone: '9900112233', moveInDate: '2025-09-01', leaseEndDate: '2027-08-31', rentDueDay: 10, securityDeposit: 25000, idProofType: 'Aadhaar', isActive: true },
    { id: 't5', roomId: 'r106', fullName: 'Meera Iyer', phone: '9886044556', moveInDate: '2025-05-10', leaseEndDate: '2027-05-09', rentDueDay: 10, securityDeposit: 45000, idProofType: 'PAN', isActive: true },
    { id: 't6', roomId: 'r201', fullName: 'Amit Verma', phone: '9740098765', moveInDate: '2025-01-10', leaseEndDate: '2027-01-09', rentDueDay: 20, securityDeposit: 50000, idProofType: 'Aadhaar', isActive: true },
    { id: 't7', roomId: 'r202', fullName: 'Sneha Nair', phone: '9900234567', moveInDate: '2025-02-01', leaseEndDate: in24Days, rentDueDay: 7, securityDeposit: 48000, idProofType: 'Passport', isActive: true },
    { id: 't8', roomId: 'r204', fullName: 'Arjun Reddy', phone: '9845177889', moveInDate: '2025-03-15', leaseEndDate: '2027-03-14', rentDueDay: 15, securityDeposit: 52000, idProofType: 'PAN', isActive: true },
    { id: 't9', roomId: 'r205', fullName: 'Neha Joshi', phone: '9880556677', moveInDate: '2025-07-28', leaseEndDate: '2027-06-30', rentDueDay: 28, securityDeposit: 46000, idProofType: 'Aadhaar', isActive: true },
    { id: 't10', roomId: 'r206', fullName: 'Siddharth Roy', phone: '9741233445', moveInDate: '2025-10-01', leaseEndDate: '2027-09-30', rentDueDay: 5, securityDeposit: 30000, idProofType: 'Driving License', isActive: true },
    { id: 't11', roomId: 'r_shop_a', fullName: 'Vikram Singh (Apex)', phone: '9845566778', moveInDate: '2024-08-03', leaseEndDate: '2027-07-31', rentDueDay: 3, securityDeposit: 100000, idProofType: 'PAN', isActive: true },
    { id: 't12', roomId: 'r_shop_b', fullName: 'Ananya Desai (Brew)', phone: '9820445566', moveInDate: '2025-03-30', leaseEndDate: '2027-02-28', rentDueDay: 30, securityDeposit: 90000, idProofType: 'Driving License', isActive: true },
  ];

  const makeInv = (
    id: string,
    monthKey: string,
    room: Room,
    tenant: Tenant,
    units: number,
    paidRatio: 'full' | 'partial' | 'none',
    carriedForward = 0
  ): MonthlyInvoice => {
    const elec = units * room.defaultElectricityRate;
    const extras = { water: room.unitType === 'Commercial' ? 0 : 300, maintenance: 500, parking: 0, lateFee: 0 };
    const totalDue = room.baseRent + elec + extras.water + extras.maintenance + carriedForward;
    const totalPaid =
      paidRatio === 'full' ? totalDue : paidRatio === 'partial' ? Math.round(totalDue * 0.55) : 0;
    const status = computeInvoiceStatus(totalDue, totalPaid, monthKey, tenant.rentDueDay);
    return {
      id,
      monthKey,
      roomId: room.id,
      roomName: room.roomName,
      tenantId: tenant.id,
      tenantName: tenant.fullName,
      baseRent: room.baseRent,
      prevReading: room.lastMeterReading - units,
      currReading: room.lastMeterReading,
      unitsConsumed: units,
      ratePerUnit: room.defaultElectricityRate,
      electricityAmount: elec,
      extras,
      carriedForwardDue: carriedForward,
      totalDue,
      totalPaid,
      status,
      createdAt: `${monthKey}-02T09:00:00.000Z`,
    };
  };

  const invoices: MonthlyInvoice[] = [
    // Next Month (Jan 2027) Upcoming Rent Schedule (1st–31st)
    makeInv('inv_next_1', mNext, rooms[0], tenants[0], 0, 'none'),
    makeInv('inv_next_2', mNext, rooms[1], tenants[1], 0, 'none'),
    makeInv('inv_next_3', mNext, rooms[2], tenants[2], 0, 'none'),
    makeInv('inv_next_4', mNext, rooms[3], tenants[3], 0, 'none'),
    makeInv('inv_next_5', mNext, rooms[5], tenants[4], 0, 'none'),
    makeInv('inv_next_6', mNext, rooms[6], tenants[5], 0, 'none'),
    makeInv('inv_next_7', mNext, rooms[7], tenants[6], 0, 'none'),
    makeInv('inv_next_8', mNext, rooms[9], tenants[7], 0, 'none'),
    makeInv('inv_next_9', mNext, rooms[10], tenants[8], 0, 'none'),
    makeInv('inv_next_10', mNext, rooms[11], tenants[9], 0, 'none'),
    makeInv('inv_next_11', mNext, rooms[12], tenants[10], 0, 'none'),
    makeInv('inv_next_12', mNext, rooms[13], tenants[11], 0, 'none'),

    makeInv('inv_m0_1', m0, rooms[0], tenants[0], 130, 'full'),
    makeInv('inv_m0_2', m0, rooms[1], tenants[1], 115, 'partial'),
    makeInv('inv_m0_3', m0, rooms[2], tenants[2], 125, 'full'),
    makeInv('inv_m0_4', m0, rooms[3], tenants[3], 90, 'full'),
    makeInv('inv_m0_5', m0, rooms[5], tenants[4], 140, 'partial'),
    makeInv('inv_m0_6', m0, rooms[6], tenants[5], 170, 'none', 2500),
    makeInv('inv_m0_7', m0, rooms[7], tenants[6], 150, 'full'),
    makeInv('inv_m0_8', m0, rooms[9], tenants[7], 165, 'full'),
    makeInv('inv_m0_9', m0, rooms[10], tenants[8], 135, 'none'),
    makeInv('inv_m0_10', m0, rooms[11], tenants[9], 95, 'full'),
    makeInv('inv_m0_11', m0, rooms[12], tenants[10], 320, 'full'),
    makeInv('inv_m0_12', m0, rooms[13], tenants[11], 290, 'none'),

    makeInv('inv_m1_1', m1, rooms[0], tenants[0], 120, 'full'),
    makeInv('inv_m1_2', m1, rooms[1], tenants[1], 110, 'full'),
    makeInv('inv_m1_6', m1, rooms[6], tenants[5], 155, 'partial'),
    makeInv('inv_m1_7', m1, rooms[7], tenants[6], 145, 'full'),
    makeInv('inv_m1_11', m1, rooms[12], tenants[10], 310, 'full'),
    makeInv('inv_m1_12', m1, rooms[13], tenants[11], 280, 'full'),

    makeInv('inv_m2_1', m2, rooms[0], tenants[0], 115, 'full'),
    makeInv('inv_m2_7', m2, rooms[7], tenants[6], 140, 'full'),
    makeInv('inv_m2_11', m2, rooms[12], tenants[10], 300, 'full'),
    makeInv('inv_m2_12', m2, rooms[13], tenants[11], 270, 'full'),

    makeInv('inv_m3_1', m3, rooms[0], tenants[0], 125, 'full'),
    makeInv('inv_m3_11', m3, rooms[12], tenants[10], 295, 'full'),
  ];

  const payments: PaymentRecord[] = invoices
    .filter((i) => i.totalPaid > 0 && i.monthKey === m0)
    .map((inv, idx) => ({
      id: `pay_seed_${idx + 1}`,
      invoiceId: inv.id,
      roomName: inv.roomName,
      tenantName: inv.tenantName,
      amount: inv.totalPaid,
      mode: idx % 2 === 0 ? 'UPI' : 'Bank Transfer',
      referenceId: idx % 2 === 0 ? `UPI/63490${100 + idx}` : `IMPS/HDFC${800 + idx}`,
      paidAt: `${m0}-0${Math.min(9, idx + 2)}T11:15:00.000Z`,
      receiptNumber: `RF-2026-00${String(idx + 1).padStart(2, '0')}`,
    }));

  const expenses: ExpenseRecord[] = [
    { id: 'exp_1', propertyId: 'prop_skyline', category: 'Main Meter', amount: 6400, description: 'Skyline Main Building Meter', date: `${m0}-08` },
    { id: 'exp_2', propertyId: 'prop_greenview', category: 'Main Meter', amount: 5800, description: 'Greenview Main Meter', date: `${m0}-08` },
    { id: 'exp_3', propertyId: 'prop_metro', category: 'Main Meter', amount: 7800, description: 'Metro Arcade Main Meter', date: `${m0}-09` },
    { id: 'exp_4', propertyId: 'prop_skyline', roomId: 'r105', category: 'Plumbing', amount: 2200, description: 'Mixer valve replacement (Room 105)', date: `${m0}-11` },
    { id: 'exp_5', propertyId: 'prop_greenview', category: 'Cleaning', amount: 3500, description: 'Common area housekeeping', date: `${m0}-12` },
  ];

  return {
    properties,
    rooms,
    tenants,
    invoices,
    payments,
    expenses,
    settings: {
      landlordName: 'Arjun Mehta',
      landlordPhone: '9845000111',
      landlordUpiId: 'arjun.mehta@okhdfcbank',
      landlordPan: 'ABCDE1234F',
      currency: 'INR',
      defaultLateFee: 500,
      theme: 'light',
    },
  };
}
