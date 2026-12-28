import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { isLongPost } from "./x-posts.ts";
import {
  LONGFORM_AUTHOR_ORDER,
  compareLongformPosts,
  loadLongform,
  longformAuthorId,
  longformUrl,
  orderLongformAuthors,
  sortLongformPosts,
  type LongformAuthor,
  type LongformCollectionFile,
  type LongformPost,
} from "./longform.ts";

const fileUrl = new URL("../../public/x-posts/longform-by-author.json", import.meta.url);
const highViewsUrl = new URL("../../public/x-posts/high-views.json", import.meta.url);

const EXPECTED_COUNTS: Record<(typeof LONGFORM_AUTHOR_ORDER)[number], number> = {
  SahilBloom: 21,
  Tim_Denning: 52,
  Nicolascole77: 50,
  dickiebush: 25,
  ItsKieranDrew: 25,
  ChrisWillx: 25,
  stijnnoorman: 24,
  fortelabs: 13,
  AlinDragu: 23,
  danhockenmaier: 4,
  jayclouse: 3,
  TaylinSimmonds: 12,
  waronweakness: 7,
  EdLatimore: 22,
};

const OMITTED = [
  {
    omittedId: "2091182229200199971",
    keptId: "2072660676749774972",
    handle: "SahilBloom",
    omittedImpressionCount: 104685,
    keptImpressionCount: 1929394,
  },
  {
    omittedId: "2085705394874364331",
    keptId: "2027734992713830692",
    handle: "Nicolascole77",
    omittedImpressionCount: 14066,
    keptImpressionCount: 21029,
  },
  {
    omittedId: "2056714784486433274",
    keptId: "2085778567171047435",
    handle: "Nicolascole77",
    omittedImpressionCount: 7659,
    keptImpressionCount: 8892,
  },
] as const;

const SECONDARY = ["sweatystartup", "Codie_Sanchez", "ShaanVP", "george__mack"];

function readFile(): LongformCollectionFile {
  return JSON.parse(readFileSync(fileUrl, "utf8")) as LongformCollectionFile;
}

function post(partial: Partial<LongformPost> & Pick<LongformPost, "id" | "createdAt" | "title">): LongformPost {
  return {
    url: `https://x.com/example/status/${partial.id}`,
    text: partial.text ?? partial.title,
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
    ...partial,
  };
}

