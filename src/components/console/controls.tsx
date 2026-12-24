'use client'

import * as Select from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog'
import { useSite } from '../theme-provider'

export function OptionSelect({value,onValueChange,children,id,className}:{
  value:string;onValueChange:(value:string)=>void;children:ReactNode;id?:string;className?:string
}) {
  return <Select.Root value={value} onValueChange={onValueChange}>
    <Select.Trigger id={id} className={className+' flex cursor-pointer items-center justify-between gap-2 focus-visible:ring-2 focus-visible:ring-[var(--accent)]'}>
      <Select.Value/><Select.Icon><ChevronDown size={14}/></Select.Icon>
    </Select.Trigger>
    <Select.Portal>
      <Select.Content position="popper" sideOffset={5} collisionPadding={8}
        className="z-[120] max-h-[var(--radix-select-content-available-height)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-[var(--c-hairline)] bg-[var(--c-elevated)] p-1 text-[13px] text-[var(--c-fg)] shadow-lg">
        <Select.Viewport>{children}</Select.Viewport>
      </Select.Content>
    </Select.Portal>
  </Select.Root>
}

export function Option({value,children}:{value:string;children:ReactNode}) {
  return <Select.Item value={value} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 outline-none data-[highlighted]:bg-[var(--c-muted)]">
    <Select.ItemText>{children}</Select.ItemText>
    <Select.ItemIndicator><Check size={14}/></Select.ItemIndicator>
  </Select.Item>
}

const Confirm = createContext<(text:string,action?:string)=>Promise<boolean>>(async()=>false)
export const useConfirm = ()=>useContext(Confirm)

export function ConfirmProvider({children}:{children:ReactNode}) {
  const zh=useSite().locale.startsWith('zh')
  const [action,setAction]=useState('')
  const [message,setMessage]=useState('')
  const pending=useRef<((result:boolean)=>void) | null>(null)
  function finish(ok:boolean) {
    pending.current?.(ok)
    pending.current=null
    setMessage('')
  }
  function ask(text:string,label='') {
    setAction(label)
    return new Promise<boolean>(resolve=>{
      pending.current?.(false)
      pending.current=resolve
      setMessage(text)
    })
  }
  return <Confirm.Provider value={ask}>
    {children}
    <Dialog open={!!message} onOpenChange={open=>{if(!open) finish(false)}}>
      <DialogContent aria-describedby={undefined} className="max-w-sm">
        <DialogTitle className="pr-7 break-words">{message}</DialogTitle>
        <div className="mt-6 flex justify-end gap-2 text-sm">
          <button className="rounded-lg border border-[var(--line)] px-4 py-2" onClick={()=>finish(false)}>{zh?'取消':'Cancel'}</button>
          <button className={'rounded-lg px-4 py-2 '+(action?'bg-[var(--c-accent)] text-[var(--c-accent-fg)]':'bg-red-600 text-white')} onClick={()=>finish(true)}>{action || (zh?'确认删除':'Delete')}</button>
        </div>
      </DialogContent>
    </Dialog>
  </Confirm.Provider>
}
