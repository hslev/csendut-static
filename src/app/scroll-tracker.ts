import { clamp } from "@shared/math";
import { scrollState } from "@shared/state";

/** Publishes scroll progress and the active section into the shared `scrollState` store. */
export function startScrollTracker(sectionIds: string[]): () => void {
  let frame = 0;

  const compute = (): void => {
    frame = 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const probe = window.innerHeight * 0.35;
    let active: string | null = null;
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= probe) active = id;
    }
    scrollState.set({
      progress: clamp(window.scrollY / max, 0, 1),
      activeSection: active,
      viewportHeight: window.innerHeight,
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
