import React from 'react'
import { notFound } from 'next/navigation'
import { publicStudy } from '@/lib/public-studies'
import { StudyViewer } from '@/components/studies/study-viewer'

export default async function StudyPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const study = await publicStudy(slug)
  if (!study) notFound()
  return <StudyViewer study={study} authors={study.authors} author={study.author} />
}
