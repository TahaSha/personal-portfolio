import { beforeEach, expect, test, vi } from "vitest";
import { rooms } from "./store";

beforeEach(() => rooms.reset());

test("starts on overview, settled", () => expect(rooms.get()).toEqual({ side: "overview", moving: false, paper: null, hover: null }));

test("select starts a move", () => {
  rooms.select("teacher");
  expect(rooms.get()).toMatchObject({ side: "teacher", moving: true });
});

test("re-selecting the settled side is a no-op", () => {
  rooms.select("teacher");
  rooms.settle();
  const fn = vi.fn();
  rooms.subscribe(fn);
  rooms.select("teacher");
  expect(fn).not.toHaveBeenCalled();
});

test("selecting mid-flight retargets and stays moving", () => {
  rooms.select("teacher");
  rooms.select("engineer");
  expect(rooms.get()).toMatchObject({ side: "engineer", moving: true });
});

test("settle stops moving and notifies", () => {
  rooms.select("engineer");
  const fn = vi.fn();
  rooms.subscribe(fn);
  rooms.settle();
  expect(rooms.get().moving).toBe(false);
  expect(fn).toHaveBeenCalledOnce();
});

test("open only works when settled in a room", () => {
  rooms.open(2);
  expect(rooms.get().paper).toBeNull(); // overview
  rooms.select("teacher");
  rooms.open(2);
  expect(rooms.get().paper).toBeNull(); // still flying
  rooms.settle();
  rooms.open(2);
  expect(rooms.get().paper).toBe(2);
});

test("step wraps both ways and close clears", () => {
  rooms.select("teacher");
  rooms.settle();
  rooms.open(0);
  rooms.step(-1, 8);
  expect(rooms.get().paper).toBe(7);
  rooms.step(1, 8);
  expect(rooms.get().paper).toBe(0);
  rooms.close();
  expect(rooms.get().paper).toBeNull();
  rooms.step(1, 8);
  expect(rooms.get().paper).toBeNull(); // no card, nothing to step
});

test("changing side closes the card and clears hover", () => {
  rooms.select("teacher");
  rooms.settle();
  rooms.open(3);
  rooms.hover(1);
  rooms.select("engineer");
  expect(rooms.get()).toMatchObject({ paper: null, hover: null });
});
