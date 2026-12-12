"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import { AgXToneMapping } from "three";
import { SHOTS } from "@/lib/rooms/camera";
import { rooms } from "@/lib/rooms/store";
import { CameraRig } from "./camera-rig";
import { chooseSide } from "./choose-side";
import { Effects } from "./effects";
import { Papers } from "./papers";
import { Rooms, type Quality } from "./rooms";
import { SurfaceText } from "./surface-text";

const setCursor = (c: string) => (document.body.style.cursor = c);
// Phones get the 1K model; the model choice never changes mid-visit, only the effects do.
const startQuality = (): Quality => (window.matchMedia("(pointer: coarse)").matches ? "low" : "high");

export function Scene({ onReady }: { onReady?: () => void }) {
  const [model] = useState(startQuality);
  const [quality, setQuality] = useState(model);
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ toneMapping: AgXToneMapping, localClippingEnabled: true }} // clipping: the sunbeam stops at the shared wall
      // near 0.5, not 0.1: 5x the depth precision, or the wall prints flicker on phones (the camera backs off to ~14 m)
      camera={{ fov: 38, near: 0.5, far: 100, position: SHOTS.overview.pos }}
      onCreated={() => onReady?.()}
    >
      <PerformanceMonitor onDecline={() => setQuality("low")} />
      <CameraRig />
      <Suspense fallback={null}>
        <group
          onPointerOver={() => rooms.get().side === "overview" && setCursor("pointer")}
          onPointerOut={() => setCursor("")}
        >
          <Rooms
            quality={model}
            onRoomClick={(room) => {
              if (rooms.get().side !== "overview") return;
              setCursor("");
              chooseSide(room);
            }}
          />
        </group>
        <Papers />
        <SurfaceText />
        <Effects quality={quality} />
      </Suspense>
    </Canvas>
  );
}
