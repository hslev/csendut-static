import { disposeObject } from "@engine/dispose";
import { QUALITY_BUDGETS } from "@engine/quality";
import type { EngineScene } from "@engine/scene";
import type { QualityTier } from "@shared/contracts/quality-tier";
import { damp } from "@shared/math";
import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
} from "three";
import { createCameraRig } from "./camera-rig";
import type { SceneInputs } from "./inputs";

/** Matches the page's --ground token so the scene blends into the candlelit background. */
const BACKGROUND = 0x2a1e15;

/**
 * Placeholder scene: a lit ground and one slowly turning shape, with the camera following scroll.
 * Replace the contents with the real design. The structure (inputs in, EngineScene out) stays.
 */
export function createHeroScene(inputs: SceneInputs): EngineScene {
  const scene = new Scene();
  scene.background = new Color(BACKGROUND);
  scene.fog = new Fog(BACKGROUND, 9, 19);

  const camera = new PerspectiveCamera(30, 1, 0.1, 80);
  const rig = createCameraRig(camera);

  scene.add(new HemisphereLight(0xfff0dc, 0x1b1814, 1.2));
  const sun = new DirectionalLight(0xffd3a0, 2.4);
  sun.position.set(-5, 9, -2.5);
  sun.castShadow = true;
  scene.add(sun);

  // Follow the live quality tier. A new shadow map is allocated on the next render.
  const applyQuality = (tier: QualityTier): void => {
    const size = QUALITY_BUDGETS[tier].shadowMapSize;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  };
  applyQuality(inputs.quality.get());
  const stopQuality = inputs.quality.subscribe(applyQuality);

  const ground = new Mesh(
    new PlaneGeometry(60, 60),
    new MeshStandardMaterial({ color: 0x4a3525, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const shape = new Mesh(
    new IcosahedronGeometry(0.9, 1),
    new MeshStandardMaterial({ color: 0xd9b47c, roughness: 0.6, flatShading: true }),
  );
  shape.position.y = 1;
  shape.castShadow = true;
  scene.add(shape);

  let smoothed = inputs.scroll.get().progress;

  return {
    scene,
    camera,
    update(dt, elapsed) {
      smoothed = damp(smoothed, inputs.scroll.get().progress, 2.2, dt);
      shape.rotation.y = elapsed * 0.25;
      rig.apply(smoothed);
    },
    resize(width, height) {
      camera.aspect = width / height;
      camera.fov = camera.aspect < 1 ? 44 : 30;
      camera.updateProjectionMatrix();
    },
    dispose() {
      stopQuality();
      disposeObject(scene);
    },
  };
}
