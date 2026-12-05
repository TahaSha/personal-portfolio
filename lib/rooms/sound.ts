import { useSyncExternalStore } from "react";

// Room music on/off, remembered between visits. On by default (Taha, 2026-12-05).
const KEY = "rooms-sound";
const subs = new Set<() => void>();
let on: boolean | null = null; // read from storage on first use

export const sound = {
  get(): boolean {
    if (on === null) {
      try {
        on = localStorage.getItem(KEY) !== "off";
      } catch {
        on = true;
      }
    }
    return on;
  },
  set(next: boolean) {
    on = next;
    try {
      localStorage.setItem(KEY, next ? "on" : "off");
    } catch {
      // storage blocked: the choice lasts for this visit only
    }
    subs.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  },
  /** tests only */
  reset() {
    on = null;
    localStorage.removeItem(KEY);
  },
};

export const useSound = () => useSyncExternalStore(sound.subscribe, sound.get, () => true);
