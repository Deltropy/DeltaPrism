import { ResetForm } from '@/components/console/security/reset-form'
import { SiteProvider } from '@/components/theme-provider'
import { ConsoleShell } from '@/components/console/console-shell'
import { getConsoleSession } from '@/lib/console-auth'
import { BULK_COLLECTIONS } from '@/lib/bulk'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import config from '@payload-config'
import { RootPage, generatePageMetadata } from '@payloadcms/next/views'
import { importMap } from '../importMap.js'

type Args = {
  params: Promise<{ segments: string[] }>
  searchParams: Promise<{ [key: string]: string | string[] }>
}

export const generateMetadata = ({ params, searchParams }: Args): Promise<Metadata> =>
  generatePageMetadata({ config, params, searchParams })

export default async function Page({ params, searchParams }: Args) {
  const {segments}=await params
  if(!segments?.length) redirect('/console/library')
  if(segments[0]==='login') redirect('/console/login')
  const [section,slug,record]=segments
  if(section==='reset' && slug)return <SiteProvider><div className="dp-console-root"><ResetForm token={slug}/></div></SiteProvider>
  if(['create-first-user','forgot','reset','logout','verify'].includes(section))
    return RootPage({config,params,searchParams,importMap})
  const session=await getConsoleSession()
  if(!session)redirect('/console/login')
  const listing=section==='collections' && BULK_COLLECTIONS.some(key=>key===slug)
  if((listing || (section==='collections' && slug==='landing-releases')) && !record)redirect('/console/library/'+slug)
  const form=await RootPage({config,params,searchParams,importMap})
  return <SiteProvider><div className="dp-console-root">
    <ConsoleShell user={session.user}>
      <div className="console-form">{form}</div>
    </ConsoleShell>
  </div></SiteProvider>
}
