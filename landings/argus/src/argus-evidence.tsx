
import { useState } from 'react'
import { ArticleLink } from './sdk'
import { ArgusScrollStage } from './argus-scroll-stage'

export function ArgusEvidence({ zh }: { zh: boolean }) {
  const [selected, setSelected] = useState(0)
  const t = (cn: string, en: string) => zh ? cn : en
  const examples = [
    [
      t('明确允许', 'Allowed'),
      t('“个人和团队均可直接申请。”', '“Individuals and teams may apply directly.”'),
      t('可以个人名义申请。', 'You can apply as an individual.'),
      t('申请指南明确列出了个人。你可以回到原文，查看还需要准备哪些材料。', 'The guide explicitly includes individuals. Check the original for the documents you need.'),
    ],
    [
      t('明确限制', 'Restricted'),
      t('“仅接受已注册机构提交的申请。”', '“Only applications from registered organizations are accepted.”'),
      t('个人不能直接申请。', 'Individuals cannot apply directly.'),
      t('公告明确限定了申请资格。如果仍想参与，可以了解是否能通过所在机构申请。', 'The notice limits eligibility to organizations. You may want to check whether yours can apply.'),
    ],
    [
      t('未提及', 'Unspecified'),
      t('“申请人须在截止日前提交项目计划。”', '“Applicants must submit a project plan by the deadline.”'),
      t('还不能确定个人能否申请。', 'Individual eligibility is still unclear.'),
      t('这段话只说明了材料要求。Argus 会保留这个问题，继续查找资格说明。', 'This passage only describes the paperwork. Argus keeps the question open and looks for eligibility rules.'),
    ],
    [
      t('访问失败', 'Unavailable'),
      t('申请指南暂时无法打开', 'The application guide is unavailable'),
      t('暂时无法核实。', 'The answer could not be verified.'),
      t('网页打不开时，Argus 会记录这次检查失败。你仍然可以查看上一次成功保存的版本。', 'Argus records the failed check. You can still review the last saved version.'),
    ],
  ]
  const [, passage, answer, detail] = examples[selected]
  return <>
    <ArgusScrollStage zh={zh}/>
    <section id="architecture" className="mx-auto w-[min(90%,920px)] scroll-mt-20 py-16">
      <small className="text-sm text-[var(--dim)]">{t('示例 · 解读申请条件','Example · Reading eligibility rules')}</small>
      <h2 className="dp-display my-5 text-[clamp(30px,4.4vw,60px)]">
        {t('我能以个人名义申请吗？','Can I apply as an individual?')}
      </h2>
      <p className="max-w-2xl text-lg leading-relaxed text-[var(--dim)]">
        {t('同一个问题，公告的写法不同，答案也会变。选择一种情况，看看 Argus 能确认什么。','See how the wording of a notice affects the answer. Choose a scenario to see what Argus can verify.')}
      </p>
      <div className="mt-9 flex flex-wrap gap-2">
        {examples.map(([label], i) => <button key={i} aria-pressed={selected === i} onClick={() => setSelected(i)}
          className="cursor-pointer rounded-full border border-[var(--line)] px-4 py-2 aria-pressed:bg-[var(--ink)] aria-pressed:text-[var(--surface)]">
          {label}
        </button>)}
      </div>
      <div aria-live="polite" className="my-8 grid gap-8 border-y border-[var(--line)] py-10 md:grid-cols-2">
        <blockquote className="text-2xl leading-relaxed text-[var(--accent)]">{passage}</blockquote>
        <div>
          <h3 className="text-xl font-medium">{answer}</h3>
          <p className="mt-3 leading-relaxed text-[var(--dim)]">{detail}</p>
        </div>
      </div>
      <ArticleLink href="/news/argus-dual-loop" className="text-[var(--accent)] hover:underline">
        {t('了解 Argus 如何复查来源','How Argus rechecks its sources')} →
      </ArticleLink>
    </section>
  </>
}
