import { smoothstep } from "@shared/math";
import type { Rng } from "@shared/rng";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from "three";
import { createCoreTextures, createShellTextures } from "./core-texture";

/** Reach of the core's grid either side of the heap's centre, in pile units. */
const REACH = 2.7;
const GRID = 140;
/** One repeat of the tangle, in pile units: it keeps the strands as thick as the stems. */
const TILE = 0.85;
/** How far over the core each shell of loose strands lies. The core is four stems deep. */
const SHELLS = [0.045, 0.09];
/** Where the core shows above the ground: it fades in over this height. */
const EDGE = 0.1;
/** The heap's height, roughly, for darkening the core toward its base. */
const TOP = 1.5;

export interface StrawCore {
  object: Group;
  dispose(): void;
}

/**
 * Builds the grid over the core, `lift` above it along its normal. Each vertex carries its UV
 * (turned by `turn`, so no two layers line up), and a colour: darker toward the base and deep
 * inside, as the heap is there, with an alpha that thins the layer out toward the heap's edge.
 */
function sheet(core: (x: number, z: number) => number, lift: number, turn: number): BufferGeometry {
  const side = GRID + 1;
  const step = (2 * REACH) / GRID;
  const heights = new Float32Array(side * side);
  for (let k = 0; k < side; k++) {
    for (let i = 0; i < side; i++)
      heights[k * side + i] = core(-REACH + i * step, -REACH + k * step);
  }
  const at = (i: number, k: number): number =>
    heights[Math.min(GRID, Math.max(0, k)) * side + Math.min(GRID, Math.max(0, i))] ?? 0;

  const positions = new Float32Array(side * side * 3);
  const normals = new Float32Array(side * side * 3);
  const uvs = new Float32Array(side * side * 2);
  const colors = new Float32Array(side * side * 4);
  const normal = new Vector3();
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  for (let k = 0; k < side; k++) {
    for (let i = 0; i < side; i++) {
      const v = k * side + i;
      const x = -REACH + i * step;
      const z = -REACH + k * step;
      const y = at(i, k);
      normal.set(at(i - 1, k) - at(i + 1, k), 2 * step, at(i, k - 1) - at(i, k + 1)).normalize();
      positions.set([x + normal.x * lift, y + normal.y * lift, z + normal.z * lift], v * 3);
      normals.set([normal.x, normal.y, normal.z], v * 3);
      // Projected from above, so on the flanks the strands stretch a little down the slope, the
      // way straw lies on one.
      uvs.set([(x * cos - z * sin) / TILE, (x * sin + z * cos) / TILE], v * 2);
      const shade = 0.55 + 0.45 * smoothstep(0, TOP, y);
      colors.set([shade, shade, shade, smoothstep(0, EDGE, y)], v * 4);
    }
  }

  // Only the cells that rise above the ground are kept: the rest would never be seen.
  const indices: number[] = [];
  for (let k = 0; k < GRID; k++) {
    for (let i = 0; i < GRID; i++) {
      const a = k * side + i;
      const b = a + 1;
      const c = a + side;
      const d = c + 1;
      if (Math.max(at(i, k), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1)) <= 0) continue;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  return geometry;
}

/**
 * The inside of the heap. Between the stems a real heap shows only more straw, never the ground
 * behind it, so the heap is closed by a solid core a few stems under its surface, with two loose
 * shells of strands over it, so a gap shows straw at more than one depth. The core is matte,
 * damp and shaded, and darkest toward the base. It fades into the ground under the skirt.
 */
export function createStrawCore(rng: Rng, core: (x: number, z: number) => number): StrawCore {
  const coreTextures = createCoreTextures(rng);
  const shellTextures = createShellTextures(rng);
  const object = new Group();

  const coreGeometry = sheet(core, 0, 0);
  const coreMaterial = new MeshStandardMaterial({
    map: coreTextures.map,
    bumpMap: coreTextures.bump,
    bumpScale: 2.2,
    roughness: 0.86,
    metalness: 0,
    vertexColors: true,
  });
  const coreMesh = new Mesh(coreGeometry, coreMaterial);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  object.add(coreMesh);

  const shellMaterial = new MeshStandardMaterial({
    map: shellTextures.map,
    bumpMap: shellTextures.bump,
    bumpScale: 2.2,
    roughness: 0.7,
    metalness: 0,
    vertexColors: true,
    alphaTest: 0.5,
    side: DoubleSide,
  });
  const shells = SHELLS.map((lift, n) => {
    const mesh = new Mesh(sheet(core, lift, 1.1 + n * 2.3), shellMaterial);
    mesh.receiveShadow = true;
    object.add(mesh);
    return mesh;
  });

  return {
    object,
    dispose() {
      coreGeometry.dispose();
      for (const shell of shells) shell.geometry.dispose();
      coreMaterial.dispose();
      shellMaterial.dispose();
      for (const texture of [coreTextures, shellTextures]) {
        texture.map.dispose();
        texture.bump.dispose();
      }
    },
  };
}
