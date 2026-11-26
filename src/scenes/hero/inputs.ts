import type { DeviceProfile } from "@shared/contracts/device-profile";
import type { QualityTier } from "@shared/contracts/quality-tier";
import type { ScrollState } from "@shared/contracts/scroll-state";
import type { ReadableStore } from "@shared/contracts/store";

/** Everything the scene may know about the outside world. Injected by `app/`. */
export interface SceneInputs {
  scroll: ReadableStore<ScrollState>;
  device: ReadableStore<DeviceProfile>;
  /** Current render quality, moved by the governor from measured frame time. */
  quality: ReadableStore<QualityTier>;
}
