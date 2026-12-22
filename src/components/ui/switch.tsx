'use client'

import * as React from 'react'
import * as SwitchPrimitive from '@radix-ui/react-switch'
import { cn } from '@/lib/utils'

export function Switch({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-[var(--c-hairline-strong)] bg-[var(--c-muted)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-fg)]/20 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-transparent data-[state=checked]:bg-[var(--c-accent)]',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block size-3.5 translate-x-0.5 rounded-full bg-[var(--c-card)] shadow-xs transition-transform data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-[var(--c-accent-fg)]" />
    </SwitchPrimitive.Root>
  )
}
