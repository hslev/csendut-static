import { DirectionalLight, HemisphereLight, type Object3D, PointLight } from "three";
import { SCENE_COLORS } from "./palette";

const SUN_INTENSITY = 4.4;
/** Kept low and high above the straw: a warm lift, never a visible hot spot. */
const EMBER_INTENSITY = 0.45;

export interface Lighting {
  /** Subtle candle-like flicker. Call every frame. */
  update(elapsed: number): void;
  setShadowSize(size: number): void;
  /** Releases the shadow map, which the renderer allocates for the light. */
  dispose(): void;
}

/**
 * Warm low light from the upper left, as in the poster, a dim sky fill, and a faint ember glow
 * near the straw that flickers a little.
 */
export function createLighting(parent: Object3D): Lighting {
  const fill = new HemisphereLight(SCENE_COLORS.fillSky, SCENE_COLORS.fillGround, 0.85);
  parent.add(fill);

  const sun = new DirectionalLight(SCENE_COLORS.sun, SUN_INTENSITY);
  sun.position.set(-6, 5.5, 2.5);
  sun.castShadow = true;
  const shadow = sun.shadow.camera;
  shadow.left = -5;
  shadow.right = 5;
  shadow.top = 5;
  shadow.bottom = -5;
  shadow.near = 1;
  shadow.far = 24;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  parent.add(sun);

  const ember = new PointLight(SCENE_COLORS.ember, EMBER_INTENSITY, 6, 2);
  ember.position.set(1.2, 2.2, 3);
  parent.add(ember);

  return {
    update(elapsed) {
      const flicker = 1 + 0.035 * Math.sin(elapsed * 7.3) + 0.02 * Math.sin(elapsed * 13.1 + 1.7);
      sun.intensity = SUN_INTENSITY * (0.985 + 0.015 * flicker);
      ember.intensity = EMBER_INTENSITY * flicker;
    },
    dispose() {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    },
    setShadowSize(size) {
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    },
  };
}
