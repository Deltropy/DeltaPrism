import { retrospective, retrospectiveEnd } from './prism-retrospective'
import type { EditorialPost } from './posts'
import { BLOG_CATEGORIES } from '@/config/site'
import { ARGUS_PRESET_EXPANSIONS, ARGUS_PRESET_POSTS } from './argus-posts'

const PRESET_POSTS: EditorialPost[] = [
  retrospective,
  ...ARGUS_PRESET_POSTS,
  {
    slug: 'introducing-deltropy-and-deltaprism',
    category: 'organization',
    publishedAt: '2026-12-17',
    readingMinutes: 4,
    featured: true,
    author: 'Deltropy',
    tags: ['Deltropy', 'DeltaPrism', 'DeltaRAG Studio', 'Open Source'],
    accentHue: 224,
    title: {
      en: 'Introducing Deltropy & DeltaPrism: Building Open Tools for Evolving Knowledge',
      zh: '正式介绍 Deltropy 与 DeltaPrism：面向演进式知识的开源基础设施',
    },
    excerpt: {
      en: 'Deltropy is our home for open research and developer tools — starting with DeltaRAG Studio, DeltaRAG-CLI and our full-stack TypeScript web platform DeltaPrism.',
      zh: 'Deltropy 是我们专注开放研究与开发者工具的组织，旗下产品包括 DeltaRAG Studio、DeltaRAG-CLI 和开源官网平台 DeltaPrism。',
    },
    sections: [
      {
        heading: {
          en: 'Why Deltropy',
          zh: '为什么成立 Deltropy',
        },
        paragraphs: {
          en: [
            'Real-world documents — contracts, technical standards, policies, and research manuals — never stand still. Yet most retrieval stacks treat knowledge as a static snapshot.',
            'Deltropy focuses on building transparent, reproducible, and self-hostable software that keeps pace with change, starting with DeltaRAG Studio and DeltaRAG-CLI.',
          ],
          zh: [
            '真实世界里的合同、技术标准、合规政策与工程手册都在持续修订，而大多数检索系统仍把知识当作静止的一次性快照来处理。',
            'Deltropy 致力于打造透明、可复现、可自托管的开源软件，让知识系统真正跟得上变化——从 DeltaRAG Studio 与 DeltaRAG-CLI 出发。',
          ],
        },
      },
      {
        heading: {
          en: 'Open-sourcing DeltaPrism',
          zh: '同步开源 DeltaPrism 官网平台',
        },
        paragraphs: {
          en: [
            'DeltaPrism powers deltropy.org with Next.js 16, embedded Payload CMS 3, PostgreSQL, Git/MDX research hubs, and Apple-style sticky 3D scroll stages — all in one Docker Compose stack.',
            'Anyone can fork DeltaPrism to launch a multi-language product site, research hub, and multi-channel feed engine in minutes.',
          ],
          zh: [
            'DeltaPrism 基于 Next.js 16、内嵌式 Payload CMS 3、PostgreSQL、Git/MDX 研究中心与 Apple 级粘性 3D 滚动舞台构建，仅需一个 Docker Compose 即可自托管部署。',
            '任何团队都可以直接复用 DeltaPrism，快速搭建具备多语言、博客、研究中心与多渠道推送能力的高定官网。',
          ],
        },
      },
    ],
  },
  {
    slug: 'deltarag-studio-and-cli',
    category: 'product',
    publishedAt: '2026-12-16',
    readingMinutes: 4,
    author: 'Deltropy Product',
    tags: ['DeltaRAG Studio', 'DeltaRAG-CLI', 'pip install deltarag'],
    accentHue: 196,
    title: {
      en: 'Working with DeltaRAG Studio and DeltaRAG-CLI',
      zh: '用 DeltaRAG Studio 审阅文档，用 DeltaRAG-CLI 自动同步',
    },
    excerpt: {
      en: 'Use DeltaRAG Studio for interactive visual inspection and team workflows, or install DeltaRAG-CLI with `pip install deltarag` for terminal automation and CI pipelines.',
      zh: '需要团队可视化审阅与引文核验时用 DeltaRAG Studio；需要在终端、脚本或 CI 流水线中自动化接入时，一条 `pip install deltarag` 即可启用 DeltaRAG-CLI。',
    },
    sections: [
      {
        heading: {
          en: 'DeltaRAG Studio for visual citation verification',
          zh: 'DeltaRAG Studio：可视化检索与证据定位',
        },
        paragraphs: {
          en: [
            'DeltaRAG Studio ships as a self-hosted Docker container (and hosted preview at studio.deltropy.com), giving teams an immediate workspace to ingest revised PDFs, inspect page/region citations, and query historical snapshots.',
          ],
          zh: [
            'DeltaRAG Studio 提供开箱即用的 Docker 自托管镜像与在线预览（studio.deltropy.com），让团队直观完成多版本 PDF 入库、精确区域引文核对与历史日期回溯查询。',
          ],
        },
      },
      {
        heading: {
          en: 'DeltaRAG-CLI for developers and automated pipelines',
          zh: 'DeltaRAG-CLI：一行 pip 安装，无缝融入工程流',
        },
        paragraphs: {
          en: [
            'Install directly via `pip install deltarag`. DeltaRAG-CLI exposes incremental ingestion, revision diffing, and point-in-time retrieval directly from the command line so you can wire version-aware RAG into local scripts, Git hooks, and CI jobs.',
          ],
          zh: [
            '只需执行 `pip install deltarag` 即可安装。DeltaRAG-CLI 将增量入库、版本差分与指定日期查询封装为简洁命令，方便嵌入本地脚本、Git Hook 与 CI 流水线。',
          ],
        },
      },
    ],
  },
  {
    slug: 'citation-drift-across-revisions',
    category: 'research',
    publishedAt: '2026-12-12',
    readingMinutes: 6,
    author: 'Deltropy Research',
    tags: ['Exp 09', 'Citation Drift', 'Incremental Indexing'],
    accentHue: 252,
    relatedStudy: '/experiments/exp9',
    title: {
      en: '96.44% Citation Drift: What Happens When Documents Are Revised',
      zh: '96.44% 的引用漂移：文档修订后，旧索引为何悄悄失效？',
    },
    excerpt: {
      en: 'Across 2,551 pages of real-world revisions (ICH, NIST SP 800-63, NIST SP 800-53, RISC-V), 6,769 of 7,019 reused passages changed page or section.',
      zh: '在 2,551 页真实修订语料（ICH、NIST SP 800-63/53、RISC-V）中，7,019 个精确复用文本块有 6,769 个改变了页码或章节。',
    },
    sections: [
      {
        heading: {
          en: 'Drift is binary, not proportional',
          zh: '引用漂移接近二值现象，而非线性比例',
        },
        paragraphs: {
          en: [
            'In our four-family revision corpus, three renumbered standards experienced 99.98% to 100% citation drift among reused chunks, whereas the ICH errata that preserved pagination drifted by 26.55%.',
            'What drives citation drift is not how many words changed, but whether the revision shifted pagination or section numbering.',
          ],
          zh: [
            '在四族真实修订语料里，三个发生重编号的标准文档复用块漂移率高达 99.98%–100%，而保持原页码的 ICH 勘误仅为 26.55%。',
            '决定引用是否漂移的关键不是“改了多少字”，而是这次修订是否引发了页码或章节重排。',
          ],
        },
      },
    ],
  },
  {
    slug: 'point-in-time-retrieval-snapshots',
    category: 'science',
    publishedAt: '2026-12-13',
    readingMinutes: 5,
    author: 'Deltropy Science',
    tags: ['Exp 10', 'Bi-Temporal', 'Auditability'],
    accentHue: 175,
    relatedStudy: '/experiments/exp10',
    title: {
      en: 'Bi-Temporal Knowledge: Point-in-Time Retrieval Without Future Leaks',
      zh: '双时态知识检索：如何在指定日期精准回溯且零未来泄漏？',
    },
    excerpt: {
      en: 'How DeltaRAG Studio enforces strict temporal boundaries — achieving 143/143 first-rank hits and 19/19 clean empty responses for unrecorded dates.',
      zh: 'DeltaRAG Studio 如何在给定历史日期下严格执行时间边界：143/143 首位命中，19/19 未收录问题零幻觉返回空结果。',
    },
    sections: [
      {
        heading: {
          en: 'Effective date vs. publication history',
          zh: '生效时间与收录历史的双重约束',
        },
        paragraphs: {
          en: [
            'Answering "what rule applied on April 1?" requires filtering out both expired provisions and amendments that were only enacted later in July.',
            'In Exp 10, across two embedding models and three full rebuilds each, DeltaRAG Studio ranked all 143 available targets first with 0/79 future leaks and 0/60 expired leaks.',
          ],
          zh: [
            '回答“4 月 1 日当时适用哪条条款”，必须同时排除已经废止的旧规以及 7 月才生效的新修正案。',
            '在 Exp 10 中，两个模型各经历三次完整重建，DeltaRAG Studio 在 143 道可回答题上全部首位命中，未来版本泄漏 0/79，过期版本泄漏 0/60。',
          ],
        },
      },
    ],
  },
  {
    slug: 'region-level-multimodal-citations',
    category: 'research',
    publishedAt: '2026-12-06',
    readingMinutes: 5,
    author: 'Deltropy Research',
    tags: ['Exp 03', 'Docling', 'Multimodal RAG'],
    accentHue: 205,
    relatedStudy: '/experiments/exp3',
    title: {
      en: 'Beyond Whole Pages: +65.74 pp Region Hit Rate with Docling Crops',
      zh: '超越整页检索：Docling 区域裁切如何将证据定位提升 65.74 个百分点',
    },
    excerpt: {
      en: 'Returning the right PDF page still leaves readers scanning dense layouts. Cropping structured regions dramatically improves exact visual citation accuracy.',
      zh: '找到正确的 PDF 页码仍需要读者在密密麻麻的版面里肉眼寻找；按结构区域裁切并重排，可大幅提升精确证据定位率。',
    },
    sections: [
      {
        heading: {
          en: 'Why page-level retrieval hits a ceiling',
          zh: '为什么整页检索存在明显天花板',
        },
        paragraphs: {
          en: [
            'Across 216 multimodal questions on nine PDFs, whole-page retrieval achieved 78.55% page recall but only 3.70% exact region Hit@4.',
            'By extracting layout regions with Docling and reranking eight candidate crops, region Hit@4 jumped to 69.44% (+65.74 pp) while page recall also climbed to 85.11%.',
          ],
          zh: [
            '在 9 份 PDF、216 道多模态问题上，整页检索的页面召回率为 78.55%，但精确区域 Hit@4 仅有 3.70%。',
            '引入 Docling 版面区域裁切并对 8 个候选进行重排后，区域 Hit@4 跃升至 69.44%（+65.74 个百分点），同时页面召回率也提高至 85.11%。',
          ],
        },
      },
    ],
  },
]

