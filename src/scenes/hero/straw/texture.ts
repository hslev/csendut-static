import type { Rng } from "@shared/rng";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

const WIDTH = 128;
const HEIGHT = 512;
/** Fine lengthwise ribs around the stem, as on a real culm. */
const RIBS = 22;

export interface StrawTextures {
  /** Colour. */
  map: CanvasTexture;
  /** Relief only: ribs, fibres and grain, so blotches of colour do not read as bumps. */
  bump: CanvasTexture;
}

function surface(): { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D | null } {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  return { canvas, g: canvas.getContext("2d") };
}

/**
 * The skin tiles both ways: U runs around the stem and V along it, and a stem longer than one
 * repeat shows it again. So anything near an edge is drawn again on the other side.
 */
function tiled(
  x: number,
  y: number,
  reachX: number,
  reachY: number,
  draw: (x: number, y: number) => void,
): void {
  const xs = [x];
  if (x - reachX < 0) xs.push(x + WIDTH);
  if (x + reachX > WIDTH) xs.push(x - WIDTH);
  const ys = [y];
  if (y - reachY < 0) ys.push(y + HEIGHT);
  if (y + reachY > HEIGHT) ys.push(y - HEIGHT);
  for (const px of xs) for (const py of ys) draw(px, py);
}

function finish(canvas: HTMLCanvasElement, color: boolean): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Adds per-pixel grain, the dry roughness no brush stroke gives. */
function grain(g: CanvasRenderingContext2D, rng: Rng, amount: number): void {
  const image = g.getImageData(0, 0, WIDTH, HEIGHT);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rng.next() - 0.5) * amount;
    data[i] = Math.max(0, Math.min(255, (data[i] ?? 0) + n));
    data[i + 1] = Math.max(0, Math.min(255, (data[i + 1] ?? 0) + n));
    data[i + 2] = Math.max(0, Math.min(255, (data[i + 2] ?? 0) + n * 0.8));
  }
  g.putImageData(image, 0, 0);
}

/**
 * Tileable straw skin, drawn once from a seed and shared by every stem variant. The shader
 * repeats it along each stem at a fixed scale. The colour is a pale, dusty gold, because the
 * instance tints darken it toward amber. It drifts along the stem, with long bleached streaks
 * from the sun, a few weathered brown ones, and a darker tone at the cut ends of a stalk. Fine
 * ribs and fibres run lengthwise, broken into runs rather than ruled lines, and a node, where
 * the culm is closed, is a slightly darker, swollen band. The relief is drawn separately, so the
 * ribs catch the light and the blotches do not.
 */
