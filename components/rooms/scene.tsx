"use client";

import { Canvas } from "@react-three/fiber";
import { SHOTS } from "@/lib/rooms/camera";
import { rooms } from "@/lib/rooms/store";
import { CameraRig } from "./camera-rig";
import { chooseSide } from "./choose-side";
import { PinSurfaces } from "./pin-surfaces";
import { PlaceholderRooms } from "./placeholder-rooms";

const setCursor = (c: string) => (document.body.style.cursor = c);

export function Scene({ onReady }: { onReady?: () => void }) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ fov: 38, near: 0.1, far: 100, position: SHOTS.overview.pos }}
      onCreated={() => onReady?.()}
    >
      <CameraRig />
      <PinSurfaces />
      <group
        onPointerOver={() => rooms.get().side === "overview" && setCursor("pointer")}
        onPointerOut={() => setCursor("")}
      >
        <PlaceholderRooms
          onRoomClick={(room) => {
            if (rooms.get().side !== "overview") return;
            setCursor("");
            chooseSide(room);
          }}
        />
      </group>
    </Canvas>
  );
}
