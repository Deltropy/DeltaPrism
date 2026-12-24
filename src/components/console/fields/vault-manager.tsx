'use client'
import { useCallback, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FolderOpen, FileArchive, GitBranch, X, Download, Library } from 'lucide-react'
import { GitSettings } from './vault-git'
import { supported,type Choices,type Plan } from '@/lib/vault/types'
import { VaultPreview } from './vault-preview'
import './vault.css'

const modes=[['folder','文件夹',FolderOpen],['zip','ZIP 压缩包',FileArchive],['git','Git 仓库',GitBranch]] as const
type Mode=typeof modes[number][0]

export function VaultManager() {
  const dialog=useRef<HTMLDialogElement>(null)
  const [mode,setMode]=useState<Mode>('folder')
  const [plan,setPlan]=useState<Plan>()
  const [busy,setBusy]=useState('')
  const [message,setMessage]=useState('')
  const [open,setOpen]=useState(false)
  const [accepted,setAccepted]=useState(false)
  const form=useRef<HTMLFormElement>(null)
  const [media,setMedia]=useState(true)
  const [exportLocale,setExportLocale]=useState<'zh-CN'|'en'>('zh-CN')
  const [choices,setChoices]=useState<Choices>({})
  const reset=()=>{setChoices({});setPlan(undefined);setAccepted(false);setMessage('')}
  const pending=Object.keys(choices).length>0 || plan && [...plan.notes,...plan.assets].some(r=>r.change==='new'||r.change==='update')
  const requestData=useCallback(()=>{
    const data=new FormData(form.current!)
    const input=form.current!.querySelector<HTMLInputElement>('input[type=file]')
    if (input?.files) {
      for (const file of Array.from(input.files)) {
        const path=file.webkitRelativePath.split('/').slice(1).join('/')
        if (mode==='folder' && (!supported.test(path) || path.split('/').some(part=>part.startsWith('.')))) continue
        data.append('files',file)
        data.append('paths',path)
      }
    }
    data.set('mode',mode)
    return data
  },[mode])
  const loadAsset=useCallback(async(asset:Plan['assets'][number])=>{
    const data=requestData()
    data.set('path',asset.path)
    data.set('digest',asset.digest)
    const result=await fetch('/api/vault?action=asset',{method:'POST',headers:{'X-Vault-Request':'1'},body:data})
    if (!result.ok) throw Error('无法加载附件，请重新预览')
    return result.blob()
  },[requestData])
  async function run(action:'preview'|'apply'|'export') {
    if (busy || (action!=='export' && !form.current!.reportValidity())) return
    const data=action==='export' ? new FormData() : requestData()
    if (action==='export') data.set('locale',exportLocale)
    if (action==='apply' && plan) {
      data.set('token',plan.token)
      data.set('choices',JSON.stringify(choices))
      data.set('media',media?'yes':'no')
    }
    setBusy({preview:'正在分析…',apply:'正在保存…',export:'正在打包…'}[action])
    setMessage('')
    try {
      const response=await fetch('/api/vault?action='+action,{method:'POST',
        headers:{'X-Vault-Request':'1'},body:data})
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw Error(body?.error || (response.status === 413 ? '上传内容超过服务器限制，请拆分后重试' : '请求失败，请检查连接和登录状态'))
      }
      if (action==='export') {
        if (!response.headers.get('content-type')?.includes('application/zip')) throw Error('导出失败，请重新登录后重试')
        const link=document.createElement('a')
        link.href=URL.createObjectURL(await response.blob())
        link.download='DeltaPrism-Vault.zip'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),30000)
        setMessage('已生成 Vault 压缩包')
      } else if (action==='preview') {
        setChoices({})
        setPlan(await response.json())
        setMedia(mode!=='git')
        setAccepted(false)
      } else {
        const saved=await response.json()
        reset()
        setMessage('已写入 '+saved.notes+' 篇草稿和 '+saved.assets+' 个附件。未处理的冲突和相同内容已跳过。')
      }
    } catch (e) {
      if (action==='preview') reset()
      if (action==='apply') setAccepted(false)
      setMessage(e instanceof Error?e.message:'操作失败，请重试')
    } finally {setBusy('')}
  }
  return <>
    <button className="vault-open" onClick={()=>setOpen(true)} type="button"><Library size={16}/> Obsidian Vault</button>
    {open && createPortal(<dialog className="vault-modal" aria-label="Obsidian Vault"
      ref={el=>{dialog.current=el;if(el && !el.open) el.showModal()}}
      onCancel={e=>{if(busy)e.preventDefault()}} onClose={()=>{setOpen(false);reset()}}>
      <div className="vault-top">
        <h2>Obsidian Vault</h2>
        <div className="vault-language" role="group" aria-label="导出语言">
          {(['zh-CN','en'] as const).map(locale=><button type="button" key={locale}
            aria-pressed={exportLocale===locale} disabled={!!busy} onClick={()=>setExportLocale(locale)}>
            {locale==='zh-CN'?'简体中文':'English'}
          </button>)}
        </div>
        <button type="button" disabled={!!busy} onClick={()=>run('export')}><Download size={15}/> 导出 Vault</button>
        <button type="button" aria-label="关闭" disabled={!!busy} onClick={()=>dialog.current?.close()}><X size={19}/></button>
      </div>
      <div className="vault-body">
        <p>按 Vault 相对路径增量导入。导出包含后台所有文章（含草稿，按所选语言导出正文与元数据）以及带 Vault 路径的附件；没有 Vault 路径的文章会导出到 Posts/ 目录，可直接用 Obsidian 打开并提交到 Git 仓库。</p>
        <form ref={form} onChange={reset} onSubmit={e=>{e.preventDefault();run('preview')}}>
          <fieldset disabled={!!busy}>
            <div className="vault-tabs">
              {modes.map(([id,label,Icon])=><button key={id} type="button" aria-pressed={mode===id}
                onClick={()=>{reset();setMode(id)}}><Icon size={16}/>{label}</button>)}
            </div>
            <div className="vault-input" key={mode}>
              {mode==='git' ? <GitSettings reset={reset}/> : mode==='zip' ? <>
                <input required type="file" aria-label="ZIP 压缩包" accept=".zip"/>
                <label><input type="checkbox" name="strip" value="true" defaultChecked/> 去掉共同的最外层目录</label>
              </> : <input required type="file" multiple aria-label="Vault 文件夹" {...{webkitdirectory:''}}/>}
              <button type="submit">预览导入</button>
            </div>
            <small>{mode==='git'?'支持 GitHub、GitLab 私有及公开仓库。':''}每次最多 2,000 个文件，解压后不超过 64 MB。</small>
          </fieldset>
        </form>
        {plan && <VaultPreview key={plan.token} plan={plan} load={loadAsset} choices={choices} choose={(path,value)=>{
          const next={...choices}
          if (value) next[path]=value
          else delete next[path]
          setChoices(next)
          setAccepted(false)
        }}/>}
      </div>
      <div className="vault-bottom">
        <span role="status">{busy || message || (plan?'跳过未处理的冲突和相同内容。':'预览不会写入数据库。')}</span>
        {plan && pending && <>
          {!!plan.assets.length && <label><input type="checkbox" checked={media} onChange={e=>{
            setMedia(e.target.checked)
            setAccepted(false)
          }}/> 公开或替换引用的附件</label>}
          <label><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> 确认将笔记保存为草稿</label>
          <button type="button" disabled={!!busy || !accepted} onClick={()=>run('apply')}>确认导入</button>
        </>}
      </div>
    </dialog>,document.body)}
  </>
}
