import {
	useEffect,
	useId,
	useImperativeHandle,
	useRef,
	useState,
	type CSSProperties,
	type Ref,
} from 'react'
import {
	createPlaybackController,
	segmentsOf,
	type PlaybackHandle,
} from '../../adapters/playback'
import { getInk } from '../../engine/inks'
import type { DrawingData, RenderMode } from '../../engine/types'
import { cn } from '../styles/cn'
import { strokeGroupStyle } from '../styles/strokeStyle'
import { GrainFilter } from './GrainFilter'

export type InkDrawingHandle = PlaybackHandle

interface InkDrawingProps {
	drawing: DrawingData
	mode?: RenderMode
	autoplay?: boolean
	/** Render the finished frame with no animations. */
	staticRender?: boolean
	ariaLabel?: string
	className?: string
	onTime?: (timeMs: number) => void
	onEnd?: () => void
	ref?: Ref<InkDrawingHandle>
}

export function InkDrawing({
	drawing,
	mode = 'ink',
	autoplay = false,
	staticRender = false,
	ariaLabel,
	className,
	onTime,
	onEnd,
	ref,
}: InkDrawingProps) {
	const rootRef = useRef<SVGSVGElement>(null)
	const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
	const prefix = `ink${uid}`
	const grainId = `${prefix}-grain`

	const [controller] = useState(createPlaybackController)

	useEffect(() => {
		if (staticRender) return
		controller.updateCallbacks({ onTime, onEnd })
	}, [controller, onTime, onEnd, staticRender])

	useImperativeHandle(
		ref,
		() => ({
			play: (from?: number) => controller.play(from),
			pause: () => controller.pause(),
			seek: (timeMs: number) => controller.seek(timeMs),
			replay: () => controller.replay(),
			getTime: () => controller.getTime(),
		}),
		[controller],
	)

	useEffect(() => {
		if (staticRender) {
			controller.destroy()
			return
		}
		const root = rootRef.current
		if (!root) return
		controller.mount(root, drawing, autoplay)
		return () => controller.destroy()
	}, [controller, drawing, mode, autoplay, staticRender])

	const box = drawing.box
	const hasGrain = mode === 'ink' && drawing.strokes.some((stroke) => getInk(stroke.ink).grain)
	const hiddenDashStyle = (): CSSProperties =>
		staticRender ? {} : { strokeDashoffset: 1, opacity: 0 }

	return (
		<svg
			ref={rootRef}
			viewBox={drawing.viewBox}
			preserveAspectRatio="xMidYMid meet"
			className={cn('block h-full w-full overflow-visible select-none', className)}
			role={ariaLabel ? 'img' : undefined}
			aria-label={ariaLabel}
			aria-hidden={ariaLabel ? undefined : true}
			data-ink-drawing={mode}
		>
			<defs>
				{hasGrain ? <GrainFilter id={grainId} /> : null}
				{!staticRender && mode === 'ink'
					? drawing.strokes.map((stroke, strokeIndex) => {
							if (stroke.dot) return null
							return segmentsOf(stroke).map((segment, segmentIndex) => {
								const maskId = `${prefix}-mask-${strokeIndex}-${segmentIndex}`
								return (
									<mask
										key={maskId}
										id={maskId}
										maskUnits="userSpaceOnUse"
										x={box.x}
										y={box.y}
										width={box.width}
										height={box.height}
									>
										<path
											d={segment.centerline}
											fill="none"
											stroke="#ffffff"
											strokeWidth={stroke.revealWidth}
											strokeLinecap="round"
											strokeLinejoin="round"
											pathLength={1}
											strokeDasharray="1 1"
											strokeDashoffset={1}
											data-anim={strokeIndex}
											data-segment={segmentIndex}
											data-anim-kind="ink"
											style={hiddenDashStyle()}
										/>
									</mask>
								)
							})
						})
					: null}
			</defs>

			{drawing.strokes.map((stroke, index) => {
				if (mode === 'ink') {
					if (stroke.dot) {
						return (
							<g key={stroke.id} style={strokeGroupStyle(stroke.ink, grainId)}>
								<path
									d={stroke.outline}
									fill={stroke.color}
									{...(!staticRender ? { 'data-anim': index, 'data-anim-kind': 'dot' } : {})}
									style={staticRender ? undefined : { opacity: 0 }}
								/>
							</g>
						)
					}

					if (staticRender) {
						return (
							<g key={stroke.id} style={strokeGroupStyle(stroke.ink, grainId)}>
								<path d={stroke.outline} fill={stroke.color} />
							</g>
						)
					}

					return (
						<g key={stroke.id} style={strokeGroupStyle(stroke.ink, grainId)}>
							{segmentsOf(stroke).map((segment, segmentIndex) => (
								<path
									key={segmentIndex}
									d={segment.outline}
									fill={stroke.color}
									mask={`url(#${prefix}-mask-${index}-${segmentIndex})`}
								/>
							))}
						</g>
					)
				}

				if (stroke.dot) {
					const center = stroke.center ?? [box.x + box.width / 2, box.y + box.height / 2]
					return (
						<circle
							key={stroke.id}
							cx={center[0]}
							cy={center[1]}
							r={stroke.lineWidth / 2}
							fill={stroke.color}
							{...(!staticRender ? { 'data-anim': index, 'data-anim-kind': 'dot' } : {})}
							style={staticRender ? undefined : { opacity: 0 }}
						/>
					)
				}
				return (
					<path
						key={stroke.id}
						d={stroke.centerline}
						fill="none"
						stroke={stroke.color}
						strokeWidth={stroke.lineWidth}
						strokeLinecap="round"
						strokeLinejoin="round"
						pathLength={staticRender ? undefined : 1}
						strokeDasharray={staticRender ? undefined : '1 1'}
						strokeDashoffset={staticRender ? undefined : 1}
						{...(!staticRender ? { 'data-anim': index, 'data-anim-kind': 'line' } : {})}
						style={hiddenDashStyle()}
					/>
				)
			})}
		</svg>
	)
}
