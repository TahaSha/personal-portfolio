import type { ReactNode } from "react";
import { CvMenu } from "@/components/cv-menu";

// No WebGL or the scene failed to load: every piece of content, no 3D.
export function Fallback({ board, monitor, overview }: { board: ReactNode; monitor: ReactNode; overview: ReactNode }) {
  return (
    <div className="rooms-fallback">
      <header className="fallback-top">
        <CvMenu side="overview" source="fallback" />
      </header>
      {/* shortcut: solid panels stand in for the Blender stills (fallback-classroom/office.webp), swap in Task 11 */}
      <div className="fallback-stills" aria-hidden>
        <div className="still still-classroom" />
        <div className="still still-office" />
      </div>
      {overview}
      <section aria-label="Teaching career" className="fallback-surface">
        {board}
      </section>
      <section aria-label="Engineering career" className="fallback-surface">
        {monitor}
      </section>
    </div>
  );
}
