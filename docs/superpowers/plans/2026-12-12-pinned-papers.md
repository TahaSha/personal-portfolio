# Pinned Papers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the stretched DOM text on the whiteboard and monitor with papers and sticky notes in the 3D rooms that open crisp, flat career cards.

**Architecture:** The room store gains an open-card index. Server components render one card per paper, passed into the client `Experience` as children, as `board`/`monitor` are today. A native `<dialog>` per room shows the open card. R3F meshes draw the papers and notes, plus a short canvas-texture headline on the whiteboard and monitor. The per-frame DOM pinning (`SurfacePanel`, `PinSurfaces`) is deleted.

**Tech Stack:** Next.js 16 (read `node_modules/next/dist/docs/` before touching app code, per AGENTS.md), React 19, React Three Fiber 9, drei 10, three 0.185, vitest + Testing Library (jsdom), posthog-js.

**Spec:** `docs/superpowers/specs/2026-12-12-pinned-papers-design.md`

## Global Constraints

- No change to the overview, camera flights, look-around limits, top bar layout, CV menu, music, or `rooms.glb` (no re-bake).
- The no-WebGL fallback keeps the full flat content (`BoardContent`, `MonitorContent`); the existing content tests must still pass.
- All card text is in the server HTML before JS runs. Every paper can be opened by keyboard.
- Classroom papers, in board order: 5 teaching roles (data order), Certifications, Teaching photos, Teaching skills.
- Office notes, in order: 3 engineering roles (data order), Projects, Skills (engineering skill groups + non-teaching stats), Education.
- Stats split stays `label.includes("teach")`. No URL/history state for an open card.
- Reduced motion: no wiggle, no lift animation; cards appear instantly.
- Copy is sentence case; analytics via `posthog.capture` with snake_case event names.

## Review Focus

1. Switching side (top-bar toggle, back arrow) while a card is open: the card closes; no stuck modal. Tested in Task 1 and Task 4.
2. Esc pressed twice: the first closes only the card, the second goes to the overview. Tested in Task 4.
3. A click on a paper during a camera flight or on the overview: ignored. Tested in Task 1.
4. A drag that starts on a paper turns the view and does not open a card. Checked in Task 8.
5. Rotating a phone or resizing with a card open: the card stays fully usable. Checked in Task 8.

---

### Task 1: Open-card state in the room store

**Files:**
- Modify: `lib/rooms/store.ts`
- Test: `lib/rooms/store.test.ts`

**Interfaces:**
- Produces: `RoomState` becomes `{ side: Side; moving: boolean; paper: number | null; hover: number | null }`. New store methods: `rooms.open(i: number)`, `rooms.close()`, `rooms.step(dir: 1 | -1, count: number)` (wraps), `rooms.hover(i: number | null)`. `select()` resets `paper` and `hover` to `null`.

- [ ] **Step 1: Write the failing tests**

Update `"starts on overview, settled"` to expect `{ side: "overview", moving: false, paper: null, hover: null }`, and fix the other `toEqual`s the same way. Add:

```ts
test("open only works when settled in a room", () => {
  rooms.open(2);
  expect(rooms.get().paper).toBeNull();          // overview
  rooms.select("teacher");
  rooms.open(2);
  expect(rooms.get().paper).toBeNull();          // still flying
  rooms.settle();
  rooms.open(2);
  expect(rooms.get().paper).toBe(2);
});

test("step wraps both ways and close clears", () => {
  rooms.select("teacher"); rooms.settle(); rooms.open(0);
  rooms.step(-1, 8); expect(rooms.get().paper).toBe(7);
  rooms.step(1, 8);  expect(rooms.get().paper).toBe(0);
  rooms.close();     expect(rooms.get().paper).toBeNull();
});

test("changing side closes the card and clears hover", () => {
  rooms.select("teacher"); rooms.settle(); rooms.open(3); rooms.hover(1);
  rooms.select("engineer");
  expect(rooms.get()).toMatchObject({ paper: null, hover: null });
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run lib/rooms/store.test.ts`. Expected: FAIL (`rooms.open is not a function`, and the shape mismatch).

- [ ] **Step 3: Implement it in `lib/rooms/store.ts`**

`step` is a no-op when `paper` is `null`.

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run lib/rooms/store.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit** — `feat: Track the open career card in the room store`

---

### Task 2: Paper catalogue and motion helpers

**Files:**
- Create: `lib/rooms/papers.ts`
- Test: `lib/rooms/papers.test.ts`

