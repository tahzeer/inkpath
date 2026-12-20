import { MotionConfig } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { applyAndPersistTheme, readInitialTheme } from './adapters/storage'
import type { Theme } from './engine/types'
import { Intro, type IntroLogoRect } from './ui/intro/Intro'
import { LogoFlight } from './ui/intro/LogoFlight'
import { Studio } from './ui/studio/Studio'

type LogoPhase = 'intro' | 'flying' | 'header'

export default function App() {
	const [theme, setTheme] = useState<Theme>(readInitialTheme)
	const [introVisible, setIntroVisible] = useState(true)
	const [studioMounted, setStudioMounted] = useState(false)
	const [logoPhase, setLogoPhase] = useState<LogoPhase>('intro')
	const [flightFrom, setFlightFrom] = useState<IntroLogoRect | null>(null)

	const handleIntroLeaveStart = useCallback((rect: IntroLogoRect) => {
		setFlightFrom(rect)
		setLogoPhase('flying')
		setStudioMounted(true)
	}, [])

	const handleIntroDone = useCallback(() => {
		setIntroVisible(false)
		setStudioMounted(true)
		setLogoPhase((phase) => (phase === 'flying' ? phase : 'header'))
	}, [])

	const handleLogoArrive = useCallback(() => {
		setFlightFrom(null)
		setLogoPhase('header')
	}, [])

	useEffect(() => {
		applyAndPersistTheme(theme)
	}, [theme])

	return (
		<MotionConfig reducedMotion="user">
			<div className="relative h-dvh w-full overflow-hidden bg-paper text-paper-ink">
				{studioMounted ? (
					<Studio
						theme={theme}
						onToggleTheme={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
						logoVisible={logoPhase === 'header'}
					/>
				) : null}
				{introVisible ? (
					<Intro
						onDone={handleIntroDone}
						onLeaveStart={handleIntroLeaveStart}
						logoHidden={logoPhase !== 'intro'}
					/>
				) : null}
				{logoPhase === 'flying' && flightFrom ? (
					<LogoFlight from={flightFrom} onArrive={handleLogoArrive} />
				) : null}
			</div>
		</MotionConfig>
	)
}
