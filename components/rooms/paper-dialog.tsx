"use client";

import posthog from "posthog-js";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { PAPERS } from "@/lib/rooms/papers";
import { rooms, useRooms } from "@/lib/rooms/store";

// The open card for one room, plus a keyboard list of its papers. Every card is always rendered (all but
// the current one hidden), so the career text is in the server HTML.
export function PaperDialog({ side, cards }: { side: "teacher" | "engineer"; cards: ReactNode[] }) {
  const { side: at, moving, paper } = useRooms();
  const papers = PAPERS[side];
  const here = at === side && !moving;
  const open = here && paper !== null;
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLButtonElement | null>(null);
  // The card on screen; it stays put after closing, so a closing card never blanks.
  const [shown, setShown] = useState(0);
  if (open && paper !== shown) setShown(paper);

  useEffect(() => {
    const d = dialog.current!;
    if (open && !d.open) {
      d.showModal();
      closeButton.current?.focus();
    } else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (open) posthog.capture("career_card_opened", { side, id: papers[paper].id });
  }, [open, paper, side, papers]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      rooms.step(e.key === "ArrowLeft" ? -1 : 1, papers.length);
    }
  };

  const teacher = side === "teacher";
  return (
    <>
      <div inert={!here}>
        <ul className="paper-list" aria-label={teacher ? "Papers on the board" : "Notes on the monitor"}>
          {papers.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                onFocus={() => rooms.hover(i)}
                onBlur={() => rooms.hover(null)}
                onClick={(e) => {
                  returnTo.current = e.currentTarget;
                  rooms.open(i);
                }}
              >
                Open {p.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <dialog
        ref={dialog}
        className={teacher ? "card card-paper" : "card card-term"}
        aria-label={papers[shown].name}
        onCancel={(e) => {
          e.preventDefault(); // the store closes it, so React state stays the source of truth
          rooms.close();
        }}
        onClose={() => {
          returnTo.current?.focus();
          returnTo.current = null;
        }}
        onClick={(e) => e.target === e.currentTarget && rooms.close()}
        onKeyDown={onKeyDown}
      >
        <div className={teacher ? "board" : "code"}>
          {!teacher && (
            <div className="bar" aria-hidden>
              <i style={{ background: "#ff5f57" }} />
              <i style={{ background: "#febc2e" }} />
              <i style={{ background: "#28c840" }} />
              <span>taha@dev: ~/career</span>
            </div>
          )}
          <div className={teacher ? "card-body" : "card-body body"}>
            {cards.map((c, i) => (
              <div key={papers[i].id} hidden={i !== shown}>
                {c}
              </div>
            ))}
          </div>
          <nav className="card-nav" aria-label="Cards">
            <button type="button" aria-label="Previous" onClick={() => rooms.step(-1, papers.length)}>
              ←
            </button>
            <span>
              {shown + 1} / {papers.length}
            </span>
            <button type="button" aria-label="Next" onClick={() => rooms.step(1, papers.length)}>
              →
            </button>
            <button type="button" ref={closeButton} aria-label="Close" onClick={() => rooms.close()}>
              ×
            </button>
          </nav>
        </div>
      </dialog>
    </>
  );
}
