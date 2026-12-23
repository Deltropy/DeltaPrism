'use client'

import { ActionLink } from './product-action'
import { CliPreview } from '../products/cli-preview'
import { SeedScaffold } from '../products/seed-scaffold'
import { useSite } from '../theme-provider'
import { SeedManual } from '../products/seed-manual'
import { SeedOrbit } from '../products/seed-orbit'
import { Playground } from '../products/playground'
import { PrismStage, PrismWalkthrough, PrismLayouts, PrismLibrary } from '../products/prism-showcase'
import { TerminalArt } from '../products/hero-art'
import '../products/product-pages.css'
import { CustomSections } from '@/components/custom-sections'
import { useOptions } from '@/components/site-options'
import { ProductTour, type ProductKind } from '../products/product-tour'
import { CodeSnippet } from '../ui/code-snippet'
import { AllProducts } from './all-products'
import { ArrowUpRight } from 'lucide-react'
import { ChangelogView } from '@/components/changelog-view'
import type { ProductAction, ProductBlock, ProductChangelog, ProductPoint } from './product-types'
export type { ProductAction, ProductBlock, ProductChangelog, ProductPoint } from './product-types'

export function ProductShell({
  title,
  lede,
  kind,
  actions,
  example,
  blocks,
  changelog,
}: {
  title: string
  lede: string
  kind: ProductKind
  actions: ProductAction[]
  example: { heading: string; steps: ProductPoint[] }
  blocks: ProductBlock[]
  changelog?: ProductChangelog
}) {
  const { s, copy } = useOptions()
  const zh = useSite().locale.startsWith('zh')
  return (
    <main data-landing={kind}>
      <section className="product-intro">
        {kind === 'cli' && <TerminalArt />}
        {kind === 'seed' && <SeedOrbit/>}
        <div className="product-lead">
          <AllProducts />

          <h1 lang="en">
            {title}
          </h1>
          <p>{copy(`${kind}Intro`) || lede}</p>

          <div className="product-actions">
            {actions.map((action, index) => (
              <ActionLink key={action.href + action.label} action={index ? action : {
                ...action, label: copy(`${kind}Action`) || action.label,
                href: s[`${kind}Url`] || action.href,
                external: s[`${kind}Url`] ? s[`${kind}Url`]?.startsWith('https:') : action.external,
              }} solid={index === 0} />
            ))}
          </div>
          {kind === 'seed' && <SeedManual zh={zh}/>}
        </div>
        {kind === 'cli' && <CliPreview zh={zh}/>}
        {kind === 'seed' && <SeedScaffold zh={zh}/>}
        {kind === 'prism' && <PrismStage zh={zh}/>}
      </section>
      {kind==='prism' && <PrismWalkthrough zh={zh}/>}
      {kind==='prism' && <PrismLayouts zh={zh}/>}
      <section className="product-tour-wrap">
        <ProductTour kind={kind} {...example} />
      </section>

      <Playground kind={kind} />
      {kind==='prism' && <PrismLibrary zh={zh}/>}
      <CustomSections target={kind} />
      {blocks.map((block) => {
        if (block.kind === 'prose') {
          return (
            <section
              key={block.heading}
              className="mx-auto max-w-[1180px] border-t border-[var(--line)] px-4 py-14 sm:px-6 sm:py-20"
            >
              <h2 className="max-w-3xl text-[clamp(28px,4vw,44px)] font-medium leading-[1.1] dp-display">
                {block.heading}
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--dim)] sm:text-lg">{block.body}</p>
            </section>
          )
        }
        if (block.kind === 'grid') {
          return (
            <section
              key={block.heading}
              className="mx-auto max-w-[1180px] border-t border-[var(--line)] px-4 py-14 sm:px-6 sm:py-20"
            >
              <h2 className="max-w-3xl text-[clamp(28px,4vw,44px)] font-medium leading-[1.1] dp-display">
                {block.heading}
              </h2>
              {block.intro ? (
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--dim)]">{block.intro}</p>
              ) : null}
              <div className="feature-grid mt-8 grid gap-5 sm:grid-cols-2">
                {block.items.map((item) => (
                  <div key={item.title} className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
                    <h3 className="text-lg font-medium tracking-normal">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{item.body}</p>
                  </div>
                ))}
              </div>
            </section>
          )
        }
        if (block.kind === 'code') {
          return (
            <section id="start"
              key={block.heading}
              className="mx-auto max-w-[1180px] border-t border-[var(--line)] px-4 py-14 sm:px-6 sm:py-20"
            >
              <h2 className="max-w-3xl text-[clamp(28px,4vw,44px)] font-medium leading-[1.1] dp-display">
                {block.heading}
              </h2>
              {block.intro ? (
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--dim)]">{block.intro}</p>
              ) : null}
              <div className="mt-6 max-w-3xl">
                {block.samples.map((sample) => (
                  <div key={sample.code}>
                    {sample.caption ? (
                      <p className="mt-5 text-sm text-[var(--dim)]">{sample.caption}</p>
                    ) : null}
                    <CodeSnippet command={sample.code} />
                  </div>
                ))}
              </div>
            </section>
          )
        }
        return (
          <section
            key={block.heading}
            className="mx-auto max-w-[1180px] border-t border-[var(--line)] px-4 py-14 sm:px-6 sm:py-20"
          >
            <h2 className="text-[clamp(28px,4vw,44px)] font-medium leading-[1.1] dp-display">
              {block.heading}
            </h2>
            {block.intro ? (
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--dim)]">{block.intro}</p>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-3">
              {block.items.map((item) => (
                <ActionLink key={item.href + item.label} action={item} />
              ))}
            </div>
          </section>
        )
      })}
      {changelog ? (
        <section
          id="changelog"
          className="mx-auto max-w-[1180px] border-t border-[var(--line)] px-4 py-14 sm:px-6 sm:py-20"
        >
          <h2 className="max-w-3xl text-[clamp(28px,4vw,44px)] font-medium leading-[1.1] dp-display">
            {changelog.heading}
          </h2>
          {changelog.intro ? (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--dim)] sm:text-lg">
              {changelog.intro}
            </p>
          ) : null}
          <div className="mt-5 mb-6 flex flex-wrap items-center gap-4 text-sm">
            <a
              href={changelog.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] hover:underline"
            >
              <span>{changelog.viewAllLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          <div className="max-w-3xl">
            <ChangelogView
              initialEntries={changelog.entries}
              latestOnly
              sourceUrl={changelog.sourceUrl}
              linkBase={changelog.linkBase}
            />
          </div>
        </section>
      ) : null}
    </main>
  )
}
