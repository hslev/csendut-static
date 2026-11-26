import { CatmullRomCurve3, type PerspectiveCamera, Vector3 } from "three";

/** Maps scroll progress (0..1) to a camera position and look target along two curves. */
export function createCameraRig(camera: PerspectiveCamera) {
  const path = new CatmullRomCurve3([
    new Vector3(0, 3.4, 9.6),
    new Vector3(4.2, 2.3, 6.6),
    new Vector3(-3.6, 1.7, 5.2),
    new Vector3(-1.2, 5.6, 5.4),
  ]);
  const focus = new CatmullRomCurve3([
    new Vector3(0, 0.7, 0),
    new Vector3(0.2, 0.62, 0),
    new Vector3(-0.2, 0.6, 0),
    new Vector3(0, 0.2, 0),
  ]);
  const target = new Vector3();
  // Wide screens use the path as drawn. Narrow, tall ones pull back and aim lower so the
  // subject still fits between the page's headline and title.
  let distance = 1;
  let aim = 0;

  return {
    /** Frames for the viewport shape: pass width / height. */
    setAspect(aspect: number): void {
      distance = aspect < 1 ? 1.4 : aspect < 1.4 ? 1.12 : 1;
      aim = aspect < 1 ? -0.85 : aspect < 1.4 ? -0.3 : 0;
    },
    apply(progress: number): void {
      path.getPoint(progress, camera.position);
      focus.getPoint(progress, target);
      target.y += aim;
      camera.position.sub(target).multiplyScalar(distance).add(target);
      camera.lookAt(target);
    },
  };
}
