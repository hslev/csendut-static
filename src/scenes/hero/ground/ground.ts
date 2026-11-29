import { smoothstep } from "@shared/math";
import type { Rng } from "@shared/rng";
import {
  BufferAttribute,
  CanvasTexture,
  DynamicDrawUsage,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
} from "three";
import { valueNoise } from "./noise";
import { DUNE_HEIGHT, type Terrain, WIND } from "./terrain";

const SIZE = 768;
/** The ground plane, how finely it is cut to carry the dunes, and how often its skin repeats. */
const GROUND_SIZE = 48;
const SEGMENTS = 192;
const REPEAT = 6;
/** Whole ripple cycles across the skin, so the wind ripples run along the wind and still tile. */
const RIPPLE_CYCLES = [32, 14] as const;

/**
 * Dust and sand, as a colour map and a normal map from one height field. Three scales make it:
 * soft swells of loose dust, wind ripples that come and go in patches and wander as they run,
 * and the grain of the sand itself. Grains of paler sand, a few dark ones and the odd bright
 * speck are scattered through the colour. Colours sit in the page palette's brown range.
 */
function createSandMaps(rng: Rng): { map: CanvasTexture; normal: CanvasTexture } {
  const octaves = [
    { period: 4, amount: 0.42, noise: valueNoise(rng, 4) },
    { period: 8, amount: 0.26, noise: valueNoise(rng, 8) },
    { period: 16, amount: 0.16, noise: valueNoise(rng, 16) },
    { period: 32, amount: 0.1, noise: valueNoise(rng, 32) },
    { period: 64, amount: 0.06, noise: valueNoise(rng, 64) },
  ];
  const patches = valueNoise(rng, 3);
  const wander = valueNoise(rng, 6);
  const warmth = valueNoise(rng, 5);
  const [cyclesX, cyclesY] = RIPPLE_CYCLES;

  const height = new Float32Array(SIZE * SIZE);
  const tone = new Float32Array(SIZE * SIZE);
  const hue = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const v = y / SIZE;
      let swell = 0;
      for (const o of octaves) swell += o.noise(u * o.period, v * o.period) * o.amount;

      // Ripples: a crest with a steeper face, in patches, wandering as they run.
      const phase = Math.PI * 2 * (u * cyclesX + v * cyclesY) + (wander(u * 6, v * 6) - 0.5) * 6;
      const ripple = Math.sin(phase) + 0.35 * Math.sin(2 * phase + 1);
      const rippled = smoothstep(0.4, 0.7, patches(u * 3, v * 3));
      const i = y * SIZE + x;
      tone[i] = swell;
      hue[i] = warmth(u * 5, v * 5);
      height[i] = swell + ripple * rippled * 0.05 + (rng.next() - 0.5) * 0.1;
    }
  }

  const colorCanvas = document.createElement("canvas");
  const normalCanvas = document.createElement("canvas");
  colorCanvas.width = colorCanvas.height = normalCanvas.width = normalCanvas.height = SIZE;
  const colorCtx = colorCanvas.getContext("2d");
  const normalCtx = normalCanvas.getContext("2d");
  if (!colorCtx || !normalCtx) {
    return { map: new CanvasTexture(colorCanvas), normal: new CanvasTexture(normalCanvas) };
  }
  const colorImage = colorCtx.createImageData(SIZE, SIZE);
  const normalImage = normalCtx.createImageData(SIZE, SIZE);

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x;
      const hx =
        (height[y * SIZE + ((x + 1) % SIZE)] ?? 0) -
        (height[y * SIZE + ((x - 1 + SIZE) % SIZE)] ?? 0);
      const hy =
        (height[((y + 1) % SIZE) * SIZE + x] ?? 0) -
        (height[((y - 1 + SIZE) % SIZE) * SIZE + x] ?? 0);
      const nx = -hx * 3.2;
      const ny = -hy * 3.2;
      const len = Math.sqrt(nx * nx + ny * ny + 1);
      normalImage.data[i * 4] = (nx / len) * 127.5 + 127.5;
      normalImage.data[i * 4 + 1] = (ny / len) * 127.5 + 127.5;
      normalImage.data[i * 4 + 2] = (1 / len) * 127.5 + 127.5;
      normalImage.data[i * 4 + 3] = 255;

      const t = Math.max(0, Math.min(1, ((tone[i] ?? 0) - 0.25) * 1.15));
      const warm = (hue[i] ?? 0.5) - 0.5;
      let r = 46 + t * 40 + warm * 12;
      let g = 33 + t * 28 + warm * 7;
      let b = 23 + t * 20 + warm * 1;
      // Grains of the sand itself: mostly pale, some dark, a rare bright speck.
      const grain = rng.next();
      if (grain < 0.004) {
        r += 78;
        g += 66;
        b += 48;
      } else if (grain < 0.075) {
        const pale = rng.range(0.5, 1);
        r += 30 * pale;
        g += 25 * pale;
        b += 17 * pale;
      } else if (grain < 0.12) {
        r -= 13;
        g -= 11;
        b -= 8;
      }
      colorImage.data[i * 4] = r;
      colorImage.data[i * 4 + 1] = g;
      colorImage.data[i * 4 + 2] = b;
      colorImage.data[i * 4 + 3] = 255;
    }
  }
  colorCtx.putImageData(colorImage, 0, 0);
  normalCtx.putImageData(normalImage, 0, 0);

  const map = new CanvasTexture(colorCanvas);
  const normal = new CanvasTexture(normalCanvas);
  for (const texture of [map, normal]) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(REPEAT, REPEAT);
    texture.anisotropy = 8;
  }
  map.colorSpace = SRGBColorSpace;
  return { map, normal };
}

