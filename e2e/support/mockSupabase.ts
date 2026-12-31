import type { Page, Route } from '@playwright/test';

// A small stand-in for the Supabase server, answering the browser's requests inside the test.
// No secrets and no network: the e2e build points VITE_SUPABASE_URL at this fake address (see playwright.config.ts).
export const SUPABASE_URL = 'http://127.0.0.1:54321';
const STORAGE_KEY = 'sb-127-auth-token'; // supabase-js: sb-<first label of the host>-auth-token

export type MockRole = 'admin' | 'owner';
export interface MockUser {
  email: string;
  password: string;
  confirmed?: boolean;
  roles?: MockRole[];
}
interface StoredUser extends MockUser {
  id: string;
}

const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = (sub: string) =>
  `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, role: 'authenticated', exp: 4102444800 })}.sig`;

const eventDefaults = {
  exact_time: true, country: 'US', currency: 'USD', importance: 3, kind: 'indicator', unit: 'percent',
  multiplier: '', actual: null, forecast: 0.3, previous: 0.2, hidden: false, importance_override: null,
  note_fa: null, note_en: null, source: 'biquote',
};

/** One calendar row, `minutes` from now. */
export const econEvent = (id: string, name: string, minutes: number, patch: Record<string, unknown> = {}) => ({
  ...eventDefaults,
  id,
  name,
  at: new Date(Date.now() + minutes * 60_000).toISOString(),
  ...patch,
});

export class MockBackend {
  users = new Map<string, StoredUser>();
  /** What GET /rest/v1/module_state answers. The real table is readable by everyone; the tests change it to act as an admin. */
  moduleStates: { module_id: string; status: string; message: unknown; eta: string | null; updated_at?: string }[] = [];
  /** The `select` and filters of every module_state request, to check that only public columns are asked for. */
  moduleStateQueries: string[] = [];
  /** Rows of the M6 tables, keyed the way the real database would hold them. */
  profiles = new Map<string, Record<string, unknown>>();
  alerts: Record<string, unknown>[] = [];
  announcements: Record<string, unknown>[] = [];
  announcementReads: { user_id: string; announcement_id: string }[] = [];
  restricted = new Set<string>();
  /** site_settings row, site_social rows and the economic calendar tables. */
  siteSettings: Record<string, unknown> = { id: true, motion_enabled: true, motion_speed: 1, clock_style: 'classic', config: {} };
  social: { platform: string; url: string; visible: boolean }[] = ['telegram', 'instagram', 'youtube', 'discord', 'x'].map(
    (platform) => ({ platform, url: '', visible: false }),
  );
  econEvents: Record<string, unknown>[] = [];
  econConfig: Record<string, unknown> = {
    enabled: true, source: 'biquote', currencies: ['USD', 'EUR'], result_minutes: 60, before_minutes: 60,
    last_run: null, last_count: null, last_error: null,
  };
  moduleStateUpdates: Record<string, unknown>[] = [];
  /** journal_entries rows, including user_id. */
  journal: Record<string, unknown>[] = [];
  analyticsSummary: unknown = null;
  googleEnabled = false;
  avatarObjects = new Map<string, number>();
  /** Set to make the next password change ask for a recent sign-in. */
  requireReauth = false;
  nonce = '123456';
  /** "METHOD /path" of every request the browser sent, in order. */
  calls: string[] = [];
  private seq = 0;
  private forced = new Map<string, ({ status: number; body: unknown } | 'abort')[]>();

  /** The next request to this endpoint ("POST /auth/v1/signup") gets this answer instead of the normal one. 'abort' means no connection. */
  failNext(endpoint: string, answer: { status: number; body: unknown } | 'abort'): void {
    this.forced.set(endpoint, [...(this.forced.get(endpoint) ?? []), answer]);
  }

  addUser(user: MockUser): StoredUser {
    const stored = {
      confirmed: true,
      roles: [],
      ...user,
      id: `00000000-0000-4000-8000-${String(++this.seq).padStart(12, '0')}`,
    };
    this.users.set(user.email, stored);
    return stored;
  }

  confirm(email: string): void {
    const u = this.users.get(email);
    if (u) u.confirmed = true;
  }

  count(pattern: string): number {
    return this.calls.filter((c) => c.includes(pattern)).length;
  }

