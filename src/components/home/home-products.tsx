import Image from 'next/image'
import { newProductLabel, productPath } from '@/lib/products'
import { useOptions } from '@/components/site-options'
import { useSite } from '@/components/theme-provider'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { ArtCanvas } from '@/components/art-canvas'

export function HomeProducts({ isZh }: { isZh: boolean }) {
  const { locale } = useSite()
  const { copy, products } = useOptions()
  const newText = newProductLabel(locale)
  const bySlug = (slug:string)=>products.find(item=>item.slug===slug)
  const summary = (slug:string)=>(isZh && bySlug(slug)?.summaryZh) || bySlug(slug)?.summary
  const featured = ['deltarag','cli','deltaseed','deltaprism']
  const full = featured.every(bySlug)
  const other = products.filter(p=>p.slug!=='argus' && (!full || !featured.includes(p.slug)))
  return (
      <section className="mx-auto max-w-[1360px] border-t border-[var(--line)] px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {full && <div className="grid gap-5 lg:grid-cols-12">
          <Link
            href="/product/deltarag"
            className="group relative flex flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)] lg:col-span-7"
          >
            <ArtCanvas
              variant="studio-horizon"
              className="aspect-[16/10] w-full lg:aspect-auto lg:min-h-[390px] lg:flex-1"
            />
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--dim)]">
                {bySlug('deltarag')?.isNew && <span className="dp-new-mark">{newText}</span>}
                <span className="text-[var(--accent)]">{bySlug('deltarag')?.name}</span>
              </div>
              <h2 className="mt-2.5 text-2xl font-medium leading-tight dp-title transition-colors group-hover:text-[var(--accent)] sm:text-3xl">
                {copy('studioCard') || (isZh
                  ? '文档修订后，引用的原文在哪里？'
                  : 'Find the source of a citation after a revision')}
              </h2>
              <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-[var(--dim)]">
                {summary('deltarag') || copy('studioSummary') || (isZh
                  ? '对照不同版本，回到当时生效的条款，在原始页面上核对每一处引用。'
                  : 'Compare editions, check which terms applied on a given date and open the cited passage on the original page.')}
              </p>
            </div>
          </Link>

          {/* Right 5-col: DeltaSeed + DeltaPrism + DeltaRAG-CLI */}
          <div className="grid gap-5 lg:col-span-5">
            <Link
              href="/product/deltaseed"
              className="group flex flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)] sm:flex-row lg:flex-col"
            >
              <ArtCanvas
                variant="seed-emerald"
                className="aspect-[16/9] w-full sm:w-56 sm:shrink-0 lg:aspect-[16/8.5] lg:w-full"
              />
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
                    {bySlug('deltaseed')?.isNew && <span className="dp-new-mark">{newText}</span>}
                    <span>{bySlug('deltaseed')?.name}</span>
                  </div>
                  <h3 className="mt-1.5 text-xl font-medium leading-snug dp-title group-hover:text-[var(--accent)]">
                    {summary('deltaseed') || copy('seedCard') || (isZh
                      ? '面向 Agent 的全栈低代码 SaaS 底座框架'
                      : 'Agent-oriented full-stack low-code framework for SaaS')}
                  </h3>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--accent)]">
                  {isZh ? '探索 ' : 'Explore '}{bySlug('deltaseed')?.name}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>

            <div className="grid gap-5 sm:grid-cols-2">
              <Link
                href="/product/deltaprism"
                className="group flex flex-col overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]"
              >
                <ArtCanvas variant="prism-aurora" compact className="aspect-[16/10] w-full" />
                <div className="p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--dim)]">
                    {bySlug('deltaprism')?.isNew && <span className="dp-new-mark">{newText}</span>}
                    <span>{bySlug('deltaprism')?.name}</span>
                  </div>
                  <h3 className="mt-1 text-base font-medium leading-snug group-hover:text-[var(--accent)]">
                    {summary('deltaprism') || copy('prismCard') || (isZh ? '开源全栈官网与 CMS 平台' : 'Open-source website & CMS')}
                  </h3>
                </div>
              </Link>

              <Link
                href="/products/cli"
                className="group flex flex-col overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]"
              >
                <ArtCanvas variant="cli-obsidian" compact className="aspect-[16/10] w-full" />
                <div className="p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--dim)]">
                    {bySlug('cli')?.isNew && <span className="dp-new-mark">{newText}</span>}
                    <span>{bySlug('cli')?.name}</span>
                  </div>
                  <h3 className="mt-1 text-base font-medium leading-snug group-hover:text-[var(--accent)]">
                    {summary('cli') || copy('cliCard') || (isZh ? '在终端同步、检索与对比文档' : 'Sync, search and compare from the terminal')}
                  </h3>
                </div>
              </Link>
            </div>
          </div>
        </div>}
        {other.map(item=><Link className="mt-5 block rounded-3xl border border-[var(--line)] p-8" key={item.slug} href={productPath(item.slug)}>
          {item.isNew && <div className="dp-new-mark mb-1">{newText}</div>}
          <h3 className="text-2xl">{item.name}</h3><p className="mt-3 text-[var(--dim)]">{summary(item.slug)}</p>
        </Link>)}
        {bySlug('argus') && <Link
          href="/product/argus"
          className="group mt-5 grid overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)] lg:grid-cols-12"
        >
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#070d18] lg:col-span-5 lg:aspect-auto lg:min-h-[220px]">
            <Image
              src="/argus-cover.png"
              alt=""
              fill
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </div>
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              {bySlug('argus')?.isNew && <div className="dp-new-mark mb-1.5">{newText}</div>}
              <div className="text-xs font-medium text-[var(--accent)]">
                {bySlug('argus')?.name} · {isZh ? '自适应研究采集与编排引擎' : 'Adaptive Research Acquisition'}
              </div>
              <h3 className="mt-2 text-2xl font-medium leading-snug dp-title transition-colors group-hover:text-[var(--accent)] sm:text-3xl">
                {isZh
                  ? '从一个调研问题出发，持续追踪信源变化'
                  : 'Turn a research question into verifiable, ongoing monitoring'}
              </h3>
              <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-[var(--dim)]">
                {summary('argus') || (isZh ? '定期查看公告、论文和社区讨论，标出变化，并保留每条信息的原始出处。'
                  : 'Track changes across announcements, papers and discussions with a link to each source.')}
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)]">
              <span>{isZh ? '探索 ' : 'Explore '}{bySlug('argus')?.name}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </div>
        </Link>}
      </section>
  )
}
