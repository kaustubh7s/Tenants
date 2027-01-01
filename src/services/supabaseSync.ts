import type {
  AppSettings,
  ExpenseRecord,
  MeterReadingRecord,
  MonthlyInvoice,
  PaymentRecord,
  Property,
  RentFlowState,
  Room,
  Tenant,
} from '../types/domain';
import { createLiveState } from './seed';
import { supabase } from './supabaseClient';

async function ensureOwnerRecord(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;

  const { error } = await supabase.from('owners').upsert({
    id: user.id,
    email: user.email ?? '',
    full_name: (user.user_metadata?.full_name as string | undefined) ?? '',
  });
  if (error) throw new Error(error.message);
  return user.id;
}

export async function loadFromSupabase(): Promise<RentFlowState | null> {
  if (!supabase) return null;
  const ownerId = await ensureOwnerRecord();
  if (!ownerId) return null;

  const [propsRes, roomsRes, tenantsRes, invsRes, paysRes, expsRes, readingsRes, settingsRes] =
    await Promise.all([
      supabase.from('properties').select('*'),
      supabase.from('rooms').select('*'),
      supabase.from('tenants').select('*'),
      supabase.from('monthly_invoices').select('*'),
      supabase.from('payment_records').select('*'),
      supabase.from('expense_records').select('*'),
      supabase.from('meter_readings').select('*'),
      supabase.from('app_settings').select('*').eq('id', ownerId).maybeSingle(),
    ]);

  if (propsRes.error) {
    throw new Error(propsRes.error.message);
  }

  // First-run: seed the 3 empty properties if database is brand new
  if (!propsRes.data || propsRes.data.length === 0) {
    const initial = createLiveState();
    await saveToSupabase(initial);
    return initial;
  }

  const properties: Property[] = propsRes.data.map((r) => ({
    id: r.id,
    name: r.name,
    address: r.address ?? '',
    totalFloors: Number(r.total_floors ?? 1),
    mainMeterNumber: r.main_meter_number ?? '',
    commonAreaElectricityRate: Number(r.common_area_electricity_rate ?? 8),
    hasElectricityMeter: r.has_electricity_meter !== false,
  }));

  const rooms: Room[] = (roomsRes.data ?? []).map((r) => ({
    id: r.id,
    propertyId: r.property_id,
    roomName: r.room_name,
    floor: Number(r.floor ?? 1),
    unitType: r.unit_type,
    baseRent: Number(r.base_rent ?? 0),
    defaultElectricityRate: Number(r.default_electricity_rate ?? 8),
    lastMeterReading: Number(r.last_meter_reading ?? 0),
    status: r.status,
  }));

  const tenants: Tenant[] = (tenantsRes.data ?? []).map((r) => ({
    id: r.id,
    roomId: r.room_id,
    fullName: r.full_name,
    phone: r.phone,
    email: r.email ?? undefined,
    moveInDate: r.move_in_date,
    leaseEndDate: r.lease_end_date,
    rentDueDay: Number(r.rent_due_day ?? 5),
    securityDeposit: Number(r.security_deposit ?? 0),
    idProofType: r.id_proof_type,
    idProofDataUrl: r.id_proof_data_url ?? undefined,
    agreementDataUrl: r.agreement_data_url ?? undefined,
    isActive: Boolean(r.is_active),
  }));

  const rawInvoices: MonthlyInvoice[] = (invsRes.data ?? []).map((r) => ({
    id: r.id,
    monthKey: r.month_key,
    roomId: r.room_id,
    roomName: r.room_name,
    tenantId: r.tenant_id,
    tenantName: r.tenant_name,
    baseRent: Number(r.base_rent ?? 0),
    prevReading: Number(r.prev_reading ?? 0),
    currReading: Number(r.curr_reading ?? 0),
    unitsConsumed: Number(r.units_consumed ?? 0),
    ratePerUnit: Number(r.rate_per_unit ?? 8),
    electricityAmount: Number(r.electricity_amount ?? 0),
    extras: r.extras ?? { water: 0, maintenance: 0, parking: 0, lateFee: 0 },
    carriedForwardDue: Number(r.carried_forward_due ?? 0),
    totalDue: Number(r.total_due ?? 0),
    totalPaid: Number(r.total_paid ?? 0),
    status: r.status,
    createdAt: r.created_at,
  }));

  // Deduplicate invoices by (roomId, monthKey), keeping the one with highest totalPaid
  const invoiceMap = new Map<string, MonthlyInvoice>();
  for (const inv of rawInvoices) {
    const key = `${inv.roomId}_${inv.monthKey}`;
    const existing = invoiceMap.get(key);
    if (!existing || inv.totalPaid > existing.totalPaid) {
      invoiceMap.set(key, inv);
    }
  }
  const invoices = Array.from(invoiceMap.values());

  const payments: PaymentRecord[] = (paysRes.data ?? []).map((r) => ({
    id: r.id,
    invoiceId: r.invoice_id,
    roomName: r.room_name,
    tenantName: r.tenant_name,
    amount: Number(r.amount ?? 0),
    mode: r.mode,
    referenceId: r.reference_id ?? undefined,
    paidAt: r.paid_at,
    receiptNumber: r.receipt_number,
  }));

  const expenses: ExpenseRecord[] = (expsRes.data ?? []).map((r) => ({
    id: r.id,
    propertyId: r.property_id,
    roomId: r.room_id ?? undefined,
    category: r.category,
    amount: Number(r.amount ?? 0),
    description: r.description,
    date: r.date,
  }));

  const meterReadings: MeterReadingRecord[] = (readingsRes.data ?? []).map((r) => ({
    id: r.id,
    roomId: r.room_id,
    roomName: r.room_name,
    tenantName: r.tenant_name ?? '',
    monthKey: r.month_key,
    prevReading: Number(r.prev_reading ?? 0),
    currReading: Number(r.curr_reading ?? 0),
    unitsConsumed: Number(r.units_consumed ?? 0),
    ratePerUnit: Number(r.rate_per_unit ?? 11),
    electricityAmount: Number(r.electricity_amount ?? 0),
    recordedAt: r.recorded_at,
  }));

  const s = settingsRes.data;
  const settings: AppSettings = s
    ? {
        landlordName: s.landlord_name ?? '',
        landlordPhone: s.landlord_phone ?? '',
        landlordUpiId: s.landlord_upi_id ?? '',
        landlordPan: s.landlord_pan ?? '',
        currency: 'INR',
        defaultLateFee: Number(s.default_late_fee ?? 500),
        theme: s.theme === 'dark' ? 'dark' : 'light',
      }
    : createLiveState().settings;

  return { properties, rooms, tenants, invoices, payments, expenses, meterReadings, settings };
}

