import {
	getStrokeOutlinePoints,
	getStrokePoints,
	type StrokeOptions,
	type StrokePoint,
} from 'perfect-freehand'
import { union } from 'polyclip-ts'
import { getInk } from './inks'
import type {
	CapturedStroke,
	DrawingData,
	InkId,
	InkedSegment,
	PressurePoint,
	ViewBox,
} from './types'

export function roundTo(value: number, digits = 1): number {
	const factor = 10 ** digits
	const result = Math.round(value * factor) / factor
	return Object.is(result, -0) ? 0 : result
}

function fmt(value: number, digits = 1): string {
	return String(roundTo(value, digits))
}

function strokeOptions(ink: InkId, size: number, simulatePressure: boolean): StrokeOptions {
	const def = getInk(ink)
	return {
		size,
		thinning: def.thinning,
		smoothing: def.smoothing,
		streamline: def.streamline,
		simulatePressure,
		start: {
			taper: def.startTaper * size,
			cap: def.cap,
		},
		end: {
			taper: def.endTaper * size,
			cap: def.cap,
		},
	}
}

type Tuple = [number, number, number]

function toTuple(point: PressurePoint): Tuple {
	return [point.x, point.y, Math.min(1, Math.max(0.02, point.pressure))]
}

function rawLength(samples: PressurePoint[]): number {
	let total = 0
	for (let i = 1; i < samples.length; i += 1) {
		total += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y)
	}
	return total
}

// Smooth cubic path through the adjusted centerline points (Catmull-Rom to Bezier).
function centerlinePath(points: number[][]): string {
	if (points.length === 0) return ''
	if (points.length === 1) {
		return `M${fmt(points[0][0])} ${fmt(points[0][1])}`
	}
	let d = `M${fmt(points[0][0])} ${fmt(points[0][1])}`
	for (let i = 0; i < points.length - 1; i += 1) {
		const p0 = points[i - 1] ?? points[i]
		const p1 = points[i]
		const p2 = points[i + 1]
		const p3 = points[i + 2] ?? p2
		const c1x = p1[0] + (p2[0] - p0[0]) / 6
		const c1y = p1[1] + (p2[1] - p0[1]) / 6
		const c2x = p2[0] - (p3[0] - p1[0]) / 6
		const c2y = p2[1] - (p3[1] - p1[1]) / 6
		d += `C${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(p2[0])} ${fmt(p2[1])}`
	}
	return d
}

function simplifyRdp(points: number[][], tolerance: number): number[][] {
	if (points.length <= 2) return points
	const keep = new Uint8Array(points.length)
	keep[0] = 1
	keep[points.length - 1] = 1
	const visit = (start: number, end: number) => {
		const ax = points[start][0]
		const ay = points[start][1]
		const dx = points[end][0] - ax
		const dy = points[end][1] - ay
		const lengthSq = dx * dx + dy * dy
		let farthest = 0
		let index = -1
		for (let i = start + 1; i < end; i += 1) {
			const px = points[i][0] - ax
			const py = points[i][1] - ay
			let distanceSq: number
			if (lengthSq === 0) {
				distanceSq = px * px + py * py
			} else {
				const t = Math.min(1, Math.max(0, (px * dx + py * dy) / lengthSq))
				const qx = px - dx * t
				const qy = py - dy * t
				distanceSq = qx * qx + qy * qy
			}
			if (distanceSq > farthest) {
				farthest = distanceSq
				index = i
			}
		}
		if (index !== -1 && farthest > tolerance * tolerance) {
			keep[index] = 1
			visit(start, index)
			visit(index, end)
		}
	}
	visit(0, points.length - 1)
	return points.filter((_, index) => keep[index] === 1)
}

