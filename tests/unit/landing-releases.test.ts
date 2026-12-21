import { describe,it,expect } from 'vitest'
import { artifact,describe as states,transition,change,type Version } from '@/lib/landing/state'

const now=Date.parse('2026-01-01T00:00:00Z')
const date=(offset:number)=>new Date(now+offset).toISOString()
const row=(id:number,publishAt:string|null):Version=>({
  id,slug:'demo',version:String(id),productId:'p1',digest:'test',releaseKey:String(id),
  publishAt,createdAt:date(-300),updatedAt:date(-200),
})
const rows=[row(1,date(-100)),row(2,date(0)),row(3,date(200)),row(4,null)]

describe('landing releases',()=>{
  it('switches at the scheduled instant without publishing drafts',()=>{
    expect(states(rows,now).map(v=>v.status)).toEqual(['history','active','scheduled','draft'])
    expect(states(rows,now+200).map(v=>v.status)).toEqual(['history','history','active','draft'])
  })
  it('rolls back and cancels upcoming switches together',()=>{
    const diff=transition(rows,{action:'rollback',id:1},now+100)
    expect(diff).toEqual([{id:3,publishAt:null,retired:false},{id:1,publishAt:date(100),retired:false}])
    expect(()=>transition(rows,{action:'rollback',id:4},now)).toThrow()
    expect(()=>transition(rows,{action:'cancel',id:3},now+200)).toThrow()
  })
  it('restores CMS with no older version reactivated',()=>{
    const diff=transition(rows,{action:'restore',id:2},now)
    expect(states(rows.map(v=>({...v,...diff.find(x=>x.id===v.id)})),now+500).map(v=>v.status))
      .toEqual(['retired','retired','draft','draft'])
  })
  it('rejects ambiguous timestamps and conflicting schedules',()=>{
    expect(change.safeParse({action:'publish',id:4,at:'2027-01-01T08:30:00'}).success).toBe(false)
    expect(()=>transition(rows,{action:'publish',id:4,at:date(500)},now)).toThrow()
    expect(()=>transition(rows,{action:'publish',id:4,at:date(-100)},now)).toThrow()
    expect(transition(rows,{action:'publish',id:4,at:'2026-01-02T08:00:00+08:00'},now+300)[0].publishAt)
      .toBe('2026-01-02T00:00:00.000Z')
  })
  it('separates embeds from reviewed bundles',()=>{
    const data={api:1,version:'1.0',slug:'pilot'}
    const bundle={...data,script:'prism:landing',css:''}
    const externalUrl='https://example.org/demo'
    expect(artifact.safeParse(bundle).success).toBe(true)
    expect(artifact.safeParse({...data,externalUrl}).success).toBe(true)
    for(const bad of [{...bundle,externalUrl},{...data,externalUrl:'javascript:void(0)'},{...bundle,api:2},
      {...bundle,version:'../test'},{...data,script:'missing',css:''}]) expect(artifact.safeParse(bad).success).toBe(false)
  })
})
