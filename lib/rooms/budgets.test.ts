// @vitest-environment node
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { expect, test } from "vitest";
import { NODE } from "./nodes";

const size = (dir: string) =>
  readdirSync(dir)
    .filter((f) => /\.(glb|ktx2|jpg)$/.test(f))
    .reduce((n, f) => n + statSync(join(dir, f)).size, 0);
const MB = 1024 * 1024;

test("desktop models fit 10 MB", () => expect(size("public/models")).toBeLessThanOrEqual(10 * MB));
test("mobile models fit 5 MB", () => expect(size("public/models/mobile")).toBeLessThanOrEqual(5 * MB));

test.each(["public/models/rooms.glb", "public/models/mobile/rooms.glb"])("every contract node exists in %s", async (file) => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const names = (await io.read(file)).getRoot().listNodes().map((n) => n.getName());
  for (const n of Object.values(NODE)) expect(names).toContain(n);
});
