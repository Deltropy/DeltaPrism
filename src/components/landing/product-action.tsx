import { isAdminLink } from '@/lib/admin-links'
import { useOptions } from '@/components/site-options'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { ProductAction } from './product-types'

export function ActionLink({ action, solid }: { action: ProductAction; solid?: boolean }) {
  const { s } = useOptions()
  if (s.hideAdminEntry && isAdminLink(action.href)) return null
  const className = solid
    ? 'inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--ink)] px-6 py-2.5 text-sm font-medium text-[var(--surface)] hover:opacity-80'
    : 'inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[var(--line)] px-6 py-2.5 text-sm font-medium hover:bg-[var(--panel)]'
  const inner = (
    <>
      <span>{action.label}</span>
      {action.external ? <ArrowUpRight className="h-4 w-4" aria-hidden="true" /> : null}
    </>
  )
  if (action.external) {
    return (
      <a href={action.href} target="_blank" rel="noopener noreferrer" className={className}>
        {inner}
      </a>
    )
  }
  return (
    <Link href={action.href} className={className}>
      {inner}
    </Link>
  )
}
