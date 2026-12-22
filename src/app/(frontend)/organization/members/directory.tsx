'use client'

import { useSite } from '@/components/theme-provider'
import type { members } from '@/lib/public-content'

export function Directory({
  people,
}: {
  people: Awaited<ReturnType<typeof members>>
}) {
  const zh = useSite().locale.startsWith('zh')
  return <main className="mx-auto min-h-[70svh] max-w-6xl px-6 py-20">
    <h1 className="dp-display mb-16 text-6xl">{zh ? '成员' : 'Members'}</h1>
    {!people.length && <p>{zh ? '暂无公开成员。' : 'No public profiles yet.'}</p>}
    <div className="grid gap-x-14 gap-y-10 md:grid-cols-2">
      {people.map(person => <article id={'member-'+person.id} key={person.id}
        className="flex scroll-mt-24 gap-5 border-t border-[var(--line)] pt-7 target:border-[var(--accent)]">
        {person.photo && <img src={person.photo} alt="" className="size-20 rounded-full object-cover"/>}
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h2 className="text-2xl">{person.name}</h2>
          <p className="mt-1 text-[var(--dim)]">{person.position}</p>
          <p className="my-4 whitespace-pre-line leading-7">{person.bio}</p>
          {person.website && <a className="text-[var(--accent)]" href={person.website}>{zh ? '个人主页' : 'Website'} ↗</a>}
        </div>
      </article>)}
    </div>
  </main>
}
