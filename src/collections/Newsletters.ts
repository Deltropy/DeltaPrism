import type { CollectionConfig } from 'payload'

// No generic REST/GraphQL access to recipient snapshots or delivery state.
const internal = {
  admin: { hidden: true }, lockDocuments: false as const,
  access: { read:()=>false, create:()=>false, update:()=>false, delete:()=>false },
}
export const Newsletters:CollectionConfig[]=[
  {
    ...internal,slug:'subscriber-groups',
    fields:[
      {name:'name',type:'text',required:true,unique:true},
      {name:'subscriberIds',type:'json',required:true},
    ],
  },
  {
    ...internal,slug:'newsletter-issues',
    fields:[
      {name:'subject',type:'text',required:true},
      {name:'audience',type:'text',required:true},
      {name:'snapshot',type:'json',required:true},
      {name:'createdBy',type:'number',required:true},
      {name:'requestKey',type:'text',required:true,unique:true},
    ],
  },
  {
    ...internal,slug:'newsletter-attempts',
    fields:[
      {name:'issueId',type:'number',required:true,index:true},
      {name:'subscriberId',type:'number',required:true},
      {name:'attemptKey',type:'text',required:true,unique:true},
      {name:'state',type:'text',required:true},
      {name:'detail',type:'text'},
      {name:'messageId',type:'text'},
      {name:'operatorId',type:'number',required:true},
    ],
  },
]
