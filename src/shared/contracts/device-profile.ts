export type ViewportClass = "compact" | "medium" | "wide";
export type InputKind = "touch" | "pointer";
export type MotionPreference = "full" | "reduced";
export type QualityTier = "low" | "medium" | "high";

/**
 * Single source of truth for "what device is this?".
 * CSS layout follows the breakpoints in `breakpoints.ts`. Behavior and scene quality read this.
 */
export interface DeviceProfile {
  viewport: ViewportClass;
  input: InputKind;
  motion: MotionPreference;
  quality: QualityTier;
  webgl: boolean;
}

/** Safe values used for prerendering and before the client measures anything. */
export const DEFAULT_DEVICE_PROFILE: DeviceProfile = {
  viewport: "wide",
  input: "pointer",
  motion: "full",
  quality: "medium",
  webgl: false,
};
