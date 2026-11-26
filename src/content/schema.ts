import type { TodoMarker } from "./todo";

/** Copy that may still be unknown. */
export type Text = string | TodoMarker;

export interface NavItem {
  /** Matches the `id` of the section it links to. */
  id: string;
  label: string;
}

export interface Fact {
  value: string;
  label: string;
}

/** One visiting slot. Dates are ISO so weekday and month names are generated, never typed. */
export interface Occasion {
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM, 24 hour */
  from: string;
  /** HH:MM, 24 hour */
  to: string;
}

export interface Venue {
  name: string;
  city: string;
  address: Text;
  /** Link to the map or directions. */
  mapUrl: Text;
}

interface SectionBase {
  /** Anchor id and nav target. */
  id: string;
  eyebrow: string;
  title: string;
}

export interface SiteContent {
  lang: string;
  meta: { title: string; description: string };
  brand: string;
  nav: NavItem[];
  labels: {
    menuOpen: string;
    menuClose: string;
    navAria: string;
    venue: string;
    address: string;
    openMap: string;
  };
  hero: {
    kicker: string;
    kickerEmphasis: string;
    subtitle: string;
    title: string;
    tagline: string;
    band: string;
  };
  invitation: { headline: string; paragraphs: string[] };
  pause: SectionBase & { paragraphs: string[]; highlight: string; note: string };
  path: SectionBase & { paragraphs: string[]; facts: Fact[] };
  who: SectionBase & { highlights: string[]; paragraphs: string[] };
  when: SectionBase & {
    intro: string;
    occasions: Occasion[];
    /** Registration and price line shown with the dates. Never claim "free" unless confirmed. */
    entry: string;
    venue: Venue;
  };
  organizer: { label: string; name: string; email: string };
  closing: { headline: string; paragraphs: string[] };
}
