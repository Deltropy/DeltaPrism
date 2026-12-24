'use client'
import { useEffect,useState } from 'react'
import { Mail, Users, History as Clock } from 'lucide-react'
import { Tabs,TabsContent,TabsList,TabsTrigger } from '../../ui/tabs'
import { OptionSelect,Option } from '../controls'
import { Compose } from './compose'
import { Groups } from './groups'
import { IssueHistory } from './history'
import { menu,muted,request,useLabels,type Catalog,type History,type Run } from './shared'

export function Newsletter(){
  const {t}=useLabels()
  const [data,setData]=useState<Catalog>()
  const [issue,setIssue]=useState<History>()
  const [tab,setTab]=useState('compose')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const errors:Record<string,string>={
    smtp:t('请先在设置中启用并配置 SMTP。','Enable and configure SMTP in Settings first.'),
    empty:t('没有符合本期订阅偏好的有效收件人。','No active subscribers match this issue.'),
    posts:t('部分文章已下线或受密码保护，请刷新。','Some posts are unavailable. Refresh the list.'),
    stale:t('投递状态已变更，请刷新后查看。','Delivery state changed. Refresh the history.'),
    group:t('分组成员已变更，请刷新。','Audience changed. Please refresh.'),
    storage:t('无法完成操作，请检查分组是否重名、数据库是否已迁移。','Check for duplicate group names or a missing database migration.'),
  }
  const run:Run=async work=>{
    setBusy(true);setError('')
    try{await work()}catch(e){
      setError((e instanceof Error && errors[e.message]) || t('操作未完成，请刷新确认状态。','Operation incomplete. Refresh to check the status.'))
    }finally{setBusy(false)}
  }
  async function reload(){setData(await request<Catalog>())}
  async function open(id:number){
    const result=await request<History>(undefined,id)
    await reload()
    setIssue(result);setTab('history')
  }
  useEffect(()=>{void run(reload)},[])
  return <div className="space-y-4">
    <h2 className="text-xl font-semibold">{t('邮件简报','Newsletter')}</h2>
    {error && <p role="alert" className="text-sm text-[var(--c-danger)]">{error}</p>}
    {data && <Tabs inert={busy} value={tab} onValueChange={v=>{setTab(v);setError('')}}>
      <TabsList>
        <TabsTrigger value="compose"><Mail size={14}/>{t('编排','Compose')}</TabsTrigger>
        <TabsTrigger value="history"><Clock size={14}/>{t('投递历史','History')} · {data.issues.length}</TabsTrigger>
        <TabsTrigger value="groups"><Users size={14}/>{t('订阅分组','Groups')} · {data.groups.length}</TabsTrigger>
      </TabsList>
      <TabsContent forceMount hidden={tab!=='compose'} value="compose"><Compose data={data} run={run} open={open}/></TabsContent>
      <TabsContent value="groups"><Groups data={data} run={run} reload={reload}/></TabsContent>
      <TabsContent value="history" className="space-y-4">
        {!data.issues.length?<p className={muted}>{t('暂无简报','No saved issues')}</p>:
          <OptionSelect className={menu+' w-full'} value={String(issue?.id || 'pick')} onValueChange={id=>id!=='pick' && run(()=>open(Number(id)))}>
            {!issue && <Option value="pick">{t('选择简报','Select an issue')}</Option>}
            {data.issues.map(row=><Option key={row.id} value={String(row.id)}>#{row.id} · {row.subject} · {row.audience}</Option>)}
          </OptionSelect>}
        {issue && <IssueHistory key={issue.id} issue={issue} setIssue={setIssue} run={run}/>}
      </TabsContent>
    </Tabs>}
    {busy && <p role="status" className={muted}>{t('处理中…','Working…')}</p>}
  </div>
}
