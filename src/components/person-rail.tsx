"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { activeCompanies, activePeople, companyHome, getVideo, personHome, scopeFromLocation, type BrowseScope } from "@/data/catalogue";
import { portraits } from "@/data/portraits";
import { useI18n, type Lang } from "@/lib/i18n";
import { appendPostsView } from "@/lib/x-posts";
import { cn } from "cn";

export function PersonRail() {
  return (
    <Suspense fallback={null}>
      <PersonRailBody />
    </Suspense>
  );
}

type RailEntry = {
  slug: string;
  label: string;
  letter: string;
  mark: string;
  portrait?: string;
};

function PersonRailBody() {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const { lang, t } = useI18n();
  const videoId = pathname.startsWith("/v/") ? pathname.split("/")[2] : undefined;
  const record = videoId ? getVideo(videoId) : undefined;
  const scope = scopeFromLocation({
    person: search.get("person"),
    company: search.get("company"),
    video: record,
  });
  const [pinned, setPinned] = useState<string | null | undefined>(undefined);
  const entries = useMemo(() => entriesFor(scope, lang), [scope, lang]);
  // Letters are a different alphabet in 简体中文, so a pinned English letter
  // would open the wrong name. Follow the file that is actually open.
  useEffect(() => {
    setPinned(undefined);
  }, [lang, scope.kind]);
  const currentSlug = scope.kind === "company" ? scope.company.slug : scope.person.slug;

  const groups = useMemo(() => {
    const map = new Map<string, RailEntry[]>();
    for (const entry of entries) {
      const list = map.get(entry.letter) ?? [];
      list.push(entry);
      map.set(entry.letter, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [entries]);

  const current = entries.find((entry) => entry.slug === currentSlug) ?? entries[0];
  const currentLetter = current?.letter ?? "";
  const shownLetter =
    pinned && groups.some(([letter]) => letter === pinned) ? pinned : pinned === null ? null : currentLetter;
  const shown = groups.find(([letter]) => letter === shownLetter)?.[1] ?? [];

  return (
    <aside aria-label={scope.kind === "company" ? t.companies : t.personSwitch} className="sticky top-0 z-20 flex max-h-[40vh] shrink-0 flex-col border-b border-border bg-background md:h-[calc(100dvh-3.5rem)] md:max-h-[calc(100dvh-3.5rem)] md:w-[4.25rem] md:border-r md:border-b-0 data-[open=true]:md:w-64" data-open={shownLetter ? "true" : "false"}>
      <div className="flex gap-1 overflow-x-auto px-2 py-2 md:flex-1 md:flex-col md:overflow-y-auto md:px-2 md:py-4">
        {groups.map(([letter]) => {
          const selected = letter === currentLetter;
          const open = letter === shownLetter;
          return (
            <button
              key={letter}
              type="button"
              aria-expanded={open}
              aria-current={selected ? "true" : undefined}
              onClick={() =>
                setPinned((value) => {
                  const active = value && groups.some(([item]) => item === value) ? value : value === null ? null : currentLetter;
                  return active === letter ? null : letter;
                })
              }
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-full text-sm font-black tracking-tight",
                open || selected ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {letter}
            </button>
          );
        })}
      </div>
      {shown.length > 0 ? (
        <ul className="flex gap-2 overflow-x-auto border-t border-border px-2 py-2 md:flex-col md:overflow-visible md:border-t-0 md:px-3 md:pt-0 md:pb-4">
          {shown.map((entry) => {
            const selected = entry.slug === currentSlug;
            return (
              <li key={entry.slug}>
                <button
                  type="button"
                  onClick={() => {
                    const home = scope.kind === "company" ? companyHome(entry.slug) : personHome(entry.slug);
                    const keepPosts = pathname === "/" && search.get("view") === "posts";
                    router.push(appendPostsView(home, keepPosts ? "posts" : null, search.get("only")));
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-full py-1 pr-3 text-left",
                    selected ? "bg-muted" : "hover:bg-muted",
                  )}
                  aria-current={selected ? "page" : undefined}
                >
                  {entry.portrait ? (
                    <Image
                      src={entry.portrait}
                      alt=""
                      width={40}
                      height={40}
                      className={cn(
                        "size-10 shrink-0 rounded-full object-cover",
                        selected ? "ring-2 ring-foreground" : "ring-1 ring-border",
                      )}
                    />
                  ) : (
                    <span
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-full text-[11px] font-black tracking-tight",
                        selected ? "bg-foreground text-background" : "border border-border bg-background",
                      )}
                      aria-hidden
                    >
                      {entry.mark}
                    </span>
                  )}
                  <span className="truncate text-sm font-semibold">{entry.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </aside>
  );
}

function entriesFor(scope: BrowseScope, lang: Lang): RailEntry[] {
  if (scope.kind === "company") {
    return activeCompanies().map((company) => ({
      slug: company.slug,
      label: lang === "zh" ? company.nameZh : company.name,
      letter: (lang === "zh" ? company.letter.zh : company.letter.en).toUpperCase(),
      mark: lang === "zh" ? company.mark.zh : company.mark.en,
    }));
  }
  return activePeople().map((person) => ({
    slug: person.slug,
    label: lang === "zh" ? person.nameZh : person.name,
    letter: (lang === "zh" ? person.letter.zh : person.letter.en).toUpperCase(),
    mark: avatarMark(person.name, person.nameZh, lang),
    portrait: portraits[person.slug],
  }));
}

function avatarMark(name: string, nameZh: string, lang: Lang) {
  if (lang === "zh") return [...nameZh.replace(/·/g, "")].slice(0, 2).join("");
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return `${first}${last}`.toUpperCase();
}
