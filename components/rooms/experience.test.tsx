import { cleanup, render, screen } from "@testing-library/react";
import posthog from "posthog-js";
import { afterEach, expect, test, vi } from "vitest";
import { Experience } from "./experience";
import { Loader } from "./loader";

vi.mock("posthog-js", () => ({ default: { capture: vi.fn() } }));
const gl = vi.hoisted(() => ({ on: false }));
vi.mock("@/lib/rooms/webgl", () => ({ supportsWebGL: () => gl.on }));
vi.mock("next/dynamic", () => ({ default: () => () => null })); // no 3D scene in jsdom
afterEach(() => {
  cleanup();
  gl.on = false;
});
const cards = { teacher: [<p key="t">TEACHER CARD</p>], engineer: [<p key="e">ENGINEER CARD</p>] };

test("no WebGL shows the fallback with all content and both CVs", () => {
  render(<Experience board={<p>BOARD</p>} monitor={<p>MONITOR</p>} overview={<p>OVERVIEW</p>} cards={cards} />);
  expect(screen.getByText("BOARD")).toBeVisible();
  expect(screen.getByText("MONITOR")).toBeVisible();
  expect(screen.getByText("OVERVIEW")).toBeVisible();
  expect(posthog.capture).toHaveBeenCalledWith("webgl_fallback_shown", { reason: "no_webgl" });
});

test("with WebGL, both rooms' cards are in the page and the old panels are gone", () => {
  gl.on = true;
  render(<Experience board={<p>BOARD</p>} monitor={<p>MONITOR</p>} overview={<p>OVERVIEW</p>} cards={cards} />);
  expect(screen.getByText("TEACHER CARD")).toBeInTheDocument();
  expect(screen.getByText("ENGINEER CARD")).toBeInTheDocument();
  expect(screen.queryByText("BOARD")).toBeNull();
  expect(screen.queryByRole("region", { name: "Teaching career" })).toBeNull();
});

test("loader offers both CVs before the scene is ready", () => {
  render(<Loader progress={12} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "12");
  expect(screen.getAllByRole("link", { name: /cv/i })).toHaveLength(2);
});

test("loader steps aside once loading is complete", () => {
  render(<Loader progress={100} />);
  expect(screen.getByTestId("rooms-loader")).toHaveAttribute("inert");
});
