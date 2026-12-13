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

// The approved Blender renders' views, pulled back along their view lines to this fov (38).
// Teacher: desk and teacher spot left, board right. Engineer: monitors centre, the engineer's chair
// at the right edge (Task 14 may nudge both once the characters are in).
export const SHOTS: Record<Side, Shot> = {
  overview: { pos: [11.5, 6.5, 0.4], look: [0, 1, 0] },
  teacher: { pos: [-0.09, 1.57, 6.0], look: [-2.55, 1.45, 0.1] },
  engineer: { pos: [-0.81, 1.45, -2.71], look: [0.28, 1.06, -0.5] },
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

// The rooms are open cutaway sets (no ceiling, no far walls): past ~30° sideways or 10° up the view leaves the set.
export const LOOK_MAX = { yaw: (30 * Math.PI) / 180, pitch: (10 * Math.PI) / 180 };
// How far right each room turns. The office's −x wall is closed, so it turns on round to face the print and its picture light (~115°).
export const LOOK_RIGHT = { teacher: LOOK_MAX.yaw, engineer: (120 * Math.PI) / 180 };

// Drag-to-look: a drag across the whole canvas turns the view 60° (20° vertically), starting from
// wherever the view was left. Grab semantics: drag right turns the view left (+yaw), drag down looks up.
export function lookOffset(
  dx: number,
  dy: number,
  w: number,
  h: number,
  from: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 },
  right: number = LOOK_MAX.yaw,
): { yaw: number; pitch: number } {
  return {
    yaw: clamp(from.yaw + (dx / w) * 2 * LOOK_MAX.yaw, -right, LOOK_MAX.yaw),
    pitch: clamp(from.pitch + (dy / h) * 2 * LOOK_MAX.pitch, -LOOK_MAX.pitch, LOOK_MAX.pitch),
  };
}

// Turn a shot's look target about the camera by a look offset.
export function applyLook(pos: Vec3, look: Vec3, yaw: number, pitch: number): Vec3 {
  const dx = look[0] - pos[0], dz = look[2] - pos[2];
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const rx = c * dx + s * dz, rz = -s * dx + c * dz; // rotation about +Y, counter-clockwise from above
  return [pos[0] + rx, look[1] + Math.hypot(dx, dz) * Math.tan(pitch), pos[2] + rz];
}
