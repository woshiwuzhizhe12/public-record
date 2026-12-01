"use client";

import Link from "next/link";
import type { XPost } from "@/data/x-posts";
import { useI18n } from "@/lib/i18n";
import { formatCount, formatXTimestamp, linkifyPost } from "@/lib/x-posts";
import { cn } from "cn";

export function XPostRow({
  post,
  emphasizeViews = false,
  author,
}: {
  post: XPost;
  emphasizeViews?: boolean;
  author?: { href: string; name: string; handle: string };
}) {
  const { lang, t } = useI18n();
  const metrics = [
    [post.publicMetrics.impression_count, t.xViews, true],
    [post.publicMetrics.like_count, t.xLikes, false],
    [post.publicMetrics.reply_count, t.xReplyNoun, false],
    [post.publicMetrics.retweet_count, t.xReposts, false],
  ] as const;
  return (
    <li className="py-5">
      {author ? (
        <p className="mb-1 flex flex-wrap items-baseline gap-x-2 text-sm">
          <Link href={author.href} className="font-semibold text-foreground hover:underline">
            {author.name}
          </Link>
          <Link href={author.href} className="text-muted-foreground hover:text-foreground hover:underline">
            @{author.handle}
          </Link>
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <a href={post.url} target="_blank" rel="noreferrer" className="hover:text-foreground hover:underline">
          <time dateTime={post.createdAt}>{formatXTimestamp(post.createdAt, lang)}</time>
        </a>
        {post.isReply ? <Mark>{t.xReply}</Mark> : null}
        {post.isQuote ? <Mark>{t.xQuote}</Mark> : null}
      </div>
      <p className="mt-2 text-[15.5px] leading-7 break-words whitespace-pre-wrap">
        {linkifyPost(post.text).map((part, index) =>
          part.kind === "text" ? (
            <span key={index}>{part.value}</span>
          ) : (
            <a key={index} href={part.href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              {part.value}
            </a>
          ),
        )}
      </p>
      <PostMedia post={post} />
      <p className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {metrics.map(([count, label, isViews]) => (
          <span key={label} className={isViews && emphasizeViews ? "text-base" : undefined}>
            <span className="font-semibold text-foreground tabular-nums">{formatCount(count, lang)}</span> {label}
          </span>
        ))}
        <a href={post.url} target="_blank" rel="noreferrer" className="font-semibold text-foreground underline underline-offset-4">
          {t.xOpenPost}
        </a>
      </p>
    </li>
  );
}

function PostMedia({ post }: { post: XPost }) {
  const { t } = useI18n();
  const media = post.media.filter((item) => item.previewUrl.startsWith("https://pbs.twimg.com/"));
  if (media.length === 0) return null;
  return (
    <div className={cn("mt-3 grid gap-2", media.length > 1 && "sm:grid-cols-2")}>
      {media.map((item) => (
        <a
          key={item.previewUrl}
          href={post.url}
          target="_blank"
          rel="noreferrer"
          className="group relative block overflow-hidden rounded-lg bg-muted"
        >
          {/* Hotlinked from X. Do not optimize or re-host. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.previewUrl}
            alt={item.alt ?? ""}
            loading="lazy"
            className="max-h-80 w-full object-cover"
            onError={(event) => event.currentTarget.parentElement?.classList.add("hidden")}
          />
          {item.type === "photo" ? null : (
            <span className="absolute bottom-2 left-2 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase">
              {item.type === "video" ? t.xVideo : t.xGif}
            </span>
          )}
        </a>
      ))}
    </div>
  );
}

function Mark({ children }: { children: string }) {
  return <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold tracking-[0.12em] uppercase">{children}</span>;
}
