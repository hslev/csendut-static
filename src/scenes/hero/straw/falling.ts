import { createRng } from "@shared/rng";
import {
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { STRAW_TINTS } from "../palette";
import {
  createFlutter,
  EARTH_GRAVITY,
  type Flutter,
  rockingRate,
  stepBend,
  stepFlutter,
  terminalSpeed,
} from "./flutter";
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
/**
 * How fast a stem falls through air on Earth, in pile units per second, for a stem of the
 * average thickness. A thicker one is heavier for its width and falls faster, with the square
 * root of its radius.
 */
const EARTH_FALL = 2.7;
const AVERAGE_RADIUS = 0.0165;
/** Once it touches, a strand settles like a damped spring, in 1/seconds. */
const SETTLE_RATE = 4;
/** Share of its speed a strand keeps when it touches down, as it sinks into the straw. */
const LANDING_GRIP = 0.5;
/** The longest a settle may take, so a strand can never hang about forever. */
const SETTLE_LIMIT = 3;
/** The longest frame the strands are advanced by, in seconds. */
const MAX_FRAME = 0.05;
/** How quickly a stem straightens once it lies on the heap, in 1/seconds. */
const STRAIGHTEN_RATE = 8;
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
  radius: number;
  /** Position, speed and turning of the stem while it falls. `length` and the rest are in here. */
  body: Flutter;
  /** Spin around its own axis. It carries over to the resting pose. */
  roll: number;
  /** The pose drawn this frame. */
  rotation: Quaternion;
  /** While settling: how long it has taken, and how fast it is still turning, in radians per second. */
  settled: number;
  turning: number;
  rest: StrawPiece | null;
  toRotation: Quaternion;
  toPosition: Vector3;
}

const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const UP = new Vector3(0, 1, 0);

