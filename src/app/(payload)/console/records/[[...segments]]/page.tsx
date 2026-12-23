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
  return RootPage({ config, params, searchParams, importMap })
}
