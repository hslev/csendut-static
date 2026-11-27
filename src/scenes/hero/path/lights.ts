import { clamp, lerp, smoothstep } from "@shared/math";
import {
  AdditiveBlending,
  CanvasTexture,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  Sprite,
  SpriteMaterial,
  type Vector3,
} from "three";
import { createSoftDot } from "../ambient/soft-dot";
import { SCENE_COLORS } from "../palette";
import { LIGHT_COUNT, LIGHT_HEIGHT, lightPosition, lightProgress } from "./layout";

export interface Lights {
  object: Group;
  /**
   * `progress` is the scroll journey (0..1) and `focus` is where the camera looks. Lights are
   * dim and unlit at the top of the page so the opening matches the poster, then glow more as
   * the camera comes to each one.
   */
  update(progress: number, elapsed: number, focus: Vector3): void;
  dispose(): void;
}

/** A teardrop flame: bright core, warm edge, pointed tip. */
function createFlameTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const gradient = g.createRadialGradient(32, 84, 2, 32, 84, 40);
    gradient.addColorStop(0, "rgba(255,248,224,1)");
    gradient.addColorStop(0.35, "rgba(255,214,140,0.95)");
    gradient.addColorStop(1, "rgba(234,159,74,0)");
    g.fillStyle = gradient;
    g.beginPath();
    g.moveTo(32, 6);
    g.bezierCurveTo(52, 40, 58, 74, 32, 118);
    g.bezierCurveTo(6, 74, 12, 40, 32, 6);
    g.fill();
  }
  return new CanvasTexture(canvas);
}

const FLAME_SIZE = { width: 0.36, height: 0.72 };
const HALO_SIZE = 3.2;
const POOL_SIZE = 5;
const CANDLE_HEIGHT = 0.5;

/**
 * Seven candle-like lights on a ring around the pile. Each is a flame, a soft halo and a pool of
 * warm light on the ground. One real point light follows the camera's focus, so only the light
 * being passed actually lights the straw and ground.
 */
export function createLights(): Lights {
  const dot = createSoftDot();
  const flameTexture = createFlameTexture();
  const poolGeometry = new PlaneGeometry(POOL_SIZE, POOL_SIZE);
  const candleGeometry = new CylinderGeometry(0.055, 0.07, CANDLE_HEIGHT, 12);
  const object = new Group();

  const additive = {
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    fog: false,
  } as const;

  const lights = Array.from({ length: LIGHT_COUNT }, (_, index) => {
    const position = lightPosition(index);

    const flame = new Sprite(new SpriteMaterial({ map: flameTexture, ...additive }));
    flame.scale.set(FLAME_SIZE.width, FLAME_SIZE.height, 1);
    flame.position.set(position.x, CANDLE_HEIGHT + FLAME_SIZE.height * 0.4, position.z);

    const candle = new Mesh(
      candleGeometry,
      new MeshBasicMaterial({ color: SCENE_COLORS.ember, transparent: true }),
    );
    candle.position.set(position.x, CANDLE_HEIGHT / 2, position.z);
    candle.material.color.multiplyScalar(0.6);

    const halo = new Sprite(
      new SpriteMaterial({ map: dot, color: SCENE_COLORS.ember, ...additive }),
    );
    halo.scale.set(HALO_SIZE, HALO_SIZE, 1);
    halo.position.set(position.x, CANDLE_HEIGHT + 0.2, position.z);

    const pool = new Mesh(
      poolGeometry,
      new MeshBasicMaterial({ map: dot, color: SCENE_COLORS.ember, ...additive }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(position.x, 0.03, position.z);

    object.add(pool, candle, halo, flame);
    return { flame, halo, pool, candle, phase: index * 1.7 + 0.4 };
  });

  // One real light, parked on whatever the camera is looking at.
  const lamp = new PointLight(SCENE_COLORS.ember, 0, 9, 1.6);
  object.add(lamp);

  return {
    object,
    update(progress, elapsed, focus) {
      // Lights wake up as the page starts to scroll.
      const reveal = smoothstep(0.015, 0.1, progress);
      let nearest = 0;
      for (const [index, light] of lights.entries()) {
        const distance = Math.abs(progress - lightProgress(index));
        const near = 1 - smoothstep(0, 0.13, distance);
        nearest = Math.max(nearest, near);
        const flicker =
          1 +
          0.07 * Math.sin(elapsed * 6.1 + light.phase) +
          0.04 * Math.sin(elapsed * 11.3 + light.phase * 2);
        const strength = reveal * lerp(0.3, 1, near);

        light.flame.material.opacity = clamp(strength * 1.1, 0, 1);
        light.flame.scale.set(
          FLAME_SIZE.width * (0.9 + 0.1 * flicker) * lerp(0.8, 1.2, near),
          FLAME_SIZE.height * flicker * lerp(0.8, 1.2, near),
          1,
        );
        light.halo.material.opacity = clamp(strength * 0.9 * flicker, 0, 1);
        light.halo.scale.setScalar(HALO_SIZE * lerp(0.8, 1.25, near) * (0.95 + 0.05 * flicker));
        light.candle.material.opacity = clamp(reveal * lerp(0.35, 0.9, near), 0, 1);
        light.pool.material.opacity = clamp(strength * 0.7 * flicker, 0, 1);
      }

      lamp.position.set(focus.x, LIGHT_HEIGHT + 0.5, focus.z);
      lamp.intensity = reveal * nearest * 2.4;
    },
    dispose() {
      dot.dispose();
      flameTexture.dispose();
      poolGeometry.dispose();
      candleGeometry.dispose();
      for (const light of lights) {
        light.flame.material.dispose();
        light.halo.material.dispose();
        light.pool.material.dispose();
        light.candle.material.dispose();
      }
    },
  };
}
