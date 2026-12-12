"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { CanvasTexture, Matrix4, SRGBColorSpace, Vector3, type Mesh, type MeshBasicMaterial } from "three";
import { SHOTS } from "@/lib/rooms/camera";
import { fromFrame, surfaceFrame } from "@/lib/rooms/frame";
import { boardHeadline, monitorHeadline } from "@/lib/rooms/headlines";
import { NODE } from "@/lib/rooms/nodes";
import { wrap } from "./papers";

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, cursor: boolean) => void;

function useFonts(vars: string[]): Record<string, string> | null {
  const [fonts, setFonts] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    const css = getComputedStyle(document.body);
    const found = Object.fromEntries(vars.map((v) => [v, css.getPropertyValue(v).trim() || "sans-serif"]));
    let live = true;
    Promise.allSettled(Object.values(found).map((f) => document.fonts.load(`40px ${f}`))).then(
      () => live && setFonts(found),
    );
    return () => void (live = false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- the font variables are fixed
  return fonts;
}

// The whiteboard and monitor carry a short headline drawn into the scene, so it tilts with the wall
// when looking around (the full career is on the papers and notes).
export function SurfaceText() {
  const fonts = useFonts(["--font-hand", "--font-term"]);
  const draws = useMemo<Record<string, Draw> | null>(() => {
    if (!fonts) return null;
    const hand = fonts["--font-hand"], term = fonts["--font-term"];
    return {
      [NODE.boardSurface]: (ctx, w, h) => {
        // The baked whiteboard already has "Teaching since 2017" in marker; add the stats in the clear
        // space right of the worked equation.
        const [, ...rest] = boardHeadline();
        ctx.textBaseline = "top";
        ctx.fillStyle = "#c4492f";
        ctx.font = `${Math.round(w * 0.034)}px ${hand}`;
        rest
          .flatMap((l) => wrap(ctx, l, w * 0.25))
          .forEach((l, i) => ctx.fillText(l, w * 0.3, h * 0.19 + i * w * 0.042));
      },
      [NODE.monitorSurface]: (ctx, w, h, cursor) => {
        ctx.fillStyle = "#0d1117";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#161b22";
        ctx.fillRect(0, 0, w, h * 0.09);
        ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(w * (0.03 + i * 0.03), h * 0.045, h * 0.015, 0, Math.PI * 2);
          ctx.fill();
        });
        const size = Math.round(h * 0.07);
        ctx.font = `${size}px ${term}`;
        ctx.textBaseline = "top";
        const lines = monitorHeadline();
        lines.forEach((l, i) => {
          const y = h * 0.15 + i * size * 1.45;
          const prompt = l.startsWith("❯");
          ctx.fillStyle = prompt ? "#ff7b72" : i === 1 ? "#ffffff" : "#c9d1d9";
          ctx.fillText(prompt ? "❯" : l, w * 0.05, y);
          if (prompt) {
            ctx.fillStyle = "#c9d1d9";
            ctx.fillText(l.slice(1), w * 0.05 + ctx.measureText("❯").width, y);
          }
          if (cursor && i === lines.length - 1) {
            ctx.fillStyle = "#c9d1d9";
            ctx.fillRect(w * 0.05 + ctx.measureText("❯ ").width, y, size * 0.6, size * 1.05);
          }
        });
      },
    };
  }, [fonts]);

  if (!draws) return null;
  return (
    <>
      <Overlay name={NODE.boardSurface} viewer={SHOTS.teacher.pos} draw={draws[NODE.boardSurface]} />
      <Overlay name={NODE.monitorSurface} viewer={SHOTS.engineer.pos} draw={draws[NODE.monitorSurface]} blink />
    </>
  );
}

function Overlay({ name, viewer, draw, blink }: { name: string; viewer: [number, number, number]; draw: Draw; blink?: boolean }) {
  const scene = useThree((s) => s.scene);
  const reduce = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const mesh = useRef<Mesh>(null);
  // Made on the first frame that finds the surface; the canvas takes the surface's aspect ratio.
  const texture = useRef<CanvasTexture | null>(null);
  const shownCursor = useRef<boolean | null>(null);
  useEffect(() => () => texture.current?.dispose(), []);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    if (!texture.current) {
      const surface = scene.getObjectByName(name) as Mesh | undefined;
      if (!surface) return;
      surface.updateWorldMatrix(true, false);
      const f = surfaceFrame(surface, new Vector3(...viewer));
      m.position.copy(fromFrame(f, 0, 0, 0.002));
      m.rotation.setFromRotationMatrix(new Matrix4().makeBasis(f.u, f.v, f.n));
      m.scale.set(f.w, f.h, 1);
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = Math.round((1024 * f.h) / f.w);
      const t = new CanvasTexture(canvas);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      const mat = m.material as MeshBasicMaterial;
      mat.map = t;
      mat.needsUpdate = true; // a map added after first render needs a new shader
      texture.current = t;
      m.visible = true;
    }
    const cursor = !blink || reduce || Math.floor(clock.elapsedTime * 2) % 2 === 0;
    if (cursor === shownCursor.current) return;
    shownCursor.current = cursor;
    const t = texture.current;
    const canvas = t.image as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    draw(ctx, canvas.width, canvas.height, cursor);
    t.needsUpdate = true;
  });

  return (
    <mesh ref={mesh} visible={false}>
      <planeGeometry />
      <meshBasicMaterial transparent toneMapped={false} />
    </mesh>
  );
}
