import { GRAIN_FILTER_DEF, GRAIN_FILTER_ID, getInk } from '../inks'
import type { DrawingData } from '../types'

function escapeAttribute(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
}

export function buildStaticSvg(drawing: DrawingData): string {
	const hasGrain = drawing.strokes.some((stroke) => getInk(stroke.ink).grain)
	const lines = [
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${drawing.viewBox}" width="${drawing.box.width}" height="${drawing.box.height}">`,
	]

	if (hasGrain) {
		lines.push('  <defs>')
		lines.push(GRAIN_FILTER_DEF.replace(/^/gm, '    '))
		lines.push('  </defs>')
	}

	for (const stroke of drawing.strokes) {
		if (!stroke.outline) continue
		const ink = getInk(stroke.ink)
		const attributes = [
			`d="${escapeAttribute(stroke.outline)}"`,
			`fill="${escapeAttribute(stroke.color)}"`,
		]
		if (ink.opacity !== 1) attributes.push(`opacity="${ink.opacity}"`)
		if (ink.blendMode === 'multiply') attributes.push('style="mix-blend-mode:multiply"')
		if (ink.grain) attributes.push(`filter="url(#${GRAIN_FILTER_ID})"`)
		lines.push(`  <path ${attributes.join(' ')}/>`)
	}

	lines.push('</svg>')
	return lines.join('\n')
}
