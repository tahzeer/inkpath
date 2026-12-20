import type { Theme } from '../engine/types'

export const STORAGE_KEYS = {
	theme: 'inkpath:theme',
	horizontalGuides: 'inkpath:guides',
	verticalGuides: 'inkpath:vertical-guides',
	starsPrefix: 'inkpath:stars:',
} as const

export function readInitialTheme(): Theme {
	if (typeof document === 'undefined') return 'light'
	return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export function applyAndPersistTheme(theme: Theme): void {
	if (typeof document !== 'undefined') {
		const root = document.documentElement
		root.classList.toggle('dark', theme === 'dark')
		root.classList.toggle('light', theme === 'light')
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute('content', theme === 'dark' ? '#0c0d0f' : '#fcfcfa')
	}
	try {
		localStorage.setItem(STORAGE_KEYS.theme, theme)
	} catch {
		/* storage can be unavailable in private contexts */
	}
}

export function readBooleanPref(key: string): boolean {
	try {
		return localStorage.getItem(key) === '1'
	} catch {
		return false
	}
}

export function writeBooleanPref(key: string, value: boolean): void {
	try {
		localStorage.setItem(key, value ? '1' : '0')
	} catch {
		/* storage can be unavailable in private contexts */
	}
}

export function readSessionJson<T>(key: string): T | null {
	try {
		const raw = sessionStorage.getItem(key)
		if (!raw) return null
		return JSON.parse(raw) as T
	} catch {
		return null
	}
}

export function writeSessionJson(key: string, value: unknown): void {
	try {
		sessionStorage.setItem(key, JSON.stringify(value))
	} catch {
		/* storage can be unavailable in private contexts */
	}
}
