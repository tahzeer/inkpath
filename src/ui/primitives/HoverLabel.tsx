import type { ReactNode } from 'react'

const SIDE_CLASS = {
	left: 'right-full top-1/2 mr-3 -translate-y-1/2',
	top: 'bottom-full left-1/2 mb-4 -translate-x-1/2',
	bottom: 'top-full left-1/2 mt-4 -translate-x-1/2',
} as const

export function HoverLabel({
	children,
	side = 'left',
}: {
	children: ReactNode
	side?: keyof typeof SIDE_CLASS
}) {
	return (
		<span
			aria-hidden="true"
			className={`pointer-events-none absolute z-10 rounded-lg bg-surface px-2.5 py-1 text-micro leading-none whitespace-nowrap text-muted opacity-0 shadow-card ring-1 ring-line transition-opacity duration-150 group-hover:opacity-100 group-data-open:opacity-0 ${SIDE_CLASS[side]}`}
		>
			{children}
		</span>
	)
}
