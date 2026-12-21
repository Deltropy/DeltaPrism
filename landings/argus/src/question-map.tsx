import { useEffect, useState } from 'react'
import { GitBranch } from 'lucide-react'
import type { ResearchPlan } from './research-plan'
import { ease } from './source-flight'
import './question-map.css'

const positions = [[26,19],[72,27],[26,50],[72,72],[26,81]]
const point = (x:number,y:number) => ({left:x+'%',top:y+'%'})

function curve(x:number, y:number, u:number, v:number) {
  const mid = (x+u)/2
  return 'M' + x + ' ' + y + ' C' + mid + ' ' + y + ' ' + mid + ' ' + v + ' ' + u + ' ' + v
}

export function QuestionMap({plan, p, reduced}: {plan: ResearchPlan; p: number; reduced: boolean}) {
  const [small, setSmall] = useState(false)
  useEffect(() => {
    const phone = matchMedia('(max-width: 760px)')
    const update = () => setSmall(phone.matches)
    update()
    phone.addEventListener('change', update)
    return () => phone.removeEventListener('change', update)
  }, [])
  const zoom = reduced ? 0 : ease((p-.221)/.057)
  const x = small ? 13 : 50
  const scale = 1 + zoom * (small ? .28 : .95)
  const camera = 'translate(' + (small ? -22 : -57)*zoom + '%, ' + (small ? 23 : 44)*zoom + '%) scale('+scale+')'
  return <div className="argus-tree" style={{transform:camera,transformOrigin:x+'% 50%',
    opacity:reduced ? 1 : 1-ease((p-.296)/.036)}}>
    {plan.branches.map(([title, ...leaves], i) => {
      const [u,v] = small ? [43,12+i*19] : positions[i]
      const direction = u > x ? 1 : -1
      const end = small ? 82 : u + direction * 17
      const grow = reduced ? 1 : ease((p-.095-i*.008)/.048)
      const reach = reduced ? 1 : ease((p-.14-i*.008)/.041)
      const focus = i === 1
      return <div key={title} className="argus-limb" style={{opacity:focus ? 1 : 1-.93*zoom}}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={curve(x,50,u,v)} pathLength={1} strokeDasharray="1" strokeDashoffset={1-grow}/>
          {leaves.map((leaf,j) => <path key={leaf} d={curve(u,v,end,v+(j?1:-1)*(small?4.3:6))}
            pathLength={1} strokeDasharray="1" strokeDashoffset={1-reach}/>)}
        </svg>
        <b style={{...point(u,v),opacity:grow}}>{title}</b>
        {leaves.map((leaf,j) => <span key={leaf} style={{...point(end,v+(j?1:-1)*(small?4.3:6)),opacity:reach}}
          data-selected={focus && !j && zoom>.4}>{leaf}</span>)}
      </div>
    })}
    <div className="argus-root" style={{...point(x,50),opacity:1-zoom}}>
      <GitBranch size={19}/>{plan.subject}
    </div>
  </div>
}
