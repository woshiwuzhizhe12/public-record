import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, it } from "node:test";
import { accountForCompany, accountForPerson, savedCount, xAccounts, xFetchedAt, xSource, type XPost } from "../data/x-posts.ts";
import { loadYearPosts, parseYear, POSTS_PAGE_SIZE, shardUrl, sortPosts } from "./x-archive.ts";
import {
  accountState,
  appendPostsView,
  filterPosts,
  formatXTimestamp,
  isLongPost,
  isNearComplete,
  linkifyPost,
  LONG_POST_PREVIEW_CHARS,
  longPostPreview,
  parsePostFilter,
  snapshotDay,
} from "./x-posts.ts";

const indexUrl = new URL("../data/x-posts.json", import.meta.url);
const publicRoot = new URL("../../public/x-posts/", import.meta.url);

function readJson(url: URL) {
  return JSON.parse(readFileSync(url, "utf8"));
}

function shardFile(handle: string, year: number): XPost[] {
  return readJson(new URL(`${handle}/${year}.json`, publicRoot));
}

function postsForHandle(handle: string): XPost[] {
  const dir = new URL(`${handle}/`, publicRoot);
  const years = readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => Number(name.replace(/\.json$/, "")));
  return sortPosts(years.flatMap((year) => shardFile(handle, year)));
}

describe("official X snapshot wiring", () => {
  it("keeps the confirmed accounts and leaves post bodies out of the index", () => {
    assert.deepEqual(
      xAccounts.map((account) => `${account.kind}:${account.slug}`),
      [
        "person:elon-musk",
        "person:joe-rogan",
        "person:lisa-su",
        "person:jensen-huang",
        "person:steve-jobs",
        "person:zhang-yiming",
        "person:charlie-munger",
        "person:naval-ravikant",
        "person:warren-buffett",
        "person:dan-koe",
        "company:spacex",
        "company:tesla",
        "company:nvidia",
        "company:amd",
        "company:apple",
      ],
    );
    const index = readJson(indexUrl);
    const text = readFileSync(indexUrl, "utf8");
    assert.equal("posts" in index, false);
    assert.equal(text.includes("nextToken"), false);
    assert.equal(text.includes("pagination"), false);
    assert.equal(text.includes("createdAt"), false);
    assert.ok(statSync(indexUrl).size < 20_000);
    assert.match(xSource, /snapshot/i);
    assert.equal(snapshotDay(xFetchedAt), "2026-12-07");
  });

  it("wires people to the confirmed handles and counts", () => {
    const musk = accountForPerson("elon-musk");
    assert.equal(musk?.handle, "elonmusk");
    assert.equal(musk?.userId, "44196397");
    assert.equal(musk?.tweetCount, 113173);
    assert.equal(musk?.fetched, 21857);
    assert.equal(savedCount(musk), 21857);
    assert.equal(musk?.hasNextPage, true);
    assert.equal(accountState(musk), "snapshot");
    assert.equal(isNearComplete(musk!), false);
    assert.ok((musk?.tweetCount ?? 0) > (musk?.fetched ?? 0));
    assert.deepEqual(
      musk?.years.map((row) => [row.year, row.count]),
      [
        [2026, 12788],
        [2025, 5506],
        [2024, 2622],
        [2023, 198],
        [2022, 200],
        [2021, 50],
        [2020, 50],
        [2019, 50],
        [2018, 50],
        [2017, 50],
        [2016, 50],
        [2015, 50],
        [2014, 50],
        [2013, 50],
        [2012, 50],
        [2011, 42],
        [2010, 1],
      ],
    );

    const huang = accountForPerson("jensen-huang");
    assert.equal(huang?.handle, "JensenHuang");
    assert.equal(huang?.userId, "2070631956824698880");
    assert.equal(huang?.tweetCount, 22);
    assert.equal(huang?.accountCreated, "2026-06-26");
    assert.equal(huang?.affiliation, "NVIDIA");
    assert.equal(huang?.fetched, 21);
    assert.equal(savedCount(huang), 21);
    assert.equal(huang?.hasNextPage, false);
    assert.equal(isNearComplete(huang!), true);
    assert.deepEqual(huang?.years, [{ year: 2026, count: 21, original: 17, replies: 4 }]);

    const rogan = accountForPerson("joe-rogan");
    assert.equal(rogan?.handle, "joerogan");
    assert.equal(rogan?.userId, "18208354");
    assert.equal(rogan?.tweetCount, 45737);
    assert.equal(savedCount(rogan), 24);

    const su = accountForPerson("lisa-su");
    assert.equal(su?.handle, "LisaSu");
    assert.equal(su?.userId, "836224570013138944");
    assert.equal(su?.tweetCount, 560);
    assert.equal(su?.affiliation, "AMD");
    assert.equal(savedCount(su), 25);

    const jobs = accountForPerson("steve-jobs");
    assert.equal(jobs?.handle, null);
    assert.equal(jobs?.url, null);
    assert.equal(savedCount(jobs), 0);
    assert.deepEqual(jobs?.years, []);
    assert.equal(accountState(jobs), "no-account");

    const zhang = accountForPerson("zhang-yiming");
    assert.equal(zhang?.handle, null);
    assert.equal(zhang?.userId, null);
    assert.equal(zhang?.url, null);
    assert.equal(zhang?.tweetCount, null);
    assert.equal(savedCount(zhang), 0);
    assert.deepEqual(zhang?.years, []);
    assert.equal(accountState(zhang), "no-account");
    assert.equal(accountState(accountForPerson("nobody")), "unlisted");

    const munger = accountForPerson("charlie-munger");
    assert.equal(munger?.handle, null);
    assert.equal(munger?.userId, null);
    assert.equal(munger?.url, null);
    assert.equal(munger?.followers, null);
    assert.equal(munger?.tweetCount, null);
    assert.equal(savedCount(munger), 0);
    assert.deepEqual(munger?.years, []);
    assert.equal(accountState(munger), "no-account");
    assert.match(munger?.note ?? "", /28 November 2023/);

    for (const slug of ["naval-ravikant", "warren-buffett"]) {
      const account = accountForPerson(slug);
      assert.equal(account?.handle, null);
      assert.equal(account?.userId, null);
      assert.equal(account?.url, null);
      assert.equal(account?.followers, null);
      assert.equal(account?.tweetCount, null);
      assert.equal(account?.fetched, 0);
      assert.equal(account?.confirmation, "unconfirmed");
      assert.deepEqual(account?.years, []);
      assert.equal(savedCount(account), 0);
      assert.equal(accountState(account), "unconfirmed");
    }
  });

  it("wires companies, including Apple with an empty official account", () => {
    const expected: Array<[string, string, number, number]> = [
      ["spacex", "SpaceX", 12034, 25],
      ["tesla", "Tesla", 10745, 25],
      ["nvidia", "nvidia", 14671, 24],
      ["amd", "AMD", 12483, 23],
    ];
    for (const [slug, handle, total, fetched] of expected) {
      const account = accountForCompany(slug);
      assert.equal(account?.handle, handle);
      assert.equal(account?.verifiedType, "business");
      assert.equal(account?.tweetCount, total);
      assert.equal(savedCount(account), fetched);
      assert.equal(account?.fetched, fetched);
      assert.equal(accountState(account), "snapshot");
    }

    const apple = accountForCompany("apple");
    assert.equal(apple?.handle, "Apple");
    assert.equal(apple?.userId, "380749300");
    assert.equal(apple?.verifiedType, "business");
    assert.equal(apple?.tweetCount, 0);
    assert.equal(apple?.url, "https://x.com/Apple");
    assert.equal(savedCount(apple), 0);
    assert.deepEqual(apple?.years, []);
    assert.equal(accountState(apple), "no-posts");
    assert.equal(isNearComplete(apple!), false);
  });

  it("keeps the other accounts' saved posts and replaces only Musk and Huang", () => {
    const rogan = postsForHandle("joerogan");
    assert.equal(rogan.length, 24);
    assert.equal(rogan[0]?.id, "2122837993392423245");
    assert.equal(rogan[0]?.text.startsWith("One of the wildest and most exciting men in MMA"), true);

    const su = postsForHandle("LisaSu");
    assert.equal(su.length, 25);
    assert.equal(su[0]?.id, "2126766074297188403");

    assert.equal(postsForHandle("SpaceX")[0]?.id, "2127071288443244762");
    assert.equal(postsForHandle("Tesla")[0]?.id, "2126043628632203732");
    assert.equal(postsForHandle("nvidia")[0]?.id, "2126723447929618586");
    assert.equal(postsForHandle("AMD")[0]?.id, "2126085690572378242");
    assert.equal(postsForHandle("SpaceX").length, 25);
    assert.equal(postsForHandle("Tesla").length, 25);
    assert.equal(postsForHandle("nvidia").length, 24);
    assert.equal(postsForHandle("AMD").length, 23);
  });
});

