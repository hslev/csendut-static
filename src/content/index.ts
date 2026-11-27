import { hu } from "./locales/hu";
import type { SiteContent } from "./schema";

/** Add a locale file, register it here, and add a page for it. Nothing else changes. */
export const locales = { hu } satisfies Record<string, SiteContent>;
export type Lang = keyof typeof locales;

export const DEFAULT_LANG: Lang = "hu";

export const getContent = (lang: Lang = DEFAULT_LANG): SiteContent => locales[lang];

export { allOccasionsCalendarPath, occasionCalendarPath } from "./calendar";
export { formatDate, formatOccasionSpan, formatTimeRange } from "./format";
export type * from "./schema";
export { isTodo, type TodoMarker } from "./todo";
