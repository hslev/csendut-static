import { smoothstep } from "@shared/math";
import type { Rng } from "@shared/rng";
import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import { createRockTextures } from "./rock-texture";
import { RENEWAL, type Terrain } from "./terrain";

/** No rock lies on the heap's own ground, where it would only be taken for a straw. */
const INNER = 3.6;
/** The ground ends in fog at about this distance, so rocks reach out nearly as far. */
const OUTER = 23;
const SHAPES = 5;

/** Counts are modest: the ground should feel strewn, not stony. */
const GRIT = 300;
const STONES = 80;
const CLUSTERS = 20;
const FAR_BOULDERS = 60;

/** Rock colours: cool grey-browns, dusty sandstone and a few darker stones, cooler than the sand. */
const ROCKS = [0x7b7261, 0x8a7f6d, 0x655d52, 0x978c7b, 0x585046, 0x80745f, 0xa09685] as const;
/** Fine dust that settles on the top of every rock. */
const DUST = new Color(0xb39a78);

/** Texture repeats across a rock one unit wide. Small rocks show a tight, fine skin, as they should. */
const TEXTURE_REPEAT = 1.6;
/** Sand banked against the foot of a rock. */
const SAND = new Color(0xa88e6a);

const UP = new Vector3(0, 1, 0);

interface Placement {
  x: number;
  z: number;
  size: number;
  shape: number;
}

/**
 * One rock, 1 unit across. It starts as a sphere and is given an uneven, lumpy outline, then cut by
 * a few flat planes the way a rock splits along its faces, and flattened underneath, since it lies
 * half-sunk. Faint layers run through it as in sedimentary stone, and dust has gathered on every
 * upward face. Each shape is different, so a field of them does not read as copies.
 */
function createRockGeometry(rng: Rng): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, 2);
  const position = geometry.attributes.position;
  if (!position) return geometry;

  const unit = (): Vector3 =>
    new Vector3(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).normalize();
  const waves = Array.from({ length: 4 }, () => ({
    direction: unit(),
    frequency: rng.range(1.1, 2.6) * Math.PI,
    phase: rng.range(0, Math.PI * 2),
    amount: rng.range(0.07, 0.2),
  }));
  const planes = Array.from({ length: Math.floor(rng.range(4, 8)) }, () => ({
    normal: unit(),
    reach: rng.range(0.6, 0.85),
  }));
  const squash = new Vector3(rng.range(0.85, 1.3), rng.range(0.55, 0.85), rng.range(0.8, 1.2));
  const grain = unit().multiplyScalar(rng.range(14, 22));
  const layers = rng.range(5, 9);
  const tilt = rng.range(-0.4, 0.4);

  const vertex = new Vector3();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    let lump = 1;
    for (const wave of waves) {
      lump += wave.amount * Math.sin(vertex.dot(wave.direction) * wave.frequency + wave.phase);
    }
    vertex.multiplyScalar(lump).multiply(squash);
    for (const { normal, reach } of planes) {
      const over = vertex.dot(normal) - reach;
      if (over > 0) vertex.addScaledVector(normal, -over);
    }
    vertex.multiplyScalar(1 + 0.018 * Math.sin(vertex.dot(grain)));
    // Half-sunk, so the underside is flat.
    vertex.y = Math.max(vertex.y, -0.45);
    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();

  const normal = geometry.attributes.normal;
  // Each face is laid flat onto the skin along the axis it faces most, so the texture is never
  // stretched across a steep face. Faces are separate, so no two share a seam to match.
  const uv = new Float32Array(position.count * 2);
  const shift = new Vector3(rng.next(), rng.next(), rng.next());
  for (let i = 0; i < position.count; i += 3) {
    const nx = Math.abs(normal?.getX(i) ?? 0);
    const ny = Math.abs(normal?.getY(i) ?? 0);
    const nz = Math.abs(normal?.getZ(i) ?? 0);
    for (let corner = 0; corner < 3; corner++) {
      const x = position.getX(i + corner) + shift.x;
      const y = position.getY(i + corner) + shift.y;
      const z = position.getZ(i + corner) + shift.z;
      const [s, t] = ny >= nx && ny >= nz ? [x, z] : nx >= nz ? [z, y] : [x, y];
      uv[(i + corner) * 2] = s * TEXTURE_REPEAT;
      uv[(i + corner) * 2 + 1] = t * TEXTURE_REPEAT;
    }
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));

  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    // Beds of slightly different stone, a little tilted, with a wobble.
    const bed = Math.sin((position.getY(i) + position.getX(i) * tilt) * layers + position.getZ(i));
    const shade = 0.94 + 0.12 * bed;
    // Faces that look up have caught the dust.
    const dusty = smoothstep(0.3, 0.85, normal?.getY(i) ?? 0) * 0.5;
    // The part sunk in the sand is shaded and the sand has banked up against the foot of it.
    const height = position.getY(i);
    const buried = 1 - smoothstep(-0.45, 0.05, height);
    const lit = 1 - 0.4 * buried;
    const banked = buried * 0.5;
    const mix = (dust: number, sand: number): number =>
      (shade * (1 - dusty) + dust * dusty * 1.2) * lit * (1 - banked) + sand * banked;
    colors[i * 3] = mix(DUST.r, SAND.r);
    colors[i * 3 + 1] = mix(DUST.g, SAND.g);
    colors[i * 3 + 2] = mix(DUST.b, SAND.b);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}

export interface Rocks {
  group: Group;
  /** Sets a few rocks back on the ground each frame, as it moves, so all are done every few seconds. */
  update(dt: number): void;
}

