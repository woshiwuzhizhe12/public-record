import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import type { LongformAuthor } from "./longform.ts";
import {
  HIGH_VIEW_GLOBAL_MIN,
  HIGH_VIEW_MIN_VISIBLE_CHARS,
  HIGH_VIEW_OTHER_ACCOUNT_MIN,
  HIGH_VIEW_RULE,
  compareHighViews,
  filterHighViews,
  highViewAuthorHref,
  highViewPostsFromLongform,
  highViewsHref,
  highViewsUrl,
  loadHighViews,
  mergeHighViewPosts,
  meetsHighViewThreshold,
  meetsLongformRule,
  parseHighViewSort,
  qualifiesForHighViews,
  selectedHighViewAccount,
  sortHighViews,
  visibleCharCount,
  visiblePostText,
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
  it("keeps 10 million for Musk and 3 million for every other official account, after 500 visible characters", () => {
    assert.equal(HIGH_VIEW_GLOBAL_MIN, 10_000_000);
    assert.equal(HIGH_VIEW_OTHER_ACCOUNT_MIN, 3_000_000);
    assert.equal(HIGH_VIEW_MIN_VISIBLE_CHARS, 500);
    assert.match(HIGH_VIEW_RULE, /10000000/);
    assert.match(HIGH_VIEW_RULE, /3000000/);
    assert.match(HIGH_VIEW_RULE, /500/);
    assert.match(HIGH_VIEW_RULE, /elonmusk/);
    assert.equal(HIGH_VIEW_RULE.includes("100000000"), false);
    assert.equal(HIGH_VIEW_RULE.includes("50000000"), false);

    assert.equal(meetsHighViewThreshold(10_000_000, "elonmusk"), true);
    assert.equal(meetsHighViewThreshold(9_999_999, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(3_000_000, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(0, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(null, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(undefined, "elonmusk"), false);
    assert.equal(meetsHighViewThreshold(Number.NaN, "elonmusk"), false);

    assert.equal(meetsHighViewThreshold(2_999_999, "Tesla"), false);
    assert.equal(meetsHighViewThreshold(3_000_000, "Tesla"), true);
    assert.equal(meetsHighViewThreshold(9_870_177, "Tesla"), true);
    assert.equal(meetsHighViewThreshold(4_935_171, "SpaceX"), true);
    assert.equal(meetsHighViewThreshold(62_182_614, "JensenHuang"), true);
    assert.equal(meetsHighViewThreshold(10_000_000, "JensenHuang"), true);

    assert.equal(visiblePostText("A &amp; B", false), "A & B");
    assert.equal(visibleCharCount("A &amp; B", false), 5);
    assert.equal(visiblePostText("&#38;", false), "&");
    assert.equal(visiblePostText("&#x26;", false), "&");
    assert.equal(visiblePostText("a\n\n  b", false), "a b");
    assert.equal(visibleCharCount("😂 https://t.co/IGqCXjryLV", false), 1);
    assert.equal(visibleCharCount("https://t.co/8thYN2waCI", false), 0);
    assert.equal(meetsLongformRule("😂 https://t.co/IGqCXjryLV", false), false);
    assert.equal(meetsLongformRule("https://t.co/8thYN2waCI", false), false);
    assert.equal(visiblePostText("@alice @bob see @cara later", true), "see @cara later");
    assert.equal(visiblePostText("@alice @bob see @cara later", false).startsWith("@alice"), true);
    assert.equal(visibleCharCount(`@someone ${"word ".repeat(120)}`, true) < visibleCharCount(`@someone ${"word ".repeat(120)}`, false), true);

    const long = "字".repeat(500);
    assert.equal(meetsLongformRule(long, false), true);
    assert.equal(meetsLongformRule("字".repeat(499), false), false);
    assert.equal(qualifiesForHighViews({ text: long, isReply: false, publicMetrics: { impression_count: 10_000_000 } }, "elonmusk"), true);
    assert.equal(qualifiesForHighViews({ text: long, isReply: false, publicMetrics: { impression_count: 9_999_999 } }, "elonmusk"), false);
    assert.equal(qualifiesForHighViews({ text: long, isReply: false, publicMetrics: { impression_count: 3_000_000 } }, "Tesla"), true);
    assert.equal(qualifiesForHighViews({ text: "字".repeat(499), isReply: false, publicMetrics: { impression_count: 200_000_000 } }, "elonmusk"), false);
    assert.equal(qualifiesForHighViews({ text: "😂 https://t.co/IGqCXjryLV", isReply: false, publicMetrics: { impression_count: 208_756_982 } }, "elonmusk"), false);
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
    threshold: { globalMin: number; otherAccountMin: number; visibleCharsMin: number; rule: string };
    sort: string;
    count: number;
    posts: HighViewPost[];
  };

  it("ships the 38 long-form posts, sorted by views, and leaves the short viral posts out", () => {
    assert.equal(file.collectionId, "high-views");
    assert.equal(file.metric, "publicMetrics.impression_count");
    assert.equal(file.sort, "impressions-desc");
    assert.equal(file.threshold.globalMin, HIGH_VIEW_GLOBAL_MIN);
    assert.equal(file.threshold.otherAccountMin, HIGH_VIEW_OTHER_ACCOUNT_MIN);
    assert.equal(file.threshold.visibleCharsMin, HIGH_VIEW_MIN_VISIBLE_CHARS);
    assert.equal(file.threshold.rule, HIGH_VIEW_RULE);
    assert.match(file.source, /snapshot/i);
    assert.match(file.source, /not by likes/i);
    assert.match(file.source, /unofficial/i);
    assert.equal(file.source.toLowerCase().includes("like_count"), false);
    assert.equal(file.count, 38);
    assert.equal(file.posts.length, 38);

    const expected = [
      ["thedankoe", "2010751592346030461", 288_405_665, false],
      ["elonmusk", "2108604227643719745", 118_926_818, false],
      ["elonmusk", "1840409051357696324", 104_387_113, false],
      ["elonmusk", "1903556327290626165", 62_993_500, false],
      ["elonmusk", "2018068911875346740", 62_363_022, false],
      ["JensenHuang", "2122726005219737649", 62_182_614, false],
      ["elonmusk", "1905731750275510312", 60_127_301, true],
      ["elonmusk", "2031751255060885911", 47_900_936, false],
      ["elonmusk", "2020640004628742577", 46_797_664, false],
      ["elonmusk", "1992499020590108745", 40_607_169, false],
      ["elonmusk", "2116039632743702637", 40_405_498, false],
      ["elonmusk", "1888285166411321456", 34_976_792, false],
      ["elonmusk", "2004956450599170300", 33_460_943, false],
      ["elonmusk", "1983444317139333565", 24_817_811, false],
      ["elonmusk", "2010804262419456311", 19_191_908, false],
      ["thedankoe", "2010042119121957316", 18_198_137, false],
      ["elonmusk", "2006014310607167607", 17_555_281, false],
      ["thedankoe", "2012956603297964167", 14_292_867, false],
      ["thedankoe", "2081415714636996844", 13_789_595, false],
      ["elonmusk", "1839193508713738265", 13_426_721, false],
      ["thedankoe", "2011827303962329458", 13_030_305, false],
      ["elonmusk", "1986833400171577503", 12_458_662, true],
      ["elonmusk", "2114063986744275011", 11_875_280, false],
      ["JensenHuang", "2114773600574279837", 11_710_305, false],
      ["JensenHuang", "2104499465055023424", 11_655_836, false],
      ["elonmusk", "1954203294991028602", 10_522_625, false],
      ["Tesla", "2124222447855743019", 9_870_177, false],
      ["thedankoe", "2009320195848872014", 6_543_925, false],
      ["thedankoe", "2023779299367809063", 5_516_331, false],
      ["thedankoe", "2098813973714149757", 5_385_677, false],
      ["SpaceX", "2125637438710153247", 4_935_171, false],
      ["thedankoe", "2069186019560394833", 4_343_214, false],
      ["thedankoe", "2036824811712942576", 4_335_681, false],
      ["thedankoe", "2101361833940791607", 3_514_629, false],
      ["JensenHuang", "2105348324484342238", 3_373_271, false],
      ["JensenHuang", "2094173025881272408", 3_301_297, false],
      ["thedankoe", "2117664712532123680", 3_123_790, false],
      ["thedankoe", "2093051293078261973", 3_100_451, false],
    ] as const;

    const handles = new Map<string, number>();
    for (const [index, item] of file.posts.entries()) {
      const [handle, id, impressions, isReply] = expected[index];
      handles.set(item.handle, (handles.get(item.handle) ?? 0) + 1);
      assert.equal(item.rank, index + 1);
      assert.equal(item.handle, handle);
      assert.equal(item.id, id);
      assert.equal(item.publicMetrics.impression_count, impressions);
      assert.equal(item.isReply, isReply);
      assert.equal(qualifiesForHighViews(item, item.handle), true);
      assert.equal(visibleCharCount(item.text, item.isReply) >= HIGH_VIEW_MIN_VISIBLE_CHARS, true);
      assert.equal(item.url, `https://x.com/${item.handle}/status/${item.id}`);
      for (const media of item.media) {
        assert.equal(media.previewUrl.startsWith("https://pbs.twimg.com/"), true);
      }
      if (index > 0) assert.equal(compareHighViews(file.posts[index - 1], item) <= 0, true);
    }
    assert.equal(handles.get("elonmusk"), 18);
    assert.equal(handles.get("thedankoe"), 13);
    assert.equal(handles.get("JensenHuang"), 5);
    assert.equal(handles.get("Tesla"), 1);
    assert.equal(handles.get("SpaceX"), 1);
    assert.equal(handles.size, 5);
    assert.equal(file.posts.filter((item) => item.isReply).length, 2);
    for (const forbidden of ["lexfridman", "justinsuntron", "peterthiel", "naval", "WarrenBuffett", "nvidia", "LisaSu", "joerogan", "AMD"]) {
      assert.equal(handles.has(forbidden), false);
    }
    for (const dropped of ["1901209991253541221", "1909313772080255415", "2080643682408321103", "2125671356339499494"]) {
      assert.equal(file.posts.some((item) => item.id === dropped), false);
    }

    const first = file.posts[0];
    assert.equal(first.handle, "thedankoe");
    assert.equal(first.id, "2010751592346030461");
    assert.equal(first.text.startsWith("How to fix your entire life in 1 day"), true);
    assert.equal(first.slug, "dan-koe");
    assert.equal(first.name, "Dan Koe");
    assert.equal(first.nameZh, "丹·科");
    assert.equal(visibleCharCount(first.text, first.isReply), 30841);
    const ambani = file.posts.find((item) => item.id === "2108604227643719745");
    assert.equal(ambani?.text.startsWith("Dear Prime Minister Ambani,"), true);
    assert.equal(ambani?.slug, "elon-musk");
    assert.equal(ambani?.nameZh, "马斯克");
    assert.equal(visibleCharCount(ambani?.text ?? "", ambani?.isReply ?? false), 564);
    assert.equal(file.posts.some((item) => item.id === "1363533222601236482"), false);

    const names = {
      thedankoe: ["Dan Koe", "丹·科", "person", "dan-koe"],
      elonmusk: ["Elon Musk", "马斯克", "person", "elon-musk"],
      JensenHuang: ["Jensen Huang", "黄仁勋", "person", "jensen-huang"],
      Tesla: ["Tesla", "特斯拉", "company", "tesla"],
      SpaceX: ["SpaceX", "太空探索技术公司", "company", "spacex"],
    } as const;
    for (const item of file.posts) {
      const [name, nameZh, kind, slug] = names[item.handle as keyof typeof names];
      assert.equal(item.name, name);
      assert.equal(item.nameZh, nameZh);
      assert.equal(item.kind, kind);
      assert.equal(item.slug, slug);
    }

    const live = liveIds();
    const missing = file.posts.filter((item) => !live.has(`${item.handle}\t${item.id}`));
    const present = file.posts.filter((item) => live.has(`${item.handle}\t${item.id}`));
    assert.deepEqual(
      missing.map((item) => item.id),
      ["1888285166411321456", "1983444317139333565", "1954203294991028602"],
    );
    assert.equal(missing.every((item) => item.handle === "elonmusk" && item.inLiveSiteSnapshot === false), true);
    assert.equal(present.length, 35);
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
    assert.equal(loaded.posts.length, 38);
    assert.equal(highViewsUrl("/public-record"), "/public-record/x-posts/high-views.json");
    assert.equal(highViewsUrl(""), "/x-posts/high-views.json");

    const source = readFileSync(new URL("./high-views.ts", import.meta.url), "utf8");
    const rules = readFileSync(new URL("./high-view-rules.mjs", import.meta.url), "utf8");
    const script = readFileSync(new URL("../../scripts/build-high-views.mjs", import.meta.url), "utf8");
    const readme = readFileSync(new URL("../../README.md", import.meta.url), "utf8");
    const copy = readFileSync(new URL("./i18n.tsx", import.meta.url), "utf8");
    for (const text of [source, rules, script]) {
      assert.equal(text.includes("api.x.com"), false);
      assert.equal(text.includes("api.twitter.com"), false);
      assert.equal(text.includes("100_000_000"), false);
      assert.equal(text.includes("50_000_000"), false);
    }
    assert.equal(rules.includes("10_000_000"), true);
    assert.equal(rules.includes("3_000_000"), true);
    assert.equal(script.includes("qualifiesForHighViews"), true);
    assert.equal(script.includes("high-view-rules.mjs"), true);
    assert.match(readme, /10,000,000/);
    assert.match(readme, /3,000,000/);
    assert.match(readme, /500 Unicode characters/);
    assert.equal(readme.includes("100,000,000"), false);
    assert.equal(readme.includes("50,000,000"), false);
    assert.match(copy, /10,000,000/);
    assert.match(copy, /3,000,000/);
    assert.match(copy, /1,000 万/);
    assert.match(copy, /300 万/);
    assert.equal(copy.includes("100,000,000"), false);
    assert.equal(copy.includes("50,000,000"), false);

    const musk = filterHighViews(loaded.posts, { kind: "person", slug: "elon-musk" });
    assert.equal(musk.length, 18);
    assert.equal(filterHighViews(loaded.posts, { kind: "person", slug: "jensen-huang" }).length, 5);
    assert.equal(filterHighViews(loaded.posts, { kind: "company", slug: "tesla" }).length, 1);
    assert.equal(filterHighViews(loaded.posts, { kind: "company", slug: "spacex" }).length, 1);
    assert.equal(filterHighViews(loaded.posts, { kind: "person", slug: "dan-koe" }).length, 13);
    assert.equal(filterHighViews(loaded.posts, null).length, 38);
    assert.equal(highViewAuthorHref(loaded.posts[0]), "/?person=dan-koe&view=posts");
    assert.equal(highViewAuthorHref(loaded.posts.find((item) => item.handle === "Tesla")!), "/?company=tesla&view=posts");
    assert.equal(highViewAuthorHref(loaded.posts.find((item) => item.handle === "SpaceX")!), "/?company=spacex&view=posts");
    assert.equal(highViewAuthorHref(loaded.posts[loaded.posts.length - 1]), "/?person=dan-koe&view=posts");
    assert.equal(highViewsHref({}), "/high-views");
    assert.equal(highViewsHref({ sort: "newest", account: { kind: "person", slug: "jensen-huang" } }), "/high-views?sort=newest&person=jensen-huang");
    assert.equal(
      highViewsHref({ sort: "newest", account: { kind: "person", slug: "sahil-bloom", external: true } }),
      "/high-views?sort=newest&author=sahil-bloom",
    );
    assert.deepEqual(selectedHighViewAccount({ get: (name) => (name === "author" ? "sahil-bloom" : null) }), {
      kind: "person",
      slug: "sahil-bloom",
      external: true,
    });
    assert.deepEqual(selectedHighViewAccount({ get: (name) => (name === "person" ? "elon-musk" : null) }), {
      kind: "person",
      slug: "elon-musk",
    });
    assert.equal(selectedHighViewAccount({ get: () => null }), null);
  });
});

describe("high views plus long essays", () => {
  const essays = readJson(new URL("longform-by-author.json", publicRoot)) as { authors: LongformAuthor[] };
  const floor = readJson(new URL("high-views.json", publicRoot)) as { posts: HighViewPost[] };
  const catalogue = readJson(new URL("../../src/data/catalogue.json", import.meta.url)) as {
    people: { slug: string }[];
  };
  const merged = mergeHighViewPosts(floor.posts, highViewPostsFromLongform(essays.authors));
  const expected: Record<string, number> = {
    thedankoe: 13,
    elonmusk: 18,
    JensenHuang: 5,
    Tesla: 1,
    SpaceX: 1,
    SahilBloom: 21,
    Tim_Denning: 52,
    stijnnoorman: 24,
    danhockenmaier: 4,
    dickiebush: 25,
    ChrisWillx: 25,
    Nicolascole77: 50,
    fortelabs: 13,
    AlinDragu: 23,
    ItsKieranDrew: 25,
    jayclouse: 3,
    TaylinSimmonds: 12,
    waronweakness: 7,
    EdLatimore: 22,
  };

  it("lists the 38 floor posts plus all 306 essays, deduped by post id", () => {
    assert.equal(floor.posts.length, 38);
    assert.equal(essays.authors.reduce((sum, author) => sum + author.posts.length, 0), 306);
    assert.equal(merged.length, 344);
    const counts: Record<string, number> = {};
    for (const post of merged) counts[post.handle] = (counts[post.handle] ?? 0) + 1;
    assert.deepEqual(counts, expected);
    assert.equal(merged[0]?.id, "2010751592346030461");
    assert.equal(merged[0]?.handle, "thedankoe");
    const floorIds = new Set(floor.posts.map((post) => post.id));
    const essayIds = essays.authors.flatMap((author) => author.posts.map((post) => post.id));
    assert.equal(new Set(essayIds).size, 306);
    assert.equal(essayIds.every((id) => merged.some((post) => post.id === id)), true);
    assert.equal(floor.posts.every((post) => merged.some((item) => item.id === post.id)), true);
    const overlap = essayIds.filter((id) => floorIds.has(id));
    assert.deepEqual(overlap, []);
    const below = merged.filter((post) => !qualifiesForHighViews(post, post.handle));
    assert.equal(below.length > 0, true);
    assert.equal(below.every((post) => !floorIds.has(post.id)), true);
    assert.equal(floor.posts.every((post) => qualifiesForHighViews(post, post.handle)), true);
    for (let index = 1; index < merged.length; index += 1) {
      assert.equal(compareHighViews(merged[index - 1], merged[index]) <= 0, true);
    }

    const people = new Set(catalogue.people.map((person) => person.slug));
    for (const author of essays.authors) {
      assert.equal(people.has(author.slug), false);
      const rows = merged.filter((post) => post.handle === author.handle);
      assert.equal(rows.length > 0, true);
      for (const row of rows) {
        assert.equal(row.name, author.name);
        assert.equal(row.nameZh, author.name);
        assert.equal(row.profileUrl, author.xProfile);
        assert.equal(highViewAuthorHref(row), author.xProfile);
      }
    }
    for (const handle of ["sweatystartup", "Codie_Sanchez", "ShaanVP", "george__mack"]) {
      assert.equal(merged.some((post) => post.handle === handle), false);
    }

    const duplicate = { ...floor.posts[0], id: essayIds[0] ?? "", name: "Kept from high views" };
    const kept = mergeHighViewPosts([duplicate], highViewPostsFromLongform(essays.authors));
    assert.equal(kept.filter((post) => post.id === duplicate.id).length, 1);
    assert.equal(kept.find((post) => post.id === duplicate.id)?.name, "Kept from high views");

    const view = readFileSync(new URL("../components/high-views-view.tsx", import.meta.url), "utf8");
    const copy = readFileSync(new URL("./i18n.tsx", import.meta.url), "utf8");
    assert.match(view, /mergeHighViewPosts/);
    assert.match(view, /loadLongform/);
    assert.equal(view.includes("longformAuthorId"), false);
    assert.match(copy, /long essays/i);
    assert.match(copy, /这些长文即使低于阅读量下限/);
    assert.equal(copy.includes("It must also have at least"), false);
    assert.equal(copy.includes("只收录本档案里已经保存的人物与公司官方长文"), false);
    assert.match(copy, /Unofficial snapshot/);
    assert.match(copy, /非官方快照/);
  });
});
