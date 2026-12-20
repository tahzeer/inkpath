import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { EnsoMark } from '../primitives/EnsoMark'
import { InkDrawing } from '../primitives/InkDrawing'
import { cn } from '../styles/cn'
import { INTRO_HAND_DRAWING } from './introHandDrawing'

// Entrance: logomark, caption and drawn tagline word clarify in, hold, then lift away.
const HOLD_MS = 2550
const EXIT_MS = 450
const EASE = [0.22, 1, 0.36, 1] as const

export type IntroLogoRect = {
	left: number
	top: number
	width: number
	height: number
}

interface IntroProps {
	onDone: () => void
	onLeaveStart?: (rect: IntroLogoRect) => void
	logoHidden?: boolean
}

export function Intro({ onDone, onLeaveStart, logoHidden = false }: IntroProps) {
	const reduce = useReducedMotion()
	const [leaving, setLeaving] = useState(false)
	const logoRef = useRef<HTMLSpanElement>(null)

	useEffect(() => {
		if (reduce) {
			onDone()
			return
		}
		const exitTimer = window.setTimeout(() => {
			setLeaving(true)
			const rect = logoRef.current?.getBoundingClientRect()
			if (rect) {
				onLeaveStart?.({
					left: rect.left,
					top: rect.top,
					width: rect.width,
					height: rect.height,
				})
			}
		}, HOLD_MS)
		const doneTimer = window.setTimeout(onDone, HOLD_MS + EXIT_MS)
		const skip = (event: KeyboardEvent) => {
			if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') onDone()
		}
		window.addEventListener('keydown', skip)
		return () => {
			window.clearTimeout(exitTimer)
			window.clearTimeout(doneTimer)
			window.removeEventListener('keydown', skip)
		}
	}, [onDone, onLeaveStart, reduce])

	return (
		<motion.div
			role="presentation"
			onClick={onDone}
			className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-paper text-paper-ink"
			initial={false}
			animate={leaving ? { opacity: 0, filter: 'blur(8px)' } : { opacity: 1, filter: 'blur(0px)' }}
			transition={{ duration: EXIT_MS / 1000, ease: EASE }}
		>
			<motion.div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 overflow-hidden"
				initial={reduce ? false : { opacity: 0, filter: 'blur(8px)' }}
				animate={{ opacity: 1, filter: 'blur(0px)' }}
				transition={{ delay: 0.15, duration: 0.95, ease: EASE }}
			>
				<div className="intro-sketch intro-sketch-left" />
				<div className="intro-sketch intro-sketch-right" />
			</motion.div>
			<div className="relative z-10 flex -translate-y-6 flex-col items-center sm:-translate-y-8">
				<motion.h1
					aria-label="inkpath"
					className="flex items-center justify-center text-paper-ink"
					initial={reduce ? false : { opacity: 0, filter: 'blur(16px)', y: 10 }}
					animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
					transition={{ duration: 0.85, ease: EASE }}
				>
					<span ref={logoRef} className="inline-flex">
						<EnsoMark className={cn('size-28 sm:size-36', logoHidden && 'opacity-0')} />
					</span>
				</motion.h1>
				<motion.p
					className="mt-4 text-base text-paper-muted sm:mt-5 sm:text-xl"
					initial={reduce ? false : { opacity: 0, filter: 'blur(8px)', y: 4 }}
					animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
					transition={{ delay: 0.32, duration: 0.7, ease: EASE }}
				>
					<span className="sr-only">capture hand-drawn motion</span>
					<span aria-hidden="true" className="intro-tagline">
						<span>capture</span>
						<span className="intro-hand">
							<InkDrawing drawing={INTRO_HAND_DRAWING} mode="ink" autoplay />
						</span>
						<span>motion</span>
					</span>
				</motion.p>
			</div>
		</motion.div>
	)
}
