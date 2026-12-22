import type { EditorialPost } from './posts'

export interface ArgusPostExpansion {
  bodyMarkdown: { en: string; zh: string }
  heading: { en: string; zh: string }
  body: { en: string; zh: string }
  links: Array<{ slug: string; en: string; zh: string }>
}

export const ARGUS_PRESET_POSTS: EditorialPost[] = [
  {
    slug: 'introducing-argus',
    category: 'product',
    publishedAt: '2026-12-20',
    readingMinutes: 4,
    featured: true,
    series: 'Argus Deep Dive',
    seriesOrder: 1,
    author: 'Deltropy',
    tags: ['Argus', 'Research', 'Agents', 'Open Source'],
    accentHue: 206,
    cover: '/argus-cover.png',
    title: {
      zh: 'Deltropy 推出 Argus：让长期调研任务稳定跑下去',
      en: 'Introducing Argus for Long-Running Research',
    },
    excerpt: {
      zh: '从一个问题出发，自动拆解主题、探测信源、生成并维护确定性采集脚本，把长期追踪做成可复核的观测流。',
      en: 'Start with a research question. Argus scouts sources, writes and verifies deterministic fetchers, and keeps tracking changes as sites evolve.',
    },
    sections: [
      {
        heading: {
          zh: '监管目录悄悄改了条款，谁在三个月后替你再核一遍？',
          en: 'When regulatory tables shift three months later, who checks again?',
        },
        paragraphs: {
          zh: [
            '做跨市场准入调研，真正拉开差距的往往不是第一次检索，而是接下来一整年的持续追踪。以一家国内三类医疗影像器械企业筹备出海欧盟为例：团队需要同时盯住欧盟 MDCG 指南修订、德国 BfArM / DiGA 医保报销目录调整、公告机构（Notified Body）资质与审评排期，以及公开临床试验库里的竞品适应症变化。',
            '这些信息散落在多国监管门户、PDF 附表和动态查询页面里，更新节奏各不相同。如果每次复查都让大模型带着浏览器重新搜索一遍，成本很快失控；更麻烦的是，某天官网改版返回空列表时，很难分辨究竟是“没有新通告”还是“解析脚本已经失效”。',
          ],
          en: [
            'In cross-border market access, the edge rarely comes from a single search—it comes from noticing quiet changes months later. Consider a medical device manufacturer preparing to enter the European Union: the team has to follow EU MDCG guidance updates, German BfArM / DiGA reimbursement schedules, Notified Body capacity notices, and competitor clinical trial filings.',
            'Those records live across multilingual portals, PDF annexes, and client-rendered registries that update on completely different calendars. Re-running an LLM browser agent every week gets expensive quickly, and an empty parse after a portal redesign can easily masquerade as no new notices.',
          ],
        },
      },
      {
        heading: {
          zh: 'Argus 的做法',
          en: 'How Argus approaches it',
        },
        paragraphs: {
          zh: [
            '今天我们开源 **Argus（DeltaArgus）**，一套本地优先（Local-First）的研究采集与编排引擎，使用 Python 3.12、`uv`、Pydantic v2、SQLite WAL 和 Git 工作区构建。',
            '使用时只需要描述调研目标和约束。`ProjectArchitect` 会先搜索、探测可用信源，把任务拆成相互独立的 `Topic`；`TopicEngineer` 为每个主题写出确定性的 `fetcher.py`，在独立子进程里验证通过后提交到 Git。日常复查只跑这些脚本，不需要调用大模型；只有页面改版、解析异常或长期无产出时，系统才会派发工单唤醒慢环去修。',
          ],
          en: [
            'Today we are open-sourcing **Argus (DeltaArgus)**, a local-first acquisition and orchestration engine built with Python 3.12, `uv`, Pydantic v2, SQLite WAL, and a Git-backed workspace.',
            'Describe a research goal and a few constraints. `ProjectArchitect` scouts live sources and splits the work into independent `Topic` specs. `TopicEngineer` writes a deterministic `fetcher.py` for each topic, replays it in an isolated subprocess, and commits it to Git. Scheduled checks run those scripts with zero LLM calls; the slow loop wakes only when a ticket asks it to add, extend, or repair a source.',
          ],
        },
      },
    ],
  },
  {
    slug: 'argus-dual-loop',
    category: 'research',
    publishedAt: '2026-12-20',
    readingMinutes: 7,
    featured: true,
    series: 'Argus Deep Dive',
    seriesOrder: 2,
    author: 'Deltropy Engineering',
    tags: ['Argus', 'Engineering', 'Meta-Agent', 'Architecture'],
    accentHue: 193,
    coverStyle: 'ocean',
    title: {
      zh: 'Argus 架构笔记：快慢双环、L0a–L3 降维与可核验观测流',
      en: 'Inside Argus: Dual-Loop Orchestration, L0a–L3 Downgrading & Verifiable Streams',
    },
    excerpt: {
      zh: '记录 Argus 的工程取舍：为什么把侦察修复和定时执行拆成双环、如何通过脱离重放把浏览器采集降回 HTTP，以及 V2 观测流和四态语义的实现方式。',
      en: 'Engineering notes on Argus: separating discovery and repair from scheduled execution, downgrading browser scrapes back to HTTP via Detached Replay, and keeping V2 observations auditable.',
    },
    sections: [
      {
        heading: {
          zh: '为什么要拆成快慢双环',
          en: 'Why split into two loops',
        },
        paragraphs: {
          zh: [
            '写一个一次性的采集脚本很容易，但要让它在几个月里持续稳定产出、成本可控、出问题能定位，单靠一个循环跑 LLM Agent 是不够的。Argus 把整个系统切成了三块目录和两套循环：`engine/` 对 Agent 只读，`workspace/` 用 Git 存主题配置和脚本，`data/` 存 SQLite 状态和只追加 JSONL 事件流。',
          ],
          en: [
            'Writing a one-off scraper is easy. Keeping twenty sources running reliably for months without burning tokens or silently dropping rows is a different problem. Argus separates the codebase into read-only `engine/`, Git-versioned `workspace/`, and runtime `data/` (SQLite WAL + append-only JSONL).',
          ],
        },
      },
    ],
  },
]

