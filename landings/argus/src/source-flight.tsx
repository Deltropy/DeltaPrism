import { MousePointer2 } from 'lucide-react'
import { SiteLogo } from './site-logo'

const sources = [
  ['github', 'GitHub', 12, 32, 'Project notes', '项目说明'],
  ['arxiv', 'arXiv', 36, 18, 'Preprint', '论文预印本'],
  ['scholar', 'Scholar', 62, 33, 'Citations', '引用文献'],
  ['official', 'Official', 85, 17, 'Official notice', '官方公告'],
  ['x', 'X', 87, 67, 'Recent posts', '最新动态'],
  ['reddit', 'Reddit', 61, 81, 'Personal account', '亲历分享'],
  ['hn', 'Hacker News', 38, 63, 'Discussion', '社区讨论'],
  ['wiki', 'Wikipedia', 14, 81, 'References', '参考资料'],
] as const

export const clamp = (v: number) => Math.min(1, Math.max(0, v))
export function ease(v: number) {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}

export function SourceFlight({ p, zh }: { p: number; zh: boolean }) {
  const intro = p < .2
  const enter = ease((p - .285) / .065)
  const sweep = clamp((p - .355) / .31) * 7
  const i = Math.min(6, Math.floor(sweep))
  const f = ease((sweep - i - .15) / .85)
  const from = sources[i], to = sources[i + 1]
  const x = from[2] + (to[2] - from[2]) * f
  const y = from[3] + (to[3] - from[3]) * f - Math.sin(Math.PI * f) * 6
  const gather = ease((p - .675) / .115)
  const opacity = intro ? 1 - ease((p - .065) / .06) : enter * (1 - ease((p - .72) / .043))
  if (!opacity) return null
  const closeUp = ease(1-Math.abs(p-.49)/.065)
  const second = ease(1-Math.abs(p-.58)/.048)
  const zoom = closeUp + .68*second
  const dx = -35*closeUp - 11*second
  const dy = 33*closeUp - 31*second
  const angle = (39 - 29*enter + 17*gather)*(1-zoom)
  const camera = `translate(${dx}%,${dy}%) rotateX(${angle}deg) rotateZ(${(-10+2.4*sweep)*(1-zoom)}deg) scale(${.8+.17*enter+.85*zoom})`
  return <div className="argus-space" aria-hidden="true" style={{ opacity }}>
    <div className="argus-plane" style={{transformOrigin: (50-dx)+'% '+(50-dy)+'%',
      transform: intro ? 'rotateX(28deg) rotateZ(-8deg) scale(1.02)' : camera}}>
      <svg className="argus-trail" viewBox="0 0 100 100" preserveAspectRatio="none">
        {sources.slice(1).map((site, n) => {
          const a = sources[n]
          const path = 'M' + a[2] + ' ' + a[3] + ' Q' + (a[2]+site[2])/2 + ' ' + ((a[3]+site[3])/2-12) + ' ' + site[2] + ' ' + site[3]
          return <g key={site[0]} opacity={1-gather}>
            <path d={path} strokeDasharray=".22 1" strokeWidth=".2" />
            {!intro && <path d={path} pathLength={1} stroke="var(--accent)" strokeWidth=".3" strokeDasharray="1"
              strokeDashoffset={1 - (n === i ? f : clamp(sweep-n))} />}
          </g>
        })}
      </svg>
      {sources.map(([id, name, left, top, record, label], n) => {
        const captured = !intro && p >= .355 && sweep >= n
        const focus = captured && sweep - n < .53
        const pull = ease((p - .675 - n * .005) / .08)
        return <div key={id} className="argus-source" data-captured={captured} data-focus={focus}
          style={{ left: (left + (50 - left)*pull)+'%', top: (top + (50 - top)*pull)+'%',
            transform: 'translate(-50%, -50%) scale(' + ((focus ? 1.22 : 1) - .65*pull) + ')',
            opacity: (1 - pull)*(1 - .5*gather) }}>
          <div><SiteLogo id={id} /></div>
          <span style={{opacity:1-gather}}>{id === 'official' && zh ? '官方网站' : name}</span>
          {captured && !gather && <small>{zh ? label : record}</small>}
        </div>
      })}
      {!intro && <div className="argus-pointer" style={{left:x+'%',top:y+'%',opacity:1-gather}}>
        <MousePointer2 size={46} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.4}/>
        <span>Argus · {String(Math.floor(sweep)+1).padStart(2,'0')}/08</span>
      </div>}
    </div>
  </div>
}
