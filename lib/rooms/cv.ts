import { profile } from "@/lib/data/resume";
import type { Side } from "./store";

type Cv = (typeof profile.cvs)[number];
const rank = (cv: Cv) => (cv.track === "teaching" ? 0 : 1);

export function cvsFor(side: Side): Cv[] {
  if (side === "teacher") return profile.cvs.filter((c) => c.track === "teaching");
  if (side === "engineer") return profile.cvs.filter((c) => c.track === "engineering");
  return [...profile.cvs].sort((a, b) => rank(a) - rank(b));
}
