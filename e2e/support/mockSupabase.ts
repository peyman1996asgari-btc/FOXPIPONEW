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

export class MockBackend {
  users = new Map<string, StoredUser>();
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
        if (body.password) u.password = body.password;
        return json(200, this.userJson(u));
      }
      case 'POST /auth/v1/recover':
      case 'POST /auth/v1/resend':
        return json(200, {});
      case 'GET /rest/v1/user_roles': {
        const id = url.searchParams.get('user_id')?.replace('eq.', '');
        const u = [...this.users.values()].find((x) => x.id === id);
        return json(
          200,
          (u?.roles ?? []).map((role) => ({ role })),
        );
      }
      default:
        return json(404, { message: `unmocked ${request.method()} ${url.pathname}` });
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
