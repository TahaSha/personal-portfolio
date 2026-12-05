"use client";

import type { ReactNode } from "react";
import type { SurfaceName } from "@/lib/rooms/nodes";
import { registerPanel } from "@/lib/rooms/pins";
import { useRooms } from "@/lib/rooms/store";
import { cn } from "@/lib/utils";

export function SurfacePanel({
  name,
  side,
  label,
  children,
}: {
  name: SurfaceName;
  side: "teacher" | "engineer";
  label: string;
  children: ReactNode;
}) {
  const rooms = useRooms();
  // Only show once the camera has landed, so text never smears across a flight.
  const on = rooms.side === side && !rooms.moving;
  return (
    <section
      ref={(el) => registerPanel(name, el)}
      aria-label={label}
      tabIndex={0}
      inert={!on}
      className={cn("screen", on && "on")}
    >
      {children}
    </section>
  );
}
