'use client'

import React, { useMemo } from 'react'
import { useStory } from './use-story'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { ChevronRight, ArrowRight, RotateCcw } from 'lucide-react'
import { useSite } from '@/components/theme-provider'

const REVISIONS = [0, 1, 2, 1] as const

export function ContractDemo() {
  const { locale, t } = useSite()
  const {step:scene,choose,pinned,track,stage,trackStyle,stageStyle}=useStory(4)
  const zh=locale.startsWith('zh')

  const dateLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })
    return [0, 1, 2].map((i) => fmt.format(new Date(2026, i * 3, 1)))
  }, [locale])

  const revision = REVISIONS[scene]
  const days = revision === 2 ? 45 : 30
  const page = revision ? 12 : 8
  const answerText = t.answer.replace('#', String(days))
  const citeText = `${t.cite.replace('#', String(revision + 1)).replace('@', String(page))} · § 4.2`

  const handleDateClick = (idx: number) => {
    choose(idx === 1 && scene === 2 ? 3 : idx)
  }
  const actionLabel = scene === 3 ? t.demoReplay : (zh?'下一步':'Next step')

  return (
    <section
      id="example"
      className="mx-auto w-[min(90%,760px)] border-b border-[var(--line)] py-16 sm:py-24"
    >
      <small className="text-sm text-[var(--dim)]">01 &nbsp; / &nbsp; {t.how}</small>
      <h2 className="mt-5 text-[clamp(34px,5vw,66px)] font-medium dp-display">
        {t.due}
      </h2>

      <div ref={track} style={trackStyle} className="mt-10">
        <div ref={stage} style={stageStyle}>
        <MotionConfig reducedMotion="user">
        <article
        className="overflow-hidden rounded-3xl p-4 sm:p-7"
        style={{ background: 'linear-gradient(130deg, var(--panel), var(--end))' }}
      >
        <small className="text-[13px] text-[var(--dim)]">{t.sample}</small>

        <div className="mt-3 mb-7 flex items-center gap-3">
          <div className="grid flex-1 grid-cols-3 gap-2">
            {dateLabels.map((label, i) => {
              const pressed = i === revision
              const highlightDate = scene === 3 && pressed
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => handleDateClick(i)}
                  className={`min-h-[44px] rounded-full px-1 py-2 text-xs sm:px-3 sm:text-sm font-medium transition-all ${
                    pressed
                      ? 'bg-[var(--ink)] text-[var(--surface)]'
                      : 'bg-[var(--surface)] text-[var(--ink)] hover:opacity-80'
                  }`}
                >
                  <span className={highlightDate ? 'dp-ink' : undefined}>{label}</span>
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={()=>choose((scene+1)%4)}
            aria-label={actionLabel}
            title={actionLabel}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--dim)] text-[var(--ink)] transition-opacity hover:opacity-75"
          >
            {scene === 3 ? (
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="grid min-h-[220px] grid-cols-[34%_14%_52%] items-center pb-6">
          {/* Document Stack */}
          <div className="relative mx-auto w-[86%] max-w-[168px] -rotate-[5deg]">
            {[4, 3, 2, 1].map((n) => (
              <div
                key={n}
                aria-hidden="true"
                className="absolute inset-0 rounded-lg border border-[var(--line)] bg-[var(--surface)] shadow-md transition-all duration-500"
                style={{
                  opacity: scene > 0 ? 1 : 0,
                  transform: scene > 0 ? `translate(${-4 * n}px, ${3 * n}px)` : 'translate(0, 0)',
                }}
              />
            ))}
            <motion.div
              key={scene}
              initial={{ opacity: 0.35, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="relative rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3.5 text-sm shadow-lg"
            >
              <b className="font-semibold">§ 4.2</b>
              <div
                className="my-2.5 h-6"
                style={{
                  background: 'repeating-linear-gradient(var(--line) 0 3px, transparent 3px 9px)',
                }}
              />
              <div className="rounded bg-[var(--panel)] py-1 text-center text-2xl font-semibold text-[var(--accent)]">
                <span className={scene === 2 ? 'dp-ink' : undefined}>
                  {scene === 2 && <del className="mr-1.5 text-sm opacity-70">30</del>}
                  {days}
                </span>
              </div>
              <div
                className="my-2.5 h-6"
                style={{
                  background: 'repeating-linear-gradient(var(--line) 0 3px, transparent 3px 9px)',
                }}
              />
              <small className="block text-right tabular-nums text-[var(--dim)]">
                <span className={scene === 1 ? 'dp-ink' : undefined}>{page}</span>
              </small>
            </motion.div>
          </div>

          {/* Trace Line */}
          <svg className="mx-auto w-[88%] text-[var(--accent)]" viewBox="0 0 100 24" aria-hidden="true">
            <path d="M0 12H98" fill="none" stroke="currentColor" strokeDasharray="3 5" />
            <circle
              cx="7"
              cy="12"
              r="5"
              fill="currentColor"
              className={pinned ? 'dp-trace-dot' : undefined}
            />
          </svg>

          {/* Reply */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${locale}-${scene}`}
              initial={{ opacity: 0.25, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0.25 }}
              transition={{ duration: 0.35 }}
              className="pl-2"
              aria-live="polite"
            >
              <small className="flex items-center gap-1.5 font-semibold text-[var(--ink)]">
                <img src="/deltarag.svg" width={18} height={18} alt="" className="dp-invert-dark" />
                DeltaRAG Studio
              </small>
              <strong className="my-2.5 block text-[clamp(18px,2.4vw,25px)] leading-tight dp-title">
                <span className={scene === 0 || scene === 2 || scene === 3 ? 'dp-ink' : undefined}>
                  {answerText}
                </span>
              </strong>
              <div className="text-sm text-[var(--dim)]">
                <span className={scene === 1 ? 'dp-ink' : undefined}>{citeText}</span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 4-step progress bar */}
        <div className="mt-2 mb-5 flex gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3].map((idx) => (
            <i
              key={idx}
              className="h-[3px] flex-1 rounded-full transition-colors duration-300"
              style={{
                background: idx <= scene ? 'var(--accent)' : 'var(--line)',
              }}
            />
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-5">
          <b className="font-mono text-xs whitespace-nowrap text-[var(--accent)]">
            0{scene + 1} / 04
          </b>
          <div className="grid min-w-0 flex-1">
            {t.demoTitles.map((title,i)=>
              <div key={i} className="col-start-1 row-start-1 transition-opacity motion-reduce:transition-none"
                aria-hidden={i!==scene} style={{opacity:i===scene?1:0,visibility:i===scene?'visible':'hidden'}}>
                <h3 className="text-lg font-semibold tracking-normal sm:text-xl">{title}</h3>
                <p className="mt-1.5 text-[16px] leading-relaxed text-[var(--dim)]">{t.demoNotes[i]}</p>
              </div>)}
          </div>
        </div>
      </article>
        </MotionConfig>
        </div>
      </div>

      <p className="my-7 text-lg leading-relaxed tracking-normal sm:text-xl">{t.mechanism}</p>

      <details className="group border-b border-[var(--line)]">
        <summary className="flex cursor-pointer list-none items-center gap-2 py-5 text-lg font-medium">
          <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
          <span>{t.ingest}</span>
        </summary>
        <p className="pb-6 text-base leading-relaxed text-[var(--dim)] sm:text-lg">{t.index}</p>
      </details>

      <details className="group border-b border-[var(--line)]">
        <summary className="flex cursor-pointer list-none items-center gap-2 py-5 text-lg font-medium">
          <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
          <span>{t.query}</span>
        </summary>
        <p className="pb-6 text-base leading-relaxed text-[var(--dim)] sm:text-lg">{t.retrieve}</p>
      </details>
    </section>
  )
}
