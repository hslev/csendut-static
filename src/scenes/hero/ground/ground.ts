import type { Rng } from "@shared/rng";
import {
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
} from "three";

const SIZE = 256;

/** Tileable value noise: a lattice of random values, smoothly interpolated. */
function valueNoise(rng: Rng, period: number): (x: number, y: number) => number {
  const lattice = new Float32Array(period * period);
  for (let i = 0; i < lattice.length; i++) lattice[i] = rng.next();
  return (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % period) + period) % period;
    const y0 = ((iy % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const a = lattice[y0 * period + x0] ?? 0;
    const b = lattice[y0 * period + x1] ?? 0;
    const c = lattice[y1 * period + x0] ?? 0;
    const d = lattice[y1 * period + x1] ?? 0;
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

/**
 * Fine dust: layered noise with wind ripples and speckle, turned into a colour map and a normal
 * map. Colours sit in the page palette's brown range.
 */
function createDustMaps(rng: Rng): { map: CanvasTexture; normal: CanvasTexture } {
  const octaves = [
    { period: 4, amount: 0.5, noise: valueNoise(rng, 4) },
    { period: 8, amount: 0.25, noise: valueNoise(rng, 8) },
    { period: 16, amount: 0.13, noise: valueNoise(rng, 16) },
    { period: 32, amount: 0.07, noise: valueNoise(rng, 32) },
  ];
  const ripple = valueNoise(rng, 4);
  const height = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let h = 0;
      for (const o of octaves)
        h += o.noise((x / SIZE) * o.period, (y / SIZE) * o.period) * o.amount;
      h +=
        Math.sin(
          ((x * 0.9 + y * 0.35) / SIZE) * Math.PI * 2 * 14 +
            ripple((x / SIZE) * 4, (y / SIZE) * 4) * 6,
        ) * 0.03;
      height[y * SIZE + x] = h + (rng.next() - 0.5) * 0.1;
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
      const h = height[i] ?? 0;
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

      const t = Math.max(0, Math.min(1, (h - 0.25) * 1.15));
      const fleck = rng.next();
      let r = 46 + t * 40;
      let g = 33 + t * 28;
      let b = 23 + t * 20;
      if (fleck < 0.05) {
        r += 40;
        g += 32;
        b += 24;
      } else if (fleck < 0.1) {
        r -= 24;
        g -= 20;
        b -= 16;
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
    texture.repeat.set(10, 10);
    texture.anisotropy = 4;
  }
  map.colorSpace = SRGBColorSpace;
  return { map, normal };
}

/** Dusty ground that fades into the page background through the scene's fog. */
export function createGround(rng: Rng): Mesh {
  const { map, normal } = createDustMaps(rng);
  const ground = new Mesh(
    new PlaneGeometry(60, 60),
    new MeshStandardMaterial({
      map,
      normalMap: normal,
      normalScale: new Vector2(1.4, 1.4),
      roughness: 1,
      metalness: 0,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  return ground;
}
