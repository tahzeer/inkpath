# inkpath

A full-page ink canvas for capturing hand-drawn motion. Draw with a mouse, finger or stylus, trace over a pasted reference image, preview the recorded timing in place, and copy a self-contained brief or motion payload for a coding agent.

## Run

```sh
pnpm install
pnpm dev
pnpm lint
pnpm build
```

Vite serves on `http://localhost:5173`. Production output lands in `dist/`. Everything runs client-side: no API keys, accounts or network calls for drawing or prompts.

## Libraries

- React 19, Vite 8, TypeScript, Tailwind CSS v4, Allo variable
- ui-sdk (`@ui-sdk/react`, `@ui-sdk/core`): Button, Popover, Color Picker, Slider, Dialog, and the behavior layer CSS
- Motion for React: intro, playback panel and label transitions
- perfect-freehand: pressure-aware ink ribbons
- polyclip-ts: flattens self-crossing ribbon polygons into clean outlines
- Phosphor Icons: every icon in the UI
- copy-to-clipboard: copy actions
- Intro sketches: traced SVG line art in `src/assets/intro-sketch-left.svg` and `intro-sketch-right.svg`, recoloured with CSS masks
- Intro hand lettering: captured pencil `hand-drawn` drawing from the saved prompt, retimed and inlined in `src/ui/intro/introHandDrawing.ts`

## Experience

- **Theme.** Light by default. The top-right theme icon switches between light and dark; the choice persists under `inkpath:theme`. Light and dark each have their own ink palette; toggling maps palette colors on existing strokes, live color, color picker presets and copied output. Custom hex colors stay as chosen.
- **Intro.** Monochrome Enso logomark (112px mobile, 144px desktop) centered above the tagline `capture hand-drawn motion`, with the pair sitting slightly above vertical center. `capture` and `motion` are Allo text (16px mobile, 20px desktop, muted); `hand-drawn` is the captured pencil lettering from the saved prompt, written live between them at matching scale (1.32em tall) in `currentColor`. The lettering runs 1.55s from a 0.25s lead-in, finishing at 1.8s; caption blur clears from 0.32s; logo clears over 0.85s; hold ends at 2.55s; the overlay blurs and fades over 0.45s, finishing at 3s. At exit start the logo hands off to a 430ms flight overlay that carries it from center to the top-left chrome slot (36px), landing at 2.98s. Two line-art sketches sit behind them at the bottom corners: the glasses face bottom-left, the pointing face on the right, drawn in light grey on dark paper and dark grey on light paper via CSS masks over traced SVG lines. Click, Enter, Space or Escape skips instantly with no flight. Reduced motion skips it entirely. There is no wordmark.
- **Canvas.** Full viewport, no scroll, no canvas text. Paper is `#0c0d0f` in dark and `#fcfcfa` in light. Ink is drawn directly in viewport coordinates.
- **Reference image.** Paste (`Cmd/Ctrl+V`) an image anywhere on the canvas and it sits behind the ink for tracing, contained and centered in the viewport at 35% opacity, locked so drawing works immediately. A floating chip below the logomark holds a thumbnail, lock toggle and remove button; unlocked, it expands to show ui-sdk Sliders for opacity (5%-100%) and size (25%-300%), and the image moves above the canvas so it can be dragged to reposition. Locking returns it behind the ink. The reference hides during replay and returns as soon as playback ends, stays out of drawing history, prompt, motion data and copied outputs, and its object URL is revoked on replace, remove and unmount. Images never leave the browser.
- **Top chrome.** Enso logomark top-left, 36px, no wordmark, with the GitHub star link beside it; the intro logo lands in this slot. Five bare controls top-right, outside every tray, in order: Info, MCP, horizontal guides, vertical guides, theme. No hover popups; accessible names stay on the buttons.
  - GitHub shows the GitHub mark, a filled star and the repository's live star count, linked to the repository. Count is fetched from the public GitHub API and cached for 10 minutes. Repository defaults to `tahzeer/inkpath`; override with `VITE_GITHUB_REPO=owner/name`.
  - Info opens a dialog with a `How Inkpath works` header, a short lede, three steps for drawing, playback and handoff, the three copy outputs with their icons, and a privacy note. No footer close button; the top-right X closes it.
  - MCP opens a small popover reading `MCP server` / `Coming soon`. No server exists yet.
  - Horizontal guides and Vertical guides toggle faint ruled lines every 3rem across the canvas for writing straight. Each active button takes a soft `paper-line` well; choices persist under `inkpath:guides` and `inkpath:vertical-guides`. Guides sit above the paper and locked reference but below ink, hide during replay, and never enter drawing history, prompt, motion data, static SVG or copied outputs.
