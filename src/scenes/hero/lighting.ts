import {
  type Camera,
  DirectionalLight,
  HemisphereLight,
  type Object3D,
  PointLight,
  Vector3,
} from "three";
import { SCENE_COLORS } from "./palette";

const SUN_INTENSITY = 4.4;
/** Kept low and high above the straw: a warm lift, never a visible hot spot. */
const EMBER_INTENSITY = 0.45;

/** Peak strength of the cozy side light, and how far off-frame it sits from the pile. */
const COZY_INTENSITY = 70;
const COZY_DISTANCE = 6;
/** Where the side light sits, in the camera's frame: left, below, and a little toward the viewer. */
const COZY_OFFSET = new Vector3(-1, -0.28, 0.55).normalize().multiplyScalar(COZY_DISTANCE);
const PILE_CENTER = new Vector3(0, 0.5, 0);

export interface Lighting {
  /**
   * A soft warm light from the lower left of the view, kept off-frame so no source shows. `amount`
   * (0..1) fades it in while the page content is on screen, to pick the pile out behind it.
   */
  follow(camera: Camera, amount: number): void;
  /** Subtle candle-like flicker. Call every frame. */
  update(elapsed: number): void;
  setShadowSize(size: number): void;
  /** Releases the shadow map, which the renderer allocates for the light. */
  dispose(): void;
}

/**
 * Warm low light from the upper left, as in the poster, a dim sky fill, a faint ember glow
 * near the straw that flickers a little, and a cozy side light from the lower left of the view.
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

  const cozy = new PointLight(0xffb878, 0, 16, 2);
  parent.add(cozy);
  const offset = new Vector3();

  return {
    follow(camera, amount) {
      cozy.intensity = COZY_INTENSITY * amount;
      // The offset is turned with the camera, so the light stays at the lower left of the screen.
      offset.copy(COZY_OFFSET).applyQuaternion(camera.quaternion);
      cozy.position.copy(PILE_CENTER).add(offset);
      cozy.position.y = Math.max(cozy.position.y, 0.35);
    },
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