export async function saveToSupabase(state: RentFlowState): Promise<void> {
  if (!supabase) return;
  const ownerId = await ensureOwnerRecord();
  if (!ownerId) return;

  if (state.properties.length > 0) {
    const { error } = await supabase.from('properties').upsert(
      state.properties.map((p) => ({
        id: p.id,
        owner_id: ownerId,
        name: p.name,
        address: p.address,
        total_floors: p.totalFloors,
        main_meter_number: p.mainMeterNumber,
        common_area_electricity_rate: p.commonAreaElectricityRate,
        has_electricity_meter: p.hasElectricityMeter,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (state.rooms.length > 0) {
    const { error } = await supabase.from('rooms').upsert(
      state.rooms.map((r) => ({
        id: r.id,
        owner_id: ownerId,
        property_id: r.propertyId,
        room_name: r.roomName,
        floor: r.floor,
        unit_type: r.unitType,
        base_rent: r.baseRent,
        default_electricity_rate: r.defaultElectricityRate,
        last_meter_reading: r.lastMeterReading,
        status: r.status,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (state.tenants.length > 0) {
    const { error } = await supabase.from('tenants').upsert(
      state.tenants.map((t) => ({
        id: t.id,
        owner_id: ownerId,
        room_id: t.roomId,
        full_name: t.fullName,
        phone: t.phone,
        email: t.email ?? null,
        move_in_date: t.moveInDate,
        lease_end_date: t.leaseEndDate,
        rent_due_day: t.rentDueDay,
        security_deposit: t.securityDeposit,
        id_proof_type: t.idProofType,
        id_proof_data_url: t.idProofDataUrl ?? null,
        agreement_data_url: t.agreementDataUrl ?? null,
        is_active: t.isActive,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (state.invoices.length > 0) {
    const { error } = await supabase.from('monthly_invoices').upsert(
      state.invoices.map((i) => ({
        id: i.id,
        owner_id: ownerId,
        month_key: i.monthKey,
        room_id: i.roomId,
        room_name: i.roomName,
        tenant_id: i.tenantId,
        tenant_name: i.tenantName,
        base_rent: i.baseRent,
        prev_reading: i.prevReading,
        curr_reading: i.currReading,
        units_consumed: i.unitsConsumed,
        rate_per_unit: i.ratePerUnit,
        electricity_amount: i.electricityAmount,
        extras: i.extras,
        carried_forward_due: i.carriedForwardDue,
        total_due: i.totalDue,
        total_paid: i.totalPaid,
        status: i.status,
        created_at: i.createdAt,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (state.payments.length > 0) {
    const { error } = await supabase.from('payment_records').upsert(
      state.payments.map((p) => ({
        id: p.id,
        owner_id: ownerId,
        invoice_id: p.invoiceId,
        room_name: p.roomName,
        tenant_name: p.tenantName,
        amount: p.amount,
        mode: p.mode,
        reference_id: p.referenceId ?? null,
        paid_at: p.paidAt,
        receipt_number: p.receiptNumber,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (state.expenses.length > 0) {
    const { error } = await supabase.from('expense_records').upsert(
      state.expenses.map((e) => ({
        id: e.id,
        owner_id: ownerId,
        property_id: e.propertyId,
        room_id: e.roomId ?? null,
        category: e.category,
        amount: e.amount,
        description: e.description,
        date: e.date,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (state.meterReadings && state.meterReadings.length > 0) {
    const { error } = await supabase.from('meter_readings').upsert(
      state.meterReadings.map((m) => ({
        id: m.id,
        owner_id: ownerId,
        room_id: m.roomId,
        room_name: m.roomName,
        tenant_name: m.tenantName,
        month_key: m.monthKey,
        prev_reading: m.prevReading,
        curr_reading: m.currReading,
        units_consumed: m.unitsConsumed,
        rate_per_unit: m.ratePerUnit,
        electricity_amount: m.electricityAmount,
        recorded_at: m.recordedAt,
      }))
    );
    if (error) throw new Error(error.message);
  }

  const { error: settingsErr } = await supabase.from('app_settings').upsert({
    id: ownerId,
    owner_id: ownerId,
    landlord_name: state.settings.landlordName,
    landlord_phone: state.settings.landlordPhone,
    landlord_upi_id: state.settings.landlordUpiId,
    landlord_pan: state.settings.landlordPan ?? null,
    currency: state.settings.currency,
    default_late_fee: state.settings.defaultLateFee,
    theme: state.settings.theme,
  });
  if (settingsErr) throw new Error(settingsErr.message);
}

export async function clearSupabaseData(): Promise<void> {
  if (!supabase) return;
  await supabase.from('payment_records').delete().neq('id', '');
  await supabase.from('meter_readings').delete().neq('id', '');
  await supabase.from('monthly_invoices').delete().neq('id', '');
  await supabase.from('expense_records').delete().neq('id', '');
  await supabase.from('tenants').delete().neq('id', '');
  await supabase.from('rooms').delete().neq('id', '');
  await supabase.from('properties').delete().neq('id', '');
  const fresh = createLiveState();
  await saveToSupabase(fresh);
}
