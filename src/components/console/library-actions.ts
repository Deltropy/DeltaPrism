import type { BulkCollection } from '@/lib/bulk'

export const labels:Record<BulkCollection,string>={
  posts:'文章',pages:'页面',studies:'实验报告',moments:'动态',announcements:'首页公告',members:'团队成员',
  subscribers:'订阅者',users:'账号与角色',webhooks:'事件通知',redirects:'重定向',links:'友情链接',media:'媒体',
}
export function actions(collection:BulkCollection,zh:boolean){
  const choices:{key:string;label:string;value?:string|boolean}[]=[]
  function add(key:string,cn:string,en:string,value?:string|boolean){
    choices.push({key,label:zh?cn:en,value})
  }
  if(['posts','pages','studies'].includes(collection)){
    add('status','发布','Publish','published')
    add('status','下线并转草稿','Unpublish to draft','draft')
  }
  if(collection==='posts'){
    add('featured','设为精选','Feature',true)
    add('featured','取消精选','Unfeature',false)
    for(const [key,name] of Object.entries({tags:'标签',authors:'作者'})){
      const suffix=key[0].toUpperCase()+key.slice(1)
      add('add'+suffix,'添加'+name,'Add '+key)
      add('remove'+suffix,'移除'+name,'Remove '+key)
      add(key,'替换'+name,'Replace '+key)
    }
    add('author','文字署名','Byline')
    for(const [value,name] of Object.entries({product:'产品',organization:'组织',science:'科学',research:'研究',publication:'出版'}))
      add('category','分类 · '+name,'Category · '+value,value)
    for(const value of ['auto','mist','sunrise','ocean','dusk'])add('coverStyle','封面 · '+value,'Cover · '+value,value)
  }else if(collection==='moments'){
    add('pinned','置顶','Pin',true)
    add('pinned','取消置顶','Unpin',false)
    add('published','公开','Publish',true)
    add('published','隐藏','Hide',false)
  }else if(collection==='users'){
    for(const [value,name] of Object.entries({approved:'通过',pending:'待审',rejected:'拒绝'}))add('approvalStatus',name,value,value)
    for(const [value,name] of Object.entries({admin:'管理员',editor:'编辑',member:'成员'}))add('role','角色 · '+name,'Role · '+value,value)
  }else if(collection==='members'){
    add('listed','公开展示','List',true)
    add('listed','取消展示','Unlist',false)
    add('position','设置职位','Position')
  }else if(['announcements','subscribers','links','webhooks','redirects'].includes(collection)){
    add('active','启用','Enable',true)
    add('active','停用','Disable',false)
  }
  if(collection==='media'){
    add('directory','移动到目录','Move to folder')
    add('directory','移回根目录','Move to root','')
  }
  if(collection!=='users')add('delete','永久删除','Delete permanently')
  return choices
}
