import { useState, type FormEvent } from 'react';
import { Lock, Delete } from 'lucide-react';

interface AppPinLockProps {
  expectedPin: string;
  onUnlock: () => void;
}

export function AppPinLock({ expectedPin, onUnlock }: AppPinLockProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleDigit = (digit: string) => {
    if (pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === 6) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError('Incorrect PIN');
        setTimeout(() => setPin(''), 250);
      }
    }
  };

  const handleBackspace = () => {
    setPin((p) => p.slice(0, -1));
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pin === expectedPin) {
      onUnlock();
    } else {
      setError('Incorrect PIN');
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 via-slate-50 to-sky-50/70 dark:bg-[#09090B] flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] p-6 shadow-2xl space-y-6 text-center">
        <div className="flex flex-col items-center space-y-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            App Locked
          </h1>
          <p className="text-xs text-zinc-500">
            Locked after 15 minutes of inactivity. Enter 6-digit PIN to unlock.
          </p>
        </div>

        {/* 6 PIN Dots */}
        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="flex items-center justify-center gap-3 py-2">
            {Array.from({ length: 6 }).map((_, idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full transition-all ${
                    filled
                      ? 'bg-emerald-500 scale-110'
                      : 'border-2 border-zinc-300 dark:border-zinc-700'
                  }`}
                />
              );
            })}
          </div>
          {error && <div className="text-xs font-semibold text-rose-500">{error}</div>}
        </form>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-14 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-lg font-bold tabular-nums active:scale-95 transition-transform"
            >
              {d}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-lg font-bold tabular-nums active:scale-95 transition-transform"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-14 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 flex items-center justify-center text-zinc-600 dark:text-zinc-300 active:scale-95 transition-transform"
            aria-label="Backspace"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
