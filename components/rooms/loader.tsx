"use client";

import posthog from "posthog-js";
import { profile } from "@/lib/data/resume";

export function Loader({ progress }: { progress: number }) {
  const done = progress >= 100;
  return (
    <div className="rooms-loader" data-testid="rooms-loader" data-done={done} inert={done}>
      <p className="loader-name">{profile.shortName}</p>
      <div
        className="loader-bar"
        role="progressbar"
        aria-label="Loading the rooms"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
      >
        <span style={{ width: `${progress}%` }} />
      </div>
      <p className="loader-cvs">
        {profile.cvs.map((cv) => (
          <a
            key={cv.file}
            href={cv.file}
            download
            onClick={() =>
              posthog.capture("cv_download_started", { cv_track: cv.track, cv_label: cv.label, source: "loader" })
            }
          >
            {cv.label}
          </a>
        ))}
      </p>
    </div>
  );
}
