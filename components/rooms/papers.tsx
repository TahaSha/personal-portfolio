"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CanvasTexture,
  DoubleSide,
  Matrix4,
  SRGBColorSpace,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type Object3D,
} from "three";
import { SHOTS } from "@/lib/rooms/camera";
import { fromFrame, surfaceFrame, toFrame, type Frame } from "@/lib/rooms/frame";
import { NODE } from "@/lib/rooms/nodes";
import {
  BULLETIN,
  PAPERS,
  PAPER_SIZE,
  WIGGLE_EVERY_S,
  boardSlots,
  nearestSlot,
  pickWiggle,
  wiggleAngle,
  type Paper,
} from "@/lib/rooms/papers";
import { rooms } from "@/lib/rooms/store";

type Room = "teacher" | "engineer";
interface Slot {
  x: number;
  y: number;
  tilt: number;
}
interface Layout {
  frame: Frame;
  slots: Slot[];
  size: { w: number; h: number };
}

const NOTE = 0.1;
const BOARD_FRAME: Frame = {
  centre: new Vector3(...BULLETIN.centre),
  u: new Vector3(1, 0, 0),
  v: new Vector3(0, 1, 0),
  n: new Vector3(0, 0, 1),
  w: BULLETIN.w,
  h: BULLETIN.h,
};

// Notes round the wide monitor's bezel, in its frame (metres from the screen centre): roles along the
// top edge, projects and skills down the left, education on the right, each lapping onto the screen edge.
function noteSlots(f: Frame): Slot[] {
  const hw = f.w / 2, hh = f.h / 2;
  return [
    { x: -0.22, y: hh - 0.02, tilt: -0.05 },
    { x: -0.04, y: hh - 0.012, tilt: 0.04 },
    { x: 0.16, y: hh - 0.025, tilt: -0.02 },
    { x: -hw - 0.025, y: 0.04, tilt: 0.06 },
    { x: -hw - 0.02, y: -0.08, tilt: -0.04 },
    { x: hw + 0.025, y: -0.02, tilt: 0.05 },
  ];
}

export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

const year = (d: string) => d.match(/\d{4}/)?.[0] ?? "now"; // "Sept 2025" → 2025, "Present" → now

