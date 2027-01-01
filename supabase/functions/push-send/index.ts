// FOXPIPO push sender (Supabase Edge Function "push-send").
// Deploy with "Verify JWT" switched OFF: the function checks who calls it by itself (see below).
//   action "tick"  : called every minute by the database job, proven by the x-cron-token header.
//   action "setup" : an admin switches notifications on; creates the keys once and stores this function's address.
//   action "test"  : a signed-in person sends a test notification to their own devices.
// It needs no secrets of its own: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const URL_BASE = Deno.env.get('SUPABASE_URL')!;
const db = createClient(URL_BASE, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

interface Subscription {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  lang: 'fa' | 'en';
  news: boolean;
  trades: boolean;
  announcements: boolean;
}
type Text = { fa: { title: string; body: string }; en: { title: string; body: string } };

async function keys() {
  const { data, error } = await db.from('push_secrets').select('public_key,private_key,cron_token').single();
  if (error) throw error;
  return data as { public_key: string; private_key: string; cron_token: string };
}

async function send(list: Subscription[], text: Text, tag: string, url: string): Promise<number> {
  let sent = 0;
  for (const s of list) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ ...text[s.lang], lang: s.lang, tag, url }),
        { TTL: 3600, urgency: 'high', timeout: 8000 },
      );
      sent++;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      // The device is gone or the person removed the permission.
      if (status === 404 || status === 410) await db.from('push_subscriptions').delete().eq('id', s.id);
      else console.error('send failed', status ?? String(error));
    }
  }
  return sent;
}

/** True only the first time a key is seen. */
async function claim(key: string): Promise<boolean> {
  const { error } = await db.from('push_sent').insert({ key });
  return !error;
}

async function price(symbol: string): Promise<number | null> {
  const get = async (url: string) => (await fetch(url, { signal: AbortSignal.timeout(6000) })).json();
  try {
    if (symbol === 'XAUUSD') {
      const data = await get('https://xaus.com/api/v1/spot?compact=1');
      const at = Date.parse(data.updated_at ?? data.price_as_of ?? '');
      // Never act on an old price.
      return Date.now() - at < 180_000 ? Number(data.spot_usd_oz) || null : null;
    }
    if (symbol === 'BTCUSD' || symbol === 'ETHUSD') {
      const data = await get(`https://api.coinbase.com/v2/prices/${symbol.slice(0, 3)}-USD/spot`);
      return Number(data.data.amount) || null;
    }
  } catch (error) {
    console.error('price failed', symbol, String(error));
  }
  // EUR/USD has only a daily reference value here, which must not trigger anything.
  return null;
}

