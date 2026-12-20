import { AnimatePresence } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { copyText } from '../../adapters/clipboard'
import { captureSizeForRect } from '../../adapters/pointer'
import { stringifyMotion } from '../../engine/exporters/motion'
import { buildAgentPrompt } from '../../engine/exporters/prompt'
import { buildStaticSvg } from '../../engine/exporters/svg'
import { normalizeDrawing } from '../../engine/geometry'
import { createInitialHistory, historyReducer } from '../../engine/history'
import { defaultInkColor, resolveInkColor, themeDrawing } from '../../engine/palette'
import type { CapturedStroke, CaptureSize, DrawingData, InkId, Theme } from '../../engine/types'
import { TopChrome } from '../chrome/TopChrome'
import type { InkDrawingHandle } from '../primitives/InkDrawing'
import { cn } from '../styles/cn'
import { Canvas } from './Canvas'
import { Dock } from './Dock'
import { useReferenceImage } from './hooks/useReferenceImage'
import { useStrokeCapture } from './hooks/useStrokeCapture'
import { useStudioPrefs } from './hooks/useStudioPrefs'
import { PlaybackPanel, type CopyKind } from './PlaybackPanel'
import { ReferenceChip } from './ReferenceChip'

interface StudioProps {
	theme: Theme
	onToggleTheme: () => void
	logoVisible: boolean
}

