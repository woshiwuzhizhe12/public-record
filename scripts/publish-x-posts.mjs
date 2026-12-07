// Merge official X snapshots into static files the site can load on demand.
// This script only reads and writes local JSON. It does not call x.com.
//
//   node scripts/publish-x-posts.mjs snapshot.json [more.json ...]
//
// A snapshot is either the normalized shape (`accounts` plus `posts` keyed by
// handle) or one account whose `posts` field is an array. Accounts already on
// the site and absent from the arguments are kept. Pagination cursors are
// dropped. Post bodies are written to public/x-posts/<handle>/<year>.json.
// src/data/x-posts.json keeps account metadata and year counts only.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const indexPath = join(root, "src/data/x-posts.json");
const publicRoot = join(root, "public/x-posts");
const mediaTypes = new Set(["photo", "video", "animated_gif"]);

const DEFAULT_SOURCE =
  "Public snapshot of official X accounts. Not a complete historical archive and not a live feed. Retweets excluded. Replies and quote posts included. Text longer than 280 characters is the full post text.";

function previewFor(item) {
  if (!item || typeof item !== "object") return null;
  if (!mediaTypes.has(item.type)) return null;
  const candidate = item.previewUrl || (item.type === "photo" ? item.url : item.preview_image_url);
  if (typeof candidate !== "string" || !candidate.startsWith("https://pbs.twimg.com/")) return null;
  const alt = typeof item.alt === "string" && item.alt.trim() ? item.alt.trim() : typeof item.alt_text === "string" && item.alt_text.trim() ? item.alt_text.trim() : null;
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

function sortPosts(posts) {
  return posts.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
}

function dedupe(posts) {
  const seen = new Set();
  const unique = [];
  for (const post of sortPosts(posts)) {
    if (seen.has(post.id)) continue;
    seen.add(post.id);
    unique.push(post);
  }
  return unique;
}

function yearOf(post) {
  const year = Number(String(post.createdAt).slice(0, 4));
  if (!Number.isInteger(year)) throw new Error(`Post ${post.id} has no year`);
  return year;
}

function summarizeYears(posts) {
  const buckets = new Map();
  for (const post of posts) {
    const year = yearOf(post);
    const row = buckets.get(year) ?? { year, count: 0, original: 0, replies: 0 };
    row.count += 1;
    if (post.isReply) row.replies += 1;
    else row.original += 1;
    buckets.set(year, row);
  }
  return [...buckets.values()].sort((a, b) => b.year - a.year);
}

function loadIndex() {
  if (!existsSync(indexPath)) {
    return { fetchedAt: new Date().toISOString(), source: DEFAULT_SOURCE, accounts: [], posts: null };
  }
  return JSON.parse(readFileSync(indexPath, "utf8"));
}

function loadShardPosts() {
  const posts = {};
  if (!existsSync(publicRoot)) return posts;
  for (const handle of readdirSync(publicRoot, { withFileTypes: true })) {
    if (!handle.isDirectory()) continue;
    const list = [];
    const dir = join(publicRoot, handle.name);
    for (const file of readdirSync(dir)) {
      if (!file.endsWith(".json")) continue;
      const parsed = JSON.parse(readFileSync(join(dir, file), "utf8"));
      if (!Array.isArray(parsed)) throw new Error(`${handle.name}/${file} is not a post list`);
      list.push(...parsed.map(cleanPost));
    }
    posts[handle.name] = dedupe(list);
  }
  return posts;
}

function accountFromRaw(raw) {
  const slug = raw.slug ?? (raw.kind === "company" ? raw.companyId : raw.personId);
  if (!slug || !raw.kind) throw new Error("Snapshot account is missing kind or slug");
  const account = {
    kind: raw.kind,
    slug,
    handle: raw.handle ?? null,
    userId: raw.userId ?? null,
    name: raw.name,
    verifiedType: raw.verifiedType ?? null,
    followers: raw.followers ?? null,
    tweetCount: raw.tweetCount ?? null,
    url: raw.url ?? (raw.handle ? `https://x.com/${raw.handle}` : null),
    fetched: 0,
    hasNextPage: Boolean(raw.hasNextPage),
  };
  if (raw.affiliation) account.affiliation = raw.affiliation;
  if (raw.accountCreated) account.accountCreated = raw.accountCreated;
  if (raw.note) account.note = raw.note;
  return account;
}

function ingest(raw) {
  if (Array.isArray(raw.accounts) && raw.posts && !Array.isArray(raw.posts)) {
    const accounts = raw.accounts.map(accountFromRaw);
    const postsByHandle = {};
    for (const account of accounts) {
      if (!account.handle) continue;
      const list = raw.posts[account.handle];
      if (!Array.isArray(list)) continue;
      postsByHandle[account.handle] = dedupe(list.map(cleanPost));
    }
    return { accounts, postsByHandle, fetchedAt: raw.fetchedAt ?? null };
  }

  if (Array.isArray(raw.posts) || raw.handle === null) {
    const account = accountFromRaw(raw);
    const posts = account.handle ? dedupe(raw.posts.map(cleanPost)) : [];
    if (raw.hasNextPage !== undefined) account.hasNextPage = Boolean(raw.hasNextPage);
    return {
      accounts: [account],
      postsByHandle: account.handle ? { [account.handle]: posts } : {},
      fetchedAt: raw.fetchedAt ?? null,
    };
  }

  throw new Error("Unrecognized snapshot. Expected accounts+posts, or one account with a posts array.");
}

function mergeAccount(existing, incoming) {
  const merged = { ...(existing ?? {}), ...incoming };
  if (existing?.note && incoming.note === undefined) merged.note = existing.note;
  if (existing?.affiliation && incoming.affiliation === undefined) merged.affiliation = existing.affiliation;
  if (existing?.accountCreated && incoming.accountCreated === undefined) merged.accountCreated = existing.accountCreated;
  if ((incoming.tweetCount === null || incoming.tweetCount === undefined) && existing?.tweetCount != null) {
    merged.tweetCount = existing.tweetCount;
  }
  if ((incoming.followers === null || incoming.followers === undefined) && existing?.followers != null) {
    merged.followers = existing.followers;
  }
  if ((incoming.verifiedType === null || incoming.verifiedType === undefined) && existing?.verifiedType) {
    merged.verifiedType = existing.verifiedType;
  }
  if ((incoming.userId === null || incoming.userId === undefined) && existing?.userId) merged.userId = existing.userId;
  return merged;
}

function insertAccount(accounts, account) {
  const index = accounts.findIndex((item) => item.slug === account.slug && item.kind === account.kind);
  if (index >= 0) {
    accounts[index] = account;
    return;
  }
  if (account.kind === "person") {
    const firstCompany = accounts.findIndex((item) => item.kind === "company");
    if (firstCompany >= 0) accounts.splice(firstCompany, 0, account);
    else accounts.push(account);
    return;
  }
  accounts.push(account);
}

function finalizeAccount(account, posts) {
  const list = account.handle ? dedupe(posts ?? []) : [];
  const years = summarizeYears(list);
  const next = {
    kind: account.kind,
    slug: account.slug,
    handle: account.handle ?? null,
    userId: account.userId ?? null,
    name: account.name,
    verifiedType: account.verifiedType ?? null,
    followers: account.followers ?? null,
    tweetCount: account.tweetCount ?? null,
    url: account.url ?? null,
    fetched: list.length,
    hasNextPage: Boolean(account.hasNextPage),
    years,
  };
  if (list.length > 0) {
    next.newestId = list[0].id;
    next.oldestId = list[list.length - 1].id;
  }
  if (account.affiliation) next.affiliation = account.affiliation;
  if (account.accountCreated) next.accountCreated = account.accountCreated;
  if (account.confirmation) next.confirmation = account.confirmation;
  if (account.note) next.note = account.note;
  return { account: next, posts: list };
}

const index = loadIndex();
const postsByHandle = index.posts ? Object.fromEntries(Object.entries(index.posts).map(([handle, list]) => [handle, dedupe(list.map(cleanPost))])) : loadShardPosts();
const accounts = Array.isArray(index.accounts) ? index.accounts.map((account) => ({ ...account })) : [];
let fetchedAt = index.fetchedAt ?? new Date().toISOString();

for (const path of process.argv.slice(2)) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  const incoming = ingest(raw);
  if (incoming.fetchedAt && Date.parse(incoming.fetchedAt) > Date.parse(fetchedAt)) fetchedAt = incoming.fetchedAt;
  for (const account of incoming.accounts) {
    const existing = accounts.find((item) => item.slug === account.slug && item.kind === account.kind);
    const merged = mergeAccount(existing, account);
    insertAccount(accounts, merged);
    if (account.handle) postsByHandle[account.handle] = incoming.postsByHandle[account.handle] ?? [];
  }
}

