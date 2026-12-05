import { expect, test } from "vitest";
import { isPortrait, projectRect, surfaceFontSize } from "./surface";

test("projectRect maps NDC corners to a pixel box", () =>
  expect(projectRect([[-1, 1], [0, 0], [-0.5, 0.5]], 1000, 800)).toEqual({ x: 0, y: 0, w: 500, h: 400 }));

test("font size clamps between 11 and 17 px, board 15% larger", () => {
  expect(surfaceFontSize(200, "monitor")).toBe(11);
  expect(surfaceFontSize(2000, "monitor")).toBe(17);
  expect(surfaceFontSize(448, "monitor")).toBe(14);
  expect(surfaceFontSize(448, "board")).toBeCloseTo(16.1);
});

test("portrait boundary is 0.9", () => {
  expect(isPortrait(0.89)).toBe(true);
  expect(isPortrait(0.9)).toBe(false);
});