export function dedupePoints(points: number[][], minDist = 0.15): number[][] {
	if (points.length <= 1) return points.slice()
	const minSq = minDist * minDist
	const kept: number[][] = [points[0]]
	for (let i = 1; i < points.length; i += 1) {
		const point = points[i]
		const last = kept[kept.length - 1]
		const dx = point[0] - last[0]
		const dy = point[1] - last[1]
		if (dx * dx + dy * dy >= minSq) kept.push(point)
	}
	const final = points[points.length - 1]
	const lastKept = kept[kept.length - 1]
	if (lastKept !== final && (final[0] !== lastKept[0] || final[1] !== lastKept[1])) {
		kept.push(final)
	}
	return kept
}

export function simplifyCenterline(points: number[][]): number[][] {
	return simplifyRdp(dedupePoints(points, 0.15), 0.7)
}

// Quadratics through the midpoints of an outline polygon, from perfect-freehand's README.
// Kept for live drawing and as a fallback when flattening fails.
function smoothOutlinePath(rawPoints: number[][], tolerance = 0.35): string {
	const points = simplifyRdp(rawPoints, tolerance)
	const len = points.length
	if (len < 4) return ''
	const avg = (a: number, b: number) => (a + b) / 2
	const a = points[0]
	const b = points[1]
	const c = points[2]
	const pairs: string[] = []
	for (let i = 2; i < len - 1; i += 1) {
		const p = points[i]
		const q = points[i + 1]
		pairs.push(`${fmt(avg(p[0], q[0]))} ${fmt(avg(p[1], q[1]))}`)
	}
	return `M${fmt(a[0])} ${fmt(a[1])}Q${fmt(b[0])} ${fmt(b[1])} ${fmt(avg(b[0], c[0]))} ${fmt(avg(b[1], c[1]))}T${pairs.join(' ')}Z`
}

function ringPath(ring: [number, number][]): string {
	if (ring.length < 4) return ''
	const first = ring[0]
	const last = ring[ring.length - 1]
	const open = first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : ring
	return smoothOutlinePath(open, 0.3)
}

// perfect-freehand returns a self-intersecting ribbon polygon. Flatten it with
// polygon clipping (the library's own recommendation) so folds and crossings
// render as one clean outline instead of notches, spikes or winding holes.
function outlinePath(rawPoints: number[][]): string {
	const points = simplifyRdp(rawPoints, 0.2)
	if (points.length < 4) return ''
	try {
		const ring: [number, number][] = points.map(([x, y]) => [x, y])
		const [first] = ring
		const [last] = ring.slice(-1)
		if (first[0] !== last[0] || first[1] !== last[1]) ring.push([first[0], first[1]])
		const flattened = union([ring])
		if (flattened.length > 0) {
			const d = flattened
				.flatMap((polygon) => polygon.map((face) => ringPath(face)))
				.filter(Boolean)
				.join('')
			if (d) return d
		}
	} catch {
		/* fall back to the unflattened outline */
	}
	return smoothOutlinePath(rawPoints)
}

function outlineBounds(points: number[][]): [number, number, number, number] {
	let minX = Infinity
	let minY = Infinity
	let maxX = -Infinity
	let maxY = -Infinity
	for (const point of points) {
		minX = Math.min(minX, point[0])
		minY = Math.min(minY, point[1])
		maxX = Math.max(maxX, point[0])
		maxY = Math.max(maxY, point[1])
	}
	return [minX, minY, maxX, maxY]
}

type Polyline = { points: number[][]; cumulative: number[]; total: number }

function makePolyline(points: number[][]): Polyline {
	const cumulative = [0]
	for (let i = 1; i < points.length; i += 1) {
		cumulative.push(
			cumulative[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
		)
	}
	return { points, cumulative, total: cumulative[cumulative.length - 1] || 0 }
}

function projectFraction(x: number, y: number, line: Polyline): number {
	if (line.points.length < 2 || line.total === 0) return 0
	let best = Infinity
	let bestLength = 0
	for (let i = 1; i < line.points.length; i += 1) {
		const ax = line.points[i - 1][0]
		const ay = line.points[i - 1][1]
		const bx = line.points[i][0]
		const by = line.points[i][1]
		const dx = bx - ax
		const dy = by - ay
		const lengthSq = dx * dx + dy * dy
		const t = lengthSq === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / lengthSq))
		const qx = ax + dx * t
		const qy = ay + dy * t
		const distanceSq = (x - qx) ** 2 + (y - qy) ** 2
		if (distanceSq < best) {
			best = distanceSq
			const segment = Math.hypot(dx, dy)
			bestLength = line.cumulative[i - 1] + segment * t
		}
	}
	return bestLength / line.total
}

