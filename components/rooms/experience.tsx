"use client";

import { useProgress } from "@react-three/drei";
import dynamic from "next/dynamic";
import posthog from "posthog-js";
import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRooms } from "@/lib/rooms/store";
import { supportsWebGL } from "@/lib/rooms/webgl";
import { Fallback } from "./fallback";
import { Loader } from "./loader";
import { LookHint } from "./look-hint";
import { RoomMusic, SoundToggle } from "./room-music";
import { SongCode } from "./song-code";
import { SurfacePanel } from "./surface-panel";
import { TopBar } from "./top-bar";
import "./rooms.css";

const Scene = dynamic(() => import("./scene").then((m) => m.Scene), { ssr: false });

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const noSubscribe = () => () => {};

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
  // Server render assumes WebGL so the 3D shell and loader are in the HTML.
  const webgl = useSyncExternalStore(noSubscribe, supportsWebGL, () => true);
  const [loadError, setLoadError] = useState(false);
  const [ready, setReady] = useState(false);
  const { active, progress } = useProgress();
  const fallbackReason = !webgl ? "no_webgl" : loadError ? "load_error" : null;

  useEffect(() => {
    if (fallbackReason) posthog.capture("webgl_fallback_shown", { reason: fallbackReason });
  }, [fallbackReason]);

  if (fallbackReason) return <Fallback board={board} monitor={monitor} overview={overview} />;

  const onOverview = side === "overview";
  // "Canvas ready and nothing loading" also counts as done (covers a cached model).
  const loaded = ready && !active ? 100 : progress;
  return (
    <div className="rooms" data-side={side}>
      <div className="rooms-canvas">
        <SceneBoundary onError={() => setLoadError(true)}>
          <Scene onReady={() => setReady(true)} />
        </SceneBoundary>
      </div>
      <TopBar soundToggle={<SoundToggle />} />
      <div className="rooms-overview" data-hidden={!onOverview} inert={!onOverview}>
        {overview}
      </div>
      <SurfacePanel name="BoardSurface" side="teacher" label="Teaching career">
        {board}
      </SurfacePanel>
      <SurfacePanel name="MonitorSurface" side="engineer" label="Engineering career">
        {monitor}
      </SurfacePanel>
      <SongCode />
      <LookHint />
      <RoomMusic />
      <Loader progress={loaded} />
    </div>
  );
}
