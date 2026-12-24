'use client'
import { useState } from 'react'
import { FolderInput,ScanSearch,Trash2 } from 'lucide-react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Option,OptionSelect,useConfirm } from './controls'
import { mediaFolder } from '@/lib/media/folder'
import type { BulkResult } from '@/lib/bulk'

export type MediaItem={
  id:number;filename:string;alt:string;mimeType:string;filesize:number;url:string;createdAt:string
  directory:string;variants:{url:string;format:string;bytes:number}[];references:string[]|null
}

export function MediaTools({all,rows,folder,choose,selected,select,scan,refresh,zh,busy,unused,filter}:{
  all:MediaItem[];rows:MediaItem[];folder:string;choose:(s:string)=>void;selected:number[];select:(ids:number[])=>void
  scan:boolean;refresh:(scan:boolean)=>Promise<void>;zh:boolean;busy:boolean;unused:boolean;filter:(value:boolean)=>void
}){
  const [target,setTarget]=useState('')
  const [working,setWorking]=useState(false)
  const [notice,setNotice]=useState('')
  const confirm=useConfirm()
  const t=(cn:string,en:string)=>zh?cn:en
  const folders=new Set(all.map(m=>m.directory).filter(Boolean))
  if(folder)folders.add(folder)
  const count=selected.length
  const picked=rows.filter(m=>selected.includes(m.id))
  const canDelete=scan && count===picked.length && picked.every(m=>m.references?.length===0)
  const path=target.trim()
  const valid=mediaFolder.safeParse(path).success
  const root=t('根目录','Root')
  async function submit(remove:boolean){
    const sample=picked.slice(0,3).map(m=>m.filename).join(', ')+(count>3?'…':'')
    const message=remove?t('永久删除 '+count+' 个文件及其派生图片？站外引用无法检测。','Delete '+count+' files and their variants permanently? External links cannot be detected.')
      :t('移动 '+count+' 个文件到 ','Move '+count+' files to ')+(path || root)+'?'
    if(!await confirm(message+' '+sample,remove?'':t('移动','Move')))return
    setWorking(true);setNotice('')
    try{
      const res=await fetch('/api/console/bulk',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({collection:'media',action:remove?'delete':'update',ids:selected,data:remove?undefined:{directory:path}})})
      if(!res.ok)throw Error()
      const result:BulkResult=await res.json()
      setNotice(t('成功 ','Succeeded ')+result.succeeded+t(' · 失败 ',' · Failed ')+result.errors.length+
        ' '+result.errors.slice(0,3).map(e=>'#'+e.id+' '+e.message).join(' · '))
      select([])
      if(!remove)choose(path)
      await refresh(scan)
    }catch{setNotice(t('操作未完成，请刷新确认。','Operation incomplete. Refresh to check.'))}
    finally{setWorking(false)}
  }
  return <section className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-xs" inert={working||busy}>
    <div className="flex flex-wrap items-center gap-2">
      <OptionSelect value={'dir:'+folder} onValueChange={v=>choose(v.slice(4))} className="h-8 max-w-full truncate rounded-lg border border-[var(--line)] px-3">
        <Option value="dir:*">{t('全部目录','All folders')}</Option>
        <Option value="dir:">{root}</Option>
        {[...folders].filter(s=>s!=='*').sort().map(f=><Option key={f} value={'dir:'+f}>{f}</Option>)}
      </OptionSelect>
      <Button variant="outline" size="sm" onClick={()=>refresh(true)}><ScanSearch size={14}/>{scan?t('重新扫描','Rescan'):t('扫描引用','Scan references')}</Button>
      {scan && <label className="flex items-center gap-2"><input type="checkbox" checked={unused} onChange={e=>filter(e.target.checked)}/>
        {t('仅未引用','Unused only')} · {all.filter(m=>m.references?.length===0).length}</label>}
      <Button className="ml-auto" size="sm" variant="ghost" onClick={()=>select(count?[]:rows.slice(0,100).map(m=>m.id))}>
        {count?t('清空选择','Clear'):rows.length>100?t('选择前 100 项','First 100'):t('全选结果','Select matches')} · {count}
      </Button>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Input className="max-w-64" placeholder={t('目录路径，例如 产品/插图','Folder path, e.g. Product/Art')} value={target} onChange={e=>setTarget(e.target.value)}/>
      <Button variant="outline" disabled={!valid || (!path&&!count)} onClick={()=>count?submit(false):choose(path)}>
        <FolderInput size={14}/>{count?path?t('移动到目录','Move to folder'):t('移回根目录','Move to root'):t('设为上传目录','Use for uploads')}
      </Button>
      {count>0 && <Button disabled={!canDelete} variant="destructive" onClick={()=>submit(true)}>
        <Trash2 size={14}/>{t('清理未引用文件','Delete unused')}</Button>}
    </div>
    <p className="break-all text-[var(--dim)]">{valid?t('上传目录 · ','Upload folder · ')+(folder==='*'||!folder?root:folder):t('请检查目录路径','Invalid folder path')}
      {' · '}{t('移动不改变文件链接。清理前请扫描并只选择未引用文件。','Moving keeps URLs unchanged. Scan and select only unused files to delete.')}</p>
    {notice && <p role="status">{notice}</p>}
  </section>
}
