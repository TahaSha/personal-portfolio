let cached: boolean | undefined;

// Cached so it is safe as a useSyncExternalStore snapshot.
export function supportsWebGL(): boolean {
  if (cached === undefined) {
    try {
      const c = document.createElement("canvas");
      cached = !!(c.getContext("webgl2") ?? c.getContext("webgl"));
    } catch {
      cached = false;
    }
  }
  return cached;
}
