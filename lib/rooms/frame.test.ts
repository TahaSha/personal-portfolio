import { BufferGeometry, Float32BufferAttribute, Mesh, Vector3 } from "three";
import { expect, test } from "vitest";
import { surfaceFrame, toFrame } from "./frame";

// A plane in local XZ (normal local +Y), like the exported BoardSurface / MonitorSurface.
function plane(w: number, h: number) {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute([-w / 2, 0, -h / 2, w / 2, 0, -h / 2, w / 2, 0, h / 2, -w / 2, 0, h / 2], 3));
  return new Mesh(g);
}
const close = (a: Vector3, b: [number, number, number]) => b.forEach((v, i) => expect(a.getComponent(i)).toBeCloseTo(v));

test("a plane stood up on a wall facing +z gives size, centre and an upright basis", () => {
  const m = plane(2, 1);
  m.rotation.x = Math.PI / 2; // normal: local +Y → world +Z
  m.position.set(1, 2, 0.5);
  m.updateMatrixWorld(true);
  const f = surfaceFrame(m, new Vector3(1, 2, 10));
  expect(f.w).toBeCloseTo(2);
  expect(f.h).toBeCloseTo(1);
  close(f.centre, [1, 2, 0.5]);
  close(f.n, [0, 0, 1]); // towards the viewer
  close(f.v, [0, 1, 0]); // up
  close(f.u, [1, 0, 0]); // screen-right for that viewer
});

test("the basis follows a yawed surface and the viewer's side", () => {
  const m = plane(0.7, 0.4);
  m.rotation.set(Math.PI / 2, 0, 0);
  m.updateMatrixWorld(true);
  const f = surfaceFrame(m, new Vector3(0, 0, -5)); // seen from −z
  close(f.n, [0, 0, -1]);
  close(f.u, [-1, 0, 0]);
  expect(f.w).toBeCloseTo(0.7);
});

test("toFrame maps a world point into frame coordinates", () => {
  const m = plane(2, 1);
  m.rotation.x = Math.PI / 2;
  m.position.set(1, 2, 0.5);
  m.updateMatrixWorld(true);
  const f = surfaceFrame(m, new Vector3(1, 2, 10));
  expect(toFrame(f, new Vector3(1.3, 1.8, 0.5))).toEqual({ x: expect.closeTo(0.3), y: expect.closeTo(-0.2) });
});
