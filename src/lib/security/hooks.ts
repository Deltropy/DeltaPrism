import type { Plugin } from 'payload'
import { audit } from './audit'

// Cover authenticated Payload forms and REST/GraphQL updates in addition to Console routes.
export const auditForms:Plugin=config=>{
  for(const collection of config.collections||[]){
    if(collection.admin?.hidden)continue
    const hooks=collection.hooks??={}
    ;(hooks.afterChange??=[]).push(async({req,doc,operation})=>{
      if(req.user)await audit(req.payload,Number(req.user.id),collection.slug+'.'+operation,'success','#'+doc.id)
      return doc
    })
    ;(hooks.afterDelete??=[]).push(async({req,doc,id})=>{
      if(req.user)await audit(req.payload,Number(req.user.id),collection.slug+'.delete','success','#'+id)
      return doc
    })
  }
  for(const global of config.globals||[]){
    const hooks=global.hooks??={}
    ;(hooks.afterChange??=[]).push(async({req,doc})=>{
      if(req.user)await audit(req.payload,Number(req.user.id),global.slug+'.update','success')
      return doc
    })
  }
  return config
}
