import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { rooms } from "@/lib/rooms/store";
import { TopBar } from "./top-bar";

vi.mock("posthog-js", () => ({ default: { capture: vi.fn() } }));
beforeEach(() => rooms.reset());
afterEach(cleanup);

test("switch selects sides and reflects aria-pressed", async () => {
  render(<TopBar />);
  await userEvent.click(screen.getByRole("button", { name: "Teacher" }));
  expect(rooms.get().side).toBe("teacher");
  expect(screen.getByRole("button", { name: "Teacher" })).toHaveAttribute("aria-pressed", "true");
});

test("CV is a direct teaching link on the teacher side", async () => {
  render(<TopBar />);
  await userEvent.click(screen.getByRole("button", { name: "Teacher" }));
  expect(screen.getByRole("link", { name: /download cv/i })).toHaveAttribute("href", "/cv/Taha_Shalaby_Teaching_CV.pdf");
});

test("CV opens a two-item menu on the overview", async () => {
  render(<TopBar />);
  await userEvent.click(screen.getByRole("button", { name: /download cv/i }));
  expect(await screen.findAllByRole("menuitem")).toHaveLength(2);
});

test("Escape returns to overview", async () => {
  rooms.select("engineer");
  render(<TopBar />);
  await userEvent.keyboard("{Escape}");
  expect(rooms.get().side).toBe("overview");
});

test("back button only shows off the overview", () => {
  render(<TopBar />);
  expect(screen.queryByRole("button", { name: "Back to overview" })).toBeNull();
  act(() => rooms.select("teacher"));
  expect(screen.getByRole("button", { name: "Back to overview" })).toBeVisible();
});
