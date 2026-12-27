import { supabase } from './supabaseClient';

const DEVICE_ID_KEY = 'rentflow_device_id_v1';

export interface AccessPolicy {
  ipLockEnabled: boolean;
  allowedIps: string[];
  allowedDevices: string[];
}

export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      const rand = Math.random().toString(36).slice(2, 10).toUpperCase();
      id = `DEV-${rand}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return 'DEV-UNKNOWN';
  }
}

export async function fetchPublicIp(): Promise<string | null> {
  try {
    const res = await fetch('https://api.ipify.org?format=json', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { ip?: string };
    return data.ip ?? null;
  } catch {
    return null;
  }
}

export async function fetchOwnerAccessPolicy(): Promise<AccessPolicy | null> {
  if (!supabase) return null;
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return null;

  const { data, error } = await supabase
    .from('owners')
    .select('ip_lock_enabled, allowed_ips, allowed_devices')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !data) {
    return { ipLockEnabled: true, allowedIps: [], allowedDevices: [] };
  }

  return {
    ipLockEnabled: Boolean(data.ip_lock_enabled),
    allowedIps: Array.isArray(data.allowed_ips) ? data.allowed_ips : [],
    allowedDevices: Array.isArray(data.allowed_devices) ? data.allowed_devices : [],
  };
}

export async function saveOwnerAccessPolicy(policy: AccessPolicy): Promise<void> {
  if (!supabase) return;
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return;

  const { error } = await supabase
    .from('owners')
    .update({
      ip_lock_enabled: policy.ipLockEnabled,
      allowed_ips: policy.allowedIps,
      allowed_devices: policy.allowedDevices,
    })
    .eq('id', user.id);

  if (error) throw new Error(error.message);
}

export function isAccessAllowed(
  policy: AccessPolicy,
  currentIp: string | null,
  deviceId: string
): boolean {
  if (!policy.ipLockEnabled) return true;
  if (policy.allowedIps.length === 0 && policy.allowedDevices.length === 0) return false;

  const ipOk = currentIp !== null && policy.allowedIps.includes(currentIp);
  const devOk = policy.allowedDevices.includes(deviceId);

  return ipOk || devOk;
}

export async function submitAccessRequest(params: {
  email: string;
  ipAddress: string | null;
  deviceId: string;
}): Promise<void> {
  if (!supabase) throw new Error('Database not configured');
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : '';
  const { error } = await supabase.from('access_requests').insert({
    email: params.email.trim(),
    ip_address: params.ipAddress ?? '',
    device_id: params.deviceId,
    device_name: ua,
    status: 'Pending',
  });
  if (error) throw new Error(error.message);
}
