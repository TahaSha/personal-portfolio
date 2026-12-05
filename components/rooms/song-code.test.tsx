import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { rooms } from "@/lib/rooms/store";
import { SongCode } from "./song-code";

beforeEach(() => rooms.reset());
afterEach(cleanup);

const arrive = (side: "teacher" | "engineer") => act(() => (rooms.select(side), rooms.settle()));

test("hidden on the overview and while flying", () => {
  render(<SongCode />);
  expect(screen.queryByRole("link")).toBeNull();
  act(() => rooms.select("teacher"));
  expect(screen.queryByRole("link")).toBeNull();
});

test("classroom opens Mathematics in a new tab, at 1:55", () => {
  render(<SongCode />);
  arrive("teacher");
  const link = screen.getByRole("link", { name: /Mathematics – Mos Def/ });
  expect(link).toHaveAttribute("href", "https://open.spotify.com/track/3gRlmtdCyNoKiyozn2pqc9#1:55");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
});

test("office opens Can't Tell Me Nothing from the start", () => {
  render(<SongCode />);
  arrive("engineer");
  expect(screen.getByRole("link", { name: /Can't Tell Me Nothing – Kanye West/ })).toHaveAttribute(
    "href",
    "https://open.spotify.com/track/0mEdbdeRFQwBhN4xfyIeUM",
  );
});
