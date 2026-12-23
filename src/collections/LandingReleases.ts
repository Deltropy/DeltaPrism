import type { CollectionConfig } from 'payload'
import { admin } from '../lib/access'

export const LandingReleases:CollectionConfig={
  slug:'landing-releases',
  labels:{singular:{zh:'落地页版本',en:'Landing release'},plural:{zh:'独立落地页',en:'Landing pages'}},
  lockDocuments:false,
  admin:{
    group:{zh:'内容',en:'Content'},useAsTitle:'releaseKey',
    defaultColumns:['releaseKey','source','publishAt','createdAt'],
    components:{beforeListTable:['/components/console/fields/landing-panel#LandingPanel']},
    description:{zh:'仅管理员可上传和发布。代码包会在主站执行，请只上传已审查的构建产物。',en:'Admin only. Code runs on the site origin. Upload reviewed builds only.'},
  },
  // Writes go through the release service, including from the admin panel.
  access:{read:admin,create:()=>false,update:()=>false,delete:()=>false},
  fields:[
    {name:'releaseKey',type:'text',required:true,unique:true,label:{zh:'产品与版本',en:'Product and version'}},
    {name:'slug',type:'text',required:true,index:true},
    {name:'productId',type:'text',required:true},
    {name:'version',type:'text',required:true},
    {name:'source',type:'text',label:{zh:'源码版本',en:'Source revision'}},
    {name:'digest',type:'text',required:true},
    {name:'script',type:'textarea',maxLength:4194304,hidden:true,access:{read:()=>false}},
    {name:'css',type:'textarea',maxLength:4194304,hidden:true,access:{read:()=>false}},
    {name:'externalUrl',type:'text',label:{zh:'外部页面',en:'External page'}},
    {name:'publishAt',type:'date',index:true,label:{zh:'生效时间',en:'Activation time'}},
    {name:'retired',type:'checkbox',defaultValue:false,label:{zh:'已停用',en:'Retired'}},
  ],
}
