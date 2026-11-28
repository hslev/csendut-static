import { createLoop } from "@engine/loop";
import { createDustScene } from "@scenes/dust";
import { createRng } from "@shared/rng";
import { deviceProfile } from "@shared/state";
import { startDeviceProfile } from "./device-profile";
import { markScene } from "./fallback";

/**
 * Startup for quiet pages: only the drifting dust on a 2D canvas, so three.js is never loaded.
 * With reduced motion it draws one still frame, redrawn only when the size changes.
 */
export function bootstrapDust(canvas: HTMLCanvasElement): void {
  startDeviceProfile();
  const dust = createDustScene(canvas, createRng(0x77e1));
  if (!dust) {
    markScene("off");
    return;
  }

  const loop = createLoop((dt, elapsed) => {
    dust.update(dt, elapsed);
    dust.draw();
  });

  const resize = (): void => {
    dust.resize(window.innerWidth, window.innerHeight);
    dust.draw();
  };
  window.addEventListener("resize", resize);
  resize();
  markScene("on");

  // The visitor can change the system setting while the page is open.
  const applyMotion = (): void => {
    if (deviceProfile.get().motion === "reduced") {
      loop.stop();
      dust.draw();
    } else {
      loop.start();
    }
  };
  deviceProfile.subscribe(applyMotion);
  applyMotion();
}
