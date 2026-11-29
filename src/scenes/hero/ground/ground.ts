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
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { valueNoise } from "./noise";
import { DUNE_HEIGHT, type Terrain, WIND } from "./terrain";

const SIZE = 768;
/** The ground plane, how finely it is cut to carry the dunes, and how often its skin repeats. */
const GROUND_SIZE = 48;
const SEGMENTS = 192;
const REPEAT = 6;
const COLUMNS = SEGMENTS + 1;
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

/**
 * Seconds between the snapshots of the moving terrain that the ground is drawn from. The ground
 * blends smoothly from one to the next, so it moves continuously and never in steps.
 */
const SNAPSHOT = 4;
/** A snapshot is ready this far into the blend before it, so a slow frame never waits for it. */
const READY_BY = 0.85;

export interface Ground {
  mesh: Mesh;
  /** Moves the ground on to `seconds` since the start. Call every frame the scene is animated. */
  update(seconds: number): void;
}

/** The ground's three snapshots of the terrain, kept on the graphics card and blended there. */
const DUNE_PARS = /* glsl */ `
attribute vec3 duneHeight;
attribute vec3 duneSlopeX;
attribute vec3 duneSlopeY;
uniform vec3 duneWeights;
`;

/**
 * Lifts the flat plane into the dunes. The shader blends the snapshots by `duneWeights`, takes
 * the slope for its normal, and dries the colour on the crests and dampens it in the hollows.
 */
function raiseDunes(shader: WebGLProgramParametersWithUniforms, weights: { value: Vector3 }): void {
  shader.uniforms.duneWeights = weights;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${DUNE_PARS}`)
    .replace(
      "#include <color_vertex>",
      /* glsl */ `#include <color_vertex>
      float duneLift = dot( duneWeights, duneHeight );
      #ifdef USE_COLOR
        vColor *= 1.0 + 0.28 * ( duneLift / ${DUNE_HEIGHT.toFixed(2)} - 0.35 );
      #endif`,
    )
    .replace(
      "#include <beginnormal_vertex>",
      /* glsl */ `#include <beginnormal_vertex>
      objectNormal = normalize( vec3( -dot( duneWeights, duneSlopeX ), -dot( duneWeights, duneSlopeY ), 1.0 ) );`,
    )
    .replace(
      "#include <begin_vertex>",
      /* glsl */ `#include <begin_vertex>
      transformed.z += duneLift;`,
    );
}

interface Snapshots {
  /** Samples the terrain at `seconds` into snapshot `slot`, rows `from` up to `to`. */
  fill(slot: number, seconds: number, from: number, to: number): void;
  rows: number;
}

/**
 * The ground's shape and its broad colour. The plane stays flat on the CPU: the dunes are three
 * snapshots of the terrain in vertex attributes, which the shader blends. Patches of lighter and
 * darker earth are painted into vertex colours so the repeating sand never reads as a pattern,
 * and the ground darkens a little under and around the pile, where chaff and shade gather.
 */
