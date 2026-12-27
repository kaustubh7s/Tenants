import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { IdProofType, Room, Tenant } from '../../types/domain';
import { formatINR, generateId } from '../../utils/format';

interface AssignTenantModalProps {
  open: boolean;
  vacantRooms: Room[];
  initialRoom: Room | null;
  activeMonthLabel: string;
  onClose: () => void;
  onSubmit: (tenant: Tenant, roomId: string, alreadyPaidThisMonth: boolean) => void;
}

export function AssignTenantModal({
  open,
  vacantRooms,
  initialRoom,
  activeMonthLabel,
  onClose,
  onSubmit,
}: AssignTenantModalProps) {
  const [roomId, setRoomId] = useState(initialRoom?.id ?? vacantRooms[0]?.id ?? '');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [moveInDate, setMoveInDate] = useState(new Date().toISOString().slice(0, 10));
  const [leaseEndDate, setLeaseEndDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [rentDueDay, setRentDueDay] = useState('5');
  const [securityDeposit, setSecurityDeposit] = useState('50000');
  const [idProofType, setIdProofType] = useState<IdProofType>('Aadhaar');
  const [alreadyPaid, setAlreadyPaid] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const selectedRoomId = initialRoom?.id || roomId || vacantRooms[0]?.id || '';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRoomId) {
      setError('Please select a vacant room.');
      return;
    }
    if (!fullName.trim() || !phone.trim()) {
      setError('Tenant Name and Phone are required.');
      return;
    }
    const deposit = Number(securityDeposit);
    if (Number.isNaN(deposit) || deposit < 0) {
      setError('Security deposit cannot be negative.');
      return;
    }
    const dueDay = Math.min(28, Math.max(1, Number(rentDueDay) || 5));

    onSubmit(
      {
        id: generateId('ten'),
        roomId: selectedRoomId,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        moveInDate,
        leaseEndDate,
        rentDueDay: dueDay,
        securityDeposit: deposit,
        idProofType,
        isActive: true,
      },
      selectedRoomId,
      alreadyPaid
    );
    setFullName('');
    setPhone('');
    setEmail('');
    setAlreadyPaid(false);
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold">Assign Tenant</h2>
            <p className="text-xs text-zinc-500">Onboard tenant &amp; activate monthly billing</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200">
            <X className="h-4 w-4" />
          </button>
        </div>

        {vacantRooms.length === 0 && !initialRoom ? (
          <p className="text-sm text-zinc-500 py-4">
            All rooms are currently occupied. Add a new room first to assign a tenant.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs text-zinc-500 mb-1">Unit / Room</label>
              <select
                value={selectedRoomId}
                disabled={Boolean(initialRoom)}
                onChange={(e) => setRoomId(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2.5 text-sm"
              >
                {(initialRoom ? [initialRoom] : vacantRooms).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.roomName} — {formatINR(r.baseRent)}/mo
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Tenant Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rohan Kulkarni"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Phone (10-digit) *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9845012345"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Move-In Date</label>
                <input
                  type="date"
                  value={moveInDate}
                  onChange={(e) => setMoveInDate(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Lease End Date</label>
                <input
                  type="date"
                  value={leaseEndDate}
                  onChange={(e) => setLeaseEndDate(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Deposit (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={securityDeposit}
                  onChange={(e) => setSecurityDeposit(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Due Day (1-28)</label>
                <input
                  type="number"
                  min="1"
                  max="28"
                  value={rentDueDay}
                  onChange={(e) => setRentDueDay(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">ID Proof</label>
                <select
                  value={idProofType}
                  onChange={(e) => setIdProofType(e.target.value as IdProofType)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-2 text-sm"
                >
                  <option value="Aadhaar">Aadhaar</option>
                  <option value="PAN">PAN</option>
                  <option value="Passport">Passport</option>
                  <option value="Driving License">Driving License</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 cursor-pointer">
              <input
                type="checkbox"
                checked={alreadyPaid}
                onChange={(e) => setAlreadyPaid(e.target.checked)}
                className="accent-emerald-500 h-4 w-4"
              />
              <span>Already paid rent for {activeMonthLabel} (don&apos;t mark pending)</span>
            </label>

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
                Assign Tenant
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
