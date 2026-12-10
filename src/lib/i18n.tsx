"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { periodLabel } from "@/lib/format";

export type Lang = "en" | "zh";

const copy = {
  en: {
    wordmark: "不破不立",
    unofficial: "Unofficial",
    people: "People",
    companies: "Companies",
    videos: "Videos",
    xPosts: "X posts",
    fileSection: "Videos or X posts",
    personSwitch: "Person",
    timeline: "Timeline",
    about: "About",
    dark: "Dark",
    light: "Light",
    language: "EN",
    languageName: "English",
    searchPlaceholder: "Search titles, channels and chapters",
    filters: "Filters",
    surprise: "Surprise me",
    newest: "Newest",
    oldest: "Oldest",
    longest: "Longest",
    sort: "Sort",
    topic: "Topic",
    format: "Format",
    period: "Period",
    platform: "Platform",
    filterHelp: "Pick several tags to find videos matching all of them. Counts follow your search.",
    clearAll: "clear all",
    videosCount: (n: number) => `${n} ${n === 1 ? "video" : "videos"}`,
    hoursCount: (n: number) => `${n} ${n === 1 ? "hour" : "hours"}`,
    chaptersCount: (n: number) => `${n} ${n === 1 ? "chaptered" : "chaptered"}`,
    chaptersStat: "with chapters",
    noResults: "No videos match these filters.",
    emptyFile: "No verified public appearances are in this file yet.",
    reset: "Clear filters",
    allVideos: "All videos",
    watchOn: "Watch on YouTube",
    watchOnBilibili: "Watch on Bilibili",
    sourceSwitch: "Source",
    bilibili: "Bilibili",
    bilibiliSeekNote: "Choosing a chapter restarts the Bilibili player at that time. This page cannot scrub inside the embed.",
    bilibiliChaptersPlayer: "These chapters are the uploader’s markers on this Bilibili video.",
    bilibiliChaptersDesc: "These chapters are timestamps written in this Bilibili upload’s description.",
    chapters: "Chapters",
    chapterNote: "Headings taken from the publisher’s description. Not a word-for-word transcript.",
    chapterSearch: "Search these chapters",
    noChapterMatch: "No chapter headings match.",
    noChapters:
      "This starter file does not include a transcript for this video. Captions, when the uploader provides them, stay on YouTube.",
    moreLike: "More like this",
    tags: "Tags",
    details: "Details",
    date: "Date",
    source: "Source",
    status: "Status",
    runtime: "Runtime",
    streamed: "Streamed",
    uploaded: "Uploaded",
    event: "Event",
    originalChannel: "Original channel",
    reupload: "Re-upload",
    withChapters: "With chapters",
    vpn: "This YouTube embed may need a VPN to play in mainland China.",
    playerError: "This upload could not be embedded.",
    latest: "Latest",
    calloutTitle: "An unofficial file",
    calloutBody:
      "不破不立 is not affiliated with {name} or with the channels in this list. It is a viewing index: searchable, dated, and attributed. The files themselves stay with their owners.",
    calloutAction: "How this file is built",
    footer: "Unofficial file. Videos belong to their respective owners.",
    footerExtra: "Not affiliated with the people in these files, or with the channels listed.",
    footerPosts: "X posts, when this file includes them, are a public snapshot. The posts stay on X.",
    xOfficial: "Official account",
    xInSnapshot: "in this snapshot",
    xOnAccount: "on the account",
    xNoAccountShort: "No official X account",
    xUnlistedShort: "No official account in this snapshot",
    xUnconfirmedShort: "Official X account not confirmed",
    xNoPostsShort: "Official account, no posts",
    xSnapshotLead:
      "A public snapshot of {fetched} posts. The account has about {total} posts, so this is not a complete archive and not a live feed.",
    xSnapshotGrowing:
      "A growing public snapshot: {fetched} posts saved, of about {total} on the account. This is not a complete archive and not a live feed.",
    xSnapshotSlice: "Some years in this list are only a slice, not every post from that year.",
    xSnapshotNear:
      "A public snapshot of {fetched} of the {total} posts listed on the account. The account was created on {created}. Retweets were left out, and the export has no further page. This is still not a live feed.",
    xFetchedNote:
      "Snapshot taken {date}. Retweets are excluded. Replies and quote posts are included. A preview, when it loads, is the image X hosts. Opening a post leaves this site.",
    xNoAccountTitle: "No official X account",
    xNoAccountBody: "{name} has no official X account. This page does not add a handle or posts.",
    xUnconfirmedTitle: "Official X account not confirmed",
    xUnconfirmedBody:
      "This file has not confirmed an official X account for {name}. It does not list a handle, a follower count, or any posts.",
    xNoPostsTitle: "This account has not posted",
    xNoPostsBody: "@{handle} is an official account. As of {date} its public post count is 0. This page does not add posts.",
    xUnlistedTitle: "No official account in this snapshot",
    xUnlistedBody: "This file does not list an official X account for {name}.",
    xOpenAccount: "Open @{handle} on X",
    xOpenPost: "Open on X",
    xShowFullText: "Show full text",
    xHideFullText: "Hide full text",
    xAll: "All",
    xOriginal: "Original",
    xReplies: "Replies",
    xReply: "Reply",
    xQuote: "Quote",
    xVideo: "Video",
    xGif: "GIF",
    xFilterLabel: "Post type",
    xEmptyFilter: "No posts of this type are in the snapshot.",
    xEmptyYear: "No posts of this type are in {year}.",
    xYearLabel: "Years in this snapshot",
    xLoading: "Loading saved posts…",
    xLoadError: "These posts could not be loaded from this site.",
    xRetry: "Try again",
    xShowAll: "Show all",
    xLikes: "likes",
    xReplyNoun: "replies",
    xReposts: "reposts",
    xViews: "views",
    highViews: "High views",
    highViewsTitle: "High-view posts",
    highViewsLede:
      "An unofficial public snapshot of long official posts already saved for people and companies in this file. The post’s own text must be at least 500 characters after links are removed and, on a reply, the opening @mentions are removed. It must also have at least 10,000,000 saved views, or at least 3,000,000 when the author is not @elonmusk. Ranking uses that saved view count, not likes. Short posts are left out even at a higher view count. This is not a complete archive and not a live feed. Counts stay as saved until this file is rebuilt.",
    highViewsNote:
      "Unofficial snapshot. Musk’s archive is still being filled, so this list can change as more official posts are saved. Some of these posts are not yet on that person’s X tab. Other accounts here only have a short recent slice, so older long posts may be missing. Writing that exists only in an image or a video does not count. Opening a post leaves this site. A preview, when it loads, stays on X.",
    highViewsByViews: "Most views",
    highViewsAccounts: "Accounts",
    highViewsEmpty: "No saved posts in this collection match.",
    highViewsLoading: "Loading saved posts…",
    highViewsLoadError: "This collection could not be loaded from this site.",
    longform: "Long essays",
    longformTitle: "Long essays",
    longformLede:
      "An unofficial public snapshot of long essays by authors found on X, grouped by author. These authors are not already in the people or company files. Each post is that author’s own. After links are removed, the saved text is at least 500 characters. This collection has no view floor. Inside each author, essays are ordered by the saved view count, not by likes. Counts stay as saved on 2026-12-10 until this file is rebuilt. This is not a complete archive and not a live feed.",
    longformNote:
      "The essay text is the saved official post, in its original language. It is not rewritten here. When the same essay was saved twice, this page keeps the copy with the higher saved view count. Opening a post leaves this site.",
    longformAuthors: "Authors",
    longformCount: (n: number) => `${new Intl.NumberFormat("en-US").format(n)} ${n === 1 ? "essay" : "essays"}`,
    longformSummary: (authors: number, posts: number) =>
      `${new Intl.NumberFormat("en-US").format(authors)} ${authors === 1 ? "author" : "authors"} · ${new Intl.NumberFormat("en-US").format(posts)} ${posts === 1 ? "essay" : "essays"}`,
    longformEmpty: "No saved essays in this collection.",
    longformLoading: "Loading saved essays…",
    longformLoadError: "This collection could not be loaded from this site.",
    timelineTitle: "Timeline",
    timelineLede: "The same file, ordered by the year used on each card.",
    notFound: "That video is not in this file.",
    backHome: "Back to the file",
    play: "Play",
    pause: "Pause",
    mute: "Mute",
    unmute: "Unmute",
    captions: "Captions",
    speed: "Playback speed",
    fullscreen: "Fullscreen",
    seek: "Seek",
    close: "Close",
    showMore: "Show more",
    topics: {
      tesla: "Tesla",
      spacex: "SpaceX & Starlink",
      ai: "AI",
      nvidia: "NVIDIA",
      cuda: "CUDA",
      gtc: "GTC",
      x: "X / Twitter",
      neuralink: "Neuralink",
      boring: "Boring Company",
      politics: "Politics",
      energy: "Energy & climate",
      society: "Society & civilization",
      apple: "Apple",
      amd: "AMD",
    } as Record<string, string>,
    formats: {
      interview: "Interview",
      podcast: "Podcast",
      conference: "Conference & forum",
      keynote: "Keynote & presentation",
      launch: "Launch",
      earnings: "Earnings & meetings",
      "white-house": "White House",
      tv: "TV appearance",
    } as Record<string, string>,
    aboutTitle: "About",
    aboutIntro:
      "不破不立 is an unofficial index of public appearances. The open files follow Elon Musk, Jensen Huang, Joe Rogan, Steve Jobs, Lisa Su, Zhang Yiming, Naval Ravikant, Charlie Munger, Warren Buffett, Lex Fridman, Justin Sun, Peter Thiel, and Dan Koe. Rogan's file is the full-length Joe Rogan Experience and JRE MMA shows posted on his official YouTube channel. Episodes with Musk, Huang, or Naval also stay on the guest's file. Lex Fridman’s file is the official Lex Fridman Podcast and official long interviews of Lex as a guest. Conversations with Musk, Huang, or Rogan also stay on their files. Justin Sun’s file is official long interviews, conference talks, keynotes, and press events. His official solo podcast is on Vimeo and is not in this catalogue. Peter Thiel’s file is official long interviews, conference talks, keynotes, and press events. He has no official personal YouTube or Bilibili channel. Joe Rogan Experience #2190 also stays on Rogan’s file. Dan Koe’s file is the official long-form videos on his YouTube channel @DanKoeTalks, plus official long interviews of Dan as a guest. Official Shorts, fan re-uploads, and official audio that has no YouTube file are left out. Zhang Yiming’s file has no verified appearance yet. Charlie Munger died on 28 November 2023; his file is a historical archive, like Steve Jobs. Company files are separate and list official uploads from that company's own channel. The first companies are SpaceX, Tesla, NVIDIA, AMD, and Apple.",
    aboutSections: [
      {
        title: "How it is built",
        paragraphs: [
          "Each entry was checked against the live YouTube page on {date}. The title, channel, date and duration come from that check. This site does not copy another archive’s code, logo or database, and it does not re-host video files. The player embeds the original upload, and the channel is named beside every title.",
          "From mainland China, a YouTube embed may need a VPN before it will play.",
        ],
      },
      {
        title: "Dates",
        paragraphs: [
          "A plain date is the day YouTube marks as a livestream or premiere, or an event day the publisher states in the description. A date with “≈” is an upload date. Two news segments keep the year printed in their titles for the timeline; the note on those pages explains the gap.",
        ],
      },
      {
        title: "Chapters",
        paragraphs: [
          "Where a publisher put timestamps in the description, those headings show up here and can move the player. They are section titles, not a transcript. This starter file does not invent quotations and does not store full captions. Word-for-word text stays on YouTube.",
        ],
      },
      {
        title: "Another person",
        paragraphs: [
          "The catalogue is a list of people plus a list of videos. A video can name more than one person, which is how a Joe Rogan episode stays on both his file and the guest's. The left rail lists the initials of people already in the file. In English the letter is the first letter of the display name. In 简体中文 it is the pinyin initial used on this site when the Chinese label is a Chinese name, and the Latin given-name initial when that label is a transliteration: 马斯克 is M, 黄仁勋 is H, 乔·罗根 and 乔布斯 are Q, 苏姿丰 and 孙宇晨 are S, 张一鸣 is Z, 纳瓦尔 is N, 查理·芒格 is C, 巴菲特 is B, 莱克斯·弗里德曼 is L, 彼得·蒂尔 is P, and 丹·科 is D. Another person is a new entry in that list.",
        ],
      },
      {
        title: "Official X posts",
        paragraphs: [
          "Person and company files can also list official public posts from X. The list is a public snapshot stored with this site and loaded from static files, not a complete history and not a live feed. The browser does not call X. Elon Musk’s account has more than a hundred thousand posts; the snapshot is still being filled, and the page shows how many are saved next to that official count. Jensen Huang’s export has no further page, and it is still a snapshot. Steve Jobs, Zhang Yiming, and Charlie Munger have no official X account, so their files say so and do not invent one. Naval Ravikant and Warren Buffett are not confirmed in this snapshot, so their files do not list a handle or posts. Lex Fridman’s official account is https://x.com/lexfridman. Posts have not been collected, so this snapshot does not list that account or any posts. Justin Sun’s official account is https://x.com/justinsuntron. Posts have not been collected, so this snapshot does not list that account or any posts. Peter Thiel’s official account is https://x.com/peterthiel. Posts have not been collected, so this snapshot does not list that account or any posts. Dan Koe’s official account is https://x.com/thedankoe. This unofficial public snapshot has 30,294 official non-retweet posts, complete from account creation on 2011-02-23 through 2026-12-02. 2011, 2012, and 2013 have no official non-retweets. Posts after 2026-12-02 are not included. The export has no further page, and it is still a snapshot. Impression counts stay as saved at fetch time. Apple’s official account is listed, and as of the snapshot it had not posted.",
          "Each post links to the original on X. This site does not re-host the videos or images. A preview, when one is shown, is loaded from X. Retweets are left out. Replies and quote posts are included. Posts are split by account and year so the Musk file can keep growing. Replacing the snapshot means replacing those static files. The site does not scrape X from the browser.",
          "Long official posts from this snapshot are also listed on the High-view posts page (/high-views). A post is included when its own text is at least 500 characters after links are removed and a reply’s opening @mentions are removed, and the saved view count is at least 10,000,000, or at least 3,000,000 when the author is not @elonmusk. Likes are not used. This does not add the full Musk archive to his X tab.",
          "Long essays by authors found on X, who are not already in these files, are listed on the Long essays page (/longform). That collection is separate from High-view posts and has no view floor. A post is included when its saved text is at least 500 characters after links are removed. The text stays the saved official post, in its original language. These authors are not added to the people list.",
        ],
      },
      {
        title: "Limits",
        paragraphs: [
          "The file is a sample, not a complete record. Tags are editorial and can miss a subject. A video can vanish from the player if its owner removes it or turns embedding off.",
        ],
      },
    ],
  },
  zh: {
    wordmark: "不破不立",
    unofficial: "非官方",
    people: "人物",
    companies: "公司",
    videos: "视频",
    xPosts: "X 帖子",
    fileSection: "视频或 X 帖子",
    personSwitch: "人物",
    timeline: "时间线",
    about: "关于",
    dark: "深色",
    light: "浅色",
    language: "中文",
    languageName: "简体中文",
    searchPlaceholder: "搜索标题、频道与章节",
    filters: "筛选",
    surprise: "随机一条",
    newest: "最新",
    oldest: "最早",
    longest: "最长",
    sort: "排序",
    topic: "主题",
    format: "形式",
    period: "时期",
    platform: "平台",
    filterHelp: "可多选标签，结果须同时符合全部所选标签。数量会跟着搜索一起变。",
    clearAll: "清除全部",
    videosCount: (n: number) => `${n} 条视频`,
    hoursCount: (n: number) => `${n} 小时`,
    chaptersCount: (n: number) => `${n} 条含章节`,
    chaptersStat: "含章节",
    noResults: "没有符合这些条件的视频。",
    emptyFile: "这份档案里还没有核对过的公开出场。",
    reset: "清除筛选",
    allVideos: "全部视频",
    watchOn: "在 YouTube 上观看",
    watchOnBilibili: "在哔哩哔哩上观看",
    sourceSwitch: "来源",
    bilibili: "哔哩哔哩",
    bilibiliSeekNote: "点一条章节会从那个时间重新打开哔哩哔哩播放器。这个页面不能直接拖动嵌入画面里的进度。",
    bilibiliChaptersPlayer: "这些章节是该哔哩哔哩投稿自带的章节标记。",
    bilibiliChaptersDesc: "这些章节是该哔哩哔哩投稿简介里写下的时间戳。",
    chapters: "章节",
    chapterNote: "章节标题来自发布者自己的简介，不是逐字文字稿。",
    chapterSearch: "搜索这些章节",
    noChapterMatch: "没有匹配的章节。",
    noChapters: "这份起步档案没有收录该视频的文字稿。若上传者提供了字幕，仍在 YouTube 上。",
    moreLike: "更多类似",
    tags: "标签",
    details: "详情",
    date: "日期",
    source: "来源",
    status: "状态",
    runtime: "时长",
    streamed: "直播",
    uploaded: "上传",
    event: "活动当天",
    originalChannel: "原频道",
    reupload: "转载",
    withChapters: "有章节",
    vpn: "本视频来自 YouTube，在中国大陆可能需要 VPN 才能播放。",
    playerError: "这条视频无法嵌入播放。",
    latest: "最新",
    calloutTitle: "一份非官方档案",
    calloutBody:
      "不破不立与{name}以及名单里的频道都没有关联。这是一份可检索、标明日期和出处的观看索引。影像文件仍归各自权利人所有。",
    calloutAction: "这份档案如何做成",
    footer: "非官方档案。视频版权归各自权利人所有。",
    footerExtra: "与档案中的人物及所列频道均无关联。",
    footerPosts: "若本页列出 X 帖子，那只是一份公开快照，原文仍在 X 上。",
    xOfficial: "官方账号",
    xInSnapshot: "在这份快照里",
    xOnAccount: "账号上的总数",
    xNoAccountShort: "没有官方 X 账号",
    xUnlistedShort: "这份快照没有列出官方账号",
    xUnconfirmedShort: "官方 X 账号尚未核实",
    xNoPostsShort: "官方账号，尚无帖子",
    xSnapshotLead: "一份公开快照，共 {fetched} 条。该账号约有 {total} 条帖子，所以这不是完整档案，也不是实时动态。",
    xSnapshotGrowing: "一份仍在增加的公开快照：已保存 {fetched} 条，账号上约有 {total} 条。这不是完整档案，也不是实时动态。",
    xSnapshotSlice: "其中有些年份只是切片，并不包含该年的每一条帖子。",
    xSnapshotNear:
      "账号显示共 {total} 条，这份快照收录了其中 {fetched} 条。账号创建于 {created}。转帖未收录，导出里也没有下一页。这仍然不是实时动态。",
    xFetchedNote: "快照时间：{date}。不含转帖，包含回复和引用。预览图由 X 托管，打不开时仍可前往原帖。打开帖子会离开本站。",
    xNoAccountTitle: "没有官方 X 账号",
    xNoAccountBody: "{name}没有官方 X 账号。本页不会补一个用户名，也不会编造帖子。",
    xUnconfirmedTitle: "官方 X 账号尚未核实",
    xUnconfirmedBody: "这份档案尚未核实{name}的官方 X 账号。这里不列出用户名或粉丝数，也不收录帖子。",
    xNoPostsTitle: "这个账号还没有发过帖",
    xNoPostsBody: "@{handle} 是官方账号。截至 {date}，公开帖子数为 0。本页不会编造帖子。",
    xUnlistedTitle: "这份快照没有列出官方账号",
    xUnlistedBody: "这份档案没有收录{name}的官方 X 账号。",
    xOpenAccount: "在 X 上打开 @{handle}",
    xOpenPost: "在 X 上打开",
    xShowFullText: "展开全文",
    xHideFullText: "收起全文",
    xAll: "全部",
    xOriginal: "原创",
    xReplies: "回复",
    xReply: "回复",
    xQuote: "引用",
    xVideo: "视频",
    xGif: "动图",
    xFilterLabel: "帖子类型",
    xEmptyFilter: "这份快照里没有这一类帖子。",
    xEmptyYear: "{year} 年没有这一类帖子。",
    xYearLabel: "这份快照里的年份",
    xLoading: "正在读取已保存的帖子…",
    xLoadError: "这些帖子无法从本站读取。",
    xRetry: "再试一次",
    xShowAll: "显示全部",
    xLikes: "次喜欢",
    xReplyNoun: "条回复",
    xReposts: "次转发",
    xViews: "次阅读",
    highViews: "高阅读量",
    highViewsTitle: "高阅读量帖子",
    highViewsLede:
      "这是一份非官方的公开快照，只收录本档案里已经保存的人物与公司官方长文。去掉链接之后，回复还要去掉开头的 @提及，帖子自己的正文至少要有 500 个字符。在此之上，保存的阅读量至少要有 1,000 万；作者不是 @elonmusk 时，至少 300 万。名单按这份阅读量（impression_count）排列，不按喜欢数。更短的帖子即使阅读量更高也不收录。它不是完整档案，也不是实时动态。阅读量取自这份快照，在静态文件重新生成之前不会更新。",
    highViewsNote:
      "非官方快照。马斯克的档案仍在补齐，所以随着更多官方帖子被保存，这份名单可能会变化。其中有些帖子还没有出现在该人物的 X 帖子页。本站其他账号目前只有近期的一小段，更早的长文可能还不在这里。只写在图片或视频里的文字不算。打开帖子会离开本站。预览图仍由 X 托管。",
    highViewsByViews: "阅读量最高",
    highViewsAccounts: "账号",
    highViewsEmpty: "这份集合里没有符合条件的帖子。",
    highViewsLoading: "正在读取已保存的帖子…",
    highViewsLoadError: "这份集合无法从本站读取。",
    longform: "长文",
    longformTitle: "长文",
    longformLede:
      "这是一份非官方的公开快照，按作者收录在 X 上找到的长文。这些作者不在本站已有的人物或公司档案里。每条都是作者本人的帖子。去掉链接之后，保存的正文至少 500 个字符。这份集合没有阅读量下限。同一位作者里按保存的阅读量排列，不按喜欢数。阅读量停在 2026-12-10 保存的数字，在静态文件重新生成之前不会更新。它不是完整档案，也不是实时动态。",
    longformNote:
      "正文是保存下来的官方原文，保持原语言，本站不改写。同一篇长文如果保存了两次，本页保留阅读量更高的那一份。打开帖子会离开本站。",
    longformAuthors: "作者",
    longformCount: (n: number) => `${new Intl.NumberFormat("zh-CN").format(n)} 篇`,
    longformSummary: (authors: number, posts: number) =>
      `${new Intl.NumberFormat("zh-CN").format(authors)} 位作者 · ${new Intl.NumberFormat("zh-CN").format(posts)} 篇`,
    longformEmpty: "这份集合里没有已保存的长文。",
    longformLoading: "正在读取已保存的长文…",
    longformLoadError: "这份集合无法从本站读取。",
    timelineTitle: "时间线",
    timelineLede: "同一份档案，按卡片上使用的年份排列。",
    notFound: "这份档案里没有这条视频。",
    backHome: "返回档案",
    play: "播放",
    pause: "暂停",
    mute: "静音",
    unmute: "取消静音",
    captions: "字幕",
    speed: "播放速度",
    fullscreen: "全屏",
    seek: "进度",
    close: "关闭",
    showMore: "继续显示",
    topics: {
      tesla: "特斯拉",
      spacex: "SpaceX 与星链",
      ai: "人工智能",
      nvidia: "英伟达",
      cuda: "CUDA",
      gtc: "GTC",
      x: "X / 推特",
      neuralink: "Neuralink",
      boring: "无聊公司",
      politics: "政治",
      energy: "能源与气候",
      society: "社会与文明",
      apple: "苹果",
      amd: "AMD",
    } as Record<string, string>,
    formats: {
      interview: "访谈",
      podcast: "播客",
      conference: "会议与论坛",
      keynote: "主题演讲",
      launch: "发射",
      earnings: "财报与股东会",
      "white-house": "白宫",
      tv: "电视出演",
    } as Record<string, string>,
    aboutTitle: "关于",
    aboutIntro:
      "不破不立是一份非官方的公开出场索引。目前的档案跟随埃隆·马斯克、黄仁勋、乔·罗根、乔布斯、苏姿丰、张一鸣、纳瓦尔、查理·芒格、巴菲特、莱克斯·弗里德曼、孙宇晨、彼得·蒂尔和丹·科。乔·罗根这份收录他官方 YouTube 频道上的完整 Joe Rogan Experience 和 JRE MMA 节目。与马斯克、黄仁勋或纳瓦尔的那几期，也仍留在嘉宾自己的档案里。莱克斯·弗里德曼这份收录官方《莱克斯·弗里德曼播客》的完整节目，以及他作为嘉宾的官方长访谈。和马斯克、黄仁勋或乔·罗根的那几期，也仍留在他们的档案中。孙宇晨这份收录官方长访谈、会议演讲、主题演讲和新闻活动。他的官方个人播客在 Vimeo 上，本目录没有收录。彼得·蒂尔这份收录官方长访谈、会议演讲、主题演讲和新闻活动。本次研究未发现他的个人官方 YouTube 或哔哩哔哩频道。Joe Rogan Experience #2190 也仍留在乔·罗根的档案里。丹·科这份收录他官方 YouTube 频道 @DanKoeTalks 上的完整长视频，以及他作为嘉宾的官方长访谈。官方短视频、粉丝转载，以及没有官方 YouTube 文件的官方音频不收录。张一鸣这份还没有核对过的公开出场。查理·芒格于 2023 年 11 月 28 日去世；他的档案是一份历史档案，和乔布斯的一样。公司档案是分开的，只收录该公司自己频道上的官方上传。最先列入的是太空探索技术公司、特斯拉、英伟达、超威和苹果。",
    aboutSections: [
      {
        title: "如何做成",
        paragraphs: [
          "每条记录都在 {date} 对照 YouTube 页面核对过。标题、频道、日期和时长来自这次核对。本站不复制其他档案的代码、标志或数据库，也不转存视频文件。播放器嵌入的是原始上传，频道名写在每条标题旁边。",
          "在中国大陆，YouTube 嵌入播放器可能需要 VPN 才能播放。",
        ],
      },
      {
        title: "日期",
        paragraphs: [
          "不加符号的日期，是 YouTube 标明的直播或首播日，或发布者在简介里写明的活动日。带“≈”的是上传日期。有两条新闻片段在时间线上保留标题里印出的年份，页面上的说明写清了两者的差别。",
        ],
      },
      {
        title: "章节",
        paragraphs: [
          "如果发布者在简介里放了时间戳，那些标题会显示在这里，并可以跳转播放进度。它们是章节名，不是文字稿。这份起步档案不编造引语，也不保存完整字幕。逐字内容仍在 YouTube 上。",
        ],
      },
      {
        title: "下一位人物",
        paragraphs: [
          "目录由人物列表和视频列表组成。一条视频可以同时属于多位人物，所以乔·罗根的一期节目会同时出现在他和嘉宾的档案里。左侧列出已收录人物的首字母。英文按显示名的首字母；简体中文在中文姓名上按本站使用的拼音首字母，在音译名上按拉丁文名的首字母：马斯克是 M，黄仁勋是 H，乔·罗根和乔布斯是 Q，苏姿丰和孙宇晨是 S，张一鸣是 Z，纳瓦尔是 N，查理·芒格是 C，巴菲特是 B，莱克斯·弗里德曼是 L，彼得·蒂尔是 P，丹·科是 D。再加一位公众人物，只要在列表里新增一条。",
        ],
      },
      {
        title: "官方 X 帖子",
        paragraphs: [
          "人物和公司档案也可以列出 X 上的官方公开帖子。这份列表存在本站的静态文件里，由页面按需读取，不是全部历史，也不是实时动态。浏览器不会去请求 X。仅埃隆·马斯克的账号就超过十万条；这份快照仍在补齐，页面会把已保存的条数和官方公开总数放在一起。黄仁勋的导出没有下一页，但仍然只是快照。乔布斯、张一鸣和查理·芒格没有官方 X 账号，档案会直接写明，不会编造。纳瓦尔和巴菲特的官方账号在这份快照里尚未核实，所以不列出用户名，也不收录帖子。莱克斯·弗里德曼的官方账号是 https://x.com/lexfridman。帖子尚未采集，所以这份快照不列出该账号，也不收录帖子。孙宇晨的官方账号是 https://x.com/justinsuntron。帖子尚未采集，所以这份快照不列出该账号，也不收录帖子。彼得·蒂尔的官方账号是 https://x.com/peterthiel。帖子尚未采集，所以这份快照不列出该账号，也不收录帖子。丹·科的官方账号是 https://x.com/thedankoe。这份非官方公开快照收录 30,294 条官方非转帖，从账号创建日 2011-02-23 到 2026-12-02 是完整的。2011、2012 和 2013 年没有官方非转帖。2026-12-02 之后的帖子不在这份快照里。导出没有下一页，但仍然只是快照。阅读量停在抓取当时保存的数字。苹果的官方账号有收录，截至这份快照，该账号还没有发过帖。",
          "每条帖子都链到 X 上的原文。本站不转存视频或图片。若显示预览，图片来自 X。转帖不收录。回复和引用帖收录。帖子按账号和年份拆开，马斯克的档案才能继续变大。更新快照是更换这些静态文件，不是在浏览器里抓取 X。",
          "这份快照里符合标准的官方长文，也集中列在高阅读量帖子页（/high-views）。正文在去掉链接、并在回复中去掉开头的 @提及之后，至少要有 500 个字符；保存的阅读量至少 1,000 万，作者不是 @elonmusk 时至少 300 万。不按喜欢数收录。不会把马斯克的全部帖子放进他的 X 帖子页。",
          "在 X 上找到、且尚未列入这些档案的作者，他们的长文集中列在长文页（/longform）。这份集合与高阅读量帖子分开，没有阅读量下限。去掉链接之后，保存的正文至少要有 500 个字符。正文保持为保存下来的官方原文，使用原语言。这些作者不加入人物列表。",
        ],
      },
      {
        title: "限度",
        paragraphs: [
          "这是一份样本，不是完整记录。标签是编辑判断，可能漏掉某个主题。权利人若删除视频或关闭嵌入，播放器里就会看不到。",
        ],
      },
    ],
  },
} as const;

