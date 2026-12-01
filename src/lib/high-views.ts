import type { XPost } from "../data/x-posts";

/**
 * Long-form rule, then the two-tier view rule. Both live in high-view-rules.mjs
 * so scripts/build-high-views.mjs applies the same normalization.
 * A post qualifies when visible text is at least 500 Unicode characters and
 * impression_count >= 10,000,000, or the author is not @elonmusk and
 * impression_count >= 3,000,000. Likes are not a substitute. A missing count
 * or 0 does not qualify.
 */
export {
  HIGH_VIEW_GLOBAL_MIN,
  HIGH_VIEW_MIN_VISIBLE_CHARS,
  HIGH_VIEW_MUSK_HANDLE,
  HIGH_VIEW_OTHER_ACCOUNT_MIN,
  HIGH_VIEW_RULE,
  htmlUnescape,
  meetsHighViewThreshold,
  meetsLongformRule,
  qualifiesForHighViews,
  visibleCharCount,
  visiblePostText,
} from "./high-view-rules.mjs";

export type HighViewSort = "views" | "newest";

export type HighViewPost = XPost & {
  handle: string;
  slug: string;
  kind: "person" | "company";
  name: string;
  nameZh: string;
  rank?: number;
  inLiveSiteSnapshot?: boolean;
};

export type HighViewCollectionFile = {
  collectionId: "high-views";
  fetchedAt: string;
  source: string;
  metric: "publicMetrics.impression_count";
  threshold: {
    globalMin: number;
    otherAccountMin: number;
    visibleCharsMin: number;
    rule: string;
  };
  sort: "impressions-desc";
  count: number;
  posts: HighViewPost[];
};

const cache = new Map<string, Promise<HighViewCollectionFile>>();

export function parseHighViewSort(value: string | null | undefined): HighViewSort {
  return value === "newest" ? "newest" : "views";
}

export function compareHighViews(a: HighViewPost, b: HighViewPost, sort: HighViewSort = "views"): number {
  if (sort === "newest") return b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);
  return (
    b.publicMetrics.impression_count - a.publicMetrics.impression_count ||
    b.createdAt.localeCompare(a.createdAt) ||
    b.id.localeCompare(a.id)
  );
}

export function sortHighViews(posts: readonly HighViewPost[], sort: HighViewSort = "views"): HighViewPost[] {
  return posts.slice().sort((a, b) => compareHighViews(a, b, sort));
}

export function filterHighViews(
  posts: readonly HighViewPost[],
  account: { kind: "person" | "company"; slug: string } | null,
): HighViewPost[] {
  if (!account) return [...posts];
  return posts.filter((post) => post.kind === account.kind && post.slug === account.slug);
}

/** A person or company query may pre-select a chip. Neither is required. */
export function selectedHighViewAccount(search: {
  get(name: string): string | null;
}): { kind: "person" | "company"; slug: string } | null {
  const company = search.get("company");
  if (company) return { kind: "company", slug: company };
  const person = search.get("person");
  if (person) return { kind: "person", slug: person };
  return null;
}

export function highViewsHref(input: {
  sort?: HighViewSort;
  account?: { kind: "person" | "company"; slug: string } | null;
}): string {
  const params = new URLSearchParams();
  if (input.sort === "newest") params.set("sort", "newest");
  if (input.account) params.set(input.account.kind === "company" ? "company" : "person", input.account.slug);
  const qs = params.toString();
  return qs ? `/high-views?${qs}` : "/high-views";
}

export function highViewAuthorHref(post: Pick<HighViewPost, "kind" | "slug">): string {
  const key = post.kind === "company" ? "company" : "person";
  return `/?${key}=${encodeURIComponent(post.slug)}&view=posts`;
}

export function highViewAuthorName(post: Pick<HighViewPost, "name" | "nameZh">, lang: "en" | "zh"): string {
  return lang === "zh" ? post.nameZh : post.name;
}

export function highViewsUrl(basePath = ""): string {
  const base = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath;
  return `${base}/x-posts/high-views.json`;
}

function isHighViewFile(data: unknown): data is HighViewCollectionFile {
  if (!data || typeof data !== "object") return false;
  const file = data as HighViewCollectionFile;
  return file.collectionId === "high-views" && Array.isArray(file.posts);
}

async function readCollection(url: string, fetchImpl: typeof fetch): Promise<HighViewCollectionFile> {
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`Could not load ${url}`);
  const data: unknown = await response.json();
  if (!isHighViewFile(data)) throw new Error(`Collection ${url} is not a high-view file`);
  return data;
}

/**
 * Load the static high-view collection. The default fetch is cached for the
 * page session. A custom fetch is not cached, so tests can read a fixture
 * without touching the network. This does not call X.
 */
export function loadHighViews(
  fetchImpl: typeof fetch = fetch,
  basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "",
): Promise<HighViewCollectionFile> {
  const url = highViewsUrl(basePath);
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
