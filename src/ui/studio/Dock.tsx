import {
	ArrowUUpLeft,
	ArrowUUpRight,
	Highlighter,
	PaintBrush,
	Pen,
	PenNib,
	Pencil,
	Trash,
	type Icon,
} from '@phosphor-icons/react'
import {
	ColorPicker,
	ColorPickerArea,
	ColorPickerAreaThumb,
	ColorPickerInput,
	ColorPickerSlider,
	ColorPickerSliderThumb,
	ColorPickerSwatches,
	ColorPickerSwatchItem,
} from '@ui-sdk/react/color-picker'
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from '@ui-sdk/react/popover'
import { INKS } from '../../engine/inks'
import { paletteFor } from '../../engine/palette'
import type { InkId, Theme } from '../../engine/types'
import { HoverLabel } from '../primitives/HoverLabel'
import { Slider } from '../primitives/Slider'
import { cn } from '../styles/cn'

const INK_ICONS: Record<InkId, Icon> = {
	ballpoint: Pen,
	fountain: PenNib,
	marker: PaintBrush,
	highlighter: Highlighter,
	pencil: Pencil,
}

const TIP_POPOVER =
	'w-56 rounded-lg bg-surface p-3 text-foreground shadow-card ring-1 ring-line outline-none'
const TIP_TRIGGER =
	'group relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors duration-150 hover:bg-well data-open:bg-well'

function Divider() {
	return <span className="my-0.5 h-px w-5 bg-line" aria-hidden="true" />
}

function WidthControl({ value, onChange }: { value: number; onChange: (value: number) => void }) {
	const iconThickness = Math.round((1 + value * 1.5) * 100) / 100
	const previewThickness = Math.max(1.5, value * 4)

	return (
		<Popover>
			<PopoverTrigger
				aria-label={`Stroke, ${value.toFixed(2)} times`}
				className={TIP_TRIGGER}
			>
				<span
					aria-hidden="true"
					className="block w-4 rounded-full bg-current"
					style={{ height: `${iconThickness}px` }}
				/>
				<HoverLabel>Stroke</HoverLabel>
			</PopoverTrigger>
			<PopoverContent
				side="left"
				align="center"
				sideOffset={12}
				collisionPadding={12}
				className={TIP_POPOVER}
			>
				<PopoverTitle className="sr-only">Stroke</PopoverTitle>
				<div className="text-note font-medium text-foreground">Stroke</div>
				<div className="my-3 flex h-11 items-center justify-center rounded-lg bg-well">
					<span
						className="w-28 rounded-full bg-foreground"
						style={{ height: `${previewThickness}px` }}
					/>
				</div>
				<Slider
					value={value}
					min={0.5}
					max={2}
					step={0.05}
					onValueChange={onChange}
					thumbLabel="Stroke scale"
				/>
				<div className="mt-1.5 flex justify-between text-micro text-muted">
					<span>Fine</span>
					<span>Bold</span>
				</div>
			</PopoverContent>
		</Popover>
	)
}

