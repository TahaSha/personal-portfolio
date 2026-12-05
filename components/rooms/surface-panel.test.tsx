import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { getPanel } from "@/lib/rooms/pins";
import { rooms } from "@/lib/rooms/store";
import { SurfacePanel } from "./surface-panel";

beforeEach(() => rooms.reset());
afterEach(cleanup);

const panel = () => screen.getByLabelText("Teaching career", { selector: "section" });

test("inactive panel is inert and hidden", () => {
  render(<SurfacePanel name="BoardSurface" side="teacher" label="Teaching career">x</SurfacePanel>);
  expect(panel()).toHaveAttribute("inert");
  expect(panel()).not.toHaveClass("on");
});

test("panel turns on only after the camera settles", () => {
  render(<SurfacePanel name="BoardSurface" side="teacher" label="Teaching career">x</SurfacePanel>);
  act(() => rooms.select("teacher"));
  expect(panel()).not.toHaveClass("on");
  act(() => rooms.settle());
  expect(panel()).toHaveClass("on");
  expect(panel()).not.toHaveAttribute("inert");
  expect(panel()).toHaveAttribute("tabindex", "0");
});

test("panel registers itself for pinning and unregisters on unmount", () => {
  const { unmount } = render(<SurfacePanel name="BoardSurface" side="teacher" label="Teaching career">x</SurfacePanel>);
  expect(getPanel("BoardSurface")).toBe(panel());
  unmount();
  expect(getPanel("BoardSurface")).toBeUndefined();
});
