import { COMPACT_MAX, MEDIUM_MAX } from "@shared/breakpoints";
import type { DeviceProfile, QualityTier, ViewportClass } from "@shared/contracts/device-profile";
import { deviceProfile } from "@shared/state";

export function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function detectQuality(viewport: ViewportClass, touch: boolean): QualityTier {
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  if (cores <= 2 || memory <= 2) return "low";
  if (touch || viewport === "compact" || cores <= 4) return "medium";
  return "high";
}

function measure(webgl: boolean): DeviceProfile {
  const width = window.innerWidth;
  const viewport: ViewportClass =
    width <= COMPACT_MAX ? "compact" : width <= MEDIUM_MAX ? "medium" : "wide";
  const touch = window.matchMedia("(pointer: coarse)").matches;
  return {
    viewport,
    input: touch ? "touch" : "pointer",
    motion: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduced" : "full",
    quality: detectQuality(viewport, touch),
    webgl,
  };
}

const sameProfile = (a: DeviceProfile, b: DeviceProfile): boolean =>
  a.viewport === b.viewport &&
  a.input === b.input &&
  a.motion === b.motion &&
  a.quality === b.quality &&
  a.webgl === b.webgl;

/** Measures the device now and keeps the shared `deviceProfile` store current. */
export function startDeviceProfile(): () => void {
  const webgl = detectWebGL();
  const update = (): void => {
    const next = measure(webgl);
    if (!sameProfile(next, deviceProfile.get())) deviceProfile.set(next);
  };
  update();

  const queries = [
    `(max-width: ${COMPACT_MAX}px)`,
    `(max-width: ${MEDIUM_MAX}px)`,
    "(pointer: coarse)",
    "(prefers-reduced-motion: reduce)",
  ].map((query) => window.matchMedia(query));
  for (const query of queries) query.addEventListener("change", update);

  return () => {
    for (const query of queries) query.removeEventListener("change", update);
  };
}
