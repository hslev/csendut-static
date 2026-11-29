import type { Rng } from "@shared/rng";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

const SIZE = 512;

export interface TangleTextures {
  /** Colour, with the gaps between strands transparent where there are any. */
  map: CanvasTexture;
  /** Relief: each strand a rounded ridge, and the ones on top higher than the ones under them. */
  bump: CanvasTexture;
}

/** One layer of strands, from the deepest drawn first to the top drawn last. */
interface Layer {
  count: number;
  /** Strand width range, in texels. */
  width: [number, number];
  /** 0 dark and damp, 1 in full light. */
  light: number;
}

/** Straw tones from pale to amber, close to the stems once their tints are applied. */
const TONES: [number, number, number][] = [
  [236, 196, 120],
  [226, 178, 96],
  [214, 162, 82],
  [200, 146, 70],
  [232, 206, 150],
  [190, 136, 62],
];
/** What straw dulls to in the damp, shaded depths of a heap. */
const DAMP: [number, number, number] = [110, 72, 30];

function canvas(): { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D | null } {
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  return { canvas: c, g: c.getContext("2d") };
}

function finish(source: HTMLCanvasElement, color: boolean): CanvasTexture {
  const texture = new CanvasTexture(source);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const rgb = (c: [number, number, number], alpha = 1): string =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha})`;

const mix = (
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * Draws a tangle of straw strands into a colour and a relief canvas that both tile. Each strand
 * is a gentle curve, shaded as a round stem: a soft contact shadow on what lies under it, a body,
 * a dark edge and a highlight along its crown. Deep layers are thin, dark and damp, the top ones
 * bright, so the tangle reads as depth and not as a printed pattern.
 */
function tangle(rng: Rng, layers: Layer[], background: string | null): TangleTextures {
  const color = canvas();
  const relief = canvas();
  const g = color.g;
  const b = relief.g;
  if (!g || !b) return { map: finish(color.canvas, true), bump: finish(relief.canvas, false) };

  if (background) {
    g.fillStyle = background;
    g.fillRect(0, 0, SIZE, SIZE);
  }
  b.fillStyle = "rgb(0,0,0)";
  b.fillRect(0, 0, SIZE, SIZE);
  g.lineCap = "round";
  b.lineCap = "round";

  for (const [depth, layer] of layers.entries()) {
    const level = 50 + (depth / Math.max(1, layers.length - 1)) * 150;
    for (let i = 0; i < layer.count; i++) {
      const width = rng.range(layer.width[0], layer.width[1]);
      const angle = rng.range(0, Math.PI * 2);
      const length = rng.range(70, 300);
      const x0 = rng.range(0, SIZE);
      const y0 = rng.range(0, SIZE);
      const x1 = x0 + Math.cos(angle) * length;
      const y1 = y0 + Math.sin(angle) * length;
      const bow = rng.range(-0.14, 0.14) * length;
      const cx = (x0 + x1) / 2 - Math.sin(angle) * bow;
      const cy = (y0 + y1) / 2 + Math.cos(angle) * bow;
      // Light falls from the top left of the texture, so the crown is offset that way.
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const side = nx + ny > 0 ? -1 : 1;

      const tone = TONES[Math.floor(rng.next() * TONES.length)] ?? TONES[0] ?? [220, 190, 130];
      const lit = Math.min(1, Math.max(0, layer.light + rng.range(-0.12, 0.12)));
      const body = mix(DAMP, tone, lit);
      const edge = mix(body, [52, 30, 10], 0.45);
      const crown = mix(body, [255, 236, 190], 0.35 + 0.2 * lit);

      const minX = Math.min(x0, x1, cx) - width;
      const maxX = Math.max(x0, x1, cx) + width;
      const minY = Math.min(y0, y1, cy) - width;
      const maxY = Math.max(y0, y1, cy) + width;
      const shifts = [-SIZE, 0, SIZE];
      for (const sx of shifts) {
        if (maxX + sx < 0 || minX + sx > SIZE) continue;
        for (const sy of shifts) {
          if (maxY + sy < 0 || minY + sy > SIZE) continue;
          const stroke = (
            ctx: CanvasRenderingContext2D,
            style: string,
            w: number,
            off: number,
          ): void => {
            ctx.strokeStyle = style;
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.moveTo(x0 + sx + nx * off, y0 + sy + ny * off);
            ctx.quadraticCurveTo(
              cx + sx + nx * off,
              cy + sy + ny * off,
              x1 + sx + nx * off,
              y1 + sy + ny * off,
            );
            ctx.stroke();
          };
          stroke(g, "rgba(26,16,6,0.38)", width * 1.9, -side * width * 0.35);
          stroke(g, rgb(edge), width, 0);
          stroke(g, rgb(body), width * 0.72, side * width * 0.06);
          stroke(g, rgb(crown, 0.85), width * 0.26, side * width * 0.2);

          stroke(b, `rgb(${level},${level},${level})`, width, 0);
          stroke(b, `rgb(${level + 30},${level + 30},${level + 30})`, width * 0.5, 0);
        }
      }
    }
  }

  // Per-pixel grain on the colour, so no strand is a flat fill.
  const image = g.getImageData(0, 0, SIZE, SIZE);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rng.next() - 0.5) * 14;
    data[i] = (data[i] ?? 0) + n;
    data[i + 1] = (data[i + 1] ?? 0) + n;
    data[i + 2] = (data[i + 2] ?? 0) + n * 0.8;
  }
  g.putImageData(image, 0, 0);

  return { map: finish(color.canvas, true), bump: finish(relief.canvas, false) };
}

/** The heap's solid core: straw packed so densely that nothing shows between it. */
export function createCoreTextures(rng: Rng): TangleTextures {
  return tangle(
    rng,
    [
      { count: 200, width: [6, 10], light: 0.15 },
      { count: 160, width: [9, 14], light: 0.35 },
      { count: 120, width: [12, 18], light: 0.55 },
      { count: 80, width: [14, 20], light: 0.75 },
    ],
    rgb(mix(DAMP, [52, 30, 10], 0.4)),
  );
}

/** A loose layer of strands over the core, with open gaps that are cut out. */
export function createShellTextures(rng: Rng): TangleTextures {
  return tangle(
    rng,
    [
      { count: 45, width: [12, 18], light: 0.6 },
      { count: 40, width: [14, 20], light: 0.85 },
    ],
    null,
  );
}
