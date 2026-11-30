"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { BrowseScope } from "@/data/catalogue";
import { accountForCompany, accountForPerson, postsFor, xFetchedAt, type XPost } from "@/data/x-posts";
import { formatDate } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import {
  accountState,
  fillTemplate,
  filterPosts,
  formatCount,
  formatXTimestamp,
  isNearComplete,
  linkifyPost,
  parsePostFilter,
  snapshotDay,
  type PostKindFilter,
} from "@/lib/x-posts";
import { cn } from "cn";

export function XPostsPanel({ scope, displayName }: { scope: BrowseScope; displayName: string }) {
  const { lang, t } = useI18n();
  const pathname = usePathname();
  const search = useSearchParams();
  const account = scope.kind === "company" ? accountForCompany(scope.company.slug) : accountForPerson(scope.person.slug);
  const state = accountState(account);
  const taken = formatDate(snapshotDay(xFetchedAt), lang);

  if (state === "no-account" || state === "unlisted") {
    return (
      <div className="mx-auto max-w-[1120px] px-5 py-8 sm:px-8">
        <EmptyState
          title={state === "no-account" ? t.xNoAccountTitle : t.xUnlistedTitle}
          body={fillTemplate(state === "no-account" ? t.xNoAccountBody : t.xUnlistedBody, { name: displayName })}
        />
      </div>
    );
  }

  if (state === "no-posts" && account?.url && account.handle) {
    return (
      <div className="mx-auto max-w-[1120px] px-5 py-8 sm:px-8">
        <EmptyState
          title={t.xNoPostsTitle}
          body={fillTemplate(t.xNoPostsBody, { handle: account.handle, date: taken })}
          href={account.url}
          action={fillTemplate(t.xOpenAccount, { handle: account.handle })}
        />
      </div>
    );
  }

  if (!account?.handle || !account.url) return null;

  const posts = postsFor(account);
  const filter = parsePostFilter(search.get("only"));
  const shown = filterPosts(posts, filter);
  const near = isNearComplete(account);
  const total = formatCount(account.tweetCount ?? posts.length, lang);
  const lead = near
    ? fillTemplate(t.xSnapshotNear, {
        fetched: formatCount(posts.length, lang),
        total,
        created: account.accountCreated ? formatDate(account.accountCreated, lang) : taken,
      })
    : fillTemplate(t.xSnapshotLead, {
        fetched: formatCount(posts.length, lang),
        total,
      });

  return (
    <div className="mx-auto max-w-[1120px] px-5 py-8 sm:px-8">
      <p className="text-sm">
        <span className="text-muted-foreground">{t.xOfficial} </span>
        <a href={account.url} target="_blank" rel="noreferrer" className="font-semibold text-foreground underline underline-offset-4">
          @{account.handle}
        </a>
        {account.affiliation ? <span className="text-muted-foreground"> · {account.affiliation}</span> : null}
      </p>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{lead}</p>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{fillTemplate(t.xFetchedNote, { date: taken })}</p>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t.xFilterLabel}>
        <FilterLink href={onlyHref(pathname, search, "all")} active={filter === "all"} label={t.xAll} count={posts.length} />
        <FilterLink
          href={onlyHref(pathname, search, "original")}
          active={filter === "original"}
          label={t.xOriginal}
          count={posts.filter((post) => !post.isReply).length}
        />
        <FilterLink
          href={onlyHref(pathname, search, "replies")}
          active={filter === "replies"}
          label={t.xReplies}
          count={posts.filter((post) => post.isReply).length}
        />
      </div>

      {shown.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-muted-foreground">{t.xEmptyFilter}</p>
          <Link href={onlyHref(pathname, search, "all")} className="mt-4 inline-flex text-sm font-semibold underline underline-offset-4">
            {t.xShowAll}
          </Link>
        </div>
      ) : (
        <ul className="mt-2 divide-y divide-border border-b border-border">
          {shown.map((post) => (
            <PostRow key={post.id} post={post} lang={lang} />
          ))}
        </ul>
      )}
    </div>
  );
}

function onlyHref(pathname: string, search: { toString(): string }, filter: PostKindFilter) {
  const params = new URLSearchParams(search.toString());
  params.set("view", "posts");
  if (filter === "all") params.delete("only");
  else params.set("only", filter);
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function FilterLink({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm",
        active ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:bg-muted",
      )}
    >
      {label}
      <span className={cn("tabular-nums", active ? "text-background/70" : "text-muted-foreground")}>{count}</span>
    </Link>
  );
}

function PostRow({ post, lang }: { post: XPost; lang: "en" | "zh" }) {
  const { t } = useI18n();
  const metrics = [
    [post.publicMetrics.like_count, t.xLikes],
    [post.publicMetrics.reply_count, t.xReplyNoun],
    [post.publicMetrics.retweet_count, t.xReposts],
  ] as const;
  return (
    <li className="py-5">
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
        {metrics.map(([count, label]) => (
          <span key={label}>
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

function EmptyState({ title, body, href, action }: { title: string; body: string; href?: string; action?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
      <h2 className="text-2xl font-black tracking-[-0.03em]">{title}</h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-pretty text-muted-foreground">{body}</p>
      {href && action ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background"
        >
          {action}
        </a>
      ) : null}
    </div>
  );
}
