// Rebuild public/x-posts/high-views.json from the year files already on disk,
// plus any extra local snapshots passed as arguments. This script only reads
// and writes local JSON. It does not call X, and it does not publish year files
// or src/data/x-posts.json.
//
//   node scripts/build-high-views.mjs [extra.json ...]
//
// An extra file may be the research collection (`posts` is an array of posts
// that already carry handle, slug, kind, name, and nameZh), a normalized
// archive (`posts` keyed by handle), or one account with a `posts` array.
//
// Union key is handle + id. A later copy replaces an earlier one only when its
// impression_count is greater or equal, so a positive view count is never
// replaced by a smaller one. Likes are not used.
//
// The High views page also merges public/x-posts/longform-by-author.json.
// This script keeps the view floor. It does not copy those essays into this file.
//
// A post is kept only when it is not a retweet and it passes the shared rule
// in src/lib/high-view-rules.mjs:
//   visible text >= 500 Unicode characters, after HTML unescape, stripping
//   http(s) URLs, stripping leading @mentions on replies, and collapsing
//   whitespace
//   and impression_count >= 10_000_000
//   or the author is not @elonmusk and impression_count >= 3_000_000
// A missing count, or 0, does not qualify. Text that exists only in an image
// or a video does not count. Replies stay when they clear both bars.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  HIGH_VIEW_GLOBAL_MIN,
  HIGH_VIEW_MIN_VISIBLE_CHARS,
  HIGH_VIEW_OTHER_ACCOUNT_MIN,
  HIGH_VIEW_RULE,
  qualifiesForHighViews,
} from "../src/lib/high-view-rules.mjs";

const SOURCE =
  "Unofficial public snapshot of official X accounts. Not a complete historical archive and not a live feed. Retweets excluded. Replies and quote posts included when they qualify. Long posts only: after HTML unescape, stripping http(s) URLs, stripping leading @mentions on replies, and collapsing whitespace, the remaining text must be at least 500 Unicode characters. Text that exists only in an image or a video does not count. Ranked by the saved X view count (publicMetrics.impression_count), not by likes. A post is included when that count is at least 10000000, or when the author is not @elonmusk and the count is at least 3000000. Counts stay as saved until this file is rebuilt.";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const indexPath = join(root, "src/data/x-posts.json");
const cataloguePath = join(root, "src/data/catalogue.json");
const publicRoot = join(root, "public/x-posts");
const outPath = join(publicRoot, "high-views.json");
const mediaTypes = new Set(["photo", "video", "animated_gif"]);

const COMPANY_NAMES = {
  amd: { name: "AMD", nameZh: "超威" },
  apple: { name: "Apple", nameZh: "苹果" },
  nvidia: { name: "NVIDIA", nameZh: "英伟达" },
  spacex: { name: "SpaceX", nameZh: "太空探索技术公司" },
  tesla: { name: "Tesla", nameZh: "特斯拉" },
};

function isRetweet(raw) {
  if (!raw || typeof raw !== "object") return false;
  if (raw.isRetweet === true || raw.retweeted === true) return true;
  const refs = raw.referenced_tweets ?? raw.referencedTweets;
  return Array.isArray(refs) && refs.some((item) => item?.type === "retweeted");
}

function metricsOf(post) {
  const metrics = post.publicMetrics ?? {};
  return {
    bookmark_count: Number(metrics.bookmark_count ?? 0),
    impression_count: Number(metrics.impression_count ?? 0),
    like_count: Number(metrics.like_count ?? 0),
    quote_count: Number(metrics.quote_count ?? 0),
    reply_count: Number(metrics.reply_count ?? 0),
    retweet_count: Number(metrics.retweet_count ?? 0),
  };
}

function mediaOf(post) {
  if (!Array.isArray(post.media)) return [];
  const media = [];
  for (const item of post.media) {
    if (!item || typeof item !== "object") continue;
    if (!mediaTypes.has(item.type)) continue;
    if (typeof item.previewUrl !== "string" || !item.previewUrl.startsWith("https://pbs.twimg.com/")) continue;
    const alt = typeof item.alt === "string" && item.alt.trim() ? item.alt : null;
    media.push({ type: item.type, previewUrl: item.previewUrl, alt });
  }
  return media;
}

