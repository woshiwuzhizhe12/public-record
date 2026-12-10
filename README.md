# 不破不立

An unofficial index of public appearances. The first file follows Elon Musk: interviews, keynotes, shareholder meetings, podcasts and press conferences. Videos play from the YouTube channels that published them. This site does not re-host video files. The same files can also show a public snapshot of official X posts. That list is not a complete archive and not a live feed.

The layout sits in the same family as other clean appearance archives — a centered column, heavy headlines, tag filters, a detail page with a player — while the name, copy, code and catalogue are original.

## Requirements

Node.js 20 or newer. Next.js also accepts 18.18 and 19.8. This copy was checked with Node 22. `npm test` uses Node’s type-stripping flag and needs Node 22 or newer.

## Run it

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123). The dev server listens on port 43123.

```bash
npm test        # filter logic
npm run lint
npm run build
node scripts/verify-catalogue.mjs   # re-check titles and channels against YouTube
```

## What’s in the starter file

The left rail switches files. It shows only letters that have someone in the catalogue. Click a letter to see those people’s initials and names, then click a person to open their file. In English the letter is the first letter of the display name (Elon Musk is E, Jensen Huang, Joe Rogan, and Justin Sun are J, Steve Jobs is S, Lisa Su is L, Zhang Yiming is Z, Naval Ravikant is N, Charlie Munger is C, Warren Buffett is W, Lex Fridman is L, Peter Thiel is P, Dan Koe is D). In 简体中文 it is the pinyin initial used here when the Chinese label is a Chinese name, and the Latin given-name initial when that label is a transliteration, as with Naval, Lex, Peter, and Dan: 马斯克 is M, 黄仁勋 is H, 乔·罗根 and 乔布斯 are Q, 苏姿丰 and 孙宇晨 are S, 张一鸣 is Z, 纳瓦尔 is N, 查理·芒格 is C, 巴菲特 is B, 莱克斯·弗里德曼 is L, 彼得·蒂尔 is P, and 丹·科 is D. Each person in that list has a small portrait stored in `public/portraits/`, with the source and license in `public/portraits/ATTRIBUTION.md`, except Dan Koe. No clearly licensed Commons still of this Dan Koe was found, and Commons results for “Dan Koe” are the unrelated zookeeper Dan Koehl, so his letter-rail mark stays a typographic initial. A person without a licensed portrait keeps a typographic initial.

Elon Musk stays at `/` (or `/?person=elon-musk`). Jensen Huang is `/?person=jensen-huang`. Joe Rogan is `/?person=joe-rogan`. Steve Jobs is `/?person=steve-jobs`. Lisa Su is `/?person=lisa-su`. Zhang Yiming is `/?person=zhang-yiming`. Naval Ravikant is `/?person=naval-ravikant`. Charlie Munger is `/?person=charlie-munger`. Warren Buffett is `/?person=warren-buffett`. Lex Fridman is `/?person=lex-fridman`. Justin Sun is `/?person=justin-sun`. Peter Thiel is `/?person=peter-thiel`. Dan Koe is `/?person=dan-koe`. Filters, search, and the timeline stay inside the person you picked. A video can list extra slugs in `people`, so the eight verified Joe Rogan Experience episodes appear on Rogan's file and still remain on Musk's or Huang's file. Joe Rogan Experience #1309 also stays on Naval Ravikant’s file. Zhang Yiming’s video file is empty: no public appearance was verified for this pass.

A People / Companies control sits under the top rule. People is the file above. Companies opens a second rail: SpaceX is `/?company=spacex`, Tesla is `/?company=tesla`, NVIDIA is `/?company=nvidia`, AMD is `/?company=amd`, and Apple is `/?company=apple`. In English the letters are S, T, N, and A. In 简体中文 they follow the pinyin initial used here: 太空探索技术公司 and 特斯拉 are T, 英伟达 is Y, 超威 is C, 苹果 is P. Company marks are typographic. No logo file is stored, because a freely licensed official logo was not used. A recording on an official company channel can also stay on the person’s file. Company-only videos are not added to a person.

Each person page, and each company page, has a Videos / X posts switch. X posts are a public snapshot loaded from static files in this site, not a live feed and not a request to X. The browser fetches `public/x-posts/<handle>/<year>.json` after the page opens. `src/data/x-posts.json` stores only the account list and how many posts each year file holds, so the client bundle does not grow with the archive.

