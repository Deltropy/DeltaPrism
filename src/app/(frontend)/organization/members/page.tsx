import { members } from '@/lib/public-content'
import { Directory } from './directory'

export default async function MembersPage() {
  const people = await members()
  return <Directory people={people} />
}
