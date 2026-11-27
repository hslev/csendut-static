import type { Occasion, SiteContent } from "./schema";
import { isTodo } from "./todo";

const TIME_ZONE = "Europe/Budapest";
const CRLF = "\r\n";
const MAX_LINE_OCTETS = 75;

/** Standard European Union rules, as every calendar app expects a time zone to be defined. */
const BUDAPEST_ZONE = [
  "BEGIN:VTIMEZONE",
  `TZID:${TIME_ZONE}`,
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

/** `csendut-2026-12-14`: the file name (without extension) of one Occasion's calendar file. */
export const occasionSlug = (occasion: Occasion): string => `csendut-${occasion.date}`;

/** `csendut-2026`: the file name of the calendar file with every Occasion. */
export const allOccasionsSlug = (content: SiteContent): string => {
  const first = content.when.occasions[0];
  return `csendut-${first ? first.date.slice(0, 4) : "naptar"}`;
};

const calendarPath = (slug: string): string => `/naptar/${slug}.ics`;
export const occasionCalendarPath = (occasion: Occasion): string =>
  calendarPath(occasionSlug(occasion));
export const allOccasionsCalendarPath = (content: SiteContent): string =>
  calendarPath(allOccasionsSlug(content));

/** Escapes text values (RFC 5545 section 3.3.11). */
const escapeText = (value: string): string =>
  value.replace(/\\/g, "\\\\").replace(/;/g, ";").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Folds a line at 75 octets, never splitting a multi-byte character (RFC 5545 section 3.1). */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  let octets = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    // Continuation lines start with one space, which counts toward the limit.
    const limit = lines.length === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1;
    if (octets + size > limit) {
      lines.push(current);
      current = "";
      octets = 0;
    }
    current += char;
    octets += size;
  }
  lines.push(current);
  return lines.join(`${CRLF} `);
}

/** "2026-12-14" and "16:00" become "20261214T160000". */
const localStamp = (date: string, time: string): string =>
  `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;

const utcStamp = (date: Date): string => date.toISOString().replace(/[-:]|\.\d{3}/g, "");

function location(content: SiteContent): string {
  const { venue } = content.when;
  return isTodo(venue.address) ? venue.name : `${venue.name}, ${venue.address}`;
}

function eventLines(content: SiteContent, occasion: Occasion, stamp: string): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${occasionSlug(occasion)}@csendut`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${TIME_ZONE}:${localStamp(occasion.date, occasion.from)}`,
    `DTEND;TZID=${TIME_ZONE}:${localStamp(occasion.date, occasion.to)}`,
    `SUMMARY:${escapeText(content.calendar.eventTitle)}`,
    `LOCATION:${escapeText(location(content))}`,
    `DESCRIPTION:${escapeText(content.calendar.eventDescription)}`,
    "END:VEVENT",
  ];
}

/** An iCalendar file (CRLF line endings, folded lines) with one event per Occasion given. */
export function buildCalendar(content: SiteContent, occasions: Occasion[]): string {
  const stamp = utcStamp(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Csendut//Naptar//HU",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...BUDAPEST_ZONE,
    ...occasions.flatMap((occasion) => eventLines(content, occasion, stamp)),
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join(CRLF) + CRLF;
}