Elon Musk is `@elonmusk`. This pass saved 21,857 posts from 2010-06-04 through 2026-11-30. The account’s official public count was about 113,173, so the list is a growing snapshot and not a complete archive. Coverage is still a slice across those years, not every post. The page says how many are saved next to that official count. Jensen Huang is `@JensenHuang` (21 posts; the account lists 22 and was created on 26 June 2026, so the export has no further page, and it is still not a live feed). Joe Rogan is `@joerogan` (24). Lisa Su is `@LisaSu` (25). Steve Jobs has no official X account, and the page says so. Zhang Yiming has no verified official X account either. `@zhangyiming` and `@Amb_Yiming` are different people and are not listed. His public page is https://weibo.com/zhangyiming. Charlie Munger has no official X account. He died on 28 November 2023, and fan or tribute handles are not listed. Naval Ravikant and Warren Buffett do not have a confirmed handle in this snapshot: a link from nav.al and a 2013 news report are only hypotheses, so their files store no user id, follower count, or posts. Lex Fridman is `@lexfridman` (https://x.com/lexfridman). Posts were not collected in this pass, so the snapshot does not list that account, a user id, a follower count, or any posts. Justin Sun is `@justinsuntron` (https://x.com/justinsuntron). Posts were not collected in this pass, so the snapshot does not list that account, a user id, a follower count, or any posts. Peter Thiel is `@peterthiel` (https://x.com/peterthiel). Posts were not collected in this pass, so the snapshot does not list that account, a user id, a follower count, or any posts. Dan Koe is `@thedankoe` (https://x.com/thedankoe). This unofficial public snapshot saved 30,294 official non-retweet posts, complete from account creation on 2011-02-23 through 2026-12-02. 2011, 2012, and 2013 have no official non-retweets, so those years have no files. Posts after 2026-12-02 are not included. The account lists 30,391 posts, which includes retweets, so the export has no further page and is still not a live feed. Impression counts are frozen at fetch time, and many older posts have a copied impression_count of 0. SpaceX, Tesla, NVIDIA, and AMD each have a short recent slice. Apple’s official account is `@Apple`, and the public post count was 0 on 30 November 2026, so the page does not invent posts. Retweets are excluded. Replies and quote posts are included. Posts longer than 280 characters keep the full text. Each post links to the original on X. Preview images, when shown, stay hotlinked from X. The site does not re-host them and does not call X at runtime. A long year is paged in the list, so the page stays usable as the Musk files grow. Each saved post also shows its X view count. That number is `publicMetrics.impression_count`, not likes.

High-view posts are a separate collection at `/high-views`, not a filter on each person’s X tab. This page replaces the earlier 109-post list, which had no length filter. A saved official post is included only when it is long and widely viewed. After HTML entities are decoded, http(s) links are removed, a reply’s opening @mentions are removed, and whitespace is collapsed, the post’s own text must be at least 500 Unicode characters. Text that exists only in an image or a video does not count. The saved view count must then be at least 10,000,000, or at least 3,000,000 when the author is not @elonmusk. Likes are not used. Retweets are left out. Replies stay when they clear both bars. This snapshot has 38 posts: 18 from @elonmusk, 13 from @thedankoe, 5 from @JensenHuang, 1 from @Tesla, and 1 from @SpaceX. 3 of the Musk posts are in this collection only and are not yet in the year files on Musk’s X tab. Rebuilding from the year files alone will not keep those 3 unless the same extra snapshot is passed in again. The page is an unofficial public snapshot. Counts do not update until `public/x-posts/high-views.json` is rebuilt.

Long essays by authors found on X are a separate collection at `/longform`. These authors are not already in the people or company files, and they are not added to the letter rail. The page groups saved long posts by author. A post is included when its saved text is at least 500 Unicode characters after the same link-stripping used for long posts. There is no view floor. Inside each author, posts are ordered by the saved view count (`publicMetrics.impression_count`). Counts stay as saved on 2026-12-10. The essay text is the saved official post, in its original language. This snapshot has 222 posts from 7 authors: Sahil Bloom (@SahilBloom, 21), Tim Denning (@Tim_Denning, 52), Nicolas Cole (@Nicolascole77, 50), Dickie Bush (@dickiebush, 25), Kieran Drew (@ItsKieranDrew, 25), Chris Williamson (@ChrisWillx, 25), and Stijn Noorman (@stijnnoorman, 24). Three pairs were the same essay posted twice, so the copy with the lower saved view count was left out. The file is `public/x-posts/longform-by-author.json`. It does not change `high-views.json`.

