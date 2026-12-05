import type { Side } from "./store";

export type Vec3 = [number, number, number];
export interface Shot {
  pos: Vec3;
  look: Vec3;
}
// Camera position in cylindrical coordinates around the vertical axis through the origin.
export interface Orbit {
  a: number;
  r: number;
  y: number;
  look: Vec3;
}

// Starting values from the taster; Task 13 retunes them to the Blender scene.
export const SHOTS: Record<Side, Shot> = {
  overview: { pos: [11.5, 6.5, 0.4], look: [0, 1, 0] },
  teacher: { pos: [0.25, 1.75, 6.7], look: [0.25, 1.5, 0.4] },
  engineer: { pos: [-0.3, 1.75, -6.6], look: [-0.2, 1.35, -1] },
};

export const TRANSITION_MS = 1600;
export const WALL_HALF_LENGTH = 4.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, e: number) => a + (b - a) * e;

export function easeInOutCubic(t: number): number {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export function toOrbit(shot: Shot, aspect: number): Orbit {
  // Portrait screens: back the camera away along its view line and drop the target.
  const k = clamp(1.15 / aspect, 1, 2.4);
  const [x, y, z] = shot.pos.map((p, i) => shot.look[i] + (p - shot.look[i]) * k);
  const look: Vec3 = [shot.look[0], shot.look[1] - 0.9 * (k - 1), shot.look[2]];
  let a = Math.atan2(x, z);
  // Keep every angle in (-0.5, 2π-0.5) so lerps always swing round the +x (overview) side.
  if (a < -0.5) a += 2 * Math.PI;
  return { a, r: Math.hypot(x, z), y, look };
}

export function lerpOrbit(from: Orbit, to: Orbit, e: number): Orbit {
  // Lift and widen mid-flight in proportion to how far round we swing.
  const bump = Math.min(Math.abs(to.a - from.a) / 1.5, 1) * Math.sin(Math.PI * e);
  return {
    a: mix(from.a, to.a, e),
    r: mix(from.r, to.r, e) + 2.5 * bump,
    y: mix(from.y, to.y, e) + 1.6 * bump,
    look: from.look.map((v, i) => mix(v, to.look[i], e)) as Vec3,
  };
}

export function orbitPosition(o: Orbit): Vec3 {
  return [o.r * Math.sin(o.a), o.y, o.r * Math.cos(o.a)];
}
