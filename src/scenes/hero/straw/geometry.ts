import type { Rng } from "@shared/rng";
import { BufferAttribute, type BufferGeometry, CylinderGeometry } from "three";

/**
 * Reference length-to-radius ratio. Geometry X/Z units are scaled by the stem radius and Y by
 * its length, so the slanted cut at each end is written in radius units and divided by this to
 * read correctly on a typical stem. Curves are not: see `bend` below.
 */
const ASPECT = 28;
const RINGS = 14;
/** How soft the bend at a node is, as a fraction of the stem's length. */
const KINK_SOFTNESS = 0.06;

export interface StemShape {
  /** Sideways arc at mid-length, as a fraction of length. */
  bow: number;
  /** A gentle S in the stem, as a fraction of length. */
  wave: number;
  /** Cross-section squash (1 = round, lower = flatter, like a pressed stem). */
  flatten: number;
  /** How much the stem thins toward its tip. */
  taper: number;
  /** Slant of the cut at each end, as a fraction of radius. */
  cutTop: number;
  cutBottom: number;
  /** Node positions along the stem, -0.5 to 0.5. */
  nodes: number[];
  /** How far the stem bends at each node, in radians. A culm is straight between its nodes. */
  kinks: number[];
  /** Turns of twist along the stem, as a dried, pressed stem has. */
  twist: number;
  /** Split open lengthwise into a curled ribbon, as much threshed straw is. */
  split: boolean;
}

export function randomStemShape(rng: Rng): StemShape {
  const nodeCount = rng.next() < 0.5 ? 1 : rng.next() < 0.5 ? 2 : 0;
  const nodes: number[] = [];
  const kinks: number[] = [];
  for (let i = 0; i < nodeCount; i++) {
    nodes.push(rng.range(-0.3, 0.3));
    kinks.push(rng.gauss() * 0.3);
  }
  // Most stems lie nearly straight and a few are strongly curved, as in a real heap.
  const curved = rng.next() < 0.35;
  return {
    bow: Math.max(-0.16, Math.min(0.16, rng.gauss() * (curved ? 0.3 : 0.06))),
    wave: rng.gauss() * (curved ? 0.09 : 0.03),
    flatten: rng.range(0.55, 1),
    taper: rng.range(0.05, 0.28),
    cutTop: rng.range(-1.4, 1.4),
    cutBottom: rng.range(-1.4, 1.4),
    nodes,
    kinks,
    twist: rng.range(-0.18, 0.18),
    split: rng.next() < 0.18,
  };
}

/** A step of height `turn` (a slope) across `at`, rounded off over `KINK_SOFTNESS`. */
function ramp(y: number, at: number, turn: number): { offset: number; slope: number } {
  const u = y - at;
  const root = Math.sqrt(u * u + KINK_SOFTNESS * KINK_SOFTNESS);
  return { offset: 0.5 * turn * (u + root), slope: 0.5 * turn * (1 + u / root) };
}

/** Sideways offset of the stem's centreline at `y`, and its slope, both as fractions of length. */
function centreline(shape: StemShape, y: number): { offset: number; slope: number } {
  let offset = shape.bow * (1 - 4 * y * y) + shape.wave * Math.sin(Math.PI * 2 * y);
  let slope = -8 * shape.bow * y + shape.wave * Math.PI * 2 * Math.cos(Math.PI * 2 * y);
  for (const [i, node] of shape.nodes.entries()) {
    const kink = ramp(y, node, Math.tan(shape.kinks[i] ?? 0));
    offset += kink.offset;
    slope += kink.slope;
  }
  return { offset, slope };
}

/**
 * One hollow straw, 1 unit long and 1 unit wide, along Y. Instances scale it to the real
 * length and thickness. The ends are open and cut at an angle, the stem thins toward its tip
 * and twists a little. Some are split open into a curled ribbon.
 *
 * The curve of the stem is not baked in. A stem is scaled much more along its length than across
 * it, so a bend baked in at one size would be a different bend at another. The geometry instead
 * carries each vertex's offset from the straight line and the slope there, both as fractions of
 * the length (`bend`), and `stem-material.ts` applies them at the stem's true proportions.
 */
export function createStemGeometry(shape: StemShape): BufferGeometry {
  // A split stem is an open shell, a little more than half a tube, opened out flat.
  const geometry = shape.split
    ? new CylinderGeometry(1, 1, 1, 10, RINGS, true, 0, Math.PI * 1.15)
    : new CylinderGeometry(1, 1, 1, 12, RINGS, true);
  const position = geometry.attributes.position;
  if (!position) return geometry;

  // Keep the stem centred on its middle however it bends.
  let mean = 0;
  for (let i = 0; i <= RINGS; i++) mean += centreline(shape, i / RINGS - 0.5).offset;
  mean /= RINGS + 1;

  const bend = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i);
    let y = position.getY(i);
    let z = position.getZ(i);
    const along = y + 0.5; // 0 at the base, 1 at the tip

    const line = centreline(shape, y);
    bend[i * 2] = line.offset - mean;
    bend[i * 2 + 1] = line.slope;

    // A cut end is a little pinched, as dried straw closes up, so no end is a hard square rim.
    const fromEnd = Math.min(along, 1 - along) * RINGS;
    const pinch = 0.74 + 0.26 * Math.min(1, fromEnd);
    const radius = (1 - shape.taper * along) * pinch;
    x *= radius * (shape.split ? 1.35 : 1);
    z *= radius * shape.flatten * (shape.split ? 0.45 : 1);

    // Twist around the stem's own axis.
    const turn = shape.twist * Math.PI * 2 * y;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    [x, z] = [x * cos - z * sin, x * sin + z * cos];

    // Slanted cut: the end rings shift along the stem in proportion to x.
    if (along > 0.999) y += (x * shape.cutTop) / ASPECT;
    else if (along < 0.001) y += (x * shape.cutBottom) / ASPECT;

    position.setXYZ(i, x, y, z);
  }
  position.needsUpdate = true;
  geometry.setAttribute("bend", new BufferAttribute(bend, 2));
  geometry.computeVertexNormals();
  return geometry;
}
