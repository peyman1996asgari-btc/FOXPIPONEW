/** Absolute address of a page of this app, including the GitHub Pages folder (BASE_URL). Used for the links inside emails. */
export function appUrl(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${window.location.origin}${base}${path.startsWith('/') ? path : `/${path}`}`;
}