/**
 * Straws that fall onto the pile, rock in the air, and settle into it. A landed straw joins the
 * pile and replaces its oldest loose one, so the heap never grows. Strands fall without shadows.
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
  /** The pile's stems, each with a flex of its own to bend as it falls. */
  const geometries = kit.geometries.map((shared) => {
    const geometry = shared.clone();
    geometry.setAttribute("flex", new InstancedBufferAttribute(new Float32Array(perVariant), 1));
    return geometry;
  });
  const meshes = geometries.map((geometry, variant) => {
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
    radius: 0.015,
    body: createFlutter(),
    roll: 0,
    rotation: new Quaternion(),
    settled: 0,
    turning: 0,
    rest: null,
    toRotation: new Quaternion(),
    toPosition: new Vector3(),
  }));
  let active = 0;
  let started = false;

  const matrix = new Matrix4();
  const spin = new Quaternion();
  const scale = new Vector3();
  const feet = new Vector3();
  const across = new Vector3();
  const upward = new Vector3();
  const pressing = new Vector3();

  /** Start a strand over the pile. At the very start they are spread through the air. */
  function spawn(faller: Faller, spread: boolean): void {
    const surface = kit.surface;
    const target = surface.target(rng);
    const size = surface.size(rng);
    const body = faller.body;
    faller.state = "falling";
    faller.radius = size.radius;
    body.flex = 0;
    body.flexRate = 0;
    faller.rest = null;
    body.length = size.length;
    body.position.set(
      target.x + rng.range(-0.5, 0.5),
      spread ? rng.range(2, SPAWN_HIGH) : rng.range(SPAWN_LOW, SPAWN_HIGH),
      target.z + rng.range(-0.4, 0.4),
    );
    // A dry stem is light but not a feather: gravity pulls it up to a terminal speed (about a
    // metre a second on Earth, less here), and it comes in tipped a little, which sets it rocking.
    const earthSpeed = EARTH_FALL * Math.sqrt(size.radius / AVERAGE_RADIUS) * rng.range(0.9, 1.1);
    body.drag = EARTH_GRAVITY / earthSpeed ** 2;
    const heading = rng.range(0, Math.PI * 2);
    const tipped = rng.range(-0.4, 0.4);
    body.axis.set(
      Math.cos(tipped) * Math.cos(heading),
      Math.sin(tipped),
      Math.cos(tipped) * Math.sin(heading),
    );
    body.turning.set(0, 0, 0);
    body.velocity.set(0, -0.9 * terminalSpeed(body), 0);
    body.yawRate = rng.range(-0.3, 0.3);
    body.gustRate = rockingRate(size.length) * rng.range(0.7, 1.3);
    body.gustPhase = [rng.range(0, Math.PI * 2), rng.range(0, Math.PI * 2)];
    body.age = 0;
    pose(faller);
    paint(faller, true);
  }

  /**
   * The stem's orientation. The air pushes the middle of a falling stem up, so it rolls to bring
   * its bend to the top.
   */
  function pose(faller: Faller): void {
    const { axis } = faller.body;
    faller.rotation.setFromUnitVectors(UP, axis);
    across.set(1, 0, 0).applyQuaternion(faller.rotation);
    upward.copy(UP).addScaledVector(axis, -axis.y);
    if (upward.lengthSq() > 1e-4) {
      upward.normalize();
      const turn = pressing.crossVectors(across, upward);
      faller.roll = Math.atan2(axis.dot(turn), across.dot(upward));
    }
    faller.rotation.multiply(spin.setFromAxisAngle(UP, faller.roll));
  }

  function writeMatrix(faller: Faller, position: Vector3): void {
    const mesh = meshes[faller.variant];
    if (!mesh) return;
    scale.set(faller.radius, faller.body.length, faller.radius);
    mesh.setMatrixAt(faller.slot, matrix.compose(position, faller.rotation, scale));
    mesh.geometry.getAttribute("flex").setX(faller.slot, faller.body.flex);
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

  /** Whether either end or the middle of the stem has reached the heap beneath it. */
  function touching(faller: Faller): boolean {
    const { position, axis, length } = faller.body;
    const reach = faller.radius;
    for (const along of [-0.5, 0, 0.5]) {
      feet.copy(position).addScaledVector(axis, along * length);
      if (feet.y - reach <= kit.surface.height(feet.x, feet.z)) return true;
    }
    return false;
  }

  function land(faller: Faller): void {
    const body = faller.body;
    // It lies down along the way it was pointing, rolled as it was.
    const rest = kit.surface.lay(
      rng,
      { x: body.position.x, z: body.position.z },
      { length: body.length, radius: faller.radius },
      faller.variant,
      Math.atan2(body.axis.z, body.axis.x),
    );
    rest.roll = faller.roll;
    faller.rest = rest;
    faller.state = "settling";
    faller.settled = 0;
    faller.turning = 0;
    paint(faller, false);
    pieceRotation(rest, faller.toRotation);
    faller.toPosition.set(rest.x, rest.y, rest.z);
    // The straw sinks into the straw beneath it, so it loses much of its speed.
    body.velocity.multiplyScalar(LANDING_GRIP);
    puffs.emit(rest.x, rest.y, rest.z, rest.length > 0.5 ? 3 : 1);
  }

  /**
   * Critically damped: it eases onto its resting place and pose without bouncing off them, and
   * starts out at the speed it landed at, so there is no jolt at the touch.
   */
  function settle(faller: Faller, dt: number): boolean {
    const { position, velocity } = faller.body;
    const target = faller.toPosition;
    const rate = SETTLE_RATE;
    let remaining = faller.rotation.angleTo(faller.toRotation);
    for (let left = dt; left > 0; left -= 1 / 60) {
      const h = Math.min(left, 1 / 60);
      velocity.x += (-2 * rate * velocity.x - rate ** 2 * (position.x - target.x)) * h;
      velocity.y += (-2 * rate * velocity.y - rate ** 2 * (position.y - target.y)) * h;
      velocity.z += (-2 * rate * velocity.z - rate ** 2 * (position.z - target.z)) * h;
      position.addScaledVector(velocity, h);

      const next = Math.max(0, remaining + faller.turning * h);
      faller.turning += (-2 * rate * faller.turning - rate ** 2 * remaining) * h;
      if (remaining > 1e-6) faller.rotation.slerp(faller.toRotation, 1 - next / remaining);
      remaining = next;
    }
    faller.settled += dt;
    faller.body.flex *= Math.exp(-STRAIGHTEN_RATE * dt);
    faller.body.flexRate = 0;
    return (
      faller.settled > SETTLE_LIMIT || (position.distanceTo(target) < 0.003 && remaining < 0.01)
    );
  }

  function step(faller: Faller, dt: number, elapsed: number): void {
    const body = faller.body;
    if (faller.state === "falling") {
      stepFlutter(body, dt, elapsed);
      stepBend(body, dt);
      pose(faller);
      if (touching(faller)) land(faller);
    } else if (settle(faller, dt) && faller.rest) {
      kit.adopt(faller.rest);
      spawn(faller, false);
    }
    writeMatrix(faller, body.position);
  }

  return {
    object,
    setDensity(density) {
      const next = Math.min(MAX_FALLING, Math.max(MIN_FALLING, Math.round(MAX_FALLING * density)));
      // Strands added later come in at the top, as any new strand does. Only the first set is
      // spread through the air, so the scene opens full and never fills in with a pop.
      for (let n = active; n < next; n++) {
        const faller = fallers[n];
        if (faller) spawn(faller, !started);
      }
      started = true;
      for (let n = next; n < active; n++) {
        const faller = fallers[n];
        if (faller) hide(faller);
      }
      active = next;
    },
    update(frame, elapsed) {
      object.visible = true;
      // The loop's first frame can report a negative step, which no spring or drag survives. A
      // frame that stalled (a hidden tab, a shader compile) would otherwise carry every strand
      // down at once and land a crowd of them together, so the scene simply carries on from there.
      const dt = Math.min(MAX_FRAME, Math.max(0, frame));
      for (let n = 0; n < active; n++) {
        const faller = fallers[n];
        if (faller) step(faller, dt, elapsed);
      }
      for (const mesh of meshes) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.geometry.getAttribute("flex").needsUpdate = true;
      }
      puffs.update(dt);
    },
    pause() {
      object.visible = false;
      puffs.clear();
    },
    dispose() {
      for (const mesh of meshes) mesh.dispose();
      for (const geometry of geometries) geometry.dispose();
      puffs.dispose();
    },
  };
}
