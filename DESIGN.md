# Design

A light-first creative instrument. Full-bleed ink canvas, one floating tool dock, one ink-score player, and a quiet identity line. No marketing sections or cards.

## Direction

Reference points from design galleries: tool-as-canvas editors with floating controls and quiet chrome, editorial type-led framing, and compact score/timeline players. The interpretation here stays in an ink-and-paper vocabulary: Allo's soft geometry, an ink-score scrubber instead of a generic bar, light/dark ink palettes, 8px machined corners, and Phosphor iconography.

## Type

- Allo variable for every piece of text, weights 100-900 with optical size and roundness axes.
- Body: 15px, weight 450, optical size 15, roundness 42, line height 1.5.
- Logomark: the Enso mark is the only brand mark. A hand-brushed open ink ring with dry-brush cuts masked out of one ribbon, filled with `currentColor` and no yellow accent. Top-left 36px; intro 112px mobile / 144px desktop, then flies from center to the top-left slot as the intro exits; dialog title 16px mobile / 18px desktop; favicon dark tile with the same mark. No wordmark is shown in the UI.
- Scale tokens: `text-note` 12px, `text-micro` 11px, plus Tailwind defaults. Allo only for timestamps, hex values, step numerals and every other piece of type. Digits use `tabular-nums` where they tick.
- Containers: `max-w-player` 40rem, `max-w-lede` 48ch; `.info-dialog` clamps to the viewport; `.info-step` sets the dialog row grid.

## Colour

- Dark: canvas `#0c0d0f`, canvas ink `#f2f1ec`, canvas muted `#8f929c`, canvas line `rgba(255,255,255,.1)`; panel surface `#17191d`, foreground `#f3f2ed`, muted `#9a9da7`, line `#2a2d34`, well `#202329`.
- Light (default): canvas `#fcfcfa`, canvas ink `#161618`, canvas muted `#72727a`, canvas line `rgba(22,22,24,.1)`; surface `#ffffff`, foreground `#151517`, muted `#6c6c73`, line `#e4e4e3`, well `#f0f0ef`.
- Yellow `#ffe45c` is the only accent, used by the highlighter and selection token. Gradients exist only inside the color picker inputs.
- Palettes: light ink black `#17171a`, cobalt `#2847d8`, vermilion `#c43b2c`, pine `#1c7a55`, graphite `#55555c`, highlighter yellow `#ffe45c`; dark ink white `#f2f1ec`, cobalt `#8aa2ff`, vermilion `#ff7a66`, pine `#5fd3a0`, graphite `#b8b8b2`, highlighter yellow unchanged. Toggling the theme remaps palette colors on strokes, active color, picker swatches and copied output; custom hex colors stay put.

## Layout