  userJson(u: StoredUser) {
    return {
      id: u.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: u.email,
      email_confirmed_at: u.confirmed ? '2026-12-19T00:00:00Z' : null,
      app_metadata: {},
      user_metadata: {},
      created_at: '2026-12-19T00:00:00Z',
    };
  }

  sessionJson(u: StoredUser) {
    return {
      access_token: jwt(u.id),
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: 'refresh-token',
      user: this.userJson(u),
    };
  }

  /** What supabase-js keeps in localStorage for a person who is already signed in. */
  storedSession(email: string): string {
    return JSON.stringify(this.sessionJson(this.users.get(email)!));
  }

  private userFromAuthHeader(header: string | undefined): StoredUser | undefined {
    const token = header?.replace(/^Bearer\s+/i, '') ?? '';
    const sub = token.split('.')[1]
      ? JSON.parse(Buffer.from(token.split('.')[1]!, 'base64url').toString()).sub
      : null;
    return [...this.users.values()].find((u) => u.id === sub);
  }


  private actor(request: { headers: () => Record<string, string> }): StoredUser | undefined {
    return this.userFromAuthHeader(request.headers()['authorization']);
  }

  private isAdmin(u: StoredUser | undefined): boolean {
    if (!u) return false;
    if (u.roles?.includes('owner')) return true;
    return Boolean(u.roles?.includes('admin')) && !this.restricted.has(u.id);
  }

  private journalWritable(u: StoredUser): boolean {
    return this.isAdmin(u) || this.moduleStates.some((m) => m.module_id === 'journal' && m.status === 'enabled');
  }

