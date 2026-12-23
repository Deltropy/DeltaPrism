'use client'

import { useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useAuth, useSelection, useTranslation } from '@payloadcms/ui'
import { isAdminUser } from '@/lib/access'
import type { Recipient } from '@/lib/manual-mail'
import './bulk-actions.css'

export function ManualMail() {
  const {user}=useAuth()
  const {selectedIDs}=useSelection()
  const group=usePathname().split('/').filter(Boolean).at(-1)
  const zh=useTranslation().i18n.language.startsWith('zh')
  const t=(cn:string,en:string)=>zh?cn:en
  const [open,setOpen]=useState(false)
  const [subject,setSubject]=useState('')
  const [body,setBody]=useState('')
  const [all,setAll]=useState(false)
  const [busy,setBusy]=useState(false)
  const lock=useRef(false)
  const [status,setStatus]=useState('')
  if(!isAdminUser(user) || (group!=='users' && group!=='subscribers')) return null
  const ids=selectedIDs.map(Number)
  async function post(data:Record<string,unknown>) {
    const response=await fetch('/api/admin/mail',{method:'POST',headers:{'Content-Type':'application/json','x-admin-mail':'1'},
      body:JSON.stringify({group,...data})})
    const result=await response.json()
    if(!response.ok) throw new Error(result.error)
    return result
  }
  async function submit() {
    if(lock.current) return
    lock.current=true
    setBusy(true)
    setStatus('')
    let accepted=0,skipped=0
    const failed:string[]=[]
    const report=()=>t('SMTP 已接收 '+accepted+' 封，跳过 '+skipped+' 封，失败 '+failed.length+' 封。',
      'SMTP accepted '+accepted+', skipped '+skipped+', failed '+failed.length+'.')+' '+failed.join(', ')
    try {
      const {targets}:{targets:Recipient[]}=await post({action:'preview',ids,all})
      if(!targets.length) return setStatus(t('没有符合条件的收件人','No eligible recipients'))
      const list=targets.slice(0,10).map(r=>r.email).join('\n')+(targets.length>10?'\n…':'')
      if(!window.confirm(t('确认向以下 '+targets.length+' 人发送邮件？','Send to '+targets.length+' recipients?')+
        '\n'+subject+'\n\n'+list)) return
      for(let i=0;i<targets.length;i+=5) {
        setStatus(t('请保持页面打开，正在发送 ','Keep this page open. Sending ')+i+' / '+targets.length)
        const result=await post({action:'send',subject,body,targets:targets.slice(i,i+5)})
        accepted+=result.accepted
        skipped+=result.skipped
        failed.push(...result.failed)
      }
      setStatus(report())
      if(!failed.length && accepted) { setAll(false);setSubject('');setBody('') }
    } catch(e) {
      setStatus(report()+t('已停止。请核对发送记录后再重试。','Stopped. Verify delivery before retrying.')+(e instanceof Error ? e.message : ''))
    } finally {lock.current=false;setBusy(false)}
  }
  return <div className="dp-bulk-bar">
    <div className="dp-bulk-row">
      <button type="button" className="dp-bulk-btn" disabled={busy} aria-expanded={open} onClick={()=>setOpen(!open)}>
        {open?t('收起邮件','Close composer'):t('撰写邮件','Compose email')}
      </button>
      {open && <span>{group==='users'?t('仅发给已通过审批的账号','Approved accounts only'):t('仅发给有效订阅者，不按文章分类过滤','Active subscribers only, regardless of post category')}</span>}
    </div>
    {open && <>
      <label><input disabled={busy} type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/> {t('全选所有页，忽略列表筛选','Select everyone across all pages, ignoring filters')}</label>
      <label>{t('主题','Subject')}<input style={{display:'block',width:'100%',padding:10}} value={subject}
        maxLength={160} disabled={busy} onChange={e=>setSubject(e.target.value)}/></label>
      <label>{t('正文','Message')}<textarea style={{display:'block',width:'100%',padding:10}} rows={6}
        maxLength={20000} value={body} disabled={busy} onChange={e=>setBody(e.target.value)}/></label>
      <div className="dp-bulk-row">
        <button type="button" className="dp-bulk-btn" disabled={busy || (!all && !ids.length) || !subject.trim() || !body.trim()} onClick={submit}>
          {t('核对并发送','Review and send')} · {all?t('全部','All'):ids.length}
        </button>
        {!all && !ids.length && t('请勾选下方收件人','Select recipients below')}
      </div>
      <div role="status">{status}</div>
    </>}
  </div>
}
