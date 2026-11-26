/** The page is fully usable without the scene. This only tells CSS which mode we are in. */
export function markScene(state: "on" | "off"): void {
  document.documentElement.dataset.scene = state;
}
