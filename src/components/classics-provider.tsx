"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CLASSICS_KEY,
  readClassics,
  removeArticle,
  saveArticle,
  writeClassics,
  type SavedArticle,
} from "@/lib/classics";

type ClassicsValue = {
  articles: readonly SavedArticle[];
  ready: boolean;
  save: (article: SavedArticle) => void;
  remove: (id: string) => void;
};

const ClassicsContext = createContext<ClassicsValue | null>(null);

export function ClassicsProvider({ children }: { children: ReactNode }) {
  const [articles, setArticles] = useState<SavedArticle[]>([]);
  const [ready, setReady] = useState(false);
  const articlesRef = useRef<SavedArticle[]>([]);

  useEffect(() => {
    const loaded = readClassics(window.localStorage);
    articlesRef.current = loaded;
    setArticles(loaded);
    setReady(true);
    function onStorage(event: StorageEvent) {
      if (event.key !== CLASSICS_KEY && event.key !== null) return;
      const next = readClassics(window.localStorage);
      articlesRef.current = next;
      setArticles(next);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const save = useCallback((article: SavedArticle) => {
    const next = saveArticle(articlesRef.current, article);
    try {
      writeClassics(window.localStorage, next);
    } catch {
      return;
    }
    articlesRef.current = next;
    setArticles(next);
  }, []);

  const remove = useCallback((id: string) => {
    const next = removeArticle(articlesRef.current, id);
    try {
      writeClassics(window.localStorage, next);
    } catch {
      return;
    }
    articlesRef.current = next;
    setArticles(next);
  }, []);

  const value = useMemo(() => ({ articles, ready, save, remove }), [articles, ready, save, remove]);
  return <ClassicsContext.Provider value={value}>{children}</ClassicsContext.Provider>;
}

export function useClassics(): ClassicsValue {
  const value = useContext(ClassicsContext);
  if (!value) throw new Error("useClassics must be used within ClassicsProvider");
  return value;
}
