import { createRng } from "@shared/rng";
import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import { STRAW_TINTS } from "../palette";
import { createStemGeometry, randomStemShape } from "./geometry";
import { type StrawPiece, settlePile } from "./pile";
import { createStrawTexture } from "./texture";

const VARIANTS = 8;
/** Stems requested at density 1. The heap holds a little less than it is asked for. */
const MAX_STEMS = 3000;
const MAX_CHAFF = 500;
/** Seed for this pile: change it for a different, equally natural arrangement. */
const SEED = 1225;
const PILE_SCALE = 0.72;

export interface StrawPile {
  object: Group;
  /** 0..1 share of the full pile. Rebuilds the arrangement for that count. */
  setDensity(density: number): void;
  dispose(): void;
}

const UP = new Vector3(0, 1, 0);

export function createStrawPile(): StrawPile {
  const shapeRng = createRng(SEED ^ 0x9e3779b9);
  const geometries = Array.from({ length: VARIANTS }, () =>
    createStemGeometry(randomStemShape(shapeRng)),
  );
  const texture = createStrawTexture(createRng(SEED ^ 0x85ebca6b));
  const material = new MeshStandardMaterial({
    map: texture,
    roughness: 0.42,
    metalness: 0,
    side: DoubleSide,
  });

  const capacity = Math.ceil((MAX_STEMS + MAX_CHAFF) / VARIANTS) + 8;
  const object = new Group();
  // The pile is built generously and shown a little smaller, so it sits between the page's
  // subtitle and title instead of running into them.
  object.scale.setScalar(PILE_SCALE);
  const meshes = geometries.map((geometry) => {
    const mesh = new InstancedMesh(geometry, material, capacity);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    object.add(mesh);
    return mesh;
  });

  const tints = STRAW_TINTS.map((hex) => new Color(hex));
  const matrix = new Matrix4();
  const quaternion = new Quaternion();
  const spin = new Quaternion();
  const direction = new Vector3();
  const position = new Vector3();
  const scale = new Vector3();
  const color = new Color();

  function place(piece: StrawPiece, counts: number[], colorRng: () => number): void {
    const mesh = meshes[piece.variant];
    const slot = counts[piece.variant] ?? 0;
    if (!mesh || slot >= capacity) return;

    const horizontal = Math.cos(piece.pitch);
    direction.set(
      Math.cos(piece.yaw) * horizontal,
      Math.sin(piece.pitch),
      Math.sin(piece.yaw) * horizontal,
    );
    quaternion.setFromUnitVectors(UP, direction);
    spin.setFromAxisAngle(UP, piece.roll);
    quaternion.multiply(spin);
    position.set(piece.x, piece.y, piece.z);
    scale.set(piece.radius, piece.length, piece.radius);
    mesh.setMatrixAt(slot, matrix.compose(position, quaternion, scale));

    // Straw deep in the heap is shaded, straw on top catches the light.
    const tint = tints[Math.floor(colorRng() * tints.length)] ?? tints[0];
    const light = (0.55 + 0.45 * piece.exposure ** 0.7) * (0.92 + 0.16 * colorRng());
    color.copy(tint ?? new Color(0xffffff)).multiplyScalar(light);
    mesh.setColorAt(slot, color);
    counts[piece.variant] = slot + 1;
  }

  function setDensity(density: number): void {
    const rng = createRng(SEED);
    const pieces = settlePile(rng, {
      stems: Math.round(MAX_STEMS * density),
      chaff: Math.round(MAX_CHAFF * density),
      variants: VARIANTS,
    });
    const colorRng = createRng(SEED ^ 0xc2b2ae35).next;
    const counts = new Array<number>(VARIANTS).fill(0);
    for (const piece of pieces) place(piece, counts, colorRng);
    for (const [i, mesh] of meshes.entries()) {
      mesh.count = counts[i] ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  return {
    object,
    setDensity,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const mesh of meshes) mesh.dispose();
      texture.dispose();
      material.dispose();
    },
  };
}
