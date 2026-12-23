import type { Payload } from 'payload'

type AvatarProps = {
  payload?: Payload
  user?: {
    id?: number | string
    name?: string | null
    email?: string | null
  } | null
}

export async function AdminUserAvatar({ payload, user }: AvatarProps) {
  let avatarUrl: string | null = null
  let displayName = user?.name?.trim() || user?.email?.split('@')[0] || 'U'

  if (payload && user?.id) {
    try {
      const res = await payload.find({
        collection: 'members',
        where: { account: { equals: user.id } },
        depth: 1,
        limit: 1,
        overrideAccess: true,
      })
      const member = res.docs[0]
      if (member) {
        if (member.name?.trim()) displayName = member.name.trim()
        if (member.avatar && typeof member.avatar === 'object' && typeof member.avatar.url === 'string' && member.avatar.url) {
          avatarUrl = member.avatar.url
        }
      }
    } catch {
      // Fallback to initial badge when member lookup is unavailable
    }
  }

  if (avatarUrl) {
    return (
      <span className="dp-admin-avatar" title={displayName}>
        <img src={avatarUrl} alt={displayName} width={28} height={28} />
      </span>
    )
  }

  const initial = Array.from(displayName)[0]?.toUpperCase() || 'U'
  return (
    <span className="dp-admin-avatar dp-admin-avatar--fallback" title={displayName} aria-label={displayName}>
      {initial}
    </span>
  )
}
