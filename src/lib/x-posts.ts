export type PostKindFilter = "all" | "original" | "replies";

export type XAccountState = "unlisted" | "no-account" | "unconfirmed" | "no-posts" | "snapshot";

type AccountLike = {
  handle: string | null;
  tweetCount: number | null;
  hasNextPage: boolean;
  fetched: number;
  confirmation?: "unconfirmed" | null;
};

export type TextPart =
  | { kind: "text"; value: string }
  | { kind: "mention"; value: string; href: string }
  | { kind: "link"; value: string; href: string };

const TOKEN = /(@[A-Za-z0-9_]{1,15})|(https?:\/\/[^\s<]+)/g;

export function parsePostFilter(value: string | null | undefined): PostKindFilter {
  if (value === "original" || value === "replies") return value;
  return "all";
}

export function filterPosts<T extends { isReply: boolean }>(posts: readonly T[], filter: PostKindFilter): T[] {
  if (filter === "original") return posts.filter((post) => !post.isReply);
  if (filter === "replies") return posts.filter((post) => post.isReply);
  return [...posts];
}

export function accountState(account: AccountLike | undefined): XAccountState {
  if (!account) return "unlisted";
  if (!account.handle) return account.confirmation === "unconfirmed" ? "unconfirmed" : "no-account";
  if (account.tweetCount === 0) return "no-posts";
  return "snapshot";
}

/** The export has no further page. Still a snapshot: retweets were excluded, and the list is not live. */
export function isNearComplete(account: AccountLike): boolean {
  return account.hasNextPage === false && account.fetched > 0 && (account.tweetCount ?? 0) > 0;
}

export function snapshotDay(fetchedAt: string): string {
  return fetchedAt.slice(0, 10);
}

export function formatCount(n: number, lang: "en" | "zh"): string {
  return new Intl.NumberFormat(lang === "zh" ? "zh-CN" : "en-US").format(n);
}

export function formatXTimestamp(iso: string, lang: "en" | "zh"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  if (lang === "zh") return `${year}年${month}月${day}日 ${hours}:${minutes} UTC`;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[month - 1]} ${day}, ${year} · ${hours}:${minutes} UTC`;
}

export function linkifyPost(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ kind: "text", value: text.slice(last, index) });
    const token = match[0];
    if (token.startsWith("@")) {
      parts.push({ kind: "mention", value: token, href: `https://x.com/${token.slice(1)}` });
      last = index + token.length;
      continue;
    }
    const trimmed = token.replace(/[),.;!?]+$/g, "");
    parts.push({ kind: "link", value: trimmed, href: trimmed });
    last = index + trimmed.length;
  }
  if (last < text.length) parts.push({ kind: "text", value: text.slice(last) });
  return parts;
}

export function appendPostsView(href: string, view: string | null | undefined, only: string | null | undefined): string {
  if (view !== "posts") return href;
  const [path, query] = href.split("?");
  const params = new URLSearchParams(query ?? "");
  params.set("view", "posts");
  if (only === "original" || only === "replies") params.set("only", only);
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}