function postOf(raw) {
  if (!raw || typeof raw.id !== "string" && typeof raw.id !== "number") return null;
  const id = String(raw.id);
  if (!id || typeof raw.createdAt !== "string" || typeof raw.url !== "string") return null;
  return {
    id,
    url: String(raw.url),
    createdAt: String(raw.createdAt),
    text: typeof raw.text === "string" ? raw.text : "",
    isReply: Boolean(raw.isReply),
    isQuote: Boolean(raw.isQuote),
    publicMetrics: metricsOf(raw),
    media: mediaOf(raw),
  };
}

function identityOf(raw) {
  if (!raw || typeof raw.handle !== "string" || !raw.handle) return null;
  if (typeof raw.slug !== "string" || (raw.kind !== "person" && raw.kind !== "company")) return null;
  if (typeof raw.name !== "string" || typeof raw.nameZh !== "string") return null;
  return { handle: raw.handle, slug: raw.slug, kind: raw.kind, name: raw.name, nameZh: raw.nameZh };
}

function compareViews(a, b) {
  return (
    b.publicMetrics.impression_count - a.publicMetrics.impression_count ||
    b.createdAt.localeCompare(a.createdAt) ||
    b.id.localeCompare(a.id)
  );
}

function collectFetchedAt(value, found, key = "") {
  if (typeof value === "string") {
    if ((key === "fetchedAt" || key.endsWith("FetchedAt")) && Number.isFinite(Date.parse(value))) found.push(value);
    return;
  }
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) collectFetchedAt(item, found, key);
    return;
  }
  for (const [childKey, child] of Object.entries(value)) collectFetchedAt(child, found, childKey);
}

function loadNames() {
  const catalogue = JSON.parse(readFileSync(cataloguePath, "utf8"));
  const people = new Map();
  for (const person of catalogue.people ?? []) {
    if (person?.slug) people.set(person.slug, person);
  }
  return people;
}

function identityForAccount(account, people) {
  if (!account?.handle || !account.slug) return null;
  if (account.kind === "company") {
    const company = COMPANY_NAMES[account.slug];
    return {
      handle: account.handle,
      slug: account.slug,
      kind: "company",
      name: company?.name ?? account.name,
      nameZh: company?.nameZh ?? account.name,
    };
  }
  const person = people.get(account.slug);
  return {
    handle: account.handle,
    slug: account.slug,
    kind: "person",
    name: person?.name ?? account.name,
    nameZh: person?.nameZh ?? account.name,
  };
}

const index = JSON.parse(readFileSync(indexPath, "utf8"));
const people = loadNames();
const accountsByHandle = new Map();
for (const account of index.accounts ?? []) {
  if (!account?.handle) continue;
  accountsByHandle.set(account.handle, account);
}

const fetchedAts = [];
collectFetchedAt(index, fetchedAts);
const byKey = new Map();
const liveIds = new Set();

function consider(handle, raw, identity) {
  if (!accountsByHandle.has(handle)) return;
  if (isRetweet(raw)) return;
  const post = postOf(raw);
  if (!post) return;
  const key = `${handle}\t${post.id}`;
  const accountIdentity = identityForAccount(accountsByHandle.get(handle), people);
  const nextIdentity = accountIdentity ?? identity;
  const prev = byKey.get(key);
  if (!prev) {
    byKey.set(key, { handle, post, identity: nextIdentity ?? accountIdentity });
    return;
  }
  const nextViews = post.publicMetrics.impression_count;
  const prevViews = prev.post.publicMetrics.impression_count;
  if (nextViews >= prevViews) {
    byKey.set(key, { handle, post, identity: nextIdentity ?? prev.identity ?? accountIdentity });
  } else if (!prev.identity && nextIdentity) {
    prev.identity = nextIdentity;
  }
}