async function tick() {
  const { data: settings, error } = await db.from('push_settings').select('*').single();
  if (error) throw error;
  if (!settings.enabled) return { sent: 0 };
  const { data: all } = await db.from('push_subscriptions').select('*').limit(5000);
  const subs = (all ?? []) as Subscription[];
  if (!subs.length) return { sent: 0 };
  const now = Date.now();
  let sent = 0;

  if (settings.announcements) {
    const { data } = await db
      .from('alerts_announcements')
      .select('id,title,body,expires_at')
      .is('archived_at', null)
      .in('severity', ['warning', 'critical'])
      .lte('starts_at', new Date(now).toISOString())
      .gte('starts_at', new Date(now - 3_600_000).toISOString());
    for (const a of data ?? []) {
      if ((a.expires_at && Date.parse(a.expires_at) <= now) || !(await claim(`ann:${a.id}`))) continue;
      const text = {
        fa: { title: a.title.fa, body: a.body.fa },
        en: { title: a.title.en, body: a.body.en },
      };
      sent += await send(
        subs.filter((s) => s.announcements),
        text,
        `ann:${a.id}`,
        'app/alerts',
      );
    }
  }

  const { data: sessions } = await db
    .from('module_state')
    .select('status')
    .eq('module_id', 'sessions')
    .maybeSingle();
  if (settings.news && sessions?.status === 'enabled') {
    const { data } = await db
      .from('econ_events')
      .select('id,name,currency,at,importance,importance_override')
      .eq('hidden', false)
      .eq('exact_time', true)
      .neq('kind', 'holiday')
      .gt('at', new Date(now).toISOString())
      .lte('at', new Date(now + settings.news_minutes * 60_000).toISOString());
    for (const e of (data ?? []).filter((x) => (x.importance_override ?? x.importance) === 3)) {
      if (!(await claim(`news:${e.id}`))) continue;
      const minutes = Math.max(1, Math.round((Date.parse(e.at) - now) / 60_000));
      const text = {
        fa: { title: `خبر خیلی مهم ${e.currency}`, body: `${e.name} تا ${minutes} دقیقهٔ دیگر منتشر می‌شود.` },
        en: { title: `High-impact ${e.currency} news`, body: `${e.name} is due in ${minutes} minutes.` },
      };
      sent += await send(
        subs.filter((s) => s.news),
        text,
        `news:${e.id}`,
        'app/sessions#calendar',
      );
    }
  }

  if (settings.trades) {
    const wanting = [...new Set(subs.filter((s) => s.trades).map((s) => s.user_id))];
    const { data } = wanting.length
      ? await db
          .from('paper_trades')
          .select('id,user_id,symbol,direction,stop_loss,take_profit')
          .eq('status', 'open')
          .in('user_id', wanting)
          .or('stop_loss.not.is.null,take_profit.not.is.null')
          .limit(2000)
      : { data: [] };
    const prices = new Map<string, number | null>();
    for (const t of data ?? []) {
      if (!prices.has(t.symbol)) prices.set(t.symbol, await price(t.symbol));
      const p = prices.get(t.symbol);
      if (p == null) continue;
      const sign = t.direction === 'buy' ? 1 : -1;
      const stop = t.stop_loss !== null && sign * (p - Number(t.stop_loss)) <= 0;
      const target = t.take_profit !== null && sign * (p - Number(t.take_profit)) >= 0;
      if (!stop && !target) continue;
      const level = stop ? t.stop_loss : t.take_profit;
      const key = `trade:${t.id}:${stop ? 'stop' : 'target'}:${level}`;
      if (!(await claim(key))) continue;
      const symbol = `${t.symbol.slice(0, 3)}/${t.symbol.slice(3)}`;
      const text = {
        fa: {
          title: `${symbol}: قیمت به ${stop ? 'حد ضرر' : 'حد سود'} رسید`,
          body: `معاملهٔ تمرینی ${t.direction === 'buy' ? 'خرید' : 'فروش'} در سطح ${level}. برای دیدن، برنامه را باز کنید.`,
        },
        en: {
          title: `${symbol}: ${stop ? 'stop loss' : 'take profit'} reached`,
          body: `Your practice ${t.direction} at ${level}. Open the app to see it.`,
        },
      };
      sent += await send(
        subs.filter((s) => s.trades && s.user_id === t.user_id),
        text,
        key,
        'app/paper-trading',
      );
    }
  }
  return { sent };
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (request.method !== 'POST') return reply({ error: 'method' }, 405);
  try {
    const { action } = await request.json().catch(() => ({}));
    const secret = await keys();
    const subject = URL_BASE.startsWith('https://') ? URL_BASE : 'mailto:admin@example.com';

    if (action === 'tick') {
      if (request.headers.get('x-cron-token') !== secret.cron_token)
        return reply({ error: 'forbidden' }, 403);
      if (!secret.private_key) return reply({ sent: 0 });
      webpush.setVapidDetails(subject, secret.public_key, secret.private_key);
      return reply(await tick());
    }

    // Everything else needs a signed-in person.
    const token = request.headers.get('authorization')?.replace(/^Bearer /i, '') ?? '';
    const { data: who } = await db.auth.getUser(token);
    const user = who?.user;
    if (!user) return reply({ error: 'unauthorized' }, 401);

    if (action === 'setup') {
      const { data: roles } = await db.from('user_roles').select('role').eq('user_id', user.id);
      if (!roles?.some((r) => r.role === 'admin' || r.role === 'owner'))
        return reply({ error: 'forbidden' }, 403);
      let { public_key, private_key } = secret;
      if (!private_key) ({ publicKey: public_key, privateKey: private_key } = webpush.generateVAPIDKeys());
      const saved = await db
        .from('push_secrets')
        .update({ public_key, private_key, function_url: `${URL_BASE}/functions/v1/push-send` })
        .eq('id', true);
      if (saved.error) throw saved.error;
      const shown = await db.from('push_settings').update({ public_key }).eq('id', true);
      if (shown.error) throw shown.error;
      return reply({ ok: true });
    }

    if (action === 'test') {
      if (!secret.private_key) return reply({ sent: 0 });
      // One test a minute per person.
      if (!(await claim(`test:${user.id}:${Math.floor(Date.now() / 60_000)}`))) return reply({ sent: 0 });
      webpush.setVapidDetails(subject, secret.public_key, secret.private_key);
      const { data } = await db.from('push_subscriptions').select('*').eq('user_id', user.id);
      const text = {
        fa: { title: 'FOXPIPO', body: 'اعلان‌ها روی این دستگاه فعال است.' },
        en: { title: 'FOXPIPO', body: 'Notifications work on this device.' },
      };
      return reply({ sent: await send((data ?? []) as Subscription[], text, 'test', 'app') });
    }
    return reply({ error: 'unknown action' }, 400);
  } catch (error) {
    console.error(String(error));
    return reply({ error: 'failed' }, 500);
  }
});
