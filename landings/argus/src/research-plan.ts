export type ResearchPlan = ReturnType<typeof researchPlan>

export function researchPlan(question: string, zh: boolean, urgent: boolean) {
  const t = (cn: string, en: string) => zh ? cn : en
  const grant = /资助|基金|奖学金|fund|grant|scholarship/i.test(question)
  const job = /实习|求职|招聘|intern|job/i.test(question)
  const subject = grant ? t('开源资助', 'Open-source grants') : job ? t('寻找实习', 'Internships') : t('调研问题', 'Your question')
  const branches = grant ? [
    [t('谁拿到过资助？','Who received funding?'), t('往届名单','Past awards'), t('项目仓库','Repositories')],
    [t('谁能申请？','Who can apply?'), t('申请指南','Grant handbook'), t('资格条款','Eligibility rules')],
    [t('怎么申请？','How do I apply?'), t('公开申请','Open call'), t('机构推荐','Referrals')],
    [t('什么时候开放？','When does it open?'), t('官方日历','Calendar'), t('延期通知','Extensions')],
    [t('要准备什么？','What do I need?'), t('材料清单','Checklist'), t('申请经验','Team stories')],
  ] : job ? [
    [t('哪些团队招人？','Who is hiring?'), t('职位列表','Vacancies'), t('实验室主页','Lab sites')],
    [t('我符合要求吗？','Am I eligible?'), t('招聘要求','Employer requirements'), t('专业限制','Degree rules')],
    [t('怎么投递？','How do I apply?'), t('直接投递','Direct application'), t('内部推荐','Referrals')],
    [t('何时开放？','When does it open?'), t('招聘日历','Calendar'), t('岗位公告','Job notices')],
    [t('如何准备？','How do I prepare?'), t('面试经验','Interviews'), t('作品集','Portfolios')],
  ] : [
    [t('之前发生过什么？','What happened?'), t('历史记录','Archives'), t('时间线','Timeline')],
    [t('原文怎么说？','What is confirmed?'), t('官方公告','Official notice'), t('适用范围','Scope')],
    [t('还有哪些选择？','What else works?'), t('公开方案','Published plan'), t('其他方案','Alternatives')],
    [t('何时生效？','When does it start?'), t('时间表','Calendar'), t('变更通知','Revisions')],
    [t('实际效果如何？','How did it go?'), t('独立报道','Reports'), t('社区经验','Case studies')],
  ]
  const quote = grant ? t('维护开源项目的个人和团队均可直接申请。','Individuals and teams maintaining open-source projects may apply directly.')
    : job ? t('在校学生可直接向招聘团队投递简历。','Direct applications are open to students currently enrolled in a degree program.')
    : t('本次调整只适用于新提交的项目。','The change applies only to newly submitted projects.')
  const rumor = grant ? t('必须由机构推荐','An institutional referral is required')
    : job ? t('必须有员工内推','An employee referral is required') : t('所有项目都受影响','All projects are affected')
  const change = grant ? t('申请开放时间','Applications open') : job ? t('岗位开放时间','Hiring opens') : t('生效时间','Effective date')
  return { kind: grant ? 'grant' : job ? 'job' : 'general', subject, branches, quote, rumor, change, urgent }
}