/** How long the whole ground takes to renew itself from the moving terrain, in seconds. */
const RENEWAL = 2.5;

export interface Ground {
  mesh: Mesh;
  /**
   * Brings the ground a little closer to the terrain as it is now: a few rows each frame, so
   * that the whole of it is renewed every `RENEWAL` seconds. Returns true on the frame that
   * finishes a round, when whatever sits on the ground should be set down again.
   */
  update(dt: number): boolean;
}

/**
 * The ground's shape and its broad colour. The plane is lifted into the dunes of `terrain`, and
 * patches of lighter and darker earth are painted into vertex colours so the repeating sand never
 * reads as a pattern. Crests are drier and paler, the hollows damper and darker, and the ground
 * darkens a little under and around the pile, where chaff and shade gather.
 */
function createGroundGeometry(
  rng: Rng,
  terrain: Terrain,
): { geometry: PlaneGeometry; renew: Renewal } {
  const geometry = new PlaneGeometry(GROUND_SIZE, GROUND_SIZE, SEGMENTS, SEGMENTS);
  const position = geometry.attributes.position;
  const broad = valueNoise(rng, 6);
  const fine = valueNoise(rng, 16);
  const count = position?.count ?? 0;
  const columns = SEGMENTS + 1;
  /** The tone of each vertex before the dunes dry or dampen it. */
  const tone = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const heights = new Float32Array(count);
  // The plane is turned flat, so its local y becomes the world's -z. Patches are drawn out along
  // the wind as drifts are, and keep to where the wind began.
  const along = Math.cos(WIND);
  const across = Math.sin(WIND);
  for (let i = 0; i < count; i++) {
    const x = position?.getX(i) ?? 0;
    const y = position?.getY(i) ?? 0;
    const u = x / GROUND_SIZE + 0.5;
    const v = y / GROUND_SIZE + 0.5;
    const stretch = broad((u * along - v * across) * 4 + 8, (u * across + v * along) * 9 + 8);
    const patch = stretch * 0.7 + fine(u * 16, v * 16) * 0.3;
    const nearPile = Math.exp(-(x * x + y * y) / 9) * 0.22 + Math.exp(-(x * x + y * y) / 2.6) * 0.1;
    tone[i] = (0.78 + 0.4 * patch) * (1 - nearPile);
  }

  /** Reads the terrain into the rows `from` up to `to`, without touching the mesh. */
  const sample = (from: number, to: number): void => {
    for (let row = from; row < to; row++) {
      for (let column = 0; column < columns; column++) {
        const i = row * columns + column;
        heights[i] = terrain.height(position?.getX(i) ?? 0, -(position?.getY(i) ?? 0));
      }
    }
  };

  /** Writes what has been sampled into the mesh: heights, the slope they make, and colour. */
  const apply = (): void => {
    if (!position) return;
    const step = GROUND_SIZE / SEGMENTS;
    for (let row = 0; row < columns; row++) {
      for (let column = 0; column < columns; column++) {
        const i = row * columns + column;
        const lift = heights[i] ?? 0;
        position.setZ(i, lift);
        // Slope from the neighbours. Row 0 is the far edge, where local y is greatest.
        const east = heights[row * columns + Math.min(column + 1, columns - 1)] ?? lift;
        const west = heights[row * columns + Math.max(column - 1, 0)] ?? lift;
        const north = heights[Math.max(row - 1, 0) * columns + column] ?? lift;
        const south = heights[Math.min(row + 1, columns - 1) * columns + column] ?? lift;
        const dx = (east - west) / (2 * step);
        const dy = (north - south) / (2 * step);
        const length = Math.hypot(dx, dy, 1);
        normals[i * 3] = -dx / length;
        normals[i * 3 + 1] = -dy / length;
        normals[i * 3 + 2] = 1 / length;
        const dry = 1 + 0.28 * (lift / DUNE_HEIGHT - 0.35);
        const shade = (tone[i] ?? 1) * dry;
        colors[i * 3] = shade;
        colors[i * 3 + 1] = shade * 0.97;
        colors[i * 3 + 2] = shade * 0.93;
      }
    }
    position.needsUpdate = true;
  };

  sample(0, columns);
  apply();
  // These are rewritten every few seconds for as long as the page is open.
  const normalAttribute = new BufferAttribute(normals, 3).setUsage(DynamicDrawUsage);
  const colorAttribute = new BufferAttribute(colors, 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute("normal", normalAttribute);
  geometry.setAttribute("color", colorAttribute);
  if (position instanceof BufferAttribute) position.setUsage(DynamicDrawUsage);
  return { geometry, renew: { sample, apply, rows: columns } };
}

interface Renewal {
  sample(from: number, to: number): void;
  apply(): void;
  rows: number;
}

/** Dusty, sandy ground in low dunes, which fades into the page background through the fog. */
export function createGround(rng: Rng, terrain: Terrain): Ground {
  const { map, normal } = createSandMaps(rng);
  const { geometry, renew } = createGroundGeometry(rng, terrain);
  const mesh = new Mesh(
    geometry,
    new MeshStandardMaterial({
      map,
      normalMap: normal,
      normalScale: new Vector2(1, 1),
      vertexColors: true,
      roughness: 1,
      metalness: 0,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;

  // The sand's ripples turn with the wind, about the middle of the skin.
  for (const texture of [map, normal]) texture.center.set(0.5, 0.5);

  let row = 0;
  let owed = 0;
  return {
    mesh,
    update(dt) {
      owed += (Math.max(0, dt) / RENEWAL) * renew.rows;
      const rows = Math.min(Math.floor(owed), renew.rows - row);
      if (rows <= 0) return false;
      owed -= rows;
      renew.sample(row, row + rows);
      row += rows;
      if (row < renew.rows) return false;
      row = 0;
      renew.apply();
      for (const name of ["normal", "color"]) geometry.getAttribute(name).needsUpdate = true;
      const turned = terrain.wind() - WIND;
      map.rotation = turned;
      normal.rotation = turned;
      return true;
    },
  };
}
