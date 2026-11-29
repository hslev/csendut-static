import { createRng } from "@shared/rng";
import {
  type BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  type MeshStandardMaterial,
} from "three";
import { STRAW_TINTS } from "../palette";
import { createStemGeometry, randomStemShape } from "./geometry";
import { type PileSurface, type StrawPiece, settlePile } from "./pile";
import { pieceMatrix } from "./pose";
import { createStemMaterials } from "./stem-material";
import { createStrawTextures } from "./texture";

const VARIANTS = 10;
/** Stems requested at density 1. The heap holds a little less than it is asked for. */
const MAX_STEMS = 3000;
const MAX_CHAFF = 500;
/** Seed for this pile: change it for a different, equally natural arrangement. */
const SEED = 1225;
const PILE_SCALE = 0.72;
const DAMP_STRAW = 0x9c8458;
/** Slots per variant kept for straws that land later. Fixed, so the pile never grows. */
const LOOSE_PER_VARIANT = 25;

/** What the falling layer borrows from the pile: its straw look and a way to join it. */
export interface StrawKit {
  geometries: BufferGeometry[];
  material: MeshStandardMaterial;
  /** The heap as it is now. It changes when the density changes. */
  readonly surface: PileSurface;
  /** Adds a landed straw to the pile, replacing the oldest loose one of its variant. */
  adopt(piece: StrawPiece): void;
}

export interface StrawPile {
  object: Group;
  kit: StrawKit;
  /** 0..1 share of the full pile. Rebuilds the arrangement for that count. */
  setDensity(density: number): void;
  dispose(): void;
}

const HIDDEN = new Matrix4().makeScale(0, 0, 0);

export function createStrawPile(): StrawPile {
  const shapeRng = createRng(SEED ^ 0x9e3779b9);
  const geometries = Array.from({ length: VARIANTS }, () =>
    createStemGeometry(randomStemShape(shapeRng)),
  );
  const textures = createStrawTextures(createRng(SEED ^ 0x85ebca6b));
  const { material, depth } = createStemMaterials(textures);

  const capacity = Math.ceil((MAX_STEMS + MAX_CHAFF) / VARIANTS) + 8 + LOOSE_PER_VARIANT;
  // Stems in the heap lie still, so none of them flexes.
  for (const geometry of geometries) {
    geometry.setAttribute("flex", new InstancedBufferAttribute(new Float32Array(capacity), 1));
  }
  const object = new Group();
  // The pile is built generously and shown a little smaller, so it sits between the page's
  // subtitle and title instead of running into them.
  object.scale.setScalar(PILE_SCALE);
  const meshes = geometries.map((geometry) => {
    const mesh = new InstancedMesh(geometry, material, capacity);
    mesh.castShadow = true;
    mesh.customDepthMaterial = depth;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    object.add(mesh);
    return mesh;
  });

  const tints = STRAW_TINTS.map((hex) => new Color(hex));
  /** What straw dulls to in the damp, shaded depths of a heap. */
  const damp = new Color(DAMP_STRAW);
  const matrix = new Matrix4();
  const color = new Color();

  /** Writes one straw into a slot of its variant's mesh. */
  function write(piece: StrawPiece, slot: number, colorRng: () => number): void {
    const mesh = meshes[piece.variant];
    if (!mesh) return;
    mesh.setMatrixAt(slot, pieceMatrix(piece, matrix));

    // Straw deep in the heap is shaded and duller, as it lies in the damp, and straw on top
    // catches the light and the sun.
    const tint = tints[Math.floor(colorRng() * tints.length)] ?? tints[0];
    const light = (0.5 + 0.5 * piece.exposure ** 0.7) * (0.92 + 0.16 * colorRng());
    color.copy(tint ?? new Color(0xffffff));
    color.lerp(damp, 0.4 * (1 - piece.exposure) ** 1.5);
    color.multiplyScalar(light);
    mesh.setColorAt(slot, color);
  }

  function place(piece: StrawPiece, counts: number[], colorRng: () => number): void {
    const slot = counts[piece.variant] ?? 0;
    if (slot >= capacity) return;
    write(piece, slot, colorRng);
    counts[piece.variant] = slot + 1;
  }

  // The first slots of every mesh are the loose block: empty until a straw lands in it.
  const looseNext = new Array<number>(VARIANTS).fill(0);
  const looseColors = createRng(SEED ^ 0x27d4eb2f).next;
  function clearLoose(): void {
    looseNext.fill(0);
    for (const mesh of meshes) {
      for (let slot = 0; slot < LOOSE_PER_VARIANT; slot++) {
        mesh.setMatrixAt(slot, HIDDEN);
        mesh.setColorAt(slot, color.set(0xffffff));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  clearLoose();

  let surface: PileSurface | null = null;

  function setDensity(density: number): void {
    const rng = createRng(SEED);
    const settled = settlePile(rng, {
      stems: Math.round(MAX_STEMS * density),
      chaff: Math.round(MAX_CHAFF * density),
      variants: VARIANTS,
    });
    surface = settled.surface;
    // Loose straws were laid on the old heap, so they are cleared with it.
    clearLoose();
    const colorRng = createRng(SEED ^ 0xc2b2ae35).next;
    const counts = new Array<number>(VARIANTS).fill(LOOSE_PER_VARIANT);
    for (const piece of settled.pieces) place(piece, counts, colorRng);
    for (const [i, mesh] of meshes.entries()) {
      mesh.count = counts[i] ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  const kit: StrawKit = {
    geometries,
    material,
    get surface() {
      if (!surface) throw new Error("setDensity must run before the pile is used");
      return surface;
    },
    adopt(piece) {
      const mesh = meshes[piece.variant];
      if (!mesh) return;
      const slot = looseNext[piece.variant] ?? 0;
      write(piece, slot, looseColors);
      looseNext[piece.variant] = (slot + 1) % LOOSE_PER_VARIANT;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };

  return {
    object,
    kit,
    setDensity,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const mesh of meshes) mesh.dispose();
      textures.map.dispose();
      textures.bump.dispose();
      material.dispose();
      depth.dispose();
    },
  };
}
