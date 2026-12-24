import { useState } from 'react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Option,OptionSelect } from './controls'

const initialize={jsonrpc:'2.0',id:1,method:'initialize',params:{
  protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'DeltaPrism Console',version:'1.0'},
}}

export function snippet(origin:string,mode:string){
  const endpoint=origin+'/api/mcp'
  if(mode==='curl')return `curl -sS -X POST "${endpoint}" -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -H "Authorization: Bearer <YOUR_API_KEY>" -d '${JSON.stringify(initialize)}'`
  return JSON.stringify({mcpServers:{deltaprism:{url:endpoint+(mode==='sse'?'/sse':''),
    headers:{Authorization:'Bearer <YOUR_API_KEY>'}}}},null,2)
}

export function McpCheck({zh}:{zh:boolean}){
  const [key,setKey]=useState('')
  const [busy,setBusy]=useState(false)
  const [result,setResult]=useState('')
  async function check(){
    setBusy(true);setResult('')
    try{
      const res=await fetch('/api/mcp',{method:'POST',headers:{'Content-Type':'application/json',
        Accept:'application/json, text/event-stream',Authorization:'Bearer '+key.trim()},body:JSON.stringify(initialize)})
      if(!res.ok)throw Error('HTTP '+res.status)
      const line=(await res.text()).split('\n').map(s=>s.replace(/^data:\s*/,'').trim()).find(s=>s.startsWith('{'))
      const info=line && JSON.parse(line).result?.serverInfo
      if(!info?.name)throw Error('MCP')
      setResult((zh?'连接成功 · ':'Connected · ')+info.name+' '+info.version)
    }catch(error){setResult((zh?'连接失败 · ':'Connection failed · ')+(error instanceof Error?error.message:'MCP'))}
    finally{setBusy(false);setKey('')}
  }
  return <div className="space-y-2">
    <div className="flex items-center gap-2">
      <Input type="password" autoComplete="off" placeholder={zh?'管理员 API Key（仅用于本次测试）':'Admin API key for this test only'}
        value={key} disabled={busy} onChange={e=>setKey(e.target.value)}/>
      <Button size="sm" onClick={check} disabled={busy || !key.trim()}>{zh?'测试连接':'Test connection'}</Button>
    </div>
    <p role="status" className="text-xs">{result}</p>
  </div>
}

export function Transport({value,onChange}:{value:string;onChange:(v:string)=>void}){
  return <OptionSelect value={value} onValueChange={onChange} className="mb-2 rounded-md border border-[var(--line)] px-3 py-1 text-xs">
    <Option value="http">Streamable HTTP</Option><Option value="sse">SSE</Option><Option value="curl">cURL</Option>
  </OptionSelect>
}
