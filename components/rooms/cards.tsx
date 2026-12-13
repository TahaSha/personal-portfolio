import type { ReactNode } from "react";
import { PAPERS, type Paper } from "@/lib/rooms/papers";
import { Certifications, TeachingPhotos, TeachingRole, TeachingSkills } from "./board-content";
import { Education, EngineeringSkills, GitRole, Projects, Prompt } from "./monitor-content";

// One card per paper, index-aligned with PAPERS. Server components: the text is in the HTML before JS runs.

function teacherCard(p: Paper): ReactNode {
  switch (p.kind) {
    case "role":
      return <TeachingRole key={p.id} role={p.role!} />;
    case "certs":
      return <Certifications key={p.id} />;
    case "photos":
      return <TeachingPhotos key={p.id} />;
    default:
      return <TeachingSkills key={p.id} />;
  }
}

const COMMAND: Record<string, (p: Paper) => string> = {
  role: (p) => `git show ${p.label}`,
  projects: () => "ls projects/",
  skills: () => "cat skills.txt",
  education: () => "cat education.txt",
};

function engineerCard(p: Paper): ReactNode {
  return (
    <article key={p.id}>
      <h3>
        <span className="c">{"// "}</span>
        {p.label}
      </h3>
      <Prompt>{COMMAND[p.kind](p)}</Prompt>
      {p.kind === "role" ? (
        <GitRole role={p.role!} />
      ) : p.kind === "projects" ? (
        <Projects />
      ) : p.kind === "skills" ? (
        <EngineeringSkills />
      ) : (
        <Education />
      )}
    </article>
  );
}

export const teacherCards = (): ReactNode[] => PAPERS.teacher.map(teacherCard);
export const engineerCards = (): ReactNode[] => PAPERS.engineer.map(engineerCard);
