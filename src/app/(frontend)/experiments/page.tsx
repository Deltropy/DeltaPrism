import React from 'react'
import { publicStudies } from '@/lib/public-studies'
import { HubView } from '@/components/studies/hub-view'

export default async function ExperimentsPage() {
  const studies = await publicStudies()
  return <HubView studies={studies} />
}
