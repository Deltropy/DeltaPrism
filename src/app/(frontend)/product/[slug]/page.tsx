import { ProductRoute } from '@/components/landing/product-route'
import { builtIns } from '@/lib/products'
import { notFound } from 'next/navigation'

export default async function LandingPage({params}: {params:Promise<{slug:string}>}) {
  const {slug} = await params
  if (builtIns.includes(slug)) notFound()
  return <ProductRoute slug={slug}/>
}
