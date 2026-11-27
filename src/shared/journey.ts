/**
 * The scroll journey: an opening view, one stop per light, then a closing view, spread evenly over
 * scroll progress 0..1. The camera and the interface's progress rail both read it from here.
 */
export const JOURNEY_STOPS = 7;

/** Where on the journey (0..1) stop `index` (0-based) is reached. */
export const stopProgress = (index: number): number => (index + 1) / (JOURNEY_STOPS + 1);
