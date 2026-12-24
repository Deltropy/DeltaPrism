import { describe, expect, it, vi } from 'vitest'
import type { Payload } from 'payload'
import { canRunBulk, executeBulkOperation } from '@/lib/bulk'

describe('bulk operations', () => {
  it('enforces admin vs staff permissions per collection', () => {
    expect(canRunBulk({ role: 'editor' }, 'posts')).toBe(true)
    expect(canRunBulk({ role: 'editor' }, 'users')).toBe(false)
    expect(canRunBulk({ role: 'editor' }, 'members')).toBe(false)
    expect(canRunBulk({ role: 'admin' }, 'users')).toBe(true)
    expect(canRunBulk({ role: 'member' }, 'posts')).toBe(false)
  })

  it('supports adding and replacing post authors and tags in bulk', async () => {
    const update = vi.fn().mockResolvedValue({ id: 1 })
    const findByID = vi.fn().mockResolvedValue({
      id: 1,
      authors: [{ id: 10 }],
      tags: ['RAG'],
      _status: 'published',
      publishedAt: '2026-12-01T00:00:00.000Z',
    })
    const payload = { findByID, update } as unknown as Payload

    const res = await executeBulkOperation(
      payload,
      { role: 'admin', id: 1 },
      {
        collection: 'posts',
        action: 'update',
        ids: [1, 2],
        data: { addAuthors: [20], addTags: ['DeltaPrism'] },
      },
    )

    expect(res.succeeded).toBe(2)
    expect(res.errors).toHaveLength(0)
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'posts',
        id: 1,
        data: expect.objectContaining({
          authors: [10, 20],
          tags: ['RAG', 'DeltaPrism'],
        }),
      }),
    )
  })

  it('refuses bulk user deletion and protects self role changes', async () => {
    const update = vi.fn().mockResolvedValue({ id: 2 })
    const payload = { update } as unknown as Payload

    await expect(
      executeBulkOperation(payload, { role: 'admin', id: 1 }, { collection: 'users', action: 'delete', ids: [2] }),
    ).rejects.toThrow('not permitted')

    const res = await executeBulkOperation(
      payload,
      { role: 'admin', id: 1 },
      { collection: 'users', action: 'update', ids: [1, 2], data: { role: 'editor' } },
    )
    expect(res.skipped).toBe(1)
    expect(res.succeeded).toBe(1)
  })
})

it('changes only selected moment flags once and skips self approval changes',async()=>{
  const update=vi.fn().mockResolvedValue({})
  const client={update} as unknown as Payload
  const user={role:'admin',id:1}
  await executeBulkOperation(client,user,{collection:'moments',action:'update',ids:[2,2],data:{pinned:false}})
  expect(update).toHaveBeenCalledTimes(1)
  expect(update).toHaveBeenCalledWith(expect.objectContaining({id:2,data:{pinned:false}}))
  const result=await executeBulkOperation(client,user,{collection:'users',action:'update',ids:[1],data:{approvalStatus:'rejected'}})
  expect(result.skipped).toBe(1)
  expect(update).toHaveBeenCalledTimes(1)
})

it('unpublishes the live record when explicitly changing status to draft',async()=>{
  const update=vi.fn()
  const client={update,findByID:vi.fn().mockResolvedValue({_status:'published'})} as unknown as Payload
  for(const collection of ['posts','pages','studies'] as const){
    await executeBulkOperation(client,{role:'editor'},{collection,action:'update',ids:[2],data:{status:'draft'}})
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({collection,draft:false,data:{_status:'draft'}}))
  }
})
