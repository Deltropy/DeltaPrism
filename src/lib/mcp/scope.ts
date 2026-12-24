import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { Payload } from 'payload'
import type { McpAuthResult } from './auth'
import { audit } from '../security/audit'

type Session=Extract<McpAuthResult,{ok:true}>
// An explicit allowlist keeps new tools unavailable to read tokens until reviewed.
export const readTools=new Set([
  'products_get','moments_list','landing_versions','landing_preview','posts_list','posts_get',
  'site_settings_get','mail_settings_get','site_stats','pages_list','pages_get','announcements_list',
  'members_list','users_list','subscribers_list','media_list','redirects_list',
  'studies_list','studies_get','links_list',
])

export function scopeTools(server:McpServer,client:Payload,session:Session){
  const register=server.registerTool.bind(server)
  server.registerTool=(name,config,callback)=>{
    const read=readTools.has(name)
    if(session.scope==='read' && !read){
      const disabled=register(name,config,callback)
      disabled.remove()
      return disabled
    }
    const log=(ok:boolean)=>audit(client,session.user.id,'mcp.'+name,ok?'success':'failure','',session.tokenId)
    return register(name,config,new Proxy(callback,{
      async apply(fn,thisArg,args){
        try{
          const result=await Reflect.apply(fn,thisArg,args)
          if(!read || session.tokenId)await log(!result?.isError)
          return result
        }catch(error){await log(false);throw error}
      },
    }))
  }
}
