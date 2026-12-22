import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonStyles = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-fg)]/20 disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none',
  {
    variants: {
      variant: {
        default: 'bg-[var(--c-accent)] text-[var(--c-accent-fg)] hover:opacity-90 shadow-xs',
        primary: 'bg-[var(--c-accent)] text-[var(--c-accent-fg)] hover:opacity-90 shadow-xs',
        secondary:
          'bg-[var(--c-card)] text-[var(--c-fg)] border border-[var(--c-hairline)] hover:border-[var(--c-hairline-strong)] hover:bg-[var(--c-elevated)]',
        outline:
          'bg-[var(--c-card)] text-[var(--c-fg)] border border-[var(--c-hairline)] hover:border-[var(--c-hairline-strong)] hover:bg-[var(--c-elevated)]',
        ghost:
          'text-[var(--c-fg-secondary)] hover:text-[var(--c-fg)] hover:bg-[var(--c-muted)]/70',
        destructive:
          'bg-[var(--c-danger)]/10 text-[var(--c-danger)] border border-[var(--c-danger)]/25 hover:bg-[var(--c-danger)]/18',
      },
      size: {
        sm: 'h-7 px-2.5 text-xs',
        default: 'h-8 px-3 text-[13px]',
        lg: 'h-9 px-4 text-sm',
        icon: 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonStyles> {
  asChild?: boolean
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonStyles({ variant, size }), className)} {...props} />
}
