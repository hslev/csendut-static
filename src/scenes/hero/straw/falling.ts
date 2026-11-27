import { createRng } from "@shared/rng";
import { Color, Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { STRAW_TINTS } from "../palette";
import type { StrawPiece } from "./pile";
import { pieceRotation } from "./pose";
import { createPuffs } from "./puffs";
import type { StrawKit } from "./straw-pile";

/** Strands in the air at density 1, and the fewest shown at any density. */
const MAX_FALLING = 54;
const MIN_FALLING = 12;
/** Height above the ground (pile units) where a new strand appears. Above the top of the frame. */
const SPAWN_LOW = 6;
const SPAWN_HIGH = 9;
/** How fast a landing strand eases into its resting pose, in 1/seconds. */
const SETTLE_RATE = 3.2;
/** Falling strands are dimmed by this much until they land, so they stay quiet behind the text. */
const FALLING_DIM = 0.3;
const SEED = 0x57a3;

export interface FallingStraw {
  /** Add to the pile's group, so it shares the pile's scale. */
  object: Group;
  /** 0..1 share of the full count. */
  setDensity(density: number): void;
  /** Advances the strands and the dust. Call every frame the scene is animated. */
  update(dt: number, elapsed: number): void;
  /** Hides every strand and puff, for a scene that is drawn still. `update` shows them again. */
  pause(): void;
  dispose(): void;
}

interface Faller {
  variant: number;
  slot: number;
  state: "falling" | "settling";
  length: number;
  radius: number;
  position: Vector3;
  drift: Vector3;
  fall: number;
  phase: number;
  tumble: Euler;
  spin: Vector3;
  /** While settling. */
  progress: number;
  rest: StrawPiece | null;
  fromRotation: Quaternion;
  toRotation: Quaternion;
  fromPosition: Vector3;
  toPosition: Vector3;
}

const HIDDEN = new Matrix4().makeScale(0, 0, 0);

/**
 * Straws that fall onto the pile, tumble, and settle into it. A landed straw joins the pile and
 * replaces its oldest loose one, so the heap never grows. Strands fall without shadows.
 */
export function createFallingStraw(kit: StrawKit): FallingStraw {
  const rng = createRng(SEED);
  const variants = kit.geometries.length;
  const perVariant = Math.ceil(MAX_FALLING / variants);
  const tints = STRAW_TINTS.map((hex) => new Color(hex));
  const dimmed = new Color();
  const object = new Group();
  object.visible = false;

  /** Each instance's resting colour, so a landing strand can be brought back to full brightness. */
  const baseColors: Color[][] = [];
  const meshes = kit.geometries.map((geometry, variant) => {
    const mesh = new InstancedMesh(geometry, kit.material, perVariant);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const colors: Color[] = [];
    for (let slot = 0; slot < perVariant; slot++) {
      mesh.setMatrixAt(slot, HIDDEN);
      const tint = tints[Math.floor(rng.next() * tints.length)] ?? new Color(0xffffff);
      const base = tint.clone().multiplyScalar(0.9 + 0.2 * rng.next());
      colors.push(base);
      mesh.setColorAt(slot, dimmed.copy(base).multiplyScalar(1 - FALLING_DIM));
    }
    baseColors[variant] = colors;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    object.add(mesh);
    return mesh;
  });
  const puffs = createPuffs(rng);
  object.add(puffs.points);

  const fallers: Faller[] = Array.from({ length: MAX_FALLING }, (_, n) => ({
    variant: n % variants,
    slot: Math.floor(n / variants),
    state: "falling",
    length: 0.3,
    radius: 0.015,
    position: new Vector3(),
    drift: new Vector3(),
    fall: 1,
    phase: 0,
    tumble: new Euler(),
    spin: new Vector3(),
    progress: 0,
    rest: null,
    fromRotation: new Quaternion(),
    toRotation: new Quaternion(),
    fromPosition: new Vector3(),
    toPosition: new Vector3(),
  }));
  let active = 0;

  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const position = new Vector3();
  const scale = new Vector3();

  /** Start a strand over the pile. At the very start they are spread through the air. */
  function spawn(faller: Faller, spread: boolean): void {
    const surface = kit.surface;
    const target = surface.target(rng);
    const size = surface.size(rng);
    faller.state = "falling";
    faller.length = size.length;
    faller.radius = size.radius;
    faller.position.set(
      target.x + rng.range(-0.5, 0.5),
      spread ? rng.range(1.5, SPAWN_HIGH) : rng.range(SPAWN_LOW, SPAWN_HIGH),
      target.z + rng.range(-0.4, 0.4),
    );
    faller.fall = rng.range(0.7, 1.2) * (size.length < 0.45 ? 0.75 : 1);
    faller.drift.set(rng.range(-0.08, 0.08), 0, rng.range(-0.06, 0.06));
    faller.phase = rng.range(0, Math.PI * 2);
    faller.tumble.set(
      rng.range(0, Math.PI * 2),
      rng.range(0, Math.PI * 2),
      rng.range(0, Math.PI * 2),
    );
    faller.spin.set(rng.range(-2, 2), rng.range(-1.5, 1.5), rng.range(-2, 2));
    faller.rest = null;
    paint(faller, true);
  }

  function writeMatrix(faller: Faller): void {
    const mesh = meshes[faller.variant];
    if (!mesh) return;
    scale.set(faller.radius, faller.length, faller.radius);
    mesh.setMatrixAt(faller.slot, matrix.compose(position, rotation, scale));
  }

  /** Dim a strand while it falls, and give it its full colour once it lands. */
  function paint(faller: Faller, dim: boolean): void {
    const mesh = meshes[faller.variant];
    const base = baseColors[faller.variant]?.[faller.slot];
    if (!mesh || !base) return;
    mesh.setColorAt(faller.slot, dimmed.copy(base).multiplyScalar(dim ? 1 - FALLING_DIM : 1));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function hide(faller: Faller): void {
    meshes[faller.variant]?.setMatrixAt(faller.slot, HIDDEN);
  }

  function step(faller: Faller, dt: number, elapsed: number): void {
    if (faller.state === "falling") {
      const sway = Math.sin(elapsed * 1.1 + faller.phase) * 0.12;
      faller.position.x += (faller.drift.x + sway) * dt;
      faller.position.y -= faller.fall * dt;
      faller.position.z += faller.drift.z * dt;
      faller.tumble.x += faller.spin.x * dt;
      faller.tumble.y += faller.spin.y * dt;
      faller.tumble.z += faller.spin.z * dt;
      rotation.setFromEuler(faller.tumble);
      position.copy(faller.position);

      const ground = kit.surface.height(faller.position.x, faller.position.z);
      if (faller.position.y <= ground + faller.length * 0.35) {
        const rest = kit.surface.lay(
          rng,
          { x: faller.position.x, z: faller.position.z },
          { length: faller.length, radius: faller.radius },
          faller.variant,
        );
        faller.rest = rest;
        faller.state = "settling";
        paint(faller, false);
        faller.progress = 0;
        faller.fromRotation.copy(rotation);
        faller.fromPosition.copy(faller.position);
        pieceRotation(rest, faller.toRotation);
        faller.toPosition.set(rest.x, rest.y, rest.z);
      }
    } else {
      faller.progress = Math.min(1, faller.progress + dt * SETTLE_RATE);
      const eased = 1 - (1 - faller.progress) ** 3;
      rotation.copy(faller.fromRotation).slerp(faller.toRotation, eased);
      position.copy(faller.fromPosition).lerp(faller.toPosition, eased);

      if (faller.progress >= 1 && faller.rest) {
        const rest = faller.rest;
        kit.adopt(rest);
        puffs.emit(rest.x, rest.y, rest.z, rest.length > 0.5 ? 4 : 2);
        spawn(faller, false);
        rotation.setFromEuler(faller.tumble);
        position.copy(faller.position);
      }
    }
    writeMatrix(faller);
  }

  return {
    object,
    setDensity(density) {
      const next = Math.min(MAX_FALLING, Math.max(MIN_FALLING, Math.round(MAX_FALLING * density)));
      for (let n = active; n < next; n++) {
        const faller = fallers[n];
        if (faller) spawn(faller, true);
      }
      for (let n = next; n < active; n++) {
        const faller = fallers[n];
        if (faller) hide(faller);
      }
      active = next;
    },
    update(dt, elapsed) {
      object.visible = true;
      for (let n = 0; n < active; n++) {
        const faller = fallers[n];
        if (faller) step(faller, dt, elapsed);
      }
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
      puffs.update(dt);
    },
    pause() {
      object.visible = false;
      puffs.clear();
    },
    dispose() {
      for (const mesh of meshes) mesh.dispose();
      puffs.dispose();
    },
  };
}
