import type { Rng } from "@shared/rng";

/**
 * Smooth value noise: a lattice of random values, smoothly interpolated. The lattice wraps every
 * `period` cells, so it tiles when sampled over exactly that many.
 */
export function valueNoise(rng: Rng, period: number): (x: number, y: number) => number {
  const lattice = new Float32Array(period * period);
  for (let i = 0; i < lattice.length; i++) lattice[i] = rng.next();
  return (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % period) + period) % period;
    const y0 = ((iy % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const a = lattice[y0 * period + x0] ?? 0;
    const b = lattice[y0 * period + x1] ?? 0;
    const c = lattice[y1 * period + x0] ?? 0;
    const d = lattice[y1 * period + x1] ?? 0;
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