/**
 * Rocks and grit strewn over the dunes, half sunk in the sand and tipped to lie on its slope. Most
 * are small, some sit in little groups around a larger rock as they do where a stone has broken,
 * and a few big ones stand far off, so the distance has something in it too. Rocks grow with
 * distance, or the far ones would be lost. Same seed in, same ground out.
 */
export function createRocks(rng: Rng, terrain: Terrain): Rocks {
  const spots: Placement[] = [];
  const shape = (): number => Math.floor(rng.next() * SHAPES);
  /**
   * A point on the ground between two distances. With `crowd` above 1 they lie thicker near the
   * heap, where the eye is, and thin out as the ground runs away.
   */
  const scatter = (near: number, far: number, crowd = 1): { x: number; z: number } => {
    const angle = rng.range(0, Math.PI * 2);
    const distance = near + (far - near) * rng.next() ** crowd;
    return { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance };
  };
  /** Bigger when farther, up to double at the edge. */
  const grown = (x: number, z: number): number =>
    1 + smoothstep(INNER, OUTER, Math.hypot(x, z)) * 1.1;

  for (let i = 0; i < GRIT; i++) {
    const spot = scatter(INNER, 15, 1.5);
    spots.push({ ...spot, size: rng.range(0.008, 0.02) * grown(spot.x, spot.z), shape: shape() });
  }
  for (let i = 0; i < STONES; i++) {
    const spot = scatter(INNER, 20, 1.4);
    spots.push({ ...spot, size: rng.range(0.025, 0.06) * grown(spot.x, spot.z), shape: shape() });
  }
  for (let i = 0; i < CLUSTERS; i++) {
    const centre = scatter(INNER + 0.6, 21, 1.3);
    const main = rng.range(0.06, 0.14) * grown(centre.x, centre.z);
    spots.push({ ...centre, size: main, shape: shape() });
    const companions = Math.floor(rng.range(2, 6));
    for (let c = 0; c < companions; c++) {
      const heading = rng.range(0, Math.PI * 2);
      const away = main * rng.range(1.1, 3.2);
      spots.push({
        x: centre.x + Math.cos(heading) * away,
        z: centre.z + Math.sin(heading) * away,
        size: main * rng.range(0.2, 0.55),
        shape: shape(),
      });
    }
  }
  for (let i = 0; i < FAR_BOULDERS; i++) {
    const spot = scatter(13, OUTER - 1);
    spots.push({ ...spot, size: rng.range(0.12, 0.3), shape: shape() });
  }

  const geometries = Array.from({ length: SHAPES }, () => createRockGeometry(rng));
  const textures = createRockTextures(rng);
  const material = new MeshStandardMaterial({
    map: textures.map,
    bumpMap: textures.bump,
    bumpScale: 2.2,
    roughness: 0.96,
    metalness: 0,
    flatShading: true,
    vertexColors: true,
  });

  const group = new Group();
  const matrix = new Matrix4();
  const spin = new Quaternion();
  const lean = new Quaternion();
  const place = new Vector3();
  const slope = new Vector3();
  const color = new Color();

  interface Rock {
    mesh: InstancedMesh;
    index: number;
    spot: Placement;
    turn: number;
    scale: Vector3;
  }
  const rocks: Rock[] = [];
  for (const [shapeIndex, geometry] of geometries.entries()) {
    const mine = spots.filter((spot) => spot.shape === shapeIndex);
    const mesh = new InstancedMesh(geometry, material, Math.max(1, mine.length));
    mesh.count = mine.length;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    for (const [index, spot] of mine.entries()) {
      const { size } = spot;
      rocks.push({
        mesh,
        index,
        spot,
        turn: rng.range(0, Math.PI * 2),
        scale: new Vector3(
          size * rng.range(0.85, 1.25),
          size * rng.range(0.7, 1.2),
          size * rng.range(0.85, 1.25),
        ),
      });
      color.setHex(ROCKS[Math.floor(rng.next() * ROCKS.length)] ?? ROCKS[0]);
      mesh.setColorAt(index, color.multiplyScalar(rng.range(0.85, 1.15)));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
  }

  /** Sets one rock on the ground as it is now. The dunes move, and the rocks must move with them. */
  const seat = ({ mesh, index, spot, turn, scale }: Rock): void => {
    const { x, z, size } = spot;
    // The rock lies on the ground's slope, not on a level that is not there.
    const h = 0.3;
    slope.set(
      terrain.height(x - h, z) - terrain.height(x + h, z),
      2 * h,
      terrain.height(x, z - h) - terrain.height(x, z + h),
    );
    slope.normalize();
    lean.setFromUnitVectors(UP, slope);
    lean.multiply(spin.setFromAxisAngle(UP, turn));
    // Its flat underside is sunk into the sand, so only the upper part shows.
    place.set(x, terrain.height(x, z) + size * 0.05, z);
    mesh.setMatrixAt(index, matrix.compose(place, lean, scale));
    mesh.instanceMatrix.needsUpdate = true;
  };
  for (const rock of rocks) seat(rock);

  let next = 0;
  let owed = 0;
  return {
    group,
    update(dt) {
      owed += (Math.max(0, dt) / RENEWAL) * rocks.length;
      const count = Math.floor(owed);
      owed -= count;
      for (let n = 0; n < count && rocks.length > 0; n++) {
        const rock = rocks[next];
        if (rock) seat(rock);
        next = (next + 1) % rocks.length;
      }
    },
  };
}
