/** The order of 0.17.4.3: the newest article large, then the newest of the rest, then the most liked of the others. */
export interface Feed<T> {
  featured: T | null;
  small: T[];
  older: T[];
}

export function buildFeed<T extends { id: string; created_at: string }>(
  articles: T[],
  likes: ReadonlyMap<string, number>,
  newestCount = 6,
  likedCount = 6,
): Feed<T> {
  const byDate = [...articles].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const [featured = null, ...rest] = byDate;
  const newest = rest.slice(0, newestCount);
  const liked = rest
    .slice(newestCount)
    .filter((a) => (likes.get(a.id) ?? 0) > 0)
    .sort((a, b) => (likes.get(b.id) ?? 0) - (likes.get(a.id) ?? 0))
    .slice(0, likedCount);
  const small = [...newest, ...liked];
  const used = new Set(small.map((a) => a.id));
  return { featured, small, older: rest.filter((a) => !used.has(a.id)) };
}

export const RAIL_LIMIT = 10;

/** The home pages: the newest article large, then at most ten others, the most liked first, then the newest. */
export function buildHomeFeed<T extends { id: string; created_at: string }>(
  articles: T[],
  likes: ReadonlyMap<string, number>,
): { featured: T | null; rail: T[] } {
  const byDate = [...articles].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const [featured = null, ...rest] = byDate;
  // The sort is stable, so equal likes keep the newest first.
  const rail = rest.sort((a, b) => (likes.get(b.id) ?? 0) - (likes.get(a.id) ?? 0)).slice(0, RAIL_LIMIT);
  return { featured, rail };
}