function considerList(handle, list, identity) {
  if (!Array.isArray(list)) return;
  for (const raw of list) consider(handle, raw, identity ?? identityOf(raw));
}

if (existsSync(publicRoot)) {
  for (const entry of readdirSync(publicRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const handle = entry.name;
    const dir = join(publicRoot, handle);
    for (const file of readdirSync(dir)) {
      if (!file.endsWith(".json")) continue;
      const parsed = JSON.parse(readFileSync(join(dir, file), "utf8"));
      if (!Array.isArray(parsed)) throw new Error(`${handle}/${file} is not a post list`);
      for (const raw of parsed) {
        const post = postOf(raw);
        if (post) liveIds.add(`${handle}\t${post.id}`);
      }
      considerList(handle, parsed, identityForAccount(accountsByHandle.get(handle), people));
    }
  }
}

for (const path of process.argv.slice(2)) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  collectFetchedAt(raw, fetchedAts);
  if (Array.isArray(raw)) {
    for (const post of raw) {
      if (typeof post?.handle === "string") consider(post.handle, post, identityOf(post));
    }
    continue;
  }
  if (Array.isArray(raw.posts)) {
    for (const post of raw.posts) {
      const handle = typeof post?.handle === "string" ? post.handle : raw.handle;
      if (typeof handle !== "string") throw new Error(`${path} has a post without a handle`);
      consider(handle, post, identityOf(post) ?? identityOf(raw));
    }
    continue;
  }
  if (raw.posts && typeof raw.posts === "object") {
    for (const [handle, list] of Object.entries(raw.posts)) considerList(handle, list, null);
    continue;
  }
  throw new Error(`Unrecognized snapshot: ${path}`);
}

const selected = [];
for (const row of byKey.values()) {
  if (!qualifiesForHighViews(row.post, row.handle)) continue;
  if (!row.identity?.slug || !row.identity.name || !row.identity.nameZh) {
    throw new Error(`Post ${row.handle}/${row.post.id} is missing an account name`);
  }
  selected.push(row);
}
selected.sort((a, b) => compareViews(a.post, b.post));

const posts = selected.map((row, index) => ({
  rank: index + 1,
  handle: row.identity.handle,
  slug: row.identity.slug,
  kind: row.identity.kind,
  name: row.identity.name,
  nameZh: row.identity.nameZh,
  id: row.post.id,
  url: row.post.url,
  createdAt: row.post.createdAt,
  text: row.post.text,
  isReply: row.post.isReply,
  isQuote: row.post.isQuote,
  publicMetrics: row.post.publicMetrics,
  media: row.post.media,
  inLiveSiteSnapshot: liveIds.has(`${row.handle}\t${row.post.id}`),
}));

const fetchedAt = fetchedAts.reduce((latest, value) => {
  if (!latest) return value;
  return Date.parse(value) > Date.parse(latest) ? value : latest;
}, index.fetchedAt ?? "");

const file = {
  collectionId: "high-views",
  fetchedAt,
  source: SOURCE,
  metric: "publicMetrics.impression_count",
  threshold: {
    globalMin: HIGH_VIEW_GLOBAL_MIN,
    otherAccountMin: HIGH_VIEW_OTHER_ACCOUNT_MIN,
    visibleCharsMin: HIGH_VIEW_MIN_VISIBLE_CHARS,
    rule: HIGH_VIEW_RULE,
  },
  sort: "impressions-desc",
  count: posts.length,
  posts,
};

writeFileSync(outPath, `${JSON.stringify(file, null, 2)}\n`);

const byHandle = new Map();
let archiveOnly = 0;
for (const post of posts) {
  byHandle.set(post.handle, (byHandle.get(post.handle) ?? 0) + 1);
  if (!post.inLiveSiteSnapshot) archiveOnly += 1;
}
console.log(`wrote ${outPath}`);
console.log(`count ${posts.length}`);
for (const [handle, count] of byHandle) console.log(`${handle}\t${count}`);
console.log(`not in live year files\t${archiveOnly}`);