const finalized = accounts.map((account) => finalizeAccount(account, account.handle ? postsByHandle[account.handle] : []));
const keptHandles = new Set(finalized.map((item) => item.account.handle).filter(Boolean));

mkdirSync(publicRoot, { recursive: true });
for (const handle of readdirSync(publicRoot, { withFileTypes: true })) {
  if (handle.isDirectory() && !keptHandles.has(handle.name)) rmSync(join(publicRoot, handle.name), { recursive: true, force: true });
}

for (const item of finalized) {
  const handle = item.account.handle;
  if (!handle) continue;
  const dir = join(publicRoot, handle);
  if (item.posts.length === 0) {
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
    continue;
  }
  mkdirSync(dir, { recursive: true });
  const byYear = new Map();
  for (const post of item.posts) {
    const year = yearOf(post);
    const list = byYear.get(year) ?? [];
    list.push(post);
    byYear.set(year, list);
  }
  const keep = new Set();
  for (const [year, list] of byYear) {
    const filename = `${year}.json`;
    keep.add(filename);
    writeFileSync(join(dir, filename), `${JSON.stringify(sortPosts(list), null, 2)}\n`);
  }
  if (existsSync(dir)) {
    for (const file of readdirSync(dir)) {
      if (file.endsWith(".json") && !keep.has(file)) rmSync(join(dir, file));
    }
  }
}

const written = {
  fetchedAt,
  source: index.source || DEFAULT_SOURCE,
  accounts: finalized.map((item) => item.account),
};
writeFileSync(indexPath, `${JSON.stringify(written, null, 2)}\n`);

for (const item of finalized) {
  const handle = item.account.handle ?? "(no handle)";
  const years = item.account.years.map((row) => row.year).join(",");
  console.log(`${item.account.slug}\t${handle}\t${item.posts.length} posts\tyears ${years || "-"}\tnext ${item.account.hasNextPage}`);
}
console.log(`wrote ${indexPath}`);
