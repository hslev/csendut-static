import type { Occasion } from "./schema";

const parse = (iso: string): Date => new Date(`${iso}T12:00:00`);

export interface FormattedDate {
  day: string;
  month: string;
  weekday: string;
  /** Short month and day, e.g. "dec. 14." for `hu`. */
  monthDay: string;
}

/**
 * Locale-aware date parts, e.g. { day: "14", month: "december", weekday: "hétfő",
 * monthDay: "dec. 14." } for `hu`.
 */
export function formatDate(iso: string, lang: string): FormattedDate {
  const date = parse(iso);
  return {
    day: new Intl.DateTimeFormat(lang, { day: "numeric" }).format(date),
    month: new Intl.DateTimeFormat(lang, { month: "long" }).format(date),
    weekday: new Intl.DateTimeFormat(lang, { weekday: "long" }).format(date),
    monthDay: new Intl.DateTimeFormat(lang, { month: "short", day: "numeric" }).format(date),
  };
}

/** A full date, e.g. "2026. november 28." for `hu`. */
export const formatLongDate = (iso: string, lang: string): string =>
  new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(parse(iso));

/** "16:00–22:30" (en dash, no spaces). */
export const formatTimeRange = (from: string, to: string): string => `${from}–${to}`;

/** "December 14–19." style range across the first and last occasion, in the given locale. */
export function formatOccasionSpan(occasions: Occasion[], lang: string): string {
  const first = occasions[0];
  const last = occasions[occasions.length - 1];
  if (!first || !last) return "";
  const a = formatDate(first.date, lang);
  const b = formatDate(last.date, lang);
  const month = a.month.charAt(0).toLocaleUpperCase(lang) + a.month.slice(1);
  return a.month === b.month
    ? `${month} ${a.day}–${b.day}.`
    : `${a.month} ${a.day} – ${b.month} ${b.day}.`;
}

/** The Occasions are held in Budapest, so "has it ended" is judged by the clock there. */
const OCCASION_ZONE = "Europe/Budapest";
const clock = new Intl.DateTimeFormat("en-CA", {
  timeZone: OCCASION_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Whether an Occasion has finished at `now`, by the clock in Budapest wherever the visitor is. */
export function occasionEnded(occasion: Occasion, now: Date): boolean {
  const part = Object.fromEntries(clock.formatToParts(now).map((p) => [p.type, p.value]));
  const today = `${part.year}-${part.month}-${part.day}`;
  const time = `${part.hour}:${part.minute}`;
  return today > occasion.date || (today === occasion.date && time >= occasion.to);
}
