"use client";

import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import type { Quality } from "./rooms";

// No tone-mapping pass: the baked textures already carry Blender's AgX look.
// Low quality skips the composer entirely.
export function Effects({ quality }: { quality: Quality }) {
  if (quality === "low") return null;
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur luminanceThreshold={0.92} luminanceSmoothing={0.08} intensity={0.35} />
      <Vignette offset={0.3} darkness={0.45} />
      <Noise premultiply opacity={0.12} />
    </EffectComposer>
  );
}
