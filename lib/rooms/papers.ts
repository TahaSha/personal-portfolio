import { engineeringRoles, teachingRoles, type Role } from "@/lib/data/resume";
import type { Vec3 } from "./camera";

export type PaperKind = "role" | "certs" | "photos" | "skills" | "projects" | "education";
export interface Paper {
  id: string;
  /** Short text on the paper and the card's heading. */
  label: string;
  /** Unique accessible name (two roles share a school, so roles carry their dates). */
  name: string;
  kind: PaperKind;
  role?: Role;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const rolePaper = (role: Role): Paper => ({
  id: `${slug(role.org)}-${slug(role.start)}`,
  label: role.org,
  name: `${role.org}, ${role.start} – ${role.end}`,
  kind: "role",
  role,
});
const other = (id: string, label: string, kind: PaperKind): Paper => ({ id, label, name: label, kind });

// Board order: what Tab steps through and what next / previous flips through.
export const PAPERS: Record<"teacher" | "engineer", Paper[]> = {
  teacher: [
    ...teachingRoles.map(rolePaper),
    other("certifications", "Certifications", "certs"),
    other("teaching-photos", "Teaching photos", "photos"),
    other("teaching-skills", "Teaching skills", "skills"),
  ],
  engineer: [
    ...engineeringRoles.map(rolePaper),
    other("projects", "Projects", "projects"),
    other("skills", "Skills", "skills"),
    other("education", "Education", "education"),
  ],
};

// The yellow bulletin board right of the whiteboard, in three.js world space, facing +z. From
// art/blender/build/classroom.py: Blender (x −0.38, z 1.72), wall face y −0.1, poster depth 0.018.
export const BULLETIN = { centre: [-0.38, 1.72, 0.125] as Vec3, w: 1.22, h: 1.48 };
export const PAPER_SIZE = { w: 0.26, h: 0.34 };

const COLS = 3;
const TILTS = [-3, 2, -1.5, 3.5, -2.5, 1, -3.5, 2.5].map((d) => (d * Math.PI) / 180);

// Centre offsets (metres, y up) in a loose grid; a short last row is centred. Fits up to 9 papers.
export function boardSlots(n: number, w: number, h: number): Array<{ x: number; y: number; tilt: number }> {
  const rows = Math.ceil(n / COLS);
  const colStep = w * 0.295, rowStep = h * 0.284; // 0.36 × 0.42 m on the yellow board
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / COLS);
    const inRow = Math.min(COLS, n - row * COLS);
    return {
      x: ((i % COLS) - (inRow - 1) / 2) * colStep,
      y: ((rows - 1) / 2 - row) * rowStep,
      tilt: TILTS[i % TILTS.length],
    };
  });
}

export function nearestSlot(p: { x: number; y: number }, slots: { x: number; y: number }[]): number {
  let best = 0;
  slots.forEach((s, i) => {
    if (Math.hypot(s.x - p.x, s.y - p.y) < Math.hypot(slots[best].x - p.x, slots[best].y - p.y)) best = i;
  });
  return best;
}

export const WIGGLE_EVERY_S = 4;
export const WIGGLE_S = 0.7;

// A random paper other than the last one to wiggle.
export function pickWiggle(n: number, prev: number | null, rand: () => number): number {
  if (n <= 1) return 0;
  if (prev === null) return Math.floor(rand() * n);
  const i = Math.floor(rand() * (n - 1));
  return i >= prev ? i + 1 : i;
}

// Damped swing about the pin: three swings, dying out, never past 4°.
export function wiggleAngle(t: number): number {
  if (t < 0 || t >= WIGGLE_S) return 0;
  return ((4 * Math.PI) / 180) * Math.sin((2 * Math.PI * 3 * t) / WIGGLE_S) * (1 - t / WIGGLE_S);
}
