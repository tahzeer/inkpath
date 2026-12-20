import { useState } from 'react'
import { STORAGE_KEYS, readBooleanPref, writeBooleanPref } from '../../../adapters/storage'

export function useStudioPrefs() {
	const [guides, setGuides] = useState(() => readBooleanPref(STORAGE_KEYS.horizontalGuides))
	const [verticalGuides, setVerticalGuides] = useState(() =>
		readBooleanPref(STORAGE_KEYS.verticalGuides),
	)

	const toggleGuides = () => {
		const next = !guides
		setGuides(next)
		writeBooleanPref(STORAGE_KEYS.horizontalGuides, next)
	}

	const toggleVerticalGuides = () => {
		const next = !verticalGuides
		setVerticalGuides(next)
		writeBooleanPref(STORAGE_KEYS.verticalGuides, next)
	}

	return { guides, verticalGuides, toggleGuides, toggleVerticalGuides }
}