function createGroundGeometry(
  rng: Rng,
  terrain: Terrain,
): { geometry: PlaneGeometry; snapshots: Snapshots } {
  const geometry = new PlaneGeometry(GROUND_SIZE, GROUND_SIZE, SEGMENTS, SEGMENTS);
  const position = geometry.attributes.position;
  const broad = valueNoise(rng, 6);
  const fine = valueNoise(rng, 16);
  const count = position?.count ?? 0;
  const colors = new Float32Array(count * 3);
  // The plane is turned flat, so its local y becomes the world's -z. Patches are drawn out along
  // the wind as drifts are.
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
    const shade = (0.78 + 0.4 * patch) * (1 - nearPile);
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.97;
    colors[i * 3 + 2] = shade * 0.93;
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));

  const heights = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
  const slopesX = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
  const slopesY = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute("duneHeight", heights);
  geometry.setAttribute("duneSlopeX", slopesX);
  geometry.setAttribute("duneSlopeY", slopesY);
  /** Each snapshot's heights as they are sampled, before their slopes can be worked out. */
  const staged = [0, 1, 2].map(() => new Float32Array(count));

  const step = GROUND_SIZE / SEGMENTS;
  /** Works out the slope of the rows `from` up to `to` of a snapshot, and writes them out. */
  const write = (slot: number, from: number, to: number): void => {
    const h = staged[slot];
    if (!h || to <= from) return;
    for (let row = from; row < to; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const i = row * COLUMNS + column;
        const lift = h[i] ?? 0;
        // Row 0 is the far edge, where local y is greatest.
        const east = h[row * COLUMNS + Math.min(column + 1, COLUMNS - 1)] ?? lift;
        const west = h[row * COLUMNS + Math.max(column - 1, 0)] ?? lift;
        const north = h[Math.max(row - 1, 0) * COLUMNS + column] ?? lift;
        const south = h[Math.min(row + 1, COLUMNS - 1) * COLUMNS + column] ?? lift;
        heights.array[i * 3 + slot] = lift;
        slopesX.array[i * 3 + slot] = (east - west) / (2 * step);
        slopesY.array[i * 3 + slot] = (north - south) / (2 * step);
      }
    }
    for (const attribute of [heights, slopesX, slopesY]) {
      attribute.addUpdateRange(from * COLUMNS * 3, (to - from) * COLUMNS * 3);
      attribute.needsUpdate = true;
    }
  };

  const fill: Snapshots["fill"] = (slot, seconds, from, to) => {
    const h = staged[slot];
    if (!h || to <= from) return;
    for (let row = from; row < to; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const i = row * COLUMNS + column;
        h[i] = terrain.heightAt(position?.getX(i) ?? 0, -(position?.getY(i) ?? 0), seconds);
      }
    }
    // A row's slope needs the row after it, so the last row sampled waits, unless it is the last.
    write(slot, Math.max(0, from - 1), to === COLUMNS ? to : to - 1);
  };

  return { geometry, snapshots: { fill, rows: COLUMNS } };
}

/** Dusty, sandy ground in low dunes, which fades into the page background through the fog. */
export function createGround(rng: Rng, terrain: Terrain): Ground {
  const { map, normal } = createSandMaps(rng);
  const { geometry, snapshots } = createGroundGeometry(rng, terrain);
  const weights = { value: new Vector3(1, 0, 0) };
  const material = new MeshStandardMaterial({
    map,
    normalMap: normal,
    normalScale: new Vector2(1, 1),
    vertexColors: true,
    roughness: 1,
    metalness: 0,
  });
  material.onBeforeCompile = (shader) => raiseDunes(shader, weights);
  const mesh = new Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  for (const texture of [map, normal]) texture.center.set(0.5, 0.5);

  /** The snapshot the ground is blending from, by its number since the start. */
  let shown = -1;
  /** How far the hidden snapshot, two ahead, has been filled. */
  let filled = 0;
  const slot = (index: number): number => ((index % 3) + 3) % 3;

  /** Fills the two snapshots either side of now in one go, at the start or after a long pause. */
  const restart = (index: number): void => {
    for (const ahead of [0, 1]) {
      snapshots.fill(slot(index + ahead), (index + ahead) * SNAPSHOT, 0, snapshots.rows);
    }
    shown = index;
    filled = 0;
  };

  return {
    mesh,
    update(seconds) {
      const t = Math.max(0, seconds);
      const index = Math.floor(t / SNAPSHOT);
      if (shown < 0 || index > shown + 1 || index < shown) {
        restart(index);
      } else if (index === shown + 1) {
        // On to the next blend: finish the snapshot it will blend toward, if a slow frame left any.
        snapshots.fill(slot(shown + 2), (shown + 2) * SNAPSHOT, filled, snapshots.rows);
        shown = index;
        filled = 0;
      }
      // The snapshot two ahead is filled a few rows at a time while the ground blends toward the
      // one before it, so it is ready long before it is needed.
      const through = (t - shown * SNAPSHOT) / SNAPSHOT;
      const due = Math.min(snapshots.rows, Math.ceil((through / READY_BY) * snapshots.rows));
      if (due > filled) {
        snapshots.fill(slot(shown + 2), (shown + 2) * SNAPSHOT, filled, due);
        filled = due;
      }
      const w = weights.value.set(0, 0, 0);
      w.setComponent(slot(shown), 1 - through);
      w.setComponent(slot(shown + 1), through);

      // The sand's ripples turn with the wind, about the middle of the skin.
      const turned = terrain.wind() - WIND;
      map.rotation = turned;
      normal.rotation = turned;
    },
  };
}
