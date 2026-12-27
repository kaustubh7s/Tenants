import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, DoorOpen, Building2, ArrowRight, X } from 'lucide-react';
import type { Property, Room, Tenant } from '../../types/domain';
import { formatINR } from '../../utils/format';
import { StatusBadge } from './StatusBadge';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  rooms: Room[];
  tenants: Tenant[];
  properties: Property[];
  onSelectRoom: (roomId: string) => void;
}

export function CommandSearchModal({
  open,
  onClose,
  rooms,
  tenants,
  properties,
  onSelectRoom,
}: CommandSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms
      .map((room) => {
        const tenant = tenants.find((t) => t.roomId === room.id && t.isActive);
        const prop = properties.find((p) => p.id === room.propertyId);
        return { room, tenant, prop };
      })
      .filter(({ room, tenant, prop }) => {
        if (!q) return true;
        return (
          room.roomName.toLowerCase().includes(q) ||
          (tenant?.fullName.toLowerCase().includes(q) ?? false) ||
          (tenant?.phone.includes(q) ?? false) ||
          (prop?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 10);
  }, [query, rooms, tenants, properties]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-start justify-center bg-black/70 backdrop-blur-sm pt-16 sm:pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3">
          <Search className="h-4 w-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to Room Name (e.g. Room 101, Shop A) or Tenant Name..."
            className="w-full bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/70">
          {results.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-zinc-500">
              No matching rooms or tenants found.
            </div>
          ) : (
            results.map(({ room, tenant, prop }) => (
              <button
                key={room.id}
                type="button"
                onClick={() => {
                  onSelectRoom(room.id);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                    <DoorOpen className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                        {room.roomName}
                      </span>
                      <span className="text-zinc-400">•</span>
                      <span className="text-sm text-zinc-600 dark:text-zinc-300 truncate">
                        {tenant ? tenant.fullName : 'Vacant Unit'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
                      <Building2 className="h-3 w-3" />
                      <span>{prop?.name ?? 'Property'}</span>
                      <span>•</span>
                      <span className="tabular-nums">{formatINR(room.baseRent)}/mo</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={room.status} size="xs" />
                  <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-4 py-2 text-[11px] text-zinc-500">
          <span>Select a unit to open its ledger &amp; details</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
