'use client'
import { useEffect, useState, type ReactNode } from 'react'
import type { Plan } from '@/lib/vault/types'

type Asset=Plan['assets'][number]
export type Loader=(asset:Asset)=>Promise<Blob>

export function AssetPreview({asset,load,children}:{asset:Asset;load:Loader;children:ReactNode}) {
  const [open,setOpen]=useState(false)
  const [src,setSrc]=useState('')
  const [text,setText]=useState<string>()
  const [error,setError]=useState(false)
  const {image,path,mime}=asset
  useEffect(()=>{
    if (!open || image) return
    let active=true
    let url=''
    load(asset).then(async blob=>{
      if (!active) return
      if (mime.startsWith('text/')) {
        const sample=await blob.slice(0,32768).text()
        if (active) setText(sample+(blob.size>32768?'…':''))
      } else {
        url=URL.createObjectURL(blob)
        setSrc(url)
      }
    }).catch(()=>{if(active)setError(true)})
    return ()=>{active=false;if(url) URL.revokeObjectURL(url)}
  },[asset,open,load,image,mime])
  const url=image || src
  return <div>
    <div className="vault-asset">
      {children}{image && <img alt="" src={image}/>}
      <span>{path}<br/><small>{mime} · {Math.ceil(asset.size/1024)} KB · {asset.usedBy.join('、')}</small></span>
      <button type="button" aria-expanded={open} onClick={()=>{
        setError(false);setSrc('');setText(undefined);setOpen(!open)
      }}>{open?'收起':'查看'}</button>
    </div>
    {open && <div className="vault-media">
      {error ? '附件读取失败，请重新预览' : text!==undefined ? <pre>{text}</pre> :
        !url ? '正在读取…' :
        mime.startsWith('image/') ? <img src={url} alt={path}/> :
        mime.startsWith('audio/') ? <audio controls src={url}/> :
        mime.startsWith('video/') ? <video controls src={url}/> :
        mime==='application/pdf' ? <iframe title={path} src={url}/> :
        <a download={path.split('/').pop()} href={url}>下载附件</a>}
    </div>}
  </div>
}
