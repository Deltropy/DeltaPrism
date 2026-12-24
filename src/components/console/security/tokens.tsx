import { useState } from 'react'
import { Plus,KeyRound } from 'lucide-react'
import { Button } from '../../ui/button'
import { Input } from '../../ui/input'
import { Card } from '../../ui/card'
import { Option,OptionSelect,useConfirm } from '../controls'
import { Credentials,menu,muted,useText,type Props } from './shared'

export function Tokens({data,run}:Props){
  const t=useText()
  const confirm=useConfirm()
  const [creating,create]=useState(false)
  const [scope,setScope]=useState('read')
  const [days,setDays]=useState('30')
  const access={read:t('只读','Read only'),write:t('读写','Read & write')}
  const labels={active:t('有效','Active'),revoked:t('已撤销','Revoked'),expired:t('已过期','Expired')}
  return <Card className="space-y-4 p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><KeyRound size={16}/>{t('个人访问令牌','Personal access tokens')}</h3>
      {!creating && <Button onClick={()=>{setScope('read');setDays('30');create(true)}}><Plus size={14}/>{t('创建令牌','New token')}</Button>}
    </div>
    <p className={muted}>{t('可用于 MCP 及 Console 的文章、动态、媒体 API。使用 Authorization: Bearer 发送。读写令牌还可以执行 MCP 管理操作。','Use Authorization: Bearer with MCP and Console article, moment and media APIs. Write access includes administrative MCP actions.')}</p>
    {creating && <form className="space-y-4 rounded-lg border border-[var(--line)] p-4" onSubmit={async e=>{
      e.preventDefault()
      const fields=Object.fromEntries(new FormData(e.currentTarget))
      if(await run({...fields,action:'issue',scope,days:Number(days)}))create(false)
    }}>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-auto space-y-1 text-xs">{t('令牌名称','Token name')}
          <Input name="label" placeholder="Studio MCP" required maxLength={60}/></label>
        <div className="space-y-1 text-xs"><label htmlFor="pat-scope">{t('权限','Access')}</label>
          <OptionSelect id="pat-scope" className={menu} value={scope} onValueChange={setScope}>
            <Option value="read">{access.read}</Option><Option value="write">{access.write}</Option>
          </OptionSelect>
        </div>
        <div className="space-y-1 text-xs"><label htmlFor="pat-days">{t('有效期','Lifetime')}</label>
          <OptionSelect id="pat-days" className={menu} value={days} onValueChange={setDays}>
            {[1,7,30,90,180,365].map(n=><Option key={n} value={String(n)}>{n+t(' 天',n===1?' day':' days')}</Option>)}
          </OptionSelect>
        </div>
      </div>
      <Credentials factor={data.enabled}/>
      <div className="flex gap-2">
        <Button type="submit">{t('生成令牌','Generate token')}</Button>
        <Button type="button" variant="ghost" onClick={()=>create(false)}>{t('取消','Cancel')}</Button>
      </div>
    </form>}
    {!data.tokens.length && !creating && <p className="py-6 text-center text-sm">{t('尚未创建令牌','No personal tokens yet')}</p>}
    {data.tokens.map(row=><div key={row.id} className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-4">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <strong className="break-all">{row.label}</strong><code className={muted}>#{row.id} · …{row.suffix}</code>
          <span className="rounded-md bg-[var(--c-muted)] px-2 py-1 text-xs">{access[row.scope]} · {labels[row.state]}</span>
        </div>
        <div className={muted}>{t('到期 ','Expires ')}{new Date(row.expires).toLocaleString()} · {t('最近使用 ','Last used ')}{row.used?new Date(row.used).toLocaleString():t('从未','Never')}</div>
      </div>
      {row.state==='active' && <Button size="sm" variant="destructive" onClick={async()=>{
        if(await confirm(t('立即撤销令牌 ','Revoke token ')+row.label+'?',t('撤销','Revoke')))await run({action:'revoke',id:row.id})
      }}>{t('撤销','Revoke')}</Button>}
    </div>)}
  </Card>
}
