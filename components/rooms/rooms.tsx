"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useMemo } from "react";
import {
  AdditiveBlending,
  DoubleSide,
  LinearFilter,
  MeshBasicMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  type Mesh,
  type MeshStandardMaterial,
  type Texture,
} from "three";

export type Quality = "high" | "low";

const SCREENS = new Set(["MonitorSurface", "Monitor_Vertical_Screen", "Laptop_Screen"]);
const GLASS = new Set(["Window_Glass", "OfficeWindow_Glass"]);
// Rotation of each portal's HDRI about Blender's Z axis, as in the Blender shaders.
const VIEWS = { Classroom_WindowView: 200, Office_WindowView: 90 } as const;

// The window seen through a portal plane: samples an equirect photo by view direction, so it
// parallaxes like a real view. Same lookup as Blender's Environment Texture.
function portal(map: Texture, degrees: number) {
  map.colorSpace = SRGBColorSpace;
  map.generateMipmaps = false; // mip selection breaks at the equirect seam
  map.minFilter = LinearFilter;
  return new ShaderMaterial({
    uniforms: { map: { value: map }, angle: { value: (degrees * Math.PI) / 180 } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform float angle;
      varying vec3 vWorld;
      const float PI = 3.141592653589793;
      void main() {
        vec3 t = normalize(vWorld - cameraPosition);
        vec3 b = vec3(t.x, -t.z, t.y); // three (Y up) -> Blender (Z up)
        float c = cos(angle), s = sin(angle);
        b = vec3(c * b.x - s * b.y, s * b.x + c * b.y, b.z);
        vec2 uv = vec2(-atan(b.y, b.x) / (2.0 * PI) + 0.5, atan(b.z, length(b.xy)) / PI + 0.5);
        gl_FragColor = texture2D(map, uv);
        #include <colorspace_fragment>
      }`,
  });
}

export function Rooms({ quality, onRoomClick }: { quality: Quality; onRoomClick?: (room: "teacher" | "engineer") => void }) {
  const dir = quality === "low" ? "/models/mobile" : "/models";
  const { scene } = useGLTF(`${dir}/rooms.glb`, false, true);
  const [classView, officeView] = useTexture([`${dir}/view-classroom.jpg`, `${dir}/view-office.jpg`]);

  useMemo(() => {
    scene.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const m = mesh.material as MeshStandardMaterial;
      if (m.name.startsWith("Baked_")) {
        // Light is baked (Blender AgX look included), so show the texture as-is.
        if (m.emissiveMap) m.emissiveMap.anisotropy = 8; // walls and posters are seen at steep angles
        mesh.material = new MeshBasicMaterial({ map: m.emissiveMap, toneMapped: false });
      } else if (SCREENS.has(mesh.name)) {
        mesh.material = new MeshBasicMaterial({ map: m.map, toneMapped: false });
      } else if (mesh.name in VIEWS) {
        const name = mesh.name as keyof typeof VIEWS;
        mesh.material = portal(name === "Classroom_WindowView" ? classView : officeView, VIEWS[name]);
      } else if (GLASS.has(mesh.name)) {
        mesh.material = new MeshBasicMaterial({ color: "#dfe8ee", transparent: true, opacity: 0.06, depthWrite: false });
      } else if (mesh.name === "Sunbeam") {
        mesh.material = new MeshBasicMaterial({
          color: "#ffd9a0", transparent: true, opacity: 0.05, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
        });
      }
    });
  }, [scene, classView, officeView]);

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
