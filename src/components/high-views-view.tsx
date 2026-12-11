"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { XPostRow } from "@/components/x-post-row";
import { Button } from "@/components/ui/button";
import {
  filterHighViews,
  highViewAuthorHref,
  highViewAuthorName,
  highViewPostsFromLongform,
  highViewsHref,
  loadHighViews,
  mergeHighViewPosts,
  parseHighViewSort,
  selectedHighViewAccount,
  sortHighViews,
  type HighViewCollectionFile,
  type HighViewPost,
} from "@/lib/high-views";
import { loadLongform } from "@/lib/longform";
import { useI18n } from "@/lib/i18n";
import { POSTS_PAGE_SIZE } from "@/lib/x-archive";
import { formatCount, isLongPost } from "@/lib/x-posts";
import { cn } from "cn";

export function HighViewsView() {
  return (
    <Suspense fallback={null}>
      <HighViewsBody />
    </Suspense>
  );
}

function HighViewsBody() {
  const { lang, t } = useI18n();
  const search = useSearchParams();
  const sort = parseHighViewSort(search.get("sort"));
  const account = selectedHighViewAccount(search);
  const accountKey = account ? `${account.kind}:${account.slug}` : "all";
  const [file, setFile] = useState<HighViewCollectionFile | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [visible, setVisible] = useState(POSTS_PAGE_SIZE);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setVisible(POSTS_PAGE_SIZE);
  }, [sort, accountKey]);

  useEffect(() => {
    let cancel = false;
    setStatus("loading");
    Promise.all([loadHighViews(), loadLongform()])
      .then(([loaded, longform]) => {
        if (cancel) return;
        const posts = mergeHighViewPosts(loaded.posts, highViewPostsFromLongform(longform.authors));
        setFile({ ...loaded, posts, count: posts.length });
        setStatus("ready");
      })
      .catch(() => {
        if (!cancel) setStatus("error");
      });
    return () => {
      cancel = true;
    };
  }, [attempt]);

  const posts = file?.posts;
  const accounts = useMemo(() => accountsIn(posts ?? []), [posts]);
  const filtered = sortHighViews(filterHighViews(posts ?? [], account), sort);
  const shown = filtered.slice(0, visible);
  const activeAccount = accounts.find((row) => row.kind === account?.kind && row.slug === account?.slug) ?? null;

  return (
    <article className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 sm:py-14">
      <h1 className="text-5xl font-black tracking-[-0.045em] sm:text-6xl">{t.highViewsTitle}</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">{t.highViewsLede}</p>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{t.highViewsNote}</p>

      <div className="mt-8">
        <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">{t.sort}</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t.sort}>
          <FilterLink href={highViewsHref({ sort: "views", account })} active={sort === "views"} label={t.highViewsByViews} />
          <FilterLink href={highViewsHref({ sort: "newest", account })} active={sort === "newest"} label={t.newest} />
        </div>
      </div>

      {status === "ready" && accounts.length > 0 ? (
        <div className="mt-4">
          <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">{t.highViewsAccounts}</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t.highViewsAccounts}>
            <FilterLink
              href={highViewsHref({ sort, account: null })}
              active={!account}
              label={t.xAll}
              count={formatCount(posts?.length ?? 0, lang)}
            />
            {accounts.map((row) => (
              <FilterLink
                key={`${row.kind}:${row.slug}`}
                href={highViewsHref({ sort, account: { kind: row.kind, slug: row.slug, external: row.external } })}
                active={activeAccount?.slug === row.slug && activeAccount.kind === row.kind}
                label={lang === "zh" ? row.nameZh : row.name}
                count={formatCount(row.count, lang)}
              />
            ))}
          </div>
        </div>
      ) : null}

      {status === "error" ? (
        <div className="mt-8 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-muted-foreground">{t.highViewsLoadError}</p>
          <Button variant="outline" className="mt-4 rounded-full" onClick={() => setAttempt((value) => value + 1)}>
            {t.xRetry}
          </Button>
        </div>
      ) : status !== "ready" ? (
        <p className="mt-8 text-sm text-muted-foreground" aria-live="polite">
          {t.highViewsLoading}
        </p>
      ) : shown.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-muted-foreground">{t.highViewsEmpty}</p>
          <Link href={highViewsHref({ sort })} className="mt-4 inline-flex text-sm font-semibold underline underline-offset-4">
            {t.xShowAll}
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-border border-b border-border">
            {shown.map((post) => (
              <XPostRow
                key={post.id}
                post={post}
                emphasizeViews
                author={{
                  href: highViewAuthorHref(post),
                  name: highViewAuthorName(post, lang),
                  handle: post.handle,
                }}
                save={
                  isLongPost(post)
                    ? {
                        author: post.name,
                        authorZh: post.nameZh,
                        handle: post.handle,
                        authorHref: highViewAuthorHref(post),
                      }
                    : undefined
                }
              />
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
    </article>
  );
}

function accountsIn(posts: readonly HighViewPost[]) {
  const map = new Map<
    string,
    { handle: string; slug: string; kind: "person" | "company"; name: string; nameZh: string; count: number; external: boolean }
  >();
  for (const post of posts) {
    const key = `${post.kind}:${post.slug}`;
    const row = map.get(key);
    if (row) {
      row.count += 1;
      if (!post.profileUrl) row.external = false;
    } else {
      map.set(key, {
        handle: post.handle,
        slug: post.slug,
        kind: post.kind,
        name: post.name,
        nameZh: post.nameZh,
        count: 1,
        external: Boolean(post.profileUrl),
      });
    }
  }
  return [...map.values()];
}

function FilterLink({ href, active, label, count }: { href: string; active: boolean; label: string; count?: string }) {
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
      {count ? <span className={cn("tabular-nums", active ? "text-background/70" : "text-muted-foreground")}>{count}</span> : null}
    </Link>
  );
}
