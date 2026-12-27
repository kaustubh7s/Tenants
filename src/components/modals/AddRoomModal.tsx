import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Property, Room, UnitType } from '../../types/domain';
import { generateId } from '../../utils/format';

interface AddRoomModalProps {
  open: boolean;
  properties: Property[];
  onClose: () => void;
  onAddRoom: (room: Room) => void;
}

export function AddRoomModal({ open, properties, onClose, onAddRoom }: AddRoomModalProps) {
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? '');
  const [roomName, setRoomName] = useState('');
  const [floor, setFloor] = useState('1');
  const [unitType, setUnitType] = useState<UnitType>('Residential');
  const [baseRent, setBaseRent] = useState('18000');
  const [rate, setRate] = useState('11');
  const [lastReading, setLastReading] = useState('0');
  const [error, setError] = useState('');

  if (!open) return null;

  const selectedPropId = propertyId || properties[0]?.id || '';
  const selectedProp = properties.find((p) => p.id === selectedPropId);
  const showMeterFields = selectedProp?.hasElectricityMeter ?? true;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const rent = Number(baseRent);
    const elecRate = Number(rate);
    const meter = Number(lastReading);
    if (!roomName.trim()) {
      setError('Room Name is required (e.g., Room 302, Shop C).');
      return;
    }
    if (rent < 0 || elecRate < 0 || meter < 0) {
      setError('Rent, rate, and meter reading cannot be negative.');
      return;
    }

    onAddRoom({
      id: generateId('room'),
      propertyId: selectedPropId,
      roomName: roomName.trim(),
      floor: Number(floor) || 0,
      unitType,
      baseRent: rent,
      defaultElectricityRate: elecRate,
      lastMeterReading: meter,
      status: 'Vacant',
    });
    setRoomName('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">Add Room / Unit</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs text-zinc-500 mb-1">Property</label>
            <select
              value={selectedPropId}
              onChange={(e) => setPropertyId(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs text-zinc-500 mb-1">Room Name *</label>
              <input
                type="text"
                required
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g. Room 302"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-500 mb-1">Floor</label>
              <input
                type="number"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">Unit Type</label>
            <select
              value={unitType}
              onChange={(e) => setUnitType(e.target.value as UnitType)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
            >
              <option value="Residential">Residential</option>
              <option value="Commercial">Commercial</option>
              <option value="PG">PG</option>
            </select>
          </div>

          <div className={`grid gap-3 ${showMeterFields ? 'grid-cols-3' : 'grid-cols-1'}`}>
            <div>
              <label className="block text-xs text-zinc-500 mb-1">Base Rent (₹)</label>
              <input
                type="number"
                min="0"
                value={baseRent}
                onChange={(e) => setBaseRent(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            {showMeterFields && (
              <>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">₹ / Unit</label>
                  <input
                    type="number"
                    min="0"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Initial Meter</label>
                  <input
                    type="number"
                    min="0"
                    value={lastReading}
                    onChange={(e) => setLastReading(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </>
            )}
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
              Create Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
