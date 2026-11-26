import type { PerspectiveCamera, Scene } from "three";

/** Contract every scene implements. The engine drives it. The scene never touches the DOM. */
export interface EngineScene {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  /** Called every frame. `dt` is seconds since the last frame, `elapsed` is total seconds. */
  update(dt: number, elapsed: number): void;
  /** Called on init and whenever the canvas size changes, with CSS pixel dimensions. */
  resize(width: number, height: number): void;
  /** Free every GPU resource the scene created. */
  dispose(): void;
}