interface PresetExpansion {
  bodyMarkdown?: { en: string; zh: string }
  heading: { en: string; zh: string }
  body: { en: string; zh: string }
  links: Array<{ slug: string; en: string; zh: string }>
}

// Curated Markdown expansions with [[wikilinks]] so the Deltropy preset ships
// with a connected citation graph and working backlinks out of the box.
const PRESET_EXPANSIONS: Record<string, PresetExpansion> = {
  [retrospective.slug]: retrospectiveEnd,
  ...ARGUS_PRESET_EXPANSIONS,
  'introducing-deltropy-and-deltaprism': {
    heading: { en: 'From notes to a living knowledge graph', zh: '从笔记到活的知识图谱' },
    body: {
      en: 'Every article in DeltaPrism can reference other articles and attachments with `[[wikilinks]]` just like an Obsidian note. Referenced articles automatically list backlinks with the surrounding context, and the full citation network is available as a knowledge graph under the Organization tab. You can also export all articles as an Obsidian vault, write locally, and let scheduled Git sync pull and publish updates.',
      zh: '在 DeltaPrism 中，每篇文章都可以像 Obsidian 笔记一样用 `[[笔记名]]` 引用其他文章与附件。被引用的文章会在文末自动列出带上下文的反向链接，完整的引用网络也可以在「组织 → 知识图谱」中以交互图谱查看。你还可以把全部文章导出为 Obsidian Vault，在本地写作后通过 Git 定时同步自动拉取并发布。',
    },
    links: [
      { slug: retrospective.slug, zh: 'DeltaPrism 从 v0.1.x 走进 v0.2.x', en: 'DeltaPrism from v0.1.x to v0.2.x' },
      { slug: 'introducing-argus', en: 'Introducing Argus: Keeping Long-Running Research Alive', zh: 'Deltropy 推出 Argus：让长期调研持续跑下去' },
      { slug: 'deltarag-studio-and-cli', en: 'Working with DeltaRAG Studio and DeltaRAG-CLI', zh: '用 DeltaRAG Studio 审阅文档，用 DeltaRAG-CLI 自动同步' },
      { slug: 'citation-drift-across-revisions', en: '96.44% Citation Drift across revisions', zh: '96.44% 的引用漂移：文档修订后旧索引为何失效' },
      { slug: 'point-in-time-retrieval-snapshots', en: 'Bi-temporal knowledge and point-in-time retrieval', zh: '双时态知识检索：在指定日期精准回溯' },
      { slug: 'region-level-multimodal-citations', en: 'Region-level multimodal citations with Docling crops', zh: 'Docling 区域裁切与多模态证据定位' },
      { slug: 'report-stage0', en: 'Stage 0 · Initial performance benchmark', zh: 'Stage 0 · 初始性能基准' },
      { slug: 'report-exp3', en: 'Exp 03 · Region retrieval', zh: 'Exp 03 · 图文区域检索' },
      { slug: 'report-exp9', en: 'Exp 09 · Citation drift', zh: 'Exp 09 · 引用位置漂移' },
      { slug: 'report-exp10', en: 'Exp 10 · Historical snapshots', zh: 'Exp 10 · 历史快照检索' },
    ],
  },
  'deltarag-studio-and-cli': {
    heading: { en: 'Local notes and automatic publishing', zh: '本地笔记与自动发布' },
    body: {
      en: 'To keep articles, research notes and attachments in one local repository, export the Obsidian Vault from the console and enable scheduled Git sync: write in Obsidian, push the repository, and DeltaPrism pulls, updates and publishes automatically. Studio runs and point-in-time queries are documented in [[report-exp10|Exp 10 · Historical snapshots]] and [[report-exp3|Exp 03 · Region retrieval]].',
      zh: '如果希望把文章、研究笔记与附件放在同一个本地仓库中维护，可以在后台导出 Obsidian Vault 并开启 Git 定时同步：在 Obsidian 中写作、推送仓库后，DeltaPrism 会自动拉取、更新并发布。运行细节与历史快照查询可继续阅读 [[report-exp10|Exp 10 · 历史快照检索]] 与 [[report-exp3|Exp 03 · 图文区域检索]]。',
    },
    links: [
      { slug: 'introducing-deltropy-and-deltaprism', en: 'Introducing Deltropy & DeltaPrism', zh: '正式介绍 Deltropy 与 DeltaPrism' },
      { slug: 'report-stage0', en: 'Stage 0 · Initial performance benchmark', zh: 'Stage 0 · 初始性能基准' },
      { slug: 'report-exp3', en: 'Exp 03 · Region retrieval', zh: 'Exp 03 · 图文区域检索' },
      { slug: 'report-exp10', en: 'Exp 10 · Historical snapshots', zh: 'Exp 10 · 历史快照检索' },
    ],
  },
  'citation-drift-across-revisions': {
    heading: { en: 'Where the numbers come from', zh: '数据来源与延伸阅读' },
    body: {
      en: 'The full protocol, corpus breakdown and ablations are in [[report-exp9|Exp 09 · Citation drift]]. For revision navigation and point-in-time retrieval, continue with [[report-exp7|Exp 07 · Long documents]] and [[report-exp10|Exp 10 · Historical snapshots]].',
      zh: '完整实验记录、语料构成与消融结果见 [[report-exp9|Exp 09 · 引用位置漂移]]；关于修订后的目录导航与历史版本回溯，可继续阅读 [[report-exp7|Exp 07 · 长文档修订]] 与 [[report-exp10|Exp 10 · 历史快照检索]]。',
    },
    links: [
      { slug: 'introducing-deltropy-and-deltaprism', en: 'Introducing Deltropy & DeltaPrism', zh: '正式介绍 Deltropy 与 DeltaPrism' },
      { slug: 'report-exp7', en: 'Exp 07 · Long documents and structural changes', zh: 'Exp 07 · 长文档修订与目录差分' },
      { slug: 'report-exp9', en: 'Exp 09 · Citation drift', zh: 'Exp 09 · 引用位置漂移' },
      { slug: 'report-exp10', en: 'Exp 10 · Historical snapshots', zh: 'Exp 10 · 历史快照检索' },
    ],
  },
  'point-in-time-retrieval-snapshots': {
    heading: { en: 'Replays and timeline navigation', zh: '逐题回放与时间线导航' },
    body: {
      en: 'Implementation details and per-question replays are in [[report-exp10|Exp 10 · Historical snapshots]]; see [[report-exp5|Exp 05 · Revision navigation]] and [[report-exp9|Exp 09 · Citation drift]] for timeline navigation and citation drift.',
      zh: '实现细节与逐题回放数据见 [[report-exp10|Exp 10 · 历史快照检索]]；时间线导航与引用漂移分别参见 [[report-exp5|Exp 05 · 跨版本目录导航]] 与 [[report-exp9|Exp 09 · 引用位置漂移]]。',
    },
    links: [
      { slug: 'introducing-deltropy-and-deltaprism', en: 'Introducing Deltropy & DeltaPrism', zh: '正式介绍 Deltropy 与 DeltaPrism' },
      { slug: 'report-exp5', en: 'Exp 05 · Revision navigation', zh: 'Exp 05 · 跨版本目录导航' },
      { slug: 'report-exp9', en: 'Exp 09 · Citation drift', zh: 'Exp 09 · 引用位置漂移' },
      { slug: 'report-exp10', en: 'Exp 10 · Historical snapshots', zh: 'Exp 10 · 历史快照检索' },
    ],
  },
  'region-level-multimodal-citations': {
    heading: { en: 'Full experiment and retrieval baselines', zh: '完整实验与检索基线' },
    body: {
      en: 'The full experiment and region reranking results are in [[report-exp3|Exp 03 · Region retrieval]]; continue with [[report-exp8|Exp 08 · Two-stage retrieval]] and [[report-exp4|Exp 04 · Full-corpus benchmark]].',
      zh: '完整实验与区域重排结果见 [[report-exp3|Exp 03 · 图文区域检索]]；两阶段检索与全语料基准可继续阅读 [[report-exp8|Exp 08 · 两阶段检索]] 与 [[report-exp4|Exp 04 · 全语料检索基准]]。',
    },
    links: [
      { slug: 'introducing-deltropy-and-deltaprism', en: 'Introducing Deltropy & DeltaPrism', zh: '正式介绍 Deltropy 与 DeltaPrism' },
      { slug: 'report-exp3', en: 'Exp 03 · Region retrieval', zh: 'Exp 03 · 图文区域检索' },
      { slug: 'report-exp4', en: 'Exp 04 · Full-corpus retrieval benchmark', zh: 'Exp 04 · 全语料检索基准' },
      { slug: 'report-exp8', en: 'Exp 08 · Two-stage retrieval', zh: 'Exp 08 · 两阶段检索与目录重排' },
    ],
  },
}

