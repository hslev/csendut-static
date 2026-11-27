import { clamp, smoothstep } from "@shared/math";
import type { Rng } from "@shared/rng";

/** One straw's resting pose. Angles in radians; length and radius in scene units. */
export interface StrawPiece {
  x: number;
  y: number;
  z: number;
  /** Heading in the ground plane. */
  yaw: number;
  /** Tilt out of the ground plane. */
  pitch: number;
  /** Spin around its own axis. */
  roll: number;
  length: number;
  radius: number;
  /** 0 deep inside the pile, 1 on top: used to fake ambient occlusion. */
  exposure: number;
  /** Which stem geometry variant to use. */
  variant: number;
}

export interface PileOptions {
  /** Full-size stems in the pile body and tail. */
  stems: number;
  /** Tiny loose pieces scattered around it. */
  chaff: number;
  /** Number of stem geometry variants to choose from. */
  variants: number;
}

/**
 * What the pile shows the falling layer: where the heap is, and how a straw comes to rest on it.
 * A redesigned pile only has to keep this interface. None of these change the pile.
 */
export interface PileSurface {
  /** Height of the heap's surface at a point. */
  height(x: number, z: number): number;
  /** A random point over the heap for a straw to fall toward. */
  target(rng: Rng): { x: number; z: number };
  /** A random straw size drawn from the same mix as the pile's stems. */
  size(rng: Rng): { length: number; radius: number };
  /** The pose of a straw that lands at `target` and rests on top of what is already there. */
  lay(
    rng: Rng,
    target: { x: number; z: number },
    size: { length: number; radius: number },
    variant: number,
  ): StrawPiece;
}

export interface SettledPile {
  pieces: StrawPiece[];
  surface: PileSurface;
}

const HALF = 3.6;
const RES = 160;
const CELL = (2 * HALF) / RES;
const PEAK = 1.6;
const RADIUS = 1.85;
/** Direction (radians, 0 = +x) the pile spills toward, like the loose straws on the poster. */
const SPILL = 0.28;

/**
 * Drops straws one at a time onto a height field, so the pile forms by settling instead of being
 * placed as a mound. Each stem rests on the highest thing under it, tilts with the slope, and a
 * few lean into the heap. A share of stems and chaff trail off in the spill direction.
 * Same seed in, same pile out.
 */
