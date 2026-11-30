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

export type XYearShard = {
  year: number;
  count: number;
  original: number;
  replies: number;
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
  years: XYearShard[];
  newestId?: string;
  oldestId?: string;
  affiliation?: string;
  accountCreated?: string;
  note?: string;
  confirmation?: "unconfirmed";
};

type SnapshotFile = {
  fetchedAt: string;
  source: string;
  accounts: XAccount[];
};

const snapshot = raw as SnapshotFile;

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

/** Posts saved in the static snapshot. Year files are loaded separately. */
export function savedCount(account: XAccount | undefined): number {
  if (!account) return 0;
  if (account.years.length > 0) return account.years.reduce((sum, row) => sum + row.count, 0);
  return account.fetched;
}
