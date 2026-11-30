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
  /** Stems laid last over the settled heap, thickening the layers that are seen. */
  skin: number;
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
  /**
   * The pose of a straw that lands at `target` and rests on top of what is already there. It
   * keeps the heading it fell with, as it lies down along it.
   */
  lay(
    rng: Rng,
    target: { x: number; z: number },
    size: { length: number; radius: number },
    variant: number,
    yaw: number,
  ): StrawPiece;
}

export interface SettledPile {
  pieces: StrawPiece[];
  surface: PileSurface;
  /**
   * Height of the heap's solid core at a point: the packed straw a few layers under the surface,
   * which nothing is seen through. It sinks below the ground under the skirt and beyond.
   */
  core(x: number, z: number): number;
  /** Whether a stem lies wholly inside the core, where it can never be seen. */
  buried(piece: StrawPiece): boolean;
}

/** How far under the heap's surface its core lies: about four stems deep. */
export const CORE_DEPTH = 0.14;

const HALF = 3.6;
const RES = 160;
const CELL = (2 * HALF) / RES;
/** Loose straw interlocks, so a heap holds a slope of about 42 degrees and no steeper. */
const REPOSE = Math.tan((42 * Math.PI) / 180);
/** Rounds the apex of the cone, so the top is not a point. */
const ROUND = 0.55;
/** Rounding the top lowers the heap, so the cone is stretched back up a little. */
const GAIN = 1.2;
const PEAK = GAIN * REPOSE * 1.85 * (Math.sqrt(1 + ROUND * ROUND) - ROUND);
const RADIUS = 1.85;
/**
 * How far a stem's ends may hang in the air above what is under it, and how much more for a long
 * one. Straw is limp: a stem laid over a peak droops until its ends touch. The heap is built
 * from stems that bridge each other, so it allows a good deal. A stem that lands on the finished
 * heap is seen, and is allowed little.
 */
const BUILD_HOVER = 0.6;
const BUILD_HOVER_PER_LENGTH = 0.5;
const LAND_HOVER = 0.2;
const LAND_HOVER_PER_LENGTH = 0.15;
/**
 * The longest stem that can lie at a height. A long stem laid on the top of a heap does not stay
 * there: it bends over the sides and slides down, so the high places hold short stems and the
 * long ones lie low.
 */
const longestAt = (height: number): number => 0.45 + 1.1 * (1 - smoothstep(0.35, 1.1, height));
/** How far either side of a point the heap's slope is measured when a straw lands on it. */
const SLOPE_SPAN = 0.08;
/**
 * How far around a point the heap is averaged, and how far proud of that average a stem may rest.
 * Near the crown, where the dome is almost level, they keep stems from building a second summit.
 */