describe("longform collection", () => {
  const file = readFile();
  const posts = file.authors.flatMap((author) => author.posts.map((item) => ({ author, item })));

  it("keeps the fourteen authors, in order, with no view floor and no Chinese names", () => {
    assert.equal(file.collectionId, "longform-by-author");
    assert.equal(file.viewFloor, null);
    assert.equal(file.visibleCharsMin, 500);
    assert.equal(file.metric, "publicMetrics.impression_count");
    assert.equal(file.authorCount, 14);
    assert.equal(file.postCount, 306);
    assert.deepEqual(
      file.authors.map((author) => author.handle),
      [...LONGFORM_AUTHOR_ORDER],
    );
    assert.equal(readFileSync(fileUrl, "utf8").includes('"nameZh"'), false);
    for (const handle of SECONDARY) {
      assert.equal(
        file.authors.some((author) => author.handle === handle),
        false,
      );
    }
    const names = file.authors.map((author) => author.name);
    assert.deepEqual(names, [
      "Sahil Bloom",
      "Tim Denning",
      "Nicolas Cole",
      "Dickie Bush",
      "Kieran Drew",
      "Chris Williamson",
      "Stijn Noorman",
      "Tiago Forte",
      "Alin Dragu",
      "Dan Hockenmaier",
      "Jay Clouse",
      "Taylin John Simmonds",
      "Eddy Quan",
      "Ed Latimore",
    ]);
  });

  it("sorts each author by saved views and keeps the higher-view copy of each repeated essay", () => {
    assert.equal(posts.length, 306);
    const ids = new Set(posts.map((row) => row.item.id));
    assert.equal(ids.size, 306);
    for (const author of file.authors) {
      assert.equal(author.posts.length, EXPECTED_COUNTS[author.handle as keyof typeof EXPECTED_COUNTS]);
      assert.equal(author.xProfile, `https://x.com/${author.handle}`);
      assert.equal(author.name.includes("·"), false);
      for (let index = 1; index < author.posts.length; index += 1) {
        const previous = author.posts[index - 1];
        const current = author.posts[index];
        assert.equal(compareLongformPosts(previous, current) <= 0, true);
        assert.ok(previous.publicMetrics.impression_count >= current.publicMetrics.impression_count);
      }
      for (const item of author.posts) {
        assert.equal(item.url, `https://x.com/${author.handle}/status/${item.id}`);
        assert.equal(item.text.startsWith(item.title), true);
        assert.equal(isLongPost(item), true);
        assert.equal(typeof item.publicMetrics.impression_count, "number");
        assert.ok(item.publicMetrics.impression_count > 0);
      }
    }

    assert.equal(file.omittedNearDuplicates.length, 3);
    for (const pair of OMITTED) {
      const recorded = file.omittedNearDuplicates.find((item) => item.omittedId === pair.omittedId);
      assert.ok(recorded);
      assert.equal(recorded.keptId, pair.keptId);
      assert.equal(recorded.handle, pair.handle);
      assert.equal(recorded.omittedImpressionCount, pair.omittedImpressionCount);
      assert.equal(recorded.keptImpressionCount, pair.keptImpressionCount);
      assert.equal(ids.has(pair.omittedId), false);
      const kept = posts.find((row) => row.item.id === pair.keptId);
      assert.ok(kept);
      assert.equal(kept.author.handle, pair.handle);
      assert.equal(kept.item.publicMetrics.impression_count, pair.keptImpressionCount);
      assert.equal(kept.item.title, recorded.keptTitle);
    }
  });

  it("keeps high-views.json as the 38 posts that meet the view floor", () => {
    const highViews = JSON.parse(readFileSync(highViewsUrl, "utf8")) as { collectionId: string; count: number };
    assert.equal(highViews.collectionId, "high-views");
    assert.equal(highViews.count, 38);
  });

  it("loads the static file and does not call X", async () => {
    const requested: string[] = [];
    const loaded = await loadLongform(async (input) => {
      const url = String(input);
      requested.push(url);
      assert.equal(url.includes("x.com"), false);
      assert.equal(url.includes("api.twitter.com"), false);
      assert.equal(url.includes("api.x.com"), false);
      const body = readFileSync(fileUrl);
      return new Response(body, { status: 200, headers: { "content-type": "application/json" } });
    }, "/public-record");
    assert.deepEqual(requested, ["/public-record/x-posts/longform-by-author.json"]);
    assert.equal(loaded.authors.length, 14);
    assert.equal(loaded.postCount, 306);
    assert.equal(longformUrl("/public-record"), "/public-record/x-posts/longform-by-author.json");
    assert.equal(longformUrl(""), "/x-posts/longform-by-author.json");
    assert.equal(longformAuthorId("sahil-bloom"), "longform-sahil-bloom");

    const shuffled: LongformAuthor[] = [
      { ...loaded.authors[3], posts: loaded.authors[3].posts.slice().reverse() },
      loaded.authors[0],
    ];
    assert.deepEqual(
      orderLongformAuthors(shuffled).map((author) => author.handle),
      ["SahilBloom", "dickiebush"],
    );
    const resorted = sortLongformPosts(shuffled[0].posts);
    assert.deepEqual(
      resorted.map((item) => item.id),
      sortLongformPosts(loaded.authors[3].posts).map((item) => item.id),
    );

    const header = readFileSync(new URL("../components/header.tsx", import.meta.url), "utf8");
    const page = readFileSync(new URL("../app/longform/page.tsx", import.meta.url), "utf8");
    const classics = readFileSync(new URL("../components/classics-view.tsx", import.meta.url), "utf8");
    const copy = readFileSync(new URL("./i18n.tsx", import.meta.url), "utf8");
    assert.match(header, /href="\/longform"/);
    assert.match(header, /t\.classics/);
    assert.match(page, /Classics/);
    assert.match(classics, /classicsEmpty/);
    assert.equal(classics.includes("loadLongform"), false);
    assert.match(copy, /classics: "Classics"/);
    assert.match(copy, /classics: "经典收藏"/);
    assert.match(copy, /Saved articles stay in this browser/);
    assert.match(copy, /收藏的文章留在这个浏览器里/);
    assert.match(copy, /Classics page \(\/longform\)/);
    assert.match(copy, /经典收藏页（\/longform）/);
    assert.equal(copy.includes("Long essays page"), false);
    assert.equal(copy.includes("长文页"), false);
    assert.match(copy, /Show full text/);
    assert.match(copy, /展开全文/);
    assert.match(copy, /save: "Save"/);
    assert.match(copy, /save: "收藏"/);
  });

  it("orders a tie by date, then id", () => {
    const older = post({
      id: "1",
      createdAt: "2026-01-01T00:00:00.000Z",
      title: "Older",
      publicMetrics: {
        bookmark_count: 0,
        impression_count: 10,
        like_count: 0,
        quote_count: 0,
        reply_count: 0,
        retweet_count: 0,
      },
    });
    const newer = post({
      id: "2",
      createdAt: "2026-02-01T00:00:00.000Z",
      title: "Newer",
      publicMetrics: older.publicMetrics,
    });
    const sameDay = post({
      id: "9",
      createdAt: newer.createdAt,
      title: "Same day",
      publicMetrics: older.publicMetrics,
    });
    assert.deepEqual(
      sortLongformPosts([older, sameDay, newer]).map((item) => item.id),
      ["9", "2", "1"],
    );
  });
});