// The paper's face: handwritten label, a few ruled lines, and (for roles) the years.
function paperTexture(p: Paper, room: Room, font: string): CanvasTexture {
  const c = document.createElement("canvas");
  const note = room === "engineer";
  c.width = 256;
  c.height = note ? 256 : Math.round((256 * PAPER_SIZE.h) / PAPER_SIZE.w);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = note ? "#f7dc5c" : "#f6f2e6";
  ctx.fillRect(0, 0, c.width, c.height);
  if (note) {
    ctx.fillStyle = "rgba(0,0,0,0.06)"; // the sticky strip
    ctx.fillRect(0, 0, c.width, 40);
  }
  ctx.fillStyle = "#1f2a44";
  ctx.textAlign = "center";
  ctx.font = `${note ? 54 : 38}px ${font}`;
  // A note is small on screen: just the company's short name ("Snappers"), not "Snappers, AI Cybersecurity".
  const text = note ? p.label.split(",")[0] : p.label;
  const lines = wrap(ctx, text, c.width - 36).slice(0, 3);
  const top = note ? 96 : 70;
  const step = note ? 52 : 40;
  lines.forEach((l, i) => ctx.fillText(l, c.width / 2, top + i * step));
  if (p.role) {
    ctx.font = `${note ? 40 : 28}px ${font}`;
    ctx.fillStyle = "#c4492f";
    ctx.fillText(`${year(p.role.start)} – ${year(p.role.end)}`, c.width / 2, top + lines.length * step + 6);
  }
  if (!note) {
    ctx.strokeStyle = "rgba(31,42,68,0.18)";
    ctx.lineWidth = 2;
    for (let y = top + lines.length * step + 40; y < c.height - 20; y += 22) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(c.width - 28 - ((y * 7) % 60), y);
      ctx.stroke();
    }
    ctx.fillStyle = "#d23b2f"; // the pin
    ctx.beginPath();
    ctx.arc(c.width / 2, 16, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function useHandFont(): string | null {
  const [font, setFont] = useState<string | null>(null);
  useEffect(() => {
    const family = getComputedStyle(document.body).getPropertyValue("--font-hand").trim() || "cursive";
    let live = true;
    document.fonts.load(`40px ${family}`).finally(() => live && setFont(family));
    return () => void (live = false);
  }, []);
  return font;
}

// Where each room's papers go. The office's comes from the monitor mesh, which is only in the scene graph
// once the room model has committed, so layouts resolve on the first frame that can find their surface.
const LAYOUT: Record<Room, { size: { w: number; h: number }; find: (scene: Object3D) => Omit<Layout, "size"> | null }> = {
  teacher: {
    size: PAPER_SIZE,
    find: () => ({ frame: BOARD_FRAME, slots: boardSlots(PAPERS.teacher.length, BULLETIN.w, BULLETIN.h) }),
  },
  engineer: {
    size: { w: NOTE, h: NOTE },
    find: (scene) => {
      const monitor = scene.getObjectByName(NODE.monitorSurface) as Mesh | undefined;
      if (!monitor) return null;
      monitor.updateWorldMatrix(true, false);
      const frame = surfaceFrame(monitor, new Vector3(...SHOTS.engineer.pos));
      return { frame, slots: noteSlots(frame) };
    },
  },
};

export function Papers() {
  const font = useHandFont();
  if (!font) return null;
  return (
    <>
      <RoomPapers room="teacher" font={font} />
      <RoomPapers room="engineer" font={font} />
    </>
  );
}

function RoomPapers({ room, font }: { room: Room; font: string }) {
  const papers = PAPERS[room];
  const { size, find } = LAYOUT[room];
  const scene = useThree((s) => s.scene);
  const layout = useRef<(Omit<Layout, "size"> & { basis: Matrix4 }) | null>(null);
  const reduce = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const pad = useMemo(() => (window.matchMedia("(pointer: coarse)").matches ? 0.1 : 0.04), []);
  const textures = useMemo(() => papers.map((p) => paperTexture(p, room, font)), [papers, room, font]);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  const groups = useRef<(Group | null)[]>([]);
  const faces = useRef<(MeshBasicMaterial | null)[]>([]);
  const anim = useRef(papers.map(() => ({ lift: 0, fade: 1 })));
  const wiggle = useRef({ i: null as number | null, start: 0, next: 1.5 });

  const settledHere = () => {
    const s = rooms.get();
    return s.side === room && !s.moving;
  };
  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const l = layout.current;
    return l ? nearestSlot(toFrame(l.frame, e.point), l.slots) : null;
  };

  useFrame(({ clock }, delta) => {
    if (!layout.current) {
      const found = find(scene);
      if (!found) return;
      layout.current = { ...found, basis: new Matrix4().makeBasis(found.frame.u, found.frame.v, found.frame.n) };
    }
    const { frame, slots, basis } = layout.current;
    const s = rooms.get();
    const here = s.side === room && !s.moving;
    const now = clock.elapsedTime;
    const w = wiggle.current;
    if (here && s.paper === null && !reduce && now >= w.next) {
      w.i = pickWiggle(papers.length, w.i, Math.random);
      w.start = now;
      w.next = now + WIGGLE_EVERY_S;
    }
    const k = 1 - Math.exp(-delta * 12);
    papers.forEach((_, i) => {
      const g = groups.current[i], face = faces.current[i];
      // 6 mm off the surface: the drawn headline sits at 2 mm, and sharing its depth makes the notes flicker.
      // Pins sit at each paper's top centre, so tilts and wiggles swing about the pin.
      if (!g || !face) return;
      const a = anim.current[i];
      const open = here && s.paper === i;
      const lifted = here && s.hover === i && !open;
      a.lift += ((open ? 0.15 : lifted ? 0.02 : 0) - a.lift) * (reduce ? 1 : k);
      a.fade += ((open ? 0 : 1) - a.fade) * (reduce ? 1 : k * 1.4);
      const slot = slots[i];
      g.position.copy(fromFrame(frame, slot.x, slot.y + size.h / 2, 0.006 + a.lift));
      g.rotation.setFromRotationMatrix(basis);
      g.rotateZ(slot.tilt + (w.i === i ? wiggleAngle(now - w.start) : 0));
      g.scale.setScalar(lifted ? 1.04 : 1);
      face.opacity = a.fade;
      g.visible = a.fade > 0.02;
    });
  });

  return (
    <group>
      {papers.map((p, i) => (
        <group key={p.id} ref={(g) => void (groups.current[i] = g)} visible={false}>
          <mesh position={[0, -size.h / 2, 0]} renderOrder={1}>
            <planeGeometry args={[size.w, size.h]} />
            <meshBasicMaterial
              ref={(m) => void (faces.current[i] = m)}
              map={textures[i]}
              color={room === "teacher" ? "#e8e3d8" : "#c4bda8"} // sits the bright canvas into the baked light
              toneMapped={false}
              transparent
              side={DoubleSide}
            />
          </mesh>
          {/* Padded hit area; overlapping pads go to whichever paper is nearest the pointer. */}
          <mesh
            position={[0, -size.h / 2, 0.001]}
            onClick={(e) => {
              if (!settledHere()) return; // overview clicks fall through to choosing a side
              e.stopPropagation();
              if (e.delta > 6) return; // that was a drag to look around
              const i = pick(e);
              if (i !== null) rooms.open(i);
            }}
            onPointerMove={(e) => {
              if (!settledHere() || rooms.get().paper !== null) return;
              e.stopPropagation();
              rooms.hover(pick(e));
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              if (!settledHere()) return;
              rooms.hover(null);
              document.body.style.cursor = "";
            }}
          >
            <planeGeometry args={[size.w + pad * 2, size.h + pad * 2]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
