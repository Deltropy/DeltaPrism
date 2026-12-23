'use client'

import React from 'react'
import { useSite } from '@/components/theme-provider'
import { SITE_CONFIG } from '@/config/site'
import { ProductShell } from '@/components/landing/product-shell'

export default function DeltaSeedProductPage() {
  const { locale } = useSite()
  const isZh = locale.startsWith('zh')

  return (
    <ProductShell
      title="DeltaSeed"
      lede={isZh
        ? '面向编程 Agent 和开发团队的全栈低代码框架。用一条命令生成业务模块，复用账号、权限和租户隔离，搭建多租户 SaaS。'
        : 'A full-stack low-code framework for coding agents and teams. Scaffold a SaaS module in one command with accounts, permissions and tenant isolation built in.'}
      kind="seed"
      actions={[
        {
          href: SITE_CONFIG.seedRepo,
          label: isZh ? '查看源码' : 'View source',
          external: true,
        },
        { href: '#start', label: isZh ? '本地启动' : 'Run locally' },
      ]}
      example={{
        heading: isZh ? '和 Agent 一起搭建工单模块' : 'Build a ticket module with your coding agent',
        steps: [
          {
            title: isZh ? '生成' : 'Scaffold',
            body: isZh ? '让 Agent 先读 AGENTS.md，再运行 make scaffold NAME=tickets。脚手架生成 FastAPI 路由、React 页面骨架和跨工作区隔离测试。' : 'Ask your agent to read AGENTS.md and run make scaffold NAME=tickets. It generates FastAPI routes, a React module skeleton and a workspace isolation test.',
          },
          {
            title: isZh ? '注册' : 'Register',
            body: isZh ? '在后端 features/registry.py 注册 Feature，在前端 modules/registry.ts 添加 ticketsModule。用 make api-types 同步接口类型。' : 'Register the Feature in features/registry.py and add ticketsModule in modules/registry.ts. Run make api-types to sync the API types.',
          },
          {
            title: isZh ? '验证' : 'Verify',
            body: isZh ? '运行 uv run pytest -q tests/test_tickets.py。设计组创建的工单，即使知道 ID，切换到工程组查询也应返回 404。' : 'Run uv run pytest -q tests/test_tickets.py. A ticket created in Design should return 404 when requested by ID from Engineering.',
          },
        ],
      }}
      blocks={[
        {
          kind: 'code',
          heading: isZh ? '在本机启动 DeltaSeed' : 'Run DeltaSeed locally',
          intro: isZh
            ? '首次注册的账号成为平台管理员。先仅绑定本机，启动后访问 http://127.0.0.1:8000 完成注册。'
            : 'The first registration becomes the platform administrator. Bind to loopback and register at http://127.0.0.1:8000.',
          samples: [{ code: `git clone ${SITE_CONFIG.seedRepo}.git
cd DeltaSeed
cp .env.example .env
DELTASEED_PORT=127.0.0.1:8000 docker compose up --build` }],
        },
        {
          kind: 'grid',
          heading: isZh ? '按需启用的模块' : 'Optional modules',
          intro: isZh
            ? '关掉的模块不会挂上路由，请求会得到 404，而不是一个空壳页面。需要的能力用配置打开。'
            : 'A module that is off is not mounted. Requests to it return 404 instead of an empty screen. Turn a capability on in configuration when you need it.',
          items: [
            {
              title: 'identity',
              body: isZh
                ? '邮箱验证、密码重置、Passkey（WebAuthn）、GitHub / Google / OIDC 登录，以及条款确认门控。'
                : 'Email verification, password reset, passkeys (WebAuthn), GitHub, Google, and OIDC sign-in, plus a terms gate.',
            },
            {
              title: 'sso',
              body: isZh
                ? '按工作空间配置的企业 OIDC。邀请绑定首次登录，已有账号需要显式关联，会话限制在该工作空间内。'
                : 'Enterprise OIDC scoped to one workspace. Invitations bind the first sign-in, existing accounts link explicitly, and the session stays inside that workspace.',
            },
            {
              title: 'ai',
              body: isZh
                ? '会话可以持久化。提供与 OpenAI 兼容的流式 /api/v1/chat/completions，并按租户记录用量。'
                : 'Conversations can be stored. An OpenAI-compatible streaming /api/v1/chat/completions endpoint meters usage per tenant.',
            },
            {
              title: 'billing',
              body: isZh
                ? '每个工作空间走 Stripe Checkout 和托管账单门户。签名 Webhook 是唯一可以改写付费状态的入口。'
                : 'Each workspace uses Stripe Checkout and the hosted billing portal. A signed webhook is the only writer of paid state.',
            },
          ],
        },
        {
          kind: 'grid',
          heading: isZh ? '从工单示例到业务应用' : 'From sample tickets to a SaaS product',
          items: [
            {
              title: 'svc.collection',
              body: isZh ? '用工作区对应的租户 ID 读写工单集合。默认使用 SQLite，也可选择 PostgreSQL 和行级安全策略。' : 'Read and write tickets by tenant ID. Start with SQLite or use PostgreSQL with row-level security.',
            },
            {
              title: 'access.enforce_quota',
              body: isZh ? '为不同套餐设置工单额度。创建前检查配额，按租户记录实际用量。' : 'Set ticket quotas by plan, check the allowance at creation and meter usage by tenant.',
            },
            {
              title: 'svc.audit',
              body: isZh ? '将工单操作写入工作区审计日志，方便团队追溯谁在什么时候做了什么。' : 'Record ticket activity in the workspace audit log so the team can trace who did what and when.',
            },
            {
              title: 'svc.jobs',
              body: isZh ? '把批量导出交给后台任务，通过进度更新跟踪处理状态。完整示例见 examples/tickets_blueprint.py。' : 'Queue exports in the background and report progress. See examples/tickets_blueprint.py for the full implementation.',
            },
          ],
        },
      ]}
    />
  )
}
