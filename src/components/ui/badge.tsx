import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeStyles = cva(
  'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium border tracking-tight',
  {
    variants: {
      variant: {
        default: 'border-[var(--c-shifted)]/25 bg-[var(--c-shifted)]/10 text-[var(--c-shifted)]',
        secondary: 'border-[var(--c-hairline)] bg-[var(--c-muted)]/60 text-[var(--c-fg-secondary)]',
        outline: 'border-[var(--c-hairline)] bg-transparent text-[var(--c-fg-muted)]',
        success: 'border-[var(--c-reused)]/25 bg-[var(--c-reused)]/10 text-[var(--c-reused)]',
        warning: 'border-[var(--c-inserted)]/25 bg-[var(--c-inserted)]/10 text-[var(--c-inserted)]',
        destructive: 'border-[var(--c-danger)]/25 bg-[var(--c-danger)]/10 text-[var(--c-danger)]',
      },
    },
    defaultVariants: {
      variant: 'secondary',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeStyles> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeStyles({ variant }), className)} {...props} />
}
