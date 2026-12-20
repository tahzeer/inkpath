import type { CaptureSize } from '../engine/types'

function roundTo(value: number, digits = 2): number {
	const factor = 10 ** digits
	const result = Math.round(value * factor) / factor
	return Object.is(result, -0) ? 0 : result
}

export function captureSizeForRect(rect: { width: number; height: number }): CaptureSize {
	return {
		width: roundTo(Math.max(1, rect.width)),
		height: roundTo(Math.max(1, rect.height)),
	}
}

export function timestampOf(event: Event): number {
	const stamp = event.timeStamp
	if (!Number.isFinite(stamp) || stamp <= 0) return performance.now()
	// Some older engines report epoch milliseconds; normalize to the performance clock.
	return stamp > 1e12 ? stamp - performance.timeOrigin : stamp
}

export function eventPressure(pointerType: string, pressure: number): number {
	if (pointerType === 'pen') return Math.min(1, Math.max(0.02, pressure || 0.5))
	return 0.5
}

export function toCanvasPoint(
	svg: SVGSVGElement,
	ctm: DOMMatrix,
	clientX: number,
	clientY: number,
): { x: number; y: number } | null {
	const point = svg.createSVGPoint()
	point.x = clientX
	point.y = clientY
	try {
		const mapped = point.matrixTransform(ctm.inverse())
		return { x: mapped.x, y: mapped.y }
	} catch {
		return null
	}
}

export function extractCoalescedEvents(event: PointerEvent): PointerEvent[] {
	const coalesced =
		typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : []
	return coalesced.length > 0 ? coalesced : [event]
}
