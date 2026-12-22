import { notFound } from 'next/navigation'
import { PostEditor } from '@/components/console/post-editor'

export const dynamic = 'force-dynamic'

export default async function ConsoleEditPostPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const postId = Number(id)
  if (!Number.isInteger(postId) || postId <= 0) {
    notFound()
  }
  return <PostEditor postId={postId} />
}
