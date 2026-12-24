import { z } from 'zod'

// Logical paths only. Moving media must never change a published URL or object key.
export const mediaFolder=z.string().trim().max(160).refine(value=>{
  if(!value)return true
  if(value==='*')return false
  const segments=value.split('/')
  return segments.length<=8 && segments.every(part=>part.length>0 && part===part.trim() &&
    part!=='.' && part!=='..' && !/[\\\p{Cc}]/u.test(part))
},'Invalid folder path')
