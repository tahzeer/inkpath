import type { CapturedStroke, CaptureSize } from './types'

export type DrawingSnapshot = {
	strokes: CapturedStroke[]
	capture: CaptureSize | null
	revision: number
}

export type HistoryState = {
	past: DrawingSnapshot[]
	present: DrawingSnapshot
	future: DrawingSnapshot[]
}

export type HistoryAction =
	| { type: 'add'; stroke: CapturedStroke; capture: CaptureSize }
	| { type: 'undo' }
	| { type: 'redo' }
	| { type: 'clear' }

export const EMPTY_SNAPSHOT: DrawingSnapshot = { strokes: [], capture: null, revision: 0 }

export function createInitialHistory(): HistoryState {
	return { past: [], present: EMPTY_SNAPSHOT, future: [] }
}

export function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
	switch (action.type) {
		case 'add':
			return {
				past: [...state.past, state.present],
				present: {
					strokes: [...state.present.strokes, action.stroke],
					capture: action.capture,
					revision: state.present.revision + 1,
				},
				future: [],
			}
		case 'undo': {
			if (state.past.length === 0) return state
			const previous = state.past[state.past.length - 1]
			return {
				past: state.past.slice(0, -1),
				present: { ...previous, revision: previous.revision + 1 },
				future: [state.present, ...state.future],
			}
		}
		case 'redo': {
			if (state.future.length === 0) return state
			const next = state.future[0]
			return {
				past: [...state.past, state.present],
				present: { ...next, revision: next.revision + 1 },
				future: state.future.slice(1),
			}
		}
		case 'clear': {
			if (state.present.strokes.length === 0) return state
			return {
				past: [...state.past, state.present],
				present: { strokes: [], capture: null, revision: state.present.revision + 1 },
				future: [],
			}
		}
		default:
			return state
	}
}
