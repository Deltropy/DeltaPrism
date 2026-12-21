import { ProductRoute } from '@/components/landing/product-route'

export default function ProductLayout({children}: {children:React.ReactNode}) {
  return <ProductRoute slug="deltaprism">{children}</ProductRoute>
}
