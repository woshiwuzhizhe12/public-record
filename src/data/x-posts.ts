import raw from "./x-posts.json" with { type: "json" };

export type XMedia = {
  type: "photo" | "video" | "animated_gif";
  previewUrl: string;
  alt: string | null;
};

export type XMetrics = {
  bookmark_count: number;
  impression_count: number;
  like_count: number;
  quote_count: number;
  reply_count: number;
  retweet_count: number;
};

export type XPost = {
  id: string;
  url: string;
  createdAt: string;
  text: string;
  isReply: boolean;
  isQuote: boolean;
  publicMetrics: XMetrics;
  media: XMedia[];
};

export type XAccount = {
  kind: "person" | "company";
  slug: string;
  handle: string | null;
  userId: string | null;
  name: string;
  verifiedType: "blue" | "business" | null;
  followers: number | null;
  tweetCount: number | null;
  url: string | null;
  fetched: number;
  hasNextPage: boolean;
  newestId?: string;
  oldestId?: string;
  affiliation?: string;
  accountCreated?: string;
  note?: string;
};

type SnapshotFile = {
  fetchedAt: string;
  source: string;
  accounts: XAccount[];
  posts: Record<string, XPost[]>;
};

const snapshot = raw as SnapshotFile;

const postsByHandle = new Map<string, XPost[]>(
  Object.entries(snapshot.posts).map(([handle, posts]) => [
    handle,
    posts.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)),
  ]),
);

const personAccounts = new Map<string, XAccount>();
const companyAccounts = new Map<string, XAccount>();
for (const account of snapshot.accounts) {
  const bucket = account.kind === "company" ? companyAccounts : personAccounts;
  bucket.set(account.slug, account);
}

export const xAccounts: readonly XAccount[] = snapshot.accounts;
export const xFetchedAt = snapshot.fetchedAt;
export const xSource = snapshot.source;

export function accountForPerson(slug: string): XAccount | undefined {
  return personAccounts.get(slug);
}

export function accountForCompany(slug: string): XAccount | undefined {
  return companyAccounts.get(slug);
}

export function postsFor(account: XAccount | undefined): XPost[] {
  if (!account?.handle) return [];
  return postsByHandle.get(account.handle) ?? [];
}
