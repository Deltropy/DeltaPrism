import { ArrowDown, Check, Clock3, FileText, Radio } from 'lucide-react'
import type { ResearchPlan } from './research-plan'
import { ease } from './source-flight'
import './research-brief.css'

export function ResearchBrief({ plan, question, zh, p, reduced }: {
  plan: ResearchPlan; question: string; zh: boolean; p: number; reduced: boolean
}) {
  const t = (cn: string, en: string) => zh ? cn : en
  const enter = (at: number) => reduced ? 1 : ease((p-at)/.036)
  const reveal = (at: number) => ({
    opacity: enter(at), transform: 'translateY('+20*(1-enter(at))+'px)',
  })
  const grant = plan.kind === 'grant'
  const job = plan.kind === 'job'
  const action = grant ? t('先整理项目计划和维护记录，6 月 1 日再提交申请。','Prepare the project plan and maintenance log. Apply on June 1.')
    : job ? t('先准备简历和作品集，6 月 1 日再投递。','Prepare your résumé and portfolio. Apply on June 1.')
    : t('6 月 1 日前，先核对手头的项目是否受影响。','Check which projects the change affects before June 1.')
  const watch = grant ? t('申请入口、材料清单和截止日期','Application link, required documents and deadline')
    : job ? t('岗位状态、投递入口和面试安排','Vacancies, application links and interviews')
    : t('生效日期、适用范围和后续公告','Effective date, scope and further notices')
  const rows = [
    [t('已核实','Verified'),plan.quote,plan.branches[1][1]],
    [t('有变动','Updated'),t('原定 5 月 1 日，现推迟到 6 月 1 日。','Moved from May 1 to June 1.'),plan.branches[3][1]],
    [t('下一步','Next step'),plan.urgent
      ? t('新日期超出你设定的 30 天。先排除这一项，继续查看其他机会。','Outside your 30-day window. Exclude for now and review other options.')
      : action,''],
  ]
  const collapse = enter(.864)
  return <div className="argus-record">
    <div className="brief-timeline" style={{opacity:1-collapse,transform:'scale('+(1-.32*collapse)+')'}}>
      <small><Clock3 size={16}/> {plan.change}</small>
      <div className="brief-track">
        <span>{t('5 月 1 日','May 1')}</span><i style={{transform:'scaleX('+enter(.824)+')'}}/>
        <strong style={reveal(.83)}>{t('6 月 1 日','June 1')}</strong>
      </div>
      <p>{t('公告更新了日期。还有哪些信息需要重新核对？','The date changed. What else needs another look?')}</p>
    </div>
    <article className="brief-sheet" style={{...reveal(.854),transform:'perspective(900px) rotateX('+12*(1-collapse)+'deg) scale('+(.86+.14*collapse)+')'}}>
      <header><FileText size={17}/>{t('调研简报','Research brief')}<span>ARGUS / 02</span></header>
      <h3>{question}</h3>
      {rows.map(([label,body,source],i) => <div className="brief-row" key={label} style={reveal(.863+i*.029)}>
        <b>{i===0 ? <Check/> : i===1 ? <Clock3/> : <ArrowDown/>}{label}</b>
        <p>{body}{source && <small>{source} · {i ? t('修订版','Revision') : t('第 3 段','Paragraph 3')}</small>}</p>
      </div>)}
      <footer style={reveal(.954)}><Radio size={17}/>{t('继续跟踪','Watching')} · {watch}</footer>
    </article>
  </div>
}