export function createStrawTextures(rng: Rng): StrawTextures {
  const color = surface();
  const relief = surface();
  const g = color.g;
  const b = relief.g;
  if (!g || !b) return { map: finish(color.canvas, true), bump: finish(relief.canvas, false) };

  // Base: a slow drift of tone along the stem, so no stretch of straw is one flat colour. The
  // last stop repeats the first so the skin tiles.
  const base = g.createLinearGradient(0, 0, 0, HEIGHT);
  const stops = 6;
  const tones: string[] = [];
  for (let stop = 0; stop < stops; stop++) {
    const warm = rng.range(-1, 1);
    tones.push(
      warm > 0
        ? `rgb(${236 + warm * 10},${216 + warm * 12},${160 + warm * 12})`
        : `rgb(${228 + warm * 14},${204 + warm * 18},${148 + warm * 20})`,
    );
  }
  for (const [stop, tone] of tones.entries()) base.addColorStop(stop / stops, tone);
  base.addColorStop(1, tones[0] ?? "rgb(232,210,154)");
  g.fillStyle = base;
  g.fillRect(0, 0, WIDTH, HEIGHT);

  // Long streaks of sun-bleached silver, and of weathered brown, down the stem.
  for (let i = 0; i < 16; i++) {
    const x = rng.range(0, WIDTH);
    const y = rng.range(0, HEIGHT);
    const width = rng.range(6, 26);
    const run = rng.range(140, 380);
    const bleached = rng.next() < 0.6;
    const tint = bleached ? "246,238,214" : "150,106,52";
    const alpha = bleached ? rng.range(0.1, 0.24) : rng.range(0.06, 0.14);
    tiled(x, y, width, run, (cx, cy) => {
      const streak = g.createLinearGradient(0, cy, 0, cy + run);
      streak.addColorStop(0, `rgba(${tint},0)`);
      streak.addColorStop(0.5, `rgba(${tint},${alpha})`);
      streak.addColorStop(1, `rgba(${tint},0)`);
      g.fillStyle = streak;
      g.fillRect(cx - width / 2, cy, width, run);
    });
  }

  // Weathered blotches, soft and wide: some brown, some pale and dusty.
  for (let i = 0; i < 18; i++) {
    const x = rng.range(0, WIDTH);
    const y = rng.range(0, HEIGHT);
    const r = rng.range(10, 40);
    const kind = rng.next();
    const tone =
      kind < 0.45
        ? `rgba(150,104,48,${rng.range(0.06, 0.15)})`
        : kind < 0.75
          ? `rgba(255,246,222,${rng.range(0.08, 0.2)})`
          : `rgba(206,200,176,${rng.range(0.1, 0.22)})`;
    tiled(x, y, r, r * 3, (cx, cy) => {
      const spot = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      spot.addColorStop(0, tone);
      spot.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = spot;
      g.fillRect(cx - r, cy - r * 3, r * 2, r * 6);
    });
  }

  // Ribs: evenly spaced fine grooves with a pale shoulder, broken into runs of varying strength.
  for (let rib = 0; rib < RIBS; rib++) {
    const x = (rib + rng.range(-0.2, 0.2)) * (WIDTH / RIBS);
    for (let y = rng.range(-60, 0); y < HEIGHT; ) {
      const run = rng.range(50, 220);
      const strength = rng.range(0.04, 0.18);
      tiled(x, y, 2, run, (cx, cy) => {
        g.fillStyle = `rgba(120,84,36,${strength})`;
        g.fillRect(cx, cy, 1, run);
        g.fillStyle = `rgba(255,246,222,${strength * 0.8})`;
        g.fillRect(cx + 1.2, cy, 1, run);
      });
      y += run;
    }
  }

  // Fibres: thin lengthwise lines that fade in and out along their run.
  for (let i = 0; i < 200; i++) {
    const x = rng.range(0, WIDTH);
    const y = rng.range(0, HEIGHT);
    const run = rng.range(30, 240);
    const width = rng.range(0.5, 1.5);
    const light = rng.next() < 0.5;
    const tint = light ? "255,248,226" : "132,92,40";
    const alpha = light ? rng.range(0.1, 0.3) : rng.range(0.08, 0.2);
    tiled(x, y, 2, run, (cx, cy) => {
      const fibre = g.createLinearGradient(0, cy, 0, cy + run);
      fibre.addColorStop(0, `rgba(${tint},0)`);
      fibre.addColorStop(0.5, `rgba(${tint},${alpha})`);
      fibre.addColorStop(1, `rgba(${tint},0)`);
      g.fillStyle = fibre;
      g.fillRect(cx, cy, width, run);
    });
  }

  // Dark flecks and mould specks, a few of them clustered the way damp leaves them.
  for (let i = 0; i < 30; i++) {
    const cx = rng.range(0, WIDTH);
    const cy = rng.range(0, HEIGHT);
    const cluster = rng.next() < 0.3 ? 4 : 1;
    for (let n = 0; n < cluster; n++) {
      const sx = cx + rng.range(-5, 5);
      const sy = cy + rng.range(-10, 10);
      tiled(sx, sy, 3, 4, (x, y) => {
        g.fillStyle = `rgba(88,60,26,${rng.range(0.12, 0.34)})`;
        g.beginPath();
        g.ellipse(x, y, rng.range(0.5, 1.5), rng.range(1, 4), 0, 0, 6.283);
        g.fill();
      });
    }
  }

  // Nodes, where the culm is closed: a darker, slightly swollen band with a soft pale shoulder.
  const nodes: number[] = [];
  for (let node = 0; node < 2; node++) {
    const y = (node + rng.range(0.25, 0.75)) * (HEIGHT / 2);
    nodes.push(y);
    const band = g.createLinearGradient(0, y - 6, 0, y + 8);
    band.addColorStop(0, "rgba(132,92,40,0)");
    band.addColorStop(0.45, "rgba(120,82,36,.26)");
    band.addColorStop(0.7, "rgba(255,240,200,.12)");
    band.addColorStop(1, "rgba(255,240,200,0)");
    g.fillStyle = band;
    g.fillRect(0, y - 6, WIDTH, 14);
  }
  grain(g, rng, 12);

  // Relief, from a column profile (ribs and uneven fibres) and fine grain.
  const columns = new Float32Array(WIDTH);
  const ridge = rng.range(0, 6.28);
  for (let x = 0; x < WIDTH; x++) {
    const rib = Math.sin((x / WIDTH) * Math.PI * 2 * RIBS + ridge);
    columns[x] = 0.7 * rib + 0.3 * (rng.next() * 2 - 1);
  }
  for (let y = 0; y < HEIGHT; y++) {
    // The ribs drift in strength along the stem, as they do on a real one.
    const swell = 0.75 + 0.25 * Math.sin((y / HEIGHT) * Math.PI * 2 * 3 + ridge);
    for (let x = 0; x < WIDTH; x++) {
      const v = 128 + (columns[x] ?? 0) * 46 * swell + (rng.next() - 0.5) * 22;
      b.fillStyle = `rgb(${v},${v},${v})`;
      b.fillRect(x, y, 1, 1);
    }
  }
  for (const y of nodes) {
    const swell = b.createLinearGradient(0, y - 6, 0, y + 8);
    swell.addColorStop(0, "rgba(255,255,255,0)");
    swell.addColorStop(0.5, "rgba(255,255,255,.3)");
    swell.addColorStop(1, "rgba(0,0,0,.2)");
    b.fillStyle = swell;
    b.fillRect(0, y - 6, WIDTH, 14);
  }

  return { map: finish(color.canvas, true), bump: finish(relief.canvas, false) };
}