- Full viewport, no scroll. Top chrome is `pointer-events-none` except the Enso logomark with the GitHub star link beside it, and five bare controls top-right in order: Info, MCP, horizontal guides, vertical guides, theme. They are not inside the dock or player tray and have no hover labels.
- Guides: 1px horizontal and vertical ruled lines every 3rem in `--guide-line` (8% ink), tiles centered, z-index 5 between the locked reference and ink. Hidden throughout replay; never part of the drawing. Toggled by two `TextAlignJustify` icon buttons between MCP and theme (vertical one rotated 90deg) with `aria-pressed` and a soft `paper-line` well when active; preferences stored under `inkpath:guides` and `inkpath:vertical-guides`.
- Intro layer: logomark centered above the tagline, the pair shifted slightly above vertical center, over two line-only sketches anchored to the bottom corners. The tagline reads `capture hand-drawn motion`: `capture` and `motion` are Allo 16px mobile / 20px desktop in `paper-muted`; `hand-drawn` is the animated captured pencil lettering in `currentColor`, 1.32em tall with its 0.8 pencil opacity lifted to 1 so it matches the text weight and size. Left glasses face sits bottom-left; right pointing face sits on the right. Sketch lines use `--intro-sketch`: `#4f525b` on dark paper and `#a3a3a8` on light paper, with transparent fills and no paper background of their own.
- Reference image: pasted images are locked by default behind the ink, centered with contain fit, at 35% opacity, so drawing works immediately. Unlocked, the image rises above the canvas for dragging and the chip expands with ui-sdk Sliders for opacity (5%-100%) and size (25%-300%); locked again, it returns behind the ink. Hidden during replay and restored when playback ends or editing resumes. Its subtle chip sits below the logomark at top-left: surface, 8px radius, hairline ring, soft neutral shadow; 32px thumbnail, `Reference` micro label, 32px lock toggle and remove buttons.
- Dock: fixed right center, surface panel, 8px radius, hairline ring, soft neutral shadow. Five 36px ink buttons, divider, width trigger, color trigger, divider, undo/redo/clear.
- Playback panel: fixed bottom center, max width 40rem, surface, 8px radius. One row of quiet controls: tonal well play/pause square (36px), flexible ink-score track with 62% opacity marks and a thin 26px playhead, then three ghost copy icons in order (FileSvg, WaveSine and Robot) that only take a well on hover.
- Ink score: up to four lanes of 2px stroke-coloured marks placed by start percentage and duration percentage; a 2px vertical playhead thumb. Pauses never appear because strokes chain with zero gap.
- Static export: Copy SVG writes a self-contained finished SVG with tight viewBox, one filled outline path per stroke, theme-resolved colors and ink recipes (opacity, multiply, grain), no masks or motion.
- Info dialog: max width 35rem, surface, 8px radius, backdrop black/65. Header pairs a 36px well tile with the Enso mark, `How Inkpath works` title and an X close. A short lede sits above the hairline-divided sequence `01 Draw`, `02 Watch it back`, `03 Hand it off`; step 3 lists Copy SVG, Copy motion data and Copy prompt with their icons. Footer is a quiet lock note. No footer close action. Mobile collapses steps to two-column rows.
- Hover labels: 8px radius, surface fill, hairline ring, soft shadow, muted micro text. They read as quiet chrome, not inverted white pills.

## Radii

8px on every panel, popover, button, label and input well. Circles only for genuine dots: color indicator, preset swatches, picker thumbs, slider thumbs. Stroke/line bars are thin with rounded ends.

## Motion

- Intro: logomark blur(16px) to 0 over 0.85s, caption blur(8px) to 0 delayed 0.32s over 0.7s, hand-drawn tagline word writes from 0.25s over 1.55s, finishing at 1.8s, two corner line sketches fade and blur in from 0.15s over 0.95s. Hold ends at 2.55s; overlay blur/fade out over 0.45s, total 3s. At exit start a dedicated logo overlay flies from the intro mark to the 36px top-left chrome slot over 0.43s with `[0.22, 1, 0.36, 1]`, landing at 2.98s while the header slot stays hidden. Skip and reduced motion bypass the flight. No spring overshoot.
- Playback panel rises 14px and fades in over 0.24s.
- Color swatch ring and button colors ease over 150-200ms. Slider thumbs scale slightly while dragging.
- Outlines are flattened with polyclip-ts, then smoothed with quadratic curves, so self-crossing strokes read as one clean shape.
- Ink playback runs all mask animations natively from one shared document-timeline `startTime`; rAF only reads elapsed time for the playhead. Segment ranges split wherever a stroke loops back near itself, with no forward padding, so a mask cannot reveal a crossing's later branch early.
- Reduced motion skips the intro; playback remains user-triggered via Play.

## Rules

- Sentence case, no em dashes, no exclamation marks, no eyebrow labels. Steps are numbered only in the info dialog because they are a real sequence.
- Icons: Phosphor Icons throughout (Pen, PenNib, PaintBrush, Highlighter, Pencil, ArrowUUpLeft, ArrowUUpRight, Trash, Play, Pause, FileSvg, Check, WaveSine, Robot, Info, PlugsConnected, TextAlignJustify, GithubLogo, Sun, Moon, X, LockSimple, LockSimpleOpen).
- Behavior primitives come from ui-sdk: Popover, ColorPicker, Slider, Button, Dialog. No hand-written ARIA roles for those behaviors.
- No text selection, selection highlight, text caret, focus outline, pointer cursor override or touch callout anywhere, including the hex input. Inputs still accept typing and Enter/blur commits.
- No accounts, no uploads, no MCP server. Copy actions are local.
