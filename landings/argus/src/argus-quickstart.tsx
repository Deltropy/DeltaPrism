
import { ArticleLink } from './sdk'
import { ArrowUpRight } from 'lucide-react'
import { CodeSnippet } from './sdk'
import { SITE_CONFIG } from './sdk'

const SETUP_CMD = `git clone ${SITE_CONFIG.argusRepo}.git && cd DeltaArgus
uv sync --extra dev`

export function ArgusQuickstart({ zh }: { zh: boolean }) {
  return (
    <section
      id="start"
      className="mx-auto w-[min(90%,760px)] py-16 sm:py-24"
    >
      <small className="text-sm text-[var(--dim)]">
        {zh ? '快速开始' : 'Quick start'}
      </small>
      <h2 className="mt-5 text-[clamp(34px,5vw,66px)] font-medium dp-display">
        {zh ? '在本地运行 Argus' : 'Run Argus locally'}
      </h2>
      <p className="my-6 text-lg leading-relaxed text-[var(--dim)]">
        {zh
          ? '1. 准备好 Python 3.12 或更高版本和 uv，然后下载 Argus 并安装依赖。'
          : '1. With Python 3.12 or later and uv installed, download Argus and install its dependencies.'}
      </p>
      <CodeSnippet command={SETUP_CMD} />
      <p className="my-6 text-lg leading-relaxed text-[var(--dim)]">
        {zh ? '2. 运行设置向导，按提示配置模型并初始化本地数据库。'
          : '2. Follow the setup wizard to configure your model and initialize the local database.'}
      </p>
      <CodeSnippet command="uv run argus init" />
      <p className="my-6 text-lg leading-relaxed text-[var(--dim)]">
        {zh ? '3. 启动工作台。浏览器会自动打开，你可以在里面创建第一个调研项目。'
          : '3. Launch the local workspace. It opens in your browser, where you can create your first research project.'}
      </p>
      <CodeSnippet command="uv run argus ui" />

      <div className="mt-9 flex flex-wrap items-center gap-6">
        <a
          href={SITE_CONFIG.argusRepo}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--ink)] px-6 py-3 text-[15px] font-medium text-[var(--surface)] transition-opacity hover:opacity-80"
        >
          <span>GitHub · DeltaArgus</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
        <ArticleLink
          href="/news/introducing-argus"
          className="inline-flex items-center gap-1.5 text-[15px] hover:underline"
        >
          <span>{zh ? '产品发布新闻' : 'Announcement'}</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </ArticleLink>
        <ArticleLink
          href="/news/argus-dual-loop"
          className="inline-flex items-center gap-1.5 text-[15px] hover:underline"
        >
          <span>{zh ? '架构技术博客' : 'Engineering blog'}</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </ArticleLink>
      </div>
    </section>
  )
}
