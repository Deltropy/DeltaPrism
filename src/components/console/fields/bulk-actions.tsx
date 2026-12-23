'use client'

import { useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useSelection, useTranslation } from '@payloadcms/ui'
import { Check, Eye, EyeOff, FolderEdit, Star, Tag, Trash2, UserCheck, Users, X } from 'lucide-react'
import type { BulkCollection, BulkUpdateData } from '@/lib/bulk'
import './bulk-actions.css'

type MemberOption = { id: number; name: string }
type PanelMode = null | 'authors' | 'category' | 'tags' | 'role'

const SUPPORTED = new Set<string>([
  'posts',
  'pages',
  'studies',
  'announcements',
  'members',
  'subscribers',
  'users',
  'webhooks',
  'redirects',
  'links',
  'media',
])

export function BulkActions(props: { collectionSlug?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const { selectedIDs, toggleAll } = useSelection()
  const { i18n } = useTranslation()
  const zh = (i18n?.language || 'zh').startsWith('zh')
  const t = (cn: string, en: string) => (zh ? cn : en)

  const slug = useMemo(() => {
    const raw = props?.collectionSlug || pathname?.match(/\/collections\/([^/?]+)/)?.[1] || ''
    return SUPPORTED.has(raw) ? (raw as BulkCollection) : null
  }, [props?.collectionSlug, pathname])

  const [busy, setBusy] = useState(false)
  const [panel, setPanel] = useState<PanelMode>(null)
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)

  // Posts sub-panel states
  const [members, setMembers] = useState<MemberOption[]>([])
  const [membersLoaded, setMembersLoaded] = useState(false)
  const [pickedAuthors, setPickedAuthors] = useState<number[]>([])
  const [authorMode, setAuthorMode] = useState<'replace' | 'add'>('replace')
  const [fallbackAuthor, setFallbackAuthor] = useState('')
  const [category, setCategory] = useState<'product' | 'organization' | 'science' | 'research' | 'publication'>('product')
  const [tagInput, setTagInput] = useState('')
  const [roleValue, setRoleValue] = useState<'admin' | 'editor' | 'member'>('editor')

  useEffect(() => {
    if (panel !== 'authors' || membersLoaded) return
    fetch('/api/members?limit=100&depth=0', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (Array.isArray(json?.docs)) {
          setMembers(json.docs.map((m: { id: number; name?: string }) => ({ id: m.id, name: m.name || `#${m.id}` })))
        }
        setMembersLoaded(true)
      })
      .catch(() => setMembersLoaded(true))
  }, [panel, membersLoaded])

  if (!slug) return null

  const numericIds = selectedIDs
    .map((id) => (typeof id === 'number' ? id : /^\d+$/.test(String(id)) ? Number(id) : null))
    .filter((id): id is number => id !== null)

  async function runBulk(action: 'update' | 'delete', data?: BulkUpdateData) {
    if (busy || !numericIds.length || !slug) return
    if (action === 'delete') {
      const ok = window.confirm(
        t(`确认永久删除已选中的 ${numericIds.length} 项吗？此操作不可撤销。`, `Permanently delete ${numericIds.length} selected items? This cannot be undone.`),
      )
      if (!ok) return
    }
    setBusy(true)
    setStatus(null)
    try {
      const res = await fetch('/api/admin/bulk', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: slug, action, ids: numericIds, data }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setStatus({ ok: false, text: json.error || t('批量操作失败', 'Bulk action failed') })
        return
      }
      const msg = t(
        `已完成：成功 ${json.succeeded} 项${json.skipped ? `，跳过 ${json.skipped} 项` : ''}${json.errors?.length ? `，失败 ${json.errors.length} 项` : ''}`,
        `Done: ${json.succeeded} updated${json.skipped ? `, ${json.skipped} skipped` : ''}${json.errors?.length ? `, ${json.errors.length} failed` : ''}`,
      )
      setStatus({ ok: !json.errors?.length, text: msg })
      setPanel(null)
      if (selectedIDs.length) toggleAll(false)
      router.refresh()
    } catch {
      setStatus({ ok: false, text: t('网络异常，请重试', 'Network error') })
    } finally {
      setBusy(false)
    }
  }

  function applyAuthors() {
    const data: BulkUpdateData = {}
    if (pickedAuthors.length) {
      if (authorMode === 'replace') data.authors = pickedAuthors
      else data.addAuthors = pickedAuthors
    }
    if (fallbackAuthor.trim()) {
      data.author = fallbackAuthor.trim()
    }
    if (!Object.keys(data).length) {
      setStatus({ ok: false, text: t('请先选择成员或填写备用署名', 'Select members or enter a fallback author') })
      return
    }
    void runBulk('update', data)
  }

  function applyTags() {
    const tags = tagInput
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (!tags.length) return
    void runBulk('update', { addTags: tags })
    setTagInput('')
  }

  if (!numericIds.length && !status) return null

  return (
    <>
      {status && (
        <div className="dp-bulk-status" data-ok={status.ok ? 'true' : 'false'} role="status">
          <span>{status.text}</span>
          <button type="button" className="dp-bulk-btn" onClick={() => setStatus(null)} aria-label={t('关闭', 'Close')}>
            <X size={13} />
          </button>
        </div>
      )}

      {numericIds.length > 0 && (
        <div className="dp-bulk-bar" role="region" aria-label={t('批量操作', 'Bulk Actions')}>
          <div className="dp-bulk-row">
            <span className="dp-bulk-count">
              {t(`已选 ${numericIds.length} 项`, `${numericIds.length} selected`)}
            </span>

            {slug === 'posts' && (
              <>
                <button type="button" className="dp-bulk-btn" disabled={busy} data-active={panel === 'authors' ? 'true' : undefined}
                  onClick={() => setPanel(panel === 'authors' ? null : 'authors')}>
                  <Users size={14} />
                  <span>{t('批量设作者', 'Set Authors')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} data-active={panel === 'category' ? 'true' : undefined}
                  onClick={() => setPanel(panel === 'category' ? null : 'category')}>
                  <FolderEdit size={14} />
                  <span>{t('改分类', 'Category')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} data-active={panel === 'tags' ? 'true' : undefined}
                  onClick={() => setPanel(panel === 'tags' ? null : 'tags')}>
                  <Tag size={14} />
                  <span>{t('加标签', 'Add Tags')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { status: 'published' })}>
                  <Check size={14} />
                  <span>{t('发布', 'Publish')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { status: 'draft' })}>
                  <span>{t('转草稿', 'Unpublish')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { featured: true })}>
                  <Star size={14} />
                  <span>{t('置顶', 'Feature')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { featured: false })}>
                  <span>{t('取消置顶', 'Unfeature')}</span>
                </button>
              </>
            )}

            {(slug === 'pages' || slug === 'studies') && (
              <>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { status: 'published' })}>
                  <Check size={14} />
                  <span>{t('发布', 'Publish')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { status: 'draft' })}>
                  <span>{t('转草稿', 'Unpublish')}</span>
                </button>
              </>
            )}

            {(slug === 'announcements' || slug === 'subscribers' || slug === 'webhooks' || slug === 'redirects' || slug === 'links') && (
              <>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { active: true })}>
                  <Check size={14} />
                  <span>{t('启用', 'Enable')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { active: false })}>
                  <span>{t('停用', 'Disable')}</span>
                </button>
              </>
            )}

            {slug === 'members' && (
              <>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { listed: true })}>
                  <Eye size={14} />
                  <span>{t('公开展示', 'Show in Directory')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { listed: false })}>
                  <EyeOff size={14} />
                  <span>{t('隐藏', 'Hide')}</span>
                </button>
              </>
            )}

            {slug === 'users' && (
              <>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { approvalStatus: 'approved' })}>
                  <UserCheck size={14} />
                  <span>{t('通过审批', 'Approve')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} onClick={() => runBulk('update', { approvalStatus: 'rejected' })}>
                  <span>{t('拒绝', 'Reject')}</span>
                </button>
                <button type="button" className="dp-bulk-btn" disabled={busy} data-active={panel === 'role' ? 'true' : undefined}
                  onClick={() => setPanel(panel === 'role' ? null : 'role')}>
                  <span>{t('改角色', 'Set Role')}</span>
                </button>
              </>
            )}

            {slug !== 'users' && (
              <button type="button" className="dp-bulk-btn" data-danger="true" disabled={busy} onClick={() => runBulk('delete')}>
                <Trash2 size={14} />
                <span>{t('删除', 'Delete')}</span>
              </button>
            )}
          </div>

          {panel === 'authors' && slug === 'posts' && (
            <div className="dp-bulk-panel">
              <select value={authorMode} onChange={(e) => setAuthorMode(e.target.value as 'replace' | 'add')}>
                <option value="replace">{t('替换现有作者', 'Replace authors')}</option>
                <option value="add">{t('追加作者', 'Add to existing authors')}</option>
              </select>
              <input
                type="text"
                value={fallbackAuthor}
                onChange={(e) => setFallbackAuthor(e.target.value)}
                placeholder={t('备用署名（可选，如 Deltropy Research）', 'Fallback byline (optional)')}
              />
              <button type="button" className="dp-bulk-btn" data-active="true" disabled={busy} onClick={applyAuthors}>
                {t('应用到已选文章', 'Apply')}
              </button>
              <div className="dp-bulk-chips">
                {members.length === 0 ? (
                  <small style={{ color: 'var(--theme-elevation-600)' }}>
                    {membersLoaded ? t('暂无成员资料，可直接填写上方备用署名。', 'No members yet; use fallback byline above.') : t('正在加载成员…', 'Loading members…')}
                  </small>
                ) : (
                  members.map((m) => {
                    const checked = pickedAuthors.includes(m.id)
                    return (
                      <label key={m.id} className="dp-bulk-chip">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setPickedAuthors((prev) => (checked ? prev.filter((x) => x !== m.id) : [...prev, m.id]))
                          }
                        />
                        <span>{m.name}</span>
                      </label>
                    )
                  })
                )}
              </div>
            </div>
          )}

          {panel === 'category' && slug === 'posts' && (
            <div className="dp-bulk-panel">
              <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>
                <option value="product">{t('产品', 'Product')}</option>
                <option value="organization">{t('组织', 'Organization')}</option>
                <option value="science">{t('科学', 'Science')}</option>
                <option value="research">{t('研究', 'Research')}</option>
                <option value="publication">{t('出版', 'Publication')}</option>
              </select>
              <button type="button" className="dp-bulk-btn" data-active="true" disabled={busy} onClick={() => runBulk('update', { category })}>
                {t('应用分类', 'Apply')}
              </button>
            </div>
          )}

          {panel === 'tags' && slug === 'posts' && (
            <div className="dp-bulk-panel">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder={t('输入标签，多个用逗号分隔', 'Comma-separated tags')}
              />
              <button type="button" className="dp-bulk-btn" data-active="true" disabled={busy} onClick={applyTags}>
                {t('追加标签', 'Add Tags')}
              </button>
            </div>
          )}

          {panel === 'role' && slug === 'users' && (
            <div className="dp-bulk-panel">
              <select value={roleValue} onChange={(e) => setRoleValue(e.target.value as typeof roleValue)}>
                <option value="admin">{t('管理员', 'Admin')}</option>
                <option value="editor">{t('编辑', 'Editor')}</option>
                <option value="member">{t('成员', 'Member')}</option>
              </select>
              <button type="button" className="dp-bulk-btn" data-active="true" disabled={busy} onClick={() => runBulk('update', { role: roleValue })}>
                {t('应用角色', 'Apply Role')}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
