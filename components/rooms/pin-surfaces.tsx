"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Vector3, type Mesh } from "three";
import { SURFACE_FOR } from "@/lib/rooms/nodes";
import { getPanel } from "@/lib/rooms/pins";
import { rooms } from "@/lib/rooms/store";
import { isPortrait, projectRect, surfaceFontSize } from "@/lib/rooms/surface";

// Writes panel geometry straight to the DOM each frame; no React state in the loop.
export function PinSurfaces() {
  const corner = useMemo(() => new Vector3(), []);

  useFrame(({ scene, camera, size }) => {
    const { side, moving } = rooms.get();
    if (side === "overview" || moving) return;
    const name = SURFACE_FOR[side];
    const el = getPanel(name);
    const mesh = scene.getObjectByName(name) as Mesh | undefined;
    if (!el || !mesh) return;
    const kind = side === "teacher" ? "board" : "monitor";

    if (isPortrait(size.width / size.height)) {
      el.style.visibility = "";
      el.classList.add("sheet");
      el.style.fontSize = `${surfaceFontSize(size.width - 24, kind)}px`;
      return;
    }
    el.classList.remove("sheet");

    const geo = mesh.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const { min, max } = geo.boundingBox!;
    const ndc: Array<[number, number]> = [];
    let behind = false;
    for (const x of [min.x, max.x])
      for (const y of [min.y, max.y])
        for (const z of [min.z, max.z]) {
          corner.set(x, y, z).applyMatrix4(mesh.matrixWorld).project(camera);
          ndc.push([corner.x, corner.y]);
          behind ||= corner.z > 1;
        }
    // Looked away so far the surface is behind the camera: its projection flips and would cover the screen.
    el.style.visibility = behind ? "hidden" : "";
    if (behind) return;
    const r = projectRect(ndc, size.width, size.height);
    Object.assign(el.style, {
      left: `${r.x}px`,
      top: `${r.y}px`,
      width: `${r.w}px`,
      height: `${r.h}px`,
      fontSize: `${surfaceFontSize(r.w, kind)}px`,
    });
  });

  return null;
}
