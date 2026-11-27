import type { Rng } from "@shared/rng";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

/**
 * Tileable straw skin, drawn once from a seed and shared by every stem variant. U runs around the
 * stem and V along it. Fine fibres run lengthwise and fade in and out along the stem, the colour
 * drifts from pale gold to deeper amber, and there are weathered blotches, a few dark spots and
 * soft growth bands, as on real dried straw. Its brightness also serves as the fibre relief.
 */
export function createStrawTexture(rng: Rng): CanvasTexture {
  const width = 128;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (!g) return new CanvasTexture(canvas);

  // Base: a slow drift of tone along the stem, so no stretch of straw is one flat colour.
  const base = g.createLinearGradient(0, 0, 0, height);
  for (let stop = 0; stop <= 6; stop++) {
    const warm = rng.range(-1, 1);
    base.addColorStop(
      stop / 6,
      warm > 0
        ? `rgb(${232 + warm * 14},${206 + warm * 14},${150 + warm * 10})`
        : `rgb(${226 + warm * 18},${196 + warm * 22},${136 + warm * 22})`,
    );
  }
  g.fillStyle = base;
  g.fillRect(0, 0, width, height);

  // Weathered blotches: soft, wide and faint.
  for (let i = 0; i < 26; i++) {
    const x = rng.range(0, width);
    const y = rng.range(0, height);
    const r = rng.range(10, 46);
    const dark = rng.next() < 0.7;
    const spot = g.createRadialGradient(x, y, 0, x, y, r);
    spot.addColorStop(
      0,
      dark
        ? `rgba(150,100,42,${rng.range(0.08, 0.2)})`
        : `rgba(255,244,214,${rng.range(0.1, 0.25)})`,
    );
    spot.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = spot;
    g.fillRect(x - r, y - r * 3, r * 2, r * 6);
  }

  // Fibres: thin lengthwise lines that fade in and out along their run.
  for (let i = 0; i < 260; i++) {
    const x = rng.range(0, width);
    const y = rng.range(-40, height);
    const run = rng.range(30, 220);
    const light = rng.next() < 0.45;
    const fibre = g.createLinearGradient(0, y, 0, y + run);
    const color = light ? "255,246,220" : "128,84,32";
    const alpha = light ? rng.range(0.15, 0.4) : rng.range(0.12, 0.32);
    fibre.addColorStop(0, `rgba(${color},0)`);
    fibre.addColorStop(0.5, `rgba(${color},${alpha})`);
    fibre.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = fibre;
    g.fillRect(x, y, rng.range(0.6, 1.8), run);
  }

  // Small dark spots and specks of dust.
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(92,60,24,${rng.range(0.15, 0.45)})`;
    g.beginPath();
    g.ellipse(
      rng.range(0, width),
      rng.range(0, height),
      rng.range(0.6, 1.8),
      rng.range(1, 4),
      0,
      0,
      Math.PI * 2,
    );
    g.fill();
  }

  // Growth bands: a soft darker ring with a pale edge.
  for (let band = 0; band < 2; band++) {
    const y = rng.range(60, height - 60);
    const ring = g.createLinearGradient(0, y - 6, 0, y + 8);
    ring.addColorStop(0, "rgba(140,96,40,0)");
    ring.addColorStop(0.45, "rgba(140,96,40,.35)");
    ring.addColorStop(0.7, "rgba(255,236,190,.25)");
    ring.addColorStop(1, "rgba(255,236,190,0)");
    g.fillStyle = ring;
    g.fillRect(0, y - 6, width, 14);
  }

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
