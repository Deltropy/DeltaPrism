'use client'
import { useEffect,useState } from 'react'
import { ShieldCheck,History,KeyRound } from 'lucide-react'
import { Tabs,TabsContent,TabsList,TabsTrigger } from '../../ui/tabs'
import { Factor } from './factor'
import { Tokens } from './tokens'
import { Events } from './events'
import { muted,request,SecretResult,useText,type Overview,type Result } from './shared'

export function SecurityCenter({initial,email}:{initial:string;email:string}){
  const t=useText()
  const [tab,setTab]=useState(initial)
  const [data,setData]=useState<Overview>()
  const [error,setError]=useState('')
  const [secret,setSecret]=useState('')
  const [busy,setBusy]=useState(false)
  const errors:Record<string,string>={
    credentials:t('请核对密码和动态验证码。每个验证码只能使用一次。','Check your password and code. Each code works only once.'),
    invalid:t('验证码无效，请检查验证器时间。','Invalid code. Check your authenticator clock.'),
    limited:t('尝试次数过多，5 分钟后再试。','Too many attempts. Retry in five minutes.'),
    changed:t('账户状态已变化，请刷新。','Account state changed. Reload this page.'),
    expired:t('二维码已过期，请取消并重新设置。','Setup expired. Cancel and restart setup.'),
    input:t('请检查输入内容。','Check the input fields.'),
  }
  async function load(){
    try{setData(await request<Overview>())}catch{setError(t('无法读取安全设置，请重新登录并刷新。','Cannot load security settings. Sign in again and refresh.'))}
  }
  useEffect(()=>{void load()},[])
  async function run(cmd:object){
    setError('');setBusy(true)
    try{
      const result=await request<Result>('',cmd)
      if(result.token || result.codes?.length)setSecret(result.token || result.codes!.join('\n'))
      if(!result.qr)await load()
      return result
    }catch(e){
      setError((e instanceof Error && errors[e.message])||t('操作未完成，请刷新确认状态。','Operation incomplete. Refresh to check the status.'))
    }finally{setBusy(false)}
  }
  return <section className="mx-auto max-w-5xl space-y-5">
    <header>
      <h2 className="text-xl font-semibold">{t('账户安全','Account security')}</h2>
      <p className={muted}>{email}</p>
    </header>
    {error && <p role="alert" className="text-sm text-[var(--c-danger)]">{error}</p>}
    {secret?<SecretResult value={secret} close={()=>setSecret('')}/>:
      data && <Tabs inert={busy} value={tab} onValueChange={v=>{setTab(v);setError('')}}>
        <TabsList>
          <TabsTrigger value="factor"><ShieldCheck size={14}/>{t('双因素认证','Two-factor')}</TabsTrigger>
          <TabsTrigger value="tokens"><KeyRound size={14}/>{t('访问令牌','Tokens')} · {data.tokens.filter(r=>r.state==='active').length}</TabsTrigger>
          <TabsTrigger value="audit"><History size={14}/>{t('操作审计','Audit log')}</TabsTrigger>
        </TabsList>
        <TabsContent value="factor"><Factor data={data} run={run}/></TabsContent>
        <TabsContent value="tokens"><Tokens data={data} run={run}/></TabsContent>
        <TabsContent value="audit"><Events/></TabsContent>
      </Tabs>}
    {(busy || (!data&&!error)) && <p role="status" className={muted}>{t('处理中…','Working…')}</p>}
  </section>
}
