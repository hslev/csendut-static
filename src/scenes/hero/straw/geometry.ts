import type { Rng } from "@shared/rng";
import { type BufferGeometry, CylinderGeometry } from "three";

/**
 * Reference length-to-radius ratio. Geometry X/Z units are scaled by the stem radius and Y by
 * its length, so sideways offsets are written in radius units (bow * ASPECT) and along-stem
 * offsets in length units (slope / ASPECT) to read correctly on a typical stem.
 */
const ASPECT = 28;

export interface StemShape {
  /** Sideways bow at mid-length, as a fraction of length. */
  bow: number;
  /** Cross-section squash (1 = round, lower = flatter, like a pressed stem). */
  flatten: number;
  /** How much the stem thins toward its tip. */
  taper: number;
  /** Slant of the cut at each end, as a fraction of radius. */
  cutTop: number;
  cutBottom: number;
  /** Node positions along the stem, -0.5 to 0.5. */
  nodes: number[];
  /** Turns of twist along the stem, as a dried, pressed stem has. */
  twist: number;
  /** Split open lengthwise into a curled ribbon, as much threshed straw is. */
  split: boolean;
}

export function randomStemShape(rng: Rng): StemShape {
  const nodeCount = rng.next() < 0.45 ? 1 : rng.next() < 0.5 ? 2 : 0;
  const nodes: number[] = [];
  for (let i = 0; i < nodeCount; i++) nodes.push(rng.range(-0.3, 0.3));
  return {
    bow: rng.range(-0.045, 0.045),
    flatten: rng.range(0.55, 1),
    taper: rng.range(0.05, 0.28),
    cutTop: rng.range(-2.4, 2.4),
    cutBottom: rng.range(-2.4, 2.4),
    nodes,
    twist: rng.range(-0.18, 0.18),
    split: rng.next() < 0.35,
  };
}

/**
 * One hollow straw, 1 unit long and 1 unit wide, along Y. Instances scale it to the real
 * length and thickness. The ends are open and cut at an angle, the stem bows slightly, thins
 * toward the tip, swells at its nodes and twists a little. Some are split open into a curled
 * ribbon. No two variants read as copies.
 */
export function createStemGeometry(shape: StemShape): BufferGeometry {
  // A split stem is an open shell, a little more than half a tube, opened out flat.
  const geometry = shape.split
    ? new CylinderGeometry(1, 1, 1, 7, 12, true, 0, Math.PI * 1.15)
    : new CylinderGeometry(1, 1, 1, 6, 12, true);
  const position = geometry.attributes.position;
  if (!position) return geometry;

  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i);
    let y = position.getY(i);
    let z = position.getZ(i);
    const along = y + 0.5; // 0 at the base, 1 at the tip

    // Taper, then swell at nodes.
    let radius = 1 - shape.taper * along;
    for (const node of shape.nodes) radius *= 1 + 0.2 * Math.exp(-(((y - node) / 0.02) ** 2));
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

    // Gentle bow, strongest mid-stem.
    x += shape.bow * ASPECT * (1 - 4 * y * y);

    position.setXYZ(i, x, y, z);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}
