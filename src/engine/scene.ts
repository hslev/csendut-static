import type { PerspectiveCamera, Scene } from "three";

/** Contract every scene implements. The engine drives it. The scene never touches the DOM. */
export interface EngineScene {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  /** Called every frame. `dt` is seconds since the last frame, `elapsed` is total seconds. */
  update(dt: number, elapsed: number): void;
  /**
   * Pose the scene for the current inputs with no time passing: no easing toward the target and
   * no drift. Used for reduced motion, where a frame is drawn only when an input changes.
   */
  still(): void;
  /** Called on init and whenever the canvas size changes, with CSS pixel dimensions. */
  resize(width: number, height: number): void;
  /** Free every GPU resource the scene created. */
  dispose(): void;
}
