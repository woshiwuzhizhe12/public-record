// Long-form and view rules for the High views collection.
// scripts/build-high-views.mjs and src/lib/high-views.ts both use this module
// so a rebuild applies the same normalization as the page helpers.

export const HIGH_VIEW_GLOBAL_MIN = 10_000_000;
export const HIGH_VIEW_OTHER_ACCOUNT_MIN = 3_000_000;
export const HIGH_VIEW_MIN_VISIBLE_CHARS = 500;
export const HIGH_VIEW_MUSK_HANDLE = "elonmusk";

export const HIGH_VIEW_RULE =
  "Include an official, non-retweet post already in the saved snapshot when its visible text is at least 500 Unicode characters and publicMetrics.impression_count >= 10000000, or when the author is not @elonmusk, its visible text is at least 500 Unicode characters, and impression_count >= 3000000. Visible text is the saved text after HTML unescape, stripping http(s) URLs, stripping leading @mentions on replies, and collapsing whitespace. Text that exists only in an image or a video does not count. Likes are not used. A missing view count, or 0, does not qualify.";

function namedEntity(body) {
  switch (body) {
    case "amp":
      return "&";
    case "lt":
      return "<";
    case "gt":
      return ">";
    case "quot":
      return '"';
    case "apos":
      return "'";
    case "nbsp":
      return "\u00a0";
    default:
      return null;
  }
}

/** One pass, like Python html.unescape. Named entities are the ones saved posts use, plus quotes and nbsp. */
export function htmlUnescape(value) {
  return String(value).replace(/&(#x[0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]+);/g, (entity, body) => {
    if (body.charCodeAt(0) === 35) {
      const hex = body.charCodeAt(1) === 120 || body.charCodeAt(1) === 88;
      const code = Number.parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
      if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) return entity;
      try {
        return String.fromCodePoint(code);
      } catch {
        return entity;
      }
    }
    return namedEntity(body) ?? entity;
  });
}

/**
 * Text that counts toward the 500-character long-form rule.
 * The saved `text` field already includes an expanded note_tweet / note_post body.
 * Measurement only: the stored text is left unchanged.
 */
export function visiblePostText(text, isReply) {
  let value = htmlUnescape(typeof text === "string" ? text : "");
  value = value.replace(/https?:\/\/[^\s]+/gi, "");
  if (isReply) value = value.replace(/^(?:\s*@[A-Za-z0-9_]{1,15}\b)+/, "");
  return value.replace(/\s+/g, " ").trim();
}

/** Unicode code points, not bytes and not X's weighted tweet length. */
export function visibleCharCount(text, isReply) {
  return Array.from(visiblePostText(text, isReply)).length;
}

export function meetsLongformRule(text, isReply) {
  return visibleCharCount(text, isReply) >= HIGH_VIEW_MIN_VISIBLE_CHARS;
}

export function meetsHighViewThreshold(impression, handle) {
  if (typeof impression !== "number" || !Number.isFinite(impression) || impression <= 0) return false;
  if (impression >= HIGH_VIEW_GLOBAL_MIN) return true;
  return handle !== HIGH_VIEW_MUSK_HANDLE && impression >= HIGH_VIEW_OTHER_ACCOUNT_MIN;
}

export function qualifiesForHighViews(post, handle) {
  if (!post) return false;
  if (!meetsLongformRule(post.text, Boolean(post.isReply))) return false;
  return meetsHighViewThreshold(post.publicMetrics?.impression_count, handle);
}
