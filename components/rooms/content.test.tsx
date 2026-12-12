import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { certifications, education, engineeringRoles, eras, projects, skillGroups, teachingRoles } from "@/lib/data/resume";
import { PAPERS } from "@/lib/rooms/papers";
import { BoardContent } from "./board-content";
import { engineerCards, teacherCards } from "./cards";
import { MonitorContent } from "./monitor-content";
import { OverviewCard } from "./overview-card";

afterEach(cleanup);

test("board lists every teaching role and the teaching CV", () => {
  render(<BoardContent />);
  for (const r of teachingRoles) expect(screen.getAllByText(r.org).length).toBeGreaterThan(0);
  for (const c of certifications) expect(screen.getByText(c)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /teaching cv/i })).toHaveAttribute("href", "/cv/Taha_Shalaby_Teaching_CV.pdf");
});

test("monitor lists every engineering role, project, school and the engineering CV", () => {
  render(<MonitorContent />);
  for (const r of engineeringRoles) expect(screen.getAllByText(new RegExp(r.title)).length).toBeGreaterThan(0);
  for (const p of projects) expect(screen.getByText(p.name)).toBeInTheDocument();
  for (const e of education) expect(screen.getByText(new RegExp(e.degree))).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /engineer(ing)? cv/i })).toHaveAttribute("href", "/cv/Taha_Shalaby_AI_Engineer_CV.pdf");
});

test("overview card shows the name and every era", () => {
  render(<OverviewCard />);
  expect(screen.getByRole("heading", { level: 1, name: "Taha Shalaby" })).toBeInTheDocument();
  for (const e of eras) expect(screen.getByText(e.title)).toBeInTheDocument();
});

test("every skill group appears on exactly one surface", () => {
  const board = render(<BoardContent />).container.textContent!;
  cleanup();
  const monitor = render(<MonitorContent />).container.textContent!;
  for (const g of skillGroups) expect([board.includes(g.label), monitor.includes(g.label)].filter(Boolean)).toHaveLength(1);
});

test("cards line up with the papers", () => {
  expect(teacherCards()).toHaveLength(PAPERS.teacher.length);
  expect(engineerCards()).toHaveLength(PAPERS.engineer.length);
});

test("each card is headed by its paper's label", () => {
  for (const [side, cards] of [["teacher", teacherCards()], ["engineer", engineerCards()]] as const)
    cards.forEach((c, i) => {
      render(<>{c}</>);
      expect(screen.getAllByRole("heading")[0]).toHaveTextContent(PAPERS[side][i].label);
      cleanup();
    });
});

test("every role, project and certificate is on some card", () => {
  const t = render(<>{teacherCards()}</>).container.textContent!;
  cleanup();
  const e = render(<>{engineerCards()}</>).container.textContent!;
  for (const r of teachingRoles) expect(t).toContain(r.highlights[0]);
  for (const r of engineeringRoles) expect(e).toContain(r.highlights[0]);
  for (const p of projects) expect(e).toContain(p.name);
  for (const c of certifications) expect(t).toContain(c);
  for (const d of education) expect(e).toContain(d.degree);
});

test("every skill group appears in exactly one room's cards", () => {
  const t = render(<>{teacherCards()}</>).container.textContent!;
  cleanup();
  const e = render(<>{engineerCards()}</>).container.textContent!;
  for (const g of skillGroups) expect([t.includes(g.label), e.includes(g.label)].filter(Boolean)).toHaveLength(1);
});
