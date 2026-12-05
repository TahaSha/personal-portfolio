"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color } from "three";
import {
  SHOTS,
  TRANSITION_MS,
  easeInOutCubic,
  lerpOrbit,
  orbitPosition,
  toOrbit,
  type Orbit,
} from "@/lib/rooms/camera";
import { rooms, type Side } from "@/lib/rooms/store";

// Placeholder backgrounds until the real rooms supply their own.
const BG: Record<Side, Color> = {
  overview: new Color("#e9e4dc"),
  teacher: new Color("#f6dcbc"),
  engineer: new Color("#0f1426"),
};

interface Flight {
  from: Orbit;
  to: Orbit;
  bgFrom: Color;
  t: number;
}

export function CameraRig() {
  const reduce = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const target = useRef<Side>(rooms.get().side);
  const cur = useRef<Orbit | null>(null);
  const flight = useRef<Flight | null>(null);
  const bg = useMemo(() => BG[rooms.get().side].clone(), []);

  useFrame((state, delta) => {
    const aspect = state.size.width / state.size.height;
    const { side, moving } = rooms.get();

    if (side !== target.current) {
      // Retarget from wherever the camera is now, so a mid-flight change never jumps.
      target.current = side;
      flight.current = {
        from: cur.current ?? toOrbit(SHOTS[side], aspect),
        to: toOrbit(SHOTS[side], aspect),
        bgFrom: bg.clone(),
        t: 0,
      };
    }

    const f = flight.current;
    if (f) {
      f.t = reduce ? 1 : Math.min(f.t + (delta * 1000) / TRANSITION_MS, 1);
      const e = easeInOutCubic(f.t);
      cur.current = lerpOrbit(f.from, f.to, e);
      bg.copy(f.bgFrom).lerp(BG[side], e);
      if (f.t === 1) {
        flight.current = null;
        rooms.settle();
      }
    } else {
      // Settled: re-derive every frame so resizes re-frame at once.
      const o = toOrbit(SHOTS[side], aspect);
      if (side === "overview" && !reduce) o.a += Math.sin(state.clock.elapsedTime * 0.25) * 0.07;
      cur.current = o;
      bg.copy(BG[side]);
      if (moving) rooms.settle();
    }

    const o = cur.current;
    state.camera.position.set(...orbitPosition(o));
    state.camera.lookAt(...o.look);
  });

  return <primitive object={bg} attach="background" />;
}
