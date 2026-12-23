const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HASHLIKE = /^(?:[0-9a-f]{16,}|\d{4,})$/i;

/** The path that is stored: no query, no fragment, ids replaced by ":id", only the characters the database accepts, at most 120 long. Admin pages are never counted. Returns null when the page must not be counted. */
export function normalizePath(pathname: string, base = '/'): string | null {
  let p = pathname;
  const b = base.replace(/\/$/, '');
  if (b && p.startsWith(b)) p = p.slice(b.length) || '/';
  p = p.split(/[?#]/)[0] ?? '/';
  const parts = p
    .split('/')
    .filter((x, i) => x !== '' || i === 0)
    .map((seg) => (UUID.test(seg) || HASHLIKE.test(seg) ? ':id' : seg));
  const out = parts.join('/') || '/';
  const clean = out.startsWith('/') ? out : `/${out}`;
  if (clean === '/admin' || clean.startsWith('/admin/')) return null;
  if (clean.length > 120 || !/^\/[A-Za-z0-9/_:.-]*$/.test(clean)) return null;
  return clean.length > 1 ? clean.replace(/\/$/, '') : clean;
}
