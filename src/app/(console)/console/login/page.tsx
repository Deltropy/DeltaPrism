import React from 'react'
import { redirect } from 'next/navigation'
import { getConsoleSession } from '@/lib/console-auth'
import { settings } from '@/lib/public-content'
import { ConsoleLogin } from '@/components/console/console-login'

export default async function ConsoleLoginPage() {
  const session = await getConsoleSession()
  if (session) redirect('/console')

  const site = await settings()
  return (
    <ConsoleLogin
      registrationOpen={Boolean(site.allowMemberRegistration)}
      requireInvite={Boolean(site.requireRegistrationInvite)}
      requireApproval={Boolean(site.requireRegistrationApproval)}
    />
  )
}
