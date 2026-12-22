import React from 'react'
import { redirect } from 'next/navigation'
import { getConsoleSession } from '@/lib/console-auth'
import { ConsoleShell } from '@/components/console/console-shell'

export default async function ConsoleWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const session = await getConsoleSession()
  if (!session) redirect('/console/login')
  return <ConsoleShell user={session.user}>{children}</ConsoleShell>
}
