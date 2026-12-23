import { useState } from 'react'
import { FileCode2, Terminal } from 'lucide-react'

const files = [
  ['router.py', 'src/deltaseed/features/tickets/router.py',
    'router = APIRouter(prefix="/api/v1/tickets", tags=["tickets"])\ncol = svc.collection("tickets")',
    '后台路由按工作区校验权限，再用租户 ID 读写工单。', 'The router checks workspace permissions and scopes ticket data by tenant ID.'],
  ['index.tsx', 'frontend/src/modules/tickets/index.tsx',
    'export const ticketsModule: ProductModule = {\n  // …\n}',
    '把 ticketsModule 加入前端注册表，再完善工单页面。', 'Add ticketsModule to the frontend registry, then build out the ticket view.'],
  ['test_tickets.py', 'tests/test_tickets.py',
    'assert client.get(\n    f"/api/v1/tickets/{doc_id}",\n    params={"workspace_id": ws_b}\n).status_code == 404',
    '在一个工作区创建工单，换到另一个工作区按 ID 查询，预期返回 404。', 'Create a ticket in one workspace. Looking it up from a second workspace should return 404.'],
] as const

export function SeedScaffold({zh}:{zh:boolean}) {
  const [index,setIndex]=useState(0)
  const [,path,code,cn,en]=files[index]
  return <div className="product-preview min-w-0 overflow-hidden">
    <div className="preview-toolbar">
      <Terminal size={17}/><code className="text-xs sm:text-sm">make scaffold NAME=tickets</code>
      <span className="ml-auto text-xs text-[var(--dim)]">{zh?'示例':'Example'}</span>
    </div>
    <div className="grid min-w-0 sm:grid-cols-[185px_minmax(0,1fr)]">
      <div className="flex flex-wrap gap-1 bg-emerald-500/5 p-2 sm:flex-col sm:p-4">
        {files.map(([name],i)=><button key={name} type="button" aria-pressed={i===index} onClick={()=>setIndex(i)}
          className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 font-mono text-[11px] text-[var(--dim)] hover:text-[var(--ink)] aria-pressed:bg-[var(--surface)] aria-pressed:text-[var(--ink)] aria-pressed:shadow-sm sm:text-xs">
          <FileCode2 size={15} className="hidden sm:block"/>{name}
        </button>)}
      </div>
      <div key={path} aria-live="polite" className="preview-change min-w-0 p-5 sm:p-7">
        <p className="break-all font-mono text-xs text-[var(--dim)]">{path}</p>
        <pre className="my-5 min-h-24 whitespace-pre-wrap break-all font-mono text-xs leading-6 text-emerald-800 dark:text-emerald-300 sm:text-sm">{code}</pre>
        <p className="min-h-12 text-sm leading-6 text-[var(--dim)]">{zh?cn:en}</p>
      </div>
    </div>
  </div>
}
