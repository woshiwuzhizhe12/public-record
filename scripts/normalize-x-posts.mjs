// Turn a raw official-posts export into one normalized JSON file.
// This script only reads and writes local JSON. It does not call x.com.
//
//   node scripts/normalize-x-posts.mjs raw.json /tmp/normalized.json
//   node scripts/publish-x-posts.mjs /tmp/normalized.json
//
// The raw file is the shape of a collection export: accounts[], posts by
// handle, and meta[handle].{fetched,resultCount,newestId,oldestId,nextToken}.
// Pagination cursors are dropped. Retweets are not added back.
// publish-x-posts.mjs merges that file into the static year shards. Do not
// commit the normalized file as src/data/x-posts.json: that index stays small.

import { readFileSync, writeFileSync } from "node:fs";

const inputPath = process.argv[2];
const outputPath = process.argv[3];
if (!inputPath || !outputPath) {
  console.error("Usage: node scripts/normalize-x-posts.mjs <raw.json> <out.json>");
  process.exit(1);
}

const raw = JSON.parse(readFileSync(inputPath, "utf8"));
const mediaTypes = new Set(["photo", "video", "animated_gif"]);

function previewFor(item) {
  if (!item || typeof item !== "object") return null;
  if (!mediaTypes.has(item.type)) return null;
  const candidate = item.type === "photo" ? item.url : item.preview_image_url;
  if (typeof candidate !== "string" || !candidate.startsWith("https://pbs.twimg.com/")) return null;
  const alt = typeof item.alt_text === "string" && item.alt_text.trim() ? item.alt_text.trim() : null;
  return { type: item.type, previewUrl: candidate, alt };
}

function cleanPost(post) {
  const media = Array.isArray(post.media) ? post.media.map(previewFor).filter(Boolean) : [];
  const metrics = post.publicMetrics ?? {};
  return {
    id: String(post.id),
    url: String(post.url),
    createdAt: String(post.createdAt),
    text: typeof post.text === "string" ? post.text : "",
    isReply: Boolean(post.isReply),
    isQuote: Boolean(post.isQuote),
    publicMetrics: {
      bookmark_count: Number(metrics.bookmark_count ?? 0),
      impression_count: Number(metrics.impression_count ?? 0),
      like_count: Number(metrics.like_count ?? 0),
      quote_count: Number(metrics.quote_count ?? 0),
      reply_count: Number(metrics.reply_count ?? 0),
      retweet_count: Number(metrics.retweet_count ?? 0),
    },
    media,
  };
}

function cleanAccount(account) {
  const handle = account.handle ?? null;
  const meta = handle ? raw.meta?.[handle] : undefined;
  const slug = account.kind === "company" ? account.companyId : account.personId;
  const cleaned = {
    kind: account.kind,
    slug,
    handle,
    userId: account.userId ?? null,
    name: account.name,
    verifiedType: account.verifiedType ?? null,
    followers: account.followers ?? null,
    tweetCount: account.tweetCount ?? null,
    url: account.url ?? null,
    fetched: meta?.fetched ?? 0,
    hasNextPage: Boolean(meta?.nextToken),
  };
  if (meta?.newestId) cleaned.newestId = meta.newestId;
  if (meta?.oldestId) cleaned.oldestId = meta.oldestId;
  if (account.affiliation) cleaned.affiliation = account.affiliation;
  if (account.personId === "jensen-huang") cleaned.accountCreated = "2026-06-26";
  if (account.note) cleaned.note = account.note;
  return cleaned;
}

const accounts = (raw.accounts ?? []).map(cleanAccount);
const posts = {};
for (const account of accounts) {
  if (!account.handle) continue;
  const list = raw.posts?.[account.handle];
  if (!Array.isArray(list) || list.length === 0) continue;
  posts[account.handle] = list.map(cleanPost);
}

const cleaned = {
  fetchedAt: raw.fetchedAt,
  source:
    "Public snapshot of official X accounts. Not a complete historical archive and not a live feed. Retweets excluded. Replies and quote posts included. Text longer than 280 characters is the full post text.",
  accounts,
  posts,
};

writeFileSync(outputPath, `${JSON.stringify(cleaned, null, 2)}\n`);

const counts = Object.entries(posts).map(([handle, list]) => {
  const longest = list.reduce((max, post) => Math.max(max, post.text.length), 0);
  const replies = list.filter((post) => post.isReply).length;
  const withMedia = list.filter((post) => post.media.length > 0).length;
  return `${handle}: ${list.length} posts, ${replies} replies, ${withMedia} with media, longest ${longest}`;
});
console.log(counts.join("\n"));
console.log(`accounts: ${accounts.length}`);
console.log(`wrote ${outputPath}`);
