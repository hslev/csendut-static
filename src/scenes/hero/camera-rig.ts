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
    new Vector3(0, 1.2, 0),
    new Vector3(0.2, 0.7, 0),
    new Vector3(-0.2, 0.6, 0),
    new Vector3(0, 0.2, 0),
  ]);
  const target = new Vector3();

  return {
    apply(progress: number): void {
      path.getPoint(progress, camera.position);
      focus.getPoint(progress, target);
      camera.lookAt(target);
    },
  };
}
