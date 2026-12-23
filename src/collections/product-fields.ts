import type { Field } from 'payload'
import { demo } from '../lib/preset'
import { builtIns, safeProductLink, type Product } from '../lib/products'

const pair = (key:string, zh:string, en:string, long=false): Field => ({
  type:'row', fields:['','Zh'].map(suffix => ({
    name:key+suffix, ...(long ? {type:'textarea' as const} : {type:'text' as const}), maxLength:long ? 3000 : 160,
    label:{zh:zh+(suffix?'（中文）':'（英文）'),en:en+(suffix?' (ZH)':' (EN)')},
  })),
})
function url(name:string,zh:string,en:string):Field {
  return {type:'text',name,label:{zh,en},validate:(v?:string|null)=> !v || !!safeProductLink(v) || '请填写站内路径、锚点或 HTTPS 链接'}
}
const commonTypes = [
  ['hero','首屏与按钮','Hero'],
  ['text','图文与链接','Text and image'],
  ['story','滚动特写','Scroll scene'],
  ['radar','粒子雷达','Particle radar'],
]
const types = [
  ...commonTypes,
    ['research','Argus 调研演示','Argus research demo'],
    ['evidence','Argus 来源核验','Argus verification'],
    ['setup','Argus 本地运行','Argus setup'],
    ['native','原有产品页（Studio、CLI、Seed、Prism）','Original product page'],
]
const available = demo ? types : commonTypes
export const productFieldsList: Field[] = [
  {name:'catalogReady',type:'checkbox',admin:{hidden:true},defaultValue:false},
  {
    name:'products',type:'array', label:{zh:'产品与落地页',en:'Products and landing pages'},
    labels:{singular:{zh:'产品',en:'product'},plural:{zh:'产品',en:'products'}},
    admin:{initCollapsed:true,components:{RowLabel:'/components/console/fields/product-label#ProductLabel'},
      description:{zh:'拖动排序。保存后通过 /product/路径标识 访问。CLI 沿用 /products/cli。关闭发布可保留配置并下线。',en:'Drag to reorder. Save to publish at /product/slug. CLI retains /products/cli. Turn off publishing to hide a page.'}},
    validate:(rows:unknown)=>{
      if (!Array.isArray(rows)) return true
      const seen = new Set<string>()
      for (const p of rows as Product[]) {
        if(seen.has(p.slug)) return '产品路径重复 / Duplicate slug'
        seen.add(p.slug)
        const unique = new Set<string>()
        for(const scene of p.scenes || []) {
          if(!available.some(([value]) => value===scene.kind)) return '无效场景 / Invalid scene'
          if(scene.kind==='native' && (!builtIns.includes(p.slug)||p.slug==='argus')) return '请为该产品选择其他场景 / Original page unavailable'
          if(['story','text','hero'].includes(scene.kind)) {
            if(!scene.heading?.trim() && !scene.headingZh?.trim()) return '请填写场景标题 / Scene title required'
          } else if(unique.has(scene.kind)) return '同一动画只能添加一次 / Duplicate animated scene'
          unique.add(scene.kind)
        }
      }
      return true
    },
    fields:[
      {type:'row',fields:[
        {name:'name',type:'text',required:true,label:{zh:'产品名称',en:'Product name'},maxLength:90},
        {name:'slug',type:'text',required:true,label:{zh:'路径标识',en:'Slug'},
          validate:(v?:string|null)=>!!v && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) && (demo || !builtIns.includes(v)) || '请使用小写字母、数字和短横线，避开保留路径'},
      ]},
      {type:'row',fields:[
        {name:'live',type:'checkbox',defaultValue:false,label:{zh:'发布页面',en:'Publish page'}},
        {name:'isNew',type:'checkbox',defaultValue:false,label:{zh:'在产品卡片中显示“新”',en:'Show “New” on product cards'}},
        {name:'listed',type:'checkbox',defaultValue:true,label:{zh:'在产品列表展示',en:'List product'}},
      ]},
      {name:'publishAt',type:'date',label:{zh:'定时发布',en:'Schedule publication'},
        admin:{date:{pickerAppearance:'dayAndTime',displayFormat:'yyyy-MM-dd HH:mm'},
          description:{zh:'勾选发布页面后生效。留空立即发布。选择未来时间，原路径将保留当前版本至指定时间。',en:'Enable Publish page. Leave blank for immediate release. At the same URL the current version stays online until the chosen time.'}}},
      {name:'previousRelease',type:'json',admin:{hidden:true}},
      pair('summary','产品简介','Summary',true),
      pair('action','按钮文字','Button label'),url('url','按钮链接','Button URL'),
      {name:'scenes',type:'array',label:{zh:'落地页场景',en:'Landing page scenes'},
        labels:{singular:{zh:'场景',en:'scene'},plural:{zh:'场景',en:'scenes'}},
        admin:{initCollapsed:true,components:{RowLabel:'/components/console/fields/product-label#SceneLabel'},
          description:{zh:'按展示顺序排列。留空时使用产品名称和简介。调研演示的标题为示例问题，正文为开场说明。',en:'Arrange in display order. Empty pages use the product summary. For research, enter the sample question and introduction.'}},
        fields:[
          {name:'kind',type:'select',required:true,defaultValue:'hero',label:{zh:'场景类型',en:'Scene'},
            options:types.map(([value,zh,en])=>({value,label:{zh,en}})),
            filterOptions:({options})=>demo ? options : options.filter(option=>
              typeof option!=='string' && commonTypes.some(([key])=>key===option.value))},
          {type:'collapsible',label:{zh:'场景内容',en:'Scene content'},admin:{condition:(_,row)=>!['native','setup','evidence'].includes(row.kind)},fields:[
            pair('heading','标题','Heading'),pair('body','正文','Body',true),
            {type:'collapsible',label:{zh:'图片和操作',en:'Media and action'},admin:{condition:(_,row)=>['hero','story','text'].includes(row.kind)},fields:[
              url('image','图片地址','Image URL'),pair('label','按钮文字','Button label'),url('href','按钮链接','Button URL'),
            ]},
          ]},
        ]},
    ],
  },
]
