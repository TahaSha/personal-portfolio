export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Pixel bounding box of points in normalised device coordinates (y up).
export function projectRect(ndc: Array<[number, number]>, width: number, height: number): Rect {
  const xs = ndc.map(([x]) => ((x + 1) / 2) * width);
  const ys = ndc.map(([, y]) => ((1 - y) / 2) * height);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function surfaceFontSize(rectWidth: number, kind: "board" | "monitor"): number {
  return Math.min(17, Math.max(11, rectWidth / 32)) * (kind === "board" ? 1.15 : 1);
}

export const isPortrait = (aspect: number) => aspect < 0.9;
