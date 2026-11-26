import { type BufferGeometry, type Material, Mesh, type Object3D, type Texture } from "three";

const isTexture = (value: unknown): value is Texture =>
  typeof value === "object" && value !== null && (value as Texture).isTexture === true;

function disposeMaterial(material: Material): void {
  for (const value of Object.values(material)) {
    if (isTexture(value)) value.dispose();
  }
  material.dispose();
}

/** Frees geometries, materials and their textures for everything under `root`. */
export function disposeObject(root: Object3D): void {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    (node.geometry as BufferGeometry).dispose();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials as Material[]) disposeMaterial(material);
  });
}
