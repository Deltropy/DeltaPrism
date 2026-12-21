
import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowDownRight } from 'lucide-react'
import { researchPlan } from './research-plan'
import { SourceFlight, clamp, ease } from './source-flight'
import './story.css'
import { ResearchBrief } from './research-brief'
import { QuestionMap } from './question-map'

export function ArgusScanDemo({zh,sampleQuestion,intro,evidence}: {zh:boolean;sampleQuestion?:string|null;intro?:string|null;evidence:boolean}) {
  const t = (cn: string, en: string) => zh ? cn : en
  const sample = sampleQuestion || t('小型开源团队如何获得研究资助？', 'How can a small open-source team get research funding?')
  const [input, setInput] = useState<string>()
  const [progress, setProgress] = useState(0)
  const [reduced, setReduced] = useState(false)
  const story = useRef<HTMLElement>(null)
  const question = input?.trim() || sample
  const plan = researchPlan(question, zh, /30\s*(天|days)|本月|this month/i.test(question))
  const p = progress
  const step = p < .12 ? 0 : p < .32 ? 1 : p < .685 ? 2 : p < .82 ? 3 : 4
  const chapters = [
    [t('你想跟踪什么问题？', 'What would you like to track?'), intro || t('试试下面的例子，或输入自己的问题。向下滚动查看模拟结果，不会发起真实搜索。', 'Use the example or type a question. Scroll to explore a simulation with sample data.')],
    [t('把问题拆成五个方向', 'Break the question into smaller ones'), t('沿着每条分支，都能看到一个具体问题，以及可以去哪里查证。', 'Argus maps out five lines of inquiry and identifies sources for each one.')],
    [t('从不同平台寻找答案', 'Search across sources'), t('Argus 跨平台追踪同一条信息，在社区讨论中找线索，再查阅论文和官方公告。', 'Argus follows leads from community discussions back to papers and official announcements.')],
    [t('回到原文，核对说法', 'Check the claim against the original'), t('把社区里的说法和原文放在一起，看看哪些细节值得相信。', 'Compare a community claim with the original passage to see what the source actually says.')],
    [t('这次更新，影响你的计划吗？', 'What changes for you?'), t('Argus 把核实过的事实、最新变化和下一步建议整理成简报，继续跟踪未解决的问题。', 'Review the facts, see what changed and decide what to do next. Argus keeps watching open questions.')],
  ]
  useEffect(() => {
    const node = story.current!
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function update() {
      frame = 0
      const rect = node.getBoundingClientRect()
      const pin = node.firstElementChild as HTMLElement
      const top = parseFloat(getComputedStyle(pin).top) || 0
      setProgress(clamp((top - rect.top) / Math.max(1, rect.height - pin.offsetHeight)))
      setReduced(media.matches)
    }
    function queue() { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    media.addEventListener('change', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      media.removeEventListener('change', queue)
    }
  }, [])

  const highlight = reduced ? 1 : ease((p-.75)/.045)
  const merge = ease((p - .696) / .052)
  return <section id="scan" data-product="argus" ref={story} className="argus-story">
    <div className="argus-pin" data-step={step}>
      <div className="argus-caption" key={step}>
        <small>ARGUS &nbsp; / &nbsp; 0{step+1} / 05 &nbsp; · &nbsp; {t('模拟演示','SIMULATION')}</small>
        <h2 className="dp-display">{chapters[step][0]}</h2>
        <p>{chapters[step][1]}</p>
      </div>
      <div className="argus-scene">
        <SourceFlight p={reduced ? [0,.23,.55,.79,1][step] : p} zh={zh}/>
        {step === 0 && <form className="argus-prompt" style={{opacity:reduced ? 1 : 1-ease((p-.065)/.055)}}
          onSubmit={event => {
            event.preventDefault()
            const node = story.current!
            const offset = node.getBoundingClientRect().top + scrollY - 54
            window.scrollTo({top:offset+(node.offsetHeight-node.firstElementChild!.clientHeight)*.21,behavior:reduced?'instant':'smooth'})
          }}>
          <textarea rows={1} id="argus-question"
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing && !event.shiftKey) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }} aria-label={t('调研问题','Research question')} value={input ?? sample}
            onChange={event => setInput(event.target.value)} maxLength={150} required/>
          <button aria-label={t('展开调研','Start research')} disabled={!question || input?.trim() === ''}><ArrowDownRight/></button>
        </form>}
        {(reduced ? step === 1 : p >= .098 && p < .33) && <QuestionMap plan={plan} p={p} reduced={reduced}/>}
        {step === 3 && <div className="argus-merge" style={{opacity:reduced ? 1 : merge,
          transform:reduced ? 'none' : 'perspective(900px) rotateX('+16*(1-merge)+'deg) scale('+(.52+.48*merge+.07*highlight)+')'}}>
          <small>{t('社区说法','Community claim')}</small>
          <p>“{plan.rumor}”</p>
          <hr/>
          <small>{plan.branches[1][1]} · {t('第 3 段','Paragraph 3')}</small>
          <blockquote><mark style={{backgroundSize:highlight*100+'% 100%'}}>{plan.quote}</mark></blockquote>
          <strong style={{opacity:highlight}}>{plan.branches[2][1]} · {t('原文已确认','Confirmed by the source')}</strong>
        </div>}
        {step === 4 && <ResearchBrief {...{plan,question,zh,p,reduced}}/>}
      </div>
      <div className="argus-progress"><ArrowDown size={16}/><span><i style={{transform:'scaleX('+p+')'}}/></span>
        <a href={evidence ? "#architecture" : "#landing-end"}>{step === 4 ? (evidence ? t('查看核验示例','See verification examples') : t('继续阅读','Continue')) : t('跳过演示','Skip demo')}</a></div>
    </div>
  </section>
}
