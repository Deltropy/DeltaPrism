'use client'
import { useEffect,useState } from 'react'
import type { Schedule } from '@/lib/vault/types'

export function GitSettings({reset}:{reset:()=>void}) {
  const [job,setJob]=useState<Schedule|null>(null)
  const [busy,setBusy]=useState(true)
  const [notice,setNotice]=useState('')
  const [removing,setRemoving]=useState(false)
  const [key,reload]=useState(0)
  async function send(action:string,form?:HTMLFormElement|null) {
    if (action==='save' && !form?.reportValidity()) return
    setRemoving(false)
    setBusy(true)
    reset()
    try {
      const data=action==='save' && form ? new FormData(form) : new FormData()
      const response=await fetch('/api/vault?action='+action,{method:'POST',headers:{'X-Vault-Request':'1'},body:data})
      if (!response.headers.get('content-type')?.includes('application/json')) throw Error('无法读取任务，请检查网络和登录状态')
      const result=await response.json()
      if (!response.ok) throw Error(result?.error || '任务请求失败')
      setJob(result)
      reload(k=>k+1)
      setNotice(action==='save'?'定时任务已保存':action==='remove'?'任务已停止':'')
    } catch (e) {setNotice(e instanceof Error?e.message:'操作失败')}
    finally {setBusy(false)}
  }
  useEffect(()=>{void send('status')},[])
  return <fieldset className="vault-git" key={key} disabled={busy}>
    <div className="vault-input">
      <input required name="repo" aria-label="仓库地址" defaultValue={job?.repo} placeholder="https://github.com/owner/vault" type="url"/>
      <input name="ref" aria-label="分支" defaultValue={job?.ref} placeholder="分支或标签（默认 HEAD）"/>
      <input name="folder" aria-label="子目录" defaultValue={job?.folder} placeholder="子目录（可选）"/>
    </div>
    <div className="vault-input">
      <input name="credential" type="password" autoComplete="new-password" aria-label="Git 访问令牌"
        placeholder="私有仓库请填写只读访问令牌"/>
      {job?.privateRepo && <label><input type="checkbox" name="saved" value="yes" defaultChecked/> 留空沿用此仓库已保存的令牌</label>}
    </div>
    <small>令牌仅在保存定时任务时加密存储。每个账户可设置一个任务。</small>
    <details open={!!job}>
      <summary>定时增量同步{job?' · 已开启':''}</summary>
      <div className="vault-input">
        <label>每 <input name="minutes" type="number" min={5} max={43200} defaultValue={job?.minutes || 60}/> 分钟</label>
        <label><input name="allowMedia" type="checkbox" value="yes" defaultChecked={!!job?.allowMedia}/> 同时公开或替换引用的附件</label>
        <label><input name="autoPublish" type="checkbox" value="yes" defaultChecked={job ? !!job.autoPublish : true}/> 自动发布同步的文章（直接上线）</label>
        <button type="button" onClick={e=>send('save',e.currentTarget.form)}>保存定时任务</button>
      </div>
      <small>勾选「自动发布」后，新增和更新的笔记会直接上线；否则只写入草稿。遇到冲突会跳过，点击「预览导入」可对照当前来源解决冲突。</small>
      {job && <>
        <p>下次 {new Date(job.nextRun).toLocaleString()} {job.lastRun && ' · 上次 '+new Date(job.lastRun).toLocaleString()}</p>
        <p>{job.result}</p>
        <div className="vault-tabs">
          <button type="button" onClick={()=>send('run')}>立即执行已保存任务</button>
          <button type="button" onClick={()=>send('status')}>刷新任务</button>
          {removing?<div className="vault-tabs" role="group" aria-label="确认停止同步">
            <span>停止定时同步并移除保存的令牌？已导入内容会保留。</span>
            <button type="button" onClick={()=>setRemoving(false)}>取消</button>
            <button type="button" className="text-[var(--c-danger)]" onClick={()=>send('remove')}>确认停止并移除</button>
          </div>:<button type="button" onClick={()=>setRemoving(true)}>停止并移除</button>}
        </div>
      </>}
    </details>
    <span role="status">{busy?'正在处理…':notice}</span>
  </fieldset>
}
