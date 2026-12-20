import {
	FileSvg,
	GithubLogo,
	Info,
	LockSimple,
	Moon,
	PlugsConnected,
	Robot,
	Star,
	Sun,
	TextAlignJustify,
	WaveSine,
	X,
} from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '@ui-sdk/react/dialog'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@ui-sdk/react/popover'
import type { Theme } from '../../engine/types'
import { GITHUB_REPO_URL } from '../../services/config'
import { fetchRepoStars, getCachedRepoStars } from '../../services/github'
import { EnsoMark } from '../primitives/EnsoMark'
import { cn } from '../styles/cn'

const QUIET_BUTTON =
	'group relative inline-flex h-9 w-8 items-center justify-center rounded-lg text-paper-muted transition-colors duration-150 hover:text-paper-ink data-open:text-paper-ink sm:w-9'

function McpButton() {
	return (
		<Popover>
			<PopoverTrigger aria-label="MCP server" className={QUIET_BUTTON}>
				<PlugsConnected className="size-4" aria-hidden="true" />
			</PopoverTrigger>
			<PopoverContent
				side="bottom"
				align="end"
				sideOffset={10}
				collisionPadding={12}
				className="w-44 rounded-lg bg-surface p-3 text-foreground shadow-card ring-1 ring-line outline-none"
			>
				<PopoverTitle className="text-note leading-none font-medium text-foreground">
					MCP server
				</PopoverTitle>
				<p className="mt-1.5 text-note text-muted">Coming soon</p>
			</PopoverContent>
		</Popover>
	)
}

const INFO_OUTPUTS = [
	{
		label: 'Copy SVG',
		detail: 'Static SVG, no motion.',
		icon: <FileSvg className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />,
	},
	{
		label: 'Copy motion data',
		detail: 'Raw paths, ink and timing.',
		icon: <WaveSine className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />,
	},
	{
		label: 'Copy prompt',
		detail: 'Full brief for a coding agent.',
		icon: <Robot className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />,
	},
]

function GuideButton({
	label,
	pressed,
	onToggle,
	vertical = false,
}: {
	label: string
	pressed: boolean
	onToggle: () => void
	vertical?: boolean
}) {
	return (
		<button
			type="button"
			aria-label={label}
			aria-pressed={pressed}
			onClick={onToggle}
			className={cn(QUIET_BUTTON, pressed && 'bg-paper-line text-paper-ink')}
		>
			<TextAlignJustify
				className={cn('size-4', vertical && 'rotate-90')}
				aria-hidden="true"
			/>
		</button>
	)
}