  /** The M6 tables and functions. Returns false for an endpoint it does not know. Mirrors the real RLS rules the SQL tests prove. */
  private async handleM6(
    route: Route,
    request: ReturnType<Route['request']>,
    url: URL,
    body: Record<string, unknown>,
    json: (status: number, body: unknown) => Promise<void>,
    cors: Record<string, string>,
  ): Promise<boolean> {
    const key = `${request.method()} ${url.pathname}`;
    const me = this.actor(request);
    const eq = (name: string) => url.searchParams.get(name)?.replace('eq.', '');
    const wantsRows = /return=representation/.test(request.headers()['prefer'] ?? '');
    const forbidden = () => json(403, { code: '42501', message: 'permission denied' });
    const ok = (rows: unknown[]) => (wantsRows ? json(200, rows) : route.fulfill({ status: 204, headers: cors }));
    const profileOf = (id: string) => {
      let row = this.profiles.get(id);
      if (!row)
        this.profiles.set(
          id,
          (row = { id, display_name: null, first_name: null, last_name: null, avatar_type: null, avatar_preset: null, avatar_path: null, preferences: {} }),
        );
      return row;
    };

    switch (key) {
      case 'GET /rest/v1/site_settings':
        return void (await json(200, [this.siteSettings])), true;
      case 'PATCH /rest/v1/site_settings': {
        if (!this.isAdmin(me)) return void (await ok([])), true;
        Object.assign(this.siteSettings, body);
        return void (await ok([this.siteSettings])), true;
      }
      // Like the policies: everyone reads what is shown, only the Owner sees and changes the rest.
      case 'GET /rest/v1/site_social': {
        const owner = !!me?.roles?.includes('owner');
        return void (await json(200, this.social.filter((l) => owner || (l.visible && l.url !== '')))), true;
      }
      case 'PATCH /rest/v1/site_social': {
        const row = this.social.find((l) => l.platform === eq('platform'));
        if (!row || !me?.roles?.includes('owner')) return void (await ok([])), true;
        Object.assign(row, body);
        return void (await ok([row])), true;
      }
      case 'GET /rest/v1/econ_config':
        return void (await json(200, [this.econConfig])), true;
      case 'PATCH /rest/v1/econ_config': {
        if (!this.isAdmin(me)) return void (await ok([])), true;
        Object.assign(this.econConfig, body);
        return void (await ok([this.econConfig])), true;
      }
      case 'GET /rest/v1/econ_events':
        return void (await json(200, this.econEvents)), true;
      case 'PATCH /rest/v1/econ_events': {
        const row = this.econEvents.find((e) => e.id === eq('id'));
        if (!row || !this.isAdmin(me)) return void (await ok([])), true;
        Object.assign(row, body);
        return void (await ok([row])), true;
      }
      case 'POST /rest/v1/econ_events': {
        if (!this.isAdmin(me)) return void (await forbidden()), true;
        this.econEvents.push({ ...eventDefaults, ...body });
        return void (await ok([])), true;
      }
      case 'GET /auth/v1/settings':
        return void (await json(200, { external: { google: this.googleEnabled, email: true } })), true;
      case 'GET /auth/v1/reauthenticate':
      case 'POST /auth/v1/reauthenticate':
        return void (await json(200, {})), true;
      case 'GET /rest/v1/profiles': {
        if (!me) return void (await json(200, [])), true;
        return void (await json(200, [profileOf(me.id)])), true;
      }
      case 'PATCH /rest/v1/profiles': {
        if (!me || eq('id') !== me.id) return void (await ok([])), true;
        const row = profileOf(me.id);
        Object.assign(row, body);
        return void (await ok([row])), true;
      }
      case 'POST /rest/v1/rpc/set_preference': {
        if (!me) return void (await forbidden()), true;
        const row = profileOf(me.id);
        row.preferences = { ...(row.preferences as object), [String(body.pref_key)]: body.pref_value };
        return void (await json(200, null)), true;
      }
      // journal_entries, like its RLS: own rows only; writing needs an open module or an admin.
      case 'GET /rest/v1/journal_entries': {
        const id = eq('id');
        const own = this.journal
          .filter((e) => e.user_id === me?.id && (!id || e.id === id))
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
        const from = Number(url.searchParams.get('offset') ?? 0);
        return void (await json(200, own.slice(from, from + Number(url.searchParams.get('limit') ?? 1000)))), true;
      }
      case 'POST /rest/v1/journal_entries': {
        if (!me || !this.journalWritable(me)) return void (await forbidden()), true;
        const now = new Date().toISOString();
        const id = `30000000-0000-4000-8000-${String(this.journal.length + 1).padStart(12, '0')}`;
        const row = { body: '', ...body, id, user_id: me.id, created_at: now, updated_at: now };
        this.journal.push(row);
        return void (await ok([row])), true;
      }
      case 'PATCH /rest/v1/journal_entries': {
        const row = this.journal.find((e) => e.id === eq('id') && e.user_id === me?.id);
        if (!row) return void (await ok([])), true;
        if (!this.journalWritable(me!)) return void (await forbidden()), true;
        Object.assign(row, body, { updated_at: new Date().toISOString() });
        return void (await ok([row])), true;
      }
      case 'DELETE /rest/v1/journal_entries': {
        const i = this.journal.findIndex((e) => e.id === eq('id') && e.user_id === me?.id);
        if (i < 0 || !this.journalWritable(me!)) return void (await ok([])), true;
        return void (await ok(this.journal.splice(i, 1))), true;
      }
      case 'GET /rest/v1/system_alerts':
        return void (await json(200, this.alerts.filter((a) => a.user_id === me?.id))), true;
      case 'POST /rest/v1/system_alerts': {
        if (!me) return void (await forbidden()), true;
        const dedupe = body.dedupe_key as string | null;
        if (!dedupe || !this.alerts.some((a) => a.user_id === me.id && a.dedupe_key === dedupe))
          this.alerts.push({ id: `a${this.alerts.length + 1}`, user_id: me.id, created_at: new Date().toISOString(), read_at: null, params: {}, ...body });
        return void (await route.fulfill({ status: 201, headers: cors })), true;
      }
      case 'PATCH /rest/v1/system_alerts': {
        const ids = (url.searchParams.get('id') ?? '').replace(/^in\.\(|\)$/g, '').split(',');
        for (const a of this.alerts) if (a.user_id === me?.id && ids.includes(String(a.id))) a.read_at = body.read_at;
        return void (await route.fulfill({ status: 204, headers: cors })), true;
      }
      case 'GET /rest/v1/alerts_announcements': {
        const now = Date.now();
        const live = (a: Record<string, unknown>) =>
          !a.archived_at && Date.parse(String(a.starts_at)) <= now && (!a.expires_at || Date.parse(String(a.expires_at)) > now);
        return void (await json(200, this.announcements.filter((a) => this.isAdmin(me) || live(a)))), true;
      }
      case 'POST /rest/v1/alerts_announcements': {
        if (!this.isAdmin(me)) return void (await forbidden()), true;
        this.announcements.push({
          id: `n${this.announcements.length + 1}`,
          starts_at: new Date(Date.now() - 1000).toISOString(),
          expires_at: null,
          archived_at: null,
          created_at: new Date().toISOString(),
          ...body,
        });
        return void (await route.fulfill({ status: 201, headers: cors })), true;
      }
      case 'PATCH /rest/v1/alerts_announcements': {
        if (!this.isAdmin(me)) return void (await ok([])), true;
        const row = this.announcements.find((a) => a.id === eq('id'));
        if (!row) return void (await ok([])), true;
        Object.assign(row, body);
        return void (await ok([row])), true;
      }
      case 'GET /rest/v1/alerts_announcement_reads':
        return void (await json(200, this.announcementReads.filter((r) => r.user_id === me?.id))), true;
      case 'POST /rest/v1/alerts_announcement_reads': {
        if (!me) return void (await forbidden()), true;
        const rows = (Array.isArray(body) ? body : [body]) as { announcement_id: string }[];
        for (const r of rows)
          if (!this.announcementReads.some((x) => x.user_id === me.id && x.announcement_id === r.announcement_id))
            this.announcementReads.push({ user_id: me.id, announcement_id: r.announcement_id });
        return void (await route.fulfill({ status: 201, headers: cors })), true;
      }
      case 'PATCH /rest/v1/module_state': {
        this.moduleStateUpdates.push(body);
        if (!this.isAdmin(me)) return void (await ok([])), true;
        const row = this.moduleStates.find((m) => m.module_id === eq('module_id')) as Record<string, unknown> | undefined;
        if (!row) return void (await ok([])), true;
        Object.assign(row, body, { updated_at: new Date().toISOString() });
        return void (await ok([row])), true;
      }
      case 'GET /rest/v1/admin_team_restrictions':
        return void (await json(200, this.restricted.has(eq('user_id') ?? '') ? [{ user_id: eq('user_id') }] : [])), true;
      case 'POST /rest/v1/rpc/admin_team_list': {
        if (!me?.roles?.includes('owner')) return void (await forbidden()), true;
        const admins = [...this.users.values()].filter((u) => u.roles?.includes('admin') && !u.roles.includes('owner'));
        return void (await json(200, admins.map((u) => ({ user_id: u.id, display_name: null, email_hint: `${u.email[0]}***@example.test`, restricted: this.restricted.has(u.id), restricted_at: null, reason: null })))), true;
      }
      case 'POST /rest/v1/rpc/admin_team_set_restricted': {
        if (!me?.roles?.includes('owner')) return void (await forbidden()), true;
        const target = String(body.target);
        if (body.should_restrict) this.restricted.add(target);
        else this.restricted.delete(target);
        return void (await json(200, null)), true;
      }
      case 'GET /rest/v1/admin_team_permissions':
        return void (await json(200, [])), true;
      case 'POST /rest/v1/rpc/admin_team_set_permission':
        return void (await route.fulfill({ status: 204, headers: cors })), true;
      case 'POST /rest/v1/rpc/account_taken_foxes':
        return void (await json(200, [])), true;
      case 'POST /rest/v1/rpc/analytics_track_view':
      case 'POST /rest/v1/rpc/analytics_note_session':
        return void (await json(200, null)), true;
      case 'POST /rest/v1/rpc/analytics_summary': {
        if (!this.isAdmin(me)) return void (await forbidden()), true;
        return void (await json(200, this.analyticsSummary)), true;
      }
      default:
    }
    // Storage: private avatars bucket.
    const objectMatch = url.pathname.match(/^\/storage\/v1\/object\/(sign\/)?avatars\/(.+)$/);
    if (objectMatch) {
      const path = decodeURIComponent(objectMatch[2]!);
      if (request.method() === 'POST' && !objectMatch[1]) {
        this.avatarObjects.set(path, request.postDataBuffer()?.length ?? 0);
        return void (await json(200, { Key: `avatars/${path}`, Id: 'x' })), true;
      }
      if (request.method() === 'POST' && objectMatch[1])
        return void (await json(200, { signedURL: `/object/sign/avatars/${path}?token=t` })), true;
      if (request.method() === 'GET')
        return void (await route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'image/png' }, body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64') })), true;
    }
    if (request.method() === 'DELETE' && url.pathname === '/storage/v1/object/avatars') {
      for (const p of (body.prefixes as string[]) ?? []) this.avatarObjects.delete(p);
      return void (await json(200, [])), true;
    }
    return false;
  }