**Interfaces:**
- Consumes: `teachingRoles`, `engineeringRoles` from `@/lib/data/resume`.
- Produces:
  - `type PaperKind = "role" | "certs" | "photos" | "skills" | "projects" | "education"`
  - `interface Paper { id: string; label: string; kind: PaperKind; role?: Role }`
  - `const PAPERS: Record<"teacher" | "engineer", Paper[]>` in the Global Constraints order. Role ids are `` `${slug(org)}-${slug(start)}` ``, and labels are the org. The other labels are "Certifications", "Teaching photos", "Teaching skills", "Projects", "Skills", "Education".
  - `const BULLETIN = { centre: [-0.38, 1.72, 0.125] as Vec3, w: 1.22, h: 1.48 }`: the yellow board in three.js world space, facing +z. (Blender's x −0.38, z 1.72, wall face y −0.1, poster depth 0.018, mapped Blender (x, y, z) → three (x, z, −y).)
  - `boardSlots(n: number, w: number, h: number): Array<{ x: number; y: number; tilt: number }>`: centre offsets in metres, deterministic.
  - `nearestSlot(p: { x: number; y: number }, slots: { x: number; y: number }[]): number`
  - `const WIGGLE_EVERY_S = 4`, `const WIGGLE_S = 0.7`
  - `pickWiggle(n: number, prev: number | null, rand: () => number): number`
  - `wiggleAngle(t: number): number` (radians)

- [ ] **Step 1: Write the failing tests**

```ts
test("rooms hold the agreed papers in order", () => {
  expect(PAPERS.teacher.map((p) => p.kind)).toEqual(["role","role","role","role","role","certs","photos","skills"]);
  expect(PAPERS.engineer.map((p) => p.kind)).toEqual(["role","role","role","projects","skills","education"]);
  expect(PAPERS.teacher[0].label).toBe(teachingRoles[0].org);
  expect(new Set([...PAPERS.teacher, ...PAPERS.engineer].map((p) => p.id)).size).toBe(14);
});

test("board slots stay on the board and never overlap", () => {
  const s = boardSlots(8, BULLETIN.w, BULLETIN.h);
  expect(s).toHaveLength(8);
  for (const a of s) {
    expect(Math.abs(a.x)).toBeLessThan(BULLETIN.w / 2 - 0.15);
    expect(Math.abs(a.y)).toBeLessThan(BULLETIN.h / 2 - 0.17);
    expect(Math.abs(a.tilt)).toBeLessThanOrEqual((4 * Math.PI) / 180);
  }
  for (const a of s) for (const b of s) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.3);
  expect(boardSlots(8, 1.22, 1.48)).toEqual(s); // deterministic
});

test("nearestSlot picks the closest centre", () =>
  expect(nearestSlot({ x: 0.31, y: 0 }, [{ x: 0, y: 0 }, { x: 0.3, y: 0 }])).toBe(1));

test("pickWiggle never repeats the last paper", () => {
  expect(pickWiggle(8, 3, () => 3 / 8)).not.toBe(3);
  expect(pickWiggle(1, 0, Math.random)).toBe(0);
});

test("wiggle starts and ends at rest and stays small", () => {
  expect(wiggleAngle(0)).toBeCloseTo(0);
  expect(wiggleAngle(WIGGLE_S)).toBe(0);
  for (let t = 0; t <= WIGGLE_S; t += 0.05) expect(Math.abs(wiggleAngle(t))).toBeLessThanOrEqual((4 * Math.PI) / 180);
});
```

- [ ] **Step 2: Run and see them fail** — `npx vitest run lib/rooms/papers.test.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `lib/rooms/papers.ts`**

`boardSlots` is a 3-column grid of 3 rows (the last row centred when n % 3 ≠ 0), with paper size about 0.26 × 0.34 m. Tilt is a fixed pseudo-random sequence within ±4°. `wiggleAngle` is a damped sine: `4° · sin(2π·3t/WIGGLE_S) · (1 − t/WIGGLE_S)`, and 0 outside `[0, WIGGLE_S)`.

- [ ] **Step 4: Run and see them pass** — same command. Expected: PASS.

- [ ] **Step 5: Commit** — `feat: Add the paper catalogue and wiggle helpers`

---

### Task 3: One card per paper, from the existing content

**Files:**
- Modify: `components/rooms/board-content.tsx`, `components/rooms/monitor-content.tsx`
- Create: `components/rooms/cards.tsx`
- Test: `components/rooms/content.test.tsx`

**Interfaces:**
- Consumes: `PAPERS`, `Paper` (Task 2).
- Produces: `teacherCards(): ReactNode[]` and `engineerCards(): ReactNode[]` in `components/rooms/cards.tsx`, index-aligned with `PAPERS.teacher` / `PAPERS.engineer`, and server-safe (no `"use client"`). Each card's root is an `<article>` whose first heading is the paper's label.
- Extract and export these per-item components from the existing files, so `BoardContent` / `MonitorContent` render the same text as now:
  - Board: `TeachingRole({ role })`, `Certifications()`, `TeachingPhotos()`, `TeachingSkills()`.
  - Monitor: `GitRole({ role })`, `Projects()`, `EngineeringSkills()` (skill groups plus non-teaching stats), `Education()`.
  - Monitor cards open with their prompt lines: `git show {org}`, `ls projects/`, `cat skills.txt`, `cat education.txt`.

- [ ] **Step 1: Write the failing tests** (add them, and keep the existing four)

```ts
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

test("every skill group appears in exactly one room's cards", () => {
  const t = render(<>{teacherCards()}</>).container.textContent!; cleanup();
  const e = render(<>{engineerCards()}</>).container.textContent!;
  for (const g of skillGroups) expect([t.includes(g.label), e.includes(g.label)].filter(Boolean)).toHaveLength(1);
});
```

- [ ] **Step 2: Run and see them fail** — `npx vitest run components/rooms/content.test.tsx`. Expected: the new tests FAIL (module not found); the old four PASS.

- [ ] **Step 3: Extract the components and write `cards.tsx`.** Cards are fragments that carry their own `key`.

- [ ] **Step 4: Run and see everything pass** — same command. Expected: all PASS.

- [ ] **Step 5: Commit** — `refactor: Split the board and monitor content into per-paper cards`

---

### Task 4: The card dialog and the keyboard list

**Files:**
- Create: `components/rooms/paper-dialog.tsx`, `components/rooms/paper-dialog.test.tsx`
- Modify: `components/rooms/top-bar.tsx` (Esc guard), `components/rooms/rooms.css`, `vitest.setup.ts`

**Interfaces:**
- Consumes: the store (Task 1), `PAPERS` (Task 2), and the cards (Task 3).
- Produces: `PaperDialog({ side, cards }: { side: "teacher" | "engineer"; cards: ReactNode[] })`.

Behaviour:

- **The list.** A `<ul className="paper-list">` holds one `<button>` per paper, labelled `Open {label}`. It is visually hidden until it takes focus. Focus and blur call `rooms.hover(i | null)`, and a click calls `rooms.open(i)`.
- **When it's live.** The wrapper is `inert` unless `side` matches and the camera has settled.
- **The dialog.** It is a `<dialog aria-labelledby>` with class `card card-paper` (teacher) or `card card-term` (engineer). It always renders every card, marking all but the current one `hidden`, so the text is in the server HTML. While `paper !== null` and the side matches, it is opened with `showModal()`; otherwise it is closed.
- **Controls.** Previous, next and close buttons sit in the dialog. ArrowLeft and ArrowRight call `rooms.step`.
- **Closing.** A click on the dialog element itself (the backdrop) calls `rooms.close()`. On a `cancel` event (Esc), it calls `preventDefault()` and then `rooms.close()`. On close, focus returns to the list button for that paper.
- **Analytics.** Opening fires `posthog.capture("career_card_opened", { side, id })`.
- **Top bar.** Its Esc handler returns early when `rooms.get().paper !== null`.
- **CSS.** The paper skin is cream, about 340 px wide, tilted −1.5°, with a red pin. The terminal skin reuses the monitor's bar and colours. A `::backdrop` dims the scene. Under `(orientation: portrait)` the card becomes a bottom sheet, full width, with `max-height: 80dvh` and scrolling inside. Under reduced motion there are no transitions.
- **Test setup.** jsdom lacks `showModal`/`close`, so `vitest.setup.ts` stubs them on `HTMLDialogElement.prototype`: they toggle the `open` attribute, and close dispatches `close`.

- [ ] **Step 1: Write the failing tests** (`paper-dialog.test.tsx`; mock `posthog-js` as `experience.test.tsx` does)

```ts
const cards = PAPERS.teacher.map((p) => <article key={p.id}><h3>{p.label}</h3><p>{p.id}-body</p></article>);
const settleIn = () => act(() => { rooms.select("teacher"); rooms.settle(); });

test("all card text is in the DOM while closed", () => {
  render(<PaperDialog side="teacher" cards={cards} />);
  for (const p of PAPERS.teacher) expect(screen.getByText(`${p.id}-body`, { selector: "p" })).toBeInTheDocument();
});

test("a list button opens its card and analytics fires", async () => {
  render(<PaperDialog side="teacher" cards={cards} />); settleIn();
  await userEvent.click(screen.getByRole("button", { name: `Open ${PAPERS.teacher[5].label}` }));
  expect(screen.getByRole("dialog")).toHaveAttribute("open");
  expect(screen.getByText(`${PAPERS.teacher[5].id}-body`)).toBeVisible();
  expect(posthog.capture).toHaveBeenCalledWith("career_card_opened", { side: "teacher", id: PAPERS.teacher[5].id });
});

test("next and previous wrap", async () => { /* open 7, click Next → paper 0 visible; ArrowLeft → paper 7 */ });

test("Esc closes only the card, a second Esc goes to the overview", async () => {
  render(<><TopBar /><PaperDialog side="teacher" cards={cards} /></>); settleIn();
  act(() => rooms.open(0));
  await userEvent.keyboard("{Escape}");
  expect(rooms.get()).toMatchObject({ side: "teacher", paper: null });
  await userEvent.keyboard("{Escape}");
  expect(rooms.get().side).toBe("overview");
});

test("closing returns focus to the paper's button", async () => { /* open via button 2, click Close, expect button 2 focused */ });

test("switching side closes the dialog", () => {
  render(<PaperDialog side="teacher" cards={cards} />); settleIn();
  act(() => rooms.open(1));
  act(() => rooms.select("engineer"));
  expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");
});
```

Use `@testing-library/user-event` (already a dev dependency). For the Esc test, the `cancel` event has to be dispatched by the stub on an Escape keydown inside an open dialog. Add that to the stub.

- [ ] **Step 2: Run and see them fail** — `npx vitest run components/rooms/paper-dialog.test.tsx`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `paper-dialog.tsx`, the CSS, the top-bar guard and the stub**

- [ ] **Step 4: Run the whole suite** — `npm test`. Expected: all PASS.

- [ ] **Step 5: Commit** — `feat: Open career cards in a dialog with keyboard and phone support`

---

### Task 5: Papers and sticky notes in the scene

**Files:**
- Create: `components/rooms/papers.tsx`
- Modify: `components/rooms/scene.tsx` (mount `<Papers />` inside the `Suspense`, after `<Rooms />`), `components/rooms/camera-rig.tsx` (ignore `pointerdown` while `paper !== null`)

**Interfaces:**
- Consumes: the store (Task 1), plus `PAPERS`, `BULLETIN`, `boardSlots`, `nearestSlot`, `pickWiggle`, `wiggleAngle`, `WIGGLE_EVERY_S` and `WIGGLE_S` (Task 2).
- Produces: `Papers()`, an R3F component with no props.

Behaviour (verified in the browser, Task 8; the pure parts were tested in Task 2):

- **Classroom.** One plane per paper at `BULLETIN.centre + boardSlots(...)`, 2 mm proud of the board, rotated by `tilt`. The texture is a `CanvasTexture`: off-white paper, label in `--font-hand` (wait for `document.fonts.load`), a few grey rule lines, and a coloured pin. The material is `MeshBasicMaterial`, `toneMapped: false`, matching the baked look. Cover the poster's drawn papers; nudge positions if any show.
- **Office.** One yellow square note (~7 cm) per paper, stuck round the bezel of `MonitorSurface`. Read its world bounding box at runtime with `scene.getObjectByName`. Notes go on the top edge and the left and right sides, overlapping the bezel and not the screen centre. Hand-lettered label.
- **Hit areas.** Each paper has an invisible hit plane padded 4 cm on desktop and 10 cm on coarse pointers. On click, pick the paper with `nearestSlot(e.point in board space)`. Ignore the click when `e.delta > 6` (that's a drag). Only respond when settled in that paper's room.
- **Hover and keyboard focus** (`store.hover`): the pointer becomes a hand, and the paper eases out 2 cm along the board normal at scale 1.04. Pointer over and out call `rooms.hover`.
- **Open:** the opened paper eases out 15 cm towards the camera and fades over 250 ms, and is hidden while its card is open. Reduced motion skips straight to hidden.
- **Wiggle:** every `WIGGLE_EVERY_S`, while settled in a room with `paper === null` and no reduced motion, one `pickWiggle` paper rotates about its pin by `wiggleAngle(t)`.

- [ ] **Step 1: Implement `papers.tsx`, and wire it into `scene.tsx` and `camera-rig.tsx`**
- [ ] **Step 2: Run** `npm test && npm run lint`. Expected: PASS, no lint errors.
- [ ] **Step 3: Commit** — `feat: Pin clickable papers and sticky notes in both rooms`

---

### Task 6: Headline text on the whiteboard and monitor, drawn in the scene

**Files:**
- Create: `components/rooms/surface-text.tsx`, `lib/rooms/headlines.ts`, `lib/rooms/headlines.test.ts`
- Modify: `components/rooms/scene.tsx` (mount `<SurfaceText />`)

**Interfaces:**
- Produces: `boardHeadline(): string[]` and `monitorHeadline(): string[]` in `lib/rooms/headlines.ts`, plus `SurfaceText()`, an R3F component with no props.

- [ ] **Step 1: Write the failing test**

```ts
test("board headline leads with the teaching start and lists teaching stats", () => {
  const lines = boardHeadline();
  expect(lines[0]).toBe("Teaching since 2017");
  for (const s of stats.filter((s) => s.label.includes("teach"))) expect(lines).toContain(`${s.value} ${s.label}`);
});
test("monitor headline is a prompt with the name, ending on an empty prompt", () => {
  const lines = monitorHeadline();
  expect(lines.join("\n")).toContain(profile.name);
  expect(lines.at(-1)).toBe("❯ ");
});
```

- [ ] **Step 2: Run and see it fail** — `npx vitest run lib/rooms/headlines.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `SurfaceText` puts a transparent plane 2 mm in front of `BoardSurface` and `MonitorSurface`, copying each one's world transform and bounding-box size. Each plane's `CanvasTexture` comes from the headline lines: the board's in `--font-hand`, dark marker colour and large; the monitor's in the monitor's mono font and colours. The monitor redraws every 0.5 s to blink a block cursor after the last prompt (steady under reduced motion).
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** — `feat: Draw the whiteboard and monitor headlines into the scene`

---

### Task 7: Wire it up and delete the pinned panels

**Files:**
- Modify: `components/rooms/experience.tsx`, `components/rooms/experience.test.tsx`, `app/page.tsx`, `components/rooms/rooms.css`, `lib/rooms/nodes.ts`
- Delete: `components/rooms/surface-panel.tsx`, `components/rooms/surface-panel.test.tsx`, `components/rooms/pin-surfaces.tsx`, `lib/rooms/pins.ts`, `lib/rooms/surface.ts`, `lib/rooms/surface.test.ts`

**Interfaces:**
- `Experience` props become `{ board; monitor; overview; cards: { teacher: ReactNode[]; engineer: ReactNode[] } }`. `board` and `monitor` now feed only `Fallback`. The two `SurfacePanel`s are replaced by `<PaperDialog side="teacher" cards={cards.teacher} />` and `<PaperDialog side="engineer" cards={cards.engineer} />`.
- `app/page.tsx` passes `cards={{ teacher: teacherCards(), engineer: engineerCards() }}`.

- [ ] **Step 1:** Update `experience.test.tsx` to pass `cards={{ teacher: [], engineer: [] }}`, then add a test that with WebGL mocked on, both dialogs' card text is in the DOM. Run it and see it fail.
- [ ] **Step 2:** Make the changes and deletions. Remove the `.screen` / `.screen.sheet` CSS (and `.screen` from the reduced-motion rule), and `SURFACE_FOR` if nothing uses it.
- [ ] **Step 3:** Run `npm test && npm run lint && npm run build`. Expected: all PASS, and `grep -rn "SurfacePanel\|PinSurfaces\|registerPanel" components lib app` prints nothing.
- [ ] **Step 4: Commit** — `feat: Replace the pinned surface text with pinned papers`

---

### Task 8: Check it in the browser

- [ ] **Step 1:** Start the dev server with `preview_start`, go to the classroom, and screenshot it at rest. Expected: 8 papers on the yellow board, the headline on the whiteboard, and no old text panel.
- [ ] **Step 2:** Drag to look left and right. Expected: the papers and headline stay fixed to the wall, with nothing sliding or stretching. Drag starting on a paper: the view turns and no card opens (Review Focus 4).
- [ ] **Step 3:** Click a paper; check the card, then Next, Previous, Esc, Esc again (back to the overview), and a backdrop click. Tab through the papers: the focused paper lifts.
- [ ] **Step 4:** Do the same in the office (6 notes round the monitor, terminal card).
- [ ] **Step 5:** Use `resize_window` mobile (portrait): tap a paper, and check the bottom sheet scrolls; then rotate with the card open (Review Focus 5). Reset to desktop afterwards.
- [ ] **Step 6:** Read the console for errors and screenshot the classroom card as proof.
