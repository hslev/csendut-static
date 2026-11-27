import type { Occasion, SiteContent } from "./schema";
import { isTodo } from "./todo";

const TIME_ZONE = "Europe/Budapest";

/** "+01:00" for the given day in Budapest, so daylight saving never has to be typed in. */
function offsetOn(date: string): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: TIME_ZONE,
    timeZoneName: "longOffset",
  }).formatToParts(new Date(`${date}T12:00:00Z`));
  const name = parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT";
  return name === "GMT" ? "+00:00" : name.replace("GMT", "");
}

const isoLocal = (date: string, time: string): string => `${date}T${time}:00${offsetOn(date)}`;

export interface StructuredDataOptions {
  /** Live address of the page, when known. */
  url?: string | undefined;
  /** Absolute address of the share image, when known. */
  image?: string | undefined;
  /** Absolute address of the organizer's logo, when known. */
  logo?: string | undefined;
}

function event(content: SiteContent, occasion: Occasion, options: StructuredDataOptions) {
  const { venue, freeEntryConfirmed } = content.when;
  const address = isTodo(venue.address) ? undefined : venue.address;
  return {
    "@type": "Event",
    name: content.calendar.eventTitle,
    description: content.calendar.eventDescription,
    startDate: isoLocal(occasion.date, occasion.from),
    endDate: isoLocal(occasion.date, occasion.to),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    inLanguage: content.lang,
    location: {
      "@type": "Place",
      name: venue.name,
      ...(address ? { address } : {}),
    },
    organizer: {
      "@type": "Organization",
      name: content.organizer.name,
      url: content.organizer.url,
      ...(options.logo ? { logo: options.logo } : {}),
    },
    ...(options.image ? { image: [options.image] } : {}),
    // A price is only declared once the organizer has confirmed it.
    ...(freeEntryConfirmed
      ? {
          isAccessibleForFree: true,
          offers: {
            "@type": "Offer",
            price: 0,
            priceCurrency: "HUF",
            availability: "https://schema.org/InStock",
            ...(options.url ? { url: options.url } : {}),
          },
        }
      : {}),
    ...(options.url ? { url: options.url } : {}),
  };
}

/** schema.org Event data, one event per Occasion, generated from the content. */
export function buildStructuredData(content: SiteContent, options: StructuredDataOptions = {}) {
  return {
    "@context": "https://schema.org",
    "@graph": content.when.occasions.map((occasion) => event(content, occasion, options)),
  };
}
