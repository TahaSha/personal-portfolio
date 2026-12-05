"use client";

import { motion } from "motion/react";
import posthog from "posthog-js";
import { useEffect, type ReactNode } from "react";
import { CvMenu } from "@/components/cv-menu";
import { rooms, useRooms, type Side } from "@/lib/rooms/store";
import "./rooms.css";

const SIDES = [
  { side: "teacher", label: "Teacher" },
  { side: "engineer", label: "Engineer" },
] as const;

function select(side: Side) {
  rooms.select(side);
  posthog.capture("side_selected", { side });
}

export function TopBar({ soundToggle }: { soundToggle?: ReactNode }) {
  const { side } = useRooms();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && rooms.get().side !== "overview") select("overview");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="rooms-top" data-side={side}>
      {side !== "overview" && (
        <button type="button" className="home" aria-label="Back to overview" onClick={() => select("overview")}>
          ←
        </button>
      )}
      <div className="tog" role="group" aria-label="Choose a side">
        {SIDES.map((s) => (
          <button key={s.side} type="button" aria-pressed={side === s.side} onClick={() => select(s.side)}>
            {side === s.side && (
              <motion.span
                layoutId="rooms-thumb"
                className="thumb"
                data-side={s.side}
                transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
              />
            )}
            <span className="tog-label">{s.label}</span>
          </button>
        ))}
      </div>
      <div className="rooms-actions">
        {soundToggle}
        <CvMenu side={side} source="top_bar" />
      </div>
    </header>
  );
}
