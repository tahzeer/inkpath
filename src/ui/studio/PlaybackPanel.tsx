import { Check, FileSvg, Pause, Play, Robot, WaveSine } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import {
	Slider as UiSlider,
	SliderControl,
	SliderThumb,
	SliderTrack,
} from '@ui-sdk/react/slider'
import { motion } from 'motion/react'
import type { DrawingData } from '../../engine/types'
import { Button } from '../primitives/Button'
import { HoverLabel } from '../primitives/HoverLabel'
import { cn } from '../styles/cn'

export type CopyKind = 'prompt' | 'svg' | 'motion'

const COPY_ACTIONS: Array<{
	kind: CopyKind
	label: string
	copiedLabel: string
	icon: ReactNode
}> = [
	{
		kind: 'svg',
		label: 'Copy SVG',
		copiedLabel: 'SVG copied',
		icon: <FileSvg className="size-4" aria-hidden="true" />,
	},
	{
		kind: 'motion',
		label: 'Copy motion data',
		copiedLabel: 'Motion data copied',
		icon: <WaveSine className="size-4" aria-hidden="true" />,
	},
	{
		kind: 'prompt',
		label: 'Copy prompt',
		copiedLabel: 'Prompt copied',
		icon: <Robot className="size-4" aria-hidden="true" />,
	},
]

interface PlaybackPanelProps {
	drawing: DrawingData
	timeMs: number
	playing: boolean
	copied: CopyKind | null
	onTogglePlay: () => void
	onScrub: (timeMs: number) => void
	onCopy: (kind: CopyKind) => void
}

export function PlaybackPanel({
	drawing,
	timeMs,
	playing,
	copied,
	onTogglePlay,
	onScrub,
	onCopy,
}: PlaybackPanelProps) {
	const total = Math.max(0.001, drawing.durationMs)
	const current = Math.max(0, Math.min(total, timeMs))
	const laneCount = Math.min(4, Math.max(1, drawing.strokes.length))

	return (
		<motion.div
			initial={{ opacity: 0, y: 14 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: 10 }}
			transition={{ type: 'spring', stiffness: 260, damping: 30, mass: 0.8 }}
			className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 sm:bottom-6"
		>
			<div className="pointer-events-auto flex w-full max-w-player items-center gap-2 rounded-lg bg-surface p-1.5 shadow-card ring-1 ring-line sm:gap-2.5 sm:p-2">
				<Button
					variant="ghost"
					size="icon"
					className="group relative size-9 shrink-0 bg-well text-foreground hover:bg-line"
					aria-label={playing ? 'Pause motion' : 'Play motion'}
					onClick={onTogglePlay}
				>
					{playing ? (
						<Pause weight="fill" className="size-4" aria-hidden="true" />
					) : (
						<Play weight="fill" className="size-4" aria-hidden="true" />
					)}
					<HoverLabel side="top">{playing ? 'Pause' : 'Play'}</HoverLabel>
				</Button>

				<div className="ink-score relative h-10 min-w-0 flex-1">
					<div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
						{drawing.strokes.map((stroke, index) => {
							const start = Math.max(0, Math.min(1, stroke.startMs / total))
							const end = Math.max(start, Math.min(1, (stroke.startMs + stroke.durationMs) / total))
							const lane = index % laneCount
							return (
								<span
									key={stroke.id}
									className="ink-score-mark"
									style={{
										left: `${start * 100}%`,
										width: `${Math.max(0, end - start) * 100}%`,
										top: `${((lane + 0.5) / laneCount) * 100}%`,
										backgroundColor: stroke.color,
									}}
								/>
							)
						})}
					</div>

					<UiSlider
						value={current / 1000}
						min={0}
						max={total / 1000}
						step={0.001}
						format={(value) => `${Number(value).toFixed(2)} seconds`}
						onValueChange={(next) => {
							if (typeof next === 'number') onScrub(next * 1000)
						}}
						aria-label="Recorded motion timeline"
						className="absolute inset-0 flex h-full w-full touch-none select-none items-center"
					>
						<SliderControl className="relative flex h-full w-full items-center">
							<SliderTrack className="relative h-full w-full rounded-lg bg-transparent">
								<SliderThumb
									aria-label="Recorded motion timeline"
									className="ink-score-thumb"
								/>
							</SliderTrack>
						</SliderControl>
					</UiSlider>
				</div>

				<div className="flex shrink-0 items-center gap-1.5 border-l border-line pl-2">
					{COPY_ACTIONS.map(({ kind, label, copiedLabel, icon }) => (
						<Button
							key={kind}
							size="icon"
							variant="ghost"
							className={cn(
								'group relative size-9 text-muted hover:bg-well hover:text-foreground',
								copied === kind && 'text-foreground',
							)}
							aria-label={copied === kind ? copiedLabel : label}
							onClick={() => onCopy(kind)}
						>
							{copied === kind ? (
								<Check className="size-4" aria-hidden="true" />
							) : (
								icon
							)}
							<HoverLabel side="top">{label}</HoverLabel>
						</Button>
					))}
				</div>
			</div>
		</motion.div>
	)
}
