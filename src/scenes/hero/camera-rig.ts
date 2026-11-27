import { clamp, smoothstep } from "@shared/math";
import { CatmullRomCurve3, type PerspectiveCamera, Vector3 } from "three";
import { LIGHT_COUNT, lightAngle, lightPosition } from "./path/layout";

const DEGREES = Math.PI / 180;

/** The pile's focus point: a little above the ground, at its middle. */
const PILE = new Vector3(0, 0.66, 0);

/** The camera orbits outside the ring of lights, looking in, so lights pass through the
 *  foreground while the pile glows in the middle. */
const ORBIT_RADIUS = 9;
const ORBIT_HEIGHT = 2.3;
/** How far before each light the camera stops, so the light sits to one side of the frame. */
const LEAD = 20 * DEGREES;

/** Opening view (the pile between headline and title) and closing view, back at the pile. */
const OPENING = { angle: 90 * DEGREES, radius: 9.6, height: 3.4 };
const CLOSING = { angle: 90 * DEGREES + Math.PI * 2, radius: 7.6, height: 2.4 };

const onOrbit = (angle: number, radius: number, height: number): Vector3 =>
  new Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * radius);

/**
 * The walk along the Path: the opening view, a stop beside each of the seven lights as the camera
 * circles the pile, then the closing view. Scroll progress 0..1 moves along it, and light `i` is
 * passed at progress (i + 1) / (LIGHT_COUNT + 1).
 *
 * Wide screens frame both the pile and the light. Narrow, tall ones pull back and favor the light,
 * and at the top of the page they aim lower so the pile sits between the headline and the title.
 */
export function createCameraRig(camera: PerspectiveCamera) {
  const stops = [onOrbit(OPENING.angle, OPENING.radius, OPENING.height)];
  for (let i = 0; i < LIGHT_COUNT; i++) {
    stops.push(onOrbit(lightAngle(i) - LEAD, ORBIT_RADIUS, ORBIT_HEIGHT));
  }
  stops.push(onOrbit(CLOSING.angle, CLOSING.radius, CLOSING.height));
  const path = new CatmullRomCurve3(stops);

  /** Look target for each stop: the pile blended toward the light being passed. */
  const buildFocus = (mix: number): CatmullRomCurve3 => {
    const targets = [PILE.clone()];
    for (let i = 0; i < LIGHT_COUNT; i++) targets.push(PILE.clone().lerp(lightPosition(i), mix));
    targets.push(PILE.clone());
    return new CatmullRomCurve3(targets);
  };

  let focusCurve = buildFocus(0.5);
  let pullBack = 1;
  let openingAim = 0;
  /** Where the camera is looking this frame. Read it after `apply`. */
  const focus = new Vector3();

  return {
    focus,
    /** Frames for the viewport shape: pass width / height. */
    setAspect(aspect: number): void {
      pullBack = aspect < 1 ? 1.35 : aspect < 1.4 ? 1.1 : 1;
      openingAim = aspect < 1 ? -0.85 : aspect < 1.4 ? -1.1 : -1.35;
      focusCurve = buildFocus(aspect < 1 ? 0.8 : aspect < 1.4 ? 0.6 : 0.5);
    },
    apply(progress: number): void {
      const t = clamp(progress, 0, 1);
      path.getPoint(t, camera.position);
      focusCurve.getPoint(t, focus);
      // The lower aim only matters at the top of the page, where the headline sits.
      focus.y += openingAim * (1 - smoothstep(0, 0.1, t));
      camera.position.sub(focus).multiplyScalar(pullBack).add(focus);
      camera.lookAt(focus);
    },
  };
}
