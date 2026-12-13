import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import posthog from "posthog-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { sound } from "@/lib/rooms/sound";
import { rooms } from "@/lib/rooms/store";
import { RoomMusic, SoundToggle, SPOTIFY_API } from "./room-music";

vi.mock("posthog-js", () => ({ default: { capture: vi.fn() } }));
const spotifyScript = () => document.querySelector(`script[src="${SPOTIFY_API}"]`);
beforeEach(() => {
  rooms.reset();
  sound.reset();
  spotifyScript()?.remove();
  delete window.onSpotifyIframeApiReady;
});
afterEach(cleanup);

test("sound is on by default", () => {
  render(<SoundToggle />);
  expect(screen.getByRole("button", { name: "Sound" })).toHaveAttribute("aria-pressed", "true");
});

test("muting fires analytics and is remembered", async () => {
  render(<SoundToggle />);
  await userEvent.click(screen.getByRole("button", { name: "Sound" }));
  expect(posthog.capture).toHaveBeenCalledWith("sound_toggled", { on: false });
  expect(localStorage.getItem("rooms-sound")).toBe("off");
});

test("Spotify only loads once you arrive in a room", () => {
  render(<RoomMusic />);
  expect(spotifyScript()).toBeNull();
  act(() => (rooms.select("teacher"), rooms.settle()));
  expect(spotifyScript()).not.toBeNull();
});

test("muted visitors never load Spotify", () => {
  sound.set(false);
  render(<RoomMusic />);
  act(() => (rooms.select("engineer"), rooms.settle()));
  expect(spotifyScript()).toBeNull();
});
