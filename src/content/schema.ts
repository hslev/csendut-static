import type { TodoMarker } from "./todo";

/** Copy that may still be unknown. */
export type Text = string | TodoMarker;

/** One stop of the section rail on the right edge: every section of the page, in order. */
export interface NavItem {
  /** Matches the `id` of the section it links to. */
  id: string;
  label: string;
}

/** One question in the FAQ section, with a short answer. */
export interface FaqItem {
  question: string;
  answer: string;
}

/** One Guide: a way to walk the Path, written for one spiritual temperament. */
export interface Guide {
  /** The temperament, as the Guide itself is titled. */
  name: string;
  /** Who it is for and how it accompanies the Visitor. */
  text: string;
}

/** One Station of the Path: its title and a line on what the Visitor meets there. */
export interface Station {
  title: string;
  text: string;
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

/** One labelled fact in the privacy notice, such as a name or an address. */
export interface PolicyFact {
  term: string;
  value: Text;
  /** Makes the value a link: `mailto:`, `tel:` or a web address. */
  href?: string;
}

/** A paragraph, a bulleted list or a list of labelled facts. */
export type PolicyBlock = { p: Text } | { list: string[] } | { facts: PolicyFact[] };

/** One part of the privacy notice, with its own heading. */
export interface PolicySection {
  /** Anchor id. */
  id: string;
  title: string;
  blocks: PolicyBlock[];
}

interface SectionBase {
  /** Anchor id and nav target. */
  id: string;
  eyebrow: string;
  title: string;
}

export interface SiteContent {
  lang: string;
  meta: {
    title: string;
    description: string;
    /** Alt text of the link-preview image. */
    imageAlt: string;
  };
  nav: NavItem[];
  labels: {
    navAria: string;
    openMap: string;
    /** Credit for the map data, required by its licence. */
    mapCredit: string;
    /** Link on each date row that downloads that Occasion as a calendar file. */
    addToCalendar: string;
  };
  /** Text of the generated calendar events. Dates and Venue come from `when`. */
  calendar: { eventTitle: string; eventDescription: string };
  hero: {
    id: string;
    title: string;
    tagline: string;
    band: string;
    /** Quiet cue under the first view. Decoration only. */
    scrollCue: string;
  };
  invitation: { id: string; eyebrow: string; headline: string; paragraphs: string[] };
  pause: SectionBase & { paragraphs: string[]; highlight: string };
  path: SectionBase & {
    paragraphs: string[];
    /** The seven Stations in walking order, from the organizers' own guide. */
    stations: Station[];
    /** Accessible name of the list of Stations. */
    stationsLabel: string;
  };
  who: SectionBase & {
    paragraphs: string[];
    /** Leads in to the Guides: the same Stations for everyone, walked in one of three ways. */
    guidesIntro: string;
    /** Accessible name of the list of Guides. */
    guidesLabel: string;
    /**
     * The three Guides, from the organizers' own texts. Describe only what each text really
     * offers; a Guide without a text yet is described only by who it is for.
     */
    guides: Guide[];
  };
  when: SectionBase & {
    intro: string;
    occasions: Occasion[];
    /** True only once the organizer has confirmed that entry is free. Gates the zero price in the structured data. */
    freeEntryConfirmed: boolean;
    venue: Venue;
  };
  /** The organisation that runs the Csendút. Its logo is public/organizer-logo.png. */
  organizer: {
    label: string;
    name: string;
    url: string;
    /** The organizer's own mission statement, quoted word for word. */
    mission: string;
    /** Who the mission belongs to, shown under the quote. */
    missionCredit: string;
  };
  /** The person to write to with questions. */
  contact: { label: string; name: string; email: string };
  faq: SectionBase & {
    /**
     * Questions answered in plain text. Never claim "free" unless `when.freeEntryConfirmed`.
     * The Venue and the organizer get their own answers, built from `when.venue`, `organizer`
     * and `contact`, and close the list.
     */
    items: FaqItem[];
    /**
     * Questions about the walk itself. They open the second column, above the dates, the Venue and
     * the organizer, and on a phone follow `items`.
     */
    walkItems: FaqItem[];
    /** Answered with the Occasions, listed from `when.occasions`, after `datesAnswer`. */
    datesQuestion: string;
    datesAnswer: string;
    venueQuestion: string;
    /** How to find the Venue, shown after its name and address. */
    venueNote: string;
    organizerQuestion: string;
    /**
     * One sentence naming who runs the Csendút. The middle part is the congregation's name and
     * links to its site, so the sentence reads on without a separate link after it.
     */
    organizerAnswer: { before: string; linked: string; after: string };
    /** Leads in to the contact person's name and email. */
    contactPrompt: string;
  };
  closing: { id: string; headline: string; paragraphs: string[] };
  footer: {
    /** Name and place line. */
    line: string;
    privacy: string;
    /** Text of the footer link to the privacy notice. */
    privacyLink: string;
  };
  /**
   * The privacy notice on its own page (`PRIVACY_PATH`), as GDPR Art. 13 and the Hungarian Infotv.
   * require. Describe only what the site really does; unknown facts stay `Todo`.
   */
  privacy: {
    meta: { title: string; description: string };
    eyebrow: string;
    title: string;
    intro: string;
    /** YYYY-MM-DD. Shown after `updatedLabel`. Change it whenever the notice changes. */
    updated: string;
    updatedLabel: string;
    /** Link back to the main page. */
    backLabel: string;
    sections: PolicySection[];
  };
}
