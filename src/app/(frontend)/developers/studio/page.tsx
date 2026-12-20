import { Guide } from '../guide'
import { readPresetGuide } from '@/lib/preset-pages'

export default async function Page() {
  const { page, authors, author, extraDocs } = await readPresetGuide('studio')
  return <Guide page={page} authors={authors} author={author} extraDocs={extraDocs} />
}
