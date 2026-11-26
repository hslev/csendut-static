export type QualityTier = "low" | "medium" | "high";

/** Lowest to highest. The governor moves along this list one step at a time. */
export const QUALITY_TIERS: readonly QualityTier[] = ["low", "medium", "high"];

/** Every visitor starts here; the measured frame rate decides what happens next. */
export const INITIAL_QUALITY_TIER: QualityTier = "medium";
