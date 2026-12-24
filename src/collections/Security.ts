import type { CollectionConfig } from 'payload'

// Server-owned state. No relationship population, public read or generic writes.
const internal={
  admin:{hidden:true},lockDocuments:false as const,
  access:{read:()=>false,create:()=>false,update:()=>false,delete:()=>false},
}
export const Security:CollectionConfig[]=[
  {...internal,slug:'account-factors',fields:[
    {name:'owner',type:'number',required:true,unique:true},
    {name:'secretBox',type:'text'},
    {name:'pendingBox',type:'text'},
    {name:'pendingUntil',type:'date'},
    {name:'lastStep',type:'number'},
    {name:'recovery',type:'json'},
    {name:'attempts',type:'number'},
    {name:'windowStart',type:'date'},
  ]},
  {...internal,slug:'personal-tokens',fields:[
    {name:'owner',type:'number',required:true,index:true},
    {name:'label',type:'text',required:true},
    {name:'digest',type:'text',required:true,unique:true},
    {name:'suffix',type:'text',required:true},
    {name:'scope',type:'text',required:true},
    {name:'expiresAt',type:'date',required:true},
    {name:'lastUsed',type:'date'},
    {name:'revokedAt',type:'date'},
  ]},
  {...internal,slug:'audit-events',fields:[
    {name:'actor',type:'number',index:true},
    {name:'action',type:'text',index:true,required:true},
    {name:'target',type:'text'},
    {name:'outcome',type:'text',required:true},
    {name:'tokenId',type:'number'},
  ]},
]
