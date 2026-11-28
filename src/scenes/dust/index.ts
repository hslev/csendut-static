import type { Rng } from "@shared/rng";

/** One mote per this many square CSS pixels of screen, up to `MAX`. */
const AREA_PER_MOTE = 9000;
const MAX = 160;
const MAX_PIXEL_RATIO = 2;
/** Sprite size in device pixels; motes are drawn scaled down from it. */
const SPRITE = 64;

/** The hero motes' warm tint (red, 0.78 green, 0.5 blue), drawn with additive blending. */
const TINT = "255, 199, 128";

interface Mote {
  x: number;
  y: number;
  /** Radius in CSS pixels. */
  size: number;
  /** Rise speed in CSS pixels per second. */
  rise: number;
  brightness: number;
  phase: number;
}

export interface DustScene {
  /** Sizes the canvas to the viewport, in CSS pixels, and fills it with motes. */
  resize(width: number, height: number): void;
  update(dt: number, elapsed: number): void;
  draw(): void;
}

/** A soft warm dot that fades to nothing at its edge. */
function createSprite(): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = SPRITE;
  const g = sprite.getContext("2d");
  if (g) {
    const half = SPRITE / 2;
    const gradient = g.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, `rgba(${TINT}, 1)`);
    gradient.addColorStop(0.35, `rgba(${TINT}, 0.35)`);
    gradient.addColorStop(1, `rgba(${TINT}, 0)`);
    g.fillStyle = gradient;
    g.fillRect(0, 0, SPRITE, SPRITE);
  }
  return sprite;
}

/**
 * The hero's drifting dust without the 3D scene: warm points rising slowly on individual paths,
 * drawn on a 2D canvas. For pages that want the atmosphere but not the weight of three.js.
 * Returns null when the browser has no 2D canvas.
 */
export function createDustScene(canvas: HTMLCanvasElement, rng: Rng): DustScene | null {
  const g = canvas.getContext("2d");
  if (!g) return null;
  const sprite = createSprite();
  const motes: Mote[] = [];
  let width = 0;
  let height = 0;

  const spawn = (y: number): Mote => ({
    x: rng.range(0, width),
    y,
    size: rng.range(1.5, 5),
    rise: rng.range(3, 10),
    brightness: rng.range(0.15, 0.55),
    phase: rng.range(0, Math.PI * 2),
  });

  return {
    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(MAX, Math.round((width * height) / AREA_PER_MOTE));
      while (motes.length > count) motes.pop();
      while (motes.length < count) motes.push(spawn(rng.range(0, height)));
      for (const mote of motes) mote.x %= width;
    },
    update(dt, elapsed) {
      for (const mote of motes) {
        mote.x += Math.sin(elapsed * 0.2 + mote.phase) * 6 * dt;
        mote.y -= (mote.rise + Math.cos(elapsed * 0.15 + mote.phase) * 3) * dt;
        if (mote.y < -mote.size * 2) Object.assign(mote, spawn(height + mote.size * 2));
      }
    },
    draw() {
      g.clearRect(0, 0, width, height);
      g.globalCompositeOperation = "lighter";
      for (const mote of motes) {
        // A slow flicker, like dust turning in the light.
        g.globalAlpha = mote.brightness * (0.75 + 0.25 * Math.sin(mote.phase * 3 + mote.y * 0.02));
        const d = mote.size * 2;
        g.drawImage(sprite, mote.x - mote.size, mote.y - mote.size, d, d);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    },
  };
}
