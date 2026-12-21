import { notFound } from 'next/navigation'
import { IndependentLanding } from './independent'
import { activeRelease } from '@/lib/landing/releases'
import { cms, settings } from '@/lib/public-content'
import { demo } from '@/lib/preset'
import { liveProducts } from '@/lib/products'
import { Landing } from './product-landing'

export async function ProductRoute({slug, children}: {slug:string; children?:React.ReactNode}) {
  const product = liveProducts(await settings(), demo).find(item => item.slug === slug)
  if (!product) notFound()
  const fallback=product.scenes?.length===1 && product.scenes[0].kind==='native' ? children : <Landing product={product} preset={demo}>{children}</Landing>
  const client=await cms()
  const release=client && await activeRelease(client,product)
  return release ? <IndependentLanding key={release.id} release={release} product={product}>{fallback}</IndependentLanding> : fallback
}
