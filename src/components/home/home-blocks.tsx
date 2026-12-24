import { Fragment,type ReactNode } from 'react'
import { homeOrder,type Block } from '@/lib/appearance'
import { useOptions } from '../site-options'

export function HomeBlocks({style,ocean,blocks}:{
  style:'classic'|'tiles';ocean?:boolean;blocks:Partial<Record<Block,ReactNode>>
}){
  const {s}=useOptions()
  return homeOrder(s.appearance,style,ocean).map(id=><Fragment key={id}>{blocks[id]}</Fragment>)
}
