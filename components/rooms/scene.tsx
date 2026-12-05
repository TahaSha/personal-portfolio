"use client";

import { Canvas } from "@react-three/fiber";
import { SHOTS } from "@/lib/rooms/camera";
import { PlaceholderRooms } from "./placeholder-rooms";

export function Scene() {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ fov: 38, near: 0.1, far: 100, position: SHOTS.overview.pos }}
      onCreated={({ camera }) => camera.lookAt(...SHOTS.overview.look)}
    >
      <color attach="background" args={["#e9e4dc"]} />
      <PlaceholderRooms />
    </Canvas>
  );
}
