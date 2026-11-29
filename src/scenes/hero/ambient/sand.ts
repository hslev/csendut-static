import type { Rng } from "@shared/rng";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, PointsMaterial } from "three";
import type { Terrain } from "../ground/terrain";
import { createSoftDot } from "./soft-dot";

const MAX = 420;
/** The grains live in a box around the heap and wrap at its edges, so the wind never runs out. */
const REACH = 11;
/** How high the loftiest dust rises before it settles. */
const CEILING = 1.1;

export interface Sand {
  points: Points;
  /** 0..1 share of the full count. */
  setDensity(density: number): void;
  update(dt: number, elapsed: number): void;
  dispose(): void;
}

/**
 * Sand and dust the wind carries along the ground. Most grains skip along it in short, low hops, as
 * sand does, and some finer dust hangs a little higher and drifts up and across, turning as it
 * goes. The wind itself comes in slow, soft gusts. Everything is slow, so it stays calm.
 */
export function createSand(rng: Rng, terrain: Terrain): Sand {
  const positions = new Float32Array(MAX * 3);
  const colors = new Float32Array(MAX * 3);
  const speed = new Float32Array(MAX);
  const phase = new Float32Array(MAX);
  /** 0 for a grain that hops along the ground, 1 for dust that hangs in the air. */
  const loft = new Float32Array(MAX);
  const base = new Float32Array(MAX);
  for (let i = 0; i < MAX; i++) {
    positions[i * 3] = rng.range(-REACH, REACH);
    positions[i * 3 + 2] = rng.range(-REACH, REACH);
    const lofted = rng.next() < 0.35;
    loft[i] = lofted ? 1 : 0;
    base[i] = lofted ? rng.range(0.15, CEILING) : 0;
    speed[i] = lofted ? rng.range(0.06, 0.16) : rng.range(0.1, 0.3);
    phase[i] = rng.range(0, Math.PI * 2);
    // Pale sand and dust, dim, so a grain is a glint and never a lamp.
    const b = lofted ? rng.range(0.16, 0.4) : rng.range(0.3, 0.75);
    colors[i * 3] = b;
    colors[i * 3 + 1] = b * 0.82;
    colors[i * 3 + 2] = b * 0.58;
  }
  const geometry = new BufferGeometry();
  const positionAttribute = new BufferAttribute(positions, 3);
  geometry.setAttribute("position", positionAttribute);
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.setDrawRange(0, MAX);
  const texture = createSoftDot();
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

  return {
    points,
    setDensity(density) {
      geometry.setDrawRange(0, Math.max(1, Math.round(MAX * density)));
    },
    update(dt, elapsed) {
      // Gusts: the whole wind swells and eases over many seconds.
      // The sand follows the wind as it slowly turns.
      const wind = terrain.wind();
      const windX = Math.cos(wind);
      const windZ = Math.sin(wind);
      const gust = 0.75 + 0.25 * Math.sin(elapsed * 0.31) + 0.15 * Math.sin(elapsed * 0.83 + 1.9);
      for (let i = 0; i < MAX; i++) {
        const p = phase[i] ?? 0;
        const along = (speed[i] ?? 0.2) * gust * dt;
        let x = (positions[i * 3] ?? 0) + windX * along;
        let z = (positions[i * 3 + 2] ?? 0) + windZ * along;
        // A little turning across the wind, so no two follow the same line.
        x += Math.sin(elapsed * 0.4 + p) * 0.03 * dt;
        z += Math.cos(elapsed * 0.35 + p * 1.3) * 0.03 * dt;
        if (x > REACH) x -= 2 * REACH;
        else if (x < -REACH) x += 2 * REACH;
        if (z > REACH) z -= 2 * REACH;
        else if (z < -REACH) z += 2 * REACH;
        const hop = Math.abs(Math.sin(elapsed * 1.3 * (0.6 + (speed[i] ?? 0.2)) + p));
        const lofted = loft[i] ?? 0;
        // Grains hop a hand's width off the ground. Dust bobs about its height.
        const height =
          lofted > 0
            ? (base[i] ?? 0.4) + Math.sin(elapsed * 0.25 + p) * 0.08
            : 0.015 + hop * hop * 0.11;
        positions[i * 3] = x;
        positions[i * 3 + 1] = terrain.height(x, z) + height;
        positions[i * 3 + 2] = z;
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
