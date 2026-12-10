"use client";

import { useEffect, useMemo, useState } from "react";
import { XPostRow } from "@/components/x-post-row";
import { Button } from "@/components/ui/button";
import {
  loadLongform,
  longformAuthorId,
  orderLongformAuthors,
  sortLongformPosts,
  type LongformCollectionFile,
} from "@/lib/longform";
import { useI18n } from "@/lib/i18n";
import { formatCount } from "@/lib/x-posts";

export function LongformView() {
  const { lang, t } = useI18n();
  const [file, setFile] = useState<LongformCollectionFile | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancel = false;
    setStatus("loading");
    loadLongform()
      .then((loaded) => {
        if (cancel) return;
        setFile(loaded);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancel) setStatus("error");
      });
    return () => {
      cancel = true;
    };
  }, [attempt]);

  const authors = useMemo(
    () =>
      orderLongformAuthors(file?.authors ?? []).map((author) => ({
        ...author,
        posts: sortLongformPosts(author.posts),
      })),
    [file],
  );
  const postCount = authors.reduce((sum, author) => sum + author.posts.length, 0);

  return (
    <article className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 sm:py-14">
      <h1 className="text-5xl font-black tracking-[-0.045em] sm:text-6xl">{t.longformTitle}</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">{t.longformLede}</p>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{t.longformNote}</p>

      {status === "error" ? (
        <div className="mt-8 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-muted-foreground">{t.longformLoadError}</p>
          <Button variant="outline" className="mt-4 rounded-full" onClick={() => setAttempt((value) => value + 1)}>
            {t.xRetry}
          </Button>
        </div>
      ) : status !== "ready" ? (
        <p className="mt-8 text-sm text-muted-foreground" aria-live="polite">
          {t.longformLoading}
        </p>
      ) : authors.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-muted-foreground">{t.longformEmpty}</p>
        </div>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted-foreground">{t.longformSummary(authors.length, postCount)}</p>
          <nav className="mt-8" aria-label={t.longformAuthors}>
            <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">{t.longformAuthors}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {authors.map((author) => (
                <a
                  key={author.handle}
                  href={`#${longformAuthorId(author.slug)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-sm text-foreground hover:bg-muted"
                >
                  {author.name}
                  <span className="text-muted-foreground tabular-nums">{formatCount(author.posts.length, lang)}</span>
                </a>
              ))}
            </div>
          </nav>
          {authors.map((author) => (
            <section key={author.handle} id={longformAuthorId(author.slug)} className="mt-14 scroll-mt-24">
              <h2 className="text-3xl font-black tracking-[-0.04em]">
                <a href={author.xProfile} target="_blank" rel="noreferrer" className="hover:underline">
                  {author.name}
                </a>
              </h2>
              <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <a href={author.xProfile} target="_blank" rel="noreferrer" className="hover:text-foreground hover:underline">
                  @{author.handle}
                </a>
                <span>{t.longformCount(author.posts.length)}</span>
              </p>
              <ul className="mt-4 divide-y divide-border border-b border-border">
                {author.posts.map((post) => (
                  <XPostRow key={post.id} post={post} emphasizeViews />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </article>
  );
}
