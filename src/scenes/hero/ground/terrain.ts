import { smoothstep } from "@shared/math";
import type { Rng } from "@shared/rng";
import { valueNoise } from "./noise";

/** The direction the wind blows at the start (radians, 0 = +x toward +z). Dunes lie across it. */
export const WIND = 0.42;
/**
 * A warm, calm wind that never quite settles. Its direction turns steadily, about a degree in
 * two minutes, and sways a little about that over a quarter of an hour.
 */
const TURN_RATE = 0.0002;
const SWAY = 0.08;
const SWAY_RATE = 0.0021;
/**
 * The dunes creep downwind, a few millimetres a second. They are never turned as a whole: when
 * the wind has turned they slowly re-form, over this many seconds, into dunes that lie across its
 * new direction, the old crests softening as the new ones build.
 */
const CREEP = 0.003;
const REFORM = 360;
/** How far, in lattice cells, the dunes' shapes wander as they slowly change. */
const DRIFT = [0.35, 0.3] as const;

/** The ground is flat out to here, so the heap and every straw lie on level ground. */
const FLAT_RADIUS = 3.6;
const FLAT_FADE = 3.4;
/** Small dunes lie in front of the heap, starting just outside the straw. */
const SMALL_RADIUS = 3;
const SMALL_FADE = 1.6;
/** How high the dunes rise, in scene units. A scene unit is about half a metre. */
export const DUNE_HEIGHT = 0.7;
const SMALL_HEIGHT = 0.3;

/** How long it takes everything resting on the moving ground to be set down again, in seconds. */
export const RENEWAL = 2.5;

export interface Terrain {
  /** The height of the ground at a point, now. */
  height(x: number, z: number): number;
  /** The height of the ground at a point at `seconds` since the start. */
  heightAt(x: number, z: number, seconds: number): number;
  /** Moves the ground on to `seconds` since the start. It only ever changes slowly. */
  setTime(seconds: number): void;
  /** The wind's direction now. */
  wind(): number;
}

/** One way the wind has laid the dunes: across a direction, and moved downwind so far. */
interface Lay {
  along: number;
  across: number;
  offsetX: number;
  offsetZ: number;
}

/** The ground's state at one moment: two lays, part way from one to the next. */
interface Moment {
  seconds: number;
  from: Lay;
  to: Lay;
  reform: number;
  driftU: number;
  driftV: number;
}

const windAt = (t: number): number => WIND + TURN_RATE * t + SWAY * Math.sin(SWAY_RATE * t);

/**
 * The height of the ground at a point, as a function of time. Low, soft dunes the wind has drawn
 * out, long along it and short across it, with small ones before the heap. Close to the heap the
 * ground is level.
 */
export function createTerrain(rng: Rng): Terrain {
  const broad = valueNoise(rng, 32);
  const fine = valueNoise(rng, 32);
  const small = valueNoise(rng, 32);

  /** How the dunes lay across the wind of time `laid`, moved on by the creep up to time `t`. */
  const layAt = (laid: number, t: number): Lay => {
    const angle = windAt(laid);
    // Creep follows the wind's average heading so far, which turns as the wind does.
    const heading = WIND + (TURN_RATE * t) / 2;
    return {
      along: Math.cos(angle),
      across: Math.sin(angle),
      offsetX: CREEP * t * Math.cos(heading),
      offsetZ: CREEP * t * Math.sin(heading),
    };
  };

  const momentAt = (seconds: number): Moment => {
    const t = Math.max(0, seconds);
    const step = Math.floor(t / REFORM);
    return {
      seconds,
      from: layAt(step * REFORM, t),
      to: layAt((step + 1) * REFORM, t),
      reform: smoothstep(0, 1, t / REFORM - step),
      driftU: DRIFT[0] * Math.sin(t * 0.0011),
      driftV: DRIFT[1] * Math.sin(t * 0.0009 + 1.3),
    };
  };

  /** The dunes of one lay at a point, before the masks near the heap. */
  const dunes = (x: number, z: number, lay: Lay, m: Moment): [number, number] => {
    const px = x - lay.offsetX;
    const pz = z - lay.offsetZ;
    const u = px * lay.along + pz * lay.across;
    const v = -px * lay.across + pz * lay.along;
    const swell = broad(u / 7.5 + 3 + m.driftU, v / 3.2 + 5 + m.driftV);
    const ridge = Math.max(0, swell - 0.3) / 0.7;
    const dune = ridge ** 1.4 * (0.82 + 0.18 * Math.sin(u * 0.9 + swell * 6));
    const ripple = (fine(u / 2.2 + 11, v / 1.1 + 7) - 0.5) * 0.22;
    // Small dunes, short and low, a hand's width of crest to the next.
    const bump = Math.max(
      0,
      small(u / 2.6 + 20 + m.driftU * 2, v / 1.1 + 11 + m.driftV * 2) - 0.34,
    );
    return [DUNE_HEIGHT * (dune + ripple * 0.5), SMALL_HEIGHT * (bump / 0.66) ** 1.1];
  };

  const heightIn = (x: number, z: number, m: Moment): number => {
    const r = Math.hypot(x, z);
    const near = smoothstep(SMALL_RADIUS, SMALL_RADIUS + SMALL_FADE, r);
    if (near === 0) return 0;
    const large = smoothstep(FLAT_RADIUS, FLAT_RADIUS + FLAT_FADE, r);
    const [oldLarge, oldSmall] = dunes(x, z, m.from, m);
    const [newLarge, newSmall] = m.reform > 0 ? dunes(x, z, m.to, m) : [0, 0];
    const blend = (a: number, b: number): number => a + (b - a) * m.reform;
    return large * blend(oldLarge, newLarge) + near * blend(oldSmall, newSmall);
  };

  // The ground is asked about two moments at once, now and a few seconds ahead, so both are kept.
  let now = momentAt(0);
  let ahead = now;
  const momentFor = (seconds: number): Moment => {
    if (seconds === now.seconds) return now;
    if (seconds !== ahead.seconds) ahead = momentAt(seconds);
    return ahead;
  };

  return {
    wind: () => windAt(Math.max(0, now.seconds)),
    setTime(seconds) {
      if (seconds !== now.seconds) now = momentAt(seconds);
    },
    height: (x, z) => heightIn(x, z, now),
    heightAt: (x, z, seconds) => heightIn(x, z, momentFor(seconds)),
  };
}
