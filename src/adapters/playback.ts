import type { CapturedStroke, DrawingData, InkedSegment } from '../engine/types'

export interface PlaybackHandle {
	play: (from?: number) => void
	pause: () => void
	seek: (timeMs: number) => void
	replay: () => void
	getTime: () => number
}

export interface PlaybackController extends PlaybackHandle {
	mount: (root: SVGSVGElement, drawing: DrawingData, autoplay: boolean) => void
	updateCallbacks: (callbacks: { onTime?: (timeMs: number) => void; onEnd?: () => void }) => void
	destroy: () => void
}

function dashKeyframes(progress: number[]): Keyframe[] {
	const last = Math.max(1, progress.length - 1)
	const frames: Keyframe[] = [
		{ strokeDashoffset: '1', opacity: 0, offset: 0 },
		{ strokeDashoffset: '1', opacity: 1, offset: 0.001 },
	]
	for (let i = 1; i < progress.length; i += 1) {
		frames.push({
			strokeDashoffset: String(1 - progress[i]),
			opacity: 1,
			offset: i / last,
		})
	}
	return frames
}

function dotKeyframes(finalOpacity: number): Keyframe[] {
	return [{ opacity: 0 }, { opacity: finalOpacity }]
}

export function segmentsOf(stroke: CapturedStroke): InkedSegment[] {
	if (stroke.segments.length > 0) return stroke.segments
	return [
		{
			startMs: stroke.startMs,
			durationMs: stroke.durationMs,
			centerline: stroke.centerline,
			outline: stroke.outline,
			progress: stroke.progress,
		},
	]
}

export function createPlaybackController(): PlaybackController {
	let root: SVGSVGElement | null = null
	let animations: Animation[] = []
	let time = 0
	let duration = 0
	let playing = false
	let raf: number | null = null
	let startOrigin = 0
	let onTime: ((timeMs: number) => void) | undefined
	let onEnd: (() => void) | undefined

	const timelineNow = () => {
		const value = document.timeline.currentTime
		return typeof value === 'number' ? value : performance.now()
	}

	const stopMonitor = () => {
		if (raf !== null) {
			cancelAnimationFrame(raf)
			raf = null
		}
	}

	const applyTime = (timeMs: number) => {
		const clamped = Math.max(0, Math.min(duration, timeMs))
		time = clamped
		for (const animation of animations) {
			animation.pause()
			animation.currentTime = clamped
		}
	}

	const monitor = () => {
		if (!playing) return
		const elapsed = Math.max(0, timelineNow() - startOrigin)
		const current = Math.min(duration, elapsed)
		time = current
		onTime?.(current)
		if (current >= duration) {
			playing = false
			raf = null
			for (const animation of animations) {
				animation.pause()
				animation.currentTime = duration
			}
			onTime?.(duration)
			onEnd?.()
			return
		}
		raf = requestAnimationFrame(monitor)
	}

	const pause = () => {
		if (playing) {
			const elapsed = Math.max(0, timelineNow() - startOrigin)
			time = Math.min(duration, elapsed)
			playing = false
		}
		stopMonitor()
		for (const animation of animations) {
			animation.pause()
			animation.currentTime = time
		}
	}

	const play = (from?: number) => {
		if (duration <= 0 || animations.length === 0) return
		let startAt = from ?? time
		if (!Number.isFinite(startAt) || startAt >= duration) startAt = 0
		startAt = Math.max(0, startAt)

		// Every animation shares one Web Animations timeline origin, so the browser
		// advances all masks on its own clock instead of a per-frame script clock.
		playing = false
		stopMonitor()
		for (const animation of animations) {
			animation.pause()
			animation.currentTime = startAt
		}
		const origin = timelineNow() - startAt
		for (const animation of animations) {
			animation.play()
			animation.startTime = origin
		}
		startOrigin = origin
		time = startAt
		playing = true
		onTime?.(startAt)
		raf = requestAnimationFrame(monitor)
	}

	const seek = (timeMs: number) => {
		const clamped = Math.max(0, Math.min(duration, timeMs))
		time = clamped
		if (playing) {
			const origin = timelineNow() - clamped
			startOrigin = origin
			for (const animation of animations) {
				animation.currentTime = clamped
				animation.startTime = origin
			}
			stopMonitor()
			raf = requestAnimationFrame(monitor)
		} else {
			for (const animation of animations) {
				animation.pause()
				animation.currentTime = clamped
			}
		}
		onTime?.(clamped)
	}

	const replay = () => {
		play(0)
	}

	const cancelAnimations = () => {
		for (const animation of animations) animation.cancel()
		animations = []
	}

	const mount = (nextRoot: SVGSVGElement, drawing: DrawingData, autoplay: boolean) => {
		pause()
		cancelAnimations()
		root = nextRoot
		duration = drawing.durationMs
		time = 0

		const elements = Array.from(root.querySelectorAll<SVGElement>('[data-anim]'))
		const created: Animation[] = []
		for (const element of elements) {
			const index = Number(element.dataset.anim)
			const kind = element.dataset.animKind
			const stroke = drawing.strokes[index]
			if (!stroke) continue
			let frames: Keyframe[]
			let segmentDuration = stroke.durationMs
			let delay = stroke.startMs
			if (kind === 'dot') {
				frames = dotKeyframes(1)
				segmentDuration = Math.min(stroke.durationMs, 120)
			} else if (kind === 'ink' && element.dataset.segment !== undefined) {
				const segments = segmentsOf(stroke)
				const segment = segments[Number(element.dataset.segment)] ?? segments[0]
				frames = dashKeyframes(segment.progress)
				segmentDuration = segment.durationMs
				delay = segment.startMs
			} else {
				frames = dashKeyframes(stroke.progress)
			}
			const animation = element.animate(frames, {
				duration: Math.max(0.5, segmentDuration),
				delay,
				fill: 'both',
				easing: 'linear',
			})
			animation.pause()
			animation.currentTime = 0
			created.push(animation)
		}
		animations = created

		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		if (autoplay) {
			if (reduce) {
				applyTime(drawing.durationMs)
				onTime?.(drawing.durationMs)
				onEnd?.()
			} else {
				play(0)
			}
		} else {
			applyTime(0)
		}
	}

	const updateCallbacks = (callbacks: {
		onTime?: (timeMs: number) => void
		onEnd?: () => void
	}) => {
		onTime = callbacks.onTime
		onEnd = callbacks.onEnd
	}

	const destroy = () => {
		pause()
		stopMonitor()
		cancelAnimations()
		root = null
		duration = 0
		time = 0
		playing = false
	}

	return {
		play,
		pause,
		seek,
		replay,
		getTime: () => time,
		mount,
		updateCallbacks,
		destroy,
	}
}