Elon Musk: 47 appearances. Jensen Huang: 36 appearances. Joe Rogan: 1,804 appearances. 1,802 are official full-length episodes from the PowerfulJRE YouTube channel (numbered Joe Rogan Experience episodes and JRE MMA shows), including #1188 with Lex Fridman. Eight of those also stay on Musk’s or Huang’s file. Lex Fridman Podcast #127 and #300 also stay on Rogan’s file. Clips, compilations, fight companions, and one official re-upload were left out. Hundreds of episode numbers are absent from that YouTube channel; this pass did not add anything that is only on Spotify. Steve Jobs: 11 appearances (the Stanford address, full keynotes and long interviews that are still public). Lisa Su: 15 appearances (AMD keynotes and long interviews). Naval Ravikant: 65 appearances, including Joe Rogan Experience #1309, which stays on Rogan’s file as well. Charlie Munger: 16 appearances. He died on 28 November 2023, so his file is a historical archive like Steve Jobs; three Berkshire meetings also stay on Warren Buffett’s file. Warren Buffett: 20 appearances. Official CNBC Television full meetings on YouTube here start in 2023. Earlier authorized Berkshire meetings stay on the CNBC Warren Buffett Archive and are not replaced with fan re-uploads. Lex Fridman: 518 appearances. That is the official Lex Fridman Podcast (#1–#83, #85–#99, #101–#505), the January 2021 AMA, Solo #1, Solo #3, Huberman Lab #100, and the official Joe Rogan Experience episodes with Lex, including #1188. Sixteen of those recordings were already on Musk’s, Huang’s, or Rogan’s file and stay there. Private #84 and #100, Solo #2 (audio only), clips, and fan or Bilibili mirrors are left out. These three files were checked against YouTube on 30 November 2026. Justin Sun: 57 appearances. Official long interviews, conference talks, keynotes, and press events from his official YouTube channels, the official TRON DAO channel, or the conference or interviewer that published them. The 157-episode official solo podcast is on Vimeo only and is not in this catalogue. Shorts, mixed all-day news streams, fan and Bilibili re-uploads, and the Buffett lunch are left out. Peter Thiel: 71 appearances. PayPal co-founder, Palantir chairman, Founders Fund partner, and author of Zero to One. Official long interviews, conference talks, keynotes, and press events from the conference, university, interviewer, or firm that published them. His Founders Fund biography is https://foundersfund.com/team/peter-thiel/. He has no official personal YouTube or Bilibili channel. Joe Rogan Experience #2190 stays on Rogan’s file as well. Clips, shorts, fan re-uploads, and official long-form talks that still lack a confirmable official day were left out. Dan Koe: 191 appearances, from 2021-03-26 through 2026-11-10. 170 are official long-form videos on his YouTube channel @DanKoeTalks. 21 are official long interviews of him as a guest on official host channels. Official Shorts, fan re-uploads, recaps, unofficial audiobooks, and official Koe Cast or guest audio that has no official YouTube file are left out. Apple does not host most of the full historical keynotes, so those Jobs recordings are the public archive uploads, labeled with the channel that posted them. Duplicate cuts of the same event, including the CES channel copies of AMD’s own keynotes, were left out. No verified Joe Rogan episode with Jobs or Su was added. Titles, channels, dates, and durations were checked against the live YouTube page on 25 November 2026. Huang’s file is mostly official NVIDIA uploads plus long-form interviews. Musk’s file mixes company keynotes with the same kind of interviews. For each one the catalogue stores the title, channel, channel URL, upload or stream date, and duration returned by YouTube that day. Topics and formats are editorial labels, limited to subjects named in the title, the publisher’s description, or that description’s chapter headings.

Dates:

- A plain date is a livestream, a premiere, or an event day stated in the publisher’s description.
- A date with “≈” is the upload date.
- Two 60 Minutes segments keep the year printed in the title for the timeline. The video page says so.

Where a publisher put timestamps in the description, or a Bilibili uploader saved chapter markers, those headings are included.

Seven Joe Rogan episodes also have a verified Bilibili upload. In 简体中文 the player starts on Bilibili when that upload exists, and the YouTube VPN notice stays hidden until the viewer switches back to YouTube. Chapter clicks restart the Bilibili embed at that timestamp; the page cannot scrub inside the iframe. Episode #2223 has no full-length Bilibili upload close enough to the YouTube cut, so it stays on YouTube only. Those rows are copied from the publisher’s own description and can seek the player. They are section titles, not a transcript. This file does not invent quotations and does not store full captions.

