import type { XPost, XYearShard } from "../data/x-posts";

/** How many posts the list renders before asking for another page. */
export const POSTS_PAGE_SIZE = 40;

const cache = new Map<string, Promise<XPost[]>>();

export function shardUrl(handle: string, year: number, basePath = ""): string {
  const base = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath;
  return `${base}/x-posts/${encodeURIComponent(handle)}/${year}.json`;
}

export function parseYear(value: string | null | undefined, years: readonly { year: number }[] | undefined): number | null {
  if (!years?.length) return null;
  const newest = years.reduce((max, row) => (row.year > max ? row.year : max), years[0].year);
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return newest;
  return years.some((row) => row.year === parsed) ? parsed : newest;
}

export function yearShard(years: readonly XYearShard[] | undefined, year: number | null): XYearShard | undefined {
  if (year == null) return undefined;
  return years?.find((row) => row.year === year);
}

export function sortPosts(posts: readonly XPost[]): XPost[] {
  return posts.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
}

async function readShard(url: string, fetchImpl: typeof fetch): Promise<XPost[]> {
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`Could not load ${url}`);
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error(`Shard ${url} is not a list`);
  return sortPosts(data as XPost[]);
}

/**
 * Load one account-year file from the static export.
 * The default fetch is cached for the page session. A custom fetch is not cached,
 * so tests can read a fixture without touching the network.
 */
export function loadYearPosts(
  handle: string,
  year: number,
  fetchImpl: typeof fetch = fetch,
  basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "",
): Promise<XPost[]> {
  const url = shardUrl(handle, year, basePath);
  if (fetchImpl !== fetch) return readShard(url, fetchImpl);
  const hit = cache.get(url);
  if (hit) return hit;
  const pending = readShard(url, fetchImpl);
  cache.set(url, pending);
  pending.catch(() => {
    if (cache.get(url) === pending) cache.delete(url);
  });
  return pending;
}
