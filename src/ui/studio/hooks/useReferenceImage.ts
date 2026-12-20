import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { extractPastedImageFile } from '../../../adapters/clipboard'

export const DEFAULT_REFERENCE_OPACITY = 0.35
export const DEFAULT_REFERENCE_SCALE = 1

export type ReferenceImage = {
	url: string
	locked: boolean
	opacity: number
	scale: number
	x: number
	y: number
}

type ReferenceDrag = {
	pointerId: number
	startX: number
	startY: number
	originX: number
	originY: number
}

export function useReferenceImage() {
	const [reference, setReference] = useState<ReferenceImage | null>(null)
	const referenceDragRef = useRef<ReferenceDrag | null>(null)
	const referenceUrl = reference?.url ?? null

	useEffect(() => {
		if (!referenceUrl) return
		return () => URL.revokeObjectURL(referenceUrl)
	}, [referenceUrl])

	useEffect(() => {
		const handlePaste = (event: ClipboardEvent) => {
			const file = extractPastedImageFile(event)
			if (!file) return
			event.preventDefault()
			referenceDragRef.current = null
			setReference({
				url: URL.createObjectURL(file),
				locked: true,
				opacity: DEFAULT_REFERENCE_OPACITY,
				scale: DEFAULT_REFERENCE_SCALE,
				x: 0,
				y: 0,
			})
		}
		window.addEventListener('paste', handlePaste)
		return () => window.removeEventListener('paste', handlePaste)
	}, [])

	const removeReference = () => {
		referenceDragRef.current = null
		setReference(null)
	}

	const toggleReferenceLock = () => {
		referenceDragRef.current = null
		setReference((current) => (current ? { ...current, locked: !current.locked } : current))
	}

	const setReferenceOpacity = (opacity: number) => {
		setReference((current) => (current ? { ...current, opacity } : current))
	}

	const setReferenceScale = (scale: number) => {
		setReference((current) => (current ? { ...current, scale } : current))
	}

	const handleReferencePointerDown = (event: ReactPointerEvent<HTMLImageElement>) => {
		const current = reference
		if (!current || current.locked) return
		if (event.pointerType === 'mouse' && event.button !== 0) return
		event.preventDefault()
		referenceDragRef.current = {
			pointerId: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			originX: current.x,
			originY: current.y,
		}
		try {
			event.currentTarget.setPointerCapture(event.pointerId)
		} catch {
			/* ignore browsers that refuse capture */
		}
	}

	const handleReferencePointerMove = (event: ReactPointerEvent<HTMLImageElement>) => {
		const drag = referenceDragRef.current
		if (!drag || drag.pointerId !== event.pointerId) return
		const limitX = window.innerWidth / 2
		const limitY = window.innerHeight / 2
		const x = Math.max(limitX * -1, Math.min(limitX, drag.originX + event.clientX - drag.startX))
		const y = Math.max(limitY * -1, Math.min(limitY, drag.originY + event.clientY - drag.startY))
		setReference((current) => (current && !current.locked ? { ...current, x, y } : current))
	}

	const finishReferenceDrag = (event: ReactPointerEvent<HTMLImageElement>) => {
		const drag = referenceDragRef.current
		if (!drag || drag.pointerId !== event.pointerId) return
		referenceDragRef.current = null
		try {
			event.currentTarget.releasePointerCapture(event.pointerId)
		} catch {
			/* pointer capture already released */
		}
	}

	return {
		reference,
		removeReference,
		toggleReferenceLock,
		setReferenceOpacity,
		setReferenceScale,
		handleReferencePointerDown,
		handleReferencePointerMove,
		finishReferenceDrag,
	}
}
