import { GRAIN_FILTER_SPEC } from '../../engine/inks'

export function GrainFilter({ id }: { id: string }) {
	const spec = GRAIN_FILTER_SPEC

	return (
		<filter
			id={id}
			x={spec.x}
			y={spec.y}
			width={spec.width}
			height={spec.height}
			colorInterpolationFilters="sRGB"
		>
			<feTurbulence
				type="fractalNoise"
				baseFrequency={spec.warpFrequency}
				numOctaves={spec.warpOctaves}
				seed={spec.warpSeed}
				result="warp"
			/>
			<feDisplacementMap
				in="SourceGraphic"
				in2="warp"
				scale={spec.displacementScale}
				xChannelSelector="R"
				yChannelSelector="G"
				result="rough"
			/>
			<feTurbulence
				type="fractalNoise"
				baseFrequency={spec.grainFrequency}
				numOctaves={spec.grainOctaves}
				seed={spec.grainSeed}
				result="grain"
			/>
			<feColorMatrix in="grain" type="matrix" values={spec.speckMatrix} result="speck" />
			<feComposite in="rough" in2="speck" operator="in" />
		</filter>
	)
}
