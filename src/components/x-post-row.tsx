"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import type { XPost } from "@/data/x-posts";
import { useClassics } from "@/components/classics-provider";
import { Button } from "@/components/ui/button";
import { articleFromPost, type SaveTarget } from "@/lib/classics";
import { useI18n } from "@/lib/i18n";
import { formatCount, formatXTimestamp, isLongPost, linkifyPost, longPostPreview } from "@/lib/x-posts";
import { cn } from "cn";

export function XPostRow({
  post,
  emphasizeViews = false,
  author,
  save,
  onRemove,
}: {
  post: XPost;
  emphasizeViews?: boolean;
  author?: { href: string; name: string; handle: string };
  save?: SaveTarget;
  onRemove?: () => void;
}) {
  const { lang, t } = useI18n();
  const classics = useClassics();
  const saved = classics.articles.some((item) => item.id === post.id);
  const long = isLongPost(post);
  const [open, setOpen] = useState(false);
  const rowRef = useRef<HTMLLIElement>(null);
  const scrollOnCollapse = useRef(false);
  const bodyId = `post-text-${post.id}`;
  const metrics = [
    [post.publicMetrics.impression_count, t.xViews, true],
    [post.publicMetrics.like_count, t.xLikes, false],
    [post.publicMetrics.reply_count, t.xReplyNoun, false],
    [post.publicMetrics.retweet_count, t.xReposts, false],
  ] as const;

  function toggleBody() {
    setOpen((current) => {
      if (current) scrollOnCollapse.current = true;
      return !current;
    });
  }

  useEffect(() => {
    if (!scrollOnCollapse.current) return;
    scrollOnCollapse.current = false;
    rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  const shown = long && !open ? longPostPreview(post.text) : post.text;
  return (
    <li ref={rowRef} className="scroll-mt-24 py-5">
      {author ? (
        <p className="mb-1 flex flex-wrap items-baseline gap-x-2 text-sm">
          <AuthorLink href={author.href} className="font-semibold text-foreground hover:underline">
            {author.name}
          </AuthorLink>
          <AuthorLink href={author.href} className="text-muted-foreground hover:text-foreground hover:underline">
            @{author.handle}
          </AuthorLink>
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <a href={post.url} target="_blank" rel="noreferrer" className="hover:text-foreground hover:underline">
          <time dateTime={post.createdAt}>{formatXTimestamp(post.createdAt, lang)}</time>
        </a>
        {post.isReply ? <Mark>{t.xReply}</Mark> : null}
        {post.isQuote ? <Mark>{t.xQuote}</Mark> : null}
      </div>
      <p
        id={bodyId}
        className={cn(
          "mt-2 text-[15.5px] leading-7 break-words whitespace-pre-wrap",
          long && !open && "line-clamp-2",
        )}
      >
        <LinkedText text={shown} />
      </p>
      {long || save || onRemove ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {long ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={toggleBody}
            >
              {open ? t.xHideFullText : t.xShowFullText}
            </Button>
          ) : null}
          {save ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              aria-pressed={saved}
              onClick={() => {
                if (saved) classics.remove(post.id);
                else classics.save(articleFromPost(post, save));
              }}
            >
              {saved ? t.saved : t.save}
            </Button>
          ) : null}
          {onRemove ? (
            <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={onRemove}>
              {t.removeSaved}
            </Button>
          ) : null}
        </div>
      ) : null}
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

function AuthorLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (href.startsWith("https://") || href.startsWith("http://")) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function LinkedText({ text }: { text: string }) {
  return linkifyPost(text).map((part, index) =>
    part.kind === "text" ? (
      <span key={index}>{part.value}</span>
    ) : (
      <a key={index} href={part.href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
        {part.value}
      </a>
    ),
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
