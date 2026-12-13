"use client";

import { Pointer } from "lucide-react";
import { useEffect, useState } from "react";
import { useRooms } from "@/lib/rooms/store";

// "Drag to look around", shown when settled in a room until the first drag on the scene.
export function LookHint() {
  const { side, moving } = useRooms();
  const [dragged, setDragged] = useState(false);

  useEffect(() => {
    if (dragged) return;
    const onMove = (e: PointerEvent) => {
      if (e.buttons && e.target instanceof HTMLCanvasElement) setDragged(true);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [dragged]);

  if (dragged || side === "overview" || moving) return null;
  return (
    <p className="look-hint" data-side={side}>
      <Pointer size={18} aria-hidden />
      Drag to look around
    </p>
  );
}