  async handle(route: Route): Promise<void> {
    const request = route.request();
    const url = new URL(request.url());
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': '*',
      'access-control-expose-headers': '*',
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    this.calls.push(`${request.method()} ${url.pathname}`);
    const json = (status: number, body: unknown) =>
      route.fulfill({
        status,
        headers: { ...cors, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    const body = ((): Record<string, string> => {
      try {
        return (request.postDataJSON() ?? {}) as Record<string, string>;
      } catch {
        return {};
      }
    })();

    const queued = this.forced.get(`${request.method()} ${url.pathname}`)?.shift();
    if (queued === 'abort') return route.abort('failed');
    if (queued) return json(queued.status, queued.body);

    switch (`${request.method()} ${url.pathname}`) {
      case 'POST /auth/v1/signup': {
        // Same answer for a new and for an existing email, like a project with email confirmation turned on.
        const existing = this.users.get(body.email!);
        const user =
          existing ?? this.addUser({ email: body.email!, password: body.password!, confirmed: false });
        return json(200, this.userJson(user));
      }
      case 'POST /auth/v1/token': {
        const u = this.users.get(body.email!);
        if (!u || u.password !== body.password)
          return json(400, {
            code: 400,
            error_code: 'invalid_credentials',
            msg: 'Invalid login credentials',
          });
        if (!u.confirmed)
          return json(400, { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' });
        return json(200, this.sessionJson(u));
      }
      case 'POST /auth/v1/logout':
        return route.fulfill({ status: 204, headers: cors });
      case 'GET /auth/v1/user': {
        const u = this.userFromAuthHeader(request.headers()['authorization']);
        return u
          ? json(200, this.userJson(u))
          : json(401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' });
      }
      case 'PUT /auth/v1/user': {
        const u = this.userFromAuthHeader(request.headers()['authorization']);
        if (!u) return json(401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' });
        if (body.password && this.requireReauth) {
          if (!(body as Record<string, unknown>).nonce)
            return json(400, { code: 400, error_code: 'reauthentication_needed', msg: 'Reauthentication needed' });
          if ((body as Record<string, unknown>).nonce !== this.nonce)
            return json(400, { code: 400, error_code: 'reauthentication_not_valid', msg: 'bad nonce' });
          this.requireReauth = false;
        }
        if (body.password) u.password = body.password;
        return json(200, this.userJson(u));
      }
      case 'POST /auth/v1/recover':
      case 'POST /auth/v1/resend':
        return json(200, {});
      case 'GET /rest/v1/module_state':
        this.moduleStateQueries.push(url.search);
        return json(
          200,
          this.moduleStates.map((m) => ({ updated_at: '2026-12-20T10:00:00Z', ...m })),
        );
      case 'GET /rest/v1/user_roles': {
        const id = url.searchParams.get('user_id')?.replace('eq.', '');
        const u = [...this.users.values()].find((x) => x.id === id);
        return json(
          200,
          (u?.roles ?? []).map((role) => ({ role })),
        );
      }
      default: {
        const handled = await this.handleM6(route, request, url, body, json, cors);
        if (handled) return;
        return json(404, { message: `unmocked ${request.method()} ${url.pathname}` });
      }
    }
  }
}

/** Installs the fake server on a page. Optionally starts the page already signed in as one of the users. */
export async function mockSupabase(
  page: Page,
  users: MockUser[] = [],
  signedInAs?: string,
): Promise<MockBackend> {
  const backend = new MockBackend();
  users.forEach((u) => backend.addUser(u));
  await page.route(/127\.0\.0\.1:54321/, (route) => backend.handle(route));
  if (signedInAs) {
    const value = backend.storedSession(signedInAs);
    await page.addInitScript(([key, v]) => window.localStorage.setItem(key!, v!), [STORAGE_KEY, value]);
  }
  return backend;
}

/** A recovery link as Supabase puts it into the browser address. */
export function recoveryFragment(backend: MockBackend, email: string): string {
  const s = backend.sessionJson(backend.users.get(email)!);
  return `#access_token=${s.access_token}&refresh_token=${s.refresh_token}&expires_in=3600&token_type=bearer&type=recovery`;
}
