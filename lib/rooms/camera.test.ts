import { expect, test } from "vitest";
import { LOOK_RIGHT, SHOTS, WALL_HALF_LENGTH, applyLook, easeInOutCubic, lerpOrbit, lookOffset, orbitPosition, toOrbit } from "./camera";

const L = 16 / 10;

test("angles are ordered teacher < overview < engineer", () => {
  const [t, o, e] = (["teacher", "overview", "engineer"] as const).map((s) => toOrbit(SHOTS[s], L).a);
  expect(t).toBeCloseTo(-0.015, 2);
  expect(o).toBeCloseTo(1.536, 2);
  expect(e).toBeCloseTo(3.432, 2);
});

test("lerp endpoints equal the shots", () => {
  const a = toOrbit(SHOTS.teacher, L), b = toOrbit(SHOTS.engineer, L);
  expect(orbitPosition(lerpOrbit(a, b, 0))).toEqual(orbitPosition(a).map((n) => expect.closeTo(n, 5)));
  expect(orbitPosition(lerpOrbit(a, b, 1))).toEqual(orbitPosition(b).map((n) => expect.closeTo(n, 5)));
});

test.each([
  ["teacher", "engineer"],
  ["engineer", "teacher"],
  ["overview", "engineer"],
  ["teacher", "overview"],
] as const)("%s → %s never passes through the wall", (f, t) => {
  const a = toOrbit(SHOTS[f], L), b = toOrbit(SHOTS[t], L);
  for (let i = 0; i <= 200; i++) {
    const [x, , z] = orbitPosition(lerpOrbit(a, b, easeInOutCubic(i / 200)));
    if (Math.abs(z) < 0.2) expect(x).toBeGreaterThan(WALL_HALF_LENGTH + 0.1);
  }
});

test("retargeting from mid-flight is continuous", () => {
  const mid = lerpOrbit(toOrbit(SHOTS.overview, L), toOrbit(SHOTS.teacher, L), 0.5);
  const next = lerpOrbit(mid, toOrbit(SHOTS.engineer, L), 0);
  expect(orbitPosition(next)).toEqual(orbitPosition(mid).map((n) => expect.closeTo(n, 5)));
});

test("portrait pulls the camera back", () => {
  expect(toOrbit(SHOTS.teacher, 0.46).r).toBeGreaterThan(toOrbit(SHOTS.teacher, L).r * 1.8);
});

test("easing is clamped at the ends", () => {
  expect(easeInOutCubic(0)).toBe(0);
  expect(easeInOutCubic(1)).toBe(1);
});

test("look offset is clamped to ±30° yaw and ±10° pitch", () => {
  const deg = (r: number) => (r * 180) / Math.PI;
  expect(deg(lookOffset(5000, 1000, 1000, 800).yaw)).toBeCloseTo(30);
  expect(deg(lookOffset(-5000, 0, 1000, 800).yaw)).toBeCloseTo(-30);
  expect(deg(lookOffset(0, -5000, 1000, 800).pitch)).toBeCloseTo(-10);
  expect(deg(lookOffset(250, 200, 1000, 800).yaw)).toBeCloseTo(15);
  expect(deg(lookOffset(250, 200, 1000, 800).pitch)).toBeCloseTo(5);
});

test("a new drag carries on from where the view was left", () => {
  const deg = (r: number) => (r * 180) / Math.PI;
  const first = lookOffset(250, 0, 1000, 800);
  expect(deg(lookOffset(100, 0, 1000, 800, first).yaw)).toBeCloseTo(21);
  expect(deg(lookOffset(5000, 0, 1000, 800, first).yaw)).toBeCloseTo(30);
});

test("the office turns up to 120° right, still 30° left", () => {
  const deg = (r: number) => (r * 180) / Math.PI;
  expect(deg(lookOffset(-5000, 0, 1000, 800, undefined, LOOK_RIGHT.engineer).yaw)).toBeCloseTo(-120);
  expect(deg(lookOffset(5000, 0, 1000, 800, undefined, LOOK_RIGHT.engineer).yaw)).toBeCloseTo(30);
  expect(deg(lookOffset(-5000, 0, 1000, 800, undefined, LOOK_RIGHT.teacher).yaw)).toBeCloseTo(-30);
});

test("applyLook turns about the camera and keeps zero offset still", () => {
  const pos: [number, number, number] = [0, 1, 5], look: [number, number, number] = [0, 1, 0];
  expect(applyLook(pos, look, 0, 0)).toEqual(look.map((n) => expect.closeTo(n, 9)));
  const left = applyLook(pos, look, Math.PI / 2, 0); // looking down −z, +yaw turns left (towards −x)
  expect(left[0]).toBeCloseTo(-5);
  expect(left[2]).toBeCloseTo(5);
  expect(applyLook(pos, look, 0, Math.PI / 4)[1]).toBeCloseTo(6);
});