export const ARGUS_PRESET_EXPANSIONS: Record<string, ArgusPostExpansion> = {
  'introducing-argus': {
    bodyMarkdown: {
      zh: `## 监管目录悄悄改了条款，谁在三个月后替你再核一遍？

做跨市场准入或行业合规调研，真正拉开信息差的往往不是第一次查资料，而是接下来一整年的持续跟踪。

假设一家国内有源医疗影像器械企业准备进入欧盟市场，团队需要长期盯住四类一手信源：欧盟 MDCG 技术指南的修订附表、德国 BfArM / DiGA 医保目录的报销上限与准入条件、公告机构（Notified Body）的资质覆盖和审评排期，以及公开临床试验注册库里同类竞品的入组进展。这些页面语言不同、格式各异，更新周期从按周到按季度不等。一次漏看指南修订或医保目录调整，就可能直接影响临床方案设计和上市时间表。

如果每周都让通用大模型开着浏览器重新检索一遍，成本和延迟很快失控；更现实的问题是，当某个监管门户改版返回 200 空页面时，团队很难分辨到底是“本月没有新通告”，还是采集脚本已经悄悄失效。

## Argus 的做法

今天我们开源 **Argus（DeltaArgus）**，一套本地优先（Local-First）的研究采集与编排引擎，使用 Python 3.12、\`uv\`、Pydantic v2、SQLite WAL 和 Git 工作区构建。

整个流程分成三步：

1. **拆解目标与侦察信源（\`ProjectArchitect\`）**：根据调研问题先发散线索，用搜索和公开接口实测哪些官方注册表稳定可用，再拆成相互独立的 \`Topic\` 和两跳依赖，把侦察记录写进 \`RECON.md\` 和 \`STRATEGY.md\`。
2. **编写并验证确定性脚本（\`TopicEngineer\`）**：按 L0a–L3 从轻到重探测页面，生成 \`fetcher.py\`。脚本必须在剥离宿主密钥的子进程里重放通过，才会提交到 Git。
3. **快环零模型值守，慢环按工单修复**：日常由 \`argus daemon\` 按计划运行已验证脚本，配合 HTTP 304 缓存跳过未变化页面，不产生大模型调用；一旦监控发现连续失败、200 空结果或字段漂移，再派发 \`TOPIC_HEAL\` 工单唤醒慢环处理。

## 可复核的观测，而不是一团抓回来的文本

在医疗监管、金融合规这类容错率极低的场景里，下游不仅要拿到字段，还得知道“数字来自哪份原件、没抓到究竟是什么意思”。Argus 按 A1–A3 契约把这几件事固定了下来：

- **稳定的记录身份与事务出箱（A1）**：每个主题声明版本化的 \`identity_fields\`，限定在 \`(producer, topic, source)\` 内；没有稳定主键时标为 \`provisional\`，不随意覆盖旧记录。快照索引和待投递事件在同一个 SQLite 事务里提交，再异步刷进 JSONL，进程意外退出也能补发。
- **原件留存与四态语义（A2）**：\`ArtifactStore\` 按内容哈希保存原始响应，控制 \`public / internal / restricted\` 访问范围，并剥离敏感请求头。字段状态明确区分 \`present\`、\`explicit_false\`、\`not_provided\`、\`parse_failed\` 和 \`explicitly_cleared\`。遇到 404 或抓取失败时，只如实上报观测状态，不会替下游生成“某医保条目已取消”的错误结论。
- **来源治理与定向补采（A3）**：\`SourceRegistry\` 记录发布者与转载关系，避免同一条政策通告经多家媒体转载后被重复算作多个独立信源；下游发现信息缺口时，可以通过工单队列发起受预算和冷却期约束的补采。

## 在 Deltropy 里的分工

| 层级 | 系统 | 负责的事情 | 边界 |
| :--- | :--- | :--- | :--- |
| **采集与观测** | **Argus** | 目标拆解、信源侦察、L0a–L3 采集与降维、原件留存、四态语义 | 输出只追加 V2 \`SnapshotEvent\` 与 \`RunReceipt\` |
| **时态建模与检索** | **DeltaWorld / DeltaRAG** | 跨来源实体归一、按时间线解释变更、引文核对 | 通过 \`delta_world\` 工单请求缺口补采 |
| **分析与决策** | **DeltaCassandra / Decision** | 概率估计、敏感度分析、定位高价值缺失变量 | 通过预算封顶工单触发定向采证 |

Argus 只管把观测记录清楚、留好原件；跨来源实体合并和最终业务判断留给下游系统。`,
      en: `## When regulatory tables shift three months later, who checks again?

In cross-border market access and compliance research, the real information edge rarely comes from the first search—it comes from catching quiet updates over the next twelve months.

Consider a medical imaging device manufacturer preparing to enter the European Union. The team has to monitor four primary source families at once: EU MDCG technical guidance revisions, German BfArM / DiGA reimbursement caps and eligibility rules, Notified Body accreditation and review queues, and competitor endpoints in public clinical trial registries. These portals span multiple languages, PDF annexes, and client-rendered tables that update on completely different schedules. Missing a single annex revision or tariff change can delay a launch by quarters.

Re-running a general LLM browser agent every week burns tokens and latency fast—and worse, when a government portal redesigns and returns an empty HTTP 200 page, it is hard to tell whether no new notice was issued or the parser quietly broke.

## How Argus approaches it

Today we are open-sourcing **Argus (DeltaArgus)**, a local-first acquisition and orchestration engine written in Python 3.12 with \`uv\`, Pydantic v2, SQLite WAL, and a Git-backed workspace.

It works in three steps:

1. **Scout and decompose (\`ProjectArchitect\`)**: Expands a broad question into leads, probes official registries and live endpoints, and splits viable sources into independent \`Topic\` definitions with \`RECON.md\` and \`STRATEGY.md\` checked into Git.
2. **Generate and verify (\`TopicEngineer\`)**: Escalates from L0a to L3 only as needed, writes a deterministic \`fetcher.py\`, replays it in a secret-free subprocess against schema checks, and commits atomically to Git.
3. **Run cheaply, heal on demand**: \`argus daemon\` runs verified scripts on schedule with HTTP 304 caching and zero routine LLM calls. When health checks spot sustained failures, empty 200 pages, or schema drift, they dispatch a \`TOPIC_HEAL\` ticket to the slow loop.

## Auditable observations, not raw dumps

In regulated domains like healthcare or finance, downstream teams need to verify which raw filing a number came from and what an empty field actually means. Argus enforces three outbound guarantees (A1–A3):

- **Scoped identity & transactional outbox (A1)**: Versioned \`identity_fields\` scoped to \`(producer, topic, source)\`, non-overwriting \`provisional\` keys when stable IDs are missing, and atomic SQLite \`snapshot_index\` + \`stream_outbox\` commits flushed to append-only JSONL with crash recovery.
- **Raw artifacts & 4-state semantics (A2)**: Content-addressed \`ArtifactStore\` with \`public / internal / restricted\` scopes and stripped headers. Field states distinguish \`present\`, \`explicit_false\`, \`not_provided\`, \`parse_failed\`, and \`explicitly_cleared\`. An HTTP 404 or failed fetch never fabricates a world deletion.
- **Source governance & targeted backfill (A3)**: \`SourceRegistry\` deduplicates syndicated reprint chains so one policy notice echoed across ten news sites still counts as one primary source, and \`GapGovernanceGuard\` applies dedup, cooldowns, attempt caps, and budgets to downstream backfill tickets.

## Where Argus sits in the stack

| Layer | System | Owns | Boundary |
| :--- | :--- | :--- | :--- |
| **Acquisition** | **Argus** | Goal decomposition, recon, L0a–L3 routing, raw artifacts, 4-state semantics | Emits append-only V2 \`SnapshotEvent\` + \`RunReceipt\` |
| **Temporal Modeling** | **DeltaWorld / DeltaRAG** | Cross-source entity resolution, timeline reasoning, citation lookup | Dispatches \`delta_world\` knowledge-gap tickets |
| **Decision** | **DeltaCassandra / Decision** | Calibrated estimates, sensitivity analysis, high-VoI variable targeting | Dispatches budget-capped VoI backfill tickets |

Argus sticks to verifiable observation and provenance, leaving cross-source entity resolution and decisions to downstream layers.`,
    },
    heading: {
      zh: '在本地试跑一条主题',
      en: 'Try a topic locally',
    },
    body: {
      zh: `可以先在 [Argus 产品页](/product/argus) 查看交互演示，或者直接克隆仓库，用 \`uv\` 在本机跑起第一条监测流：

\`\`\`bash
git clone https://github.com/Deltropy/DeltaArgus.git
cd DeltaArgus && uv sync --extra dev
uv run python -m argus check-providers
uv run python -m argus onboard-project "Track EU MDR guidance, Notified Body queues & reimbursement tariffs"
uv run python -m argus create-topic <topic_id>
uv run python -m argus run-all --auto-heal
\`\`\`

想看快慢双环、脱离重放和出箱事务的具体实现，可以继续读 [[argus-dual-loop|Argus 架构笔记]]，代码和 Schema 样例在 [GitHub · DeltaArgus](https://github.com/Deltropy/DeltaArgus)。`,
      en: `Try the interactive walkthrough on the [Argus product page](/product/argus), or clone the repository and start a local topic with \`uv\`:

\`\`\`bash
git clone https://github.com/Deltropy/DeltaArgus.git
cd DeltaArgus && uv sync --extra dev
uv run python -m argus check-providers
uv run python -m argus onboard-project "Track EU MDR guidance, Notified Body queues & reimbursement tariffs"
uv run python -m argus create-topic <topic_id>
uv run python -m argus run-all --auto-heal
\`\`\`

For the dual-loop design, Detached Replay checks, and outbox details, read [[argus-dual-loop|Inside Argus]], or browse the code on [GitHub · DeltaArgus](https://github.com/Deltropy/DeltaArgus).`,
    },
    links: [
      { slug: 'argus-dual-loop', en: 'Inside Argus: Dual-Loop Orchestration & Verifiable Streams', zh: 'Argus 架构笔记：快慢双环与可核验观测流' },
      { slug: 'introducing-deltropy-and-deltaprism', en: 'Introducing Deltropy & DeltaPrism', zh: '正式介绍 Deltropy 与 DeltaPrism' },
      { slug: 'deltarag-studio-and-cli', en: 'Working with DeltaRAG Studio and DeltaRAG-CLI', zh: '用 DeltaRAG Studio 审阅文档，用 DeltaRAG-CLI 自动同步' },
      { slug: 'point-in-time-retrieval-snapshots', en: 'Bi-Temporal Knowledge & Point-in-Time Retrieval', zh: '双时态知识检索：指定日期精准回溯' },
    ],
  },
  'argus-dual-loop': {
    bodyMarkdown: {
      zh: `## 1. 为什么要拆成快慢双环

如果把长期采集直接交给一个常驻 LLM Agent，很快会碰到三个很现实的问题：定时重跑反复消耗模型和浏览器费用；网页稍微改版就会让抽取结果悄悄漂移；Agent 同时读不可信网页又写可执行脚本，安全边界很难收住。

Argus 选了单语言 Python 3.12 栈（\`uv\` + \`Pydantic v2\` + \`SQLite WAL\` + \`asyncio\`），先做了两道边界：

1. **三块目录隔离**：\`engine/\` 里的核心代码对 Agent 只读；\`workspace/\` 由 Git 托管项目配置、\`fetcher.py\` 和程序性记忆（\`RECIPES.md\` / \`SOURCES.md\` / \`STRATEGIES.md\`）；\`data/\`（不进 Git）存放 SQLite WAL 状态、原始内容寻址文件与只追加 JSONL 事件流。
2. **快慢双环分工**：快环不调用大模型，只按计划跑已验证脚本、用 HTTP 304 跳过未变页面、算去噪差分并写入事务出箱；慢环由工单触发（\`ProjectArchitect\`、7 态 \`TopicEngineer\` 和 \`MemoryCurator\`），只在建新主题、扩展字段或修复故障时运行。

\`\`\`mermaid
flowchart TB
    subgraph Triggers["触发与信号总线"]
        CRON["Cron 调度 (argus daemon)"]
        SIGNAL["外部信号 Webhook / CLI (DeltaWorld / VoI)"]
    end

    subgraph FastLoop["快环：确定性执行（零 LLM 成本）"]
        SANDBOX["无密钥子进程 (AST 审查 / 30s 超时)"]
        ROUTE["L0a-L3 路由 (SQLite 304 + 逐跳 SSRF)"]
        GROUND["去噪 Diff + ArtifactStore (JSON Pointer)"]
        HEALTH["90 天节奏监控 + 5 类分诊"]
    end

    subgraph SlowLoop["慢环：工单驱动维护"]
        PA["ProjectArchitect (发散 -> 侦察 -> 收敛)"]
        TE["TopicEngineer 7 态 FSM (DIAGNOSE -> COMMIT)"]
        GOV["治理护栏 (RECIPES / 缺口去重 / 付费账本)"]
    end

    subgraph Storage["存储与出站流"]
        WS["workspace/ (Git 版本化)"]
        OUTBOX["SQLite WAL Outbox + ArtifactStore"]
        STREAM["data/streams/*.jsonl (V2 Snapshot + RunReceipt)"]
    end

    CRON --> SANDBOX
    SIGNAL --> GOV
    SIGNAL --> SANDBOX
    SANDBOX --> ROUTE --> GROUND --> OUTBOX --> STREAM
    ROUTE --> HEALTH
    HEALTH -- "TOPIC_HEAL" --> TE
    PA -- "TOPIC_CREATE / EXTEND" --> TE
    GOV <--> TE
    TE -- "沙盒验证 + 原子 Git Commit" --> WS
    WS --> SANDBOX
\`\`\`

## 2. 拆解目标与两跳拓扑（ProjectArchitect）

假设一家国内有源医疗器械企业计划出海欧盟，需要持续跟踪欧盟 MDR 监管指南、公告机构资质与各国医保目录。把欧盟法规库、医保价格目录和临床注册库塞进同一个脚本，只要其中一页改版，整个任务都会报警，故障范围并不清晰。

\`ProjectArchitect\` 分三步拆解：

- **四轴发散**：分别从官方注册表（欧盟 NANDO 公告机构清单）、分类与医保编码（MDR 分类码 / DRG 编码）、先于新闻稿更新的审评排期与草案，以及否决性约束（本地临床数据要求、适用人群排除项）展开线索。
- **实测探活**：通过 L1 \`SearchRouter\`（Tavily / Exa Keyless / AIHOT JSON API / SocialData X）和公开接口探活，把验证过的入口记入 \`RECON.md\`。
- **两跳收敛**：将不同来源拆成独立 \`Topic\`，必要时用共享键串联两跳任务（比如第一跳 \`eu_mdr_device_codes\` 拿到分类编号 \`device_code\`，第二跳 \`eu_reimbursement_tariffs\` 按同一个 \`device_code\` 去拉对应国家的报销目录）。读写共用同一记录键，避免同页多条记录按 URL 去重时丢行。

## 3. L0a–L3 自适应路由、Fake-200 判别与脱离重放

控制长期运行成本的原则很简单：**能用普通 HTTP 稳定拿到的，绝不开浏览器**。Argus 把采集栈分成五层，由 \`CapabilityRegistry\` 按 EMA 健康度、覆盖率、费用和延迟排序：

| 层级 | 执行栈 | 适用场景 | 成本 |
| :--- | :--- | :--- | :--- |
| **L0a** | \`httpx\` + \`feedparser\` + Native Markdown + Next.js RSC | 公开 REST/RSS、监管文档站、静态 SSR、App Router | 免费 |
| **L0b** | \`curl_cffi\`（Chrome/Safari JA3/JA4 TLS 拟真）+ BeautifulSoup | TLS 指纹限制站、逆向得到的 XHR JSON 接口 | 免费 |
| **L1** | \`SearchRouter\`（Tavily / Exa Keyless / AIHOT / SocialData X） | 广度找源、死链替换、跨站线索 | 免费 / 低 |
| **L2** | Firecrawl ↔ Jina Reader（动态故障转移） | 纯前端 SPA 渲染、复杂页面转 Markdown | 低–中 |
| **L3** | 本地持久化 Chrome CDP + \`Patchright\` XHR 嗅探 + 人工介入 | 登录墙、SSO Cookie、CAPTCHA 与冷启动抓包 | 高（按需） |

### Fake-200 分类与防误杀

很多拦截页、空 SPA 挂载页和登录跳转也会返回 HTTP 200。\`classify_web_response()\` 在每次响应后做分类，同时守住一条防误杀规则：只要页面有正常 \`<article>\` 或 \`>= 3\` 个 \`<p>\` 且正文 \`>= 260\` 字符，哪怕文章本身就在讨论 Cloudflare、502 或 CAPTCHA，也不会被误判为拦截页。

一旦识别出 \`captcha\` 或 \`login_redirect\`，路由会**跳过 L2**，避免在付费阅读器上浪费额度，直接转到 L3 本地 \`Patchright\` 捕获底层 XHR 请求。

\`\`\`mermaid
flowchart LR
    START["DIAGNOSE (读 RECIPES.md)"] --> L0A["L0a: httpx (REST/RSS/RSC)"]
    L0A -- "ok" --> VERIFY["VERIFY (脱离重放 + 契约锁)"]
    L0A -- "WAF 403/429" --> L0B["L0b: curl_cffi JA4"]
    L0B -- "ok" --> VERIFY
    L0A -- "SPA 空壳" --> L2["L2: Firecrawl / Jina"]
    L0B -- "Blocked" --> L2
    L2 -- "ok" --> VERIFY
    L0A -- "CAPTCHA / 登录墙 (跳过 L2)" --> L3["L3: Patchright CDP"]
    L2 -- "重风控" --> L3
    L3 -- "捕获 XHR 尝试降维" --> VERIFY
    VERIFY -- "通过" --> COMMIT["COMMIT (原子 Git + 更新 RECIPES)"]
    VERIFY -- "脱离重放失败 (短期令牌)" --> COOLDOWN["写入 RECIPES 30 天冷却"]
    COMMIT -. "定期 argus downgrade-scan" .-> L0A
\`\`\`

### 脱离重放检验（Detached Replay）

在 \`PROBE\` 阶段通过浏览器抓到 XHR 后，进入 \`VERIFY\` 时会剥离浏览器上下文、清空非白名单瞬态 Cookie，在独立子进程里重放候选脚本，并做代码层的 Schema 必填率和 Pydantic 值域校验。如果接口强依赖短期前端签名导致重放失败，就在 \`RECIPES.md\` 里记下 30 天冷却期，先维持 L2/L3 稳定运行，避免反复试探。

## 4. A1 事务出箱与 A2 原件溯源

快环产生的变化不会覆盖历史，而是按 V2 契约追加写入事件流：

- **A1 · 作用域主键与事务出箱**：\`item_key\` 基于版本化 \`identity_fields\`，限定在 \`(producer, topic, source)\` 作用域内；缺少稳定键时标记 \`provisional\`，禁止自动覆盖。数值从 A 变成 B 再改回 A，会完整记录三次修订并串起 \`previous_event_id\`。\`snapshot_index\` 与 \`stream_outbox\` 在同一 SQLite WAL 事务里提交，再由可重试任务刷进 JSONL；支持游标恢复、尾部半行重读、坏行隔离和 \`event_id\` 冲突报警。
- **A2 · 原件留存与四态语义**：\`ArtifactStore\` 按内容哈希存储原始响应，区分 \`public / internal / restricted\` 访问范围并剥离凭据头；受许可限制不能保存原件时显式记录 \`no_store_license\` 与 \`unverifiable_reason\`。引文 \`evidence_quote\` 必须在归一化原文中精确连续命中，否则直接丢弃。字段明确区分 \`present\`、\`explicit_false\`、\`not_provided\`、\`parse_failed\` 和 \`explicitly_cleared\`，遇到 404 或抓取失败绝不向下游发出世界删除事件。

下面是一个模拟的欧盟医疗器械医保目录监控 V2 \`SnapshotEvent\` 片段（虚构型号分类 \`eu-mdr-class2b\` 的单次报销上限由 220 欧元调整至 265 欧元）：

\`\`\`json
{
  "schema_version": "v2",
  "event_id": "evt_v2_medreg_0108",
  "topic_id": "eu_medtech_reimbursement",
  "item_key": "delta-argus:eu_medtech_reimbursement:medreg-eu.example:idv1:code=eu-mdr-class2b",
  "identity_kind": "stable",
  "revision": 2,
  "previous_event_id": "evt_v2_medreg_0107",
  "observation_status": "full_snapshot",
  "line_diff": "@@ -1,3 +1,3 @@\\n-\\"reimbursement_cap_eur\\": 220\\n+\\"reimbursement_cap_eur\\": 265",
  "field_states": {
    "reimbursement_cap_eur": { "state": "present", "raw_value": 265 },
    "pediatric_covered": { "state": "explicit_false", "raw_value": false },
    "reassessment_date": { "state": "not_provided", "raw_value": null }
  },
  "artifact_ref": {
    "storage_uri": "artifact://sha256/9f8e7d6c5b4a3928...",
    "access_scope": "internal",
    "retention_policy": "keep_90d",
    "verifiable": true
  },
  "claims": [
    {
      "predicate": "reimbursement_cap_eur",
      "object_value": "265",
      "evidence_quote": "Maximum statutory reimbursement is 265 EUR per cycle.",
      "grounded_in": "raw_artifact",
      "char_start": 24,
      "char_end": 77
    }
  ]
}
\`\`\`

## 5. 90 天节奏自愈、付费账本与来源治理

固定天数的“静默报警”很容易误报：日更行业快讯三天没更新可能是坏了，季度监管公报三十天没动完全正常。Argus 对每个信源过去 90 天的产出日去重，计算中位间隔 \`median_gap_days\`，只有当 \`quiet_days > 4 * median_gap_days\` 才触发 \`overdue\`；加上 \`failing\`（连续非预算失败 ≥ 5 次）、\`unstable\`（200 空解析）、\`revisions\`（噪声反复触发 Diff）和 \`schema_drift\`，组成 5 类确定性 \`TOPIC_HEAL\` 触发条件，并由 Per-Topic 串行 Actor 锁防止并发改写。

- **\`PaidReceiptLedger\`**：付费调用按确定性 \`logical_key\` 先记账再发送，区分 \`failed\`（明确拒收，可重试）和 \`unknown\`（超时或中断，可能已扣费，禁止盲目重发），遇 402/欠费码触发 900 秒冷却。
- **\`SourceRegistry\` 与半衰期衰减**：维护发布者、转载链去重和显式 \`unknown\` 等级，避免一条政策公告经多家媒体转载被算作多个独立信源。时效权重用半衰期纯函数计算：

$$
\\text{score} = \\sum_{p} w_p \\cdot 0.5^{(\\Delta t_p / H)}
$$

- **\`GapGovernanceGuard\`**：下游 \`DeltaWorld\` 或决策层派发补采工单时，按问题范围去重，执行冷却期、尝试上限和累计预算限制。

## 6. 沙盒护栏与 ArgusBench 评测

\`TopicEngineer\` 既读不可信网页又写脚本，所以执行环境物理剥离了宿主机密钥和内网访问：

- **AST 静态检查**：运行前扫描语法树，禁止 \`os\`、\`subprocess\`、\`shutil\`、\`socket\`、\`ctypes\`、\`pickle\` 和 \`eval\`/\`exec\`。
- **受限执行与逐跳 SSRF**：30 秒硬超时、无密钥子进程；禁用自动重定向，逐跳检查解析 IP，屏蔽私网、回环和云元数据地址（\`169.254.0.0/16\`、\`100.100.100.200\`），带凭据请求限制同源跳转。
- **ArgusBench 双分母评测**：同时报告 \`accuracy\`、\`coverage\` 和全量分母的 \`complete_accuracy\`，把超时、解析失败和未命中原文的引文都算入分母，避免靠丢弃难例抬高分数。`,
      en: `## 1. Why split into two loops

Running a single LLM agent on a recurring schedule runs into three practical problems: repeated model and browser calls make cost scale linearly, small markup changes cause silent drift, and giving an agent both untrusted HTML and write access to code opens an indirect prompt-injection path.

Argus uses a single-language Python 3.12 stack (\`uv\`, \`Pydantic v2\`, \`SQLite WAL\`, \`asyncio\`) with two structural boundaries:

1. **Three-directory isolation**: \`engine/\` is read-only to agents; \`workspace/\` is Git-versioned (projects, topics, \`fetcher.py\`, and \`RECIPES.md\` / \`SOURCES.md\` / \`STRATEGIES.md\`); \`data/\` (gitignored) holds SQLite WAL state, content-addressed raw artifacts, and append-only JSONL streams.
2. **Fast loop vs. slow loop**: The fast loop makes zero LLM calls—it runs verified scripts, skips unchanged pages via HTTP 304, computes noise-masked diffs, and commits to a transactional outbox. The slow loop (\`ProjectArchitect\`, 7-state \`TopicEngineer\`, \`MemoryCurator\`) wakes only on tickets for creation, extension, or repair.

\`\`\`mermaid
flowchart TB
    subgraph Triggers["Triggers & Signal Bus"]
        CRON["Cron Scheduler (argus daemon)"]
        SIGNAL["External Signal Webhook / CLI (DeltaWorld / VoI)"]
    end

    subgraph FastLoop["Fast Loop: Deterministic Executor (Zero LLM Cost)"]
        SANDBOX["Secret-Free Subprocess (AST Guard / 30s Timeout)"]
        ROUTE["L0a-L3 Router (SQLite 304 + Per-Hop SSRF)"]
        GROUND["Canonical Diff + ArtifactStore (JSON Pointer)"]
        HEALTH["90-Day Rhythm Monitor + 5-Class Triage"]
    end

    subgraph SlowLoop["Slow Loop: Ticket-Driven Maintainers"]
        PA["ProjectArchitect (Diverge -> Recon -> Converge)"]
        TE["TopicEngineer 7-State FSM (DIAGNOSE -> COMMIT)"]
        GOV["Governance Guards (RECIPES / Gap Dedup / Receipts)"]
    end

    subgraph Storage["Storage & Outbound Stream"]
        WS["workspace/ (Git-Backed)"]
        OUTBOX["SQLite WAL Outbox + ArtifactStore"]
        STREAM["data/streams/*.jsonl (V2 Snapshot + RunReceipt)"]
    end

    CRON --> SANDBOX
    SIGNAL --> GOV
    SIGNAL --> SANDBOX
    SANDBOX --> ROUTE --> GROUND --> OUTBOX --> STREAM
    ROUTE --> HEALTH
    HEALTH -- "TOPIC_HEAL" --> TE
    PA -- "TOPIC_CREATE / EXTEND" --> TE
    GOV <--> TE
    TE -- "Sandbox VERIFY + Atomic Git Commit" --> WS
    WS --> SANDBOX
\`\`\`

## 2. Decomposition & 2-hop topology (ProjectArchitect)

Suppose a medical device company entering the European Union tracks EU MDR guidance, Notified Body capacity, and national reimbursement catalogs. Cramming regulatory bulletins, tariff tables, and trial registries into one script hides which source actually failed when a layout changes.

\`ProjectArchitect\` breaks the goal down in three passes:

- **4-axis divergence**: Looks across primary registries (such as NANDO Notified Body listings), classification and tariff codes (MDR / DRG codes), review-queue notices that appear ahead of press coverage, and disqualifying constraints (local clinical evidence rules, excluded populations).
- **Live probing**: Uses the L1 \`SearchRouter\` (Tavily, Exa Keyless, AIHOT JSON API, SocialData X) and direct API checks, logging evidence in \`RECON.md\`.
- **2-hop convergence**: Splits viable sources into independent \`Topic\` specs and connects dependent lookups via shared keys (for instance, \`eu_mdr_device_codes\` extracts \`device_code\` and feeds \`eu_reimbursement_tariffs\`). Read and write share the same record key so multi-item pages are not collapsed by URL deduplication.

## 3. L0a–L3 adaptive routing, Fake-200 checks & Detached Replay

The cost rule is simple: **if a plain HTTP request works reliably, do not open a browser**. Argus ranks five tiers dynamically via \`CapabilityRegistry\` EMA health, coverage, cost, and latency:

| Tier | Stack | Best Fit | Cost |
| :--- | :--- | :--- | :--- |
| **L0a** | \`httpx\` + \`feedparser\` + Native Markdown + Next.js RSC | Public REST/RSS, regulatory portals, static SSR, App Router | Free |
| **L0b** | \`curl_cffi\` (Chrome/Safari JA3/JA4 TLS) + BeautifulSoup | TLS-fingerprinted sites, reverse-engineered XHR endpoints | Free |
| **L1** | \`SearchRouter\` (Tavily / Exa Keyless / AIHOT / SocialData X) | Broad discovery, dead-URL replacement, cross-site leads | Free / Low |
| **L2** | Firecrawl ↔ Jina Reader (EMA failover) | Client-rendered SPAs, complex pages to Markdown | Low–Med |
| **L3** | Local persistent Chrome CDP + \`Patchright\` XHR + human resume | Login walls, SSO cookies, CAPTCHA & initial XHR capture | High (on-demand) |

### Avoiding Fake-200 false positives

WAF challenges, empty SPA roots, and login redirects often return HTTP 200. \`classify_web_response()\` inspects every response while keeping a strict guard: pages with a real \`<article>\` or \`>= 3\` \`<p>\` blocks totaling \`>= 260\` characters are never flagged as blocked even if the text discusses Cloudflare, 502 errors, or CAPTCHAs.

When \`captcha\` or \`login_redirect\` is detected, Argus **skips L2** so it does not spend paid reader credits, routing straight to local L3 \`Patchright\` CDP to inspect the underlying XHR call.

\`\`\`mermaid
flowchart LR
    START["DIAGNOSE (Read RECIPES.md)"] --> L0A["L0a: httpx (REST/RSS/RSC)"]
    L0A -- "ok" --> VERIFY["VERIFY (Detached Replay + Locks)"]
    L0A -- "WAF 403/429" --> L0B["L0b: curl_cffi JA4"]
    L0B -- "ok" --> VERIFY
    L0A -- "SPA Shell" --> L2["L2: Firecrawl / Jina"]
    L0B -- "Blocked" --> L2
    L2 -- "ok" --> VERIFY
    L0A -- "CAPTCHA / Login (Skip L2)" --> L3["L3: Patchright CDP"]
    L2 -- "Heavy Anti-Bot" --> L3
    L3 -- "Captured XHR -> Downgrade" --> VERIFY
    VERIFY -- "Passed" --> COMMIT["COMMIT (Atomic Git + RECIPES)"]
    VERIFY -- "Replay Failed (Ephemeral Token)" --> COOLDOWN["Record 30-Day Cooldown in RECIPES"]
    COMMIT -. "Periodic argus downgrade-scan" .-> L0A
\`\`\`

### Detached Replay

After \`PROBE\` captures an XHR endpoint in a browser, \`VERIFY\` strips the browser context and transient cookies, replays the generated script in a separate subprocess, and checks schema completeness and Pydantic value bounds. If short-lived frontend signatures break standalone replay, Argus records a 30-day cooldown in \`RECIPES.md\` and keeps L2/L3 stable instead of retrying every cycle.

## 4. A1 transactional outbox & A2 raw-artifact provenance

Fast-loop runs append to V2 event streams rather than overwriting state:

- **A1 · Scoped identity & outbox**: \`item_key\` uses versioned \`identity_fields\` scoped to \`(producer, topic, source)\`, marking keyless items as \`provisional\` so they never overwrite existing records. Value changes A→B→A emit three chained revisions via \`previous_event_id\`. \`snapshot_index\` and \`stream_outbox\` share one SQLite WAL transaction before a retryable flusher appends JSONL, handling crash recovery, half-written tail lines, bad-line quarantine, and \`event_id\` conflict alerts.
- **A2 · Artifacts & 4-state semantics**: Content-addressed \`ArtifactStore\` enforces \`public / internal / restricted\` access scopes, strips sensitive headers, and records \`no_store_license\` with an explicit \`unverifiable_reason\` when storage is disallowed. Every \`evidence_quote\` must match an exact contiguous substring of the normalized raw artifact or is dropped in code. Field states separate \`present\`, \`explicit_false\`, \`not_provided\`, \`parse_failed\`, and \`explicitly_cleared\`, and HTTP 404 or fetch errors never emit world deletions.

Below is an illustrative V2 \`SnapshotEvent\` from a synthetic EU MedTech reimbursement monitor (statutory cap for \`eu-mdr-class2b\` revised from 220 EUR to 265 EUR):

\`\`\`json
{
  "schema_version": "v2",
  "event_id": "evt_v2_medreg_0108",
  "topic_id": "eu_medtech_reimbursement",
  "item_key": "delta-argus:eu_medtech_reimbursement:medreg-eu.example:idv1:code=eu-mdr-class2b",
  "identity_kind": "stable",
  "revision": 2,
  "previous_event_id": "evt_v2_medreg_0107",
  "observation_status": "full_snapshot",
  "line_diff": "@@ -1,3 +1,3 @@\\n-\\"reimbursement_cap_eur\\": 220\\n+\\"reimbursement_cap_eur\\": 265",
  "field_states": {
    "reimbursement_cap_eur": { "state": "present", "raw_value": 265 },
    "pediatric_covered": { "state": "explicit_false", "raw_value": false },
    "reassessment_date": { "state": "not_provided", "raw_value": null }
  },
  "artifact_ref": {
    "storage_uri": "artifact://sha256/9f8e7d6c5b4a3928...",
    "access_scope": "internal",
    "retention_policy": "keep_90d",
    "verifiable": true
  },
  "claims": [
    {
      "predicate": "reimbursement_cap_eur",
      "object_value": "265",
      "evidence_quote": "Maximum statutory reimbursement is 265 EUR per cycle.",
      "grounded_in": "raw_artifact",
      "char_start": 24,
      "char_end": 77
    }
  ]
}
\`\`\`

## 5. 90-day cadence health, receipt ledger & source governance

Fixed silence windows create false alarms: three quiet days on a daily news feed points to a broken parser, while thirty quiet days on a quarterly regulatory bulletin is normal. Argus folds each source's last 90 days into active days, computes its \`median_gap_days\`, and raises \`overdue\` only past \`4 * median_gap_days\`. Along with \`failing\`, \`unstable\` (200-empty), \`revisions\` (noise loops), and \`schema_drift\`, these five triggers dispatch \`TOPIC_HEAL\` into a per-topic serial Actor lock.

- **\`PaidReceiptLedger\`**: Logs a deterministic \`logical_key\` before every paid request, separating \`failed\` (cleanly rejected, retryable) from \`unknown\` (timed out or crashed mid-flight, held back from blind retries) with 900s cooldowns on 402/quota errors.
- **\`SourceRegistry\` & half-life decay**: Deduplicates syndicated reprint chains and marks unknown tiers explicitly so one regulatory bulletin echoed across press sites still counts as one primary source. Downstream freshness uses a pure half-life function:

$$
\\text{score} = \\sum_{p} w_p \\cdot 0.5^{(\\Delta t_p / H)}
$$

- **\`GapGovernanceGuard\`**: Deduplicates downstream \`DeltaWorld\` or VoI backfill requests and enforces cooldowns, attempt caps, and cumulative budgets.

## 6. Sandbox guardrails & ArgusBench

Because \`TopicEngineer\` reads untrusted pages and writes code, Argus removes host secrets and internal network reachability from script execution:

- **Static AST guard**: Blocks \`os\`, \`subprocess\`, \`shutil\`, \`socket\`, \`ctypes\`, \`pickle\`, \`eval\`, and \`exec\` before execution.
- **Subprocess + per-hop SSRF**: 30s timeout in a secret-free child process; redirects disabled so every hop checks resolved IPs (blocking private ranges, loopback, \`169.254.0.0/16\`, and \`100.100.100.200\`) with same-origin credential locks.
- **ArgusBench**: Reports \`accuracy\`, \`coverage\`, and full-denominator \`complete_accuracy\` so timeouts, malformed payloads, and ungrounded quotes stay visible in the denominator.`,
    },
    heading: {
      zh: '降级巡检、原件核验与离线评测',
      en: 'Downgrade scans, artifact verification & benchmarks',
    },
    body: {
      zh: `本地可以直接运行这几条运维命令，检查高成本主题是否能降回 L0、离线核验原件区间，或运行 ArgusBench：

\`\`\`bash
uv run python -m argus downgrade-scan --dry-run
uv run python -m argus verify-artifact <topic_id> <event_id> <field_name> --scopes public,internal
uv run python -m argus bench
uv run ruff check && uv run mypy engine && uv run pytest -q
\`\`\`

交互式演示见 [Argus 产品页](/product/argus)，源码和契约文档在 [GitHub · DeltaArgus](https://github.com/Deltropy/DeltaArgus)。`,
      en: `Run these CLI commands locally to check downgrade candidates, verify a field offline against its raw artifact, or run ArgusBench:

\`\`\`bash
uv run python -m argus downgrade-scan --dry-run
uv run python -m argus verify-artifact <topic_id> <event_id> <field_name> --scopes public,internal
uv run python -m argus bench
uv run ruff check && uv run mypy engine && uv run pytest -q
\`\`\`

See the interactive overview on the [Argus product page](/product/argus) or browse [GitHub · DeltaArgus](https://github.com/Deltropy/DeltaArgus).`,
    },
    links: [
      { slug: 'introducing-argus', en: 'Introducing Argus', zh: 'Deltropy 推出 Argus' },
      { slug: 'citation-drift-across-revisions', en: '96.44% Citation Drift across revisions', zh: '96.44% 的引用漂移' },
      { slug: 'point-in-time-retrieval-snapshots', en: 'Bi-Temporal Knowledge & Point-in-Time Retrieval', zh: '双时态知识检索：指定日期精准回溯' },
      { slug: 'deltarag-studio-and-cli', en: 'Working with DeltaRAG Studio and DeltaRAG-CLI', zh: 'DeltaRAG 工作台与命令行' },
    ],
  },
}
