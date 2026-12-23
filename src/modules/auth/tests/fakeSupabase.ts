import type { Session, SupabaseClient } from '@supabase/supabase-js';

type Listener = (event: string, session: Session | null) => void;

export const sessionOf = (id: string, email = `${id}@example.test`): Session =>
  ({
    access_token: 't',
    refresh_token: 'r',
    expires_in: 3600,
    token_type: 'bearer',
    user: { id, email },
  }) as unknown as Session;

/** A small stand-in for the Supabase client: records calls, answers with what the test sets. */
export function fakeSupabase() {
  const listeners = new Set<Listener>();
  const calls: { method: string; args: unknown[] }[] = [];
  const state = {
    signInError: null as unknown,
    signUpError: null as unknown,
    roles: [] as string[],
    rolesError: null as unknown,
    restricted: false,
    restrictionError: null as unknown,
    session: sessionOf('u1'),
  };
  const record =
    (method: string) =>
    (...args: unknown[]) =>
      void calls.push({ method, args });
  const client = {
    auth: {
      signInWithPassword: async (...args: unknown[]) => {
        record('signInWithPassword')(...args);
        return state.signInError
          ? { data: { session: null }, error: state.signInError }
          : { data: { session: state.session }, error: null };
      },
      signUp: async (...args: unknown[]) => {
        record('signUp')(...args);
        return { data: {}, error: state.signUpError };
      },
      resend: async (...args: unknown[]) => (record('resend')(...args), { data: {}, error: null }),
      resetPasswordForEmail: async (...args: unknown[]) => (
        record('resetPasswordForEmail')(...args),
        { data: {}, error: null }
      ),
      updateUser: async (...args: unknown[]) => (record('updateUser')(...args), { data: {}, error: null }),
      signOut: async () => (record('signOut')(), { error: null }),
      onAuthStateChange: (cb: Listener) => {
        listeners.add(cb);
        return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
      },
    },
    from: (table: string) => ({
      select: () => ({
        eq: async (column: string, value: string) => {
          record('from.select.eq')(table, column, value);
          if (table === 'admin_team_restrictions')
            return state.restrictionError
              ? { data: null, error: state.restrictionError }
              : { data: state.restricted ? [{ user_id: value }] : [], error: null };
          return state.rolesError
            ? { data: null, error: state.rolesError }
            : { data: state.roles.map((role) => ({ role })), error: null };
        },
      }),
    }),
  };
  return {
    client: client as unknown as SupabaseClient,
    state,
    calls,
    emit: (event: string, session: Session | null) => listeners.forEach((l) => l(event, session)),
    listenerCount: () => listeners.size,
  };
}
