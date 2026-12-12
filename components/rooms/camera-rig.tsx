"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color } from "three";
import {
  SHOTS,
  TRANSITION_MS,
  applyLook,
  easeInOutCubic,
  lerpOrbit,
  LOOK_RIGHT,
  lookOffset,
  orbitPosition,
  toOrbit,
  type Orbit,
} from "@/lib/rooms/camera";
import { rooms, type Side } from "@/lib/rooms/store";

// What shows above the open-topped rooms: the classroom matches Blender's world colour.
const BG: Record<Side, Color> = {
  overview: new Color("#e9e4dc"),
  teacher: new Color("#e9e4dc"),
  engineer: new Color("#0b0f1c"),
};

interface Look {
  yaw: number;
  pitch: number;
  target: { yaw: number; pitch: number };
  dragging: boolean;
}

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
  const look = useRef<Look>({ yaw: 0, pitch: 0, target: { yaw: 0, pitch: 0 }, dragging: false });
  const el = useThree((s) => s.gl.domElement);

  // Drag-to-look on the canvas, only while settled in a room. Panels sit above the canvas in the
  // DOM, so a drag that starts on a panel never reaches these listeners.
  useEffect(() => {
    // The view stays where it is let go; the next drag carries on from there.
    let start: { x: number; y: number; id: number; from: { yaw: number; pitch: number }; right: number } | null = null;
    const release = () => {
      start = null;
      look.current.dragging = false;
    };
    const down = (e: PointerEvent) => {
      const { side, moving, paper } = rooms.get();
      if (side === "overview" || moving || paper !== null) return; // no look-around behind an open card
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, from: look.current.target, right: LOOK_RIGHT[side] };
      look.current.dragging = true;
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      if (rooms.get().moving) return release();
      look.current.target = lookOffset(e.clientX - start.x, e.clientY - start.y, el.clientWidth, el.clientHeight, start.from, start.right);
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [el]);

  useFrame((state, delta) => {
    const aspect = state.size.width / state.size.height;
    const { side, moving } = rooms.get();

    if (side !== target.current) {
      // Retarget from wherever the camera is now, so a mid-flight change never jumps.
      target.current = side;
      look.current.target = { yaw: 0, pitch: 0 }; // every room view starts centred
      look.current.dragging = false;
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

    // Look-around: ease towards the drag offset (and back to centre during a flight).
    const l = look.current;
    const k = 1 - Math.exp(-delta * (l.dragging ? 14 : 4));
    l.yaw += (l.target.yaw - l.yaw) * k;
    l.pitch += (l.target.pitch - l.pitch) * k;

    const o = cur.current;
    const pos = orbitPosition(o);
    state.camera.position.set(...pos);
    state.camera.lookAt(...applyLook(pos, o.look, l.yaw, l.pitch));
  });

  return <primitive object={bg} attach="background" />;
}