// Evenly spaced reveal samples (0 to 1 across time), mapped onto the centerline's arc length.
function computeProgress(samples: PressurePoint[], line: Polyline, dot: boolean): number[] {
	if (dot || samples.length < 2 || line.points.length < 2 || line.total === 0) return [0, 1]
	const start = samples[0].t
	const end = samples[samples.length - 1].t
	const span = end - start
	if (span <= 0) return [0, 1]

	const projected = samples.map((sample) => projectFraction(sample.x, sample.y, line))
	const times: number[] = []
	let previous = 0
	for (const sample of samples) {
		const t = Math.min(1, Math.max(previous, (sample.t - start) / span))
		times.push(t)
		previous = t
	}

	const count = Math.min(12, Math.max(4, Math.round(samples.length / 2)))
	const values: number[] = []
	for (let j = 0; j < count; j += 1) {
		const q = j / (count - 1)
		if (q <= times[0]) {
			values.push(j === 0 ? 0 : projected[0])
			continue
		}
		if (q >= times[times.length - 1]) {
			values.push(j === count - 1 ? 1 : projected[projected.length - 1])
			continue
		}
		let k = 1
		while (k < times.length - 1 && times[k] < q) k += 1
		const t0 = times[k - 1]
		const t1 = times[k]
		const mix = t1 === t0 ? 1 : (q - t0) / (t1 - t0)
		values.push(projected[k - 1] + (projected[k] - projected[k - 1]) * mix)
	}

	const monotonic: number[] = []
	for (let i = 0; i < values.length; i += 1) {
		const clamped = Math.min(1, Math.max(i === 0 ? 0 : monotonic[i - 1], values[i]))
		monotonic.push(clamped)
	}
	monotonic[0] = 0
	monotonic[monotonic.length - 1] = 1
	return monotonic.map((value) => roundTo(value, 3))
}

export type StrokeGeometry = {
	centerline: string
	outline: string
	progress: number[]
	bounds: [number, number, number, number]
	dot: boolean
	center?: [number, number]
}

function buildStrokeGeometry(
	samples: PressurePoint[],
	size: number,
	options: StrokeOptions,
	adjusted: StrokePoint[],
): StrokeGeometry {
	const outlinePoints = getStrokeOutlinePoints(adjusted, options)
	const centerPoints = adjusted.map((point) => point.point)
	const length = rawLength(samples)
	const dot = samples.length < 2 || length < Math.max(2.2, size * 0.28)
	const bounds = outlinePoints.length
		? outlineBounds(outlinePoints)
		: ([
				samples[0].x - size / 2,
				samples[0].y - size / 2,
				samples[0].x + size / 2,
				samples[0].y + size / 2,
			] as [number, number, number, number])

	if (dot) {
		const cx = samples[0].x
		const cy = samples[0].y
		const radius = size / 2
		const r = fmt(radius)
		const d = fmt(radius * 2)
		return {
			centerline: `M${fmt(cx)} ${fmt(cy)}L${fmt(cx)} ${fmt(cy)}`,
			outline: `M${fmt(cx - radius)} ${fmt(cy)}a${r} ${r} 0 1 0 ${d} 0a${r} ${r} 0 1 0 -${d} 0Z`,
			progress: [0, 1],
			bounds: [cx - radius, cy - radius, cx + radius, cy + radius],
			dot: true,
			center: [roundTo(cx), roundTo(cy)],
		}
	}

	const simplifiedCenter = simplifyCenterline(centerPoints)
	const line = makePolyline(simplifiedCenter)
	const ramp = computeProgress(samples, line, false)
	return {
		centerline: centerlinePath(simplifiedCenter),
		outline: outlinePath(outlinePoints),
		progress: ramp,
		bounds,
		dot: false,
	}
}

