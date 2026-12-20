import {
	readSessionJson,
	STORAGE_KEYS,
	writeSessionJson,
} from '../adapters/storage'
import { GITHUB_REPO, GITHUB_REPO_API } from './config'

const STARS_CACHE_KEY = `${STORAGE_KEYS.starsPrefix}${GITHUB_REPO}`
const STARS_TTL_MS = 10 * 60 * 1000

type StarsCache = { count: number; at: number }

function readCachedStars(): StarsCache | null {
	const cached = readSessionJson<{ count?: unknown; at?: unknown }>(STARS_CACHE_KEY)
	if (!cached || typeof cached.count !== 'number' || typeof cached.at !== 'number') return null
	return { count: cached.count, at: cached.at }
}

export function getCachedRepoStars(): number {
	const cached = readCachedStars()
	return cached ? cached.count : 0
}

export async function fetchRepoStars(signal?: AbortSignal): Promise<number | null> {
	const cached = readCachedStars()
	if (cached && Date.now() - cached.at < STARS_TTL_MS) return cached.count
	try {
		const response = await fetch(GITHUB_REPO_API, {
			headers: { Accept: 'application/vnd.github+json' },
			signal,
		})
		if (!response.ok) return null
		const data = (await response.json()) as { stargazers_count?: unknown } | null
		if (typeof data?.stargazers_count !== 'number') return null
		writeSessionJson(STARS_CACHE_KEY, { count: data.stargazers_count, at: Date.now() })
		return data.stargazers_count
	} catch {
		/* keep the cached or zero count when the API is unavailable */
		return null
	}
}
