import type { XMedia, XMetrics, XPost } from "../data/x-posts";

/**
 * Articles a reader saves by hand. The site has no accounts and no server,
 * so the list lives in this browser under CLASSICS_KEY. Each record keeps
 * enough of the post to render on the Classics page if the source file changes.
 */
export const CLASSICS_KEY = "pr-classics";

export type ArticleStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export type SavedArticle = {
  id: string;
  author: string;
  handle: string;
  date: string;
  text: string;
  metrics: XMetrics;
  url: string;
  authorZh?: string;
  authorHref?: string;
  isReply: boolean;
  isQuote: boolean;
  media: XMedia[];
  savedAt: string;
};

export type SaveTarget = {
  author: string;
  authorZh?: string;
  handle: string;
  authorHref?: string;
};

export function articleFromPost(post: XPost, meta: SaveTarget, savedAt = new Date().toISOString()): SavedArticle {
  const authorZh = meta.authorZh && meta.authorZh !== meta.author ? meta.authorZh : undefined;
  return {
    id: post.id,
    author: meta.author,
    handle: meta.handle,
    date: post.createdAt,
    text: post.text,
    metrics: { ...post.publicMetrics },
    url: post.url,
    ...(authorZh ? { authorZh } : {}),
    ...(meta.authorHref ? { authorHref: meta.authorHref } : {}),
    isReply: post.isReply,
    isQuote: post.isQuote,
    media: post.media.map((item) => ({ ...item })),
    savedAt,
  };
}

export function articleToPost(article: SavedArticle): XPost {
  return {
    id: article.id,
    url: article.url,
    createdAt: article.date,
    text: article.text,
    isReply: article.isReply,
    isQuote: article.isQuote,
    publicMetrics: article.metrics,
    media: article.media,
  };
}

/** Chinese label only when this site already has one. Essay authors keep the English name. */
export function articleAuthorName(article: Pick<SavedArticle, "author" | "authorZh">, lang: "en" | "zh"): string {
  if (lang === "zh" && article.authorZh) return article.authorZh;
  return article.author;
}

export function articleAuthorHref(article: Pick<SavedArticle, "handle" | "authorHref">): string {
  return article.authorHref || `https://x.com/${article.handle}`;
}

export function saveArticle(articles: readonly SavedArticle[], article: SavedArticle): SavedArticle[] {
  return [article, ...articles.filter((item) => item.id !== article.id)];
}

export function removeArticle(articles: readonly SavedArticle[], id: string): SavedArticle[] {
  return articles.filter((item) => item.id !== id);
}

function metric(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}

function metricsOf(value: unknown): XMetrics | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const impression = metric(row.impression_count);
  const like = metric(row.like_count);
  const reply = metric(row.reply_count);
  const retweet = metric(row.retweet_count);
  const quote = metric(row.quote_count);
  const bookmark = metric(row.bookmark_count);
  if (impression == null || like == null || reply == null || retweet == null || quote == null || bookmark == null) return null;
  return {
    bookmark_count: bookmark,
    impression_count: impression,
    like_count: like,
    quote_count: quote,
    reply_count: reply,
    retweet_count: retweet,
  };
}

function mediaOf(value: unknown): XMedia[] {
  if (!Array.isArray(value)) return [];
  const media: XMedia[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (row.type !== "photo" && row.type !== "video" && row.type !== "animated_gif") continue;
    if (typeof row.previewUrl !== "string") continue;
    media.push({
      type: row.type,
      previewUrl: row.previewUrl,
      alt: typeof row.alt === "string" ? row.alt : null,
    });
  }
  return media;
}

function parseArticle(value: unknown): SavedArticle | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || !row.id) return null;
  if (typeof row.author !== "string" || !row.author) return null;
  if (typeof row.handle !== "string" || !row.handle) return null;
  if (typeof row.date !== "string" || !row.date) return null;
  if (typeof row.text !== "string") return null;
  if (typeof row.url !== "string" || !row.url) return null;
  const metrics = metricsOf(row.metrics);
  if (!metrics) return null;
  const authorZh = typeof row.authorZh === "string" && row.authorZh && row.authorZh !== row.author ? row.authorZh : undefined;
  const authorHref = typeof row.authorHref === "string" && row.authorHref ? row.authorHref : undefined;
  return {
    id: row.id,
    author: row.author,
    handle: row.handle,
    date: row.date,
    text: row.text,
    metrics,
    url: row.url,
    ...(authorZh ? { authorZh } : {}),
    ...(authorHref ? { authorHref } : {}),
    isReply: row.isReply === true,
    isQuote: row.isQuote === true,
    media: mediaOf(row.media),
    savedAt: typeof row.savedAt === "string" && row.savedAt ? row.savedAt : row.date,
  };
}

export function readClassics(storage: Pick<ArticleStore, "getItem">): SavedArticle[] {
  try {
    const raw = storage.getItem(CLASSICS_KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    const articles: SavedArticle[] = [];
    for (const item of data) {
      const article = parseArticle(item);
      if (!article || seen.has(article.id)) continue;
      seen.add(article.id);
      articles.push(article);
    }
    return articles;
  } catch {
    return [];
  }
}

export function writeClassics(storage: Pick<ArticleStore, "setItem">, articles: readonly SavedArticle[]): void {
  storage.setItem(CLASSICS_KEY, JSON.stringify(articles));
}
