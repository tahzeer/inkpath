import { Button as UiButton } from '@ui-sdk/react/button'
import type { ComponentProps } from 'react'
import { cn } from '../styles/cn'

const BASE =
	'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-35 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0'

type ButtonVariant = 'default' | 'ghost'
type ButtonSize = 'md' | 'icon'

const VARIANTS: Record<ButtonVariant, string> = {
	default: 'bg-foreground text-surface hover:bg-foreground/90',
	ghost: 'text-foreground hover:bg-well',
}

const SIZES: Record<ButtonSize, string> = {
	md: 'h-9 px-3.5 text-sm',
	icon: 'size-8',
}

type ButtonProps = ComponentProps<typeof UiButton> & {
	variant?: ButtonVariant
	size?: ButtonSize
}

export function Button({ className, variant = 'ghost', size = 'md', ...props }: ButtonProps) {
	return <UiButton className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />
}