function buildPresetMarkdown(post: EditorialPost, expansion: PresetExpansion): Partial<Record<'en' | 'zh-CN', string>> {
  const build = (lang: 'en' | 'zh') => {
    const sections = expansion.bodyMarkdown
      ? expansion.bodyMarkdown[lang].trim()
      : post.sections
          .map(section => `## ${section.heading[lang]}\n\n${section.paragraphs[lang].join('\n\n')}`)
          .join('\n\n')
    const relatedHeading = lang === 'zh' ? '相关阅读' : 'Related reading'
    const links = expansion.links.map(link => `- [[${link.slug}|${link[lang]}]]`).join('\n')
    return `${sections}\n\n## ${expansion.heading[lang]}\n\n${expansion.body[lang]}\n\n## ${relatedHeading}\n\n${links}\n`
  }
  return { en: build('en'), 'zh-CN': build('zh') }
}

export const EDITORIAL_POSTS: EditorialPost[] = PRESET_POSTS.map(post => {
  const expansion = PRESET_EXPANSIONS[post.slug]
  return expansion ? { ...post, markdown: buildPresetMarkdown(post, expansion) } : post
})

export function getAllEditorialPosts(): EditorialPost[] {
  return EDITORIAL_POSTS.filter((p) => {
    const cat = BLOG_CATEGORIES.find((c) => c.slug === p.category)
    return cat ? cat.enabled : true
  })
}

export function getEditorialPost(slug: string): EditorialPost | null {
  return EDITORIAL_POSTS.find((p) => p.slug === slug) ?? null
}

