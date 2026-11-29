import { Vector3 } from "three";

/** Earth's gravity in pile units per second squared. A pile unit is about half a metre. */
export const EARTH_GRAVITY = 19.6;
/**
 * The scene is a closed, still room with a twenty-fifth of Earth's gravity, so straws drift down
 * slowly and cosily. The air is the same as ever, so the drag on a stem is unchanged, and
 * everything that follows from gravity slows by the same factor: a stem's terminal speed and the
 * rate it rocks both fall with the square root of gravity.
 */
export const GRAVITY = EARTH_GRAVITY / 25;

/**
 * A stem slips through the air along its length more easily than across it. This is how much
 * of the sideways drag it meets end-on.
 */
const END_ON = 0.2;
/**
 * A stem that is not square across the air's path is turned broadside by it, the way a card
 * dropped on edge flattens. The turn is stiffer for a short stem than a long one, like a
 * pendulum's, so its rocking has the natural frequency `sqrt(TURN * gravity / length)`.
 */
const TURN = 1;
/** The air resists the stem's turning, in proportion to how fast it moves through the air. */
const DAMP = 0.6;
/**
 * The wake behind a falling stem sheds in irregular pushes that keep it rocking. As a share of
 * the turning stiffness: how far it would tip if the push were held.
 */
const GUST = 0.03;
/**
 * The air in a room is never quite still. A faint draft, a few centimetres a second, wanders
 * slowly and changes over a few metres, so neighbouring strands drift together. Strength in
 * pile units per second.
 */
const DRAFT = 0.085;
/**
 * A stem is springy. Its bend swings like a plucked ruler, about a rate that falls with its
 * length (in radians per second, for a stem half a unit long), and rings down slowly.
 */
const BEND_RATE = 2.4;
const BEND_LIMITS: [number, number] = [0.8, 5];
const BEND_DAMPING = 0.18;
/**
 * How far the air bends a stem, as a share of its length, for a stem half a unit long. Longer
 * stems are limper and bend more, up to a limit.
 */
const FLEX = 0.032;
const FLEX_LIMIT = 1.6;
/** The steady arch from the air pressing across it, against the swing the wake adds to it. */
const STEADY_ARCH = 0.4;
const WAKE_SWING = 0.7;
/** The longest step integrated at once, so a slow frame cannot make the drag unstable. */
const MAX_STEP = 1 / 30;

/** A stem falling through still air. Units are pile units and seconds. */
export interface Flutter {
  position: Vector3;
  velocity: Vector3;
  /** Unit vector along the stem. */
  axis: Vector3;
  /** How fast the axis is turning: its own rate of change, always across the axis. */
  turning: Vector3;
  length: number;
  /**
   * Broadside drag of the stem per unit of speed. At rest in the air it falls at
   * `sqrt(gravity / drag)`.
   */
  drag: number;
  /** How fast the stem turns about the vertical, in radians per second. */
  yawRate: number;
  /** The wake's push: its rate in radians per second, a phase for each of its two parts and the time so far. */
  gustRate: number;
  gustPhase: [number, number];
  age: number;
  /**
   * How far the stem is bent, as a share of its length: positive arches its middle toward the
   * side `up` is on, negative sags it. And how fast the bend is changing.
   */
  flex: number;
  flexRate: number;
}

export function createFlutter(): Flutter {
  return {
    position: new Vector3(),
    velocity: new Vector3(),
    axis: new Vector3(1, 0, 0),
    turning: new Vector3(),
    length: 0.3,
    drag: 1,
    yawRate: 0,
    gustRate: 1,
    gustPhase: [0, 0],
    age: 0,
    flex: 0,
    flexRate: 0,
  };
}

/** How fast the stem would settle to if it fell broadside for long enough. */
export function terminalSpeed(flutter: Flutter): number {
  return Math.sqrt(GRAVITY / flutter.drag);
}

/** The rate a stem of this length rocks about broadside, in radians per second. */
export function rockingRate(length: number): number {
  return Math.sqrt((TURN * GRAVITY) / length);
}

const up = new Vector3(0, 1, 0);
const relative = new Vector3();

