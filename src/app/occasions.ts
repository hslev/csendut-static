import { occasionEnded } from "@content/format";

/** How often the dates are checked again, so a page left open notices an Occasion ending. */
const RECHECK_MS = 60_000;

/**
 * Marks the dates that have already passed. The page is built once, so only the visitor's browser
 * knows what time it is now. A past row is crossed off and shows it has taken place, and its
 * calendar link is switched off: it has no address to follow, and says so to assistive technology.
 */
export function startOccasions(): void {
  const rows = Array.from(document.querySelectorAll<HTMLElement>(".when .occasion"));
  if (rows.length === 0) return;

  const apply = (): void => {
    const now = new Date();
    for (const row of rows) {
      const { date, from, to } = row.dataset;
      if (!date || !from || !to) continue;
      const past = occasionEnded({ date, from, to }, now);
      if (past === row.hasAttribute("data-past")) continue;
      row.toggleAttribute("data-past", past);
      const note = row.querySelector<HTMLElement>(".occasion-past");
      if (note) note.hidden = !past;

      const link = row.querySelector<HTMLAnchorElement>(".cal-link");
      if (!link) continue;
      if (past) {
        link.dataset.href = link.getAttribute("href") ?? "";
        link.removeAttribute("href");
        link.removeAttribute("download");
        link.setAttribute("role", "link");
        link.setAttribute("aria-disabled", "true");
      } else {
        link.setAttribute("href", link.dataset.href ?? "");
        link.setAttribute("download", "");
        link.removeAttribute("role");
        link.removeAttribute("aria-disabled");
      }
    }
  };

  apply();
  window.setInterval(apply, RECHECK_MS);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) apply();
  });
}
