import type { Rng } from "@shared/rng";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { valueNoise } from "./noise";

const SIZE = 256;

export interface RockTextures {
  /** Colour, close to neutral stone: the instance tint and the rock's own banding colour it. */
  map: CanvasTexture;
  /** Relief only: grain, pits and cracks. */
  bump: CanvasTexture;
}

function finish(canvas: HTMLCanvasElement, color: boolean): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Draws at the place and at the copies that wrap round the edges, so the skin tiles. */
function wrapped(draw: (dx: number, dy: number) => void): void {
  for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) draw(dx, dy);
}

/**
 * A skin for weathered stone, tileable, drawn once from a seed and shared by every rock. Layers
 * of soft mottling, a fine mineral grain of dark and pale flecks, hairline cracks that fork and
 * wander, a few pits, and patches of pale lichen. The relief is its own map, so the cracks and the
 * grain catch the light and the mottling does not.
 */
export function createRockTextures(rng: Rng): RockTextures {
  const color = document.createElement("canvas");
  const relief = document.createElement("canvas");
  color.width = color.height = relief.width = relief.height = SIZE;
  const g = color.getContext("2d");
  const b = relief.getContext("2d");
  if (!g || !b) return { map: finish(color, true), bump: finish(relief, false) };

  const octaves = [
    { period: 3, amount: 0.34, noise: valueNoise(rng, 3) },
    { period: 6, amount: 0.26, noise: valueNoise(rng, 6) },
    { period: 12, amount: 0.2, noise: valueNoise(rng, 12) },
    { period: 24, amount: 0.12, noise: valueNoise(rng, 24) },
    { period: 48, amount: 0.08, noise: valueNoise(rng, 48) },
  ];
  const warmth = valueNoise(rng, 4);
  const colorImage = g.createImageData(SIZE, SIZE);
  const reliefImage = b.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const v = y / SIZE;
      let mottle = 0;
      for (const o of octaves) mottle += o.noise(u * o.period, v * o.period) * o.amount;
      const i = (y * SIZE + x) * 4;

      // Stone: a pale, neutral grey-beige, since the rock's tint darkens it, that drifts a little warmer or cooler across the face.
      const tone = 205 + (mottle - 0.5) * 120;
      const warm = (warmth(u * 4, v * 4) - 0.5) * 16;
      let r = tone + warm;
      let gr = tone + warm * 0.4;
      let bl = tone - warm * 0.8;
      // Mineral grain: most of it dark, some of it pale and bright.
      const speck = rng.next();
      if (speck < 0.05) {
        const dark = rng.range(18, 46);
        r -= dark;
        gr -= dark;
        bl -= dark;
      } else if (speck < 0.075) {
        const pale = rng.range(20, 44);
        r += pale;
        gr += pale;
        bl += pale * 0.9;
      }
      colorImage.data[i] = r;
      colorImage.data[i + 1] = gr;
      colorImage.data[i + 2] = bl;
      colorImage.data[i + 3] = 255;

      const h = 128 + (mottle - 0.5) * 60 + (rng.next() - 0.5) * 46;
      reliefImage.data[i] = reliefImage.data[i + 1] = reliefImage.data[i + 2] = h;
      reliefImage.data[i + 3] = 255;
    }
  }
  g.putImageData(colorImage, 0, 0);
  b.putImageData(reliefImage, 0, 0);

  // Pits, where a grain has weathered out: a dark centre and a bright lip on the lit side.
  for (let i = 0; i < 70; i++) {
    const x = rng.range(0, SIZE);
    const y = rng.range(0, SIZE);
    const radius = rng.range(0.8, 2.6);
    wrapped((dx, dy) => {
      g.fillStyle = `rgba(30,24,18,${rng.range(0.25, 0.55)})`;
      g.beginPath();
      g.ellipse(x + dx, y + dy, radius, radius * rng.range(0.6, 1), 0, 0, Math.PI * 2);
      g.fill();
      b.fillStyle = "rgba(0,0,0,.6)";
      b.beginPath();
      b.ellipse(x + dx, y + dy, radius, radius, 0, 0, Math.PI * 2);
      b.fill();
    });
  }

  // Hairline cracks that wander, and now and then fork.
  const crack = (x: number, y: number, heading: number, length: number, width: number): void => {
    const points: [number, number][] = [[x, y]];
    let px = x;
    let py = y;
    let angle = heading;
    for (let step = 0; step < length; step += 3) {
      angle += rng.range(-0.45, 0.45);
      px += Math.cos(angle) * 3;
      py += Math.sin(angle) * 3;
      points.push([px, py]);
      if (rng.next() < 0.04 && width > 0.6)
        crack(px, py, angle + rng.range(-1, 1), length - step, width * 0.6);
    }
    wrapped((dx, dy) => {
      for (const [context, shade, line] of [
        [g, "rgba(24,18,14,.75)", width],
        [b, "rgba(0,0,0,.9)", width + 0.6],
      ] as const) {
        context.strokeStyle = shade;
        context.lineWidth = line;
        context.lineCap = "round";
        context.beginPath();
        points.forEach(([cx, cy], n) => {
          if (n === 0) context.moveTo(cx + dx, cy + dy);
          else context.lineTo(cx + dx, cy + dy);
        });
        context.stroke();
      }
    });
  };
  for (let i = 0; i < 6; i++) {
    crack(
      rng.range(0, SIZE),
      rng.range(0, SIZE),
      rng.range(0, Math.PI * 2),
      rng.range(50, 150),
      rng.range(0.7, 1.3),
    );
  }

  // Lichen: pale, dusty patches, grey-green and yellow, soft-edged and broken up.
  for (let i = 0; i < 9; i++) {
    const x = rng.range(0, SIZE);
    const y = rng.range(0, SIZE);
    const radius = rng.range(8, 26);
    const tint = rng.next() < 0.5 ? "176,176,140" : "196,180,120";
    wrapped((dx, dy) => {
      for (let blot = 0; blot < 10; blot++) {
        const bx = x + dx + rng.range(-radius, radius) * 0.7;
        const by = y + dy + rng.range(-radius, radius) * 0.7;
        const size = radius * rng.range(0.15, 0.4);
        const spot = g.createRadialGradient(bx, by, 0, bx, by, size);
        spot.addColorStop(0, `rgba(${tint},${rng.range(0.25, 0.5)})`);
        spot.addColorStop(1, `rgba(${tint},0)`);
        g.fillStyle = spot;
        g.fillRect(bx - size, by - size, size * 2, size * 2);
      }
    });
  }

  return { map: finish(color, true), bump: finish(relief, false) };
}
