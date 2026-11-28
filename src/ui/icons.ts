/**
 * Icons from Lucide (https://lucide.dev, ISC licence), bundled here as inline SVG so the page makes
 * no request to an icon service. Each value is the inside of a 24x24 stroked `<svg>`.
 */
export const icons = {
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  calendarPlus:
    '<path d="M8 2v4"/><path d="M16 2v4"/><path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8"/><path d="M3 10h18"/><path d="M16 19h6"/><path d="M19 16v6"/>',
} as const;

export type IconName = keyof typeof icons;
