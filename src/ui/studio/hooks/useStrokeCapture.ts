import {
	useEffect,
	useRef,
	useState,
	type PointerEvent as ReactPointerEvent,
	type RefObject,
} from 'react'
import {
	eventPressure,
	extractCoalescedEvents,
	timestampOf,
	toCanvasPoint,
} from '../../../adapters/pointer'
import {
	createCapturedStroke,
	liveOutlinePath,
	nibSizeForWidth,
	strokeEndMs,
} from '../../../engine/geometry'
import type { DrawingSnapshot } from '../../../engine/history'
import type { CapturedStroke, CaptureSize, InkId, PressurePoint } from '../../../engine/types'

export type LiveStroke = {
	ink: InkId
	outline: string
	color: string
}

type ActiveStroke = {
	pointerId: number
	samples: PressurePoint[]
	ink: InkId
	color: string
	simulatePressure: boolean
	size: number
}

type StrokeCaptureOptions = {
	svgRef: RefObject<SVGSVGElement | null>
	captureRef: RefObject<CaptureSize | null>
	presentRef: RefObject<DrawingSnapshot>
	activeInk: InkId
	activeColor: string
	strokeScale: number
	/** True when no unlocked reference image is blocking drawing. */
	referenceLocked: boolean
	onInteractionStart: () => void
	onStrokeComplete: (stroke: CapturedStroke, capture: CaptureSize) => void
}

export function useStrokeCapture({
	svgRef,
	captureRef,
	presentRef,
	activeInk,
	activeColor,
	strokeScale,
	referenceLocked,
	onInteractionStart,
	onStrokeComplete,
}: StrokeCaptureOptions) {
	const [live, setLive] = useState<LiveStroke | null>(null)
	const activeRef = useRef<ActiveStroke | null>(null)
	const liveRafRef = useRef<number | null>(null)

	useEffect(
		() => () => {
			if (liveRafRef.current !== null) cancelAnimationFrame(liveRafRef.current)
		},
		[],
	)

	const scheduleLive = () => {
		if (liveRafRef.current !== null) return
		liveRafRef.current = requestAnimationFrame(() => {
			liveRafRef.current = null
			const active = activeRef.current
			if (!active) return
			setLive({
				ink: active.ink,
				outline: liveOutlinePath(active.samples, active.ink, active.size, active.simulatePressure),
				color: active.color,
			})
		})
	}

	const appendPointerSample = (
		active: ActiveStroke,
		svg: SVGSVGElement,
		ctm: DOMMatrix,
		event: PointerEvent,
	) => {
		const mapped = toCanvasPoint(svg, ctm, event.clientX, event.clientY)
		if (!mapped) return
		const last = active.samples[active.samples.length - 1]
		const stamp = timestampOf(event)
		const t = Math.max(last ? last.t : stamp, stamp)
		active.samples.push({
			x: mapped.x,
			y: mapped.y,
			pressure: eventPressure(event.pointerType, event.pressure),
			t,
		})
	}

	const finishStroke = (pointerId: number) => {
		const active = activeRef.current
		if (!active || active.pointerId !== pointerId) return
		activeRef.current = null
		if (liveRafRef.current !== null) {
			cancelAnimationFrame(liveRafRef.current)
			liveRafRef.current = null
		}
		setLive(null)
		const svg = svgRef.current
		if (svg) {
			try {
				svg.releasePointerCapture(pointerId)
			} catch {
				/* pointer capture already released */
			}
		}
		const samples = active.samples
		const captureNow = captureRef.current
		if (samples.length === 0 || !captureNow) return

		const motionDurationMs = Math.max(0, samples[samples.length - 1].t - samples[0].t)
		const previous = presentRef.current.strokes[presentRef.current.strokes.length - 1]
		const startMs = previous ? strokeEndMs(previous) : 0
		const stroke = createCapturedStroke({
			samples,
			ink: active.ink,
			color: active.color,
			size: active.size,
			simulatePressure: active.simulatePressure,
			startMs,
			durationMs: motionDurationMs,
		})
		onStrokeComplete(stroke, captureNow)
	}

	const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
		if (activeRef.current) return
		if (event.pointerType === 'mouse' && event.button !== 0) return
		const svg = svgRef.current
		const captureNow = captureRef.current
		if (!svg || !captureNow) return
		const ctm = svg.getScreenCTM()
		if (!ctm) return
		event.preventDefault()
		onInteractionStart()
		if (!referenceLocked) return

		try {
			svg.setPointerCapture(event.pointerId)
		} catch {
			/* ignore browsers that refuse capture */
		}

		const now = timestampOf(event.nativeEvent)
		const size = nibSizeForWidth(activeInk, captureNow.width, strokeScale)
		const mapped = toCanvasPoint(svg, ctm, event.clientX, event.clientY)
		if (!mapped) return
		const active: ActiveStroke = {
			pointerId: event.pointerId,
			samples: [
				{
					x: mapped.x,
					y: mapped.y,
					pressure: eventPressure(event.pointerType, event.pressure),
					t: now,
				},
			],
			ink: activeInk,
			color: activeColor,
			simulatePressure: event.pointerType !== 'pen',
			size,
		}
		activeRef.current = active
		scheduleLive()
	}

	const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
		const active = activeRef.current
		if (!active || active.pointerId !== event.pointerId) return
		const svg = svgRef.current
		if (!svg) return
		const ctm = svg.getScreenCTM()
		if (!ctm) return
		const batch = extractCoalescedEvents(event.nativeEvent)
		for (const sample of batch) {
			appendPointerSample(active, svg, ctm, sample)
		}
		scheduleLive()
	}

	const handlePointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
		const active = activeRef.current
		if (!active || active.pointerId !== event.pointerId) return
		const svg = svgRef.current
		const ctm = svg?.getScreenCTM()
		if (svg && ctm) {
			const last = active.samples[active.samples.length - 1]
			const mapped = toCanvasPoint(svg, ctm, event.clientX, event.clientY)
			if (mapped && last) {
				const moved = Math.hypot(mapped.x - last.x, mapped.y - last.y)
				if (moved > 0.2) appendPointerSample(active, svg, ctm, event.nativeEvent)
			}
		}
		finishStroke(event.pointerId)
	}

	const handlePointerCancel = (event: ReactPointerEvent<SVGSVGElement>) => {
		finishStroke(event.pointerId)
	}

	return { live, handlePointerDown, handlePointerMove, handlePointerUp, handlePointerCancel }
}
