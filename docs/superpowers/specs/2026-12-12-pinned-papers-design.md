# Pinned papers: career content as things you open, not text on a surface

Date: 2026-12-12 · Branch: `feat/two-rooms` · Builds on `2026-12-05-two-rooms-design.md`

## Why

The whiteboard and monitor show the full career text as DOM panels that are re-fitted every frame to the
surface's on-screen bounding box (`components/rooms/pin-surfaces.tsx`). Looking around tilts the surface
in perspective but the panel stays an upright rectangle, so it slides, stretches and changes font size.
Taha finds this wonky. A flat rectangle cannot follow a tilted surface, so this is a redesign, not a tweak.

The CV download covers anyone who wants the quick version, so the rooms should be about playing and poking
around. Taha's own idea: papers on the classroom's yellow board that wiggle and pop open.

## Goals

- Career content is read on crisp, flat, upright cards that looking around can never distort.
- Finding the content is part of the fun: things in the room invite a click.
- Every piece of content that is on the board and monitor today is still reachable.
- Content stays in the server HTML (search engines, screen readers), and everything works by keyboard.

## Non-goals

- No change to the overview, the camera flights, look-around limits, the top bar, the CV menu or music.
- No change to the no-WebGL fallback (`components/rooms/fallback.tsx`): it keeps the full flat content.
- No new 3D objects beyond the papers and notes below (the treasure-hunt idea was turned down).

## Anti-goals (a failure even if it works)

- Any long text that is projected onto, or pinned over, a 3D surface again.
- Content that only a mouse can reach, or only exists after client JS runs.
- A wiggle that nags: constant, all at once, or still going while a card is open.

## Approaches considered

1. **Pinned papers (chosen).** Each item is a paper or sticky note in the scene; clicking it opens a flat
   card. Fixes the distortion at its root, fits the room, Taha's own idea.
2. **Treasure hunt.** Content spread over many objects (certificate frame, exercise books, mug, clock). Most
   fun, but the most new art and visitors can easily miss jobs.
3. **Zoom to read.** Clicking the board or monitor flies the camera in and locks look-around while reading.
   Smallest change, but the least poking around, and text is still pinned to a surface.

## What gets built

### Classroom: the yellow board (right of the whiteboard)

The yellow bulletin board is `Board_bulletin_right` in the Blender scene (`art/blender/build/classroom.py`,
1.22 × 1.48 m, centred x −0.38, height 1.72 in Blender coordinates; its papers are drawn into the poster
texture and baked into `Classroom_Prints`). Separate paper meshes are laid over it, one per item:

| Paper | Opens |
|-------|-------|
| One per teaching role (5) | org, title, dates, summary, highlights |
| Certifications | the certifications list |
| Teaching photos | the `teachingPhotos`, as polaroids |
| Teaching skills | teaching `skillGroups` |

**Whiteboard:** only "Teaching since 2017" plus the teaching stats, in big handwriting, rendered in the 3D
scene on `BoardSurface` itself (so it tilts with the wall), not as a DOM overlay.

### Office: sticky notes round the monitor

Sticky notes are stuck round the bezel of the career monitor (`Monitor_Wide` / `MonitorSurface`):

| Note | Opens (terminal-style window) |
|------|-------------------------------|
| One per engineering role (3) | as today's `git log` entry: dates, title, org, summary, highlights, stack |
| Projects | all 5 projects (problem / approach / outcome, metric) |
| Skills | engineering `skillGroups` and the non-teaching stats |
| Education | `education` |

**Monitor:** a short prompt with Taha's name and a blinking cursor, rendered in the 3D scene on
`MonitorSurface`, not as a DOM overlay.

All content comes from `lib/data/resume.ts`, as `board-content.tsx` and `monitor-content.tsx` read it today.

### Behaviour

- **Wiggle:** while settled in a room with no card open, every few seconds one random paper or note gives a
  short wiggle (a few degrees about its pin, under a second). Never two at once. Off under reduced motion.
- **Hover:** the pointer becomes a hand and the paper lifts slightly towards the camera.
- **Open:** clicking lifts the paper off the board towards the camera and the card opens in front of the
  scene, over a dimmed backdrop. Under reduced motion it just appears.
  - Classroom card (the sketch Taha approved): a cream paper about 340 px wide, tilted about −1.5°, a red
    pin at top centre; a small muted line with dates and title, the org as the heading, a one-line
    summary, then bullet highlights. Certifications and skills use the same paper with a list; the photos
    paper opens to polaroids laid on it.
  - Office card: a terminal window in today's monitor styling (traffic-light bar, `taha@dev` title, prompt
    lines), showing just that note's section.
  - One shared card / dialog component with two skins; the same wiggle, lift and open logic on both sides.
- **Close:** Esc, clicking outside the card, or a close button puts it back. Esc while a card is open closes
  only the card; the top bar's Esc-to-overview must not also fire.
- **Flip through:** each card has previous / next buttons (and arrow keys) that step through every item in
  that room, in board order, without closing.
- **Look-around:** paused while a card is open. A click on a paper is a click, not the start of a drag.
- **Leaving the room** (top bar, Esc with no card open, or switching side) closes any open card.
- **Contact and CV:** stay in the top bar's CV menu as today; the old board/monitor footers are not needed.

### Phones (portrait)

Same papers and notes, with tap targets padded well beyond the paper's size. The card opens as a bottom
sheet with the same previous / next controls.

### Keyboard, screen readers, search

- The card contents for every paper are in the server-rendered HTML (e.g. each card as a `<dialog>` or a
  hidden section), so the text is crawlable and present before JS.
- Each room has a list of real buttons, one per paper, in board order: Tab moves between them, Enter opens.
  The focused paper shows a visible highlight in the scene.
- The open card is a modal dialog: focus moves into it, is trapped, and returns to the paper's button when
  it closes. Its heading names the item.

### What goes away

- `SurfacePanel`, `PinSurfaces` and the per-frame pinning of the board and monitor panels, plus their CSS
  (`.screen`, `.screen.sheet`), once nothing uses them.
- `BoardContent` / `MonitorContent` stay for the fallback; the cards reuse their markup per item where that
  is simpler than new markup.

## Calls made in the design (not asked of Taha; easy to change)

- **No re-bake.** Papers and notes are code-built planes added at runtime, placed over the poster's drawn
  papers so they cover them. `rooms.glb` and the Blender bake stay as they are.
- **Camera framing is frozen.** Eight papers of roughly 0.25–0.3 m fit the 1.22 × 1.48 m board in a loose
  grid. On phones, padded hit areas may overlap; the paper nearest the tap wins.
- **Component split as today:** server-rendered card content is passed as children into the client
  `Experience`, the way `board` and `monitor` are now. The old `.screen` panels are removed, not kept as a
  hidden copy.
- **Stats:** keep the existing `label.includes("teach")` filter; no new `track` field in `resume.ts`.
- **No URL or history state** for an open card; the back button behaves as today.

## Left to the builder

- Paper and note shapes, colours, sizes and exact positions; whether they are code-built planes or re-exported
  from Blender. Redrawing the bulletin poster texture without its drawn papers, so new papers don't sit on
  top of old ones, is fine and encouraged.
- How the whiteboard and monitor text is drawn in 3D (canvas texture or 3D text), fonts within the existing
  design, and wiggle timing.
- Card layout details beyond the description under Behaviour → Open.
- Analytics events, following the existing `posthog.capture` naming.
