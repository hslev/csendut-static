import { JOURNEY_STOPS } from "@shared/journey";
import { Vector3 } from "three";

/** One camera stop per Station. This is a count of stops, not a description of any Station. */
export const STOP_COUNT = JOURNEY_STOPS;

const RING_RADIUS = 6;
/** The first stop sits front-left of the pile. The rest follow clockwise around it. */
const START_DEGREES = 150;
const STEP_DEGREES = 40;

/** Height of each stop's point on the ring above the ground. */
const STOP_HEIGHT = 0.6;

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Angle in the ground plane (radians, 0 = +x, counting from +x toward +z) of stop `index`. */
export const stopAngle = (index: number): number => radians(START_DEGREES + index * STEP_DEGREES);

/** The point on the ring, round the pile, that the camera turns toward at stop `index`. */
export function stopPosition(index: number): Vector3 {
  const angle = stopAngle(index);
  return new Vector3(Math.cos(angle) * RING_RADIUS, STOP_HEIGHT, Math.sin(angle) * RING_RADIUS);
}
