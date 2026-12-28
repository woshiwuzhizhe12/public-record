import type { XPost } from "../data/x-posts";

/**
 * Separate collection of long essays by authors found on X.
 * These authors are not in the people or company files. There is no view floor.
 * The 500-character long-post rule still applies, in the row that folds the body.
 */

export const LONGFORM_AUTHOR_ORDER = [
  "SahilBloom",
  "Tim_Denning",
  "Nicolascole77",
  "dickiebush",
  "ItsKieranDrew",
  "ChrisWillx",
  "stijnnoorman",
  "fortelabs",
  "AlinDragu",
  "danhockenmaier",
  "jayclouse",
  "TaylinSimmonds",
  "waronweakness",
  "EdLatimore",
] as const;

export type LongformPost = XPost & {
  title: string;
  visibleChars?: number;
  textSource?: string;
};

export type LongformAuthor = {
  handle: string;
  slug: string;
  name: string;
  xProfile: string;
  posts: LongformPost[];
};

export type LongformNearDuplicate = {
  omittedId: string;
  keptId: string;
  handle: string;
  omittedImpressionCount: number;
  keptImpressionCount: number;
  omittedTitle: string;
  keptTitle: string;
};

export type LongformCollectionFile = {
  collectionId: "longform-by-author";
  preparedAt: string;
  source: string;
  metric: "publicMetrics.impression_count";
  viewFloor: null;
  visibleCharsMin: number;
  sort: "impressions-desc-within-author";
  authorCount: number;
  postCount: number;
  omittedNearDuplicates: LongformNearDuplicate[];
  authors: LongformAuthor[];
};

const cache = new Map<string, Promise<LongformCollectionFile>>();

export function compareLongformPosts(a: LongformPost, b: LongformPost): number {
  return (
    b.publicMetrics.impression_count - a.publicMetrics.impression_count ||
    b.createdAt.localeCompare(a.createdAt) ||
    b.id.localeCompare(a.id)
  );
}

export function sortLongformPosts(posts: readonly LongformPost[]): LongformPost[] {
  return posts.slice().sort(compareLongformPosts);
}

/** Authors named in the collection stay in the published order. Any other handle follows, by handle. */
export function orderLongformAuthors(authors: readonly LongformAuthor[]): LongformAuthor[] {
  const rank = new Map<string, number>(LONGFORM_AUTHOR_ORDER.map((handle, index) => [handle, index]));
  return authors
    .slice()
    .sort(
      (a, b) =>
        (rank.get(a.handle) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.handle) ?? Number.MAX_SAFE_INTEGER) ||
        a.handle.localeCompare(b.handle),
    );
}

export function longformAuthorId(slug: string): string {
  return `longform-${slug}`;
}

export function longformUrl(basePath = ""): string {
  const base = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath;
  return `${base}/x-posts/longform-by-author.json`;
}

function isLongformFile(data: unknown): data is LongformCollectionFile {
  if (!data || typeof data !== "object") return false;
  const file = data as LongformCollectionFile;
  return file.collectionId === "longform-by-author" && Array.isArray(file.authors) && file.viewFloor === null;
}

async function readCollection(url: string, fetchImpl: typeof fetch): Promise<LongformCollectionFile> {
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`Could not load ${url}`);
  const data: unknown = await response.json();
  if (!isLongformFile(data)) throw new Error(`Collection ${url} is not a longform file`);
  return data;
}

/**
 * Load the static longform collection. The default fetch is cached for the
 * page session. A custom fetch is not cached, so tests can read a fixture
 * without touching the network. This does not call X.
 */
export function loadLongform(
  fetchImpl: typeof fetch = fetch,
  basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "",
): Promise<LongformCollectionFile> {
  const url = longformUrl(basePath);
  if (fetchImpl !== fetch) return readCollection(url, fetchImpl);
  const hit = cache.get(url);
  if (hit) return hit;
  const pending = readCollection(url, fetchImpl);
  cache.set(url, pending);
  pending.catch(() => {
    if (cache.get(url) === pending) cache.delete(url);
  });
  return pending;
}