describe("on-demand year files", () => {
  it("loads a static year file and does not call X", async () => {
    const requested: string[] = [];
    const posts = await loadYearPosts("elonmusk", 2010, async (input) => {
      const url = String(input);
      requested.push(url);
      assert.equal(url.includes("x.com"), false);
      assert.equal(url.includes("api.twitter.com"), false);
      const body = readFileSync(new URL("elonmusk/2010.json", publicRoot));
      return new Response(body, { status: 200, headers: { "content-type": "application/json" } });
    });
    assert.deepEqual(requested, ["/x-posts/elonmusk/2010.json"]);
    assert.equal(posts.length, 1);
    assert.equal(posts[0]?.createdAt.slice(0, 4), "2010");
    assert.equal(shardUrl("JensenHuang", 2026, "/public-record"), "/public-record/x-posts/JensenHuang/2026.json");
    assert.equal(POSTS_PAGE_SIZE < 21857, true);

    const loader = readFileSync(new URL("./x-archive.ts", import.meta.url), "utf8");
    assert.equal(loader.includes("api.x.com"), false);
    assert.equal(loader.includes("api.twitter.com"), false);
  });

  it("matches each year file to the index and keeps Musk incomplete", () => {
    const musk = accountForPerson("elon-musk")!;
    let replies = 0;
    let original = 0;
    const ids = new Set<string>();
    for (const row of musk.years) {
      const posts = shardFile("elonmusk", row.year);
      assert.equal(posts.length, row.count);
      assert.equal(posts.filter((post) => post.isReply).length, row.replies);
      assert.equal(posts.filter((post) => !post.isReply).length, row.original);
      replies += row.replies;
      original += row.original;
      for (let i = 1; i < posts.length; i += 1) {
        const newer = posts[i - 1];
        const older = posts[i];
        assert.ok(newer && older);
        assert.ok(newer.createdAt >= older.createdAt);
        assert.equal(newer.createdAt.slice(0, 4), String(row.year));
      }
      for (const post of posts) {
        assert.equal(ids.has(post.id), false);
        ids.add(post.id);
        assert.match(post.url, /^https:\/\/x\.com\/elonmusk\/status\/\d+$/);
        assert.equal(post.url.endsWith(`/${post.id}`), true);
        for (const media of post.media) {
          assert.match(media.previewUrl, /^https:\/\/pbs\.twimg\.com\//);
        }
      }
    }
    assert.equal(ids.size, 21857);
    assert.equal(replies, 13815);
    assert.equal(original, 8042);
    const muskPosts = musk.years.flatMap((row) => shardFile("elonmusk", row.year));
    assert.equal(muskPosts.filter((post) => post.isQuote).length, 6508);
    assert.equal(muskPosts.filter((post) => post.media.length > 0).length, 902);
    assert.equal(parseYear(null, musk.years), 2026);
    assert.equal(parseYear("2011", musk.years), 2011);
    assert.equal(parseYear("1999", musk.years), 2026);
    assert.equal(musk.newestId, "2127220819453518143");
    assert.equal(musk.oldestId, "15434727182");

    const huangPosts = shardFile("JensenHuang", 2026);
    assert.equal(huangPosts.length, 21);
    assert.equal(huangPosts.some((post) => post.text.length > 280), true);
    assert.equal(filterPosts(huangPosts, "replies").length, 4);
    assert.equal(filterPosts(huangPosts, "original").length, 17);
  });

  it("does not invent an X account or videos for Zhang Yiming, and keeps Jobs the same way", () => {
    const catalogue = readJson(new URL("../data/catalogue.json", import.meta.url)) as {
      people: Array<{ slug: string; name: string; nameZh: string; letter: { en: string; zh: string } }>;
      videos: Array<{ person?: string; people?: string[] }>;
    };
    const zhang = catalogue.people.find((person) => person.slug === "zhang-yiming");
    assert.equal(zhang?.name, "Zhang Yiming");
    assert.equal(zhang?.nameZh, "张一鸣");
    assert.equal(zhang?.letter.en, "Z");
    assert.equal(zhang?.letter.zh, "Z");
    assert.equal(
      catalogue.videos.some((video) => video.person === "zhang-yiming" || video.people?.includes("zhang-yiming")),
      false,
    );
    const attribution = readFileSync(new URL("../../public/portraits/ATTRIBUTION.md", import.meta.url), "utf8");
    assert.match(attribution, /Zhang Yiming/);
    assert.match(attribution, /CC BY-SA 4\.0/);
    assert.equal(statSync(new URL("../../public/portraits/zhang-yiming.jpg", import.meta.url)).size > 0, true);
  });

  it("adds Naval, Munger, and Buffett without a second JRE row or invented X posts", () => {
    const catalogue = readJson(new URL("../data/catalogue.json", import.meta.url)) as {
      people: Array<{ slug: string; name: string; nameZh: string; active: boolean; letter: { en: string; zh: string } }>;
      videos: Array<{ id: string; person?: string; people?: string[]; companies?: string[] }>;
    };
    const bySlug = new Map(catalogue.people.map((person) => [person.slug, person]));
    assert.equal(bySlug.get("naval-ravikant")?.nameZh, "纳瓦尔");
    assert.deepEqual(bySlug.get("naval-ravikant")?.letter, { en: "N", zh: "N" });
    assert.equal(bySlug.get("charlie-munger")?.nameZh, "查理·芒格");
    assert.deepEqual(bySlug.get("charlie-munger")?.letter, { en: "C", zh: "C" });
    assert.equal(bySlug.get("charlie-munger")?.active, true);
    assert.equal(bySlug.get("warren-buffett")?.nameZh, "巴菲特");
    assert.deepEqual(bySlug.get("warren-buffett")?.letter, { en: "W", zh: "B" });

    const ids = catalogue.videos.map((video) => video.id);
    assert.equal(ids.filter((id) => id === "3qHkcs3kG44").length, 1);
    const jre = catalogue.videos.find((video) => video.id === "3qHkcs3kG44");
    assert.equal(jre?.person, "joe-rogan");
    assert.deepEqual(jre?.people, ["joe-rogan", "naval-ravikant"]);

    const visible = (slug: string) =>
      catalogue.videos.filter((video) => video.person === slug || video.people?.includes(slug)).length;
    assert.equal(visible("naval-ravikant"), 65);
    assert.equal(visible("charlie-munger"), 16);
    assert.equal(visible("warren-buffett"), 20);
    assert.equal(
      catalogue.videos.some((video) => video.companies?.includes("berkshire-hathaway")),
      false,
    );

    const attribution = readFileSync(new URL("../../public/portraits/ATTRIBUTION.md", import.meta.url), "utf8");
    assert.match(attribution, /Naval Ravikant/);
    assert.match(attribution, /CC BY-SA 2\.0/);
    assert.match(attribution, /Charlie Munger/);
    assert.match(attribution, /CC BY 2\.0/);
    assert.match(attribution, /Warren Buffett/);
    assert.match(attribution, /Public domain/);
    for (const slug of ["naval-ravikant", "charlie-munger", "warren-buffett"]) {
      assert.equal(statSync(new URL(`../../public/portraits/${slug}.jpg`, import.meta.url)).size > 0, true);
      assert.equal(existsSync(new URL(`../../public/x-posts/${slug}`, import.meta.url)), false);
    }
    const index = readJson(indexUrl) as { accounts: Array<{ slug: string; handle: string | null; userId: string | null }> };
    for (const slug of ["naval-ravikant", "charlie-munger", "warren-buffett"]) {
      const account = index.accounts.find((row) => row.slug === slug);
      assert.equal(account?.handle, null);
      assert.equal(account?.userId, null);
    }
  });

  it("adds Lex Fridman’s official catalogue without a second copy or an X snapshot", () => {
    const catalogue = readJson(new URL("../data/catalogue.json", import.meta.url)) as {
      people: Array<{ slug: string; name: string; nameZh: string; letter: { en: string; zh: string } }>;
      videos: Array<{ id: string; person?: string; people?: string[]; title: string; durationSec: number; uploadDate: string; chapters: unknown[] }>;
    };
    const lex = catalogue.people.find((person) => person.slug === "lex-fridman");
    assert.equal(lex?.name, "Lex Fridman");
    assert.equal(lex?.nameZh, "莱克斯·弗里德曼");
    assert.deepEqual(lex?.letter, { en: "L", zh: "L" });

    const ids = catalogue.videos.map((video) => video.id);
    assert.equal(ids.length, new Set(ids).size);
    assert.equal(ids.includes("NvsI8ijW8xU"), false);
    assert.equal(ids.includes("6JipQNWuYnA"), false);

    const visible = catalogue.videos.filter((video) => video.person === "lex-fridman" || video.people?.includes("lex-fridman"));
    assert.equal(visible.length, 520);

    const patched = [
      "dEv99vxKjVI",
      "smK9dgdTl40",
      "DxREm3s1scA",
      "JN3KPFbWCy8",
      "Kbk9BiPhm7o",
      "vif8NQcjVf0",
      "FGCP2F_7rQk",
      "I94u4_Wb82E",
      "9Dkk9-cPpH8",
      "5zlEvwmVOhA",
      "AoYlTGyRVvE",
      "tlOyZSAZh2k",
      "9iOGfAAticY",
      "g4OJooMbgRE",
      "ZIcQwDkcaWk",
      "ikMmkHzlTpk",
    ];
    for (const id of patched) {
      assert.equal(ids.filter((row) => row === id).length, 1);
      const video = catalogue.videos.find((row) => row.id === id);
      assert.equal(video?.people?.includes("lex-fridman"), true);
    }
    const episode252 = catalogue.videos.find((video) => video.id === "DxREm3s1scA");
    assert.equal(episode252?.title, "Elon Musk: SpaceX, Mars, Tesla Autopilot, Self-Driving, Robotics, and AI | Lex Fridman Podcast #252");
    assert.deepEqual(episode252?.people, ["elon-musk", "lex-fridman"]);
    assert.equal(catalogue.videos.find((video) => video.id === "FKCJWkPehdY")?.people?.includes("joe-rogan"), true);
    assert.equal(catalogue.videos.find((video) => video.id === "gk4tEO4jDUM")?.people?.includes("joe-rogan"), true);
    const jre1188 = catalogue.videos.find((video) => video.id === "j5FOumrXyww");
    assert.equal(jre1188?.person, "joe-rogan");
    assert.deepEqual(jre1188?.people, ["joe-rogan", "lex-fridman"]);

    const attribution = readFileSync(new URL("../../public/portraits/ATTRIBUTION.md", import.meta.url), "utf8");
    assert.match(attribution, /Lex Fridman/);
    assert.match(attribution, /CC0 1\.0/);
    assert.match(attribution, /lexfridman/);
    assert.equal(statSync(new URL("../../public/portraits/lex-fridman.jpg", import.meta.url)).size > 0, true);
    assert.equal(existsSync(new URL("../../public/x-posts/lexfridman", import.meta.url)), false);
    const index = readJson(indexUrl) as { accounts: Array<{ slug: string }> };
    assert.equal(index.accounts.some((account) => account.slug === "lex-fridman"), false);
  });

  it("adds Justin Sun’s official catalogue without an X snapshot", () => {
    const catalogue = readJson(new URL("../data/catalogue.json", import.meta.url)) as {
      people: Array<{ slug: string; name: string; nameZh: string; active: boolean; letter: { en: string; zh: string } }>;
      videos: Array<{
        id: string;
        person?: string;
        people?: string[];
        title?: string;
        titleZh?: string;
        sourceKind?: string;
        platform?: string;
        chapters?: unknown[];
        durationSec?: number;
        date?: string;
      }>;
    };
    const sun = catalogue.people.find((person) => person.slug === "justin-sun");
    assert.equal(sun?.name, "Justin Sun");
    assert.equal(sun?.nameZh, "孙宇晨");
    assert.equal(sun?.active, true);
    assert.deepEqual(sun?.letter, { en: "J", zh: "S" });
    assert.equal(catalogue.people.filter((person) => person.slug === "justin-sun").length, 1);

    const ids = catalogue.videos.map((video) => video.id);
    assert.equal(ids.length, new Set(ids).size);
    const visible = catalogue.videos.filter((video) => video.person === "justin-sun" || video.people?.includes("justin-sun"));
    assert.equal(visible.length, 61);
    assert.equal(visible.every((video) => video.person === "justin-sun"), true);
    assert.equal(visible.every((video) => video.sourceKind === "original"), true);
    assert.equal(visible.every((video) => video.platform === "youtube"), true);
    const sunWithChapters = new Set(["Kktq0WqEH18", "vvffxR49B3E"]);
    assert.equal(
      visible
        .filter((video) => !sunWithChapters.has(video.id))
        .every((video) => Array.isArray(video.chapters) && video.chapters.length === 0),
      true,
    );
    assert.equal(visible.every((video) => video.titleZh === undefined), true);
    assert.equal(visible.some((video) => video.id === "t9yOf0f4IMY" && video.date === "2026-10-16" && video.durationSec === 839), true);
    assert.equal(visible.some((video) => video.id === "EJo7bCXgzao" && video.date === "2018-05-31" && video.durationSec === 4508), true);
    for (const omitted of ["3G_PzJTMck0", "fxiJqwo2xGw", "S_0JgxxsK_g", "0bJ60OuPb-o"]) {
      assert.equal(ids.includes(omitted), false);
    }

    const attribution = readFileSync(new URL("../../public/portraits/ATTRIBUTION.md", import.meta.url), "utf8");
    assert.match(attribution, /Justin Sun/);
    assert.match(attribution, /Jessica Genoud/);
    assert.match(attribution, /CC BY-SA 2\.0/);
    assert.match(attribution, /52142282732/);
    assert.equal(statSync(new URL("../../public/portraits/justin-sun.jpg", import.meta.url)).size > 0, true);
    assert.equal(existsSync(new URL("../../public/x-posts/justinsuntron", import.meta.url)), false);
    const index = readJson(indexUrl) as { accounts: Array<{ slug: string; handle?: string | null; userId?: string | null; followers?: number; tweetCount?: number }> };
    assert.equal(index.accounts.some((account) => account.slug === "justin-sun"), false);
    assert.equal(index.accounts.some((account) => account.handle === "justinsuntron"), false);
  });

  it("adds Peter Thiel’s official catalogue without an X snapshot", () => {
    const catalogue = readJson(new URL("../data/catalogue.json", import.meta.url)) as {
      verifiedOn: string;
      people: Array<{
        slug: string;
        name: string;
        nameZh: string;
        active: boolean;
        letter: { en: string; zh: string };
        headline: { en: string[]; zh: string[] };
      }>;
      videos: Array<{
        id: string;
        person?: string;
        people?: string[];
        title?: string;
        titleZh?: string;
        sourceKind?: string;
        platform?: string;
        chapters?: unknown[];
        durationSec?: number;
        date?: string;
        verifiedOn?: string;
        channel?: string;
      }>;
    };
    assert.equal(catalogue.verifiedOn, "2026-11-25");
    const thiel = catalogue.people.find((person) => person.slug === "peter-thiel");
    assert.equal(thiel?.name, "Peter Thiel");
    assert.equal(thiel?.nameZh, "彼得·蒂尔");
    assert.equal(thiel?.nameZh.includes("泰"), false);
    assert.equal(thiel?.active, true);
    assert.deepEqual(thiel?.letter, { en: "P", zh: "P" });
    assert.equal(thiel?.headline.zh[0], "彼得·蒂尔，");
    assert.equal(catalogue.people.filter((person) => person.slug === "peter-thiel").length, 1);

    const ids = catalogue.videos.map((video) => video.id);
    assert.equal(ids.length, new Set(ids).size);
    const visible = catalogue.videos.filter((video) => video.person === "peter-thiel" || video.people?.includes("peter-thiel"));
    assert.equal(visible.length, 72);
    const owned = visible.filter((video) => video.person === "peter-thiel");
    assert.equal(owned.length, 71);
    assert.equal(owned.every((video) => video.sourceKind === "original"), true);
    assert.equal(owned.every((video) => video.platform === "youtube"), true);
    assert.equal(
      owned
        .filter((video) => video.id !== "SYRunzR9fbk")
        .every((video) => Array.isArray(video.chapters) && video.chapters.length === 0),
      true,
    );
    assert.equal(owned.every((video) => video.titleZh === undefined), true);
    assert.equal(
      owned.filter((video) => video.id !== "SYRunzR9fbk").every((video) => video.verifiedOn === "2026-12-01"),
      true,
    );
    assert.equal(owned.some((video) => video.id === "H9Bdv3t5VtQ" && video.date === "2026-10-22" && video.durationSec === 3468), true);
    assert.equal(owned.some((video) => video.id === "e-X8D1gOU1E" && video.date === "1999-10-20" && video.durationSec === 3665), true);

    const jre = catalogue.videos.find((video) => video.id === "klRb0_BAX9g");
    assert.equal(jre?.person, "joe-rogan");
    assert.equal(jre?.title, "Joe Rogan Experience #2190 - Peter Thiel");
    assert.equal(jre?.date, "2024-08-16");
    assert.equal(jre?.durationSec, 12634);
    assert.equal(jre?.channel, "PowerfulJRE");
    assert.equal(jre?.verifiedOn, "2026-11-25");
    assert.deepEqual(jre?.people, ["joe-rogan", "peter-thiel"]);

    for (const omitted of ["h67X_h-ycT0", "XJgwIgOLoyM", "k3rp4jXTYJU", "5fsUMoHZ1cY", "ko6K82pXcPA", "J2klGJRrjqw", "tyOblv9qJoQ"]) {
      assert.equal(ids.includes(omitted), false);
    }

    const attribution = readFileSync(new URL("../../public/portraits/ATTRIBUTION.md", import.meta.url), "utf8");
    assert.match(attribution, /Peter Thiel/);
    assert.match(attribution, /Gage Skidmore/);
    assert.match(attribution, /gageskidmore/);
    assert.match(attribution, /CC BY-SA 3\.0/);
    assert.match(attribution, /Peter_Thiel_by_Gage_Skidmore\.jpg/);
    assert.equal(statSync(new URL("../../public/portraits/peter-thiel.jpg", import.meta.url)).size > 0, true);
    assert.equal(existsSync(new URL("../../public/x-posts/peterthiel", import.meta.url)), false);
    const index = readJson(indexUrl) as { accounts: Array<{ slug: string; handle?: string | null; userId?: string | null; followers?: number; tweetCount?: number }> };
    assert.equal(index.accounts.some((account) => account.slug === "peter-thiel"), false);
    assert.equal(index.accounts.some((account) => account.handle === "peterthiel"), false);
  });

  it("adds Dan Koe’s official long-form catalogue and the complete @thedankoe snapshot", () => {
    const catalogue = readJson(new URL("../data/catalogue.json", import.meta.url)) as {
      verifiedOn: string;
      people: Array<{
        slug: string;
        name: string;
        nameZh: string;
        active: boolean;
        letter: { en: string; zh: string };
        headline: { en: string[]; zh: string[] };
        lede: { en: string; zh: string };
      }>;
      videos: Array<{
        id: string;
        person?: string;
        people?: string[];
        companies?: string[];
        title?: string;
        titleZh?: string;
        sourceKind?: string;
        platform?: string;
        chapters?: unknown[];
        durationSec?: number;
        date?: string;
        verifiedOn?: string;
        channel?: string;
        channelUrl?: string;
        dateNote?: { en: string; zh: string } | null;
      }>;
    };
    assert.equal(catalogue.verifiedOn, "2026-11-25");
    const dan = catalogue.people.find((person) => person.slug === "dan-koe");
    assert.equal(dan?.name, "Dan Koe");
    assert.equal(dan?.nameZh, "丹·科");
    assert.equal(dan?.active, true);
    assert.deepEqual(dan?.letter, { en: "D", zh: "D" });
    assert.equal(dan?.headline.en[0], "Dan Koe,");
    assert.equal(dan?.headline.zh[0], "丹·科，");
    assert.match(dan?.lede.en ?? "", /@DanKoeTalks/);
    assert.match(dan?.lede.zh ?? "", /丹·科/);
    assert.equal(catalogue.people.filter((person) => person.slug === "dan-koe").length, 1);

    const ids = catalogue.videos.map((video) => video.id);
    assert.equal(ids.length, new Set(ids).size);
    const visible = catalogue.videos.filter((video) => video.person === "dan-koe" || video.people?.includes("dan-koe"));
    assert.equal(visible.length, 193);
    assert.equal(visible.every((video) => video.person === "dan-koe"), true);
    assert.equal(visible.every((video) => video.sourceKind === "original"), true);
    assert.equal(visible.every((video) => video.platform === "youtube"), true);
    assert.equal(visible.every((video) => Array.isArray(video.chapters) && video.chapters.length === 0), true);
    assert.equal(visible.every((video) => video.titleZh === undefined), true);
    assert.equal(visible.every((video) => video.companies === undefined), true);
    assert.equal(
      visible
        .filter((video) => video.id !== "HjQzONCwp24" && video.id !== "dIPu4djeWp0")
        .every((video) => video.verifiedOn === "2026-12-03"),
      true,
    );
    const own = visible.filter((video) => video.channel === "Dan Koe");
    const guest = visible.filter((video) => video.channel !== "Dan Koe");
    assert.equal(own.length, 171);
    assert.equal(guest.length, 22);
    assert.equal(own.every((video) => video.channelUrl === "https://www.youtube.com/@DanKoeTalks"), true);
    const dates = visible.map((video) => video.date ?? "").sort();
    assert.equal(dates[0], "2021-03-26");
    assert.equal(dates[dates.length - 1], "2026-12-11");
    assert.equal(visible.some((video) => video.id === "zdshL1IcetU" && video.date === "2026-11-10" && video.durationSec === 1978), true);
    assert.equal(visible.some((video) => video.id === "Ve3UikJp8NA" && video.date === "2021-03-26"), true);

    const pending = [
      ["t1yl1OUoJko", "2025-11-26", 8215],
      ["3gPF4NGgqeU", "2025-02-14", 4123],
      ["S6dvhMEWnDo", "2023-06-05", 3589],
    ] as const;
    for (const [id, date, durationSec] of pending) {
      const video = visible.find((row) => row.id === id);
      assert.equal(video?.date, date);
      assert.equal(video?.durationSec, durationSec);
      assert.match(video?.dateNote?.en ?? "", /official/i);
      assert.equal((video?.dateNote?.zh ?? "").length > 0, true);
    }

    for (const omitted of ["CUuSkLxNkE8", "K6SYxlnNVRE", "9OiTkoKW6RI", "7lLZg9cqs2E", "Rhn9rO2w11E", "GnAm_EeZ3Bc", "ZNoODFgTq3c", "-SYqXdaZXl8", "Ziw-mUeNz1k"]) {
      assert.equal(ids.includes(omitted), false);
    }

    const portraits = readFileSync(new URL("../data/portraits.ts", import.meta.url), "utf8");
    assert.equal(portraits.includes("dan-koe"), false);
    assert.equal(existsSync(new URL("../../public/portraits/dan-koe.jpg", import.meta.url)), false);
    const companies = readFileSync(new URL("../data/companies.ts", import.meta.url), "utf8");
    assert.equal(/eden/i.test(companies), false);
    assert.equal(existsSync(new URL("../../public/x-posts/dan-koe", import.meta.url)), false);

    const koe = accountForPerson("dan-koe");
    assert.equal(koe?.handle, "thedankoe");
    assert.equal(koe?.userId, "256523056");
    assert.equal(koe?.name, "Dan Koe");
    assert.equal(koe?.verifiedType, "blue");
    assert.equal(koe?.followers, 1128792);
    assert.equal(koe?.tweetCount, 30391);
    assert.equal(koe?.url, "https://x.com/thedankoe");
    assert.equal(koe?.fetched, 30294);
    assert.equal(savedCount(koe), 30294);
    assert.equal(koe?.hasNextPage, false);
    assert.equal(koe?.accountCreated, "2011-02-23");
    assert.equal(koe?.newestId, "2128164363651502519");
    assert.equal(koe?.oldestId, "441712640750919680");
    assert.match(koe?.note ?? "", /2011-02-23 through 2026-12-02/);
    assert.match(koe?.note ?? "", /2011, 2012, and 2013 have no official non-retweets/);
    assert.match(koe?.note ?? "", /Posts after 2026-12-02 are not in this snapshot/);
    assert.equal(accountState(koe), "snapshot");
    assert.equal(isNearComplete(koe!), true);
    assert.deepEqual(
      koe?.years.map((row) => [row.year, row.count]),
      [
        [2026, 238],
        [2025, 771],
        [2024, 1340],
        [2023, 2204],
        [2022, 5225],
        [2021, 11568],
        [2020, 8236],
        [2019, 692],
        [2018, 6],
        [2017, 1],
        [2016, 1],
        [2015, 5],
        [2014, 7],
      ],
    );
    for (const year of [2011, 2012, 2013]) {
      assert.equal(existsSync(new URL(`../../public/x-posts/thedankoe/${year}.json`, import.meta.url)), false);
    }
    const newest = shardFile("thedankoe", 2026)[0];
    assert.equal(newest?.id, "2128164363651502519");
    assert.equal(newest?.createdAt, "2026-12-02T16:28:18.000Z");
    const oldestYear = shardFile("thedankoe", 2014);
    const oldest = oldestYear[oldestYear.length - 1];
    assert.equal(oldest?.id, "441712640750919680");
    assert.equal(oldest?.createdAt, "2014-03-06T23:11:14.000Z");
    const early = shardFile("thedankoe", 2021).find((post) => post.id === "1363533222601236482");
    assert.equal(early?.publicMetrics.impression_count, 0);

    const readme = readFileSync(new URL("../../README.md", import.meta.url), "utf8");
    assert.match(readme, /Dan Koe is `\/\?person=dan-koe`/);
    assert.match(readme, /193 appearances/);
    assert.match(readme, /https:\/\/x\.com\/thedankoe/);
    assert.match(readme, /Dan Koehl/);
    const copy = readFileSync(new URL("./i18n.tsx", import.meta.url), "utf8");
    assert.match(copy, /https:\/\/x\.com\/thedankoe/);
    assert.match(copy, /丹·科是 D/);
  });
});

describe("post filters", () => {
  const posts = [
    { id: "a", isReply: false, text: "original" },
    { id: "b", isReply: true, text: "reply" },
    { id: "c", isReply: false, text: "quote" },
  ];

  it("separates original posts from replies", () => {
    assert.deepEqual(parsePostFilter(null), "all");
    assert.deepEqual(parsePostFilter("nope"), "all");
    assert.deepEqual(
      filterPosts(posts, "all").map((post) => post.id),
      ["a", "b", "c"],
    );
    assert.deepEqual(
      filterPosts(posts, "original").map((post) => post.id),
      ["a", "c"],
    );
    assert.deepEqual(
      filterPosts(posts, "replies").map((post) => post.id),
      ["b"],
    );
    const musk2026 = shardFile("elonmusk", 2026);
    assert.equal(filterPosts(musk2026, "replies").length, accountForPerson("elon-musk")?.years.find((row) => row.year === 2026)?.replies);
    assert.equal(musk2026.length > POSTS_PAGE_SIZE, true);
  });

  it("adds the December 2026 official videos and skips the CES copy of AMD’s keynote", () => {
    const catalogue = readJson(new URL("../data/catalogue.json", import.meta.url)) as {
      people: Array<{ slug: string }>;
      videos: Array<{
        id: string;
        person?: string;
        people?: string[];
        companies?: string[];
        title?: string;
        channel?: string;
        date?: string;
        uploadDate?: string;
        dateKind?: string;
        durationSec?: number;
        verifiedOn?: string;
        chapters?: unknown[];
      }>;
    };
    const ids = catalogue.videos.map((video) => video.id);
    assert.equal(ids.length, new Set(ids).size);
    assert.equal(ids.includes("TvBNWbFK2lY"), false);
    const amdCes = catalogue.videos.find((video) => video.id === "UbfAhFxDomE");
    assert.equal(amdCes?.person, "lisa-su");
    assert.equal(amdCes?.title, "AMD at CES® 2026");
    assert.equal(amdCes?.date, "2026-01-05");
    assert.equal(amdCes?.durationSec, 7564);

    const added = [
      ["4XjqOxsqjLk", "joe-rogan", "2026-11-25", "upload", 9055],
      ["-V8jDI2-qgw", "joe-rogan", "2026-11-26", "upload", 7834],
      ["cf1n4m2TajQ", "joe-rogan", "2026-11-27", "upload", 10380],
      ["E9SJdZ-Ke_M", "joe-rogan", "2026-12-01", "upload", 6448],
      ["QE8RUq-qiZI", "joe-rogan", "2026-12-02", "upload", 9239],
      ["69lmLakvDdE", "lex-fridman", "2026-12-01", "upload", 13202],
      ["HjQzONCwp24", "dan-koe", "2026-12-11", "upload", 1710],
      ["crEztVjfAPM", "lisa-su", "2026-07-23", "stream", 8031],
      ["SYRunzR9fbk", "peter-thiel", "2024-09-13", "upload", 2733],
      ["JtqP8AufO64", "elon-musk", "2026-12-06", "stream", 5642],
      ["Kktq0WqEH18", "justin-sun", "2026-12-01", "upload", 1501],
      ["vvffxR49B3E", "justin-sun", "2026-11-06", "event", 1207],
    ] as const;
    for (const [id, person, date, dateKind, durationSec] of added) {
      const video = catalogue.videos.find((row) => row.id === id);
      assert.equal(video?.person, person);
      assert.equal(video?.people?.includes(person), true);
      assert.equal(video?.date, date);
      assert.equal(video?.dateKind, dateKind);
      assert.equal(video?.durationSec, durationSec);
      assert.equal(video?.verifiedOn, "2026-12-14");
    }
    const advancing = catalogue.videos.find((video) => video.id === "crEztVjfAPM");
    assert.deepEqual(advancing?.companies, ["amd"]);
    assert.equal(advancing?.channel, "AMD");
    assert.equal((advancing?.chapters?.length ?? 0) > 0, true);
    const premiere = catalogue.videos.find((video) => video.id === "JtqP8AufO64");
    assert.equal(premiere?.channel, "Tim Pool Show");
    assert.equal(premiere?.uploadDate, "2026-12-06");
    const summit = catalogue.videos.find((video) => video.id === "vvffxR49B3E");
    assert.equal(summit?.uploadDate, "2026-11-23");
    assert.equal(summit?.channel, "Cosmoverse");
    for (const slug of ["tiago-forte", "alin-dragu", "dan-hockenmaier", "jay-clouse"]) {
      assert.equal(catalogue.people.some((person) => person.slug === slug), false);
    }
  });

  it("adds the 28 December 2026 official videos and skips the TRON DAO copy of the Justin Sun interview", () => {
    const catalogue = readJson(new URL("../data/catalogue.json", import.meta.url)) as {
      people: Array<{ slug: string }>;
      videos: Array<{
        id: string;
        person?: string;
        people?: string[];
        companies?: string[];
        title?: string;
        channel?: string;
        date?: string;
        uploadDate?: string;
        dateKind?: string;
        durationSec?: number;
        verifiedOn?: string;
        chapters?: unknown[];
      }>;
    };
    const ids = catalogue.videos.map((video) => video.id);
    assert.equal(ids.length, 2887);
    assert.equal(ids.length, new Set(ids).size);
    assert.equal(ids.includes("slwabJnUnnE"), false);
    assert.equal(ids.includes("SPbVsn-vzr8"), false);

    const added = [
      ["ffeQ-82vDyk", "joe-rogan", "2026-12-03", "upload", 8990],
      ["DvsrZqYxJBM", "joe-rogan", "2026-12-04", "upload", 10188],
      ["bS7CtHGEGjc", "joe-rogan", "2026-12-08", "upload", 9982],
      ["l_bK8d5cq-Y", "joe-rogan", "2026-12-09", "upload", 10239],
      ["3SgEFvDzIxs", "joe-rogan", "2026-12-10", "upload", 9031],
      ["zBhEoGRhM0s", "joe-rogan", "2026-12-11", "upload", 7803],
      ["pnnw0oOLBJU", "joe-rogan", "2026-12-15", "upload", 11951],
      ["N89O4mRcFa0", "joe-rogan", "2026-12-16", "upload", 10037],
      ["0TmGbz-qYeo", "joe-rogan", "2026-12-17", "upload", 9263],
      ["BEKh_IK_lMA", "joe-rogan", "2026-12-18", "upload", 9772],
      ["PRnW9EGr7Rk", "joe-rogan", "2026-12-22", "upload", 10024],
      ["3L9i7vaTkdM", "joe-rogan", "2026-12-23", "upload", 11358],
      ["gocI1srVc04", "joe-rogan", "2026-12-24", "upload", 9434],
      ["Ghu6Od2nCuA", "lex-fridman", "2026-12-20", "upload", 9229],
      ["HuN0vGI3xok", "elon-musk", "2026-12-03", "stream", 5475],
      ["RW2ExRs1U3o", "jensen-huang", "2026-12-22", "upload", 2356],
      ["KHXsEA4Pg18", "jensen-huang", "2026-12-03", "stream", 14389],
      ["Iwz8DRbwtR8", "justin-sun", "2026-12-17", "upload", 4548],
      ["-c2zvob2TN0", "elon-musk", "2026-12-01", "upload", 3543],
      ["dIPu4djeWp0", "dan-koe", "2026-12-07", "upload", 4634],
      ["YbC5_YGG4RE", "justin-sun", "2026-11-24", "stream", 2945],
      ["3nFDQMaoNKc", "lisa-su", "2026-10-13", "upload", 1658],
      ["-sKAMB10eh0", "lisa-su", "2026-09-23", "upload", 1277],
    ] as const;
    for (const [id, person, date, dateKind, durationSec] of added) {
      const video = catalogue.videos.find((row) => row.id === id);
      assert.equal(video?.person, person);
      assert.equal(video?.people?.includes(person), true);
      assert.equal(video?.date, date);
      assert.equal(video?.dateKind, dateKind);
      assert.equal(video?.durationSec, durationSec);
      assert.equal(video?.verifiedOn, "2026-12-28");
      assert.equal(video?.chapters?.length ?? 0, 0);
    }
    const starship = catalogue.videos.find((video) => video.id === "ySV9CaDPTak");
    assert.equal(starship?.person, "");
    assert.deepEqual(starship?.companies, ["spacex"]);
    assert.equal(starship?.date, "2026-12-19");
    assert.equal(starship?.durationSec, 1692);
    assert.equal(starship?.verifiedOn, "2026-12-28");
    const tesla = catalogue.videos.find((video) => video.id === "HuN0vGI3xok");
    assert.deepEqual(tesla?.companies, ["tesla"]);
    assert.equal(tesla?.channel, "Tesla");
    const interview = catalogue.videos.find((video) => video.id === "Iwz8DRbwtR8");
    assert.equal(interview?.channel, "When Shift Happens");
    for (const slug of ["taylin-simmonds", "eddy-quan", "ed-latimore"]) {
      assert.equal(catalogue.people.some((person) => person.slug === slug), false);
    }
  });

  it("linkifies mentions and urls without eating the following sentence", () => {
    const parts = linkifyPost("See https://t.co/abc. Next @SpaceX");
    assert.deepEqual(parts, [
      { kind: "text", value: "See " },
      { kind: "link", value: "https://t.co/abc", href: "https://t.co/abc" },
      { kind: "text", value: ". Next " },
      { kind: "mention", value: "@SpaceX", href: "https://x.com/SpaceX" },
    ]);
  });

  it("formats post time in UTC and keeps the posts view on the file", () => {
    assert.equal(formatXTimestamp("2026-11-29T15:33:45.000Z", "en"), "Nov 29, 2026 · 15:33 UTC");
    assert.equal(formatXTimestamp("2026-11-29T15:33:45.000Z", "zh"), "2026年11月29日 15:33 UTC");
    assert.equal(appendPostsView("/?person=steve-jobs", "posts", "replies"), "/?person=steve-jobs&view=posts&only=replies");
    assert.equal(appendPostsView("/?company=spacex", null, "replies"), "/?company=spacex");
  });
});

describe("long post folding", () => {
  it("uses the same 500-character bar as high views", () => {
    assert.equal(isLongPost({ text: "字".repeat(500), isReply: false }), true);
    assert.equal(isLongPost({ text: "字".repeat(499), isReply: false }), false);
    assert.equal(isLongPost({ text: "https://t.co/8thYN2waCI", isReply: false }), false);
    assert.equal(isLongPost({ text: "hello", isReply: false }), false);
    assert.equal(isLongPost(null), false);
  });

  it("keeps a title and the next line, and leaves the rest folded", () => {
    const article =
      "How to fix your entire life in 1 day\n\nIf you're anything like me, you think new years resolutions are stupid.\n\n" +
      "Later ".repeat(80);
    const preview = longPostPreview(article);
    assert.equal(preview.startsWith("How to fix your entire life in 1 day\nIf you're anything like me"), true);
    assert.equal(preview.includes("\n\n"), false);
    assert.equal(preview.includes("Later"), false);
    assert.equal(preview.endsWith("…"), true);
    assert.equal(Array.from(preview).length <= LONG_POST_PREVIEW_CHARS + 1, true);
    assert.equal(longPostPreview("Hello there"), "Hello there");
  });

  it("caps a long line on a word and counts emoji as one character", () => {
    const line = `Hello ${"word ".repeat(80)}end`;
    const preview = longPostPreview(line, 80);
    assert.equal(preview.endsWith("…"), true);
    assert.equal(preview.includes("end"), false);
    assert.equal(preview.slice(0, -1).endsWith("word"), true);
    assert.equal(longPostPreview("😀".repeat(30), 10), `${"😀".repeat(10)}…`);
  });

  it("folds every saved high-view article to a short opening", () => {
    const file = readJson(new URL("../../public/x-posts/high-views.json", import.meta.url)) as {
      posts: { text: string; isReply: boolean }[];
    };
    assert.equal(file.posts.length > 0, true);
    for (const post of file.posts) {
      assert.equal(isLongPost(post), true);
      const preview = longPostPreview(post.text);
      assert.equal(preview.length < post.text.length, true);
      assert.equal(Array.from(preview).length <= LONG_POST_PREVIEW_CHARS + 1, true);
      assert.equal(preview.endsWith("…"), true);
    }
    assert.equal(longPostPreview(file.posts[0]?.text ?? "").startsWith("How to fix your entire life in 1 day\n"), true);
  });
});
