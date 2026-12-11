"use client";

import { XPostRow } from "@/components/x-post-row";
import { useClassics } from "@/components/classics-provider";
import { articleAuthorHref, articleAuthorName, articleToPost } from "@/lib/classics";
import { useI18n } from "@/lib/i18n";

export function ClassicsView() {
  const { lang, t } = useI18n();
  const { articles, ready, remove } = useClassics();

  return (
    <article className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 sm:py-14">
      <h1 className="text-5xl font-black tracking-[-0.045em] sm:text-6xl">{t.classicsTitle}</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">{t.classicsLede}</p>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{t.classicsNote}</p>

      {!ready ? (
        <p className="mt-8 text-sm text-muted-foreground" aria-live="polite">
          {t.classicsLoading}
        </p>
      ) : articles.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-muted-foreground">{t.classicsEmpty}</p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border border-b border-border">
          {articles.map((article) => (
            <XPostRow
              key={article.id}
              post={articleToPost(article)}
              emphasizeViews
              author={{
                href: articleAuthorHref(article),
                name: articleAuthorName(article, lang),
                handle: article.handle,
              }}
              onRemove={() => remove(article.id)}
            />
          ))}
        </ul>
      )}
    </article>
  );
}
