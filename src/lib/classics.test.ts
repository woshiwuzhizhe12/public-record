import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { XPost } from "../data/x-posts.ts";
import {
  CLASSICS_KEY,
  articleAuthorHref,
  articleAuthorName,
  articleFromPost,
  articleToPost,
  readClassics,
  removeArticle,
  saveArticle,
  writeClassics,
  type ArticleStore,
} from "./classics.ts";

function memory(): ArticleStore {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

function post(partial: Partial<XPost> & Pick<XPost, "id">): XPost {
  return {
    url: `https://x.com/SahilBloom/status/${partial.id}`,
    createdAt: "2026-01-02T03:04:00.000Z",
    text: "An essay that stays on this device.",
    isReply: false,
    isQuote: false,
    publicMetrics: {
      bookmark_count: 1,
      impression_count: 1200,
      like_count: 3,
      quote_count: 0,
      reply_count: 2,
      retweet_count: 4,
    },
    media: [],
    ...partial,
  };
}

describe("classics storage", () => {
  it("stores the post fields the Classics page needs and keeps them in this browser key", () => {
    const source = post({ id: "42", text: "Full essay text" });
    const article = articleFromPost(
      source,
      { author: "Sahil Bloom", authorZh: "Sahil Bloom", handle: "SahilBloom", authorHref: "https://x.com/SahilBloom" },
      "2026-12-11T00:00:00.000Z",
    );
    assert.equal(article.authorZh, undefined);
    assert.equal(articleAuthorName(article, "zh"), "Sahil Bloom");
    assert.equal(articleAuthorName(article, "en"), "Sahil Bloom");
    assert.equal(articleAuthorHref(article), "https://x.com/SahilBloom");
    assert.equal(article.id, "42");
    assert.equal(article.author, "Sahil Bloom");
    assert.equal(article.handle, "SahilBloom");
    assert.equal(article.date, source.createdAt);
    assert.equal(article.text, "Full essay text");
    assert.equal(article.metrics.impression_count, 1200);
    assert.equal(article.url, source.url);

    const storage = memory();
    writeClassics(storage, saveArticle([], article));
    assert.equal(storage.getItem(CLASSICS_KEY)?.includes("Full essay text"), true);
    const loaded = readClassics(storage);
    assert.equal(loaded.length, 1);
    assert.equal(articleToPost(loaded[0]).text, "Full essay text");
    assert.equal(articleToPost(loaded[0]).createdAt, source.createdAt);
    assert.deepEqual(articleToPost(loaded[0]).publicMetrics, source.publicMetrics);
    assert.equal(loaded[0].url, source.url);

    const named = articleFromPost(
      source,
      { author: "Elon Musk", authorZh: "马斯克", handle: "elonmusk", authorHref: "/?person=elon-musk&view=posts" },
      "2026-12-11T00:00:00.000Z",
    );
    assert.equal(articleAuthorName(named, "zh"), "马斯克");
    assert.equal(articleAuthorName(named, "en"), "Elon Musk");
    assert.equal(articleAuthorHref(named), "/?person=elon-musk&view=posts");
  });

  it("replaces a saved id, removes by id, and ignores a broken record", () => {
    const first = articleFromPost(post({ id: "7", text: "First" }), { author: "Tim Denning", handle: "Tim_Denning" }, "2026-12-01T00:00:00.000Z");
    const second = articleFromPost(post({ id: "8", text: "Second" }), { author: "Tim Denning", handle: "Tim_Denning" }, "2026-12-02T00:00:00.000Z");
    const updated = articleFromPost(post({ id: "7", text: "Updated" }), { author: "Tim Denning", handle: "Tim_Denning" }, "2026-12-03T00:00:00.000Z");
    const saved = saveArticle(saveArticle([], first), second);
    assert.deepEqual(
      saved.map((item) => item.id),
      ["8", "7"],
    );
    const replaced = saveArticle(saved, updated);
    assert.deepEqual(
      replaced.map((item) => item.text),
      ["Updated", "Second"],
    );
    assert.deepEqual(
      removeArticle(replaced, "8").map((item) => item.id),
      ["7"],
    );
    assert.equal(removeArticle(replaced, "missing").length, 2);

    const storage = memory();
    storage.setItem(CLASSICS_KEY, "{");
    assert.deepEqual(readClassics(storage), []);
    storage.setItem(CLASSICS_KEY, JSON.stringify([{ id: "" }, { id: "9" }, first]));
    assert.deepEqual(
      readClassics(storage).map((item) => item.id),
      ["7"],
    );
    assert.equal(CLASSICS_KEY, "pr-classics");
  });
});
