export const HIGH_VIEW_GLOBAL_MIN: number;
export const HIGH_VIEW_OTHER_ACCOUNT_MIN: number;
export const HIGH_VIEW_MIN_VISIBLE_CHARS: number;
export const HIGH_VIEW_MUSK_HANDLE: string;
export const HIGH_VIEW_RULE: string;

export function htmlUnescape(value: string): string;
export function visiblePostText(text: string, isReply: boolean): string;
export function visibleCharCount(text: string, isReply: boolean): number;
export function meetsLongformRule(text: string, isReply: boolean): boolean;
export function meetsHighViewThreshold(impression: number | null | undefined, handle: string): boolean;
export function qualifiesForHighViews(
  post: {
    text?: string;
    isReply?: boolean;
    publicMetrics?: { impression_count?: number | null };
  } | null | undefined,
  handle: string,
): boolean;
