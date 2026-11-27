import type { Rng } from "@shared/rng";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, PointsMaterial } from "three";
import { createSoftDot } from "../ambient/soft-dot";

const MAX = 120;

export interface Puffs {
  points: Points;
  /** A faint puff of dust where a straw landed. */
  emit(x: number, y: number, z: number, count: number): void;
  update(dt: number): void;
  /** Clears every puff, so none hang in the air while the scene is paused. */
  clear(): void;
  dispose(): void;
}

/** Small, faint clouds of warm dust that rise and fade where straws land. */
export function createPuffs(rng: Rng): Puffs {
  const positions = new Float32Array(MAX * 3);
  const colors = new Float32Array(MAX * 3);
  const life = new Float32Array(MAX);
  const span = new Float32Array(MAX);
  const bright = new Float32Array(MAX);
  const velocity = new Float32Array(MAX * 3);
  for (let i = 0; i < MAX; i++) positions[i * 3 + 1] = -10;

  const geometry = new BufferGeometry();
  const positionAttribute = new BufferAttribute(positions, 3);
  const colorAttribute = new BufferAttribute(colors, 3);
  geometry.setAttribute("position", positionAttribute);
  geometry.setAttribute("color", colorAttribute);
  const texture = createSoftDot();
  const material = new PointsMaterial({
    map: texture,
    size: 0.22,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;

  let next = 0;

  return {
    points,
    emit(x, y, z, count) {
      for (let n = 0; n < count; n++) {
        const i = next;
        next = (next + 1) % MAX;
        const angle = rng.range(0, Math.PI * 2);
        const speed = rng.range(0.05, 0.2);
        life[i] = span[i] = rng.range(1.2, 2.4);
        bright[i] = rng.range(0.05, 0.1);
        velocity[i * 3] = Math.cos(angle) * speed;
        velocity[i * 3 + 1] = rng.range(0.04, 0.14);
        velocity[i * 3 + 2] = Math.sin(angle) * speed;
        positions[i * 3] = x + rng.range(-0.05, 0.05);
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z + rng.range(-0.05, 0.05);
      }
    },
    update(dt) {
      for (let i = 0; i < MAX; i++) {
        const remaining = life[i] ?? 0;
        if (remaining <= 0) {
          colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = 0;
          continue;
        }
        life[i] = remaining - dt;
        const u = Math.max(0, remaining / (span[i] ?? 1));
        const fade = u * (1 - u) * 4 * (bright[i] ?? 0);
        positions[i * 3] = (positions[i * 3] ?? 0) + (velocity[i * 3] ?? 0) * dt;
        positions[i * 3 + 1] = (positions[i * 3 + 1] ?? 0) + (velocity[i * 3 + 1] ?? 0) * dt;
        positions[i * 3 + 2] = (positions[i * 3 + 2] ?? 0) + (velocity[i * 3 + 2] ?? 0) * dt;
        velocity[i * 3] = (velocity[i * 3] ?? 0) * 0.97;
        velocity[i * 3 + 2] = (velocity[i * 3 + 2] ?? 0) * 0.97;
        colors[i * 3] = fade;
        colors[i * 3 + 1] = fade * 0.88;
        colors[i * 3 + 2] = fade * 0.7;
      }
      positionAttribute.needsUpdate = true;
      colorAttribute.needsUpdate = true;
    },
    clear() {
      life.fill(0);
      colors.fill(0);
      colorAttribute.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
