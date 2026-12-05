import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { rooms } from "@/lib/rooms/store";
import { LookHint } from "./look-hint";

beforeEach(() => rooms.reset());
afterEach(cleanup);

test("shows once settled in a room, not on the overview or mid-flight", () => {
  render(<LookHint />);
  expect(screen.queryByText("Drag to look around")).toBeNull();
  act(() => rooms.select("teacher"));
  expect(screen.queryByText("Drag to look around")).toBeNull();
  act(() => rooms.settle());
  expect(screen.getByText("Drag to look around")).toBeInTheDocument();
});

test("goes away for good after the first drag on the scene", () => {
  const canvas = document.body.appendChild(document.createElement("canvas"));
  render(<LookHint />);
  act(() => (rooms.select("engineer"), rooms.settle()));
  fireEvent.pointerMove(canvas, { buttons: 1 });
  expect(screen.queryByText("Drag to look around")).toBeNull();
  act(() => (rooms.select("teacher"), rooms.settle()));
  expect(screen.queryByText("Drag to look around")).toBeNull();
  canvas.remove();
});
