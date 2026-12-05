import type { SurfaceName } from "./nodes";

const panels = new Map<SurfaceName, HTMLElement>();

export function registerPanel(name: SurfaceName, el: HTMLElement | null) {
  if (el) panels.set(name, el);
  else panels.delete(name);
}

export const getPanel = (name: SurfaceName) => panels.get(name);
