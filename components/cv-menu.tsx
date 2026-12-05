"use client";

import { Download } from "lucide-react";
import posthog from "posthog-js";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { profile } from "@/lib/data/resume";
import { cvsFor } from "@/lib/rooms/cv";
import type { Side } from "@/lib/rooms/store";
import { cn } from "@/lib/utils";

type Cv = (typeof profile.cvs)[number];

export function CvMenu({
  size = "default",
  className,
  side,
  source = "cv_menu",
}: {
  size?: "default" | "lg";
  className?: string;
  // Omitted: both CVs in the original order (old homepage callers).
  side?: Side;
  source?: string;
}) {
  const cvs = side ? cvsFor(side) : profile.cvs;
  const track = (cv: Cv) =>
    posthog.capture("cv_download_started", {
      cv_track: cv.track,
      cv_label: cv.label,
      source,
    });
  // In the rooms top bar, phones get an icon-only button (name kept for screen readers).
  const label = side ? <span className="max-sm:sr-only">Download CV</span> : "Download CV";
  const buttonClass = cn(size === "lg" ? "h-11 px-6 text-sm" : "h-9 px-4", className);

  if (cvs.length === 1) {
    const cv = cvs[0];
    return (
      <Button variant="outline" className={buttonClass} asChild>
        <a href={cv.file} download onClick={() => track(cv)}>
          <Download strokeWidth={1.5} data-icon="inline-start" />
          {label}
        </a>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className={buttonClass}>
          <Download strokeWidth={1.5} data-icon="inline-start" />
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {cvs.map((cv) => (
          <DropdownMenuItem key={cv.file} asChild>
            <a href={cv.file} download onClick={() => track(cv)}>
              <span
                aria-hidden
                className={cn(
                  "size-1.5 rounded-full",
                  cv.track === "engineering" ? "bg-eng" : "bg-teach"
                )}
              />
              {cv.label}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
