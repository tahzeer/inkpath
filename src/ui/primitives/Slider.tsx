import {
	Slider as UiSlider,
	SliderControl,
	SliderIndicator,
	SliderThumb,
	SliderTrack,
} from '@ui-sdk/react/slider'
import { cn } from '../styles/cn'

type SliderProps = {
	value: number
	min: number
	max: number
	step: number
	onValueChange: (value: number) => void
	thumbLabel: string
	format?: (value: number) => string
	className?: string
	disabled?: boolean
}

export function Slider({
	value,
	min,
	max,
	step,
	onValueChange,
	thumbLabel,
	format,
	className,
	disabled,
}: SliderProps) {
	return (
		<UiSlider
			value={value}
			onValueChange={(next) => {
				if (typeof next === 'number') onValueChange(next)
			}}
			min={min}
			max={max}
			step={step}
			format={format}
			disabled={disabled}
			aria-label={thumbLabel}
			className={cn(
				'relative flex h-5 w-full touch-none select-none items-center data-disabled:opacity-40',
				className,
			)}
		>
			<SliderControl className="relative flex h-5 w-full items-center">
				<SliderTrack className="relative h-0.5 w-full grow overflow-hidden rounded-full bg-line">
					<SliderIndicator className="absolute h-full bg-foreground" />
				</SliderTrack>
				<SliderThumb
					aria-label={thumbLabel}
					className="block size-3.5 rounded-full bg-foreground ring-4 ring-surface transition-transform duration-150 data-dragging:scale-110"
				/>
			</SliderControl>
		</UiSlider>
	)
}
