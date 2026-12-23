'use client'

import React from 'react'
import { useSite } from '@/components/theme-provider'
import { SITE_CONFIG } from '@/config/site'
import { ProductShell } from '@/components/landing/product-shell'

const FLOW = `pip install deltarag
mkdir docs
echo 'The lease timeout is 30 seconds.' > docs/lease.md
deltarag kb create notes
deltarag sync ./docs --kb notes
deltarag search "lease timeout" --kb notes
echo 'The lease timeout is 60 seconds.' > docs/lease.md
deltarag sync ./docs --kb notes
deltarag doc history lease.md --kb notes
deltarag sync ./docs --kb notes`

export default function CliProductPage() {
  const { locale } = useSite()
  const isZh = locale.startsWith('zh')

  return (
    <ProductShell
      title="DeltaRAG-CLI"
      lede={isZh
        ? '把文档目录接入终端。同步一次，搜索一句话，再沿着版本记录找到改动。'
        : 'Bring a folder into your terminal workflow. Sync your files, search a passage and trace it back through its history.'}
      kind="cli"
      actions={[
        { href: '#start', label: isZh ? '安装与使用' : 'Get started' },
        {
          href: SITE_CONFIG.deltaragRepo,
          label: isZh ? '查看源码' : 'View source',
          external: true,
        },
      ]}
      example={{
        heading: isZh ? "追踪配置文件中的超时设置" : "Trace a lease timeout from the terminal",
        steps: [
          {
            title: isZh ? "同步" : "Sync",
            body: isZh ? "将 lease.md 放进 docs 目录。同步时以目录为根，文档 ID 是 lease.md。" : "Put lease.md in the docs directory. Sync uses paths relative to that directory, so the document ID is lease.md.",
          },
          {
            title: isZh ? "检索" : "Search",
            body: isZh ? "搜索 lease timeout，检查命中内容中的 30 seconds，以及文件名和版本号。" : "Search for lease timeout. Look for 30 seconds in the matching passage and check the file name and version.",
          },
          {
            title: isZh ? "历史" : "History",
            body: isZh ? "把 30 改为 60 并再次同步。查看 lease.md 的历史记录，然后原样同步一次，检查 skipped 计数。" : "Change 30 to 60 and sync again. Inspect the history of lease.md. Sync once more without edits and check the skipped count.",
          },
        ],
      }}
      blocks={[
        {
          kind: 'grid',
          heading: isZh ? '把检索接入日常脚本' : 'Build search into your scripts',
          intro: isZh
            ? '用 deltarag man <command> 查看参数和示例。连接远程服务时，先确认当前上下文。'
            : 'Use deltarag man <command> to inspect options and examples. Check your active context before running a command against a remote service.',
          items: [
            {
              title: 'context · whoami · doctor',
              body: isZh
                ? '创建、切换和检查本地或远程上下文。doctor 检查本地数据目录，或远程服务的健康检查。'
                : 'Create, switch, and inspect a local or remote context. doctor checks the local data directory or a remote health endpoint.',
            },
            {
              title: 'kb · doc · sync',
              body: isZh
                ? '创建知识库，追加或更新文档，查看历史和两个版本之间的差分，或把一个目录与知识库同步。'
                : 'Create a knowledge base, add or update documents, read history and diffs, or sync a directory with a knowledge base.',
            },
            {
              title: 'search --at-time',
              body: isZh
                ? '在当前上下文里检索。--at-time 和 --as-known-at 用来限定生效时间与已知时间，避免把未来或已废止的条款算进结果。'
                : 'Search the current context. --at-time and --as-known-at bound effective time and knowledge time so future or superseded clauses stay out.',
            },
            {
              title: 'serve · mcp · eval',
              body: isZh
                ? 'serve 在本机启动 DeltaRAG Studio。mcp 提供本地 MCP 端点。eval 对一份本地语料打分并写出回执。'
                : 'serve starts DeltaRAG Studio locally. mcp exposes a local MCP endpoint. eval scores a local corpus and writes a receipt.',
            },
          ],
        },
        {
          kind: 'code',
          heading: isZh ? '从安装到查看版本记录' : 'From installation to version history',
          intro: isZh
            ? '在空目录和新的本地环境中运行。示例会创建一个文件和名为 notes 的知识库。'
            : 'Start in an empty directory with a fresh local environment. This example creates a file and a knowledge base named notes.',
          samples: [{ code: FLOW }],
        },
        {
          kind: 'links',
          heading: isZh ? '接着看' : 'Continue',
          items: [
            { href: '/product/deltarag', label: 'DeltaRAG Studio' },
            { href: '/changelog', label: isZh ? '更新日志' : 'Changelog' },
          ],
        },
      ]}
    />
  )
}
