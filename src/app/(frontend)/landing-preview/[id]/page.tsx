import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { isAdminUser } from '@/lib/access'
import { cms } from '@/lib/public-content'
import { lookup,catalog } from '@/lib/landing/releases'
import { IndependentLanding } from '@/components/landing/independent'

export const metadata={robots:{index:false,follow:false}}
export default async function Preview({params}:{params:Promise<{id:string}>}){
  const {id}=await params
  const client=await cms()
  if(!client || !/^[1-9]\d{0,9}$/.test(id) || Number(id)>2147483647) notFound()
  const {user}=await client.auth({headers:await headers()})
  if(user?.collection!=='users'||!isAdminUser(user)) notFound()
  const release=await lookup(client,Number(id))
  if(!release) notFound()
  const product=(await catalog(client)).find(p=>p.slug===release.slug && String(p.id||p.slug)===release.productId)
  if(!product) notFound()
  return <>
    <a className="fixed bottom-4 right-4 z-50 rounded-full bg-blue-700 px-5 py-3 text-white" href="/admin/collections/landing-releases">
      ← 预览 / Preview · {product.name} {release.version}
    </a>
    <IndependentLanding release={release} product={product} preview/>
  </>
}
