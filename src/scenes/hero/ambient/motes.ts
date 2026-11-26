import type { Rng } from "@shared/rng";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Points,
  PointsMaterial,
} from "three";

const MAX = 260;

export interface Motes {
  points: Points;
  /** 0..1 share of the full count. */
  setDensity(density: number): void;
  update(dt: number, elapsed: number): void;
  dispose(): void;
}

function softDot(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  if (g) {
    const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.35)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
}

/** Dust drifting in the light: tiny warm points that move on slow, individual paths. */
export function createMotes(rng: Rng): Motes {
  const positions = new Float32Array(MAX * 3);
  const colors = new Float32Array(MAX * 3);
  const phase = new Float32Array(MAX);
  for (let i = 0; i < MAX; i++) {
    positions[i * 3] = rng.range(-7, 7);
    positions[i * 3 + 1] = rng.range(0, 6);
    positions[i * 3 + 2] = rng.range(-5, 6);
    const b = rng.range(0.15, 0.55);
    colors[i * 3] = b;
    colors[i * 3 + 1] = b * 0.78;
    colors[i * 3 + 2] = b * 0.5;
    phase[i] = rng.range(0, 6.28);
  }
  const geometry = new BufferGeometry();
  const positionAttribute = new BufferAttribute(positions, 3);
  geometry.setAttribute("position", positionAttribute);
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  const texture = softDot();
  const material = new PointsMaterial({
    map: texture,
    size: 0.07,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  geometry.setDrawRange(0, MAX);

  return {
    points,
    setDensity(density) {
      geometry.setDrawRange(0, Math.max(1, Math.round(MAX * density)));
    },
    update(dt, elapsed) {
      for (let i = 0; i < MAX; i++) {
        const p = phase[i] ?? 0;
        positions[i * 3] = (positions[i * 3] ?? 0) + Math.sin(elapsed * 0.2 + p) * 0.05 * dt;
        positions[i * 3 + 1] =
          (positions[i * 3 + 1] ?? 0) + (Math.cos(elapsed * 0.15 + p) * 0.03 + 0.012) * dt;
        positions[i * 3 + 2] =
          (positions[i * 3 + 2] ?? 0) + Math.cos(elapsed * 0.18 + p * 2) * 0.04 * dt;
        if ((positions[i * 3 + 1] ?? 0) > 6) positions[i * 3 + 1] = 0;
      }
      positionAttribute.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
