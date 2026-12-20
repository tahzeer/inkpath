import { motion } from 'motion/react'
import { useState } from 'react'
import { EnsoMark } from '../primitives/EnsoMark'
import type { IntroLogoRect } from './Intro'

const FLIGHT_MS = 430
const EASE = [0.22, 1, 0.36, 1] as const

function fallbackTopLogoRect(): IntroLogoRect {
	const desktop = window.innerWidth >= 640
	return { left: desktop ? 24 : 20, top: desktop ? 16 : 12, width: 36, height: 36 }
}

function measureTopLogo(): IntroLogoRect {
	const element = document.querySelector<HTMLElement>('[data-top-logo]')
	const rect = element?.getBoundingClientRect()
	if (rect && rect.width > 0 && rect.height > 0) {
		return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
	}
	return fallbackTopLogoRect()
}

export function LogoFlight({ from, onArrive }: { from: IntroLogoRect; onArrive: () => void }) {
	const [to] = useState<IntroLogoRect>(measureTopLogo)

	return (
		<motion.div
			aria-hidden="true"
			className="pointer-events-none fixed origin-top-left text-paper-ink"
			style={{
				left: from.left,
				top: from.top,
				width: from.width,
				height: from.height,
				zIndex: 70,
			}}
			initial={{ x: 0, y: 0, scale: 1 }}
			animate={{ x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width }}
			transition={{ duration: FLIGHT_MS / 1000, ease: EASE }}
			onAnimationComplete={onArrive}
		>
			<EnsoMark className="size-full" />
		</motion.div>
	)
}
