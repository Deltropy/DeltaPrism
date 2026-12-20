'use client'

import { useSite } from '@/components/theme-provider'
import { CustomSections } from '@/components/custom-sections'
import { ArgusHero } from '@/components/argus/argus-hero'
import { ArgusScanDemo } from '@/components/argus/argus-scan-demo'
import { ArgusEvidence } from '@/components/argus/argus-evidence'
import { ArgusQuickstart } from '@/components/argus/argus-quickstart'

export default function ArgusPage() {
  const { locale } = useSite()
  const zh = locale.startsWith('zh')

  return (
    <>
      <ArgusHero zh={zh} />
      <main className="overflow-x-clip">
        <CustomSections target="argus" />
        <ArgusScanDemo zh={zh} />
        <ArgusEvidence zh={zh} />
        <ArgusQuickstart zh={zh} />
      </main>
    </>
  )
}
