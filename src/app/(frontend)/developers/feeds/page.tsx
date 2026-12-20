import { Guide } from '../guide'
import { readPresetGuide, withFeedsOrigin } from '@/lib/preset-pages'
import { settings } from '@/lib/public-content'
import { siteUrl } from '@/lib/preset'

export default async function Page() {
  const [{ page, authors, author, extraDocs }, site] = await Promise.all([readPresetGuide('feeds'), settings()])
  return <Guide page={withFeedsOrigin(page, siteUrl(site))} authors={authors} author={author} extraDocs={extraDocs} />
}
