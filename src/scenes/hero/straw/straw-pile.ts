import { smoothstep } from "@shared/math";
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
import { createStrawCore, type StrawCore } from "./core";
import { createStemGeometry, randomStemShape } from "./geometry";
import { CORE_DEPTH, type PileSurface, type StrawPiece, settlePile } from "./pile";
import { pieceMatrix } from "./pose";
import { createStemMaterials } from "./stem-material";
import { createStrawTextures } from "./texture";

const VARIANTS = 10;
/** Stems requested at density 1. The heap holds a little less than it is asked for. */
const MAX_STEMS = 3000;
const MAX_CHAFF = 500;
/**
 * Stems laid over the settled heap. The stems hidden in its core are not drawn, and these take
 * their place in the layers that are seen, so about as many stems are drawn as are asked for.
 */
const SKIN = 950;
/** Seed for this pile: change it for a different, equally natural arrangement. */
const SEED = 1225;
const PILE_SCALE = 0.72;
const DAMP_STRAW = 0x9c8458;
/** Slots per variant kept for straws that land later. Fixed, so the pile never grows. */
const LOOSE_PER_VARIANT = 25;
/** Stems a second the heap loses when the tier falls. A trickle, so it is never seen as a jump. */
const THIN_RATE = 240;

/** What the falling layer borrows from the pile: its straw look and a way to join it. */
export interface StrawKit {
  geometries: BufferGeometry[];
  material: MeshStandardMaterial;
  /** The heap's surface. It is the same at every density. */
  readonly surface: PileSurface;
  /** Adds a landed straw to the pile, replacing the oldest loose one of its variant. */
  adopt(piece: StrawPiece): void;
}

export interface StrawPile {
  object: Group;
  kit: StrawKit;
  /** 0..1 share of the full pile's stems to show. The same heap, thinned, never rearranged. */
  setDensity(density: number): void;
  /** Thins the heap toward that share, a little each frame. It grows only as straws land. */
  update(dt: number): void;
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

  /** Writes one straw into a slot of its variant's mesh. The rolls pick its tint and its light. */
  function write(piece: StrawPiece, slot: number, tintRoll: number, lightRoll: number): void {
    const mesh = meshes[piece.variant];
    if (!mesh) return;
    mesh.setMatrixAt(slot, pieceMatrix(piece, matrix));

    // Straw deep in the heap is shaded and duller, as it lies in the damp, and straw on top
    // catches the light and the sun.
    const tint = tints[Math.floor(tintRoll * tints.length)] ?? tints[0];
    const light = (0.5 + 0.5 * piece.exposure ** 0.7) * (0.92 + 0.16 * lightRoll);
    color.copy(tint ?? new Color(0xffffff));
    color.lerp(damp, 0.4 * (1 - piece.exposure) ** 1.5);
    color.multiplyScalar(light);
    mesh.setColorAt(slot, color);
  }

  // The first slots of every mesh are the loose block: empty until a straw lands in it.
  const looseNext = new Array<number>(VARIANTS).fill(0);
  const looseRolls = createRng(SEED ^ 0x27d4eb2f);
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

  /** One stem of the finished heap: where it lies in its mesh, and so when it is shown. */
  interface Stem {
    variant: number;
  }
  let surface: PileSurface | null = null;
  let core: StrawCore | null = null;
  /** Every stem of the heap, in the order they are shown: the first ones show first. */
  let stems: Stem[] = [];
  /** How many stems are shown now, as a fraction while it moves, and how many are wanted. */
  let shown = 0;
  let wanted = 0;
  /** How many of each variant's stems are shown. They fill each mesh from its first slot on. */
  const visible = new Array<number>(VARIANTS).fill(0);

