import * as React from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'flex h-8 w-full rounded-md border border-[var(--c-hairline)] bg-[var(--c-canvas)] px-2.5 text-[13px] text-[var(--c-fg)] placeholder:text-[var(--c-fg-muted)] outline-none transition-colors focus:border-[var(--c-hairline-strong)] focus:ring-2 focus:ring-[var(--c-fg)]/10 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'flex min-h-[84px] w-full rounded-md border border-[var(--c-hairline)] bg-[var(--c-canvas)] px-3 py-2 text-[13px] text-[var(--c-fg)] placeholder:text-[var(--c-fg-muted)] outline-none transition-colors focus:border-[var(--c-hairline-strong)] focus:ring-2 focus:ring-[var(--c-fg)]/10 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('text-xs font-medium text-[var(--c-fg-secondary)]', className)} {...props} />
}
