import { QUALITY_TIERS, type QualityTier } from "@shared/contracts/quality-tier";

export interface QualityGovernorOptions {
  initial: QualityTier;
  /** Called with the new tier whenever the governor moves. */
  onChange: (tier: QualityTier) => void;
  /** Frames ignored at the start and after each change (shader compile, buffer resize). */
  settleFrames?: number;
  /** Frames averaged into one measurement. */
  windowFrames?: number;
  /** A window averaging above this many milliseconds per frame counts as slow (about 48 fps). */
  slowMs?: number;
  /** A window averaging at or below this counts as healthy (a steady 60 fps display). */
  healthyMs?: number;
  /** Consecutive slow windows needed to step down. */
  windowsToStepDown?: number;
  /** Consecutive healthy windows needed to step up. */
  windowsToStepUp?: number;
}

export interface QualityGovernor {
  /** Feed every rendered frame's duration in seconds. */
  sample(dt: number): void;
  readonly tier: QualityTier;
}

/**
 * Chooses a quality tier from the scene's own measured frame time.
 * It reads nothing about the device, stores nothing and sends nothing.
 *
 * Stepping down is quick (two slow windows). Stepping up needs a long healthy run, and once a
 * tier has proven too slow the governor never returns to it, so it cannot oscillate.
 */
export function createQualityGovernor(options: QualityGovernorOptions): QualityGovernor {
  const settleFrames = options.settleFrames ?? 45;
  const windowFrames = options.windowFrames ?? 60;
  const slowMs = options.slowMs ?? 21;
  const healthyMs = options.healthyMs ?? 17.5;
  const windowsToStepDown = options.windowsToStepDown ?? 2;
  const windowsToStepUp = options.windowsToStepUp ?? 6;

  let index = Math.max(0, QUALITY_TIERS.indexOf(options.initial));
  let ceiling = QUALITY_TIERS.length - 1;
  let skip = settleFrames;
  let sum = 0;
  let count = 0;
  let slowWindows = 0;
  let healthyWindows = 0;

  const move = (delta: -1 | 1): void => {
    index += delta;
    if (delta < 0) ceiling = index;
    skip = settleFrames;
    sum = 0;
    count = 0;
    slowWindows = 0;
    healthyWindows = 0;
    options.onChange(QUALITY_TIERS[index] as QualityTier);
  };

  return {
    get tier() {
      return QUALITY_TIERS[index] as QualityTier;
    },
    sample(dt) {
      if (skip > 0) {
        skip -= 1;
        return;
      }
      sum += dt * 1000;
      count += 1;
      if (count < windowFrames) return;

      const average = sum / count;
      sum = 0;
      count = 0;

      if (average > slowMs) {
        slowWindows += 1;
        healthyWindows = 0;
      } else if (average <= healthyMs) {
        healthyWindows += 1;
        slowWindows = 0;
      } else {
        slowWindows = 0;
        healthyWindows = 0;
      }

      if (slowWindows >= windowsToStepDown && index > 0) move(-1);
      else if (healthyWindows >= windowsToStepUp && index < ceiling) move(1);
    },
  };
}
