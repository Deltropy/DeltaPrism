import { z } from 'zod'

export const sections=['brand','news','products','research','subscribe'] as const
export type Block=typeof sections[number]
const order=z.array(z.enum(sections)).length(sections.length).refine(items=>new Set(items).size===sections.length)
export const appearanceSchema=z.object({
  font:z.enum(['brand','modern','editorial','technical']).default('brand'),
  header:z.enum(['auto','solid']).default('auto'),
  footer:z.enum(['full','compact']).default('full'),
  tiles:order.default(['products','brand','news','research','subscribe']),
  classic:order.default([...sections]),
}).strict()
export type Appearance=z.infer<typeof appearanceSchema>
export function appearance(input:unknown):Appearance{
  const result=appearanceSchema.safeParse(input)
  return result.success?result.data:appearanceSchema.parse({})
}
export function homeOrder(input:unknown,style:'tiles'|'classic',ocean=false){
  const list=appearance(input)[style]
  return ocean?['brand' as const,...list.filter(k=>k!=='brand')]:list
}

const sans='system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'
const serif='Georgia, "Songti SC", "Noto Serif CJK SC", serif'
export const fonts={
  brand:{body:'',title:''},
  modern:{body:sans,title:sans},
  editorial:{body:sans,title:serif},
  technical:{body:sans,title:'"SFMono-Regular", Consolas, monospace'},
}
export const palettes=[
  ['海蓝','Ocean','#1659bc','#95c2ff'],
  ['松绿','Pine','#086859','#74d7ba'],
  ['鸢尾','Iris','#6941bd','#c7adff'],
  ['朱砂','Clay','#a63c26','#ffa68e'],
] as const
