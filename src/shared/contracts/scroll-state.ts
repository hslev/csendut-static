export interface ScrollState {
  /** Journey position: 0 on the first section, 1 on the last, one even step per section. */
  progress: number;
  /** `id` of the section currently in view, or null above the first one. */
  activeSection: string | null;
  /** Viewport height in CSS pixels, used for hero-relative effects. */
  viewportHeight: number;
  /** True once the visitor has scrolled from the opening view to the content. It never resets. */
  passedHero: boolean;
}

export const INITIAL_SCROLL_STATE: ScrollState = {
  progress: 0,
  activeSection: null,
  viewportHeight: 0,
  passedHero: false,
};