export function liveOutlinePath(
	samples: PressurePoint[],
	ink: InkId,
	size: number,
	simulatePressure: boolean,
): string {
	if (samples.length === 0) return ''
	const options = strokeOptions(ink, size, simulatePressure)
	const adjusted = getStrokePoints(samples.map(toTuple), options)
	return smoothOutlinePath(getStrokeOutlinePoints(adjusted, options))
}

const SEGMENT_PAD_POINTS = 8
const SEGMENT_TARGET_LENGTH = 140
const SEGMENT_MAX = 12

function pointSegmentDistanceSq(
	px: number,
	py: number,
	ax: number,
	ay: number,
	bx: number,
	by: number,
): number {
	const dx = bx - ax
	const dy = by - ay
	const lengthSq = dx * dx + dy * dy
	const t =
		lengthSq === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / lengthSq))
	const qx = ax + dx * t
	const qy = ay + dy * t
	return (px - qx) ** 2 + (py - qy) ** 2
}

function segmentsWithin(
	ax: number,
	ay: number,
	bx: number,
	by: number,
	cx: number,
	cy: number,
	dx: number,
	dy: number,
	reach: number,
	limitSq: number,
): boolean {
	if (
		Math.max(ax, bx) + reach < Math.min(cx, dx) ||
		Math.max(cx, dx) + reach < Math.min(ax, bx) ||
		Math.max(ay, by) + reach < Math.min(cy, dy) ||
		Math.max(cy, dy) + reach < Math.min(ay, by)
	) {
		return false
	}
	const orient = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) =>
		(qx - px) * (ry - py) - (qy - py) * (rx - px)
	const o1 = orient(ax, ay, bx, by, cx, cy)
	const o2 = orient(ax, ay, bx, by, dx, dy)
	const o3 = orient(cx, cy, dx, dy, ax, ay)
	const o4 = orient(cx, cy, dx, dy, bx, by)
	const crosses =
		((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) &&
		((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))
	if (crosses) return true
	return (
		pointSegmentDistanceSq(ax, ay, cx, cy, dx, dy) <= limitSq ||
		pointSegmentDistanceSq(bx, by, cx, cy, dx, dy) <= limitSq ||
		pointSegmentDistanceSq(cx, cy, ax, ay, bx, by) <= limitSq ||
		pointSegmentDistanceSq(dx, dy, ax, ay, bx, by) <= limitSq
	)
}

// A mask follows the centerline spatially. If one segment comes back near an
// earlier part of itself, the mask reveals that future branch too early. Cut
// the range between the two close passes and recurse until each piece is clear.
function splitRangesAtSelfApproach(
	samples: PressurePoint[],
	ranges: Array<[number, number]>,
	spread: number,
	minArc: number,
): Array<[number, number]> {
	const reach = spread
	const limitSq = spread * spread
	const result: Array<[number, number]> = []
	const visit = (a: number, b: number) => {
		if (b - a < 3) {
			result.push([a, b])
			return
		}
		const arc = [0]
		for (let i = a + 1; i <= b; i += 1) {
			arc.push(
				arc[arc.length - 1] +
					Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y),
			)
		}
		let split = -1
		outer: for (let i = a; i < b - 1; i += 1) {
			for (let j = i + 2; j < b; j += 1) {
				if (arc[j - a] - arc[i + 1 - a] < minArc) continue
				if (
					segmentsWithin(
						samples[i].x,
						samples[i].y,
						samples[i + 1].x,
						samples[i + 1].y,
						samples[j].x,
						samples[j].y,
						samples[j + 1].x,
						samples[j + 1].y,
						reach,
						limitSq,
					)
				) {
					split = Math.max(i + 2, Math.min(j, Math.floor((i + 2 + j) / 2)))
					break outer
				}
			}
		}
		if (split <= a || split >= b) {
			result.push([a, b])
			return
		}
		visit(a, split)
		visit(split, b)
	}
	for (const [a, b] of ranges) visit(a, b)
	return result
}

