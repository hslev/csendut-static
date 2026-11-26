import { WebGLRenderer } from "three";
import type { QualityBudget } from "./quality";

export interface RendererHandle {
  renderer: WebGLRenderer;
  /** Sizes the drawing buffer to `width` x `height` CSS pixels, honoring the DPR cap. */
  setSize(width: number, height: number): void;
  dispose(): void;
}

/** Returns null when WebGL is unavailable so the caller can fall back to the static page. */
export function createRenderer(
  canvas: HTMLCanvasElement,
  budget: QualityBudget,
): RendererHandle | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: budget.antialias,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, budget.maxPixelRatio));
  renderer.shadowMap.enabled = budget.shadowMapSize > 0;
  return {
    renderer,
    setSize: (width, height) => renderer.setSize(width, height, false),
    dispose: () => renderer.dispose(),
  };
}
