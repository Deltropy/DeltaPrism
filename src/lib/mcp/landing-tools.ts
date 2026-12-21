import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { Payload } from 'payload'
import { manage } from '../landing/releases'
import { artifact,change,id,ReleaseError,slug } from '../landing/state'

export function registerLandingTools(server:McpServer,payload:Payload){
  async function run(args:unknown){
    try {
      return {content:[{type:'text' as const,text:JSON.stringify(await manage(payload,args))}]}
    } catch(error){
      if(!(error instanceof ReleaseError)) payload.logger.error(error)
      return {isError:true,content:[{type:'text' as const,text:error instanceof ReleaseError?error.message:'Release operation failed'}]}
    }
  }
  server.registerTool('landing_versions',{description:'List immutable builds, active and scheduled versions for a product.',
    inputSchema:{slug},annotations:{readOnlyHint:true}},args=>run({action:'list',...args}))
  server.registerTool('landing_upload',{description:'Upload a reviewed API v1 build as a draft. Its JS runs on the site origin. Use externalUrl for sandbox embeds.',
    inputSchema:{artifact}},args=>run({action:'upload',...args}))
  server.registerTool('landing_preview',{description:'Get the administrator preview path for a version ID.',
    inputSchema:{id},annotations:{readOnlyHint:true}},args=>run({action:'preview',...args}))
  server.registerTool('landing_release',{description:'Publish now or at a future ISO timestamp with offset, cancel a schedule, rollback to history or restore CMS using the active ID. Rollback and restore cancel pending publication.',
    inputSchema:change.shape,annotations:{destructiveHint:true}},run)
}
