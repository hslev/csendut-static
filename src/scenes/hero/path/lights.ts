import { clamp, lerp, smoothstep } from "@shared/math";
import {
  AdditiveBlending,
  CanvasTexture,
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

const HALO_SIZE = 1.8;
const POOL_SIZE = 3.4;
/** Height of each glow above the ground. */
const HALO_HEIGHT = 0.7;
/** Amber at low opacity. Strong or pale glow looks neon or grey on the brown ground. */
const GLOW_COLOR = 0xffb25e;
/**
 * Seven lights on a ring around the pile. Each is a soft halo and a pool of warm light on the
 * ground. One real point light follows the camera's focus, so only the light
 * being passed actually lights the straw and ground.
 */
export function createLights(): Lights {
  const dot = createGlowTexture();
  const poolGeometry = new PlaneGeometry(POOL_SIZE, POOL_SIZE);
  const object = new Group();

  const additive = {
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    fog: false,
  } as const;

  const lights = Array.from({ length: LIGHT_COUNT }, (_, index) => {
    const position = lightPosition(index);

    const halo = new Sprite(new SpriteMaterial({ map: dot, color: GLOW_COLOR, ...additive }));
    halo.scale.set(HALO_SIZE, HALO_SIZE, 1);
    halo.position.set(position.x, HALO_HEIGHT, position.z);

    const pool = new Mesh(
      poolGeometry,
      new MeshBasicMaterial({ map: dot, color: GLOW_COLOR, ...additive }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(position.x, 0.03, position.z);

    object.add(pool, halo);
    return { halo, pool, phase: index * 1.7 + 0.4 };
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

        light.halo.material.opacity = clamp(strength * 0.55 * flicker, 0, 1);
        light.halo.scale.setScalar(HALO_SIZE * lerp(0.8, 1.25, near) * (0.95 + 0.05 * flicker));
        light.pool.material.opacity = clamp(strength * 0.3 * flicker, 0, 1);
      }

      lamp.position.set(focus.x, LIGHT_HEIGHT + 0.5, focus.z);
      lamp.intensity = reveal * nearest * 1.5;
    },
    dispose() {
      dot.dispose();
      poolGeometry.dispose();
      for (const light of lights) {
        light.halo.material.dispose();
        light.pool.material.dispose();
      }
    },
  };
}
