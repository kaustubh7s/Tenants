import { useState, type ChangeEvent, type FormEvent } from 'react';
import { X, Download, Upload, RotateCcw, Trash2, Sun, Moon } from 'lucide-react';
import type { AppSettings, RentFlowState } from '../../types/domain';
import { downloadFile } from '../../services/storage';
import { ConfirmModal } from '../ui/ConfirmModal';

interface SettingsModalProps {
  open: boolean;
  state: RentFlowState;
  onClose: () => void;
  onToggleTheme: () => void;
  onSaveSettings: (settings: AppSettings) => void;
  onRenameProperty: (propertyId: string, name: string) => void;
  onRestoreBackup: (newState: RentFlowState) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
}

export function SettingsModal({
  open,
  state,
  onClose,
  onToggleTheme,
  onSaveSettings,
  onRenameProperty,
  onRestoreBackup,
  onResetDemo,
  onClearAll,
}: SettingsModalProps) {
  const [form, setForm] = useState<AppSettings>(state.settings);
  const [confirmMode, setConfirmMode] = useState<'reset' | 'clear' | null>(null);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings({ ...form, theme: state.settings.theme });
    onClose();
  };

  const handleBackup = () => {
    downloadFile(
      `rentflow-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(state, null, 2),
      'application/json'
    );
  };

  const handleRestore = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as RentFlowState;
        if (parsed && Array.isArray(parsed.properties) && Array.isArray(parsed.rooms)) {
          onRestoreBackup(parsed);
          onClose();
        }
      } catch {
        // Invalid JSON ignored
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] max-h-[90vh] overflow-y-auto rounded-t-3xl border-t border-x border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1A1A21] p-5 pb-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold">Settings &amp; Backup</h2>
            <p className="text-xs text-zinc-500">Theme, Landlord UPI &amp; JSON Safety</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-zinc-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Appearance Toggle (Obsidian Dark vs Clean Daylight) */}
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] p-3">
          <div className="flex items-center gap-2.5">
            {state.settings.theme === 'dark' ? (
              <Moon className="h-4 w-4 text-emerald-500" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            <div>
              <div className="text-xs font-semibold">
                {state.settings.theme === 'dark' ? 'Obsidian Dark Mode' : 'Clean Daylight Mode'}
              </div>
              <div className="text-[10px] text-zinc-500">Tap to switch theme</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[38px] rounded-xl bg-emerald-500 text-zinc-950 px-3 text-xs font-bold"
          >
            {state.settings.theme === 'dark' ? 'Daylight' : 'Obsidian'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">Landlord Name</label>
              <input
                type="text"
                value={form.landlordName}
                onChange={(e) => setForm({ ...form, landlordName: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">Phone</label>
              <input
                type="tel"
                value={form.landlordPhone}
                onChange={(e) => setForm({ ...form, landlordPhone: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] px-3 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">UPI ID</label>
              <input
                type="text"
                value={form.landlordUpiId}
                onChange={(e) => setForm({ ...form, landlordUpiId: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] px-3 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">PAN (HRA Receipts)</label>
              <input
                type="text"
                value={form.landlordPan ?? ''}
                onChange={(e) => setForm({ ...form, landlordPan: e.target.value.toUpperCase() })}
                className="w-full min-h-[42px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] px-3 text-xs font-mono uppercase"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold"
          >
            Save Settings
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="text-xs font-semibold text-zinc-500">My Properties ({state.properties.length})</div>
          {state.properties.map((p, idx) => (
            <div key={p.id} className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-zinc-400 w-5">{idx + 1}.</span>
              <input
                type="text"
                value={p.name}
                onChange={(e) => onRenameProperty(p.id, e.target.value)}
                className="flex-1 min-h-[38px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121216] px-3 text-xs font-medium"
              />
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleBackup}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5 text-emerald-500" />
              <span>JSON Backup</span>
            </button>
            <label className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold cursor-pointer">
              <Upload className="h-3.5 w-3.5 text-sky-500" />
              <span>Restore JSON</span>
              <input type="file" accept="application/json" className="hidden" onChange={handleRestore} />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirmMode('reset')}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmMode('clear')}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs font-semibold"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmMode !== null}
        title={confirmMode === 'reset' ? 'Reset to Demo Data?' : 'Clear All Data?'}
        description={
          confirmMode === 'reset'
            ? 'Restores the 14-room sample portfolio with 4 months of billing history.'
            : 'Deletes all properties, rooms, tenants, invoices, and payments.'
        }
        confirmLabel={confirmMode === 'reset' ? 'Reset Demo' : 'Clear Everything'}
        onCancel={() => setConfirmMode(null)}
        onConfirm={() => {
          if (confirmMode === 'reset') onResetDemo();
          else onClearAll();
          setConfirmMode(null);
          onClose();
        }}
      />
    </div>
  );
}
