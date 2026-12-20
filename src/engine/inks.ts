import type { InkDef, InkId } from './types'

export const INKS: InkDef[] = [
	{
		id: 'ballpoint',
		name: 'Ballpoint',
		trait: 'Thin, steady, speed taper',
		defaultColor: '#17171a',
		sizeRatio: 0.0086,
		thinning: 0.28,
		smoothing: 0.45,
		streamline: 0.58,
		startTaper: 0.7,
		endTaper: 0.55,
		cap: true,
		lineScale: 0.68,
		opacity: 1,
		blendMode: 'normal',
		grain: false,
	},
	{
		id: 'fountain',
		name: 'Fountain',
		trait: 'Broad downstrokes, fine hairlines',
		defaultColor: '#2847d8',
		sizeRatio: 0.017,
		thinning: 0.72,
		smoothing: 0.62,
		streamline: 0.55,
		startTaper: 1.2,
		endTaper: 1,
		cap: true,
		lineScale: 0.46,
		opacity: 1,
		blendMode: 'normal',
		grain: false,
	},
	{
		id: 'marker',
		name: 'Marker',
		trait: 'Dense, soft-edged ribbon',
		defaultColor: '#17171a',
		sizeRatio: 0.036,
		thinning: 0.38,
		smoothing: 0.55,
		streamline: 0.62,
		startTaper: 0.35,
		endTaper: 0.5,
		cap: true,
		lineScale: 0.48,
		opacity: 0.96,
		blendMode: 'normal',
		grain: false,
	},
	{
		id: 'highlighter',
		name: 'Highlighter',
		trait: 'Wide, translucent, multiply blend',
		defaultColor: '#ffe45c',
		sizeRatio: 0.06,
		thinning: 0.08,
		smoothing: 0.6,
		streamline: 0.5,
		startTaper: 0,
		endTaper: 0,
		cap: false,
		lineScale: 0.28,
		opacity: 0.42,
		blendMode: 'multiply',
		grain: false,
	},
	{
		id: 'pencil',
		name: 'Pencil',
		trait: 'Dry grain, slight tooth',
		defaultColor: '#55555c',
		sizeRatio: 0.0094,
		thinning: 0.45,
		smoothing: 0.32,
		streamline: 0.42,
		startTaper: 0.4,
		endTaper: 0.5,
		cap: true,
		lineScale: 0.64,
		opacity: 0.8,
		blendMode: 'normal',
		grain: true,
	},
]

const BY_ID = new Map(INKS.map((ink) => [ink.id, ink]))

export function getInk(id: InkId): InkDef {
	return BY_ID.get(id) ?? INKS[0]
}

export const GRAIN_FILTER_ID = 'inkpath-grain'

export const GRAIN_FILTER_SPEC = {
	x: '-8%',
	y: '-8%',
	width: '116%',
	height: '116%',
	warpFrequency: '0.9',
	warpOctaves: 2,
	warpSeed: 4,
	displacementScale: '1.5',
	grainFrequency: '0.78',
	grainOctaves: 2,
	grainSeed: 9,
	speckMatrix: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.8 -0.12',
} as const

export function buildGrainFilterSvg(id: string = GRAIN_FILTER_ID): string {
	const spec = GRAIN_FILTER_SPEC
	return `<filter id="${id}" x="${spec.x}" y="${spec.y}" width="${spec.width}" height="${spec.height}" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="${spec.warpFrequency}" numOctaves="${spec.warpOctaves}" seed="${spec.warpSeed}" result="warp"/>
  <feDisplacementMap in="SourceGraphic" in2="warp" scale="${spec.displacementScale}" xChannelSelector="R" yChannelSelector="G" result="rough"/>
  <feTurbulence type="fractalNoise" baseFrequency="${spec.grainFrequency}" numOctaves="${spec.grainOctaves}" seed="${spec.grainSeed}" result="grain"/>
  <feColorMatrix in="grain" type="matrix" values="${spec.speckMatrix}" result="speck"/>
  <feComposite in="rough" in2="speck" operator="in"/>
</filter>`
}

export const GRAIN_FILTER_DEF = buildGrainFilterSvg(GRAIN_FILTER_ID)
