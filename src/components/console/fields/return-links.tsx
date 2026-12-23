'use client'
import {useTranslation} from '@payloadcms/ui'
import {ArrowLeft} from 'lucide-react'

export function ReturnLinks() {
  const zh=useTranslation().i18n.language.startsWith('zh')
  return <div style={{display:'grid',gap:12,marginBottom:20}}>
    <a href="/console" style={{display:'flex',gap:6,alignItems:'center',fontWeight:600}}>
      <ArrowLeft size={16}/> DeltaPrism Console
    </a>
    <a href="/console/library">{zh?'所有内容与设置':'All content and settings'}</a>
  </div>
}
