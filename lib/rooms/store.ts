import { useSyncExternalStore } from "react";

export type Side = "overview" | "teacher" | "engineer";
export interface RoomState {
  side: Side;
  moving: boolean;
  /** Index of the open career card in this room's papers, or null. */
  paper: number | null;
  /** Paper lifted by pointer hover or keyboard focus. */
  hover: number | null;
}

const INITIAL: RoomState = { side: "overview", moving: false, paper: null, hover: null };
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
    set({ side, moving: true, paper: null, hover: null });
  },
  settle() {
    if (state.moving) set({ ...state, moving: false });
  },
  open(i: number) {
    if (state.side === "overview" || state.moving) return;
    set({ ...state, paper: i });
  },
  close() {
    if (state.paper !== null) set({ ...state, paper: null });
  },
  step(dir: 1 | -1, count: number) {
    if (state.paper !== null) set({ ...state, paper: (state.paper + dir + count) % count });
  },
  hover(i: number | null) {
    if (i !== state.hover) set({ ...state, hover: i });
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
