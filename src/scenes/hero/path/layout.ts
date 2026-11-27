import { JOURNEY_STOPS, stopProgress } from "@shared/journey";
import { Vector3 } from "three";

/** One light per Station. This is a count of lights, not a description of any Station. */
export const LIGHT_COUNT = JOURNEY_STOPS;

const RING_RADIUS = 6;
/** The first light sits front-left of the pile. The rest follow clockwise around it. */
const START_DEGREES = 150;
const STEP_DEGREES = 40;

/** Height of each light above the ground. */
export const LIGHT_HEIGHT = 0.6;

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Angle in the ground plane (radians, 0 = +x, counting from +x toward +z) of light `index`. */
export const lightAngle = (index: number): number => radians(START_DEGREES + index * STEP_DEGREES);

export function lightPosition(index: number): Vector3 {
  const angle = lightAngle(index);
  return new Vector3(Math.cos(angle) * RING_RADIUS, LIGHT_HEIGHT, Math.sin(angle) * RING_RADIUS);
}

/**
 * Where on the journey (0..1) the camera is closest to light `index`. The camera path has the
 * opening view, then one control point per light, then the closing view, and is sampled evenly
 * by control point, so light i sits at (i + 1) / (LIGHT_COUNT + 1).
 */
export const lightProgress = stopProgress;