  /**
   * The heap is settled once, at full detail, and never again, and every stem is written into
   * its place once. A lower tier shows only the first share of them, and gives up the deepest
   * first, so its surface stays whole. The core is shown on every tier. Settling the heap afresh
   * for each tier would reshuffle the whole heap.
   */
  function settle(): void {
    const settled = settlePile(createRng(SEED), {
      stems: MAX_STEMS,
      chaff: MAX_CHAFF,
      skin: SKIN,
      variants: VARIANTS,
    });
    const heap = settled.surface;
    surface = heap;
    core = createStrawCore(createRng(SEED ^ 0x165667b1), settled.core);
    object.add(core.object);
    const rolls = createRng(SEED ^ 0xc2b2ae35);
    const ranked = settled.pieces
      .filter((piece) => !settled.buried(piece))
      .map((piece) => {
        const depth = heap.height(piece.x, piece.z) - piece.y - piece.radius;
        return {
          piece,
          tint: rolls.next(),
          light: rolls.next(),
          rank: 0.3 * rolls.next() + 0.7 * (1 - smoothstep(0, CORE_DEPTH, depth)),
        };
      })
      .sort((a, b) => b.rank - a.rank);
    const next = new Array<number>(VARIANTS).fill(LOOSE_PER_VARIANT);
    stems = [];
    for (const { piece, tint, light } of ranked) {
      const slot = next[piece.variant] ?? LOOSE_PER_VARIANT;
      if (slot >= capacity) continue;
      write(piece, slot, tint, light);
      next[piece.variant] = slot + 1;
      stems.push({ variant: piece.variant });
    }
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  /** Whether the heap is smaller than its tier asks for, and has room for a stem that lands. */
  const grows = (): boolean => Math.floor(shown) < wanted;

  /**
   * Makes room in the heap for a stem of `variant` that has landed, and returns its slot. It takes
   * the place of the next stem of that variant that was never shown.
   */
  function keep(variant: number): number {
    const index = stems.findIndex((stem, i) => i >= Math.floor(shown) && stem.variant === variant);
    const slot = LOOSE_PER_VARIANT + (visible[variant] ?? 0);
    if (index < 0 || slot >= capacity) return looseNext[variant] ?? 0;
    // That stem moves up to the front of the ones still hidden, so it is counted as shown.
    const at = Math.floor(shown);
    const taken = stems[index];
    const front = stems[at];
    if (taken && front) {
      stems[at] = taken;
      stems[index] = front;
    }
    visible[variant] = (visible[variant] ?? 0) + 1;
    shown = at + 1;
    const mesh = meshes[variant];
    if (mesh) mesh.count = LOOSE_PER_VARIANT + (visible[variant] ?? 0);
    return slot;
  }

  /** Shows the first `count` stems: moves each mesh's count, not a single stem. */
  function show(count: number): void {
    const from = Math.floor(shown);
    const to = Math.min(stems.length, Math.max(0, Math.floor(count)));
    const move = (i: number, by: number): void => {
      const variant = stems[i]?.variant ?? 0;
      visible[variant] = (visible[variant] ?? 0) + by;
    };
    for (let i = from; i < to; i++) move(i, 1);
    for (let i = to; i < from; i++) move(i, -1);
    shown = count;
    for (const [i, mesh] of meshes.entries()) mesh.count = LOOSE_PER_VARIANT + (visible[i] ?? 0);
  }

  function setDensity(density: number): void {
    const first = !surface;
    if (first) settle();
    wanted = Math.round(stems.length * Math.min(1, Math.max(0, density)));
    // The first time, the heap is simply there. After that it only grows as straws land on it.
    if (first) show(wanted);
  }

  /**
   * Thins the heap toward the tier's stem count at a trickle, when the tier falls. It never grows
   * by itself: a stem only joins the heap by falling onto it, in `adopt`.
   */
  function update(dt: number): void {
    if (wanted >= shown) return;
    show(Math.max(wanted, shown - THIN_RATE * Math.max(0, dt)));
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
      // While the heap is smaller than its tier asks for, a landed straw stays for good, in the
      // place of one that was never shown. Otherwise it replaces the oldest loose one.
      const slot = grows() ? keep(piece.variant) : (looseNext[piece.variant] ?? 0);
      if (slot < LOOSE_PER_VARIANT) looseNext[piece.variant] = (slot + 1) % LOOSE_PER_VARIANT;
      write(piece, slot, looseRolls.next(), looseRolls.next());
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };

  return {
    object,
    kit,
    setDensity,
    update,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const mesh of meshes) mesh.dispose();
      core?.dispose();
      textures.map.dispose();
      textures.bump.dispose();
      material.dispose();
      depth.dispose();
    },
  };
}
