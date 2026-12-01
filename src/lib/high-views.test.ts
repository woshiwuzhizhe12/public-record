import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  HIGH_VIEW_GLOBAL_MIN,
  HIGH_VIEW_OTHER_ACCOUNT_MIN,
  HIGH_VIEW_RULE,
  compareHighViews,
  filterHighViews,
  highViewAuthorHref,
  highViewsHref,
  highViewsUrl,
  loadHighViews,
  meetsHighViewThreshold,
  parseHighViewSort,
  selectedHighViewAccount,
  sortHighViews,
  type HighViewPost,
} from "./high-views.ts";

const publicRoot = new URL("../../public/x-posts/", import.meta.url);

function readJson(url: URL) {
  return JSON.parse(readFileSync(url, "utf8"));
}

function liveIds(): Set<string> {
  const ids = new Set<string>();
  for (const entry of readdirSync(publicRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = new URL(`${entry.name}/`, publicRoot);
    for (const name of readdirSync(dir)) {
      if (!name.endsWith(".json")) continue;
      const posts = readJson(new URL(name, dir)) as Array<{ id: string }>;
      for (const post of posts) ids.add(`${entry.name}\t${post.id}`);
    }
  }
  return ids;
}

function post(partial: Partial<HighViewPost> & Pick<HighViewPost, "id" | "createdAt">): HighViewPost {
  return {
    url: `https://x.com/elonmusk/status/${partial.id}`,
    text: partial.text ?? "",
    isReply: false,
    isQuote: false,
    publicMetrics: partial.publicMetrics ?? {
      bookmark_count: 0,
      impression_count: 0,
      like_count: 0,
      quote_count: 0,
      reply_count: 0,
      retweet_count: 0,
    },
    media: [],
    handle: partial.handle ?? "elonmusk",
    slug: partial.slug ?? "elon-musk",
    kind: partial.kind ?? "person",
    name: partial.name ?? "Elon Musk",
    nameZh: partial.nameZh ?? "马斯克",
    ...partial,
  };
}

describe("high-view threshold", () => {
  it("keeps 100 million for Musk and 50 million for every other official account", () => {
    assert.equal(HIGH_VIEW_GLOBAL_MIN, 100_000_000);
    assert.equal(HIGH_VIEW_OTHER_ACCOUNT_MIN, 50_000_000);
    assert.match(HIGH_VIEW_RULE, /100000000/);
    assert.match(HIGH_VIEW_RULE, /50000000/);
    assert.match(HIGH_VIEW_RULE, /elonmusk/);

    assert.equal(meetsHighViewThreshold(100_000_000, "elonmusk"), true);
    assert.equal(meetsHighViewThreshold(99_999_999, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(50_000_000, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(0, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(null, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(undefined, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(Number.NaN, "elonmusk"), false);

    assert.equal(meetsHighViewThreshold(9_870_177, "Tesla"), false);
    assert.equal(meetsHighViewThreshold(49_999_999, "JensenHuang"), false);
    assert.equal(meetsHighViewThreshold(50_000_000, "JensenHuang"), true);
    assert.equal(meetsHighViewThreshold(62_182_614, "JensenHuang"), true);
    assert.equal(meetsHighViewThreshold(100_000_000, "JensenHuang"), true);
  });

  it("sorts by views, then time, then id, and can switch to newest", () => {
    const older = post({
      id: "1",
      createdAt: "2025-01-01T00:00:00.000Z",
      publicMetrics: {
        bookmark_count: 0,
        impression_count: 100,
        like_count: 9,
        quote_count: 0,
        reply_count: 0,
        retweet_count: 0,
      },
    });
    const newerSameViews = post({
      id: "2",
      createdAt: "2025-06-01T00:00:00.000Z",
      publicMetrics: {
        bookmark_count: 0,
        impression_count: 100,
        like_count: 1,
        quote_count: 0,
        reply_count: 0,
        retweet_count: 0,
      },
    });
    const sameMomentHigherId = post({
      id: "9",
      createdAt: "2025-06-01T00:00:00.000Z",
      publicMetrics: {
        bookmark_count: 0,
        impression_count: 100,
        like_count: 1,
        quote_count: 0,
        reply_count: 0,
        retweet_count: 0,
      },
    });
    const mostViews = post({
      id: "3",
      createdAt: "2024-01-01T00:00:00.000Z",
      publicMetrics: {
        bookmark_count: 0,
        impression_count: 200,
        like_count: 0,
        quote_count: 0,
        reply_count: 0,
        retweet_count: 0,
      },
    });
    const sorted = sortHighViews([older, newerSameViews, sameMomentHigherId, mostViews]);
    assert.deepEqual(
      sorted.map((item) => item.id),
      ["3", "9", "2", "1"],
    );
    assert.equal(compareHighViews(mostViews, older, "newest") > 0, true);
    assert.deepEqual(
      sortHighViews([mostViews, older], "newest").map((item) => item.id),
      ["1", "3"],
    );
    assert.equal(parseHighViewSort(null), "views");
    assert.equal(parseHighViewSort("newest"), "newest");
    assert.equal(parseHighViewSort("likes"), "views");
  });
});

describe("high-view collection file", () => {
  const file = readJson(new URL("high-views.json", publicRoot)) as {
    collectionId: string;
    fetchedAt: string;
    source: string;
    metric: string;
    threshold: { globalMin: number; otherAccountMin: number; rule: string };
    sort: string;
    count: number;
    posts: HighViewPost[];
  };

  it("ships the slim snapshot, sorted by views, with Huang included", () => {
    assert.equal(file.collectionId, "high-views");
    assert.equal(file.metric, "publicMetrics.impression_count");
    assert.equal(file.sort, "impressions-desc");
    assert.equal(file.threshold.globalMin, HIGH_VIEW_GLOBAL_MIN);
    assert.equal(file.threshold.otherAccountMin, HIGH_VIEW_OTHER_ACCOUNT_MIN);
    assert.equal(file.threshold.rule, HIGH_VIEW_RULE);
    assert.match(file.source, /snapshot/i);
    assert.match(file.source, /not by likes/i);
    assert.equal(file.source.toLowerCase().includes("like_count"), false);
    assert.equal(file.count, 109);
    assert.equal(file.posts.length, 109);

    const handles = new Map<string, number>();
    for (const [index, item] of file.posts.entries()) {
      handles.set(item.handle, (handles.get(item.handle) ?? 0) + 1);
      assert.equal(item.rank, index + 1);
      assert.equal(meetsHighViewThreshold(item.publicMetrics.impression_count, item.handle), true);
      assert.equal(item.url, `https://x.com/${item.handle}/status/${item.id}`);
      assert.equal(item.isReply, false);
      for (const media of item.media) {
        assert.equal(media.previewUrl.startsWith("https://pbs.twimg.com/"), true);
      }
      if (index > 0) assert.equal(compareHighViews(file.posts[index - 1], item) <= 0, true);
    }
    assert.equal(handles.get("elonmusk"), 107);
    assert.equal(handles.get("JensenHuang"), 2);
    assert.equal(handles.size, 2);
    for (const forbidden of ["lexfridman", "justinsuntron", "peterthiel", "naval", "WarrenBuffett"]) {
      assert.equal(handles.has(forbidden), false);
    }

    const first = file.posts[0];
    assert.equal(first.id, "1901209991253541221");
    assert.equal(first.publicMetrics.impression_count, 208_756_982);
    assert.equal(first.text, "😂 https://t.co/IGqCXjryLV");
    assert.equal(first.slug, "elon-musk");
    assert.equal(first.nameZh, "马斯克");

    const huang = file.posts.filter((item) => item.handle === "JensenHuang");
    assert.deepEqual(
      huang.map((item) => [item.id, item.publicMetrics.impression_count, item.slug, item.nameZh]),
      [
        ["2080643682408321103", 69_509_075, "jensen-huang", "黄仁勋"],
        ["2122726005219737649", 62_182_614, "jensen-huang", "黄仁勋"],
      ],
    );
    assert.equal(huang[1].publicMetrics.like_count > first.publicMetrics.like_count, true);
    assert.equal(huang[1].publicMetrics.impression_count < first.publicMetrics.impression_count, true);

    const live = liveIds();
    const missing = file.posts.filter((item) => !live.has(`${item.handle}\t${item.id}`));
    const present = file.posts.filter((item) => live.has(`${item.handle}\t${item.id}`));
    assert.equal(missing.length, 57);
    assert.equal(missing.every((item) => item.handle === "elonmusk" && item.inLiveSiteSnapshot === false), true);
    assert.equal(present.length, 52);
    assert.equal(present.every((item) => item.inLiveSiteSnapshot === true), true);
  });

  it("loads the static file and does not call X", async () => {
    const requested: string[] = [];
    const loaded = await loadHighViews(async (input) => {
      const url = String(input);
      requested.push(url);
      assert.equal(url.includes("x.com"), false);
      assert.equal(url.includes("api.twitter.com"), false);
      assert.equal(url.includes("api.x.com"), false);
      const body = readFileSync(new URL("high-views.json", publicRoot));
      return new Response(body, { status: 200, headers: { "content-type": "application/json" } });
    }, "/public-record");
    assert.deepEqual(requested, ["/public-record/x-posts/high-views.json"]);
    assert.equal(loaded.posts.length, 109);
    assert.equal(highViewsUrl("/public-record"), "/public-record/x-posts/high-views.json");
    assert.equal(highViewsUrl(""), "/x-posts/high-views.json");

    const source = readFileSync(new URL("./high-views.ts", import.meta.url), "utf8");
    const script = readFileSync(new URL("../../scripts/build-high-views.mjs", import.meta.url), "utf8");
    for (const text of [source, script]) {
      assert.equal(text.includes("api.x.com"), false);
      assert.equal(text.includes("api.twitter.com"), false);
      assert.equal(text.includes("100_000_000"), true);
      assert.equal(text.includes("50_000_000"), true);
    }

    const musk = filterHighViews(loaded.posts, { kind: "person", slug: "elon-musk" });
    assert.equal(musk.length, 107);
    assert.equal(filterHighViews(loaded.posts, null).length, 109);
    assert.equal(highViewAuthorHref(loaded.posts[0]), "/?person=elon-musk&view=posts");
    assert.equal(highViewAuthorHref(loaded.posts[loaded.posts.length - 1]), "/?person=jensen-huang&view=posts");
    assert.equal(highViewsHref({}), "/high-views");
    assert.equal(highViewsHref({ sort: "newest", account: { kind: "person", slug: "jensen-huang" } }), "/high-views?sort=newest&person=jensen-huang");
    assert.deepEqual(selectedHighViewAccount({ get: (name) => (name === "person" ? "elon-musk" : null) }), {
      kind: "person",
      slug: "elon-musk",
    });
    assert.equal(selectedHighViewAccount({ get: () => null }), null);
  });
});
