import { getInk } from './inks'
import type { DrawingData, InkColor, InkId, Theme } from './types'

export const INK_COLORS: InkColor[] = [
	{ id: 'ink', name: 'Ink black', value: '#17171a' },
	{ id: 'cobalt', name: 'Cobalt', value: '#2847d8' },
	{ id: 'vermilion', name: 'Vermilion', value: '#c43b2c' },
	{ id: 'pine', name: 'Pine', value: '#1c7a55' },
	{ id: 'graphite', name: 'Graphite', value: '#55555c' },
	{ id: 'highlighter', name: 'Highlighter yellow', value: '#ffe45c' },
]

export const DARK_INK_COLORS: InkColor[] = [
	{ id: 'ink', name: 'Ink white', value: '#f2f1ec' },
	{ id: 'cobalt', name: 'Cobalt', value: '#8aa2ff' },
	{ id: 'vermilion', name: 'Vermilion', value: '#ff7a66' },
	{ id: 'pine', name: 'Pine', value: '#5fd3a0' },
	{ id: 'graphite', name: 'Graphite', value: '#b8b8b2' },
	{ id: 'highlighter', name: 'Highlighter yellow', value: '#ffe45c' },
]

export function paletteFor(theme: Theme): InkColor[] {
	return theme === 'dark' ? DARK_INK_COLORS : INK_COLORS
}

export function resolveInkColor(color: string, theme: Theme): string {
	const normalized = color.toLowerCase()
	if (normalized === '#ffe45c') return normalized
	const source = theme === 'dark' ? INK_COLORS : DARK_INK_COLORS
	const target = theme === 'dark' ? DARK_INK_COLORS : INK_COLORS
	const index = source.findIndex((entry) => entry.value === normalized)
	return index >= 0 ? target[index].value : normalized
}

export function defaultInkColor(ink: InkId, theme: Theme): string {
	return resolveInkColor(getInk(ink).defaultColor, theme)
}

export function themeDrawing(drawing: DrawingData, theme: Theme): DrawingData {
	return {
		...drawing,
		strokes: drawing.strokes.map((stroke) => ({
			...stroke,
			color: resolveInkColor(stroke.color, theme),
		})),
	}
}
