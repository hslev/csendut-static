import { DEFAULT_DEVICE_PROFILE, type DeviceProfile } from "./contracts/device-profile";
import { INITIAL_QUALITY_TIER, type QualityTier } from "./contracts/quality-tier";
import { INITIAL_SCROLL_STATE, type ScrollState } from "./contracts/scroll-state";
import { createStore } from "./contracts/store";

/**
 * Shared runtime state. Only `app/` writes to these. `ui/` reads them directly,
 * and `scenes/` receives read-only views through injected inputs.
 */
export const deviceProfile = createStore<DeviceProfile>(DEFAULT_DEVICE_PROFILE);
export const scrollState = createStore<ScrollState>(INITIAL_SCROLL_STATE);
export const qualityTier = createStore<QualityTier>(INITIAL_QUALITY_TIER);
