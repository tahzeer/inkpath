import { useId, type PointerEventHandler, type RefObject } from 'react'
import { getInk } from '../../engine/inks'
import { resolveInkColor } from '../../engine/palette'
import type { CapturedStroke, DrawingData, Theme } from '../../engine/types'
import { GrainFilter } from '../primitives/GrainFilter'
import { InkDrawing, type InkDrawingHandle } from '../primitives/InkDrawing'
import { cn } from '../styles/cn'
import { strokeGroupStyle } from '../styles/strokeStyle'
import type { LiveStroke } from './hooks/useStrokeCapture'

type CanvasProps = {
	svgRef: RefObject<SVGSVGElement | null>
	strokes: CapturedStroke[]
	live: LiveStroke | null
	viewBox: string
	theme: Theme
	replayActive: boolean
	previewDrawing: DrawingData | null
	replayRef: RefObject<InkDrawingHandle | null>
	onPointerDown: PointerEventHandler<SVGSVGElement>
	onPointerMove: PointerEventHandler<SVGSVGElement>
	onPointerUp: PointerEventHandler<SVGSVGElement>
	onPointerCancel: PointerEventHandler<SVGSVGElement>
	onReplayTime: (timeMs: number) => void
	onReplayEnd: () => void
}

export function Canvas({
	svgRef,
	strokes,
	live,
	viewBox,
	theme,
	replayActive,
	previewDrawing,
	replayRef,
	onPointerDown,
	onPointerMove,
	onPointerUp,
	onPointerCancel,
	onReplayTime,
	onReplayEnd,
}: CanvasProps) {
	const grainId = useId().replace(/[^a-zA-Z0-9_-]/g, '') + '-grain'
	const hasGrain =
		strokes.some((stroke) => getInk(stroke.ink).grain) || (live ? getInk(live.ink).grain : false)

	return (
		<>
			<svg
				ref={svgRef}
				viewBox={viewBox}
				preserveAspectRatio="xMidYMid meet"
				className={cn(
					'absolute inset-0 z-10 h-full w-full touch-none select-none',
					replayActive ? 'pointer-events-auto opacity-0' : 'opacity-100',
				)}
				role="img"
				aria-label="Drawing canvas. Draw a signature, underline or doodle with a mouse, finger or stylus. Paste an image to trace over it."
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={onPointerUp}
				onPointerCancel={onPointerCancel}
				onLostPointerCapture={onPointerCancel}
			>
				{hasGrain ? (
					<defs>
						<GrainFilter id={grainId} />
					</defs>
				) : null}
				{strokes.map((stroke) => (
					<g key={stroke.id} style={strokeGroupStyle(stroke.ink, grainId)}>
						<path d={stroke.outline} fill={resolveInkColor(stroke.color, theme)} />
					</g>
				))}
				{live ? (
					<g style={strokeGroupStyle(live.ink, grainId)}>
						<path d={live.outline} fill={live.color} />
					</g>
				) : null}
			</svg>

			{previewDrawing ? (
				<div
					className={cn(
						'pointer-events-none absolute inset-0 z-10',
						replayActive ? 'opacity-100' : 'opacity-0',
					)}
				>
					<InkDrawing
						ref={replayRef}
						drawing={previewDrawing}
						mode="ink"
						autoplay={false}
						ariaLabel={replayActive ? 'Recorded motion replay' : undefined}
						onTime={onReplayTime}
						onEnd={onReplayEnd}
					/>
				</div>
			) : null}
		</>
	)
}