/** The draft at a point and time. */
function draft(at: Vector3, time: number, out: Vector3): Vector3 {
  return out.set(
    DRAFT *
      (0.7 * Math.sin(0.31 * at.z + 0.23 * at.y + 0.17 * time) +
        0.3 * Math.sin(0.9 * at.x - 0.11 * time + 1.3)),
    0,
    DRAFT *
      (0.7 * Math.sin(0.29 * at.x - 0.27 * at.y + 0.13 * time + 2) +
        0.3 * Math.sin(0.8 * at.z + 0.14 * time)),
  );
}
const side = new Vector3();
const push = new Vector3();
const across = new Vector3();

function integrate(f: Flutter, h: number, time: number): void {
  const { velocity: v, axis: a, turning: w } = f;
  // Drag and the turn both come from the stem's motion through the air, not through the room.
  const r = relative.copy(v).sub(draft(f.position, time, across));
  const speed = r.length();
  const along = a.dot(r);

  // Drag acts against the motion, harder across the stem than along it. Because of that it is
  // not in line with the motion: a tipped stem slides toward its lower end.
  const k = f.drag * speed * h;
  const slip = (1 - END_ON) * along;
  v.x -= k * (r.x - slip * a.x);
  v.y -= GRAVITY * h + k * (r.y - slip * a.y);
  v.z -= k * (r.z - slip * a.z);

  // The air turns the stem away from the direction it moves in, toward broadside.
  if (speed > 1e-4) {
    const cos = along / speed;
    across.copy(r).divideScalar(speed).addScaledVector(a, -cos);
    w.addScaledVector(across, ((-TURN * f.drag * speed * speed * cos) / f.length) * h);
  }
  w.multiplyScalar(Math.exp(-DAMP * f.drag * speed * h));

  // The wake's pushes: one tips the stem end over end, the other turns it a little about
  // the vertical.
  f.age += h;
  const stiffness = (TURN * GRAVITY) / f.length;
  side.crossVectors(up, a);
  if (side.lengthSq() > 1e-6) side.normalize();
  push
    .copy(up)
    .multiplyScalar(Math.sin(f.age * f.gustRate + f.gustPhase[0]))
    .addScaledVector(side, 0.5 * Math.sin(f.age * f.gustRate * 1.7 + f.gustPhase[1]))
    .multiplyScalar(GUST * stiffness);
  w.addScaledVector(push, h);

  a.addScaledVector(w, h).normalize();
  w.addScaledVector(a, -w.dot(a));

  // Steady slow turn about the vertical, from the stem's own lopsidedness.
  const angle = f.yawRate * h;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (const vector of [a, w]) {
    const x = vector.x;
    vector.x = x * cos + vector.z * sin;
    vector.z = vector.z * cos - x * sin;
  }

  f.position.addScaledVector(v, h);
}

/** Advances a falling stem by `dt` seconds. `time` is the scene's clock, for the draft. */
export function stepFlutter(f: Flutter, dt: number, time: number): void {
  for (let left = dt; left > 0; left -= MAX_STEP) integrate(f, Math.min(left, MAX_STEP), time);
}

const pressing = new Vector3();

/**
 * Bends the stem, once it has been advanced by `stepFlutter`. The air pressing across a falling
 * stem pushes its middle up and its ends down, and the wake sheds in pushes that come and go, so
 * the bend is a spring driven by both: it arches up, rebounds past straight into a sag, and
 * back again.
 */
export function stepBend(f: Flutter, dt: number): void {
  const scale = Math.min(f.length / 0.5, FLEX_LIMIT);
  const rate = Math.min(BEND_LIMITS[1], Math.max(BEND_LIMITS[0], BEND_RATE * (0.5 / f.length)));
  pressing.copy(f.velocity).addScaledVector(f.axis, -f.axis.dot(f.velocity));
  const load = Math.min((f.drag * pressing.lengthSq()) / GRAVITY, 1.5);
  const shed = Math.sin(f.age * f.gustRate * 1.9 + f.gustPhase[1] * 1.3);
  const target = FLEX * scale * (STEADY_ARCH * load + WAKE_SWING * shed);
  for (let left = dt; left > 0; left -= MAX_STEP) {
    const h = Math.min(left, MAX_STEP);
    f.flexRate += (rate * rate * (target - f.flex) - 2 * BEND_DAMPING * rate * f.flexRate) * h;
    f.flex += f.flexRate * h;
  }
}
