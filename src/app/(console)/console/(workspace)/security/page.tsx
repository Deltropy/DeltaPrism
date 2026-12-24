import { redirect } from 'next/navigation'
import { getConsoleSession } from '@/lib/console-auth'
import { isAdminUser } from '@/lib/access'
import { SecurityCenter } from '@/components/console/security/center'

export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){
  const session=await getConsoleSession()
  if(!session || !isAdminUser(session.user))redirect('/console')
  const {tab}=await searchParams
  return <SecurityCenter email={session.user.email} initial={tab==='tokens'||tab==='audit'?tab:'factor'}/>
}
