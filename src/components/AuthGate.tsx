import { useState, type FormEvent } from 'react';
import { Lock, Mail, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { fetchPublicIp, getDeviceId, submitAccessRequest } from '../services/deviceLock';

interface AuthGateProps {
  onAuthenticated: () => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError('');
    setInfo('');
    setLoading(true);

    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) {
          setError(err.message);
        } else {
          onAuthenticated();
        }
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (err) {
          setError(err.message);
        } else if (data.session) {
          onAuthenticated();
        } else {
          setInfo('Account created! Check your email to confirm, then sign in.');
          setMode('signin');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAccess = async () => {
    setError('');
    setInfo('');
    setRequesting(true);
    try {
      const ip = await fetchPublicIp();
      const deviceId = getDeviceId();
      await submitAccessRequest({
        email: email.trim() || 'Unknown visitor',
        ipAddress: ip,
        deviceId,
      });
      setInfo(
        `Access requested for IP ${ip ?? 'N/A'} & Device ${deviceId}. Approve it in Supabase.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send access request.');
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 via-slate-50 to-sky-50/70 dark:bg-[#050507] flex items-center justify-center p-4">
      <div className="w-full max-w-[390px] rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] p-6 shadow-xl space-y-5">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            RentFlow Owner Login
          </h1>
          <p className="text-xs text-zinc-500">
            {mode === 'signin'
              ? 'Sign in to access your properties & tenant ledger'
              : 'Create your private owner account'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-600 dark:text-emerald-400">
              {info}
            </div>
          )}

          <div>
            <label className="block text-xs text-zinc-500 mb-1">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@example.com"
                className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-9 pr-3 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">Password</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-3 pr-10 text-sm focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold text-sm transition-colors"
          >
            {loading ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="text-center pt-1 space-y-2">
          <button
            type="button"
            disabled={requesting}
            onClick={handleRequestAccess}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-emerald-500/40"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
            <span>{requesting ? 'Sending Request...' : 'Request Device / IP Access'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
              setError('');
              setInfo('');
            }}
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            {mode === 'signin'
              ? 'First time? Create owner account'
              : 'Already have an account? Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
}
