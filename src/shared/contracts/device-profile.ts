export type ViewportClass = "compact" | "medium" | "wide";
export type InputKind = "touch" | "pointer";
export type MotionPreference = "full" | "reduced";

/**
 * What the visitor's browser says about layout and preferences, from media queries only.
 * CSS layout follows the breakpoints in `breakpoints.ts`. Behavior in the UI reads this.
 * Render quality is not part of it: it comes from measured frame time (see `qualityTier`).
 */
export interface DeviceProfile {
  viewport: ViewportClass;
  input: InputKind;
  motion: MotionPreference;
  webgl: boolean;
}

/** Safe values used for prerendering and before the client measures anything. */
export const DEFAULT_DEVICE_PROFILE: DeviceProfile = {
  viewport: "wide",
  input: "pointer",
  motion: "full",
  webgl: false,
};
