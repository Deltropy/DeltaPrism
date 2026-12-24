import { useState } from 'react'
import { Send } from 'lucide-react'
import { DocumentEditor } from './document-editor'
import { Button } from '../ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Input } from '../ui/input'
import { Switch } from '../ui/switch'

export type MomentRow = {
  id: number
  content: { en: string; zh: string }
  tags: string[]
  author: string
  pinned: boolean
  published: boolean
  publishedAt: string
}

export function MomentComposer({item,zh,finish}:{item?:MomentRow;zh:boolean;finish:(saved:boolean)=>void}) {
  const [content,setContent]=useState(item?.content ?? {en:'',zh:''})
  const [lang,setLang]=useState<'zh'|'en'>(zh?'zh':'en')
  const [tags,setTags]=useState(item?.tags.join(', ') ?? '')
  const [pinned,setPinned]=useState(item?.pinned ?? false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const invalid=!content.en.trim() && !content.zh.trim() || Math.max(content.en.length,content.zh.length)>4000
  async function submit(){
    if(invalid || busy)return
    setBusy(true)
    setError('')
    try{
      const response=await fetch('/api/console/moments'+(item?'/'+item.id:''),{
        method:item?'PATCH':'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({contentEn:content.en,contentZh:content.zh,tags:tags.split(/[,，\s#]+/).filter(Boolean),pinned}),
      })
      if(!response.ok)throw Error((await response.json()).error)
      finish(true)
    }catch(err){
      setError(err instanceof Error && err.message || (zh?'保存失败，请重试':'Save failed. Please retry.'))
      setBusy(false)
    }
  }
  return <Card className="min-w-0">
    <CardHeader>
      <CardTitle>{item?(zh?'编辑动态':'Edit moment'):(zh?'发布动态':'New moment')}</CardTitle>
    </CardHeader>
    <CardContent className="space-y-3">
      <div className="flex items-center gap-1">
        {(['zh','en'] as const).map(key=><Button key={key} variant={lang===key?'primary':'ghost'}
          size="sm" aria-pressed={lang===key} onClick={()=>setLang(key)}>
          {key==='zh'?'简体中文':'English'}{content[key].length>4000?' !':''}
        </Button>)}
        <span className="ml-auto text-xs tabular-nums text-[var(--dim)]">{content[lang].length} / 4000</span>
      </div>
      <div className="moment-editor" inert={busy}>
        <DocumentEditor key={lang} initialContent={content[lang]} onChange={value=>setContent(old=>({...old,[lang]:value}))}/>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Input value={tags} onChange={e=>setTags(e.target.value)} className="min-w-36 flex-1"
          placeholder={zh?'标签（逗号分隔）':'Tags (comma-separated)'}/>
        <label className="flex items-center gap-2 text-sm"><Switch checked={pinned} onCheckedChange={setPinned}/>{zh?'置顶':'Pin'}</label>
        {item && <Button variant="ghost" disabled={busy} onClick={()=>finish(false)}>{zh?'取消':'Cancel'}</Button>}
        <Button onClick={submit} disabled={invalid||busy}><Send size={14}/>
          {busy?(zh?'保存中…':'Saving…'):item?(zh?'保存修改':'Save changes'):(zh?'立即发布':'Post moment')}
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    </CardContent>
  </Card>
}
