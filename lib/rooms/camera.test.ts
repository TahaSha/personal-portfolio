import { expect, test } from "vitest";
import { SHOTS, WALL_HALF_LENGTH, easeInOutCubic, lerpOrbit, orbitPosition, toOrbit } from "./camera";

const L = 16 / 10;

test("angles are ordered teacher < overview < engineer", () => {
  const [t, o, e] = (["teacher", "overview", "engineer"] as const).map((s) => toOrbit(SHOTS[s], L).a);
  expect(t).toBeCloseTo(0.037, 2);
  expect(o).toBeCloseTo(1.536, 2);
  expect(e).toBeCloseTo(3.187, 2);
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
