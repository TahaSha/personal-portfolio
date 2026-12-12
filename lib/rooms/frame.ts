import { Vector3, type Mesh } from "three";

// A flat surface in world space: centre, size and an orthonormal basis as its viewer sees it
// (u screen-right, v up, n towards the viewer).
export interface Frame {
  centre: Vector3;
  u: Vector3;
  v: Vector3;
  n: Vector3;
  w: number;
  h: number;
}

// For the exported surface planes, which lie in their local XZ plane (normal local +Y).
export function surfaceFrame(mesh: Mesh, viewer: Vector3): Frame {
  const g = mesh.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2;
  const world = (x: number, z: number) => new Vector3(x, 0, z).applyMatrix4(mesh.matrixWorld);
  const centre = world(cx, cz);
  const ax = world(max.x, cz).sub(centre), az = world(cx, max.z).sub(centre);
  // Whichever local axis is nearer world-vertical runs up the surface.
  const [across, up] = Math.abs(ax.y) > Math.abs(az.y) ? [az, ax] : [ax, az];
  const v = up.clone().normalize();
  if (v.y < 0) v.negate();
  const n = across.clone().cross(v).normalize();
  if (n.dot(viewer.clone().sub(centre)) < 0) n.negate();
  return { centre, u: v.clone().cross(n), v, n, w: across.length() * 2, h: up.length() * 2 };
}

export const toFrame = (f: Frame, p: Vector3) => {
  const d = p.clone().sub(f.centre);
  return { x: d.dot(f.u), y: d.dot(f.v) };
};

export const fromFrame = (f: Frame, x: number, y: number, lift = 0) =>
  f.centre.clone().addScaledVector(f.u, x).addScaledVector(f.v, y).addScaledVector(f.n, lift);
