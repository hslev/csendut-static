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

/** A candle flame: round and bright at the bottom, narrowing to a tip at the top. */
function createFlameTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    // Pale and hot at the base, amber toward the tip.
    const gradient = g.createLinearGradient(0, 4, 0, 124);
    gradient.addColorStop(0, "rgba(255,140,40,0.6)");
    gradient.addColorStop(0.3, "rgba(255,175,60,0.95)");
    gradient.addColorStop(0.65, "rgba(255,214,110,1)");
    gradient.addColorStop(1, "rgba(255,240,180,1)");
    g.shadowColor = "rgba(255,170,70,0.9)";
    g.shadowBlur = 6;
    g.fillStyle = gradient;
    g.beginPath();
    g.moveTo(32, 4);
    g.bezierCurveTo(37, 36, 51, 66, 50, 92);
    g.bezierCurveTo(49, 114, 41, 124, 32, 124);
    g.bezierCurveTo(23, 124, 15, 114, 14, 92);
    g.bezierCurveTo(13, 66, 27, 36, 32, 4);
    g.fill();
  }
  return new CanvasTexture(canvas);
}

/** A tight glow that falls off fast, like light close to a small flame. */
function createGlowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255,255,255,0.9)");
    gradient.addColorStop(0.12, "rgba(255,255,255,0.4)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.1)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

const FLAME_SIZE = { width: 0.36, height: 0.72 };
const HALO_SIZE = 1.8;
const POOL_SIZE = 3.4;
const CANDLE_HEIGHT = 0.5;
/** Amber at low opacity. Strong or pale glow looks neon or grey on the brown ground. */
const GLOW_COLOR = 0xffb25e;
/** Wax, dimmed so it sits in the dusk rather than glowing. */
const WAX_COLOR = 0xa8906a;

/**
 * Seven candle-like lights on a ring around the pile. Each is a flame, a soft halo and a pool of
 * warm light on the ground. One real point light follows the camera's focus, so only the light
 * being passed actually lights the straw and ground.
 */
export function createLights(): Lights {
  const dot = createGlowTexture();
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
      new MeshBasicMaterial({ color: WAX_COLOR, transparent: true }),
    );
    candle.position.set(position.x, CANDLE_HEIGHT / 2, position.z);

    const halo = new Sprite(new SpriteMaterial({ map: dot, color: GLOW_COLOR, ...additive }));
    halo.scale.set(HALO_SIZE, HALO_SIZE, 1);
    halo.position.set(position.x, CANDLE_HEIGHT + 0.2, position.z);

    const pool = new Mesh(
      poolGeometry,
      new MeshBasicMaterial({ map: dot, color: GLOW_COLOR, ...additive }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(position.x, 0.03, position.z);

    object.add(pool, candle, halo, flame);
    return { flame, halo, pool, candle, phase: index * 1.7 + 0.4 };
  });

  // One real light, parked on whatever the camera is looking at.
  const lamp = new PointLight(GLOW_COLOR, 0, 8, 1.8);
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
        const strength = reveal * lerp(0.55, 1, near);

        light.flame.material.opacity = clamp(strength * 1.1, 0, 1);
        light.flame.scale.set(
          FLAME_SIZE.width * (0.9 + 0.1 * flicker) * lerp(0.8, 1.2, near),
          FLAME_SIZE.height * flicker * lerp(0.8, 1.2, near),
          1,
        );
        light.halo.material.opacity = clamp(strength * 0.55 * flicker, 0, 1);
        light.halo.scale.setScalar(HALO_SIZE * lerp(0.8, 1.25, near) * (0.95 + 0.05 * flicker));
        light.candle.material.opacity = clamp(reveal * lerp(0.35, 0.9, near), 0, 1);
        light.pool.material.opacity = clamp(strength * 0.3 * flicker, 0, 1);
      }

      lamp.position.set(focus.x, LIGHT_HEIGHT + 0.5, focus.z);
      lamp.intensity = reveal * nearest * 1.5;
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