const LEVEL_SPAN = 0.3;
const LEVEL_PROUD = 0.05;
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
  // Broad, soft swells and hollows, so the heap is lumpy as a heap thrown by the forkful is, and
  // not a clean cone. They are gentle enough that no slope passes the angle of repose by much.
  // They die away toward the crown: there the heap is nearly level, so a swell would stand up as
  // a second summit, and a haystack has one rounded top.
  const lumps = [rng.range(0, 6.28), rng.range(0, 6.28), rng.range(0, 6.28)];
  const lumpy = (x: number, z: number, u: number): number =>
    1 +
    smoothstep(0.2, 0.7, u) *
      (0.06 * Math.sin(1.3 * x + (lumps[0] ?? 0)) * Math.cos(1.1 * z + (lumps[1] ?? 0)) +
        0.04 * Math.sin(2.1 * x - 1.7 * z + (lumps[2] ?? 0)));
  const outline = (angle: number): number =>
    RADIUS *
    (1 +
      0.17 * Math.sin(angle + (lobes[0] ?? 0)) +
      0.12 * Math.sin(2 * angle + (lobes[1] ?? 0)) +
      0.07 * Math.sin(3 * angle + (lobes[2] ?? 0)) +
      0.04 * Math.sin(5 * angle + (lobes[3] ?? 0)));

  // The heap's shape: a cone at the angle of repose with a rounded top. Straw that would
  // stand steeper slides down, so no slope of the heap exceeds that angle.
  const cap = (x: number, z: number): number => {
    const reach = outline(Math.atan2(z, x));
    const u = Math.hypot(x, z) / reach;
    const cone = Math.sqrt(1 + ROUND * ROUND) - Math.sqrt(u * u + ROUND * ROUND);
    return Math.max(0.02, GAIN * REPOSE * reach * cone * lumpy(x, z, u));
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
    // A stem is as thick however long a piece of it is, and a few are coarse.
    const coarse = r.next() < 0.08 ? r.range(0.004, 0.008) : 0;
    return { length, radius: 0.0165 + r.range(-0.003, 0.003) + coarse };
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
    yaw: number = heading(),
  ): boolean => {
    let { x, z } = target;
    const { length, radius } = size;
    const cx = Math.cos(yaw);
    const cz = Math.sin(yaw);
    const samples = Math.max(3, Math.ceil(length / CELL));

    for (let attempt = 0; attempt < 28; attempt++) {
      const h0 = heightAt(x - (cx * length) / 2, z - (cz * length) / 2);
      const h1 = heightAt(x + (cx * length) / 2, z + (cz * length) / 2);

      // Tilt follows the surface under the stem, damped, with a little wobble.
      const rise = clamp(h1 - h0 + rng.range(-0.05, 0.05), -0.9 * length, 0.9 * length);

      // Sit on the highest point under the stem.
      let middle = 0;
      for (let s = 0; s <= samples; s++) {
        const t = s / samples;
        const px = x + cx * length * (t - 0.5);
        const pz = z + cz * length * (t - 0.5);
        middle = Math.max(middle, heightAt(px, pz) + radius - (t - 0.5) * rise);
      }

      // Where the stem would hang free of whatever is under it.
      let hover = 0;
      for (let s = 0; s <= samples; s++) {
        const t = s / samples - 0.5;
        const above =
          middle + t * rise - radius - heightAt(x + cx * length * t, z + cz * length * t);
        hover = Math.max(hover, above);
      }
      // A stem bridging a peak with its ends in the air is not at rest: it would droop to the
      // heap, so it is not placed here.
      if (hover > BUILD_HOVER + BUILD_HOVER_PER_LENGTH * length) return false;
      if (length > longestAt(middle)) return false;
      // A stem may rest a little proud of the dome, but at the crown hardly at all, so no
      // mound builds there and the top stays one even curve.
      const crown = smoothstep(0.1, 0.55, Math.hypot(x, z) / outline(Math.atan2(z, x)));
      // Nor does a stem stay on a bump: it slides off what stands proud of the heap around it.
      // The dome itself is higher than the ring around it, so that is measured against the
      // dome's own rise, and only what stands proud of it counts.
      let around = 0;
      let dome = 0;
      for (let a = 0; a < 8; a++) {
        const angle = (a * Math.PI) / 4;
        const ax = x + Math.cos(angle) * LEVEL_SPAN;
        const az = z + Math.sin(angle) * LEVEL_SPAN;
        around += heightAt(ax, az);
        dome += cap(ax, az);
      }
      const domeRise = cap(x, z) - dome / 8;
      const level = crown >= 1 || middle <= around / 8 + domeRise + LEVEL_PROUD;
      const fits = level && middle <= cap(x, z) + rng.range(-0.02, 0.02 + 0.08 * crown);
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
      if (
        allowLean &&
        middle > 0.14 &&
        middle < PEAK * 0.68 &&
        rng.next() < (length > 0.3 ? 0.07 : 0.03)
      ) {
        // Some straws stick into the heap at a steep angle. Their tip may poke out of the
        // heap's surface only a little, so leaners never become spikes that others pile onto.
        const headroom = cap(x, z) + 0.28 - middle;
        if (headroom > 0.05) {
          const maxSin = clamp((2 * headroom) / length, 0, 0.55);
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
  const foundation = Math.round(options.stems * 0.16);
  // Hay is forked onto a heap in handfuls, and a handful lands as a bunch of stems lying much
  // the same way. Some stems still arrive alone.
  let handful = { left: 0, together: false, x: 0, z: 0, yaw: 0 };
  // Stems dropped at random pile up where the heap is already high and leave the ground under
  // its skirts bare. So the first stems go where the ground is least covered: a bed that is
  // closed at the bottom, which the rest of the heap is laid onto.
  fill(foundation, 6, () => {
    let spot = bodyTarget();
    let lowest = heightAt(spot.x, spot.z);
    for (let i = 0; i < 12; i++) {
      const angle = rng.range(0, Math.PI * 2);
      const radius = outline(angle) * 0.97 * Math.sqrt(rng.next());
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const covered = heightAt(x, z);
      if (covered < lowest) {
        lowest = covered;
        spot = { x, z };
      }
    }
    return drop(spot, stemSize(), false);
  });
  fill(options.stems - tail - foundation, 4, () => {
    if (handful.left <= 0) {
      const spot = bodyTarget();
      const together = rng.next() < 0.6;
      handful = {
        left: together ? Math.floor(rng.range(4, 12)) : 1,
        together,
        x: spot.x,
        z: spot.z,
        yaw: heading(),
      };
    }
    handful.left--;
    if (!handful.together) return drop(handful, stemSize(), true, handful.yaw);
    const target = { x: handful.x + rng.gauss() * 0.5, z: handful.z + rng.gauss() * 0.5 };
    return drop(target, stemSize(), true, handful.yaw + rng.gauss() * 0.9);
  });
  fill(tail, 4, () => drop(tailTarget(), stemSize(), false));
  fill(options.chaff, 4, () => {
    const length = rng.range(0.07, 0.2);
    return drop(chaffTarget(), { length, radius: rng.range(0.006, 0.01) }, false);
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

  /*
   * The core. Stems cross with gaps between them, and in a real heap there is only more straw
   * behind a gap, so the heap is closed by a solid core a few stems under its surface. The field
   * dips into every gap, so the core follows its nearby highest points, widely smoothed, and
   * stays under the rest surface everywhere so it never covers a stem that is seen.
   */
  const reach = (source: Float32Array, radius: number, take: (a: number, b: number) => number) => {
    const out = new Float32Array(RES * RES);
    const pass = new Float32Array(RES * RES);
    // Separable: along x into `pass`, then along z into `out`.
    for (const [from, to, stride, step] of [
      [source, pass, RES, 1],
      [pass, out, 1, RES],
    ] as const) {
      for (let a = 0; a < RES; a++) {
        for (let b = 0; b < RES; b++) {
          const at = a * stride + b * step;
          let acc = from[at] ?? 0;
          for (let d = 1; d <= radius; d++) {
            if (b - d >= 0) acc = take(acc, from[at - d * step] ?? 0);
            if (b + d < RES) acc = take(acc, from[at + d * step] ?? 0);
          }
          to[at] = acc;
        }
      }
    }
    return out;
  };
  const crowns = reach(field, 3, Math.max);
  const spread = reach(crowns, 4, (a, b) => a + b);
  const solid = new Float32Array(RES * RES);
  const across = (2 * 4 + 1) ** 2;
  for (let k = 0; k < RES * RES; k++) {
    solid[k] = Math.min((spread[k] ?? 0) / across, rest[k] ?? 0) - CORE_DEPTH;
  }

  /** A height grid, sampled smoothly between cells. Outside the grid it is the ground. */
  const sampler =
    (grid: Float32Array, outside: number) =>
    (x: number, z: number): number => {
      const fx = (x + HALF) / CELL - 0.5;
      const fz = (z + HALF) / CELL - 0.5;
      const i = Math.floor(fx);
      const k = Math.floor(fz);
      const tx = fx - i;
      const tz = fz - k;
      const at = (ii: number, kk: number): number =>
        ii < 0 || kk < 0 || ii >= RES || kk >= RES ? outside : (grid[kk * RES + ii] ?? outside);
      const top = at(i, k) + (at(i + 1, k) - at(i, k)) * tx;
      const bottom = at(i, k + 1) + (at(i + 1, k + 1) - at(i, k + 1)) * tx;
      return top + (bottom - top) * tz;
    };
  /** The rest surface, sampled smoothly between cells. */
  const restAt = sampler(rest, 0);
  const coreAt = sampler(solid, -CORE_DEPTH);

  const buried = (piece: StrawPiece): boolean => {
    const horizontal = piece.length * Math.cos(piece.pitch);
    const vertical = piece.length * Math.sin(piece.pitch);
    const samples = Math.max(4, Math.ceil(piece.length / CELL));
    for (let s = 0; s <= samples; s++) {
      const t = s / samples - 0.5;
      const x = piece.x + Math.cos(piece.yaw) * horizontal * t;
      const z = piece.z + Math.sin(piece.yaw) * horizontal * t;
      if (piece.y + vertical * t + piece.radius > coreAt(x, z)) return false;
    }
    return true;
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
    yaw: number,
  ): StrawPiece => {
    const { length, radius } = size;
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
    const rise = clamp(slope / spread + r.range(-0.03, 0.03), -0.9 * length, 0.9 * length);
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

  /** How far the highest-hanging part of a laid stem is above the heap beneath it. */
  const hoverOf = (piece: StrawPiece): number => {
    const horizontal = piece.length * Math.cos(piece.pitch);
    const vertical = piece.length * Math.sin(piece.pitch);
    const samples = Math.max(4, Math.ceil(piece.length / CELL));
    let hover = 0;
    for (let s = 0; s <= samples; s++) {
      const t = s / samples - 0.5;
      const x = piece.x + Math.cos(piece.yaw) * horizontal * t;
      const z = piece.z + Math.sin(piece.yaw) * horizontal * t;
      hover = Math.max(hover, piece.y + vertical * t - piece.radius - restAt(x, z));
    }
    return hover;
  };

  /**
   * Lays one straw on the finished heap without recording it, so the heap never grows. It lands
   * where it fell. A straw that lands on a slope steeper than the heap can hold slides down it
   * until it finds footing, as in the pile itself.
   */
  const lay: PileSurface["lay"] = (r, target, size, variant, yaw) => {
    let { x, z } = target;
    for (let attempt = 0; attempt < 12; attempt++) {
      const dx = restAt(x + SLOPE_SPAN, z) - restAt(x - SLOPE_SPAN, z);
      const dz = restAt(x, z + SLOPE_SPAN) - restAt(x, z - SLOPE_SPAN);
      const steep = Math.hypot(dx, dz);
      if (steep > REPOSE * 2 * SLOPE_SPAN * 1.1) {
        const step = r.range(0.04, 0.1);
        x -= (dx / steep) * step;
        z -= (dz / steep) * step;
        continue;
      }
      // On a slope it can hold, a stem that would bridge a peak with its ends in the air
      // slips toward the edge until they touch.
      const piece = poseAt(r, x, z, size, variant, yaw);
      if (
        piece.length <= longestAt(piece.y) &&
        hoverOf(piece) <= LAND_HOVER + LAND_HOVER_PER_LENGTH * piece.length
      ) {
        return piece;
      }
      const away = Math.atan2(z, x) + r.range(-0.9, 0.9);
      const step = r.range(0.04, 0.1);
      x += Math.cos(away) * step;
      z += Math.sin(away) * step;
    }
    return poseAt(r, x, z, size, variant, yaw);
  };

  // The heap holds only so many stems before it is full, and the deepest are hidden in the core.
  // The last forkfuls are laid over the top, so the straw that is seen lies several stems thick.
  for (let i = 0; i < options.skin; i++) {
    pieces.push(lay(rng, bodyTarget(), stemSize(), pieces.length % options.variants, heading()));
  }

  return {
    pieces,
    surface: { height: restAt, target: bodyTarget, size: stemSize, lay },
    core: coreAt,
    buried,
  };
}
