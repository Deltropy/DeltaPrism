import { z } from 'zod'
import { estimateReadingMinutes } from './reading-time'

const id=z.number().int().positive()
const metadata=z.object({
  authors:z.array(id).transform(ids=>[...new Set(ids)]).optional(),
  author:z.string().trim().optional(),
  cover:id.nullable().optional(),
  coverStyle:z.enum(['auto','mist','sunrise','ocean','dusk']).optional(),
  readingMinutes:id.nullable().optional(),
  aliases:z.array(z.string().trim().min(1)).optional(),
})

export function postFields(body:Record<string,unknown>){
  const fields=metadata.parse(body)
  if(fields.readingMinutes===null){
    fields.readingMinutes=Math.max(...[body.markdownEn,body.markdownZh].map(value=>
      estimateReadingMinutes(typeof value==='string'?value:'')))
  }
  return fields
}
