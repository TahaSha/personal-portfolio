import { expect, test } from "vitest";
import { teachingRoles } from "@/lib/data/resume";
import { BULLETIN, PAPERS, WIGGLE_S, boardSlots, nearestSlot, pickWiggle, wiggleAngle } from "./papers";

const DEG4 = (4 * Math.PI) / 180;

test("rooms hold the agreed papers in order", () => {
  expect(PAPERS.teacher.map((p) => p.kind)).toEqual(["role", "role", "role", "role", "role", "certs", "photos", "skills"]);
  expect(PAPERS.engineer.map((p) => p.kind)).toEqual(["role", "role", "role", "projects", "skills", "education"]);
  expect(PAPERS.teacher[0].label).toBe(teachingRoles[0].org);
  const all = [...PAPERS.teacher, ...PAPERS.engineer];
  expect(new Set(all.map((p) => p.id)).size).toBe(14);
  expect(new Set(all.map((p) => p.name)).size).toBe(14); // two roles share a school, so names carry dates
  expect(PAPERS.teacher[0].name).toBe(`${teachingRoles[0].org}, ${teachingRoles[0].start} – ${teachingRoles[0].end}`);
  expect(PAPERS.teacher[5].name).toBe("Certifications");
});

test("board slots stay on the board and never overlap", () => {
  const s = boardSlots(8, BULLETIN.w, BULLETIN.h);
  expect(s).toHaveLength(8);
  for (const a of s) {
    expect(Math.abs(a.x)).toBeLessThan(BULLETIN.w / 2 - 0.15);
    expect(Math.abs(a.y)).toBeLessThan(BULLETIN.h / 2 - 0.17);
    expect(Math.abs(a.tilt)).toBeLessThanOrEqual(DEG4);
  }
  for (const a of s) for (const b of s) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.3);
  expect(boardSlots(8, 1.22, 1.48)).toEqual(s); // deterministic
});

test("nearestSlot picks the closest centre", () =>
  expect(nearestSlot({ x: 0.31, y: 0 }, [{ x: 0, y: 0 }, { x: 0.3, y: 0 }])).toBe(1));

test("pickWiggle never repeats the last paper", () => {
  expect(pickWiggle(8, 3, () => 3 / 8)).not.toBe(3);
  for (let i = 0; i < 50; i++) expect(pickWiggle(8, 7, Math.random)).toBeLessThan(8);
  expect(pickWiggle(1, 0, Math.random)).toBe(0);
});

test("wiggle starts and ends at rest and stays small", () => {
  expect(wiggleAngle(0)).toBeCloseTo(0);
  expect(wiggleAngle(WIGGLE_S)).toBe(0);
  expect(wiggleAngle(-1)).toBe(0);
  for (let t = 0; t <= WIGGLE_S; t += 0.05) expect(Math.abs(wiggleAngle(t))).toBeLessThanOrEqual(DEG4);
});
