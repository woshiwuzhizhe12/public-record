"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { BrowseScope } from "@/data/catalogue";
import { accountForCompany, accountForPerson, savedCount, xFetchedAt, type XPost } from "@/data/x-posts";
import { formatDate } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { loadYearPosts, parseYear, POSTS_PAGE_SIZE, yearShard } from "@/lib/x-archive";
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
import { Button } from "@/components/ui/button";
import { cn } from "cn";

export function XPostsPanel({ scope, displayName }: { scope: BrowseScope; displayName: string }) {
  const { lang, t } = useI18n();
  const pathname = usePathname();
  const search = useSearchParams();
  const account = scope.kind === "company" ? accountForCompany(scope.company.slug) : accountForPerson(scope.person.slug);
  const state = accountState(account);
  const taken = formatDate(snapshotDay(xFetchedAt), lang);
  const year = parseYear(search.get("year"), account?.years);
  const filter = parsePostFilter(search.get("only"));
  const [posts, setPosts] = useState<XPost[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [visible, setVisible] = useState(POSTS_PAGE_SIZE);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setVisible(POSTS_PAGE_SIZE);
  }, [filter, year, account?.handle]);

  useEffect(() => {
    if (state !== "snapshot" || !account?.handle || year == null) {
      setPosts([]);
      setStatus("idle");
      return;
    }
    const handle = account.handle;
    let cancel = false;
    setPosts([]);
    setStatus("loading");
    loadYearPosts(handle, year)
      .then((loaded) => {
        if (cancel) return;
        setPosts(loaded);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancel) setStatus("error");
      });
    return () => {
      cancel = true;
    };
  }, [state, account?.handle, year, attempt]);

  if (state === "no-account" || state === "unlisted" || state === "unconfirmed") {
    const title = state === "no-account" ? t.xNoAccountTitle : state === "unconfirmed" ? t.xUnconfirmedTitle : t.xUnlistedTitle;
    const body = state === "no-account" ? t.xNoAccountBody : state === "unconfirmed" ? t.xUnconfirmedBody : t.xUnlistedBody;
    return (
      <div className="mx-auto max-w-[1120px] px-5 py-8 sm:px-8">
        <EmptyState title={title} body={fillTemplate(body, { name: displayName })} />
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

  if (!account?.handle || !account.url || year == null) return null;

  const years = account.years.slice().sort((a, b) => b.year - a.year);
  const summary = yearShard(account.years, year);
  const saved = savedCount(account);
  const near = isNearComplete(account);
  const total = formatCount(account.tweetCount ?? saved, lang);
  const fetchedLabel = formatCount(saved, lang);
  const lead = near
    ? fillTemplate(t.xSnapshotNear, {
        fetched: fetchedLabel,
        total,
        created: account.accountCreated ? formatDate(account.accountCreated, lang) : taken,
      })
    : account.hasNextPage
      ? fillTemplate(t.xSnapshotGrowing, { fetched: fetchedLabel, total })
      : fillTemplate(t.xSnapshotLead, { fetched: fetchedLabel, total });
  const filtered = filterPosts(posts, filter);
  const shown = filtered.slice(0, visible);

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
      {account.hasNextPage ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{t.xSnapshotSlice}</p> : null}
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{fillTemplate(t.xFetchedNote, { date: taken })}</p>

      <div className="mt-5">
        <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">{t.xYearLabel}</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t.xYearLabel}>
          {years.map((row) => (
            <YearLink
              key={row.year}
              href={postsQuery(pathname, search, { year: row.year === years[0]?.year ? null : row.year })}
              active={row.year === year}
              label={String(row.year)}
              count={formatCount(row.count, lang)}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t.xFilterLabel}>
        <FilterLink href={postsQuery(pathname, search, { only: "all" })} active={filter === "all"} label={t.xAll} count={formatCount(summary?.count ?? 0, lang)} />
        <FilterLink
          href={postsQuery(pathname, search, { only: "original" })}
          active={filter === "original"}
          label={t.xOriginal}
          count={formatCount(summary?.original ?? 0, lang)}
        />
        <FilterLink
          href={postsQuery(pathname, search, { only: "replies" })}
          active={filter === "replies"}
          label={t.xReplies}
          count={formatCount(summary?.replies ?? 0, lang)}
        />
      </div>

      {status === "error" ? (
        <div className="mt-6 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-muted-foreground">{t.xLoadError}</p>
          <Button variant="outline" className="mt-4 rounded-full" onClick={() => setAttempt((value) => value + 1)}>
            {t.xRetry}
          </Button>
        </div>
      ) : status !== "ready" ? (
        <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
          {t.xLoading}
        </p>
      ) : shown.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-muted-foreground">{fillTemplate(t.xEmptyYear, { year })}</p>
          <Link href={postsQuery(pathname, search, { only: "all" })} className="mt-4 inline-flex text-sm font-semibold underline underline-offset-4">
            {t.xShowAll}
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-border border-b border-border">
            {shown.map((post) => (
              <PostRow key={post.id} post={post} lang={lang} />
            ))}
          </ul>
          {filtered.length > shown.length ? (
            <div className="mt-6 flex justify-center">
              <Button variant="outline" className="rounded-full px-5" onClick={() => setVisible((count) => count + POSTS_PAGE_SIZE)}>
                {t.showMore} ({formatCount(filtered.length - shown.length, lang)})
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function postsQuery(
  pathname: string,
  search: { toString(): string },
  patch: { only?: PostKindFilter; year?: number | null },
) {
  const params = new URLSearchParams(search.toString());
  params.set("view", "posts");
  if (patch.only === "all") params.delete("only");
  else if (patch.only) params.set("only", patch.only);
  if (patch.year === null) params.delete("year");
  else if (typeof patch.year === "number") params.set("year", String(patch.year));
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function YearLink({ href, active, label, count }: { href: string; active: boolean; label: string; count: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm tabular-nums",
        active ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:bg-muted",
      )}
    >
      {label}
      <span className={cn(active ? "text-background/70" : "text-muted-foreground")}>{count}</span>
    </Link>
  );
}

function FilterLink({ href, active, label, count }: { href: string; active: boolean; label: string; count: string }) {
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
