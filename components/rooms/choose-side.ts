import posthog from "posthog-js";
import { rooms, type Side } from "@/lib/rooms/store";

// Every way of picking a side (top bar, Esc, back button, room click) goes through here.
export function chooseSide(side: Side) {
  rooms.select(side);
  posthog.capture("side_selected", { side });
}
