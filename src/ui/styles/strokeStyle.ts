import type { CSSProperties } from 'react'
import { getInk } from '../../engine/inks'
import type { InkId } from '../../engine/types'

export function strokeGroupStyle(inkId: InkId, grainId?: string): CSSProperties {
	const ink = getInk(inkId)
	return {
		opacity: ink.opacity,
		mixBlendMode: ink.blendMode === 'multiply' ? 'multiply' : undefined,
		filter: ink.grain && grainId ? `url(#${grainId})` : undefined,
	}
}
