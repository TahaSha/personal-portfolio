// Compress art/export/*.glb into public/models (2K textures) and public/models/mobile (1K).
// The poster atlas keeps double resolution so poster text stays readable.
// Window-view JPGs are copied (desktop) and halved (mobile).
// shortcut: WebP textures, because KTX2 needs KTX-Software's `ktx` CLI installed; switch
// --texture-compress to ktx2 once it is, to cut GPU memory 4–8x.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import sharp from "sharp";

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
        "optimize", tmp, `${dir}/${f}`,
        "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", String(px * 2),
        "--simplify", "false", "--join", "false", "--flatten", "false", "--instance", "false",
        "--palette", "false", "--prune", "false",
      ], { stdio: "inherit" });
      rmSync(tmp);
    } else if (f.endsWith(".jpg")) {
      await sharp(`${SRC}/${f}`).resize(px, px / 2).jpeg({ quality: 85, mozjpeg: true }).toFile(`${dir}/${f}`);
    }
  }
}
