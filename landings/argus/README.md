# Argus 独立落地页

这个目录可以单独复制到另一个 Git 仓库，包含自己的依赖锁、开发入口和构建脚本。主仓库内的副本同时供首页雷达与 CMS 回退场景编译使用。建议在独立工作区迭代，避免改动同步进入主站的下次构建。

## 开发与打包

在本目录中使用 Node 22.12+ 和 pnpm 运行以下命令。

```bash
pnpm install --frozen-lockfile
pnpm dev --port 5174
```

打开 [独立预览](http://127.0.0.1:5174/)，可切换主题、语言并操作调研演示。开发页中的站内链接指向本机 3000 端口。编辑 `src/entry.tsx` 和它引用的组件，可直接编写 Canvas、SVG、React 组件和滚动动画。样式使用产品专属类名，避免影响站点导航。提交并审查后再构建。

```bash
LANDING_VERSION=1.2.0 LANDING_SOURCE="$(git rev-parse HEAD)" pnpm build
```

产物为 `dist/argus.json`。版本号默认取 package.json，已上传的版本不能覆盖。只打包单个经典脚本和一份样式，资源须内联或使用明确的公开 URL。构建端不需要 CMS 凭据。不要在源码、产物或前端变量中放置密钥。

## 接入协议 v1

包字段为 `api: 1`、`slug`、`version`、可选的 `source`、`script`、`css`。脚本执行时同步向 window 派发 `prism:landing`，detail 包含 `api: 1`、`script: document.currentScript` 和 `mount`。主站仅接受本次创建的 script 注册。参考 [入口实现](src/entry.tsx)。

- `mount(container, options)` 返回 `update(options)` 与 `unmount()`。卸载时释放事件、计时器和动画资源。
- options 提供产品数据 product、语言 locale、主题 resolvedTheme、站内跳转 navigate、错误回调 onError 和可选的自定义内容挂载点 sections。更新语言和主题时保持当前输入。
- Argus 按代码编排四幕。首屏和研究问题读取对应 CMS 场景文案。要按 CMS 场景顺序展示，可在后台恢复 CMS 页面。

上传、预览与切换版本见主仓库 [部署指南](../../deploy/README.md#独立落地页发布)。从独立仓库工作时也可直接调用目标实例的 MCP 工具或在后台上传 JSON。
