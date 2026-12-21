import { readFile } from 'node:fs/promises'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { createTwoFilesPatch } from 'diff'

const [command,target,flag] = process.argv.slice(2)
const print=data=>JSON.stringify(data,null,2)+'\n'
const client=new Client({name:'deltaprism-landing',version:'1.0'})
async function call(name,args) {
  const result=await client.callTool({name,arguments:args})
  const text=result.content[0]?.text
  if(result.isError) throw Error(text || 'MCP operation failed')
  return JSON.parse(text)
}

async function run() {
  const {DELTAPRISM_URL,DELTAPRISM_API_KEY}=process.env
  if(!DELTAPRISM_URL || !DELTAPRISM_API_KEY) throw Error('Set DELTAPRISM_URL and DELTAPRISM_API_KEY in the environment.')
  const base=new URL(DELTAPRISM_URL)
  if(base.username || base.password || (base.protocol!=='https:' &&
    !(base.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(base.hostname))))
    throw Error('Use HTTPS or a loopback HTTP address.')
  const builds=['push','versions','preview','publish','cancel','rollback','restore']
  if(process.argv.length>5 || ![...builds,'list','pull','plan','apply','delete'].includes(command) || (command!=='list' && !target) ||
    (flag && command!=='publish' && (command!=='delete'||flag!=='--apply'))) {
    throw Error('Usage: landing list | pull SLUG | plan FILE | apply FILE | delete FILE [--apply] | push FILE | versions SLUG | preview ID | publish ID [ISO] | cancel ID | rollback ID | restore ID')
  }
  await client.connect(new StreamableHTTPClientTransport(new URL('/api/mcp',base),{
    requestInit:{headers:{Authorization:'Bearer '+DELTAPRISM_API_KEY},redirect:'error'},
  }))
  if(builds.includes(command)){
    const id=Number(target)
    const result=command==='push'?await call('landing_upload',{artifact:JSON.parse(await readFile(target,'utf8'))})
      :command==='versions'?await call('landing_versions',{slug:target})
      :command==='preview'?await call('landing_preview',{id})
      :await call('landing_release',{action:command,id,at:flag})
    if(result.preview) result.preview=new URL(result.preview,base).href
    process.stdout.write(print(result))
    return
  }
  if(command==='list' || command==='pull') {
    process.stdout.write(print(await call('products_get',command==='list'?{}:{slug:target})))
    return
  }
  const {revision,product}=JSON.parse(await readFile(target,'utf8'))
  if(!product?.slug || !revision) throw Error('Expected a product file with revision and product fields.')
  const remove=command==='delete'
  const operation=remove?'delete':revision==='new'?'create':'update'
  const apply=command==='apply'||(remove && flag==='--apply')
  const result=await call('products_apply',{
    slug:product.slug,operation,expectedRevision:revision,apply,...(remove?{}:{product}),
  })
  const diff=createTwoFilesPatch(base.origin+'/'+product.slug,target,
    result.before?print(result.before.product):'',result.after?print(result.after.product):'')
  process.stderr.write((result.applied?'Applied':'Preview')+' '+operation+'\n'+diff)
  if(result.applied && result.after) process.stdout.write(print(result.after))
}
try {await run()} catch(e) {console.error(e.message);process.exitCode=1} finally {await client.close()}