// Inked reveal splits into short ribbon pieces, each with its own filled
// outline and local mask. Pieces are cut from the same adjusted centerline
// and smoothed context as the full stroke, so their joins share geometry.
// A single mask over the whole stroke leaks across earlier self-crossings,
// because mask painting is spatial while drawing is sequential.
function buildSegments(
	samples: PressurePoint[],
	ink: InkId,
	size: number,
	simulatePressure: boolean,
	adjusted: StrokePoint[],
	startMs: number,
	durationMs: number,
): InkedSegment[] {
	const count = samples.length
	if (count < 2) return []
	const total = rawLength(samples)
	if (total < Math.max(2.2, size * 0.28)) return []
	const def = getInk(ink)

	if (adjusted.length < 2) return []
	const adjustedTotal = Math.max(0.001, adjusted[adjusted.length - 1].runningLength)

	const rawCumulative = [0]
	for (let i = 1; i < count; i += 1) {
		rawCumulative.push(
			rawCumulative[i - 1] + Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y),
		)
	}
	const fractionCache = new Map<number, number>()
	const adjustedIndexAt = (rawIndex: number): number => {
		const cached = fractionCache.get(rawIndex)
		if (cached !== undefined) return cached
		const target = rawCumulative[rawIndex] / Math.max(0.001, rawCumulative[count - 1])
		let best = 0
		let bestDelta = Infinity
		for (let j = 0; j < adjusted.length; j += 1) {
			const delta = Math.abs(adjusted[j].runningLength / adjustedTotal - target)
			if (delta < bestDelta) {
				bestDelta = delta
				best = j
			}
		}
		fractionCache.set(rawIndex, best)
		return best
	}

	const target = Math.max(SEGMENT_TARGET_LENGTH, total / SEGMENT_MAX)
	const ranges: Array<[number, number]> = []
	let start = 0
	while (start < count - 1) {
		let end = start
		let acc = 0
		while (end < count - 1 && (acc < target || end - start < 3)) {
			acc += Math.hypot(samples[end + 1].x - samples[end].x, samples[end + 1].y - samples[end].y)
			end += 1
		}
		ranges.push([start, end])
		start = end
	}

	if (ranges.length > 1) {
		const last = ranges[ranges.length - 1]
		let lastLength = 0
		for (let i = last[0] + 1; i <= last[1]; i += 1) {
			lastLength += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y)
		}
		if (lastLength < target * 0.35) {
			ranges[ranges.length - 2][1] = last[1]
			ranges.pop()
		}
	}

	const maskHalf = (size * (1 + Math.max(0, def.thinning)) + 8) / 2
	const spread = maskHalf + size / 2 + 2
	const refinedRanges = splitRangesAtSelfApproach(
		samples,
		ranges,
		spread,
		Math.max(spread, 24),
	)
	if (refinedRanges.length <= 1) return []

	const segments: InkedSegment[] = []
	const firstT = samples[0].t
	const lastT = samples[count - 1].t
	const rawSpan = Math.max(0.001, lastT - firstT)
	const timeScale = durationMs / rawSpan

	for (const [a, b] of refinedRanges) {
		const ia = adjustedIndexAt(a)
		const ib = Math.max(ia, adjustedIndexAt(b))
		const sliceStart = Math.max(0, ia - SEGMENT_PAD_POINTS)
		// No forward padding: future ribbon must not exist in this piece's path.
		const sliceEnd = ib
		const options: StrokeOptions = {
			size,
			thinning: def.thinning,
			smoothing: def.smoothing,
			simulatePressure,
			start: { taper: a === 0 ? def.startTaper * size : 0, cap: def.cap },
			end: { taper: b === count - 1 ? def.endTaper * size : 0, cap: def.cap },
		}
		const outline = outlinePath(getStrokeOutlinePoints(adjusted.slice(sliceStart, sliceEnd + 1), options))

		const visibleAdjusted = adjusted.slice(ia, Math.max(ib, ia + 1) + 1)
		const centerPoints = visibleAdjusted.map((point) => point.point)
		const simplifiedCenter = simplifyCenterline(centerPoints)
		const progress = computeProgress(
			samples.slice(a, b + 1),
			makePolyline(simplifiedCenter),
			false,
		)
		const tA = samples[a].t
		const tB = samples[b].t
		const rawStart = a === 0 ? startMs : roundTo(startMs + (tA - firstT) * timeScale, 2)
		const rawEnd = b === count - 1 ? startMs + durationMs : roundTo(startMs + (tB - firstT) * timeScale, 2)
		const segmentStart = roundTo(Math.min(startMs + durationMs, rawStart), 2)
		const segmentEnd = roundTo(
			Math.max(segmentStart + 0.5, Math.min(startMs + durationMs, rawEnd)),
			2,
		)
		segments.push({
			startMs: segmentStart,
			durationMs: roundTo(Math.max(0.5, segmentEnd - segmentStart), 2),
			centerline: centerlinePath(simplifiedCenter),
			outline,
			progress,
		})
	}
	return segments
}