export type Copy = (typeof copy)["en"];

type I18nValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Copy;
};

const I18nContext = createContext<I18nValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("pr-lang");
    if (saved === "en" || saved === "zh") {
      setLangState(saved);
      return;
    }
    if (window.navigator.language.toLowerCase().startsWith("zh")) setLangState("zh");
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  }, [lang]);

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      setLang: (next) => {
        setLangState(next);
        window.localStorage.setItem("pr-lang", next);
      },
      t: copy[lang] as Copy,
    }),
    [lang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used within LanguageProvider");
  return value;
}

export function labelForTag(tag: string, t: Copy): string {
  const [kind, value] = tag.split(":");
  if (kind === "topic") return t.topics[value] ?? value;
  if (kind === "format") return t.formats[value] ?? value;
  if (kind === "period") return periodLabel(value);
  if (tag === "platform:youtube") return "YouTube";
  if (tag === "platform:bilibili") return t.bilibili;
  if (tag === "flag:chapters") return t.withChapters;
  if (tag === "flag:original") return t.originalChannel;
  if (tag === "flag:reupload") return t.reupload;
  return tag;
}

export function dateKindLabel(kind: "stream" | "upload" | "event", t: Copy): string {
  if (kind === "stream") return t.streamed;
  if (kind === "event") return t.event;
  return t.uploaded;
}
