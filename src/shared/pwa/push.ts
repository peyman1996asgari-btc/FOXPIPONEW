/** This device's push subscription. The server side is the Edge Function push-send. */
export interface DeviceSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export const pushSupported = (): boolean =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> => {
  const raw = atob(
    text
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(text.length / 4) * 4, '='),
  );
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};

const read = (subscription: PushSubscription | null): DeviceSubscription | null => {
  const json = subscription?.toJSON();
  const { p256dh, auth } = json?.keys ?? {};
  return json?.endpoint && p256dh && auth ? { endpoint: json.endpoint, p256dh, auth } : null;
};

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!pushSupported()) return null;
  return (await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL)) ?? null;
}

export async function currentSubscription(): Promise<DeviceSubscription | null> {
  const worker = await registration();
  return read((await worker?.pushManager.getSubscription()) ?? null);
}

/** Asks for permission (the browser shows its own question) and subscribes. Null when refused. */
export async function subscribeDevice(publicKey: string): Promise<DeviceSubscription | null> {
  const worker = await registration();
  if (!worker || (await Notification.requestPermission()) !== 'granted') return null;
  const subscription = await worker.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: fromBase64Url(publicKey),
  });
  return read(subscription);
}

export async function unsubscribeDevice(): Promise<void> {
  const worker = await registration();
  await (await worker?.pushManager.getSubscription())?.unsubscribe();
}
