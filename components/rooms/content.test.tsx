import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { certifications, education, engineeringRoles, eras, projects, skillGroups, teachingRoles } from "@/lib/data/resume";
import { BoardContent } from "./board-content";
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
