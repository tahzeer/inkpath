export type InkId = 'ballpoint' | 'fountain' | 'marker' | 'highlighter' | 'pencil'

export type BlendMode = 'normal' | 'multiply'

export interface InkDef {
	id: InkId
	name: string
	trait: string
	defaultColor: string
	sizeRatio: number
	thinning: number
	smoothing: number
	streamline: number
	startTaper: number
	endTaper: number
	cap: boolean
	lineScale: number
	opacity: number
	blendMode: BlendMode
	grain: boolean
}

export interface InkColor {
	id: string
	name: string
	value: string
}

export type Theme = 'dark' | 'light'

export interface CaptureSize {
	width: number
	height: number
}

export type PressurePoint = {
	x: number
	y: number
	pressure: number
	t: number
}

export interface InkedSegment {
	startMs: number
	durationMs: number
	centerline: string
	outline: string
	progress: number[]
}

export interface CapturedStroke {
	id: string
	ink: InkId
	color: string
	size: number
	lineWidth: number
	revealWidth: number
	startMs: number
	durationMs: number
	centerline: string
	outline: string
	progress: number[]
	segments: InkedSegment[]
	bounds: [number, number, number, number]
	dot: boolean
	center?: [number, number]
}

export interface ViewBox {
	x: number
	y: number
	width: number
	height: number
}

export interface DrawingData {
	viewBox: string
	box: ViewBox
	durationMs: number
	strokes: CapturedStroke[]
}

export type RenderMode = 'ink' | 'line'

export interface MotionSegmentPayload {
	startMs: number
	durationMs: number
	centerline: string
	outline: string
	progress: number[]
}

export interface MotionStrokePayload {
	ink: string
	color: string
	startMs: number
	durationMs: number
	lineWidth: number
	revealWidth?: number
	dot?: true
	center?: [number, number]
	centerline?: string
	outline: string
	progress?: number[]
	segments?: MotionSegmentPayload[]
}

export interface MotionPayload {
	format: 'inkpath.motion/1'
	viewBox: string
	durationMs: number
	strokes: MotionStrokePayload[]
}
