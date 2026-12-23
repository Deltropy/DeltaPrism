'use client'

import { useStory } from '../landing/use-story'
import { MotionConfig, useReducedMotion } from 'motion/react'
import { useSite } from '../theme-provider'
import type { ProductPoint } from '../landing/product-shell'
import { CliScene } from './cli-scene'
import { SeedScene } from './seed-scene'
import { PrismScene } from './prism-scene'
import './tour.css'

export type ProductKind = 'cli' | 'seed' | 'prism'

export function ProductTour({ kind, heading, steps }: {
  kind: ProductKind; heading: string; steps: ProductPoint[]
}) {
  const {step,choose:setStep,track,stage,trackStyle,stageStyle}=useStory(steps.length,kind!=='prism')
  const { locale } = useSite()
  const zh = locale.startsWith('zh')
  const reduced = useReducedMotion()
  return (
    <div ref={track} style={trackStyle}><div ref={stage} style={stageStyle}>
    <section className="dp-tour" data-product={kind}>
      <div className="dp-stage" aria-hidden="true">
        <MotionConfig reducedMotion="user">
          {kind === 'cli' && (reduced
            ? <div className="dp-terminal p-8">{steps[step].body}</div>
            : <CliScene step={step} />)}
          {kind === 'seed' && <SeedScene step={step} zh={zh}/>}
          {kind === 'prism' && <PrismScene step={step} zh={zh}/>}
        </MotionConfig>
      </div>
      <div className="dp-tour-copy">
        <h2 className="dp-display text-2xl font-medium sm:text-3xl">{heading}</h2>
        <div className="my-5 flex flex-wrap gap-2">
          {steps.map(({title}, i) => (
            <button type="button" key={title} aria-pressed={i === step} onClick={() => setStep(i)}
              className="min-h-11 rounded-full border border-[var(--line)] px-4 text-sm hover:border-current aria-pressed:bg-[var(--ink)] aria-pressed:text-[var(--surface)]">
              {title}
            </button>
          ))}
        </div>
        <div className="grid leading-relaxed text-[var(--dim)]">
          <p aria-live="polite" className="col-start-1 row-start-1">{steps[step].body}</p>
          {kind!=='prism' && steps.map(item=><p aria-hidden="true" key={item.title}
            className="invisible col-start-1 row-start-1">{item.body}</p>)}
        </div>
        <button type="button" onClick={() => setStep((step + 1) % steps.length)}
          className="mt-4 min-h-11 text-sm font-medium text-[var(--accent)]">
          {step === steps.length - 1 ? (zh ? '重新查看' : 'Start over') : (zh ? '下一步 →' : 'Next step →')}
        </button>
      </div>
    </section></div></div>
  )
}