Musk, Huang, Rogan, and Lisa Su entries prefer the channel that produced the recording, including Tesla, SpaceX, NVIDIA, AMD, TED, Saturday Night Live, 60 Minutes, Lex Fridman, and Acquired. Most full Steve Jobs keynotes are not on Apple’s channel, so those rows name the public archive channel that still hosts the complete recording.

## Embeds and rights

The player is a YouTube embed (`youtube-nocookie.com`) with a local control bar. Thumbnails are loaded from `i.ytimg.com` (a missing high-resolution frame falls back to the standard one). The footer states that videos belong to their respective owners. In 简体中文, a YouTube embed shows a notice that playback in mainland China may require a VPN. If YouTube refuses the embed, the poster stays up with one link back to the original upload. Chapter rows still move the time display.

## Replace the X snapshot

X posts are a public snapshot, not a live feed. There is no client-side API key and no GitHub Action that talks to X.

`src/data/x-posts.json` is the index: `fetchedAt`, `source`, and `accounts`. Each account records `fetched`, `tweetCount`, `hasNextPage`, and `years` (a count of saved posts, originals, and replies). It does not contain post text. Post bodies live in `public/x-posts/<handle>/<year>.json`. The static export copies that folder, and the browser loads one year at a time. An account with no official handle uses `"handle": null` and has no year files. An official account with zero posts keeps `tweetCount: 0` and also has no year files. Do not add a handle or posts that were not on the official account.

Musk’s archive is still being filled. A later snapshot can replace `elonmusk` year by year without bundling the whole account into the client JavaScript. Keep `hasNextPage: true` until collection actually finishes, and keep the official public count when you have it.

If you have a raw export (`accounts`, `posts`, and `meta` with a pagination cursor), clean it locally and merge it into the static files:

```bash
node scripts/normalize-x-posts.mjs raw.json /tmp/normalized.json
node scripts/publish-x-posts.mjs /tmp/normalized.json
```

A one-account file with a `posts` array is accepted too. Accounts that are not in the file you pass are left as they are. Both scripts only rewrite JSON on disk. They drop pagination cursors. They do not contact X.

High-view posts are rebuilt from those year files, plus any extra local snapshot you pass, by `node scripts/build-high-views.mjs [extra.json ...]`. The script does not contact X and does not write the year files. It keeps a non-retweet post when the saved text is at least 500 characters under the normalization in `src/lib/high-view-rules.mjs`, and the saved view count is at least 10 million, or at least 3 million for an account other than @elonmusk. Likes are not used. A missing view count, or a count of 0, is left out. Text that exists only in an image or a video is not counted.

## Add a person or a video

`src/data/catalogue.json` is the whole catalogue.

- Add a person under `people` with `slug`, `name`, `nameZh`, `active`, `letter` (`en` and `zh`), `headline` and `lede` in English and 简体中文. Everyone with `active: true` appears in the left rail. The first active person is the default at `/`. Set a video's `person` to its main guest, and add other slugs in `people` when the same recording belongs on more than one file.
- Add a video under `videos` with a real YouTube id. Set `person` to that slug. Fill `title`, `channel`, `channelUrl`, `date`, `uploadDate`, `dateKind` (`stream`, `upload` or `event`), `year`, `durationSec`, `topics`, `format`, `sourceKind`, optional `dateNote`, and `chapters` (or an empty array).
- Check the id against YouTube before committing it. `node scripts/verify-catalogue.mjs` confirms the title and channel still match oEmbed.
- Do not paste fabricated quotes into `chapters`. Use headings the publisher actually published, or leave the list empty.

Filters, search, sort, the timeline and the detail page all read this file. Tags are derived in `src/data/catalogue.ts` (topic, format, period, platform, original channel, chapters). Several selected tags must all match.

## Stack

Next.js, React, TypeScript, Tailwind CSS, and shadcn/ui primitives (button, input, dropdown). Interface copy is English and 简体中文. The theme control stores `light` or `dark` in `localStorage` (`pr-theme`); light is the default. Language is `pr-lang`.

## Visual check

Compared with the reference archive, this build keeps the same reading order: wordmark and nav that scroll away, a two-line hero, a stat row, a coral-edged note, a sticky search row, filters that open underneath, a large latest card, then a three-column list that becomes one column on a narrow screen. Detail pages have a back link, a wide player, timestamped rows and a side column. Branding is different on purpose: the name is 不破不立, the headline is “Elon Musk, the open file.”, and there is no donation button.
