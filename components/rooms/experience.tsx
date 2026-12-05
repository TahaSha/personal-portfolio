"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { useRooms } from "@/lib/rooms/store";
import { SurfacePanel } from "./surface-panel";
import { TopBar } from "./top-bar";
import "./rooms.css";

const Scene = dynamic(() => import("./scene").then((m) => m.Scene), { ssr: false });

export function Experience({
  board,
  monitor,
  overview,
}: {
  board: ReactNode;
  monitor: ReactNode;
  overview: ReactNode;
}) {
  const { side } = useRooms();
  const onOverview = side === "overview";
  return (
    <div className="rooms" data-side={side}>
      <div className="rooms-canvas">
        <Scene />
      </div>
      <TopBar />
      <div className="rooms-overview" data-hidden={!onOverview} inert={!onOverview}>
        {overview}
      </div>
      <SurfacePanel name="BoardSurface" side="teacher" label="Teaching career">
        {board}
      </SurfacePanel>
      <SurfacePanel name="MonitorSurface" side="engineer" label="Engineering career">
        {monitor}
      </SurfacePanel>
    </div>
  );
}
