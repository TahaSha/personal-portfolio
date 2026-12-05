import { cleanup, render, screen } from "@testing-library/react";
import posthog from "posthog-js";
import { afterEach, expect, test, vi } from "vitest";
import { Experience } from "./experience";
import { Loader } from "./loader";

vi.mock("posthog-js", () => ({ default: { capture: vi.fn() } }));
vi.mock("@/lib/rooms/webgl", () => ({ supportsWebGL: () => false }));
afterEach(cleanup);

test("no WebGL shows the fallback with all content and both CVs", () => {
  render(<Experience board={<p>BOARD</p>} monitor={<p>MONITOR</p>} overview={<p>OVERVIEW</p>} />);
  expect(screen.getByText("BOARD")).toBeVisible();
  expect(screen.getByText("MONITOR")).toBeVisible();
  expect(screen.getByText("OVERVIEW")).toBeVisible();
  expect(posthog.capture).toHaveBeenCalledWith("webgl_fallback_shown", { reason: "no_webgl" });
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
