type Pair = [string, string]
export type PresetPage = {title: Pair; intro: Pair; steps: [Pair, Pair, string?][]}
export const FEEDS_INTRO = {
  en: 'Read posts and releases without an account. Examples use the public address configured in Site settings.',
  'zh-CN': '无需账号即可读取文章与版本更新。示例使用站点设置中的公网地址。',
} as const
export const presetPages: Record<string, PresetPage> = {
  cli: {
    title: ['Index a directory with DeltaRAG-CLI','用 DeltaRAG-CLI 索引目录'],
    intro: ['Track a changing timeout in a fresh local knowledge base. Use an empty working directory and a local context.','在空目录和本地上下文中创建知识库，用一次超时参数变更验证同步。'],
    steps: [
      [['Prepare Python','准备 Python 环境'],['On macOS or Linux, install the package in an isolated environment. Check the active configuration before syncing.','在 macOS 或 Linux 的独立虚拟环境中安装，先确认当前配置再同步。'],
        'python3 -m venv .venv\nsource .venv/bin/activate\npython -m pip install deltarag\ndeltarag doctor'],
      [['Sync one file','同步一个文件'],['Create notes once. Search for the clause and check that the source is lease.md and the timeout is 30 seconds.','只需创建一次 notes。搜索后核对来源是 lease.md，超时时间为 30 秒。'],
        'mkdir docs\necho "The lease timeout is 30 seconds." > docs/lease.md\ndeltarag kb create notes\ndeltarag sync ./docs --kb notes\ndeltarag search "lease timeout" --kb notes'],
      [['Check revision history','检查修订记录'],['Edit the same file and sync to the same knowledge base. If history is unchanged, verify the path and check sync options with deltarag man sync.','修改同一文件并同步到原知识库。若没有新版本，核对文件路径，并用 deltarag man sync 查看参数。'],
        'echo "The lease timeout is 45 seconds." > docs/lease.md\ndeltarag sync ./docs --kb notes\ndeltarag doc history lease.md --kb notes'],
    ]
  },
  feeds: {
    title: ['Integrate the feeds','接入订阅源'],
    intro: [FEEDS_INTRO.en, FEEDS_INTRO['zh-CN']],
    steps: [
      [['Choose a format','选择格式'],['Use RSS or Atom for readers and JSON Feed for scripts. Check the response before scheduling a poll.','阅读器可以选择 RSS 或 Atom，脚本推荐 JSON Feed。先确认端点能正常响应。'],
        'curl -fI http://localhost:3000/rss.xml\ncurl -fI http://localhost:3000/atom.xml\ncurl -fI http://localhost:3000/feed.json'],
      [['Read recent items','读取最新条目'],['Run this in Node 22. Inspect id and url separately. Release links can contain a fragment.','用 Node 22 执行。分别读取唯一标识和跳转地址，注意版本链接可能包含页内锚点。'],
        `node --input-type=module -e '
const response = await fetch("http://localhost:3000/feed.json")
if (!response.ok) throw Error(String(response.status))
const { items } = await response.json()
for (const item of items.slice(0, 5)) console.log(item.id, item.title, item.url)
'`],
      [['Avoid duplicate deliveries','避免重复推送'],['Persist each id after successful delivery. Posts use summary and releases use content_html. Sanitize HTML before rendering and back off if polling fails.','发送成功后再保存 id。文章摘要读 summary，版本说明读 content_html。展示前清理 HTML，拉取失败时逐步延长重试间隔。']],
    ]
  },
  prism: {
    title: ['Deploy DeltaPrism','部署 DeltaPrism'],
    intro: ['Start with a fresh checkout, Node 22, pnpm 12 and Docker Compose. Use a new database for this walkthrough.','准备 Node 22、pnpm 12 和 Docker Compose。以下流程适用于全新数据库。'],
    steps: [
      [['Prepare the site','准备站点'],['Set a private PAYLOAD_SECRET and a database password. Match DATABASE_URL to POSTGRES_PASSWORD and set NEXT_PUBLIC_SERVER_URL to the public origin.','设置独立的 PAYLOAD_SECRET 和数据库密码。确保 DATABASE_URL 与 POSTGRES_PASSWORD 一致，并将 NEXT_PUBLIC_SERVER_URL 设为站点公开地址。'],
        'git clone https://github.com/Deltropy/DeltaPrism.git\ncd DeltaPrism\npnpm install --frozen-lockfile\ncp .env.example .env'],
      [['Initialize and start','初始化并启动'],['Wait for PostgreSQL, then initialize the sample posts. On an existing production site, back up first and use reviewed schema migrations.','等待 PostgreSQL 就绪，再初始化示例文章。已有生产站点请先备份并使用审核过的数据库迁移。'],
        'docker compose up -d --wait postgres\npnpm seed\ndocker compose up -d --build web\ndocker compose ps'],
      [['Publish a first post','首次发布'],['Open http://localhost:3000/console privately and register the first account. Save Site settings, then publish a post with a unique slug. Check /news and /feed.json.','先在受限环境打开 http://localhost:3000/console 注册首个账号。保存站点设置，在 Posts 中填写唯一 slug 并发布，检查 /news 和 /feed.json。']],
    ]
  },
  argus: {
    title: ['Research with Argus', '用 Argus 开展调研'],
    intro: ['Turn a question into a set of sources you can monitor.', '从一个问题开始，建立可持续跟踪的调研主题。'],
    steps: [
      [['Install Argus','安装 Argus'],['Use Python 3.12+ and uv. Set LLM_API_KEY in .env before planning.','准备 Python 3.12+ 和 uv。规划前在 .env 中配置 LLM_API_KEY。'],
        'git clone https://github.com/Deltropy/DeltaArgus.git\ncd DeltaArgus\nuv sync --extra dev'],
      [['Clarify the goal','澄清目标'],['Answer the prompts, then inspect the goal graph and topic IDs.','回答范围和约束问题，查看生成的目标图和主题 ID。'],
        'uv run python -m argus check-providers\nuv run python -m argus onboard-project "Track research grants for open source teams" --interactive'],
      [['Verify a topic','验证采集结果'],['Replace TOPIC_ID with one generated ID. Check the source and artifact reference before scheduling more runs.','用生成的主题 ID 替换 TOPIC_ID。先核对来源和原件引用，再安排定期采集。'],
        'uv run python -m argus create-topic TOPIC_ID\nuv run python -m argus run-topic TOPIC_ID'],
    ],
  },
  seed: {
    title: ['Set up DeltaSeed','搭建 DeltaSeed 工作空间'],
    intro: ['Start a single-container SQLite instance and test access with two accounts.','启动单容器 SQLite 实例，用两个账号检查工作空间边界。'],
    steps: [
      [['Prepare a fresh checkout','准备新项目'],['Use a new directory. Keep .env private and review its authentication settings before startup.','在新目录中操作。先核对 .env 的认证设置，勿将密钥提交到仓库。'],
        'git clone https://github.com/Deltropy/DeltaSeed.git\ncd DeltaSeed\ncp .env.example .env'],
      [['Run locally','本机启动'],['The first registration on a fresh database becomes administrator. Register at http://127.0.0.1:8000 before exposing the service.','空数据库的首位注册用户会成为管理员。先在 http://127.0.0.1:8000 完成注册，保持本机访问。'],
        'DELTASEED_PORT=127.0.0.1:8000 docker compose up -d --build\ncurl -f http://127.0.0.1:8000/api/v1/system/health'],
      [['Verify scope','验证权限范围'],['Check features in the health response. Create two workspaces and invite a test member to one. In a private window, verify the member can open only that workspace.','从健康响应核对 features。创建两个工作空间，只邀请测试成员加入其中一个。在隐私窗口用测试账号验证能访问受邀空间，并确认另一个空间的直达地址不可访问。']],
    ]
  },
  studio: {
    title: ['Run DeltaRAG Studio locally','本地运行 DeltaRAG Studio'],
    intro: ['Start a private instance with Docker and trace a citation through two revisions.','用 Docker 启动本机实例，再对照两个版本核实引用。'],
    steps: [
      [['Start the container','启动容器'],['Install Docker and start its daemon. Port 18080 is bound to this machine. The named volume keeps SQLite and attachments between restarts.','先启动 Docker。端口 18080 仅绑定本机，SQLite 和附件保存在命名卷中。已有同名容器时可用 docker start deltarag。'],
        'docker run -d --name deltarag -p 127.0.0.1:18080:8080 -v deltarag_data:/app/data ghcr.io/deltarag-studio/deltarag:latest'],
      [['Check readiness','检查服务'],['Wait for a successful response. If the connection fails, inspect the last 40 log lines and check the host port.','等健康检查成功再打开页面。若连接失败，查看最后 40 行日志并核对宿主机端口。'],
        'curl -f http://127.0.0.1:18080/api/v1/system/health\ndocker logs --tail 40 deltarag'],
      [['Sign in and verify a source','初始化与核对来源'],['Open http://127.0.0.1:18080. On first setup, read the private token locally. Use an offline example to compare editions and open the cited page in each.','访问 http://127.0.0.1:18080，首次设置时在本机读取令牌，勿分享输出。打开内置多版本示例，切换两版并分别打开引用原页。'],
        'docker exec deltarag cat /app/data/.bootstrap-token'],
    ]
  },
  organization: {
    title: ['About Deltropy','关于 Deltropy'],
    intro: ['Deltropy is an open-source engineering team. We study how knowledge changes over time and build tools for reading, publishing and software development.','Deltropy 是一个开源工程团队。我们研究知识如何随时间变化，也为阅读、写作和软件开发打造工具。'],
    steps: [
      [['Observe the world','观察世界'],['We start with everyday questions. When a standard changes, does the passage you cited yesterday still apply?','我们从人们每天遇到的问题出发。比如，一份标准更新了，昨天引用的条款今天还有效吗？']],
      [['Preserve its changes','留住变化'],['We keep revisions together with their sources so readers can return to an earlier edition and retrace a decision.','我们把每次修订和它的来源一起保存，让读者能回到当时的版本，看清一个结论是怎么形成的。']],
      [['Understand what comes next','理解未来'],['We share code, methods and failures so others can reproduce our work, challenge assumptions and shape the next experiment.','我们公开代码、实验方法和失败案例。你可以复现实验，指出遗漏，也可以提出下一个值得验证的问题。']],
    ],
  },
}

export function presetPath(slug: string) {
  if (!slug.startsWith('deltropy-')) return
  const key = slug.slice('deltropy-'.length)
  if (Object.hasOwn(presetPages, key)) return key === 'organization' ? '/organization' : '/developers/' + key
}

export function pageData(key: string, lang: 0 | 1) {
  const page = presetPages[key]
  const block = { version: 1, direction: 'ltr' as const, format: '' as const, indent: 0 }
  function line(text: string, format = 0) {
    return { ...block, type: 'paragraph', textFormat: format, textStyle: '',
      children: [{ type: 'text', version: 1, detail: 0, format, mode: 'normal', style: '', text }] }
  }
  return {
    slug: 'deltropy-' + key, title: page.title[lang], description: page.intro[lang],
    layout: page.steps.map(([title, body, code]) => ({
      blockType: 'richContent' as const,
      content: { root: { ...block, type: 'root', children: [
        { ...line(title[lang]), type: 'heading', tag: key === 'organization' ? 'h3' : 'h2' },
        line(body[lang]), ...(code ? [line(code, 16)] : []),
      ] } },
    })),
  }
}
