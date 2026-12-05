/**
 * Scene contract shared by the code and the Blender scene (Task 11 must match).
 *
 * - Metres, Y up.
 * - Shared wall in the plane z = 0, spanning x ∈ [−4.5, 4.5].
 * - Classroom at z > 0, office at z < 0.
 * - Surfaces (BoardSurface, MonitorSurface) are flat meshes facing into their room;
 *   DOM panels are pinned over them.
 * - Spots (TeacherSpot, EngineerSpot) are empties whose local +Z is the character's facing.
 * - Teacher spot at x < 0 so the board sits screen-right; engineer spot at x < 0 seen
 *   from −z so he sits screen-right of the monitor.
 */
export const NODE = {
  boardSurface: "BoardSurface",
  monitorSurface: "MonitorSurface",
  teacherSpot: "TeacherSpot",
  engineerSpot: "EngineerSpot",
  sharedWall: "SharedWall",
  monitorGlow: "MonitorGlow",
  lampGlow: "LampGlow",
  sunbeam: "Sunbeam",
  officeWindow: "OfficeWindow",
  mug: "Mug",
  clockFace: "ClockFace",
} as const;

export type SurfaceName = typeof NODE.boardSurface | typeof NODE.monitorSurface;

export const SURFACE_FOR = {
  teacher: NODE.boardSurface,
  engineer: NODE.monitorSurface,
} as const;
