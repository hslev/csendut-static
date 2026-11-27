import { deviceProfile, qualityTier, scrollState } from "@shared/state";
import { startDeviceProfile } from "./device-profile";
import { markScene } from "./fallback";
import { startScrollTracker } from "./scroll-tracker";
import { startSectionPager } from "./section-pager";

export interface BootstrapOptions {
  /** Ids of the page sections, in document order. */
  sectionIds: string[];
  canvas: HTMLCanvasElement;
}

/**
 * Startup order: measure the device, track scroll, then (only if WebGL exists) load the
 * 3D code. Engine and scene are imported lazily so the page never waits on three.js.
 */
export async function bootstrap({ sectionIds, canvas }: BootstrapOptions): Promise<void> {
  startDeviceProfile();
  startScrollTracker(sectionIds);
  startSectionPager(sectionIds);

  const profile = deviceProfile.get();
  if (!profile.webgl) {
    markScene("off");
    return;
  }

  const [
    { createRenderer },
    { createLoop },
    { QUALITY_BUDGETS },
    { createQualityGovernor },
    { createHeroScene },
  ] = await Promise.all([
    import("@engine/renderer"),
    import("@engine/loop"),
    import("@engine/quality"),
    import("@engine/quality-governor"),
    import("@scenes/hero"),
  ]);

  const handle = createRenderer(canvas, QUALITY_BUDGETS[qualityTier.get()]);
  if (!handle) {
    markScene("off");
    return;
  }

  const stage = createHeroScene({
    scroll: scrollState,
    device: deviceProfile,
    quality: qualityTier,
  });
  qualityTier.subscribe((tier) => handle.applyBudget(QUALITY_BUDGETS[tier]));

  const render = (): void => handle.renderer.render(stage.scene, stage.camera);

  // Quality follows the scene's own frame time. Nothing about the device is read.
  const governor = createQualityGovernor({
    initial: qualityTier.get(),
    onChange: (tier) => qualityTier.set(tier),
  });
  const loop = createLoop((dt, elapsed) => {
    stage.update(dt, elapsed);
    render();
    governor.sample(dt);
  });

  /** Reduced motion: one still frame, redrawn only when scroll or size changes. */
  const redrawStill = (): void => {
    stage.still();
    render();
  };

  const resize = (): void => {
    handle.setSize(window.innerWidth, window.innerHeight);
    stage.resize(window.innerWidth, window.innerHeight);
    if (deviceProfile.get().motion === "reduced") redrawStill();
  };
  window.addEventListener("resize", resize);
  resize();
  markScene("on");

  // The visitor can change the system setting while the page is open.
  let stopStill: (() => void) | null = null;
  const applyMotion = (): void => {
    const reduced = deviceProfile.get().motion === "reduced";
    if (reduced && !stopStill) {
      loop.stop();
      stopStill = scrollState.subscribe(redrawStill);
      redrawStill();
    } else if (!reduced && stopStill) {
      stopStill();
      stopStill = null;
      loop.start();
    } else if (!reduced) {
      loop.start();
    }
  };
  deviceProfile.subscribe(applyMotion);
  applyMotion();
}