function InfoButton() {
	return (
		<Dialog>
			<DialogTrigger aria-label="How Inkpath works" className={QUIET_BUTTON}>
				<Info className="size-4" aria-hidden="true" />
			</DialogTrigger>
			<DialogBackdrop className="fixed inset-0 z-40 bg-black/65" />
			<DialogContent className="info-dialog fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-surface p-5 text-foreground shadow-card ring-1 ring-line outline-none sm:p-7">
				<div className="flex items-start justify-between gap-3 sm:gap-4">
					<div className="flex items-center gap-2.5 sm:gap-3">
						<span
							aria-hidden="true"
							className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-well text-foreground"
						>
							<EnsoMark className="size-5" />
						</span>
						<DialogTitle className="text-base leading-none font-medium text-foreground sm:text-lg">
							How Inkpath works
						</DialogTitle>
					</div>
					<DialogClose
						aria-label="Close"
						className="group relative inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-well hover:text-foreground"
					>
						<X className="size-4" aria-hidden="true" />
					</DialogClose>
				</div>

				<DialogDescription className="mt-4 max-w-lede text-sm leading-relaxed text-muted">
					Draw a stroke by hand, watch it write itself again, then copy the finished SVG or a
					self-contained brief for your coding agent.
				</DialogDescription>

				<ol className="mt-6 divide-y divide-line border-y border-line">
					<li className="info-step py-3.5 sm:py-4">
						<span className="text-micro tabular-nums text-muted">01</span>
						<h2 className="text-sm font-medium text-foreground">Draw</h2>
						<p className="col-start-2 mt-1 text-note leading-relaxed text-muted sm:col-start-3 sm:mt-0">
							Draw with any of the five nibs; the dock sets ink, color and width. Paste an image
							to trace over it, unlock it in the chip to move, resize or fade it, then lock it to
							draw.
						</p>
					</li>
					<li className="info-step py-3.5 sm:py-4">
						<span className="text-micro tabular-nums text-muted">02</span>
						<h2 className="text-sm font-medium text-foreground">Watch it back</h2>
						<p className="col-start-2 mt-1 text-note leading-relaxed text-muted sm:col-start-3 sm:mt-0">
							Press play to watch the strokes write themselves again in order, at the recorded
							speed and pressure.
						</p>
					</li>
					<li className="info-step py-3.5 sm:py-4">
						<span className="text-micro tabular-nums text-muted">03</span>
						<h2 className="text-sm font-medium text-foreground">Hand it off</h2>
						<ul className="col-start-2 mt-2 space-y-1.5 sm:col-start-3 sm:mt-0.5">
							{INFO_OUTPUTS.map((output) => (
								<li key={output.label} className="flex items-start gap-2.5">
									{output.icon}
									<p className="text-note leading-relaxed text-muted">
										<span className="font-medium text-foreground">{output.label}</span>:{' '}
										{output.detail}
									</p>
								</li>
							))}
						</ul>
					</li>
				</ol>

				<p className="mt-4 flex items-center gap-2 text-micro text-muted sm:mt-5">
					<LockSimple className="size-3.5 shrink-0" aria-hidden="true" />
					Everything runs in this browser. Nothing is uploaded.
				</p>
			</DialogContent>
		</Dialog>
	)
}

function GitHubStarLink() {
	const [stars, setStars] = useState(getCachedRepoStars)

	useEffect(() => {
		const controller = new AbortController()
		void fetchRepoStars(controller.signal).then((count) => {
			if (count !== null) setStars(count)
		})
		return () => controller.abort()
	}, [])

	return (
		<a
			href={GITHUB_REPO_URL}
			target="_blank"
			rel="noreferrer"
			aria-label={`GitHub repository, ${stars} star${stars === 1 ? '' : 's'}`}
			className="group inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-paper-muted transition-colors duration-150 hover:text-paper-ink"
		>
			<GithubLogo className="size-4" aria-hidden="true" />
			<span className="inline-flex items-center gap-1">
				<Star weight="fill" className="size-3" aria-hidden="true" />
				<span className="text-note tabular-nums">{stars}</span>
			</span>
		</a>
	)
}

export function TopChrome({
	theme,
	onToggleTheme,
	guides,
	verticalGuides,
	logoVisible,
	onToggleGuides,
	onToggleVerticalGuides,
}: {
	theme: Theme
	onToggleTheme: () => void
	guides: boolean
	verticalGuides: boolean
	logoVisible: boolean
	onToggleGuides: () => void
	onToggleVerticalGuides: () => void
}) {
	return (
		<header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between py-3 pr-3 pl-5 sm:py-4 sm:pr-4 sm:pl-6">
			<div className="pointer-events-auto flex items-center gap-2 sm:gap-4">
				<span
					role="img"
					aria-label="inkpath"
					data-top-logo
					className={cn('inline-flex text-paper-ink', logoVisible ? 'visible' : 'invisible')}
				>
					<EnsoMark className="size-9" />
				</span>
				<GitHubStarLink />
			</div>

			<nav aria-label="Utilities" className="pointer-events-auto flex items-center gap-0 sm:gap-0.5">
				<InfoButton />
				<McpButton />
				<GuideButton label="Horizontal guides" pressed={guides} onToggle={onToggleGuides} />
				<GuideButton
					label="Vertical guides"
					pressed={verticalGuides}
					onToggle={onToggleVerticalGuides}
					vertical
				/>
				<button
					type="button"
					aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
					onClick={onToggleTheme}
					className={QUIET_BUTTON}
				>
					{theme === 'dark' ? (
						<Sun className="size-4" aria-hidden="true" />
					) : (
						<Moon className="size-4" aria-hidden="true" />
					)}
				</button>
			</nav>
		</header>
	)
}
