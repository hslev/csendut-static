import type { QualityTier } from "@shared/contracts/device-profile";

export interface QualityBudget {
  maxPixelRatio: number;
  antialias: boolean;
  shadowMapSize: number;
  /** Multiplier for any per-scene count (instances, particles). 1 is the high-tier baseline. */
  density: number;
}

/** The only place quality numbers live. Scenes read a budget, they never branch on device type. */
export const QUALITY_BUDGETS: Record<QualityTier, QualityBudget> = {
  low: { maxPixelRatio: 1.25, antialias: false, shadowMapSize: 512, density: 0.3 },
  medium: { maxPixelRatio: 1.5, antialias: true, shadowMapSize: 1024, density: 0.6 },
  high: { maxPixelRatio: 2, antialias: true, shadowMapSize: 2048, density: 1 },
};
