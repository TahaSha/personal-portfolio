import { beforeEach, expect, test, vi } from "vitest";
import { rooms } from "./store";

beforeEach(() => rooms.reset());

test("starts on overview, settled", () => expect(rooms.get()).toEqual({ side: "overview", moving: false }));

test("select starts a move", () => {
  rooms.select("teacher");
  expect(rooms.get()).toEqual({ side: "teacher", moving: true });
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
  expect(rooms.get()).toEqual({ side: "engineer", moving: true });
});

test("settle stops moving and notifies", () => {
  rooms.select("engineer");
  const fn = vi.fn();
  rooms.subscribe(fn);
  rooms.settle();
  expect(rooms.get().moving).toBe(false);
  expect(fn).toHaveBeenCalledOnce();
});
