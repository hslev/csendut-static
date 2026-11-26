import { deviceProfile, qualityTier, scrollState } from "@shared/state";
import { startDeviceProfile } from "./device-profile";
import { markScene } from "./fallback";
import { startScrollTracker } from "./scroll-tracker";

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

  const resize = (): void => {
    handle.setSize(window.innerWidth, window.innerHeight);
    stage.resize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener("resize", resize);
  resize();

  const render = (): void => handle.renderer.render(stage.scene, stage.camera);
  markScene("on");

  if (profile.motion === "reduced") {
    // No animation loop: draw one frame now and redraw only when scroll or size changes.
    stage.update(1, 0);
    render();
    scrollState.subscribe(() => {
      stage.update(1, 0);
      render();
    });
    window.addEventListener("resize", render);
    return;
  }

  // Quality follows the scene's own frame time. Nothing about the device is read.
  const governor = createQualityGovernor({
    initial: qualityTier.get(),
    onChange: (tier) => qualityTier.set(tier),
  });

  createLoop((dt, elapsed) => {
    stage.update(dt, elapsed);
    render();
    governor.sample(dt);
  }).start();
}
