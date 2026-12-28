// The login token carries its end time in the SERVER's clock, and the Supabase client compares it with the DEVICE
// clock. A device that is an hour ahead then sees every fresh token as expired, asks for a new one again and again,
// is rate limited and signed out. So the end time is stored in device time: now + the token's lifetime.

interface StoredSession {
  access_token?: unknown;
  expires_in?: unknown;
  expires_at?: unknown;
}

const read = (text: string | null): StoredSession | null => {
  try {
    const value: unknown = text ? JSON.parse(text) : null;
    return value && typeof value === 'object' ? (value as StoredSession) : null;
  } catch {
    return null;
  }
};

export function inDeviceTime(next: string, previous: string | null, nowSeconds: number): string {
  const session = read(next);
  if (typeof session?.access_token !== 'string' || typeof session.expires_in !== 'number') return next;
  const old = read(previous);
  // The same token saved again keeps its end time; only a new token starts a new lifetime.
  const expires_at =
    old?.access_token === session.access_token && typeof old.expires_at === 'number'
      ? old.expires_at
      : Math.round(nowSeconds) + session.expires_in;
  return JSON.stringify({ ...session, expires_at });
}

export const authStorage = {
  getItem: (key: string): string | null => window.localStorage.getItem(key),
  setItem: (key: string, value: string): void =>
    window.localStorage.setItem(
      key,
      inDeviceTime(value, window.localStorage.getItem(key), Date.now() / 1000),
    ),
  removeItem: (key: string): void => window.localStorage.removeItem(key),
};
