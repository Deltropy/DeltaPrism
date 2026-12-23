'use client'
import { OptionSelect, Option, useConfirm } from './controls'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ExternalLink,
  Mail,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type SubscriberRow = {
  id: number
  email: string
  locale?: string | null
  active?: boolean | null
  frequency?: string | null
  categories?: string[] | null
  createdAt?: string
}

type UserRow = {
  id: number
  email: string
  name?: string | null
  role?: 'admin' | 'editor' | 'member'
  approvalStatus?: 'pending' | 'approved' | 'rejected'
  createdAt?: string
}

type MemberRow = {
  id: number
  name: string
  position: string
  bio: string
  website: string
  listed: boolean
  photo: string | null
}

type MailTarget = { id: number; email: string }

export function AudienceManager() {
  const { locale } = useSite()
  const confirmDelete = useConfirm()
  const zh = locale.startsWith('zh')
  const [isAdmin, setIsAdmin] = useState(false)
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([])
  const [users, setUsers] = useState<UserRow[]>([])
  const [members, setMembers] = useState<MemberRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [selectedSubs, setSelectedSubs] = useState<Set<number>>(new Set())
  const [selectedUsers, setSelectedUsers] = useState<Set<number>>(new Set())

  // Manual Email Dialog state
  const [mailOpen, setMailOpen] = useState(false)
  const [mailGroup, setMailGroup] = useState<'subscribers' | 'users'>('subscribers')
  const [mailAll, setMailAll] = useState(false)
  const [mailSubject, setMailSubject] = useState('')
  const [mailBody, setMailBody] = useState('')
  const [mailTargets, setMailTargets] = useState<MailTarget[] | null>(null)
  const [mailBusy, setMailBusy] = useState(false)
  const [mailResult, setMailResult] = useState<string | null>(null)
  const [mailError, setMailError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/console/audience', { cache: 'no-store' })
      if (!res.ok) throw new Error(zh ? '加载受众与团队数据失败' : 'Failed to load audience data')
      const data = (await res.json()) as {
        isAdmin?: boolean
        subscribers?: SubscriberRow[]
        users?: UserRow[]
        members?: MemberRow[]
      }
      setIsAdmin(Boolean(data.isAdmin))
      setSubscribers(data.subscribers || [])
      setUsers(data.users || [])
      setMembers(data.members || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '加载失败' : 'Load failed')
    } finally {
      setLoading(false)
    }
  }, [zh])

  useEffect(() => {
    void load()
  }, [load])

  const q = search.trim().toLowerCase()
  const filteredSubscribers = useMemo(
    () => subscribers.filter((s) => !q || s.email.toLowerCase().includes(q)),
    [subscribers, q],
  )
  const filteredUsers = useMemo(
    () => users.filter((u) => !q || `${u.name || ''} ${u.email}`.toLowerCase().includes(q)),
    [users, q],
  )
  const filteredMembers = useMemo(
    () => members.filter((m) => !q || `${m.name} ${m.position} ${m.bio}`.toLowerCase().includes(q)),
    [members, q],
  )

  const pendingCount = useMemo(() => users.filter((u) => u.approvalStatus === 'pending').length, [users])

  async function patchAudience(payload: Record<string, unknown>, okMsg: string) {
    setError(null)
    setNotice(null)
    try {
      const res = await fetch('/api/console/audience', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(data?.error || (zh ? '操作失败' : 'Update failed'))
      setNotice(okMsg)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '操作失败' : 'Update failed')
    }
  }

  async function deleteSubscriber(sub: SubscriberRow) {
    const ok = await confirmDelete(zh ? `确认移除订阅邮箱 ${sub.email}？` : `Remove subscriber ${sub.email}?`)
    if (!ok) return
    setError(null)
    try {
      const res = await fetch('/api/console/audience', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'subscriber', id: sub.id }),
      })
      if (!res.ok) throw new Error(zh ? '删除失败' : 'Delete failed')
      setSubscribers((prev) => prev.filter((item) => item.id !== sub.id))
      setSelectedSubs((prev) => {
        const next = new Set(prev)
        next.delete(sub.id)
        return next
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '删除失败' : 'Delete failed')
    }
  }

  function openMailDialog(group: 'subscribers' | 'users', sendAll: boolean) {
    setMailGroup(group)
    setMailAll(sendAll)
    setMailTargets(null)
    setMailError(null)
    setMailResult(null)
    setMailOpen(true)
  }

  async function previewRecipients() {
    setMailBusy(true)
    setMailError(null)
    setMailResult(null)
    const ids = Array.from(mailGroup === 'subscribers' ? selectedSubs : selectedUsers)
    try {
      const res = await fetch('/api/admin/mail', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-admin-mail': '1' },
        body: JSON.stringify({
          action: 'preview',
          group: mailGroup,
          all: mailAll || ids.length === 0,
          ids: mailAll || ids.length === 0 ? undefined : ids,
        }),
      })
      const data = (await res.json().catch(() => null)) as { targets?: MailTarget[]; error?: string } | null
      if (!res.ok) throw new Error(data?.error || (zh ? '预览收件人失败' : 'Failed to preview recipients'))
      setMailTargets(data?.targets || [])
    } catch (err) {
      setMailError(err instanceof Error ? err.message : zh ? '预览失败' : 'Preview failed')
    } finally {
      setMailBusy(false)
    }
  }

  async function sendManualMail() {
    if (!mailTargets?.length) return
    if (!mailSubject.trim() || !mailBody.trim()) {
      setMailError(zh ? '请填写邮件主题与正文' : 'Please enter both subject and body')
      return
    }
    setMailBusy(true)
    setMailError(null)
    let accepted = 0
    let skipped = 0
    let failed = 0

    try {
      for (let i = 0; i < mailTargets.length; i += 5) {
        const batch = mailTargets.slice(i, i + 5)
        setMailResult(
          zh
            ? `正在发送 (${Math.min(i + batch.length, mailTargets.length)}/${mailTargets.length})...`
            : `Sending (${Math.min(i + batch.length, mailTargets.length)}/${mailTargets.length})...`,
        )
        const res = await fetch('/api/admin/mail', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-admin-mail': '1' },
          body: JSON.stringify({
            action: 'send',
            group: mailGroup,
            targets: batch,
            subject: mailSubject.trim(),
            body: mailBody.trim(),
          }),
        })
        const data = (await res.json().catch(() => null)) as {
          accepted?: number
          skipped?: number
          failed?: unknown[]
          error?: string
        } | null
        if (!res.ok) throw new Error(data?.error || (zh ? '发送失败' : 'Send failed'))
        accepted += data?.accepted || 0
        skipped += data?.skipped || 0
        failed += Array.isArray(data?.failed) ? data.failed.length : 0
      }
      setMailResult(
        zh
          ? `发送完成：成功 ${accepted}，跳过 ${skipped}，失败 ${failed}`
          : `Complete: ${accepted} sent, ${skipped} skipped, ${failed} failed`,
      )
      setMailSubject('')
      setMailBody('')
      setMailTargets(null)
    } catch (err) {
      setMailError(err instanceof Error ? err.message : zh ? '发送失败' : 'Send failed')
    } finally {
      setMailBusy(false)
    }
  }

  function toggleSet(setter: React.Dispatch<React.SetStateAction<Set<number>>>, id: number) {
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[var(--c-fg)]">
            {zh ? '受众与团队' : 'Audience & Team'}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--c-fg-muted)]">
            {zh
              ? '管理邮件订阅者、审批成员注册申请、群发通知邮件并维护公开团队名录。'
              : 'Manage newsletter subscribers, approve member registrations, send batch emails, and curate the team directory.'}
          </p>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={zh ? '搜索邮箱、姓名或职务...' : 'Filter email, name, or role...'}
            className="pl-9"
          />
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <Tabs defaultValue="subscribers">
        <TabsList>
          <TabsTrigger value="subscribers">
            <Mail className="h-3.5 w-3.5" />
            <span>{zh ? '邮件订阅者' : 'Subscribers'}</span>
            <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px]">
              {subscribers.length}
            </Badge>
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="users">
              <UserCheck className="h-3.5 w-3.5" />
              <span>{zh ? '账号与审批' : 'Users & Approvals'}</span>
              {pendingCount > 0 ? (
                <Badge variant="warning" className="ml-1 px-1.5 py-0 text-[10px]">
                  {pendingCount}
                </Badge>
              ) : (
                <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px]">
                  {users.length}
                </Badge>
              )}
            </TabsTrigger>
          )}
          <TabsTrigger value="members">
            <Users className="h-3.5 w-3.5" />
            <span>{zh ? '公开成员名录' : 'Team Directory'}</span>
            <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px]">
              {members.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* SUBSCRIBERS TAB */}
        <TabsContent value="subscribers" className="space-y-4">
          {isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel)]/60 px-4 py-2.5">
              <span className="text-xs text-[var(--dim)]">
                {selectedSubs.size > 0
                  ? zh
                    ? `已选 ${selectedSubs.size} 位订阅者`
                    : `${selectedSubs.size} subscriber(s) selected`
                  : zh
                    ? `共 ${filteredSubscribers.length} 位订阅者`
                    : `${filteredSubscribers.length} subscribers`}
              </span>
              <div className="flex items-center gap-2">
                {selectedSubs.size > 0 && (
                  <Button size="sm" variant="primary" onClick={() => openMailDialog('subscribers', false)}>
                    <Send className="h-3.5 w-3.5" />
                    <span>{zh ? '向所选发信' : 'Email Selected'}</span>
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => openMailDialog('subscribers', true)}>
                  <Mail className="h-3.5 w-3.5" />
                  <span>{zh ? '群发全部活跃订阅者' : 'Broadcast to All Active'}</span>
                </Button>
              </div>
            </div>
          )}

          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center text-sm text-[var(--dim)]">{zh ? '加载中...' : 'Loading...'}</div>
              ) : filteredSubscribers.length === 0 ? (
                <div className="p-10 text-center text-sm text-[var(--dim)]">
                  {zh ? '暂无订阅者记录' : 'No subscribers found'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--line)] bg-[var(--panel)]/60 text-xs text-[var(--dim)]">
                      <tr>
                        {isAdmin && (
                          <th className="w-10 px-4 py-3">
                            <input
                              type="checkbox"
                              aria-label="Select all"
                              checked={
                                filteredSubscribers.length > 0 &&
                                filteredSubscribers.every((s) => selectedSubs.has(s.id))
                              }
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedSubs(new Set(filteredSubscribers.map((s) => s.id)))
                                } else {
                                  setSelectedSubs(new Set())
                                }
                              }}
                            />
                          </th>
                        )}
                        <th className="px-4 py-3 font-medium">{zh ? '邮箱' : 'Email'}</th>
                        <th className="px-4 py-3 font-medium">{zh ? '语言 / 偏好' : 'Locale & Topics'}</th>
                        <th className="px-4 py-3 font-medium">{zh ? '状态' : 'Active'}</th>
                        {isAdmin && <th className="px-4 py-3 text-right font-medium">{zh ? '操作' : 'Actions'}</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)]">
                      {filteredSubscribers.map((sub) => (
                        <tr key={sub.id} className="hover:bg-[var(--panel)]/40">
                          {isAdmin && (
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={selectedSubs.has(sub.id)}
                                onChange={() => toggleSet(setSelectedSubs, sub.id)}
                              />
                            </td>
                          )}
                          <td className="px-4 py-3 font-medium text-[var(--ink)]">{sub.email}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="outline" className="text-[11px]">
                                {sub.locale || 'en'}
                              </Badge>
                              {Array.isArray(sub.categories) && sub.categories.length > 0 ? (
                                sub.categories.map((cat) => (
                                  <Badge key={cat} variant="secondary" className="text-[11px]">
                                    {cat}
                                  </Badge>
                                ))
                              ) : (
                                <span className="text-xs text-[var(--dim)]">{zh ? '全部分类' : 'All topics'}</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {isAdmin ? (
                              <Switch
                                checked={sub.active !== false}
                                onCheckedChange={(checked) =>
                                  void patchAudience(
                                    { kind: 'subscriber', id: sub.id, active: checked },
                                    zh ? '已更新订阅状态' : 'Subscriber status updated',
                                  )
                                }
                              />
                            ) : (
                              <Badge variant={sub.active !== false ? 'success' : 'secondary'}>
                                {sub.active !== false ? (zh ? '正常' : 'Active') : zh ? '已退订' : 'Paused'}
                              </Badge>
                            )}
                          </td>
                          {isAdmin && (
                            <td className="px-4 py-3 text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-500 hover:bg-red-500/10"
                                onClick={() => void deleteSubscriber(sub)}
                                title={zh ? '删除' : 'Remove'}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* USERS & APPROVALS TAB */}
        {isAdmin && (
          <TabsContent value="users" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel)]/60 px-4 py-2.5">
              <span className="text-xs text-[var(--dim)]">
                {zh
                  ? `共 ${filteredUsers.length} 个账号，${pendingCount} 个待审批`
                  : `${filteredUsers.length} accounts · ${pendingCount} pending approval`}
              </span>
              <div className="flex items-center gap-2">
                {selectedUsers.size > 0 && (
                  <Button size="sm" variant="primary" onClick={() => openMailDialog('users', false)}>
                    <Send className="h-3.5 w-3.5" />
                    <span>{zh ? '向所选账号发信' : 'Email Selected'}</span>
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => openMailDialog('users', true)}>
                  <Mail className="h-3.5 w-3.5" />
                  <span>{zh ? '群发全部已审批账号' : 'Email All Approved Users'}</span>
                </Button>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--line)] bg-[var(--panel)]/60 text-xs text-[var(--dim)]">
                      <tr>
                        <th className="w-10 px-4 py-3" />
                        <th className="px-4 py-3 font-medium">{zh ? '账号' : 'Account'}</th>
                        <th className="px-4 py-3 font-medium">{zh ? '角色' : 'Role'}</th>
                        <th className="px-4 py-3 font-medium">{zh ? '审批状态' : 'Status'}</th>
                        <th className="px-4 py-3 text-right font-medium">{zh ? '审批操作' : 'Review'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)]">
                      {filteredUsers.map((u) => {
                        const status = u.approvalStatus || 'approved'
                        return (
                          <tr key={u.id} className="hover:bg-[var(--panel)]/40">
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={selectedUsers.has(u.id)}
                                onChange={() => toggleSet(setSelectedUsers, u.id)}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-[var(--ink)]">{u.name || u.email.split('@')[0]}</div>
                              <div className="text-xs text-[var(--dim)]">{u.email}</div>
                            </td>
                            <td className="px-4 py-3">
                              <OptionSelect
                                value={u.role || 'member'}
                                onValueChange={(value) =>
                                  void patchAudience(
                                    { kind: 'user', id: u.id, role: value },
                                    zh ? '已更新账号角色' : 'Role updated',
                                  )
                                }
                                className="h-8 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2 text-xs text-[var(--ink)]"
                              >
                                <Option value="admin">{zh ? '管理员 (admin)' : 'Admin'}</Option>
                                <Option value="editor">{zh ? '编辑 (editor)' : 'Editor'}</Option>
                                <Option value="member">{zh ? '成员 (member)' : 'Member'}</Option>
                              </OptionSelect>
                            </td>
                            <td className="px-4 py-3">
                              {status === 'pending' ? (
                                <Badge variant="warning">{zh ? '待审批' : 'Pending'}</Badge>
                              ) : status === 'rejected' ? (
                                <Badge variant="destructive">{zh ? '已拒绝' : 'Rejected'}</Badge>
                              ) : (
                                <Badge variant="success">
                                  <ShieldCheck className="h-3 w-3" />
                                  <span>{zh ? '已通过' : 'Approved'}</span>
                                </Badge>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {status !== 'approved' && (
                                  <Button
                                    size="sm"
                                    variant="primary"
                                    className="h-7 px-2.5 text-xs"
                                    onClick={() =>
                                      void patchAudience(
                                        { kind: 'user', id: u.id, approvalStatus: 'approved' },
                                        zh ? `已批准 ${u.email}` : `Approved ${u.email}`,
                                      )
                                    }
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>{zh ? '通过' : 'Approve'}</span>
                                  </Button>
                                )}
                                {status !== 'rejected' && u.role !== 'admin' && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2.5 text-xs text-red-600 hover:bg-red-500/10"
                                    onClick={() =>
                                      void patchAudience(
                                        { kind: 'user', id: u.id, approvalStatus: 'rejected' },
                                        zh ? `已拒绝 ${u.email}` : `Rejected ${u.email}`,
                                      )
                                    }
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    <span>{zh ? '拒绝' : 'Reject'}</span>
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* MEMBERS DIRECTORY TAB */}
        <TabsContent value="members" className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--dim)]">
              {zh
                ? '控制成员是否展示在 /organization/members 公开团队名录中。'
                : 'Control which team profiles are visible on the public /organization/members directory.'}
            </span>
            <Button size="sm" variant="outline" asChild>
              <a href="/console/records/collections/members" target="_blank" rel="noopener noreferrer">
                <span>{zh ? '新建 / 编辑成员档案' : 'Manage in Payload'}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </Button>
          </div>

          {filteredMembers.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-[var(--dim)]">
                {zh ? '暂无成员档案' : 'No member profiles yet'}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredMembers.map((m) => (
                <Card key={m.id}>
                  <CardContent className="flex flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {m.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={m.photo}
                            alt={m.name}
                            className="size-11 shrink-0 rounded-full border border-[var(--line)] object-cover"
                          />
                        ) : (
                          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]/12 text-sm font-semibold text-[var(--accent)]">
                            {m.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-[var(--ink)]">{m.name}</h3>
                          <p className="truncate text-xs text-[var(--dim)]">{m.position || '—'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-[var(--dim)]">{zh ? '公开' : 'Listed'}</span>
                        <Switch
                          disabled={!isAdmin}
                          checked={m.listed}
                          onCheckedChange={(checked) =>
                            void patchAudience(
                              { kind: 'member', id: m.id, listed: checked },
                              zh ? '已更新名录可见性' : 'Member visibility updated',
                            )
                          }
                        />
                      </div>
                    </div>
                    {m.bio && <p className="line-clamp-2 text-xs leading-relaxed text-[var(--dim)]">{m.bio}</p>}
                    <div className="mt-auto flex items-center justify-between pt-2 text-xs">
                      {m.website ? (
                        <a
                          href={m.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>{zh ? '个人主页' : 'Website'}</span>
                        </a>
                      ) : (
                        <span />
                      )}
                      <a
                        href={`/console/records/collections/members/${m.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--dim)] hover:text-[var(--ink)]"
                      >
                        <span>{zh ? '编辑资料' : 'Edit Profile'}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Manual Batch Email Dialog */}
      <Dialog open={mailOpen} onOpenChange={setMailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{zh ? '站内邮件群发' : 'Send Batch Email'}</DialogTitle>
            <DialogDescription>
              {mailGroup === 'subscribers'
                ? mailAll
                  ? zh
                    ? '将向所有活跃订阅者分批投递（每批最多 5 人）。'
                    : 'Delivers in batches of up to 5 to all active subscribers.'
                  : zh
                    ? `将向已选中的 ${selectedSubs.size} 位订阅者投递。`
                    : `Delivers to ${selectedSubs.size} selected subscriber(s).`
                : mailAll
                  ? zh
                    ? '将向所有已审批账号分批投递。'
                    : 'Delivers to all approved user accounts.'
                  : zh
                    ? `将向已选中的 ${selectedUsers.size} 个账号投递。`
                    : `Delivers to ${selectedUsers.size} selected user(s).`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mail-subject">{zh ? '邮件主题' : 'Subject'}</Label>
              <Input
                id="mail-subject"
                value={mailSubject}
                onChange={(e) => setMailSubject(e.target.value)}
                placeholder={zh ? '例如：Deltropy 月度研究简报' : 'e.g. Monthly Research Update'}
                maxLength={160}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mail-body">{zh ? '正文内容（纯文本 / 分段）' : 'Message Body'}</Label>
              <Textarea
                id="mail-body"
                rows={6}
                value={mailBody}
                onChange={(e) => setMailBody(e.target.value)}
                placeholder={zh ? '输入要发送的通知正文...' : 'Write your announcement...'}
              />
            </div>

            {mailTargets && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3 text-xs">
                <div className="mb-1.5 flex items-center gap-1.5 font-medium text-[var(--ink)]">
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>
                    {zh
                      ? `已校验 ${mailTargets.length} 位有效收件人：`
                      : `Verified ${mailTargets.length} valid recipient(s):`}
                  </span>
                </div>
                <p className="max-h-20 overflow-y-auto text-[var(--dim)]">
                  {mailTargets.map((t) => t.email).join(', ') || (zh ? '无可用收件人' : 'None')}
                </p>
              </div>
            )}

            {mailError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                {mailError}
              </div>
            )}
            {mailResult && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                {mailResult}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setMailOpen(false)} disabled={mailBusy}>
                {zh ? '关闭' : 'Close'}
              </Button>
              {!mailTargets ? (
                <Button variant="default" size="sm" onClick={() => void previewRecipients()} disabled={mailBusy}>
                  {mailBusy ? (zh ? '校验中...' : 'Checking...') : zh ? '预览收件人' : 'Preview Recipients'}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void sendManualMail()}
                  disabled={mailBusy || mailTargets.length === 0}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{mailBusy ? (zh ? '发送中...' : 'Sending...') : zh ? '确认发送' : 'Confirm & Send'}</span>
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
