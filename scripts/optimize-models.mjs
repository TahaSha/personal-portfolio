// Compress art/export/*.glb into public/models (2K textures) and public/models/mobile (1K).
// The poster atlas keeps double resolution so poster text stays readable.
// Window clips (art/video/*-raw.mp4) are trimmed to their steady part, looped and encoded (needs ffmpeg).
// shortcut: WebP textures, because KTX2 needs KTX-Software's `ktx` CLI installed; switch
// --texture-compress to ktx2 once it is, to cut GPU memory 4–8x.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";

const SRC = "art/export";
const TARGETS = [
  ["public/models", 2048],
  ["public/models/mobile", 1024],
];
const NOT_PRINTS = "{class_shell,class_props,office_*,screen_*,potted_*}";
const bin = "node_modules/.bin/gltf-transform";

for (const [dir, px] of TARGETS) {
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(SRC)) {
    if (f.endsWith(".glb")) {
      const tmp = `${dir}/${f}.tmp.glb`;
      execFileSync(bin, ["resize", `${SRC}/${f}`, tmp, "--width", String(px), "--height", String(px), "--pattern", NOT_PRINTS], { stdio: "inherit" });
      // Keep the node tree as authored: the site finds contract nodes (spots, surfaces) by name.
      execFileSync(bin, [
        "optimize", tmp, tmp,
        "--compress", "false", "--texture-compress", "webp", "--texture-size", String(px * 2),
        "--simplify", "false", "--join", "false", "--flatten", "false", "--instance", "false",
        "--palette", "false", "--prune", "false",
      ], { stdio: "inherit" });
      // 16-bit positions, not the default 14: the props meshes span ~9 m, and a 14-bit grid (0.55 mm)
      // snaps page blocks onto their covers and prints onto their backings, which then z-fight.
      execFileSync(bin, ["meshopt", tmp, `${dir}/${f}`, "--quantize-position", "16"], { stdio: "inherit" });
      rmSync(tmp);
    }
  }
}

// Frames kept from each 24 fps clip (the office clip's camera moves until frame ~88). The last FADE
// frames fade into the first FADE, so the end runs straight into the start.
const CLIPS = { classroom: [0, 239], office: [92, 239] };
const FADE = 24;
for (const [name, [first, last]] of Object.entries(CLIPS)) {
  const keep = last - first + 1;
  const loop = `[0:v]trim=start_frame=${first}:end_frame=${last + 1},setpts=PTS-STARTPTS,split[s1][s2];` +
    `[s1]trim=start_frame=${FADE},setpts=PTS-STARTPTS[b];[s2]trim=end_frame=${FADE},setpts=PTS-STARTPTS[a];` +
    `[b][a]xfade=transition=fade:duration=${FADE / 24}:offset=${(keep - 2 * FADE) / 24},format=yuv420p`;
  for (const [dir, width, crf] of [["public/models", 1280, 27], ["public/models/mobile", 640, 29]]) {
    execFileSync("ffmpeg", [
      "-v", "error", "-y", "-i", `art/video/${name}-window-raw.mp4`, "-filter_complex", `${loop},scale=${width}:-2`,
      "-an", "-c:v", "libx264", "-profile:v", "high", "-crf", String(crf), "-preset", "veryslow",
      "-movflags", "+faststart", `${dir}/window-${name}.mp4`,
    ], { stdio: "inherit" });
  }
}
