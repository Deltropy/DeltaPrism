import { getConsoleSession } from '@/lib/console-auth'
import { isAdminUser } from '@/lib/access'
import { RecordLibrary } from '@/components/console/record-library'

export default async function LibraryPage(){
  const session=await getConsoleSession()
  return <RecordLibrary admin={isAdminUser(session?.user)}/>
}
