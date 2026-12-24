import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import type { VaultItem } from '@/lib/content/vault'
import { Input, Label } from '../ui/input'
import { Option, OptionSelect } from './controls'

type Options={
  members:{id:number;name:string}[]
  notes:VaultItem[]
  media:(VaultItem & {id:number})[]
}
export function useEditorOptions(){
  const [data,setData]=useState<Options>()
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    fetch('/api/console/editor-options',{signal:controller.signal}).then(async res=>{
      if(!res.ok)throw Error()
      setData(await res.json())
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true)})
    return ()=>controller.abort()
  },[])
  return {data,failed}
}

export const emptyMetadata={
  author:'',authors:[] as number[],cover:null as number|null,coverStyle:'auto',
  readingMinutes:'',aliasesText:'',vaultPath:'',
}
type Metadata=typeof emptyMetadata
export function PostMetadata({form,change,options,zh}:{
  form:Metadata;change:(patch:Partial<Metadata>)=>void;options:ReturnType<typeof useEditorOptions>;zh:boolean
}){
  const t=(cn:string,en:string)=>zh?cn:en
  const members=options.data?.members || []
  const images=options.data?.media.filter(m=>m.mime?.startsWith('image/')) || []
  const cover=images.find(m=>m.id===form.cover)
  const style='h-9 w-full rounded-lg border border-[var(--c-hairline)] px-3 text-sm'
  return <>
    {options.failed && <p role="alert">{t('成员、媒体和链接索引加载失败，请刷新。','Unable to load members, media and links. Please refresh.')}</p>}
    <div className="space-y-2">
      <Label>{t('作者成员','Authors')}</Label>
      <div className="flex flex-wrap gap-2">
        {members.map(m=><button type="button" key={m.id} aria-pressed={form.authors.includes(m.id)}
          className="cursor-pointer rounded-full border border-[var(--c-hairline)] px-3 py-1 text-sm aria-pressed:bg-[var(--c-accent)] aria-pressed:text-[var(--c-accent-fg)]"
          onClick={()=>change({authors:form.authors.includes(m.id)?form.authors.filter(id=>id!==m.id):[...form.authors,m.id]})}>
          {m.name}{form.authors.includes(m.id) && <X className="ml-1 inline" size={12}/>}
        </button>)}
        {!members.length && options.data && <span className="text-xs">{t('暂无成员，可直接填写署名。','No members yet. Enter a byline below.')}</span>}
      </div>
      <Label htmlFor="byline">{t('备用署名（未选择成员时显示）','Byline when no members are selected')}</Label>
      <Input id="byline" value={form.author} onChange={e=>change({author:e.target.value})}/>
    </div>
    <div className="space-y-1">
      <Label htmlFor="post-aliases">{t('双向链接别名（逗号分隔）','Wiki aliases (comma-separated)')}</Label>
      <Input id="post-aliases" value={form.aliasesText} onChange={e=>change({aliasesText:e.target.value})}/>
    </div>
    <div className="space-y-1">
      <Label htmlFor="post-minutes">{t('阅读时长（分钟，留空自动估算）','Reading minutes (empty for estimate)')}</Label>
      <Input id="post-minutes" type="number" min={1} value={form.readingMinutes}
        onChange={e=>change({readingMinutes:e.target.value})}/>
    </div>
    <div className="space-y-2">
      <Label htmlFor="post-cover">{t('文章封面','Cover image')}</Label>
      <OptionSelect id="post-cover" className={style} value={String(form.cover || 'none')}
        onValueChange={v=>change({cover:v==='none'?null:Number(v)})}>
        <Option value="none">{t('自动生成','Generated cover')}</Option>
        {images.map(m=><Option key={m.id} value={String(m.id)}>{m.filename}</Option>)}
      </OptionSelect>
      {cover && <img className="max-h-40 w-full rounded-lg object-contain" src={cover.url} alt={cover.alt || ''}/>}
      {!form.cover && <OptionSelect className={style} value={form.coverStyle} onValueChange={coverStyle=>change({coverStyle})}>
        {Object.entries({auto:t('自动','Auto'),mist:t('柔雾','Mist'),sunrise:t('晨光','Sunrise'),ocean:t('深海','Ocean'),dusk:t('暮色','Dusk')})
          .map(([value,label])=><Option key={value} value={value}>{label}</Option>)}
      </OptionSelect>}
    </div>
  </>
}
