import { GRAIN_FILTER_DEF, INKS, getInk } from '../inks'
import type { DrawingData } from '../types'
import { buildMotionPayload } from './motion'

export function buildAgentPrompt(drawing: DrawingData): string {
	const payload = JSON.stringify(buildMotionPayload(drawing))
	const usedInkIds = new Set(drawing.strokes.map((stroke) => stroke.ink))
	const inkRecipes = INKS.filter((ink) => usedInkIds.has(ink.id))
		.map((ink) => {
			const blend = ink.blendMode === 'multiply' ? ', mix-blend-mode: multiply' : ''
			const grain = ink.grain ? ', and the grain filter below' : ''
			return `- \`${ink.id}\`: ${ink.trait.toLowerCase()}. Fill each path with the stroke's \`color\`, group opacity ${ink.opacity}${blend}${grain}.`
		})
		.join('\n')
	const hasGrain = drawing.strokes.some((stroke) => getInk(stroke.ink).grain)
	const hasDots = drawing.strokes.some((stroke) => stroke.dot)
	const hasSegments = drawing.strokes.some((stroke) => !stroke.dot && stroke.segments.length > 0)

	const schema = [
		'- `viewBox`: tight bounds in SVG user units; coordinates, `lineWidth` and `revealWidth` share these units. Size with CSS only.',
		'- `durationMs`: total recorded performance; strokes share one timeline and may overlap.',
		'- `strokes[]` in writing order: `ink` (recipe id), `color`, `startMs`, `durationMs`, `lineWidth` (clean line width), `outline` (filled ribbon; static fallback); non-dot strokes also carry `centerline` (pen path for line mode), `progress` (reveal 0 to 1 evenly spaced across the stroke; entry i at offset i / (length - 1); recorded motion, not easing) and `revealWidth` (minimum mask stroke width covering the ribbon).',
	]
	if (hasSegments) {
		schema.push(
			'- `segments`: optional list of pieces (`startMs`, `durationMs`, `centerline`, `outline`, `progress`). Each piece has its own mask/timing to prevent self-crossing leaks; when omitted, the stroke itself is masked as one piece.',
		)
	}
	if (hasDots) {
		schema.push('- `dot: true`, `center`: a tap or short dot; reveal with opacity, never a dash.')
	}

	const reveal = [
		'## Reveal & animation',
		'',
		'- Render one `<svg viewBox={viewBox} preserveAspectRatio="xMidYMid meet">`. Size with CSS only (e.g. `width: 100%; height: auto` or `height: 64px; width: auto`); never rewrite coordinates, widths or mask sizes, and never use `vector-effect: non-scaling-stroke`.',
		'- Use plain SVG and the Web Animations API with no new dependency. If the project already uses `motion/react`, `pathLength` keyframes with `times` plus the first-sliver opacity guard are equivalent.',
		'- Shared timeline clock: create every animation once with `{ duration, delay: startMs, fill: "both", easing: "linear" }`, and synchronize them on one common `startTime` on `document.timeline` (never step `currentTime` in a rAF loop). Seeking or replay sets `currentTime` on all animations together.',
		`- Ink mode: wrap each stroke in its ink \`<g>\`. ${hasSegments ? 'Mask each piece (each entry in `segments`, or the stroke itself when `segments` is omitted)' : 'Mask each stroke'} with a unique \`<mask maskUnits="userSpaceOnUse">\` matching \`viewBox\`, containing its \`centerline\` (\`fill="none"\`, \`stroke="#fff"\`, \`stroke-linecap="round"\`, \`stroke-linejoin="round"\`, \`stroke-width={revealWidth}\`, \`pathLength="1"\`, \`stroke-dasharray="1 1"\`). Fill each piece's \`outline\` with \`color\` and reference its mask. Animate the mask path's \`strokeDashoffset\` from \`1\` to \`1 - p\` over the piece's \`startMs\`/\`durationMs\` using its \`progress\` values, with the zero-progress opacity guard (\`opacity: 0\` at offset \`0\`, \`1\` at \`0.001\`).`,
		"- Clean line mode (and Ease in, ease out pacing): stroke the full `centerline` with `fill=\"none\"`, `stroke={color}`, `strokeWidth={lineWidth}`, round caps and joins, `pathLength=\"1\"`, `stroke-dasharray=\"1 1\"`. Natural pacing uses the stroke's `progress` keyframes with the same opacity guard; ease-in-out animates `strokeDashoffset` `1 -> 0` with `ease-in-out` over the stroke's `startMs`/`durationMs` per whole stroke" +
			(hasSegments ? ', never per segment.' : '.'),
	]
	if (hasDots) {
		reveal.push(
			'- Dot strokes: ink mode wraps `outline` in the ink `<g>` and fades `opacity` from `0` to `1`; line mode renders a `<circle>` at `center` with radius `lineWidth / 2` and fades it the same way. Use duration `min(durationMs, 120)` at `delay: startMs`; never dash a dot.',
		)
	}
	reveal.push(
		'- Reduced motion and no-JS: when `prefers-reduced-motion: reduce` (or the framework hook), and when JavaScript fails or is delayed, render the full static `outline` immediately with no draw-on and no layout shift.',
		'',
		'Keyframes for one masked piece or line stroke (`p` is its `progress`, `startMs`/`durationMs` its timing):',
		'',
		'```js',
		'const frames = [',
		'  { strokeDashoffset: 1, opacity: 0, offset: 0 },',
		'  { strokeDashoffset: 1, opacity: 1, offset: 0.001 },',
		'  ...p.slice(1).map((v, i) => ({',
		'    strokeDashoffset: 1 - v, opacity: 1, offset: (i + 1) / (p.length - 1),',
		'  })),',
		']',
		"el.animate(frames, { duration, delay: startMs, fill: 'both', easing: 'linear' })",
		'```',
	)

	const sections = [
		`# Captured ink drawing

The JSON block below is a hand-drawn ink work captured as SVG geometry and recorded movement. Build it faithfully as described here, using the request that came with this brief; ask only for choices that request leaves open.`,
		`## Ask if unspecified

Ask only for choices the request leaves open; do not guess silently. If the user cannot answer, use the bracketed defaults.

- Placement: where the drawing lives and what surrounds it.
- Rendered size: CSS height or container width [fit container width, keep viewBox aspect ratio].
- Start trigger: on mount, in view, hover, click or external control [play once on mount].
- Replay: none, replay control or press-to-replay [none unless natural].
- Color: captured preferred colors, \`currentColor\` or a custom color [captured color per stroke].
- Mode: inked ribbons or clean line [inked ribbons].
- Pacing: Natural (recorded progress) or Ease in, ease out (clean line per whole stroke) [ask, do not guess silently].
- Accessibility: meaningful label or decorative \`aria-hidden="true"\` [meaningful label].

Do not ask about coordinates, stroke order, timing, progress, crossings, reveal technique, CSS scaling, or reduced motion.`,
		`## Data schema

${schema.join('\n')}`,
		`## Ink recipes

Only inks used in this drawing are listed. For each stroke, fill its paths with the stroke's \`color\` and apply its \`ink\` treatment to the stroke \`<g>\` group:

${inkRecipes}

Put opacity, blend mode and grain on the stroke \`<g>\` group, not on individual ${hasSegments ? 'paths or segments' : 'paths'}, so overlaps composite once. Line mode ignores ink recipes.`,
	]
	if (hasGrain) {
		sections.push(`## Grain filter

Include once in \`<defs>\` when a stroke uses a grain ink. Give the id a unique suffix if several drawings share a page, apply \`filter="url(#<id>)"\` to that stroke's ink group (not a segment), and make sure the filter region covers the full stroke.

\`\`\`svg
${GRAIN_FILTER_DEF}
\`\`\``)
	}
	sections.push(
		reveal.join('\n'),
		`## Fidelity & verification

- Keep \`centerline\`, \`outline\`, \`progress\`${hasSegments ? ', `segments`' : ''}, \`startMs\` and \`durationMs\` verbatim; never simplify, regenerate, reorder, or replace recorded timing with a fake stagger or single easing curve (unless ease-in-out pacing is chosen).
- Match the chosen color policy, pacing and ink recipes; put opacity, blend and grain on the stroke \`<g>\`, not on individual ${hasSegments ? 'paths or segments' : 'paths'}.
- Preserve stroke order${hasSegments ? ', segment overlap' : ''} and absolute start times on one timeline; add no gaps.
- Verify stroke order, crossings, reduced motion, no layout shift, and passing build/typecheck/lint.
- Report where the component lives and how to trigger or replay it.`,
		`## Drawing data

\`\`\`json
${payload}
\`\`\``,
	)

	return `${sections.join('\n\n')}\n`
}
