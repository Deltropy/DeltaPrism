import { useEffect, useRef, useState } from 'react'

export function useStory(count:number, enabled=true) {
  const track=useRef<HTMLDivElement>(null)
  const stage=useRef<HTMLDivElement>(null)
  const [step,setStep]=useState(0)
  const [pinned,setPinned]=useState(false)
  const [height,setHeight]=useState(0)
  const [top,setTop]=useState(0)
  useEffect(()=>{
    if(!enabled || !stage.current) return
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const measure=()=>{
      const height=stage.current!.offsetHeight
      const header=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72
      setHeight(height)
      setPinned(!media.matches && height+header+32<=innerHeight)
      setTop(Math.round((innerHeight-height+header)/2))
    }
    const observer=new ResizeObserver(measure)
    observer.observe(stage.current)
    measure()
    media.addEventListener('change',measure)
    window.addEventListener('resize',measure)
    return ()=>{
      observer.disconnect()
      media.removeEventListener('change',measure)
      window.removeEventListener('resize',measure)
    }
  },[enabled])
  useEffect(()=>{
    if(!pinned) return
    const update=()=>{
      const el=track.current!
      const progress=(top-el.getBoundingClientRect().top)/(el.offsetHeight-stage.current!.offsetHeight)
      setStep(Math.min(count-1,Math.max(0,Math.floor(progress*count))))
    }
    update()
    window.addEventListener('scroll',update,{passive:true})
    return ()=>window.removeEventListener('scroll',update)
  },[pinned,top,count])
  function choose(i:number) {
    setStep(i)
    if(!pinned) return
    const el=track.current!
    const distance=el.offsetHeight-stage.current!.offsetHeight
    window.scrollBy({top:el.getBoundingClientRect().top-top+distance*(i+.5)/count,behavior:'instant'})
  }
  return {step,choose,pinned,track,stage,
    trackStyle:pinned?{height:`calc(${height}px + ${count*58}svh)`}:undefined,
    stageStyle:pinned?{position:'sticky' as const,top}:undefined}
}
