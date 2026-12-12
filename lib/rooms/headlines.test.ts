import { expect, test } from "vitest";
import { profile, stats } from "@/lib/data/resume";
import { boardHeadline, monitorHeadline } from "./headlines";

test("board headline leads with the teaching start and lists teaching stats", () => {
  const lines = boardHeadline();
  expect(lines[0]).toBe("Teaching since 2017");
  for (const s of stats.filter((s) => s.label.includes("teach"))) expect(lines).toContain(`${s.value} ${s.label}`);
});

test("monitor headline is a prompt with the name, ending on an empty prompt", () => {
  const lines = monitorHeadline();
  expect(lines.join("\n")).toContain(profile.name);
  expect(lines.at(-1)).toBe("❯ ");
});
