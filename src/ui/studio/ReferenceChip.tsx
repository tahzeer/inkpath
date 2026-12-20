import { LockSimple, LockSimpleOpen, X } from '@phosphor-icons/react'
import { Slider } from '../primitives/Slider'

const OPACITY_MIN = 0.05
const OPACITY_MAX = 1
const OPACITY_STEP = 0.01
const SCALE_MIN = 0.25
const SCALE_MAX = 3
const SCALE_STEP = 0.05

const ICON_BUTTON =
	'inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-well hover:text-foreground'

interface ReferenceChipProps {
	url: string
	locked: boolean
	opacity: number
	scale: number
	onToggleLock: () => void
	onOpacityChange: (value: number) => void
	onScaleChange: (value: number) => void
	onRemove: () => void
}

export function ReferenceChip({
	url,
	locked,
	opacity,
	scale,
	onToggleLock,
	onOpacityChange,
	onScaleChange,
	onRemove,
}: ReferenceChipProps) {
	const opacityPercent = Math.round(opacity * 100)
	const scalePercent = Math.round(scale * 100)

	return (
		<div className="pointer-events-auto fixed left-5 top-14 z-30 flex w-56 flex-col rounded-lg bg-surface p-1.5 shadow-card ring-1 ring-line sm:left-6 sm:top-15 sm:w-60">
			<div className="flex items-center gap-2.5">
				<img
					src={url}
					alt=""
					aria-hidden="true"
					draggable={false}
					className="size-8 shrink-0 rounded-lg bg-well object-cover ring-1 ring-line"
				/>
				<span className="min-w-0 flex-1 text-micro text-muted">Reference</span>
				<div className="flex shrink-0 items-center gap-0.5">
					<button
						type="button"
						aria-label={locked ? 'Unlock reference image' : 'Lock reference image'}
						onClick={onToggleLock}
						className={ICON_BUTTON}
					>
						{locked ? (
							<LockSimpleOpen className="size-3.5" aria-hidden="true" />
						) : (
							<LockSimple className="size-3.5" aria-hidden="true" />
						)}
					</button>
					<button
						type="button"
						aria-label="Remove reference image"
						onClick={onRemove}
						className={ICON_BUTTON}
					>
						<X className="size-3.5" aria-hidden="true" />
					</button>
				</div>
			</div>

			{!locked ? (
				<div className="mt-1 flex flex-col gap-1">
					<div className="flex items-center gap-2">
						<span className="w-11 shrink-0 text-micro text-muted">Opacity</span>
						<Slider
							value={opacity}
							min={OPACITY_MIN}
							max={OPACITY_MAX}
							step={OPACITY_STEP}
							onValueChange={onOpacityChange}
							thumbLabel="Reference opacity"
							format={(value) => `${Math.round(value * 100)} percent`}
							className="min-w-0 flex-1"
						/>
						<span className="w-8 shrink-0 text-right text-micro tabular-nums text-muted">
							{opacityPercent}%
						</span>
					</div>
					<div className="flex items-center gap-2">
						<span className="w-11 shrink-0 text-micro text-muted">Size</span>
						<Slider
							value={scale}
							min={SCALE_MIN}
							max={SCALE_MAX}
							step={SCALE_STEP}
							onValueChange={onScaleChange}
							thumbLabel="Reference size"
							format={(value) => `${Math.round(value * 100)} percent`}
							className="min-w-0 flex-1"
						/>
						<span className="w-8 shrink-0 text-right text-micro tabular-nums text-muted">
							{scalePercent}%
						</span>
					</div>
				</div>
			) : null}
		</div>
	)
}