export function settlePile(rng: Rng, options: PileOptions): SettledPile {
  const field = new Float32Array(RES * RES);

  const index = (x: number, z: number): number => {
    const i = Math.floor((x + HALF) / CELL);
    const k = Math.floor((z + HALF) / CELL);
    return i < 0 || k < 0 || i >= RES || k >= RES ? -1 : k * RES + i;
  };
  const heightAt = (x: number, z: number): number => {
    const k = index(x, z);
    return k < 0 ? 0 : (field[k] ?? 0);
  };

  // An irregular outline so the pile is not a circle.
  const lobes = [rng.range(0, 6.28), rng.range(0, 6.28), rng.range(0, 6.28), rng.range(0, 6.28)];
  const outline = (angle: number): number =>
    RADIUS *
    (1 +
      0.17 * Math.sin(angle + (lobes[0] ?? 0)) +
      0.12 * Math.sin(2 * angle + (lobes[1] ?? 0)) +
      0.07 * Math.sin(3 * angle + (lobes[2] ?? 0)) +
      0.04 * Math.sin(5 * angle + (lobes[3] ?? 0)));

  // The heap's shape: tall in the middle, rounding to nothing at the edge.
  const cap = (x: number, z: number): number => {
    const u = Math.hypot(x, z) / outline(Math.atan2(z, x));
    if (u >= 1.15) return 0.02;
    return Math.max(0.02, PEAK * (1 - u * u) ** 0.8 + (u > 0.8 ? 0.03 * (1.15 - u) : 0));
  };

  const stemSize = (r: Rng = rng): { length: number; radius: number } => {
    const roll = r.next();
    const length =
      roll < 0.5
        ? r.range(0.2, 0.46)
        : roll < 0.85
          ? r.range(0.46, 0.78)
          : roll < 0.97
            ? r.range(0.78, 1.15)
            : r.range(1.15, 1.55);
    return { length, radius: 0.0125 + 0.008 * Math.sqrt(length) + r.range(-0.002, 0.002) };
  };

  const heading = (r: Rng = rng): number =>
    r.next() < 0.5 ? r.range(0, Math.PI * 2) : SPILL + r.gauss() * 0.75;

  const bodyTarget = (r: Rng = rng): { x: number; z: number } => {
    for (let i = 0; i < 40; i++) {
      const angle = r.range(0, Math.PI * 2);
      const radius = outline(angle) * r.next() ** 0.7;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (r.next() * PEAK < cap(x, z) + 0.06) return { x, z };
    }
    return { x: r.gauss() * 0.4, z: r.gauss() * 0.4 };
  };

  const tailTarget = (): { x: number; z: number } => {
    const angle = SPILL + rng.gauss() * 0.45;
    const distance = RADIUS * (0.85 + -Math.log(1 - rng.next() * 0.97) * 0.32);
    return { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance };
  };

  const chaffTarget = (): { x: number; z: number } => {
    const angle = rng.range(0, Math.PI * 2);
    const distance = outline(angle) * (0.55 + rng.next() ** 1.5 * 1.1);
    return { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance };
  };

  const pieces: StrawPiece[] = [];

  const drop = (
    target: { x: number; z: number },
    size: { length: number; radius: number },
    allowLean: boolean,
  ): boolean => {
    let { x, z } = target;
    const { length, radius } = size;
    const yaw = heading();
    const cx = Math.cos(yaw);
    const cz = Math.sin(yaw);
    const samples = Math.max(3, Math.ceil(length / CELL));

    for (let attempt = 0; attempt < 28; attempt++) {
      const h0 = heightAt(x - (cx * length) / 2, z - (cz * length) / 2);
      const h1 = heightAt(x + (cx * length) / 2, z + (cz * length) / 2);

      // Tilt follows the surface under the stem, damped, with a little wobble.
      const rise = clamp((h1 - h0) * 0.85 + rng.range(-0.06, 0.06), -0.55 * length, 0.55 * length);

      // Sit on the highest point under the stem.
      let middle = 0;
      for (let s = 0; s <= samples; s++) {
        const t = s / samples;
        const px = x + cx * length * (t - 0.5);
        const pz = z + cz * length * (t - 0.5);
        middle = Math.max(middle, heightAt(px, pz) + radius - (t - 0.5) * rise);
      }

      const fits = middle <= cap(x, z) + rng.range(-0.02, 0.1);
      if (!fits) {
        // Roll downhill: nudge toward the pile's edge and try again. A straw that finds no
        // resting place after many nudges simply falls off and is not added.
        const away = Math.atan2(z, x) + rng.range(-0.9, 0.9);
        const step = rng.range(0.01, 0.05);
        x += Math.cos(away) * step;
        z += Math.sin(away) * step;
        continue;
      }

      let pitch = Math.atan2(rise, length);
      let y = middle;
      if (allowLean && middle > 0.14 && rng.next() < (length > 0.3 ? 0.3 : 0.12)) {
        // Some straws stick into the heap at a steep angle. Their tip may poke out of the
        // heap's surface only a little, so leaners never become spikes that others pile onto.
        const headroom = cap(x, z) + 0.28 - middle;
        if (headroom > 0.05) {
          const maxSin = clamp((2 * headroom) / length, 0, 0.95);
          const sin = rng.range(0.4, 1) * maxSin;
          pitch = (rng.next() < 0.5 ? -1 : 1) * Math.asin(sin);
          y = Math.max(middle, 0.5 * length * sin);
        }
      }

      // Record the stem in the height field so the next ones rest on it.
      const horizontal = length * Math.cos(pitch);
      const vertical = length * Math.sin(pitch);
      for (let s = 0; s <= samples; s++) {
        const t = s / samples - 0.5;
        const k = index(x + cx * horizontal * t, z + cz * horizontal * t);
        const top = y + vertical * t + radius * 0.85;
        if (k >= 0 && (field[k] ?? 0) < top) field[k] = top;
      }

      pieces.push({
        x,
        y,
        z,
        yaw,
        pitch,
        roll: rng.range(0, Math.PI * 2),
        length,
        radius,
        exposure: smoothstep(0, PEAK * 0.85, y),
        variant: pieces.length % options.variants,
      });
      return true;
    }
    return false;
  };

  // Keep dropping until the target is placed. A straw that finds no spot is lost, so allow a
  // bounded number of extra attempts instead of looping forever on a full heap.
  const fill = (target: number, attemptFactor: number, next: () => boolean): void => {
    let placed = 0;
    for (let attempts = 0; placed < target && attempts < target * attemptFactor; attempts++) {
      if (next()) placed++;
    }
  };

  const tail = Math.round(options.stems * 0.07);
  fill(options.stems - tail, 4, () => drop(bodyTarget(), stemSize(), true));
  fill(tail, 4, () => drop(tailTarget(), stemSize(), false));
  fill(options.chaff, 4, () => {
    const length = rng.range(0.03, 0.16);
    return drop(chaffTarget(), { length, radius: rng.range(0.005, 0.011) }, false);
  });

  /*
   * The surface a landing straw settles into. The raw field is the envelope of every stem, with
   * thin spikes where leaning stems poke up, and a straw laid on those would bridge between a few
   * high tips and float. Blending each cell's local average with its nearby maximum smooths the
   * spikes away while keeping the heap's shape.
   */
  const rest = new Float32Array(RES * RES);
  for (let k = 0; k < RES; k++) {
    for (let i = 0; i < RES; i++) {
      let sum = 0;
      let count = 0;
      let peak = 0;
      for (let dk = -2; dk <= 2; dk++) {
        for (let di = -2; di <= 2; di++) {
          const ii = i + di;
          const kk = k + dk;
          if (ii < 0 || kk < 0 || ii >= RES || kk >= RES) continue;
          const h = field[kk * RES + ii] ?? 0;
          sum += h;
          count++;
          if (Math.abs(di) <= 1 && Math.abs(dk) <= 1) peak = Math.max(peak, h);
        }
      }
      rest[k * RES + i] = 0.6 * (sum / count) + 0.4 * peak;
    }
  }

  /** The rest surface, sampled smoothly between cells. */
  const restAt = (x: number, z: number): number => {
    const fx = (x + HALF) / CELL - 0.5;
    const fz = (z + HALF) / CELL - 0.5;
    const i = Math.floor(fx);
    const k = Math.floor(fz);
    const tx = fx - i;
    const tz = fz - k;
    const at = (ii: number, kk: number): number =>
      ii < 0 || kk < 0 || ii >= RES || kk >= RES ? 0 : (rest[kk * RES + ii] ?? 0);
    const top = at(i, k) + (at(i + 1, k) - at(i, k)) * tx;
    const bottom = at(i, k + 1) + (at(i + 1, k + 1) - at(i, k + 1)) * tx;
    return top + (bottom - top) * tz;
  };

  /**
   * One straw settled into the heap at (x, z): tilted to the best fit of the surface along its
   * whole length, and sunk a little into the straw beneath, the way loose straw nestles in.
   */
  const poseAt = (
    r: Rng,
    x: number,
    z: number,
    size: { length: number; radius: number },
    variant: number,
  ): StrawPiece => {
    const { length, radius } = size;
    const yaw = heading(r);
    const cx = Math.cos(yaw);
    const cz = Math.sin(yaw);
    const samples = Math.max(4, Math.ceil(length / CELL));
    const along: number[] = [];
    const heights: number[] = [];
    for (let s = 0; s <= samples; s++) {
      const t = s / samples - 0.5;
      along.push(t);
      heights.push(restAt(x + cx * length * t, z + cz * length * t));
    }
    const mean = heights.reduce((sum, h) => sum + h, 0) / heights.length;
    let slope = 0;
    let spread = 0;
    for (const [s, t] of along.entries()) {
      slope += t * ((heights[s] ?? mean) - mean);
      spread += t * t;
    }
    const rise = clamp(slope / spread + r.range(-0.03, 0.03), -0.6 * length, 0.6 * length);
    // Rest on the upper part of what lies under the stem, not on its single highest point.
    const above = heights.map((h, s) => h - (along[s] ?? 0) * rise).sort((a, b) => a - b);
    const seat = above[Math.floor(above.length * 0.7)] ?? mean;
    const y = seat + radius * 0.35;
    return {
      x,
      y,
      z,
      yaw,
      pitch: Math.atan2(rise, length),
      roll: r.range(0, Math.PI * 2),
      length,
      radius,
      exposure: smoothstep(0, PEAK * 0.85, y),
      variant,
    };
  };

  /**
   * Lays one straw on the finished heap without recording it, so the heap never grows. A straw
   * that would stick out above the heap's outline rolls downhill, as in the pile itself, so the
   * silhouette stays the same however many have landed.
   */
  const lay: PileSurface["lay"] = (r, target, size, variant) => {
    let { x, z } = target;
    let piece = poseAt(r, x, z, size, variant);
    for (let attempt = 0; attempt < 16 && piece.y > cap(x, z) + 0.1; attempt++) {
      const away = Math.atan2(z, x) + r.range(-0.9, 0.9);
      const step = r.range(0.03, 0.12);
      x += Math.cos(away) * step;
      z += Math.sin(away) * step;
      piece = poseAt(r, x, z, size, variant);
    }
    return piece;
  };

  return {
    pieces,
    surface: { height: restAt, target: bodyTarget, size: stemSize, lay },
  };
}
