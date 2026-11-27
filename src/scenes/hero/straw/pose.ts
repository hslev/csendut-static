import { type Matrix4, Quaternion, Vector3 } from "three";
import type { StrawPiece } from "./pile";

const UP = new Vector3(0, 1, 0);
const direction = new Vector3();
const spin = new Quaternion();
const scale = new Vector3();
const rotation = new Quaternion();
const position = new Vector3();

/** The rotation of a resting straw: its heading and tilt, then its spin around its own axis. */
export function pieceRotation(piece: StrawPiece, out: Quaternion): Quaternion {
  const horizontal = Math.cos(piece.pitch);
  direction.set(
    Math.cos(piece.yaw) * horizontal,
    Math.sin(piece.pitch),
    Math.sin(piece.yaw) * horizontal,
  );
  out.setFromUnitVectors(UP, direction);
  spin.setFromAxisAngle(UP, piece.roll);
  return out.multiply(spin);
}

/** Writes the instance matrix of a resting straw into `out`. */
export function pieceMatrix(piece: StrawPiece, out: Matrix4): Matrix4 {
  pieceRotation(piece, rotation);
  scale.set(piece.radius, piece.length, piece.radius);
  return out.compose(position.set(piece.x, piece.y, piece.z), rotation, scale);
}
