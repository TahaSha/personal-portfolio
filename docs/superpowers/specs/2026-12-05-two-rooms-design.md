# Two Rooms: portfolio overhaul design

Date: 2026-12-05 · Branch: `feat/two-rooms` (cut from `main`, merged only when Taha is happy with it)
Taster prototype (placeholder art, same interaction): https://claude.ai/artifact/4HC4YwZduiaGDviEvr2mhr

## Intent

Taha has two careers, Cambridge Maths/Computing teacher and AI engineer, and wants the homepage to *be* that idea rather than describe it. The site should feel like an experience first with realistic, moody, cinematic scenes, while anyone in a hurry can still grab the right CV in seconds.

## The experience

- **Overview (landing).** Two realistic rooms back to back, sharing one wall, seen from the side in a cutaway: a sunlit classroom on the left, a home office at night on the right, light from each spilling over the wall. Name and one line of copy in a card ("Maths teacher in the daylight, AI engineer after dark."). The camera drifts slightly.
- **Teacher.** Camera moves into the classroom. Stylised Taha in a suit and lanyard stands at a whiteboard, pointing or writing. The whiteboard is the scrollable surface holding the teaching career.
- **Engineer.** Camera flips over the wall to the office. Stylised Taha in a hoodie sits at a desk with a laptop and steaming coffee. The monitor is the scrollable surface holding the engineering career (terminal styling).
- **The flip.** Switching sides arcs the camera around the set, so Taha ends up on the opposite side of the screen (teacher: Taha left, board right; engineer: Taha right, screen left). On arrival the character does a small flourish (nod/wave; chair swivel for the engineer).
- **Top bar.** Back to overview, `Teacher | Engineer` switch, and a CV button that matches the side: teaching CV in the classroom, engineering CV in the office, a two-item menu on the overview.

## Goals

1. A memorable, realistic, cinematic first impression.
2. The right CV in one click from any state (both PDFs already exist in `public/cv/`).
3. All career content is real DOM text, server-rendered, readable by search engines and screen readers.
4. Smooth on a mid-range phone, not just a desktop GPU.

## Non-goals

- No chapter / Next-button storytelling (Taha rejected it).
- No photoreal face of Taha. No fully realistic character.
- No CMS, blog, or extra pages; no dark-mode toggle.

## Anti-goals (fails even if it "works")

- An uncanny or unrecognisable character.
- A blank or spinner-only screen for more than ~4 seconds on a normal connection.
- A recruiter who can't find the CV within 5 seconds.
- Janky camera moves or overheating on phones.
- Career text that only exists inside WebGL.

## Constraints

- Lives in this repo (Next.js 16.2, React 19.2, three 0.185 already installed). Next 16 has breaking changes vs older versions; check `node_modules/next/dist/docs/` before writing app code.
- Content comes from `lib/data/resume.ts`; no copy hardcoded in components.
- Taha's tools: Three.js, Blender, Meshy (subscription). Taha will add Claude skills for Meshy, Three.js and Blender **before** any work in those tools starts; those phases wait for the skills.
- Keep what already works and matters: SEO metadata, JSON-LD, sitemap/robots, OG image, PostHog analytics, CV PDFs.

## Approaches considered