export function Studio({ theme, onToggleTheme, logoVisible }: StudioProps) {
	const [history, dispatch] = useReducer(historyReducer, createInitialHistory())
	const { present } = history

	const [activeInk, setActiveInk] = useState<InkId>('fountain')
	const [activeColor, setActiveColor] = useState(() => defaultInkColor('fountain', theme))
	const previousThemeRef = useRef<Theme>(theme)
	const [strokeScale, setStrokeScale] = useState(1)
	const [copied, setCopied] = useState<CopyKind | null>(null)

	const [draftCapture, setDraftCapture] = useState<CaptureSize | null>(null)
	const [padReplayActive, setPadReplayActive] = useState(false)
	const [padPlaying, setPadPlaying] = useState(false)
	const [padTime, setPadTime] = useState(0)

	const svgRef = useRef<SVGSVGElement>(null)
	const padReplayRef = useRef<InkDrawingHandle>(null)
	const presentRef = useRef(present)
	const copyTimerRef = useRef<number | null>(null)

	const capture = present.capture ?? draftCapture
	const captureRef = useRef<CaptureSize | null>(capture)

	const { guides, verticalGuides, toggleGuides, toggleVerticalGuides } = useStudioPrefs()
	const {
		reference,
		removeReference,
		toggleReferenceLock,
		setReferenceOpacity,
		setReferenceScale,
		handleReferencePointerDown,
		handleReferencePointerMove,
		finishReferenceDrag,
	} = useReferenceImage()

	useEffect(() => {
		presentRef.current = present
		captureRef.current = capture
	}, [present, capture])

	const needsCapture = present.capture === null

	useLayoutEffect(() => {
		if (!needsCapture) return
		const svg = svgRef.current
		if (!svg) return
		const measure = () => {
			const rect = svg.getBoundingClientRect()
			if (rect.width > 0 && rect.height > 0) {
				setDraftCapture(captureSizeForRect(rect))
			}
		}
		measure()
		const observer = new ResizeObserver(measure)
		observer.observe(svg)
		return () => observer.disconnect()
	}, [needsCapture])

	useEffect(() => {
		if (previousThemeRef.current === theme) return
		previousThemeRef.current = theme
		setActiveColor((current) => resolveInkColor(current, theme))
	}, [theme])

	const rawDrawing = useMemo<DrawingData | null>(
		() => normalizeDrawing(present.strokes),
		[present],
	)
	const drawing = useMemo<DrawingData | null>(
		() => (rawDrawing ? themeDrawing(rawDrawing, theme) : null),
		[rawDrawing, theme],
	)
	const previewDrawing = useMemo<DrawingData | null>(() => {
		if (!drawing || !capture) return null
		return {
			viewBox: `0 0 ${capture.width} ${capture.height}`,
			box: { x: 0, y: 0, width: capture.width, height: capture.height },
			durationMs: drawing.durationMs,
			strokes: drawing.strokes,
		}
	}, [capture, drawing])

	const resetPadReplay = () => {
		padReplayRef.current?.pause()
		setPadReplayActive(false)
		setPadPlaying(false)
		setPadTime(0)
	}

	const handleInteractionStart = () => {
		setPadReplayActive(false)
		setPadPlaying(false)
		padReplayRef.current?.pause()
	}

	const handleStrokeComplete = (stroke: CapturedStroke, captureSize: CaptureSize) => {
		resetPadReplay()
		dispatch({ type: 'add', stroke, capture: captureSize })
	}

	const { live, handlePointerDown, handlePointerMove, handlePointerUp, handlePointerCancel } =
		useStrokeCapture({
			svgRef,
			captureRef,
			presentRef,
			activeInk,
			activeColor,
			strokeScale,
			referenceLocked: reference?.locked ?? true,
			onInteractionStart: handleInteractionStart,
			onStrokeComplete: handleStrokeComplete,
		})

	useEffect(
		() => () => {
			if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
			padReplayRef.current?.pause()
		},
		[],
	)

	const handleInkChange = (inkId: InkId) => {
		setActiveInk(inkId)
		setActiveColor(defaultInkColor(inkId, theme))
	}

	const dispatchWithReset = (action: Parameters<typeof historyReducer>[1]) => {
		resetPadReplay()
		dispatch(action)
	}

	const handleCopy = (kind: CopyKind) => {
		if (!drawing) return
		const text =
			kind === 'prompt'
				? buildAgentPrompt(drawing)
				: kind === 'svg'
					? buildStaticSvg(drawing)
					: stringifyMotion(drawing)
		copyText(text)
		setCopied(kind)
		if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
		copyTimerRef.current = window.setTimeout(() => setCopied(null), 1800)
	}

	const handlePlayToggle = () => {
		if (!drawing) return
		if (padPlaying) {
			padReplayRef.current?.pause()
			setPadPlaying(false)
			return
		}
		const from = padTime >= drawing.durationMs - 4 ? 0 : padTime
		setPadReplayActive(true)
		setPadPlaying(true)
		padReplayRef.current?.play(from)
	}

	const handleScrub = (value: number) => {
		setPadReplayActive(true)
		setPadPlaying(false)
		padReplayRef.current?.pause()
		padReplayRef.current?.seek(value)
		setPadTime(value)
	}

	const handlePadReplayEnd = () => {
		setPadPlaying(false)
		setPadReplayActive(false)
	}

	const canUndo = history.past.length > 0
	const canRedo = history.future.length > 0
	const hasStrokes = present.strokes.length > 0
	const padViewBox = capture ? `0 0 ${capture.width} ${capture.height}` : '0 0 1000 625'

	return (
		<div className="absolute inset-0 overflow-hidden bg-paper">
			<TopChrome
				theme={theme}
				onToggleTheme={onToggleTheme}
				guides={guides}
				verticalGuides={verticalGuides}
				logoVisible={logoVisible}
				onToggleGuides={toggleGuides}
				onToggleVerticalGuides={toggleVerticalGuides}
			/>
			{reference && !padReplayActive ? (
				<div
					aria-hidden="true"
					className={cn(
						'pointer-events-none absolute inset-0 overflow-hidden',
						reference.locked ? 'z-0' : 'z-20',
					)}
				>
					<img
						src={reference.url}
						alt=""
						draggable={false}
						className={cn(
							'size-full object-contain',
							!reference.locked && 'pointer-events-auto touch-none',
						)}
						style={{
							opacity: reference.opacity,
							transform: `translate(${reference.x}px, ${reference.y}px) scale(${reference.scale})`,
						}}
						onError={removeReference}
						onPointerDown={handleReferencePointerDown}
						onPointerMove={handleReferencePointerMove}
						onPointerUp={finishReferenceDrag}
						onPointerCancel={finishReferenceDrag}
						onLostPointerCapture={finishReferenceDrag}
					/>
				</div>
			) : null}
			{guides && !padReplayActive ? (
				<div aria-hidden="true" className="writing-guides writing-guides-horizontal" />
			) : null}
			{verticalGuides && !padReplayActive ? (
				<div aria-hidden="true" className="writing-guides writing-guides-vertical" />
			) : null}
			{reference && !padReplayActive ? (
				<ReferenceChip
					url={reference.url}
					locked={reference.locked}
					opacity={reference.opacity}
					scale={reference.scale}
					onToggleLock={toggleReferenceLock}
					onOpacityChange={setReferenceOpacity}
					onScaleChange={setReferenceScale}
					onRemove={removeReference}
				/>
			) : null}
			<Canvas
				svgRef={svgRef}
				strokes={present.strokes}
				live={live}
				viewBox={padViewBox}
				theme={theme}
				replayActive={padReplayActive}
				previewDrawing={previewDrawing}
				replayRef={padReplayRef}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onPointerCancel={handlePointerCancel}
				onReplayTime={setPadTime}
				onReplayEnd={handlePadReplayEnd}
			/>

			<Dock
				theme={theme}
				activeInk={activeInk}
				activeColor={activeColor}
				strokeScale={strokeScale}
				canUndo={canUndo}
				canRedo={canRedo}
				hasStrokes={hasStrokes}
				onInkChange={handleInkChange}
				onColorChange={setActiveColor}
				onStrokeScaleChange={setStrokeScale}
				onUndo={() => dispatchWithReset({ type: 'undo' })}
				onRedo={() => dispatchWithReset({ type: 'redo' })}
				onClear={() => dispatchWithReset({ type: 'clear' })}
			/>

			<AnimatePresence>
				{drawing ? (
					<PlaybackPanel
						key="playback"
						drawing={drawing}
						timeMs={padTime}
						playing={padPlaying}
						copied={copied}
						onTogglePlay={handlePlayToggle}
						onScrub={handleScrub}
						onCopy={handleCopy}
					/>
				) : null}
			</AnimatePresence>
		</div>
	)
}
