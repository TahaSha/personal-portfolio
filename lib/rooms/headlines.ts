import { engineeringRoles, profile, stats } from "@/lib/data/resume";

// Short text drawn into the scene on the whiteboard and monitor; the full career is on the papers.
export const boardHeadline = (): string[] => [
  "Teaching since 2017",
  ...stats.filter((s) => s.label.includes("teach")).map((s) => `${s.value} ${s.label}`),
];

export const monitorHeadline = (): string[] => [
  "❯ whoami",
  profile.name,
  engineeringRoles[0].title,
  "",
  "❯ ls ~/notes",
  "the sticky notes round this screen",
  "",
  "❯ ",
];
