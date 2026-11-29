import { smoothstep } from "@shared/math";
import type { Rng } from "@shared/rng";
import { valueNoise } from "./noise";

/** The direction the wind blows at the start (radians, 0 = +x toward +z). Dunes lie across it. */
export const WIND = 0.42;
/**
 * The wind never quite settles. Its direction turns steadily, about a degree a minute, and sways
 * about that over a quarter of an hour. Dunes follow it, so their lines turn with it, and they
 * creep along and change their shapes a little. All of it is slow enough to go unseen as it
 * happens and to show only when the eye returns after a minute or two.
 */
const TURN_RATE = 0.0002;
const SWAY = 0.12;
const SWAY_RATE = 0.0021;
/** How fast the dunes creep along the wind, in scene units a second. */
const CREEP = 0.004;
/** How far, in lattice cells, the dunes' shapes wander as they change. */
const DRIFT = [0.5, 0.4] as const;

/** The ground is flat out to here, so the heap and every straw lie on level ground. */
const FLAT_RADIUS = 3.6;
const FLAT_FADE = 3.4;
/** Small dunes lie in front of the heap, starting just outside the straw. */
const SMALL_RADIUS = 3;
const SMALL_FADE = 1.6;
/** How high the dunes rise, in scene units. A scene unit is about half a metre. */
export const DUNE_HEIGHT = 0.7;
const SMALL_HEIGHT = 0.3;

export interface Terrain {
  /** The height of the ground at a point, now. */
  height(x: number, z: number): number;
  /** Moves the ground on to `seconds` since the start. It only ever changes slowly. */
  setTime(seconds: number): void;
  /** The wind's direction now. */
  wind(): number;
}

/**
 * The height of the ground at a point, as a function of time. Low, soft dunes the wind has drawn
 * out, long along it and short across it, with small ones before the heap. Close to the heap the
 * ground is level.
 */
export function createTerrain(rng: Rng): Terrain {
  const broad = valueNoise(rng, 32);
  const fine = valueNoise(rng, 32);
  const small = valueNoise(rng, 32);

  let angle = WIND;
  let along = Math.cos(WIND);
  let across = Math.sin(WIND);
  let creep = 0;
  let driftU = 0;
  let driftV = 0;

  return {
    wind: () => angle,
    setTime(seconds) {
      const t = Math.max(0, seconds);
      angle = WIND + TURN_RATE * t + SWAY * Math.sin(SWAY_RATE * t);
      along = Math.cos(angle);
      across = Math.sin(angle);
      creep = CREEP * t;
      driftU = DRIFT[0] * Math.sin(t * 0.0021);
      driftV = DRIFT[1] * Math.sin(t * 0.0017 + 1.3);
    },
    height(x, z) {
      const r = Math.hypot(x, z);
      const large = smoothstep(FLAT_RADIUS, FLAT_RADIUS + FLAT_FADE, r);
      const near = smoothstep(SMALL_RADIUS, SMALL_RADIUS + SMALL_FADE, r);
      if (near === 0) return 0;
      // Along and across the wind. Dunes are stretched along it, and creep with it.
      const u = x * along + z * across - creep;
      const v = -x * across + z * along;
      let lift = 0;
      if (large > 0) {
        const swell = broad(u / 7.5 + 3 + driftU, v / 3.2 + 5 + driftV);
        const ridge = Math.max(0, swell - 0.3) / 0.7;
        const dune = ridge ** 1.4 * (0.82 + 0.18 * Math.sin(u * 0.9 + swell * 6));
        const ripple = (fine(u / 2.2 + 11, v / 1.1 + 7) - 0.5) * 0.22;
        lift += large * DUNE_HEIGHT * (dune + ripple * 0.5);
      }
      // Small dunes, short and low, a hand's width of crest to the next.
      const bump = Math.max(0, small(u / 2.6 + 20 + driftU * 2, v / 1.1 + 11 + driftV * 2) - 0.34);
      lift += near * SMALL_HEIGHT * (bump / 0.66) ** 1.1;
      return lift;
    },
  };
}