- **Dock.** Vertical floating toolbar on the right center in its own surface: five ink icons, stroke width, color, undo, redo, clear. Hover or open states reveal names on a quiet surface label with muted text and a hairline ring. Ink icons are Phosphor: Pen, PenNib, PaintBrush, Highlighter, Pencil.
- **Stroke.** Short line icon grows with the current scale. Click opens a ui-sdk Popover with a ui-sdk Slider from 0.5x to 2x and a preview line.
- **Color.** Dock button is a filled circle of the active color. Click opens a ui-sdk Popover with ui-sdk ColorPicker: draggable saturation/brightness area, hue slider, hex input (Enter or blur commits) and six preset swatches for the current theme.
- **Playback panel.** Ink score strip, not a generic transport bar. Each stroke is a muted bar in its color on one of up to four lanes, positioned by its start and duration; the playhead is a thin vertical line that also drags to scrub. Left: tonal well play/pause square. Right: three ghost icon-only copy buttons in order: FileSvg icon (`Copy SVG`), WaveSine icon (`Copy motion data`) and Robot icon (`Copy prompt`). Appears only while a drawing exists.
- **Radii and pointers.** 8px radius on every panel, popover, button, label and input; only dots (color indicator, swatches, picker thumbs, slider thumbs) are circular. No pointer cursor overrides, no focus outlines, no text carets, no selection highlight or text selection anywhere, including inputs. Icons and text remain fully usable; the hex field still accepts typing.

## Stroke model

Each stroke is built from coalesced Pointer Events and timestamps. Stylus pressure is used when the pointer reports `pen`; mouse, touch and other pointers use perfect-freehand's velocity-based simulated pressure. A stroke stores:

- RDP-simplified fitted centerline and filled ribbon outline
- `startMs`: chained strictly from the previous stroke's end with zero gap, so idle pauses are never stored or replayed
- `durationMs`: in-stroke motion only, from first to last sample, no minimum stretch
- up to 12 progress keyframes per stroke (4-12 per segment), mapped from time onto centerline arc length at 3 decimals
- `segments`: for inked reveal, overlapping ribbon pieces with their own timing, centerline, outline and local progress; ranges split further wherever a stroke loops back near itself so a replay mask never reveals a later crossing branch early. Non-crossing short strokes skip the redundant single-segment array and use the stroke directly
- compact 2-arc circle path and center point for dot strokes
- ink id, preferred per-stroke color and baked width; opacity, blend mode and grain live in the prompt's Ink recipes keyed by ink id

Nib size is `ink.sizeRatio * clamp(width * 0.6, 260, 540) * strokeScale` in canvas units. Separate moments are separate drawings; there is no timeline authoring.

Each finished outline is flattened with polyclip-ts union so crossings and loops fill as one clean shape without notches, spikes or winding holes; the result is smoothed back with quadratic curves. Inked playback reveals each segment with its own mask instead of one mask over the whole stroke. A single wide mask leaks across earlier self-crossings and exposes future branches early. Segments are sliced from the same adjusted centerline, vectors and pressure context as the full stroke so joins stay seamless.

Playback uses native SVG plus Web Animations. Every mask animation runs on one document-timeline `startTime`; a read-only rAF only updates the score playhead.

## Outputs

- `Copy prompt`: generic placement-free brief with compact `inkpath.motion/1` JSON, field semantics, plain SVG plus Web Animations recipe, optional Motion equivalent, fidelity rules and verification checklist. Ink recipes list only the inks the drawing uses; the grain filter section and the segments and dot schema notes appear only when the drawing needs them. Sizing is CSS-only and fully scalable.
- `Copy SVG`: finished drawing as a self-contained static SVG: `xmlns`, tight `viewBox`, matching width and height, one filled `outline` path per stroke, theme-resolved colors, ink opacity, multiply blend and the grain filter where needed. No masks, animation, scripts or reference image. Ready to paste into markup or save as an `.svg`.
- `Copy motion data`: compact `inkpath.motion/1` JSON alone, with empty `segments` and dot-only fields omitted.

All three use the current theme's resolved palette colors. Motion data carries only geometry, timing, ink id and preferred color; appearance rules are in the prompt.

## Files

- `src/engine/`: pure, DOM-free and React-free ink and motion engine (`types.ts`, `inks.ts`, `palette.ts`, `geometry.ts`, `history.ts`, `exporters/motion.ts`, `exporters/prompt.ts`, `exporters/svg.ts`, `index.ts`)
- `src/adapters/`: browser and runtime seams (`playback.ts`, `pointer.ts`, `storage.ts`, `clipboard.ts`, `index.ts`)
- `src/services/`: external and backend integration seams (`config.ts`, `github.ts`, `index.ts`)
- `src/ui/`: React presentation and interaction layer (`styles/`, `primitives/`, `intro/`, `chrome/`, `studio/` with `hooks/`, `Canvas.tsx`, `Dock.tsx`, `PlaybackPanel.tsx`, `ReferenceChip.tsx`, `Studio.tsx`)
- `src/App.tsx`, `src/index.css`, `src/main.tsx`, `public/enso-favicon.svg`

## Credits

Typeface: Allo by Josh Puckett, SIL Open Font License 1.1 (`src/assets/Allo-OFL.txt`). Stroke geometry uses [perfect-freehand](https://github.com/steveruizok/perfect-freehand) (MIT).
