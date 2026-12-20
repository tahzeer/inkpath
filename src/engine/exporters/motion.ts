import type {
	CapturedStroke,
	DrawingData,
	MotionPayload,
	MotionStrokePayload,
} from '../types'

function strokePayload(stroke: CapturedStroke): MotionStrokePayload {
	if (stroke.dot) {
		return {
			ink: stroke.ink,
			color: stroke.color,
			startMs: stroke.startMs,
			durationMs: stroke.durationMs,
			lineWidth: stroke.lineWidth,
			dot: true,
			...(stroke.center ? { center: stroke.center } : {}),
			outline: stroke.outline,
		}
	}
	return {
		ink: stroke.ink,
		color: stroke.color,
		startMs: stroke.startMs,
		durationMs: stroke.durationMs,
		lineWidth: stroke.lineWidth,
		revealWidth: stroke.revealWidth,
		centerline: stroke.centerline,
		outline: stroke.outline,
		progress: stroke.progress,
		...(stroke.segments.length > 0
			? {
					segments: stroke.segments.map((segment) => ({
						startMs: segment.startMs,
						durationMs: segment.durationMs,
						centerline: segment.centerline,
						outline: segment.outline,
						progress: segment.progress,
					})),
				}
			: {}),
	}
}

export function buildMotionPayload(drawing: DrawingData): MotionPayload {
	return {
		format: 'inkpath.motion/1',
		viewBox: drawing.viewBox,
		durationMs: drawing.durationMs,
		strokes: drawing.strokes.map(strokePayload),
	}
}

export function stringifyMotion(drawing: DrawingData): string {
	return JSON.stringify(buildMotionPayload(drawing))
}
