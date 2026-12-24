import { getConsoleSession } from '@/lib/console-auth'
import { isAdminUser } from '@/lib/access'
import { redirect } from 'next/navigation'
import { Newsletter } from '@/components/console/newsletter/newsletter'

export default async function NewsletterPage(){
  if(!isAdminUser((await getConsoleSession())?.user))redirect('/console')
  return <Newsletter/>
}