let strokeSequence = 0

export type CapturedStrokeInput = {
	samples: PressurePoint[]
	ink: InkId
	color: string
	size: number
	simulatePressure: boolean
	startMs: number
	durationMs: number
	id?: string
}

export function createCapturedStroke(input: CapturedStrokeInput): CapturedStroke {
	const def = getInk(input.ink)
	const options = strokeOptions(input.ink, input.size, input.simulatePressure)
	const adjusted = getStrokePoints(input.samples.map(toTuple), options)
	const geometry = buildStrokeGeometry(input.samples, input.size, options, adjusted)
	const startMs = roundTo(input.startMs, 2)
	const durationMs = roundTo(Math.max(16, input.durationMs), 2)
	const segments = geometry.dot
		? []
		: buildSegments(
				input.samples,
				input.ink,
				input.size,
				input.simulatePressure,
				adjusted,
				startMs,
				durationMs,
			)
	strokeSequence += 1
	return {
		id: input.id ?? `stroke-${strokeSequence.toString(36)}`,
		ink: input.ink,
		color: input.color,
		size: roundTo(input.size),
		lineWidth: roundTo(Math.max(1.2, input.size * def.lineScale)),
		revealWidth: roundTo(input.size * (1 + Math.max(0, def.thinning)) + 8),
		startMs,
		durationMs,
		centerline: geometry.centerline,
		outline: geometry.outline,
		progress: geometry.progress,
		segments,
		bounds: geometry.bounds,
		dot: geometry.dot,
		...(geometry.center ? { center: geometry.center } : {}),
	}
}

export function strokeEndMs(stroke: CapturedStroke): number {
	return stroke.startMs + stroke.durationMs
}

export function normalizeDrawing(strokes: CapturedStroke[]): DrawingData | null {
	if (strokes.length === 0) return null
	let minX = Infinity
	let minY = Infinity
	let maxX = -Infinity
	let maxY = -Infinity
	let durationMs = 0
	for (const stroke of strokes) {
		minX = Math.min(minX, stroke.bounds[0])
		minY = Math.min(minY, stroke.bounds[1])
		maxX = Math.max(maxX, stroke.bounds[2])
		maxY = Math.max(maxY, stroke.bounds[3])
		durationMs = Math.max(durationMs, strokeEndMs(stroke))
	}
	const pad = 10
	const x = roundTo(minX - pad, 2)
	const y = roundTo(minY - pad, 2)
	const width = roundTo(maxX + pad - x, 2)
	const height = roundTo(maxY + pad - y, 2)
	const box: ViewBox = { x, y, width, height }
	return {
		viewBox: `${x} ${y} ${width} ${height}`,
		box,
		durationMs,
		strokes,
	}
}

export function nibSizeForWidth(ink: InkId, canvasWidth: number, strokeScale: number): number {
	return (
		getInk(ink).sizeRatio *
		Math.min(540, Math.max(260, canvasWidth * 0.6)) *
		strokeScale
	)
}
