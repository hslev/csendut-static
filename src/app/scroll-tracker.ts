import { clamp } from "@shared/math";
import { scrollState } from "@shared/state";

/** The content counts as reached when its top has come this far up the viewport. */
const REACHED_AT = 0.6;

/**
 * Publishes the journey position and the active section into the shared `scrollState` store.
 * `passedHero` latches once the visitor has reached the content, so the menu stays after that.
 */
export function startScrollTracker(sectionIds: string[]): () => void {
  let frame = 0;
  let passedHero = false;

  const compute = (): void => {
    frame = 0;
    const content = document.querySelector("main");
    if (
      !passedHero &&
      content &&
      content.getBoundingClientRect().top <= window.innerHeight * REACHED_AT
    ) {
      passedHero = true;
      document.documentElement.dataset.nav = "on";
    }
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const probe = window.innerHeight * 0.5;
    let active: string | null = null;
    let index = 0;
    for (const [position, id] of sectionIds.entries()) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= probe) {
        active = id;
        index = position;
      }
    }
    document.documentElement.dataset.section = active ?? "";
    // The journey moves one step per section, not with every pixel: the scene eases to each step.
    const steps = sectionIds.length - 1;
    scrollState.set({
      progress: steps > 0 ? index / steps : clamp(window.scrollY / max, 0, 1),
      activeSection: active,
      viewportHeight: window.innerHeight,
      passedHero,
    });
  };

  const schedule = (): void => {
    if (!frame) frame = requestAnimationFrame(compute);
  };

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  compute();

  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    cancelAnimationFrame(frame);
  };
}
