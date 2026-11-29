import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { accountForCompany, accountForPerson, postsFor, xAccounts, xFetchedAt, xSource } from "../data/x-posts.ts";
import {
  accountState,
  appendPostsView,
  filterPosts,
  formatXTimestamp,
  isNearComplete,
  linkifyPost,
  parsePostFilter,
  snapshotDay,
} from "./x-posts.ts";

describe("official X snapshot wiring", () => {
  it("keeps only the confirmed accounts and drops pagination cursors", () => {
    assert.deepEqual(
      xAccounts.map((account) => `${account.kind}:${account.slug}`),
      [
        "person:elon-musk",
        "person:joe-rogan",
        "person:lisa-su",
        "person:jensen-huang",
        "person:steve-jobs",
        "company:spacex",
        "company:tesla",
        "company:nvidia",
        "company:amd",
        "company:apple",
      ],
    );
    const text = readFileSync(new URL("../data/x-posts.json", import.meta.url), "utf8");
    assert.equal(text.includes("nextToken"), false);
    assert.equal(text.includes("t.co/"), true);
    assert.match(xSource, /snapshot/i);
    assert.equal(snapshotDay(xFetchedAt), "2026-11-30");
  });

  it("wires people to the confirmed handles and counts", () => {
    const musk = accountForPerson("elon-musk");
    assert.equal(musk?.handle, "elonmusk");
    assert.equal(musk?.userId, "44196397");
    assert.equal(musk?.tweetCount, 113103);
    assert.equal(postsFor(musk).length, 25);
    assert.equal(accountState(musk), "snapshot");
    assert.equal(isNearComplete(musk!), false);

    const huang = accountForPerson("jensen-huang");
    assert.equal(huang?.handle, "JensenHuang");
    assert.equal(huang?.userId, "2070631956824698880");
    assert.equal(huang?.tweetCount, 22);
    assert.equal(huang?.accountCreated, "2026-06-26");
    assert.equal(huang?.affiliation, "NVIDIA");
    assert.equal(postsFor(huang).length, 21);
    assert.equal(huang?.hasNextPage, false);
    assert.equal(isNearComplete(huang!), true);

    const rogan = accountForPerson("joe-rogan");
    assert.equal(rogan?.handle, "joerogan");
    assert.equal(rogan?.userId, "18208354");
    assert.equal(rogan?.tweetCount, 45737);
    assert.equal(postsFor(rogan).length, 24);

    const su = accountForPerson("lisa-su");
    assert.equal(su?.handle, "LisaSu");
    assert.equal(su?.userId, "836224570013138944");
    assert.equal(su?.tweetCount, 560);
    assert.equal(su?.affiliation, "AMD");
    assert.equal(postsFor(su).length, 25);

    const jobs = accountForPerson("steve-jobs");
    assert.equal(jobs?.handle, null);
    assert.equal(jobs?.url, null);
    assert.equal(postsFor(jobs).length, 0);
    assert.equal(accountState(jobs), "no-account");
    assert.equal(accountState(accountForPerson("nobody")), "unlisted");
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
      assert.equal(postsFor(account).length, fetched);
      assert.equal(accountState(account), "snapshot");
    }

    const apple = accountForCompany("apple");
    assert.equal(apple?.handle, "Apple");
    assert.equal(apple?.userId, "380749300");
    assert.equal(apple?.verifiedType, "business");
    assert.equal(apple?.tweetCount, 0);
    assert.equal(apple?.url, "https://x.com/Apple");
    assert.equal(postsFor(apple).length, 0);
    assert.equal(accountState(apple), "no-posts");
    assert.equal(isNearComplete(apple!), false);
  });

  it("keeps full post text, original links, and remote previews", () => {
    const posts = xAccounts.flatMap((account) => postsFor(account));
    assert.ok(posts.length > 0);
    assert.ok(posts.some((post) => post.text.length > 280));
    for (const post of posts) {
      assert.match(post.url, /^https:\/\/x\.com\/[^/]+\/status\/\d+$/);
      assert.equal(post.url.endsWith(`/${post.id}`), true);
      assert.equal(typeof post.isReply, "boolean");
      assert.equal(typeof post.isQuote, "boolean");
      assert.equal(typeof post.publicMetrics.like_count, "number");
      for (const media of post.media) {
        assert.match(media.previewUrl, /^https:\/\/pbs\.twimg\.com\//);
        assert.equal(media.previewUrl.startsWith("/"), false);
      }
    }
    const huang = postsFor(accountForPerson("jensen-huang"));
    for (let i = 1; i < huang.length; i += 1) {
      assert.ok(huang[i - 1].createdAt >= huang[i].createdAt);
    }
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
    assert.equal(filterPosts(postsFor(accountForPerson("elon-musk")), "replies").length, 12);
    assert.equal(filterPosts(postsFor(accountForPerson("elon-musk")), "original").length, 13);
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
