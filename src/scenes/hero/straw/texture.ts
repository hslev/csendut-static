import type { Rng } from "@shared/rng";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

/**
 * Tileable straw skin: long pale and dark fibres, fine flecks and a few faint growth bands.
 * Drawn once from a seed. The same texture serves every stem variant.
 */
export function createStrawTexture(rng: Rng): CanvasTexture {
  const width = 64;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (!g) return new CanvasTexture(canvas);

  g.fillStyle = "#e6cf9e";
  g.fillRect(0, 0, width, height);

  for (let x = 0; x < width; x++) {
    const light = rng.range(-1, 1);
    g.fillStyle =
      light > 0 ? `rgba(255,243,212,${light * 0.55})` : `rgba(150,104,44,${-light * 0.5})`;
    g.fillRect(x, 0, rng.range(0.8, 2.2), height);
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(120,80,30,${rng.range(0.05, 0.2)})`;
    g.fillRect(rng.range(0, width), rng.range(0, height), rng.range(0.6, 1.6), rng.range(10, 80));
  }
  for (let band = 0; band < 2; band++) {
    const y = rng.range(40, height - 40);
    g.fillStyle = "rgba(140,96,40,.4)";
    g.fillRect(0, y, width, 3);
    g.fillStyle = "rgba(255,236,190,.3)";
    g.fillRect(0, y + 3, width, 2);
  }

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
