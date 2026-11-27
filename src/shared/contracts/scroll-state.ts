export interface ScrollState {
  /** 0 at the top of the page, 1 at the bottom. */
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