function ColorControl({
	value,
	onChange,
	theme,
}: {
	value: string
	onChange: (value: string) => void
	theme: Theme
}) {
	return (
		<Popover>
			<PopoverTrigger aria-label={`Color, ${value}`} className={TIP_TRIGGER}>
				<span
					aria-hidden="true"
					className="block size-4 rounded-full ring-1 ring-black/20 transition-colors duration-200"
					style={{ backgroundColor: value }}
				/>
				<HoverLabel>Color</HoverLabel>
			</PopoverTrigger>
			<PopoverContent
				side="left"
				align="center"
				sideOffset={12}
				collisionPadding={12}
				className="w-60 rounded-lg bg-surface p-3 text-foreground shadow-card ring-1 ring-line outline-none"
			>
				<PopoverTitle className="sr-only">Color</PopoverTitle>
				<ColorPicker
					aria-label="Ink color"
					space="hsv"
					format="hex"
					value={value}
					onValueChange={onChange}
					className="ink-color-picker block"
				>
					<ColorPickerArea>
						<ColorPickerAreaThumb />
					</ColorPickerArea>
					<ColorPickerSlider channel="hue">
						<ColorPickerSliderThumb />
					</ColorPickerSlider>
					<div className="mt-3 flex items-center gap-2">
						<span className="text-note text-muted">Hex</span>
						<ColorPickerInput
							aria-label="Hex color code"
							className="h-8 min-w-0 flex-1 rounded-lg bg-well px-2.5 text-note uppercase text-foreground"
						/>
					</div>
					<ColorPickerSwatches
						aria-label="Preset ink colors"
						className="mt-2.5 flex items-center justify-between gap-1.5"
					>
						{paletteFor(theme).map((preset) => (
							<ColorPickerSwatchItem
								key={preset.id}
								value={preset.value}
								aria-label={preset.name}
								className="size-5 shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/20 data-selected:ring-2 data-selected:ring-foreground data-selected:ring-offset-2 data-selected:ring-offset-surface"
							/>
						))}
					</ColorPickerSwatches>
				</ColorPicker>
			</PopoverContent>
		</Popover>
	)
}

type InkButtonProps = {
	label: string
	icon: Icon
	active?: boolean
	onClick: () => void
}

function InkButton({ label, icon: IconComponent, active = false, onClick }: InkButtonProps) {
	return (
		<button
			type="button"
			aria-label={label}
			aria-pressed={active}
			onClick={onClick}
			className={cn(
				'group relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors duration-150 hover:bg-well',
				active && 'bg-foreground text-surface hover:bg-foreground',
			)}
		>
			<IconComponent className="size-4" aria-hidden="true" />
			<HoverLabel>{label}</HoverLabel>
		</button>
	)
}

function HistoryButton({
	label,
	icon: IconComponent,
	disabled,
	onClick,
}: {
	label: string
	icon: Icon
	disabled: boolean
	onClick: () => void
}) {
	return (
		<button
			type="button"
			aria-label={label}
			disabled={disabled}
			onClick={onClick}
			className="group relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors duration-150 hover:bg-well disabled:pointer-events-none disabled:opacity-25"
		>
			<IconComponent className="size-4" aria-hidden="true" />
			<HoverLabel>{label}</HoverLabel>
		</button>
	)
}

interface DockProps {
	theme: Theme
	activeInk: InkId
	activeColor: string
	strokeScale: number
	canUndo: boolean
	canRedo: boolean
	hasStrokes: boolean
	onInkChange: (ink: InkId) => void
	onColorChange: (color: string) => void
	onStrokeScaleChange: (scale: number) => void
	onUndo: () => void
	onRedo: () => void
	onClear: () => void
}

export function Dock({
	theme,
	activeInk,
	activeColor,
	strokeScale,
	canUndo,
	canRedo,
	hasStrokes,
	onInkChange,
	onColorChange,
	onStrokeScaleChange,
	onUndo,
	onRedo,
	onClear,
}: DockProps) {
	return (
		<aside
			aria-label="Drawing tools"
			className="fixed right-3 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-0.5 rounded-lg bg-surface p-1.5 shadow-card ring-1 ring-line sm:right-5"
		>
			{INKS.map((ink) => (
				<InkButton
					key={ink.id}
					label={ink.name}
					icon={INK_ICONS[ink.id]}
					active={activeInk === ink.id}
					onClick={() => onInkChange(ink.id)}
				/>
			))}

			<Divider />
			<WidthControl value={strokeScale} onChange={onStrokeScaleChange} />
			<ColorControl value={activeColor} onChange={onColorChange} theme={theme} />
			<Divider />

			<HistoryButton
				label="Undo"
				icon={ArrowUUpLeft}
				disabled={!canUndo}
				onClick={onUndo}
			/>
			<HistoryButton
				label="Redo"
				icon={ArrowUUpRight}
				disabled={!canRedo}
				onClick={onRedo}
			/>
			<HistoryButton label="Clear" icon={Trash} disabled={!hasStrokes} onClick={onClear} />
		</aside>
	)
}
