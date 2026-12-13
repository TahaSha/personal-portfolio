"use client";

import { useGLTF, useVideoTexture } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  DoubleSide,
  MeshBasicMaterial,
  Plane,
  Ray,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  type Mesh,
  type MeshStandardMaterial,
  type VideoTexture,
} from "three";
import { SHOTS } from "@/lib/rooms/camera";

export type Quality = "high" | "low";

const SCREENS = new Set(["MonitorSurface", "Monitor_Vertical_Screen", "Laptop_Screen"]);
const GLASS = new Set(["Window_Glass", "OfficeWindow_Glass"]);
// Each window plays a looping clip on a backdrop DEPTH metres behind the glass, so it parallaxes like
// a real view. `out` points from the room to the outside; `right` is screen-right looking out.
const VIEWS = {
  Classroom_WindowView: { clip: "window-classroom", shot: "teacher", out: [-1, 0, 0], right: [0, 0, -1] },
  Office_WindowView: { clip: "window-office", shot: "engineer", out: [0, 0, 1], right: [-1, 0, 0] },
} as const;
type View = (typeof VIEWS)[keyof typeof VIEWS];
// Keeps z > 0: the classroom side of the shared wall.
const CLASSROOM_SIDE = new Plane(new Vector3(0, 0, 1), 0);
const DEPTH = 2; // deep enough to feel outside, shallow enough that every shot (overview included) stays inside the clip
const FILL = 0.85; // from its room's shot the window shows 85% of the clip, leaving room for look-around

function backdrop(mesh: Mesh, map: VideoTexture, view: View) {
  const { videoWidth, videoHeight } = map.image as HTMLVideoElement;
  const out = new Vector3(...view.out), right = new Vector3(...view.right);
  const eye = new Vector3(...SHOTS[view.shot].pos);
  mesh.updateWorldMatrix(true, false);
  mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld);
  const centre = box.getCenter(new Vector3());
  const plane = new Plane().setFromNormalAndCoplanarPoint(out, centre.clone().addScaledVector(out, DEPTH));
  const hit = (k: Vector3) => new Ray(eye, k.clone().sub(eye).normalize()).intersectPlane(plane, new Vector3())!;
  // Centre the clip on the shot's line of sight through the window, sized so the window fills FILL of it.
  const origin = hit(centre);
  let w = 0, h = 0;
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const p = hit(new Vector3(x, y, z)).sub(origin);
    w = Math.max(w, Math.abs(p.dot(right)));
    h = Math.max(h, Math.abs(p.y));
  }
  h = Math.max(h, (w * videoHeight) / videoWidth) / FILL;
  w = (h * videoWidth) / videoHeight;
  map.colorSpace = SRGBColorSpace;
  return new ShaderMaterial({
    uniforms: { map: { value: map }, origin: { value: origin }, outward: { value: out }, right: { value: right }, size: { value: [w, h] } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec3 origin, outward, right;
      uniform vec2 size;
      varying vec3 vWorld;
      void main() {
        vec3 d = normalize(vWorld - cameraPosition);
        vec3 p = cameraPosition + d * dot(origin - cameraPosition, outward) / dot(d, outward) - origin;
        gl_FragColor = texture2D(map, clamp(vec2(dot(p, right), p.y) / size * 0.5 + 0.5, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
  });
}

export function Rooms({ quality, onRoomClick }: { quality: Quality; onRoomClick?: (room: "teacher" | "engineer") => void }) {
  const dir = quality === "low" ? "/models/mobile" : "/models";
  const { scene } = useGLTF(`${dir}/rooms.glb`, false, true);
  const reduce = useReducedMotion() ?? false; // reduced motion: a still frame of each clip
  // iOS fetches no frames until a video plays, so autoplay starts it at once, and the scene waits only for
  // metadata: if iOS blocks autoplay (Low Power Mode) the windows stay dark but the rooms still show.
  const clip = { unsuspend: "loadedmetadata", autoplay: true, start: !reduce } as const;
  const classClip = useVideoTexture(`${dir}/${VIEWS.Classroom_WindowView.clip}.mp4`, clip);
  const officeClip = useVideoTexture(`${dir}/${VIEWS.Office_WindowView.clip}.mp4`, clip);

  useEffect(() => {
    if (!reduce) return;
    // Autoplay already started them: stop on the first frame so the window holds a still.
    for (const v of [classClip.image, officeClip.image] as HTMLVideoElement[]) {
      if (v.readyState >= 2) v.pause();
      else v.addEventListener("loadeddata", () => v.pause(), { once: true });
    }
  }, [reduce, classClip, officeClip]);

  useMemo(() => {
    scene.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const m = mesh.material as MeshStandardMaterial;
      if (m.name.startsWith("Baked_")) {
        // Light is baked (Blender AgX look included), so show the texture as-is.
        if (m.emissiveMap) m.emissiveMap.anisotropy = 8; // walls and posters are seen at steep angles
        // Prints sit 0.1 mm proud of their backing: pull them forward in depth so they never z-fight it.
        const print = mesh.name === "Classroom_Prints";
        mesh.material = new MeshBasicMaterial({ map: m.emissiveMap, toneMapped: false, polygonOffset: print, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
      } else if (SCREENS.has(mesh.name)) {
        mesh.material = new MeshBasicMaterial({ map: m.map, toneMapped: false });
      } else if (mesh.name in VIEWS) {
        const name = mesh.name as keyof typeof VIEWS;
        mesh.material = backdrop(mesh, name === "Classroom_WindowView" ? classClip : officeClip, VIEWS[name]);
      } else if (GLASS.has(mesh.name)) {
        mesh.material = new MeshBasicMaterial({ color: "#dfe8ee", transparent: true, opacity: 0.06, depthWrite: false });
      } else if (mesh.name === "Sunbeam") {
        mesh.material = new MeshBasicMaterial({
          color: "#ffd9a0", transparent: true, opacity: 0.05, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
          clippingPlanes: [CLASSROOM_SIDE], // the beam's foot runs through the shared wall; Cycles hid that, an additive mesh doesn't
        });
      }
    });
  }, [scene, classClip, officeClip]);

  const click = onRoomClick && ((e: ThreeEvent<MouseEvent>) => (e.stopPropagation(), onRoomClick(e.point.z > 0 ? "teacher" : "engineer")));

  return (
    <group onClick={click}>
      <primitive object={scene} />
      {/* Only the plants are lit live; everything else carries baked light. */}
      <ambientLight color="#8fa3c8" intensity={0.08} />
      <pointLight position={[-0.62, 1.2, -0.36]} color="#ffb070" intensity={0.8} distance={2.5} />
      <pointLight position={[4.25, 1.5, -0.55]} color="#ffb070" intensity={1.5} distance={2.5} />
    </group>
  );
}