**Character style** (decided by Taha):
1. *Realistic rooms, stylised Taha* (real proportions and fabric, slightly simplified face, lit by the room's lights). **Chosen**: keeps Three.js + Blender + Meshy and the live camera flip, avoids the uncanny valley.
2. Fully realistic 3D Taha: most impressive if perfect, but Meshy faces read as uncanny up close and it is heavy on phones. Rejected.
3. Filmed Taha composited into realistic scenes: best likeness, but drops Meshy and turns the flip into a cut. Rejected.

**Rendering stack** (Claude's call):
- *React Three Fiber + drei inside the Next app* (chosen): declarative scene in React, drei gives GLTF/KTX2 loading, progress, performance monitor, contact shadows; postprocessing via `@react-three/postprocessing`.
- Vanilla three.js (like the taster): fewer deps, but more hand-written lifecycle code inside React. Not chosen.
- Pre-rendered video transitions from Blender: best visuals, no live interaction. Not chosen.

**Realism technique** (Claude's call): static rooms with **baked lighting** (Blender Cycles lightmaps / baked textures) so they look realistic at real-time cost; the character is lit by a few matching real-time lights plus an environment map captured from each room so it sits in the same light.

## How it works

### Scene
- One `<Canvas>` fixed full screen. Both rooms are always loaded (the overview shows both).
- Camera states: `overview`, `teacher`, `engineer`. Transitions orbit around the vertical axis through the overview side (never through the wall), with a slight lift and pull-back mid-flight; ~1.6s ease-in-out. Final framings as in the taster.
- Portrait screens: camera pulls back and the scene sits in the top half. Tapping the board or laptop opens the same full-screen reader as on desktop (no bottom sheet).
- Post-processing: tone mapping (AgX or ACES), subtle bloom on the monitor/lamp/window, vignette, light film grain. Off or reduced on low-tier devices.
- Small touches: character's head follows the pointer slightly; coffee steam; real-time wall clock; dust motes in the classroom sunbeam; rain on the office window.
- **Look around** (added 2026-12-05; Taha changed it the same day): once the camera has settled in a room, dragging (mouse or touch) turns the view up to ±30° sideways and ±10° up and down (the edge of the cutaway set) and it stays where it is let go; each new room view starts centred. A "Drag to look around" hint with a pointing-finger icon shows at the bottom until the first drag. The camera stays in place and only turns. Off while the reader is open or the camera is flying. Baked lighting doesn't depend on the viewing angle, so the rooms still look right from any angle in that range.
- **Easter egg** (added 2026-12-05, later): clicking the office's portrait monitor plays a small original offline-style endless runner on that screen. One-button jump, our own pixel art (for example a coffee cup hopping over bugs), score and best score. It is not a copy of Chrome's dinosaur game (no dinosaur, no Google art or name). Space/Enter or tap to jump, `Esc` leaves. The monitor is a real focusable button for keyboard users. Event `easter_egg_played` {score}.

### Content surfaces
- **Click to read** (Taha, 2026-12-05; replaces the panels pinned over the meshes, which looked wonky and too small): in a room, the whiteboard (classroom) and the **laptop** (office) are the clickable surfaces, with a hover/focus hint ("Read my teaching career" / "Read my engineering career"). Clicking one flies the camera in (~0.8 s, ease-in-out) until the surface fills the viewport, then the scene fades to a full-screen, page-like reader that scrolls freely with normal page scrolling and keyboard. The reader is styled as that surface: a whiteboard page (marker-style headings) or a laptop screen (dark editor/terminal styling). A close button, `Esc` and browser Back reverse it: the reader fades out and the camera pulls back to the room view. The wide monitor keeps its baked career screen as decoration; the portrait monitor keeps the easter egg.
- The reader content is ordinary server-rendered DOM (outside the canvas), so it stays SSR'd and indexable. The reader is a modal dialog: focus moves into it, is trapped while open and returns to the surface button on close; the surfaces are real buttons for keyboard users.
- `prefers-reduced-motion`: no fly-in, the reader cross-fades in.
- Teaching board: handwriting display face for headings, readable face for body; roles, achievements, a few doodles. Monitor: terminal / editor styling with `git log`-style roles and a `projects/` listing.
- Each surface ends with contact links and its CV download.

### CV
- Context-aware CV button in the top bar (teaching vs engineering PDF; overview opens a menu with both). Plain `<a href download>` links to `public/cv/*.pdf`.

### Loading
- Short loading screen with real progress (drei `useProgress`), name visible immediately, and a "Download CV" link available during the load. Enters automatically when ready.

### Sound
- **Room music** (Taha, 2026-12-05; replaces "off by default"): each room plays its own song through Spotify's embed player, kept out of sight: classroom *Mathematics* (Mos Def) from 1:55, office *Can't Tell Me Nothing* (Kanye West) from the start. On by default; a speaker button at the top right mutes it and the choice is remembered. Browsers only allow sound after a click, and arriving in a room takes one. Visitors logged in to Spotify hear the full track; everyone else hears Spotify's 30 s preview (from its start, as 1:55 is past the preview). Music pauses on the overview and during camera flights. Spotify's script loads only when music is first wanted.
- **Spotify code**: a see-through Spotify code (logo and bars, no backing) in each room's bottom-right corner; hover or focus shows "Song – Artist"; click opens the song on Spotify in a new tab.

### Accessibility and fallbacks
- Buttons are real buttons; `Esc` returns to overview; visible focus.
- `prefers-reduced-motion`: camera cuts with a fade instead of flying; no flourishes.
- No WebGL / failed load: static stills of the two rooms (rendered from Blender) with the same DOM content and CV buttons.

### Analytics
- Keep PostHog. Events: `side_selected` {side}, `cv_downloaded` {track, from}, `sound_toggled` {on}, `webgl_fallback_shown`, `easter_egg_played` {score}, `surface_opened` {surface: board | laptop}.

## Asset pipeline

1. **Reference photos** of Taha (front, sides, back; neutral light) plus outfit references (suit + lanyard, hoodie).
2. **Meshy**: generate stylised-realistic Taha in two outfits from the same face reference; auto-rig both on the same humanoid skeleton so one set of animations works for both. Animations needed: standing idle, point/write at board, seated idle-typing, sip coffee, arrival flourish (nod/wave, chair swivel).
3. **Blender**: fix the face/hair, check proportions, add lanyard and badge, merge/decimate (target ≈ 30–50k triangles per character), build both rooms, bake lighting, author camera reference points, render fallback stills, export GLB.
4. **Optimise**: `gltf-transform` with meshopt or Draco compression and KTX2 textures; 2K textures desktop, 1K mobile.
5. **Budgets**: ≤ ~10 MB total download on desktop, ≤ ~5 MB on mobile; 60 fps on a 2021 MacBook Air, ≥ 30 fps on a mid-range phone.
6. **Storage**: optimised GLB/KTX2 in `public/models/`; raw Meshy exports and `.blend` source files in a gitignored `art/` folder (not committed).

## Taster → real build

The taster already proves the interaction (camera flip, DOM surfaces pinned to meshes, bottom sheet on phones, reduced motion). The build swaps placeholder geometry for Blender rooms and Meshy characters, and moves the logic into React components in this app.

## Calls Claude made (check these)

- Stack: React Three Fiber + drei + postprocessing, inside this Next.js repo; new homepage replaces the old sections at `/` on this branch; old section components are deleted before merge.
- Everything on today's site (about, stats, skills, projects, education, timeline) is redistributed onto the two surfaces: teaching items on the board, engineering items and education on the monitor, the shared "both at once" story in the overview card. Nothing is dropped except the contact form.
- The contact form is retired; contact becomes email + LinkedIn links at the end of each surface and in the overview card.
- Loading screen enters automatically (no "press enter").
- Room music on by default, mutable (Taha's call, 2026-12-05).
- Source art kept out of git.
- Overview is a side-on cutaway of both rooms.

## Left to the builder

Exact camera framings, fonts within the stated roles, post-processing strengths, animation timings, doodle content, file and component names, and texture resolutions within the budgets.
