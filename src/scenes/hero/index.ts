import { disposeObject } from "@engine/dispose";
import { QUALITY_BUDGETS } from "@engine/quality";
import type { EngineScene } from "@engine/scene";
import type { QualityTier } from "@shared/contracts/quality-tier";
import { damp, smoothstep } from "@shared/math";
import { createRng } from "@shared/rng";
import { Color, Fog, PerspectiveCamera, Scene } from "three";
import { createMotes } from "./ambient/motes";
import { createSand } from "./ambient/sand";
import { createCameraRig } from "./camera-rig";
import { createGround } from "./ground/ground";
import { createRocks } from "./ground/rocks";
import { createTerrain } from "./ground/terrain";
import type { SceneInputs } from "./inputs";
import { createLighting } from "./lighting";
import { SCENE_COLORS } from "./palette";
import { createFallingStraw } from "./straw/falling";
import { createStrawPile } from "./straw/straw-pile";

/** Fog starts this far beyond the straw and is complete this far beyond it. */
const FOG_START = 1.5;
const FOG_END = 12;

/**
 * The hero scene: a straw pile on dusty ground in low warm light, with dust drifting in the air
 * and straws falling onto the pile.
 * The camera follows scroll. Every part is built from a fixed seed, so the scene looks the same
 * on every load, and its detail follows the live quality tier.
 */
export function createHeroScene(inputs: SceneInputs): EngineScene {
  const scene = new Scene();
  scene.background = new Color(SCENE_COLORS.background);
  scene.fog = new Fog(SCENE_COLORS.background, 10, 22);

  const camera = new PerspectiveCamera(30, 1, 0.1, 80);
  const rig = createCameraRig(camera);

  const lighting = createLighting(scene);
  const terrain = createTerrain(createRng(0x7d3e));
  const ground = createGround(createRng(0x51a2d), terrain);
  scene.add(ground.mesh);
  const rocks = createRocks(createRng(0x9b17), terrain);
  scene.add(rocks.group);
  const straw = createStrawPile();
  scene.add(straw.object);
  const falling = createFallingStraw(straw.kit);
  straw.object.add(falling.object);
  const motes = createMotes(createRng(0x77e1));
  scene.add(motes.points);
  const sand = createSand(createRng(0x3c51), terrain);
  scene.add(sand.points);

  // Follow the live quality tier: shadow detail, straw count and dust count.
  let appliedTier: QualityTier | null = null;
  const applyQuality = (tier: QualityTier): void => {
    if (tier === appliedTier) return;
    appliedTier = tier;
    const budget = QUALITY_BUDGETS[tier];
    lighting.setShadowSize(budget.shadowMapSize);
    straw.setDensity(budget.density);
    falling.setDensity(budget.density);
    motes.setDensity(budget.density);
    sand.setDensity(budget.density);
  };
  applyQuality(inputs.quality.get());
  const stopQuality = inputs.quality.subscribe(applyQuality);

  let smoothed = inputs.scroll.get().progress;

  /** Place the camera, fog and light for the current `smoothed` progress. */
  const pose = (elapsed: number): void => {
    rig.apply(smoothed);
    // The fog hides the ground's far edge. It is measured from the straw, so the subject is
    // never dimmed however the camera is framed or moved.
    if (scene.fog instanceof Fog) {
      const distance = camera.position.length();
      scene.fog.near = distance + FOG_START;
      scene.fog.far = distance + FOG_END;
    }
    // Once the page content covers the scene, a warm side light keeps the pile in focus.
    lighting.follow(camera, smoothstep(0.02, 0.16, smoothed));
    lighting.update(elapsed);
  };

  return {
    scene,
    camera,
    update(dt, elapsed) {
      smoothed = damp(smoothed, inputs.scroll.get().progress, 2.2, dt);
      pose(elapsed);
      // The dunes move very slowly and smoothly. A few rocks are set down again every frame.
      straw.update(dt);
      terrain.setTime(elapsed);
      ground.update(elapsed);
      rocks.update(dt);
      motes.update(dt, elapsed);
      sand.update(dt, elapsed);
      falling.update(dt, elapsed);
    },
    still() {
      smoothed = inputs.scroll.get().progress;
      pose(0);
      // Drawn still, the dunes are shown as they were first laid.
      terrain.setTime(0);
      ground.update(0);
      falling.pause();
    },
    resize(width, height) {
      camera.aspect = width / height;
      camera.fov = camera.aspect < 1 ? 44 : 30;
      rig.setAspect(camera.aspect);
      camera.updateProjectionMatrix();
    },
    dispose() {
      stopQuality();
      lighting.dispose();
      falling.dispose();
      straw.dispose();
      motes.dispose();
      sand.dispose();
      disposeObject(scene);
    },
  };
}
