import { useSyncExternalStore } from "react";

export type Side = "overview" | "teacher" | "engineer";
export interface RoomState {
  side: Side;
  moving: boolean;
}

const INITIAL: RoomState = { side: "overview", moving: false };
let state = INITIAL;
const listeners = new Set<() => void>();

function set(next: RoomState) {
  state = next;
  listeners.forEach((fn) => fn());
}

export const rooms = {
  get: () => state,
  select(side: Side) {
    if (side === state.side && !state.moving) return;
    set({ side, moving: true });
  },
  settle() {
    if (state.moving) set({ ...state, moving: false });
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
  // tests only
  reset() {
    state = INITIAL;
    listeners.clear();
  },
};

export function useRooms(): RoomState {
  return useSyncExternalStore(rooms.subscribe, rooms.get, () => INITIAL);
}
