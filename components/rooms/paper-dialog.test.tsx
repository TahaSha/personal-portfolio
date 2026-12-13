import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import posthog from "posthog-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PAPERS } from "@/lib/rooms/papers";
import { rooms } from "@/lib/rooms/store";
import { PaperDialog } from "./paper-dialog";
import { TopBar } from "./top-bar";

vi.mock("posthog-js", () => ({ default: { capture: vi.fn() } }));
beforeEach(() => rooms.reset());
afterEach(cleanup);

const T = PAPERS.teacher;
const cards = T.map((p) => (
  <article key={p.id}>
    <h3>{p.label}</h3>
    <p>{p.id}-body</p>
  </article>
));
const settleIn = () =>
  act(() => {
    rooms.select("teacher");
    rooms.settle();
  });
const dialog = () => screen.getByRole("dialog", { hidden: true });

test("all card text is in the DOM while closed", () => {
  render(<PaperDialog side="teacher" cards={cards} />);
  for (const p of T) expect(screen.getByText(`${p.id}-body`)).toBeInTheDocument();
  expect(dialog()).not.toHaveAttribute("open");
});

test("the list is inert until settled in its room", () => {
  render(<PaperDialog side="teacher" cards={cards} />);
  expect(screen.getByRole("list", { hidden: true }).parentElement).toHaveAttribute("inert");
  settleIn();
  expect(screen.getByRole("list").parentElement).not.toHaveAttribute("inert");
});

test("a list button opens its card and analytics fires", async () => {
  render(<PaperDialog side="teacher" cards={cards} />);
  settleIn();
  await userEvent.click(screen.getByRole("button", { name: `Open ${T[5].name}` }));
  expect(dialog()).toHaveAttribute("open");
  expect(dialog()).toHaveAccessibleName(T[5].name);
  expect(screen.getByText(`${T[5].id}-body`)).toBeVisible();
  expect(screen.getByText(`${T[4].id}-body`)).not.toBeVisible();
  expect(posthog.capture).toHaveBeenCalledWith("career_card_opened", { side: "teacher", id: T[5].id });
});

test("next and previous wrap, by button and arrow key", async () => {
  render(<PaperDialog side="teacher" cards={cards} />);
  settleIn();
  act(() => rooms.open(7));
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(rooms.get().paper).toBe(0);
  await userEvent.keyboard("{ArrowLeft}");
  expect(rooms.get().paper).toBe(7);
  await userEvent.click(screen.getByRole("button", { name: "Previous" }));
  expect(rooms.get().paper).toBe(6);
});

test("Esc closes only the card, a second Esc goes to the overview", async () => {
  render(
    <>
      <TopBar />
      <PaperDialog side="teacher" cards={cards} />
    </>,
  );
  settleIn();
  act(() => rooms.open(0));
  await userEvent.keyboard("{Escape}");
  expect(rooms.get()).toMatchObject({ side: "teacher", paper: null });
  expect(dialog()).not.toHaveAttribute("open");
  await userEvent.keyboard("{Escape}");
  expect(rooms.get().side).toBe("overview");
});

test("a backdrop click closes, a click inside the card does not", async () => {
  render(<PaperDialog side="teacher" cards={cards} />);
  settleIn();
  act(() => rooms.open(2));
  await userEvent.click(screen.getByText(`${T[2].id}-body`));
  expect(rooms.get().paper).toBe(2);
  await userEvent.click(dialog());
  expect(rooms.get().paper).toBeNull();
});

test("closing returns focus to the paper's button", async () => {
  render(<PaperDialog side="teacher" cards={cards} />);
  settleIn();
  const button = screen.getByRole("button", { name: `Open ${T[2].name}` });
  await userEvent.click(button);
  expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(button).toHaveFocus();
});

test("switching side closes the dialog", () => {
  render(<PaperDialog side="teacher" cards={cards} />);
  settleIn();
  act(() => rooms.open(1));
  expect(dialog()).toHaveAttribute("open");
  act(() => rooms.select("engineer"));
  expect(dialog()).not.toHaveAttribute("open");
});
